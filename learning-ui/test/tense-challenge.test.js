import test from 'node:test';
import assert from 'node:assert/strict';
import {questions} from '../src/tense-challenge.js';
import {results, submit, verdict} from '../src/video-challenge.js';

test('each checkpoint hides solutions for two errors and closes on the third',()=>{
  for(const q of questions){
    const wrong=q.choices?.filter(a=>a!==q.answer) ?? Object.keys(q.errors);
    let tries=[];
    for(const [i,points] of [10,7,4].entries()){
      const correct=submit(q,tries,'  '+q.answer.toUpperCase()+'. ');
      assert.equal(verdict(q,correct).points,points);
      assert.equal(submit(q,correct,wrong[0]),correct);
      tries=submit(q,tries,wrong[i]);
      const status=verdict(q,tries);
      assert.equal(status.done,i===2);
      assert.equal(status.points,0);
      if(i<2){
        assert.ok(status.error);
        assert.ok(!(status.error+' '+q.hint).includes(q.answer));
      }
    }
    assert.equal(submit(q,tries,q.answer),tries);
  }
});
test('empty input and repeated choices never use an attempt',()=>{
  const q=questions[0], tries=submit(q,[],'hid');
  for(const input of ['hid',' ','..','123','!'])assert.equal(submit(q,tries,input),tries);
});
test('score separates first answers and orders review by points lost',()=>{
  const round=questions.map(q=>[q.answer]);
  assert.equal(results(round,questions).points,100);
  round[1].unshift('take');
  round[3]=['runs','running','is runing'];
  const summary=results(round,questions);
  assert.equal(summary.complete,true);
  assert.equal(summary.points,87);
  assert.equal(summary.first,8);
  assert.deepEqual(summary.weak.map(r=>r.i),[3,1]);
});
