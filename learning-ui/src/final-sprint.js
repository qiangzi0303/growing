import {localDay} from './math-monthly-plan.js';
import {coralStart,coralEnd} from './sprint-unit7.js';
import {mathPaper} from './sprint-papers.js';
import {completeDays} from './sprint-review.js';

export const subjects=['数学','物理','英语'];
export const stages=['模型精讲与方法纠偏','变式训练与错题复测','限时模拟与复盘','查漏补缺','考前回顾'];
export const dates=Array.from({length:27},(_,i)=>localDay(new Date(2026,11,24+i)));
export const active=day=>day>='2026-12-23'&&day<=dates.at(-1);
export const label=i=>Number(dates[i].slice(5,7))+'月'+Number(dates[i].slice(8))+'日';

const model=n=>'geometry-models.html?sprint=1#model-'+n;
const week=n=>'math-week13.html#q'+n;
const phy=node=>'physics-course.html?sprint=1&chapter=physics-8a-05&node=phy-'+node;
const math=(unit,node)=>'math-course.html?sprint=1&chapter=math-8a-0'+unit+'&node='+node;
const en='english-course.html?sprint=1&unit=english-8a-07';
const uniform=phy('uniform'),speed=phy('speed'),measurement=phy('error');
const shift=math(4,'translation'),mirror=math(4,'reflection'),proof=math(1,'congruence');
const course=(title,href)=>({title,href});
const paper=(title,match,number)=>({title,match,number});
const physicsPaper=(href,title,match,number)=>{
 const base={...paper(title,match,number),href,help:href};
 if(href===measurement)return {...base,originalNumbers:[6,7,11,12],items:[
  ['第 6 题 · 200 张纸厚 2 cm，一张纸厚多少微米？','100','2 cm = 20000 μm，除以 200。'],
  ['第 7 题 · 剔除异常值后，2.51、2.52、2.53 cm 的平均值是多少厘米？','2.52','将三个有效读数相加再除以 3。'],
  ['第 11 题 · 平均值为 17.305 cm，保留到 0.01 cm 是多少厘米？','17.31','看千分位，按四舍五入取值。'],
  ['第 12 题 · 测量内页纸厚时，封面是否计入？填是或否。','否','只测内页，页数除以 2 才是张数。']
 ]};
 if(href===speed)return {...base,originalNumbers:[5,6],items:[
  ['第 5 题 · 雨燕 50 m/s、猎豹 30 m/s、旗鱼 100 km/h，谁最快？','雨燕','100 km/h 约为 27.8 m/s。'],
  ['第 6 题 · 路牌“泰州 120 km”指距泰州多少千米？','120','km 是距离单位。'],
  ['第 6 题 · 40 m/s 等于多少 km/h？','144','40 × 3.6 = 144。']
 ]};
 return base;
};
// 第 102–103 页原卷题号。每条直线用起止时刻对应的纵坐标表示。
const motionQuestions={
 3:{
  stem:'一个做匀速直线运动的物体在 2 min 内通过了 300 m 的路程，这个物体在前 10 s 的速度是（　）',
  options:['150 m/s','25 m/s','2.5 m/s','30 m/s'],answer:'C',
  reason:'2 min = 120 s，300 ÷ 120 = 2.5 m/s。匀速运动时，前 10 s 的速度与全程相同。'
 },
 4:{
  stem:'做匀速直线运动的甲、乙两物体，甲、乙两物体的运动路程之比是 2∶3，乙的速度是甲速度的 2 倍，则它们运动的时间之比是（　）',
  options:['1∶3','1∶6','3∶4','4∶3'],answer:'D',
  reason:'用 t = s ÷ v。甲、乙速度之比为 1∶2，所以时间之比为 (2 ÷ 1)∶(3 ÷ 2) = 4∶3。'
 },
 6:{
  graphs:[{axis:'s',end:5,ticks:[5,10],lines:[{name:'甲',from:10,to:10},{name:'乙',from:0,to:10}]}],
  stem:'甲、乙两小车的 s–t 图中，甲的图线是 s = 10 m 的水平线，乙的图线是从原点经过 (5 s, 10 m) 的直线。由图像可知（　）',
  options:['甲、乙两车都做匀速直线运动','甲车的速度为 10 m/s，乙车的速度为 2 m/s','甲车做匀速直线运动，乙车做变速直线运动','甲车静止，乙车做匀速直线运动'],answer:'D',
  reason:'甲的位置保持不变。乙每秒前进 2 m，速度不变。'
 },
 8:{
  graphs:[
   {axis:'s',end:4,ticks:[2,4],lines:[{name:'甲',from:0,to:4}]},
   {axis:'v',end:4,ticks:[2,4],lines:[{name:'乙',from:4,to:4}]}
  ],
  stem:'甲、乙两辆小车同时、同地向同一方向运动。甲的 s–t 图是过原点和 (4 s, 4 m) 的直线，乙的 v–t 图是 v = 4 m/s 的水平线。',
  items:[['甲的速度是多少 m/s？','1'],['经过 4 s，它们相距多少米？','12']],
  reason:'4 s 内甲走了 4 m，乙走了 16 m，两车相距 12 m。'
 },
 9:{
  graphs:[
   {axis:'v',end:2,ticks:[5,10],lines:[{name:'甲',from:10,to:10}]},
   {axis:'s',end:2,ticks:[10,20,30],lines:[{name:'乙',from:20,to:30}]}
  ],
  stem:'甲、乙两车同时同向运动，甲车从 A 地出发，乙车从 A 地前方 20 m 处出发。甲的 v–t 图是 v = 10 m/s 的水平线，乙的 s–t 图是经过 (0 s, 20 m)、(2 s, 30 m) 的直线。由图像可知（　）',
  options:['乙车做加速运动','乙车的速度为 15 m/s','甲车不可能追上乙车','甲车在 4 s 后追上乙车'],answer:'D',
  reason:'乙车每秒走 5 m，甲每秒追近 5 m，追上需 20 ÷ 5 = 4 s。'
 },
 11:{
  stem:'研究气泡的运动速度。用长约 120 cm 的玻璃管做实验。气泡从 O 点开始，0、4、8、12、16 s 时的路程分别为 0、20、40、60、80 cm。',
  items:[['写下实验操作、速度和判断依据。','近满，留一个小气泡。待运动稳定后开始计时，每次以气泡上表面到达刻线为准。运动慢些便于计时。图线过原点，每 4 s 路程增加 20 cm，速度为 0.05 m/s，做匀速直线运动。']],
  parts:['注水量选满、近满、大半管还是半管？','为什么不从管顶开始计时？应以气泡的上表面还是下表面对时？','为便于测量，气泡运动应快些还是慢些？','在纸上描出 s–t 图，求气泡到达 30 cm 处的速度（m/s），判断运动类型并说明依据。']
 },
 12:{
  stem:'笔直通道上每隔 8 m 设一个关卡，各关卡同步放行 5 s、关闭 2 s，循环往复。小强在关卡 1 左侧 9 m 处时，关卡刚好放行。他以 2 m/s 的速度向右做匀速直线运动，最先挡住他的关卡是（　）',
  options:['关卡 4','关卡 3','关卡 2','关卡 1'],answer:'B',
  reason:'到前三关分别用 4.5、8.5、12.5 s。第 12 至 14 s 处于关闭时段，所以被关卡 3 挡住。'
 }
};
function motion(n){
 const question=motionQuestions[n];
 return {...physicsPaper(uniform,'匀速直线运动 · 第'+n+'题','匀速直线运动',n),
  question,selfCheckFrom:n===11?0:undefined,items:question.options?[['选择答案',question.answer]]:question.items,help:uniform};
}
const tri=n=>mathPaper('tri',n);
const coord=n=>mathPaper('coord',n);
// Unit 7 第 4 课时，第 112 页第二大题。保留原题序号，避免与同页其他大题混淆。
const patterns=[
 ['1. She handed me a pair of scissors.','SVOO','me 是接收者，a pair of scissors 是递出的物品。'],
 ['2. The sudden heavy rain came.','SV','The sudden heavy rain 是完整主语，came 后没有宾语。'],
 ['3. The ocean holds plenty of water.','SVO','plenty of water 整体是 holds 的宾语。'],
 ['4. He found my room in a mess.','SVOC','in a mess 说明宾语 my room 的状态。'],
 ['5. His suggestion really sounds good.','SVP','sounds 是系动词，good 是表语，really 只起修饰作用。'],
 ['6. Our school offers us different safety programmes.','SVOO','us 和 different safety programmes 分别表示给谁、提供什么。']
];
function patternGroup(first){
 return {title:'Unit 7 · 基本句型 '+first+'–'+(first+2)+' 题',patternGroup:true,
  items:patterns.slice(first-1,first+2),help:en+'&lesson=complement'};
}
export function matchesPattern(value,expected){
 const input=value.trim().toUpperCase().replace(/\s/g,'').replaceAll('＋','+');
 return input===expected||input===expected.split('').join('+');
}
const mock=()=>({title:'限时模拟 · 完成一套试卷',exam:true});
const review=title=>({title});
const daily=(title,url)=>course(title,url+'&daily=1');
const recap=course('口述读图四步法 · 读题、画轴、标单位、计算',uniform+'&recall=1&focus=graph-steps');
const words=(title,items)=>({title,items});
const a=[['狼','wolf'],['全天候的','round-the-clock'],['接受','accept'],['风险','risk'],['灾难','disaster']];
const b=[['自然保护区','nature reserve'],['确定的','certain'],['保护（名词）','protection'],['划分','divide'],['糟糕的','awful']];
const c=[['温度','temperature'],['与……有关联','be connected with'],['平均的','average'],['平均而言','on average']];
const all=fn=>subjects.map((_,i)=>[fn(i)]);
const reflect=title=>all(()=>review(title));
const clean=()=>review('复查本周错题，讲清出错原因');
const target=n=>({title:'复盘薄弱点 '+n,target:n});
const drill=(title,items,href)=>({title,items,help:href});
const plans=[
 [[course('10 号 · 角平分线上的点到两边等距',model(10)),course('第十三周周练 · 第 32 题',week(32))],[motion(3),motion(4),recap],[course('辨认双宾语与宾语补足语',en+'&lesson=complement'),patternGroup(1)]],
 [[course('20 号 · 矩形翻折',model(20)),course('第十三周周练 · 第 34 题（1）',week(34))],[motion(6),motion(8),recap],[patternGroup(4),review('整理句型判断口诀卡')]],
 [[course('37 号 · 两圆一中垂',model(37)),course('38 号 · 两垂一圆',model(38)),course('第十三周周练 · 第 7 题',week(7)),coord('19（2）')],[motion(9),motion(11),motion(12),course('用同一时间轴比较运动过程',uniform)],[coralStart]],
 [[],[physicsPaper(measurement,'轻复习 · 测量 6、7、11、12 题的平均值与精度','测量',6)],[]],
 [[course('对称与坐标变化',mirror),course('平移规则',shift),...[9,14,17,18,20,21].map(coord)],[course('m/s 与 km/h 换算',speed),physicsPaper(speed,'速度 · 第 5、6 题','速度',5)],[coralEnd]],
 [[course('全等证明 · 找中间量、设角消元',proof),tri(18),tri(19)],[drill('匀速运动实验 · 换 3 组数据',[
  ['气泡匀速移动，4 s 走了 24 cm，速度是多少 cm/s？','6'],
  ['气泡匀速移动，6 s 走了 30 cm，走 50 cm 要多少秒？','10'],
  ['气泡匀速移动，8 s 走了 32 cm，12 s 走多少厘米？','48']
 ],uniform)],[words('Unit 5 · 第一组默写',a)]],
 [[tri(20),tri(22),review('说出五类模型各自的识别条件')],[review('列出重练仍错的题，复查解题方法')],[words('Unit 5、6 · 独立小测',[...a,...c])]],
 [[drill('角平分线等距 · 变式 2 题',[
  ['P 在角平分线上，到一边的距离为 5 cm。到另一边的距离是多少厘米？','5'],
  ['P 在角平分线上，向两边作垂线，垂线段长分别为 2x+1 和 13。求 x。','6']
 ],model(10))],[drill('测量误差 · 变式 2 题',[
  ['三次长度为 5.21、5.22、5.23 cm。平均值是多少厘米？','5.22'],
  ['多次测量取平均值能消除误差吗？填“能”或“不能”。','不能']
 ],measurement)],[words('Unit 5 · 第二组默写',b)]],
 [[],[],[]],
 [[drill('矩形翻折 · 变式 2 题',[
  ['矩形顶点 A 折到 P，折痕经过 B。若 AB 为 8 cm，BP 是多少厘米？','8'],
  ['矩形顶点 A 折到 P，折痕上一点 E 满足 AE=3x−2，PE=10。求 x。','4']
 ],model(20))],[drill('单位换算 · 变式 3 题',[
  ['72 km/h 是多少 m/s？','20'],['15 m/s 是多少 km/h？','54'],['十分钟走 900 m，平均速度是多少 m/s？','1.5']
 ],speed)],[course('Unit 7 · 句子闯关',en+'&sentences=1')]],
 [[],[],[]],
 [[drill('两垂一圆 · 变式 2 题',[
  ['∠APB 和 ∠AQB 都是直角，AB 为 12 cm。过四点的圆半径是多少厘米？','6'],
  ['∠APB 和 ∠AQB 都是直角，AP=6，BP=8。Q 到 AB 中点的距离是多少？','5']
 ],model(38))],[{...drill('匀速直线运动图像 · 变式 2 题',[
  ['路程时间图像为过原点的直线，4 s 时路程为 12 m。速度是多少 m/s？','3'],
  ['路程时间图像从第 2 秒到第 6 秒是一段水平线。这段时间走了多少米？','0']
 ],uniform),itemGraphs:[
  {axis:'s',end:4,ticks:[4,8,12],lines:[{from:0,to:12}]},
  {axis:'s',start:2,end:6,ticks:[],lines:[{}]}
 ]}],[words('Unit 6 · 易错词默写',c)]],
 [[drill('对称与平移 · 变式 3 题',[
  ['点 (−3, 5) 关于 y 轴的对称点的横坐标是多少？','3'],
  ['点 (2, 6) 向下平移 9 格，纵坐标是多少？','-3'],
  ['点 (1, −2) 关于 x 轴对称后再向上平移 4 格，纵坐标是多少？','6']
 ],shift)],[drill('速度与匀速运动 · 综合 2 题',[
  ['匀速行驶的汽车速度为 54 km/h，20 秒行驶多少米？','300'],
  ['甲乙同向匀速，甲落后 40 m，甲乙速度分别为 7 和 5 m/s。几秒后追上？','20']
 ],uniform)],[drill('判断句型 · 填 SVOC 或 SVP',[
  ['The room became quiet.','SVP'],['The news made her happy.','SVOC'],
  ['The flowers smell sweet.','SVP'],['Keep the door open.（补全主语 You 后判断）','SVOC']
 ],en+'&lesson=complement')]],
 [[daily('三角形全等证明 · 变式 2 题',proof)],[clean()],[words('本周错词复测',[...a,...b,...c])]],
 [[mock()],[],[]],
 [[review('数学卷订正 · 按模型归类')],[mock()],[]],
 [[review('专项补强 2–3 个数学弱点')],[review('物理卷订正与复查')],[mock()]],
 [[],[review('轻复习 · 口述物理薄弱点')],[review('英语卷错题归类')]],
 [[mock()],[daily('运动、速度与测量综合变式',speed)],[review('复习英语卷中的薄弱点')]],
 [[review('数学卷订正，整理错题与模型对照')],[mock()],[words('错词复查与句型回顾',[...b,...c])]],
 reflect('整理本周错题与模型，列出待攻克项'),
 all(()=>target('1–2')),all(()=>target('3–4')),
 [[mock()],[],[]],
 [[],[],[]],
 [[clean()],[mock()],[clean()]],
 [[review('检查剩余错题')],[clean()],[mock()]],
 reflect('订正剩余错题，回顾本月薄弱点'),
 reflect('口述最容易出错的 3 个知识点 · 15–20 分钟'),
 reflect('重做重点错题，核对解题步骤'),
 [[],[],[]]
];
// 旧版用首次排课的位置作为存储键。调课只改 day，不能重新编号。
const originalTasks=plans.flatMap((groups,day)=>groups.flatMap((items,subject)=>items.map((task,j)=>({
 ...task,subject,day,id:[day,subject,j].join('-')
}))));
const byId=new Map(originalTasks.map(t=>[t.id,t]));
const topicDays=[
 ['0-0-0','0-0-1','7-0-0', // 12/24 角平分线、匀速直线运动
  '0-1-0','0-1-1','1-1-0','1-1-1','2-1-0','2-1-1','2-1-2','0-1-2','2-1-3','5-1-0','11-1-0','12-1-0'],
 ['1-0-0','1-0-1','9-0-0', // 12/25 矩形翻折、五种基本句型
  '0-2-0','0-2-1','1-2-0','12-2-0','9-2-0','1-2-1'],
 ['2-0-0','2-0-1','2-0-2','11-0-0','2-2-0','4-2-0'], // 圆与短文填空
 ['3-1-0','7-1-0'], // 测量与误差
 ['4-0-0','4-0-1','4-0-2','4-0-3','4-0-4','4-0-5','2-0-3','4-0-6','4-0-7','12-0-0'], // 坐标
 ['5-0-0','5-0-1','5-0-2','6-0-0','6-0-1','13-0-0'], // 三角形全等
 ['6-0-2','6-1-0'],
 ['5-2-0','7-2-0'], // Unit 5
 [],
 ['4-1-0','4-1-1','9-1-0'], // 速度与单位换算
 [],
 ['11-2-0'], // Unit 6
 ['6-2-0'], // 两个单元学完后再独立小测
 ['13-1-0','13-2-0']
];
export const tasks=completeDays([
 ...topicDays.flatMap((ids,day)=>ids.map(id=>({...byId.get(id),day}))),
 // 最后三天每天完成一组考前回顾，保留原来的任务键。
 ...originalTasks.filter(t=>t.day>=topicDays.length).map(t=>t.day>=27?{...t,day:dates.length-3+(t.day-27)}:t)
]);
const key='growing-math-lessons-v1';
function envelope(storage){
 const raw=storage.getItem(key);
 const data=raw===null?{version:1,topics:{}}:JSON.parse(raw);
 if(data?.version!==1||!data.topics||typeof data.topics!=='object'||Array.isArray(data.topics))throw Error('课程记录无法读取');
 return data;
}
export function readSprint(storage){
 return sprintRecords(envelope(storage));
}
function sprintRecords(data){
 const records={...data.finalSprint202612};
 // 两天的读图口述是同一任务。仅在旧入口有记录时也能回看。
 if(!records['0-1-2']&&records['1-1-2'])records['0-1-2']=records['1-1-2'];
 return records;
}
export function writeSprint(storage,id,record){
 const data=envelope(storage);
 const records=sprintRecords(data);
 if(id==='0-1-2')delete records['1-1-2'];
 if(record)records[id]=record;
 else delete records[id];
 storage.setItem(key,JSON.stringify({...data,finalSprint202612:records}));
 return records;
}
// 首答和复测共用任务 ID。核对时保留原始输入，记下结果时补齐自评。
export function sprintAttempt(task,answers,date){
 const rows=(task.items||[]).map(([prompt,expected,reason,options],i)=>{
  const answer=answers[i]||'';
  const correct=i>=task.selfCheckFrom?null:matchesAnswer(answer,expected);
  const choice=options?{options}:null;
  return {prompt,answer,expected,correct,reason:reason||task.question?.reason,...choice};
 });
 return {date,retry:!!task.retry,rows};
}
export function matchesAnswer(value,expected){
 if(/^SV(?:O[OC]?|P)?$/.test(expected))return matchesPattern(value,expected);
 const answer=value.normalize('NFKC').trim().toLowerCase().replace('−','-').replace(/\s+/g,' ');
 return answer===expected.toLowerCase()||!!answer&&Number(answer)===Number(expected);
}
// 页内练习允许提前作答，复测和其他任务仍按计划日期开放。
export function canWorkOnTask(task,today){
 return task.day<=today||(!task.retry&&Array.isArray(task.items)&&task.items.length>0);
}
export function nextDay(day){
 return day+1<dates.length?day+1:null;
}
export function agenda(records,today){
 return tasks.flatMap(t=>{
  const r=records[t.id];
  const day=Math.min(r?.defer??t.day,dates.length-1);
  const regular={...t,day,done:!!r?.done};
  if(!r?.weak||r.pass||r.due==null)return [regular];
  const explain=t.subject===1&&r.errors>=2;
  // 调课后旧复测可能与原题落在同一天，同一题需分开作答。
  const due=Math.max(Math.min(Math.max(r.due,today),dates.length-1),day+1);
  if(due>=dates.length)return [regular];
  return [regular,{...t,day:due,retry:true,
   title:(explain?'先口述完整步骤，再独立重做 · ':'独立复测 · ')+t.title}];
 });
}
