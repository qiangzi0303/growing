import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const folder=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
const w={URLSearchParams};
w.window=w;
vm.createContext(w);
for(const name of ['curriculum','handwriting-core','math-feedback','practice-progress','student-catalog-model']){
  vm.runInContext(await readFile(new URL(name+'.js',folder),'utf8'),w);
}
const P=w.GrowingPracticeProgress;
const pass={score:8,feedback:'ok',criticalErrors:[]};
const complete={attempts:[pass],practice10:{version:1,total:10,best:10}};
function marked(term,topics={}){
  const model=w.GrowingStudentCatalog.create({
    params:new URLSearchParams({subject:'math',term}),
    read:key=>key==='growing-math-lessons-v1'?{version:1,topics}:null
  });
  return Array.from(model.units.filter(u=>u.needsReview),u=>u.number);
}

test('monthly review uses the matching curriculum and leaves other subjects separate',()=>{
  assert.deepEqual(marked('upper'),[1,2,3,5]);
  assert.deepEqual(marked('lower'),[9,11]);
  const ids=Object.keys(w.GrowingHandwriting.knowledgeUnits).filter(id=>id.startsWith('math-'))
    .flatMap(id=>Object.keys(w.GrowingHandwriting.knowledgeUnits[id])).filter(id=>P.mathNeedsReview(id));
  assert.deepEqual(ids.sort(),['factor','factor-concept','isosceles','line-model','perp-bisector','pyth-apply','radical-add','radical-multiply','square-root']);
  assert.equal(P.mathNeedsReview('phy-spectrum'),false);
  assert.equal(P.physicsNeedsReview('square-root'),false);
  assert.equal(P.physicsNeedsReview('phy-spectrum'),true);
  assert.equal(P.physicsNeedsReview('phy-spectrum',complete),false);
});

test('requires a valid explanation and matching passed practice',()=>{
  for(const record of [{attempts:[pass]},{...complete,attempts:[]},
    ...[{score:7},{criticalErrors:['error']},{schema:'invalid'}].map(change=>({...complete,attempts:[{...pass,...change}]})),
    {...complete,practiceRound:{version:2,topic:'other'}}]){
    assert.equal(P.mathNeedsReview('square-root',record),true);
  }
  assert.equal(P.mathNeedsReview('square-root',complete),false);
});

test('a unit clears only after its last flagged topic, independently for each record set',()=>{
  const topics={'perp-bisector':complete};
  assert.deepEqual(marked('upper',topics),[1,2,3,5]);
  topics.isosceles=complete;
  const before=JSON.stringify(topics);
  assert.deepEqual(marked('upper',topics),[2,3,5]);
  assert.equal(JSON.stringify(topics),before);
  assert.deepEqual(marked('upper'),[1,2,3,5]);
});
