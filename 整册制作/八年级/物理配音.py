"""在根目录执行，按内容缓存合成讲解，按实长生成 EduLab 时间线。"""
from pathlib import Path
import asyncio, edge_tts, hashlib, json, subprocess, shutil, re, wave, runpy
tmp=Path('.nmai/tmp/g8-phy')
tmp.mkdir(parents=True,exist_ok=True)
ff=shutil.which('ffmpeg') or next(Path('.nmai/tmp/m7/encoder/imageio_ffmpeg/binaries').glob('ffmpeg*.exe'))
init=runpy.run_path('workspace/skills/physics-concept-video/scripts/lesson.py')['init_concept']
nodes=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./app/src/main/assets/web/app-design/physics-lower.js').flatMap(c=>c.nodes)))"]))
def spoken(s):
 for a,b in [('1.0×10³ kg/m³','每立方米一千千克'),('1.0 g/cm³','每立方厘米一克'),('1 g/cm³','每立方厘米一克'),('1000 kg/m³','每立方米一千千克'),('1 mL＝1 cm³','一毫升等于一立方厘米'),('1 t','一吨'),('1000 mg','一千毫克'),('1000 g','一千个克'),('1 g','一克'),('20 min','二十分钟'),('5 ℃','五摄氏度'),('N/kg','牛每千克'),('kg','千克'),('1 N/m²','一牛每平方米'),('1 cm²＝0.0001 m²','一平方厘米等于零点零零零一平方米'),('1.013×10⁵ Pa','十万一千三百帕'),('1 Pa','一帕'),('1 nm＝10⁻⁹ m','一纳米等于十亿分之一米'),('3×10⁸ m/s','每秒三亿米'),('9.46×10¹⁵ m','九点四六乘十的十五次方米'),('ρ液gV排','液体密度乘以重力常数，再乘排开液体体积'),('ρ液Sh','液体密度乘以截面积再乘以浸入深度'),('ρV','密度乘以体积'),('G＝mg','重力等于质量乘以重力与质量的比值'),('N。','牛。'),('符号 牛','符号 N'),(' N ',' 牛 '),('＝','等于'),('ρ','柔'),('/','除以'),('＋','加'),('－','减')]:s=s.replace(a,b)
 return s
def dump(path,v):path.write_text(json.dumps(v,ensure_ascii=False,indent=1),encoding='utf8')
def stamp(t):
 ms=round(t*1000);return f'00:{ms//60000:02}:{ms//1000%60:02},{ms%1000:03}'
async def make(n):
 d=Path('物理/知识点视频')/n['chapter']/n['id']/'local-20261230'
 p=d/'concept'
 if not d.exists():
  d.mkdir(parents=True);init(d.resolve())
  for name in ['LICENSE.edulab','NOTICE']:shutil.copy2(Path('workspace/skills/physics-concept-video')/name,d/name)
 b=p/'build';b.mkdir(exist_ok=True)
 a,x,y,z,w=n['review'].splitlines()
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
