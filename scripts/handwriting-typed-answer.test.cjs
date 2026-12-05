const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const web=path.join(__dirname,'../app/src/main/assets/web/app-design'),C=require(path.join(web,'handwriting-core.js'));
const stroke={tool:'pen',width:4,points:[[20,40,.5]]};

test('English keyboard drafts round-trip without replacing original ink or photos, and blank text cannot reuse an old answer',()=>{
 const doc=C.create('english','english-8a-07','Compare the seasons.');doc.pages=[[stroke]];doc.photos=['data:image/jpeg;base64,/9j/AAAA'];
 assert.equal(C.hasAnswer(doc),true);doc.answerText='Spring is warm.\n\nWinter is cold.';assert.ok(C.validate(doc));
 const restored=JSON.parse(JSON.stringify(doc));assert.equal(restored.answerText,doc.answerText);assert.deepEqual(restored.pages,doc.pages);assert.deepEqual(restored.photos,doc.photos);assert.equal(C.hasAnswer(restored),true);
 restored.answerText=' \n ';assert.ok(C.validate(restored));assert.equal(C.hasAnswer(restored),false);
 for(const answerText of [null,7,'x'.repeat(C.MAX_ANSWER_TEXT+1)])assert.equal(C.validate({...doc,answerText}),false);
 assert.equal(C.validate({...C.create('math','math-8a-01'),answerText:'x=1'}),false);
 assert.equal(C.validate({...C.create('physics','physics-8a-01'),answerText:'sound'}),false);
 assert.equal(C.hasAnswer(undefined),false);
});

function storageFixture(entries){
 const data=new Map(entries),writes=[];
 return {data,writes,get length(){return data.size;},key:i=>[...data.keys()][i],getItem:key=>data.get(key)??null,setItem(key,value){writes.push(key);data.set(key,value);}};
}

test('explicit English cleanup removes only old originals, preserves typed revisions and scores, and is idempotent',()=>{
 const bank=require(path.join(web,'jiangnanhui-source-bank.js')).bank('english-8a-06'),q=bank.questions.find(q=>q.id==='jnh-english-170706-writing-task');
 const legacy={...C.create('english',bank.unit,q.prompt),pages:[[stroke],[]],photos:[null,'data:image/jpeg;base64,/9j/AAAA'],practiceAttempt:'application:'+q.topic,bankRevision:bank.revision,sourceQuestionId:q.id};
 legacy.recognition={revision:0,text:'Old recognised handwriting',uncertain:[],confirmed:true};
 legacy.grades=[{revision:0,at:legacy.updatedAt,score:100,parts:[25,20,35,20],feedback:'此前评价',needsReview:false}];
 const typed={...C.create('english','english-8a-07','Writing'),pages:[[stroke]],answerText:'Keep my typed paragraphs.\n\nMy second paragraph.',revision:3};
 typed.grades=[{revision:3,at:typed.updatedAt,score:100,parts:[25,20,35,20],feedback:'文字评价',needsReview:false}];
 const math={...C.create('math','math-8a-01'),pages:[[stroke]]},physics={...C.create('physics','physics-8a-01'),pages:[[stroke]]};
 const empty=C.create('english','english-8a-01');
 for(const doc of [legacy,typed,math,physics,empty])assert.ok(C.validate(doc));
 const key=i=>C.PREFIX+'12345678-1234-1234-1234-'+String(i).padStart(12,'0');
 const st=storageFixture([[key(1),JSON.stringify(legacy)],[key(2),JSON.stringify(typed)],[key(3),JSON.stringify(math)],[key(4),JSON.stringify(physics)],[key(5),JSON.stringify(empty)],[key(6),'{broken'],['unrelated',JSON.stringify(legacy)]]),before=new Map(st.data);
 assert.equal(C.clearEnglishOriginals(st),2);
 const a=JSON.parse(st.getItem(key(1))),b=JSON.parse(st.getItem(key(2)));
 assert.deepEqual(a.pages,[[]]);assert.equal(Object.hasOwn(a,'photos'),false);assert.equal(a.recognition,null);assert.equal(a.answerText,'');assert.equal(a.revision,legacy.revision+1);assert.deepEqual(a.grades,legacy.grades);assert.equal(a.sourceQuestionId,legacy.sourceQuestionId);assert.equal(a.practiceAttempt,legacy.practiceAttempt);assert.equal(a.bankRevision,legacy.bankRevision);assert.ok(C.validate(a));
 assert.deepEqual(b.pages,[[]]);assert.equal(b.answerText,typed.answerText);assert.equal(b.revision,typed.revision);assert.equal(b.updatedAt,typed.updatedAt);assert.deepEqual(b.grades,typed.grades);assert.ok(C.validate(b));
 for(const id of [key(3),key(4),key(5),key(6),'unrelated'])assert.equal(st.getItem(id),before.get(id));
 const after=new Map(st.data);assert.equal(C.clearEnglishOriginals(st),0);assert.deepEqual(st.data,after);assert.equal(st.writes.length,2);
});

test('English cleanup propagates storage failures without silently mutating the unsaved original',()=>{
 const key=C.PREFIX+'12345678-1234-1234-1234-123456789abc',doc={...C.create('english','english-8a-01'),pages:[[stroke]]},raw=JSON.stringify(doc),st=storageFixture([[key,raw]]);
 st.setItem=()=>{throw Error('quota exceeded');};assert.throws(()=>C.clearEnglishOriginals(st),/quota exceeded/);assert.equal(st.data.get(key),raw);
 st.getItem=()=>{throw Error('storage unavailable');};assert.throws(()=>C.clearEnglishOriginals(st),/storage unavailable/);
});

function renderer(){
 const renders=[],draws=[],loaded=[],ctx={font:'',measureText:s=>({width:Array.from(s).length*12}),fillRect(){renders.push([]);},fillText(text,x,y){renders.at(-1).push({text,x,y});},drawImage(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
 const canvas={getContext:()=>ctx,toDataURL:()=> 'data:image/png;base64,iVBORw0KGgoAAAA'};
 const w={GrowingHandwriting:{...C,draw:(_canvas,strokes)=>draws.push(strokes)},document:{createElement:()=>canvas}};
 vm.runInNewContext(fs.readFileSync(path.join(web,'handwriting-ai.js'),'utf8'),{window:w,document:w.document});
 return {ai:w.GrowingHandwritingAI,renders,draws,loaded,loadPhoto:async data=>{loaded.push(data);return {photo:true};}};
}

test('typed page rendering preserves paragraphs and all characters across pages, including overlong words',()=>{
 const r=renderer(),text='First paragraph.\n\n'+('longword'.repeat(50))+'\n'+Array.from({length:55},(_,i)=>`Line ${i}: autumn and winter.`).join('\n');
 const pages=r.ai.textPages(text);assert.ok(pages.length>1&&pages.length<=C.MAX_PAGES);
 const lines=r.renders.flat().map(line=>line.text);assert.equal(lines[0],'First paragraph.');assert.equal(lines[1],'');
 assert.equal(lines.join('').replace(/\s/g,''),text.replace(/\s/g,''));
 assert.ok(r.renders.flat().every(line=>line.x>=0&&line.y+34<=C.HEIGHT&&Array.from(line.text).length*12<=C.WIDTH-96));
 assert.equal(lines.at(-1),'Line 54: autumn and winter.');
});

test('text limits reject rather than truncate and typed answers never render prior images',async()=>{
 const r=renderer();assert.throws(()=>r.ai.textPages(''),/先输入/);assert.throws(()=>r.ai.textPages('x'.repeat(C.MAX_ANSWER_TEXT+1)),/6000/);
 assert.throws(()=>r.ai.textPages('line\n'.repeat(250)),/超过 8 页/);assert.equal(r.renders.length,0);
 const doc={...C.create('english','english-8a-07'),pages:[[stroke]],photos:['old-photo'],answerText:'My current answer.'};
 assert.equal((await r.ai.answerPages(doc,r.loadPhoto)).length,1);assert.equal(r.loaded.length,0);assert.equal(r.draws.length,0);assert.equal(r.renders[0][0].text,doc.answerText);
 await assert.rejects(()=>r.ai.answerPages({...doc,answerText:''},r.loadPhoto),/先输入/);assert.equal(r.loaded.length,0);
 delete doc.answerText;assert.equal((await r.ai.answerPages(doc,r.loadPhoto)).length,1);assert.deepEqual(r.loaded,['old-photo']);assert.equal(r.draws.length,1);
});

test('reviewed math source text renders the current blanks without including previous ink or photos',async()=>{
 const bank=require(path.join(web,'jiangnanhui-source-bank.js')).bank('math-8a-03'),q=bank.questions.find(q=>q.originalType==='fill'&&q.type==='solution');
 const doc={...C.create('math',bank.unit,q.prompt),practiceAttempt:'bank:test',bankRevision:bank.revision,sourceQuestionId:q.id,pages:[[stroke]],photos:['data:image/jpeg;base64,/9j/AAAA'],answerText:'2;10 or 20'};
 assert.ok(C.validate(doc));const r=renderer();assert.equal((await r.ai.answerPages(doc,r.loadPhoto)).length,1);
 assert.equal(r.renders[0][0].text,doc.answerText);assert.equal(r.loaded.length,0);assert.equal(r.draws.length,0);
 await assert.rejects(()=>r.ai.answerPages({...doc,answerText:''},r.loadPhoto),/先输入/);
 await assert.rejects(()=>r.ai.answerPages({...doc,sourceQuestionId:'unknown'},r.loadPhoto),/来源无效/);
});

function mixedDoc(){
 const bank=require(path.join(web,'jiangnanhui-source-bank.js')).bank('math-8a-03'),q=bank.questions.find(q=>q.type==='solution'&&q.originalType!=='fill');
 assert.ok(q);
 return {...C.create('math',bank.unit,q.prompt),practiceAttempt:'bank:mixed',bankRevision:bank.revision,sourceQuestionId:q.id,blankText:'2;10',pages:[[stroke],[],[]],photos:[null,'data:image/jpeg;base64,/9j/AAAA',null]};
}

test('source blanks round-trip with ink and photos and clearing text preserves originals',async()=>{
 const doc=mixedDoc(),before=JSON.stringify(doc),r=renderer();
 assert.ok(C.validate(doc));assert.ok(C.hasAnswer(doc));
 const restored=JSON.parse(before);assert.deepEqual(restored,doc);
 assert.equal((await r.ai.answerPages(restored,r.loadPhoto)).length,3);
 assert.deepEqual(r.draws,[[stroke],[]]);assert.deepEqual(r.loaded,[doc.photos[1]]);
 const text=r.renders.flat().map(l=>l.text).join('');assert.ok(text.includes(doc.blankText));assert.match(text,/题干明确空位按顺序/);assert.match(text,/其他小问按随附笔迹或照片逐项评分/);assert.match(text,/不能用填空替代全部解答/);
 assert.equal(JSON.stringify(doc),before);
 C.change(restored);restored.blankText=' \n ';assert.ok(C.validate(restored));assert.ok(C.hasAnswer(restored));
 assert.deepEqual(restored.pages,doc.pages);assert.deepEqual(restored.photos,doc.photos);
 const cleared=renderer();assert.equal((await cleared.ai.answerPages(restored,cleared.loadPhoto)).length,2);assert.deepEqual(cleared.draws,[[stroke],[]]);assert.deepEqual(cleared.loaded,[doc.photos[1]]);
 restored.answerText='';assert.ok(C.hasAnswer(restored));
});

test('blank-only answers omit empty and eraser-only image pages, and merge labelled typed text',async()=>{
 const doc={...mixedDoc(),pages:[[],[{...stroke,tool:'eraser'}]],photos:[null,null]},r=renderer();
 assert.equal((await r.ai.answerPages(doc,r.loadPhoto)).length,1);assert.equal(r.draws.length,0);assert.equal(r.loaded.length,0);
 doc.blankText='';assert.equal(C.hasAnswer(doc),false);assert.equal((await r.ai.answerPages(doc,r.loadPhoto)).length,0);
 doc.blankText='2;10';doc.answerText='第（2）问：勾股定理。';
 const text=C.studentText(doc);assert.ok(text.includes(doc.answerText));assert.ok(text.includes(doc.blankText));assert.match(text,/文字作答/);
 assert.equal(C.studentText({answerText:' unchanged\n '}),' unchanged\n ');assert.equal(C.studentText(undefined),'');
 const merged=renderer();await merged.ai.answerPages(doc,merged.loadPhoto);assert.equal(merged.renders.flat().map(l=>l.text).join(''),text.replace(/\n/g,''));
});

test('blanks require a valid solution source and reject malformed, overlong or overflow content without mutation',async()=>{
 const doc=mixedDoc();
 for(const patch of [{blankText:null},{blankText:3},{blankText:'x'.repeat(6001)},{sourceQuestionId:'unknown'},{bankRevision:'forged'},{practiceAttempt:''},{unitId:'math-8a-01'},{mode:'essay'}]){
  const invalid={...doc,...patch};assert.equal(C.validate(invalid),false);await assert.rejects(()=>renderer().ai.answerPages(invalid),/无效|6000/);
 }
 for(const field of ['sourceQuestionId','bankRevision','practiceAttempt']){const invalid={...doc};delete invalid[field];assert.equal(C.validate(invalid),false);}
 for(const subject of ['math','physics','english']){const invalid={...C.create(subject,C.units(subject)[0]),blankText:'1'};assert.equal(C.validate(invalid),false);}
 const english=require(path.join(web,'jiangnanhui-source-bank.js')).bank('english-8a-06'),q=english.questions.find(q=>q.type==='solution');
 const englishDoc={...C.create('english',english.unit,q.prompt),practiceAttempt:'test',bankRevision:english.revision,sourceQuestionId:q.id,blankText:'one',answerText:'The remaining answer.'};
 assert.equal(C.validate(englishDoc),true);assert.equal((await renderer().ai.answerPages(englishDoc)).length,1);assert.match(C.studentText(englishDoc),/The remaining answer/);
 const max={...doc,blankText:'x'.repeat(6000)},r=renderer();assert.ok(C.validate(max));await r.ai.answerPages(max,r.loadPhoto);assert.ok(r.renders.flat().map(l=>l.text).join('').includes(max.blankText));
 for(const overflow of [{...doc,blankText:'line\n'.repeat(250)},{...doc,pages:Array.from({length:8},()=>[stroke]),photos:Array(8).fill(null)}]){
  const before=JSON.stringify(overflow),r=renderer();await assert.rejects(()=>r.ai.answerPages(overflow,r.loadPhoto),/超过 8 页/);assert.equal(JSON.stringify(overflow),before);assert.equal(r.draws.length,0);assert.equal(r.loaded.length,0);
 }
});
