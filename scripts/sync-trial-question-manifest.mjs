import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const manifest=JSON.parse(readFileSync(new URL('../cloudflare/src/trial-question-manifest.json',import.meta.url),'utf8'));
if(manifest.version!=='jiangnanhui-trial-20261130-v1'||!Array.isArray(manifest.questions))throw Error('Invalid trial manifest');
const output='/* Generated from cloudflare/src/trial-question-manifest.json. No answers. */\nwindow.GrowingTrialQuestionManifest='+JSON.stringify(manifest)+';\n';
for(const target of ['../platform-web/trial-question-manifest.js','../app/src/main/assets/web/cloud/trial-question-manifest.js'])writeFileSync(fileURLToPath(new URL(target,import.meta.url)),output,'utf8');
console.log(`Trial manifest staged: ready=${manifest.ready}, questions=${manifest.questions.length}`);
