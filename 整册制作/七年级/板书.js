function paragraph(text,x,y,width,size,color,progress=1){
 let row='',rows=[]
 g.font='600 '+size+'px "Microsoft YaHei",sans-serif'
 for(const ch of text){
  if(g.measureText(row+ch).width>width){rows.push(row);row=''}
  row+=ch
 }
 rows.push(row)
 rows.forEach((s,i)=>{if(i/rows.length<=progress)txt(s,x,y+i*size*1.53,size,color,'left',width)})
}
function draw(){
 const t=a.currentTime,i=Math.max(0,beats.findLastIndex(b=>b[0]<=t)),[at,label,caption,board]=beats[i];
 const f=Math.min(1,(t-at)/1.6);
 g.fillStyle='#0c192b';g.fillRect(0,0,1280,650);
 txt(meta.section+'   '+meta.title,56,65,42,white,'left');txt(label,1220,65,34,mint,'right');line(52,120,1228,120,'#2c425d',2);
 const prompt=beats[i<4?0:4][2].replace('请暂停想一想。','')
 paragraph(prompt,54,198,575,38,white)
 line(656,166,656,565,'#304562',3)
 paragraph(i===0?'先想一想，题目给出了哪些条件？':i===3||i===4?caption:board,707,201,510,38,gold,f)
 line(707,505,707+488*f,505,mint,4)
 txt(i<4?'例题推导':'迁移练习',707,558,31,dim,'left')
