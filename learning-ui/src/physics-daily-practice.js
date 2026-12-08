import {sourceFingerprint} from './math-daily-selection.js';

export const PHYSICS_DAILY_KEY='growing-physics-daily-pilot-v1:physics-8a-05:phy-length';
const asset='jiangnanhui-source-assets/physics/';
const objective='全部空或选项完全正确得2分，否则0分；不要求步骤。接受等价单位换算、科学记数法、错误/不正确等同义表达。题干已给出的单位不要求重复填写。';
// Reviewed source excerpts. Original IDs, source metadata and bank contents stay intact.
export const LENGTH_SETS=[[
 {id:'jnhphysics-157008-4',hash:'2faf4d85',rubric:objective},
 {id:'jnhphysics-157007-13',hash:'eaa84d97',rubric:objective,
  sourcePart:'全题；规范科学记数法和填空标记',
  prompt:'纳米是很小的长度单位，1 nm＝_____ cm。一根头发丝的直径约为 \\(7×10^{-2}\\) mm，合 _____ μm。',
  answer:'10^-7；70',explanation:'1 nm=10⁻⁹ m=10⁻⁷ cm；7×10⁻² mm=0.07×1000 μm=70 μm。'},
 {id:'jnhphysics-171019-focus1-example-2',hash:'4e64944c',sourcePart:'仅第（1）问；补充选尺理由',printWide:true,
  prompt:'小波用一根绳量取领口长度，再用图中的A、B两把刻度尺测量。请选择更精确的刻度尺，说明理由，并写出领口长度。',
  answer:'选B；B的分度值1 mm，小于A的1 cm；长度约33.75 cm。',
  explanation:'分度值越小，读数越精细。B尺每小格1 mm，应估读到0.1 mm（0.01 cm）；绳左端在0.00 cm，右端约33.75 cm。',
  rubric:'选择B得0.5分；说明B分度值1mm，比A的1cm小（或同义比较）得0.5分；长度33.75cm得1分，接受33.74～33.76cm的合理估读及等价单位且精度一致。长度数值正确但缺单位或未保留估读位，仅得长度项0.5分。仅写正确长度得1分。'},
 {id:'jnhphysics-157007-22',hash:'9ab7ae5',sourcePart:'仅第（2）问；补充差值计算与方法理由',printWide:true,
  crop:{file:'daily-length-157007-22.png',box:[160,0,691,129],sourceSHA256:'27618b0e45881e52f5f5fdb66130354ccb563be79b7d99ce7b9e2603f537465a'},
  prompt:'观察图2，写出刻度尺的分度值，并计算物体的长度（写出两端读数和计算过程）。再判断图3中甲、乙哪种方法符合测量要求，说明理由。',
  answer:'分度值0.1 cm；L=6.50 cm−3.50 cm=3.00 cm；乙，刻度面紧贴被测物体。',
  explanation:'1 cm分成10格，每格0.1 cm。左端不在零刻线，长度应为末端读数减去起点读数，并估读到0.01 cm。乙把刻度线所在面贴紧物体，可减少读数偏差。',
  rubric:'分度值0.1cm（或1mm）得1分；写出6.50−3.50的差值计算得1分（两端均估读到0.01cm，单纯抄读数而未作差得0.5分）；长度3.00cm得1分，合理估读2.98～3.02cm且精度单位正确均可，数值正确但缺单位或缺估读位得0.5分；选乙得0.5分，说明刻度面紧贴物体得0.5分。各项独立计分，接受等价单位与解法。'}
],[
 {id:'jnhphysics-98283-5',hash:'219ad0a5',rubric:objective},
 {id:'jnhphysics-157008-14',hash:'55cb5092',rubric:objective,printWide:true},
 {id:'jnhphysics-157008-22',hash:'1fec0039',sourcePart:'仅第（1）问；补充直径计算过程',
  crop:{file:'daily-length-157008-22.png',box:[0,0,245,298],sourceSHA256:'44129ef5353e3217883b1eab5881b533f7c9e6cfca2d0a52afd5fc171c96e81d'},
  prompt:'如图甲，用两块三角板配合刻度尺测量圆柱体直径。写出刻度尺的分度值，并根据两侧读数计算圆柱体直径。',
  answer:'分度值1 mm；d=9.20 cm−8.00 cm=1.20 cm。',
  explanation:'1 cm之间有10个小格，分度值为1 mm。两块三角板内侧分别对齐8.00 cm、9.20 cm，直径为两读数之差1.20 cm。',
  rubric:'分度值1mm得0.5分；列式9.20−8.00得0.5分；直径1.20cm得1分，合理估读1.18～1.22cm且精度单位正确也可。数值正确但缺单位或未保留估读位，结果项得0.5分；接受等价单位。'},
 {id:'jnhphysics-170699-regular-7',hash:'90b2a5d3',sourcePart:'全题由填空改为手写分析；补充纠正方法',printWide:true,
  prompt:'图中甲、乙两种测量木块长度的方法，哪种正确？指出另一种方法的两处错误，并分别说明怎样纠正。',
  answer:'甲正确。乙的尺与木块不平行、刻度面未贴紧木块；应把尺沿被测长度方向放平行，并让刻度线所在面紧贴木块。',
  explanation:'尺要沿被测长度方向与物体平行，刻度面要贴紧物体；甲满足要求。乙的倾斜放置和刻度面远离物体都会影响读数。',
  rubric:'判断甲正确得1分；指出乙的尺与物体不平行得1分；指出刻度面没有贴紧物体得1分；对应纠正方法各0.5分，共1分。纠正与错误可在同一句表达，接受等价语言。只写甲得1分。'}
]];

function makeSet(bank,profiles){
 if(!Array.isArray(bank?.questions))throw Error('物理题库尚未加载完整，请刷新。');
 return profiles.map((p,i)=>{
  const original=bank.questions.find(q=>q.id===p.id);
  if(!original||original.subject!=='physics'||original.unitId!=='physics-8a-05'||original.topic!=='phy-length'||original.reviewStatus!=='verified'||!original.source?.title||sourceFingerprint(original)!==p.hash)throw Error('刻度尺题组原题已变化或未完整加载，需要重新核验：'+p.id);
  const q=JSON.parse(JSON.stringify(original));
  const diagram=p.crop?`<img src="${asset+p.crop.file}" alt="${i===3?'图2刻度尺读数与图3甲乙测量方法':'图甲：两块三角板配合刻度尺测圆柱直径'}">`:q.diagram;
  const result={...q,...Object.fromEntries(['prompt','answer','explanation','rubric','printWide'].filter(k=>p[k]!=null).map(k=>[k,p[k]])),
   type:['choice','fill','solution','solution'][i],points:i===3?4:2,level:i===3?'improved':'basic',
   sourceQuestionId:q.id,sourceLevel:q.level,sourcePart:p.sourcePart||'全题',sourceContentFingerprint:p.hash,
   sourceSnapshot:JSON.parse(JSON.stringify(original)),selectionMethod:'reviewed-physics-length-v1',
   diagram,questionImages:p.crop?[asset+p.crop.file]:q.questionImages,figureCrop:p.crop||null};
  delete result.fillRule; // A rewritten excerpt must never inherit a whole-source answer matcher.
  return result;
 });
}
export const physicsDailyQuestions=bank=>makeSet(bank,LENGTH_SETS[0]);
export async function selectPhysicsDailyQuestions(bank,attempts,{onProgress=()=>{},signal}={}){
 const stage=async(n,text)=>{signal?.throwIfAborted();await onProgress(n,text);signal?.throwIfAborted();};
 await stage(10,'正在检查已核验的刻度尺题组');
 const ids=new Set(attempts.flatMap(a=>a.questions.map(q=>q.sourceQuestionId||q.id)));
 const prompts=new Set(attempts.flatMap(a=>a.questions.map(q=>q.prompt.replace(/\s/g,''))));
 const set=LENGTH_SETS.find(profiles=>profiles.every(p=>!ids.has(p.id)));
 if(!set)throw Error('本试点的已核验题组已用完，请补充新题；原成绩和原稿已保留。');
 await stage(45,'正在核对原题版本、摘选小问和题图');
 const questions=makeSet(bank,set);
 if(questions.some(q=>prompts.has(q.prompt.replace(/\s/g,''))))throw Error('题组与历史题干重复，请补充新题。');
 await stage(90,'四题已核对，正在保存新一轮练习');
 return questions;
}
