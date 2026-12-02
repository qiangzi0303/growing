const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../app/src/main/assets/web/app-design/practice-progress.js');
test('saved per-question errors ignore pending, unanswered and repeated evidence',()=>{
 let record={};const q={id:'q',type:'choice',choice:1,passed:false};
 const save=items=>record={...record,practiceMistakes:P.mistakes(record,items)};
 save([q]);assert.equal(P.wrongCount(record,q),1);
 save([q]);assert.equal(P.wrongCount(record,q),1);
 save([{...q,choice:2,needsReview:true},{...q,id:'other',unanswered:true}]);assert.equal(P.wrongCount(record,q),1);
 save([{...q,choice:2}]);assert.equal(P.wrongCount(record,q),2);
 save([{...q,choice:3}]);assert.equal(P.wrongCount(record,q),3);
 save([{...q,choice:0,passed:true}]);assert.equal(P.wrongCount(record,q),3);
 save([{...q,sourceKey:'different-original'}]);assert.equal(P.wrongCount(record,q),3);assert.equal(P.wrongCount(record,{...q,sourceKey:'different-original'}),1);
});
test('written grade counts once per saved evaluation and never counts pending feedback',()=>{
 const q={id:'photo',type:'solution',key:'original',revision:1,at:'2026-12-02T00:00:00Z',score:40,passed:false};
 let record={practiceMistakes:P.mistakes({},[{...q,score:null},{...q,needsReview:true}])};assert.equal(P.wrongCount(record,q),0);
 record.practiceMistakes=P.mistakes(record,[q]);assert.equal(P.wrongCount(record,q),1);
 record.practiceMistakes=P.mistakes(record,[q]);assert.equal(P.wrongCount(record,q),1);
 record.practiceMistakes=P.mistakes(record,[{...q,revision:2,at:'2026-12-02T00:01:00Z'}]);assert.equal(P.wrongCount(record,q),2);
});
test('legacy photo hint suppresses feedback until the third wrong answer',()=>{
 const fs=require('node:fs'),vm=require('node:vm');const window={GrowingHandwriting:{},GrowingApplicationPractice:{}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../app/src/main/assets/web/app-design/practice-photo.js'),'utf8'),{window,addEventListener(){}});
 const q={id:'q',topic:'topic',type:'choice',options:['wrong','secret answer'],answer:1,explanation:'secret explanation'},grade={at:'2026-12-02T00:00:00Z',revision:1,feedback:'secret feedback',score:20,corrections:[]};
 let wrongCount=1;
 const controls=window.GrowingPracticePhoto.create({questions:[q],helpState:()=>({knowledge:'root condition',wrongCount})});
 const result={status:'graded',passed:false,key:'original',doc:{revision:1,photos:[]},history:[{grade,key:'original'}],uploads:[{key:'original',updatedAt:grade.at,photos:[],grades:[grade],status:'graded'}]};
 for(const count of [1,2,3]){wrongCount=count;const html=controls.markup(q,result);assert.match(html,new RegExp('做错 '+count+' 次'));assert.match(html,/root condition/);if(count<3)assert.doesNotMatch(html,/secret answer|secret explanation|secret feedback/);else{assert.match(html,/secret answer/);assert.match(html,/secret explanation/);}}
});
