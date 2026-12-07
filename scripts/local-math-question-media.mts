/** Import accepted, published public math packages into the isolated local store. */
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {QuestionMedia} from '../cloudflare/src/question-media.ts';
import type {Database,User} from '../cloudflare/src/database.ts';
import {mediaIdentity} from '../shared/question-media.mjs';
import {checkedFile} from './media-release-plan.mjs';

export async function importLocalMathMedia(root:string,db:Database,admin:User,bucket:any){
 const planPath=resolve(root,'.nmai/releases/media/plan.json');
 let plan;try{plan=JSON.parse(await readFile(planPath,'utf8'));}catch(error:any){if(error.code==='ENOENT')return [];throw error;}
 const require=createRequire(import.meta.url),source=resolve(root,'growing/app/src/main/assets/web/app-design');
 const trial=require(resolve(source,'trial-source-bank.js')),native=require(resolve(source,'math-source-bank.js'));
 const service=new QuestionMedia(db,admin,bucket),receipts=[],banks=new Map();
 for(const item of plan.items){
  const m=item.manifest;
  if(item.type!=='math-question'||m.status!=='ready'||m.identity.studentId||m.release===false||!['math','browser','portable'].every(k=>m.verification?.[k]==='passed'))continue;
  const unit=m.identity.unitId;
  if(!banks.has(unit))banks.set(unit,trial.bank(unit)||native.bank(unit));
  const q=banks.get(unit)?.questions.find((q:any)=>q.id===m.identity.questionId);
  if(!q||(await mediaIdentity(q,{unitId:unit})).contentHash!==m.identity.contentHash)continue;
  const bytes=checkedFile(root,item.files.file.path,m);
  let row=await service.create(m);
  if(row.status!=='ready'){
   await service.upload(row.id,new Request('http://localhost/upload',{method:'PUT',body:bytes}));
   row=await service.publish(row.id);
  }
  receipts.push({questionId:row.identity.questionId,unitId:unit,id:row.id,mode:row.mode,status:row.status});
 }
 return receipts;
}
