import {RealtimeConnection} from '../../app/src/main/assets/web/app-design/companion-duck/realtime-client.js';

// Keep the classroom defaults untouched. Oral answers can be just two syllables.
class OralConnection extends RealtimeConnection {
  send(event){
    if(event.type==='session.update'&&this.microphone){
      event.session.input_audio_transcription={model:'qwen3-asr-flash-realtime'};
      event.session.turn_detection={type:'server_vad',threshold:.3,prefix_padding_ms:400,silence_duration_ms:800};
    }
    return super.send(event);
  }
}

// Leave turn boundaries to Qwen. Locally lower the duck's volume while a
// sustained nearby voice is audible, before the remote speech event arrives.
function monitorMic(c, missed, reconnect){
  const source=c.context.createMediaStreamSource(c.stream);
  const analyser=c.context.createAnalyser();
  analyser.fftSize=2048;
  source.connect(analyser);
  const samples=new Float32Array(analyser.fftSize);
  let voiced=0,lastVoice=0,unconfirmed=false;
  const timer=setInterval(()=>{
    // An RTC channel can stay in "closing" without ever firing "close".
    if(c.ready&&c.channel?.readyState!=='open'){reconnect();return}
    analyser.getFloatTimeDomainData(samples);
    const rms=Math.sqrt(samples.reduce((n,x)=>n+x*x,0)/samples.length);
    const now=performance.now();
    if(rms>.035){
      lastVoice=now;
      if(++voiced>=3 && c.sounding)c.audio.volume=.12;
      if(voiced>=6 && !c.sounding)unconfirmed=true;
    }else if(now-lastVoice>150)voiced=0;
    if(now-lastVoice>450)c.audio.volume=1;
    if(unconfirmed&&now-lastVoice>2000){
      unconfirmed=false;
      if(!c.busy&&!c.sounding)missed();
    }
  },40);
  return {
    heard(){unconfirmed=false;voiced=0;c.audio.volume=1},
    close(){clearInterval(timer);source.disconnect();analyser.disconnect()}
  };
}


function voiceNotice(error){
 const message=String(error?.message||error||'');
 if(/^(麦克风未获授权|未找到可用麦克风|麦克风暂不可用)/.test(message))return message;
 if(/重启本地课堂/.test(message))return '请重启本地课堂，刷新页面后再点麦克风。';
 if(/本机尚未配置/.test(message))return '本机课堂还没配置实时语音，请联系管理员。';
 if(/登录|账号已切换|学习会话已变化/.test(message))return '请重新登录并打开课堂，再点麦克风。';
 if(/配置已更新|尚未加载/.test(message))return '请刷新课堂页面，再点麦克风。';
 if(/未配置|配置实时语音|未开通|未启用/.test(message))return '实时语音服务尚未开通，请联系管理员。';
 if(/不支持实时语音/.test(message))return '当前浏览器不支持实时语音，请更新后重试。';
 if(/播放|声音/.test(message))return '请允许页面播放声音，再点麦克风。';
 if(/频繁|额度/.test(message))return '语音服务正忙，请稍后再点麦克风。';
 return '语音连接中断，请检查网络后再点麦克风，也可以打字继续。';
}

export function oralVoice({guide,change,ready,commit,heard,active,finished}){
 let current,retryTimer,disconnectTimer;
 function release(){
  clearTimeout(retryTimer);clearTimeout(disconnectTimer);
  const old=current;current=null;
  old?.monitor?.close();old?.stop();
 }
 function stop(message=''){
  release();change(message);
 }
 function say(text){
  if(!current?.ready)return;
  current.script=text;
  current.update();
  current.request('请自然读出本轮完整原文，包括开头的反馈，不要自行补充。');
 }
 async function start(mic=true,attempt=0){
  if(!attempt){
   stop();
   window.dispatchEvent(new Event('duck:course-audio-start'));
  }else{
   if(!active()||finished()||document.hidden){stop();return}
   release();
  }
  const seen=new Set();
  let user=null,turn=null;
  function reconnect(){
   if(current!==c||c.recovering)return;
   if(!active()||finished()||document.hidden){stop();return}
   if(!mic||attempt>=2){stop(voiceNotice(''));return}
   c.recovering=true;
   c.monitor?.close();c.monitor=null;c.stop();
   change('语音断开了，正在重新连接…');
   retryTimer=setTimeout(()=>start(true,attempt+1),attempt?1800:500);
  }
  function afterPlayback(){
   if(c.followup){
    const text=c.followup;c.followup=null;say(text);
   }else if(!mic||finished())stop();
   else change('我在听，慢慢说');
  }
  function finish(){
   if(!user?.text||!turn?.done||turn.reading)return;
   const pending=user,reply=turn.text,played=turn.played;
   user=null;turn=null;
   const result=commit(pending.text,reply);
   if(!result){heard('');change('我在听，可以接着说。');return}
   attempt=0;
   c.followup=result.followup;
   if(!finished())c.update();
   if(played)afterPlayback();
  }
  const c=new OralConnection({
   instructions:()=>c.script?'你是小鸭。只朗读原文，不回答问题。原文：'+c.script:guide(),
   onState(state){
    if(current===c&&!c.recovering)change(({listen:'我在听，慢慢说',think:'小鸭在想…',speak:'小鸭在说话'})[state]||'');
   },
   onError(error){
    if(current!==c||c.recovering)return;
    if(mic&&/连接已断开/.test(error)){reconnect();return}
    if(mic&&c.ready&&/实时服务返回错误/.test(error)){
     // A turn may be cancelled while the student is interrupting. Keep the stream.
     if(user?.text){commit(user.text,'');user=null}
     turn=null;c.followup=null;c.script='';c.update();return;
    }
    stop(voiceNotice(error));
   },
   onEvent(e){
    if(current!==c||c.recovering)return;
    if(!active()){stop();return}
    const type=e.type;
    if(type==='input_audio_buffer.speech_started'){
     c.monitor?.heard();c.script='';c.followup=null;heard('');
     user={id:e.item_id};turn=null;
    }
    if(type==='conversation.item.input_audio_transcription.delta'&&user)change(e.text||e.delta||'我在听');
    if(type==='conversation.item.input_audio_transcription.completed'){
     const id=e.item_id||e.event_id;
     if(!user||user.id&&e.item_id&&user.id!==e.item_id||id&&seen.has(id))return;
     if(id)seen.add(id);
     c.monitor?.heard();
     user.text=e.transcript?.trim();
     if(!user.text){user=null;change('没听清，请再说一遍');return}
     heard(user.text);finish();return;
    }
    if(type==='response.created'){
     turn={id:e.response?.id,text:'',reading:!!c.script};
     if(c.script){c.script='';if(mic)c.update()}
    }
    if(type==='duck.playback.finished'){
     if(turn)turn.played=true;
     afterPlayback();return;
    }
    const responseId=e.response_id||e.response?.id;
    if(!turn||responseId&&turn.id!==responseId)return;
    if(/^response\.(output_)?audio_transcript\.delta$/.test(type)){
     turn.text+=e.delta||'';change(turn.text);
    }
    if(/^response\.(output_)?audio_transcript\.done$/.test(type)){
     if(e.transcript)turn.text=e.transcript;
     turn.done=true;finish();
    }
    if(type==='response.done'&&turn){
     if(e.response?.status&&e.response.status!=='completed'){turn=null;user=null;heard('');change('我在听，请接着说。');return}
     if(!turn.text)turn.text=e.response?.output?.flatMap(item=>item.content||[]).map(part=>part.transcript||part.text||'').join('')||'';
     turn.done=true;finish();
    }
   }
  });
  c.submit=text=>{
   if(!mic||!c.ready||c.recovering||user||c.channel.readyState!=='open')return false;
   c.script='';c.followup=null;turn=null;user={text};heard(text);
   c.update();c.request(text);return true;
  };
  current=c;change(attempt?'正在重新连接语音…':'正在开启语音…');
  try{
   await c.start({microphone:mic});
   if(current!==c||!c.ready)return;
   if(!active()){stop();return}
   if(mic){
    c.monitor=monitorMic(c,()=>{if(!user)change('没听清，请再说一遍')},reconnect);
    c.channel.addEventListener('close',reconnect);
    c.pc.addEventListener('connectionstatechange',()=>{
     if(current!==c||c.recovering)return;
     clearTimeout(disconnectTimer);
     if(c.pc?.connectionState==='disconnected')disconnectTimer=setTimeout(reconnect,5000);
    });
   }
   if(!user)say(ready());
  }catch(error){
   if(current!==c)return;
   if(attempt&&/超时|连接失败|断开|Failed to fetch/.test(error.message))reconnect();
   else stop(voiceNotice(error));
  }
 }
 return {start,stop,say,submit:text=>current?.submit(text)??false,get active(){return !!current}};
}
