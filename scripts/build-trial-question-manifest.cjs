/* Derive the server allowlist from the installed, reviewed question packages. */
const fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../app/src/main/assets/web/app-design');
const B=require(path.join(dir,'trial-source-bank.js')),E=require(path.join(dir,'trial-english-bank.js')),R=require(path.join(dir,'math-source-review.js'));
if(B.revision!==E.VERSION)throw Error('Trial versions differ');
const questions=[];
for(const unit of ['math-8a-05','physics-8a-01']){
 const bank=B.bank(unit);R.validateBank(bank);
 for(const q of bank.questions)questions.push({id:q.id,unit,topic:q.topic});
}
for(const [point,qs] of Object.entries(E.points))for(const q of qs)questions.push({id:q.id,unit:E.unitId,topic:point.split('.')[1]});
for(const [lesson,qs] of Object.entries(E.lessons))for(const q of qs)questions.push({id:q.id,unit:E.unitId,topic:q.pointId.split('.')[1],lesson});
if(new Set(questions.map(q=>q.id)).size!==questions.length||new Set(questions.map(q=>q.unit)).size!==3)throw Error('Trial allowlist has duplicates or missing units');
const manifest={version:B.revision,ready:process.argv.includes('--ready'),questions};
fs.writeFileSync(path.join(__dirname,'../cloudflare/src/trial-question-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Trial allowlist: '+questions.length+' questions; ready='+manifest.ready);
