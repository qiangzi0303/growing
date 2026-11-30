const {test}=require('node:test'),assert=require('node:assert/strict');
const reset=require('../platform-web/trial-question-reset.js');
test('trial cleanup removes question evidence but preserves other units, vocabulary and time',()=>{
 const source={version:1,topics:{'linear-function':{draft:'concept',attempts:[{score:9}],practiceChoices:{old:1},practiceRound:{old:true},bestQuiz:3},unrelated:{practiceChoices:{keep:0},bestQuiz:3}},tools:{mastery:{'linear-function':'2026-01-01',unrelated:'2026-01-01'},days:{'2026-01-01':{'linear-function':{practice:1,correct:7,total:10,ms:1234,reads:2}}}},pomodoro:{'math-8a-05':{rounds:[{id:'r',elapsedMs:1234,items:[{kind:'question',detail:'old answer'},{kind:'read',detail:'keep'}]}]}}};
 const result=JSON.parse(reset.sanitize('growing-math-lessons-v1',JSON.stringify(source)).value);
 assert.deepEqual(result.topics['linear-function'],{draft:'concept',attempts:[{score:9}]});assert.deepEqual(result.topics.unrelated,source.topics.unrelated);
 assert.equal(result.tools.days['2026-01-01']['linear-function'].ms,1234);assert.equal(result.tools.days['2026-01-01']['linear-function'].practice,0);
 assert.deepEqual(result.pomodoro['math-8a-05'].rounds[0].items,[{kind:'read',detail:'keep'}]);
 const english={version:1,words:{friend:{passed:true}},lessons:{reading:{answers:['old']},other:{keep:true}},pointPractice:{old:1},wordReview:{friend:{due:'2026-12-01'}},learningTime:{ms:99}};
 const e=JSON.parse(reset.sanitize('growing-english-course-v1:english-8a-01',JSON.stringify(english)).value);assert.deepEqual(e.words,english.words);assert.deepEqual(e.wordReview,english.wordReview);assert.deepEqual(e.learningTime,english.learningTime);assert.deepEqual(e.lessons,{other:{keep:true}});assert.equal(e.pointPractice,undefined);
});
test('cleanup is explicit, scoped and repeat-safe; new answers survive subsequent startup',()=>{
 const data=new Map([['growing-math-lessons-v1',JSON.stringify({version:1,topics:{'linear-function':{bestQuiz:3}}})],['growing-handwriting-v1:old',JSON.stringify({unitId:'math-8a-05',practiceSource:'11111111-1111-1111-1111-111111111111:1:1'})],['growing-handwriting-v1:other',JSON.stringify({unitId:'math-8a-01'})]]);
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 assert.equal(reset.applyStorage(storage).changed,2);assert.equal(data.has('growing-handwriting-v1:old'),false);assert.equal(data.has('growing-handwriting-v1:other'),true);
 data.set('growing-handwriting-v1:new',JSON.stringify({unitId:'math-8a-05'}));assert.equal(reset.applyStorage(storage).alreadyApplied,true);assert.equal(data.has('growing-handwriting-v1:new'),true);
});
test('all affected documents are validated before local cleanup writes',()=>{
 const data=new Map([['growing-math-lessons-v1',JSON.stringify({version:1,topics:{'linear-function':{bestQuiz:3}}})],['growing-physics-lessons-v1','{"version":2}']]);let writes=0;
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:()=>writes++,removeItem:()=>writes++};
 assert.throws(()=>reset.applyStorage(storage),/版本/);assert.equal(writes,0);
});
test('unrelated non-JSON account metadata is neither parsed nor changed',()=>{
 assert.deepEqual(reset.sanitize('local-theme','dark'),{value:'dark',changed:false,reasons:[]});
 assert.equal(reset.isAffectedKey('local-theme','dark'),false);
});
test('a draft explicitly spanning units blocks automatic deletion',()=>{
 const raw=JSON.stringify({unitId:'math-8a-05',unitIds:['math-8a-05','math-8a-01'],prompt:'mixed'});
 assert.throws(()=>reset.sanitize('growing-handwriting-v1:mixed',raw),/跨单元/);
});
test('read-only plan lists blockers without exposing saved content or writing',()=>{
 const data=new Map([['growing-handwriting-v1:mixed',JSON.stringify({unitId:'math-8a-05',unitIds:['math-8a-05','math-8a-01'],prompt:'PRIVATE PROMPT'})],['growing-diagnosis-year8-v1:math-8a-05','{}']]);let writes=0;
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:()=>writes++,removeItem:()=>writes++};
 const plan=reset.planStorage(storage);assert.equal(plan.blockers.length,1);assert.equal(plan.changes.length,1);assert.doesNotMatch(JSON.stringify(plan),/PRIVATE PROMPT/);assert.equal(writes,0);assert.throws(()=>reset.applyStorage(storage),/跨单元/);assert.equal(writes,0);
});
test('quiz completion summaries are removed while vocabulary, sentence review and timing remain',()=>{
 const round={elapsedMs:4321,items:[{kind:'lesson',id:'lesson:reading',detail:'old quiz passed'},{kind:'word',id:'word:friend'},{kind:'sentence',id:'sentence:one'}],targets:[{kind:'point',id:'p'},{kind:'word',id:'word:friend'}]};
 const result=reset.cleanRound(round);assert.equal(result.elapsedMs,4321);assert.deepEqual(result.items,round.items.slice(1));assert.deepEqual(result.targets,[round.targets[1]]);
});
test('English mixed drafts and ambiguous concept drafts are blockers, not deletions',()=>{
 assert.throws(()=>reset.sanitize('growing-handwriting-v1:no-subject',JSON.stringify({unitId:'english-8a-01',practiceSource:'11111111-1111-1111-1111-111111111111:1:1',grades:[{knowledge:[{nodeId:'eng2-reading'}]}]})),/跨单元/);
 assert.throws(()=>reset.sanitize('growing-handwriting-v1:wrong-subject',JSON.stringify({subject:'math',unitId:'english-8a-01'})),/学科/);
 assert.throws(()=>reset.sanitize('growing-handwriting-v1:english',JSON.stringify({subject:'english',unitId:'english-8a-01',grades:[{knowledge:[{nodeId:'eng2-reading'}]}]})),/跨单元/);
 assert.throws(()=>reset.sanitize('growing-handwriting-v1:concept',JSON.stringify({subject:'math',unitId:'math-8a-05',prompt:'解释一次函数'})),/概念复述/);
 assert.throws(()=>reset.sanitize('growing-handwriting-v1:unknown',JSON.stringify({prompt:'unknown'})),/归属/);
 assert.throws(()=>reset.sanitize('growing-handwriting-v1:mismatch',JSON.stringify({unitId:'english-8a-02',grades:[{knowledge:[{nodeId:'eng1-reading'}]}]})),/归属/);
});
test('an interrupted write does not mark cleanup complete',()=>{
 const data=new Map([['growing-math-lessons-v1',JSON.stringify({version:1,topics:{}})],['growing-physics-lessons-v1',JSON.stringify({version:1,topics:{}})]]);let writes=0;
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(++writes===2)throw Error('disk full');data.set(k,v);},removeItem:k=>data.delete(k)};
 assert.throws(()=>reset.applyStorage(storage),/disk full/);assert.equal(data.has('growing-question-bank-reset-local-v1'),false);
});

test('current handwritten work survives initial preparation only with a matching manifest question',()=>{
 const doc=JSON.stringify({unitId:'math-8a-05',bankRevision:reset.VERSION,sourceQuestionId:'new-q'}),manifest={version:reset.VERSION,questions:[{id:'new-q',unit:'math-8a-05'}]};
 assert.equal(reset.sanitize('growing-handwriting-v1:new',doc,{manifest}).changed,false);
 assert.throws(()=>reset.sanitize('growing-handwriting-v1:new',doc,{manifest:{...manifest,questions:[]}}),/概念复述/);
});

test('trial plans lose old question targets while keeping vocabulary and time',()=>{
 const plan={elapsedMs:7,targets:[{id:'point:reading'},{id:'word:friend'}],items:[{id:'lesson:reading'},{id:'sentence:test'}]};
 const doc={version:1,words:{},lessons:{},pomodoro:{plan,rounds:[]}};
 const next=JSON.parse(reset.sanitize('growing-english-course-v1:english-8a-01',JSON.stringify(doc)).value);
 assert.deepEqual(next.pomodoro.plan,{elapsedMs:7,targets:[{id:'word:friend'}],items:[{id:'sentence:test'}]});
});
