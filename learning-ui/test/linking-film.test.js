import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {quiz,grade} from '../src/linking-quiz.js';
import {reels,reactions} from '../src/linking-script.js';
import {grammarScore} from '../src/video-challenge.js';

const app = '../../app/src/main/assets/web/app-design/';
const id = 'u6-linking';
test('all questions and adaptations have a local English source',()=>{
 const {units}=createRequire(import.meta.url)(app+'jiangnanhui-source-data.js');
 const bank=new Set(Object.entries(units).filter(([key])=>key.startsWith('english')).flatMap(([,unit])=>unit.questions.map(q=>q.sourceId)));
 assert.equal(quiz.length,20);
 for(const q of quiz){
  for(const source of [q.source,...q.related])assert.ok(bank.has(source),source);
  assert.equal(new Set(q.options).size,4);
  assert.ok(q.options[q.answer]&&q.why&&q.kind);
  assert.equal(q.hints.length,2);
 }
});
test('three independent attempts per question, completed scores only',()=>{
 const round=quiz.map(q=>[q.answer]);
 assert.deepEqual(grammarScore(id,round),{points:100,face:'😏'});
 for(const [i,q] of quiz.entries()){
  const wrong=q.options.map((_,j)=>j).filter(j=>j!==q.answer);
  for(const [n,points] of [5,3,1,0].entries()){
   round[i]=[...wrong.slice(0,n),q.answer].slice(0,3);
   assert.deepEqual(grade(round).rows[i],{done:true,points});
  }
  for(const invalid of [[],wrong.slice(0,2),[4],[wrong[0],wrong[0],q.answer],[q.answer,wrong[1]]]){
   round[i]=invalid;
   assert.equal(grammarScore(id,round),null);
  }
  round[i]=wrong;
 }
 assert.deepEqual(grammarScore(id,round),{points:0,face:'😞'});
});
test('every scene, reaction and explanation has a voice track and the runtime matches the catalog',()=>{
 assert.equal(reels.length,quiz.length);
 const duration=(group,i)=>statSync(new URL(app+'english-lesson-videos/linking/'+group+'-'+i+'.mp3',import.meta.url)).size/6000;
 let seconds=0;
 reels.forEach((reel,i)=>{
  reel.forEach((_,j)=>{ seconds+=duration('scene'+i,j)+1.4; });
  for(let j=0;j<3;j++)assert.ok(duration('help'+i,j)>.1);
 });
 for(const [key,lines] of Object.entries(reactions))lines.forEach((_,i)=>assert.ok(duration(key,i)>.1));
 const catalog=JSON.parse(readFileSync(new URL('../src/english-lesson-videos.json',import.meta.url)));
 assert.equal(Math.round(seconds),catalog['english-8a-06'].find(v=>v.id===id).seconds);
});
