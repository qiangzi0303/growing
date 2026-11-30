import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

const component=fileURLToPath(new URL('../src/PomodoroSyncState.vue',import.meta.url));
let code;
async function setup(initial){
 if(!code){const result=await build({root:fileURLToPath(new URL('../',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'sync-test',resolveId:id=>id.endsWith('sync-entry')?'\0sync-entry':null,load:id=>id==='\0sync-entry'?`import {createApp,nextTick} from 'vue';import C from ${JSON.stringify(component)};export {nextTick};export function mount(el){const app=createApp(C);app.mount(el);return app;}`:null}],build:{write:false,lib:{entry:'sync-entry',name:'SyncTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(o=>o.type==='chunk').code;}
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only'}),w=dom.window;
 w.GrowingPomodoroSyncStatus=initial;w.eval(code);const app=w.SyncTest.mount(w.document.querySelector('#root'));
 const flush=async()=>{await Promise.resolve();await w.SyncTest.nextTick();await w.SyncTest.nextTick();};await flush();
 return {w,flush,app,set:async value=>{w.GrowingPomodoroSyncStatus=value;w.dispatchEvent(new w.CustomEvent('growing:pomodoro-sync'));await flush();},close(){app.unmount();w.close();}};
}
test('sync state is absent without host data and accurately renders lifecycle',async()=>{
 const s=await setup();try{
  assert.equal(s.w.document.querySelector('[role=status]'),null);
  await s.set({pending:0,syncing:false,error:'',lastSyncedAt:null});assert.match(s.w.document.body.textContent,/暂无待同步记录/);assert.doesNotMatch(s.w.document.body.textContent,/已同步/);
  await s.set({pending:2});assert.match(s.w.document.body.textContent,/已保存 · 待同步/);
  await s.set({pending:2,syncing:true});assert.match(s.w.document.body.textContent,/同步中/);
  await s.set({pending:0,lastSyncedAt:'2026-11-29'});assert.match(s.w.document.body.textContent,/已同步/);
  await s.set(null);assert.equal(s.w.document.querySelector('[role=status]'),null);
 }finally{s.close();}
});
test('retry handles rejection, success, and removes its listener on unmount',async()=>{
 const s=await setup({pending:1,error:'offline'});try{
  s.w.GrowingPomodoroFlush=async()=>{throw Error('network');};s.w.document.querySelector('button').click();await s.flush();assert.match(s.w.document.body.textContent,/同步失败，待重试/);
  s.w.GrowingPomodoroFlush=async()=>{s.w.GrowingPomodoroSyncStatus={pending:0,lastSyncedAt:'now'};return true;};s.w.document.querySelector('button').click();await s.flush();assert.match(s.w.document.body.textContent,/已同步/);
  let removed=false;const remove=s.w.removeEventListener.bind(s.w);s.w.removeEventListener=(type,fn)=>{if(type==='growing:pomodoro-sync')removed=true;remove(type,fn);};s.app.unmount();assert.equal(removed,true);
 }finally{s.close();}
});
