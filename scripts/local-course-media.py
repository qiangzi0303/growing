"""Start the persistent, loopback-only physics resource backend on demand."""
from pathlib import Path
import json
import hashlib
import re
import shutil
import subprocess
import threading
import time
from urllib.request import build_opener,ProxyHandler,Request
from urllib.error import HTTPError

REPO=Path(__file__).resolve().parents[1]
ROOT=REPO.parent if (REPO.parent/'一键提交发布.bat').is_file() and (REPO.parent/'app-design/student-pages.js').is_file() else REPO
ORIGIN='http://127.0.0.1:62966'
OPENER=build_opener(ProxyHandler({}))
LOCK=threading.Lock()

def ready():
    try:
        with OPENER.open(ORIGIN+'/health',timeout=2) as r:
            if json.load(r).get('service')!='growing-local-course-media':
                raise RuntimeError('物理媒体服务端口已被其他程序使用。')
            return True
    except (OSError,ValueError):
        return False

def ensure():
    with LOCK:
        if ready():return
        logs=ROOT/'.nmai/tmp';logs.mkdir(exist_ok=True,parents=True)
        with (logs/'local-course-media.log').open('ab') as log:
            child=subprocess.Popen([shutil.which('node') or 'node',str(REPO/'cloudflare/node_modules/tsx/dist/cli.mjs'),str(REPO/'scripts/local-physics-media.mts'),'--classroom'],cwd=ROOT,stdin=subprocess.DEVNULL,stdout=log,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        for _ in range(120):
            if ready():return
            if child.poll() is not None:break
            time.sleep(.25)
        raise RuntimeError('物理媒体服务未就绪，请查看 .nmai/tmp/local-course-media.log。')

def request(path,method,body,key):
    # Concepts prepared for the next release remain previewable without uploading.
    match=re.fullmatch(r'/lesson-media/([a-f0-9]{64})',path)
    if match and method=='GET' and re.fullmatch('[a-f0-9]{64}',key):
        plan=ROOT/'.nmai/releases/media/plan.json'
        items=json.loads(plan.read_text(encoding='utf-8'))['items'] if plan.exists() else []
        entry=next((x for x in items if x['type']=='math-lesson' and x['manifest']['mediaId']==match[1]),None)
        # A new incremental plan only contains changed lessons.
        published=plan.with_name('published-index.json')
        if not entry and published.exists():
            records=json.loads(published.read_text(encoding='utf-8'))['items']
            entry=next((v['item'] for v in records.values() if v['item']['type']=='math-lesson'
                        and v['item']['manifest']['mediaId']==match[1]),None)
        # A checkout can have the catalog and a verified R2 copy without the publisher's index.
        file=(ROOT/entry['files']['concept']['path']).resolve() if entry else None
        if not file or not file.is_file():
            cached=(ROOT/'.nmai/tmp/media-release/blobs'/(match[1]+'.html')).resolve()
            catalog=REPO/'learning-ui/src/math-lesson-video-catalog.json'
            if (cached.is_relative_to(ROOT) and cached.is_file() and catalog.is_file()
                    and any(row.get('mediaId')==match[1] for row in json.loads(catalog.read_text(encoding='utf-8')))):
                file=cached
        if file:
            if not file.is_relative_to(ROOT):raise RuntimeError('知识点视频路径无效。')
            data=file.read_bytes()
            if hashlib.sha256(data).hexdigest()!=match[1]:raise RuntimeError('知识点视频校验失败。')
            return 200,'text/html; charset=utf-8',data
        return 404,'application/json',json.dumps({'error':'知识点视频尚未准备。'}).encode('utf-8')
    ensure()
    req=Request(ORIGIN+'/api'+path,data=body or None,method=method,headers={'X-Local-Classroom-Key':key,'X-Growing-Client':'1','Content-Type':'application/json'})
    try:
        response=OPENER.open(req,timeout=60)
    except HTTPError as error:
        response=error
    with response:
        return response.status,response.headers.get('Content-Type','application/json'),response.read()
