/* Reviewed Word figures rebuilt as vector geometry. Coordinates are in mathematical units. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GrowingMathSourceFigures=factory();})(globalThis,()=>{
 'use strict';
 const figures=Object.create(null),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function drawing(bounds,{width=440,height=300,axes=true}={}){
  const [xmin,xmax,ymin,ymax]=bounds,pad=38,scale=Math.min((width-2*pad)/(xmax-xmin),(height-2*pad)/(ymax-ymin));
  const left=(width-(xmax-xmin)*scale)/2,top=(height-(ymax-ymin)*scale)/2;
  const p=([x,y])=>[left+(x-xmin)*scale,top+(ymax-y)*scale];
  let body='';
  function path(points,close=false,dashed=false){body+=`<path d="M${points.map(p).join('L')}${close?'Z':''}"${dashed?' stroke-dasharray="4 4"':''}/>`;}
  function shade(points){body+=`<path d="M${points.map(p).join('L')}Z" fill="currentColor" fill-opacity=".14"/>`;}
  function text(point,label,dx=0,dy=-12,size=22){const [x,y]=p(point);body+=`<text x="${x+dx}" y="${y+dy}" text-anchor="middle" fill="currentColor" stroke="none" font-size="${size}">${esc(label)}</text>`;}
  function point(at,label,dx=0,dy=-12){const [x,y]=p(at);body+=`<circle cx="${x}" cy="${y}" r="2.4" fill="currentColor" stroke="none"/>`;if(label)text(at,label,dx,dy);}
  function arrow(a,b){path([a,b]);const u=p(a),v=p(b),angle=Math.atan2(v[1]-u[1],v[0]-u[0]);body+=`<path d="M${v[0]-7*Math.cos(angle-.45)},${v[1]-7*Math.sin(angle-.45)}L${v}L${v[0]-7*Math.cos(angle+.45)},${v[1]-7*Math.sin(angle+.45)}"/>`;}
  if(axes){arrow([xmin,0],[xmax,0]);arrow([0,ymin],[0,ymax]);text([xmax,0],'x',13,5);text([0,ymax],'y',-12,-8);text([0,0],'O',-13,18);}
  return {path,shade,text,point,arrow,svg:title=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" font-family="Georgia, 'Times New Roman', serif" font-size="22">${body}</g></svg>`};
 }
 function add(id,title,bounds,draw,options){const d=drawing(bounds,options);draw(d);figures['ms26-'+id]={title,svg:d.svg(title)};}
 add('14-1-1','线段 AB 平移到 CD',[-3,5,-1,4],d=>{d.path([[1,0],[4,2]]);d.path([[-2,1],[1,3]]);d.point([1,0],'A',0,21);d.point([4,2],'B',12,-6);d.point([-2,1],'C',-12,8);d.point([1,3],'D',12,-6);});
 add('14-3-1','第一象限内的线段 PQ',[-1,6,-1,6],d=>{d.path([[1,5],[5,2]]);d.point([1,5],'P');d.point([5,2],'Q',12,8);});
 // The robot photograph is a decorative illustration, not a mathematical condition.
 // This direction diagram preserves the stated convention without showing the answer.
 add('20-1-1','机器人移动方向：向右、向前',[-1,4,-1,3],d=>{d.text([4,0],'向右',-25,27);d.text([0,3],'向前',30,0);});
 add('20-15-1','直角三角形 ABC，BC 在 x 轴上',[-3,2,-1,3],d=>{d.path([[1,2],[-2,0],[1,0]],true);d.path([[.8,0],[.8,.2],[1,.2]]);d.point([1,2],'A');d.point([-2,0],'B',0,21);d.point([1,0],'C',10,21);});
 add('19-6-1','线段 AB 平移到 A₁B₁',[-4,4,-3,5],d=>{d.path([[-3,1],[-1,-2]]);d.path([[1,4],[3,1]]);d.point([-3,1],'A');d.point([-1,-2],'B');d.point([1,4],'A₁');d.point([3,1],'B₁',15,4);});
 add('14-11-1','蚂蚁依次向上、向右、向下、向右行走',[-.5,7,-.8,2],d=>{
  let at=[0,0];const moves=[[0,1],[1,0],[0,-1],[1,0]];
  for(let i=1;i<=12;i++){const move=moves[(i-1)%4],next=[at[0]+move[0],at[1]+move[1]];d.arrow(at,next);d.point(next,'A'+String(i).replace(/\d/g,n=>'₀₁₂₃₄₅₆₇₈₉'[n]),0,next[1]? -13:24);at=next;}
 },{height:210});
 function twoPanels(){
  const one=drawing([-3,6,-1,5],{width:440,height:310}),two=drawing([-3,6,-1,5],{width:440,height:310});
  one.path([[0,2],[-2,0]]);one.path([[0,2],[4,0]]);one.point([0,2],'A',-14,-8);one.point([-2,0],'B',0,21);one.point([4,0],'C',0,21);one.text([1.5,-1],'图 1',0,29);
  two.path([[0,2],[4,0],[5,4]],true);two.point([0,2],'A',-14,-8);two.point([4,0],'C',0,21);two.point([5,4],'D',15,0);two.text([1.5,-1],'图 2',0,29);
  figures['ms26-12-21-1']={title:'平移前后的两幅坐标图',svg:`<div class="source-figure-pair">${one.svg('图 1：O、A、B、C')}${two.svg('图 2：三角形 ACD')}</div>`};
 }
 twoPanels();
 add('20-7-1','坐标平面中的三角形 ABC',[-3,3,-2,4],d=>{d.path([[1,3],[-2,-1],[2,-.4]],true);d.point([1,3],'A');d.point([-2,-1],'B',-12,15);d.point([2,-.4],'C',13,15);});
 add('13-2-3','点 B 关于直线 OA 的对称点 B′',[-.5,3,-.5,2.3],d=>{d.path([[0,0],[2.7,1.35]]);d.point([2,1],'A');d.point([2,0],'B',0,21);d.point([1.2,1.6],'B′');});
 add('19-16-1','长方形 AOBC 沿 AB 翻折',[-.4,2.5,-1,1.6],d=>{d.path([[0,0],[2,0],[2,1],[0,1]],true);d.path([[0,1],[2,0]]);d.path([[0,1],[1.2,-.6],[2,0]]);d.point([0,1],'A',-14,-8);d.point([2,0],'B',10,19);d.point([2,1],'C',12,-8);d.point([1.2,-.6],'D',0,21);d.point([.75,0],'E',-5,22);});
 add('14-4-2','矩形 OABC 沿 AD 翻折，O 落到 E',[-1.5,12,-1.5,10],d=>{d.path([[0,0],[10,0],[10,8],[0,8]],true);d.path([[10,0],[0,5],[4,8],[10,0]]);d.point([10,0],'A',5,21);d.point([10,8],'B');d.point([0,8],'C',-14,0);d.point([0,5],'D',-14,0);d.point([4,8],'E');});
 add('02-23-1','方格中的三角形 ABC',[-.5,4.5,-.5,3.5],d=>{for(let x=0;x<=4;x++)d.path([[x,0],[x,3]],false,true);for(let y=0;y<=3;y++)d.path([[0,y],[4,y]],false,true);d.path([[2,3],[0,1],[3,2]],true);d.point([2,3],'A');d.point([0,1],'B',-15,7);d.point([3,2],'C',16,0);},{axes:false});
 add('05-5-1','渔船向东航行，海岛位于北偏东三十度方向',[-2,14,-3,21],d=>{d.arrow([0,0],[0,20]);d.arrow([0,0],[13,0]);d.path([[0,0],[10,10*Math.sqrt(3)]]);d.point([0,0],'B',-13,20);d.point([10,0],'C',0,24);d.point([10,10*Math.sqrt(3)],'A',13,-5);d.text([0,20],'北',0,-12);d.text([13,0],'东',16,5);d.text([1.5,7],'30°',8,0);d.text([5,0],'10 海里',0,27);},{axes:false});
 add('08-4-1','数轴上 A 在零左侧，B 在一右侧',[-1.5,3,-.4,.4],d=>{d.arrow([-1.5,0],[3,0]);for(const [x,label] of [[-1,'A'],[0,'0'],[1,'1'],[2.5,'B']]){d.path([[x,0],[x,.1]]);d.text([x,0],label,0,26);}},{axes:false,height:130});
 add('08-16-1','边长为一的三乘三网格和格点三角形',[-.5,3.5,-.5,3.5],d=>{for(let n=0;n<=3;n++){d.path([[n,0],[n,3]],false,true);d.path([[0,n],[3,n]],false,true);}d.path([[1,3],[0,1],[3,2]],true);d.point([1,3],'A');d.point([0,1],'B',-17,7);d.point([3,2],'C',18,5);},{axes:false});
 add('08-23-1','长方形中并排放置面积为二十和二十五的正方形纸片',[-.5,10,-.5,5.5],d=>{const s=Math.sqrt(20),w=s+5;d.path([[0,0],[w,0],[w,5],[0,5]],true);d.shade([[0,0],[s,0],[s,s],[0,s]]);d.shade([[s,0],[w,0],[w,5],[s,5]]);d.text([s/2,s/2],'20',0,7);d.text([s+2.5,2.5],'25',0,7);for(const [at,label,dx,dy] of [[[0,5],'A',-10,-10],[[0,0],'B',-12,24],[[w,0],'C',12,24],[[w,5],'D',12,-10]])d.point(at,label,dx,dy);},{axes:false});
 add('08-24-1','等腰三角形内作角平分线 BD 和垂线 DH',[-.3,3.8,-.7,1.4],d=>{const h=Math.sqrt(3),A=[h,1],B=[0,0],C=[2*h,0],D=[h+h/(1+h),h/(1+h)],H=[D[0],0],E=[.8*h/2,.4],F=[.8,0],O=[1.15*Math.cos(Math.PI/12),1.15*Math.sin(Math.PI/12)],G=[D[0],-.45],M=[D[0]-.5,0],N=[D[0]+.5,0];d.path([A,B,C],true);d.path([B,[D[0]+.5,(D[0]+.5)*Math.tan(Math.PI/12)]]);d.path([D,G]);d.path(Array.from({length:25},(_,i)=>[.8*Math.cos(-.15+i*.85/24),.8*Math.sin(-.15+i*.85/24)]));d.path([ [H[0]-.09,0],[H[0]-.09,.09],[H[0],.09] ]);for(const [at,label,dx,dy] of [[A,'A',0,-14],[B,'B',-16,18],[C,'C',14,18],[D,'D',8,-15],[H,'H',16,12],[E,'E',-17,-9],[F,'F',-8,24],[O,'O',-2,-17],[M,'M',-12,24],[N,'N',12,24],[G,'G',0,23]])d.point(at,label,dx,dy);},{axes:false,height:300});
 add('08-47-1','以原点为圆心、半径为二的上半圆',[-3,3,-1.2,2.8],d=>{d.path(Array.from({length:81},(_,i)=>[2*Math.cos(i*Math.PI/80),2*Math.sin(i*Math.PI/80)]));for(const x of [-2,-1,1,2]){d.path([[x,0],[x,.1]]);d.text([x,0],String(x),0,22);}d.text([0,2],'2',-17,5);});
 add('08-48-1','三角形 ABC 的边 a、b、c 分别对角 A、B、C',[-.5,7,-.5,6],d=>{const A=[0,0],C=[6,0],B=[5,2*Math.sqrt(6)];d.path([A,B,C],true);d.point(A,'A',-13,19);d.point(B,'B',0,-14);d.point(C,'C',14,19);d.text([2.5,Math.sqrt(6)],'c = 7',-28,0);d.text([5.5,Math.sqrt(6)],'a = 5',30,0);d.text([3,0],'b = 6',0,24);},{axes:false});
 // Word originals checked before these native diagrams were reconstructed.
 function grid(d,xmin,xmax,ymin,ymax){
  for(let x=xmin;x<=xmax;x++){if(x)d.path([[x,ymin],[x,ymax]],false,true);if(x)d.text([x,0],String(x),0,17,14);}
  for(let y=ymin;y<=ymax;y++){if(y)d.path([[xmin,y],[xmax,y]],false,true);if(y)d.text([0,y],String(y),-13,5,14);}
 }
 function panels(id,title,specs){figures['ms26-'+id]={title,svg:`<div class="source-figure-pair">${specs.map(([bounds,draw,label,options])=>{const d=drawing(bounds,options);draw(d);return d.svg(label||title);}).join('')}</div>`};}
 add('06-23-1','表示不等式解集的空数轴',[-5.5,4.5,-.5,.5],d=>{d.arrow([-5.5,0],[4.5,0]);for(let i=-5;i<=4;i++){d.path([[i,0],[i,.12]]);d.text([i,0],String(i),0,24,18);}},{axes:false,height:150});
 add('19-2-1','棋盘上兵、炮、帅的位置',[-7.3,1.3,-1.3,3.5],d=>{for(let x=-7;x<=1;x++)d.path([[x,-1],[x,3]]);for(let y=-1;y<=3;y++)d.path([[-7,y],[1,y]]);for(const [p,name] of [[[-1,3],'兵'],[[-5,1],'炮'],[[-3,0],'帅']]){d.path(Array.from({length:41},(_,i)=>[p[0]+.37*Math.cos(i*Math.PI/20),p[1]+.37*Math.sin(i*Math.PI/20)]));d.text(p,name,0,7);}},{axes:false});
 add('19-4-1','用角度和距离表示位置',[-4.7,4.7,-4.5,4.6],d=>{const polar=(r,a)=>[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180)];for(let r=1;r<=4;r++)d.path(Array.from({length:97},(_,i)=>polar(r,i*360/96)),true,true);for(const a of [0,60,90,150,-15,-45,-120])d.path([[0,0],polar(4.4,a)]);d.point([0,0],'O',-15,20);for(const [name,r,a,dx,dy] of [['A',4,0,0,24],['B',1,90,-18,-3],['C',4,-15,12,18],['D',4,150,-14,-7],['E',3,-45,16,16],['F',2,-120,-16,16],['G',2,60,16,0]])d.point(polar(r,a),name,dx,dy);for(let r=1;r<=4;r++)d.text([r,0],String(r),0,-8,16);d.text([1,-4.4],'距离单位：km',0,21,18);},{axes:false,height:380});
 add('19-5-1','两相交直线 l₁ 和 l₂',[-3,3,-1.2,1.2],d=>{d.path([[-3,-.9],[3,.9]]);d.path([[-3,1],[3,-1]]);d.text([3,.9],'l₁',12,0);d.text([3,-1],'l₂',12,0);d.point([0,0],'O',0,24);},{axes:false,height:200});
 add('19-9-1','质点依次向上、左、下、右运动',[-2,4,-3,4],d=>{const pts=[[1,0],[1,1],[-1,1],[-1,-2],[3,-2],[3,3]];d.path(pts);pts.forEach((p,i)=>d.point(p,'P'+'₀₁₂₃₄₅'[i],i===2?-16:13,i===0||i===3||i===4?22:-12));});
 add('19-10-1','直线 MN 顺时针旋转四十五度到 ML',[-1,8.5,-8,8],d=>{const M=[5,5],N=[7,0],L=[0,-20/3];d.path([[3.9,7.75],[8.1,-2.75]]);d.path([[-.5,-47/6],[6.25,95/12]]);d.path([L,N]);d.point(M,'M',17,0);d.point(N,'N',16,-8);d.point(L,'L',-14,8);});
 add('19-12-1','冰壶在坐标平面中的位置',[-4,4,-4,4],d=>{for(const r of [.6,1.2,2,3])d.path(Array.from({length:97},(_,i)=>[r*Math.cos(i*Math.PI/48),r*Math.sin(i*Math.PI/48)]),true);for(const [p,label] of [[[-1.25,1.45],'黄'],[[2.3,1.9],'红'],[[.75,-1.2],'红'],[[-.65,-2.6],'黄']]){d.path(Array.from({length:41},(_,i)=>[p[0]+.47*Math.cos(i*Math.PI/20),p[1]+.47*Math.sin(i*Math.PI/20)]));d.text(p,label,0,6,18);}},{height:360});
 add('19-14-1','三条边各八等分的三角坐标网格',[-1,9,-1.2,8],d=>{const h=4*Math.sqrt(3),coord=(a,b)=>[8-b-a/2,a*h/8];d.path([[0,0],[8,0],[4,h]],true);for(let k=0;k<=8;k++){d.path([coord(k,0),coord(k,8-k)],false,true);d.path([coord(0,k),coord(8-k,k)],false,true);d.path([coord(0,k),coord(k,0)],false,true);d.text([k/2,k*h/8],String(k),-14,4,14);d.text([4+k/2,h-k*h/8],String(k),14,4,14);d.text([8-k,0],String(k),0,20,14);}d.arrow([-.7,1],[2.5,6.5]);d.arrow([5.5,6.7],[8.5,1.5]);d.arrow([6.5,-.8],[1.8,-.8]);for(const [a,b,name] of [[1,5,'A'],[4,1,'B'],[3,2,'C']])d.point(coord(a,b),name,12,18);},{axes:false,height:380});
 add('19-15-1','横跳和竖跳的坐标增量',[-1,5,-1,5],d=>{grid(d,-1,5,-1,5);d.arrow([1,0],[3,1]);d.arrow([1,0],[2,2]);d.point([1,0],'P₀',0,26);d.point([3,1],'Q₁',15,-10);d.point([2,2],'Q₂',15,-10);});
 add('19-17-1','两条垂直乡间公路与景点 A、B',[-.7,7,-.7,5],d=>{const A=[2,4],B=[6,1],C=[3,0],D=[0,1.4];d.path([A,B,C,D],true);d.point(A,'A');d.point(B,'B',16,3);d.point(C,'C',0,24);d.point(D,'D',-17,0);});
 add('19-18-1','沿角平分线依次放置的直角四边形',[-.3,3.2,-.3,2.8],d=>{d.path([[0,0],[2.5,2.5]]);d.text([2.5,2.5],'M',14,-5);for(let n=1;n<=3;n++){const t=n/2,A=[1.2*t,0],B=[t,t],C=[0,.8*t],s='₀₁₂₃'[n];d.path([A,B,C]);d.point(A,'A'+s,0,25);d.point(B,'B'+s,16,4);d.point(C,'C'+s,-23,0);const u=[.2,-1],v=[-1,-.2],len=Math.hypot(...u),k=.09/len;d.path([[B[0]+u[0]*k,B[1]+u[1]*k],[B[0]+(u[0]+v[0])*k,B[1]+(u[1]+v[1])*k],[B[0]+v[0]*k,B[1]+v[1]*k]]);}});
 add('19-20-1','平移后的三角形 A′B′C′',[-5,5,-5,5],d=>{grid(d,-5,5,-5,5);d.path([[-1,1],[1,-3],[4,-1]],true);d.point([-1,1],'A′',-18,-7);d.point([1,-3],'B′',0,25);d.point([4,-1],'C′',15,15);},{height:380});
 add('19-21-1','坐标网格中的点 B',[-7,6,-7,6],d=>{grid(d,-7,6,-7,6);d.point([-3,4],'B');},{height:400});
 add('19-22-1','供描点的空白坐标网格',[-5,5,-5,5],d=>grid(d,-5,5,-5,5),{height:380});
 const drawABCH=(d,withOH)=>{const A=[4,0],B=[0,-4],C=[-2,0],H=[-.8,-2.4],P=[0,-2];d.path([A,B,C]);d.path([A,H]);if(withOH)d.path([[0,0],H]);for(const [p,label,dx,dy] of [[A,'A',0,-12],[B,'B',-14,12],[C,'C',-8,-12],[H,'H',-16,8],[P,'P',15,15]])d.point(p,label,dx,dy);};
 panels('19-23-1','等腰直角三角形与垂线',[ [[-3,5,-5,1],d=>drawABCH(d,false),'图1'],[[-3,5,-5,1],d=>drawABCH(d,true),'图2'] ]);
 panels('19-24-1','等腰直角三角形的折叠与角平分线',[
  [[-4,3,-4,5],d=>{const A=[-3,0],B=[0,4],C=[1,-3];d.path([A,B,C],true);d.point(A,'A',-12,-12);d.point(B,'B',-15,-5);d.point(C,'C',15,8);d.point([0,-2.25],'P',-15,5);},'图①'],
  [[-3,4,-3,5],d=>{const A=[-2,0],B=[0,4],C=[2,-2],P=[0,-1],E=[4/3,0];d.path([A,B,C],true);d.path([P,[3,0],C]);for(const [p,label,dx,dy] of [[A,'A',-10,-10],[B,'B',-15,0],[C,'C',15,10],[P,'P',-15,5],[E,'E',0,-12],[[3,0],'P′',5,-12]])d.point(p,label,dx,dy);},'图②'],
  [[-2.5,3.5,-2.5,5],d=>{const u=4*(Math.SQRT2-1),A=[-u,0],B=[0,4],C=[4-u,-u],P=[0,-u*u/4];d.path([A,B,C],true);d.point(A,'A',-12,-12);d.point(B,'B',-15,0);d.point(C,'C',15,8);d.point(P,'P',-16,14);},'图③']
 ]);
 panels('19-26-1','坐标轴上的等距点及四分之一平面内垂线',[
  [[-6,2,-1,5],d=>{d.path([[-4,0],[-4,1],[0,0]]);d.point([-4,0],'A',0,24);d.point([-4,1],'P',-15,-5);},'图1'],
  [[-7,4,-3,7],d=>{const A=[-4,0],B=[0,4],G=[-6,-2],H=[2,6],D=[2,-2];d.path([G,H,D,G]);d.path([G,[0,0],H]);for(const [p,label,dx,dy] of [[A,'A',0,-12],[B,'B',-15,0],[G,'G',-15,8],[H,'H',12,-9],[D,'D(m,n)',22,23]])d.point(p,label,dx,dy);},'图2']
 ]);
 add('20-4-1','四个格点 A、B、C、D',[-.4,4.4,-.4,4.4],d=>{for(let i=0;i<=4;i++){d.path([[i,0],[i,4]],false,true);d.path([[0,i],[4,i]],false,true);}for(const [p,label,dx,dy] of [[[2,3],'A',14,-12],[[1,2],'B',-14,-12],[[2,1],'C',12,23],[[3,1],'D',12,23]])d.point(p,label,dx,dy);},{axes:false});
 add('20-8-1','以 A 为圆心、AB 为半径画弧',[-1.3,4,-1,3],d=>{d.path([[3,0],[0,2]]);const a=Math.atan2(2,-3),r=Math.sqrt(13);d.path(Array.from({length:51},(_,i)=>[3+r*Math.cos(a+(Math.PI-a)*i/50),r*Math.sin(a+(Math.PI-a)*i/50)]));d.point([3,0],'A',0,24);d.point([0,2],'B',-15,0);d.point([3-r,0],'C',-13,24);d.text([3,0],'3',0,-13,18);d.text([0,2],'2',15,7,18);});
 add('20-9-1','矩形边上的相向运动',[-2,2,-3,2],d=>{d.path([[1,1],[-1,1],[-1,-2],[1,-2]],true);for(const [p,label,dx,dy] of [[[1,1],'A',15,-10],[[-1,1],'B',-15,-10],[[-1,-2],'C',-15,20],[[1,-2],'D',15,20]])d.point(p,label,dx,dy);d.arrow([.5,1.3],[-.5,1.3]);d.text([0,1.3],'P',-15,-12);d.arrow([-1.3,-1.6],[-1.3,-.6]);d.text([-1.3,-.6],'Q',-15,-10);});
 add('20-10-1','以 BC 为底的等腰三角形',[-1,8,-1,7],d=>{d.path([[0,3],[5,5],[7,0]]);d.path([[0,3],[7,0]],false,true);d.point([5,5],'A');d.point([0,3],'B',-16,0);d.point([7,0],'C',0,23);});
 add('20-13-1','射线 OX 和旋转后的 OB',[-.3,4.1,-.4,1.7],d=>{d.arrow([0,0],[4,0]);d.path([[0,0],[Math.sqrt(3),1]]);d.point([0,0],'O',-13,22);d.point([2,0],'A',0,24);d.point([Math.sqrt(3),1],'B',0,-14);d.text([4,0],'X',12,7);},{axes:false,height:220});
 add('20-16-1','三角形两边的中点 D、E',[-2,6,-1,5],d=>{d.path([[-1,0],[3,4],[5,0]],true);d.path([[1,2],[4,2]]);for(const [p,label,dx,dy] of [[[-1,0],'B',0,24],[[3,4],'A',0,-13],[[5,0],'C',0,24],[[1,2],'D',-15,0],[[4,2],'E',15,0]])d.point(p,label,dx,dy);});
 add('20-17-1','杨辉三角形前六行',[-3,3,-.5,5.5],d=>{let row=[1];for(let n=0;n<6;n++){row.forEach((v,i)=>d.text([i-n/2,5-n],String(v),0,7));row=[1,...row.slice(1).map((v,i)=>v+row[i]),1];}},{axes:false,height:330});
 add('20-18-1','坐标轴及点 A',[-1,6,-3,4],d=>d.point([4,0],'A',0,24));
 panels('20-22-1','两点距离公式与三角形周长',[
  [[-.5,5,-.5,4],d=>{d.path([[1,1],[4,3],[4,1]],true);d.point([1,1],'A(x₁,y₁)',-20,-8);d.point([4,3],'B(x₂,y₂)',0,-15);d.point([4,1],'C',10,24);},'图1'],
  [[-.5,4,-.5,5],d=>{d.path([[1,4],[3,0],[0,2]],true);d.point([1,4],'A');d.point([3,0],'B',0,24);d.point([0,2],'C',-16,0);},'图2']
 ]);
 panels('20-23-1','线段平移和内部动点面积', [false,true].map(internal=>[[-1,7,-4,4],d=>{const A=[1,0],B=[0,-3],C=[5,0],D=[6,3];d.path([A,B,C,D,A]);if(internal){const M=[2,-1.2];for(const p of [A,B,C])d.path([p,M]);d.point(M,'M',8,20);}for(const [p,label,dx,dy] of [[A,'A',0,-12],[B,'B',-15,9],[C,'C',0,24],[D,'D',0,-12]])d.point(p,label,dx,dy);},internal?'图2':'图1']));
 add('20-24-1','关于直线 x=1 与 y=−2 的对称点',[-5,5,-6,4],d=>{grid(d,-5,5,-6,4);d.path([[1,-6],[1,4]]);d.path([[-5,-2],[5,-2]]);d.text([1,4],'a',14,-5);d.text([5,-2],'b',14,5);d.point([2,-3],'A',15,16);d.point([0,-3],'A₁',-20,5);d.point([2,-1],'A₂',18,0);},{height:390});
 panels('20-25-1','绕 P 构造等腰直角三角形',[
  [[-1,5,-1,6],d=>{d.path([[0,1],[4,0],[1,5],[0,1]]);d.point([4,0],'A',0,23);d.point([0,4],'B',-15,0);d.point([0,1],'P',-15,0);d.point([1,5],'C');},'图1'],
  [[-1,6,-1,6],d=>{d.path([[0,1],[4,0],[1,5],[0,1]]);d.path([[0,4],[5,4],[4,0]]);d.path([[0,1],[1.6,4]]);for(const [p,label,dx,dy] of [[[4,0],'A',0,24],[[0,4],'B',-15,0],[[0,1],'P',-15,0],[[1,5],'C',0,-13],[[1.6,4],'D',0,-12],[[4,4],'E',0,-12],[[5,4],'H',10,-12]])d.point(p,label,dx,dy);},'图2'],
  [[-4,5,-2,5],d=>{d.path([[4,0],[0,-1],[-1,3],[4,0]]);d.path([[4,0],[-8/3,4],[4,4],[4,0]]);d.path([[-8/3,4],[0,-1]]);for(const [p,label,dx,dy] of [[[4,0],'A',10,20],[[0,4],'B',-15,-10],[[0,-1],'P',-15,16],[[-1,3],'C',0,-13],[[-8/3,4],'D',0,-13],[[4,4],'E',0,-13]])d.point(p,label,dx,dy);},'图3']
 ]);
 panels('20-26-1','二次反射的备用坐标系', [1,2].map(n=>[[-2,6,-4,6],d=>{for(let i=-2;i<=6;i++){if(i){d.path([[i,0],[i,.1]]);d.text([i,0],String(i),0,18,14);}}for(let i=-4;i<=6;i++){if(i){d.path([[0,i],[.1,i]]);d.text([0,i],String(i),-12,5,14);}}},'备用图'+n]));
 function render(q){const f=figures[typeof q==='string'?q:q.id];return f?`<figure class="practice-diagram source-diagram">${f.svg}</figure>`:typeof q==='object'?q.diagram||'':'';}
 async function questionImage(q){
  if(!q||!render(q))return undefined;
  // The page remains native SVG. Rasterization is only an input to the existing
  // vision grader, whose protocol accepts PNG pages, never SVG markup.
  const holder=document.createElement('div');holder.innerHTML=render(q);const svgs=[...holder.querySelectorAll('svg')],parts=svgs.map((svg,i)=>{svg.setAttribute('x',String(i*440));svg.setAttribute('width','440');svg.setAttribute('height','310');return new XMLSerializer().serializeToString(svg);});
  const images=[...holder.querySelectorAll('img')];
  if(images.length){
   const decoded=await Promise.all(images.map(async node=>{const img=new Image();img.src=node.src;await img.decode();return img;}));
   const canvas=document.createElement('canvas');canvas.width=Math.max(...decoded.map(i=>i.naturalWidth));canvas.height=decoded.reduce((h,i)=>h+i.naturalHeight,0);
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);let y=0;
   for(const img of decoded){ctx.drawImage(img,0,y);y+=img.naturalHeight;}return canvas.toDataURL('image/png');
  }
  const markup=`<svg xmlns="http://www.w3.org/2000/svg" width="${440*parts.length}" height="310" style="color:#253b33">${parts.join('')}</svg>`,url=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml'}));
  try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=440*parts.length;canvas.height=310;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);return canvas.toDataURL('image/png');}finally{URL.revokeObjectURL(url);}
 }
 return {render,questionImage,ids:Object.freeze(Object.keys(figures))};
});
