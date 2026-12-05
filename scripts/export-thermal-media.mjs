import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync} from 'node:fs';
import {physicsHash} from '../shared/physics-media.mjs';
const require=createRequire(import.meta.url);
const bank=require('../app/src/main/assets/web/app-design/thermal-source-bank.js').bank('physics-8a-04');
const dest=new URL('../../物理/题目讲解/physics-8a-04/',import.meta.url);
mkdirSync(dest,{recursive:true});
writeFileSync(new URL('source-bank.json',dest),JSON.stringify({...bank,questions:await Promise.all(bank.questions.map(async q=>({...q,contentHash:await physicsHash(q)})))},null,2));
console.log(`Exported ${bank.questions.length} canonical questions`);
