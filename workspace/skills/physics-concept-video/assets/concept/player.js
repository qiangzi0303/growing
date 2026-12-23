/* Accessible playback adapter around the unmodified EduLab canvas renderer. */
(() => {
 const args=new URLSearchParams(location.search),mode='concept',exporting=args.get('render')==='1';
 const audio=document.getElementById('au'),play=document.getElementById('play'),seek=document.getElementById('seek'),line=document.getElementById('line'),err=document.getElementById('error');
 const elapsed=document.getElementById('elapsed'),speed=document.getElementById('speed');
 // Each entry contains one independently authored concept or solution timeline.
 const chosen=TL.scenes;
 const start=0,end=chosen.at(-1).end-.03;
 const silent=!!TL.preview_only;let t=start,playing=false,last=0,endedSent=false,raf=0;
 boot(true);
 if(exporting){document.body.classList.add('export');return;}
 if(!silent)audio.src=audio.dataset.track||'build/mix.wav';audio.volume=.8;
 const fmt=n=>`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;
 const duration=fmt(end-start);
 document.getElementById('duration').textContent=duration;
 function applySpeed(){
   const rate=Number(speed.value);
   // 切换音源后也沿用所选倍速，讲解画面继续跟随音频时间。
   audio.defaultPlaybackRate=rate;
   audio.playbackRate=rate;
   audio.preservesPitch=true;
 }
 speed.onchange=applySpeed;
 applySpeed();
 const notify=(event,extra={})=>{if(parent!==window)parent.postMessage({type:'physics-video',event,mode,...extra},location.origin==='null'?'*':location.origin);};
 if(parent!==window){
  cv.style.maxHeight='none';
  new ResizeObserver(()=>notify('resize',{height:document.body.scrollHeight})).observe(document.body);
 }
 const stage=document.getElementById('stage'),zoom=document.getElementById('zoom'),fullscreen=document.getElementById('fullscreen');
 const mute=document.getElementById('mute'),volume=document.getElementById('volume');
 const track=document.getElementById('segments'),preview=document.getElementById('preview'),chapter=document.getElementById('chapter');
 const titleAt=i=>TAGS[chosen[i].id][1];
 const label=(button,text)=>{
   if(button.title===text)return;
   button.title=text;button.setAttribute('aria-label',text);
 };
 // Match the ends of the track to the centre of the native range thumb.
 const segments=chosen.map((scene,i)=>{
   const bar=document.createElement('i');
   const from=scene.start,to=chosen[i+1]?.start??end;
   bar.style.left=`calc(${100*(from-start)/(end-start)}% + ${i?2:0}px)`;
   bar.style.right=`calc(${100*(end-to)/(end-start)}% + ${i===chosen.length-1?0:2}px)`;
   track.append(bar);
   return {bar,from,to};
 });
 let current=-1,hovered=-1,drag=null,loadingAudio=false;
 function updateTimeline(){
   const active=exam.active()&&!drag,index=active?-1:sceneAt(t);
   const time=fmt(t-start);
   seek.value=(t-start)/(end-start)*1000;
   if(current!==index||elapsed.textContent!==time){
     elapsed.textContent=time;
     chapter.textContent=active?'':titleAt(index);
     seek.setAttribute('aria-valuetext',time+' / '+duration+'，'+(active?'片尾考核':titleAt(index)));
   }
   segments.forEach(({bar,from,to},i)=>{
     if(current===index&&i!==index)return;
     bar.classList.toggle('current',i===index);
     bar.style.setProperty('--fill',100*Math.min(1,Math.max(0,(t-from)/(to-from)))+'%');
   });
   current=index;
 }
 function showPreview(e){
   const rect=track.getBoundingClientRect();
   const ratio=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
   const time=start+ratio*(end-start),index=sceneAt(time);
   if(index!==hovered){
     segments[hovered]?.bar.classList.remove('hovered');
     segments[index].bar.classList.add('hovered');
     hovered=index;
   }
   preview.textContent=fmt(time)+'　'+titleAt(index);
   preview.hidden=false;
   const half=preview.offsetWidth/2;
   preview.style.left=Math.max(half,Math.min(seek.clientWidth-half,6+ratio*rect.width))+'px';
   return time;
 }
 function hidePreview(){
   preview.hidden=true;
   segments[hovered]?.bar.classList.remove('hovered');hovered=-1;
 }
 // Preserve the hit area below the subtitles. A first tap must never seek or press a hidden button.
 const controls=document.getElementById('controls');
 let hideTimer,overBar=false,usingKeys=false,pressed=null;
 function revealBar(){
   clearTimeout(hideTimer);
   controls.classList.add('shown');
 }
 function deferHide(){
   clearTimeout(hideTimer);
   if(overBar||usingKeys||pressed!==null)return;
   hideTimer=setTimeout(()=>{
     hidePreview();
     controls.classList.remove('shown');
   },2000);
 }
 controls.addEventListener('pointerenter',e=>{
   if(e.pointerType!=='mouse')return;
   overBar=true;
   revealBar();
 });
 controls.addEventListener('pointerleave',e=>{
   if(e.pointerType==='mouse'){
     overBar=false;
     usingKeys=false;
   }
   deferHide();
 });
 controls.addEventListener('pointerdown',e=>{
   if(!e.isPrimary)return;
   if(e.pointerType!=='mouse')overBar=false;
   pressed=e.pointerId;
   usingKeys=false;
   clearTimeout(hideTimer);
 },true);
 function releaseBar(e){
   if(pressed!==e.pointerId)return;
   pressed=null;
   // Captured sliders may release outside the bar without a preceding pointerleave.
   overBar=e.pointerType==='mouse'&&controls.contains(document.elementFromPoint(e.clientX,e.clientY));
   deferHide();
 }
 window.addEventListener('pointerup',releaseBar);
 window.addEventListener('pointercancel',releaseBar);
 controls.addEventListener('click',()=>{
   revealBar();
   deferHide();
 });
 function keyboardBar(){
   usingKeys=true;
   revealBar();
 }
 controls.addEventListener('focusin',e=>{
   if(pressed===null&&e.target.matches(':focus-visible'))keyboardBar();
 });
 controls.addEventListener('keydown',keyboardBar);
 controls.addEventListener('focusout',e=>{
   if(controls.contains(e.relatedTarget))return;
   usingKeys=false;
   deferHide();
 });
 // 拖动期间只预览画面，松手时才定位一次音频。
 function clearDrag(){
   if(!drag)return;
   const {id,origin}=drag;
   drag=null;t=origin;
   if(seek.hasPointerCapture(id))seek.releasePointerCapture(id);
   hidePreview();
 }
 function scrub(e){
   if(!drag||drag.id!==e.pointerId)return;
   t=showPreview(e);
   show();
 }
 seek.onpointerdown=e=>{
   if(drag||!e.isPrimary||e.button!==0)return;
   e.preventDefault();
   seek.focus({preventScroll:true});
   seek.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,origin:t,resume:playing||(!silent&&!audio.paused)};
   playing=false;
   audio.pause();
   scrub(e);
 };
 seek.onpointermove=e=>{
   if(drag)scrub(e);
   else if(e.pointerType!=='touch')showPreview(e);
 };
 seek.onpointerleave=()=>{if(!drag)hidePreview();};
 function endDrag(e){
   if(!drag||drag.id!==e.pointerId)return;
   const {resume}=drag;
   const target=e.type==='pointerup'?showPreview(e):null;
   clearDrag();
   if(target!==null)go(target);
   else show();
   if(resume&&!exam.active()&&!document.hidden)toggle();
 }
 seek.onpointerup=seek.onpointercancel=seek.onlostpointercapture=endDrag;
 seek.onkeydown=e=>{
   if(drag){e.preventDefault();return;}
   if(e.key!=='PageDown'&&e.key!=='PageUp')return;
   e.preventDefault();
   const i=exam.active()?chosen.length:sceneAt(t);
   const target=chosen[Math.max(0,i+(e.key==='PageDown'?1:-1))];
   if(target)go(target.start);
 };
 function show(){
  updateTimeline();
  if(exam.active()){
    play.dataset.state='restart';label(play,'从头重播讲解');
    return;
  }
  renderFrame(t);
  if(playing){if(!play.dataset.state)play.dataset.state='pause';}
  else delete play.dataset.state;
  label(play,playing?'暂停':'播放');
  const sc=chosen[current],ln=sc.lines.find(l=>t>=l.start&&t<l.end+.3);
  const subtitle=ln?.zh||TAGS[sc.id][1];
  if(line.textContent!==subtitle)line.textContent=subtitle;
 }
 function pause(){
   clearDrag();
   playing=false;
   audio.pause();
   if(!silent&&!loadingAudio&&!exam.active())t=Math.min(end,audio.currentTime);
   show();
 }
 let clipEnd=null;
 const lectureOnly=!document.getElementById('exam');
 const exam=lectureOnly?{active:()=>false,restore(){}}:mountExam({
   enter(){
     clipEnd=null;t=end;pause();
     setZoom(false);zoom.hidden=true;hidePreview();
     cv.setAttribute('aria-hidden','true');
     ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.drawImage(bgCanvas,0,0);
   },
   replay(scene){
     go(scene.start+.05);
     clipEnd=scene.end-.05;
     play.focus({preventScroll:true});
     toggle();
   }
 });
 // 有些预览服务不支持按字节读取 WAV。只在需要跳转且目标不可定位时读取完整音轨。
 async function loadSeekableAudio(){
   loadingAudio=true;
   playing=playing||!audio.paused;
   audio.pause();
   try{
     const response=await fetch(audio.src);
     if(!response.ok)throw new Error(String(response.status));
     const file=await response.blob();
     audio.src=URL.createObjectURL(file);
     audio.currentTime=drag?.origin??t;
   }catch{
     playing=false;
     err.textContent='音频暂时无法定位，请重新拖动进度条。';
   }finally{
     loadingAudio=false;
   }
   if(playing){
     playing=false;
     toggle();
   }else show();
 }
 function positionAudio(){
   if(silent||loadingAudio)return;
   const ranges=audio.seekable;
   if(t>0&&t<end&&/^https?:/.test(audio.src)&&audio.readyState>=1&&
      (!ranges.length||ranges.end(ranges.length-1)<t)){
     loadSeekableAudio();
   }else audio.currentTime=t;
 }
 function go(v){
   clearDrag();
   if(exam.active()){
     exam.close();zoom.hidden=false;cv.removeAttribute('aria-hidden');
   }
   clipEnd=null;t=Math.max(start,Math.min(end,v));endedSent=false;
   positionAudio();
   show();
   if(t>=end)finish();
 }
 function finish(){
   if(drag||exam.active())return;
   const replaying=clipEnd!==null;
   if(lectureOnly){
     playing=false;audio.pause();t=start;positionAudio();show();
   }else exam.open();
   if(!replaying&&!endedSent){endedSent=true;notify('ended');}
 }
 async function toggle(){
  if(drag)return;
  if(playing||(!silent&&!audio.paused)){pause();return;}
  if(exam.active())go(start);
  err.textContent='';
  if(loadingAudio){playing=true;show();return;}
  // 普通续播沿用音频的暂停位置，只有显式跳转才在 go() 中定位。
  if(!silent){
    try{await audio.play();}
    catch(error){
      if(error.name!=='AbortError')err.textContent='音频暂时无法播放，请重新点击播放。';
      return;
    }
  }
  if(drag||loadingAudio||exam.active()||(!silent&&audio.paused))return;
  playing=true;last=performance.now();show();
 }
 play.onclick=toggle;cv.onclick=toggle;
 seek.oninput=()=>{if(!drag)go(start+Number(seek.value)/1000*(end-start));};
 function updateSound(){
   const off=audio.muted||audio.volume===0;
   mute.classList.toggle('muted',off);
   label(mute,off?'取消静音':'静音');
   volume.value=off?0:audio.volume;
   volume.setAttribute('aria-valuetext',Math.round(Number(volume.value)*100)+'%');
 }
 mute.onclick=()=>{
   if(audio.volume===0){audio.volume=.8;audio.muted=false;}
   else audio.muted=!audio.muted;
   mute.focus({preventScroll:true});
 };
 volume.oninput=()=>{audio.volume=Number(volume.value);audio.muted=false;};
 audio.onvolumechange=updateSound;updateSound();
 function setZoom(on){
   stage.classList.toggle('zoom',on);
   stage.scrollLeft=on?(stage.scrollWidth-stage.clientWidth)/2:0;
   stage.scrollTop=on?(stage.scrollHeight-stage.clientHeight)/2:0;
   zoom.setAttribute('aria-pressed',String(on));label(zoom,on?'还原画面':'放大画面');
 }
 zoom.onclick=()=>setZoom(!stage.classList.contains('zoom'));
 document.addEventListener('fullscreenchange',()=>label(fullscreen,document.fullscreenElement?'退出全屏':'全屏'));
 fullscreen.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{err.textContent='当前窗口不支持全屏。';}};
 addEventListener('keydown',e=>{if(exam.active()||e.target.matches('input,button,textarea,select'))return;if(e.code==='Space'){e.preventDefault();toggle();}else if(e.key==='ArrowLeft'){e.preventDefault();go(t-5);}else if(e.key==='ArrowRight'){e.preventDefault();go(t+5);}});
 addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin)return;if(e.data?.type==='physics-video-control'&&e.data.action==='pause')pause();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 audio.addEventListener('ended',()=>{if(!loadingAudio&&audio.ended)finish();});
 audio.addEventListener('error',()=>{pause();err.textContent='音频加载失败，请检查同目录的配音文件后刷新。';});
 addEventListener('pagehide',()=>{pause();cancelAnimationFrame(raf);});
 addEventListener('pageshow',e=>{if(e.persisted)raf=requestAnimationFrame(loop);});
 function loop(now){
   if(playing&&!loadingAudio&&!drag&&!audio.seeking){
     t=silent?Math.min(end,t+(now-last)*audio.playbackRate/1000):Math.min(end,audio.currentTime);
     if(t>=(clipEnd??end)-.02)finish();else show();
   }
   last=now;raf=requestAnimationFrame(loop);
 }
 window.lessonPlayer={pause,seek:go,state:()=>({mode,start,end,time:t,playing,silent})};
 window.ready.then(()=>{show();exam.restore();raf=requestAnimationFrame(loop);notify('ready');});
})();
