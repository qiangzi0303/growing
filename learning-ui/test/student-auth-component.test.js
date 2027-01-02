import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

async function setup(makeController){
 const component=fileURLToPath(new URL('../src/StudentPlatform.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('../',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'auth-test-entry',enforce:'pre',resolveId:id=>id.endsWith('auth-test-entry')?'\0auth-test-entry':null,load:id=>id==='\0auth-test-entry'?`import {createApp} from 'vue';import Component from ${JSON.stringify(component)};export function mount(el,controller){const app=createApp(Component,{controller});app.mount(el);return app;}`:null}],build:{write:false,lib:{entry:'auth-test-entry',name:'AuthTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(f=>f.type==='chunk').code;
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://learn.test/'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
 Object.defineProperty(w.document,'currentScript',{value:{src:'https://learn.test/student-platform.js'}});
 w.eval(await readFile(new URL('../../platform-web/student-platform.js',import.meta.url),'utf8'));w.eval(code);
 const tick=()=>new Promise(r=>setTimeout(r,20));
 const controller=makeController(w.GrowingStudentPlatform);
 const app=w.AuthTest.mount(w.document.querySelector('#root'),controller);
 const field=name=>w.document.querySelector(`input[name="${name}"]`);
 const fill=(name,value)=>{field(name).value=value;field(name).dispatchEvent(new w.Event('input',{bubbles:true}));};
 const submit=()=>w.document.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 const choose=(subject,value)=>{
  const select=w.document.querySelector('select[name="'+subject+'"]');
  select.value=value;select.dispatchEvent(new w.Event('change',{bubbles:true}));
 };
 return {w,tick,field,fill,submit,choose,controller,close(){app.unmount();controller.destroy();w.close();}};
}
test('compiled authentication retains failed drafts, prevents duplicate requests and clears successful or switched passwords',async()=>{
 let calls=0,complete,switched=0;
 const {w,tick,field,fill,submit,close}=await setup(ui=>ui.auth({submit:()=>{calls++;return new Promise((resolve,reject)=>{complete={resolve,reject};});},switchMode:()=>switched++}));
 try{
  fill('username','review-user');fill('password','review-password');await tick();
  assert.equal(field('password').type,'password');
  w.document.querySelector('[aria-label="显示密码"]').click();await tick();
  assert.equal(field('password').type,'text');assert.equal(calls,0);
  w.document.querySelector('[aria-label="隐藏密码"]').click();await tick();assert.equal(field('password').type,'password');
  submit();await tick();submit();await tick();assert.equal(calls,1);
  complete.reject(Error('账号或密码不正确'));await tick();
  assert.equal(field('password').value,'review-password');assert.equal(field('username').value,'review-user');
  assert.match(w.document.querySelector('[role="alert"]').textContent,/账号或密码不正确/);
  assert.equal(field('password').type,'password');
  assert.equal(w.localStorage.length,0);assert.equal(w.sessionStorage.length,0);
  submit();await tick();assert.equal(calls,2);complete.resolve();await tick();assert.equal(field('password').value,'');
  fill('password','second-password');await tick();w.document.querySelector('.auth-switch').click();await tick();
  assert.equal(switched,1);assert.equal(field('password').value,'');assert.equal(field('password').type,'password');
  w.document.querySelector('summary').click();await tick();assert.equal(w.document.querySelector('details').open,true);
  assert.match(w.document.querySelector('details').textContent,/会员管理中重置密码/);
 }finally{close();}
});
test('registration sends student editions only, preserves hidden choices and requires native consent',async()=>{
 const sent=[];
 const {w,tick,fill,submit,choose,close}=await setup(ui=>ui.auth({mode:'register',native:true,submit:v=>sent.push(structuredClone(v))}));
 const doc=w.document;
 try{
  assert.equal(doc.querySelector('h1').textContent,'创建云账号');
  assert.equal(doc.querySelector('.eyebrow'),null);
  assert.ok(doc.querySelector('.password-toggle svg'));
  assert.equal(doc.querySelector('input[name=grade]:checked').value,'8');
  assert.deepEqual(Array.from(doc.querySelectorAll('select'),s=>s.value),['suke','yilin','suke']);
  fill('username','test-user');fill('password','test-pass');fill('displayName','学生');await tick();
  submit();await tick();
  assert.equal(sent.length,0);
  assert.match(doc.querySelector('[role=alert]').textContent,/确认云账号关联/);
  doc.querySelector('[role=checkbox]').click();
  choose('physics','pep');
  doc.querySelector('input[name=grade][value="7"]').click();await tick();
  assert.equal(doc.querySelector('select[name=physics]'),null);
  choose('english','pep');await tick();
  submit();await tick();
  assert.deepEqual(sent[0].studyProfile,{grade:7,editions:{math:'suke',english:'pep',physics:'pep'}});
  assert.equal(sent[0].role,'Student');
  doc.querySelector('input[name=grade][value="9"]').click();await tick();
  assert.equal(doc.querySelector('select[name=physics]').value,'pep');
  doc.querySelectorAll('[role=radio]')[1].click();await tick();
  assert.equal(doc.querySelector('select'),null);
  assert.equal(doc.querySelector('input[name=grade]'),null);
  fill('password','new-pass');await tick();submit();await tick();
  assert.equal(sent[1].role,'Parent');
  assert.ok(!('studyProfile' in sent[1]));
 }finally{close();}
});
test('study profile edits work on an independent draft and submit only the profile',async()=>{
 const studyProfile={grade:9,editions:{math:'pep',english:'yilin',physics:'suke'}};
 let saved,cancelled=false;
 const {w,tick,submit,choose,controller,close}=await setup(ui=>ui.storeModel({kind:'study-profile',studyProfile},{submit:v=>saved=structuredClone(v),switch:()=>cancelled=true}));
 const doc=w.document;
 try{
  assert.equal(doc.querySelector('input[name=grade]:checked').value,'9');
  assert.equal(doc.querySelector('input[name=password]'),null);
  assert.equal(doc.querySelector('select[name=math]').value,'pep');
  choose('math','suke');await tick();submit();await tick();
  assert.deepEqual(saved,{grade:9,editions:{math:'suke',english:'yilin',physics:'suke'}});
  assert.equal(studyProfile.editions.math,'pep');
  controller.update({error:'保存失败'});await tick();
  assert.equal(doc.querySelector('select[name=math]').value,'suke');
  assert.equal(doc.querySelector('[role=alert]').textContent,'保存失败');
  doc.querySelector('.auth-switch').click();await tick();
  assert.equal(cancelled,true);
 }finally{close();}
});
