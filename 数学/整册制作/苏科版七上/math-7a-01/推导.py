"""Generate the three chapter 1 proof films from the project root. Requires Pillow and ffmpeg."""
from pathlib import Path
import os, subprocess, math, shutil
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
root=Path.cwd()
tmp=root/'.nmai/tmp/m7'
dest=root/'app/src/main/assets/web/app-design/math-lesson-videos/math-7a-01'
dest.mkdir(parents=True,exist_ok=True)
ff=shutil.which('ffmpeg') or next((tmp/'encoder/imageio_ffmpeg/binaries').glob('ffmpeg*.exe'))
white='#f0f6ff'
teal='#68e4cf'
gold='#ffd487'
soft='#b7c9df'
@lru_cache(None)
def font(size):
    return ImageFont.truetype('msyh.ttc',size)
def text(x,y,s,size=46,c=white,anchor='lm'):
    d.text((x,y),str(s),font=font(size),fill=c,anchor=anchor)
def line(x,y,u,v,c=teal,w=6):
    d.line((x,y,u,v),fill=c,width=w)
def fence(i,t):
    b=[1,1,2,3,4,4][i]+([0,1,1,1,0,0][i]*t)
    a=8-b
    x,y=536-60*a,533-60*b
    for m in range(8):
        for n in range(5):
            d.ellipse((114+120*m,289+120*n,118+120*m,293+120*n),fill='#39506c')
    d.rectangle((x,y,x+120*a,y+120*b),fill='#164349')
    for k in range(1,8):
        if k<a:line(x+120*k,y,x+120*k,y+120*b,'#31646b',3)
        if k<b:line(x,y+120*k,x+120*a,y+120*k,'#31646b',3)
    for j in [0,1]:
        line(x,y+j*120*b,x+120*a,y+j*120*b,gold,9)
        line(x+j*120*a,y,x+j*120*a,y+120*b,teal,9)
    if b==int(b):
        text(536,y-54,f'{a:g} m',43,gold,'mm')
        text(x+120*a+18,533,f'{b:g} m',40,teal)
        text(536,533,f'{int(a*b)} m²',52,white,'mm')
    text(536,892,'两条长和两条宽合计 16 m',38,soft,'mm')
def calendar(i,t):
    col=[4,4,4,4,0,0][i]-(4*t if i==3 else 0)
    row=[0,0,0,0,1,1][i]+(t if i==3 else 0)
    for k,label in enumerate('一二三四五六日'):text(146+128*k,277,label,33,soft,'mm')
    x,y=146+128*col,382+112*row
    d.rounded_rectangle((x-60,y-51,x+188,y+163),20,fill='#173e4f',outline=teal,width=5)
    if i in (2,4,5):
        line(x,y,x+128,y+112,gold,5)
        line(x+128,y,x,y+112,teal,5)
    for k in range(31):
        u,v=146+128*(k%7),382+112*(k//7)
        if i in (2,4,5) and x<=u<=x+128 and y<=v<=y+112:
            d.ellipse((u-38,v-38,u+38,v+38),fill='#112033')
        text(u,v,k+1,44,white,'mm')
    text(530,963,'每行七天，日期从左向右增加',35,soft,'mm')
def match(i,t):
    n=[1,1,2,3,4,5][i]
    x=106
    for j in range(n+1):
        c=teal if j==0 else gold
        if j:
            for h in (400,572):stick(x-172,h,x,h,c)
        stick(x,400,x,572,c)
        x+=172
    if i in (1,2,3,4):
        for h in (400,572):stick(x-172,h,x-172+172*t,h,gold)
        stick(x-172+172*t,400,x-172+172*t,572,gold)
    text(536,735,'起始竖棒 1 根',42,teal,'mm')
    text(536,818,'每个方格再配 3 根',42,gold,'mm')
def stick(x,y,u,v,c):
    line(x,y,u,v,c,12)
    for a,b in ((x,y),(u,v)):d.ellipse((a-10,b-10,a+10,b+10),fill='#f2f6ff')
films=[
('garden','16 米篱笆，怎样围得更大？',fence,[
('沿四边围一圈','长 + 宽 = 8 m','7 × 1 = 7 m²'),
('长减一，宽加一','6 + 2 = 8','6 × 2 = 12 m²'),
('继续向正方形靠近','5 + 3 = 8','5 × 3 = 15 m²'),
('两边一样长','4 + 4 = 8','4 × 4 = 16 m²'),
('长比 4 米多出 x 米','长 = 4 + x','宽 = 4 − x'),
('面积比 16 少多少？','(4 + x)(4 − x) = 16 − x²','x 为 0 时面积最大')]),
('calendar','月历上，两条对角线的和为什么相等？',calendar,[
('框住相邻的两行两列','向右多 1 天','向下多 7 天'),
('从左上角 5 出发','右下角多 1 + 7 天','5 + 8 = 13'),
('两对日期分别相加','5 + 13 = 18','6 + 12 = 18'),
('把方框移到下一周','行和列的间隔没变','四格都要有日期'),
('换一组数再看','8 + 16 = 24','9 + 15 = 24'),
('把左上角记为 a','a + (a + 8) = 2a + 8','(a + 1) + (a + 7) = 2a + 8')]),
('matches','一排正方形，搭十个要多少根？',match,[
('先搭一个正方形','1 + 3 = 4','左边一根单独计数'),
('第二个共用一条边','4 + 3 = 7','已有的竖棒只数一次'),
('横向接着搭','7 + 3 = 10','上、下、右各加一根'),
('再搭一个','10 + 3 = 13','四个方格只共用三边'),
('五个方格','1 + 5 × 3 = 16','把每个方格看作一组'),
('每个方格贡献三根','总根数 = 1 + 3 × 个数','十个用 1 + 30 = 31 根')])]
for key,title,draw,steps in films:
    folder=tmp/key
    folder.mkdir(exist_ok=True,parents=True)
    frames=[]
    for i,(label,eq,res) in enumerate(steps):
        moving=(draw==fence and 1<=i<=3) or (draw==calendar and i==3) or (draw==match and 1<=i<=4)
        for k in (range(61) if moving else [60]):
            t=.5-.5*math.cos(math.pi*k/60)
            im=Image.new('RGB',(1920,1080),'#0c192b')
            d=ImageDraw.Draw(im)
            text(86,109,title,62)
            text(1820,109,f'0{i+1} / 06',36,teal,'rm')
            line(86,190,1834,190,'#304562',3)
            line(1060,260,1060,945,'#304562',3)
            draw(i,t)
            text(1120,345,label,48,soft)
            if k==60:
                text(1120,508,eq,50,gold)
                text(1120,652,res,46,teal)
            file=folder/f'{i}-{k}.png'
            im.save(file,compress_level=1)
            if i==0 and k==60:im.resize((960,540)).save(dest/(key+'.webp'))
            frames.append(f"file '{file.name}'\noption framerate 30\nduration {1/30 if k<60 else (8 if moving else 10)}\n")
    (folder/'timeline.txt').write_text(''.join(frames)+f"file '{file.name}'\n",encoding='ascii')
    subprocess.run([ff,'-v','error','-y','-f','concat','-safe','0','-i',folder/'timeline.txt','-vf','fps=30','-t','60','-pix_fmt','yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','18','-movflags','+faststart',dest/(key+'.mp4')],check=True)
    print(key,flush=True)
