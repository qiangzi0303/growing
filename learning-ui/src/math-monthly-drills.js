// December paper. Keep practice examples separate from the closed checks.
export const drills = [
 {no:4, unit:'math-8a-01', node:'perp-bisector', title:'到顶点等距，还是到边等距？',
  reason:'和第 15 题一样，关键是找出到两个端点等距的条件。',
  lesson:'在三角形里，给三个村庄选一个等距的站点。先连两个村庄 A、B，站点一定在 AB 的垂直平分线上。再对另一组村庄作同样的线，两线交点就是站点。',
  recall:'如果改成到三条边一样远，该用哪种线？想想距离是从点量到哪里。'},
 {no:17, unit:'math-8b-11', node:'radical-multiply', extra:'radical-add', title:'根式化简，先守住减号',
  reason:'两问都要保留减号，再判断同类根式。',
  lesson:'√27 − 2√3 = 3√3 − 2√3 = √3。遇到 −|1 − √3|，先判断里面是负数，再写成 −(√3 − 1)。最后去括号，得到 −√3 + 1。',
  recall:'去掉绝对值后，为什么外面的减号还要保留？'},
 {no:15, unit:'math-8a-01', node:'perp-bisector', title:'把两段路换成一条直线',
  reason:'先替换等长线段，再用两点之间线段最短。',
  lesson:'P 在 AB 的垂直平分线上，PB 可以换成 PA。于是 PB + PD ≥ AD。还要确认线段 AD 与允许的路径相交，交点才能让等号成立。',
  recall:'如果已知底边和面积，怎样求出这条高？'},
 {no:24, unit:'math-8a-01', node:'isosceles', title:'从底边中点补全证明',
  reason:'把等腰三角形与直角三角形连起来，给相等的线段找依据。',
  lesson:'等腰三角形的底边高平分底边。若底边恰好又是另一个直角三角形的斜边，就连接直角顶点与这个中点。斜边中线等于斜边的一半。',
  recall:'写出两段相等之前，分别要证明哪个角是直角、哪个点是中点？'},
 {no:9, unit:'math-8a-02', node:'square-root', title:'平方根要写几个？',
  reason:'区分平方根和算术平方根，留意负根。',
  lesson:'5² = 25，(−5)² 也等于 25。所以 25 的平方根是 ±5，而 √25 只表示非负的那个根，等于 5。',
  recall:'如果被开方数是 0，两个答案还有区别吗？'},
 {no:16, unit:'math-8a-03', node:'pyth-apply', title:'把杯壁展开求最短路',
  reason:'先确定展开图上的两条直角边。',
  lesson:'把内壁沿杯口翻到外侧，再剪开展平。若两点在相对两侧，横向距离取一半周长。纵向距离是两点到杯口的距离之和。最后求矩形的对角线。',
  recall:'题目若给的是离杯底的距离，怎样换成离杯口的距离？'},
 {no:23, unit:'math-8a-05', node:'line-model', title:'把预算变成整数方案',
  reason:'方案要同时满足数量和总价限制。',
  lesson:'共买 10 本，甲每本 6 元、乙每本 4 元。买 x 本甲，总价是 6x + 4(10 − x) = 40 + 2x。预算 54 元且甲至少买 5 本，可选 5、6、7，共 3 种。',
  recall:'为什么上限减下限之后还要加 1？'},
 {no:3, unit:'math-8b-09', node:'factor-concept', title:'看清因式分解的方向',
  reason:'判断等式右边是否已经写成几个整式的积。',
  lesson:'a² + 3a = a(a + 3) 是因式分解。反过来写是展开。先检查等式成立，再看右边最后一步运算是不是乘法。',
  recall:'如果提取后还有一项留在乘积外，算分解完成了吗？'},
 {no:6, unit:'math-8b-09', node:'factor', title:'把已知的式子整体代入',
  reason:'拆项、提取公因式，再把同一个整体代入两次。',
  lesson:'若 x² + x = 3，则 x³ + 2x² − 2x = x(x² + x) + x² − 2x = 3x + x² − 2x = x² + x = 3。',
  recall:'第一步为什么要把 2x² 拆成两个 x²？'},
 {no:25, unit:'math-8a-03', node:'pyth-apply', title:'从拼图外周长找边长',
  reason:'先试试能否从周长列式，再用勾股定理求面积。',
  lesson:'拼图外周分为四组，每组是斜边 c 加长直角边 x，再减重合的短边 a。先用周长求 c + x，再用 (c − x)(c + x) = a² 求差。',
  recall:'得到两边的和与差后，怎样求较短的那一个数？'}
];

function choice(prompt,answer,others,why,shift){
 const options=[answer,...others];
 const index=shift%options.length;
 return {prompt,options:options.slice(index).concat(options.slice(0,index)),answer,why};
}
function number(prompt,answer,why){return {prompt,answer:String(answer),why};}

// A later round changes conditions and values, never just the order of answers.
export function checks(no,round){
 const k=round%12, n=k+6, swap=k%2, t=k+2;
 const pick=(prompt,right,others,why)=>choice(prompt,right,others,why,(round+no)*7);
 switch(no){
 case 4:{
  const [a,b,c,p]=['ABCP','DEFM','XYZQ','JKLN'][k%4];
  const line='三边的垂直平分线',angle='三个内角的平分线';
  return [
   pick(`在 △${a+b+c} ${swap?'内部找一点，到三边的距离相等':'所在平面找一点，到三个顶点的距离相等'}。应取哪组线的交点？`,
    swap?angle:line,[swap?line:angle,'三条中线','三条高'],'到顶点看垂直平分线，到边看角平分线。'),
   number(`${p} 在 ${a+b} 的垂直平分线上，${p+a} + ${p+b} = ${2*n}。求 ${p+b}。`,n,'两段相等，各是总长的一半。')
  ];}
 case 17:{
  const r=swap?5:2;
  return [
   number(`化简 √${n*n*r} − 2 × √${r} = a√${r}，求 a。`,n-2,`先提取平方因子，系数是 ${n} − 2。`),
   pick(`化简 ${t}√${r} − |1 − √${r}|。`,`${t-1}√${r} + 1`,[`${t+1}√${r} − 1`,`${t-1}√${r} − 1`,`${t+1}√${r} + 1`],'根号内的数大于 1。去绝对值后要减去整个括号。')
  ];}
 case 15:
  return [
   swap?number(`P 在 MN 的垂直平分线上，PQ = ${t}，PM + PQ = ${n+t}。求 PN。`,n,'先求 PM，再利用 PN = PM。'):
   pick('P 在 MN 的垂直平分线上，Q 为定点。用 PM 替换一段后，PN + PQ 等于哪个式子？','PM + PQ',['PM + MQ','MN + PQ','MN + PM'],'到两端等距，PN 可以换成 PM。'),
   number(`等腰 △ABC 底边 BC = ${2*t}，面积为 ${t*n}，AD 是底边高。P 沿 AB 的垂直平分线移动，该线与线段 AD 相交。PB + PD 最小是多少？`,n,'把 PB 换成 PA，最小值为高 AD，用两倍面积除以底边。')
  ];
 case 24:
  return [
   swap?number(`等腰 △ABC 中 AB = AC，AD ⊥ BC 于 D，BC = ${2*t}。求 DC。`,t,'底边高平分底边。'):
   pick('△ABC 中 AB = AC，AD 是底边 BC 上的高。由哪条性质可以断定 BD = DC？','等腰三角形三线合一',['两直线平行','勾股定理的逆定理','三角形外角性质'],'等腰三角形底边上的高也是底边中线。'),
   number(`在 △PQR 中，∠Q = 90°，M 是 PR 的中点。已知 QM = ${n}，求 PR。`,2*n,'QM 是斜边中线，长为 PR 的一半。')
  ];
 case 9:
  return [
   pick(`${n*n} 的平方根是哪个选项？`,'±'+n,[String(n),'−'+n,String(n*n)],'正数有两个互为相反数的平方根。'),
   number(`计算 √((−${n+2})²)。`,n+2,'算术平方根非负。')
  ];
 case 16:
  return [
   number(`圆柱侧面周长 ${6*t} cm，两个点分处正对的两侧。展开后最短路线的横向距离是多少厘米？`,3*t,'正对两侧相隔半个周长。'),
   number(`无盖圆柱杯高 ${4*t} cm，底面周长 ${6*t} cm。外侧的点距杯口 ${t} cm，正对侧内壁的点距杯底 ${t} cm。沿杯壁翻过杯口的最短路是多少厘米？忽略壁厚。`,5*t,`展开后两条直角边分别是 ${3*t} 和 ${4*t} 厘米。`)
  ];
 case 23:{
  const total=12+3*k,low=total/3,high=low+2+k%4;
  return [
   number(`甲乙共买 ${total} 件，乙的件数不超过甲的 2 倍。甲至少买几件？`,low,'设甲有 x 件，总件数减 x 不大于 2x。'),
   number(`甲每件 9 元，乙每件 6 元。仍买 ${total} 件，乙不超过甲的 2 倍，总价不超过 ${total*6+3*high} 元。有几种整数方案？`,high-low+1,`甲可买 ${low} 至 ${high} 件，两端都算。`)
  ];}
 case 3:
  return [
   pick('下列从左向右的变形，哪一个属于因式分解？',`x² − ${n*n} = (x − ${n})(x + ${n})`,[`x(x + ${n}) = x² + ${n}x`,`x² + ${n}x + 1 = x(x + ${n}) + 1`,'x + x² = x² + x'],'等式成立，且多项式化成了整式的积。'),
   number(`x(x + ${n}) − ${t}(x + ${n}) = (x − a)(x + ${n})，求 a。`,t,'将整个括号作为公因式。')
  ];
 case 6:
  return [
   number(`已知 y² + y = ${n}，求 2y² + 2y + ${t}。`,2*n+t,'先提出 2，再代入整体。'),
   number(`已知 m² + m = ${n}，求 m³ + 2m² − ${n-1}m + ${t}。`,n+t,'先拆成 m(m² + m) 加剩余项，代入后再合并出 m² + m。')
  ];
 case 25:
  return [
   number(`拼图外周有四组，每组长 c + x − ${3*t}，周长为 ${24*t}。求 c + x。`,9*t,'用周长除以 4，再加回重合边。'),
   number(`四个全等直角三角形无重叠。短边 ${3*t}，斜边 c 与长直角边 x 的和为 ${9*t}。求四个三角形总面积。`,24*t*t,`用平方差得 c − x = ${t}，所以 x = ${4*t}。`)
  ];
 default:throw Error('未找到月考题');
 }
}
