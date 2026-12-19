'use strict'
const app=document.querySelector('#app'), voice=document.querySelector('#voice')
const chapters=['奇怪的咖啡','停电前的录像','没有改变的声音','可疑的黑影','消失的十分钟','重新登台']
const units=['五感','五变','三保持','二像','be 动词','综合辨析']
const forks={
 0:['coffee','后台留下两条线索，你先查哪一条？','检查咖啡杯','回放手机录像','cup','phone'],
 10:['listen','录音里藏着几种声音，你想先听哪一段？','先听雨中的原声','先听门后的回声','rain','echo'],
 18:['stage','主唱还是不敢上台，你想怎样帮他？','播放他的清唱','陪他打四拍','play','beat']
}
const key='growing-english-course-v1:missing-ten',chapter=i=>[5,10,13,15,18,20].findIndex(v=>i<v)
const storage=(()=>{
 try{
  const cloud=window.GrowingCloudHost?.cloud||window.GrowingCloud||window.top.GrowingCloud
  if(cloud?.storage)return cloud.storage(window)
 }catch(e){if(e.name!=='SecurityError')throw e}
 return localStorage
})()
let run=null
try {
 const data=JSON.parse(storage.getItem(key))
 if(data && Array.isArray(data.answers)&&data.answers.length<=20&&Array.isArray(data.tries)&&Object.hasOwn(screenplay,data.clip)&&['watch','fork','ask','resolved','result'].includes(data.page))run=data
}catch{}
function save(){try{storage.setItem(key,JSON.stringify(run))}catch{}}
function score(){return run.answers.reduce((s,a)=>s+a.points,0)}
function show(html){
 voice.pause()
 const old=app.querySelector('video')
 if(old){old.onended=null;old.pause()}
 app.innerHTML=html
 scrollTo(0,0)
 const title=app.querySelector('h2,h1')
 if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
}
function home(){
 show('<section class="hero"><div class="posters" aria-hidden="true">'+[1,3,2].map(n=>'<div><img src="'+n+'.webp" alt=""></div>').join('')+'</div><article><div class="eyebrow">初二英语　 /　系动词互动剧</div><h1>消失的十分钟</h1><div class="eng">THE MISSING TEN MINUTES</div><p class="lead">17:50，礼堂突然停电。<br>灯亮了，主唱却不见了。</p><span class="muted">六幕校园悬疑剧 · 3 次剧情选择 · 20 道推理题</span><div class="actions">'+(run?'<button class="primary" data-go="resume">'+(run.page==='result'?'查看成绩':'继续调查　'+run.answers.length+'/20')+'</button><button data-go="reset">重新开始</button>':'<button class="primary" data-go="new">▶　开始调查</button>')+'</div></article></section>')
 const back=document.createElement('a')
 back.href='../../units.html?subject=english&term='+(new URLSearchParams(location.search).get('term')==='lower'?'lower':'upper')
 back.textContent='‹ 返回英语目录'
 back.className='back-link'
 back.style.cssText='display:inline-flex;align-items:center;min-height:44px;margin-top:12px;color:var(--dim);text-decoration:none'
 app.querySelector('article').append(back)
}
function header(title){return '<header><button class="home" data-go="home">‹　封面</button><b>'+title+'</b><span>'+score()+' 分</span></header>'}
function pane(body,i=run.answers.length){
 const c=chapter(Math.min(19,i))
 show('<section class="shell">'+header('第'+(c+1)+'幕　'+chapters[c])+'<div class="track" aria-hidden="true">'+quiz.map((_,n)=>'<i class="'+(n<i?'done':n===i?'here':'')+'"></i>').join('')+'</div><div class="paper">'+body+'</div></section>')
}
function advance(page){run.page=page;save();render()}
function watch(id){run.clip=String(id);run.time=0;advance('watch')}
function video(id,done,again=false){
 const data=screenplay[id],i=Math.min(run.answers.length,19)
 let info=id==='start'?'序幕 · 音乐节前夕':id==='end'?'终幕 · 18:00':chapters[chapter(i)]
 show('<section class="film">'+header(info)+'<video playsinline controls preload="auto" aria-label="'+info+'" src="media/'+id+'.mp4"></video><footer><button data-go="rewind">从头播放</button><small>'+(again?'回看本段':'已完成 '+run.answers.length+' / 20 题')+'</small><button id="proceed">'+(again?'返回':'进入选择')+'</button></footer><details class="transcript"><summary>对白与译文</summary>'+data.rows.map(x=>'<p>'+(x.k?['','林泽','苏晴','陈老师'][x.k]+'　':'')+x.text+(x.tag&&x.k?'　'+x.tag:'')+'</p>').join('')+'</details></section>')
 const v=app.querySelector('video'),next=app.querySelector('#proceed')
 let ended=false
 function finish(){if(ended)return;ended=true;done()}
 if(!again){
  next.hidden=true
  v.addEventListener('timeupdate',()=>{
   if(!v.isConnected||v.ended)return
   if(Math.abs(run.time-v.currentTime)>1){run.time=v.currentTime;save()}
  })
  if(run.time>1)v.currentTime=run.time
 }
 v.onended=finish;next.onclick=finish
 const msg=app.querySelector('small')
 v.onerror=()=>{msg.textContent='本段未能打开，可查看下方对白';next.hidden=false}
 v.play().catch(()=>{if(v.isConnected&&!v.error)msg.textContent='点播放继续'})
}
function after(){
 run.time=0
 if(run.clip==='end')return advance('result')
 if(run.clip==='start')return advance('fork')
 if(!Number(run.clip))return watch(run.answers.length+1)
 advance('ask')
}
function question(){
 const resolved=run.page==='resolved',i=run.answers.length-(resolved?1:0)
 const [prompt,choices,correct,h1,h2,why]=quiz[i]
 let tried=resolved?run.answers[i].tried:run.tries
 const good=tried.at(-1)===correct,points=resolved?run.answers[i].points:0
 let buttons=choices.split('|').map((v,n)=>{
  const wrong=tried.includes(v)&&v!==correct,ok=resolved&&v===correct
  return '<button class="option '+(ok?'ok':wrong?'bad':'')+'" data-answer="'+n+'" '+(wrong||resolved?'disabled':'')+'><span>'+('ABCD'[n])+'</span>'+v+(ok?'　✓':wrong?'　×':'')+'</button>'
 }).join('')
 let feedback='',action=''
 if(resolved||tried.length){
  const face=resolved?(good?'1e0':'3e2'):tried.length===1?'2e1':'3e1'
  feedback='<img src="'+face+'.webp" alt=""><div><b>'+(resolved?(good?'推理正确　+'+points+' 分':'陈老师讲解　0 分'):tried.length===1?'苏晴 · 再查一次':'陈老师 · 最后一次机会')+'</b><p>'+(resolved?why:tried.length===1?h1:h2)+'</p></div>'
 }
 if(resolved)action='<button data-go="listen">听讲解</button><button class="primary" data-go="next">'+(i===19?'回到舞台':'继续调查')+'　→</button>'
 pane('<div class="row"><span class="kicker">'+units[chapter(i)]+'　'+(i+1)+' / 20</span><small>'+(resolved?'已完成':'剩余 '+(3-tried.length)+' 次机会')+'</small></div><h2>'+prompt+'</h2><div class="answers">'+buttons+'</div><div class="report" role="status">'+feedback+'</div><div class="row"><button data-go="replay">重看线索</button><div class="row">'+action+'</div></div>',i)
 if(resolved)app.querySelector('[data-go=next]').focus({preventScroll:true})
}
function answer(n){
 if(run.page!=='ask')return
 const q=quiz[run.answers.length],value=q[1].split('|')[n]
 if(run.tries.includes(value))return
 run.tries.push(value)
 if(value===q[2]||run.tries.length===3){
  const points=value===q[2]?[5,3,1][run.tries.length-1]:0
  run.answers.push({tried:run.tries,points});run.tries=[]
  advance('resolved');listen(run.answers.length-1)
 }else advance('ask')
}
function listen(i){
 voice.src='media/why'+i+'.mp3';voice.play().catch(()=>{})
}
function result(){
 const count=run.answers.filter(x=>x.points===5).length
 let html='<section class="shell">'+header('音乐节 · 结案记录')+'<article class="paper"><div class="eyebrow">18:00　 /　演出开始</div><h2>主唱回到了舞台</h2><strong class="total">'+score()+'</strong> / 100 分<p>首次答对 '+count+' 题 · 可展开题目复听讲解</p><div class="stats">'
 units.forEach((u,j)=>{const items=run.answers.filter((_,i)=>chapter(i)===j);html+='<div>'+u+'　<b>'+items.reduce((s,a)=>s+a.points,0)+' / '+items.length*5+'</b></div>'})
 html+='</div>'
 run.answers.forEach((a,i)=>{
  const q=quiz[i]
  html+='<details class="review"><summary>'+(i+1)+'　'+q[0]+'　<b class="pass">'+a.points+' 分</b></summary><p>你的选择　'+a.tried.join(' → ')+'</p><p>答案　'+q[2]+'</p><p>'+q[5]+'</p><button data-why="'+i+'">听陈老师讲解</button></details>'
 })
 show(html+'<div class="actions"><button class="primary" data-go="reset">重新调查</button><button data-go="home">回到封面</button></div></article></section>')
}
function render(){
 if(run.page==='watch')return video(run.clip,after)
 if(run.page==='result')return result()
 if(run.page==='fork'){
  let f=forks[run.answers.length]
  pane('<img class="branchImg" src="'+f[0]+'.webp" alt=""><div class="kicker">剧情选择 · 不计分</div><h2>'+f[1]+'</h2><div class="answers">'+[0,1].map(k=>'<button class="option" data-path="'+k+'"><span>'+('AB'[k])+'</span>'+f[k+2]+'</button>').join('')+'</div>')
  return
 }
 question()
}
function begin(){run={answers:[],tries:[],paths:[],clip:'start',page:'watch',time:0};advance('watch')}
app.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b||b.disabled)return
 const d=b.dataset
 if(d.answer!==undefined)return answer(+d.answer)
 if(d.why!==undefined)return listen(+d.why)
 if(d.path!==undefined){
  const id=forks[run.answers.length][4+Number(d.path)]
  run.paths.push(id);watch(id);return
 }
 switch(d.go){
 case 'home':home();break
 case 'new':begin();break
 case 'resume':render();break
 case 'reset':if(confirm('重新调查会清除本次成绩和进度，确定重新开始吗？'))begin();break
 case 'rewind':{let v=app.querySelector('video');v.currentTime=0;v.play().catch(()=>{});break}
 case 'replay':video(run.clip,render,true);break
 case 'listen':listen(run.answers.length-1);break
 case 'next':{let n=run.answers.length;if(n===20)watch('end');else if(forks[n])advance('fork');else watch(n+1);break}
 }
})
home()
