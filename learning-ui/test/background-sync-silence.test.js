import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

let bundle;
async function setup(subject){
 const components=['StudentMathPomodoro.vue','StudentEnglishPomodoro.vue'].map(name=>fileURLToPath(new URL('../src/'+name,import.meta.url)));
 bundle??=build({root:fileURLToPath(new URL('../',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{
  name:'quiet-pomodoro',resolveId:id=>id.endsWith('quiet-entry')?'\0quiet-entry':null,
  load:id=>id==='\0quiet-entry'?`import {createApp,h,nextTick} from 'vue';import MathPage from ${JSON.stringify(components[0])};import EnglishPage from ${JSON.stringify(components[1])};export {nextTick};export function mount(el,subject){const app=createApp({render:()=>h(subject==='math'?MathPage:EnglishPage,{model:{rounds:[],error:''},actions:{},chapter:{id:'math-8a-01',title:'三角形'},unit:{id:'english-8a-01',title:'Unit 1'}})});app.mount(el);return app;}`:null
 }],build:{write:false,lib:{entry:'quiet-entry',name:'QuietTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const result=await bundle,dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.GrowingPomodoroSyncStatus={pending:2,syncing:true};
 w.eval((Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(o=>o.type==='chunk').code);
 const app=w.QuietTest.mount(w.document.querySelector('#root'),subject);
 return {w,app,close(){app.unmount();w.close();}};
}
for(const subject of ['math','english'])test(subject+' pomodoro never displays background transfer state',async()=>{
 const s=await setup(subject);try{
  const baseline=s.w.document.querySelector('#root').innerHTML;assert.match(s.w.document.body.textContent,/番茄/);
  for(const state of [{pending:2},{pending:2,syncing:true},{pending:2,error:'offline'},{pending:0,lastSyncedAt:'now'}]){
   s.w.GrowingPomodoroSyncStatus=state;s.w.dispatchEvent(new s.w.CustomEvent('growing:pomodoro-sync',{detail:state}));
   await s.w.QuietTest.nextTick();
   assert.equal(s.w.document.querySelector('#root').innerHTML,baseline);
   assert.equal(s.w.document.querySelector('.pomodoro-sync-state'),null);
   assert.doesNotMatch(s.w.document.body.textContent,/同步|上传|重传|offline/);
  }
 }finally{s.close();}
});
