"""在根目录执行，按内容缓存合成讲解，按实长生成 EduLab 时间线。"""
from pathlib import Path
import asyncio, edge_tts, hashlib, json, subprocess, shutil, re, wave, runpy
tmp=Path('.nmai/tmp/physics9/audio')
tmp.mkdir(parents=True,exist_ok=True)
ff=shutil.which('ffmpeg') or next(Path('.nmai/tmp/m7/encoder/imageio_ffmpeg/binaries').glob('ffmpeg*.exe'))
init=runpy.run_path('workspace/skills/physics-concept-video/scripts/lesson.py')['init_concept']
import sys
source="import {lower as list} from './整册制作/九年级/物理.mjs';" if 'lower' in sys.argv else "import list from './app/src/main/assets/web/app-design/physics-nine.js';"
nodes=json.loads(subprocess.check_output(['node','--input-type=module','-e',source+"console.log(JSON.stringify(list.flatMap(c=>c.nodes)))"]))
def spoken(s):
 for a,b in [('F₁l₁＝F₂l₂','动力乘以动力臂等于阻力乘以阻力臂'),('Q＝cm','吸热量等于比热容乘以质量乘以'),('s＝nh','绳端距离等于绳段数乘以物体上升高度'),('W＝Fs','功等于力乘以距离'),('P＝W/t','功率等于功除以时间'),('U＝IR','电压等于电流乘以电阻'),('I＝U/R','电流等于电压除以电阻'),('R＝U/I','电阻等于电压除以电流'),('₁','一'),('₂','二'),('Ω','欧姆'),('℃','摄氏度'),('kJ','千焦'),('J','焦耳'),('kg','千克'),('cm','厘米'),('mA','毫安'),('mV','毫伏'),('kW','千瓦'),('³','的三次方'),('×','乘以'),('÷','除以'),('＝','等于'),('η','效率'),('Δ','变化量'),('/','除以'),('＋','加')]:s=s.replace(a,b)
 return s
def dump(path,v):path.write_text(json.dumps(v,ensure_ascii=False,indent=1),encoding='utf8')
def stamp(t):
 ms=round(t*1000);return f'00:{ms//60000:02}:{ms//1000%60:02},{ms%1000:03}'
async def make(n):
 d=Path('物理/知识点视频')/n['chapter']/n['id']/'local-20261231'
 p=d/'concept'
 if not d.exists():
  d.mkdir(parents=True);init(d.resolve())
  for name in ['LICENSE.edulab','NOTICE']:shutil.copy2(Path('workspace/skills/physics-concept-video')/name,d/name)
 b=p/'build';b.mkdir(exist_ok=True)
 a,x,y,*rest,w=n['review'].splitlines()
 z='。'.join(v.rstrip('。') for v in rest)+'。'
 script=[];scenes=[];track=bytearray();subs=[]
 def now():return round(len(track)/48000,4)
 for tag,texts in zip(['question','method','check'],[[n['recall'],a],[x,y,z],[w,'回到开头的问题。'+n['recall']+'请用刚学到的规律，先说出依据，再做片尾的四道题。']]):
  lines=[];script.append(dict(scene=tag,lines=[]));start=now()
  track.extend(bytes(36000))
  for text in texts:
   for s in re.findall(r'[^。？！]+[。？！]?',text):
    s=s.strip()
    if not s:continue
    line=dict(zh=s,tts=spoken(s));script[-1]['lines'].append(line)
    key=hashlib.sha256(line['tts'].encode()).hexdigest()
    mp=tmp/(key+'.mp3')
    if not mp.exists():
     for i in range(4):
      try:
       part=tmp/(n['id']+'.part')
       await asyncio.wait_for(edge_tts.Communicate(line['tts'],'zh-CN-YunxiNeural',rate='-5%').save(str(part)),38)
       if part.stat().st_size<650:raise ValueError('empty')
       part.replace(mp);break
      except Exception:
       if i==3:raise
       await asyncio.sleep(2+i)
    at=now()
    track.extend(subprocess.check_output([ff,'-v','error','-i',mp,'-ar','24000','-ac','1','-f','s16le','pipe:1']))
    subs.append(f'{len(subs)+1}\n{stamp(at)} --> {stamp(now())}\n{s}\n\n')
    lines.append(dict(zh=s,start=at,end=now(),en=''))
    track.extend(bytes(12000))
  track.extend(bytes(43200))
  scenes.append(dict(id=tag,start=start,end=now(),lines=lines))
 tl=dict(duration=now(),scenes=scenes,preview_only=False)
 dump(p/'episode.json',dict(output_name=n['id']))
 dump(p/'script.json',script);dump(b/'timeline.json',tl)
 (b/'timeline.js').write_text('window.TIMELINE='+json.dumps(tl,ensure_ascii=False)+';',encoding='utf8')
 (b/'zh.srt').write_text(''.join(subs),encoding='utf8')
 with wave.open(str(b/'mix.wav'),'wb') as f:f.setparams((1,2,24000,0,'NONE',''));f.writeframes(track)
 print('generated',n['id'],flush=True)
async def main():
 sem=asyncio.Semaphore(5)
 async def task(n):
  async with sem:await make(n)
 results=await asyncio.gather(*map(task,nodes),return_exceptions=True)
 errors=[(n['id'],type(r).__name__,str(r)[:90]) for n,r in zip(nodes,results) if r]
 if errors:raise SystemExit(errors)
asyncio.run(main())
