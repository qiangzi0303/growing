import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {videoQuestions, submit, verdict, results, solution, grammarScore} from '../src/video-challenge.js';

test('grammar scores show only completed rounds and distinguish zero, 80 and top scores',()=>{
  for(const id of ['u6-tenses','u7-cake','u7-sentences']){
    const correct=videoQuestions[id].map(q=>[q.answer]);
    const misses=videoQuestions[id].map(q=>q.choices?.filter(x=>x!==q.answer)||['no','again','wrong']);
    const score=n=>grammarScore(id,[...misses.slice(0,n),...correct.slice(n)]);
    assert.deepEqual(score(10),{points:0,face:'😞'});
    assert.deepEqual(score(3),{points:70,face:'😞'});
    assert.deepEqual(score(2),{points:80,face:'😊'});
    assert.deepEqual(score(1),{points:90,face:'😊'});
    assert.deepEqual(score(0),{points:100,face:'😏'});
    assert.equal(grammarScore(id,correct.slice(0,9)),null);
    assert.equal(grammarScore(id,[...correct.slice(0,9),misses[9].slice(0,2)]),null);
    assert.equal(grammarScore(id,null),null);
  }
});

const catalog=Object.values(JSON.parse(readFileSync(new URL('../src/english-lesson-videos.json',import.meta.url)))).flat();
for(const [id,questions] of Object.entries(videoQuestions)){
  test(id+' • timing, retry limit, scoring and diagnostics',()=>{
    const lesson=catalog.find(x=>x.id===id);
    assert.equal(questions.length,10);
    assert.equal(questions.filter(q=>q.choices).length,5);
    const round=[];
    for(const [i,q] of questions.entries()){
      assert.ok(q.at>(questions[i-1]?.at||0)&&q.at<lesson.seconds);
      assert.equal(q.stem.split('___').length,2);
      if(q.choices){
        assert.equal(new Set(q.choices).size,4);
        assert.ok(q.choices.includes(q.answer));
        for(const choice of q.choices)assert.ok(choice===q.answer||q.errors[choice]);
      }
      const wrong=q.choices?.filter(a=>a!==q.answer) || ['wrong','again','retry'];
      let tries=[];
      for(const [n,points] of [10,7,4].entries()){
        const answer=submit(q,tries,q.answer);
        assert.equal(verdict(q,answer).points,points);
        if(n===i%3)round.push(answer);
        tries=submit(q,tries,wrong[n]);
        const feedback=verdict(q,tries);
        assert.equal(feedback.done,n===2);
        if(!feedback.done)assert.ok(feedback.error && q.hint);
      }
      assert.equal(submit(q,tries,q.answer),tries);
      assert.equal(verdict(q,tries).points,0);
    }
    const score=results(round,questions);
    assert.ok(score.complete);
    assert.equal(score.first,4);
    assert.equal(score.points,73);
    assert.equal(score.weak.length,6);
  });
}
test('two supported readings of the park sentence',()=>{
  const q=videoQuestions['u6-reading'].find(q=>q.answer==='spent');
  for(const answer of ['spent','stayed']){
    const status=verdict(q,submit(q,[],answer.toUpperCase()+'.'));
    assert.equal(status.points,10);
    assert.equal(solution(q,status.last),answer);
  }
});
