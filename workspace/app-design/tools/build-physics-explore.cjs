/* Build one self-contained lesson. Curriculum stays the source of topic/quiz text. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../app/src/main/assets/web/app-design');
const chapters=['light','lenses','thermal','motion'].map(name=>require(path.join(root,'physics-'+name+'.js')));
const template=fs.readFileSync(path.join(__dirname,'../lab-src/physics-explore.template.html'),'utf8');
const script=fs.readFileSync(path.join(__dirname,'../lab-src/physics-explore.js'),'utf8');
const data=JSON.stringify(chapters).replace(/</g,'\\u003c');
const html=template.replace('/*__CURRICULUM__*/',data).replace('/*__EXPERIMENTS__*/',()=>script);
fs.writeFileSync(path.join(root,'physics-explore-lab.html'),html,'utf8');
console.log(JSON.stringify({chapters:chapters.length,experiments:chapters.reduce((s,c)=>s+c.nodes.length,0),bytes:Buffer.byteLength(html)}));
