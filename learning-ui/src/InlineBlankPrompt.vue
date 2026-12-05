<script setup>
import {computed,onMounted,ref,watch,nextTick} from 'vue';
import {blankLayout,blankValues,blankAnswer} from './inline-blanks.js';
const props=defineProps({prompt:String,modelValue:{type:String,default:''},disabled:Boolean,onlyPrinted:Boolean,label:{type:String,default:'答案'},maxlength:{type:Number,default:300}});
const emit=defineEmits(['update:modelValue']);
const host=ref();
const layout=computed(()=>blankLayout(props.prompt,window.GrowingMathFormat,{onlyPrinted:props.onlyPrinted}));
let inputs=[];
function sync(){
 const values=blankValues(props.modelValue,layout.value.slots.length,layout.value.coordinate);
 inputs.forEach((input,i)=>{
  if(input.value!==values[i])input.value=values[i];
  input.disabled=props.disabled;
  input.parentElement.classList.toggle('is-empty',!input.value.trim());
  input.parentElement.classList.toggle('is-disabled',props.disabled);
  input.style.width=Math.min(22,Math.max(5,[...input.value].reduce((n,c)=>n+(/[\u2e80-\uffff]/.test(c)?2:1),0)+1))+'ch';
 });
}
function mountInputs(){
 if(!host.value)return;
 inputs=[];
 const walker=document.createTreeWalker(host.value,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())if(!walker.currentNode.parentElement.closest('.katex-mathml,math,annotation,script,style'))nodes.push(walker.currentNode);
 for(const node of nodes){
  const matches=[...node.textContent.matchAll(/GROWINGBLANK(\d+)END/g)];if(!matches.length)continue;
  const formula=node.parentElement.closest('.katex');
  if(formula){
   formula.querySelector('.katex-html')?.removeAttribute('aria-hidden');
   formula.querySelector('.katex-mathml')?.setAttribute('aria-hidden','true');
  }
  const fragment=document.createDocumentFragment();let last=0;
  for(const m of matches){
   fragment.append(document.createTextNode(node.textContent.slice(last,m.index)));
   const i=Number(m[1]),slot=layout.value.slots[i],wrap=document.createElement('span'),input=document.createElement('input');
   wrap.className='inline-answer-slot';input.type='text';input.className='inline-blank-input';input.dataset.blankIndex=String(i);
   input.setAttribute('aria-label',props.label+(layout.value.slots.length>1?' 第 '+(slot.number||i+1)+' 空':'')+(slot.prefix?'（首字母 '+slot.prefix+'，填写完整单词）':''));
   input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocapitalize','off');input.maxLength=props.maxlength;
   if(slot.prefix)input.placeholder=slot.prefix+'…';
   wrap.append(input);fragment.append(wrap);inputs[i]=input;last=m.index+m[0].length;
  }
  fragment.append(document.createTextNode(node.textContent.slice(last)));node.replaceWith(fragment);
 }
 sync();
}
function input(event){
 if(props.disabled||!event.target.matches('input.inline-blank-input')||event.isComposing)return;
 const values=inputs.map(el=>el.value),value=blankAnswer(values,layout.value.coordinate);
 if(value.length>props.maxlength){sync();return;}
 emit('update:modelValue',value);
 // The component also supports controllers which debounce their storage update.
 event.target.parentElement.classList.toggle('is-empty',!event.target.value.trim());
}
onMounted(mountInputs);
watch(layout,async()=>{await nextTick();mountInputs();});
watch(()=>[props.modelValue,props.disabled],sync,{flush:'post'});
</script>
<template><span ref="host" class="inline-blank-prompt" v-html="layout.html" @input="input" @compositionend="input"/></template>
<style>
.inline-blank-prompt{white-space:pre-wrap;overflow-wrap:anywhere}
.inline-blank-prompt .inline-answer-slot{position:relative;display:inline-block;vertical-align:baseline;max-width:100%;margin:0 .2em;color:#1765b0;white-space:nowrap}
.inline-blank-prompt .inline-answer-slot::after{content:'';position:absolute;left:0;right:0;bottom:3px;border-bottom:2px solid #1765b0;pointer-events:none}
.inline-blank-prompt input.inline-blank-input[type=text]{display:inline-block;box-sizing:content-box;width:5ch;max-width:min(22ch,65vw);min-width:0;min-height:40px;padding:0 .25em 3px;margin:0;border:0;border-radius:0;background:transparent;color:#1765b0;-webkit-text-fill-color:#1765b0;caret-color:#1765b0;font:500 17px/1.7 system-ui,"Microsoft YaHei",sans-serif;vertical-align:baseline;box-shadow:none}
.inline-blank-prompt input.inline-blank-input::placeholder{color:#6486a6;-webkit-text-fill-color:#6486a6;opacity:1}
.inline-blank-prompt input.inline-blank-input:focus{outline:2px solid #1765b0;outline-offset:3px;border-radius:3px}
.inline-blank-prompt .inline-answer-slot.is-empty:not(.is-disabled):not(:focus-within)::after{animation:inline-blank-pulse 2s ease-in-out infinite}
.inline-blank-prompt .inline-answer-slot.is-disabled{opacity:.65}
@keyframes inline-blank-pulse{0%,100%{opacity:1}50%{opacity:.35}}
@media(prefers-reduced-motion:reduce){.inline-blank-prompt .inline-answer-slot::after{animation:none!important}}
</style>
