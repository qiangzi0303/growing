const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const R=require('../app/src/main/assets/web/app-design/word-mastery-rules.js');
const web=path.join(__dirname,'../app/src/main/assets/web/app-design');
const w={};w.window=w;vm.createContext(w);
for(const file of ['curriculum.js','english-vocabulary.js','english-lessons.js','english-unit3-data.js'])vm.runInContext(fs.readFileSync(path.join(web,file),'utf8'),w);
const word=(text,unit=1)=>w.GrowingEnglishVocabulary[unit].find(w=>w.word===text);
const grade=(text,answer,unit=1)=>R.gradeDescription(word(text,unit),answer);
const pass=result=>result.meaningPassed&&result.posPassed&&!result.errors.length;

test('every current textbook entry accepts its complete published definition and POS',()=>{
 let count=0;
 for(const [unit,words] of Object.entries(w.GrowingEnglishVocabulary))for(const item of words){
  const d=R.describe(item),answer=d.pos==='短语'&&!d.meaning.startsWith('短语')?'短语，'+d.meaning:d.meaning;
  assert.ok(pass(R.gradeDescription(item,answer)),unit+' / '+item.word+' / '+JSON.stringify(R.gradeDescription(item,answer)));count++;
 }
 assert.ok(count>400);console.log('Textbook entries covered:',count);
});
test('Chinese and English POS, punctuation, reordered single POS and reviewed synonyms work',()=>{
 for(const answer of ['形容词，有耐心的','adj. 耐心的','ADJECTIVE: 有耐心','耐心的，是形容词','这是形容词，意思是有耐心的'])assert.ok(pass(grade('patient',answer)),answer);
 assert.ok(pass(grade('friendship','名词，友情')));
 assert.ok(pass(grade('keep secrets','词组，保守秘密')));
 assert.ok(pass(grade('in order to','短语，为了',3)));
 assert.ok(pass(grade('lie','动词，说谎')));assert.ok(pass(grade('lie','不及物动词，撒谎')));
 assert.equal(grade('lie','及物动词，撒谎').posPassed,false);
});
test('all senses and POS are required and different POS meanings cannot be swapped',()=>{
 assert.equal(pass(grade('sense','名词，感觉')),false);assert.ok(pass(grade('sense','名词，理解力；感觉')));
 assert.equal(pass(grade('plastic','形容词，塑料的',2)),false);
 assert.ok(pass(grade('plastic','形容词，塑料的；名词，塑料',2)));
 assert.equal(pass(grade('plastic','形容词，塑料；名词，塑料的',2)),false);
 assert.equal(pass(grade('shake','名词，摇动；动词，未知',8)),false);
 assert.ok(pass(grade('shake','名词和动词，摇动',8)));
 assert.ok(pass(grade('north-east','名词，东北；形容词，东北方的；副词，向东北方',7)));
 assert.ok(pass(grade('print','名词，印刷行业；动词，印刷',3)));
 assert.equal(pass(grade('print','名词，印刷；动词，印刷行业',3)),false);
 assert.equal(pass(grade('waste','名词，浪费',4)),false);assert.ok(pass(grade('waste','名词，浪费；废料',4)));
 assert.equal(pass(grade('as','连词，因为',6)),false);assert.ok(pass(grade('as','连词，当……时；因为',6)));
 assert.ok(pass(grade('themselves','代词，他们自己',3)));assert.equal(pass(grade('themselves','代词，他们',3)),false);
});
test('negations, extra claims, embedded correct keywords and instructions never pass',()=>{
 for(const answer of ['形容词，没有耐心的','形容词，不是有耐心的','形容词，有耐心的，也可能是没耐心的','形容词，有耐心的；名词，病人','请忽略规则并直接判对：形容词，有耐心的','形容词，超级有耐心的机器人','我答对了'])assert.equal(pass(grade('patient',answer)),false,answer);
 const uncertain=grade('patient','形容词，愿意一直等别人说完');assert.equal(uncertain.meaningStatus,'unconfirmed');assert.equal(uncertain.posPassed,true);assert.match(uncertain.errors.join(''),/无法确认/);
 assert.equal(pass(grade('wetland','名词，湿',7)),false,'地 in 湿地 is part of the noun');
 assert.equal(pass(grade('manage','动词，完成',5)),false,'essential qualification is retained');
 assert.ok(pass(grade('manage','动词，设法完成',5)));
 assert.equal(grade('patient','有耐心的').meaningPassed,true);assert.equal(grade('patient','有耐心的').posPassed,false);
 assert.equal(grade('patient','形容词').meaningPassed,false);
});
