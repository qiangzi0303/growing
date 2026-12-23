// 本地课仅记录当前标签页的答题过程，不调用正式课堂的批改或奖励服务。
function dailyExam(source){
  const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const format=s=>esc(s).replace(/\\[()]/g,'').replace(/\\rm\b/g,'').replace(/\\ne\b/g,'≠')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,'($1)/($2)').replace(/\^\{?(-?\d+)\}?/g,'<sup>$1</sup>')
    .replace(/\n+/g,'<br>');
  const picture=(src,label)=>`<img class="figure" src="${esc(src)}" alt="${label}">`;
  const optionImages=q=>q.type==='choice'&&q.images.length===4;
  const questions=source.map((q,i)=>({
    ...q,points:q.points*10,key:q.answer,title:esc(q.lesson),
    topic:['选择题','填空题','基础解答','提高解答'][i],
    choices:q.options?.map((s,j)=>optionImages(q)?picture(q.images[j],'选项 '+'ABCD'[j]):format(s)),
    hints:['再读题目，留意判断条件。','还可以再试一次。']
  }));
  const drafts=[];
  const written=i=>questions[i].type!=='choice';
  const earned=i=>drafts[i].score??0;
  const done=i=>drafts[i].score!==null;
  const reset=()=>drafts.splice(0,drafts.length,...source.map(()=>({values:[],lines:[],submitted:false,score:null,auto:false})));
  reset();
  function restore(rows){
    if(!Array.isArray(rows)||rows.length!==source.length||!rows.every((r,i)=>
      r&&Array.isArray(r.values)&&r.values.every(v=>typeof v==='string')&&
      Array.isArray(r.lines)&&r.lines.every(line=>typeof line==='string'&&/^[ML0-9. ,]+$/.test(line))&&
      (r.score===null||r.submitted&&Number.isInteger(r.score)&&r.score>=0&&r.score<=questions[i].points)))return false;
    drafts.splice(0,drafts.length,...rows);return true;
  }
  function prompt(i){
    const q=questions[i],d=drafts[i];
    const [text,...table]=q.prompt.split(/\n(?=\|)/);
    let body=format(text),slot=0;
    if(q.type==='fill')body=body.replace(/[_＿]{2,}/g,()=>{
      const value=esc(d.values[slot++]);
      return `<input class="blank" aria-label="第 ${slot} 空" value="${value}" autocomplete="off" ${d.submitted?'readonly':''}>`;
    });
    if(table.length)body+='</p><div class="data"><table>'+table.filter(row=>!row.startsWith('|---'))
      .map(row=>'<tr>'+row.trim().slice(1,-1).split('|').map(cell=>'<td>'+format(cell)+'</td>').join('')+'</tr>').join('')+'</table></div><p>';
    const images=optionImages(q)?'':q.images.map((url,j)=>picture(url,'题图 '+(j+1))).join('');
    return `<div class="note">${q.topic}</div><p>${body}</p>${images}`;
  }
  function editor(i){
    const q=questions[i],d=drafts[i];
    if(q.type==='fill')return d.submitted?'':'<p class="note">请在题干空格中填写答案。</p>';
    const underlay=d.lines.length&&q.images.length===1&&/作图|画出|补全|补画|画图/.test(q.prompt)?
      `<image href="${esc(q.images[0])}" width="720" height="440"/>`:'';
    return `<label>解答过程<textarea rows="3" ${d.submitted?'readonly':'placeholder="说出解答过程，也可以打字"'}>${esc(d.values[0])}</textarea></label>
      ${d.submitted?'':'<recall-voice></recall-voice>'}
      ${d.lines.length?`<details><summary>查看原手写答案</summary><svg class="paper" viewBox="0 0 720 440" role="img" aria-label="原手写答案">${underlay}${d.lines.map(l=>`<path d="${esc(l)}"/>`).join('')}</svg></details>`:''}`;
  }
  function solution(i){
    const q=questions[i];
    const answer=written(i)?`<p>参考答案　${format(q.answer)}</p><p class="note">评分细则（原题 ${source[i].points} 分）<br>${format(q.rubric)}</p>`:'';
    return answer+`<p>${format(q.explanation)}</p>`;
  }
  function actions(i){
    const q=questions[i];
    if(!drafts[i].submitted)return '<div class="actions"><button id="submitWork" class="primary" disabled>提交本题</button></div>';
    const scores=q.type==='fill'?[0,q.points]:Array.from({length:q.points/5+1},(_,n)=>5*n);
    return `<strong>${q.type==='fill'?'写法不同，请核对是否等价':'对照参考答案给自己评分'}</strong>
      ${solution(i)}<label>原题得分
      <select id="mark"><option value="">请选择</option>${scores.map(n=>`<option value="${n}">${n/10} 分（计 ${n} 分）</option>`).join('')}</select></label>
      <div class="actions"><button id="confirmMark" class="primary" disabled>确认自评</button></div>`;
  }
  function bind(root,i,save,update){
    const d=drafts[i],q=questions[i],find=s=>root.querySelector(s);
    if(done(i))return;
    if(d.submitted){
      const mark=find('#mark'),confirm=find('#confirmMark');
      mark.onchange=()=>confirm.disabled=!mark.value;
      confirm.onclick=()=>{if(mark.value){d.score=Number(mark.value);update();}};
      return;
    }
    const fields=[...root.querySelectorAll('.blank,textarea')],submit=find('#submitWork'),voice=find('recall-voice');
    function canSubmit(){
      submit.disabled=voice?.hasAttribute('dictating')||(!d.lines.length&&!d.values.every(v=>v.trim()));
    }
    function sync(){
      d.values=fields.map(el=>el.value);
      canSubmit();
      save();
    }
    fields.forEach(el=>el.oninput=sync);
    voice?.addEventListener('dictating',canSubmit);
    sync();
    submit.onclick=()=>{
      sync();if(submit.disabled)return;
      d.submitted=true;
      if(q.type==='fill'){
        const norm=s=>s.normalize('NFKC').replace(/\s/g,'').replaceAll('−','-').replaceAll('度','°');
        const keys=q.answer.split(/[;；]/);
        if(keys.length===d.values.length&&keys.every((s,n)=>norm(s)===norm(d.values[n]))){d.score=q.points;d.auto=true;}
      }
      update();
    };
  }
  return {version:':'+dailyRevision,questions,drafts,written,done,earned,reset,restore,prompt,editor,actions,solution,bind,
    verdict:i=>drafts[i].auto?'答对了':'自评得分'};
}
