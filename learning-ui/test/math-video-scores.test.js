import test from 'node:test';
import assert from 'node:assert/strict';
import {videoScores} from '../src/math-video-scores.js';

const video={id:'review-example-19',mediaId:'old-file'};
function storage(t){
 const data=new Map();
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>data.get(key)??null,
  setItem:(key,value)=>data.set(key,value)
 }});
 t.after(()=>{
  if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);
  else delete globalThis.localStorage;
 });
 return data;
}

test('keeps the previous score and separate equal rounds across media updates',t=>{
 storage(t).set('math-example-score-v1:a:old-file','67');
 assert.deepEqual(videoScores('a',video),[{points:67,at:null}]);
 for(const points of [70,70,100])videoScores('a',video,points);
 const rows=videoScores('a',{...video,mediaId:'new-file'});
 assert.deepEqual(rows.map(r=>r.points),[100,70,70,67]);
 assert.ok(rows.slice(0,3).every(r=>r.at>0));
 assert.deepEqual(videoScores('b',video),[]);
 assert.deepEqual(videoScores('a',{id:'other',mediaId:'other-file'}),[]);
});

test('retries failed writes in order without counting reads or invalid scores',t=>{
 storage(t);
 t.mock.method(console,'warn',()=>{});
 const write=localStorage.setItem;
 localStorage.setItem=()=>{throw Error('Storage unavailable');};
 videoScores('a',video,0);
 videoScores('a',video,95);
 localStorage.setItem=write;
 for(const points of [undefined,null,-1,101,'65',2.5]){
  assert.deepEqual(videoScores('a',video,points).map(r=>r.points),[95,0]);
 }
});
