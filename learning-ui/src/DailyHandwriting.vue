<script setup>
import {ref,onMounted,onBeforeUnmount,nextTick} from 'vue';
import {Button,showImagePreview} from 'vant';
import {courseMathHtml} from './course-math.js';
import {dailyPrompt} from './math-daily-practice.js';
const props=defineProps({question:Object,document:Object,readonly:Boolean,context:Object});
const emit=defineEmits(['change','save','close']);
const C=window.GrowingHandwriting;
const mathHtml=value=>courseMathHtml(value,window.GrowingMathFormat);
function previewFigure(){if(props.question.questionImages?.length)showImagePreview({images:props.question.questionImages,closeable:true});}
const doc=props.document?JSON.parse(JSON.stringify(props.document)):C.create(props.context?.subject||'math',props.context?.unitId||'math-8a-04',props.question.prompt);
const canvas=ref(),tool=ref('pen'),page=ref(0),message=ref('');
const clearedPages=new Map();
let stroke=null,pointer=null;
const render=()=>{if(canvas.value)C.draw(canvas.value,doc.pages[page.value]);};
function finish(){
 if(!stroke)return;
 stroke=null;pointer=null;C.change(doc);emit('change',doc);render();
}
function point(e){const r=canvas.value.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(C.WIDTH,(e.clientX-r.left)*C.WIDTH/r.width))),Math.round(Math.max(0,Math.min(C.HEIGHT,(e.clientY-r.top)*C.HEIGHT/r.height))),e.pressure||.5];}
function down(e){
 if(props.readonly||e.button!==0||stroke)return;
 if(C.count(doc)>=C.MAX_POINTS){message.value='笔迹已达到本份原稿上限，请先整理已有笔迹。';return;}
 canvas.value.setPointerCapture(e.pointerId);pointer=e.pointerId;
 stroke={tool:tool.value,width:tool.value==='eraser'?26:3,points:[point(e)]};doc.pages[page.value].push(stroke);render();
}
function move(e){if(stroke&&pointer===e.pointerId){if(C.count(doc)>=C.MAX_POINTS){finish();return;}stroke.points.push(point(e));render();}}
function end(e){if(pointer===e.pointerId)finish();}
function undo(){
 if(props.readonly)return;
 finish();
 if(doc.pages[page.value].length)doc.pages[page.value].pop();
 else{
  const history=clearedPages.get(page.value);
  if(!history?.length)return;
  doc.pages[page.value]=history.pop();
 }
 message.value='';C.change(doc);emit('change',doc);render();
}
function clearPage(){
 if(props.readonly)return;
 finish();message.value='';
 if(!doc.pages[page.value].length)return;
 if(!clearedPages.has(page.value))clearedPages.set(page.value,[]);
 clearedPages.get(page.value).push(doc.pages[page.value]);
 doc.pages[page.value]=[];C.change(doc);emit('change',doc);render();
}
async function turn(index){finish();page.value=index;await nextTick();render();}
async function addPage(){if(doc.pages.length>=C.MAX_PAGES)return;finish();doc.pages.push([]);C.change(doc);emit('change',doc);await turn(doc.pages.length-1);}
function save(){finish();emit('change',doc);emit('save');}
function close(){finish();emit('close');}
const leave=()=>finish();
onMounted(()=>{render();window.addEventListener('pagehide',leave);});
onBeforeUnmount(()=>{finish();window.removeEventListener('pagehide',leave);});
defineExpose({finish});
</script>
<template>
 <section class="daily-writing" aria-label="手写原稿工作台">
  <header><strong>{{readonly?'查看原稿':'手写答案'}}</strong><Button aria-label="返回每日一练" @click="close">返回题目</Button></header>
  <p class="writing-prompt" v-html="mathHtml(dailyPrompt(question))"/>
  <div v-if="question.diagram" class="writing-figure" :role="question.questionImages?.length?'button':undefined" :tabindex="question.questionImages?.length?0:undefined" :aria-label="question.questionImages?.length?'放大当前题图':undefined" @click="previewFigure" @keydown.enter.prevent="previewFigure" @keydown.space.prevent="previewFigure" v-html="question.diagram"/>
  <nav aria-label="手写工具">
   <template v-if="!readonly"><Button :aria-pressed="tool==='pen'" @click="tool='pen'">笔</Button><Button :aria-pressed="tool==='eraser'" @click="tool='eraser'">橡皮</Button><Button @click="undo">撤销</Button><Button @click="clearPage">清除</Button></template>
   <Button :disabled="page===0" @click="turn(page-1)">上一页</Button><span>{{page+1}} / {{doc.pages.length}}</span><Button :disabled="page===doc.pages.length-1" @click="turn(page+1)">下一页</Button><Button v-if="!readonly" :disabled="doc.pages.length>=C.MAX_PAGES" @click="addPage">加页</Button>
  </nav>
  <p v-if="message" role="alert">{{message}}</p>
  <canvas ref="canvas" :width="C.WIDTH" :height="C.HEIGHT" aria-label="手写答题画布" :class="{locked:readonly}" @pointerdown.prevent="down" @pointermove.prevent="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end"/>
  <footer v-if="!readonly"><Button type="primary" block @click="save">立即保存原稿</Button></footer>
 </section>
</template>
<style scoped>
.writing-figure :deep(img),.writing-figure :deep(svg){display:block;max-width:100%;max-height:280px;width:auto;height:auto}.writing-figure :deep(figure){margin:0}
.writing-figure[role=button]{cursor:zoom-in}
.daily-writing{padding:18px;background:#f6f7f4;color:#21372e;max-width:900px;margin:auto;box-sizing:border-box}.daily-writing header{display:flex;align-items:center;justify-content:space-between;gap:12px}.writing-prompt{white-space:pre-line;font-size:15px;line-height:1.8}.daily-writing nav{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:14px 0}.daily-writing nav .van-button{padding:8px 13px;min-height:42px}.daily-writing [aria-pressed=true]{background:#286349;color:#fff}.daily-writing canvas{width:100%;height:auto;display:block;background:#fff;border:1px solid #c5cec6;touch-action:none;box-sizing:border-box}.daily-writing canvas.locked{touch-action:pan-y}.daily-writing footer{position:sticky;bottom:0;padding-top:12px;background:#f6f7f4}
</style>
