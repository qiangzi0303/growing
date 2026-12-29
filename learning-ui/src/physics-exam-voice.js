import css from './physics-answer.css?raw';

// Runs inside the lesson. Keep it self-contained for sandboxed, packaged videos.
function enhanceExam(doc, styles, localStart) {
  const root=doc.getElementById('exam');
  if(!root)return;
  const style=doc.createElement('style');
  style.textContent=styles;
  doc.head.append(style);
  let current,port;
  function disconnect(){
    port?.postMessage('cancel');
    port?.close();
    port=null;
  }
  function bind(){
    const voice=root.querySelector('recall-voice');
    if(voice===current)return;
    disconnect();
    current=voice;
    const field=voice?.field?.();
    if(!field||field.readOnly||!voice.button)return;
    const label=field.closest('label');
    const box=doc.createElement('div');
    box.className='physics-answer';
    field.rows=2;
    field.maxLength=6000;
    field.placeholder='说说你的解答过程…';
    field.setAttribute('aria-label','解答过程');
    (label||field).before(box);
    box.append(field,voice);
    label?.remove();
    const buttonStyle=doc.createElement('style');
    buttonStyle.textContent='button{box-sizing:border-box;width:46px;height:46px;border:0;border-radius:50%;padding:0;background:#24644c;color:white}button::after{content:none}button:focus-visible{outline-color:#166cba}';
    voice.shadowRoot.append(buttonStyle);
    function resize(){
      field.style.height='auto';
      field.style.height=field.scrollHeight+'px';
    }
    field.addEventListener('input',resize);
    resize();
    voice.button.onclick=event=>{
      if(!event.isTrusted)return;
      if(port){port.postMessage('stop');return;}
      const channel=new MessageChannel();
      port=channel.port1;
      const initial=field.value;
      let confirmed=initial;
      voice.setDictating(true);
      field.readOnly=true;
      port.onmessage=({data})=>{
        if(port!==channel.port1||!voice.isConnected)return;
        if(data.text!==undefined){
          confirmed=initial+data.text;
          field.value=confirmed;
          field.dispatchEvent(new Event('input',{bubbles:true}));
        }
        if(data.preview!==undefined)field.value=(confirmed+data.preview).slice(0,6000);
        if(data.status!==undefined)voice.status.textContent=data.status;
        if(data.done){
          port.close();
          port=null;
          field.value=confirmed;
          field.readOnly=false;
          voice.setDictating(false);
        }
        resize();
        field.scrollTop=field.scrollHeight;
      };
      const remaining=6000-initial.length;
      if(localStart)localStart(channel.port2,remaining);
      else doc.defaultView.parent.postMessage({type:'physics-exam-voice',remaining},'*',[channel.port2]);
    };
  }
  new MutationObserver(bind).observe(root,{subtree:true,childList:true});
  bind();
}

export function loadLocalExam(doc,start){
  if(doc)enhanceExam(doc,css,start);
}

export function examVoiceScript(){
  return `<script>document.addEventListener('DOMContentLoaded',()=>{
    (${enhanceExam})(document,${JSON.stringify(css)})
  },{once:true})</script>`;
}

// The opaque iframe cannot request microphone permission. Only the classroom's
// own recall-voice handles audio. A fresh port carries text for one answer only.
export function beginExamVoice(voice,port,remaining,active){
  function reject(status){port.postMessage({done:true,status});port.close();}
  if(!voice?.start||!active()||navigator.userActivation?.isActive===false)
    return reject('请点击麦克风重试，也可以打字。');
  if(!Number.isInteger(remaining)||remaining<1||remaining>6000)
    return reject('已达到字数上限，请精简答案。');
  const field=voice.previousElementSibling;
  field.value='';
  field.maxLength=remaining;
  const events=new AbortController();
  const send=data=>{if(active())port.postMessage(data);};
  const status=new MutationObserver(()=>send({status:voice.status.textContent}));
  status.observe(voice.status,{childList:true});
  function end(){
    if(events.signal.aborted)return;
    events.abort();
    status.disconnect();
    port.postMessage({done:true,status:voice.status.textContent});
    port.close();
    voice.finish();
    field.value='';
  }
  field.addEventListener('input',()=>send({text:field.value}),{signal:events.signal});
  voice.addEventListener('interim',e=>{e.preventDefault();send({preview:e.detail});},{signal:events.signal});
  voice.addEventListener('dictating',e=>{if(!e.detail)queueMicrotask(end);},{signal:events.signal});
  port.onmessage=({data})=>{if(data==='stop'&&voice.session)voice.stop();else end();};
  voice.start();
  if(!voice.session)end();
  return end;
}
