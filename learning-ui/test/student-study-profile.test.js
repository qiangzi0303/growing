import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const source=file=>readFileSync(new URL('../../app/src/main/assets/web/app-design/'+file,import.meta.url),'utf8');
const editions={math:'suke',english:'yilin',physics:'suke'};
async function open(t,page,profile,{native=false}={}){
 const dom=new JSDOM('<main class="home"><div class="subjects"></div></main><div class="catalog-shell"></div>',
  {url:'https://learn.test/app-design/'+page,runScripts:'outside-only'});
 const w=dom.window;
 t.after(()=>{w.dispatchEvent(new w.Event('pagehide'));w.close();});
 if(native){
  w.GrowingNative={};
  w.localStorage.setItem('growing-learning-account-v1','current');
  w.localStorage.setItem('growing-study-profile-v1:other',JSON.stringify({grade:7,editions}));
  if(profile)w.localStorage.setItem('growing-study-profile-v1:current',JSON.stringify(profile));
 }else w.GrowingCloud={studyProfile:()=>profile};
 const append=w.document.head.append.bind(w.document.head);
 w.document.head.append=el=>{append(el);queueMicrotask(()=>el.onload?.());};
 Object.defineProperty(w.document,'currentScript',{value:{src:'https://learn.test/app-design/student-pages.js'}});
 w.eval(source('curriculum.js'));
 // Simulate the additional books appended by the App's course generator.
 for(const [term,suffix] of [['sevenUpper','a'],['sevenLower','b']]){
  const id='math-7'+suffix+'-01';
  w.GrowingCurriculum.math.terms[term]={name:term,verified:true,units:[{id,number:1,title:id,entry:'math-course.html?chapter='+id}]};
 }
 w.eval(source('student-catalog-model.js'));
 w.GrowingVantHome={mountStudent(el,kind,model){w.current=model;return {update(next){w.current=next;},destroy(){}};}};
 w.eval(source('student-pages.js'));
 await new Promise(resolve=>setTimeout(resolve,0));
 return w;
}

test('home excludes grade-seven physics, and only selected eighth-grade books receive tasks',async t=>{
 const seven=await open(t,'index.html',{grade:7,editions});
 assert.deepEqual(Array.from(seven.current.subjects,s=>s.description),['苏科版 · 七年级上下册','译林版 · 七年级上下册']);
 assert.equal(seven.current.taskSubjects.length,0);
 const mixed=await open(t,'index.html?view=today',{grade:8,editions:{...editions,physics:'pep'}});
 assert.deepEqual(Array.from(mixed.current.taskSubjects),['math','english']);
 assert.equal(mixed.current.monthlyPhysics,undefined);
});

test('catalog follows account, retains both terms and rejects stale links',async t=>{
 const w=await open(t,'units.html?subject=math',{grade:7,editions});
 assert.deepEqual(Array.from(w.current.terms,term=>term.key),['sevenUpper','sevenLower']);
 assert.equal(w.current.units[0].id,'math-7a-01');
 w.history.pushState(null,'',w.current.terms[1].href);
 w.dispatchEvent(new w.PopStateEvent('popstate'));
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(w.current.units[0].id,'math-7b-01');
 assert.equal(w.GrowingStudentCatalog.create({params:new URLSearchParams('subject=math&term=upper')}).kind,'error');
 assert.equal(w.GrowingCurriculum.physics,undefined);
});

test('missing edition, missing volume and wrong-grade direct links cannot show fallback content',async t=>{
 const profile={grade:9,editions:{...editions,math:'pep'}};
 for(const page of ['units.html?subject=math','units.html?subject=physics&term=nineLower']){
  const w=await open(t,page,profile);
  assert.equal(w.current.units.length,0);
  assert.match(w.current.notice,/课程暂未开放/);
 }
 for(const page of ['physics-course.html?chapter=physics-8a-01&ui=legacy','math-course.html?chapter=math-9a-01','english-course.html?unit=english-8a-06']){
  const w=await open(t,page,profile);
  assert.match(w.document.body.textContent,/课程暂未开放/);
  assert.equal(w.current,undefined);
 }
});

test('native reads only the active account and defaults existing accounts to grade eight',async t=>{
 const old=await open(t,'units.html?subject=physics',null,{native:true});
 assert.deepEqual(Array.from(old.current.terms,term=>term.key),['upper','lower']);
 assert.equal(old.current.units[0].id,'physics-8a-01');
 const nine=await open(t,'units.html?subject=physics',{grade:9,editions},{native:true});
 assert.equal(nine.current.units[0].id,'physics-9a-11');
});
