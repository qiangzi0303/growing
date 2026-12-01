const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../app/src/main/assets/web/app-design');
function setup(){const w={};w.window=w;const c=vm.createContext(w);const load=f=>vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f});load('trial-english-bank.js');load('grammar-scenes/course-registry.js');load('grammar-scenes/unit1-content.js');load('grammar-scenes/unit1-fill.js');load('english-lessons.js');return {w,load};}
test('trial English has nine unique sourced questions and never retains old questions in empty points or quizzes',()=>{
 const {w}=setup(),bank=w.GrowingTrialEnglishBank,course=w.GrowingEnglishPointCourses.get('english-8a-01'),points=Object.values(course.practice.groups).flat();
 assert.equal(points.length,9);assert.equal(points.reduce((n,p)=>n+p.questions.length,0),8);
 assert.equal(w.GrowingEnglishLessons[1].reduce((n,l)=>n+l.questions.length,0),1);
 const qs=[...points.flatMap(p=>p.questions),...w.GrowingEnglishLessons[1].flatMap(l=>l.questions)];assert.equal(new Set(qs.map(q=>q.id)).size,9);
 for(const q of qs){assert.match(q.id,/^jnh-english-/);assert.equal(q.bankRevision,bank.VERSION);assert.equal(q.source.examYear,null);assert.ok([2025,2026].includes(q.source.sourceUploadedYear));assert.ok(q.source.questionNumber);assert.ok(q.knowledgePoints.length);}
 assert.deepEqual(Array.from(course.practice.point('forms','spelling').questions),[]);assert.deepEqual(Array.from(w.GrowingEnglishLessons[1].find(l=>l.id==='forms').questions),[]);
});
test('new point records cannot inherit old bests or unknown old answer IDs; empty points do not pass',()=>{
 const {w}=setup(),P=w.GrowingEnglishPointCourses.get('english-8a-01').practice,p=P.point('reading','evidence'),r=P.empty();
 r.answers[p.questions[0].id]={texts:['honest'],checked:true};assert.equal(P.score(p,r),1);
 const saved=P.savedRecord(p,r,{version:1,index:0,answers:{},best:10,legacyBest:10,questionSet:'mixed-fill-v1'});
 assert.equal(saved.best,1);assert.equal(saved.legacyBest,undefined);assert.equal(saved.bankRevision,w.GrowingTrialEnglishBank.VERSION);assert.equal(saved.questionIds.length,4);P.validate(p,saved);
 assert.throws(()=>P.validate(p,{...saved,answers:{'old-question':{choice:0,checked:true}}}),/不匹配/);
 assert.equal(P.passed(P.point('forms','spelling'),P.empty()),false);
});
test('lesson grades require the new bank revision and exact IDs; zero questions cannot pass',()=>{
 const {w,load}=setup();load('word-mastery-rules.js');load('english-engine.js');load('english-unit-score.js');
 const l=w.GrowingEnglishLessons[1][0],record={protocol:'three-correct',answers:l.questions.map(q=>q.answer)};
 assert.equal(w.GrowingEnglishEngine.lessonPassed(l,record),false);assert.equal(w.GrowingEnglishUnitScore.quizCorrect(l,record),0);
 Object.assign(record,{bankRevision:l.bankRevision,questionIds:l.questions.map(q=>q.id)});assert.equal(w.GrowingEnglishEngine.lessonPassed(l,record),true);assert.equal(w.GrowingEnglishUnitScore.quizCorrect(l,record),3);
 const empty=w.GrowingEnglishLessons[1][1];assert.equal(w.GrowingEnglishEngine.lessonPassed(empty,{...record,answers:[],questionIds:[]}),false);
});
test('other units retain ten-question mixed practice and old compatible records',()=>{
 const {w,load}=setup();for(const n of [2,3,4,5,6,7,8]){const id='english-8a-0'+n;for(const file of w.GrowingEnglishPointCourses.assets[id])load('grammar-scenes/'+file);const P=w.GrowingEnglishPointCourses.get(id).practice;
 for(const ps of Object.values(P.groups))for(const p of ps){assert.equal(p.questions.length,10);assert.equal(p.questionSet,'mixed-fill-v1');}}
 assert.ok(w.GrowingEnglishLessons[2].every(l=>l.questions.length>=3));
});
function controllerSetup(records={}){
 const w={URLSearchParams,AbortController,Date,Math,setTimeout,clearTimeout,setInterval,clearInterval,document:{hidden:false,hasFocus:()=>true,querySelector:()=>null,addEventListener(){},removeEventListener(){}},addEventListener(){},removeEventListener(){},dispatchEvent(){},CustomEvent:class{constructor(type,value){this.type=type;this.detail=value?.detail;}},UnitRewards:{register(){},update(){}},GrowingCourseSpeech:{create:()=>({stop(){},play(){}})}};w.window=w;
 const context=vm.createContext(w);for(const f of ['curriculum.js','word-mastery-rules.js','english-sentence-progress.js','english-unit-score.js','english-score.js','english-engine.js','english-vocabulary.js','trial-english-bank.js','english-lessons.js','english-word-pilot-data.js','english-word-pilot-core.js','student-word-pilot.js','grammar-scenes/course-registry.js','grammar-scenes/unit1-content.js','grammar-scenes/unit1-fill.js','student-english-course.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context,{filename:f});
 const storage={getItem:k=>records[k]??null,setItem:(k,v)=>records[k]=v,removeItem:k=>delete records[k]};
 const c=w.GrowingStudentEnglishCourse.create({params:new URLSearchParams('unit=english-8a-01'),storage,active(){},request:async()=>''});return {w,c,records};
}
test('real classroom saves versioned point and quiz evidence, refuses empty submissions and preserves vocabulary/Feynman',()=>{
 const key='growing-english-course-v1:english-8a-01';
 const old={version:1,words:{keep:{protocol:'legacy',marker:7}},lessons:{reading:{protocol:'three-correct',answers:['old'],bestQuiz:{protocol:'three-correct',answers:['old']}}},feynman:{forms:{draft:'保留复述'}},pointPractice:{reading:{evidence:{version:1,index:0,answers:{},best:10,questionSet:'mixed-fill-v1'}}}};
 const s=controllerSetup({[key]:JSON.stringify(old)});
 try{const {c,w}=s;assert.equal(c.model.kind,'english');c.actions.lesson('forms');c.actions.quiz();assert.equal(c.model.view,'lesson');c.actions.submitQuiz([]);assert.equal(JSON.parse(s.records[key]).lessons.forms,undefined);
 c.actions.lesson('reading');assert.equal(c.actions.pointRead('reading','evidence'),null);const P=w.GrowingEnglishPointCourses.get('english-8a-01').practice,p=P.point('reading','evidence'),r=P.empty();r.answers[p.questions[0].id]={texts:['honest'],checked:true};c.actions.pointSave('reading','evidence',r,null);
 let saved=JSON.parse(s.records[key]);assert.equal(saved.pointPractice.reading.evidence.best,1);assert.equal(saved.pointPractice.reading.evidence.questionIds.length,4);assert.equal(saved.words.keep.marker,7);assert.equal(saved.feynman.forms.draft,'保留复述');
 c.actions.quiz();c.actions.submitQuiz(['Shy.']);saved=JSON.parse(s.records[key]);assert.equal(saved.lessons.reading.bankRevision,w.GrowingTrialEnglishBank.VERSION);assert.equal(saved.lessons.reading.bestQuiz.bankRevision,w.GrowingTrialEnglishBank.VERSION);assert.deepEqual(saved.lessons.reading.questionIds,['jnh-english-154723-q24']);assert.equal(c.model.lessonPassed.reading,true);
 c.actions.lesson('forms');assert.throws(()=>c.actions.pointSave('forms','spelling',P.empty(),null),/暂无已核验/);
 }finally{s.c.destroy();}
});

test('application entry exposes every downloaded English question and shares the existing point and quiz records',()=>{
 const {c,w,records}=controllerSetup(),key='growing-english-course-v1:english-8a-01';
 try{
  const groups=c.model.practiceGroups;
  assert.equal(groups.reduce((n,g)=>n+g.count,0),9);
  assert.equal(groups.length,6,'empty knowledge points must not hide the available questions');
  c.actions.practice('point:reading:evidence');
  assert.equal(c.model.view,'lesson');assert.equal(c.model.practiceGroup.id,'point:reading:evidence');
  assert.equal(c.model.pointTarget.pointId,'evidence');
  const P=w.GrowingEnglishPointCourses.get('english-8a-01').practice,p=P.point('reading','evidence'),r=P.empty();
  r.answers[p.questions[0].id]={texts:['honest'],checked:true};c.actions.pointSave('reading','evidence',r,null);
  c.actions.practice('point:forms:regular');c.actions.practice('point:reading:evidence');
  assert.equal(c.actions.pointRead('reading','evidence').answers[p.questions[0].id].texts[0],'honest');
  c.actions.practice('lesson:reading');assert.equal(c.model.view,'quiz');
  c.actions.submitQuiz(['Shy.']);assert.equal(c.model.attempt.result.saved,true);
  c.actions.quiz();assert.equal(c.model.practiceGroup.id,'lesson:reading');
  assert.equal(JSON.parse(records[key]).lessons.reading.questionIds[0],'jnh-english-154723-q24');
  c.actions.navigate('lessons');assert.equal(c.model.practiceGroup,null);
  c.actions.lesson('reading');assert.equal(c.actions.pointRead('reading','evidence').best,1);
  c.actions.practice('point:forms:spelling');assert.equal(c.model.practiceGroup,null,'unknown or empty groups cannot be opened');
 }finally{c.destroy();}
});
test('real point page handles empty points and actual question totals without leaking answers or legacy best',()=>{
 const {JSDOM}=require('../learning-ui/node_modules/jsdom');const html=fs.readFileSync(path.join(root,'english-point-scenes.html'),'utf8');const dom=new JSDOM(html,{runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid/english-point-scenes.html?unit=english-8a-01&lesson=forms'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 const load=f=>w.eval(fs.readFileSync(path.join(root,f),'utf8'));for(const f of ['trial-english-bank.js','grammar-scenes/course-registry.js','grammar-scenes/unit1-content.js','grammar-scenes/unit1-fill.js','grammar-scenes/unit5-study.js'])load(f);
 try{w.GrowingEnglishPointStudy.selectPoint('spelling');assert.equal(w.document.querySelector('#practice-form').hidden,true);assert.match(w.document.querySelector('#score').textContent,/暂无/);w.document.querySelector('#practice-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.doesNotMatch(w.document.querySelector('#score').textContent,/通过/);
 w.GrowingEnglishPointStudy.selectPoint('regular');const input=w.document.querySelector('#options input');input.value='prouder';input.dispatchEvent(new w.Event('input',{bubbles:true}));w.document.querySelector('#practice-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.match(w.document.querySelector('#score').textContent,/1\/1 正确.*本要点通过/);assert.doesNotMatch(w.document.querySelector('#feedback').textContent,/prouder|正确答案|旧版/);w.document.querySelector('.question-help-trigger').click();assert.match(w.document.querySelector('dialog').textContent,/上传于2025-09-22/);assert.match(w.document.querySelector('dialog').textContent,/原卷未标注考试年份/);
 }finally{w.close();}
});
