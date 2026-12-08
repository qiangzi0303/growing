/** Local preview bridge to the same validated vision grader used by the Worker.
 * Input and managed credentials stay in private pipes; stdout contains only the result.
 */
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {assess} from '../cloudflare/src/handwriting-vision.ts';
const run=promisify(execFile);
try{
 const chunks:Buffer[]=[];let size=0;
 for await(const chunk of process.stdin){size+=chunk.length;if(size>9_000_000)throw Error('size');chunks.push(chunk);}
 const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 if(data.kind!=='grade')throw Error('kind');
 const {stdout}=await run(process.execPath,[fileURLToPath(new URL('../cloudflare/node_modules/tsx/dist/cli.mjs',import.meta.url)),fileURLToPath(new URL('./local-course-ai-config.mts',import.meta.url)),'--vision'],{windowsHide:true,timeout:45000,maxBuffer:1024*1024});
 const {models}=JSON.parse(stdout);
 const configured=models.map((model:any)=>({...model,name:'vision',fullEndpoint:true}));
 const response=await assess(data,{HANDWRITING_VISION_MODELS:JSON.stringify(configured),AI_LIMITER:{limit:async()=>({success:true})}} as any,'local-daily-preview',AbortSignal.timeout(100000),fetch);
 process.stdout.write(JSON.stringify({status:response.status,body:await response.json()}));
}catch(error:any){
 const status=[400,429,499,503].includes(error?.status)?error.status:503;
 const message=status===400?'批改请求无效，请检查题目与原稿。':'本地视觉批改暂不可用，请检查后台视觉模型与本机 Cloudflare 授权；原稿已保留。';
 process.stdout.write(JSON.stringify({status,body:{error:message}}));
}
