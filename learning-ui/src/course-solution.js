import {courseMathHtml,radicalMath} from './course-math.js';

// Only split relations outside groups; existing LaTeX environments stay intact.
function alignedEquality(math,punctuation=''){
 const suffix=punctuation?'\\text{'+punctuation+'}':'';
 if(/\\(?:begin|left|right)\b/.test(math))return math+suffix;
 const sides=[];let depth=0,start=0;
 for(let i=0;i<math.length;i++){
  if(math[i]==='\\'){i++;continue;}
  if('({['.includes(math[i]))depth++;
  else if(')}]'.includes(math[i]))depth--;
  else if(math[i]==='='&&depth===0){sides.push(math.slice(start,i));start=i+1;}
 }
 if(sides.length<2||depth!==0)return math+suffix;
 sides.push(math.slice(start));
 // Put the left side on its own line so it does not indent every following row.
 // Long sums can continue at top-level operators without splitting a factor.
 const wrapSum=side=>{
  let out='',depth=0,start=0,lineLength=0;
  for(let i=0;i<side.length;i++){
   if(side[i]==='\\'){i++;continue;}
   if('({['.includes(side[i]))depth++;
   else if(')}]'.includes(side[i]))depth--;
   else if(i>0&&depth===0&&'+-'.includes(side[i])){
    const term=side.slice(start,i);out+=term;lineLength+=term.length;start=i;
    if(lineLength>=16){out+='\\\\&\\quad {}';lineLength=0;}
   }
  }
  return out+side.slice(start);
 };
 return '\\begin{aligned}&'+sides[0]+sides.slice(1).map(side=>'\\\\&='+wrapSum(side)).join('')+suffix+'\\end{aligned}';
}

export function courseSolutionHtml(value,formatter){
 if(!formatter?.parts)return courseMathHtml(value,formatter);
 let tokens;
 try{tokens=formatter.parts(radicalMath(value));}catch{return courseMathHtml(value,formatter);}
 const groups=[{label:'',paragraphs:[]}];let paragraph=[];
 const group=()=>groups[groups.length-1];
 const flush=()=>{if(paragraph.some(p=>p.math||p.text?.trim()))group().paragraphs.push(paragraph);paragraph=[];};
 for(const token of tokens){
  if(token.math){paragraph.push({...token});continue;}
  for(const chunk of token.text.split(/([。；;\n]+)/)){
   if(!chunk)continue;
   if(/^[。；;\n]+$/.test(chunk)){paragraph.push({text:chunk.replace(/\n/g,'')});flush();continue;}
   const marker=!paragraph.some(p=>p.math||p.text?.trim())&&chunk.match(/^\s*([（(](\d{1,2})[）)])\s*/);
   // Sequential subquestions, not coordinates or references inside a sentence.
   if(marker&&Number(marker[2])===groups.filter(g=>g.label).length+1){
    flush();groups.push({label:marker[1],paragraphs:[]});
    if(chunk.slice(marker[0].length))paragraph.push({text:chunk.slice(marker[0].length)});
   }else paragraph.push({text:chunk});
  }
 }
 flush();
 const renderParagraph=parts=>parts.map((part,i)=>{
  if(!part.math)return formatter.html(part.text);
  const math=part.math.replace(/^([a-zA-Z]\s*=\s*)?(-?)(\d+)\/(\d+)$/,(_,lhs='',sign,n,d)=>lhs+sign+'\\frac{'+n+'}{'+d+'}');
  const display=part.display||(/[=<>≤≥]/.test(math)&&math.length>=20);
  if(!display)return formatter.html('\\('+math+'\\)');
  const next=parts[i+1],punctuation=next?.text?.match(/^[，,。；;]/)?.[0]||'';
  if(punctuation)next.text=next.text.slice(punctuation.length);
  return '<span class="solution-equation">'+formatter.html('\\['+alignedEquality(math,punctuation)+'\\]')+'</span>';
 }).join('');
 return groups.filter(g=>g.paragraphs.length).map(g=>'<div class="solution-part">'+(g.label?'<div class="solution-part-label">'+formatter.html(g.label)+'</div>':'')+'<div class="solution-part-body">'+g.paragraphs.map(p=>'<p class="solution-paragraph">'+renderParagraph(p)+'</p>').join('')+'</div></div>').join('');
}
