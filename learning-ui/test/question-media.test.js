import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';
import {createQuestionMediaClient,isolatedMediaHtml} from '../src/question-media-client.js';
import {questionMediaAvailability} from '../src/question-media-availability.js';
import mathCatalog from '../src/math-question-media-catalog.json' with {type:'json'};
import physicsCatalog from '../src/physics-question-media-catalog.json' with {type:'json'};
import {mathQuestionMediaCatalog} from '../../scripts/media-release-plan.mjs';

let banks;
function bankQuestion(entry){
 if(!banks){
  banks=vm.createContext({});
  for(const name of ['math-source-bank.js','thermal-source-bank.js','jiangnanhui-source-data.js','jiangnanhui-source-bank.js','trial-source-bank.js'])
   vm.runInContext(fs.readFileSync(new URL('../../app/src/main/assets/web/app-design/'+name,import.meta.url),'utf8'),banks,{filename:name,timeout:10000});
 }
 const bank=banks.GrowingTrialSourceBank.bank(entry.unitId)||banks.GrowingMathSourceBank.bank(entry.unitId)||banks.GrowingThermalSourceBank.bank(entry.unitId);
 const question=bank?.questions.find(q=>q.id===entry.questionId);assert.ok(question,entry.questionId);
 return JSON.parse(JSON.stringify(question));
}

const tick=()=>new Promise(resolve=>setTimeout(resolve,60));
const resource={id:'a'.repeat(64),mode:'interactive-2d',mime:'text/html',title:'private administrator title'};
test('metadata coalesces sibling questions, caches only in the active account and never fetches content',async()=>{
 let current='a',lookups=0,files=0;
 const context=()=>{const id=current;return {studentId:id,active:()=>id===current,mediaFile(){files++;},api:async(path,options)=>{lookups++;assert.equal(path,'/question-bank/media/lookup');const input=JSON.parse(options.body);return {items:input.questions.map(identity=>({identity,resources:[resource]}))};}};};
 const client=createQuestionMediaClient({getContext:context,delay:1,identity:async(q,options)=>({unitId:options.unitId,questionId:q.id,contentHash:q.id,studentId:null})});
 const options={unitId:'math-8a-04'};
 const results=await Promise.all([client.lookup({id:'1'},options),client.lookup({id:'2'},options)]);
 assert.equal(lookups,1);assert.equal(files,0);assert.equal(results[0].resources[0].title,'二维交互');
 await client.lookup({id:'1'},options);assert.equal(lookups,1);
 current='b';await client.lookup({id:'1'},options);assert.equal(lookups,2);
 await assert.rejects(client.load(results[0],resource),/账号已切换/);assert.equal(files,0);
});
test('download preserves source context and flushes records before requesting content',async()=>{
 const calls=[];
 const ctx={studentId:'student',active:()=>true,flush:async()=>calls.push('flush'),mediaFile:async(path)=>{calls.push(path);return new Blob(['hello'],{type:'text/html'});}};
 const client=createQuestionMediaClient();
 await client.load({context:ctx,identity:{contentHash:'abc'}},resource,{context:'application',scope:'application:coordinates'});
 assert.equal(calls[0],'flush');assert.match(calls[1],/context=application/);assert.match(calls[1],/scope=application%3Acoordinates/);assert.match(calls[1],/contentHash=abc/);
 assert.match(isolatedMediaHtml('<script>fetch("https://outside.test")</script>'),/^<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy"/);
 assert.match(isolatedMediaHtml('x'),/connect-src 'none'/);
});

let compiled;
async function bundle(){
 if(!compiled)compiled=(async()=>{
  const component=fileURLToPath(new URL('../src/QuestionHelp.vue',import.meta.url));
  const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'question-media-test',enforce:'pre',resolveId:id=>id.endsWith('question-media-test')?'\0question-media-test':null,load:id=>id==='\0question-media-test'?`import {createApp,reactive} from 'vue';import Component from ${JSON.stringify(component)};export const mount=(data)=>{const props=reactive(data);return {props,app:createApp({render(){return h(Component,props)}})}};import {h} from 'vue';`:null}],build:{write:false,lib:{entry:'question-media-test',name:'QuestionMediaTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
  return (Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(r=>r.type==='chunk').code;
 })();
 return compiled;
}
async function fixture({mediaResource=resource,question,unitId='math-8a-04',withoutContext=false,metadataError=false}={}){
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://course.test/'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});Object.defineProperty(w.crypto,'subtle',{value:webcrypto.subtle});w.TextEncoder=TextEncoder;w.Blob=Blob;
 let active=true,fileCalls=0,metadataCalls=0,download=async()=>new Blob(['<!doctype html><h1>已核验的交互讲解</h1>'],{type:'text/html'});
 const ctx={studentId:'student',active:()=>active,flush:async()=>{},api:async(path,options)=>{metadataCalls++;if(metadataError)throw Error('metadata unavailable');const input=JSON.parse(options.body);return {items:input.questions.map(identity=>({identity,resources:identity.questionId==='q1'?[mediaResource]:[]}))};},mediaFile:async(...args)=>{fileCalls++;return download(...args);}};
 if(!withoutContext)w.GrowingQuestionAttempts={context:async()=>ctx};w.eval(await bundle());
 const data={question:question||{id:'q1',prompt:'观察面积变化',type:'solution',answer:'4',explanation:'面积相等',topic:'coordinates'},math:true,unitId,answerUnlocked:false};
 const mounted=w.QuestionMediaTest.mount(data),errors=[];mounted.app.config.errorHandler=e=>errors.push(e.message);mounted.app.mount(w.document.querySelector('#root'));await tick();
 return {w,props:mounted.props,errors,get files(){return fileCalls;},get lookups(){return metadataCalls;},setDownload(fn){download=fn;},changeAccount(){active=false;},close(){mounted.app.unmount();w.close();}};
}
for(const [name,entry,badge] of [
 ['math interactive',mathCatalog.find(r=>r.mode==='interactive-2d'),'交互'],
 ['math video',mathCatalog.find(r=>r.mode==='video'),'视频'],
 ['physics video',Object.values(physicsCatalog)[0],'视频']
])test(name+' badge is visible without any account context and cannot unlock playback',async()=>{
 const question=bankQuestion(entry),f=await fixture({question,unitId:entry.unitId,withoutContext:true});
 try{
  assert.equal(f.w.document.querySelector('.question-media-badge')?.textContent,badge);
  assert.equal(f.lookups,0);assert.equal(f.files,0);
  f.w.document.querySelector('.question-help-trigger').click();await tick();
  assert.equal(f.w.document.querySelector('.question-media-actions'),null);
  assert.equal(f.w.document.querySelector('.question-help-answer'),null);
  assert.equal(f.files,0);assert.deepEqual(f.errors,[]);
  f.props.question={...question,prompt:question.prompt+'（修订版）'};await tick();
  assert.equal(f.w.document.querySelector('.question-media-badge'),null);
  f.props.question={...question};f.props.unitId='math-8a-99';await tick();
  assert.equal(f.w.document.querySelector('.question-media-badge'),null);
 }finally{f.close();}
});

test('an authenticated metadata failure cannot hide a public badge or expose media',async()=>{
 const entry=mathCatalog.find(r=>r.mode==='interactive-2d');
 const f=await fixture({question:bankQuestion(entry),unitId:entry.unitId,metadataError:true});
 try{
  assert.equal(f.lookups,1);assert.equal(f.w.document.querySelector('.question-media-badge')?.textContent,'交互');
  f.w.document.querySelector('.question-help-trigger').click();await tick();
  assert.match(f.w.document.querySelector('.question-media-status').textContent,/暂未读取/);
  assert.equal(f.w.document.querySelector('.question-media-actions'),null);assert.equal(f.files,0);
 }finally{f.close();}
});

test('public badge catalog contains no private identities, admin titles or media URLs',async()=>{
 const entry=mathCatalog[0],identity={...entry,studentId:null},manifest={identity,mode:entry.mode,title:'private author title',entry:'secret.html'};
 const generated=mathQuestionMediaCatalog([{type:'math-question',manifest},{type:'math-question',manifest:{...manifest,identity:{...identity,studentId:'private-student'}}},{type:'math-question',manifest:{...manifest,release:false}}]);
 assert.deepEqual(generated,[entry]);
 const q=bankQuestion(entry);
 assert.deepEqual(await questionMediaAvailability({...q,sourcePhoto:{id:'private'}},{unitId:entry.unitId}),[]);
 assert.deepEqual(await questionMediaAvailability({sourcePhoto:{id:'private'},mediaQuestion:q},{unitId:entry.unitId}),[]);
});

test('locked question shows the interaction badge without downloading content or revealing a player',async()=>{
 const f=await fixture();try{
  const trigger=f.w.document.querySelector('.question-help-trigger');assert.match(trigger.textContent,/交互/);assert.match(trigger.getAttribute('aria-label'),/交互/);assert.equal(f.files,0);
  trigger.click();await tick();assert.equal(f.w.document.querySelector('.question-media-actions'),null);assert.match(f.w.document.querySelector('.question-media-locked').textContent,/随答案解析一起解锁/);assert.equal(f.files,0);assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});
test('unlocked question fetches only after play and embeds HTML with sandbox and CSP',async()=>{
 const f=await fixture();try{
  f.props.answerUnlocked=true;await tick();f.w.document.querySelector('.question-help-trigger').click();await tick();assert.equal(f.files,0);
  f.w.document.querySelector('.question-media-actions button').click();await tick();assert.equal(f.files,1);
  const frame=f.w.document.querySelector('iframe');assert.ok(frame);assert.equal(frame.getAttribute('sandbox'),'allow-scripts');assert.match(frame.getAttribute('srcdoc'),/connect-src 'none'/);
  const player=f.w.document.querySelector('.question-media-player');assert.equal(player.parentElement,f.w.document.body);assert.equal(player.getAttribute('aria-label'),'强化讲解');assert.ok(player.hasAttribute('data-popup-focus'));
  f.w.document.querySelector('[aria-label="关闭强化讲解"]').click();await tick();assert.equal(f.w.document.querySelector('iframe'),null);assert.ok(f.w.document.querySelector('.question-help-dialog'));assert.match(f.w.document.querySelector('.question-help-answer').textContent,/4/);
  f.w.document.querySelector('.question-media-actions button').click();await tick();assert.ok(f.w.document.querySelector('iframe'));
  f.w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();assert.equal(f.w.document.querySelector('iframe'),null);assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});
test('changing question during download aborts the request and never mounts the late result',async()=>{
 const f=await fixture();try{
  let finish,signal;f.setDownload((path,options)=>{signal=options.signal;return new Promise(resolve=>finish=resolve);});
  f.props.answerUnlocked=true;await tick();f.w.document.querySelector('.question-help-trigger').click();await tick();f.w.document.querySelector('.question-media-actions button').click();await tick();
  f.props.question={...f.props.question,id:'q2'};await tick();assert.equal(signal.aborted,true);
  finish(new Blob(['old private answer'],{type:'text/html'}));await tick();assert.equal(f.w.document.querySelector('iframe'),null);assert.equal(f.w.document.querySelector('.question-media-badge'),null);assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});
test('download errors retain the text solution and support an explicit retry',async()=>{
 const f=await fixture();try{
  f.setDownload(async()=>{throw Error('尚未同步，请重试。');});f.props.answerUnlocked=true;await tick();f.w.document.querySelector('.question-help-trigger').click();await tick();f.w.document.querySelector('.question-media-actions button').click();await tick();
  assert.match(f.w.document.querySelector('.question-media-error').textContent,/尚未同步/);assert.match(f.w.document.querySelector('.question-help-answer').textContent,/4/);
  f.setDownload(async()=>new Blob(['okay'],{type:'text/html'}));f.w.document.querySelector('.question-media-error button').click();await tick();assert.equal(f.files,2);assert.ok(f.w.document.querySelector('iframe'));assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});
test('video is loaded on demand and its object URL is revoked when the dialog closes',async()=>{
 const f=await fixture({mediaResource:{...resource,mode:'video',mime:'video/mp4'}});try{
  const revoked=[];f.w.URL.createObjectURL=()=> 'blob:video-test';f.w.URL.revokeObjectURL=url=>revoked.push(url);
  f.setDownload(async()=>new Blob(['video'],{type:'video/mp4'}));f.props.answerUnlocked=true;await tick();assert.match(f.w.document.querySelector('.question-media-badge').textContent,/视频/);
  f.w.document.querySelector('.question-help-trigger').click();await tick();assert.equal(f.files,0);
  f.w.document.querySelector('.question-media-actions button').click();await tick();assert.equal(f.files,1);assert.equal(f.w.document.querySelector('video').getAttribute('preload'),'none');
  f.w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();assert.deepEqual(revoked,['blob:video-test']);assert.equal(f.w.document.querySelector('video'),null);
 }finally{f.close();}
});
test('an account change closes an already displayed private lesson',async()=>{
 const f=await fixture();try{
  f.props.answerUnlocked=true;await tick();f.w.document.querySelector('.question-help-trigger').click();await tick();f.w.document.querySelector('.question-media-actions button').click();await tick();assert.ok(f.w.document.querySelector('iframe'));
  f.changeAccount();await new Promise(resolve=>setTimeout(resolve,600));assert.equal(f.w.document.querySelector('iframe'),null);assert.equal(f.w.document.querySelector('.question-media-badge'),null);
 }finally{f.close();}
});
