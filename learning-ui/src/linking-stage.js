// All poses are sampled from playback time so pausing and replaying give identical frames.
const {sin,cos,PI,abs}=Math, ink='#172237',cream='#fff8e5',gold='#ffcc41',red='#f45046',mint='#76e2bc';
const limit=x=>Math.max(0,Math.min(x,1));
const sets=['午夜餐厅','售后服务','急诊室','免单风波','时光机','毕业考'];
const signs=['今天只接待一位','鼻子已下线','上学期限定款','面包硬度测试','当——！','终身会员','脸色请看这里','电量不足','心跳加速中','生产时间 20:30','请保持安静','账单 ¥ 99,999','雕像禁止说话','病假申请','今天免单！','现在 NOW','过去 THEN','看，还是看起来？','谁在游泳？','请老师保持冷静'];
export function drawStage(c,i,mode,t,role,caption,focus,shot=0){
 const W=960,H=540,act=i<5?0:i<10?1:i<13?2:i<15?3:i<17?4:5;
 const win=['cool','relief','lucky'].includes(mode),fail=['miss','rage','launch'].includes(mode);
 const moon=mode==='launch'&&t>4.5;
 const bg=moon?'#242345':win?'#ffda62':fail?'#ff8973':['#ffdcad','#f9d6d0','#c3eee6','#bfe3f2','#d7ceff','#ffdf99'][act];
 c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);c.lineCap='round';c.lineJoin='round';
 const fill=color=>{c.fillStyle=color;c.fill()};
 const stroke=(width,color=ink)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke()};
 function path(...pts){c.beginPath();for(let j=0;j<pts.length;j+=2)j?c.lineTo(pts[j],pts[j+1]):c.moveTo(pts[j],pts[j+1]);}
 function poly(color,...pts){path(...pts);c.closePath();fill(color);stroke(4)}
 function box(x,y,w,h,r,color,edge=0){c.beginPath();c.roundRect(x,y,w,h,r);fill(color);if(edge)stroke(edge)}
 function dot(x,y,r,color,edge=0,ry=r){c.beginPath();c.ellipse(x,y,r,ry,0,0,2*PI);fill(color);if(edge)stroke(edge)}
 function txt(s,x,y,size,color=ink,max=900){c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px "Microsoft YaHei", Arial, sans-serif';c.fillText(s,x,y,max)}
 function star(x,y,r,color){c.save();c.translate(x,y);c.rotate(t*2);path(0,-r,r*.24,-r*.25,r,0,r*.24,r*.25,0,r,-r*.24,r*.25,-r,0,-r*.24,-r*.25);fill(color);c.restore()}
 c.save();box(0,0,W,H,0,bg);
 if(win||fail){
  for(let j=0;j<23;j++){
   const a=j*2*PI/23+t*.14;
   path(460,285,460+750*cos(a),285+750*sin(a),460+750*cos(a+.1),285+750*sin(a+.1));fill(moon?'#ffffff07':'#ffffff36');
  }
  for(let j=0;j<29;j++)star((j*211)%960,(j*83+42*t)%460,5+j%11,j%2?cream:moon?gold:ink);
 }else{
  for(let j=0;j<960;j+=48)for(let k=20;k<440;k+=48)dot(j,k,2,'#17223720');
  if(act<2){
   for(let j=0;j<16;j++)box(j*60,-8,60,82,20,j%2?cream:red,3);
   for(const x of [69,891]){path(x,70,x,137);stroke(4);dot(x,151,20,gold,4);box(x-35,128,70,25,[20,20,4,4],ink)}
  }else if(act<4){
   for(const x of [83,880]){box(x-44,100,88,88,18,cream,4);box(x-10,115,20,58,3,red);box(x-29,134,58,20,3,red)}
   path(0,230);for(let x=0;x<960;x+=4){const n=(x+120*t)%160;c.lineTo(x,230+(n>95&&n<125?sin((n-95)*.21)*32:0))}stroke(4,'#37867b66');
  }else if(act===4){
   for(const x of [119,840]){dot(x,211,90,cream,5);for(let j=0;j<12;j++)dot(x+76*cos(j*PI/6),211+76*sin(j*PI/6),4,ink);
    path(x+44*cos(t),211+44*sin(t),x,211,x+60*cos(-3*t),211+60*sin(-3*t));stroke(7)}
  }else{box(18,80,924,275,8,'#275952',8);for(let j=0;j<9;j++)star(47+j*110,157+40*sin(j),10,'#acd8bc')}
 }
 box(0,375,960,100,0,moon?'#a6a2c1':win?'#f3ab44':fail?'#ea685b':'#fff5df',0);
 path(0,375,960,375);stroke(4);
 if(moon){dot(102,156,62,'#52aee8',5);dot(118,145,29,mint);dot(311,396,91,'#777291',0,14)}
 const panic=mode==='rage'&&t<2.2;
 if(panic)c.translate(6*sin(t*62),5*cos(t*55));
 const lesson=role==='读'||role==='讲'||mode==='explain'||mode==='ending';
 const banner=moon?'月球分校 · 开课':win?({cool:'一遍过！  +5',relief:'稳住了！  +3',lucky:'压线过关！  +1'})[mode]:fail?({miss:'等等？！',rage:'冷静！冷静！',launch:'准备起飞……'})[mode]:lesson?focus:signs[i];
 box(174,40,620,99,16,ink);
 box(168,33,620,99,16,cream,5);
 const family=i<5?'五感':i<10?'五变':i<13?'三保持':i<15?'二像':i<17?'一是':'综合辨析';
 txt(sets[act]+'   /   '+family+'   /   '+String(i+1).padStart(2,'0'),478,58,20,'#94511b');
 if(mode==='scene'&&lesson){
  const verb=['looks','smells','tastes','feels','sounds','became','turns','getting','grows','went','keep','Stay','remained','seems','appears','am','was','looks','is','In danger'][i];
  c.font='bold 39px "Microsoft YaHei",Arial,sans-serif';
  const width=c.measureText(banner).width;
  c.save();c.translate(478,99);c.scale(Math.min(1,572/width),1);
  for(const word of i===15?['am','is','are']:i===16?['was','were']:[verb]){
   const left=c.measureText(banner.slice(0,banner.indexOf(word))).width-width/2;
   box(left-3,-21,c.measureText(word).width+6,43,6,gold);
  }
  txt(banner,0,0,39,ink,width+1);c.restore();
 }else txt(banner,478,99,42,ink,568);
 function actor(who,x,foot,scale=1){
  const black=who==='黑',teacher=who==='师',white=who==='白',speaking=role===who||teacher&&'惊稳讲急沉怒'.includes(role);
  const cool=black&&mode==='cool',walk=cool?limit((t-2.6)*.72):0,shrug=cool?limit((t-.85)*3)*(1-walk):0;
  const launch=black&&mode==='launch'?limit((t-2.8)*.69):0;
  const tumble=black&&panic,flip=black&&i===14&&role==='黑'&&!win&&!fail?limit((t-.3)/1.35):0;
  const jump=black&&mode==='lucky'?abs(sin(5*t))*57:0;
  const impact=black&&mode==='miss'&&t<1.6?abs(sin(10*t)):0;
  const step=walk?sin(t*13):0;
  x+=walk*210+launch*420+(tumble?95*sin(t*10):0);
  foot-=jump+impact*40+abs(step)*7+launch*launch*540+4*flip*(1-flip)*102;
  if(moon&&black){x=350;foot=385;scale=.82}
  if(tumble)foot-=abs(sin(t*10))*95;
  if(white&&i===7)scale*=1-.15*abs(sin(t));
  dot(x,402,74*scale,'#18223328',0,10);
  c.save();c.translate(x,foot-108*scale);c.scale(scale,scale);
  c.rotate(moon?0:tumble?t*12:launch*10+flip*PI*2+impact*.24);
  const bob=4*sin(t*3+x*.004)+(speaking?4*sin(t*10):0);
  for(const side of [-1,1]){
   const fx=side*(36+step*27),fy=108-Math.max(0,side*step)*26;
   path(0,36+bob,side*21+step*12,69,fx,fy,fx+side*13,fy);stroke(10);
  }
  c.translate(0,bob);
  path(0,36,0,-33);stroke(12);
  if(teacher)poly(red,-7,-24,7,-24,11,19,0,32,-10,19);
  for(const side of [-1,1]){
   const gest=speaking||teacher&&fail||tumble;
   const high=teacher?side===-1:side===1;
   const pose=gest&&high?1:0;
   const wave=pose*15*sin(t*7);
   const handX=side*(62+23*shrug+pose*16)-step*26;
   const handY=41-93*shrug-91*pose*(1-shrug)+wave;
   path(0,-22,side*38,14-24*shrug,handX,handY);stroke(9);
   dot(handX,handY,9,cream,4,shrug?5:9);
   if(shrug){path(handX-side*15,handY-5,handX+side*12,handY-5);stroke(6)}
   if(teacher&&high&&mode==='launch'&&t>2.65&&t<3.25){path(0,34,-78,30,-134,-16);stroke(11)}
  }
  c.translate(0,-78);
  c.rotate(shrug*.27*sin((t-1)*7.5)+(speaking?.08*sin(t*6):.025*sin(t*2)));
  const angry=teacher&&(fail||role==='怒'||role==='急');
  dot(0,0,51,white&&i===6?'#96da77':angry?'#ff8467':'#fffdf5',7);
  if(black){
   box(-43,-55,86,22,7,cream,5);
   for(const dx of [-29,0,29])dot(dx,-65+abs(dx)*.25,22,cream,4);
   box(-30,-65,60,19,4,cream);
   box(-43,41,86,11,6,red,3);
  }
  if(teacher){poly(ink,-44,-27,-61,-62,-22,-51,-22,-78,0,-55,27,-72,25,-48,53,-50,44,-23,17,-40,-9,-31,-22,-39)}
  const blink=(t+scale)%3.1<.12;
  for(const d of [-1,1]){
   dot(d*19,-4,6,ink,0,blink?1:10);
   if(teacher){box(d*22-19,-19,38,32,8,'#e4f4ff33',5);path(-4,-7,4,-7);stroke(5)}
   if(angry||white&&i<10){path(d*8,-20,d*33,angry?-31:-14);stroke(5)}
   if(!teacher)dot(d*33,13,7,'#ffab91',0,4)
  }
  if(cool){
   const dy=-110*(1-limit(t*1.55));
   path(-46,dy-10,46,dy-10);stroke(6);
   for(const d of [-1,1]){box(d*21-19,dy-13,38,25,[4,4,12,12],ink);path(d*21-8,dy+4,d*21+1,dy-7);stroke(4,cream)}
   if(t>.55&&t<1.18)star(35,dy-10,17*sin(5*(t-.55)),gold);
  }
  if(teacher&&mode==='cool'){
   path(-14,25,0,25,12,23+3*sin(t*40));stroke(5);
   for(const d of [-1,1]){
    const split=limit((t-1.8)*6);
    path(-62+d*split*3,111,-62+d*(24+split*8),111+split*12);stroke(10);stroke(6,cream);
   }
   if(t>1.8&&t<2.25)star(-62,107,19,red);
  }else if(speaking&&!shrug)dot(0,25,13,ink,0,3+abs(11*sin(t*13)));
  else{c.beginPath();c.moveTo(-15,22);c.quadraticCurveTo(1,(angry||white&&i<10||black&&fail)?7:41,16,cool?16:22);stroke(5)}
  if(black&&(mode==='relief'||impact))for(let j=0;j<3;j++)dot(52+8*j,4+((t*70+j*16)%52),4,'#409ada',1,7);
  if(impact)for(let j=0;j<4;j++)star(74*cos(t*7+j*1.57),-100+13*sin(t*7+j*1.57),15,gold);
  c.restore();
 }
 if(win||fail){
  actor('黑',win?304:409,405,1.02);actor('师',730,409,1.04);
  if(mode==='miss'&&t<1.65){
   const flick=abs(sin(10*t));
   c.beginPath();c.moveTo(649,277+15*sin(t*7));c.quadraticCurveTo(561,187,470,169+107*flick);stroke(6,'#794229');
   if(flick>.82)star(470,258,39,cream);
  }
  if(mode==='miss'&&t<1.65){txt('啪！',202,255+20*sin(t*14),63,ink);star(528,243,32,gold)}
  if(panic)for(let j=0;j<7;j++)dot(283+43*j,382+sin(j+t*20)*13,25,cream,3);
  if(mode==='launch'&&t>2.9&&t<4.4)star(490,252,61,gold);
 }else{
  const lead=role==='黑'?0:role==='白'?1:2;
  actor('黑',155,406,lead===0?1:.84);
  actor('白',554,409,lead===1?1.05:.93);
  actor('师',816,402,lead===2?1.04:.87);
  c.save();c.translate(355,343);
  if(i<10){
   box(-56,9,13,57,3,ink);box(43,9,13,57,3,ink);box(-89,-5,178,17,7,'#9e613f',4);
   if(i===9){box(-34,-114,68,107,6,cream,5);box(-34,-93,68,55,0,'#89ccf9');txt('MILK',0,-63,22);txt('20:30',0,-22,18)}
   else if(i===3||i===4){
    c.translate(0,i===4?-abs(sin(t*3))*85:-4);c.rotate(.1*sin(t*3));
    box(-65,-55,130,49,25,'#e79d3e',5);for(let j=-1;j<2;j++){path(j*28-7,-47,j*28+5,-31);stroke(7,cream)}
    if(i===4)txt('♪',75,-56,40);
   }else{
    box(-68,-74,136,67,9,'#e98946',5);box(-68,-46,136,13,0,cream);
    box(-68,-81,136,24,10,'#ff8ca2',4);
    for(let j=-1;j<2;j++){dot(39*j,-92,13,red,3);path(39*j,-102,39*j+6,-113);stroke(4,'#247756')}
    if(i===1||i===2)for(let j=0;j<3;j++){c.beginPath();c.moveTo(-32+j*31,-118);c.bezierCurveTo(4+j*28,-139,-67+j*31,-148,-35+j*30+sin(t*6)*14,-171);stroke(6,'#64904e')}
    if(i===7){box(-50,-163,100,28,4,cream,4);box(-46,-159,10+10*abs(sin(t*3)),20,2,red)}
   }
  }else if(i<15){
   box(-80,-110,160,111,12,ink,4);path(-73,-56);
   for(let x=-72;x<=72;x+=2){const y=(x+1000+t*(i===11?230:90))%76;c.lineTo(x,-56+(y<21?sin(y*.30)*29:0))}stroke(4,mint);
   txt(i===11?'¥ 99,999':i===14?'FREE':'♥  '+Math.round(92+10*sin(t*4)),0,-19,21,cream);
  }else{
   c.rotate(.05*sin(t*2));
   box(-93,-117,186,115,7,'#214744',5);
   txt(['am  is  are','was  were','look at','S + V + P','keep calm'][i-15],0,-61,31,gold,166);
  }
  c.restore();
  if(i===9&&shot===1){box(0,135,960,281,0,'#17193977');star(362,226,21,cream)}
 }
 c.restore();
 box(0,433,960,107,0,ink);
 const name=role==='黑'?'小黑':role==='白'?'小白':role==='读'?'EN':'老师';
 box(16,461,98,49,12,role==='黑'?gold:role==='白'?mint:cream);
 txt(name,65,487,26);
 const lines=[];
 let line='';
 c.font='bold 28px "Microsoft YaHei",Arial,sans-serif';
 for(const ch of caption){
  if(c.measureText(line+ch).width>787&&role!=='读'){
   const split=Math.max(...['。','？','！','，'].map(mark=>line.lastIndexOf(mark)))+1;
   const cut=split>line.length*.5?split:line.length;
   lines.push(line.slice(0,cut));line=line.slice(cut);
  }
  line+=ch;
 }
 if(line)lines.push(line);
 lines.forEach((s,n)=>txt(s,529,487+(n-(lines.length-1)/2)*(lines.length>2?31:40),lines.length>2?24:28,cream,790));
}
