// 在项目内从正式每日一练选题器导出静态首轮题，禁止覆盖历史课。
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import {physicsDailyQuestions} from '../../../../growing/learning-ui/src/physics-daily-all.js';

const skill=fileURLToPath(new URL('../',import.meta.url));
const root=path.resolve(skill,'../../..'), videos=path.join(root,'物理/知识点视频');
const web=path.join(root,'growing/app/src/main/assets/web/app-design');
const template=path.join(skill,'assets/concept');
const require=createRequire(import.meta.url);
const physics=require(path.join(web,'physics-data.js'));
const {chapters}=physics;
const bank=require(path.join(web,'trial-source-bank.js'));
const write=(file,data)=>fs.writeFileSync(file,data,{flag:'wx',encoding:'utf8'});
const copy=(from,to)=>fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function inside(base,file){
  const rel=path.relative(fs.realpathSync(base),fs.realpathSync(file));
  if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('超出目录 '+base);
  return file;
}
// 旧课有三幕通用讲解及物态变化专用分镜。新课可传入自己的四个回看幕号。
const clips={
  'phy-temperature':[3,5,2,3], 'phy-cooling':[2,1,0,3], 'phy-evaporation':[3,3,2,2],
  'phy-boiling':[3,2,3,2], 'phy-liquid':[2,1,0,1], 'phy-melting':[4,3,1,2],
  'phy-sublimation':[0,0,1,3], 'phy-water-cycle':[4,3,1,4]
};
function exportQuiz(c,n,out,scenes){
  const qs=physicsDailyQuestions(bank.bank(c.id),{subject:'physics',unitId:c.id,nodeId:n.id,title:n.title});
  if(qs.length!==4||scenes.length!==4||!scenes.every(s=>Number.isInteger(s)&&s>=0))
    throw Error('需要四道每日一练和对应的回看幕号');
  const figures=[];
  const rows=qs.map((q,i)=>{
    const {id,sourceId,sourceQuestionId,sourceContentFingerprint,sourcePart,type,prompt,answer,explanation,rubric,points}=q;
    if(q.unitId!==c.id||(q.dailyNodeId??q.topic)!==n.id||type!==['choice','fill','solution','solution'][i]||
       points!==[2,2,2,4][i]||!sourceQuestionId||!prompt||answer==null||!rubric||!explanation)
      throw Error('每日一练题型、来源或内容不完整，第 '+(i+1)+' 题');
    const images=(q.questionImages||[]).map((url,j)=>{
      const src=inside(web,path.resolve(web,url)),ext=path.extname(src).toLowerCase();
      if(!['.png','.jpg','.jpeg','.webp'].includes(ext))throw Error('不支持的题图 '+url);
      const file=`daily-${i+1}-${j+1}${ext}`;
      figures.push([src,file]);return file;
    });
    return {unitId:c.id,nodeId:n.id,lesson:n.title,id,sourceId,sourceQuestionId,sourceContentFingerprint,sourcePart,
      type,prompt,images,options:type==='choice'?q.options:undefined,answer,explanation,rubric,points,scene:scenes[i]};
  });
  const json=JSON.stringify(rows,null,2);
  const hash=createHash('sha256').update(json);
  for(const [src] of figures)hash.update(fs.readFileSync(src));
  const revision=hash.digest('hex').slice(0,16);
  for(const [src,file] of figures)copy(src,path.join(out,file));
  write(path.join(out,'questions.js'),`const dailyRevision="${revision}";\nconst endQuestions=${json};\n`);
  return rows.length;
}
function collection(name){
  if(!/^[\p{L}\p{N}_-]+$/u.test(name))throw Error('需要新的版本名');
  const dest=path.join(videos,name);
  fs.mkdirSync(dest);
  for(const file of ['daily.js','quiz.css','player.js','engine.js','recall-voice.js','recall-pcm.js'])
    copy(path.join(template,file),path.join(dest,file));
  const quiz=fs.readFileSync(path.join(template,'quiz.js'),'utf8');
  write(path.join(dest,'quiz.js'),quiz.replace('"__EXAM_STORAGE_KEY__"','"physics:end:"+location.pathname'));
  for(const file of ['NOTICE','LICENSE.edulab'])copy(path.join(skill,file),path.join(dest,file));
  const page=fs.readFileSync(path.join(template,'index.html'),'utf8');
  let lessons=0,count=0,sections='';
  for(const c of chapters){
    let links='';
    for(const n of c.nodes){
      try{
        const rel=`${c.id}/${n.id}`;
        const manifest=inside(videos,path.join(videos,rel,'v1/lesson.json'));
        const current=JSON.parse(fs.readFileSync(manifest,'utf8').replace(/^\uFEFF/,'')).concept?.sourceVersion;
        const version=current??(n.id==='phy-melting'?'pilot':'v1');
        if(!/^[\p{L}\p{N}_-]+$/u.test(version))throw Error('无效的概念视频版本');
        const base=`../../../${rel}/${version}/concept/`;
        const media=path.join(videos,rel,version,'concept');
        for(const file of ['build/mix.wav','build/timeline.js','phys.js','anim.js','fonts'])inside(videos,path.join(media,file));
        const out=path.join(dest,rel);
        fs.mkdirSync(out,{recursive:true});
        let scenes=clips[n.id]||[0,1,1,2];
        if(current){
          const source=fs.readFileSync(inside(videos,path.join(media,'questions.js')),'utf8');
          const questions=JSON.parse(source.split('const endQuestions=')[1].trim().replace(/;$/,''));
          if(questions.some(q=>q.unitId!==c.id||q.nodeId!==n.id))throw Error('回看题组不属于本课');
          scenes=questions.map(q=>q.scene);
        }
        const size=exportQuiz(c,n,out,scenes);
        const template=fs.existsSync(path.join(media,'intro.webp'))
          ? page.replaceAll('intro.webp',`${base}intro.webp`)
          : page.replace(/^.*intro\.webp.*$/gm,'');
        const html=template.replace('<title>物理知识点讲解</title>',`<title>${esc(n.title)} · 每日一练</title>`)
          .replaceAll('url(fonts/',`url(${base}fonts/`)
          .replace('id="au"',`id="au" data-track="${base}build/mix.wav"`)
          .replace(/src="(build\/timeline|anim|phys)\.js"/g,`src="${base}$1.js"`)
          .replace(/(src|href)="(engine\.js|quiz\.css|daily\.js|quiz\.js|player\.js|recall-voice\.js)"/g,'$1="../../$2"');
        write(path.join(out,'index.html'),html);
        links+=`<a href="${rel}/index.html">${esc(n.title)}</a>\n`;
        lessons++;count+=size;
      }catch(err){console.error(c.id,n.id,err.message);process.exitCode=1;}
    }
    sections+=`<section><h2>${esc(c.title)}</h2><nav aria-label="${esc(c.title)}">${links}</nav></section>`;
  }
  write(path.join(dest,'index.html'),`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>八年级物理 · 每日一练</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:clamp(20px,5vw,64px) 20px;max-width:1040px;background:#0b1f36;color:#eef6ff;font:17px/1.6 system-ui,"Microsoft YaHei",sans-serif}
h1{font-size:clamp(26px,4vw,38px);margin:0}p{color:#bfd3e7;margin:8px 0}h2{font-size:20px;color:#9edeff;margin:32px 0 8px}
nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));column-gap:28px}a{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:52px;padding:10px 4px;color:inherit;text-decoration:none;border-bottom:1px solid #36516c}
a::after{content:"›";color:#99caee}a:hover{background:#173852}a:focus-visible{outline:3px solid #ffd166}
</style></head><body><main><h1>八年级物理 · 每日一练</h1>
<p>${lessons} 节讲解 · 每课 4 题。看完讲解自动进入练习，也可以点播放器里的「片尾考核」。</p>${sections}</main></body></html>`);
  console.log(`已生成 ${lessons} 课，${count} 题　${path.join(dest,'index.html')}`);
}
const [mode,id,node,version,sceneList]=process.argv.slice(2);
if(mode==='--all'&&id)collection(id);
else if(mode==='--lesson'&&version&&/^[\p{L}\p{N}_-]+$/u.test(version)){
  const c=(physics.allVolumes??physics).chapters.find(c=>c.id===id),n=c?.nodes.find(n=>n.id===node);
  if(!n)throw Error('未找到指定单元与知识点');
  const out=inside(videos,path.join(videos,id,node,version,'concept'));
  const scenes=sceneList?sceneList.split(',').map(Number):[0,1,1,2];
  console.log(id,node,exportQuiz(c,n,out,scenes),'题');
}else throw Error('用法：--all 新合集名 或 --lesson 单元ID 知识点ID 版本 回看幕号列表');
