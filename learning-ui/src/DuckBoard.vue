<script setup>
import {computed,ref} from 'vue';
const props=defineProps({id:String,points:Array,readonly:Boolean});
const emit=defineEmits(['change']);
const ticks=[-4,-3,-2,-1,0,1,2,3,4];
const x=ref(0),y=ref(0);
const pos=n=>150+32*n;
const segment=computed(()=>{
  const [a,b]=props.points;
  if(!b||props.id==='function-variable')return null;
  if(props.id==='line-model'||a.x===b.x)return [a,b];
  const k=(b.y-a.y)/(b.x-a.x);
  return [-4,4].map(x=>({x,y:a.y+k*(x-a.x)}));
});
const caption=computed(()=>props.points.map((p,i)=>(i?'B':'A')+' ('+p.x+', '+p.y+')').join('　'));
function plot(point){
  if(props.readonly||props.points.length===2)return;
  emit('change',[...props.points,point]);
}
function tap(event){
  const box=event.currentTarget.getBoundingClientRect();
  const snap=d=>Math.max(-4,Math.min(4,Math.round((d*300-150)/32)));
  plot({x:snap((event.clientX-box.left)/box.width),y:-snap((event.clientY-box.top)/box.height)});
}
</script>

<template>
 <figure :class="{mini:readonly}">
  <svg viewBox="0 0 300 300" role="img" :aria-label="'坐标白板 '+caption" @click="tap">
   <g stroke="#d8e4e3">
    <path v-for="n in ticks" :key="n" :d="'M22 '+pos(n)+'H278 M'+pos(n)+' 22V278'"/>
   </g>
   <path d="M12 150H288l-6 -4m6 4-6 4M150 288V12l-4 6m4-6 4 6" fill="none" stroke="#486566" stroke-width="1.5"/>
   <g fill="#425860" font-size="12" text-anchor="middle">
    <text x="292" y="140">x</text><text x="163" y="13">y</text>
    <template v-for="n in ticks" :key="n">
     <text :x="pos(n)-(n?0:9)" y="165">{{n}}</text>
     <text v-if="n" x="137" :y="pos(-n)+4">{{n}}</text>
    </template>
   </g>
   <path v-if="id==='line-system'" d="M118 22L278 182" stroke="#a55713" stroke-width="2.5" stroke-dasharray="5 4"/>
   <svg x="22" y="22" width="256" height="256" viewBox="22 22 256 256" overflow="hidden">
    <line v-if="segment" :x1="pos(segment[0].x)" :x2="pos(segment[1].x)" :y1="pos(-segment[0].y)" :y2="pos(-segment[1].y)" stroke="#126a59" stroke-width="3"/>
   </svg>
   <g v-for="(p,i) in points" :key="i" :transform="'translate('+pos(p.x)+' '+pos(-p.y)+')'">
    <circle r="6" fill="#126a59" stroke="white" stroke-width="2"/>
    <text x="7" y="-8" fill="#125949" stroke="white" stroke-width="3" paint-order="stroke" font-weight="bold">{{i?'B':'A'}}</text>
   </g>
  </svg>
  <figcaption aria-live="polite">{{caption||'轻点网格，标出第一个点'}}{{points.length===1?'　再选一点':''}}</figcaption>
  <div v-if="!readonly" class="controls">
   <template v-if="points.length<2">
    <label v-for="axis in ['x','y']" :key="axis">{{axis}}
     <select :aria-label="axis+' 坐标'" :value="axis==='x'?x:y" @change="axis==='x'?x=Number($event.target.value):y=Number($event.target.value)">
      <option v-for="n in ticks" :key="n" :value="n">{{n}}</option>
     </select>
    </label>
    <button type="button" @click="plot({x,y})">描点</button>
   </template>
   <button v-if="points.length" type="button" @click="emit('change',points.slice(0,-1))">撤销</button>
   <button v-if="points.length===2" type="button" @click="x=y=0;emit('change',[])">重画</button>
  </div>
 </figure>
</template>

<style scoped>
figure{margin:0;text-align:center;min-width:0;font-size:14px}
figure>svg{display:block;width:100%;max-width:320px;margin:auto;background:white;border:1px solid #d4e1df;border-radius:14px;cursor:crosshair;touch-action:manipulation}
figure.mini>svg{max-width:210px;cursor:default}
figcaption{margin:6px 0;font-variant-numeric:tabular-nums}
.controls,label{display:flex;gap:5px;align-items:center;justify-content:center;flex-wrap:wrap}
button,select{font:inherit;min-height:44px;min-width:44px;color:#135c4b;background:#edf6f2;border:1px solid #cee1da;border-radius:10px;cursor:pointer;padding:0 6px}
</style>
