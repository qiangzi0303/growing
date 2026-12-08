import {mediaIdentity} from '../../shared/question-media.mjs';
import {physicsHash} from '../../shared/physics-media.mjs';
import math from './math-question-media-catalog.json' with {type:'json'};
import physicsQuestions from './physics-question-media-catalog.json' with {type:'json'};
import physicsLessons from './physics-media-catalog.json' with {type:'json'};

// Public availability only: no student state, media URLs or playback authorization.
const catalog=new Map();
const key=(unit,id)=>JSON.stringify([unit,id]);
for(const entry of [...math,...Object.values(physicsQuestions),...Object.values(physicsLessons)]){
 const id=key(entry.unitId,entry.questionId),rows=catalog.get(id)||[];
 rows.push(entry);catalog.set(id,rows);
}
export async function questionMediaAvailability(question,{unitId}={}){
 const q=question.mediaQuestion||question;
 if(question.sourcePhoto||q.sourcePhoto||q.studentId)return [];
 const rows=catalog.get(key(unitId,q.id))||[];
 if(!rows.length)return [];
 const hash=unitId.startsWith('physics-')?await physicsHash(q):(await mediaIdentity(q,{unitId})).contentHash;
 return [...new Set(rows.filter(r=>r.contentHash===hash).map(r=>r.mode||'video'))];
}
