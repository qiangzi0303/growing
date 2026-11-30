import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/',M=require(dir+'math-source-migration.js'),B=require(dir+'math-source-bank.js');
const lesson={version:1,topics:{},sourcePractice:{'math-8a-04':{revision:B.revision}}};
test('cloud tombstones reject stale lesson clients and old originals only in replaced units',()=>{
 assert.match(M.validate(lesson,{version:1,topics:{}}),/旧成绩/);
 assert.match(M.validate(lesson,{...lesson,topics:{coordinates:{draft:'old'}}}),/旧版本/);
 assert.equal(M.validate(lesson,{...lesson,topics:{coordinates:{sourceRevision:B.revision,draft:'new'}}}),null);
 const old={subject:'math',unitId:'math-8a-04'};
 assert.equal(M.obsolete('growing-handwriting-v1:old',JSON.stringify(old),lesson),true);
 assert.equal(M.obsolete('growing-handwriting-v1:new',JSON.stringify({...old,sourceQuestionId:'ms26-19-1-1',bankRevision:B.revision}),lesson),false);
 assert.equal(M.obsolete('growing-handwriting-v1:other',JSON.stringify({...old,unitId:'math-8a-05'}),lesson),false);
 assert.equal(M.obsolete('growing-diagnosis-v1:math-8a-04','{}',lesson),true);
 assert.equal(M.obsolete('growing-diagnosis-v1:math-8b-11','{}',lesson),false,'the other unit is not replaced until its bank is activated');
 assert.equal(M.obsolete('growing-unit-rewards-v1:math-8a-04','{}',lesson),false);
});
