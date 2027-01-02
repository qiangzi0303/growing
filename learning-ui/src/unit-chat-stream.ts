export type ChatMessage = {role: 'system'|'user'|'assistant'; content: string|Array<{type:string;text?:string;image_url?:{url:string}}>};
export interface ManagedAI {
 studyInstructions?(): string;
 prepare(): Promise<{config:{endpoint:string;apiKey:string;model:string};current():boolean}>;
 begin(handle:unknown, feature:string): {report(data:unknown):Promise<unknown>};
}

// Provider requests still go directly through the existing managed configuration.
export async function streamChat(ai:ManagedAI, messages:ChatMessage[], signal:AbortSignal, delta:(text:string)=>void, fetcher:typeof fetch=fetch) {
 const handle=await ai.prepare();signal.throwIfAborted();
 const meter=ai.begin(handle,'course'),c=handle.config;
 let usage:unknown,id:string|undefined,status='error',reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
 try {
  const response=await fetcher(c.endpoint,{method:'POST',mode:'cors',credentials:'omit',signal,
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.apiKey},
   body:JSON.stringify({model:c.model,messages,temperature:.1,max_tokens:4096,thinking:{type:'disabled'},stream:true,stream_options:{include_usage:true}})});
  if(!response.ok)throw Error(`AI 请求失败（HTTP ${response.status}），请重试或联系管理员。`);
  if(!response.body||!response.headers.get('content-type')?.includes('text/event-stream'))throw Error('AI 服务未返回流式内容，请联系管理员检查模型配置。');
  reader=response.body.getReader();const decoder=new TextDecoder();let buffer='',finished=false,doneMarker=false,received=false;
  function event(raw:string){
   const data=raw.split('\n').filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
   if(!data)return;if(data.trim()==='[DONE]'){doneMarker=true;return;}
   if(doneMarker)return;
   let value;try{value=JSON.parse(data);}catch{throw Error('AI 流式数据格式异常，已保留收到的内容。');}
   if(value.error)throw Error('AI 服务返回错误，请稍后重试。');
   if(value.usage)usage=value.usage;if(typeof value.id==='string')id=value.id;
   const choice=value.choices?.[0];if(!choice)return;
   if(!handle.current())throw Error('账号已切换，请重新打开课堂。');signal.throwIfAborted();
   const content=choice.delta?.content;if(typeof content==='string'&&content){received=true;delta(content);}
   if(choice.finish_reason){if(choice.finish_reason!=='stop')throw Error('回答未完整生成，请重试。');finished=true;}
  }
  while(true){
   signal.throwIfAborted();if(!handle.current())throw Error('账号已切换，请重新打开课堂。');
   const part=await reader.read();buffer+=decoder.decode(part.value,{stream:!part.done});
   // Normalize CRLF without losing a CR split across network chunks.
   buffer=buffer.replace(/\r\n/g,'\n');
   let end;while((end=buffer.indexOf('\n\n'))>=0){event(buffer.slice(0,end));buffer=buffer.slice(end+2);}
   if(buffer.length>1_000_000)throw Error('AI 流式事件过大。');
   if(part.done){if(buffer.trim())event(buffer);break;}
   if(doneMarker)break;
  }
  signal.throwIfAborted();if(!handle.current())throw Error('账号已切换，请重新打开课堂。');
  if(!received||!finished)throw Error('连接提前结束，回答尚未完成，可以重试。');status='success';
 }catch(error){if(signal.aborted)status='cancelled';throw error;}
 finally{try{await reader?.cancel();}catch{/* Connection already closed. */}await meter.report({usage,status,providerRequestId:id});}
}
