import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const asset=name=>readFileSync('workspace/skills/physics-concept-video/assets/concept/'+name,'utf8')
const quiz=asset('quiz.js').replaceAll('sessionStorage.','examStore.')
 .replace('<strong>${daily?.written(index)', '<strong data-grade="${daily?.written(index)?(daily.drafts[index].auto?"right":"self"):earned(index)?"right":"wrong"}">${daily?.written(index)')
const daily=asset('daily.js').replace('<recall-voice></recall-voice>','').replace('说出解答过程，也可以打字','输入解答过程')
const css=asset('quiz.css')

// 使用原片尾组件。沙箱不能直接读取课堂存储，由父页按账号和知识点保存。
export function withExam(html,node,row){
 const questions=row.map(q=>({...q,lesson:node.title,images:[]}))
 const revision=createHash('sha256').update(JSON.stringify(questions)).digest('hex').slice(0,12)
 const player=`<style>
${css}
#stage.assessing {height:100dvh;min-height:260px;padding:0}
#stage.assessing :is(canvas,#sub){visibility:hidden}
#exam{bottom:86px;background:#0c192b;color:white;cursor:default}
:where(#exam) button{font:inherit;color:inherit;background:#15324c;border:1px solid #58819e;border-radius:12px;min-height:44px;cursor:pointer}
#exam button:focus-visible{outline:3px solid #ffd166}
#exam button.right:disabled{color:#bcffe1;background:#103d40;border-color:#78e8bf}
#exam button.wrong:disabled{color:#ffb4b4;background:#3a2029;border-color:#ff9898}
#exam #response:has(#next) strong[data-grade=right]{color:#bcffe1}
#exam #response:has(#next) strong[data-grade=wrong]{color:#ffb4b4}
#lesson-controls #examEntry{width:auto;padding-inline:8px;font:inherit}
#examEntry span{display:none}
#examEntry:before{content:'片尾考核'}
#vp:has(.assessing) #lesson-controls{opacity:1}
#vp:has(.assessing) #lesson-controls *{pointer-events:auto}
@media(max-width:540px){#examEntry:before{content:'考核'}#lesson-controls .clock,#lesson-controls .segment{display:none}#lesson-controls #bar{margin-left:6px}}
@media(max-width:410px){#lesson-controls .sound input{display:none!important}#lesson-controls .row,#lesson-controls .display{gap:0}}
</style>
<script>
(()=>{
 const TL=LESSON, dailyRevision='${revision}',endQuestions=${JSON.stringify(questions).replaceAll('<','\\u003c')};
 for(const q of endQuestions){
  const title=TL.beats[Number(q.part)-1]?.[0];
  q.scene=Math.max(0,TL.scenes.findIndex(s=>s.title===title));
 }
 const audio=document.querySelector('#audio'),stage=document.querySelector('#stage');
 const send=(event,detail={})=>parent.postMessage({type:'math-lesson-embed',nodeId:TL.meta.knowledgeId,version:TL.meta.version,event,...detail},'*');
 const examStore={getItem:()=>__MATH_EXAM_DRAFT__,setItem:(_,draft)=>send('exam-save',{draft})};
 stage.insertAdjacentHTML('beforeend','<section id="exam" aria-label="片尾考核" hidden></section><span hidden id="line"></span>');
 document.querySelector('#lesson-controls .zoom').insertAdjacentHTML('beforebegin','<button hidden id="examEntry"><span></span></button>');
 const panel=document.querySelector('#exam');
 for(const event of ['click','keydown'])panel.addEventListener(event,e=>e.stopPropagation());
 ${daily}
 ${quiz}
 const exam=mountExam({enter:()=>{audio.pause();send('resize',{height:660})},replay(scene){
  exam.close();audio.currentTime=scene.at;audio.play();
 }});
 addEventListener('lesson-finished',()=>exam.open());
 addEventListener('message',e=>{
  if(e.source===parent&&e.data?.type==='math-lesson-control'&&e.data.event==='pause')audio.pause();
 });
 audio.addEventListener('play',()=>{if(exam.active()){exam.close();send('resize',{height:460})}send('playing')});
 exam.restore();
})();
</script>`
 if(!html.includes("addEventListener('lesson-finished',restore)")||!html.includes('</body>'))throw Error('讲解模板已变化 '+node.id)
 return {revision,html:html.replace("addEventListener('lesson-finished',restore);","").replace('</body>',()=>player+'</body>')}
}
