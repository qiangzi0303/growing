import fs from 'node:fs';
import path from 'node:path';
import {physicsHash} from '../shared/physics-media.mjs';

// Keep the approved question, solution and unlock identity when replacing just the concept.
export async function conceptPackage(root,folder,manifest){
 const {nodeId,unitId,question}=manifest;
 const fallback=path.join(folder,'concept.html');
 if(!/^physics-8[ab]-\d{2}$/.test(unitId)||!/^phy-[a-z0-9-]+$/.test(nodeId))return fallback;
 const dir=path.join(root,'物理/知识点视频/每日一练版',unitId,nodeId);
 const meta=path.join(dir,'concept.json');
 if(!fs.existsSync(meta))return fallback;
 const entry=JSON.parse(fs.readFileSync(meta,'utf8'));
 if(entry.unitId!==unitId||entry.nodeId!==nodeId||entry.contentHash!==await physicsHash(question))
  throw Error('每日一练视频与课堂版本不符 '+nodeId);
 manifest.concept={sha256:entry.sha256,sizeBytes:entry.sizeBytes};
 return path.join(dir,'concept.html');
}
