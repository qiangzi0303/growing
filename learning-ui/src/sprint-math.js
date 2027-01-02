import sources from './sprint-sources.json' with {type:'json'};

// Source day indexes point to the existing short quiz on the same method.
const themes={
 9:['等腰三角形与分类讨论',9],
 10:['最短路径 · 展开与对称'],
 11:['勾股定理与逆定理',11],
 12:['轴对称与翻折'],
 13:['全等证明与辅助线',6],
 15:['全等判定与证明',17],
 16:['角平分线与垂直平分线',1],
 17:['平面直角坐标系与动点',20],
 19:['坐标变换与面积',21],
 20:['待定系数求解析式',12],
 21:['一次函数与几何',18],
 22:['实数与平方根',13],
 24:['一次函数与方程',23],
 25:['一次函数的实际应用',24],
 26:['三角形综合回顾',7]
};
const solution=(id,unitId,topic,prompt,answer,explanation)=>({id,unitId,topic,type:'solution',prompt,answer,explanation});
const folds=[
 ['点 (3,−2) 关于 y 轴的对称点是？','B','横坐标变号。',['(3,2)','(−3,−2)','(−3,2)','(2,3)']],
 ['纸片翻折后 A 落到 B，折痕上的点 P 一定满足？','C','折痕垂直平分 AB。',['PA > PB','PA < PB','PA = PB','PA ⟂ PB']],
 ['点 (−2,3) 沿直线 x=1 翻折后，横坐标是多少？','4','两横坐标的平均数是 1。'],
 ['矩形纸片沿对角线折叠，对角线与长边夹角为 32°，长边与它的像所成锐角是多少度？','64','折痕平分原射线和像的夹角。']
];
const foldProofs=[
 ['把 A(−2,4) 折到 B(6,4)，求折痕与两坐标轴的交点情况，说明理由。','交 x 轴于 (2,0)，与 y 轴平行。','折痕过 AB 中点 (2,4) 且垂直 AB。'],
 ['矩形 ABCD 中 AB=8，BC=6，将 A 折到 C，折痕交 AB 于 E。求 AE。','25/4','设 AE=x，CE=x。由 x²=(8−x)²+36，得 x=25/4。'],
 ['在三角形 ABC 内沿过 A 的直线折叠，使射线 AB 与 AC 重合，折痕交 BC 于 D。若 AB=5，AC=8，求 △ABD 与 △ACD 的面积比并证明。','5∶8','D 在角平分线上，到 AB、AC 的距离相等，以它们为底的两三角形等高。'],
 ['矩形 ABCD 中 AB=12，AD=9。点 E 在 AB 上，将 A 沿 DE 折到 BC 上的 F。判断是否可能。若把 AD 改成 15，求此时的 AE。','第一次不可能，第二次 AE=7.5。','第一次 DF=9 小于 D 到 BC 的距离 12。第二次 DF=15，CF=9，BF=6，由 AE²=(12−AE)²+36 得 AE=7.5。']
].map(([p,a,e],i)=>solution('fold-'+i,'math-8a-04','reflection',p,a,e));

const river=solution('river','math-8a-03','pyth-apply','笔直河岸同侧有 A、B 两地，距河岸分别为 3 km、5 km，两垂足相距 6 km。从 A 到河岸取水再去 B，画图说明怎样选取水点，并求最短路程。','10 km','作 A 关于河岸的对称点，连接它与 B，交河岸于取水点。最短路程为 √(6²+8²)=10 km。');
const honey={...solution('cup-ant-16','math-8a-03','pyth-apply','圆柱形玻璃杯高 16 cm，底面周长 24 cm。蚂蚁在杯外壁距杯口 5.5 cm 的 A 处，蜂蜜在正对面内壁距杯底 5.5 cm 的 B 处。忽略杯壁厚度，蚂蚁沿杯壁越过杯口，至少要爬多少厘米？画出展开图并说明理由。','20 cm','内外壁沿杯口展开。横向为半周长 12 cm，纵向为 5.5+(16−5.5)=16 cm。两点之间线段最短，√(12²+16²)=20 cm。'),lesson:'sprint-cup-ant.html'};

export function mathDay(day,short){
 const [topic,source]=themes[day];
 let first,extra,proofs=sources[day];
 if(day===10){
  first=proofs.slice(0,4);
  proofs=[river,honey,...proofs.slice(4)];
  extra=sources.paths;
 }else if(day===12){
  first=short(null,folds);proofs=foldProofs;
  extra=short(8).slice(4);
 }else{
  const pool=short(source),options=pool.filter(q=>q.type==='choice');
  first=[options[1],options.at(-1),...pool.filter(q=>q.type==='fill')];
  extra=pool.filter(q=>!first.includes(q));
 }
 const items=[...first,...proofs,...extra].map((q,i)=>({...q,
  label:day===10&&i<8?['水桶侧面','长方体表面','阶梯展开','展开图比较','将军饮马','蚂蚁吃蜂蜜','多路径比较','动点最小值'][i]:
   q.type==='solution'?(i===7?'综合挑战':i===6?'提高解答':'解答题'):q.type==='choice'?'选择题':'填空题',
  minutes:[1.5,1.5,2,3,5,5,7,10][i]??(q.type==='solution'?8:2)
 }));
 return {topic,items,limit:8};
}
