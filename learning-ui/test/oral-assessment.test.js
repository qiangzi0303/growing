import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {courseTopic,startExam,summary,parseTurn,recordTurn,instructions,reviewed,keyboardTask,voiceGuide} from '../src/oral-assessment.js';
const require=createRequire(import.meta.url);
const sync=require('../../platform-web/sync-core.js');
const topic=courseTopic('physics','physics-8a-04',{id:'phy-melting',title:'凝固',review:'液态变为固态'});
function answer(s,kind='good'){
 const label={good:s.log.at(-1).kind==='bad'?'这次答对了！':['答对了！','说得对。','回答正确！','没错！'][s.count%4],bad:'这次没答对。',partial:'还没说全。',unclear:'这句有点含糊。',hint:'给你一个提示。',answer:'我们先看答案。',repeat:'我再问一遍。'}[kind];
 const line=label+'第'+s.count+'个新例子呢？';
 const result=parseTurn(s,line);
 assert.equal(result.kind,kind);
 recordTurn(s,'回答'+s.count,result);
 return s.log.at(-1);
}
test('All registered math and physics volumes have isolated material and accepted sync keys',()=>{
 const keys=new Set();
 for(const subject of ['physics','math']){
  const data=require('../../app/src/main/assets/web/app-design/'+subject+'-data.js');
  for(const c of (data.allVolumes||data).chapters)for(const node of c.nodes){
   const t=courseTopic(subject,c.id,node);
   assert.ok(t.content.length,t.key);assert.ok(sync.allowed(t.key),t.key);
   assert.ok(!keys.has(t.key));keys.add(t.key);
   assert.ok(instructions(t,startExam(t)).includes(t.title));
  }
 }
 assert.ok(keys.size>50);
});
test('English point context excludes other points and exercises, sync can retry the same draft',()=>{
 const node={id:'forms',title:'比较级',points:['别的内容']};
 const make=id=>courseTopic('english','english-8a-01',node,{id,title:'短词',review:'加 er',questions:['隐藏题目']});
 const t=make('regular'),k=t.key;
 assert.notEqual(k,make('other').key);
 const task=keyboardTask(t,startExam(t),'taller');
 assert.match(task,/taller/);assert.match(task,/加 er/);assert.doesNotMatch(task,/别的内容|隐藏题目/);
 assert.ok(sync.allowed(k));assert.ok(!sync.allowed(k+':invalid'));
 const data=JSON.stringify({version:1,sessions:[{...startExam(t),draft:'taller'}]});
 const base={[k]:{value:null,revision:0}};
 const retry=()=>sync.plan({[k]:data},{},base)[0];
 assert.equal(retry().type,'push');assert.equal(retry().value,data);
 assert.equal(sync.plan({[k]:data},{[k]:{value:data,revision:1}},base)[0].type,'same');
 assert.equal(sync.plan({},{[k]:{value:data,revision:1}},{} )[0].type,'pull');
});
test('Feedback precedes followup, ambiguity, omission and repeat are not errors',()=>{
 const s=startExam(topic);
 assert.equal(parseTurn(s,'好，答对了！'),null);
 assert.equal(parseTurn(s,'答对了吗？'),null);
 assert.equal(parseTurn(s,'答对了！'),null);
 for(const type of ['unclear','repeat','partial'])answer(s,type);
 assert.equal(s.rows[0].score,null);assert.equal(s.index,0);
 assert.equal(answer(s).score,90);
 assert.equal(answer(s).label,'说得对。');
 assert.equal(answer(s,'bad').score,0);
 assert.equal(answer(s).label,'这次答对了！');
 assert.equal(s.rows[2].independent,false);
 answer(s);assert.equal(s.index,2);
});
test('A voice-only verdict gets a follow-up without ever accepting ambiguous praise',()=>{
 const s=startExam(topic);
 const turn=parseTurn(s,'答对了。',topic);
 assert.ok(turn.followup.endsWith('？'));assert.ok(voiceGuide(topic,s).includes(turn.followup));
 recordTurn(s,'从液体变成固体',turn);
 assert.equal(s.question,turn.followup);
 assert.equal(parseTurn(s,'答对了！但条件不完整。',topic),null);
 assert.equal(parseTurn(s,'你答对了吗？',topic),null);
 assert.equal(parseTurn(s,'这句有点含糊',topic).kind,'unclear');
});
test('A 97 point first round still requires independent evidence after review',()=>{
 const s=startExam(topic);
 for(let i=0;i<4;i++)answer(s);
 answer(s,'bad');reviewed(topic,s);assert.equal(answer(s).score,70);
 assert.equal(s.index,5);answer(s);assert.equal(s.index,6);answer(s);assert.equal(s.index,4);
 assert.equal(s.rows[4].independent,false);
 answer(s);
 while(s.count<11)answer(s);
 assert.deepEqual(summary(s),{mastered:10,total:100,first:97,passed:true});
 const copy=structuredClone(s);reviewed(topic,s);recordTurn(s,'多余',{});assert.deepEqual(s,copy);
});
test('Last question after disclosure needs two different intervening answers, unchanged by reloading',()=>{
 let s=startExam(topic);for(let i=0;i<9;i++)answer(s);
 answer(s,'hint');answer(s,'answer');reviewed(topic,s);
 assert.equal(answer(s).score,60);
 assert.deepEqual(summary(s),{mastered:9,total:96,first:96,passed:false});
 const previous=s.index;answer(s);s=JSON.parse(JSON.stringify(s));
 assert.notEqual(s.index,previous);assert.notEqual(s.index,9);
 answer(s);assert.equal(s.index,9);answer(s);assert.equal(summary(s).passed,true);
});
test('Reviewing an earlier error keeps pending question and strongest hint',()=>{
 const s=startExam(topic);answer(s,'bad');answer(s);answer(s,'hint');s.draft='未说完';
 const prompt=s.question;reviewed(topic,s,0);assert.equal(s.index,0);assert.equal(s.draft,'');
 answer(s);assert.equal(s.index,1);assert.equal(s.draft,'未说完');assert.equal(s.question,prompt);
 assert.equal(answer(s).score,80);
});
test('All items completed below 95 continue until enough independent evidence',()=>{
 const s=startExam(topic);
 for(let i=0;i<10;i++){answer(s,'partial');answer(s)}
 assert.equal(summary(s).passed,false);assert.equal(summary(s).total,90);
 for(let i=0;i<10&&!summary(s).passed;i++)answer(s);
 assert.ok(summary(s).passed);
});
