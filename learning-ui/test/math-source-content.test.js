import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
import {radicalMath} from '../src/course-math.js';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const B=require(dir+'math-source-bank.js'),F=require(dir+'math-source-figures.js'),R=require(dir+'math-source-review.js');
const katex=require('../../app/src/main/assets/web/cloud/vendor/katex/katex.min.js');
test('all original questions have native, compilable math and eighty application questions retain 6/3/1',()=>{
 let count=0,application=0,formulas=0;
 for(const unit of Object.keys(B.units)){
  const bank=B.bank(unit);assert.equal(R.validateBank(bank),true);
  for(const q of bank.questions){
   count++;application+=Number(q.application);assert.ok(['choice','fill','solution'].includes(q.type));
   for(const value of [q.prompt,...q.options,q.answer,q.explanation]){
    const text=radicalMath(String(value));assert.doesNotMatch(text,/<img|data:|data-unresolved/);
    const prose=text.replace(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g,'');assert.doesNotMatch(prose,/[\^_]\{[^}]*\}/);
    for(const m of text.matchAll(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g)){
     assert.doesNotThrow(()=>katex.renderToString(m[1]??m[2],{throwOnError:true,strict:'error'}),q.id+' '+m[0]);formulas++;
    }
   }
   if(q.prompt.includes('如图')||q.prompt.includes('图1所示'))assert.ok(F.render(q),q.id+' needs its original figure');
  }
 }
 assert.equal(application,80);assert.ok(count>application);assert.ok(formulas>200);
});
test('source diagrams are valid, accessible SVG with no bitmap or foreign content',()=>{
 const dom=new JSDOM('<main></main>');
 try{for(const id of F.ids){const root=dom.window.document.querySelector('main');root.innerHTML=F.render(id);assert.ok(root.querySelectorAll('svg').length);assert.equal(root.querySelectorAll('img,image,foreignObject,script').length,0);for(const svg of root.querySelectorAll('svg')){assert.ok(svg.querySelector('title').textContent);assert.equal(svg.getAttribute('role'),'img');assert.doesNotMatch(svg.outerHTML,/NaN|undefined|Infinity/);}}}finally{dom.window.close();}
 assert.ok(F.ids.length>=12);assert.equal(F.render({id:'unrelated'}),'');
});
