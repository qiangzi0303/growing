/** Incremental media publisher. Credentials never appear in args, stdout or receipts. */
import {writeFileSync,mkdirSync,existsSync,renameSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {collect,read,digest,checkedFile} from './media-release-plan.mjs';
import {enqueueManifests,prepareIncremental,recordPublished,acknowledgePlan} from './media-release-queue.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const stateDir=resolve(root,'.nmai/releases/media');
function save(file:string,value:unknown){mkdirSync(dirname(file),{recursive:true});writeFileSync(file+'.tmp',JSON.stringify(value,null,2)+'\n');renameSync(file+'.tmp',file);}
type Send=(path:string,init?:RequestInit)=>Promise<Response>;
export function retryingSend(send:Send,wait:(ms:number)=>Promise<void>=ms=>new Promise(done=>setTimeout(done,ms))):Send{
 return async(path,init={})=>{
  for(let attempt=1;attempt<=4;attempt++){
   try{
    const response=await send(path,init);
    // Buffer inside the retry boundary: a disconnected read-back is also a transport failure.
    const body=init.method==='HEAD'||[204,205,304].includes(response.status)?null:await response.arrayBuffer();
    if(![408,429,500,502,503,504].includes(response.status)||attempt===4)
     return new Response(body,{status:response.status,statusText:response.statusText,headers:response.headers});
   }catch(error){
    if(attempt===4){
     const code=(error as any)?.cause?.code||(error as any)?.code||(error as any)?.name||'network error';
     throw new Error(`Media transport failed after 4 attempts: ${init.method||'GET'} ${path} (${code})`,{cause:error});
    }
   }
   console.log(`Media transport retry ${attempt}/3: ${init.method||'GET'} ${path}`);
   await wait(2000*2**(attempt-1));
  }
  throw new Error('Media transport retries exhausted');
 };
}
async function json(send:Send,path:string,init?:RequestInit){const r=await send(path,init);if(!r.ok)throw Error(`Media API ${r.status}: ${path}`);return r.json() as Promise<any>;}
export async function publishItems(project:string,plan:any,send:Send,receipts:any={},record:(r:any)=>void=()=>{},fast=false,onPublished:(item:any)=>void=()=>{}){
 if(!fast)for(const item of plan.items)for(const f of Object.values(item.files) as any[])checkedFile(project,f.path,f);
 const report={uploaded:0,reused:0,readBackVerification:!fast,items:[] as any[]};
 const publishItem=async(item:any)=>{
  const kind=item.type==='math-question'?'math':item.type==='physics'?'physics':'lesson';
  let row:any=kind==='lesson'?{id:item.manifest.mediaId,ready:true}:await json(send,'/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item.manifest)});
  if(row.status==='disabled')throw Error('Media was disabled remotely; review before republishing: '+row.id);
  const id=row.id,base='/'+kind+'/'+id;let uploaded=false;
  for(const [mode,file] of Object.entries(item.files) as any){
   const url=base+(kind==='lesson'?'':'/'+mode),head=await send(url,{method:'HEAD'});
   if(!head.ok&&head.status!==404)throw Error(`Media metadata check failed (${head.status}): ${id}`);
   if(head.ok&&(Number(head.headers.get('Content-Length'))!==file.sizeBytes||head.headers.get('X-Media-Sha256')!==file.sha256))throw Error('Remote media conflicts with immutable file: '+id);
   if(!head.ok){await json(send,url,{method:'PUT',body:checkedFile(project,file.path,file)});uploaded=true;}
   if(!fast&&(!head.ok||receipts[id]?.files?.[mode]!==file.sha256)){
    const response=await send(url);if(!response.ok)throw Error('Remote media read-back failed: '+id);
    const data=new Uint8Array(await response.arrayBuffer());
    if(data.length!==file.sizeBytes||digest(data)!==file.sha256)throw Error('Remote media read-back failed: '+id);
   }
  }
  if(kind!=='lesson'){
   if(!(row.status==='ready'||row.ready===true||row.ready===1))await json(send,base+'/publish',{method:'POST'});
   row=await json(send,base);if(!(row.status==='ready'||row.ready===true||row.ready===1))throw Error('Media publication read-back failed: '+id);
  }
  const files=Object.fromEntries(Object.entries(item.files).map(([k,f]:any)=>[k,f.sha256]));
  if(!fast)receipts[id]={key:item.key,files,verifiedAt:new Date().toISOString(),environment:'007yx.com'};
  else if(!receipts[id]?.verifiedAt)receipts[id]={key:item.key,uploadedFiles:files,uploadedAt:new Date().toISOString(),environment:'007yx.com'};
  record(receipts);onPublished(item);report[uploaded?'uploaded':'reused']++;report.items.push({key:item.key,id,status:'ready',uploaded});
  console.log(`Media ${report.items.length}/${plan.items.length}: ${uploaded?'uploaded':'reused'}${fast?' (fast, no read-back)':' + verified'} ${item.key.join('/')}`);
 };
 let next=0,failure:unknown;
 await Promise.all(Array.from({length:fast?4:1},async()=>{
  while(!failure&&next<plan.items.length){
   const item=plan.items[next++];
   try{await publishItem(item);}catch(error){failure=error;}
  }
 }));
 if(failure)throw failure;
 return report;
}
async function main(){
 const args=process.argv.slice(2),action=args[0];
 if(action==='--enqueue'){console.log(JSON.stringify(await enqueueManifests(root,args.slice(1))));return;}
 if(args.length!==1||!['--prepare','--check','--publish','--publish-fast','--remote-check'].includes(action))throw Error('Use --enqueue <manifest...>, --prepare, --check, --remote-check, --publish or --publish-fast');
 mkdirSync(stateDir,{recursive:true});const planFile=resolve(stateDir,'plan.json');
 if(action==='--prepare'){
  const plan=await prepareIncremental(root);save(planFile,plan);
  console.log(plan.items.length?`Media queue: ${plan.items.length} pending items`:'Media queue empty; historical media not scanned or counted');return;
 }
 if(action==='--check'){
  const plan=await collect(root);save(resolve(stateDir,'check-plan.json'),plan);
  const counts:any={};for(const i of plan.items)counts[i.key[0]]=(counts[i.key[0]]||0)+1;
  console.log(JSON.stringify({counts,skipped:plan.skipped.length,plan:resolve(stateDir,'check-plan.json')}));return;
 }
 if(!existsSync(planFile))throw Error('Run --prepare before media publication');
 const plan=read(planFile),fast=action==='--publish-fast';
 if(action!=='--remote-check'&&plan.schemaVersion===2&&!plan.items.length){
  save(resolve(stateDir,'report.json'),{at:new Date().toISOString(),fingerprint:plan.fingerprint,skipped:[],uploaded:0,reused:0,readBackVerification:false,items:[],incremental:true});
  acknowledgePlan(root,plan);console.log('Media queue empty; no media requests or historical statistics');return;
 }
 if(!fast&&plan.schemaVersion!==2){const current=await collect(root);if(current.fingerprint!==plan.fingerprint)throw Error('Media changed after preparation; rerun release');}
 const authFile=resolve(stateDir,'auth.json');
 if(!existsSync(authFile))throw Error('Run the one-click release to configure the media publisher credential');
 const token=read(authFile).token;if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw Error('Invalid local media publisher credential');
 const require=createRequire(import.meta.url),{fetch,EnvHttpProxyAgent}=require('../cloudflare/node_modules/undici');
 const dispatcher=new EnvHttpProxyAgent();
 const send=retryingSend(async(path,init={})=>fetch('https://007yx.com/api/media-releases'+path,{...init,headers:{...init.headers,Authorization:'Bearer '+token,'X-Growing-Client':'1'},redirect:'error',signal:AbortSignal.timeout(120000),dispatcher}));
 try{
  if(action==='--remote-check'){
   const status=await json(send,'/status');if(status.version!==1)throw Error('Unsupported media publisher API version');
   console.log(JSON.stringify({readOnly:true,...status}));return;
  }
  const receiptFile=resolve(stateDir,'receipts.json'),receipts=existsSync(receiptFile)?read(receiptFile):{};
  const report=await publishItems(root,plan,send,receipts,r=>save(receiptFile,r),fast,item=>{if(plan.schemaVersion===2)recordPublished(root,item);});
  save(resolve(stateDir,'report.json'),{at:new Date().toISOString(),fingerprint:plan.fingerprint,skipped:plan.skipped,...report});
  if(plan.schemaVersion===2)acknowledgePlan(root,plan);
  console.log(JSON.stringify({uploaded:report.uploaded,reused:report.reused,skipped:plan.skipped.length,report:resolve(stateDir,'report.json')}));
 }finally{await dispatcher.close();}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error('Media release stopped: '+(e instanceof Error?e.message:'unknown error'));process.exitCode=1;});
