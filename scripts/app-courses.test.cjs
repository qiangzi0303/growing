// Test the generated APK assets, including the scripts excluded from hot updates.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../app/build/generated',process.env.LOCAL_COURSE_MEDIA==='1'?'localCourseAssets':'canonicalAssets');
const web=path.join(root,'web/app-design');
const sync=require(path.join(root,'web/cloud/sync-core.js'));
const events=require(path.join(root,'web/cloud/learning-events.js'));
const scope=vm.createContext({document:{documentElement:{dataset:{}}}});
scope.window=scope;
for(const name of ['curriculum','english-vocabulary','english-lessons','english-unit3-data',
  'thermal-source-bank','trial-source-bank','trial-source-adapter','knowledge-data','math-builder',
  'math-upper','math-lower','math-data','physics-builder','physics-sound','physics-light','physics-lenses',
  'physics-thermal','physics-motion','physics-lower','physics-nine','physics-data','diagnosis-engine']){
  vm.runInContext(fs.readFileSync(path.join(web,name+'.js'),'utf8'),scope,{filename:name+'.js'});
}
const terms=['sevenUpper','sevenLower','upper','lower','nineUpper','nineLower'];
test('math and physics graphs support variable banks and enforce actual choice bounds',()=>{
  const engine=scope.GrowingDiagnosis;
  const math=engine.graph(scope.GrowingMath);
  assert.equal(math.data.chapters.length,31);
  const physics=engine.graph(scope.GrowingPhysics);
  assert.equal(physics.data.chapters.length,18);
  const question=physics.data.questions.find(q=>q.options.length===3);
  assert.ok(question);
  const state=engine.createAssessment(physics,[question.topic]);
  const next=engine.inspect(physics,state).next.question;
  assert.equal(next.options.length,3);
  assert.throws(()=>engine.answer(physics,state,next.id,3),/作答记录/);
  assert.equal(engine.answer(physics,state,next.id,next.answer).answers.length,1);
});
for(const [subject,counts] of Object.entries({math:[6,6,5,6,4,4],english:[8,8,8,8,8,4],physics:[5,5,4,4]})){
  test(subject+' books, classroom links and student records',()=>{
    const books=scope.GrowingCurriculum[subject].terms;
    assert.deepEqual(Object.keys(books),terms.slice(-counts.length));
    const ids=new Set();
    Object.entries(books).forEach(([term,book],i)=>{
      assert.ok(book.verified);
      assert.equal(book.units.length,counts[i]);
      for(const unit of book.units){
        const {id}=unit;
        assert.ok(!ids.has(id),id);
        ids.add(id);
        const url=new URL(unit.entry,'https://appassets.androidplatform.net/');
        assert.equal(url.pathname,'/'+subject+'-course.html');
        assert.equal(url.searchParams.get(subject==='english'?'unit':'chapter'),id);
        assert.ok(sync.allowed('growing-unit-rewards-v1:'+id),id);
        assert.ok(sync.allowed('growing-unit-chat-v1:'+id+':draft'),id);
        assert.ok(sync.allowed('growing-oral-v1:'+id+':lesson'),id);
        const key='growing-'+subject+'-daily-v1:'+id+(subject==='english'?'':':lesson');
        assert.equal(events.dailyContext(key)?.unitId,id);
        if(subject==='english'){
          const index=term==='upper'?unit.number:id;
          assert.ok(scope.GrowingEnglishVocabulary[index]?.length,id);
          assert.ok(scope.GrowingEnglishLessons[index]?.length,id);
          assert.ok(sync.allowed('growing-english-course-v1:'+id));
          assert.ok(sync.allowed('growing-english-sentences-v1:'+id));
        }else{
          assert.ok(sync.allowed('growing-diagnosis-v1:'+id),id);
        }
      }
    });
  });
}
test('unavailable units and mismatched subjects cannot create daily records',()=>{
  for(const id of ['physics-7a-01','english-9b-05','math-7b-01','physics-9b-19']){
    assert.equal(sync.allowed('growing-unit-rewards-v1:'+id),false);
  }
  assert.equal(events.dailyContext('growing-math-daily-v1:physics-9b-15:lesson'),null);
});
test('lesson links resolve only to bundled media',()=>{
  let math=0,physics=0;
  function check(file){
    const target=path.resolve(web,file);
    assert.ok(target.startsWith(path.join(root,'course-media')+path.sep));
    assert.ok(fs.statSync(target).size>0,file);
  }
  for(const c of scope.GrowingMath.chapters.filter(c=>/^math-[79]/.test(c.id))){
    for(const n of c.nodes){
      const lesson=c.videoChapter.lessons[n.id];
      assert.ok(lesson.concept && lesson.guide);
      if(lesson.video){check(lesson.video.file);math++;}
    }
  }
  for(const lesson of Object.values(scope.GrowingLocalPhysics||{})){
    if(lesson.concept){check(lesson.concept);physics++;}
  }
  assert.deepEqual([math,physics],process.env.LOCAL_COURSE_MEDIA==='1'?[92,91]:[0,0]);
});
