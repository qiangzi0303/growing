const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../app/src/main/assets/web/app-design/practice-progress.js');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const grade={score:8,criticalErrors:[],feedback:'达标'};
const pass={attempts:[grade],practice10:{version:1,total:10,best:10}};

test('physics review requires both a valid explanation and passed application for this topic',()=>{
 const needs=r=>P.physicsNeedsReview('phy-focus',r);
 assert.equal(needs(),true);
 assert.equal(needs({attempts:[grade]}),true);
 assert.equal(needs({...pass,attempts:[]}),true);
 for(const change of [{score:7},{score:9.5},{score:10,criticalErrors:['焦距']},{feedback:null}]){
  assert.equal(needs({...pass,attempts:[{...grade,...change}]}),true);
 }
 assert.equal(needs({...pass,practice10:{...pass.practice10,best:9}}),true);
 assert.equal(needs({...pass,practiceRound:{version:2,topic:'phy-lens'}}),true);
 assert.equal(needs(pass),false);
 assert.equal(P.physicsNeedsReview('phy-liquid'),false);
 assert.equal(P.physicsNeedsReview('phy-source'),false);
});

test('catalogue drops a unit marker only after its last listed weak point passes, without changing records',()=>{
 const units={'physics-8a-02':{'phy-spectrum':'色散','phy-mirror':'平面镜','phy-reflection':'反射','phy-rgb':'三原色'}};
 const book={verified:true,units:[{id:'physics-8a-02',entry:'physics-course.html'}]};
 const window={GrowingPracticeProgress:P,GrowingHandwriting:{knowledgeUnits:units},GrowingCurriculum:{physics:{terms:{upper:book}}}};
 runInNewContext(readFileSync(require.resolve('../app/src/main/assets/web/app-design/student-catalog-model.js'),'utf8'),{window,URLSearchParams});
 function marked(topics){
  const saved={version:1,topics},before=JSON.stringify(saved);
  const model=window.GrowingStudentCatalog.create({params:new URLSearchParams('subject=physics'),read:()=>saved});
  assert.equal(JSON.stringify(saved),before);
  assert.equal(model.units[0].masteryError,null);
  return model.units[0].needsReview;
 }
 const partial={'phy-spectrum':pass,'phy-mirror':pass};
 assert.equal(marked(partial),true);
 assert.equal(marked({...partial,'phy-reflection':pass}),false);
 assert.equal(marked({}),true);
});
