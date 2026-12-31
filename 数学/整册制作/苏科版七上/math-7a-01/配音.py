"""Run from project root. Keep generated audio in the local work directory."""
from pathlib import Path
import asyncio, edge_tts, json, subprocess, shutil, wave, re
tmp=Path('.nmai/tmp/m7')
tmp.mkdir(exist_ok=True,parents=True)
ff=shutil.which('ffmpeg') or next((tmp/'encoder/imageio_ffmpeg/binaries').glob('ffmpeg*.exe'))
units=json.loads(Path(__file__).with_name('课程.json').read_text(encoding='utf8'))
async def build():
    for u in units:
        path=tmp/u['id']
        path.mkdir(exist_ok=True)
        pieces=[]
        at=0
        for i,(title,caption,board) in enumerate(u['beats']):
            mp=path/(str(i)+'.mp3')
            if not mp.exists():
                if u==units[0] and not i and (tmp/'voice0.mp3').exists():
                    shutil.copyfile(tmp/'voice0.mp3',mp)
                else:
                    for attempt in range(3):
                        try:
                            await edge_tts.Communicate(caption,'zh-CN-XiaoxiaoNeural',rate='-6%').save(str(mp)+'.part')
                            Path(str(mp)+'.part').replace(mp)
                            break
                        except Exception as err:
                            print(type(err).__name__,i,flush=True)
                            if attempt==2:raise
                            await asyncio.sleep(2**attempt)
            raw=subprocess.check_output([ff,'-loglevel','error','-i',mp,'-ar','24000','-ac','1','-f','s16le','-'])
            pause=3 if '暂停' in caption or '停一下' in caption else .6
            pieces.append([round(at/48000,4),title,caption,board])
            with (path/'sound.raw').open('ab' if i else 'wb') as out:
                out.write(raw+b'\0'*int(pause*48000))
            at+=len(raw)+int(pause*48000)
        subprocess.run([ff,'-loglevel','error','-y','-f','s16le','-ar','24000','-ac','1','-i',path/'sound.raw','-b:a','80k',path/'audio.mp3'],check=True)
        (path/'timing.json').write_text(json.dumps(dict(beats=pieces,duration=at/48000)),encoding='utf8')
        print(u['id'],flush=True)
asyncio.run(build())
