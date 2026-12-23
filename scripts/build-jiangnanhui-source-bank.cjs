/* Build reviewed question data and the shared, answer-free identity allowlist. */
const fs=require('node:fs'),path=require('node:path');
const web=path.join(__dirname,'../app/src/main/assets/web/app-design');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/jiangnanhui-20261202/reviewed-sources.json'),'utf8'));
const lower=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/jiangnanhui-20261222-physics8b/reviewed-sources.json'),'utf8'));
for(const [unit,pack] of Object.entries(lower.units)){
 if(data.units[unit])throw Error('Duplicate source unit: '+unit);
 data.units[unit]=pack;
}
for(const pack of Object.values(data.units))pack.applicationVersion=require('node:crypto').createHash('sha256').update(JSON.stringify(pack.questions.filter(q=>q.application).map(q=>[q.id,q.signature]))).digest('hex').slice(0,12);
function write(name,global,value){
 fs.writeFileSync(path.join(web,name),`/* Generated from reviewed source data. Original papers remain local. */\n(function(root,data){if(typeof module==='object'&&module.exports)module.exports=data;else root.${global}=data;})(globalThis,${JSON.stringify(value)});\n`);
}
write('jiangnanhui-source-data.js','GrowingJiangnanhuiSourceData',data);
const B=require(path.join(web,'trial-source-bank.js')),R=require(path.join(web,'math-source-review.js'));
const questions=[];
const exams=[require(path.join(web,'physics-exam-review.js')),require(path.join(web,'math-exam-review.js'))];
for(const [unit,pack] of Object.entries(data.units)){
 const bank=B.bank(unit),retry=exams.flatMap(exam=>exam.questions(bank));
 R.validateBank({...bank,questions:bank.questions.concat(retry)});
 for(const q of retry){
  questions.push({id:q.id,unit,subject:bank.subject,topic:q.topic,type:q.type,revision:bank.revision});
  if(q.diagram&&!fs.existsSync(path.join(web,bank.subject+'-exam-figures',q.id+'.svg')))throw Error('Missing exam diagram: '+q.id);
 }
 const ids=new Set(pack.questions.map(q=>q.id));
 for(const q of bank.questions){
  if(!ids.has(q.id))continue;
  questions.push({id:q.id,unit,subject:pack.subject,topic:q.topic,type:q.type,revision:bank.revision});
  for(const image of [...(q.questionImages||[]),...(q.questionImage?[q.questionImage]:[]),...[q.diagram,q.explanationDiagram].flatMap(s=>[...(s||'').matchAll(/\bsrc=["']([^"']+)["']/g)].map(m=>m[1]))]){
   if(!image.startsWith('jiangnanhui-source-assets/')||!fs.existsSync(path.join(web,image)))throw Error('Missing or invalid question image: '+q.id);
  }
 }
}
if(new Set(questions.map(q=>q.id)).size!==questions.length)throw Error('Duplicate source question identity');
write('jiangnanhui-source-manifest.js','GrowingJiangnanhuiManifest',{version:data.revision,questions});
console.log('Reviewed Jiangnanhui sources: '+questions.length+' questions; '+questions.filter(q=>q.type==='solution').length+' written originals.');
