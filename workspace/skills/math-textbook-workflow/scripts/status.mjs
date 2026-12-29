// Run from the project root. Only read local course sources, never student history.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const require = createRequire(resolve('growing/learning-ui/src/math-daily-all.js'));
const asset = name => require('../../app/src/main/assets/web/app-design/' + name + '.js');
const chapters = asset('math-data').chapters;
const [scope, nodeId, ...extra] = process.argv.slice(2);
const exact = chapters.find(c => c.id === scope);
const units = exact ? [exact] : chapters.filter(c => c.id.slice(0, c.id.lastIndexOf('-')) === scope);
if (!units.length || extra.length || (nodeId !== undefined && !exact?.nodes.some(n => n.id === nodeId))) {
  console.error('用法：node status.mjs <册ID或章ID> [仅指定章时可加知识点ID]');
  console.error('已登记章节：' + chapters.map(c => c.id).join(' '));
  process.exit(2);
}

const {mathDailyQuestions, selectMathDailyQuestions} = await import(pathToFileURL(require.resolve('./math-daily-all.js')));
const {courseTopic} = await import(pathToFileURL(require.resolve('./oral-assessment.js')));
const lectures = require('./math-lesson-video-catalog.json');
const practice = asset('application-practice');
const trial = asset('trial-source-bank'), native = asset('math-source-bank');
const resolveBank = id => trial.bank(id) || native.bank(id);
const figures = asset('math-source-figures');
const figure = q => figures.render(q);

function sources(group, unitId, previous = []) {
  const seen = new Set(previous.map(q => q.sourceQuestionId));
  const prompts = new Set(previous.map(q => q.prompt.replace(/\s/g, '')));
  if (group.length !== 4) throw Error('实际仅选到 ' + group.length + ' 题');
  return group.map((q, i) => {
    const id = q.sourceQuestionId;
    const prompt = q.prompt.replace(/\s/g, '');
    if (q.type !== ['choice','fill','solution','solution'][i] ||
        q.points !== [2,2,2,4][i] || q.level !== (i === 3 ? 'improved' : 'basic'))
      throw Error('第 ' + (i+1) + ' 题题型、分值或层级不符');
    const source = resolveBank(q.sourceUnitId || unitId)?.questions.find(s => s.id === id);
    if (!id || source?.reviewStatus !== 'verified') throw Error('未找到核准原题 ' + id);
    if (!prompt || seen.has(id) || prompts.has(prompt)) throw Error('题干空白或原题重复 ' + id);
    seen.add(id);
    prompts.add(prompt);
    return id;
  });
}

const summary = {nodes:0, practice:0, lectures:0, first:0, retry:0};
for (const unit of units) {
  const unitId = unit.id;
  const bank = resolveBank(unitId);
  for (const node of unit.nodes) {
    if (nodeId && node.id !== nodeId) continue;
    const context = {unitId, nodeId:node.id, subject:'math', title:node.title, resolveBank};
    const row = {unitId, nodeId:node.id, title:node.title,
      oralMaterial:courseTopic('math',unitId,node).content.length,
      missingFields:['review','steps','example','pitfall','recall'].filter(k => !String(node[k] ?? '').trim()),
      lectureVersions:lectures.filter(v => v.unitId === unitId && v.id === node.id).map(v => v.version)};
    summary.nodes++;
    if (row.lectureVersions.length) summary.lectures++;
    try {
      const questions = practice.questions(node, 'math');
      row.practice = questions.length;
      row.levels = {};
      for (const q of questions) row.levels[q.level] = (row.levels[q.level] || 0) + 1;
      summary.practice += row.practice;
    } catch (e) {
      row.practiceError = e.message;
    }
    try {
      const first = mathDailyQuestions(bank, figure, context);
      row.first = sources(first, unitId);
      summary.first++;
      const retry = await selectMathDailyQuestions(bank, [{questions:first}], {context, figure});
      row.retry = sources(retry, unitId, first);
      summary.retry++;
    } catch (e) {
      row[row.first ? 'retryError' : 'firstError'] = e.message;
    }
    console.log(JSON.stringify(row));
  }
}
console.log(JSON.stringify({scope, summary}));
