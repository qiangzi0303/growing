// Build a local, source-linked lesson archive. No service, learner account or temporary AI session required.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {isDeepStrictEqual as same} from 'node:util';
import sourceBank from '../app/src/main/assets/web/app-design/trial-source-bank.js';
import course from '../app/src/main/assets/web/app-design/physics-data.js';
import {physicsDailyQuestions} from '../learning-ui/src/physics-daily-all.js';
import {sourceFingerprint} from '../learning-ui/src/math-daily-selection.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const web=path.join(root,'app/src/main/assets/web/app-design');
const hash=data=>createHash('sha256').update(data).digest('hex');
const json=x=>JSON.stringify(x,null,2)+'\n';
const text=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const read=p=>JSON.parse(text(p));
const digest=p=>hash(fs.readFileSync(p));
const must=(ok,msg)=>{if(!ok)throw Error(msg)};
function inside(dir,name){
  const file=fs.realpathSync(path.resolve(dir,name));
  must(file.startsWith(path.resolve(dir)+path.sep),'路径越界 '+name);
  return file;
}
function write(file,data){
  if(fs.existsSync(file)&&text(file)===data)return;
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const tmp=file+'.'+randomUUID()+'.tmp';
  fs.writeFileSync(tmp,data,{flag:'wx'});
  fs.renameSync(tmp,file);
}
function index(list,key='id'){
  const map=Object.fromEntries(list.map(r=>[r[key],r]));
  must(Object.keys(map).length===list.length&&list.every(r=>r[key]),'编号重复或缺失 '+key);
  return map;
}
const keys=(obj,items)=>same(Object.keys(obj).sort(),[...items].sort());
const stages=['教材依据','知识原子','前置知识关系','真题关联','封存题目','教学脚本','多角色审核','迁移测试','动画与配音','互动课程'];
const deps=[[],[1],[2],[2,3],[1],[2,3],[6],[5,6,7],[6,8],[4,8,9]];

function graph(atoms,external){
  const order=[],stack=new Set(),edges=[];
  function visit(id){
    if(order.includes(id)||external.includes(id))return;
    must(Object.hasOwn(atoms,id),'前置知识不存在 '+id);
    must(!stack.has(id),'循环依赖 '+[...stack,id].join(' → '));
    stack.add(id);
    for(const [from,reason] of Object.entries(atoms[id].requires)){
      must(reason.trim(),'缺少前置理由 '+id);
      visit(from);
      edges.push({from,to:id,reason});
    }
    stack.delete(id);
    order.push(id);
  }
  Object.keys(atoms).forEach(visit);
  return {order,edges};
}
function excerpt(book,s){
  const block=book.slice(s.from-1,s.to).join('').replace(/\s/g,'');
  const header=book.slice(0,s.from-1).findLast(l=>l.startsWith('## PDF第'));
  must(block.includes(s.contains)&&header==='## PDF第'+s.pdf+'页','教材位置有变化 '+s.id);
  return {...s,excerpt:block};
}
function evidence(config,folder,stage,emitMap){
  const file=name=>inside(folder,name);
  const t=name=>file('teaching/'+name+'.json');
  const load=name=>read(t(name));
  const version=config.acceptedVersion;
  const {unitId,nodeId,title}=config;
  const chapter=course.chapters.find(c=>c.id===unitId);
  const lesson=chapter?.nodes.find(n=>n.id===nodeId);
  must(lesson?.title===title,'课程身份不符');
  const book=text(inside(root,config.book)).split(/\r?\n/);
  const refs=index(config.sources.map(s=>excerpt(book,s)));
  stage({unitId,nodeId,title,book:config.book,edition:config.edition,refs,objective:text(file('teaching/objective.md'))});
  const atoms=index(read(file('production/atoms.json')));
  const checkIds=ids=>must(Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(id=>Object.hasOwn(atoms,id)),'原子关联无效 '+ids);
  must(Object.keys(atoms).length>0,'缺少原子');
  for(const a of Object.values(atoms)){
    must(['name','condition','rule','positive','negative','mistake','check','basis'].every(k=>a[k]?.trim())&&
      a.sources.length&&a.sources.every(k=>Object.hasOwn(refs,k))&&a.requires&&Array.isArray(a.lines),'原子信息不全 '+a.id);
  }
  stage(atoms);
  const external=config.external.map(id=>{
    const node=chapter.nodes.find(n=>n.id===id);
    must(node&&!atoms[id],'外部前置无效 '+id);
    return {id,title:node.title};
  });
  const dag=graph(atoms,config.external);
  stage({...dag,external});
  const bank=sourceBank.bank(unitId);
  const rows=index(bank.questions,'sourceId');
  const links=read(file('production/bank.json'));
  const selected=index(links,'sourceId');
  const native=bank.questions.filter(q=>q.topic===nodeId||q.knowledgePoints?.includes(nodeId));
  for(const q of native)must(selected[q.sourceId],'本知识点有未标注的真题 '+q.id);
  const questions=links.map(link=>{
    const q=rows[link.sourceId];
    must(q?.unitId===unitId&&q.reviewStatus==='verified'&&sourceFingerprint(q)===link.hash,'原题缺失、未审核或版本变化 '+link.sourceId);
    checkIds([...link.direct,...link.related]);
    must(link.direct.length&&link.part.trim()&&q.source.documentId&&q.source.questionNumber,'原题缺少依据 '+q.id);
    const images=(q.questionImages||[]).map(name=>({name,sha256:digest(inside(web,name))}));
    return {...link,id:q.id,topic:q.topic,primary:q.topic===nodeId,tagged:native.includes(q),type:q.type,level:q.level,
      source:q.source,prompt:q.prompt,options:q.options,answer:q.answer,explanation:q.explanation,images};
  });
  for(const g of config.gaps){
    checkIds(g.atoms);
    must(refs[g.source]&&g.questions.every(x=>selected[x]),'缺口证据缺失 '+g.source);
  }
  must(keys(config.practice,lesson.practice.map(q=>q.id)),'普通课堂练习发生变化');
  const practice=lesson.practice.map(q=>({...q,atoms:config.practice[q.id]}));
  practice.forEach(q=>checkIds(q.atoms));
  stage({revision:bank.revision,total:bank.questions.length,native:native.length,questions,practice,gaps:config.gaps});
  const seal=load('seal'),hidden=load('hidden'),bankHash=digest(t('hidden'));
  must(seal.sha256===bankHash&&hidden.length===seal.diagnostic+seal.reserve,'封存题版本不符');
  const original=index(hidden);
  const replacement=config.replacement;
  const issue=replacement?load(replacement+'-reissue'):null;
  const revised=issue?load(replacement+'-pre-draft'):null;
  if(issue)must(original[replacement]&&revised.id===replacement&&issue.item===digest(t(replacement+'-pre-draft')),'替换题版本不符');
  const effective={...original};
  if(revised)effective[replacement]=revised;
  must(keys(config.transfer,Object.keys(effective)),'迁移题映射缺失');
  for(const [id,q] of Object.entries(effective)){
    checkIds(config.transfer[id]);
    must(q.question&&q.key&&q.rubric?.length&&config.transfer[id].length,'缺少评分依据 '+id);
  }
  stage({seal,original,issue,revised,transfer:config.transfer});
  const scripts={};
  for(const v of new Set([...config.versions,'draft'])){
    const src=v==='base'?inside(root,path.resolve(folder,'..',config.baseline,'concept/script.json')):t(v);
    scripts[v]={sha256:digest(src),scenes:read(src)};
  }
  const final=scripts[version],scenes=index(final.scenes,'scene');
  const ranges={};
  for(const a of Object.values(atoms)){
    ranges[a.id]=a.lines.map(ref=>{
      const [,scene,i,j]=/^([\w-]+):(\d+)-(\d+)$/.exec(ref)||[];
      const lines=scenes[scene]?.lines;
      must(lines&&+i>=1&&+i<=+j&&+j<=lines.length,'旁白定位错误 '+a.id+' '+ref);
      return {scene,first:+i,last:+j,quotes:lines.slice(+i-1,+j).map(l=>l.zh)};
    });
  }
  stage({version,scripts,ranges});
  const reviews=[];
  for(const v of Object.keys(scripts).filter(v=>v!=='base')){
    for(const role of ['teacher','physics']){
      const r=load(v+'-'+role);
      must(r.version===v&&r.script===scripts[v].sha256,'审稿版本不符 '+v+' '+role);
      if(v===version)must(r.pass===true&&!r.issues.some(i=>i.required),'定稿审核未通过 '+role);
      reviews.push(r);
    }
  }
  stage(reviews);
  const accepted=load('accepted'),timelineFile=file('concept/script.json');
  must(accepted.version===version&&accepted.bank===bankHash&&accepted.script===digest(timelineFile)&&
    same(read(timelineFile),final.scenes),'P0 放行记录与成片讲稿不符');
  const resolution=issue?load(version+'-R-resolution'):null;
  if(issue)must(issue.script===final.sha256&&resolution.passed===true&&resolution.invalidated===replacement+'-original'&&
    resolution.replacement.id===replacement&&resolution.lockedGrades.find(r=>r.id===replacement)?.pass===false,'替换题裁定不完整');
  const rounds=[];
  must(config.versions.at(-1)===version,'迁移测试必须包括当前定稿');
  for(const v of config.versions){
    for(const group of (v===version?['D','R']:['D'])){
      const tag=v+'-'+group,packet=load(tag+'-issued'),result=load(tag+'-result');
      const answers=index(result.results),lines=scripts[v].scenes.flatMap(s=>s.lines.map(l=>l.zh));
      const ids=Object.keys(effective).filter(id=>id.startsWith(group));
      must(ids.length===(group==='D'?seal.diagnostic:seal.reserve),'题组数量不符 '+tag);
      must(same(packet,result.issued)&&packet.bank===bankHash&&packet.script===scripts[v].sha256&&
        keys(answers,ids)&&Date.parse(packet.utc)>=Date.parse(seal.utc),'试答版本或题号不符 '+tag);
      const outcomes=ids.map(id=>{
        const a=id===replacement?resolution.replacement:answers[id];
        const grade=group==='R'&&resolution&&id!==replacement?resolution.lockedGrades.find(r=>r.id===id):a.judgement;
        must(grade?.id===id&&grade.reason&&a.answer&&a.quotes.every(q=>lines.includes(q)),'评分或引文不符 '+tag+' '+id);
        const passed=grade.pass===true&&a.judgement.pass===true&&a.quotes.length>0&&!a.gap.trim();
        must((id===replacement||passed===a.passed)&&(v!==version||passed),'试答未通过或记录冲突 '+tag+' '+id);
        return {...a,judgement:grade,passed};
      });
      rounds.push({tag,packet,passed:outcomes.filter(r=>r.passed).length,total:ids.length,outcomes});
    }
  }
  stage({accepted,rounds,resolution,originalReserve:load(version+'-R-result')});
  const timeline=read(file('concept/build/timeline.json'));
  const js=text(file('concept/build/timeline.js')).trim();
  must(same(timeline,JSON.parse(js.replace(/^window\.TIMELINE\s*=/,'').replace(/;$/,''))),'播放器时间线与配音版本不符');
  const timed=index(timeline.scenes);
  must(same(timeline.scenes.map(s=>s.id),Object.keys(scenes)),'分幕顺序不符');
  for(const [id,s] of Object.entries(timed)){
    must(same(s.lines.map(l=>l.zh),scenes[id].lines.map(l=>l.zh))&&s.lines.every(l=>l.start<l.end&&l.start>=s.start&&l.end<=s.end+.01),'配音时间线不符 '+id);
  }
  const hashes=names=>Object.fromEntries(names.map(name=>[name,digest(file(name))]));
  const media=hashes(['episode.json','anim.js','storyboard.md','pron.json','build/timeline.js','build/timeline.json','build/mix.wav'].map(n=>'concept/'+n));
  const intervals=Object.fromEntries(Object.entries(ranges).map(([id,rs])=>[id,rs.map(r=>{
    const lines=timed[r.scene].lines;
    return {scene:r.scene,start:lines[r.first-1].start,end:lines[r.last-1].end};
  })]));
  stage({duration:timeline.duration,media,intervals});
  const source=text(file('concept/questions.js'));
  const daily=JSON.parse(source.split('const endQuestions=')[1].trim().replace(/;$/,''));
  const fresh=physicsDailyQuestions(bank,{subject:'physics',unitId,nodeId,title});
  must(fresh.length===4&&daily.length===4&&keys(config.daily,daily.map(q=>q.sourceId)),'片尾题数量或映射不符');
  const fingerprint=createHash('sha256').update(JSON.stringify(daily,null,2));
  daily.forEach((q,i)=>{
    const current=fresh[i];
    for(const k of ['id','sourceId','sourceQuestionId','sourceContentFingerprint','sourcePart','type','prompt','answer','rubric','points','explanation']){
      must(same(q[k],current[k]),'每日一练与样片不一致 '+q.id+' '+k);
    }
    must(q.nodeId===nodeId&&q.unitId===unitId&&q.lesson===title&&selected[q.sourceId]?.hash===q.sourceContentFingerprint&&
      rows[q.sourceId].id===q.sourceQuestionId&&timeline.scenes[q.scene]&&
      (q.type!=='choice'||same(q.options,current.options))&&q.images.length===(current.questionImages||[]).length,'片尾来源不符 '+q.id);
    q.images.forEach((name,j)=>{
      const img=fs.readFileSync(file('concept/'+name));
      must(hash(img)===digest(inside(web,current.questionImages[j])),'题图已变化 '+name);
      fingerprint.update(img);
    });
    checkIds(config.daily[q.sourceId]);
  });
  const revision=fingerprint.digest('hex').slice(0,16);
  must(source.includes('const dailyRevision="'+revision+'"'),'片尾题版本已变化');
  const entries=[...text(file('concept/index.html')).matchAll(/(?:src|href)="([^"]+)"|url\(([^)]+)\)/g)].map(m=>m[1]||m[2]);
  // The standalone player works over file://. Export only public teaching metadata.
  if(entries.includes('diagnosis-map.js')){
    const map={revision,daily:config.daily,atoms:Object.fromEntries(Object.values(atoms).map(a=>[
      a.id,{name:a.name,requires:Object.keys(a.requires),clips:intervals[a.id]}
    ]))};
    const version=hash(json(map)+digest(file('concept/diagnosis.js'))).slice(0,16);
    const output='const diagnosisMap='+json({...map,version}).trimEnd()+';\n';
    const target=path.join(folder,'concept/diagnosis-map.js');
    if(emitMap)write(target,output);
    must(fs.existsSync(target)&&text(file('concept/diagnosis-map.js'))===output,'诊断索引待更新，请用 resume --reason 记录变更');
  }
  if(entries.includes('recall-voice.js'))entries.push('recall-pcm.js');
  const assets=hashes(['index.html',...entries].map(n=>'concept/'+n));
  const coverage=Object.values(atoms).map(({id,name})=>{
    const matches=map=>Object.keys(map).filter(k=>map[k].includes(id));
    return {id,name,intervals:intervals[id],direct:questions.filter(q=>q.direct.includes(id)).map(q=>q.sourceId),
      related:questions.filter(q=>q.related.includes(id)).map(q=>q.sourceId),practice:matches(config.practice),
      daily:matches(config.daily),transfer:matches(config.transfer),gaps:config.gaps.filter(g=>g.atoms.includes(id)).map(g=>g.source)};
  });
  stage({revision,assets,daily:daily.map(q=>({...q,atoms:config.daily[q.sourceId],replay:timeline.scenes[q.scene].id})),coverage});
}

const names=arr=>arr.length?arr.join('、'):'—';
const stamp=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':');
function report([source,atoms,dag,bank,tests,scripts,reviews,results,media,app]){
  const rows=app.coverage;
  const n=field=>rows.filter(r=>r[field].length).length;
  const out=['# '+source.title+' · 教学覆盖与制作档案',
    '[打开样片](../concept/index.html)　｜　[查看档案操作方法](操作说明.md)',
    '## 先看结论',
    '本课有 '+rows.length+' 个知识原子。旁白涉及 '+n('intervals')+' 个，所选题库题直接考查 '+n('direct')+' 个，片尾四题涉及 '+n('daily')+' 个，P0 迁移题涉及 '+n('transfer')+' 个。这里统计知识覆盖，不能推断孩子已经掌握。',
    '第四章共 '+bank.total+' 道题。已关联所有含本知识点标签的 '+bank.native+' 道（其中主标签 '+bank.questions.filter(q=>q.primary).length+' 道），另精选 '+(bank.questions.length-bank.native)+' 道跨点题，来自 '+new Set(bank.questions.map(q=>q.source.documentId)).size+' 份资料。按来源题 ID 去重，四道片尾题是其中的选用或改编，未重复计数。题库含单元卷和专题练习。未重新审阅原卷，其他知识点未穷尽。',
    '### 需要补讲或补测的内容',
    ...bank.gaps.map(g=>'- '+g.source+' · '+names(g.atoms)+'　'+g.note+'（'+names(g.questions)+'）'),
    ...['intervals','direct','daily','transfer'].map((k,i)=>'- '+['缺少旁白','所选真题未直接考查','片尾未单独覆盖','迁移题未覆盖'][i]+'　'+names(rows.filter(r=>!r[k].length).map(r=>r.id+' '+r.name))),
    '## 覆盖表',
    '每行按关联题号统计，同题可考多个原子。括号内只在解析或情境中涉及。片尾列为显示顺序，课堂列为节点自带练习的顺序。时间取对应旁白首句，精确起止见第九阶段。',
    '| 原子 | 对应旁白 | 题库直接（间接） | 课堂 | 片尾 | P0 诊断与保留题 |','|---|---|---|---|---|---|',
    ...rows.map(r=>'| '+[r.id+' '+r.name,names(r.intervals.map(t=>stamp(t.start))),r.direct.length+'（'+r.related.length+'）',names(r.practice.map(k=>bank.practice.findIndex(q=>q.id===k)+1)),names(r.daily.map(k=>app.daily.findIndex(q=>q.sourceId===k)+1)),names(r.transfer)].join(' | ')+' |'),
    '## 前置知识与学习顺序',dag.external.map(e=>e.title+'（'+e.id+'）').join('、')+' → '+dag.order.map(id=>id+' '+atoms[id].name).join(' → '),
    '以上是一种可行顺序。各项实际依赖以“前置”一栏为准，单次答错不能直接判定前置知识未掌握。',
    '~~~mermaid','flowchart TD',...dag.external.map(e=>e.id.replaceAll('-','_')+'["'+e.title+'"]'),
    ...rows.map(r=>r.id+'["'+r.id+' '+r.name+'"]'),...dag.edges.map(e=>e.from.replaceAll('-','_')+' --> '+e.to),'~~~'];
  for(const id of dag.order){
    const a=atoms[id],r=rows.find(x=>x.id===id);
    out.push('### '+id+'　'+a.name,a.rule,'- 适用条件　'+a.condition,'- 前置　'+Object.entries(a.requires).map(([k,v])=>k+' '+v).join(' '),
      '- 正例　'+a.positive,'- 反例或对照　'+a.negative,'- 易错　'+a.mistake,'- 如何检查　'+a.check,
      '- 教材　'+names(a.sources)+' · '+a.basis,'- 直接考查　'+names(r.direct),'- 间接涉及　'+names(r.related),
      ...r.intervals.map((s,i)=>'- '+stamp(s.start)+'–'+stamp(s.end)+'　'+s.scene+'　“'+scripts.ranges[id][i].quotes.join('')+'”'));
  }
  out.push('## 教材依据',source.edition+'　'+source.book+'。行号从 1 开始，摘录合并了换行和空格。T5 为表格，数值与液体按原表配对。');
  for(const s of Object.values(source.refs))out.push('### '+s.id+'　印刷页 '+s.page+' · PDF 页 '+s.pdf+' · 索引 '+s.from+'–'+s.to,'> '+s.excerpt);
  out.push('## 片尾四题','这里按片尾实际题面标注，题源的其他小问不计入。题库列要求原题直接设问，片尾列也包含解题所用条件。');
  for(const [i,q] of app.daily.entries()){
    out.push('### 第 '+(i+1)+' 题　'+q.sourceId+' · '+names(q.atoms),q.prompt,
      '来源处理　'+q.sourcePart+'　回看幕为 '+q.replay+'。');
  }
  out.push('## 题库来源与小问索引','题库版本 '+bank.revision+'。下列编号为 sourceId，完整题号、内容指纹、题图路径及原解析见第 4 阶段。');
  for(const q of bank.questions)out.push('### '+q.sourceId+'　'+q.source.title+' · '+q.source.questionNumber,
    (q.primary?'主标签':q.tagged?'次标签':'跨点精选')+' · '+q.topic+' · '+names(q.direct)+(q.related.length?' · 间接 '+names(q.related):''),'题干节选　'+q.prompt.replace(/\s+/g,' ').slice(0,88),'关联依据　'+q.part);
  out.push('## P0 衔接',reviews.length+' 份审稿记录，定稿 '+scripts.version+'。下列数据来自已有 AI 试答，已公开的题目不能再次充当新盲题。',
    ...results.rounds.map(r=>'- '+r.tag+'　'+r.passed+'/'+r.total+'　未过题号 '+names(r.outcomes.filter(a=>!a.passed).map(a=>a.id))));
  if(tests.revised)out.push('原 '+tests.revised.id+' 因歧义作废，上表按独立复答的修订题计分，原始记录与裁定并存。');
  return out.map((line,i)=>i&&(!/^(?:[-|]|\d+\. )/.test(line)||!/^[-|0-9]/.test(out[i-1]))?'\n'+line:line).join('\n').replace(/~~~mermaid[\s\S]*?~~~/g,s=>s.replaceAll('\n\n','\n'))+'\n';
}

function impact(id,records){
  const [,atoms,graph,,,,,,,app]=records;
  must(Object.hasOwn(atoms,id),'原子不存在 '+id);
  const affected=new Set([id]);
  for(const key of graph.order)if(Object.keys(atoms[key].requires).some(k=>affected.has(k)))affected.add(key);
  const rows=app.coverage.filter(r=>affected.has(r.id));
  const union=k=>[...new Set(rows.flatMap(r=>r[k]))];
  return {target:id,prerequisites:atoms[id].requires,affected:[...affected],reviewScenes:[...new Set(union('intervals').map(s=>s.scene))],
    reviewQuestions:union('direct'),daily:union('daily'),transfer:union('transfer'),lines:records[5].ranges[id]};
}

export function run(folder,mode='status',{until=10,reason='',atom}={}){
  const lesson=inside(root,folder),dir=inside(lesson,'production');
  const file=path.join(dir,'制作进度.json');
  const prior=fs.existsSync(file)?read(file):{stages:[]};
  const save=mode==='resume',done=[],records=[],changes=[];
  let recipe;
  must(['status','resume','impact'].includes(mode)&&Number.isInteger(until)&&until>=1&&until<=10,'参数无效');
  const checkpoint=(status,message='')=>{
    if(!save)return;
    const pending=stages.slice(done.length).map((name,i)=>({step:done.length+i+1,name,status:i===0&&status==='blocked'?'blocked':'pending',
      previous:prior.stages[done.length+i]?.version||prior.stages[done.length+i]?.previous||null}));
    const state={status,message,next:done.length<10?done.length+1:null,stages:[...done,...pending]};
    if(status==='complete'){
      const revision=hash(json([recipe,done.map(s=>s.version)]));
      const record='archive/revisions/'+revision+'.json';
      const target=path.join(dir,record);
      if(!fs.existsSync(target))write(target,json({recipe,stages:done}));
      else{
        const stored=read(inside(dir,record));
        must(hash(json([stored.recipe,stored.stages.map(s=>s.version)]))===revision,'归档版本记录不符');
      }
      Object.assign(state,{revision,record});
    }
    write(file,json(state));
  };
  const pause=Symbol();
  try{
    recipe=read(inside(dir,'lesson.json'));
    evidence(recipe,lesson,data=>{
      const i=done.length,name=stages[i],step=i+1;
      const encoded=json(data),version=hash(encoded),rel='archive/'+String(step).padStart(2,'0')+'-'+name+'/'+version+'.json';
      const target=path.join(dir,rel);
      const cached=fs.existsSync(target);
      if(cached)must(digest(inside(dir,rel))===version,'快照损坏 '+rel);
      const old=prior.stages[i],was=old?.version||old?.previous;
      const changed=!cached||was!==version||old?.status!=='done';
      if(changed)changes.push(step);
      if(save&&!cached){
        must(!was||reason.trim(),'源内容已变化，请用 --reason 说明改动');
        write(target,encoded);
      }
      const dependencies=Object.fromEntries(deps[i].map(n=>[n,done[n-1].version]));
      const item={step,name,status:'done',version,file:rel,dependencies};
      if(changed){
        item.reason=reason||(!was?'首次归档':'从已有版本恢复');
        item.savedAt=new Date().toISOString();
        if(was&&was!==version)item.previous=was;
      }else Object.assign(item,{reason:old.reason,savedAt:old.savedAt,...old.previous&&{previous:old.previous}});
      done.push(item);
      records.push(data);
      if(save&&changed&&step<10)checkpoint('paused');
      if(step===until&&step<10)throw pause;
    },save&&(!prior.stages.length||!!reason.trim()));
    const md=report(records),reportPath=path.join(dir,'教学覆盖.md');
    if(save){
      write(reportPath,md);
      checkpoint('complete');
    }
    if(mode==='impact')return impact(atom,records);
    const reportCurrent=fs.existsSync(reportPath)&&text(reportPath)===md;
    const expected=hash(json([recipe,done.map(s=>s.version)]));
    const current=save||(!changes.length&&prior.status==='complete'&&same(prior.stages,done)&&reportCurrent&&
      prior.revision===expected&&prior.record==='archive/revisions/'+expected+'.json'&&
      fs.existsSync(path.join(dir,prior.record))&&same(read(inside(dir,prior.record)).recipe,recipe));
    return {status:current?'complete':'stale',changes,reportCurrent,stages:done.length,atoms:records[9].coverage.length,
      native:records[3].native,linked:records[3].questions.length,rounds:records[7].rounds.map(r=>r.tag+' '+r.passed+'/'+r.total)};
  }catch(error){
    if(error===pause){
      checkpoint('paused');
      return {status:'paused',next:done.length+1,changes};
    }
    const msg=(stages[done.length]||'报告')+' · '+error.message;
    checkpoint('blocked',msg);
    throw Error(msg);
  }
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [, ,mode,dir,...args]=process.argv;
  const option=(key,def)=>args.includes(key)?args[args.indexOf(key)+1]:def;
  try{
    const result=run(dir,mode,{until:Number(option('--until',10)),reason:option('--reason',''),atom:args[0]});
    console.log(JSON.stringify(result,null,2));
    if(result.status==='stale')process.exitCode=2;
  }catch(e){console.error(e.message.split('data:')[0].slice(0,300));process.exitCode=1;}
}
