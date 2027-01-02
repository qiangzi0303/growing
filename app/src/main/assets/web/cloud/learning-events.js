(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GrowingLearningEvents=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const copy=value=>JSON.parse(JSON.stringify(value));
  const text=value=>typeof value==='string'?value:value==null?'':JSON.stringify(value);
  function fingerprint(value){let a=2166136261,b=2246822519;for(const c of text(value)){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b^c.charCodeAt(0),3266489917);}return (a>>>0).toString(16)+(b>>>0).toString(16);}
  function validate(e){
    const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if(!e||!uuid.test(e.id)||!uuid.test(e.deviceId)||!['math','english','physics'].includes(e.subject)||!new RegExp('^'+e.subject+'-[789][ab]-\\d{2}$').test(e.unitId)||!Number.isFinite(Date.parse(e.occurredAt)))throw Error('学习事件身份或时间无效');
    for(const [key,max] of [['contentId',300],['title',2000],['source',80]])if(typeof e[key]!=='string'||!e[key].length||e[key].length>max)throw Error('学习事件字段无效：'+key);
    if(e.kind==='activity'){
      if(!Number.isInteger(e.durationMs)||e.durationMs<1||e.durationMs>120000||!Number.isFinite(Date.parse(e.startedAt))||e.durationMs>Date.parse(e.occurredAt)-Date.parse(e.startedAt))throw Error('有效学习时间无效');
    }else if(e.kind==='attempt'){
      if(typeof e.questionRevision!=='string'||!e.questionRevision.length||e.questionRevision.length>100||!['correct','incorrect','partial','review','unanswered'].includes(e.verdict))throw Error('作答证据无效');
      for(const key of ['answer','expectedAnswer','feedback'])if(typeof e[key]!=='string'||e[key].length>20000)throw Error('作答快照过长或无效：'+key);
      if(e.score!==undefined&&(!Number.isFinite(e.score)||e.score<0||e.score>100)||e.assisted!==undefined&&typeof e.assisted!=='boolean')throw Error('作答评分无效');
    }else throw Error('学习事件类型无效');
  }
  function create(options){
    const {storage,accountId,send}=options,now=options.now||Date.now,uuid=options.uuid||(()=>globalThis.crypto.randomUUID());
    const key='growing-learning-outbox-v1:'+accountId,deviceKey='growing-learning-device-v1';
    let syncing=false,error='',memory=[],device;
    function active(){if(options.active&&options.active()===false)throw Error('学习账号已切换，原账号记录保留待补传');}
    function read(){
      const raw=storage.getItem(key),state=raw===null?{version:1,lastSyncedAt:null}:JSON.parse(raw);
      if(state.version!==1)throw Error('学习补传存档损坏，原记录已保留');
      const pending=[],evidence=Object.create(null);
      for(let i=0;i<storage.length;i++){const name=storage.key(i);if(!name?.startsWith(key+':event:'))continue;const record=JSON.parse(storage.getItem(name));validate(record.event);if(record.evidence)evidence[record.evidence]=record.event.id;pending.push(record.event);}
      return {...state,pending,evidence};
    }
    function write(state){active();storage.setItem(key,JSON.stringify(state));}
    function status(){let state;try{state=read();}catch(e){error=e.message;}return {pending:(state?.pending.length||0)+memory.length,unsaved:memory.length,syncing,error,lastSyncedAt:state?.lastSyncedAt||null};}
    function notify(){try{options.onChange?.(status());}catch{/* Observers cannot change queue persistence. */}}
    const receipt=evidence=>key+':receipt:'+encodeURIComponent(evidence);
    function persist(){
      active();const state=read();
      // One atomic storage entry per event prevents two tabs overwriting each other's queue.
      for(const entry of memory){if(entry.evidence&&(Object.hasOwn(state.evidence,entry.evidence)||storage.getItem(receipt(entry.evidence))))continue;
        storage.setItem(key+':event:'+entry.event.id,JSON.stringify(entry));
        if(entry.evidence){state.evidence[entry.evidence]=entry.event.id;storage.setItem(receipt(entry.evidence),entry.event.id);}
      }
      memory=[];
    }
    function capture(input,evidence){
      try{active();if(!device){device=storage.getItem(deviceKey)||uuid();}const event=copy({...input,id:uuid(),deviceId:device,occurredAt:input.occurredAt||new Date(now()).toISOString()});validate(event);
        memory.push({event,evidence:evidence?text(evidence):null});storage.setItem(deviceKey,device);persist();error='';notify();return true;
      }catch(e){error=e.message;notify();return false;}
    }
    async function flush(){
      if(syncing)return false;syncing=true;notify();
      try{active();persist();error='';const snapshot=read().pending,batches=[];let batch=[];
        const size=events=>new TextEncoder().encode(JSON.stringify({events})).length;
        for(const event of snapshot){if(batch.length===100||size([...batch,event])>900000){batches.push(batch);batch=[];}batch.push(event);}if(batch.length)batches.push(batch);
        for(const events of batches){active();const response=await send(copy(events));active();if(!response||!Array.isArray(response.accepted)||!response.accepted.every(id=>typeof id==='string'))throw Error('学习上传响应无效，记录已保留');
          const sent=new Set(events.map(e=>e.id)),accepted=new Set(response.accepted.filter(id=>sent.has(id)));
          for(const id of accepted){const name=key+':event:'+id,raw=storage.getItem(name);if(raw){const record=JSON.parse(raw);if(record.evidence)storage.setItem(receipt(record.evidence),id);active();storage.removeItem(name);}}
          if(accepted.size)write({version:1,lastSyncedAt:new Date(now()).toISOString()});
        }
        if(read().pending.length)throw Error('部分学习记录未获接收，已保留等待重传');return true;
      }catch(e){error=e.message;return false;}finally{syncing=false;notify();}
    }
    return {capture,flush,status};
  }
  function tracker({capture,now=Date.now,visible=()=>true}){
    let context=null,last=now(),input=-Infinity,wasVisible=visible();
    function tick(closing=false){const end=now(),shown=visible(),start=last;last=end;const duration=Math.floor(Math.min(end,input+60000)-start);
      if(context&&wasVisible&&(shown||closing===true)&&end-start<=15000&&duration>0)capture({...context,kind:'activity',startedAt:new Date(start).toISOString(),occurredAt:new Date(start+duration).toISOString(),durationMs:duration});wasVisible=shown;
    }
    return {tick,pause(){tick(true);wasVisible=false;},input(){const at=now();if(at-input>=60000)tick();input=at;},context(value){if(JSON.stringify(context)===JSON.stringify(value))return;tick();context=value?copy(value):null;last=now();}};
  }
  function attach(view,queue,active=()=>true){
    if(view.GrowingLearning)return view.GrowingLearning;
    const doc=view.document,visible=()=>!doc.hidden&&(!doc.hasFocus||doc.hasFocus())&&active()!==false&&(!view.frameElement||view.frameElement.isConnected&&view.frameElement.getClientRects().length>0);
    const clock=tracker({capture:queue.capture,visible});
    const cleanups=[];let timer,closed=false;
    function listen(target,name,fn){target.addEventListener(name,fn);cleanups.push(()=>target.removeEventListener(name,fn));}
    // Background persistence must never inject transport status into learning pages.
    function attempt(data,evidence){if(closed||active()===false)return false;return queue.capture({...data,kind:'attempt',title:text(data.title).slice(0,2000),questionRevision:text(data.questionRevision||fingerprint([data.title,data.expectedAnswer])),answer:text(data.answer).slice(0,20000),expectedAnswer:text(data.expectedAnswer).slice(0,20000),feedback:text(data.feedback).slice(0,20000)},evidence);}
    function question({subject,unitId,q,answer,correct,assisted=false,source='course',feedback='',questionRevision,score,verdict},evidence){
      const title=[q.passage,q.prompt||q.q||q.question||q.title||q.word||q.en||q.id,Array.isArray(q.options||q.opts)?(q.options||q.opts).map((v,i)=>String.fromCharCode(65+i)+'. '+v).join('\n'):null].filter(Boolean).join('\n');
      const expectedAnswer=q.reference??(Array.isArray(q.options||q.opts)&&Number.isInteger(q.answer)?(q.options||q.opts)[q.answer]:q.answer)??q.word??q.en;
      return attempt({subject,unitId,contentId:q.id,title,questionRevision:questionRevision||q.bankRevision||fingerprint([title,expectedAnswer]),source,answer,expectedAnswer,feedback,verdict:verdict||(correct?'correct':'incorrect'),assisted,...(score===undefined?{}:{score})},evidence);
    }
    function handwriting({subject,unitId,q,doc,key,grade,assisted=false}){if(q?.sourcePhoto||doc.practiceSource&&!q?.bankRevision)return true;const evaluated=!grade.needsReview&&Number.isFinite(grade.score)&&(!grade.knowledge||grade.knowledge.every(k=>Number.isFinite(k.score)));return question({subject,unitId,q:{...q,id:q?.id||doc.sourceQuestionId||'handwriting:'+fingerprint(doc.prompt),prompt:doc.prompt,reference:q?.reference},questionRevision:q?.bankRevision||doc.bankRevision||fingerprint(doc.prompt),source:'handwriting',answer:doc.answerText||doc.blankText||'[手写/照片原稿 '+key+'，版本 '+doc.revision+']',feedback:grade.feedback||grade.comment||grade,verdict:evaluated?(grade.score>=80&&(!grade.knowledge||grade.knowledge.every(k=>k.score>=80))?'correct':'incorrect'):'review',score:evaluated?grade.score:undefined,assisted},'original:'+key+':'+doc.revision+':'+grade.at);}
    let current=null;
    const api={attempt,question,handwriting,fingerprint,context(value){current=value;clock.context(value);},get current(){return current;}};view.GrowingLearning=api;
    function pageContext(){if(current)return;try{const url=new URL(view.location.href),unitId=url.searchParams.get('unit')||url.searchParams.get('chapter');if(/^(math|physics|english)-[789][ab]-\d{2}$/.test(unitId))api.context({subject:unitId.split('-')[0],unitId,contentId:url.searchParams.get('node')||url.searchParams.get('topic')||url.searchParams.get('practice')||url.pathname.split('/').pop(),title:doc.title||'课程学习',source:'course-page'});else if(view.parent!==view&&view.parent.GrowingLearning?.current)api.context({...view.parent.GrowingLearning.current,source:'course-embedded'});}catch{/* A cross-origin embedding cannot supply course identity. */}}
    pageContext();listen(doc,'DOMContentLoaded',pageContext);
    for(const name of ['pointerdown','keydown','touchstart','wheel'])listen(doc,name,()=>{if(visible())clock.input();});
    listen(doc,'visibilitychange',()=>doc.hidden?clock.pause():clock.tick());listen(view,'blur',clock.pause);listen(view,'focus',()=>clock.tick());listen(view,'pagehide',()=>{clock.pause();closed=true;clearInterval(timer);void queue.flush();});
    listen(view,'pageshow',()=>{if(closed){closed=false;clock.tick();timer=view.setInterval(()=>clock.tick(),10000);}});
    listen(view,'beforeunload',event=>{if(queue.status().unsaved){event.preventDefault();event.returnValue='学习记录未存盘';}});
    listen(view,'online',()=>void queue.flush());
    timer=view.setInterval(()=>clock.tick(),10000);return api;
  }
  const dailyKey=/^growing-(math|physics)-daily-(?:pilot-)?v1:((?=\1-)(?:math-(?:7a-0[1-6]|7b-(?:0[7-9]|1[0-2])|8a-0[1-5]|8b-(?:0[6-9]|1[01])|9a-0[1-4]|9b-0[5-8])|physics-(?:8a-0[1-5]|8b-(?:0[6-9]|10)|9a-1[1-4]|9b-1[5-8]))):([a-z0-9-]+)$|^growing-english-daily-v1:(english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4]))$/;
  function dailyContext(key){const m=dailyKey.exec(key);return m?{subject:m[1]||'english',unitId:m[2]||m[4],nodeId:m[3]||'unit-daily'}:null;}
  function createDaily({storage,accountId,entries,send,active=()=>true,uuid=()=>globalThis.crypto.randomUUID()}){
    const receiptPrefix='growing-daily-receipt-v1:'+accountId+':';
    let busy=false,error='';
    const requireActive=()=>{if(active()===false)throw Error('daily-account-changed');};
    async function flush(){
      if(busy)return false;busy=true;error='';
      try{
        requireActive();
        const deviceKey='growing-learning-device-v1',deviceId=storage.getItem(deviceKey)||uuid();
        storage.setItem(deviceKey,deviceId);
        // Never enumerate another account's archive. Callers supply only their own keys.
        for(const [key,value] of entries()){
          const context=dailyContext(key);if(!context||!value)continue;
          try{
            const archive=JSON.parse(value);
            if(archive.version!==1||!Array.isArray(archive.attempts))throw Error('daily-invalid-archive');
            for(const source of archive.attempts){
              requireActive();
              if(!source?.id||Object.keys(context).some(k=>source[k]!==undefined&&source[k]!==context[k]))throw Error('daily-invalid-context');
              const attempt={...source,...context},revision=attempt.uploadRevision??0;
              const receipt=receiptPrefix+encodeURIComponent(JSON.stringify([deviceId,key,attempt.id]));
              // A digest also catches legacy changes made by an older client.
              const stamp=JSON.stringify([revision,fingerprint(attempt)]);
              if(storage.getItem(receipt)===stamp)continue;
              try{
                const response=await send({deviceId,key,revision,attempt});requireActive();
                if(response?.attemptId!==attempt.id||response?.revision!==revision)throw Error('daily-invalid-receipt');
                // A stale ack describes only its sent version; newer local work stays pending.
                storage.setItem(receipt,stamp);
              }catch(e){error=e.message;requireActive();}
            }
          }catch(e){error=e.message;requireActive();}
        }
        return !error;
      }catch(e){error=e.message;return false;}finally{busy=false;}
    }
    return {flush,status:()=>({syncing:busy,error})};
  }
  return {create,tracker,attach,fingerprint,validate,dailyContext,createDaily};
});
