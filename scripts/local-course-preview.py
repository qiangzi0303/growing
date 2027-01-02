"""Standalone loopback classrooms with the administrator's managed chat configuration.

Only public web assets are served. Configuration is read through the developer's
Cloudflare authorization and kept in memory; no cloud login or learning data is changed.
"""
import argparse
import io
import json
import os
from http.server import BaseHTTPRequestHandler, SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
import runpy
import re
import threading
from urllib.parse import unquote, urlsplit
from urllib.request import Request, HTTPRedirectHandler, build_opener, getproxies
from urllib.error import HTTPError

REPO = Path(__file__).resolve().parents[1]
PUBLIC = REPO / 'app/src/main/assets/web'
COURSES = REPO / 'app/build/generated/previewCourses'
CONFIG_ROUTE = '/api/local-course-ai/config'
VOICE_ROUTE = '/api/local-course-ai/realtime'
DUCK_SERVER = REPO.parent / 'app-design/companion-duck/server.py'
realtime_config = runpy.run_path(str(DUCK_SERVER))['realtime_config'] if DUCK_SERVER.is_file() else lambda: {}
MEDIA = runpy.run_path(str(Path(__file__).with_name('local-course-media.py')))
physics_index = runpy.run_path(str(Path(__file__).with_name('local-course-physics.py')))['index']
MEDIA_PREFIX = '/api/local-course-media'
GRADE_LOCK = threading.BoundedSemaphore(2)
CLASSROOM_PORT = 8797
LEGACY_PORT = 8798


def build_courses():
    """Layer the App's generated courses over live authoring files, never the entire build tree."""
    subprocess.run([shutil.which('node') or 'node', '整册制作/生成本地课堂.mjs', '--preview'],
                   cwd=REPO, check=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    routes = json.loads((COURSES / 'routes.json').read_text(encoding='utf8'))
    return {name.removeprefix('web/'): name for name in routes
            if name.startswith(('web/app-design/', 'course-media/'))}


class NoVoiceRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def exchange_voice(config, offer):
    # Only the local server knows the provider URL and the credential.
    request = Request(config['endpoint'], data=offer, headers={
        'Content-Type': 'application/sdp', 'Authorization': 'Bearer ' + config['key']})
    with build_opener(NoVoiceRedirect()).open(request, timeout=35) as response:
        return response.read(150001).decode('utf-8')


def grade_handwriting(body):
    env = os.environ.copy()
    for name, value in getproxies().items():
        if name in ('http', 'https'):
            env.setdefault(name.upper() + '_PROXY', value)
    result = subprocess.run([
        shutil.which('node') or 'node', str(REPO / 'cloudflare/node_modules/tsx/dist/cli.mjs'),
        str(REPO / 'scripts/local-course-handwriting.mts')
    ], input=body, cwd=REPO, env=env, capture_output=True, timeout=150,
        creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    if result.returncode:
        raise RuntimeError('Local grading unavailable')
    payload = json.loads(result.stdout)
    return payload['status'], payload['body']


def load_config():
    node = shutil.which('node')
    if not node:
        raise RuntimeError('Node unavailable')
    env = os.environ.copy()
    for name, value in getproxies().items():
        if name in ('http', 'https'):
            env.setdefault(name.upper() + '_PROXY', value)
    result = subprocess.run([
        node, str(REPO / 'cloudflare/node_modules/tsx/dist/cli.mjs'),
        str(REPO / 'scripts/local-course-ai-config.mts')
    ], cwd=REPO, env=env, capture_output=True, timeout=45,
        creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    if result.returncode == 3:
        raise PermissionError('Cloudflare 本机授权已过期，请重新登录 Cloudflare 后重试。')
    if result.returncode:
        raise RuntimeError('Managed configuration unavailable')
    data = json.loads(result.stdout)
    if not data.get('models') or not data['models'][0].get('apiKey'):
        raise RuntimeError('Managed chat model unavailable')
    return data


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def local_request(self):
        host = self.headers.get('Host', '')
        return (host in (f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}')
                and self.headers.get('Origin') in (None, 'http://' + host)
                and self.headers.get('Sec-Fetch-Site') in (None, 'none', 'same-origin'))

    def json_response(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store, private')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self.local_request():
            return self.json_response(403, {'error': '请从本机课堂页面访问。'})
        path = urlsplit(self.path).path
        if path.startswith(MEDIA_PREFIX+'/'):
            return self.media_request()
        if path == '/api/local-course-ai/health':
            return self.json_response(200, {'service': 'growing-local-course', 'version': 6, 'physicsMedia': True, 'handwriting': True,
                                            'localPhysics': len(self.server.physics[0])})
        if path == VOICE_ROUTE + '/config':
            if self.headers.get('X-Growing-Local') != '1':
                return self.json_response(403, {'error': '请从本机课堂开启语音。'})
            config = self.server.voice_config()
            return self.json_response(200, {'configured': bool(config), 'voice': config.get('voice') or 'Tina',
                                            'model': 'qwen3.8-omni-flash-realtime'})
        if path == CONFIG_ROUTE:
            if self.headers.get('X-Growing-Local') != '1':
                return self.json_response(403, {'error': '请从本机课堂页面读取 AI 配置。'})
            try:
                return self.json_response(200, self.server.config_loader())
            except PermissionError:
                return self.json_response(503, {'error': 'Cloudflare 本机授权已过期，请重新登录 Cloudflare 后重试；学习草稿已保留。'})
            except (OSError, ValueError, RuntimeError, subprocess.SubprocessError):
                return self.json_response(503, {'error': '本机暂时无法读取后台 AI 配置，请检查网络与 Cloudflare 授权后重试。'})
        if path == '/':
            self.send_response(302)
            self.send_header('Location', '/app-design/index.html')
            self.end_headers()
            return
        super().do_GET()

    def media_request(self):
        key=self.headers.get('X-Local-Classroom-Key','')
        path=self.path[len(MEDIA_PREFIX):]
        if (not self.local_request() or not re.fullmatch('[a-f0-9]{64}',key)
                or not re.match(r'^/(physics-media(?:/|\?|$)|question-bank/media/(?:lookup$|[a-f0-9]{64}/file\?)|lesson-media/[a-f0-9]{64}$|student/state(?:/|\?|$))',path)):
            return self.json_response(403,{'error':'请从本机课堂访问视频。'})
        try:
            size=int(self.headers.get('Content-Length','0'))
            limit=2_200_000 if self.command=='PUT' and path.startswith('/student/state/') else 100000
            if size<0 or size>limit:return self.json_response(413,{'error':'请求过大。'})
            body=self.rfile.read(size) if size else None
            status,kind,data=MEDIA['request'](path,self.command,body,key)
            self.send_response(status)
            self.send_header('Content-Type',kind)
            self.send_header('Cache-Control','no-store, private')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers();self.wfile.write(data)
        except (OSError,ValueError,RuntimeError,subprocess.SubprocessError):
            self.json_response(503,{'error':'本机视频服务暂不可用，请重试；原有学习记录已保留。'})

    def do_POST(self):
        if self.path == VOICE_ROUTE + '/connect':
            return self.voice_request()
        if urlsplit(self.path).path == '/api/handwriting/ai':
            return self.handwriting_request()
        if urlsplit(self.path).path.startswith(MEDIA_PREFIX+'/'):return self.media_request()
        self.json_response(404,{'error':'接口不存在。'})

    def voice_request(self):
        if (self.command != 'POST' or not self.local_request() or self.headers.get('X-Growing-Local') != '1'
                or self.headers.get('Origin') != 'http://' + self.headers['Host']):
            return self.json_response(403, {'error': '请从本机课堂开启语音。'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 1 <= size <= 130000 or self.headers.get_content_type() != 'application/json':
                raise ValueError
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict) or set(data) != {'sdp'} or not isinstance(data['sdp'], str):
                raise ValueError
            offer = data['sdp'].encode('utf-8')
            if len(offer) > 120000 or not offer.startswith(b'v=0') or b'm=audio' not in offer:
                raise ValueError
        except (ValueError, RecursionError):
            return self.json_response(400, {'error': '请重新开启语音。'})
        config = self.server.voice_config()
        if not config:
            return self.json_response(503, {'error': '本机尚未配置实时语音。'})
        try:
            answer = self.server.voice_exchange(config, offer)
            if len(answer) > 150000 or not answer.lstrip().startswith('v=0') or config['key'] in answer:
                raise ValueError
        except HTTPError as error:
            error.close()
            return self.json_response(502, {'error': '语音服务连接失败。'})
        except (OSError, ValueError):
            return self.json_response(504, {'error': '语音连接失败或超时。'})
        return self.json_response(200, {'sdp': answer})

    def handwriting_request(self):
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if size <= 0 or size > 9_000_000:
                return self.json_response(413, {'error': '原稿请求过大或为空。'})
            body = self.rfile.read(size)
            if not self.local_request() or self.command != 'POST' or self.headers.get('X-Growing-Client') != '1':
                return self.json_response(403, {'error': '请从本机课堂提交批改。'})
            payload = json.loads(body)
            if not isinstance(payload, dict) or payload.get('kind') != 'grade':
                return self.json_response(400, {'error': '仅支持课堂原稿批改。'})
        except (ValueError, UnicodeError):
            return self.json_response(400, {'error': '批改请求格式无效。'})
        if not GRADE_LOCK.acquire(blocking=False):
            return self.json_response(429, {'error': '批改服务正在忙，请稍后重试；原稿已保留。'})
        try:
            status, data = self.server.grade_loader(body)
            return self.json_response(status, data)
        except (OSError, ValueError, RuntimeError, subprocess.SubprocessError):
            return self.json_response(503, {'error': '本地视觉批改暂不可用，请检查后台视觉模型与本机授权；原稿已保留。'})
        finally:
            GRADE_LOCK.release()

    do_PUT=do_POST

    def send_head(self):
        relative = unquote(urlsplit(self.path).path).lstrip('/')
        if relative.startswith(('p8a/', 'p8b/')):
            target = self.server.physics[1].get('/' + relative)
            if not self.local_request() or not target or not target.is_file() or not target.resolve().is_relative_to(MEDIA['ROOT'] / '物理'):
                self.send_error(404)
                return None
            stream = target.open('rb')
            self.send_response(200)
            self.send_header('Content-Type', self.guess_type(str(target)))
            self.send_header('Content-Length', str(os.fstat(stream.fileno()).st_size))
            self.send_header('Cache-Control', 'no-cache')
            self.send_header('X-Content-Type-Options', 'nosniff')
            if relative.startswith('p8a/'):
                self.send_header('Content-Security-Policy', "sandbox; default-src 'none'")
            self.end_headers()
            return stream
        parts = Path(relative).parts
        generated = self.server.courses.get(relative)
        root = COURSES if generated else PUBLIC
        file = (root / (generated or relative)).resolve()
        if (not self.local_request() or '\\' in relative or ':' in relative
                or any(p.startswith('.') or p in ('tests', 'node_modules') for p in parts)
                or not file.is_relative_to(root.resolve()) or not file.is_file()):
            self.send_error(404)
            return None
        if file.suffix in ('.html','.js','.css'):
            data=file.read_bytes()
            if relative == 'app-design/physics-course.html':
                catalog = json.dumps(self.server.physics[0], separators=(',', ':')).replace('<', r'\u003c')
                script = '<script>window.GrowingLocalPhysics=' + catalog + '</script>'
                data = data.replace(b'</head>', script.encode() + b'</head>', 1)
            if file.name=='question-attempts.js':
                data+=b'\n'+Path(__file__).with_name('local-course-media-context.js').read_bytes()
            self.send_response(200)
            self.send_header('Content-Type',self.guess_type(str(file))+'; charset=utf-8')
            self.send_header('Cache-Control','no-store')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            return io.BytesIO(data)
        if generated:
            stream = file.open('rb')
            self.send_response(200)
            self.send_header('Content-Type', self.guess_type(str(file)))
            self.send_header('Content-Length', str(os.fstat(stream.fileno()).st_size))
            self.send_header('Cache-Control', 'no-cache')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.end_headers()
            return stream
        return super().send_head()

    def log_message(self, *_):
        pass  # Do not log classroom prompts, credentials or request URLs.


class OldPhysicsLinks(BaseHTTPRequestHandler):
    """Keep old bookmarks, including chapter, node and exercise parameters."""
    def do_GET(self):
        if self.headers.get('Host') not in (f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'):
            return self.send_error(403)
        path = urlsplit(self.path)
        if path.scheme or path.netloc or (path.path != '/' and not path.path.startswith(('/app-design/', '/p8a/', '/p8b/'))):
            return self.send_error(404)
        self.send_response(302)
        self.send_header('Location', f'http://127.0.0.1:{CLASSROOM_PORT}' + self.path)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', '0')
        self.end_headers()

    do_HEAD = do_GET

    def log_message(self, *_):
        pass


def create_server(port=CLASSROOM_PORT, config_loader=load_config, grade_loader=grade_handwriting, *, courses=None):
    server = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    server.config_loader = config_loader
    server.voice_config = realtime_config
    server.voice_exchange = exchange_voice
    server.grade_loader = grade_loader
    server.courses = courses or {}
    server.physics = physics_index(REPO, MEDIA['ROOT'])
    return server


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=CLASSROOM_PORT)
    options = parser.parse_args()
    with create_server(options.port, courses=build_courses()) as server:
        legacy = None
        if options.port == CLASSROOM_PORT:
            try:
                legacy = ThreadingHTTPServer(('127.0.0.1', LEGACY_PORT), OldPhysicsLinks)
            except OSError as exc:
                print(f'Legacy link port {LEGACY_PORT} unavailable: {exc}', flush=True)
            else:
                threading.Thread(target=legacy.serve_forever, daemon=True).start()
        print(f'Local classrooms: http://127.0.0.1:{server.server_port}/app-design/index.html', flush=True)
        try:
            server.serve_forever()
        finally:
            if legacy:
                legacy.shutdown()
                legacy.server_close()
