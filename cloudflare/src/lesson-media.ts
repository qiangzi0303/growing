import {HttpError} from './database';
import {mediaCsp} from './question-media';

/** Concept-only namespace. Call only after ordinary account authentication. */
export async function lessonMedia(id:string,bucket?:R2Bucket){
 if(!/^[a-f0-9]{64}$/.test(id))throw new HttpError(404,'未找到知识点视频。');
 if(!bucket)throw new HttpError(503,'视频存储尚未配置。');
 const object=await bucket.get('lesson-media/math/'+id+'.html');
 if(!object)throw new HttpError(404,'知识点视频尚未发布。');
 if(object.customMetadata?.sha256!==id)throw new HttpError(409,'视频校验不一致，请重新发布。');
 return new Response(object.body,{headers:{'Content-Type':'text/html; charset=utf-8','Content-Length':String(object.size),
  'Cache-Control':'private, no-store','Content-Security-Policy':mediaCsp,'X-Content-Type-Options':'nosniff'}});
}
