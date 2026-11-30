import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),d='../../app/src/main/assets/web/app-design/';
const S=require(d+'math-source-session.js'),R=require(d+'math-source-review.js'),T=require(d+'course-tools.js');
const revision='jiangnanhui-trial-20261130-v1';
const q={id:'trial-test-1',topic:'phy-source',type:'choice',options:['振动','温度'],answer:0,prompt:'声音产生的原因',explanation:'声音由物体振动产生。',source:{title:'试卷'},level:'basic',application:true,reviewStatus:'verified',minutes:2,signature:'test-1'};
const bank={unit:'physics-8a-01',subject:'physics',revision,variableCount:true,nodes:['phy-source','phy-medium'],questions:[q]};
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};}
test('trial accepts actual counts including empty nodes, and preserves concept and time during migration',()=>{
 const st=storage(),key='growing-physics-lessons-v1';
 st.setItem(key,JSON.stringify({version:1,topics:{'phy-source':{draft:'概念复述',self:[],attempts:[],seen:true,bestQuiz:3,practice10:{best:10}},other:{draft:'保留',self:[],attempts:[]}},tools:T.empty(),pomodoro:{'physics-8a-01':{rounds:[]}}}));
 assert.equal(R.validateBank(bank),true);
 const s=S.create({storage:st,unit:bank.unit,bank,tools:T});
 assert.equal(st.getItem(S.KEY),null);assert.equal(s.read().topics['phy-source'].draft,'概念复述');
 assert.equal(s.read().topics['phy-source'].bestQuiz,undefined);assert.equal(s.read().topics.other.draft,'保留');
 assert.ok(s.read().pomodoro['physics-8a-01']);
 s.scope('a',[q]);s.submit('a',[q],[{id:q.id,type:'choice',choice:0,passed:true}]);
 assert.equal(s.read().topics['phy-source'].practiceRound.total,1);
 assert.equal(s.read().topics['phy-source'].sourceRevision,revision);
 assert.throws(()=>s.submit('empty',[],[]),/题组|至少|有效/);
 const before=st.getItem(key);S.create({storage:st,unit:bank.unit,bank,tools:T});assert.equal(st.getItem(key),before);
});
