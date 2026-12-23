// 从项目根运行。只读正式课程，init 仅新建清单，不更新既有文件。
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import physics from '../../../../growing/app/src/main/assets/web/app-design/physics-data.js';
import banks from '../../../../growing/app/src/main/assets/web/app-design/trial-source-bank.js';
import {physicsDailyQuestions} from '../../../../growing/learning-ui/src/physics-daily-all.js';
import {visibleDailySource} from '../../../../growing/learning-ui/src/math-daily-source-selector.js';

const fingerprint = x => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,24);
const data = physics.allVolumes ?? physics;
const stages = ['图文','复述','疑问','应用练习','每日一练','概念视频','片头','片尾与诊断','接入','验收'];
const normalize = s => String(s || '').normalize('NFKC').replace(/\s+/g,'');
const origins = q => [q.source,...(q.sourceAliases || [])];
const jnh = s => s?.title && s.questionNumber != null && normalize(s.questionNumber) &&
  /^\d+$/.test(s.documentId) && /^https?:\/\/(?:www\.)?szzx100\.cn\/Item\/(\d+)\.aspx$/i.exec(s.url)?.[1] === String(s.documentId);
const keys = q => [q.id && 'id:'+q.id,q.sourceId && 'source:'+q.sourceId,
  q.signature && 'sig:'+q.signature,q.prompt && 'text:'+normalize(q.prompt),
  ...origins(q).filter(s=>s?.documentId && s.questionNumber!=null)
    .map(s=>'origin:'+s.documentId+'/'+normalize(s.questionNumber))].filter(Boolean);

function candidates(bank, context, daily) {
  const reserved = new Set();
  for (const item of daily) {
    const original = bank.questions.find(q=>q.id===item.sourceQuestionId);
    if (!original) throw Error('首轮源题无法定位，检查题库和选题配置');
    for (const k of [...keys(original),...keys(item)]) reserved.add(k);
  }
  const result = [];
  for (const q of bank.questions) {
    if (q.subject!=='physics' || q.unitId!==context.unitId || q.reviewStatus!=='verified' ||
        !visibleDailySource(bank,q) || !(q.topic===context.nodeId || q.knowledgePoints?.includes(context.nodeId)) ||
        !q.id || !q.sourceId || !q.prompt || q.answer==null || !q.explanation || keys(q).some(k=>reserved.has(k))) continue;
    const source = origins(q).find(jnh);
    if (!source) continue;
    const {documentId,questionNumber,url} = source;
    result.push({questionId:q.id,sourceId:q.sourceId,documentId,questionNumber,url,
      revision:q.bankRevision || bank.revision,version:fingerprint([q.type,q.prompt,q.options,q.answer,q.explanation,q.diagram,q.questionImages]),
      type:q.type,level:q.level});
  }
  return result;
}

function chapter(unitId) {
  const c = data.chapters.find(x=>x.id===unitId);
  if (!c?.nodes.length) throw Error('请先在物理课程中登记该章和知识点：'+unitId);
  return c;
}

function inspect(c,n,withPair=false) {
  const bank = banks.bank(c.id);
  if (!bank?.questions?.length) throw Error('缺已入库的江南汇原题');
  const ctx = {subject:'physics',unitId:c.id,nodeId:n.id,title:n.title};
  const daily = physicsDailyQuestions(bank,ctx);
  if (daily.length!==4 || new Set(daily.map(q=>q.sourceQuestionId)).size!==4 ||
      daily.some((q,i)=>!q.sourceQuestionId || q.unitId!==c.id || (q.dailyNodeId??q.topic)!==n.id ||
        q.type!==['choice','fill','solution','solution'][i] || q.points!==[2,2,2,4][i])) {
    throw Error('首轮四题来源、归属或分层异常');
  }
  const dailyVersion = fingerprint(daily.map(q=>[q.sourceQuestionId,q.sourceContentFingerprint,q.sourcePart,
    q.prompt,q.options,q.answer,q.explanation,q.rubric,q.questionImages,q.diagram]));
  const result = {unitId:c.id,nodeId:n.id,title:n.title,dailyVersion,dailyIds:daily.map(q=>q.sourceQuestionId)};
  if (!withPair) return result;
  const matches = candidates(bank,ctx,daily);
  return {...result,
    candidates:matches,action:matches.length?'核对原卷归档、题图和考点后选一道':'缺独立配套题，回江南汇按考点补搜'};
}

function ledgerFile(file,init) {
  if (!file || !file.endsWith('.json')) throw Error('需要项目内的 JSON 清单路径');
  const full = path.resolve(file);
  const location = init ? fs.realpathSync(path.dirname(full)) : fs.realpathSync(full);
  const rel = path.relative(fs.realpathSync('.'),location);
  if (path.isAbsolute(rel) || rel.split(path.sep)[0]==='..') throw Error('清单路径越界');
  return full;
}

function status(ledger) {
  const c = chapter(ledger.unitId);
  const rows = c.nodes.map(n=>{
    const saved = ledger.nodes[n.id];
    if (!saved) return {nodeId:n.id,missing:['新增知识点，补清单']};
    const missing = new Set(stages.filter(s=>!saved.evidence?.[s]?.trim()));
    const gaps = [...(saved.gaps || [])];
    try {
      const live = inspect(c,n);
      if (live.dailyVersion!==saved.dailyVersion) {
        gaps.push('首轮未登记或已变更');
        missing.add('每日一练');
        missing.add('片尾与诊断');
      }
      if (saved.mode==='lecture-only') {
        gaps.push('已有正式首轮，待制作含题版本');
        missing.add('片尾与诊断');
      }
    } catch (err) {
      gaps.push(err.message);
      missing.add('每日一练');
      missing.add('片尾与诊断');
    }
    if (gaps.length || missing.size) missing.add('验收');
    return {nodeId:n.id,title:n.title,mode:saved.mode,missing:[...missing],gaps};
  });
  const stale = Object.keys(ledger.nodes).filter(id=>!c.nodes.some(n=>n.id===id));
  return {unitId:c.id,chapterGaps:ledger.gaps,stale,remaining:rows.filter(r=>r.missing.length).length,rows};
}

function run([mode,arg,extra]) {
  if (mode==='status') return status(JSON.parse(fs.readFileSync(ledgerFile(arg,false),'utf8').replace(/^\uFEFF/,'')));
  if (mode==='init') {
    const c = chapter(arg);
    const nodes = Object.fromEntries(c.nodes.map(n=>[n.id,{title:n.title,section:n.section,pages:'',
      dailyVersion:'',mode:'',evidence:Object.fromEntries(stages.map(s=>[s,''])),gaps:[]}]));
    const ledger = {unitId:c.id,title:c.title,edition:'',papers:'',gaps:['待核对配卷、专题与章节覆盖'],nodes};
    fs.writeFileSync(ledgerFile(extra,true),JSON.stringify(ledger,null,2)+'\n',{flag:'wx'});
    return {created:extra,count:c.nodes.length};
  }
  if (mode==='pick'||mode==='daily') {
    const c = chapter(arg), n = c.nodes.find(x=>x.id===extra);
    if (!n) throw Error('该章没有此知识点');
    return inspect(c,n,mode==='pick');
  }
  throw Error('用法：init <unitId> <新清单.json> | daily <unitId> <nodeId> | pick <unitId> <nodeId> | status <清单.json>');
}

try {
  console.log(JSON.stringify(run(process.argv.slice(2)),null,2));
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
