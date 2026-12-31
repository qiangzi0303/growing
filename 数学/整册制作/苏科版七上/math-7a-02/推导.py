"""从项目根生成第 2 章推导。可在命令行指定要生成的片名。"""
import sys
from pathlib import Path
import os, subprocess, math, shutil
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
root=Path.cwd()
tmp=root/'.nmai/tmp/signed7-dec30'
dest=root/'app/src/main/assets/web/app-design/math-lesson-videos/math-7a-02'
dest.mkdir(parents=True,exist_ok=True)
ff=shutil.which('ffmpeg') or next((root/'.nmai/tmp/m7/encoder/imageio_ffmpeg/binaries').glob('ffmpeg*.exe'))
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
def sea(i,t):
    h=[0,0,2,-3,-3,-3][i]
    z=[0,0,0,0,1,1][i]
    if i==2:h=t*2
    if i==3:h=2-t*5
    if i==4:z=t
    surface=530-z*100
    d.rectangle((95,surface,960,921),fill='#0d3953')
    line(95,surface,960,surface,teal)
    text(135,surface-43,'水面 0 m',40,teal)
    line(490,251,490,900,white,9)
    for n in range(-3,3):
        y=530-100*n
        line(458,y,520,y,white,5)
        if t==1 or i not in [4]:
            text(560,y,str(n-int(z)) if n<=z else '+'+str(n),36,soft)
    y=530-100*h
    d.ellipse((468,y-22,512,y+22),fill=gold)
    if i>=2:
        line(680,surface,680,y,gold,7)
        if t==1:
            text(710,y,'标记点',40,gold)
    if i>=4:line(120,530,370,530,soft,3);text(130,575,'原水面',34,soft)
def axis(i,t):
    x=lambda n:615+64*n
    line(89,568,968,568,white)
    d.polygon([(986,568),(950,549),(950,587)],fill=white)
    for n in range(-8,6):
        line(x(n),548,x(n),568,white,4)
        text(x(n),619,str(n),34,white,'mm')
    text(x(-2),720,'起点 −2',41,soft,'mm')
    d.ellipse((x(-2)-13,555,x(-2)+13,581),fill=white)
    for j,sign,c,y in [(1,1,gold,426),(3,-1,teal,320)]:
        if i<j:continue
        a=x(-2)
        b=x(-2+5*sign*(t if i==j else 1))
        line(a,y,b,y,c,8)
        line(a,y,a,545,soft,2)
        line(b,y,b,545,c,3)
        d.ellipse((b-14,554,b+14,582),fill=c)
        if t==1 or i>j:text((a+b)/2,y-48,'5 个单位',39,c,'mm')
    if i>=4:text(536,863,'左右各一个，不能漏解',40,white,'mm')
films=[
('sea-level','标记点没动，为什么读数变了？',sea,[
('看水位尺上的金色点','水面是基准','每小格表示 1 米'),
('以水面为零','向上为正，向下为负','与水面齐平记作 0'),
('标记点移到水面上方','在水面以上 2 米','记作 +2 米'),
('移到水面下方并固定','在水面以下 3 米','记作 −3 米'),
('水面升高 1 米','零点跟着水面移动','现在低于水面 4 米'),
('同一点，基准不同','新读数是 −4 米','读数变化，位置未动')]),
('number-line','离 −2 恰好 5 个单位的点在哪里？',axis,[
('从 −2 开始','向右为正','相邻刻度相距 1 个单位'),
('先向右数五格','先走 2 格到 0','再走 3 格到 3'),
('找到第一个点','右侧的点表示 3','距离能确定方向吗？'),
('回到 −2，向左数五格','向左走，数字变小','另一个点表示 −7'),
('分别数格子检查','−7 到 −2 有 5 格','−2 到 3 也有 5 格'),
('距离相同，方向不同','两个答案：−7 和 3','若指定向右，只选 3')])]
def dots(x,y,c):
    d.ellipse((x-15,y-15,x+15,y+15),fill=c)

def ruler():
    x=lambda n:535+n*79
    line(90,608,970,608,white)
    d.polygon([(990,608),(950,590),(950,626)],fill=white)
    for n in range(-5,6):
        line(x(n),590,x(n),608,white,4)
        text(x(n),660,n,36,white,'mm')
    return x

def mirror(i,t):
    x=ruler()
    line(x(0),274,x(0),570,soft,3)
    r=4 if i<4 else (4*(1-t) if i==4 else 0)
    for sign,c in [(-1,gold),(1,teal)]:
        if sign>0 and i==0:continue
        n=sign*r*(t if i==1 and sign>0 else 1)
        dots(x(n),608,c)
        line(x(0),485,x(n),485,c,8)
        if r>3:text(x(n/2),430,'4 格',40,c,'mm')
    if i>=2 and i<=3:
        u=t if i==3 else 0
        b=math.pi*(1-u)
        d.arc((x(-4),292,x(4),924),180,360,fill=soft,width=3)
        dots(x(4*math.cos(b)),608-316*math.sin(b),gold)
    text(532,821,['点 A 在 −4','点 B 在 4','到原点一样远','绕原点转半圈','两点向原点靠拢','原点保持不动'][i],43,white,'mm')

def steps_path(i,t):
    x=ruler()
    for j,a,b,y,c in [(1,-3,0,470,teal),(2,0,2,470,teal),(4,2,-3,325,gold)]:
        if i<j:continue
        end=x(a+(b-a)*(t if i==j else 1))
        line(x(a),y,end,y,c,9)
        direction=1 if b>a else -1
        d.polygon([(end,y),(end-20*direction,y-16),(end-20*direction,y+16)],fill=c)
        text(x((a+b)/2),y-59,format(b-a,'+d'),42,c,'mm')
    dots(x(-3),608,gold)
    if i>=2:dots(x(2),608,teal)
    text(530,820,'清晨 −3 ℃' if i<2 else '清晨 −3 ℃      午间 2 ℃',44,white,'mm')

def product(i,t):
    for j in range(min(i+1,5)):
        y=306+j*126
        v=(j-2)*3
        c=gold if v<0 else teal
        text(118,y,'−3 × ('+str(2-j)+')',42)
        line(664,y-48,664,y+48,soft,3)
        line(664,y,664+37*v*(t if i==j else 1),y,c,16)
        text(1000,y,v,42,c,'rm')
    if i==5:text(553,951,'−6 + 6 = 0',44,teal,'mm')

def fold(i,t):
    n=[1,2,4,8,16,16][i]
    for k in range(n):
        y=868-k*35
        d.rounded_rectangle((180,y,180+(336*t if i>0 and k>=n/2 else 336),y+25),7,fill=teal if k<n/2 or not i else gold)
    text(752,542,str(n)+' 层',66,gold,'mm')
    text(752,655,'1' if i==0 else '2'+'¹²³⁴'[min(i,4)-1],59,white,'mm')

def priority(i,t):
    expr=['18 − 12 ÷ (−2)² × 3','18 − 12 ÷ 4 × 3','18 − 3 × 3','18 − 9','9','18 − 12 ÷ (4 × 3) = 17']
    for j in range(i+1):
        y=293+j*119
        c=gold if j==5 else teal if j==i else soft
        text(545,y,expr[j],51,c,'mm')
        if j==i:line(194,y+49,194+702*t,y+49,c,3)

films.extend([
('mirror','为什么距离相同，数却不同？',mirror,[
('先定位','A 表示 −4','到原点有 4 格'),
('向右找另一个点','B 表示 4','也相距 4 格'),
('只看距离','|−4| = |4|','绝对值都是 4'),
('绕原点旋转半圈','−4 落到 4 的位置','两个数互为相反数'),
('同时向原点移动','两段距离一起缩短','到原点时都为 0'),
('只剩一个位置','|0| = 0','0 的相反数是 0')]),
('steps','从 −3 ℃ 到 2 ℃，温度变了多少？',steps_path,[
('先标初温','清晨 −3 ℃','还要 3 格才到 0'),
('第一段升温','−3 + 3 = 0','先走到零点'),
('第二段升温','0 + 2 = 2','一共走了 5 格'),
('用减法算变化量','2 − (−3) = 2 + 3','向右 5 格，升高 5 ℃'),
('按原路返回','−3 − 2 = −5','向左 5 格，降低 5 ℃'),
('比较变化和路程','5 + (−5) = 0','一共移动了 10 格')]),
('product','为什么负数乘负数得正数？',product,[
('从两份负三出发','−3 + (−3) = −6','固定第一个因数'),
('少一份负三','−6 + 3 = −3','积增加 3'),
('再少一份','−3 + 3 = 0','积到达零点'),
('第二个因数变为 −1','0 + 3 = 3','积到达正半轴'),
('再减少 1','3 + 3 = 6','用分配律检验'),
('2 与 −2 的和是 0','−3 × [2 + (−2)] = 0','两项的积互为相反数')]),
('fold','连续对折四次，为什么有十六层？',fold,[
('从一层开始','初始层数为 1','每次对折层数翻倍'),
('第一次对折','1 × 2 = 2','两层'),
('第二次对折','2 × 2 = 4','四层'),
('第三次对折','2 × 2 × 2 = 8','八层'),
('第四次对折','2 × 2 × 2 × 2 = 16','十六层'),
('指数记录因数个数','2⁴ = 16','不是 2 × 4')]),
('priority','一个括号为什么能把 9 变成 17？',priority,[
('先找最外层减号','18 减去整个乘除项','留住前面的 18'),
('先乘方','(−2)² = 4','负号属于底数'),
('乘除同级','12 ÷ 4 = 3','从左往右'),
('再乘 3','3 × 3 = 9','右边这一项算完了'),
('最后相减','18 − 9 = 9','原式的值为 9'),
('改成除以整个乘积','12 ÷ (4 × 3) = 1','改题后才等于 17')])])
for key,title,draw,steps in films:
    if sys.argv[1:] and key not in sys.argv[1:]:continue
    folder=tmp/key
    folder.mkdir(exist_ok=True,parents=True)
    frames=[]
    for i,(label,eq,res) in enumerate(steps):
        moving=i in {'sea-level':[2,3,4],'number-line':[1,3],'mirror':[1,3,4],'steps':[1,2,4],'fold':[1,2,3,4]}.get(key,range(6))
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
