import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const require=createRequire(import.meta.url);
const web='../../app/src/main/assets/web/app-design/';
const chapters=require(web+'physics-lower.js');
const banks=require(web+'trial-source-bank.js');

test('八下课堂按知识点保留概念、考点、易错点、复述和原题库映射',()=>{
  assert.deepEqual(chapters.map(c=>[c.number,c.nodes.length]),[[6,7],[7,7],[8,7],[9,10],[10,7]]);
  const ids=new Set();
  for(const chapter of chapters){
    assert.equal(chapter.conceptVideo,true);
    for(const node of chapter.nodes){
      assert.ok(!ids.has(node.id));
      ids.add(node.id);
      assert.equal(node.chapter,chapter.id);
      assert.ok(node.recall && node.criterion && node.textbook.conclusion);
      for(const k of ['concepts','examPoints','mistakes']) assert.ok(node.textbook[k].length);
      assert.ok(!('example' in node));
      for(const k of ['comparison','guideLabel','observe','sections']) assert.ok(!(k in node.textbook));
    }
    for(const q of banks.bank(chapter.id).questions){
      assert.ok(chapter.nodes.some(n=>n.id===q.topic),q.id);
    }
  }
});

test('旧八下链接仍由支持原题库和嵌入视频的课堂处理',()=>{
  const script=new vm.Script(readFileSync(new URL(web+'student-pages.js',import.meta.url),'utf8'));
  for(const id of [...chapters.map(c=>c.id),'physics-8b-99']){
    const location=new URL('https://example.test/physics-course.html?chapter='+id+'&ui=legacy');
    const window={addEventListener(){}};
    const document={readyState:'loading',currentScript:{src:'https://example.test/student-pages.js'},
      createElement:()=>({}),head:{appendChild(){}},addEventListener(){}};
    script.runInNewContext({window,document,location,URL,URLSearchParams});
    assert.equal(window.GrowingStudentPages.registerLegacy(()=>{}),id!=='physics-8b-99');
  }
});
