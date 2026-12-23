// 在配音之后生成四题的本课追问与片段索引。无需审核材料或联网。
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const skill=fileURLToPath(new URL('../',import.meta.url));
const root=path.resolve(skill,'../../..');
function check(ok,msg){if(!ok)throw Error(msg);}
function child(dir,name){
  const p=fs.realpathSync(path.resolve(dir,name));
  check(p.startsWith(dir+path.sep),'目录越界 '+name);
  return p;
}
const dir=child(root,process.argv[2]||'');
const out=child(dir,'concept');
const read=name=>fs.readFileSync(child(dir,name),'utf8').replace(/^\uFEFF/,'');
const json=name=>JSON.parse(read(name));
const format=x=>JSON.stringify(x,null,2)+'\n';
const digest=x=>createHash('sha256').update(x).digest('hex');
const lesson=json('production/lesson.json');
const input=json('production/diagnosis.json');
const source=read('concept/questions.js');
const questions=JSON.parse(source.split('const endQuestions=')[1].trim().replace(/;$/,''));
const hash=createHash('sha256').update(JSON.stringify(questions,null,2));
for(const q of questions){
  check(q.unitId===lesson.unitId&&q.nodeId===lesson.nodeId,'题目与课程不匹配');
  for(const image of q.images)hash.update(fs.readFileSync(child(out,image)));
}
const revision=hash.digest('hex').slice(0,16);
check(source.includes('const dailyRevision="'+revision+'"')&&input.revision===revision,'题组已变，请重新核对追问规则及题图');
const timeline=json('concept/build/timeline.json');
const script=json('concept/script.json');
check(timeline.scenes.length===script.length&&script.every((s,i)=>{
  const scene=timeline.scenes[i];
  return scene.id===s.scene&&scene.lines.length===s.lines.length&&s.lines.every((l,j)=>l.zh===scene.lines[j].zh);
}),'配音时间线与本课旁白不符');
const atoms={};
const id=k=>typeof k==='string'&&/^[A-Za-z][\w-]*$/.test(k)&&!(k in Object.prototype);
for(const a of json('production/atoms.json')){
  check(id(a.id)&&!atoms[a.id]&&a.name&&Array.isArray(a.lines),'无效或重复原子 '+a.id);
  const clips=a.lines.map(ref=>{
    const [,scene,i,j]=/^([\w-]+):(\d+)-(\d+)$/.exec(ref)||[];
    const lines=timeline.scenes.find(s=>s.id===scene)?.lines;
    const start=lines?.[i-1]?.start,end=lines?.[j-1]?.end;
    check(+i<=+j&&start>=0&&end>start&&end<=timeline.duration+.01,'无效的旁白位置 '+ref);
    return {scene,start,end};
  });
  atoms[a.id]={name:a.name,requires:Object.keys(a.requires),clips};
}
const seen=new Set(),visiting=new Set();
function visit(key){
  if(seen.has(key))return;
  check(!visiting.has(key),'前置循环 '+key);
  visiting.add(key);
  for(const parent of atoms[key].requires){
    if(Object.hasOwn(atoms,parent))visit(parent);
    else check(lesson.external?.includes(parent),'未知前置 '+parent);
  }
  visiting.delete(key);seen.add(key);
}
Object.keys(atoms).forEach(visit);

// Only copy the public fields. Never embed drafts, raw answers, review or sealed test files.
const text=s=>typeof s==='string'&&s.trim().length>0;
function safe(s){
  check(text(s),'缺少追问文字');
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
function task([prompt,choices,index,why]){
  check(Array.isArray(choices)&&choices.length===3&&new Set(choices).size===3&&[0,1,2].includes(index),'追问和强化题需要三个不同选项及正确下标');
  return [safe(prompt),choices.map(safe),index,safe(why)];
}
const cards={},rules={};
for(const [key,c] of Object.entries(input.cards)){
  const atom=c.atom||key;
  check(id(key)&&id(atom)&&atoms[atom]?.clips.length,'诊断缺少有效讲解片段 '+key);
  const extension=c.extension===true;
  if(extension)check(text(c.clipLabel),'拓展情境须写明回看的实际原理');
  cards[key]={atom,title:safe(c.title),probe:task(c.probe),practice:task(c.practice),
    extension,clipLabel:c.clipLabel?safe(c.clipLabel):undefined};
}
for(const [key,c] of Object.entries(cards)){
  const parent=input.cards[key].parent;
  if(!parent)continue;
  check(id(parent)&&cards[parent]&&parent!==key&&
    (atoms[c.atom].requires.includes(cards[parent].atom)||(c.extension&&c.atom===cards[parent].atom)),
    '追问与前置关系不符 '+key);
  c.parent=parent;
}
const {daily}=lesson;
check(questions.length===4&&new Set(questions.map(q=>q.sourceId)).size===4&&
  Object.keys(daily).length===4&&Object.keys(input.rules).length===4,'请按四道原题分别标注');
function phrases(list){
  check(Array.isArray(list)&&list.length&&list.every(text),'缺少有效的表达或关键词');
  return list;
}
for(const q of questions){
  const k=q.sourceId,rows=input.rules[k];
  check(typeof k==='string'&&!(k in Object.prototype)&&Array.isArray(daily[k])&&daily[k].length&&
    daily[k].every(a=>Object.hasOwn(atoms,a))&&Array.isArray(rows)&&rows.length,'缺少题目映射 '+k);
  rules[k]=rows.map(r=>{
    const card=cards[r.key];
    check(id(r.key)&&card&&(card.extension||daily[k].includes(card.atom)),'诊断考点与原题不符 '+k);
    const rule={key:r.key,reason:safe(r.reason)};
    if(r.fallback===true)return {...rule,fallback:true};
    if(q.type==='choice'){
      check(Number.isInteger(r.option)&&r.option!==q.answer&&q.options[r.option]!=null,'无效错选 '+k);
      rule.option=r.option;
    }else if(q.type==='fill'){
      check(Number.isInteger(r.blank)&&r.blank>0&&r.blank<=q.answer.split(/[;；]/).length,'空号超出范围 '+k);
      rule.blank=r.blank;rule.accept=phrases(r.accept);
    }else{
      check(r.any||r.missing,'解答题需要文字线索 '+k);
      for(const field of ['any','missing','unless'])if(r[field])rule[field]=phrases(r[field]);
    }
    return rule;
  });
  if(q.type==='choice')check(q.options.every((_,i)=>i===q.answer||rows.some(r=>!r.fallback&&r.option===i)),'缺少错选规则 '+k);
  else check(rows.filter(r=>r.fallback).length===1,'需要一条中性兜底追问 '+k);
  if(q.type==='fill')check(q.answer.split(/[;；]/).every((_,i)=>rows.some(r=>!r.fallback&&r.blank===i+1)),'缺少错空规则 '+k);
}
const header='// Generated by physics-concept-video/scripts/diagnosis.mjs\n';
const engine=fs.readFileSync(path.join(skill,'assets/diagnosis-engine.js'),'utf8');
const code=header+'const diagnosisRules='+format({revision,cards,rules}).trimEnd()+';\n'+engine;
const map={revision,daily,atoms};
const version=digest(format(map)+digest(code)).slice(0,16);
const output='const diagnosisMap='+format({...map,version}).trimEnd()+';\n';
const marker='<!-- lesson-diagnosis -->';
const tags='<script src="diagnosis-map.js"></script><script src="diagnosis.js"></script>';
const html=read('concept/index.html');
const file=path.join(out,'diagnosis.js'),index=path.join(out,'diagnosis-map.js');
const generated=fs.existsSync(file)&&read('concept/diagnosis.js').startsWith(header);
check((html.includes(marker)||html.includes(tags))&&(generated||(!fs.existsSync(file)&&!fs.existsSync(index))),
  '需要新版技能模板，不能覆盖已有手编诊断');
for(const [target,body] of [[file,code],[index,output],[path.join(out,'index.html'),html.replace(marker,tags)]]){
  if(fs.existsSync(target)&&fs.readFileSync(child(out,path.basename(target)),'utf8')===body)continue;
  const temp=target+'.'+process.pid+'.tmp';
  fs.writeFileSync(temp,body,{flag:'wx'});
  fs.renameSync(temp,target);
}
console.log(lesson.nodeId,revision,Object.keys(cards).length+' 组追问与强化题',version);
