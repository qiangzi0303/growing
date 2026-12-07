import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import learningClient from '../../scripts/learning-test-client.cjs';

test('all math experiments attribute real quiz submissions to their actual chapter',async()=>{
 const f=await fixture(),client=learningClient();f.w.GrowingLearning=client.learning;
 try{for(const experiment of f.w.GrowingMathLab.experiments){f.controller.actions.experiment(experiment.id);f.controller.actions.answer(experiment.answer);f.controller.actions.answer(experiment.answer);}assert.equal(client.events().length,f.w.GrowingMathLab.experiments.length);assert.ok(client.events().every(e=>e.verdict==='correct'&&e.subject==='math'&&e.source==='math-lab'));}finally{f.close();}
});
async function fixture(kind='experiment'){
 const dom=new JSDOM('',{url:'https://learn.test/app-design/math-explore-lab.html',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 for(const file of ['knowledge-data.js','math-builder.js','math-upper.js','math-lower.js','math-data.js','math-lab-models.js','geometry-models-data.js','geometry-models-more.js','geometry-models-advanced.js','student-math-labs.js'])w.eval(await readFile(new URL('../../app/src/main/assets/web/app-design/'+file,import.meta.url),'utf8'));
 let valid=true;const controller=w.GrowingStudentMathLabs.create({params:new w.URLSearchParams({kind}),active:()=>{if(!valid)throw Error('expired');}});
 return {w,controller,expire(){valid=false;},close(){controller.destroy();w.close();}};
}
test('math experiments retain every model, slider bounds, quiz feedback and route',async()=>{
 const f=await fixture(),c=f.controller;try{
  assert.equal(c.model.chapters.length,11);
  for(const experiment of f.w.GrowingMathLab.experiments){c.actions.experiment(experiment.id);assert.equal(c.model.current.id,experiment.id);for(const control of experiment.controls){c.actions.adjust(control.key,control.max+1);assert.equal(c.model.values[control.key],control.max);}assert.doesNotMatch(c.model.svg,/NaN|undefined/);c.actions.answer(experiment.answer);assert.match(c.model.feedback,/预测正确/);assert.ok(c.model.route.includes(experiment.id));}
  c.actions.step();c.actions.reset();assert.equal(c.model.running,false);
 }finally{f.close();}
});
test('geometry retains all original models, source pages and step animations without storage writes',async()=>{
 const f=await fixture('geometry'),c=f.controller;try{
  assert.equal(c.model.models.length,41);
  for(const m of f.w.GrowingGeometryModels.models){c.actions.select(m.id);c.actions.progress(3);assert.equal(c.model.current.id,m.id);assert.equal(c.model.progress,3);assert.doesNotMatch(c.model.svg,/NaN|undefined/);assert.deepEqual(c.model.current.pages,m.pages);}
  c.actions.filter('search','never matches any model');assert.equal(c.model.filtered.length,0);assert.equal(f.w.localStorage.length,0);
  f.expire();assert.throws(()=>c.actions.select(1),/expired/);
 }finally{f.close();}
});

test('geometry component renders with empty filters and after clearing a category',async()=>{
 const component=fileURLToPath(new URL('../src/StudentMathLabs.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'geometry-test-entry',enforce:'pre',resolveId:id=>id.endsWith('geometry-test-entry')?'\0geometry-test-entry':null,load:id=>id==='\0geometry-test-entry'?`import {createApp} from 'vue';import Component from ${JSON.stringify(component)};export const create=controller=>createApp(Component,{controller});`:null}],build:{write:false,lib:{entry:'geometry-test-entry',name:'GeometryTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(item=>item.output).find(item=>item.type==='chunk').code;
 const f=await fixture('geometry'),w=f.w,errors=[];let app;
 try{
  w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
  w.document.body.innerHTML='<div id="root"></div>';w.eval(code);
  app=w.GeometryTest.create(f.controller);app.config.errorHandler=error=>errors.push(error.message);app.mount(w.document.querySelector('#root'));
  const tick=()=>new Promise(resolve=>setTimeout(resolve,20));await tick();
  assert.deepEqual(errors,[]);assert.ok(w.document.querySelector('.geometry-scene svg'));
  assert.match(w.document.querySelector('h1').textContent,/模型推导/);
  f.controller.actions.filter('group',f.controller.model.groups[0]);await tick();
  w.document.querySelector('[aria-label^="清除类别"]').click();await tick();
  assert.equal(f.controller.model.filters.group,'');assert.ok(w.document.querySelector('.geometry-scene svg'));
  [...w.document.querySelectorAll('button')].find(el=>el.textContent==='下一步').click();await tick();
  assert.equal(f.controller.model.progress,1);assert.deepEqual(errors,[]);
 }finally{app?.unmount();f.close();}
});
