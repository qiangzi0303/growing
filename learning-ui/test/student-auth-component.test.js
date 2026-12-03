import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

test('compiled authentication retains failed drafts, prevents duplicate requests and clears successful or switched passwords',async()=>{
 const component=fileURLToPath(new URL('../src/StudentPlatform.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('../',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'auth-test-entry',enforce:'pre',resolveId:id=>id.endsWith('auth-test-entry')?'\0auth-test-entry':null,load:id=>id==='\0auth-test-entry'?`import {createApp} from 'vue';import Component from ${JSON.stringify(component)};export function mount(el,controller){const app=createApp(Component,{controller});app.mount(el);return app;}`:null}],build:{write:false,lib:{entry:'auth-test-entry',name:'AuthTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(f=>f.type==='chunk').code;
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://learn.test/'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
 Object.defineProperty(w.document,'currentScript',{value:{src:'https://learn.test/student-platform.js'}});
 w.eval(await readFile(new URL('../../platform-web/student-platform.js',import.meta.url),'utf8'));w.eval(code);
 const tick=()=>new Promise(r=>setTimeout(r,20));
 let calls=0,complete,switched=0;
 const controller=w.GrowingStudentPlatform.auth({submit:()=>{calls++;return new Promise((resolve,reject)=>{complete={resolve,reject};});},switchMode:()=>switched++});
 const app=w.AuthTest.mount(w.document.querySelector('#root'),controller);
 const field=name=>w.document.querySelector(`input[name="${name}"]`);
 const fill=(name,value)=>{field(name).value=value;field(name).dispatchEvent(new w.Event('input',{bubbles:true}));};
 const submit=()=>w.document.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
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
 }finally{app.unmount();controller.destroy();dom.window.close();}
});
