import importlib.util
from http.client import HTTPConnection
import json
from pathlib import Path
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

spec = importlib.util.spec_from_file_location('local_preview', Path(__file__).with_name('local-course-preview.py'))
preview = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preview)


class LocalPreviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.courses = preview.build_courses()

    def setUp(self):
        self.loads = 0
        def config():
            self.loads += 1
            return {'models': [{'id': 'chat', 'apiKey': 'fixture-secret'}]}
        self.server = preview.create_server(0, config, courses=self.courses)
        self.origin = f'http://127.0.0.1:{self.server.server_port}'
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def get(self, path, headers=None):
        try:
            response = urlopen(Request(self.origin + path, headers=headers or {}), timeout=3)
        except HTTPError as error:
            response = error
        with response:
            return response.status, response.headers, response.read().decode('utf-8')

    def test_app_entry_serves_all_grades_and_only_public_course_files(self):
        for name in ('index.html', 'student-pages.js'):
            code, headers, body = self.get('/app-design/' + name + '?old=1')
            self.assertEqual(code, 200)
            self.assertEqual(headers['Cache-Control'], 'no-store')
            self.assertIn('七至九年级', body)
            self.assertIn('八至九年级', body)
        code, _, curriculum = self.get('/app-design/curriculum.js')
        self.assertEqual(code, 200)
        for unit in ('math-7a-01', 'english-7b-08', 'english-8b-08', 'math-9b-08', 'physics-9b-18'):
            self.assertIn(unit, curriculum)
        self.assertEqual(self.get('/routes.json')[0], 404)
        self.assertEqual(self.get('/course-media/../routes.json')[0], 404)
        audio = next(name for name in self.courses if name.endswith('.mp3'))
        with urlopen(self.origin + '/' + audio, timeout=3) as response:
            self.assertEqual(response.headers.get_content_type(), 'audio/mpeg')
            self.assertGreater(len(response.read()), 0)

    def test_same_origin_config_uses_existing_loader_without_caching(self):
        status, headers, body = self.get(preview.CONFIG_ROUTE, {'X-Growing-Local': '1', 'Origin': self.origin})
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)['models'][0]['apiKey'], 'fixture-secret')
        self.assertEqual(headers['Cache-Control'], 'no-store, private')
        self.assertIsNone(headers.get('Access-Control-Allow-Origin'))
        self.assertEqual(self.loads, 1)

    def test_other_origins_and_missing_client_header_cannot_read_config(self):
        for headers in [{}, {'X-Growing-Local': '1', 'Origin': 'https://other.test'},
                        {'X-Growing-Local': '1', 'Host': 'other.test'},
                        {'X-Growing-Local': '1', 'Sec-Fetch-Site': 'cross-site'}]:
            status, _, body = self.get(preview.CONFIG_ROUTE, headers)
            self.assertEqual(status, 403)
            self.assertNotIn('fixture-secret', body)
        self.assertEqual(self.loads, 0)

    def test_voice_signalling_is_private_and_independent_of_chat(self):
        route = preview.VOICE_ROUTE
        self.server.voice_config = lambda: {'key': 'voice-fixture', 'voice': 'Tina', 'endpoint': 'private'}
        calls = []
        def exchange(config, offer):
            calls.append(offer)
            return 'v=0\r\nm=audio 1'
        self.server.voice_exchange = exchange
        headers = {'X-Growing-Local': '1', 'Origin': self.origin, 'Content-Type': 'application/json'}
        self.assertEqual(self.get(route+'/config')[0], 403)
        status, _, body = self.get(route+'/config', headers)
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body), {'configured': True, 'model': 'qwen3.8-omni-flash-realtime', 'voice': 'Tina'})
        offer = {'sdp': 'v=0\r\nm=audio 0'}
        def post(payload, h=headers):
            return urlopen(Request(self.origin+route+'/connect', data=json.dumps(payload).encode(), headers=h), timeout=3)
        for payload, h, status in [(offer, {**headers, 'Origin': 'https://other.test'}, 403),
                                   (offer, {**headers, 'X-Growing-Local': ''}, 403),
                                   ({**offer, 'endpoint': 'other'}, headers, 400), ({'sdp': 'invalid'}, headers, 400)]:
            with self.assertRaises(HTTPError) as caught:
                post(payload, h)
            self.assertEqual(caught.exception.code, status)
        with post(offer) as response:
            self.assertEqual(json.load(response), {'sdp': 'v=0\r\nm=audio 1'})
        self.assertEqual(calls, [offer['sdp'].encode()])
        self.assertEqual(self.loads, 0)
        self.server.voice_config = lambda: {}
        self.assertFalse(json.loads(self.get(route+'/config', headers)[2])['configured'])
        with self.assertRaises(HTTPError) as caught:
            post(offer)
        self.assertEqual(caught.exception.code, 503)

    def test_classroom_is_served_but_project_sources_and_credentials_are_not(self):
        self.assertEqual(self.get('/app-design/english-course.html')[0], 200)
        for path in ['/.nmai/duck-realtime.json', '/growing/cloudflare/.dev.vars', '/%2e%2e/%2e%2e/.dev.vars', '/app-design/tests/course-ai.test.cjs']:
            self.assertEqual(self.get(path)[0], 404)

    def test_all_subjects_share_the_classroom_and_only_registered_assets_are_served(self):
        url = '/p8b/phy-mass/concept/abc/index.html'
        self.server.physics = ({'phy-mass': {'concept': url}}, {})
        for subject in ('math', 'english', 'physics'):
            code, _, body = self.get('/app-design/' + subject + '-course.html')
            self.assertEqual(code, 200)
            self.assertEqual('window.GrowingLocalPhysics=' in body, subject == 'physics')
            if subject == 'physics':
                self.assertIn(url, body)
        self.assertEqual(self.get('/p8b/phy-mass/production/lesson.json')[0], 404)
        self.assertEqual(self.get('/p8a/physics-8a-01/phy-source/solution.html')[0], 404)
        self.assertEqual(self.get(preview.MEDIA_PREFIX+'/lesson-media/'+'a'*64)[0], 403)
        previous=preview.MEDIA['request']
        try:
            preview.MEDIA['request']=lambda path,method,body,key:(200,'text/html',b'math-lesson-embed')
            status,_,data=self.get(preview.MEDIA_PREFIX+'/lesson-media/'+'a'*64,{'X-Local-Classroom-Key':'b'*64})
            self.assertEqual((status,data),(200,'math-lesson-embed'))
        finally:
            preview.MEDIA['request']=previous

    def test_old_physics_port_redirects_deep_links_without_serving_another_classroom(self):
        with preview.ThreadingHTTPServer(('127.0.0.1', 0), preview.OldPhysicsLinks) as old:
            thread = threading.Thread(target=old.serve_forever, daemon=True)
            thread.start()
            conn = HTTPConnection('127.0.0.1', old.server_port, timeout=3)
            try:
                path = '/app-design/math-course.html?chapter=math-8a-05&node=line-monotone'
                conn.request('GET', path)
                response = conn.getresponse()
                self.assertEqual(response.status, 302)
                self.assertEqual(response.getheader('Location'), f'http://127.0.0.1:{preview.CLASSROOM_PORT}' + path)
            finally:
                conn.close()
                old.shutdown()
                thread.join()

    def test_classroom_scripts_refresh_even_with_old_conditional_cache_headers(self):
        for path in ['/app-design/physics-course.html?practice=1','/app-design/student-pages.js','/app-design/vendor/learning-ui/learning-ui.js']:
            status,headers,body=self.get(path,{'If-Modified-Since':'Wed, 31 Dec 2099 23:59:59 GMT'})
            self.assertEqual(status,200)
            self.assertEqual(headers['Cache-Control'],'no-store')
            self.assertTrue(body)

    def test_failure_is_safe_and_auth_expiry_is_actionable(self):
        def failure():
            raise RuntimeError('fixture-secret')
        self.server.config_loader = failure
        status, _, body = self.get(preview.CONFIG_ROUTE, {'X-Growing-Local': '1'})
        self.assertEqual(status, 503)
        self.assertNotIn('fixture-secret', body)
        def expired():
            raise PermissionError('private authorization detail')
        self.server.config_loader = expired
        status, _, body = self.get(preview.CONFIG_ROUTE, {'X-Growing-Local': '1'})
        self.assertEqual(status, 503)
        self.assertIn('授权已过期', body)
        self.assertNotIn('private authorization detail', body)

    def test_media_proxy_rejects_foreign_origins_and_admin_routes(self):
        key={'X-Local-Classroom-Key':'a'*64}
        for path,headers in [('/physics-media/lookup',{}),('/admin/physics-media',key),
                             ('/physics-media/lookup',{**key,'Origin':'https://other.test'})]:
            self.assertEqual(self.get(preview.MEDIA_PREFIX+path,headers)[0],403)

    def test_handwriting_uses_private_loader_and_preserves_status(self):
        calls = []
        def grade(body):
            calls.append(json.loads(body))
            return 200, {'source':'handwriting','score':100}
        self.server.grade_loader = grade
        request = Request(self.origin+'/api/handwriting/ai', data=b'{"kind":"grade"}',
                          headers={'X-Growing-Client':'1','Content-Type':'application/json'})
        with urlopen(request, timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(json.load(response)['score'], 100)
            self.assertEqual(response.headers['Cache-Control'], 'no-store, private')
        self.assertEqual(calls, [{'kind':'grade'}])

    def test_handwriting_rejects_cross_origin_or_non_grading_requests(self):
        self.server.grade_loader = lambda _: self.fail('unauthorized grading invoked')
        cases = [({},b'{"kind":"grade"}',403),
                 ({'X-Growing-Client':'1','Origin':'https://other.test'},b'{"kind":"grade"}',403),
                 ({'X-Growing-Client':'1'},b'{"kind":"recognize"}',400),
                 ({'X-Growing-Client':'1'},b'[]',400)]
        for headers,body,status in cases:
            with self.assertRaises(HTTPError) as caught:
                urlopen(Request(self.origin+'/api/handwriting/ai',data=body,headers=headers),timeout=3)
            self.assertEqual(caught.exception.code,status)

    def test_handwriting_error_does_not_expose_private_pipe(self):
        def broken(_):
            raise RuntimeError('fixture-secret and original image')
        self.server.grade_loader = broken
        with self.assertRaises(HTTPError) as caught:
            urlopen(Request(self.origin+'/api/handwriting/ai',data=b'{"kind":"grade"}',headers={'X-Growing-Client':'1'}),timeout=3)
        self.assertEqual(caught.exception.code,503)
        self.assertNotIn('fixture-secret',caught.exception.read().decode())

    def test_media_proxy_preserves_resource_status_and_browser_context_is_uncached(self):
        previous=preview.MEDIA['request'];calls=[]
        def fake(path,method,body,key):
            calls.append((path,method,key));return 403,'application/json',b'{"error":"locked"}'
        preview.MEDIA['request']=fake
        try:
            status,headers,body=self.get(preview.MEDIA_PREFIX+'/physics-media/test/solution',{'X-Local-Classroom-Key':'a'*64})
            self.assertEqual(status,403);self.assertEqual(json.loads(body)['error'],'locked')
            self.assertEqual(calls,[('/physics-media/test/solution','GET','a'*64)])
            self.assertEqual(headers['Cache-Control'],'no-store, private')
            status,headers,body=self.get('/app-design/question-attempts.js')
            self.assertEqual(status,200);self.assertEqual(headers['Cache-Control'],'no-store')
            self.assertIn('growing-local-course-media-key-v1',body)
        finally:
            preview.MEDIA['request']=previous

    def test_math_lookup_and_locked_file_reach_backend_but_management_does_not(self):
        previous=preview.MEDIA['request'];calls=[]
        def fake(path,method,body,key):
            calls.append((path,method))
            return (200,'application/json',b'{"items":[]}') if path.endswith('/lookup') else (403,'application/json',b'{"error":"locked"}')
        preview.MEDIA['request']=fake
        try:
            headers={'X-Local-Classroom-Key':'a'*64,'Content-Type':'application/json'}
            path='/question-bank/media/lookup'
            with urlopen(Request(self.origin+preview.MEDIA_PREFIX+path,data=b'{"questions":[]}',headers=headers),timeout=3) as response:
                self.assertEqual(response.status,200)
            file='/question-bank/media/'+'b'*64+'/file?studentId=local'
            self.assertEqual(self.get(preview.MEDIA_PREFIX+file,headers)[0],403)
            self.assertEqual(calls,[(path,'POST'),(file,'GET')])
            for forbidden in ['/admin/question-media','/question-bank/media','/question-bank/media/lookup/extra']:
                self.assertEqual(self.get(preview.MEDIA_PREFIX+forbidden,headers)[0],403)
            self.assertEqual(len(calls),2)
        finally:
            preview.MEDIA['request']=previous


if __name__ == '__main__':
    unittest.main()
