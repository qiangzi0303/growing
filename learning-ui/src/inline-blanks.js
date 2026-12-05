import {courseMathHtml} from './course-math.js';

const marker = i => `GROWINGBLANK${i}END`;
const mathPattern = /\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g;
export const hasPrintedBlanks=prompt=>/[_＿]{2,}|\\underline\{(?:\\(?:q{1,2}uad|,|;|!| )|\s|\\hspace\{[^{}]*\})*\}/.test(String(prompt??''));

// Identify blanks before mathematical rendering, without turning LaTeX spacing/subscripts into answers.
export function blankLayout(prompt, formatter, {onlyPrinted=false}={}) {
 const lines=String(prompt??'').split('\n');
 let body='',wordBankPending=false;
 const original=lines.map(line=>{
  if(/方框|选词填空/.test(line))wordBankPending=true;
  else if(wordBankPending&&/^[A-Za-z]/.test(line.trim())){
   wordBankPending=false;
   // Spacing in a word bank separates supplied choices, not student answers.
   if(/^[A-Za-z’' \t\u3000\u2003,，/-]+$/.test(line.trim()))line=line.replace(/[ \t\u3000]{2,}/g,'\u2003');
  }
  const numbers=[...line.matchAll(/(\d{1,3})[.．、][ \t]*[_＿]*/g)];
  if(numbers.length&&!line.replace(/\d{1,3}[.．、][ \t]*[_＿]*/g,'').trim()&&numbers.every(m=>new RegExp('(?:[_＿]{2,}|[ \\t]{2,}|\\[)'+m[1]+'(?:[_＿]|[ \\t]{2,}|\\])|\\b'+m[1]+'[.．][ \\t]*[_＿]').test(body)))return '';
  body+=line+'\n';return line;
 }).join('\n');
 const slots=[];
 function replace(text,math=false,start=0){
  const pattern=math?/\\underline\{(?:\\(?:q{1,2}uad|,|;|!| )|\s|\\hspace\{[^{}]*\})*\}|[_＿]{2,}/g:onlyPrinted?/[_＿]{2,}\d{1,3}[_＿]+(?:[ \t]+[_＿]{2,})?|[ \t]*\b\d{1,3}[.．][ \t]*[_＿]{2,}|(?<![A-Za-z])([A-Za-z])?[_＿]{2,}|[_＿]{2,}/g:/[_＿]{2,}\d{1,3}[_＿]+(?:[ \t]+[_＿]{2,})?|[ \t]*\b\d{1,3}[.．][ \t]*[_＿]{2,}|[ \t]{2,}\d{1,3}[ \t]{2,}|\[\d{1,3}\]|(?<![A-Za-z])([A-Za-z])?[_＿]{2,}|[_＿]{2,}|[ \t\u3000]*\u3000[ \t\u3000]+|[ \t]{3,}|[ \t]+(?=[．。；;])|（[ \t]*）|\([ \t]+\)/g;
  return text.replace(pattern,(match,...args)=>{
   const offset=args.at(-2);
   const before=original.slice(0,start+offset);
   if(!math&&/^[ \t]{1,2}$/.test(match)&&!/(?:[为是=＝]|[=＝]\\\))$/.test(before))return match;
   if(!math&&/^[ \t]+$/.test(match)&&(!original.slice(0,start+offset).trim()||original[start+offset-1]==='\n'))return match;
   const prefix=!math&&/^[A-Za-z]_/.test(match)?match[0]:'';
   const number=!math?match.match(/\d+/)?.[0]:undefined;
   const index=slots.length;slots.push({prefix,...(number?{number}:{})});
   return math?'\\text{'+marker(index)+'}':(number?' '+number+'. ':'')+marker(index)+(number?' ':'');
  });
 }
 let source='',last=0;
 for(const m of original.matchAll(mathPattern)){
  source+=replace(original.slice(last,m.index),false,last)+replace(m[0],true,m.index);last=m.index+m[0].length;
 }
 source+=replace(original.slice(last),false,last);
 // Some grouped originals contain numbered subquestions without printed lines.
 if(!slots.length&&!onlyPrinted){
  const questions=[...source.matchAll(/(?:^|[：:；;。．\n])\s*[（(][1-9]\d?[）)]/g)];
  if(questions.length>1){
   const text=source;source=text.slice(0,questions[0].index);
   questions.forEach((q,i)=>{
    source+=text.slice(q.index,questions[i+1]?.index).replace(/([。．]?\s*)$/,' '+marker(i)+'$1');slots.push({prefix:''});
   });
  }else{source+=' '+marker(0);slots.push({prefix:''});}
 }
 const coordinate=slots.length===2&&new RegExp('[（(]\\s*'+marker(0)+'\\s*[,，]\\s*'+marker(1)+'\\s*[）)]').test(source);
 return {html:courseMathHtml(source,formatter),slots,coordinate};
}

export function blankValues(value,count,coordinate=false){
 const text=String(value??''),values=Array(count).fill('');
 if(count===1){values[0]=text;return values;}
 let raw=text.replace(/^\\\(/,'').replace(/\\\)$/,'');
 if(coordinate)raw=raw.replace(/^[（(]/,'').replace(/[）)]$/,'');
 const separators=/[;；\n]/.test(raw)?';；\n':',，、';
 const parts=[];let start=0,depth=0;
 for(let i=0;i<raw.length;i++){
  if('([{（【'.includes(raw[i]))depth++;
  else if(')]}）】'.includes(raw[i]))depth=Math.max(0,depth-1);
  else if(!depth&&separators.includes(raw[i])){parts.push(raw.slice(start,i));start=i+1;}
 }
 parts.push(raw.slice(start));
 if(parts.length===count)return parts;
 // Never discard an old combined answer when its separators are ambiguous.
 values[0]=text;return values;
}

export function blankAnswer(values,coordinate=false){
 if(!values.some(v=>v.trim()))return '';
 return coordinate?'('+values.join(',')+')':values.join(';');
}
