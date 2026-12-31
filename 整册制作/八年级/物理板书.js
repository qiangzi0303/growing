const TAGS={question:['1','从问题出发'],method:['2','观察与推理'],check:['3','辨析与复述']}
const SC={}
PROB_IMG.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(boardData.svg)
function boardText(value,x,y,size,color,limit){
 ctx.fillStyle=color
 ctx.font='600 '+size+'px "Microsoft YaHei",sans-serif'
 ctx.textAlign='left'
 let row=''
 for(const ch of value){
  if(ctx.measureText(row+ch).width>limit){ctx.fillText(row,x,y);row='';y+=size+18}
  row+=ch
 }
 ctx.fillText(row,x,y)
}
function explainBoard(i,t,S){
 ctx.save()
 const {title,recall,rule,trap}=boardData
 const scene=TL.scenes[i]
 let k=0
 while(k+1<S.n&&t>=S.cue(k+1))k++
 boardText(title,95,208,56,C.ink,1690)
 const progress=S.P(S.cue(k),S.dur(k))
 ctx.fillStyle='#f5fafc'
 ctx.fillRect(86,289,880,424)
 if(PROB_IMG.naturalWidth)ctx.drawImage(PROB_IMG,86,289,880,424)
 ctx.fillStyle=C.blue
 ctx.fillRect(86,713,880*(k+progress)/S.n,7)
 boardText(['先想一想','读图找依据','常见误区'][i],1040,323,40,C.yellow,760)
 const main=i===1?scene.lines[k].zh:i===0?recall:trap
 boardText(main,1040,414,42,C.ink,785)
 if(i!==1&&k+1===S.n){
  ctx.globalAlpha*=S.P(S.cue(k),.45)
  boardText(rule,95,786,36,C.green,1680)
 }
 if(i===1){
  for(let j=0;j<S.n;j++){
   ctx.fillStyle=j===k?C.yellow:j<k?C.green:C.gray
   ctx.fillRect(1040+j*760/S.n,756,740/S.n-8,10)
  }
 }
 ctx.restore()
}
SC.question=(lt,S)=>explainBoard(0,lt,S)
SC.method=(lt,S)=>explainBoard(1,lt,S)
SC.check=(lt,S)=>explainBoard(2,lt,S)
