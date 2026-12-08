/* Assemble existing bank items only. No source-paper access or answer rewriting. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),web=path.join(root,'app/src/main/assets/web/app-design');
const selection=require('../data/english-daily/selection.json');
const bank=require(path.join(web,'jiangnanhui-source-bank.js'));
const ctx={window:{}};vm.createContext(ctx);
for(const name of ['curriculum.js','english-vocabulary.js','english-unit3-data.js'])vm.runInContext(fs.readFileSync(path.join(web,name),'utf8'),ctx);
const normalizePrompt=s=>s.trim().replace(/^\d+[.、．]\s*/,'').replace(/_{2,}|[ \t]{4,}/g,'___');
function part(text,number){
 const matches=[...text.matchAll(/(?:^|\n|;\s*)(\d+)(?:[.、．]\s*|\s+)/g)];
 const at=matches.findIndex(m=>Number(m[1])===number);
 if(at<0)throw Error('Missing numbered part '+number);
 return text.slice(matches[at].index+matches[at][0].length,at+1<matches.length?matches[at+1].index:text.length).trim().replace(/。$/,'');
}
const alternatives=s=>s.split(/\s+\/\s+/).map(s=>s.trim());
function generate(){
 const out={};
 for(const [unitId,plans] of Object.entries(selection)){
  const unit=ctx.window.GrowingCurriculum.english.terms.upper.units.find(u=>u.id===unitId),source=bank.bank(unitId);
  if(!unit||!source)throw Error('Missing unit '+unitId);
  const questions=new Map(source.questions.map(q=>[q.id,q])),usedWords=new Set(),usedItems=new Set();
  const get=id=>{const q=questions.get(id);if(!q||q.unitId!==unitId)throw Error('Missing source '+id);if(q.diagram)throw Error('Unsupported figure '+id);return q;};
  const provenance=(q,p)=>({sourceQuestionId:q.id,sourcePart:p||null,sourceId:q.sourceId,sourceGroupId:q.sourceGroupId,source:q.source,bankRevision:q.bankRevision||source.revision,unitId,level:q.level,knowledgePoints:q.knowledgePoints});
  const item=(q,kind,points,prompt,answer,p)=>{
   const key=q.id+(p?':'+p:'');if(usedItems.has(key))throw Error('Repeated question part '+key);usedItems.add(key);
   if(!q.explanation||!String(answer).trim())throw Error('Incomplete source '+q.id);
   return {id:key,prompt:normalizePrompt(prompt),answer,accepted:alternatives(answer),points,kind,explanation:q.explanation,rubric:kind==='text'?q.explanation:'',...provenance(q,p)};
  };
  const sets=plans.map((plan,index)=>{
   const setId=`u${unit.number}-daily-${index+1}`;
   const grammar=plan.grammar.map(id=>{const q=get(id);if(q.type!=='fill')throw Error('Not fill '+id);const i=item(q,'exact',.5,q.prompt,String(q.answer));if((i.prompt.match(/___/g)||[]).length!==1)throw Error('Expected one blank '+id);return i;});
   const expression=plan.expression.map(([id,n])=>{const q=get(id);if(q.originalType!=='translation')throw Error('Not expression '+id);return item(q,'text',1,part(q.prompt,n),part(q.answer,n),n);});
   let passage='';
   const reading=plan.reading.map(id=>{const q=get(id),split=q.prompt.lastIndexOf('\n\n'),p=q.prompt.slice(0,split);if(split<0||passage&&passage!==p||q.type!=='choice'||q.options.length!==4||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)throw Error('Incomplete reading '+id);passage=p;return {...item(q,'choice',1,q.prompt.slice(split+2),'ABCD'[q.answer]),options:q.options};});
   const later=passage+' '+[...grammar,...expression,...reading].map(i=>i.prompt+' '+(i.options||[]).join(' ')).join(' ');
   const available=ctx.window.GrowingEnglishVocabulary[unit.number].filter(w=>!w.optional&&!w.meaning.toLowerCase().includes(w.word.toLowerCase())&&!new RegExp('\\b'+w.word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(later));
   const chosen=[...available.filter(w=>!usedWords.has(w.id)),...available.filter(w=>usedWords.has(w.id))].slice(0,10);
   if(chosen.length!==10)throw Error('Insufficient dictation vocabulary '+unitId);
   const words=chosen.map(w=>{usedWords.add(w.id);return {id:'word-'+w.id,sourceWordId:w.id,unitId,sourceVocabulary:'GrowingEnglishVocabulary',prompt:w.meaning+' ___',answer:w.word,accepted:[w.word],kind:'exact',points:.2,explanation:'按本单元教材词条核对拼写。',rubric:''};});
   return [words,grammar,expression,reading].map((items,n)=>{
    const kind=['words','grammar','expression','reading'][n];
    return {id:setId+'-'+kind,unitId,unitTitle:`Unit ${unit.number} ${unit.title}`,version:1,setId,type:'fill',kind,title:['单词默写','词汇与语法填空','基础表达','阅读理解'][n],items,points:[2,2,2,4][n],...(n===3?{passage,printPassageColumns:plan.printPassageColumns||1}:{}),prompt:(n===3?passage+'\n':'')+items.map(i=>i.prompt+(i.options?'\n'+i.options.join('\n'):'')).join('\n'),answer:items.map(i=>i.answer).join('; '),explanation:items.map(i=>i.explanation).join('\n')};
   });
  });
  out[unitId]={unitId,title:`Unit ${unit.number} ${unit.title}`,version:1,sourceRevision:source.revision,sets};
 }
 return out;
}
if(require.main===module){const out=generate();fs.writeFileSync(path.join(root,'learning-ui/src/english-daily-units.json'),JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([id,c])=>[id,c.sets.length]))));}
module.exports={generate,part,normalizePrompt};
