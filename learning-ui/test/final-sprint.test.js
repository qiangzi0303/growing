import test from 'node:test';
import assert from 'node:assert/strict';
import {dates,active,agenda,writeSprint,readSprint,nextDay,tasks,matchesPattern,canWorkOnTask,sprintAttempt} from '../src/final-sprint.js';
import {createRequire} from 'node:module';
const sync=createRequire(import.meta.url)('../../platform-web/sync-core.js');
test('preview permits inline answers in every subject but keeps retests scheduled',()=>{
 const preview=dates.indexOf('2026-12-23');
 const exercises=tasks.filter(t=>t.items);
 assert.deepEqual(new Set(exercises.map(t=>t.subject)),new Set([0,1,2]));
 for(const task of exercises){
  assert.ok(canWorkOnTask(task,preview),task.title);
  assert.ok(!canWorkOnTask({...task,retry:true},preview));
  assert.ok(canWorkOnTask({...task,retry:true},task.day));
 }
 assert.ok(!canWorkOnTask(tasks.find(t=>t.exam),preview));
});
test('Unit 7 page 113 opens the two reading sections directly, including on retry',()=>{
 const groups=tasks.filter(t=>t.day===2&&t.subject===2);
 assert.deepEqual(groups.map(t=>t.id),['2-2-0','4-2-0']);
 assert.ok(groups.every(t=>t.reading&&!('match' in t)&&!t.href));
 const [first,second]=groups;
 assert.deepEqual(first.items.map(item=>item[0][0]),[...'12345']);
 assert.deepEqual(second.items.map(item=>item[0][0]),[...'6789234']);
 assert.match(second.reading[second.selfCheckFrom].paragraphs[1],/consumer/);
 const retry=agenda({[second.id]:{done:true,weak:true,due:4}},4).find(t=>t.retry);
 assert.equal(retry.reading,second.reading);
});
test('Unit 7 page 112 opens the correct three sentence patterns per day',()=>{
 const groups=tasks.filter(t=>t.patternGroup);
 assert.deepEqual(groups.map(t=>t.id),['0-2-1','1-2-0']);
 assert.ok(groups.every(t=>!t.match&&!t.href&&t.items.length===3));
 const items=groups.flatMap(t=>t.items);
 assert.deepEqual(items.map(item=>item[0][0]),['1','2','3','4','5','6']);
 assert.deepEqual(items.map(item=>item[1]),['SVOO','SV','SVO','SVOC','SVP','SVOO']);
 assert.ok(matchesPattern('s + v＋o + o','SVOO'));
 assert.ok(!matchesPattern('SVOC','SVOO'));
 assert.ok(!matchesPattern('S++V','SV'));
});
test('motion tasks display the original question by number, including on retry',()=>{
 const motion=tasks.filter(t=>t.match==='匀速直线运动');
 assert.equal(new Set(motion.map(t=>t.question.stem)).size,7);
 const [third,fourth]=motion;
 assert.match(third.question.stem,/300 m.*10 s/);
 assert.match(fourth.question.stem,/2∶3.*时间之比/);
 assert.equal(third.question.options[2],'2.5 m/s');
 assert.equal(fourth.question.options[3],'4∶3');
 assert.deepEqual([third.items[0][1],fourth.items[0][1]],['C','D']);
 const rows=agenda({[fourth.id]:{done:true,weak:true,due:1}},1);
 assert.equal(rows.find(t=>t.retry).question,fourth.question);
});
test('physics titles address a lesson independently of the original paper',()=>{
 const papers=tasks.filter(t=>t.subject===1&&t.match);
 assert.deepEqual(papers.map(t=>t.number),[3,4,6,8,9,11,12,6,5]);
 for(const t of papers){
  const url=new URL(t.href,'https://example.org/');
  assert.equal(url.pathname,'/physics-course.html');
  assert.equal(url.searchParams.get('chapter'),'physics-8a-05');
  assert.equal(url.searchParams.get('node'),{'匀速直线运动':'phy-uniform','测量':'phy-error','速度':'phy-speed'}[t.match]);
 }
 assert.deepEqual(tasks.filter(t=>t.title.startsWith('口述读图')).map(t=>t.href),[papers[0].href+'&recall=1&focus=graph-steps']);
});
test('topic days combine lessons, original questions and variants without changing record keys',()=>{
 assert.equal(tasks.filter(t=>!t.practiceSet).length,129);
 assert.ok(tasks.every(t=>t.id&&t.title));
 const onDay=(day,ids)=>assert.deepEqual(ids.map(id=>tasks.find(t=>t.id===id)?.day),ids.map(()=>day));
 onDay(0,['0-1-0','0-1-1','1-1-0','1-1-1','2-1-0','2-1-1','2-1-2','5-1-0','11-1-0','12-1-0']);
 onDay(1,['0-2-0','0-2-1','1-2-0','1-2-1','9-2-0','12-2-0']);
 onDay(2,['2-2-0','4-2-0']);
 onDay(4,['2-0-3','4-0-0','12-0-0']);
 onDay(5,['5-0-0','6-0-1','13-0-0']);
 const rows=agenda({'1-1-0':{done:true},'1-1-1':{defer:4},'0-2-1':{done:true,weak:true,due:1}},1);
 assert.ok(rows.some(t=>t.day===0&&t.number===6&&t.done));
 assert.equal(rows.find(t=>t.id==='1-1-1').day,4);
 assert.equal(rows.find(t=>t.retry).day,2);
});
test('the old second recall entry remains readable and can be undone',()=>{
 const store={value:JSON.stringify({version:1,topics:{},finalSprint202612:{'1-1-2':{done:true}}}),getItem(){return this.value},setItem(k,v){this.value=v}};
 assert.equal(readSprint(store)['0-1-2'].done,true);
 writeSprint(store,'0-1-2',null);
 assert.equal(readSprint(store)['0-1-2'],undefined);
});
test('calendar boundaries and three separate final papers',()=>{
 assert.equal(dates.length,27);
 assert.equal(dates.at(-1),'2027-01-19');
 assert.ok(active('2026-12-23')&&active('2027-01-19')&&!active('2027-01-20'));
 assert.equal(tasks.filter(t=>t.day===0&&!t.practiceSet).length,16);
 assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length);
 assert.deepEqual(tasks.filter(t=>t.day>=21&&t.exam).map(t=>dates[t.day]),['2027-01-16','2027-01-18','2027-01-19']);
 for(const [i,date] of dates.entries()){
  assert.deepEqual([...new Set(tasks.filter(t=>t.day===i).map(t=>t.subject))],[0,1,2],date);
  assert.equal(nextDay(i),i===26?null:i+1);
 }
 assert.ok(tasks.every(t=>dates[t.day]));
 assert.deepEqual(tasks.filter(t=>t.day===4&&t.match).map(t=>t.number),[9,14,17,18,19,20,21]);
 assert.ok(tasks.filter(t=>t.match).every(t=>t.items?.length||t.question?.stem));
 const legacy=agenda({'0-0-0':{defer:29},'0-0-1':{done:true,weak:true,due:28}},26);
 assert.equal(legacy.find(t=>t.id==='0-0-0').day,26);
 assert.equal(legacy.find(t=>t.retry).day,26);
 assert.equal(nextDay(29),null);
});
test('all 27 dates have ten or more answerable items per subject without counting links or retries',()=>{
 for(const [day,date] of dates.entries()){
  for(const subject of [0,1,2]){
   const items=tasks.filter(t=>t.day===day&&t.subject===subject).flatMap(t=>t.items||[]);
   assert.ok(items.length>=10,date+' subject '+subject);
   if(date==='2027-01-01')assert.equal(items.length,10);
  }
 }
});
test('supplemental sets have unique prompts and grade every choice and fill',()=>{
 const prompts=new Set();
 for(const t of tasks.filter(t=>t.practiceSet)){
  const attempt=sprintAttempt(t,t.items.map(item=>item[1]),dates[t.day]);
  for(const row of attempt.rows){
   assert.ok(row.prompt&&row.reason&&row.expected&&row.correct,t.id);
   assert.ok(!prompts.has(row.prompt),row.prompt);
   prompts.add(row.prompt);
   if(row.options){
    assert.equal(new Set(row.options).size,4);
    assert.match(row.expected,/^[A-D]$/);
   }
  }
  assert.ok(sprintAttempt(t,[],dates[t.day]).rows.every(row=>!row.correct));
 }
});
test('old single answers remain separate from the new sets and their retries',()=>{
 const old={'warmup-8-0':{done:true,history:[{rows:[{answer:'4'}]}]}};
 const added=agenda(old,8).filter(t=>t.day===8&&t.subject===0&&t.practiceSet);
 assert.equal(added.length,2);
 assert.ok(added.every(t=>!t.done));
 const t=added[0],attempt=sprintAttempt(t,['A'],dates[8]);
 const store={value:JSON.stringify({version:1,topics:{},finalSprint202612:old}),getItem(){return this.value},setItem(k,v){this.value=v}};
 writeSprint(store,t.id,{done:true,weak:true,due:9,history:[attempt]});
 const records=readSprint(store);
 assert.deepEqual(records['warmup-8-0'],old['warmup-8-0']);
 assert.deepEqual(records[t.id].history[0].rows[0].options,t.items[0][3]);
 assert.deepEqual(agenda(records,9).filter(r=>r.retry).map(r=>r.id),[t.id]);
});
test('retry runs on consecutive days, preserves original and stops after passing',()=>{
 const r={'0-1-0':{done:true,due:1,weak:true,errors:2}};
 const rows=agenda(r,3).filter(t=>t.id==='0-1-0');
 assert.equal(rows.length,2);
 assert.equal(rows[1].day,3);
 assert.match(rows[1].title,/口述/);
 r['0-1-0'].pass=true;
 assert.equal(agenda(r,4).filter(t=>t.retry).length,0);
});
test('history retains exact input and grading across retries and transport',()=>{
 const task=tasks.find(t=>t.id==='0-2-1');
 const first=sprintAttempt(task,['S+V+O+O','SVO','svo'],dates[1]);
 const retry=sprintAttempt({...task,retry:true},['SVOO','SV','SVO'],dates[4]);
 const store={value:null,getItem(){return this.value},setItem(k,v){this.value=v}};
 writeSprint(store,task.id,{done:true,history:[first,retry]});
 const key='growing-math-lessons-v1';
 store.value=sync.restore(key,sync.clean(key,store.value),store.value);
 const history=readSprint(store)[task.id].history;
 assert.deepEqual(history[0].rows.map(r=>r.correct),[true,false,true]);
 assert.equal(history[0].rows[0].answer,'S+V+O+O');
 assert.equal(history[0].rows[1].expected,'SV');
 assert.ok(history[1].retry&&history[1].rows.every(r=>r.correct));
 const reading=tasks.find(t=>t.id==='4-2-0');
 assert.equal(sprintAttempt(reading,[],dates[2]).rows[4].correct,null);
});
test('course storage preserves other fields, accounts, drafts and transport round trip',()=>{
 const old={version:1,topics:{example:{score:9}},monthlyPlan202612:{records:{}}};
 const store=()=>({value:JSON.stringify(old),getItem(){return this.value},setItem(k,v){this.value=v}});
 const a=store(),b=store(),key='growing-math-lessons-v1';
 writeSprint(a,'5-2-0',{draft:['wolf']});
 writeSprint(a,'0-0-0',{done:true});
 assert.deepEqual(readSprint(b),{});
 a.value=sync.restore(key,sync.clean(key,a.value),a.value);
 assert.deepEqual(readSprint(a)['5-2-0'].draft,['wolf']);
 assert.deepEqual(JSON.parse(a.value).topics,old.topics);
 assert.deepEqual(JSON.parse(a.value).monthlyPlan202612,old.monthlyPlan202612);
 a.value='broken';
 assert.throws(()=>writeSprint(a,'x',{}));
 assert.equal(a.value,'broken');
});
