// Prepare a portable, versioned authoring package. This never uploads or publishes.
import {readFile,writeFile,mkdir,copyFile,realpath,stat} from 'node:fs/promises';
import {resolve,relative,dirname,extname,join,sep,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mediaIdentity,sha256} from '../shared/question-media.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const options={};
for(let i=2;i<process.argv.length;i+=2){
  const key=process.argv[i];
  if(!['--question','--file','--mode','--unit','--student','--bank','--title','--reason','--verification','--out'].includes(key)||!process.argv[i+1]||Object.hasOwn(options,key))throw Error('参数无效：'+key);
  options[key]=process.argv[i+1];
}
async function input(name){
  if(!options[name])throw Error('缺少参数 '+name);
  const path=await realpath(resolve(root,options[name])),rel=relative(root,path);
  if(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep)||resolve(path)===root)throw Error('输入必须是项目内文件。');
  if(!(await stat(path)).isFile())throw Error('输入必须是文件。');
  return path;
}
const mode=options['--mode'];
if(!['video','interactive-2d','interactive-3d'].includes(mode))throw Error('mode 必须是 video / interactive-2d / interactive-3d。');
const questionPath=await input('--question'),filePath=await input('--file'),verificationPath=await input('--verification');
const question=JSON.parse(await readFile(questionPath,'utf8'));
const verification=JSON.parse(await readFile(verificationPath,'utf8'));
if(!['math','browser','portable'].every(key=>verification[key]==='passed'))throw Error('先完成数学、浏览器与可移植性验收，不能把未验收成品打包待上传。');
const identity=await mediaIdentity(question,{unitId:options['--unit'],studentId:options['--student'],bankRevision:options['--bank']});
const extension=extname(filePath).toLowerCase();
if(!['.html','.mp4'].includes(extension)||extension==='.mp4'&&mode!=='video')throw Error('仅接受自包含 HTML 或视频 MP4。');
const sizeBytes=(await stat(filePath)).size,limit=(extension==='.mp4'?100:25)*1024*1024;
if(sizeBytes<=0||sizeBytes>limit)throw Error('成品为空或超过大小限制。');
const bytes=await readFile(filePath),digest=await sha256(bytes);
if(extension==='.html'){
  const html=bytes.toString('utf8');
  const portable=url=>/^(?:data:|blob:|#)/i.test(url.trim());
  // Static dependency check supplements the real browser's offline test.
  const tags=html.match(/<(?:script|link|img|audio|video|source|iframe)\b[^>]*>/gi)||[];
  for(const tag of tags)for(const match of tag.matchAll(/\b(?:src|href|poster)\s*=\s*(["'])(.*?)\1/gi)){
    if(match[2]&&!portable(match[2]))throw Error('HTML 含外部或本机依赖，请先内联资源。');
  }
  for(const match of html.matchAll(/url\(\s*(["']?)([^)"']+)\1\s*\)/gi))if(!portable(match[2]))throw Error('HTML CSS 含外部或本机依赖，请先内联。');
}
const key=(await sha256(JSON.stringify([identity.studentId,identity.unitId,identity.questionId]))).slice(0,24);
const outputBase=options['--out']?resolve(root,options['--out']):join(root,'数学','题目讲解');
const out=join(outputBase,key,identity.contentHash,digest.slice(0,24));
const outRelative=relative(root,out);
if(isAbsolute(outRelative)||outRelative==='..'||outRelative.startsWith('..'+sep))throw Error('输出路径越过项目。');
// Reject existing ancestor junctions escaping the project before creating output.
let parent=out;
while(true){try{const actual=await realpath(parent),rel=relative(root,actual);if(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep))throw Error('输出路径越过项目。');break;}catch(e){if(e.code!=='ENOENT')throw e;parent=dirname(parent);}}
await mkdir(out,{recursive:true});
const entry='lesson'+extension;
await copyFile(filePath,join(out,entry));
const manifest={schemaVersion:1,policyVersion:'math-question-media-v1',identity,mode,title:options['--title']||'本题强化讲解',reason:options['--reason']||'',mime:extension==='.mp4'?'video/mp4':'text/html',sha256:digest,sizeBytes,status:'pending-upload',entry,verification};
await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n','utf8');
await writeFile(join(out,'question.json'),JSON.stringify(question,null,2)+'\n','utf8');
console.log(JSON.stringify({status:'pending-upload',manifest:relative(root,join(out,'manifest.json')),file:relative(root,join(out,entry)),mime:manifest.mime,sizeBytes}));
