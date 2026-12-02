import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
import {courseSolutionHtml} from '../src/course-solution.js';
const require=createRequire(import.meta.url),formatter=require('../../platform-web/math-format.js');

test('the coordinate proof is grouped by subquestion with readable aligned derivation',()=>{
 const q=require('../../app/src/main/assets/web/app-design/math-source-bank.js').bank('math-8a-04').questions.find(q=>q.id==='ms26-19-26-1');
 const doc=new JSDOM(courseSolutionHtml(q.explanation,formatter)).window.document;
 assert.deepEqual([...doc.querySelectorAll('.solution-part-label')].map(el=>el.textContent),['（1）','（2）','（3）']);
 assert.ok(doc.querySelectorAll('.solution-paragraph').length>=8);
 assert.ok(doc.querySelectorAll('.solution-equation').length>=3);
 assert.match(doc.querySelector('.solution-part:last-child').textContent,/等式成立/);
 const chain=[...doc.querySelectorAll('annotation')].find(el=>el.textContent.includes('HA^2'));
 assert.match(chain.textContent,/\\begin\{aligned\}/);
 assert.match(chain.textContent,/&=4mn\+32\\\\&=0/);
 assert.match(chain.textContent,/\\\\&\\quad \{\}-2\(m-n\+4\)\^2/);
 assert.ok(doc.querySelectorAll('mfrac').length>=2);
 assert.equal(doc.querySelector('.math-format-error'),null);
});

test('coordinates, decimals, references and multiline LaTeX remain intact',()=>{
 const formula=String.raw`\begin{aligned}x&=1.25\\y&=\frac{2}{3}\end{aligned}`;
 const text=String.raw`（1）取点\((-1,2)\)，由 f(1) 得1.25。\[${formula}\]（2）说明\(\text{甲。乙；丙}=x\)。`;
 const doc=new JSDOM(courseSolutionHtml(text,formatter)).window.document;
 assert.equal(doc.querySelectorAll('.solution-part-label').length,1); // No boundary before (2): keep prose conservative.
 assert.ok(doc.body.textContent.includes('1.25'));
 assert.deepEqual([...doc.querySelectorAll('annotation')].map(el=>el.textContent),['(-1,2)',formula,String.raw`\text{甲。乙；丙}=x`]);
 assert.equal(doc.querySelector('.math-format-error'),null);
});

test('unsafe text is escaped and malformed math retains the existing error fallback',()=>{
 const doc=new JSDOM(courseSolutionHtml('<img src=x onerror=alert(1)>。\\(x=1\\)',formatter)).window.document;
 assert.equal(doc.querySelector('img'),null);
 assert.match(doc.body.textContent,/<img/);
 assert.match(courseSolutionHtml('说明\\(x=1',formatter),/math-format-error/);
 assert.equal(courseSolutionHtml('<script>',null),'&lt;script&gt;');
});
