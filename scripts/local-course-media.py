"""Start the persistent, loopback-only physics resource backend on demand."""
from pathlib import Path
import json
import shutil
import subprocess
import threading
import time
from urllib.request import build_opener,ProxyHandler,Request
from urllib.error import HTTPError

ROOT=Path(__file__).resolve().parents[2]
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
            child=subprocess.Popen([shutil.which('node') or 'node',str(ROOT/'growing/cloudflare/node_modules/tsx/dist/cli.mjs'),str(ROOT/'growing/scripts/local-physics-media.mts'),'--classroom'],cwd=ROOT,stdin=subprocess.DEVNULL,stdout=log,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        for _ in range(120):
            if ready():return
            if child.poll() is not None:break
            time.sleep(.25)
        raise RuntimeError('物理媒体服务未就绪，请查看 .nmai/tmp/local-course-media.log。')

def request(path,method,body,key):
    ensure()
    req=Request(ORIGIN+'/api'+path,data=body or None,method=method,headers={'X-Local-Classroom-Key':key,'X-Growing-Client':'1','Content-Type':'application/json'})
    try:
        response=OPENER.open(req,timeout=60)
    except HTTPError as error:
        response=error
    with response:
        return response.status,response.headers.get('Content-Type','application/json'),response.read()
