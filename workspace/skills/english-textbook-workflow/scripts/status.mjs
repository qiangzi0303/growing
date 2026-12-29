// Run from the project root. Only read project course definitions, never student state.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const [scope, lessonId, pointId, ...extra] = process.argv.slice(2);
if (!scope || extra.length) {
  console.error('node status.mjs <册ID | 单元ID [微课ID [要点ID]]>');
  process.exit(2);
}
const repo = fs.existsSync('learning-ui/src/english-daily-practice.js') ? '.' : 'growing';
const web = path.resolve(repo,'app/src/main/assets/web/app-design');
const ui = path.resolve(repo,'learning-ui/src');
const require = createRequire(path.join(web, 'curriculum.js'));
const ctx = vm.createContext({});
ctx.window = ctx;
function local(name) {
  const file = path.resolve(web, name);
  if (!file.startsWith(web + path.sep)) throw Error('课堂资源路径越界');
  return file;
}
function load(name) {
  const file = local(name);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, {filename:name});
}
function exists(name) {
  if (!name) return false;
  const stat = fs.statSync(local(name), {throwIfNoEntry:false});
  return !!stat?.isFile() && stat.size > 0;
}
const print = row => console.log(JSON.stringify(row));
load('curriculum.js');
const selected = Object.values(ctx.GrowingCurriculum.english.terms).flatMap(term =>
  term.units.filter(u => u.id === scope || (!lessonId && u.id.replace(/-\d+$/, '') === scope))
    .map(unit => ({unit, verified:term.verified === true})));
if (!selected.length) {
  console.error('未登记的册或单元，指定微课请使用完整单元 ID');
  process.exit(2);
}
const totals = {scope,units:selected.length,unverified:0,errors:0,words:0,cards:0,lessons:0,
  points:0,demos:0,oralMaterials:0,questions:0,sentences:0,dailyFirst:0,dailyReserve:0};
const ready = selected.filter(({verified}) => verified);
for (const {unit,verified} of selected) if (!verified) {
  print({unit:unit.id,status:'教材目录未核实，跳过内容统计'});
  totals.unverified++;
}
if (ready.length) {
  for (const file of ['english-vocabulary','trial-english-bank','english-lessons','english-unit3-data',
    'english-word-study-data','english-word-study-units-245','english-word-study-units-3678',
    'grammar-scenes/course-registry','grammar-scenes/point-demo-data']) load(file+'.js');
  const registry = ctx.GrowingEnglishPointCourses;
  const demos = ctx.GrowingEnglishPointDemos;
  const sentences = require('./english-sentence-data.js').units;
  const source = require('./jiangnanhui-source-bank.js');
  const videos = require(path.join(ui,'english-lesson-videos.json'));
  const {englishDailyUnits,selectEnglishDaily} = await import(pathToFileURL(path.join(ui,'english-daily-practice.js')));
  const {courseTopic} = await import(pathToFileURL(path.join(ui,'oral-assessment.js')));

  async function checkVideo({id}) {
    if (id !== 'u6-linking') return {id,mp4:exists('english-lesson-videos/'+id+'.mp4'),
      poster:exists('english-lesson-videos/'+id+'.jpg')};
    // LinkingFilm.vue renders the scene and plays a separate audio clip per cue.
    const {reels,reactions} = await import(pathToFileURL(path.join(ui,'linking-script.js')));
    const clips = (name,lines) => lines.map((_,i)=>name+'-'+i+'.mp3');
    const files = [...reels.flatMap((lines,i)=>clips('scene'+i,lines)),
      ...reels.flatMap((_,i)=>clips('help'+i,[0,1,2])),
      ...Object.entries(reactions).flatMap(([name,lines])=>clips(name,lines))];
    return {id,clips:files.length,missingClips:files.filter(f=>!exists('english-lesson-videos/linking/'+f))};
  }

  async function daily(unitId) {
    if (!englishDailyUnits[unitId]) return {issue:'未配置'};
    const result = {};
    try {
      const questions = await selectEnglishDaily([], {unitId});
      result.first = questions[0].setId;
      const next = await selectEnglishDaily([{questions}], {unitId});
      result.reserve = next[0].setId;
    } catch (e) { result.issue = e.message; }
    return result;
  }

  for (const {unit:{id,number,title}} of ready) {
    try {
      // Only the original upper volume has number-keyed vocabulary and lessons.
      const lookup = data => data[id] ?? (/^english-8a-0[1-8]$/.test(id) ? data[number] : undefined);
      const words = lookup(ctx.GrowingEnglishVocabulary) || [];
      const lessons = lookup(ctx.GrowingEnglishLessons) || [];
      const study = ctx.GrowingEnglishWordStudyData;
      const cards = study.units?.[id] ?? (study.unitId === id ? study : null);
      const byId = new Map(cards?.words.map(card => [card.id,card]));
      const missingCards = words.filter(w => {
        const card = byId.get(w.id);
        return !card || !exists(card.art) || !card.example || !card.translation || !card.collocation || !card.scene;
      }).map(w => w.id);
      const issues = [];
      if (!words.length) issues.push('词表缺失或尚未映射');
      if (!lessons.length) issues.push('微课缺失或尚未映射');
      if (!registry.assets[id]) issues.push('缺要点注册');
      for (const file of registry.assets[id] || []) {
        if (file !== '../trial-english-bank.js') load('grammar-scenes/'+file);
      }
      if (id === 'english-8a-01') ctx.GrowingTrialEnglishBank.installLessons(lessons);
      const course = registry.get(id);
      if (course) {
        try { demos.validate(id,course); } catch (e) { issues.push(e.message); }
      }
      const bank = source.bank(id);
      const sets = await daily(id);
      const rows = lessons.filter(l => !lessonId || lessonId === l.id);
      if (lessonId && !rows.length) throw Error('未找到微课 '+lessonId);
      const media = await Promise.all((videos[id] || []).map(checkVideo));
      const topics = sentences[id]?.topics || [];
      const groups = course?.practice.groups || {};
      for (const key of new Set([...Object.keys(groups),...topics.map(t=>t.id)])) {
        if (!lessons.some(l=>l.id===key)) issues.push('未匹配微课 '+key);
      }
      print({unit:id,title,words:words.length,optional:words.filter(w=>w.optional).length,missingCards,
        sourceQuestions:bank?.questions.length||0,applications:bank?.questions.filter(q=>q.application).length||0,
        resources:(bank?.resources||[]).map(r=>[r.documentId,r.resourceType]),daily:sets,media,issues});
      totals.words+=words.length;
      totals.cards+=words.length-missingCards.length;
      if (sets.first) totals.dailyFirst++;
      if (sets.reserve) totals.dailyReserve++;
      for (const l of rows) {
        const points = groups[l.id] || [];
        const steps = course?.lessons[l.id]?.steps || [];
        if (pointId && !points.some(p=>p.id===pointId)) throw Error('未找到要点 '+pointId);
        const count = topics.find(t=>t.id===l.id)?.sentences.length || 0;
        print({unit:id,lesson:l.id,title:l.title,pages:l.pages,points:points.length,steps:steps.length,
          quiz:l.questions.length,recallBasis:!!l.points?.length,sentences:count});
        totals.lessons++;
        totals.sentences+=count;
        for (const [i,p] of points.entries()) {
          if (pointId && p.id!==pointId) continue;
          const step=steps[i], qs=p.questions, fill=qs.filter(q=>q.type==='fill').length;
          const point={id:p.id,title:p.title,review:p.rule,example:step?.sentence,
            steps:[step?.translation,step?.explain],pitfall:p.pitfall};
          const oral=courseTopic('english',id,l,point);
          const missing=['rule','pitfall','sentence','translation','explain'].filter(k=>
            !String((k==='rule'||k==='pitfall'?p:step)?.[k] || '').trim());
          const demo=demos.get(id,l.id,p.id)?.type || null;
          const levels={};
          for (const q of qs) levels[q.level||'未标注']=(levels[q.level||'未标注']||0)+1;
          print({unit:id,lesson:l.id,point:p.id,title:p.title,demo,oralKey:oral.key,missing,
            revision:p.bankRevision||course.bankRevision||null,questions:qs.length,fill,levels});
          totals.points++;
          totals.questions+=qs.length;
          if (demo) totals.demos++;
          if (!missing.length && oral.content.length) totals.oralMaterials++;
        }
      }
    } catch (e) {
      totals.errors++;
      print({unit:id,error:e.message});
      process.exitCode=1;
    }
  }
}
print({summary:totals});
