// Package the local collection for the same opaque, script-only iframe as other course media.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';
import {physicsHash} from '../shared/physics-media.mjs';

const repo=fileURLToPath(new URL('../',import.meta.url));
const root=path.resolve(repo,'..','物理/知识点视频');
const catalog=JSON.parse(fs.readFileSync(path.join(repo,'learning-ui/src/physics-media-catalog.json'),'utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const data=(bytes,mime)=>'data:'+mime+';base64,'+bytes.toString('base64');
const read=file=>fs.readFileSync(file,'utf8');
async function pack(node,{unitId,contentHash}){
 if(!/^physics-8[ab]-\d{2}$/.test(unitId)||!/^phy-[a-z0-9-]+$/.test(node))throw Error('无效的课程编号');
 const base=path.join(root,unitId,node);
 const manifest=JSON.parse(read(path.join(base,'v1/packaged/manifest.json')));
 if(manifest.nodeId!==node||manifest.unitId!==unitId||await physicsHash(manifest.question)!==contentHash)
  throw Error('配套题版本不匹配');
 const version=JSON.parse(read(path.join(base,'v1/lesson.json'))).concept.sourceVersion;
 if(!/^[a-z0-9-]+$/.test(version||''))throw Error('缺少概念视频源版本');
 const folder=path.join(base,version,'concept');
 const out=path.join(base,'v1/packaged');
 function resource(name){
  const file=fs.realpathSync(path.resolve(folder,name));
  if(!file.startsWith(root+path.sep))throw Error('课件路径越界');
  return file;
 }
 const raw=read(resource('index.html')).replace('<audio id="au"','<audio id="au" data-track="build/mix.wav"');
 if(!raw.includes('src="diagnosis.js"')||!raw.includes('src="diagnosis-map.js"'))throw Error('缺少片尾诊断');
 const identity=JSON.stringify({type:'physics-lesson',mode:'concept',unitId,nodeId:node,contentHash});
 const audio=resource(raw.match(/data-track="([^"]+)"/)[1]);
 const mp3=execFileSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-v','error','-i',audio,'-codec:a','libmp3lame','-b:a','96k','-f','mp3','pipe:1'],{maxBuffer:16000000});
 const source=read(resource('questions.js'));
 const questions=JSON.parse(source.slice(source.indexOf('const endQuestions=')+'const endQuestions='.length).trim().replace(/;$/,''));
 const scenes=JSON.parse(read(path.join(path.dirname(audio),'timeline.json'))).scenes;
 if(questions.length!==4||questions.some(q=>q.unitId!==unitId||q.nodeId!==node||!scenes[q.scene]))throw Error('片尾题与讲解不匹配');
 for(const q of questions)q.images=q.images.map(name=>data(fs.readFileSync(resource(name)),'image/'+path.extname(name).slice(1).replace(/^jpg$/,'jpeg')));
 const bridge=`<script>
 const sendLesson=(event,extra={})=>parent.postMessage({...${identity},event,...extra},'*');
 const quizStorage={getItem:()=>window.__lessonDraft,setItem:(_,value)=>sendLesson('draft',{value})};
 document.getElementById('au').addEventListener('playing',()=>sendLesson('playing'));
 addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='physics-lesson-control'&&e.data.action==='pause')window.lessonPlayer?.pause();});
 </script>`;
 let html=raw.replace(/data-track="[^"]+"/,()=>`data-track="${data(mp3,'audio/mpeg')}"`)
  .replace(/url\(([^)]+\.ttf)\)/g,(_,file)=>'url('+data(fs.readFileSync(resource(file)),'font/ttf')+')')
  .replace(/<link rel="stylesheet" href="([^"]+)">/,(_,file)=>'<style>'+read(resource(file))+`
  #stage.assessing canvas{height:clamp(380px,65vw,680px);min-height:0;object-fit:cover}
  :fullscreen #stage.assessing canvas{height:100%}
  @media(max-width:340px){
   #tm{position:absolute;top:4px;right:4px;width:38px}
   #timeline{margin-right:44px}
  }
  @media(max-width:284px){
   #timeline{margin-left:46px}
   #sound{position:absolute;left:2px;top:0}
  }
  </style>`)
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
   const name=path.basename(file);
   let js=read(resource(file));
   if(name==='questions.js')js=source.slice(0,source.indexOf('const endQuestions='))+'const endQuestions='+JSON.stringify(questions)+';';
   if(name==='quiz.js')js=js.replaceAll('sessionStorage.','quizStorage.');
   if(name==='player.js')js=js.replace(/const notify=.*?;\r?\n/,'const notify=sendLesson;\n')
    // Show the first illustration before play, without moving the narration or seek position.
    .replace('renderFrame(t);','renderFrame(t===0&&!playing&&!drag?Math.min(2.5,chosen[0].end/2):t);');
   new Script(js,{filename:name});
   return '<script>'+js.replaceAll('</script','<\\/script')+'</script>';
  });
 html=html.replace('</audio>',()=>'</audio>'+bridge);
 const bytes=Buffer.from(html);
 if(bytes.length>=25*1024*1024||!html.includes('const notify=sendLesson;')||!html.includes('quizStorage.getItem'))throw Error('课堂播放器打包失败');
 manifest.concept={sha256:hash(bytes),sizeBytes:bytes.length};
 fs.writeFileSync(path.join(out,'concept.html'),bytes);
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 return bytes.length;
}
let count=0,total=0;
for(const [node,lesson] of Object.entries(catalog)){
 try{total+=await pack(node,lesson);count++;}
 catch(e){console.error(node,e.name,e.message.split('\n')[0].split('data:')[0]);process.exitCode=1;}
}
console.log('课堂课件',count,'题目',count*4,'字节',total);
