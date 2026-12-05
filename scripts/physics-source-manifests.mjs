import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {physicsHash} from '../shared/physics-media.mjs';
const require=createRequire(import.meta.url),thermal=require('../app/src/main/assets/web/app-design/physics-thermal.js'),bank=require('../app/src/main/assets/web/app-design/thermal-source-bank.js').bank('physics-8a-04');
const questions=new Map([...thermal.nodes.flatMap(n=>n.practice),...bank.questions].map(q=>[q.id,q]));
const output={};
for(const node of thermal.nodes){
 const authored=JSON.parse(readFileSync(new URL('../../物理/知识点视频/physics-8a-04/'+node.id+'/v1/source-question.json',import.meta.url),'utf8'));
 const original=questions.get(authored.id);if(!original)throw Error('Source question missing: '+authored.id);
 for(const field of ['prompt','answer','options'])if(JSON.stringify(original[field])!==JSON.stringify(authored[field]))throw Error('Source changed: '+authored.id);
 const question={...original,type:original.type||'choice',...(authored.bankRevision?{bankRevision:authored.bankRevision}:{})};
 output[node.id]={question,contentHash:await physicsHash(question)};
}
process.stdout.write(JSON.stringify(output));
