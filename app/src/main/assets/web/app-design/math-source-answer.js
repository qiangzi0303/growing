/* Small arithmetic parser for the reviewed fill-in questions; never evaluates JavaScript. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GrowingMathSourceAnswer=factory();})(globalThis,()=>{
 'use strict';
 const normalize=s=>String(s).normalize('NFKC').replace(/\\[()]/g,'').replace(/[\s　]/g,'').replace(/[−﹣－]/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/，/g,',').replace(/根号/g,'√').replace(/sqrt/gi,'√').replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/[。．]$/,'');
 function number(input){
  const s=normalize(input);if(s.length>160||!/^[\d.()+\-*/√^]+$/.test(s))return null;let i=0,depth=0;
  function atom(){if(++depth>24)throw Error('too deep');let value;
   if(s[i]==='+'){i++;value=atom();}else if(s[i]==='-'){i++;value=-atom();}
   else if(s[i]==='√'){i++;value=Math.sqrt(atom());}
   else if(s[i]==='('){i++;value=sum();if(s[i++]!==')')throw Error('missing closing parenthesis');}
   else{const m=s.slice(i).match(/^(?:\d+(?:\.\d+)?|\.\d+)/);if(!m)throw Error('missing number');i+=m[0].length;value=Number(m[0]);}
   depth--;if(s[i]==='^'){i++;const exp=atom();if(!Number.isInteger(exp)||Math.abs(exp)>20)throw Error('power');value=Math.pow(value,exp);}return value;
  }
  function product(){let value=atom();while(i<s.length){if(s[i]==='*'){i++;value*=atom();}else if(s[i]==='/'){i++;value/=atom();}else if(s[i]==='√'||s[i]==='(')value*=atom();else break;}return value;}
  function sum(){let value=product();while(s[i]==='+'||s[i]==='-'){const op=s[i++],rhs=product();value+=op==='+'?rhs:-rhs;}return value;}
  try{const value=sum();return i===s.length&&Number.isFinite(value)?value:null;}catch{return null;}
 }
 const equal=(a,b)=>a!==null&&b!==null&&Math.abs(a-b)<1e-10;
 function pair(s){const m=normalize(s).match(/^\(([^,]+),([^,]+)\)$/);return m?[number(m[1]),number(m[2])]:null;}
 const samePair=(a,b)=>a&&b&&a.every((n,i)=>equal(n,b[i]));
 function check(q,input){
  const text=normalize(input),id=q.sourceId;
  if(!text)return {verdict:'unanswered',passed:false};
  let passed=false,parsed=true;
  if(q.fillRule){
   const rule=q.fillRule;
   if(rule.kind==='coordinate-list'){
    const pieces=text.split(/或|和|;|、|(?<=\)),(?=\()/).filter(Boolean),values=pieces.map(pair);
    parsed=values.every(p=>p&&p.every(n=>n!==null));
    passed=parsed&&values.length===rule.values.length&&(rule.unordered?rule.values.every(p=>values.some(v=>samePair(v,p))):rule.values.every((p,i)=>samePair(values[i],p)));
   }
   else if(rule.kind==='aliases'){passed=rule.values.some(value=>normalize(value)===text);parsed=passed||rule.exhaustive===true;}
   else if(rule.kind==='any-value'){const n=number(text);parsed=n!==null;passed=parsed&&rule.values.some(value=>equal(n,number(value)));}
   else if(rule.kind==='square-free-offset'){
    const n=number(text),value=n===null?null:n-rule.offset;parsed=value!==null&&Math.abs(value)<=10000000;passed=parsed&&Number.isInteger(value)&&value>1;
    if(passed)for(let factor=2;factor*factor<=value;factor++)if(value%(factor*factor)===0){passed=false;break;}
   }
   else if(rule.kind==='any-number'){const n=number(text);parsed=n!==null;passed=parsed&&(rule.min===undefined||n>=rule.min)&&(rule.max===undefined||n<=rule.max)&&!(rule.exclude||[]).some(x=>equal(n,x));}
   else if(rule.kind==='number-set'){
    const forms=text.startsWith('±')?[text.slice(1),'-('+text.slice(1)+')']:text.split(/或|和|;|、|,/),values=forms.map(number);
    parsed=values.every(n=>n!==null);passed=parsed&&values.length===rule.values.length&&rule.values.every(n=>values.some(x=>equal(n,x)));
   }else parsed=false;
  }
  else if(id==='01-11-1'){const n=number(text);parsed=n!==null;passed=parsed&&n<=0;}
  else if(id==='20-11-1'){const p=pair(text);parsed=!!p&&p.every(n=>n!==null);passed=parsed&&p[0]>0&&equal(p[1],-2);}
  else if(id==='08-29-1'){const n=number(text);parsed=n!==null;passed=/^√(?:\([23]\)|[23])$/.test(text)&&[Math.sqrt(2),Math.sqrt(3)].some(v=>equal(n,v));}
  else if(['12-11-1','14-3-1'].includes(id)){
   const ps=text.split(/或|和|;|、/).filter(Boolean).map(pair),expected=id==='12-11-1'?[[0,1],[4,1]]:[[0,3],[-4,0]];
   parsed=ps.every(p=>p&&p.every(n=>n!==null));passed=parsed&&ps.length===2&&expected.every(p=>ps.some(a=>samePair(a,p)));
  }else if(id==='12-13-1')passed=['1<m<2','m>1且m<2','m<2且m>1','m∈(1,2)'].includes(text);
  else if(['01-4-1','01-6-1'].includes(id)){const expected=id==='01-4-1'?'x≤3':'x≥4';passed=[expected,id==='01-4-1'?'3≥x':'4≤x'].includes(text);}
  else if(['13-3-1','12-14-1','19-13-1'].includes(id))passed=text.replace(/^第/,'').replace(/象限$/,'')===normalize(q.answer);
  else if(normalize(q.answer).startsWith('(')){const p=pair(text),expected=pair(q.answer);parsed=!!p&&p.every(n=>n!==null);passed=samePair(p,expected);}
  else {const n=number(text),expected=number(q.answer);parsed=n!==null&&expected!==null;passed=equal(n,expected);}
  return {verdict:!parsed?'pending':passed?'correct':'incorrect',passed:!!passed};
 }
 return {check,number};
});
