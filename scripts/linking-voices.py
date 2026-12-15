"""Generate the linking-verb film's local speech tracks from the lesson script."""
import asyncio, json, subprocess, sys
from pathlib import Path
import edge_tts
root=Path(__file__).resolve().parents[1]
out=root/'app/src/main/assets/web/app-design/english-lesson-videos/linking'
out.mkdir(exist_ok=True)
src=root/'learning-ui/src'
args="""import {reels,reactions} from './linking-script.js';
const groups=Object.fromEntries(reels.map((r,i)=>['scene'+i,r]));
Object.assign(groups,reactions);
if(process.argv[1]==='full'){
 const {quiz}=await import('./linking-quiz.js');
 quiz.forEach((q,i)=>groups['help'+i]=[...q.hints,q.why].map(s=>'讲'+s));
}
console.log(JSON.stringify(groups));"""
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',args,*sys.argv[1:]],cwd=src))
settings={'稳':(-6,-3),'讲':(-14,-5),'急':(18,13),'惊':(8,26),'怒':(23,20),'沉':(-22,-26),'黑':(7,9),'白':(3,6),'读':(-14,0)}
async def main():
 limit=asyncio.Semaphore(5)
 async def make(key,s):
  async with limit:
   path=out/(key+'.mp3')
   if path.exists() and path.stat().st_size>800:return
   rate,pitch=settings[s[0]]
   voice={'黑':'zh-CN-YunxiaNeural','白':'zh-CN-XiaoyiNeural','读':'en-US-JennyNeural'}.get(s[0],'zh-CN-YunxiNeural')
   for attempt in range(4):
    try:
     stream=edge_tts.Communicate(s[1:],voice,rate=f'{rate:+}%',pitch=f'{pitch:+}Hz')
     raw=b''.join([x['data'] async for x in stream.stream() if x['type']=='audio'])
     if len(raw)<800: raise ValueError('short clip')
     path.write_bytes(raw)
     return
    except Exception as e:
     print(key,type(e).__name__,flush=True)
     if attempt==3: raise
     await asyncio.sleep(2**attempt)
 await asyncio.gather(*(make(f'{k}-{i}',s) for k,v in data.items() for i,s in enumerate(v)))
 print('clips',sum(map(len,data.values())))
asyncio.run(main())
