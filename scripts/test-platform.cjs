const {test}=require('node:test'),assert=require('node:assert/strict'),S=require('../platform-web/sync-core.js');
test('English source practice syncs edits and restores on another device without widening keys',()=>{
 const key='growing-english-source-lessons-v1',value=JSON.stringify({version:1,sourcePractice:{'english-8a-07':{scopes:{all:{answers:{q:'but'}}}}}});
 assert.equal(S.allowed(key),true);
 assert.equal(S.plan({[key]:value},{},{[key]:{value:null,revision:0}})[0].type,'push');
 assert.equal(S.plan({},{[key]:{value,revision:1}},{})[0].server.value,value);
 assert.equal(S.plan({[key]:value},{[key]:{value:'{}',revision:2}},{[key]:{value:null,revision:0}})[0].type,'pull');
 for(const invalid of [key+':english-8a-01',key+'-other','growing-english-source-lessons-v2'])assert.equal(S.allowed(invalid),false);
});
test('completed diagnosis evidence adopts cloud updates and preserves deletion revisions',()=>{
  for(const id of ['math-8a-01','math-8b-10','math-8b-11','physics-8a-05']){
    const k='growing-diagnosis-v1:'+id;
    assert.equal(S.allowed(k),true);assert.equal(S.plan({[k]:'{}'},{},{})[0].type,'pull');
    assert.equal(S.plan({}, {[k]:{value:'{}',revision:1}}, {})[0].type,'pull');
    assert.equal(S.plan({[k]:'new'},{[k]:{value:'other',revision:2}},{[k]:{value:'old',revision:1}})[0].type,'pull');
    assert.equal(S.plan({}, {[k]:{value:'{}',revision:1}}, {[k]:{value:'{}',revision:1}})[0].value,null);
  }
  for(const key of ['growing-diagnosis-v1:math-8a-99','growing-diagnosis-v1:physics-8b-01','growing-diagnosis-v1:english-8a-01'])assert.equal(S.allowed(key),false);
});
test('unfinished course diagnoses and English questions resume on a new device',()=>{
  for(const key of ['growing-diagnosis-year8-v1:math-8a-01','growing-diagnosis-physics-v1:physics-8a-02','growing-english-doubts-v1:english-8a-04']){
    assert.equal(S.allowed(key),true);
    const value=JSON.stringify({draft:'unfinished',records:[1,2]});
    assert.equal(S.plan({[key]:value},{},{[key]:{value:null,revision:0}})[0].type,'push');
    assert.equal(S.plan({},{[key]:{value,revision:1}},{})[0].type,'pull');
  }
});
test('untracked old local state cannot override the cloud, including an empty cloud',()=>{
  assert.equal(S.plan({a:'ignored','fraction-minute-v1':'{}'},{},{})[0].type,'pull');
  assert.equal(S.plan({}, {'fraction-minute-v1':{value:'{}',revision:1}}, {})[0].type,'pull');
});
test('concurrent changes and cloud deletions always pull without a conflict action',()=>{
  const k='fraction-minute-v1';assert.equal(S.plan({[k]:'local'},{[k]:{value:'remote',revision:2}},{[k]:{value:'old',revision:1}})[0].type,'pull');
  assert.equal(S.plan({[k]:'local'},{[k]:{value:null,revision:2}}, {})[0].type,'pull');
});
test('Cloud-only changes pull; local-only changes push; deletions retain revisions',()=>{
  const k='wordops_8A_unit3',base={[k]:{value:'old',revision:1}};
  assert.equal(S.plan({[k]:'old'},{[k]:{value:'new',revision:2}},base)[0].type,'pull');
  assert.equal(S.plan({[k]:'new'},{[k]:{value:'old',revision:1}},base)[0].type,'push');
  assert.equal(S.plan({},{[k]:{value:'old',revision:1}},base)[0].type,'push');
  assert.equal(S.plan({[k]:'old'},{[k]:{value:null,revision:2}},base)[0].type,'pull');
});
test('API keys, cloud credentials and arbitrary storage never enter sync',()=>{
  for(const key of ['growing-course-ai-v1','growing-cloud-session-v1','growing-cloud-binding-v1','settings-v1-key','growing-assessment-v1','growing-original-quadrant-v1'])assert.equal(S.allowed(key),false);
  const source=JSON.stringify({topics:{a:{}},connection:{apiKey:'fake-test-only'}}),clean=S.clean('fraction-minute-v1',source);
  assert.equal(JSON.parse(clean).connection,undefined);
  assert.equal(JSON.parse(S.restore('fraction-minute-v1',clean,source)).connection.apiKey,'fake-test-only');
});
