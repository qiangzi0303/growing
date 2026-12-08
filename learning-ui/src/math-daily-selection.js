// Eligibility is reviewed against actual source content, not inferred from an
// entire specialist worksheet's difficulty label. Never rewrite source numbers.
export function sourceFingerprint(q){
 let hash=2166136261;
 for(const c of JSON.stringify([q.prompt,q.answer,q.explanation,q.options||[],q.diagram||'']))hash=Math.imul(hash^c.charCodeAt(0),16777619);
 return (hash>>>0).toString(16);
}
const objective='答案完全正确得2分，否则0分；不要求推导步骤。';
export const COORDINATE_SELECTION_PROFILES=[
 {id:'ms26-19-4-1',hash:'34de4d06',slot:0,reason:'按定义读取角度与距离，辨别有序数对的顺序',rubric:objective},
 {id:'ms26-19-5-1',hash:'e667fe0f',slot:0,reason:'按距离坐标定义判断两侧位置的四种组合',rubric:objective},
 {id:'ms26-20-8-1',hash:'ac012875',slot:0,reason:'用已学勾股定理求半径，再读出负半轴坐标',rubric:objective},
 {id:'ms26-20-13-1',hash:'d5661723',slot:1,reason:'有序数对表示位置，累计同向旋转角度',rubric:objective},
 {id:'ms26-20-16-1',hash:'ae6a18ef',slot:1,reason:'两次直接使用中点坐标关系',rubric:objective},
 {id:'ms26-20-18-1',hash:'b42d63e7',slot:1,reason:'由三角形面积求轴上点，保留正负两种位置',rubric:objective},
 {id:'jnh-168586-example-2',hash:'63ff7953',slot:2,stopBeforePart:2,reason:'仅选已知底和高的直接面积计算',answer:'10',explanation:'AB=2-(-3)=5，点C到x轴的距离为4，所以三角形ABC面积为5×4÷2=10。',rubric:'正确面积10得1分；确定底5、高4并列出三角形面积算式得1分。'},
 {id:'jnh-168587-q13',hash:'22b54bf',slot:2,stopBeforePart:2,reason:'仅选定义下的直接坐标代入，不含参数反求',answer:'N=(-4,12)',explanation:'按3系联动点定义，N=(5+3×(-3),3×5+(-3))=(-4,12)。',rubric:'正确坐标(-4,12)得1分；按定义代入写出两坐标算式得1分。'},
 {id:'jnh-168586-variant-3-1',hash:'513ddd4',slot:2,stopBeforePart:2,reason:'仅选坐标轴上的底和高直接求面积',answer:'3',explanation:'OA=2，OB=3，三角形AOB面积为2×3÷2=3。',rubric:'正确面积3得1分；确定底2、高3并列出面积算式得1分。'},
 {id:'jnh-168587-variant-4-2',hash:'ce9fdde7',slot:3,stopBeforePart:3,reason:'定义映射的直接应用和参数反求，去掉末问分类讨论',answer:'(1)B=(12,15)；(2)a+b=2。',explanation:'(1)B=(2×3+6,3+2×6)=(12,15)。(2)2a-1=9得a=5，b=2-a=-3，所以a+b=2。',rubric:'(1)正确代入两坐标算式得1分，B=(12,15)得1分；(2)由2a-1=9求a=5得1分，求b=-3且a+b=2得1分。共4分。'},
 {id:'jnh-168587-variant-4-3',hash:'acdbc8eb',slot:3,stopBeforePart:3,reason:'定义映射与参数反求，去掉末问几何推理',answer:"(1)P'=(0,0)；(2)k=-3，n=1。",explanation:"(1)P'=(-2+2×1,1+(-2)/2)=(0,0)。(2)6+3k=-3得k=-3，n=3+6/(-3)=1。",rubric:'(1)按定义写出两坐标算式得1分，(0,0)得1分；(2)列式并求得k=-3得1分，n=1得1分。共4分。'},
 {id:'jnh-168586-variant-2-1',hash:'475d2f67',slot:3,reason:'非负性反求参数，再依据坐标求面积，两步综合',rubric:'(1)说明两个非负项均为0得1分，求得a=-2、b=-1得1分；(2)确定BC=5、高2得1分，列式求面积5得1分。共4分。'}
];
const types=['choice','fill','solution','solution'];
const names=['基础选择题','基础填空题','基础解答题','提高解答题'];
function excerpt(source,profile,figure){
 const q=JSON.parse(JSON.stringify(source));
 if(profile.stopBeforePart){
  const boundary=new RegExp(`[（(]${profile.stopBeforePart}[）)]`).exec(q.prompt);
  if(!boundary)throw Error('题目小问结构已变化，需要重新核验');
  q.prompt=q.prompt.slice(0,boundary.index).trim();q.answer=profile.answer;q.explanation=profile.explanation;
 }
 return {...q,sourceQuestionId:source.id,sourceLevel:source.level,sourceContentFingerprint:profile.hash,
  sourcePart:profile.stopBeforePart===2?'仅第（1）问':profile.stopBeforePart===3?'仅第（1）（2）问':'全题',
  points:profile.slot===3?4:2,level:profile.slot===3?'improved':'basic',rubric:profile.rubric,
  selectionReason:profile.reason,selectionMethod:'reviewed-source-bank-v1',diagram:figure(source)||source.diagram||''};
}
export async function selectDailyQuestions(bank,attempts,{figure=()=>'',onProgress=()=>{},signal}={}){
 const stage=async(percent,message)=>{signal?.throwIfAborted();await onProgress(percent,message);signal?.throwIfAborted();};
 await stage(10,'正在检索真题题库和专题训练');
 if(!Array.isArray(bank?.questions))throw Error('题库未加载完整，请刷新后重试。');
 const sources=new Map(bank.questions.map(q=>[q.id,q]));
 const resourceIds=new Set((bank.resources||[]).map(r=>String(r.documentId)));
 const visible=q=>!bank.bankExtrasOnly||!q.application||[q.source,...(q.sourceAliases||[])].some(s=>[s?.documentId,s?.resourceId].some(id=>id!=null&&resourceIds.has(String(id))));
 const usedIds=new Set(attempts.flatMap(a=>a.questions.map(q=>q.sourceQuestionId||q.id)));
 const normalize=s=>String(s).replace(/\s/g,'');
 const usedPrompts=new Set(attempts.flatMap(a=>a.questions.map(q=>normalize(q.prompt))));
 const pools=[[],[],[],[]];let changed=0;
 for(const profile of COORDINATE_SELECTION_PROFILES){
  const q=sources.get(profile.id);
  if(!q||!visible(q)||q.topic!=='coordinates'||q.type!==types[profile.slot]||q.reviewStatus!=='verified'||!q.source?.title||usedIds.has(q.id))continue;
  if(sourceFingerprint(q)!==profile.hash){changed++;continue;}
  const candidate=excerpt(q,profile,figure);
  if(!usedPrompts.has(normalize(candidate.prompt)))pools[profile.slot].push(candidate);
 }
 await stage(40,'已排除历史用题，正在匹配考点和难度');
 const missing=pools.map((pool,i)=>pool.length?null:names[i]).filter(Boolean);
 if(missing.length)throw Error(`题库中尚缺未使用且已核准的${missing.join('、')}，无法组成同难度4题。${changed?'部分原题已更新，需要重新核准。':''}请补充或核准候选题；原记录已保留。`);
 const selected=pools.map(pool=>pool[0]);
 if(new Set(selected.map(q=>q.sourceQuestionId)).size!==4)throw Error('候选题来源重复，请重新核准题组。');
 await stage(70,'已选出4道题，正在载入题目和配图');
 for(const q of selected){
  if(!q.explanation||q.answer==null||!q.rubric||(/如图/.test(q.prompt)&&!q.diagram))throw Error('候选题的答案或题图不完整，原记录已保留。');
 }
 await stage(90,'题组已就绪，正在保存新一轮练习');
 return selected;
}
