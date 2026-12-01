import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

test('reading acknowledgement survives remount, isolates students and tolerates unavailable storage',async()=>{
 const component=fileURLToPath(new URL('../src/DailyQuote.vue',import.meta.url));
 const result=await build({configFile:false,logLevel:'silent',plugins:[vue(),{name:'quote-test',enforce:'pre',resolveId:id=>id.endsWith('quote-test')?'\0quote-test':null,load:id=>id==='\0quote-test'?`import {createApp,h,shallowRef} from 'vue';import Quote from ${JSON.stringify(component)};export function mount(el,storage){const active=shallowRef(storage);const app=createApp({render:()=>h(Quote,{storage:active.value})});app.mount(el);return {destroy:()=>app.unmount(),switchTo:s=>active.value=s};}`:null}],build:{write:false,lib:{entry:'quote-test',name:'QuoteTest',formats:['iife']}},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(r=>r.type==='chunk').code;
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 w.ResizeObserver=class{observe(){}disconnect(){}};w.eval(code);
 const store=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};},a=store(),b=store();
 const root=w.document.querySelector('#root'),tick=()=>new Promise(r=>setTimeout(r,20));let app;
 try{
  app=w.QuoteTest.mount(root,a);await tick();assert.equal(root.querySelector('dialog').open,true);
  assert.equal(a.getItem('growing-daily-quote-read-v1'),null,'display alone is not acknowledgement');
  root.querySelector('.daily-quote-confirm').click();await tick();assert.equal(root.querySelector('dialog').open,false);assert.ok(a.getItem('growing-daily-quote-read-v1'));
  app.destroy();app=w.QuoteTest.mount(root,a);await tick();assert.equal(root.querySelector('dialog').open,false);
  app.switchTo(b);await tick();assert.equal(root.querySelector('dialog').open,true);assert.equal(b.getItem('growing-daily-quote-read-v1'),null);
  app.switchTo(a);await tick();assert.equal(root.querySelector('dialog').open,false);
  app.switchTo({getItem(){throw Error('unavailable');},setItem(){throw Error('quota');}});await tick();assert.equal(root.querySelector('dialog').open,true);
  root.querySelector('.daily-quote-confirm').click();await tick();assert.equal(root.querySelector('dialog').open,false);assert.match(root.textContent,/本机暂无法保存/);
  w.dispatchEvent(new w.Event('pageshow'));await tick();assert.equal(root.querySelector('dialog').open,false,'current visit remembers acknowledgement even if persistence fails');
 }finally{app?.destroy();w.close();}
});
