"""Package verified physics media outside web/APK assets. Does not upload or publish."""
from pathlib import Path
import base64,hashlib,json,re,subprocess,sys,shutil,os

REPO=Path(__file__).resolve().parents[1];ROOT=REPO.parent
UNIT=ROOT/'物理/知识点视频/physics-8a-04'
FFMPEG=os.environ.get('FFMPEG') or shutil.which('ffmpeg')
def encoded(path,mime):return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
def main():
    candidates=[]
    for folder in sorted(UNIT.glob('phy-*/v1')):
        q=json.loads((folder/'source-question.json').read_text(encoding='utf-8'))
        candidates.append({'nodeId':folder.parent.name,'question':q})
    helper=REPO/'scripts/physics-source-manifests.mjs'
    result=subprocess.run(['node',str(helper)],capture_output=True,check=True,cwd=ROOT)
    canonical=json.loads(result.stdout)
    catalog={node:{'unitId':'physics-8a-04','questionId':row['question']['id'],'contentHash':row['contentHash']} for node,row in canonical.items()}
    (REPO/'learning-ui/src/physics-media-catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding='utf-8')
    reports=[]
    for item in candidates:
        node=item['nodeId'];folder=UNIT/node/'v1';out=folder/'packaged';out.mkdir(exist_ok=True)
        source=canonical[node];digest=source['contentHash'];manifest={'unitId':'physics-8a-04','nodeId':node,'question':source['question']}
        for mode in ('concept','solution'):
            src=folder/mode;timeline=json.loads((src/'build/timeline.json').read_text(encoding='utf-8'))
            assert not timeline.get('preview_only'),node+' not voiced'
            mp3=out/(mode+'.mp3')
            subprocess.run([FFMPEG,'-y','-i',str(src/'build/mix.wav'),'-codec:a','libmp3lame','-b:a','96k',str(mp3)],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,check=True)
            html=(src/'index.html').read_text(encoding='utf-8')
            def js(match):
                name=match.group(1);text=(src/name).read_text(encoding='utf-8')
                if name=='engine.js':text=text.replace("if (!/render=1/.test(location.search))",'if (false)')
                if name=='player.js':
                    text=re.sub(r"const args=new URLSearchParams\(location.search\),mode=.*?;",f"const mode='{mode}',exporting=false;",text,count=1)
                    text=re.sub(r'const savedURL=location.href.*?history.replaceState\(null,\x27\x27,savedURL\);','boot();',text,count=1,flags=re.S)
                    text=text.replace("audio.src='build/mix.wav'","audio.src="+json.dumps(encoded(mp3,'audio/mpeg')))
                    text=re.sub(r"const notify=\(event,extra=\{\}\)=>\{.*?;\};",'const notify=(event,extra={})=>{if(parent!==window)parent.postMessage({type:"physics-lesson",event,mode,nodeId:'+json.dumps(node)+',contentHash:'+json.dumps(digest)+',...extra},"*");};',text,count=1)
                    text=text.replace('playing=true;last=performance.now();show();',"playing=true;last=performance.now();show();notify('playing');")
                return '<script>'+text.replace('</script','<\\/script')+'</script>'
            html=re.sub(r'<script src="([^"]+)"></script>',js,html)
            html=re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url('+encoded(src/m.group(1),'font/ttf')+')',html)
            target=out/(mode+'.html');target.write_text(html,encoding='utf-8');raw=target.read_bytes()
            assert len(raw)<25*1024*1024
            manifest[mode]={'sha256':hashlib.sha256(raw).hexdigest(),'sizeBytes':len(raw)}
        (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
        reports.append({'nodeId':node,'contentHash':digest,'conceptBytes':manifest['concept']['sizeBytes'],'solutionBytes':manifest['solution']['sizeBytes']})
        print(node+': packaged',flush=True)
    (UNIT/'packaging-verification.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf-8')
if __name__=='__main__':main()
