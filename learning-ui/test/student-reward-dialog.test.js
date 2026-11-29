import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

test('reward dialog renders real fractional progress, retained balances, empty budgets and retry states',async()=>{
 const component=fileURLToPath(new URL('../src/StudentRewardDialog.vue',import.meta.url));
 const result=await build({configFile:false,logLevel:'silent',plugins:[vue(),{name:'reward-test',enforce:'pre',resolveId:id=>id.endsWith('reward-test')?'\0reward-test':null,load:id=>id==='\0reward-test'?`import {createApp} from 'vue';import Component from ${JSON.stringify(component)};export function mount(el,readReward){const app=createApp(Component,{unit:{id:'unit',title:'三角形'},readReward});app.mount(el);return app;}`:null}],build:{write:false,lib:{entry:'reward-test',name:'RewardTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(x=>x.output).find(x=>x.type==='chunk').code;
 const dom=new JSDOM('<button id="opener">奖励</button><div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 w.eval(code);
 const root=w.document.querySelector('#root'),opener=w.document.querySelector('#opener');
 const tick=()=>new Promise(resolve=>setTimeout(resolve,20));
 const sample={game:0,cash:40,paidGame:0,paidCash:0,availableGame:0,availableCash:40,budgetGame:100,budgetCash:20000,enabled:true,progress:{done:2,total:1000}};
 let app;
 try{
  opener.focus();app=w.RewardTest.mount(root,async()=>sample);await tick();
  assert.equal(root.querySelector('[role=progressbar]').getAttribute('aria-valuenow'),'0.2');
  assert.equal(root.querySelector('.reward-track span').style.width,'0.2%');
  assert.match(root.querySelector('.reward-cash').textContent,/0.40/);assert.match(root.querySelector('.reward-game').textContent,/总奖励 100 分钟/);
  app.unmount();assert.equal(w.document.activeElement,opener);
  app=w.RewardTest.mount(root,async()=>({...sample,game:50,cash:10000,paidCash:2000,availableGame:50,availableCash:8000}));await tick();
  assert.equal(root.querySelector('[role=progressbar]').getAttribute('aria-valuenow'),'0.2');
  assert.match(root.querySelector('.reward-footnote').textContent,/历史已获奖励已保留/);
  assert.match(root.querySelector('.reward-cash .reward-available').textContent,/80.00/);app.unmount();
  app=w.RewardTest.mount(root,async()=>({...sample,game:0,cash:0,availableCash:0,budgetGame:0,budgetCash:0,enabled:false,progress:{done:0,total:0}}));await tick();
  assert.equal(root.querySelector('[role=progressbar]').getAttribute('aria-valuenow'),'0');
  assert.match(root.textContent,/奖励累计已暂停/);assert.equal(root.querySelectorAll('.reward-target').length,2);
  assert.doesNotMatch(root.textContent,/NaN|Infinity/);assert.match(root.textContent,/未设置奖励额度/);app.unmount();
  // An already cached catalogue adapter returns balances without the newer metadata.
  const legacy={game:50,cash:10000,paidGame:10,paidCash:2000,availableGame:40,availableCash:8000};
  app=w.RewardTest.mount(root,async()=>legacy);await tick();
  assert.equal(root.querySelectorAll('.reward-card').length,2);
  assert.equal(root.querySelector('[role=progressbar]'),null,'missing metadata must not become a fabricated 0%');
  assert.match(root.textContent,/学习进度暂不可用/);assert.match(root.textContent,/总额度暂不可用/);
  assert.match(root.querySelector('.reward-cash .reward-available').textContent,/80.00/);
  assert.match(root.querySelector('.reward-game .reward-available').textContent,/40/);
  assert.doesNotMatch(root.textContent,/NaN|Infinity|未设置奖励额度/);app.unmount();
  let complete;let calls=0;
  app=w.RewardTest.mount(root,()=>{calls++;return calls===1?Promise.reject(Error('读取失败')):new Promise(resolve=>{complete=resolve;});});await tick();
  assert.match(root.textContent,/读取失败/);assert.equal(root.querySelector('[role=progressbar]'),null);
  const retry=[...root.querySelectorAll('button')].find(x=>/重新读取/.test(x.textContent));assert.ok(retry);retry.click();await tick();
  assert.match(root.textContent,/正在读取奖励/);app.unmount();complete(sample);await tick();assert.equal(root.children.length,0);
 }finally{app?.unmount();w.close();}
});
