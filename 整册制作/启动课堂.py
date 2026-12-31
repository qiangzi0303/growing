"""使用项目本地课堂，七上内容只在这个预览进程内加载。"""
from pathlib import Path
import io
import json
import runpy
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
LOCAL = Path(__file__).resolve().parent / '本地课堂'
DIST = ROOT / 'learning-ui/dist'
course = runpy.run_path(str(ROOT / 'scripts/local-course-preview.py'))


class Classroom(course['Handler']):
    # 复用连接，避免每个课堂脚本都在本机重新建立 TCP 连接。
    protocol_version = 'HTTP/1.1'
    timeout = 30

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ('/', '/favicon.ico') and self.local_request():
            if path == '/':
                self.send_response(302)
                self.send_header('Location', '/app-design/units.html?subject=math&term=sevenUpper')
                self.send_header('Content-Length', '0')
            else:
                self.send_response(204)
            self.end_headers()
            return
        super().do_GET()

    def do_POST(self):
        self.close_connection = True
        super().do_POST()

    def local_request(self):
        # 允许从 NumaAI 或旧预览入口打开课堂页面，接口和资源沿用课堂的同源检查。
        return super().local_request() or (
            self.command == 'GET' and self.headers.get('Host') == '127.0.0.1:8817'
            and urlsplit(self.path).path in ('/app-design/math-course.html',
                '/app-design/physics-course.html','/app-design/english-course.html','/app-design/units.html')
            and self.headers.get('Sec-Fetch-Mode') == 'navigate'
            and self.headers.get('Referer','').startswith(
                ('http://127.0.0.1:8816/', 'http://127.0.0.1:6880/')))

    def send_head(self):
        path = urlsplit(self.path).path
        if not path.startswith('/app-design/'):
            return super().send_head()
        name = path[len('/app-design/'):]
        if not self.local_request():
            return super().send_head()
        manifest = json.loads((LOCAL / '课堂资源.json').read_text(encoding='utf8'))
        if name in ('vendor/learning-ui/learning-ui.css','vendor/learning-ui/learning-ui.js'):
            file = DIST / Path(name).name
        elif name in manifest:
            file = (LOCAL / manifest[name]).resolve()
            if not file.is_relative_to(LOCAL.resolve()):
                self.send_error(404)
                return None
        else:
            return super().send_head()
        data = file.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type',self.guess_type(str(file)))
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        return io.BytesIO(data)


if __name__ == '__main__':
    with course['create_server'](8817) as server:
        # 课堂同时请求整组脚本，避免浏览器的并发连接超过默认等待队列。
        server.socket.listen(64)
        server.RequestHandlerClass = Classroom
        server.serve_forever()
