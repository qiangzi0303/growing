/* Anonymous December retry set. No personal grades or answer sheets. */
(function(root){
 'use strict';
 const items=[
  {unit:'math-8b-09',number:3,topic:'factor-concept',type:'choice',minutes:1,level:'basic',
   prompt:'下列各等式中，从左到右的变形是因式分解的是（　　）',
   options:['(a＋b)(a−b)＝a²−b²','x(x＋2)−(x＋2)＝(x−1)(x＋2)','x²−2xy＋y²＝(x＋y)²−xy','a²＋2a＋1＝a(a＋2)＋1'],answer:1,
   explanation:'B 把多项式写成两个整式的积，提取的公因式为 (x＋2)。A 是乘法展开，C 等式不成立，D 右边仍是和。'},
  {unit:'math-8a-01',number:4,topic:'perp-bisector',type:'choice',minutes:1,level:'basic',
   prompt:'在元旦联欢会上，3 名小朋友分别站在三角形三个顶点的位置上，他们在玩抢凳子游戏，谁先坐到凳子上谁获胜。为使游戏公平，则凳子应放在三角形的（　　）',
   options:['三条角平分线的交点','三条中线的交点','三条高的交点','三条边的垂直平分线的交点'],answer:3,
   explanation:'公平意味着到三个顶点等距。三边垂直平分线的交点满足条件。角平分线的交点到三边等距。'},
  {unit:'math-8b-09',number:6,topic:'factor',type:'choice',minutes:2,level:'improved',
   prompt:'已知实数 m 满足 m²＋m−2＝0，则 m³＋2m²−m＋9＝（　　）',options:['8','9','10','11'],answer:3,
   explanation:'由条件得 m²＋m＝2。拆开 2m²，再提取公因式，原式＝m(m²＋m)＋m²−m＋9＝m²＋m＋9＝11。'},
  {unit:'math-8a-02',number:9,topic:'square-root',type:'fill',minutes:1,level:'basic',
   prompt:'81 的平方根是____。',answer:'±9',fillRule:{kind:'number-set',values:[9,-9]},
   explanation:'9²＝81，(−9)²＝81，所以平方根有两个。算术平方根只有正的一个。'},
  {unit:'math-8a-01',number:15,topic:'perp-bisector',type:'fill',minutes:3,level:'improved',
   prompt:'如图，在 △ABC 中，AB＝AC，BC＝10，△ABC 的面积为 60，AD⊥BC 于点 D。EF 垂直平分 AB，交 AB 于点 E、AC 于点 F。在 EF 上确定一点 P，使 PB＋PD 最小，则这个最小值为____。',
   figure:'等腰三角形 ABC 的底边高 AD 和 AB 的垂直平分线 EF',answer:'12',
   explanation:'P 在 AB 的垂直平分线上，PB＝PA。故 PB＋PD＝PA＋PD≥AD。当 P 为 EF 与 AD 的交点时取等号。AD＝2×60÷10＝12。'},
  {unit:'math-8a-03',number:16,topic:'pyth-apply',type:'fill',minutes:3,level:'improved',
   prompt:'如图，圆柱形玻璃杯的高为 16 cm，底面周长为 24 cm。一只蚂蚁在杯外壁、离杯口沿 5.5 cm 的点 A 处，发现与它相对的杯内壁点 B 处有一滴蜂蜜。已知点 B 距离杯底 5.5 cm，蚂蚁至少要爬行____ cm 才能吃到蜂蜜（杯壁厚度不计）。',
   figure:'圆柱杯相对两侧的外壁点 A 与内壁点 B',answer:'20',fillRule:{kind:'aliases',values:['20','20.0','20cm','20厘米','20CM','√400'],exhaustive:true},
   explanation:'把内外壁沿杯口展开。横向距离是半周长 12 cm，纵向距离为 5.5＋(16−5.5)＝16 cm。由勾股定理，最短距离为 20 cm。'},
  {unit:'math-8b-11',number:17,topic:'radical-multiply',type:'solution',minutes:4,level:'basic',
   prompt:'计算。\n（1）\\(\\sqrt{75}-2\\sqrt{\\frac{1}{3}}\\times\\sqrt{15}\\)\n（2）\\(\\sqrt{12}-(\\pi-3.14)^0-|1-\\sqrt{3}|\\)',
   answer:'（1）5√3−2√5。  （2）√3。',
   explanation:'（1）√75＝5√3，√(1/3)×√15＝√5，得 5√3−2√5。两项不能合并。（2）π−3.14≠0，零次幂为 1。|1−√3|＝√3−1，故原式＝2√3−1−(√3−1)＝√3。'},
  {unit:'math-8a-05',number:23,topic:'line-model',type:'solution',minutes:6,level:'improved',
   prompt:'一家文具店准备购进两种款式的书桌售卖，甲款书桌单价比乙款书桌贵 40 元。店主用 1200 元购进甲款书桌的数量，与用 800 元购进乙款书桌的数量相同。\n（1）求甲、乙两款书桌的单价。\n（2）计划一共购进两款书桌 60 张，乙款书桌的进货数量不超过甲款书桌数量的 2 倍。若进货总费用不超过 5880 元，请问共有多少种进货方案？只需算出种数，不用一一列举。',
   answer:'（1）甲款每张 120 元，乙款每张 80 元。（2）8 种。',
   explanation:'（1）数量相等，单价比为 1200∶800＝3∶2。相差一份即 40 元，甲 120 元，乙 80 元。（2）设甲购进 x 张，则乙购进 (60−x) 张。由 60−x≤2x 得 x≥20。总费用 120x＋80(60−x)＝4800＋40x≤5880，得 x≤27。整数 x 从 20 到 27，共 8 种。'},
  {unit:'math-8a-01',number:24,topic:'isosceles',type:'solution',minutes:6,level:'advanced',
   prompt:'如图，在 △ABC 中，AB＝AC，AE⊥BC 于点 E，CD⊥AB 于点 D，连接 DE。\n（1）求证 △CDE 是等腰三角形。\n（2）若 AC＝13，DE＝5，求 CD 的长度。',
   figure:'等腰三角形 ABC 中的高 AE、CD 和线段 DE',answer:'（1）DE＝CE，故 △CDE 是等腰三角形。（2）CD＝120/13。',
   explanation:'（1）由等腰三角形三线合一得 E 为 BC 的中点。在直角三角形 BCD 中，DE 是斜边上的中线，故 DE＝CE＝BE。（2）BC＝10，AE＝√(13²−5²)＝12。由 BC×AE＝AB×CD，得 CD＝120/13。'},
  {unit:'math-8a-03',number:25,topic:'pyth-apply',type:'fill',minutes:4,level:'advanced',
   prompt:'（2）如图，将四个全等的直角三角形拼成飞镖造型。测得外围实线轮廓的周长为 96，且 OC＝8，这个飞镖图案的面积为____。',
   figure:'四个全等直角三角形拼成的飞镖，虚线为内部拼接线',answer:'240',
   explanation:'设较长直角边为 x，斜边为 c。外围每组长度为 c＋x−8＝96÷4＝24，即 c＋x＝32。由勾股定理，(c−x)(c＋x)＝64，故 c−x＝2，x＝15。总面积为 4×8×15÷2＝240。'}
 ];
 function questions(bank){
  if(bank?.subject!=='math')return [];
  return items.filter(q=>q.unit===bank.unit).map(({unit,figure,number,...q})=>{
   const id='math-monthly-202612-q'+number;
   return {...q,id,signature:id,unitId:unit,subject:'math',bankRevision:bank.revision,reviewStatus:'verified',application:false,
    paperNumber:number,source:{title:'八年级数学月考 · 2026 年 12 月',number},
    ...(figure?{diagram:'<img src="math-exam-figures/'+id+'.svg" alt="'+figure+'" width="260">'}:{})};
  });
 }
 if(typeof module==='object'&&module.exports)module.exports={questions};
 else root.GrowingMathExamReview={questions};
})(globalThis);
