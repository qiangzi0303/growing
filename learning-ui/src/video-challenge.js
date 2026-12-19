import { questions as tenses } from './tense-challenge.js';
import { grade, quiz } from './linking-quiz.js';
import { reading } from './reading-challenge.js';
import { cake } from './cake-challenge.js';
import { sentences } from './sentence-challenge.js';

export const videoQuestions = {
  'u6-tenses':tenses, 'u6-reading':reading, 'u7-cake':cake, 'u7-sentences':sentences
};

export function solution(q, last) {
  if (q.also?.includes(last)) return last;
  return q.display || q.answer;
}

export const normalize = value => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!。！]+$/, '').trim();

function explain(q, value) {
  if (Object.hasOwn(q.errors,value)) return q.errors[value];
  if (q.passage || q.fallback) return q.fallback || '请对照材料，检查你填的是题目要求的那部分，并核对拼写。';
  const expected = q.answer.split(' ');
  const typed = value.split(' ');
  if (typed.length > expected.length) return '空格里多写了词。只填括号中动词的适当形式。';
  if (expected.length === 1) return '请核对括号里的动词，尤其是不规则过去式的拼写。';
  if (typed[0] === expected[0]) return typed.length === 1
    ? '现在只有助动词，还需要表示动作的动词。'
    : '助动词选对了，再检查后面动词的形式和拼写。';
  if (typed.length === 1) return '只填一个词还不完整。想想这里需要哪种助动词。';
  if (typed[1] === expected[1]) return '动作部分对了。根据时间和主语检查前面的助动词。';
  return '先检查助动词表示的时间，再检查后面动词的形式。';
}

export function verdict(q, attempts = []) {
  const last = attempts.at(-1);
  const correct = last === q.answer || !!q.also?.includes(last);
  const done = correct || attempts.length >= 3;
  const points = correct ? [10,7,4][attempts.length-1] : 0;
  const error = last && !done ? explain(q,last) : '';
  return {done, correct, points, error, last};
}

export function submit(q, attempts, value) {
  if (verdict(q,attempts).done) return attempts;
  const normalized = normalize(value);
  const answer = q.choices ? q.choices.find(choice=>normalize(choice)===normalized) : normalized;
  if (!answer || (q.choices ? attempts.includes(answer) : !/^[a-z]+(?: [a-z]+)*$/.test(answer))) return attempts;
  return [...attempts, answer];
}

export function results(round, questions) {
  const rows = questions.map((q,i)=>({q,i,...verdict(q,round[i])}));
  return {
    complete:rows.every(r=>r.done),
    points:rows.reduce((total,r)=>total+r.points,0),
    first:rows.filter(r=>r.points===10).length,
    weak:rows.filter(r=>r.done && r.points<10).sort((a,b)=>a.points-b.points)
  };
}

export function grammarScore(video, round) {
  if (video === 'missing-ten') {
    if (!Array.isArray(round) || round.length !== 20 || !round.every(a => [0,1,3,5].includes(a?.points))) return null;
    return scoreFace(round.reduce((total,a) => total+a.points,0));
  }
  if (video === 'u6-linking') {
    const { complete, points } = grade(round);
    return complete && Array.isArray(round) && round.length === quiz.length ? scoreFace(points) : null;
  }
  const questions = videoQuestions[video];
  if (!questions || !Array.isArray(round) || round.length !== questions.length) return null;
  if (!questions.every((_, i) => Array.isArray(round[i]) && round[i].length <= 3 &&
    round[i].every(answer => typeof answer === 'string'))) return null;
  const {complete, points} = results(round, questions);
  if (!complete) return null;
  return scoreFace(points);
}

function scoreFace(points) {
  return {points, face: points < 80 ? '😞' : points > 95 ? '😏' : '😊'};
}
