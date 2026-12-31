import {createHash} from 'node:crypto'
export function pairedSets(n,unitId,bankRevision){
 return n.cases.map(({prompt,answer,method,choice,fill,basic},r)=>{
  const [stem,...options]=choice.split('~')
  const [blank,value]=fill.split('~'),[task,solution]=basic.split('~')
  const index=(n.pages+r)%3
  options.splice(index,0,options.shift())
  return [
   {type:'choice',prompt:stem+'（　）',options,answer:index,explanation:'应选“'+options[index]+'”。'+n.review},
   {type:'fill',prompt:blank,answer:value,explanation:'填入 '+value+' 后检查题意。'+n.pitfall},
   {type:'solution',prompt:task,answer:solution,explanation:n.review,rubric:'列式或理由 1 分，正确结论 1 分。'},
   {type:'solution',prompt,answer,explanation:method,rubric:'提取条件 1 分，推导 2 分，结论 1 分。接受等价方法。'}
  ].map((q,i)=>{
   const id=n.id+'-daily-'+(r+1)+'-'+(i+1)
   return {...q,id,unitId,bankRevision,topic:n.id,points:[2,2,2,4][i],level:i===3?'improved':'basic',
    part:r?6:3,sourceQuestionId:id,sourcePart:n.section+' 配套练习 '+(r+1)+'-'+(i+1),
    sourceUnitId:unitId,dailyUnitId:unitId,dailyNodeId:n.id,application:false,
    source:{title:(unitId.startsWith('math-9')?'九':'七')+'年级课程配套题 · '+n.title,resourceId:n.id,questionNumber:String(r*4+i+1)},
    rubric:q.rubric||'完全正确得 2 分，否则 0 分。'}
  })
 })
}
// 每节两道原创选择题的独立答案，按教材节次排列。仅用于本地课程练习，未作为原卷题入库。
const checked={
 3:['3','2a + 1','3x − 1','(a + b)²','−ba²','3'],
 4:['2x = 8','两边同加 2','3x − 1 = 0','+x','x − 3','速度差'],
 5:['篮球','长方体','线段','圆','6','圆'],
 6:['射线','1','直角','钝角','相等','垂线段的长度','同位角相等','相等','2','n − 2'],
 7:['x⁵','2a³','a⁸','a⁴','x⁵','1/4'],
 8:['6x²','m²','ab − ac','3','−2','9','x² − 4x + 4','(a + b)(a − b)'],
 9:['边长','抽屉直线拉出','2','自身','形状和大小','90°'],
 10:['x + y = 3','(1, 3)','(5, 3)','方程组的解','相加','减少未知数个数','x 和 y','2','3x + 5y','x − y = 7'],
 11:['x ≥ 8','−1','2x < 5','空心点','x < −3','x > 3','x > 5','x = 2','x ≥ 60','≥ 20'],
 12:['89°','在线段上且平分线段','对顶角相等','结论能否由条件推出','已证定理','一般推理','1','60°']
}
const checked9={
 1:['x²＝4','一次','±4','0','−5','−9','(1−r)²','21%'],
 2:['圆上','直径','无数条','较长','三个不共线的点','形外','90°','相等','1','90°','45°','120°','2π','一段弧和两条半径','母线长','底面周长'],
 3:['5','加2','2','众数','数据个数','3次','集中','不变','3','4'],
 4:['1/2','相等','1/3','0','36','8'],
 5:['y＝1−x²','k≠−1','向下','3','顶点式','两个点','0','2','自变量范围','递减'],
 6:['1米','1∶5000','0.62','2','两个正方形','1','不能','夹角','4∶9','相似比','对应点','异侧','同一时刻','反射角等于入射角'],
 7:['邻直角边','越大','0与1之间','对边比斜边','1','√3','30°','大于45°','斜边和一个锐角','正弦','水平方向','余弦'],
 8:['各年级按比例随机抽取','普查','方差','中位数','折线图','与实际值对照','一正一反','1/2','在概率附近波动','充分混合','0','3%']
}
export function practice(n,sets){
 const [chapter,section]=n.section.split('.')
 return sets.map(([q],i)=>{
  const expected=(n.id.startsWith('m9')?checked9:checked)[chapter][2*(section-1)+i]
  if(!expected||new Set(q.options).size!==3||q.options[q.answer]!==expected)throw Error('请核对选择题 '+q.id)
  return {...q,id:n.id+'-choice-'+(i+1),originalType:'choice',application:true,reviewStatus:'verified',
   signature:createHash('sha256').update(q.prompt).digest('hex'),minutes:2}
 })
}
