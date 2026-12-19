import MarkdownIt from 'markdown-it';
import katex from 'katex';
const markdown=new MarkdownIt({html:false,linkify:false,breaks:true});
const formula=(source:string,displayMode=false)=>katex.renderToString(source,{displayMode,throwOnError:false,trust:false,strict:'ignore',maxExpand:200,maxSize:20});
markdown.inline.ruler.before('escape','chat-math',(state,silent)=>{
 const start=state.pos,source=state.src.slice(start);
 const open=['$$','\\[','\\(','$'].find(delimiter=>source.startsWith(delimiter));
 if(!open)return false;
 const close=open==='\\('?'\\)':open==='\\['?'\\]':open,end=state.src.indexOf(close,start+open.length);
 if(end<0||end===start+open.length)return false;
 if(!silent){const token=state.push(open==='$$'||open==='\\['?'chat_math_display':'chat_math','math',0);token.content=state.src.slice(start+open.length,end);}
 state.pos=end+close.length;return true;
});
markdown.block.ruler.before('fence','chat-math-block',(state,startLine,endLine,silent)=>{
 const start=state.bMarks[startLine]+state.tShift[startLine],source=state.src.slice(start),open=source.startsWith('$$')?'$$':source.startsWith('\\[')?'\\[':null;
 if(!open)return false;const close=open==='$$'?'$$':'\\]',end=state.src.indexOf(close,start+2);if(end<0)return false;
 let next=startLine;while(next<endLine&&state.eMarks[next]<end+2)next++;if(state.src.slice(end+2,state.eMarks[next]).trim())return false;
 if(!silent){const token=state.push('chat_math_block','math',0);token.content=state.src.slice(start+2,end);token.block=true;state.line=next+1;}return true;
});
markdown.renderer.rules.chat_math=(tokens,i)=>formula(tokens[i].content);
markdown.renderer.rules.chat_math_display=(tokens,i)=>formula(tokens[i].content,true);
markdown.renderer.rules.chat_math_block=(tokens,i)=>'<div class="chat-formula">'+formula(tokens[i].content,true)+'</div>';
// Model-produced remote images must not leak reading activity or replace attachments.
markdown.renderer.rules.image=(tokens,i)=>markdown.utils.escapeHtml(tokens[i].content||'图片');
markdown.renderer.rules.link_open=(tokens,i,options,_env,self)=>{tokens[i].attrSet('rel','noopener noreferrer');tokens[i].attrSet('target','_blank');return self.renderToken(tokens,i,options);};
export const chatMarkdown=(text:string)=>markdown.render(text);
