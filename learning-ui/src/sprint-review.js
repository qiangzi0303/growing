import {sprintSets} from './sprint-sets.js';

// 保留旧单题及其记录键，新增题组独立作答和复测。
const reviews=[
 [,,['在 “Birds fly.” 中，表示动作的动词是什么？','fly']],
 [,['1 min 有多少秒？','60']],
 [,['长度 0.25 m 等于多少厘米？','25']],
 [['直角是多少度？','90'],,['写出 child 的复数。','children']],
 [,['汽车 3 小时行驶 180 km，平均速度是多少 km/h？','60'],['The sun ____ (rise) in the east.','rises']],
 [,['光在同种均匀介质中沿什么线传播？','直线'],['写出 heavy 的比较级。','heavier']],
 [,,['昨天他们去了公园。They ____ (go) to the park yesterday.','went']],
 [['三角形两个内角分别是 45°、65°，第三个角是多少度？','70'],['声音在真空中能传播吗？填能或不能。','不能']],
 [['正方形有几条对称轴？','4'],['水凝固时吸热还是放热？','放热'],['写出 mouse 的复数。','mice']],
 [['等腰三角形顶角是 36°，一个底角是多少度？','72'],,['She is interested ____ music.','in']],
 [['一小时的四分之一是多少分钟？','15'],['冰熔化时吸热还是放热？','吸热'],['写出 good 的最高级。','best']],
 [['直角三角形两直角边长为 6、8，求斜边长。','10'],['光的入射角是 35°，反射角是多少度？','35']],
 [['若 3x − 7 = 8，求 x。','5'],['人离平面镜 2 m，人与像相距多少米？','4']],
 [['81 的算术平方根是多少？','9']],
 [,['1 km 等于多少米？','1000'],['It is important ____ protect wildlife.','to']],
 [,,['Look! The boys ____ (run) outside.','are running']],
 [],
 [['两条直线相交，一个角为 50°，它的邻补角是多少度？','130']],
 [],[],[],[],[],
 [,['回声经过 2 秒返回，声速为 340 m/s，障碍物距离多少米？','340'],['We should ____ (help) each other.','help']]
];
export function completeDays(tasks){
 const result=[...tasks];
 reviews.forEach((groups,day)=>groups.forEach(([prompt,answer],subject)=>{
  if(!tasks.some(t=>t.day===day&&t.subject===subject)){
   result.push({id:'warmup-'+day+'-'+subject,day,subject,title:prompt,items:[['你的答案',answer]],warmup:true});
  }
 }));
 return [...result,...sprintSets()].sort((a,b)=>a.day-b.day||a.subject-b.subject);
}
