"""项目根运行。按声音和文本复用已有录音；独立保留失败清单。"""
import asyncio,edge_tts,hashlib,json,os,sys,re,shutil,subprocess
from pathlib import Path
eight='--8b' in sys.argv
root=Path('英语/整册制作/译林版八下' if eight else '整册制作/七年级')
tmp=Path('.nmai/tmp/g8-voice' if eight else '.nmai/tmp/g7-voice')
if '--9' in sys.argv:root,tmp=Path('整册制作/九年级'),Path('.nmai/tmp/g9-voice')
tmp.mkdir(exist_ok=True,parents=True)
ff=shutil.which('ffmpeg') or next(Path('.nmai/tmp/m7/encoder/imageio_ffmpeg/binaries').glob('ffmpeg*.exe'))
read=lambda p:json.loads(p.read_text(encoding='utf8'))
kind=sys.argv[1]
items=read(root/(kind+'.json'))
voice='zh-CN-XiaoxiaoNeural' if kind.startswith('math') else 'en-GB-RyanNeural'
dest=root/'audio'
dest.mkdir(exist_ok=True)
sem=asyncio.Semaphore(4)
failed=[]
def spoken(word):
 if eight:
  word={'live':'live music','record':'a record','separate':'separate the paper','lead':'lead the way','read':'a good read'}.get(word,word)
  word=word.replace('(','').replace(')','')
 if '--9' in sys.argv:
  for a,b in [('²','的平方'),('√','根号'),('π','派'),('×','乘'),('÷','除以'),('−','减'),('＝','等于'),('≠','不等于'),('±','正负'),('∶','比'),('°','度'),('＋','加'),('＜','小于'),('＞','大于'),('∠','角'),('△','三角形'),('sin','正弦'),('cos','余弦'),('tan','正切')]:word=word.replace(a,b)
 return word.replace(' sth',' something').replace(' sb',' somebody').replace('(sb)','somebody').replace(' ... ',' ... ')
async def one(key,text):
 async with sem:
  name=hashlib.sha256((voice+' '+text).encode()).hexdigest()[:24]+'.mp3'
  target=dest/name
  part=tmp/(kind+'-'+name+'.part')
  if not target.exists():
   for i in range(3):
    try:
     await asyncio.wait_for(edge_tts.Communicate(text,voice,rate='-6%',connect_timeout=12,receive_timeout=15).save(str(part)),timeout=32)
     if part.stat().st_size<700:raise ValueError('empty')
     part.replace(target);break
    except Exception as e:
     if i==2:
      failed.append(key);print('failed',key,type(e).__name__,flush=True);return
     await asyncio.sleep(2+i*2)
  return dict(file='english-audio/'+name,voice=voice,audioSha256=hashlib.sha256(target.read_bytes()).hexdigest())
async def main():
 if kind=='words':
  keys=list(dict.fromkeys(w['word'] for words in items.values() for w in words))
  existing=read(Path('英语/整册制作/译林版七上/english-7a-01/audio/index.json'))
  if eight:existing.update(read(Path('整册制作/七年级/audio/words.json')))
  keys=[k for k in keys if k not in existing]
 elif kind.startswith('math'):
  keys=list(dict.fromkeys(b[1] for n in items for b in n['beats']))
 else:keys=list(dict.fromkeys(items))
 output={}
 for i in range(0,len(keys),24):
  group=keys[i:i+24]
  data=await asyncio.gather(*(one(k,k if kind.startswith('math') and '--9' not in sys.argv else spoken(k)) for k in group))
  output.update({k:v for k,v in zip(group,data) if v})
  print(kind,len(output),len(keys),len(failed),flush=True)
  (dest/(kind+'.json')).write_text(json.dumps(output,ensure_ascii=False),encoding='utf8')
  if len(failed)>=12:break
 if failed:raise SystemExit(1)
asyncio.run(main())
