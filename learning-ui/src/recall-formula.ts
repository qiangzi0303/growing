import katex from 'katex';

// Rendering only. Storage, evidence matching and grading always use the student's own words.
const values:Record<string,string> = {
  零:'0',一:'1',二:'2',三:'3',四:'4',五:'5',六:'6',七:'7',八:'8',九:'9',十:'10',
  '九十':'90','一百八十':'180',速度:'v',路程:'s',时间:'t',密度:'\\rho ',质量:'m',体积:'V',重力:'G'
};
const ops:Record<string,string> = {
  加上:'+',加:'+',减去:'-',减:'-',乘以:'\\times ',乘:'\\times ',除以:'\\div ',
  等于:'=',不等于:'\\ne ',大于:'>',小于:'<',大于等于:'\\ge ',小于等于:'\\le ',
  平行于:'\\parallel ',垂直于:'\\perp ',全等于:'\\cong ',相似于:'\\sim ',
  '≥':'\\ge ','≤':'\\le ','×':'\\times ','÷':'\\div '
};
const token = /大于等于|小于等于|不等于|等于|大于|小于|加上?|减去?|乘以?|除以|平行于|垂直于|全等于|相似于|分之|负|根号下?|的?平方|的?立方|\^[23]|[²³]|三角形|角|度|速度|路程|时间|密度|质量|体积|重力|一百八十|九十|[零一二三四五六七八九十]|\d+(?:\.\d+)?|[A-Za-z]+|[=+×÷≥≤\-]|\s+/g;
const isNumber = (s:string) => /^\d+(?:\.\d+)?$/.test(s);
function expression(words:string[]) {
  let pos=0, signals=0;
  function atom():string {
    const sign=words[pos]==='负'||words[pos]==='-' ? (pos++,'-') : '';
    const prefix=words[pos]?.match(/^(根号下?|三角形|角)$/)?.[0];
    if(prefix) pos++;
    const word=words[pos++];
    if(!word) return '';
    let s=values[word]||word;
    if(!isNumber(s)&&!/^(?:[a-zA-Z]|[A-Z]{2,3}|kx|\\rho )$/.test(s)) return '';
    if(prefix==='角'||prefix==='三角形'){
      if(!/^[A-Z]{3}$/.test(s)) return '';
      s=(prefix==='角'?'\\angle ':'\\triangle ')+s;
      signals++;
    }
    if(isNumber(s)&&/^[a-zA-Z]$/.test(words[pos]||'')) s+=words[pos++];
    if(s==='k' && words[pos]==='x') s+=words[pos++];
    if(words[pos]==='度'){s+='^{\\circ}';pos++;signals++;}
    if(/^(的?平方|的?立方|\^[23]|[²³])$/.test(words[pos]||'')){
      s+=/(平方|2|²)$/.test(words[pos++])?'^2':'^3';
      signals++;
    }
    if(prefix?.startsWith('根号')){
      // A spoken radical followed by another operation has no reliable closing delimiter.
      if(pos<words.length && words[pos]!=='等于') {
        if(prefix!=='根号下'||!s.endsWith('^2')||!['加','减','+','-'].includes(words[pos])) return '';
        const op=words[pos++];
        const other=atom();
        if(!other.endsWith('^2')||pos!==words.length) return '';
        s+=(ops[op]||op)+other;
      }
      s='\\sqrt{'+s+'}';
      signals++;
    }
    return sign+s;
  }
  let value=atom();
  if(!value) return '';
  while(pos<words.length){
    const op=words[pos++];
    const right=atom();
    if(!right) return '';
    if(op==='分之' && pos===words.length && /^(?:[a-zA-Z]=)?(?:\d+|[a-zA-Z])$/.test(value)){
      const start=value.lastIndexOf('=')+1;
      value=value.slice(0,start)+'\\frac{'+right+'}{'+value.slice(start)+'}';
    }else if(op==='除以' && /^(?:[A-Za-z]|\\rho )=[A-Za-z]$/.test(value) && pos===words.length){
      value=value.slice(0,-1)+'\\frac{'+value.slice(-1)+'}{'+right+'}';
    }else if(ops[op]||/^[=+\-]$/.test(op)){
      value+=(ops[op]||op)+right;
    }else return '';
    signals++;
  }
  return signals ? value : '';
}

const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function render(source:string,raw:string,displayMode=false){
  if(!source.trim()||source.length>1500) return escape(raw);
  try {
    return katex.renderToString(source,{displayMode,trust:false,strict:'ignore',throwOnError:true,maxExpand:200,maxSize:20});
  } catch {return escape(raw);}
}

function spoken(text:string){
  let output='',start=0,end=0,words:string[]=[];
  function flush(){
    const raw=text.slice(start,end);
    const tex=words.length<=100?expression(words):'';
    output+=tex?render(tex,raw):escape(raw);
    words=[];
  }
  for(const match of text.matchAll(token)){
    const index=match.index!;
    if(index>end){
      flush();
      output+=escape(text.slice(end,match.index));
      start=index;
    }
    if(match[0].trim()) words.push(match[0]);
    end=index+match[0].length;
  }
  flush();
  return output+escape(text.slice(end));
}

// Plain text stays plain, including HTML and Markdown links.
export function recallHtml(text='',dictation=false){
  const plain=dictation?spoken:escape;
  let output='',offset=0;
  for(const m of text.matchAll(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\((.+?)\\\)|\$([^$\n]+?)\$/g)){
    output+=plain(text.slice(offset,m.index));
    output+=render(m[1]||m[2]||m[3]||m[4],m[0],!!(m[1]||m[2]));
    offset=m.index!+m[0].length;
  }
  return output+plain(text.slice(offset));
}

// The four-part math rubric is already escaped HTML. Only its text nodes contain formulas.
export function rubricHtml(markup:string){
  const template=document.createElement('template');
  template.innerHTML=markup;
  const walker=document.createTreeWalker(template.content,NodeFilter.SHOW_TEXT);
  const nodes:Node[]=[];
  while(walker.nextNode()) nodes.push(walker.currentNode);
  for(const node of nodes){
    const part=document.createElement('template');
    part.innerHTML=recallHtml(node.textContent||'',true);
    node.parentNode?.replaceChild(part.content,node);
  }
  return template.innerHTML;
}
