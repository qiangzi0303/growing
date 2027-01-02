const {writeFileSync,existsSync}=require('node:fs');
const {join}=require('node:path');
const root=join(__dirname,'../app/src/main/assets/web/app-design');
const {units}=require(join(root,'jiangnanhui-source-data.js'));
// Pin question IDs so edits to the bank order never change a saved attempt.
const selection={
 9:'168850-18 165360-21 154158-19 168850-19',
 10:'168584-5 168584-4 168584-典例3 168584-典例2 168584-变式2-2 168584-变式4-1',
 11:'152595-21 165362-19 152595-22 152774-24',
 13:'165360-17 165360-19 153705-20 165360-25',
 15:'153705-17 153705-19 165360-22 165360-24',
 16:'168850-21 168850-23 154158-20 154158-23',
 17:'168586-variant-2-1 168586-variant-2-2 168586-variant-3-1 168587-variant-1-3',
 19:'168586-example-2 168586-example-3 168586-variant-3-2 168586-variant-3-3',
 20:'157758-22 157758-21 157759-21 143346-18',
 21:'143346-20 159111-2 157758-25 157759-25',
 22:'152594-17 152594-18 152594-20 152594-21',
 24:'165364-17 165364-21 143346-19 165364-23',
 25:'157758-23 157758-24 157759-23 157759-24',
 26:'168850-17 168839-2 168850-20 153705-23'
};
const bank=new Map();
for(const [unit,b] of Object.entries(units)){
 if(!unit.startsWith('math-8a-'))continue;
 for(const q of b.questions)if(q.reviewStatus==='verified')bank.set(q.id,q);
}
const paths=[...bank.values()].filter(q=>q.source.documentId==='168584'||q.unitId==='math-8a-03'&&/最短路径|最短距离|最短路程|蜂蜜|蜜糖/.test(q.prompt));
const catalog={};
function extract(id){
 const q=bank.get(id);
 if(!q||q.answer==null||!q.explanation)throw Error('Missing reviewed sprint question '+id);
 const {unitId,topic,type,prompt,options,answer,explanation,diagram}=q;
 const images=[...(diagram||'').matchAll(/src="(jiangnanhui-source-assets\/math\/[\w.-]+)"/g)].map(m=>m[1]);
 if(diagram&&(!images.length||images.some(src=>!existsSync(join(root,src)))))throw Error('Missing sprint figure '+id);
 return {id,unitId,topic,type,prompt,options,answer,explanation,images};
}
for(const [day,ids] of Object.entries(selection))catalog[day]=ids.split(' ').map(id=>extract('jnh-'+id));
catalog.paths=paths.filter(q=>!catalog[10].some(t=>t.id===q.id)).map(q=>extract(q.id));
writeFileSync(join(__dirname,'../learning-ui/src/sprint-sources.json'),JSON.stringify(catalog,null,1)+'\n');
