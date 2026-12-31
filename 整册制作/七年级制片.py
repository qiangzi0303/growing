"""从项目根运行。boards 生成无声推导，voice 将已有配音按实长装配进原模板。"""
import json,sys,subprocess,shutil,math,hashlib,base64,re
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache
root=Path('整册制作/七年级')
nine='--9' in sys.argv
tmp=Path('.nmai/tmp/g9-films' if nine else '.nmai/tmp/g7-films')
tmp.mkdir(exist_ok=True,parents=True)
ff=shutil.which('ffmpeg') or next(Path('.nmai/tmp/m7/encoder/imageio_ffmpeg/binaries').glob('ffmpeg*.exe'))
read=lambda p:p.read_text(encoding='utf8')
template=read(Path('数学/整册制作/苏科版七上/math-7a-02/讲解模板.html'))
controls=read(Path('learning-ui/src/math-whiteboard-controls.html'))
template=template[:template.index('function sea(')]+read(root/'板书.js')+template[template.index(" el('#sub').textContent=caption;"):]
@lru_cache(None)
def font(size):return ImageFont.truetype('msyh.ttc',size)
def write(d,x,y,s,size,width,color):
 line=''
 for char in s:
  if font(size).getlength(line+char)>width:
   d.text((x,y),line,font=font(size),fill=color);line='';y+=size+12
  line+=char
 d.text((x,y),line,font=font(size),fill=color)
def board(n,unit):
 dest=Path('app/src/main/assets/web/app-design/math-lesson-videos')/unit
 dest.mkdir(exist_ok=True,parents=True)
 file=dest/(n['id']+'.mp4')
 a,b=n['cases']
 slides=[('画出关系',a['prompt'],n['concept']['formula']),('拆开条件',a['method'],a['prompt']),('写下结论',a['answer'],a['method']),('换个条件',b['prompt'],n['review']),('独立推导',b['method'],b['prompt']),('核对结果',b['answer'],n['pitfall'])]
 h=hashlib.sha256(str(slides).encode()).hexdigest()
 work=tmp/n['id'];work.mkdir(exist_ok=True)
 marker=work/'version'
 if file.exists() and marker.exists() and read(marker)==h:return
 teal='#68e4cf';gold='#ffd487';white='#f0f6ff'
 lines=[]
 for i,(label,problem,hint) in enumerate(slides):
  im=Image.new('RGB',(1600,900),'#0c192b');d=ImageDraw.Draw(im)
  write(d,70,58,n['section']+'   '+n['title'],48,1250,white)
  write(d,1370,68,f'0{i+1} / 06',34,200,teal)
  d.line((72,155,1528,155),'#304562',3);d.line((862,226,862,800),'#304562',3)
  write(d,70,230,label,36,750,teal);write(d,70,343,problem,45,745,white)
  write(d,920,230,['先写下你想到的式子','把已知条件逐一代入','回到原题检查','先自己试一试','核对每一步','容易出错的地方'][i],35,600,teal)
  for j in range(3):
   if j==1:
    d.line((70,760,766,760),teal,4)
    write(d,920,344,hint,38,603,gold)
   if j==2:
    d.line((72,840,72+int(1456*(i+1)/6),840),teal,6)
   path=work/f'{i}-{j}.png';im.save(path,compress_level=1)
   if i==0 and j==1:im.resize((960,540)).save(file.with_suffix('.webp'))
   lines.append("file '"+path.name+"'\nduration "+str([4,5,1][j])+"\n")
 index=work/'list.txt';index.write_text(''.join(lines)+"file '5-2.png'\n",encoding='ascii')
 mp=work/'derive.mp4'
 subprocess.run([ff,'-v','error','-y','-f','concat','-safe','0','-i',index,'-vf','fps=12','-t','60','-pix_fmt','yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','18','-movflags','+faststart',mp],check=True)
 mp.replace(file);marker.write_text(h)
def voice(n,unit,clips):
 audio=bytearray();beats=[];scenes=[]
 for label,caption,board in n['beats']:
  start=round(len(audio)/48000,4)
  beats.append([start,label,caption,board]);scenes.append(dict(at=start,title=label))
  mp=root/'audio'/Path(clips[caption]['file']).name
  audio.extend(subprocess.check_output([ff,'-loglevel','error','-i',mp,'-ar','24000','-ac','1','-f','s16le','-']))
  audio.extend(bytes(144000 if '暂停' in caption else 38400))
 out=Path('数学/知识点视频')/unit/n['id'];out.mkdir(exist_ok=True,parents=True)
 mp=tmp/(n['id']+'.mp3')
 subprocess.run([ff,'-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i','pipe:0','-b:a','80k',mp],input=audio,check=True)
 data=dict(beats=beats,scenes=scenes,duration=len(audio)/48000,meta=dict(knowledgeId=n['id'],title=n['title'],version='20261230-1',clip=n['clip'],section=n['section']))
 page=template.replace('__TITLE__',n['title']).replace('__DATA__',json.dumps(data,ensure_ascii=False)).replace('__SOUND__',base64.b64encode(mp.read_bytes()).decode()).replace('__CONTROLS__',controls)
 (out/'lesson.html').write_text(page,encoding='utf8')
 (out/'timeline.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
if nine:root=Path('整册制作/九年级')
targets=set(k for k in sys.argv[2:] if k.startswith(('m7','m9')))
for term in [k for k in sys.argv[2:] if k in ('a','b')] or ['a','b']:
 nodes=json.loads(read(root/('math'+term+'.json')))
 if sys.argv[1]=='voice':clips=json.loads(read(root/'audio'/('math'+term+'.json')))
 for n in nodes:
  if targets and n['id'] not in targets:continue
  unit=('math-9' if nine else 'math-7')+term+'-'+n['section'].split('.')[0].zfill(2)
  if sys.argv[1]=='boards':board(n,unit)
  else:voice(n,unit,clips)
  print(n['id'],flush=True)
