import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
export function localPhysics(emit,nine=[],app=false,preview=false){
 const cache='物理/整册制作/八上原片缓存/',catalog={},read=file=>JSON.parse(readFileSync(file,'utf8'))
 const registered=read('learning-ui/src/physics-media-catalog.json')
 if(!app&&existsSync(cache+'index.json'))for(const v of read(cache+'index.json')){
  const {UnitId:unitId,NodeId:node,ContentHash:contentHash,digest:packageHash}=v,record=registered[node]
  if(!record||record.unitId!==unitId||record.contentHash!==contentHash||!/^[a-f0-9]{64}$/.test(packageHash))throw Error('课件登记不匹配 '+node)
  const bytes=readFileSync(cache+packageHash+'.html')
  if(createHash('sha256').update(bytes).digest('hex')!==packageHash)throw Error('课件损坏 '+node)
  emit('physics-cache/'+packageHash+'.bin',bytes)
  catalog[node]={unitId,contentHash,packageHash,cached:true}
 }
 const chapters=createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/physics-lower.js')
 for(const c of [...chapters,...nine])for(const n of c.nodes){
  const grade9=c.id.startsWith('physics-9')
  const folder='物理/知识点视频/'+c.id+'/'+n.id+(grade9?'/local-20261231/':'/local-20261230/')+'concept/'
  if(preview&&!existsSync(folder+'index.html'))continue
  if(!grade9&&!existsSync(folder+'intro.webp'))continue
  const prefix=(grade9?'physics-9/':'physics-8b/')+n.id+'/'
  for(const file of readdirSync(folder,{recursive:true,encoding:'utf8'})){
   const path=file.replaceAll('\\','/')
   if(/^(index\.html|intro\.webp|[\w-]+\.(css|js)|daily-[\w-]+\.(png|jpe?g|webp)|fonts\/[\w.-]+\.(ttf|woff2)|build\/(mix\.wav|timeline\.js))$/i.test(path))emit(prefix+path,readFileSync(folder+path))
  }
  catalog[n.id]={concept:(app?'../../course-media/':'/app-design/')+prefix+'index.html'}
 }
 return catalog
}
