import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/',B=require(dir+'math-source-bank.js'),A=require(dir+'math-source-answer.js');
const check=(id,s)=>A.check(B.get('ms26-'+id),s).verdict;
test('native fill-in answers accept arithmetic equivalents and both required coordinate cases',()=>{
 assert.equal(check('05-18-1','sqrt(80)'),'correct');assert.equal(check('02-8-1','2*sqrt(8)'),'correct');
 assert.equal(check('13-1-3','(3.84,2.88)'),'correct');assert.equal(check('13-2-3','(6/5,8/5)'),'correct');
 assert.equal(check('12-11-1','(4,1)或(0,1)'),'correct');assert.equal(check('12-11-1','(4,1)'),'incorrect');
 assert.equal(check('20-11-1','(0.25,-2)'),'correct');assert.equal(check('20-11-1','(0,-2)'),'incorrect');
 assert.equal(check('08-29-1','根号3'),'correct');assert.equal(check('08-29-1','√(3/2)'),'incorrect');
 assert.equal(check('01-4-1','3>=x'),'correct');assert.equal(check('01-4-1','x<3'),'incorrect');
 assert.equal(check('01-11-1','0'),'correct');assert.equal(check('01-11-1','-sqrt(2)'),'correct');assert.equal(check('01-11-1','1'),'incorrect');
 assert.equal(check('08-27-1','±3'),'correct');assert.equal(check('08-27-1','-3或3'),'correct');assert.equal(check('08-27-1','3'),'incorrect');
 assert.equal(check('08-26-1','0'),'correct');assert.equal(check('08-26-1','1'),'incorrect');assert.equal(check('08-26-1','-1'),'incorrect');
 assert.equal(check('08-31-1','1'),'correct');assert.equal(check('08-31-1','-1'),'incorrect');
 assert.equal(check('03-9-1','3'),'correct');assert.equal(check('03-9-1','5'),'incorrect');
 assert.equal(check('04-11-1','4sqrt(2)-2sqrt(6)'),'correct');assert.equal(check('04-11-1','0'),'incorrect');
 assert.equal(check('20-18-1','(0,-5)或(0,5)'),'correct');assert.equal(check('20-18-1','(0,5)'),'incorrect');
 assert.equal(check('20-18-1','(0,5)和(0,5)'),'incorrect');
 assert.equal(check('20-16-1','(3,4);(4,2)'),'correct');assert.equal(check('20-16-1','(4,2);(3,4)'),'incorrect');
 assert.equal(check('20-16-1','(3,4),(4,2)'),'correct');assert.equal(check('20-16-1','点A是三和四'),'pending');
});
test('unanswered and unsupported expressions are not recorded as wrong or executed',()=>{
 assert.equal(check('05-18-1',''),'unanswered');assert.equal(check('05-18-1','四根号五'),'pending');
 for(const s of ['globalThis.test=true','2**3','1/0','√(-1)','9^999','2+'])assert.equal(A.number(s),null);
 assert.equal(A.number('-2^2'),-4);assert.equal(A.number('2*(3+4)'),14);
});
