import test from 'node:test';
import assert from 'node:assert/strict';
import {mediaIdentity} from '../shared/question-media.mjs';

const q = {id:'coordinates-application-1',unitId:'math-8a-04',topic:'coordinates',type:'choice',prompt:'点 A 的横坐标？',options:['1','2'],answer:1,explanation:'横坐标为2。',diagram:'<img src="figure.png">'};
test('draft changes do not orphan media; answer, original diagram and image revision changes do',async()=>{
  const base=await mediaIdentity(q);
  assert.equal((await mediaIdentity({...q,text:'学生填写内容',choice:0,wrongCount:2})).contentHash,base.contentHash);
  assert.equal((await mediaIdentity({...q,diagram:'rendered diagram',mediaQuestion:q})).contentHash,base.contentHash);
  for(const change of [{answer:0},{diagram:'<img src="other.png">'},{mediaRevision:2}]) assert.notEqual((await mediaIdentity({...q,...change})).contentHash,base.contentHash);
});
test('photo resources follow the original and owner, not the outer curriculum slot answer',async()=>{
  const photo={id:'photo-id',text:'原题',answer:'3',revision:2,figureVersion:1,practice:{nodeId:'coordinates'}};
  const outer={...q,sourcePhoto:photo,answer:'',explanation:''};
  await assert.rejects(mediaIdentity(outer),/学生账号/);
  const first=await mediaIdentity(outer,{studentId:'student-a'});
  assert.equal(first.questionId,'photo-id');assert.equal(first.slotId,q.id);assert.equal(first.sourceKey,'photo-id:2:1');
  assert.notEqual((await mediaIdentity({...outer,sourcePhoto:{...photo,figureVersion:2}},{studentId:'student-a'})).contentHash,first.contentHash);
  assert.equal((await mediaIdentity({...outer,choice:3,answer:'display only'},{studentId:'student-a'})).contentHash,first.contentHash);
});
