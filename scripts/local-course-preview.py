"""Standalone loopback classrooms with the administrator's managed chat configuration.

Only public web assets are served. Configuration is read through the developer's
Cloudflare authorization and kept in memory; no cloud login or learning data is changed.
"""
import argparse
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
import runpy
import re
import threading
from urllib.parse import unquote, urlsplit
from urllib.request import getproxies

REPO = Path(__file__).resolve().parents[1]
PUBLIC = REPO / 'app/src/main/assets/web'
CONFIG_ROUTE = '/api/local-course-ai/config'
MEDIA = runpy.run_path(str(Path(__file__).with_name('local-course-media.py')))
MEDIA_PREFIX = '/api/local-course-media'
GRADE_LOCK = threading.BoundedSemaphore(2)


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
            return self.json_response(200, {'service': 'growing-local-course', 'version': 3, 'physicsMedia': True, 'handwriting': True})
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
        if urlsplit(self.path).path == '/api/handwriting/ai':
            return self.handwriting_request()
        if urlsplit(self.path).path.startswith(MEDIA_PREFIX+'/'):return self.media_request()
        self.json_response(404,{'error':'接口不存在。'})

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
        parts = Path(relative).parts
        file = (PUBLIC / relative).resolve()
        if (not self.local_request() or '\\' in relative or ':' in relative
                or any(p.startswith('.') or p in ('tests', 'node_modules') for p in parts)
                or not file.is_relative_to(PUBLIC.resolve()) or not file.is_file()):
            self.send_error(404)
            return None
        if file.suffix in ('.html','.js','.css'):
            import io
            data=file.read_bytes()
            if file.name=='question-attempts.js':
                data+=b'\n'+Path(__file__).with_name('local-course-media-context.js').read_bytes()
            self.send_response(200)
            self.send_header('Content-Type',self.guess_type(str(file))+'; charset=utf-8')
            self.send_header('Cache-Control','no-store')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            return io.BytesIO(data)
        return super().send_head()

    def log_message(self, *_):
        pass  # Do not log classroom prompts, credentials or request URLs.


def create_server(port=8797, config_loader=load_config, grade_loader=grade_handwriting):
    server = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    server.config_loader = config_loader
    server.grade_loader = grade_loader
    return server


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8797)
    options = parser.parse_args()
    with create_server(options.port) as server:
        print(f'Local classrooms: http://127.0.0.1:{server.server_port}/app-design/english-course.html', flush=True)
        server.serve_forever()
