// Account ownership and revision checks are provided by /student/state.
export const chatKey=/^growing-unit-chat-v1:(?:math-8[ab]-\d{2}|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4])|english-8a-0[1-8]):(?:draft|\d{13}-[a-f0-9-]{36})$/;
export function validChatDocument(key:string,data:any):boolean {
 const text=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max;
 if(!data||typeof data.id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(data.id)||!Number.isSafeInteger(data.at)||data.at<=0)return false;
 if(!Array.isArray(data.images)||data.images.length>4||data.images.some((img:any)=>!img||!text(img.id,36)||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(img.id)||!text(img.name,160)||!text(img.data,180000)||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(img.data)))return false;
 if(key.endsWith(':draft'))return text(data.text,8000);
 return key.endsWith(':'+String(data.at).padStart(13,'0')+'-'+data.id)&&data.version===1&&text(data.question,8000)&&text(data.context,6000)&&text(data.answer,50000)&&text(data.error,600)&&['streaming','done','stopped','error'].includes(data.status);
}
