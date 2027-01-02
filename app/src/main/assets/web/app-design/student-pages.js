/* Incremental page migration. Vue owns its root; original renderers are retained for explicit fallback. */
(()=>{
 'use strict';
 const params=new URLSearchParams(location.search),file=location.pathname.split('/').pop();
 // The authoring preview has no account and must keep its full catalogue.
 function studyProfile(){
  let host=window.GrowingCloudHost?.cloud||window.GrowingCloud;
  try{host||=window.parent.GrowingCloud;}catch{/* cross-origin authoring preview */}
  if(host?.studyProfile)return host.studyProfile();
  if(!window.GrowingNative)return window.GrowingStudyProfile||null;
  const account=localStorage.getItem('growing-learning-account-v1');
  if(!account)return null;
  const saved=localStorage.getItem('growing-study-profile-v1:'+account);
  if(saved){
   try{
    const record=JSON.parse(saved);
    if([7,8,9].includes(record?.grade)&&record.editions)return record;
   }catch{/* A damaged cache must not unlock the full authoring catalogue. */}
   return {grade:8,editions:{}};
  }
  return {grade:8,editions:{math:'suke',english:'yilin',physics:'suke'}};
 }
 function courseScope({grade,editions}){
  const titles={7:'七年级',8:'八年级',9:'九年级'},editionsAvailable={math:'suke',english:'yilin',physics:'suke'};
  const terms={7:['sevenUpper','sevenLower'],8:['upper','lower'],9:['nineUpper','nineLower']}[grade];
  const visible=id=>Object.hasOwn(editionsAvailable,id)&&!(grade===7&&id==='physics');
  const supports=id=>visible(id)&&editions?.[id]===editionsAvailable[id];
  const label=id=>({suke:'苏科版',yilin:'译林版',pep:'人教版'})[editions?.[id]]||'请重新选择教材';
  const describe=id=>label(id)+' · '+titles[grade]+'上下册';
  const matches=(id,unit)=>supports(id)&&new RegExp('^'+id+'-'+grade+'[ab]-[0-9]{2}$').test(unit);
  function books(id,course){
   return Object.fromEntries(terms.map((term,i)=>{
    const book=supports(id)&&course.terms[term];
    return [term,book?.verified&&book.units.some(unit=>unit.entry)?book:
     {name:titles[grade]+(i?'下册':'上册'),edition:label(id),verified:false,units:[]}];
   }));
  }
  function graph(id,data){
   const chapters=data.chapters.filter(c=>matches(id,c.id));
   const nodes=data.nodes.filter(n=>n.chapter?matches(id,n.chapter):grade===8);
   const ids=new Set(nodes.map(n=>n.id));
   return {...data,chapters,nodes,scopeLabel:titles[grade]+'上下册',
    edges:data.edges.filter(edge=>ids.has(edge.from)&&ids.has(edge.to)),
    questions:data.questions.filter(q=>ids.has(q.topic)),
    variableQuestionNodes:data.variableQuestionNodes?.filter(key=>ids.has(key))};
  }
  return {grade,terms,visible,supports,describe,matches,books,graph};
 }
 const profile=studyProfile();
 const scope=profile?courseScope(profile):null;
 if(scope){
  window.GrowingStudyProfile=profile;
  window.GrowingCourseScope=scope;
 }
 const pages={'index.html':'home','units.html':'catalog','study.html':'study','unit-summary.html':'summary','math-resources.html':'resources','english-resources.html':'resources','physics-resources.html':'resources','math-course.html':'math-course','physics-course.html':'math-course','english-course.html':'english-course','knowledge.html':'knowledge','physics-knowledge.html':'knowledge','handwriting.html':'handwriting','english-visual-lab.html':'english-labs','english-visual-quiz.html':'english-labs','english-sentence-demo.html':'english-labs','math-exam-practice.html':'math-resources-workbench','math-wrong-questions.html':'math-resources-workbench','math-explore-lab.html':'math-labs','geometry-models.html':'math-labs','physics-explore-lab.html':'physics-labs','physics-sound-lab.html':'physics-labs','triangle-centers.html':'triangle-centers','math-exam-midterm.html':'midterm','math-exam-midterm-graph.html':'midterm'},page=pages[file];
 const controllers={'math-course':['student-math-course.js','GrowingStudentMathCourse'],'english-course':['student-english-course.js','GrowingStudentEnglishCourse'],knowledge:['student-knowledge.js','GrowingStudentKnowledgePage'],handwriting:['student-handwriting.js','GrowingStudentHandwriting'],'english-labs':['student-english-labs.js','GrowingStudentEnglishLabs'],'math-resources-workbench':['student-math-resources.js','GrowingStudentMathResources'],'math-labs':['student-math-labs.js','GrowingStudentMathLabs'],'physics-labs':['student-physics-labs.js','GrowingStudentPhysicsLabs'],'triangle-centers':['student-triangle-centers.js','GrowingStudentTriangleCenters'],midterm:['student-midterm.js','GrowingStudentMidterm']};
 const subject=['study','summary','catalog','handwriting'].includes(page)?params.get('subject')||'math':
  file.startsWith('physics')?'physics':file.startsWith('english')?'english':'math';
 const unit=params.get(['math-course','knowledge'].includes(page)?'chapter':'unit');
 function allowed(){
  if(!scope||!page||page==='home')return true;
  if(page==='catalog')return scope.visible(subject);
  if(!scope.supports(subject))return false;
  if(['math-course','english-course','knowledge','handwriting','study','summary'].includes(page)||file==='english-sentence-demo.html'){
   return unit?scope.matches(subject,unit):scope.grade===8;
  }
  // Workbooks, midterm papers and the interactive labs target grade eight.
  return scope.grade===8;
 }
 function unavailable(){
  document.title='课程暂未开放 · 逆流';
  const card=document.createElement('main');
  card.className='route-error';
  card.style.cssText='max-width:32rem;margin:12vh auto;padding:24px;text-align:center;font:16px/1.6 system-ui,sans-serif';
  card.innerHTML='<h1 style="font-size:1.5rem">课程暂未开放</h1><p>请从首页选择当前年级和教材的课程。</p><a class="primary-link" style="display:inline-flex;align-items:center;min-height:44px" href="index.html">返回选科</a>';
  document.body.replaceChildren(card);
 }
 if(!allowed()){
  window.GrowingStudentPages={registerLegacy:()=>true};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',unavailable,{once:true});else unavailable();
  return;
 }
 if(scope&&page==='home'){
  const adapt=()=>{
   for(const card of document.querySelectorAll('.subjects a[href*="subject="]')){
    const id=new URL(card.href).searchParams.get('subject');
    if(!scope.visible(id))card.remove();
    else card.querySelector('p').textContent=scope.describe(id);
   }
   if(scope.grade!==8||!['math','english','physics'].every(scope.supports))document.querySelector('.subjects .sprint')?.remove();
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',adapt,{once:true});else adapt();
 }
 // 八下物理从原题库选题，旧版固定十题的课堂无法加载。
 const trialPage=['math-8a-05','english-8a-01','physics-8a-01','physics-8a-04'].includes(params.get('chapter')||params.get('unit'))
   ||(file==='physics-course.html'&&/^physics-8b-(0[6-9]|10)$/.test(params.get('chapter')||params.get('unit')));
 const enabled=!!page&&file!=='english-sentence-demo.html'&&(params.get('ui')!=='legacy'||trialPage||!!scope);
 const legacyRenders=[];
 let failed=false,disposed=false,app,root,controller,calendarApp,calendarHost,actionError,routeSubscription,ownedAccount,version=0,startup=0;
 window.GrowingStudentPages={registerLegacy(render){if(!enabled)return false;legacyRenders.push(render);if(failed)render();return true;}};
 const voiceCourse=['math-course','english-course'].includes(page);
 if(voiceCourse){
  const link=document.createElement('link');
  link.rel='stylesheet';
  link.href=new URL('recall-dialog.css?v=20261218-1',document.currentScript.src).href;
  document.head.appendChild(link);
 }
 if(voiceCourse&&!window.GrowingNative&&location.hostname!=='appassets.androidplatform.net'){
  const script=document.createElement('script');
  script.src=new URL('recall-voice.js?v=20261218-3',document.currentScript.src).href;
  document.head.appendChild(script);
 }
 if(!enabled)return;
 const base=new URL('./',document.currentScript.src),loads=new Map(),hidden=[];
 const physicsRevision=new URL(document.currentScript.src).searchParams.get('physicsVideos');
const assetUrl=name=>{const url=new URL(name,base);if(['student-math-course.js','student-english-course.js','student-handwriting.js','math-source-practice.js','student-math-labs.js','student-physics-labs.js','student-math-resources.js'].includes(name.split('?')[0]))url.searchParams.set('learningEvents','20261207-1');url.searchParams.set('studentUi',page==='math-wrong-questions'?'20261121-archive-clean-1':page==='catalog'?'20261121-catalog-clean-1':page==='english-course'?'20261121-no-paper-tab-1':'20261121-no-paper-tab-1');if(['student-math-course.js','student-math-resources.js','student-catalog-model.js','math-chapter-score.js','math-wrong-index.js'].includes(name))url.searchParams.set('studentUi','20261125-chapter-rewards-1');if(['student-math-course.js','question-attempts.js'].includes(name)||name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261125-reward-entry-2');if(['student-english-course.js','student-catalog-model.js','student-summary-model.js','english-word-review.js','english-unit-score.js','english-score.js','english-engine.js','unit-summary-core.js'].includes(name.split('?')[0])||name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261125-english-reward-sheet-3');if(name==='student-catalog-model.js'||name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261125-english-reward-sheet-3');if(['student-catalog-model.js','student-resources-model.js','student-math-labs.js'].includes(name)||name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261125-catalog-labels-1');if(page==='english-course'&&name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261125-mobile-enter-1');if(page==='english-course'&&name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261126-sentence-local-1');if(['student-english-course.js','english-engine.js','english-unit-score.js'].includes(name))url.searchParams.set('studentUi','20261126-sentence-local-1');if(page==='english-course'&&name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261126-sentence-local-1');if(page==='english-course'&&name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261126-unit5-scenes-1');if(page==='english-course'&&(name==='student-english-course.js'||name.startsWith('vendor/learning-ui/')))url.searchParams.set('studentUi','20261126-unit5-tabs-2');if(page==='english-course'&&(name==='student-english-course.js'||name.startsWith('vendor/learning-ui/')))url.searchParams.set('studentUi','20261126-points-1');if(['student-catalog-model.js','student-summary-model.js','curriculum.js','english-unit3-data.js','english-sentence-data.js'].includes(name.split('?')[0]))url.searchParams.set('studentUi','20261126-points-1');if(name.split('?')[0]==='english-unit-score.js')url.searchParams.set('studentUi','20261126-english-zero-1');if(name==='student-catalog-model.js'||(['catalog','english-course'].includes(page)&&name.startsWith('vendor/learning-ui/')))url.searchParams.set('studentUi','20261126-review-dot-1');if(page==='english-course'&&(['english-pomodoro.js','english-pomodoro-plan.js','english-pomodoro-catalog.js','student-english-course.js'].includes(name)||name.startsWith('vendor/learning-ui/')))url.searchParams.set('studentUi','20261127-english-balanced-1');if(['math-week13-data.js','math-week13.js','student-resources-model.js','student-handwriting.js'].includes(name)||name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261127-week13-1');if(['student-english-course.js','student-math-course.js','math-pomodoro-session.js'].includes(name.split('?')[0])||name.startsWith('vendor/learning-ui/'))url.searchParams.set('pomodoro','20261129-sync-1');if(name.split('?')[0].startsWith('math-source-')||['student-math-course.js','student-handwriting.js','math-chapter-score.js','course-pomodoro-plan.js','student-catalog-model.js'].includes(name.split('?')[0])||name.startsWith('vendor/learning-ui/'))url.searchParams.set('mathSource','20261130-native-1');return url;};
 const hints=new Set();
 function load(name,css=false,hint=false){
  if(['student-english-course.js','english-pomodoro-catalog.js','english-pomodoro.js'].includes(name))name+='?mixed=20261223-1';
  if(page==='resources'&&(name==='student-resources-model.js'||name.startsWith('vendor/learning-ui/')))name+='?papers=20261201-radical-1';
  if(name.startsWith('vendor/learning-ui/'))name+='?appUi='+(page==='math-course'&&file==='math-course.html'?'20261128-math-study-focus-2':page==='english-course'?'20261128-patient-1':['math-course','math-resources-workbench','handwriting'].includes(page)?'20261127-week13-1':'20261127-polish-1');
  if(page==='english-course'&&(['student-english-course.js','word-mastery-rules.js'].includes(name.split('?')[0])||name.startsWith('vendor/learning-ui/')))name+=(name.includes('?')?'&':'?')+'description=20261129-local-1';
  if(page==='english-course'&&(name.split('?')[0]==='student-english-course.js'||name.startsWith('vendor/learning-ui/')))name+=(name.includes('?')?'&':'?')+'wordOrder=20261129-textbook-1';
  if(voiceCourse&&(name.startsWith('vendor/learning-ui/')||['student-math-course.js','student-english-course.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'voice=20261218-3';
  if(page==='english-course'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'oralEnter=20261129-1';
  if(page==='english-course'&&(name.split('?')[0]==='student-english-course.js'||name.startsWith('vendor/learning-ui/')))name+=(name.includes('?')?'&':'?')+'practiceEntry=20261130-1';
  if(page==='english-course'&&(name.split('?')[0]==='student-english-course.js'||name.startsWith('vendor/learning-ui/')))name+=(name.includes('?')?'&':'?')+'pomoFlow=20261201-single-1';
  if(page==='english-course'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'questionList=20261201-1';
  if(page==='english-course'&&(name.includes('trial-english-bank.js')||name.startsWith('vendor/learning-ui/')))name+=(name.includes('?')?'&':'?')+'inlineBlanks=20261201-1';
  if(page==='english-course'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'compactPomo=20261202-1';
  if(['handwriting-core.js','handwriting-ai.js','math-source-practice.js','student-handwriting.js','student-english-course.js'].includes(name.split('?')[0])||['english-course','handwriting'].includes(page)&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'typedAnswer=20261202-1';
  if(page==='home'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'daily=20261130-popup-1&studyMethods=20261219-1&sprint=20270102-1';
  if(file==='math-course.html'&&(name.startsWith('vendor/learning-ui/')||name.split('?')[0]==='student-math-course.js'))name+=(name.includes('?')?'&':'?')+'dailyPractice=20261208-1';
  if(voiceCourse&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'dailyGrade=20261228-1';
  if(file==='physics-course.html'&&physicsRevision&&(name.startsWith('vendor/learning-ui/')||name.split('?')[0]==='student-math-course.js'))name+=(name.includes('?')?'&':'?')+'physicsVideos='+encodeURIComponent(physicsRevision);
  if(file==='english-course.html'&&(name.startsWith('vendor/learning-ui/')||name.split('?')[0]==='student-english-course.js'))name+=(name.includes('?')?'&':'?')+'englishDaily=20261208-2&englishVideos=20261213-4&wordFocus=20261216-1&linking=20261215-1&sprint=20261228-1';
  if(file==='math-course.html'&&(name.startsWith('vendor/learning-ui/')||['student-math-course.js','math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','math-source-practice.js','physics-wrong-bank.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'practiceDetails=20261202-two-mistakes-1';
  if(['math-course','handwriting'].includes(page)&&name.split('?')[0]==='math-source-session.js')name+=(name.includes('?')?'&':'?')+'answerHints=20261202-two-1';
  if(page==='handwriting'&&(name==='student-handwriting.js'||name.startsWith('vendor/learning-ui/')))name+=(name.includes('?')?'&':'?')+'mathWriting=20261202-4';
  if(['math-course','handwriting'].includes(page)&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'solutionLayout=20261202-2';
  if(file==='math-course.html'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'choiceLayout=20261202-1';
  if(file==='math-course.html'&&(name.startsWith('vendor/learning-ui/')||['math-source-practice.js','student-math-course.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'choiceToggle=20261202-1';
  if(file==='math-course.html'&&(name.startsWith('vendor/learning-ui/')||name.split('?')[0]==='student-math-course.js'))name+=(name.includes('?')?'&':'?')+'entryCounts=20261202-1';
  if(['math-course','handwriting'].includes(page)&&(name.startsWith('vendor/learning-ui/')||['math-source-review.js','math-source-session.js','math-source-practice.js','student-handwriting.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'thirdAttempt=20261203-1';
  if(file==='math-course.html'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'wholeQuestionFeedback=20261202-1';
  if(['math-course','handwriting'].includes(page)&&(name.startsWith('vendor/learning-ui/')||['math-source-session.js','math-source-practice.js','student-handwriting.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'singleGrade=20261202-1';
  if(page==='catalog'&&(name.split('?')[0]==='student-catalog-model.js'||name.startsWith('vendor/learning-ui/')))name+=(name.includes('?')?'&':'?')+'rewards=20261129-cache-fix-2';
  if(page==='math-course'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'topicMarker=20261218-1';
  if(page==='catalog'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'mathVideos=20261218-1&grammar=20261216-1&printPapers=20261218-1';
  if((page==='catalog'||file==='physics-course.html')&&(name.startsWith('vendor/learning-ui/')||['student-math-course.js','student-catalog-model.js','practice-progress.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'physicsReview=20261217-2';
  if(file==='math-course.html'&&['student-math-course.js','practice-progress.js'].includes(name.split('?')[0]))name+=(name.includes('?')?'&':'?')+'mathReview=20261217-1';
  if(file==='geometry-models.html'&&name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'geometryVideo=20261215-2';
  if(file==='physics-course.html'&&(name.startsWith('vendor/learning-ui/')||['student-math-course.js','math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','math-source-practice.js','physics-wrong-bank.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'physicsExperience=20261201-1';
  if(['trial-source-bank.js','trial-source-adapter.js','math-source-session.js','math-source-review.js','math-source-practice.js','student-math-course.js','practice-progress.js','application-practice.js'].includes(name.split('?')[0])||name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'thermalPack=20261201-1';
  if(name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'formulaOverflow=20261202-1';
  if(['math-source-session.js','math-source-review.js','math-source-practice.js','student-math-course.js','student-handwriting.js'].includes(name.split('?')[0])||name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'physicsInteraction=20261202-1';
  if(page==='handwriting'&&(name.split('?')[0]==='student-handwriting.js'||name.startsWith('vendor/learning-ui/')))name+=(name.includes('?')?'&':'?')+'clearAnswer=20261203-1';
  if(name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'hig=20261204-1';
  if(name.startsWith('vendor/learning-ui/')||['math-source-practice.js','handwriting-core.js','handwriting-ai.js','student-handwriting.js'].includes(name.split('?')[0]))name+=(name.includes('?')?'&':'?')+'inlineFill=20261204-2';
  if(['math-course','handwriting'].includes(page)&&(name.startsWith('vendor/learning-ui/')||['question-attempts.js','math-source-practice.js','student-math-course.js','student-handwriting.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'questionMedia=20261204-1';
  if(name.startsWith('vendor/learning-ui/')||name.split('?')[0]==='question-attempts.js')name+=(name.includes('?')?'&':'?')+'physicsMedia=20261206-3';
  if(file==='math-course.html'&&(name.startsWith('vendor/learning-ui/')||name.split('?')[0]==='student-math-course.js'))name+=(name.includes('?')?'&':'?')+'mathLesson=20261205-notes-above-1';
  if(name.startsWith('vendor/learning-ui/')||name.split('?')[0]==='student-math-course.js')name+=(name.includes('?')?'&':'?')+'unitChat=20261207-1';
  if(name.startsWith('vendor/learning-ui/'))name+=(name.includes('?')?'&':'?')+'englishHelp=20261207-1';
  if(['physics-course.html','handwriting.html'].includes(file)&&(name.startsWith('vendor/learning-ui/')||['student-math-course.js','math-source-session.js','math-source-practice.js','student-handwriting.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'examReview=20261217-1';
  if(['student-math-course.js','student-handwriting.js','jiangnanhui-source-manifest.js'].includes(name.split('?')[0]))name+=(name.includes('?')?'&':'?')+'mathExam=20261218-1';
  if(['home','catalog'].includes(page)&&name.startsWith('vendor/learning-ui/'))name+='&monthlyPlan=20261219-1';
  if(['catalog','math-course','english-course'].includes(page)&&(name.startsWith('vendor/learning-ui/')||['student-math-course.js','student-english-course.js'].includes(name.split('?')[0])))name+=(name.includes('?')?'&':'?')+'oralExam=20261229-1';
  if(name.split('?')[0]==='student-math-course.js')name+='&monthlyRecall=20261219-1';
  if(file==='math-course.html'&&name.startsWith('vendor/learning-ui/'))name+='&mathPlayer=20261220-4';
  if(loads.has(name))return loads.get(name);
  const url=assetUrl(name);if(name==='student-catalog-model.js'||(['catalog','english-course'].includes(page)&&name.startsWith('vendor/learning-ui/')))url.searchParams.set('studentUi','20261126-review-dot-1');if(page==='math-course'&&(['math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','student-math-course.js'].includes(name)||name.startsWith('vendor/learning-ui/')))url.searchParams.set('studentUi','20261127-course-markers-1');if(page==='english-course'&&name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261127-english-balanced-1');if(name.split('?')[0]==='english-vocabulary.js')url.searchParams.set('studentUi','20261127-english-balanced-1');if(page==='english-course'&&(name==='english-pomodoro.js'||name.startsWith('vendor/learning-ui/')))url.searchParams.set('studentUi','20261127-english-25min-1');if(file==='physics-course.html'&&name.startsWith('vendor/learning-ui/'))url.searchParams.set('studentUi','20261201-physics-experience-1');if(file==='math-course.html'&&(['student-math-course.js','math-study-focus.js','math-lab-models.js'].includes(name)||name.startsWith('vendor/learning-ui/')))url.searchParams.set('studentUi','20261128-math-study-focus-2');url.searchParams.set('trial','20261130-v1');url.searchParams.set('jnh','20261202-v1');if(hint){
   if(!hints.has(url.href)){
    const link=document.createElement('link');
    link.rel='preload';link.as='script';link.href=url;
    hints.add(url.href);document.head.append(link);
   }
   return;
  }
  const promise=new Promise((resolve,reject)=>{const el=document.createElement(css?'link':'script');if(css){el.rel='stylesheet';el.href=url;}else el.src=url;el.onload=()=>resolve(!css&&name.startsWith('vendor/learning-ui/')?window.GrowingVantHome:undefined);el.onerror=()=>{el.remove();loads.delete(name);reject(Error('新版学习页面资源暂不可用，已保留原页面。'));};document.head.append(el);});loads.set(name,promise);return promise;
 }
 window.GrowingStudentPages.loadLearningUI=async()=>{const [ui]=await Promise.all([load('vendor/learning-ui/learning-ui.js'),load('vendor/learning-ui/learning-ui.css',true)]);return ui;};
 function requiredBanks(){
  const banks=['math-source-bank.js','jiangnanhui-source-data.js','jiangnanhui-source-manifest.js','jiangnanhui-source-bank.js'];
  if(!window.GrowingThermalSourceBank)banks.push('thermal-source-bank.js?v=20261201-thermal-1');
  if(!window.GrowingTrialSourceBank)banks.push('trial-source-bank.js');
  if(!window.GrowingTrialSourceAdapter)banks.push('trial-source-adapter.js');
  return banks;
 }
 function preload(names){for(const name of names)load(name,false,true);}
 async function loadBanks(){
  const banks=requiredBanks();
  preload(banks);
  for(const name of banks)await load(name);
 }
 function preloadCourse(){
  if(!['math-course','english-course'].includes(page))return;
  preload(['../cloud/trial-question-reset.js','math-source-session.js','math-source-migration.js','math-source-practice.js',
   'math-source-figures.js','math-source-review.js','math-source-answer.js',controllers[page][0]]);
  if(page==='math-course'){
   preload(['math-week13-data.js','math-week13.js','math-chapter-score.js','math-wrong-index.js','physics-wrong-bank.js',
    'math-pomodoro.js','math-pomodoro-session.js','course-pomodoro-plan.js','../cloud/question-drawing.js','../cloud/math-format.js']);
   if(file==='physics-course.html')preload(['physics-exam-review.js?v=20261217-1','student-physics-labs.js?v=all-units-20261128']);
   else preload(['math-exam-review.js?v=20261218-1','math-study-focus.js','math-lab-models.js']);
  }else preload(['english-word-study-units-245.js','english-word-study-units-3678.js','english-pomodoro.js','english-pomodoro-plan.js',
   'english-pomodoro-catalog.js','grammar-scenes/course-registry.js?v=20261130-jnh-trial-1','handwriting-core.js','handwriting-ai.js','application-practice.js']);
 }
 const nativeId=window.GrowingNative?.identityAccount?.();
 const active=()=>{if(disposed||nativeId&&window.GrowingNative.identityAccount()!==nativeId)throw Error('学习会话已变更，请重新打开课程。');};
 function hide(el){if(!el||root?.contains(el))return;hidden.push([el,el.style.display]);el.style.display='none';}
 function cleanup(){document.documentElement.classList.remove('student-vue-active');version++;routeSubscription?.();routeSubscription=null;calendarApp?.destroy();calendarApp=null;calendarHost?.remove();calendarHost=null;actionError?.remove();actionError=null;app?.destroy();app=null;controller?.destroy();controller=null;if(ownedAccount&&window.GrowingCourseAccount===ownedAccount)delete window.GrowingCourseAccount;ownedAccount=null;root?.remove();root=null;for(const [el,display] of hidden.splice(0))el.style.display=display;}
 function fallback(error){if(disposed||failed)return;failed=true;cleanup();if(scope&&page!=='home'){unavailable();return;}if(!trialPage)for(const render of legacyRenders)render();const note=document.createElement('p');note.dataset.studentFallback='';note.setAttribute('role','status');note.textContent=trialPage?'试点题库加载失败，请刷新后重试。'+(error.message||''):error.message||'新版学习页面暂不可用，已保留原页面。';document.body.append(note);}
 const entryLoading=document.getElementById('entry-loading');
 let loadingTimer,indicator,geometryPending;
 function beginLoading(){
  if(entryLoading){entryLoading.hidden=false;return;}
  if(loadingTimer!==undefined)return;
  if(file==='geometry-models.html'){
   // The deferred bootstrap runs before the model data and DOMContentLoaded.
   geometryPending=document.createElement('style');
   geometryPending.textContent='body>main.shell>:not(.top){display:none!important}';
   document.head.append(geometryPending);
  }
  loadingTimer=setTimeout(showLoading,300);
 }
 function stopLoading(){
  if(entryLoading)entryLoading.hidden=true;
  clearTimeout(loadingTimer);loadingTimer=undefined;
  geometryPending?.remove();geometryPending=null;
  indicator?.remove();indicator=null;
 }
 function showLoading(){
  indicator=document.createElement('div');
  indicator.setAttribute('role','status');
  indicator.style.cssText='position:fixed;inset:50% auto auto 50%;transform:translate(-50%,-50%);z-index:1000;pointer-events:none;display:flex;align-items:center;gap:10px;padding:14px 20px;border-radius:16px;background:#fff;color:#243749;box-shadow:0 4px 24px #17283a1a;font:500 16px/1.5 system-ui,sans-serif';
  // Vant CircularIcon (MIT, vendor/learning-ui/LICENSES.txt) before Vue is available.
  indicator.innerHTML='<svg aria-hidden="true" width="24" height="24" viewBox="25 25 50 50" style="color:#1766a1"><circle cx="50" cy="50" r="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="90 150"/></svg>加载中';
  // Geometry diagrams apply their canvas dimensions and background to all SVGs.
  const ring=indicator.querySelector('svg');
  Object.assign(ring.style,{width:'24px',height:'24px',flex:'none',background:'none'});
  document.body.append(indicator);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   ring.animate?.([{transform:'rotate(360deg)'}],{duration:2000,iterations:Infinity});
   ring.firstElementChild.animate?.([
    {strokeDasharray:'1 200',strokeDashoffset:'0',easing:'ease-in-out'},
    {strokeDasharray:'90 150',strokeDashoffset:'-40',easing:'ease-in-out'},
    {strokeDasharray:'90 150',strokeDashoffset:'-120'}
   ],{duration:1500,iterations:Infinity});
  }
 }
 async function start(){
  const params=new URLSearchParams(location.search);
  if(page==='english-labs')params.set('kind',file==='english-sentence-demo.html'?'sentence':file==='english-visual-quiz.html'?'quiz':'visual');
  if(page==='math-labs')params.set('kind',file==='geometry-models.html'?'geometry':'experiment');
  if(page==='physics-labs')params.set('kind',file==='physics-sound-lab.html'?'sound':'explore');
  if(page==='midterm')params.set('kind',file==='math-exam-midterm-graph.html'?'graph':'original');
  const run=++startup;
  const sessionActive=()=>{active();if(run!==startup)throw Error('学习页面已重新打开。');};
  const fail=error=>{if(run===startup){stopLoading();fallback(error);}};
  let storage,cloud,eventHost=window;
  try{const host=window.GrowingCloudHost;cloud=host?.cloud||window.GrowingCloud||window.top.GrowingCloud;storage=cloud?.storage?cloud.storage(window):localStorage;eventHost=host?.window||(window.GrowingCloud?window:window.top);}catch(error){if(error.name!=='SecurityError'){fail(error);return;}storage=localStorage;}
  const read=key=>{sessionActive();const raw=storage.getItem(key);return raw===null?null:JSON.parse(raw);};
  try{
   beginLoading();
   if(scope&&page!=='home'){
    // The generated App adds more books after curriculum.js. Scope the complete
    // catalogue only once the deferred scripts have run, before any controller.
    if(!window.GrowingCurriculum)await load('curriculum.js');
    sessionActive();
    window.GrowingCurriculum=Object.fromEntries(Object.entries(window.GrowingCurriculum)
     .filter(([id])=>scope.visible(id))
     .map(([id,course])=>[id,{...course,terms:scope.books(id,course)}]));
    if(unit&&!Object.values(window.GrowingCurriculum[subject]?.terms||{}).some(book=>book.units.some(row=>row.id===unit&&row.entry))){unavailable();return;}
    if(page==='handwriting'&&unit&&!window.GrowingHandwriting?.units(subject).includes(unit)){unavailable();return;}
   }
   const uiReady=window.GrowingStudentPages.loadLearningUI();
   const needsBanks=!['home','catalog','math-labs','physics-labs','english-labs','triangle-centers'].includes(page);
   if(needsBanks)preload(requiredBanks());
   preloadCourse();
   const learningUI=await uiReady;sessionActive();
   if(!learningUI?.mountStudent)throw Error('新版学习页面版本不完整，已保留原页面。');
   if(page==='home'&&params.get('view')==='today'){
    await Promise.allSettled([load('practice-progress.js?mathReview=20261217-1'),load('math-feedback.js')]);
   }
   if(page!=='home'){
    if(needsBanks){
     await loadBanks();
     for(const name of ['GrowingMath','GrowingPhysics'])if(window[name]){
      const previous=window[name],data=window.GrowingTrialSourceAdapter.apply(previous);
      window[name]=scope&&['knowledge','math-labs'].includes(page)?scope.graph(name==='GrowingMath'?'math':'physics',data):data;
      if(window.GrowingKnowledge===previous)window.GrowingKnowledge=window[name];
     }
    }else if(page==='catalog'&&!window.GrowingJiangnanhuiManifest)await load('jiangnanhui-source-manifest.js');
    if(['summary','knowledge'].includes(page))await load('math-source-answer.js');
    if(page==='catalog'&&(params.get('subject')||'math')==='math'&&!window.GrowingMathFeedback)await load('math-feedback.js');
    if(!window.GrowingCurriculum)await load('curriculum.js');
    if(controllers[page]){
     const [script,global]=controllers[page];
     if(file==='physics-course.html'||(page==='handwriting'&&params.get('subject')==='physics'))await load('physics-exam-review.js?v=20261217-1');
     if(file==='math-course.html'||(page==='handwriting'&&(params.get('subject')||'math')==='math'&&params.get('sourceView')==='wrong'))await load('math-exam-review.js?v=20261218-1');
     if(page==='english-course'){
      await Promise.all([window.GrowingEnglishWordReview||load('english-word-review.js'),window.GrowingEnglishWordStudyData||load('english-word-study-data.js')]);
      await Promise.all(['english-word-study-units-245.js','english-word-study-units-3678.js'].map(name=>load(name)));
      if(page==='english-course'){
       await load('english-pomodoro.js');await load('english-pomodoro-plan.js');await load('english-pomodoro-catalog.js');
       await load('grammar-scenes/course-registry.js?v=20261130-jnh-trial-1');
       const unitId=params.get('unit')||'english-8a-01',files=window.GrowingEnglishPointCourses.assets[unitId]||[];
       const lessons=files.filter(name=>name!=='../trial-english-bank.js'||!window.GrowingTrialEnglishBank)
        .map(name=>'grammar-scenes/'+name+'?v=20261130-jnh-trial-1');
       preload(lessons);
       for(const lesson of lessons)await load(lesson);
       if(unitId==='english-8a-01')window.GrowingTrialEnglishBank.installLessons(window.GrowingEnglishLessons[1]);
      }
     }
     if(['math-course','math-resources-workbench','handwriting'].includes(page)){await load('math-week13-data.js');await load('math-week13.js');}
     if(['math-course','math-resources-workbench','handwriting','english-course'].includes(page))await Promise.all(['math-source-bank.js','math-source-figures.js','math-source-review.js','math-source-answer.js'].map(name=>load(name)));
     if(page==='english-course'){await load('handwriting-core.js');await load('handwriting-ai.js');await load('application-practice.js');}
     if(['math-course','english-course'].includes(page)){await load('../cloud/trial-question-reset.js');await load('math-source-session.js');await load('math-source-migration.js');await load('math-source-practice.js');}
     if(page==='knowledge'){await Promise.all([window.katex||load('../cloud/vendor/katex/katex.min.js'),load('../cloud/vendor/katex/katex.min.css',true)]);await load('../cloud/math-format.js');}
     if(page==='handwriting'&&(/^(week13-|ms26-)/.test(params.get('practice')||'')||window.GrowingTrialSourceBank.bank(params.get('unit')))){await Promise.all([window.katex||load('../cloud/vendor/katex/katex.min.js'),load('../cloud/vendor/katex/katex.min.css',true)]);await load('../cloud/math-format.js');}
     if(['math-course','math-resources-workbench'].includes(page))await Promise.all([load('math-chapter-score.js'),load('math-wrong-index.js')]);
     if(page==='math-course'&&!window.GrowingPracticeFigures)await load('practice-figures.js');
     if(page==='math-course'&&file==='math-course.html')await Promise.all([load('math-study-focus.js'),load('math-lab-models.js')]);
     if(['math-course','handwriting'].includes(page)||file==='geometry-models.html'&&!window.GrowingQuestionAttempts)await load('question-attempts.js');
     if(page==='math-course'){
      await load('physics-wrong-bank.js');
      if(file==='physics-course.html'){await load('student-physics-labs.js?v=all-units-20261128');}
      await load('math-pomodoro.js');await load('math-pomodoro-session.js');await load('course-pomodoro-plan.js');
      await Promise.all([load('../cloud/question-drawing.js'),window.katex||load('../cloud/vendor/katex/katex.min.js'),load('../cloud/vendor/katex/katex.min.css',true)]);
      await load('../cloud/math-format.js');
     }
     if(page==='math-resources-workbench')await Promise.all(['handwriting-core.js','student-photo-review.js','paper-photo-uploads.js'].map(name=>load(name)));
     if(['handwriting','math-course','math-resources-workbench'].includes(page)&&typeof window.GrowingHandwritingAI?.answerPages!=='function')await load('handwriting-ai.js');
     if(!window[global])await load(script);
    }
    else if(page==='summary'){if(!window.GrowingStudentSummary)await load('student-summary-model.js');}
    else if(page==='resources'){if(!window.GrowingStudentResources)await load('student-resources-model.js');}
    else {if(page==='catalog')await Promise.all([window.GrowingEnglishEngine||load('english-engine.js'),window.GrowingEnglishWordReview||load('english-word-review.js')]);if(!window.GrowingStudentCatalog)await load('student-catalog-model.js');}
   }
   async function openPapers(subject,sprint){
    sessionActive();
    if(cloud?.openPapers)await cloud.openPapers({subject,sprint});
    else {
     const params=new URLSearchParams({subject});
     if(sprint?.match){params.set('sprintPaper',sprint.match);params.set('sprintNumber',sprint.number);}
     if(window.GrowingNative)params.set('return',location.href);
     location.href=(window.GrowingNative?'../cloud/index.html?':'/?')+params+'#my-papers';
    }
    sessionActive();
   }
   function navigate(href,replace=false){sessionActive();const url=new URL(href,location.href);if(cloud?.navigate)cloud.navigate(url.href,replace);else if(replace)location.replace(url.href);else location.href=url.href;}
   function updateRoute(model){sessionActive();if(model.route&&new URL(model.route,location.href).href!==location.href)history.replaceState(null,'',model.route);if(model.title&&document.title!==model.title)document.title=model.title;}
   async function openCalendar(){
    try{
    actionError?.remove();actionError=null;
    await Promise.all([window.GrowingUnitCalendar||load('unit-calendar.js'),window.GrowingHandwriting||load('handwriting-core.js')]);sessionActive();
    if(!calendarApp){
     calendarHost=document.createElement('div');calendarHost.className='student-calendar-host';document.body.append(calendarHost);
     const calendar={units:async()=>{sessionActive();return Object.values(window.GrowingCurriculum).flatMap(subject=>Object.values(subject.terms).filter(term=>term.verified).flatMap(term=>term.units.map(unit=>({id:unit.id,label:`${subject.name} · ${term.name} · ${unit.number} ${unit.title}`}))));},read:async unit=>{sessionActive();const H=window.GrowingHandwriting,topics=Object.entries(H.knowledgeNodes).map(([id,title])=>({id,title,unitId:H.nodeUnit(id)}));return window.GrowingUnitCalendar.collect(unit,read,topics);}};
     calendarApp=learningUI.mount(calendarHost,{actions:{},calendar},{calendarOnly:true});
    }
    await calendarApp.openCalendar();
    }catch(error){
     if(disposed||run!==startup)return;
     actionError=document.createElement('p');actionError.dataset.studentActionError='';actionError.setAttribute('role','alert');actionError.textContent='学习日历打开失败，请重试。';actionError.style.cssText='margin:16px auto;max-width:960px;padding:16px;color:#9f3131';document.body.append(actionError);
    }
   }
   async function refresh(reload=false){
    const request=++version;sessionActive();
    if(controller){controller.actions.refresh?.();return;}
    const currentQuery=new URLSearchParams(location.search);
    let model,wrongSummary=null,wrongError='';
    if(page==='catalog'&&(!scope||scope.supports(subject))&&currentQuery.get('subject')!=='english'&&(currentQuery.get('subject')!=='physics'||!['lower','nineUpper'].includes(currentQuery.get('term'))))try{
     if(!window.GrowingQuestionAttempts)await load('question-attempts.js');
     const target=await window.GrowingQuestionAttempts.context();sessionActive();
     if(target){wrongSummary=await target.api('/question-bank/unit-summary?'+new URLSearchParams({studentId:target.studentId,subject:new URLSearchParams(location.search).get('subject')||'math'}),reload?{cache:'reload'}:undefined);if(wrongSummary.studentId!==target.studentId)throw Error('学生信息已变更');}
     else wrongError='登录学生账号后显示个人错题提醒。';
    }catch(error){wrongError='错题提醒暂不可用：'+error.message;}
    if(controllers[page]){
     controller=window[controllers[page][1]].create({subject:file.startsWith('physics')?'physics':file.startsWith('english')?'english':'math',params,storage,active:sessionActive,onNavigate:navigate});
     // Reuse the account-bound storage adapter; chat never touches learning scores.
     if(['math-course','english-course'].includes(page))controller.unitChat={storage,active:sessionActive,onStart:controller.actions.chatStart};
     const state=controller.snapshot?controller.snapshot():controller.model;model={controller,title:state.title};
     if(['knowledge','english-labs','math-labs','physics-labs','midterm'].includes(page)){updateRoute(state);routeSubscription=controller.subscribe(updateRoute);}
     if(page.endsWith('-course')&&!window.GrowingCourseAccount){ownedAccount={open(view){sessionActive();if(view==='calendar')return openCalendar();if(controller.actions.open)controller.actions.open(view);else controller.actions.navigate?.(view);},back(){sessionActive();if(calendarApp?.isOpen()){calendarApp.close();return true;}const state=controller.snapshot?controller.snapshot():controller.model;const home='words';if(state?.view&&state.view!==home){if(controller.actions.open)controller.actions.open(home);else controller.actions.navigate(home);return true;}return false;}};window.GrowingCourseAccount=ownedAccount;}
    }
    else model=page==='home'?{kind:'home',title:'逆流 · 数学、英语与物理',subjects:[{id:'math',name:'数学',description:'苏科版 · 八年级上下册',icon:'notes-o'},{id:'english',name:'英语',description:'译林版 · 八年级上下册',icon:'description'},{id:'physics',name:'物理',description:'苏科版 · 八上、八下、九上',icon:'bulb-o'}]}:page==='summary'?await window.GrowingStudentSummary.create({params,storage,load,active:sessionActive}):page==='resources'?window.GrowingStudentResources.create({subject:file.split('-')[0],params,openPapers}):await window.GrowingStudentCatalog.create({params:page==='catalog'?new URLSearchParams(location.search):params,page,read,storage,load,loadBanks,active:sessionActive,wrongSummary,wrongError});
    sessionActive();if(request!==version)return;
    if(page==='home'){
     if(scope){
      model.subjects=model.subjects.filter(s=>scope.visible(s.id)).map(s=>({...s,description:scope.describe(s.id)}));
      model.title='逆流 · '+model.subjects.map(s=>s.name).join('、');
      model.taskSubjects=scope.grade===8?model.subjects.filter(s=>scope.supports(s.id)).map(s=>s.id):[];
     }
     model.dailyQuoteStorage=storage;
     model.studyMethods=params.get('view')==='study-methods';
     model.todayTasks=params.get('view')==='today';
     if(model.todayTasks){
      model.openPapers=openPapers;
      await Promise.all([load('handwriting-core.js'),load('math-source-figures.js'),load('../cloud/vendor/katex/katex.min.js'),load('../cloud/vendor/katex/katex.min.css',true)]);
      await Promise.all([load('handwriting-ai.js'),load('../cloud/math-format.js')]);
      sessionActive();if(request!==version)return;
     }
     if(model.todayTasks)model.title='今日任务 · 逆流';
     if(model.studyMethods)model.title='学习方法 · 逆流';
    }
    const planFor=id=>(model.todayTasks||model.kind==='catalog'&&model.subject===id)&&(!scope||scope.grade===8&&scope.supports(id));
    if(planFor('math')){
     model.monthlyMath={storage,needsReview:window.GrowingPracticeProgress?.mathNeedsReview,
      validGrade:window.GrowingMathFeedback?.validGrade,physicsNeedsReview:window.GrowingPracticeProgress?.physicsNeedsReview};
    }
    if(planFor('physics')){
     model.monthlyPhysics={storage,needsReview:window.GrowingPracticeProgress?.physicsNeedsReview,
      validGrade:window.GrowingPracticeProgress?.validPhysicsGrade};
    }
    if(planFor('english')){
     model.monthlyEnglish={storage,needsReview:null,validGrade:null};
    }
    if(model.kind==='redirect'){
     const href=new URL(model.href,location.href).href;
     if(cloud?.navigate)cloud.navigate(href,true);else location.replace(href);
     return;
    }
    if(app){app.update(model);return;}
    root=document.createElement('div');root.dataset.studentVue=page;root.className='student-vue-root';
    if(page==='home')document.querySelector('.home').append(root);else document.body.append(root);
    app=learningUI.mountStudent(root,page,model);
    document.documentElement.classList.add('student-vue-active');
    root.addEventListener('click',event=>{
     const link=event.target.closest('a[href]');
     if(!link||link.hasAttribute('download')||link.target&&link.target!=='_self'||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
     const url=new URL(link.href,location.href);if(url.origin!==location.origin)return;
     if(!cloud?.back&&link.hasAttribute('data-growing-back')&&document.referrer){
      const from=new URL(document.referrer);
      if(from.origin===location.origin&&from.pathname===new URL('index.html',location.href).pathname&&from.searchParams.get('view')==='today'){
       event.preventDefault();
       if(history.length>1)history.back();else location.replace(from.href);
       return;
      }
     }
     if(page==='catalog'&&link.closest('.term-switch')&&url.pathname===location.pathname){
      event.preventDefault();
      if((url.searchParams.get('term')||scope?.terms[0]||'upper')===(new URLSearchParams(location.search).get('term')||scope?.terms[0]||'upper'))return;
      history.pushState(history.state,'',url.href);refresh().catch(fail);return;
     }
     if(cloud?.navigate){event.preventDefault();cloud.navigate(url.href);}
    });
    if(page==='home'){hide(document.querySelector('.home>.welcome'));hide(document.querySelector('.home>.subjects'));}
    else if(page==='summary')hide(document.querySelector('#summary'));
    else if(controllers[page]){
     const selectors=page==='physics-labs'?'.top,.layout,#quiz-launch,#toast,body>footer,#about-dialog':page==='triangle-centers'?'#app,#toast':page==='midterm'?'body>main':page==='english-labs'?(file==='english-sentence-demo.html'?'.app-header,#sentence-app,.skip-link':'.topbar,.shell,#status,#help'):page==='math-resources-workbench'?'body>main':page==='math-labs'?(file==='geometry-models.html'?'.shell':'.top,.layout,body>footer,#status,#about-dialog'):page==='english-course'?'#english-course':page==='math-course'?'#math-course':'.workspace';
     document.querySelectorAll(selectors).forEach(hide);hide(document.querySelector('.course-return-nav'));
    }
    else{hide(document.querySelector('.catalog-shell'));hide(document.querySelector('#study'));}
    // The course controller normalizes the address before mounting.
    if(params.get('sprint')==='1'&&!params.has('focus')){
     const target=root.querySelector(file==='geometry-models.html'?'.lab-layout article':'.lesson-panel');
     if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
    }
    if(model.title)document.title=model.title;window.dispatchEvent(new Event('growing:student-mounted'));
   }
   await refresh();
   sessionActive();
   const update=()=>{if(!disposed&&!failed&&run===startup)refresh(true).catch(fail);};
   eventHost.addEventListener('growing:knowledge-changed',update);window.addEventListener('storage',update);window.addEventListener('pageshow',update);
   if(page==='catalog')window.addEventListener('popstate',update);
   const visible=()=>{if(!document.hidden)update();};document.addEventListener('visibilitychange',visible);
   window.addEventListener('pagehide',()=>{eventHost.removeEventListener('growing:knowledge-changed',update);window.removeEventListener('storage',update);window.removeEventListener('pageshow',update);window.removeEventListener('popstate',update);document.removeEventListener('visibilitychange',visible);},{once:true});
  }catch(error){fail(error);}
  finally{if(run===startup)stopLoading();}
 }
 window.addEventListener('pagehide',stopLoading);
 if(file==='geometry-models.html'&&document.body)beginLoading();
 window.addEventListener('pagehide',()=>{try{controller?.beforeLeave?.();}finally{disposed=true;startup++;cleanup();document.documentElement.classList.remove('student-vue-active');}});
 window.addEventListener('pageshow',event=>{
  if(!event.persisted||!disposed)return;
  const current=studyProfile();
  if(current?.grade!==profile?.grade||['math','english','physics'].some(id=>current?.editions?.[id]!==profile?.editions?.[id])){
   location.replace('index.html');return;
  }
  disposed=false;failed=false;start();
 });
 if(document.readyState==='loading'||document.readyState!=='complete'&&document.currentScript?.defer)document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
