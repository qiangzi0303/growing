/* Served only by the loopback classroom; never included in website/APK bundles. */
(()=>{
 const previous=window.GrowingQuestionAttempts.context.bind(window.GrowingQuestionAttempts);
 const identityKey='growing-local-course-media-key-v1';
 let sync=Promise.resolve();const synced=new Map(),stateKeys=['growing-physics-lessons-v1','growing-math-lessons-v1'];
 window.GrowingQuestionAttempts.context=async()=>{
  const existing=await previous();if(existing)return existing;
  // Logged-in/native contexts must never silently become a local learner.
  if(window.GrowingNative||window.GrowingCloud||window.GrowingCloudHost?.cloud)return null;
  let key=localStorage.getItem(identityKey);
  if(!key){key=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem(identityKey,key);}
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('本机学习身份无法读取，请保留浏览器数据并联系维护。');
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  const d=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
  const studentId=[d.slice(0,8),d.slice(8,12),'4'+d.slice(13,16),'8'+d.slice(17,20),d.slice(20,32)].join('-');
  const active=()=>localStorage.getItem(identityKey)===key&&!window.GrowingNative&&!window.GrowingCloud&&!window.GrowingCloudHost?.cloud;
  const request=async(path,options={})=>{
   if(!active())throw Error('学习身份已切换，请重新打开课堂。');
   if(!/^\/(?:physics-media(?:\/|$)|question-bank\/media\/(?:lookup$|[a-f0-9]{64}\/file\?)|lesson-media\/[a-f0-9]{64}$|student\/state(?:\/|$))/.test(path))throw Error('此功能需要登录学习账号。');
   const response=await fetch('/api/local-course-media'+path,{...options,cache:'no-store',headers:{'Content-Type':'application/json','X-Growing-Client':'1','X-Local-Classroom-Key':key}});
   if(!active())throw Error('学习身份已切换，请重新打开课堂。');
   if(!response.ok)throw Error((await response.json()).error||'视频服务暂不可用，请重试。');
   return response;
  };
  const flush=async()=>{
   const run=async()=>{
    const changed=stateKeys.map(name=>({name,value:localStorage.getItem(name)})).filter(({name,value})=>value&&synced.get(key+':'+name)!==value);
    if(!changed.length)return;
    const rows=await(await request('/student/state')).json();
    for(const {name,value} of changed){const old=rows.find(r=>r.key===name);if(old?.value!==value)await request('/student/state/'+name,{method:'PUT',body:JSON.stringify({value,revision:old?.revision||0})});synced.set(key+':'+name,value);}
   };
   sync=sync.then(run,run);await sync;
  };
  return {studentId,active,flush,api:async(path,options)=>(await request(path,options)).json(),mediaFile:async(path,options)=>(await request(path,options)).blob()};
 };
})();
