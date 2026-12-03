const {test}=require('node:test');
const assert=require('node:assert/strict');
const F=require('../app/src/main/assets/web/app-design/math-feedback.js');
const M=require('../app/src/main/assets/web/app-design/math-data.js');

// Retain the spoken-answer regression from 49da09b against the shared grader;
// the original fraction-ops page and its test were removed together in d3a1597.
const answer='我认为通分是将异分母分式转化为同分母分式，将分式的分子和分母同乘一个不为零的整式。新的两个分式共同的分母叫做公分母。原分母不为零分母乘什么分子也得乘什么如二X分之一与X方分之二。通分后变成二X方分之X与二X方分之四X.共同的分母叫做公分母2';
const sample=()=>({criteria:[
 {id:'core',score:3,evidence:'通分是将异分母分式转化为同分母分式',feedback:'说明了统一分母。'},
 {id:'condition',score:2,evidence:'原分母不为零分母乘什么分子也得乘什么',feedback:'使用条件清楚。'},
 {id:'example',score:0,evidence:'二X分之一与X方分之二',feedback:'第二个结果的分子应为4，不能再乘一个x。'},
 {id:'boundary',score:0,evidence:'',feedback:'还可说明最简公分母的选法。'}
],good:['理解异分母转同分母'],gaps:['第二个结果的分子应为4'],criticalErrors:[],followup:'第二个分母到底乘了几？',comment:'请检查例子的第二个分子。'});

test('fraction prompt uses the current common-denominator lesson and preserves the spoken answer',()=>{
 const chapter=M.chapters.find(c=>c.id==='math-8b-10');
 assert.ok(chapter,'the current fraction chapter must exist');
 const topic=chapter.nodes.find(n=>n.id==='common');
 assert.ok(topic,'the common-denominator lesson must exist');
 const prompt=F.prompt(topic,answer);
 const data=JSON.parse(prompt.split('\n待评数据JSON：')[1]);
 assert.equal(data.studentAnswer,answer);
 assert.equal(data.topic,topic.title);
 assert.deepEqual(data.criteria.map(c=>[c.id,c.max]),[['core',4],['condition',2],['example',2],['boundary',2]]);
 assert.deepEqual(data.criteria.map(c=>c.expected),[topic.review,topic.steps.join('；'),topic.example,topic.pitfall]);
});

test('the original spoken answer including its trailing transcription character earns only supported points',async()=>{
 const grade=await F.parseWithRetry(JSON.stringify({...sample(),score:10}),answer,()=>assert.fail('valid evidence must not retry'));
 assert.equal(grade.valid,true);
 assert.equal(grade.score,5);
 assert.equal(grade.criteria[2].score,0);
 assert.equal(grade.criteria[3].evidence,'');
 assert.match(grade.gaps[0],/分子应为4/);
 const saved=JSON.parse(JSON.stringify({...grade,answer}));
 assert.equal(F.validGrade(saved),true);
 assert.equal(F.validGrade({...saved,score:10}),false);
});

test('rewritten spoken evidence gets one repair without losing the example deduction',async()=>{
 const bad=sample();bad.criteria[0].evidence='异分母转化为同分母';
 assert.throws(()=>F.parse(bad,answer),{code:'EVIDENCE_MISMATCH'});
 let repairs=0;
 const grade=await F.parseWithRetry(JSON.stringify(bad),answer,async correction=>{
  repairs++;assert.match(correction,/连续片段/);return JSON.stringify(sample());
 });
 assert.equal(repairs,1);
 assert.equal(grade.score,5);
 assert.equal(grade.criteria[2].score,0);
 assert.equal(grade.criteria[2].evidence,'二X分之一与X方分之二');
 assert.equal(F.validGrade({...grade,answer}),true);
});

test('fabricated evidence in the repaired response still yields no grade and no further retries',async()=>{
 const bad=sample();bad.criteria[0].evidence='这是学生没有说过的正确结论';
 let repairs=0;
 await assert.rejects(F.parseWithRetry(bad,answer,async()=>{repairs++;return bad;}),{code:'EVIDENCE_MISMATCH'});
 assert.equal(repairs,1);
});

test('current grader rejects malformed JSON and invalid rubric scores without an evidence retry',async()=>{
 await assert.rejects(F.parseWithRetry('not json',answer,()=>assert.fail('JSON errors must not trigger an evidence retry')),SyntaxError);
 for(const score of [3,-1,1.25,'2']){
  const bad=sample();bad.criteria[1].score=score;
  await assert.rejects(F.parseWithRetry(bad,answer,()=>assert.fail('invalid scores must not retry')),/量表分数无效/);
 }
});

test('transport failure and cancellation during evidence repair propagate without accepting a grade',async()=>{
 const bad=sample();bad.criteria[0].evidence='不在原文中';
 for(const error of [Error('HTTP 402'),Object.assign(Error('cancelled'),{name:'AbortError'})]){
  let repairs=0;
  await assert.rejects(F.parseWithRetry(bad,answer,async()=>{repairs++;throw error;}),actual=>actual===error);
  assert.equal(repairs,1);
 }
});

test('fraction evidence tolerates quote formatting but preserves the original words',()=>{
 const raw=sample();raw.criteria[2].evidence='“二X 分之一与X方分之二”';
 const grade=F.parse(raw,answer);
 assert.equal(grade.criteria[2].evidence,'二X分之一与X方分之二');
 const changed=sample();changed.criteria[2].evidence='二X分之一与X方分之三';
 assert.throws(()=>F.parse(changed,answer),{code:'EVIDENCE_MISMATCH'});
});

test('critical fraction errors cap an otherwise full rubric below the passing score',()=>{
 const raw=sample();
 for(const [i,max] of [4,2,2,2].entries()){raw.criteria[i].score=max;raw.criteria[i].evidence='分母';}
 assert.equal(F.parse(raw,answer).score,10);
 raw.criticalErrors=['通分时错误地多乘了一个x'];
 const grade=F.parse(raw,answer);
 assert.equal(grade.score,7.5);
 assert.equal(F.validGrade({...grade,answer}),true);
 assert.deepEqual(grade.criticalErrors,raw.criticalErrors);
});
