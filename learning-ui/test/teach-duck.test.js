import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {challenges,checkDrawing,duckNotebook,duckTask,parseReply,duckMessages,firstProbe,recordAnswer,newLesson} from '../src/teach-duck.js';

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
  assert.deepEqual(Object.keys(challenges),chapter.nodes.map(n=>n.id));
  for(const c of Object.values(challenges)){assert.equal(c.questions.length,3);assert.equal(c.keys.length,3);}
});
for(const [id,[good,...bad]] of Object.entries(examples))test(id+' construction checks both point orders and invalid lines',()=>{
  for(const input of [good,...bad,[1,2,1,3],[1,2,1,2]]){
    const pair=points(input);
    for(const order of [pair,[...pair].reverse()])assert.equal(!checkDrawing(id,order),input===good);
  }
  assert.ok(checkDrawing(id,[]));
});
test('the duck asks first, short answers trigger a focused question without credit',()=>{
  for(const id of Object.keys(challenges)){
    const s=newLesson();
    assert.deepEqual(duckMessages(id,s),[{reply:challenges[id].questions[0]}]);
    s.draft='不一定。';
    const why=firstProbe(id,s);
    assert.match(why,/？$/);
    recordAnswer(s,why,false);
    assert.equal(s.draft,'');assert.equal(s.turns.length,0);
    assert.equal(firstProbe(id,{...s,draft:'不一定。'}),'');
    assert.equal(duckMessages(id,s)[1].text,'不一定。');
  }
});
test('follow-ups, corrected explanations and diagrams survive a reload and become one note',()=>{
  const f=fixture(),book=f.book(),row=book.load(),s=row.session;
  s.draft='漏了一元';recordAnswer(s,'为什么？',false);
  s.draft='因为是固定费';recordAnswer(s,'我只付一次吗？',false);
  book.save(row);
  const restored=book.load(),current=restored.session;
  current.draft='是的，只收一次，所以总价是 x + 1。';
  const task=JSON.parse(duckTask(chapter.nodes.find(n=>n.id==='line-model'),current).split('\n').at(-1));
  assert.equal(task.exchanges[0].text,'漏了一元');assert.equal(task.exchanges[1].reply,'我只付一次吗？');
  recordAnswer(current,'我懂了！',true);
  current.points=points([0,1,3,3]);current.draft='这样画。';recordAnswer(current,'终点算对了吗？',false);
  current.points=points([0,1,3,4]);current.draft='3 小时是 4 元。';recordAnswer(current,'我看懂图了。',true);
  current.draft='租一小时同价，两小时第一家便宜。';recordAnswer(current,'我会选了！',true);
  restored.notes.push({...current,at:10});book.save(restored);
  const messages=duckMessages('line-model',book.notes()[0]);
  assert.equal(messages.length,7);assert.equal(messages[3].question,challenges['line-model'].questions[1]);
  assert.equal(messages[4].points[1].y,3);assert.equal(messages[5].points[1].y,4);
  assert.equal(messages.at(-1).question,undefined);
});
test('legacy notes keep their follow-up and original student answer',()=>{
  const messages=duckMessages('line-graph',{...newLesson(),turns:[{text:'两点确定直线',reply:'懂了',followUp:'一个点行吗？',self:false}]});
  assert.equal(messages[1].reply,'一个点行吗？');assert.equal(messages[2].text,'两点确定直线');
});
test('feedback uses the current challenge, previous explanation and exact coordinates',()=>{
  const node=chapter.nodes.at(-1);
  const session={turns:[{text:'两个方程都要满足'}],points:points([0,1,1,2]),draft:'交点是(1,2)',hint:'怎么检验？'};
  const payload=JSON.parse(duckTask(node,session).split('\n').at(-1));
  assert.deepEqual(payload.drawing,session.points);assert.deepEqual(payload.previous,session.turns);
  assert.equal(payload.question,challenges[node.id].questions[1]);assert.equal(payload.lastHint,session.hint);
  for(const raw of ['invalid','{}','{"understood":"false","reply":"好"}','{"understood":true,"reply":" "}'])assert.throws(()=>parseReply(raw));
  assert.equal(parseReply('{"understood":false,"reply":"为什么？"}').understood,false);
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
