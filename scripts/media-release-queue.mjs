// The release queue is explicit: ordinary releases never discover historical media.
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {collect,digest,read,writeCatalogs} from './media-release-plan.mjs';

const stateDir=root=>path.join(root,'.nmai/releases/media');
const key=item=>JSON.stringify(item.key);
export const itemFingerprint=item=>digest(JSON.stringify([item.type,item.key,item.manifest,item.files]));
function save(file,value){
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file+'.tmp',JSON.stringify(value,null,2)+'\n');fs.renameSync(file+'.tmp',file);
}
function queueItems(root,items){
 const id=Date.now()+'-'+process.hrtime.bigint().toString().padStart(20,'0')+'-'+randomUUID()+'.json';
 save(path.join(stateDir(root),'pending',id),{schemaVersion:1,items});return id;
}
function loadIndex(root){
 const file=path.join(stateDir(root),'published-index.json');
 const index=read(file);if(index.schemaVersion!==1||!index.items)throw Error('Unsupported media publication index');
 return index;
}
export function initializeIndex(root){
 const dir=stateDir(root),file=path.join(dir,'published-index.json');
 if(fs.existsSync(file))return;
 const index={schemaVersion:1,items:{}},pending=[];
 // Migrate only recorded metadata and successful receipts. Never touch media bodies.
 const legacy=path.join(dir,'plan.json'),receiptsFile=path.join(dir,'receipts.json');
 if(fs.existsSync(legacy)){
  const plan=read(legacy),receipts=fs.existsSync(receiptsFile)?Object.values(read(receiptsFile)):[];
  if(plan.schemaVersion!==1)throw Error('Missing publication index for incremental plan; restore the index backup');
  const byKey=new Map(receipts.filter(r=>r.environment==='007yx.com').map(r=>[JSON.stringify(r.key),r]));
  for(const item of plan.items){
   const receipt=byKey.get(key(item)),files=receipt?.files||receipt?.uploadedFiles;
   if(files&&Object.entries(item.files).every(([mode,f])=>files[mode]===f.sha256))index.items[key(item)]={item,fingerprint:itemFingerprint(item)};
   else pending.push(item);
  }
 }
 if(pending.length)queueItems(root,pending);
 save(file,index);
}
export async function enqueueManifests(root,manifests){
 if(!manifests.length)throw Error('Specify accepted manifest paths relative to the project');
 const items=[];
 for(const manifest of manifests){
  const plan=await collect(root,{manifests:[manifest]});
  if(plan.skipped.length||!plan.items.length)throw Error('Manifest is not fully accepted/current: '+manifest);
  items.push(...plan.items);
 }
 const seen=new Map();for(const item of items){
  const previous=seen.get(key(item));
  if(previous&&itemFingerprint(previous)!==itemFingerprint(item))throw Error('Conflicting queued media: '+key(item));
  seen.set(key(item),item);
 }
 return {event:queueItems(root,[...seen.values()]),queued:seen.size};
}
export async function prepareIncremental(root){
 initializeIndex(root);
 const dir=path.join(stateDir(root),'pending');
 const events=fs.existsSync(dir)?fs.readdirSync(dir).filter(n=>/^\d+-[a-f0-9-]+\.json$/.test(n)).sort():[];
 // No queue means no inventory load, source stat/read, bank load, catalog rebuild or count.
 if(!events.length)return {schemaVersion:2,fingerprint:digest('[]'),items:[],skipped:[],events};
 const index=loadIndex(root),changed=new Map();
 for(const event of events){
  const queued=read(path.join(dir,event));if(queued.schemaVersion!==1||!Array.isArray(queued.items))throw Error('Invalid media queue event: '+event);
  for(const item of queued.items)changed.set(key(item),item);
 }
 const items=[...changed.values()].filter(item=>index.items[key(item)]?.fingerprint!==itemFingerprint(item));
 if(items.length){
  const merged=new Map(Object.entries(index.items).map(([k,v])=>[k,v.item]));
  for(const item of items)merged.set(key(item),item);
  await writeCatalogs(root,[...merged.values()].sort((a,b)=>key(a).localeCompare(key(b))));
 }
 return {schemaVersion:2,fingerprint:digest(JSON.stringify(items)),items,skipped:[],events};
}
export function recordPublished(root,item){
 const index=loadIndex(root);index.items[key(item)]={item,fingerprint:itemFingerprint(item)};
 save(path.join(stateDir(root),'published-index.json'),index);
}
export function acknowledgePlan(root,plan){
 for(const event of plan.events||[]){
  if(!/^\d+-[a-f0-9-]+\.json$/.test(event))throw Error('Invalid media queue event path');
  const file=path.join(stateDir(root),'pending',event);if(fs.existsSync(file))fs.unlinkSync(file);
 }
}
