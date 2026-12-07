const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const source=fs.readFileSync(__dirname+'/local-course-media-context.js','utf8');
function fixture(existing=null){
 const values=new Map(),calls=[],window={GrowingQuestionAttempts:{context:async()=>existing}};
 vm.runInNewContext(source,{window,crypto:webcrypto,TextEncoder,localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},fetch:async(path,options)=>{
  calls.push({path,...options});
  return Response.json(path.endsWith('/student/state')?[{key:'growing-math-lessons-v1',value:'old',revision:4}]:{items:[]});
 }});
 return {window,values,calls,context:()=>window.GrowingQuestionAttempts.context()};
}
test('local math metadata and files use the local API; administrative and unrelated routes stay closed',async()=>{
 const f=fixture(),ctx=await f.context();
 await ctx.api('/question-bank/media/lookup',{method:'POST',body:JSON.stringify({studentId:ctx.studentId,questions:[]})});
 assert.equal(f.calls.length,1);assert.equal(f.calls[0].path,'/api/local-course-media/question-bank/media/lookup');
 await ctx.mediaFile('/question-bank/media/'+'a'.repeat(64)+'/file?studentId='+ctx.studentId);
 assert.equal(f.calls.length,2);
 for(const path of ['/admin/question-media','/question-bank/media','/question-bank/media/lookup/delete','/question-bank/media/'+'a'.repeat(64)+'/publish'])await assert.rejects(ctx.api(path),/登录学习账号/);
 assert.equal(f.calls.length,2);
 f.values.set('growing-local-course-media-key-v1','b'.repeat(64));
 await assert.rejects(ctx.api('/question-bank/media/lookup'),/身份已切换/);
});
test('flush saves both subjects with their revisions once, without overwriting browser records',async()=>{
 const f=fixture();f.values.set('growing-math-lessons-v1','math-data');f.values.set('growing-physics-lessons-v1','physics-data');
 const ctx=await f.context();await Promise.all([ctx.flush(),ctx.flush()]);
 const writes=f.calls.filter(c=>c.method==='PUT');assert.equal(writes.length,2);
 assert.deepEqual(JSON.parse(writes.find(c=>c.path.endsWith('growing-math-lessons-v1')).body),{value:'math-data',revision:4});
 assert.equal(f.values.get('growing-math-lessons-v1'),'math-data');
 const count=f.calls.length;await ctx.flush();assert.equal(f.calls.length,count);
 f.values.set('growing-math-lessons-v1','math-next');await ctx.flush();assert.equal(f.calls.length,count+2);
});
test('the preview never replaces a cloud or native account with its local identity',async()=>{
 const existing={studentId:'cloud'};assert.equal(await fixture(existing).context(),existing);
 for(const field of ['GrowingNative','GrowingCloud','GrowingCloudHost']){const f=fixture();f.window[field]=field==='GrowingCloudHost'?{cloud:{}}:{};assert.equal(await f.context(),null);assert.equal(f.values.size,0);}
});
