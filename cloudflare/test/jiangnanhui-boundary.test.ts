import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateTrialDocument,trialManifest} from '../src/trial-question-boundary';
import sources from '../../app/src/main/assets/web/app-design/jiangnanhui-source-manifest.js';
const key='growing-handwriting-v1:12345678-1234-1234-1234-123456789abc';
test('additive reviewed originals cross the old trial boundary without resetting its records',()=>{
 for(const q of sources.questions.filter((q:any)=>q.type==='solution'&&['english-8a-01','physics-8a-01','math-8a-05'].includes(q.unit))){
  const value={subject:q.subject,unitId:q.unit,sourceQuestionId:q.id,bankRevision:q.revision};
  assert.doesNotThrow(()=>validateTrialDocument(key,JSON.stringify(value),trialManifest));
  assert.throws(()=>validateTrialDocument(key,JSON.stringify({...value,bankRevision:'wrong'}),trialManifest));
 }
});
