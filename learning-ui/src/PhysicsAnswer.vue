<script setup>
import {ref,watch} from 'vue';
import './physics-answer.css';
const props=defineProps({value:String,label:String,disabled:Boolean});
const emit=defineEmits(['edit','dictating']);
const field=ref(),interim=ref('');
function preview(event){
  interim.value=event.detail.slice(0,6000-props.value.length);
  // The recognizer appends its final text synchronously after clearing the preview.
  field.value.value=props.value+interim.value;
  field.value.readOnly=!!interim.value;
}
watch(()=>[props.value,interim.value],()=>{
  const el=field.value;
  el.style.height='auto';
  el.style.height=el.scrollHeight+'px';
  if(interim.value)el.scrollTop=el.scrollHeight;
},{flush:'post'});
</script>

<template>
 <div class="physics-answer">
  <textarea ref="field" rows="2" maxlength="6000" :aria-label="label" placeholder="说说你的解答过程…"
    :value="value+interim" :disabled="disabled" @input="emit('edit',$event.target.value)"/>
  <component is="recall-voice" :disabled="disabled||undefined" @interim.prevent="preview" @dictating="emit('dictating',$event.detail)"/>
 </div>
</template>
