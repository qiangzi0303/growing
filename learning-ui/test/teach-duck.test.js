import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {lessons} from '../src/duck-lessons.js';
import {finish,currentStep,checkDrawing,duckNotebook,duckTask,parseReply,duckMessages,firstProbe,recordAnswer,newLesson} from '../src/teach-duck.js';

const chapter=createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/math-data.js').chapters.find(c=>c.id==='math-8a-05');
const points=([x,y,s,t])=>[{x,y},{x:s,y:t}];
const examples={
  'function-variable':[[0,2,1,2],[0,2,1,3]],
  'linear-function':[[0,-1,1,1],[0,0,1,2],[0,1,1,1]],
  'line-graph':[[0,-1,2,3],[0,-1,2,2]],
  'line-monotone':[[-1,2,2,-1],[-1,0,1,2],[0,0,1,-1],[-1,-1,0,-2]],
  'line-coefficients':[[0,1,1,3],[0,1,-1,-1]],
  'line-model':[[0,1,3,4],[0,1,1,2]],
  'line-system':[[0,1,1,2],[0,3,1,2]]
};
test('the seven lessons match the linear function curriculum',()=>{
  assert.deepEqual(Object.keys(lessons),chapter.nodes.map(n=>n.id));
  for(const lesson of Object.values(lessons)){
    assert.ok(lesson.goal);
    assert.equal(lesson.steps.filter(s=>s.independent).length,1);
    assert.ok(lesson.steps.at(-1).independent);
    assert.equal(lesson.steps.filter(s=>s.drawing).length,1);
    for(const s of lesson.steps){
      assert.equal(s.question.match(/？/g)?.length,1);
      assert.ok(s.hints.every(h=>h.length<40&&h!==s.reference));
    }
  }
});
for(const [id,[good,...bad]] of Object.entries(examples))test(id+' construction checks both point orders and invalid lines',()=>{
  for(const input of [good,...bad,[1,2,1,3],[1,2,1,2]]){
    const pair=points(input);
    for(const order of [pair,[...pair].reverse()])assert.equal(!checkDrawing(id,order),input===good);
  }
  assert.ok(checkDrawing(id,[]));
});
test('one question or a short hint per response, independent recall required for every lesson',()=>{
  for(const node of chapter.nodes){
    const id=node.id,s=newLesson(),steps=lessons[id].steps;
    for(const [i,step] of steps.entries()){
      assert.equal(currentStep(id,s),step);
      assert.equal(duckMessages(id,s).at(-1).reply||duckMessages(id,s).at(-1).question,step.question);
      for(const text of ['我不会','还是不懂','直接告诉我答案']){
        s.draft=text;
        const hint=firstProbe(id,s);
        assert.ok(step.hints.includes(hint));assert.notEqual(s.hint,hint);
        recordAnswer(id,s,{understood:false},hint);
        assert.equal(s.turns.length,i);assert.equal(s.draft,'');
        assert.equal(duckMessages(id,s).at(-1).reply,hint);
      }
      s.draft='还差一点';
      recordAnswer(id,s,parseReply('{"understood":false,"hint":1,"reply":"我完全学会了，答案是……"}'));
      assert.ok(step.hints.includes(s.hint));
      assert.equal(s.turns.length,i);
      s.draft=step.reference;
      const payload=JSON.parse(duckTask(node,s).split('\n').at(-1));
      assert.equal(payload.question,step.question);
      if(step.independent){assert.deepEqual(payload.earlier,[]);assert.deepEqual(payload.exchanges,[]);}
      assert.ok(!duckMessages(id,s).some(t=>t.reply===finish));
      recordAnswer(id,s,{understood:true});
    }
    assert.equal(currentStep(id,s),undefined);
    assert.equal(duckMessages(id,s).at(-1).reply,finish);
    assert.equal(duckMessages(id,s).at(-1).question,undefined);
  }
});
test('context and corrected diagrams survive reload and become one note',()=>{
  const f=fixture(),book=f.book(),row=book.load(),s=row.session,id='line-model',node=chapter.nodes.find(n=>n.id===id);
  while(!currentStep(id,s).drawing){s.draft=currentStep(id,s).reference;recordAnswer(id,s,{understood:true});}
  s.points=points([0,1,3,3]);s.draft='这样画';recordAnswer(id,s,{understood:false},checkDrawing(id,s.points));
  book.save(row);
  const restored=book.load(),current=restored.session;
  current.points=points([0,1,3,4]);current.draft='租满时是四元。';
  const task=JSON.parse(duckTask(node,current).split('\n').at(-1));
  assert.equal(task.exchanges[0].text,'这样画');assert.deepEqual(task.drawing,current.points);
  recordAnswer(id,current,{understood:true});
  while(currentStep(id,current)){current.draft=currentStep(id,current).reference;recordAnswer(id,current,{understood:true});}
  restored.notes.push({...current,at:10});book.save(restored);
  const withPoints=duckMessages(id,book.notes()[0]).filter(m=>m.points?.length);
  assert.equal(withPoints[0].points[1].y,3);assert.equal(withPoints[1].points[1].y,4);
});
test('legacy drafts and self-checks are retained without skipping any new question',()=>{
  const f=fixture(),book=f.book(),turn={text:'原话',reply:'旧答复',followUp:'为什么？',self:true};
  const old={turns:[turn],draft:'未发出的草稿',points:[{x:1,y:1}],hint:''};
  f.set({version:1,topics:{},teachDuck:{'line-model':{session:old,notes:[{...old,at:5,turns:[turn,turn,turn]}]}}});
  const row=book.load();assert.deepEqual(row.session,newLesson());book.save(row);
  const notes=book.notes();assert.equal(notes.length,2);assert.equal(notes[1].draft,old.draft);
  assert.deepEqual(notes[1].points,old.points);
  assert.equal(duckMessages('line-model',notes[0])[1].reply,'为什么？');
  assert.equal(duckMessages('line-model',notes[0])[2].text,'原话');
  assert.equal(book.load().notes.length,2);
});
test('untrusted model text never enters the chat',()=>{
  for(const raw of ['invalid','{}','{"understood":"false","hint":0}','{"understood":true,"hint":99}'])assert.throws(()=>parseReply(raw));
  assert.deepEqual(parseReply('{"understood":true,"hint":0,"reply":"提前揭晓答案"}'),{understood:true,hint:0});
  assert.equal(firstProbe('line-monotone',{...newLesson(),draft:'不会改变方向，因为每个点平移相同的距离'}),'');
});
function fixture(){
  let value=null,active=true,blocked=false;
  const storage={getItem:()=>value,setItem:(key,v)=>{assert.equal(key,'growing-math-lessons-v1');if(!blocked)value=v;}};
  return {book:(nodeId='line-model')=>duckNotebook({subject:'math',unitId:chapter.id,nodeId,storage,active:()=>active}),
    set:data=>{value=JSON.stringify(data);},get:()=>JSON.parse(value),lock:v=>{blocked=v;},exit:()=>{active=false;}};
}
test('notebook merges into latest record without changing progress, rewards or other notes',()=>{
  const f=fixture(),book=f.book(),row=book.load(),other=f.book('line-graph'),another=other.load();
  const old={version:1,topics:{'line-model':{draft:'复述',attempts:[{score:9}]}},monthlyPlan202612:{minutes:25},tools:{events:[]}};
  f.set(old);row.session.draft='总价里有固定费';book.save(row);
  another.session.draft='两点确定直线';other.save(another);
  assert.deepEqual(book.load(),row);
  const {teachDuck,...after}=f.get();assert.deepEqual(after,old);
  assert.equal(teachDuck['line-graph'].session.draft,another.session.draft);
  f.exit();assert.throws(()=>book.save(row));assert.throws(()=>book.notes());
});
test('unreadable, failed and conflicting writes never replace an existing record',()=>{
  const f=fixture(),book=f.book(),second=f.book(),row=book.load(),stale=second.load();
  f.lock(true);assert.throws(()=>book.save(row));f.lock(false);
  row.session.draft='原话';book.save(row);assert.throws(()=>second.save(stale));
  assert.equal(book.load().session.draft,'原话');
  const broken={version:1,topics:{},teachDuck:{'line-model':{notes:[{}]}}};
  f.set(broken);assert.throws(()=>book.load());assert.deepEqual(f.get(),broken);
});
