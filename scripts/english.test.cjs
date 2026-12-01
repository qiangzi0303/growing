const assert=require('node:assert/strict');
global.window={};
window.GrowingTrialEnglishBank=require('../app/src/main/assets/web/app-design/trial-english-bank.js');
require('../app/src/main/assets/web/app-design/curriculum.js');require('../app/src/main/assets/web/app-design/english-vocabulary.js');require('../app/src/main/assets/web/app-design/english-lessons.js');
require('../app/src/main/assets/web/app-design/english-unit3-data.js');
const E=require('../app/src/main/assets/web/app-design/english-engine.js'),R=require('../app/src/main/assets/web/app-design/reward-engine.js');
const sentences=require('../app/src/main/assets/web/app-design/english-sentence-data.js');
let checks=0;
const check=(name,fn)=>{fn();checks++;};
const vocab=window.GrowingEnglishVocabulary,lessons=window.GrowingEnglishLessons;
for(const [number,words] of Object.entries(vocab)){
  const ls=lessons[number],unit=window.GrowingCurriculum.english.terms.upper.units.find(u=>u.number===Number(number));
  check('verified entry '+number,()=>assert.equal(unit.entry,'english-course.html?unit='+unit.id));
  check('unique words and lessons '+number,()=>{assert.equal(new Set(words.map(w=>w.id)).size,words.length);assert.equal(new Set(ls.map(l=>l.id)).size,ls.length);});
  const state=E.restore(null);
  for(const w of words){
    check('six recalls never pass '+number+'/'+w.id,()=>assert.equal(E.wordPassed(w,{protocol:'seven-recalls',answers:Array(6).fill(w.word)}),false));
    state.words[w.id]={protocol:'seven-recalls',answers:Array(7).fill(w.word.toUpperCase())};
    check('mastery respects textbook star '+number+'/'+w.id,()=>assert.equal(E.wordPassed(w,state.words[w.id]),!w.optional));
    check('one wrong answer invalidates proof '+number+'/'+w.id,()=>assert.equal(E.wordPassed(w,{protocol:'seven-recalls',answers:[...Array(6).fill(w.word),'incorrect answer']}),false));
  }
  for(const l of ls){
    check('unambiguous current questions '+number+'/'+l.id,()=>{
      if(Number(number)===1){assert.equal(l.bankRevision,window.GrowingTrialEnglishBank.VERSION);assert.equal(l.questions.length,l.id==='reading'?1:0);}
      else {assert.equal(l.questions.length,l.legacyQuestionCount?l.legacyQuestionCount+1:3);}
      for(const q of l.questions){assert(q.explain);assert.equal(q.options.length,l.bankRevision?4:3);assert.equal(new Set(q.options).size,q.options.length);assert(q.options.includes(q.answer));}
    });
    const answers=l.questions.map(q=>q.answer),record={protocol:'three-correct',answers,...(l.bankRevision?{bankRevision:l.bankRevision,questionIds:l.questions.map(q=>q.id)}:{})};state.lessons[l.id]=record;
    check('only nonempty quizzes can pass '+number+'/'+l.id,()=>assert.equal(E.lessonPassed(l,record),l.questions.length>0));
    if(l.questions.length)check('incorrect answer does not pass '+number+'/'+l.id,()=>assert.equal(E.lessonPassed(l,{...record,answers:[l.questions[0].options.find(a=>a!==l.questions[0].answer),...answers.slice(1)]}),false));
    if(l.legacyQuestionCount)check('legacy three-question evidence remains compatible '+number+'/'+l.id,()=>assert(E.lessonPassed(l,{protocol:'three-correct',answers:answers.slice(0,l.legacyQuestionCount)})));
  }
  check('full score and clearance require Feynman, quiz, words, sentences and time '+number,()=>{
    const items=sentences.units[unit.id].topics.flatMap(t=>t.sentences),saved={version:1,sentences:Object.fromEntries(items.map(s=>[s.id,{protocol:'sentence-typing-v1',answer:s.en,wrong:0,hints:0,revealed:false,at:1}]))};
    const trial=Number(number)===1,half=E.progress(words,ls,state,items);assert.equal(half.done,trial?390:480);
    for(const l of ls)state.feynman[l.id]={attempts:[{score:10,feedback:'valid',criticalErrors:[]}]};
    state.learningTime={version:1,days:{'2026-11-25':ls.length*20*60000}};
    const p=E.progress(words,ls,E.restore(JSON.parse(JSON.stringify(state))),items,saved);assert.equal(p.total,1000);assert.equal(p.done,trial?710:1000);
    const a=R.amounts(R.accrue(R.restore(null,null,require('../app/src/main/assets/web/app-design/english-unit-score.js').defaults),p.done,p.total));
    assert.equal(a.game,trial?71:100);assert.equal(a.cash,trial?14200:20000);
  });
  check('truthy flags cannot create mastery '+number,()=>{const fake=E.restore(null);for(const w of words)fake.words[w.id]=true;for(const l of ls)fake.lessons[l.id]={score:100};assert.equal(E.progress(words,ls,fake).done,0);});
}
check('unit 3 uses the unified classroom',()=>assert.equal(window.GrowingCurriculum.english.terms.upper.units[2].entry,'english-course.html?unit=english-8a-03'));
check('unverified lower book has no fabricated entry',()=>assert(window.GrowingCurriculum.english.terms.lower.units.every(u=>!u.entry)));
check('phrase punctuation and dialect variants',()=>{assert(E.matches('fill ... with','fill…with'));assert(E.matches("catch one's eye","catch one’s eye"));assert(E.matches('programme','program'));assert(E.matches('humour','humor'));assert(!E.matches('French','France'));});
check('invalid archive is not silently replaced',()=>{for(const s of [{},{version:9,words:{},lessons:{}},{version:1,words:[],lessons:{}}])assert.throws(()=>E.restore(s));});
check('old English archives gain an empty Feynman section without losing words',()=>{const old={version:1,words:{one:{protocol:'seven-recalls'}},lessons:{}};const restored=E.restore(old);assert.deepEqual(restored.words,old.words);assert.deepEqual(restored.feynman,{});});
check('Feynman draft and grades survive restore and unrelated lesson saves',()=>{const feynman={reading:{draft:'自己的解释',attempts:[{score:8,feedback:'准确',criticalErrors:[]}]}};const restored=E.restore({version:1,words:{},lessons:{},feynman});restored.lessons.reading={protocol:'three-correct'};assert.deepEqual(E.restore(restored).feynman,feynman);assert.ok(E.progress(vocab[1],lessons[1],restored).done>=80);});
check('damaged Feynman records are rejected without replacing original archives',()=>{for(const feynman of [true,[],{reading:true},{reading:{draft:9}},{reading:{attempts:true}}])assert.throws(()=>E.restore({version:1,words:{},lessons:{},feynman}));});

check('unit learning time survives word and lesson save restoration',()=>{const raw={version:1,words:{},lessons:{},learningTime:{version:1,days:{'2026-10-24':120000}}};const restored=E.restore(raw);restored.learningTime.days['2026-10-24']+=1000;assert.equal(raw.learningTime.days['2026-10-24'],120000);assert.equal(E.restore(restored).learningTime.days['2026-10-24'],121000);});
check('invalid time archive is preserved by refusing to overwrite',()=>assert.throws(()=>E.restore({version:1,words:{},lessons:{},learningTime:{version:9,days:{}}})));
console.log('PASS '+checks+' English data and mastery checks');
