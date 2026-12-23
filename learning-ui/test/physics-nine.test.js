import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createUnitChat} from '../src/unit-chat.ts';
const require=createRequire(import.meta.url);
const web='../../app/src/main/assets/web/app-design/';
const eight=require(web+'physics-data.js'), all=eight.allVolumes;
const nine=all.chapters.filter(c=>c.term==='nineUpper');
const sync=require('../../platform-web/sync-core.js');
const window={};
for(const file of ['curriculum.js','physics-figures.js'])
 vm.runInNewContext(readFileSync(new URL(web+file,import.meta.url),'utf8'),{window});

test('九上目录与课堂、关系图和手写入口共用稳定编号，八上保留独立数据',()=>{
 const units=window.GrowingCurriculum.physics.terms.nineUpper.units;
 const hand=require(web+'handwriting-core.js');
 const graph=require(web+'diagnosis-engine.js').graph(require(web+'trial-source-adapter.js').apply(all));
 assert.equal(eight.nodes.length,40);
 const lower=all.chapters.filter(c=>c.term==='lower');
 assert.deepEqual(lower.map(c=>c.nodes.length),[7,7,7,10,7]);
 assert.equal(graph.byId.size,40+38+35);
 assert.deepEqual(nine.map(c=>c.nodes.length),[9,8,9,9]);
 assert.equal(nine.flatMap(c=>c.sections).length,21);
 for(const [i,c] of nine.entries()){
  assert.equal(units[i].entry,'physics-course.html?chapter='+c.id);
  assert.deepEqual(Array.from(units[i].outline),c.sections.map(s=>s.replace(/^\S+ /,'')));
  for(const s of c.sections)assert(c.nodes.some(n=>n.section===s),s);
  for(const n of c.nodes){
   assert.equal(hand.nodeUnit(n.id),c.id);
   assert.equal(graph.byId.get(n.id).title,n.title);
   for(const edge of graph.pre.get(n.id))assert(graph.byId.has(edge.from));
  }
 }
});

test('九上每点可独立生成示意图、对照表、例题和复述提示',()=>{
 for(const n of nine.flatMap(c=>c.nodes)){
  const svg=window.GrowingPhysicsFigure(n);
  assert(svg.includes('figure-'+n.id));
  assert.doesNotMatch(svg,/undefined|NaN|Infinity/);
  assert.equal(n.textbook.comparison.rows.length,2);
  assert(n.textbook.comparison.rows.every(r=>r.length===3&&r.every(Boolean)));
  for(const f of ['source','criterion','example','recall','pitfall'])assert(n[f].length>8,n.id+' '+f);
 }
});

test('九上提问按账号、章节保存草稿，重试后接收服务端版本，拒绝不存在的册次',()=>{
 const store=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
 const a=store(),b=store();
 const open=(unit,storage)=>createUnitChat(unit,{storage,active(){}},()=>{});
 for(const c of nine){
  const key='growing-unit-chat-v1:'+c.id+':draft';
  assert(sync.allowed(key));
  const chat=open(c.id,a);
  assert.equal(chat.state.draft.text,'');
  chat.draft(c.title);
  chat.dispose();
  assert.equal(open(c.id,a).state.draft.text,c.title);
  assert.equal(open(c.id,b).state.draft.text,'');
  const local={[key]:a.getItem(key)},base={[key]:{revision:0,value:null}};
  assert.equal(sync.plan(local,{},base)[0].type,'push');
  const remote={[key]:{revision:1,value:local[key]}};
  assert.equal(sync.plan(local,remote,base)[0].type,'same');
 }
 assert(!sync.allowed('growing-unit-chat-v1:physics-9a-15:draft'));
});
