export const {math,english,physics}=window.materials
const {practice}=window.GrowingEnglishPointCourses.get(english.unitId)
export const subjects={math:'数学',english:'英语',physics:'物理'}
export const tools=['见面问候','认识新同学','词汇与搭配','问候句子闯关','阅读句子闯关']
export const links=[0,4,2,3,5]
export const localFile=location.protocol==='file:'
export function current(){
 const [name,n,p]=location.hash.slice(1).split('/')
 const subject=Object.hasOwn(subjects,name)?name:'math'
 const items=subject==='math'?math:subject==='physics'?physics:english.lessons
 const index=Number.isInteger(+n)&&+n>=0&&+n<(subject==='english'?6:items.length)?+n:0
 if(subject==='english'){
  const reading=index===4||index===5
  const lesson=items[Number(reading)]
  const group=practice.groups[lesson.id]
  const point=group.find(x=>x.id===p)||group[Number(index===1)]
  return {subject,index,lesson,point,topic:english.topics[Number(reading)],tool:index===1?0:links.indexOf(index)}
 }
 const lesson=items[index]
 if(subject==='math')return {subject,index,items,lesson,prompt:lesson.recall,rubric:lesson.rubric}
 const match=key=>lesson.parts.find(s=>s.startsWith('**'+key+'**'))?.split('**')[2]
 return {subject,index,items,lesson,prompt:match('闭卷复述'),rubric:match('答疑')}
}

// 预览自测仅在当前浏览器标签页内保留，不调用学生记录服务。
const key=id=>'classroom-preview:v1:'+id
const cache=new Map()
export function read(id){
 if(cache.has(id))return cache.get(id)
 try{return JSON.parse(sessionStorage.getItem(key(id)))}catch{return null}
}
export function save(id,value){
 cache.set(id,value)
 try{sessionStorage.setItem(key(id),JSON.stringify(value))}catch{/* 本地文件禁止存储时保留本页作答 */}
 return value
}
export const englishActions={
 pointRead:(l,p)=>read([english.unitId,l,p].join('/')),
 pointSave:(l,p,r,base)=>save([english.unitId,l,p].join('/'),practice.savedRecord(practice.point(l,p),r,base)),
 oralPoint(id){
  const {lesson,subject}=current()
  if(subject!=='english'||!practice.point(lesson.id,id))return
  const index=lesson.id==='reading'?4:practice.groups.greetings.findIndex(x=>x.id===id)
  history.replaceState(null,'','#english/'+index+'/'+id)
 }
}
