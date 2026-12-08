import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest,read} from './media-release-plan.mjs';
import {prepareIncremental,enqueueManifests,recordPublished,acknowledgePlan} from './media-release-queue.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
fs.mkdirSync(path.join(root,'.nmai/tmp'),{recursive:true});
function fixture(t){
 const dir=fs.mkdtempSync(path.join(root,'.nmai/tmp/media-queue-test-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;
}
function write(file,value){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(value));}
function oldItem(id='old'){
 return {type:'math-lesson',key:['math-lesson','math-8a-01',id],manifest:{unitId:'math-8a-01',id,mediaId:'a'.repeat(64)},files:{concept:{path:'old-must-not-read.html',sha256:'a'.repeat(64),sizeBytes:12}}};
}
function legacy(dir,items,successful=items){
 write(path.join(dir,'.nmai/releases/media/plan.json'),{schemaVersion:1,items,skipped:[]});
 write(path.join(dir,'.nmai/releases/media/receipts.json'),Object.fromEntries(successful.map((item,i)=>[i,{key:item.key,environment:'007yx.com',uploadedAt:'2026-12-08',uploadedFiles:Object.fromEntries(Object.entries(item.files).map(([mode,f])=>[mode,f.sha256]))}])));
}
function lesson(dir,id,body=id){
 const folder=path.join(dir,'数学/知识点视频',id),bytes=Buffer.from('<html><head></head><body>'+body+'</body></html>');
 fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'lesson.html'),bytes);
 const manifest=path.join(folder,'manifest.json');
 write(manifest,{unitId:'math-8a-01',version:'v1',lessons:[{id,title:id,status:'verified',file:'lesson.html',sha256:digest(bytes),bytes:bytes.length}]});
 return manifest;
}
test('migration trusts matching successful receipts without reading any media; empty prepare does no historical work',async t=>{
 const dir=fixture(t),item=oldItem();legacy(dir,[item]);
 const originalRead=fs.readFileSync;let denyAll=false;
 t.mock.method(fs,'readFileSync',function(file,...args){assert.ok(!denyAll,'empty queue must not read index, banks or media');assert.ok(!String(file).endsWith('.html'),'old media must never be read');return originalRead.call(this,file,...args);});
 let plan=await prepareIncremental(dir);assert.deepEqual(plan.items,[]);
 const indexFile=path.join(dir,'.nmai/releases/media/published-index.json');assert.equal(Object.keys(read(indexFile).items).length,1);
 denyAll=true;
 t.mock.method(fs,'statSync',function(){assert.fail('empty queue must not stat old files');});
 plan=await prepareIncremental(dir);assert.deepEqual(plan.items,[]);assert.deepEqual(plan.events,[]);
});
test('legacy unconfirmed files remain pending instead of being assumed published',async t=>{
 const dir=fixture(t),old=oldItem(),pending=oldItem('not-published');legacy(dir,[old,pending],[old]);
 const plan=await prepareIncremental(dir);assert.deepEqual(plan.items,[pending]);
});
test('only explicitly queued new media are read; old catalogs survive; success is skipped on retry',async t=>{
 const dir=fixture(t),old=oldItem();legacy(dir,[old]);await prepareIncremental(dir);
 const manifest=lesson(dir,'new'),ignored=path.join(dir,'数学/题目讲解/untouched/manifest.json');write(ignored,{broken:true});
 const original=fs.readdirSync;
 t.mock.method(fs,'readdirSync',function(folder,...args){assert.ok(!String(folder).includes('知识点视频')&&!String(folder).includes('题目讲解'),'must not discover media trees');return original.call(this,folder,...args);});
 await enqueueManifests(dir,[manifest]);
 const plan=await prepareIncremental(dir);assert.equal(plan.items.length,1);assert.equal(plan.items[0].key[2],'new');
 const catalog=read(path.join(dir,'growing/learning-ui/src/math-lesson-video-catalog.json'));assert.deepEqual(new Set(catalog.map(x=>x.id)),new Set(['old','new']));
 recordPublished(dir,plan.items[0]);
 const retry=await prepareIncremental(dir);assert.equal(retry.items.length,0);assert.equal(retry.events.length,1);
 acknowledgePlan(dir,retry);assert.equal((await prepareIncremental(dir)).events.length,0);
});
test('partial failure retries only unfinished items and acknowledges only captured queue events',async t=>{
 const dir=fixture(t);await prepareIncremental(dir);
 await enqueueManifests(dir,[lesson(dir,'one'),lesson(dir,'two')]);
 const plan=await prepareIncremental(dir);recordPublished(dir,plan.items[0]);
 const retry=await prepareIncremental(dir);assert.deepEqual(retry.items.map(i=>i.key[2]),['two']);
 await enqueueManifests(dir,[lesson(dir,'later')]);
 recordPublished(dir,retry.items[0]);acknowledgePlan(dir,retry);
 assert.deepEqual((await prepareIncremental(dir)).items.map(i=>i.key[2]),['later']);
});
test('changed content under an existing identity is queued; a duplicate successful revision is skipped',async t=>{
 const dir=fixture(t);await prepareIncremental(dir);
 const manifest=lesson(dir,'same','first');await enqueueManifests(dir,[manifest]);
 const first=await prepareIncremental(dir);recordPublished(dir,first.items[0]);acknowledgePlan(dir,first);
 await enqueueManifests(dir,[manifest]);const duplicate=await prepareIncremental(dir);assert.equal(duplicate.items.length,0);acknowledgePlan(dir,duplicate);
 lesson(dir,'same','second');await enqueueManifests(dir,[manifest]);const second=await prepareIncremental(dir);
 assert.equal(second.items.length,1);assert.notEqual(second.items[0].manifest.mediaId,first.items[0].manifest.mediaId);
});
test('invalid, unaccepted and escaping manifests cannot enter the queue',async t=>{
 const dir=fixture(t);await prepareIncremental(dir);
 const manifest=lesson(dir,'broken');fs.writeFileSync(path.join(path.dirname(manifest),'lesson.html'),'tampered');
 await assert.rejects(()=>enqueueManifests(dir,[manifest]),/hash mismatch/);
 await assert.rejects(()=>enqueueManifests(dir,[path.join(root,'growing/scripts/media-release-plan.mjs')]),/escapes/);
 write(manifest,{unitId:'math-8a-01',lessons:[],release:false});
 await assert.rejects(()=>enqueueManifests(dir,[manifest]),/not fully accepted/);
 assert.equal((await prepareIncremental(dir)).items.length,0);
});
