<script setup>
import {Button,Icon} from 'vant';
import {ref,nextTick,watch,onMounted,onBeforeUnmount} from 'vue';

defineProps({subject:{type:String,required:true},derivationHref:String,hasVideos:Boolean,hasReview:Boolean});
const panel=defineModel({type:String,default:''});
function toggle(name){panel.value=panel.value===name?'':name;}
const papers={
 math:[
  {id:'math-monthly-202612',title:'12 月数学月考',detail:'10 题',pages:3,extra:'答案',word:true},
  {id:'video-six-20261215',title:'视频讲解六题再练',detail:'6 题',pages:4},
  {id:'triangles-20261210',title:'三角形错题再练',detail:'5 题',pages:1,extra:'方法卡'},
  {id:'coordinates-12-202612',title:'平面直角坐标系同类题',detail:'12 题',pages:4,extra:'答案',word:true},
  {id:'coordinates-review-20261201',title:'平面直角坐标系错题订正',detail:'错因与解法',pages:2}
 ],
 physics:[
  {id:'physics-monthly-202612',title:'12 月物理月考',detail:'14 题',pages:1},
  {id:'uniform-20261212',title:'匀速直线运动错题重练',detail:'双面练习',pages:2},
  {id:'speed-20261210',title:'速度错题巩固',detail:'练习卷',pages:1}
 ]
};
const selected=ref(null),sheet=ref(),failed=ref('');
function clear(){selected.value=null;failed.value='';}
watch(panel,clear);
onMounted(()=>window.addEventListener('afterprint',clear));
onBeforeUnmount(()=>window.removeEventListener('afterprint',clear));
async function printPaper(paper){
 if(selected.value)return;
 failed.value='';
 selected.value=paper;
 await nextTick();
 const root=sheet.value;
 if(!root)return;
 try{
  await Promise.all([...root.querySelectorAll('img')].map(image=>image.decode()));
  if(sheet.value===root&&panel.value==='print')window.print();
 }catch{
  if(sheet.value===root){selected.value=null;failed.value=paper.id;}
 }
}
</script>
<template>
 <div class="paper-tools" @keydown.esc="panel=''">
  <nav class="catalog-buttons" :class="{'math-derivation-tools':derivationHref,'with-review':hasReview}" :aria-label="subject==='math'?'数学学习工具':'物理学习工具'">
   <Button v-if="derivationHref" tag="a" :href="derivationHref">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20 10 4l11 16H3Zm7-16v16m0-4h4v4"/></svg>模型推导
   </Button>
   <Button v-if="hasVideos" :aria-expanded="panel==='video'" aria-controls="math-video-list" @click="toggle('video')">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M10 8.5v7l5.5-3.5Z" fill="currentColor"/></svg>视频讲解
    <Icon :name="panel==='video'?'arrow-up':'arrow-down'" aria-hidden="true"/>
   </Button>
   <Button v-if="hasReview" :aria-expanded="panel==='review'" :aria-controls="subject+'-today'" @click="toggle('review')">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>开始补弱
    <Icon :name="panel==='review'?'arrow-up':'arrow-down'" aria-hidden="true"/>
   </Button>
   <Button :aria-expanded="panel==='print'" aria-controls="wrong-print-list" @click="toggle('print')">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1"/></svg>错题打印
    <Icon :name="panel==='print'?'arrow-up':'arrow-down'" aria-hidden="true"/>
   </Button>
  </nav>
  <ul v-show="panel==='print'" id="wrong-print-list" aria-label="错题打印">
   <li v-for="paper in papers[subject]" :key="paper.id">
    <div><strong>{{paper.title}}</strong><small>A4 · {{paper.detail}} · {{paper.pages}} 页</small></div>
    <div class="paper-actions">
     <button type="button" :disabled="!!selected" :aria-label="'打印'+paper.title" @click="printPaper(paper)">打印</button>
     <a :href="'paper-downloads/'+paper.id+'.pdf'" :download="paper.title+'.pdf'" :aria-label="'下载'+paper.title+' PDF'">PDF</a>
     <a v-if="paper.extra" :href="'paper-downloads/'+paper.id+(paper.extra==='方法卡'?'-guide':'-key')+'.pdf'" :download="paper.title+'-'+paper.extra+'.pdf'" :aria-label="'下载'+paper.title+paper.extra">{{paper.extra}}</a>
     <a v-if="paper.word" :href="'paper-downloads/'+paper.id+'.docx'" :download="paper.title+'（含解析）.docx'" :aria-label="paper.title+'，下载 Word 版（含解析）'">Word<Icon name="down" aria-hidden="true"/></a>
    </div>
    <small v-if="failed===paper.id" role="alert">暂时无法直接打印，请下载 PDF 打印。</small>
   </li>
  </ul>
 </div>
 <Teleport to="body" v-if="selected">
  <div ref="sheet" class="wrong-print-sheet" aria-hidden="true">
   <img v-for="n in selected.pages" :key="n" :src="'paper-downloads/'+selected.id+'-'+n+'.webp'" alt="">
  </div>
 </Teleport>
</template>
<style scoped>
.paper-tools{margin:4px 0 20px}
.math-tools .paper-tools{margin:0}
.catalog-buttons{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);width:fit-content;max-width:100%;gap:8px}
.paper-tools .catalog-buttons>.van-button{height:auto;min-height:44px;padding:6px 12px;background:var(--ui-surface);border:1px solid var(--ui-line);border-radius:10px;color:var(--ui-accent);font-size:.875rem;font-weight:600}
@media(min-width:601px) and (pointer:fine){.paper-tools .catalog-buttons>.van-button{min-height:36px}}
.catalog-buttons :deep(.van-button__text){display:flex;align-items:center;gap:5px}
.catalog-buttons svg{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
.catalog-buttons .van-icon{font-size:12px}
.paper-tools .catalog-buttons>.van-button[aria-expanded=true]{background:var(--ui-accent);border-color:var(--ui-accent);color:white}
#wrong-print-list{list-style:none;margin:10px 0 0;padding:0 16px;background:var(--ui-surface);border:1px solid var(--ui-line);border-radius:16px}
#wrong-print-list li{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 12px;padding:12px 0;color:var(--ui-ink);font-size:1rem}
#wrong-print-list li+li{border-top:1px solid var(--ui-line)}
#wrong-print-list small{display:block;color:var(--ui-muted);font-size:.8125rem;margin-top:4px}
.paper-actions{display:flex;gap:6px;flex-wrap:wrap}
.paper-actions :is(a,button){display:inline-flex;gap:5px;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:0 8px;border:0;border-radius:9px;text-decoration:none;color:var(--ui-accent);font:inherit;font-size:.875rem;font-weight:600;cursor:pointer}
.paper-actions button{background:var(--ui-soft)}
.paper-actions button:disabled{opacity:.6;cursor:wait}
#wrong-print-list [role=alert]{width:100%}
.paper-tools :is(button,a):focus-visible{outline:3px solid var(--ui-accent);outline-offset:2px}
.paper-tools :is(button,a):active{opacity:.7}
@media(hover:hover){.paper-tools .catalog-buttons>.van-button:not([aria-expanded=true]):hover,.paper-actions a:hover{background:var(--ui-soft);color:var(--ui-accent)}.paper-actions a:hover{text-decoration:underline}}
@media(max-width:560px){
 .catalog-buttons.with-review{width:100%;grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:480px){
 .catalog-buttons{gap:5px}
 .paper-tools .math-derivation-tools>.van-button{padding-inline:5px}
 .math-derivation-tools :deep(.van-button__text){gap:3px}
 #wrong-print-list{padding:0 12px}
 #wrong-print-list li{flex-direction:column;align-items:flex-start;gap:8px}
}
@media(max-width:368px){.math-derivation-tools svg{display:none}}
</style>
<style>
.wrong-print-sheet{display:none}
@media print{
 @page wrongSheet{size:A4 portrait;margin:0}
 body:has(>.wrong-print-sheet){page:wrongSheet;margin:0!important;padding:0!important;background:white!important}
 body:has(>.wrong-print-sheet)>:not(.wrong-print-sheet){display:none!important}
 body>.wrong-print-sheet{display:block!important}
 .wrong-print-sheet img{display:block;width:210mm;height:296.8mm;max-width:none;break-inside:avoid}
 .wrong-print-sheet img+img{break-before:page}
}
</style>
