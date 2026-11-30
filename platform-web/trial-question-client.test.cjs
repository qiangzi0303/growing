const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('./trial-question-client.js');
function fixture(){
 let version=null,account={id:'one',role:'Student',generation:1},writes=0;
 const reset={VERSION:'trial-v1',HEADER:'X-Growing-Question-Bank',applyStorage:s=>{assert.equal(s.account,'one');writes++;return {changed:1};},sanitize:(key,value)=>({value:'clean:'+value,changed:true,reasons:[]})};
 const client=create({reset,installedVersion:()=>version,activeVersion:()=>version,identity:()=>account,storage:()=>({account:account.id})});
 return {client,setVersion:v=>version=v,setAccount:a=>account=a,writes:()=>writes};
}
test('not installed: prepare preserves storage and does not advertise; restore is not exposed',()=>{
 const f=fixture();assert.equal(f.client.prepare().ready,false);assert.equal(f.writes(),0);
 assert.equal(f.client.restore,undefined);assert.deepEqual(f.client.headers(),{});
});

test('installed package alone cannot clean before the server activation handshake',()=>{
 let writes=0;
 const client=create({reset:{VERSION:'v',applyStorage(){writes++;return {changed:1};}},installedVersion:()=> 'v',activeVersion:()=>null,identity:()=>({id:'x',role:'Student',generation:1}),storage:()=>({})});
 assert.equal(client.prepare().ready,false);assert.equal(writes,0);assert.deepEqual(client.headers(),{});
});
test('installed version requires explicit account preparation before header',()=>{
 const f=fixture();f.setVersion('trial-v1');assert.deepEqual(f.client.headers(),{});
 assert.equal(f.client.restore,undefined);assert.equal(f.client.prepare().ready,true);
 assert.equal(f.writes(),1);assert.equal(f.client.restore,undefined);
 assert.deepEqual(f.client.headers(),{'X-Growing-Question-Bank':'trial-v1'});
 f.client.prepare();assert.equal(f.writes(),1);
});
test('account changes and package removal immediately revoke capability',()=>{
 const f=fixture();f.setVersion('trial-v1');f.client.prepare();
 f.setAccount({id:'one',role:'Student',generation:2});assert.deepEqual(f.client.headers(),{});
 assert.equal(f.client.restore,undefined);
 f.setAccount({id:'other',role:'Parent',generation:3});assert.equal(f.client.prepare().ready,false);assert.equal(f.writes(),1);
 f.setAccount({id:'one',role:'Student',generation:1});f.setVersion(null);assert.deepEqual(f.client.headers(),{});
});
test('storage failure never authorizes version header',()=>{
 const client=create({reset:{VERSION:'v',applyStorage(){throw Error('storage failed');}},installedVersion:()=> 'v',activeVersion:()=> 'v',identity:()=>({id:'x',role:'Student',generation:1}),storage:()=>({})});
 assert.throws(()=>client.prepare(),/storage failed/);assert.deepEqual(client.headers(),{});
});
test('real sanitizer clears only the supplied logical account and preserves other topics',()=>{
 const reset=require('./trial-question-reset.js');
 const old=JSON.stringify({version:1,topics:{'linear-function':{practice10:{score:4},notes:'keep'},other:{practice10:{score:9}}}});
 const accounts={one:new Map([['growing-math-lessons-v1',old]]),two:new Map([['growing-math-lessons-v1',old]])};
 const rows=accounts.one;
 const storage={get length(){return rows.size;},key:i=>[...rows.keys()][i],getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v),removeItem:k=>rows.delete(k)};
 const client=create({reset,installedVersion:()=>reset.VERSION,activeVersion:()=>reset.VERSION,identity:()=>({id:'one',role:'Student',generation:1}),storage:()=>storage});
 assert.equal(client.prepare().ready,true);
 const result=JSON.parse(rows.get('growing-math-lessons-v1'));
 assert.equal(result.topics['linear-function'].practice10,undefined);assert.equal(result.topics['linear-function'].notes,'keep');
 assert.equal(result.topics.other.practice10.score,9);assert.equal(accounts.two.get('growing-math-lessons-v1'),old);
 assert.equal(client.restore,undefined);
});
