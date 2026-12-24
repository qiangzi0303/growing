<script setup>
const props=defineProps({graph:{type:Object,required:true}});
const x=t=>38+204*t/props.graph.end;
// A horizontal segment with no given distance has no numeric vertical scale.
const y=s=>props.graph.ticks.length?148-100*s/props.graph.ticks.at(-1):85;
</script>

<template>
 <svg viewBox="0 0 300 184" aria-hidden="true" focusable="false">
  <text x="16" y="20">{{graph.axis==='s'?'s / m':'v / (m/s)'}}</text>
  <text x="264" y="171">t / s</text>
  <path d="M38 27V148H280 M34 34L38 27L42 34 M273 144L280 148L273 152" fill="none" stroke="currentColor" stroke-width="1.6"/>
  <text x="28" y="169" text-anchor="end">0</text>
  <g v-for="s in graph.ticks" :key="s">
   <text x="29" :y="y(s)+5" text-anchor="end">{{s}}</text>
   <path :d="'M34 '+y(s)+' H242'" class="guide"/>
  </g>
  <g v-for="t in graph.end" :key="'t'+t">
   <path :d="'M'+x(t)+' 148v5'" stroke="currentColor"/>
   <text :x="x(t)" y="171" text-anchor="middle">{{t}}</text>
   <path v-if="t===graph.end||t===graph.start" :d="'M'+x(t)+' 148V'+y(graph.lines[0].to)" class="guide"/>
  </g>
  <g v-for="line in graph.lines" :key="line.name" :color="line.name==='乙'?'#b04412':'#2457bd'">
   <line :x1="x(graph.start||0)" :y1="y(line.from)" x2="242" :y2="y(line.to)" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
   <text v-if="line.name" x="136" :y="(y(line.from)+y(line.to))/2-12" text-anchor="middle"
    stroke="#f7f9fd" stroke-width="4" paint-order="stroke" font-weight="bold">{{line.name}}</text>
  </g>
  <circle cx="242" :cy="y(graph.lines[0].to)" r="4" fill="currentColor"/>
 </svg>
</template>

<style scoped>
svg{display:block;width:100%;max-width:360px;margin:8px auto;color:#253754;font:16px system-ui,sans-serif;background:#f7f9fd;border-radius:12px}
text{fill:currentColor}
.guide{stroke:#98a6bd;stroke-dasharray:4 4}
</style>
