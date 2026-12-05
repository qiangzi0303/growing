/* Shared direct-image assessment for handwritten homework and examination answers. */
(()=>{
  'use strict';
  const C=window.GrowingHandwriting;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function pageImage(strokes,draw,width=800,height=1100,photo=null,maxLength=990000){
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;draw(canvas,strokes);
    const ctx=canvas.getContext('2d');ctx.globalCompositeOperation='destination-over';if(photo)ctx.drawImage(photo,0,0,width,height);ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.globalCompositeOperation='source-over';
    let result=canvas.toDataURL('image/png');
    if(photo){while(result.length>maxLength&&canvas.width>350){const smaller=document.createElement('canvas');smaller.width=Math.round(canvas.width*.85);smaller.height=Math.round(canvas.height*.85);smaller.getContext('2d').drawImage(canvas,0,0,smaller.width,smaller.height);canvas.width=smaller.width;canvas.height=smaller.height;canvas.getContext('2d').drawImage(smaller,0,0);result=canvas.toDataURL('image/png');}}
    return result;
  }
  function textPages(text,maxLength=C.MAX_ANSWER_TEXT){
    if(typeof text!=='string'||!text.trim())throw Error('请先输入答案，再提交批改。');
    if(text.length>maxLength)throw Error('答案不能超过 '+maxLength+' 个字符。');
    const margin=48,lineHeight=34,canvas=document.createElement('canvas');canvas.width=C.WIDTH;canvas.height=C.HEIGHT;
    const ctx=canvas.getContext('2d'),font='22px Arial, sans-serif',maxWidth=C.WIDTH-margin*2,lines=[];
    ctx.font=font;
    for(const paragraph of text.replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n')){
      let line='';
      for(const token of paragraph.match(/\s+|\S+/gu)||[]){
        if(line&&ctx.measureText(line+token).width>maxWidth){lines.push(line);line='';}
        for(const char of token){if(line&&ctx.measureText(line+char).width>maxWidth){lines.push(line);line='';}line+=char;}
      }
      lines.push(line);
    }
    const perPage=Math.floor((C.HEIGHT-margin*2)/lineHeight),pageCount=Math.ceil(lines.length/perPage);
    if(pageCount>C.MAX_PAGES)throw Error('答案排版超过 '+C.MAX_PAGES+' 页，请减少多余空行或分成新的作业；全文已保留。');
    const pages=[];
    for(let page=0;page<pageCount;page++){
      ctx.fillStyle='#fff';ctx.fillRect(0,0,C.WIDTH,C.HEIGHT);ctx.fillStyle='#182a3a';ctx.font=font;ctx.textBaseline='top';
      lines.slice(page*perPage,(page+1)*perPage).forEach((line,i)=>ctx.fillText(line,margin,margin+i*lineHeight));
      const image=canvas.toDataURL('image/png');if(image.length>990000)throw Error('答案页面过大，请分成新的作业；全文已保留。');pages.push(image);
    }
    return pages;
  }
  async function answerPages(doc,loadPhoto){
    const mixed=Object.hasOwn(doc,'blankText');
    if(mixed){
      if(typeof doc.blankText==='string'&&doc.blankText.length>C.MAX_ANSWER_TEXT)throw Error('空位答案不能超过 '+C.MAX_ANSWER_TEXT+' 个字符。');
      if(!C.validate(doc))throw Error('空位文字原稿来源或格式无效。');
    }else if(Object.hasOwn(doc,'answerText')){if(doc.subject!=='english'&&!C.validate(doc))throw Error('文字原稿来源无效。');return textPages(doc.answerText);}
    const text=mixed?C.studentText(doc):'',pages=text.trim()?textPages(text,12000):[];
    const originals=doc.pages.map((strokes,i)=>({strokes,photo:doc.photos?.[i]})).filter(p=>!mixed||p.photo||p.strokes.some(s=>s.tool==='pen'&&s.points.length));
    if(pages.length+originals.length>C.MAX_PAGES)throw Error('文字与图片合计超过 '+C.MAX_PAGES+' 页，请减少多余空行或页面；原稿已保留。');
    return pages.concat(await Promise.all(originals.map(async({strokes,photo})=>{
      let image=null;
      if(photo){if(loadPhoto)image=await loadPhoto(photo);else{image=new Image();image.src=photo;await image.decode();}}
      return pageImage(strokes,C.draw,C.WIDTH,C.HEIGHT,image);
    })));
  }
  async function call(data,signal){
    const native=window.GrowingNative,base=String(native?.cloudApiUrl?.()||'').replace(/\/$/,'');
    const headers={'Content-Type':'application/json','X-Growing-Client':'1'};
    if(native){
      let session;try{session=JSON.parse(localStorage.getItem('growing-cloud-session-v1')||'null');}catch{}
      if(!base||!session?.token||!['Student','Admin'].includes(session.user?.role)||session.user.role==='Student'&&localStorage.getItem('growing-cloud-binding-v1')!==session.user.id)throw Error('请先到云同步中心登录并关联当前学生账号。');
      headers.Authorization='Bearer '+session.token;
    }
    const response=await fetch(base+'/api/handwriting/ai',{method:'POST',credentials:native?'omit':'same-origin',signal,headers,body:JSON.stringify(data)});
    let result;try{result=await response.json();}catch{throw Error('手写批改服务返回无效数据，原稿已保留。');}
    if(!response.ok)throw Error(result.error||'手写批改失败，请稍后重试。');
    return result;
  }
  async function request(data,signal){
    const result=await call({...data,kind:'grade'},signal);
    const g={...result,revision:0,at:new Date().toISOString()},limits=data.subject==='english'?[25,20,35,20]:[20,30,30,20];
    const ids=data.nodeIds||Object.keys(C.knowledgeUnits[data.unitId]||{});
    if(result.source!=='handwriting'||!C.grade(g)||!g.needsReview&&(g.parts.some((v,i)=>v>limits[i])||g.knowledge.some(k=>!ids.includes(k.nodeId))||data.nodeIds&&g.knowledge.length!==ids.length))throw Error('手写批改结果不完整或分数、知识点无效，本次不计分。');
    return result;
  }
  async function reviewOriginal(data,signal){
    const result=await call({...data,kind:'review-original'},signal);
    if(!result||result.source!=='original-paper'||typeof result.needsReview!=='boolean'||!['correct','partial','incorrect','unanswered','review'].includes(result.verdict)||result.needsReview!==(result.verdict==='review')||typeof result.feedback!=='string'||!result.feedback.trim()||!Array.isArray(result.answerAnnotations)||result.answerAnnotations.length>24||result.answerAnnotations.some(a=>!a||a.page!==1||!['correct','partial','incorrect'].includes(a.kind)||typeof a.comment!=='string'||!a.comment.trim()||!['x','y','width','height'].every(k=>typeof a[k]==='number'&&Number.isFinite(a[k]))||a.x<0||a.y<0||a.width<=0||a.height<=0||a.x+a.width>1.00001||a.y+a.height>1.00001)||!Array.isArray(result.corrections)||result.corrections.some(c=>!c||['location','original','issue','correction'].some(k=>typeof c[k]!=='string'||!c[k].trim())))throw Error('原卷批改结果不完整，请重试。');
    return result;
  }
  function details(g,linkPrefix=''){
    const corrections=g.corrections?.length?'<h3>错误指正与订正</h3><ol>'+g.corrections.map(c=>`<li class="assessment-gap"><strong>${esc(c.location)}</strong><p>错误：${esc(c.issue)}</p><p>订正：${esc(c.correction)}</p></li>`).join('')+'</ol>':g.source==='handwriting'&&!g.needsReview?'<p>本次未发现需要订正的错误。</p>':'';
    const knowledge=g.knowledge?'<h3>关联知识点</h3><ul>'+g.knowledge.map(k=>`<li class="${k.score===null||k.score<80?'assessment-gap':''}"><a href="${esc(linkPrefix+C.knowledgeLink(k.nodeId))}" target="_top">${esc(C.knowledgeNodes[k.nodeId])} →</a> · ${C.knowledgeStatus(k.score)}${k.score===null?'':' · '+k.score+'/100'}<p>${esc(k.feedback)}</p></li>`).join('')+'</ul><p class="muted">知识点评价仅反映本题表现。</p>':'';
    return corrections+knowledge;
  }
  window.GrowingHandwritingAI={request,reviewOriginal,pageImage,textPages,answerPages,details};
})();
