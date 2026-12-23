/* Accessible playback adapter around the unmodified EduLab canvas renderer. */
(() => {
 const args=new URLSearchParams(location.search),mode=args.get('mode')==='concept'?'concept':'solution',exporting=args.get('render')==='1';
 const audio=document.getElementById('au'),play=document.getElementById('play'),seek=document.getElementById('seek'),tm=document.getElementById('tm'),line=document.getElementById('line'),err=document.getElementById('error');
 // Each entry contains one independently authored concept or solution timeline.
 const chosen=TL.scenes;
 const start=0,end=chosen.at(-1).end-.03;
 const silent=!!TL.preview_only;let t=start,playing=false,last=0,endedSent=false,raf=0;
 const savedURL=location.href,tempURL=new URL(savedURL);tempURL.searchParams.set('render','1');
 history.replaceState(null,'',tempURL);boot();history.replaceState(null,'',savedURL);
 if(exporting){document.body.classList.add('export');return;}
 if(!silent)audio.src='build/mix.wav';audio.volume=.8;
 const fmt=n=>`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;
 const notify=(event,extra={})=>{if(parent!==window)parent.postMessage({type:'physics-video',event,mode,...extra},location.origin==='null'?'*':location.origin);};
 if(parent!==window){
  cv.style.maxHeight='none';
  new ResizeObserver(()=>notify('resize',{height:document.body.scrollHeight})).observe(document.body);
 }
 const buttons=chosen.map(s=>{let b=document.createElement('button');b.textContent=TAGS[s.id][1];b.onclick=()=>go(Math.max(start,s.start+.8));document.getElementById('scenes').append(b);return [s,b];});
 function show(){
  renderFrame(t);seek.value=(t-start)/(end-start)*1000;tm.textContent=`${fmt(t-start)} / ${fmt(end-start)}`;
  play.textContent=playing?'暂停':'播放';play.setAttribute('aria-label',playing?'暂停动画':'播放动画');
  const sc=chosen.find(s=>t>=s.start&&t<s.end)||chosen.at(-1);buttons.forEach(([s,b])=>b.setAttribute('aria-current',String(s===sc)));
  const ln=sc.lines.find(l=>t>=l.start&&t<l.end+.3);line.textContent=ln?.zh||TAGS[sc.id][1];
 }
 function pause(){playing=false;audio.pause();show();}
 function go(v){t=Math.max(start,Math.min(end,v));endedSent=false;if(!silent)audio.currentTime=t;show();}
 function finish(){t=end;pause();if(!endedSent){endedSent=true;notify('ended');}}
 async function toggle(){
  if(playing){pause();return;}if(t>=end-.06)go(start);err.textContent='';
  if(!silent){audio.currentTime=t;try{await audio.play();}catch{err.textContent='音频暂时无法播放，请重新点击播放。';return;}}
  playing=true;last=performance.now();show();
 }
 play.onclick=toggle;cv.onclick=toggle;seek.oninput=()=>go(start+Number(seek.value)/1000*(end-start));
 document.getElementById('mute').onclick=()=>{audio.muted=!audio.muted;document.getElementById('mute').textContent=audio.muted?'声音关':'声音开';};
 document.getElementById('volume').oninput=e=>{audio.volume=Number(e.target.value);};
 document.getElementById('zoom').onclick=e=>{const on=document.getElementById('stage').classList.toggle('zoom');e.target.setAttribute('aria-pressed',String(on));e.target.textContent=on?'还原画面':'放大画面';};
 document.getElementById('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{err.textContent='当前窗口不支持全屏，可使用“放大画面”。';}};
 addEventListener('keydown',e=>{if(e.target.matches('input,button,textarea'))return;if(e.code==='Space'){e.preventDefault();toggle();}else if(e.key==='ArrowLeft'){e.preventDefault();go(t-5);}else if(e.key==='ArrowRight'){e.preventDefault();go(t+5);}});
 addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin)return;if(e.data?.type==='physics-video-control'&&e.data.action==='pause')pause();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 audio.addEventListener('ended',finish);audio.addEventListener('error',()=>{pause();err.textContent='音频加载失败，请检查同目录的配音文件后刷新。';});
 addEventListener('pagehide',()=>{playing=false;audio.pause();cancelAnimationFrame(raf);});
 function loop(now){if(playing){t=silent?Math.min(end,t+(now-last)/1000):Math.min(end,audio.currentTime);if(t>=end-.02)finish();else show();}last=now;raf=requestAnimationFrame(loop);}
 window.lessonPlayer={pause,seek:go,state:()=>({mode,start,end,time:t,playing,silent})};
 window.ready.then(()=>{if(!silent)audio.currentTime=start;show();raf=requestAnimationFrame(loop);notify('ready');});
})();
