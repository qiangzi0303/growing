import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {run} from './lesson-archive.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const unit=path.join(root,'物理/知识点视频/physics-8a-04/phy-boiling');
if(!fs.existsSync(path.join(unit,'p0-sample'))){
  test.skip('本地档案全流程需要物理制作原稿',()=>{});
}else{
fs.mkdirSync(path.join(root,'.nmai/tmp'),{recursive:true});
const scratch=fs.mkdtempSync(path.join(root,'.nmai/tmp/p1-archive-'));
const sample=path.join(scratch,'sample');
const dir=path.join(sample,'production');
const load=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
const state=()=>load('制作进度.json');
const save=(name,value)=>fs.writeFileSync(path.join(dir,name),JSON.stringify(value,null,2)+'\n');
const resume=()=>run(sample,'resume',{reason:'隔离回归测试'});
fs.cpSync(path.join(unit,'p0-sample'),sample,{recursive:true,
  filter:p=>!['__pycache__','tts','archive','制作进度.json','教学覆盖.md'].includes(path.basename(p))});
fs.mkdirSync(path.join(scratch,'v1/concept'),{recursive:true});
fs.copyFileSync(path.join(unit,'v1/concept/script.json'),path.join(scratch,'v1/concept/script.json'));

test('本地档案全流程',async t=>{
  await t.test('在题库阶段中断，恢复后只新写 5–10，第三次没有改动',()=>{
    assert.equal(run(sample,'resume',{until:4}).next,5);
    const first=state().stages.slice(0,4);
    const result=resume();
    assert.deepEqual(result.changes,[5,6,7,8,9,10]);
    assert.deepEqual(first,state().stages.slice(0,4));
    assert.deepEqual(resume().changes,[]);
    assert.equal(run(sample).status,'complete');
    assert.deepEqual(result.rounds,['base-D 4/6','r1-D 5/6','r2-D 6/6','r2-R 3/3']);
  });
  await t.test('实际题库、片尾截取和作废题互不混计',()=>{
    const archive=n=>load(state().stages[n-1].file);
    const bank=archive(4),app=archive(10);
    assert.equal(bank.questions.length,24);
    assert.equal(bank.questions.filter(q=>q.primary).length,15);
    assert.equal(bank.native,17);
    assert.equal(app.daily.length,4);
    assert.ok(!app.daily[2].atoms.includes('A04'));
    assert.ok(bank.questions.find(q=>q.id===app.daily[2].sourceQuestionId).direct.includes('A04'));
    assert.equal(archive(8).resolution.invalidated,'R3-original');
    assert.equal(archive(8).rounds.at(-1).outcomes.length,3);
    assert.deepEqual(app.coverage.filter(r=>!r.direct.length).map(r=>r.id),['A08','A09']);
  });
  await t.test('修改一条易错提示，保留旧版，音画与讲稿不重写',()=>{
    const before=state(),list=load('atoms.json');
    list.find(a=>a.id==='A07').mistake+='（测试）';
    save('atoms.json',list);
    assert.deepEqual(run(sample).changes,[2]);
    assert.deepEqual(resume().changes,[2]);
    const after=state();
    assert.notEqual(after.revision,before.revision);
    assert.equal(load(before.record).stages[1].version,before.stages[1].version);
    assert.equal(load(before.stages[1].file).A07.mistake.includes('测试'),false);
    assert.equal(after.stages[8].version,before.stages[8].version);
    const impact=run(sample,'impact',{atom:'A07'});
    assert.ok(impact.affected.includes('A09')&&!impact.affected.includes('A03'));
    assert.equal(impact.lines[0].scene,'match');
  });
  await t.test('诊断索引失配时阻止通过，按讲稿恢复，规则变化只更新互动课程',()=>{
    const file=path.join(sample,'concept/diagnosis-map.js');
    const rules=path.join(sample,'concept/diagnosis.js');
    const original=fs.readFileSync(file,'utf8');
    fs.writeFileSync(file,'const diagnosisMap={};');
    assert.throws(()=>run(sample),/诊断索引待更新/);
    assert.equal(resume().status,'complete');
    assert.equal(fs.readFileSync(file,'utf8'),original);
    fs.appendFileSync(rules,'\n// test revision\n');
    assert.deepEqual(resume().changes,[10]);
    assert.notEqual(fs.readFileSync(file,'utf8'),original);
    assert.equal(run(sample).status,'complete');
  });
  await t.test('循环依赖阻断，纠正后续跑',()=>{
    const atoms=load('atoms.json');
    atoms[0].requires.A10='模拟循环';
    save('atoms.json',atoms);
    assert.throws(resume,/循环依赖/);
    assert.equal(state().next,3);
    assert.equal(state().status,'blocked');
    delete atoms[0].requires.A10;
    save('atoms.json',atoms);
    assert.equal(resume().status,'complete');
  });
  await t.test('原题指纹、讲稿、替换题、时间线或快照失配都不能放行',()=>{
    for(const [name,pattern] of [
      ['bank.json',/原题缺失/],['../teaching/r2.json',/审稿版本/],
      ['../teaching/R3-pre-draft.json',/替换题版本/],['../concept/build/timeline.json',/时间线/],
      [state().stages[3].file,/快照损坏/]
    ]){
      const file=path.join(dir,name),s=fs.readFileSync(file,'utf8');
      let value=s+' ';
      if(name==='bank.json')value=s.replace(/"hash": "[^"]+"/,'"hash": "invalid"');
      if(name.includes('timeline'))value=s.replace('203.158','204.158');
      try{
        fs.writeFileSync(file,value);
        assert.throws(()=>run(sample),pattern);
      }finally{fs.writeFileSync(file,s);}
    }
    assert.equal(run(sample).status,'complete');
  });
});
}
