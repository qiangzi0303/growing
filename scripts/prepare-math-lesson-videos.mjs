/* Package the approved concept videos for the existing classroom; no upload. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=resolve(repo,'../数学/知识点视频/math-8a-04');
const manifest=JSON.parse(readFileSync(join(source,'manifest.json'),'utf8'));
const target=join(repo,'app/src/main/assets/web/app-design/math-lesson-videos',manifest.unitId,manifest.version);
if(manifest.unitId!=='math-8a-04'||!/^[a-z0-9-]+$/.test(manifest.version))throw Error('Unexpected lesson identity');
const ids=['coordinates','quadrants','translation','reflection'];
if(manifest.lessons.length!==4)throw Error('Expected four approved lessons');
mkdirSync(target,{recursive:true});
const catalog=[];
for(const lesson of manifest.lessons){
 if(!ids.includes(lesson.id)||lesson.status!=='verified'||lesson.file!==`${lesson.id}/${manifest.version}/lesson.html`)throw Error('Unverified lesson');
 const raw=readFileSync(join(source,lesson.file));
 const original=manifest.files.find(f=>f.path===lesson.file);
 if(createHash('sha256').update(raw).digest('hex')!==original?.sha256)throw Error('Source changed: '+lesson.id);
 let html=raw.toString('utf8');
 html=html.replace(/<header class="video-heading">[\s\S]*?<\/header><nav class="unit-nav"[^>]*>[\s\S]*?<\/nav>/,'');
 // The standalone control extension also listens on its course navigation.
 html=html.replace("group.addEventListener('keydown'","group?.addEventListener('keydown'");
 const style='<style>body.pv{margin:0;padding:12px;min-height:0;height:auto;overflow:hidden}.shell{width:100%;max-width:100%;margin:0}body.pv h1,.video-heading,.unit-nav,.viewing-hint{display:none!important}.video-tools,.chapters{margin-top:10px}.chapters{gap:6px}body.pv .ctrl{flex-wrap:wrap}body.pv .ctrl #bar{flex:1;min-width:100px}body.pv .video-tools label{margin-left:0}</style>';
 const bridge=`<script>(()=>{
 const identity=${JSON.stringify({type:'math-lesson-embed',nodeId:lesson.id,version:manifest.version})};
 const audio=document.getElementById('audio');
 const send=(event,extra={})=>parent.postMessage({...identity,event,...extra},'*');
 const pause=()=>{if(!audio.paused)document.getElementById('play').click();};
 addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='math-lesson-control'&&e.data.event==='pause')pause();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 audio.addEventListener('play',()=>send('playing'));
 const resize=()=>{if(!document.fullscreenElement)send('resize',{height:Math.ceil(document.querySelector('.shell').getBoundingClientRect().height+24)});};
 new ResizeObserver(resize).observe(document.querySelector('.shell'));
 addEventListener('load',resize);document.fonts.ready.then(resize);
 document.addEventListener('fullscreenchange',()=>requestAnimationFrame(resize));
 })();</script>`;
 html=html.replace('</head>',style+'</head>').replace('</body>',bridge+'</body>');
 const file=`math-lesson-videos/${manifest.unitId}/${manifest.version}/${lesson.id}.html`;
 writeFileSync(join(target,lesson.id+'.html'),html);
 catalog.push({unitId:manifest.unitId,id:lesson.id,title:lesson.title,version:manifest.version,duration:lesson.duration,file,sha256:createHash('sha256').update(html).digest('hex')});
}
writeFileSync(join(repo,'learning-ui/src/math-lesson-video-catalog.json'),JSON.stringify(catalog,null,2)+'\n');
console.log('Packaged four coordinate concept videos for lazy classroom loading.');
