import test from 'node:test';
import assert from 'node:assert/strict';
import {createUnitChat} from '../src/unit-chat.ts';
import {streamChat} from '../src/unit-chat-stream.ts';
import {chatMarkdown} from '../src/unit-chat-markdown.ts';

function memory(){const rows=new Map();return {rows,get length(){return rows.size;},key:i=>[...rows.keys()][i]??null,getItem:k=>rows.get(k)??null,setItem(k,v){rows.set(k,v);}};}
const success=async(_ai,_messages,_signal,delta)=>{delta('**分步解释**：');delta('答案为 $x=2$。');};
const make=(unit,storage,request=success,active=()=>true)=>createUnitChat(unit,{storage,active,ai:{}},()=>{},request);
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
test('unit chat includes the current textbook profile in system instructions only',async()=>{
 const storage=memory(),ai={studyInstructions:()=> '学生为七年级，教材为数学苏科版。'};
 let sent;
 const chat=createUnitChat('math-7a-02',{storage,active:()=>true,ai},()=>{},async(_,messages,signal,delta)=>{
  sent=messages;delta('数轴上表示零的点。');
 });
 chat.draft('原点是什么？');await chat.send('数轴');
 assert.match(sent[0].content,/七年级.*数学苏科版.*math-7a-02/);
 assert.equal(sent[1].content[0].text,'原点是什么？');
 assert.equal(chat.state.turns[0].context,'数轴');
 chat.dispose();
});
test('seven upper chat persists by chapter and keeps same-number units separate',async()=>{
 const storage=memory(),chat=make('math-7a-02',storage);
 chat.draft('原点表示什么？');await chat.send('数轴');chat.dispose();
 const reopened=make('math-7a-02',storage);
 assert.equal(reopened.state.turns[0].context,'数轴');
 assert.equal(reopened.state.turns[0].status,'done');
 const first=make('math-7a-01',storage);
 assert.equal(first.state.turns.length,0);
 first.draft('周长怎样算？');first.dispose();
 const english=make('english-7a-01',storage);
 assert.equal(english.state.draft.text,'');
 english.draft('How do I introduce myself?');english.dispose();
 assert.equal(make('english-7a-01',storage).state.draft.text,'How do I introduce myself?');
 assert.equal(make('english-8a-01',storage).state.draft.text,'');
 assert.equal(make('math-8a-02',storage).state.turns.length,0);
 for(const unit of ['math-7a-03','math-7a-06','math-7b-07','math-7b-12','english-7a-02','english-7a-08','english-7b-01','english-7b-08','english-8b-01','english-8b-08','math-9a-01','math-9b-08','english-9a-01','english-9b-01','english-9b-04','physics-9a-11','physics-9b-18']){
  const lesson=make(unit,storage);
  assert.equal(lesson.state.draft.text,'');
  lesson.draft(unit);lesson.dispose();
  assert.equal(make(unit,storage).state.draft.text,unit);
 }
 for(const unit of ['math-7a-00','math-7a-07','math-7b-06','math-7b-13','english-7a-09','english-7b-00','english-7b-09','english-8b-09','english-9b-05','physics-9b-14','math-9a-05','math-9b-04','math-7a-01:draft'])
  assert.throws(()=>make(unit,storage),/单元标识无效/);
});
test('one durable transcript across nodes; units and account adapters remain isolated; image-only question and drafts survive reload',async()=>{
 const storage=memory();storage.setItem('learning-score','unchanged');
 let chat=make('math-8a-04',storage);chat.draft('为什么？');await chat.send('一次函数\n定义');chat.dispose();
 chat=make('math-8a-04',storage);assert.equal(chat.state.turns.length,1);assert.equal(chat.state.turns[0].context,'一次函数\n定义');
 const img={id:crypto.randomUUID(),name:'题目.jpg',data:'data:image/jpeg;base64,YQ=='};
 chat.draft('',[img]);chat.dispose();chat=make('math-8a-04',storage);assert.equal(chat.state.draft.images[0].name,'题目.jpg');await chat.send('函数图像');chat.dispose();
 chat=make('math-8a-04',storage);assert.equal(chat.state.turns.length,2);assert.equal(chat.state.turns[1].images[0].data,img.data);assert.equal(chat.state.draft.text,'');
 for(const unit of ['math-8b-04','english-8a-04','physics-8a-04'])assert.equal(make(unit,storage).state.turns.length,0);
 assert.equal(make('math-8a-04',memory()).state.turns.length,0);assert.equal(storage.getItem('learning-score'),'unchanged');
});
test('save user before provider starts; stop preserves partial reply; retry uses original context and does not duplicate question',async()=>{
 const storage=memory();let calls=0;
 const request=async(ai,messages,signal,delta)=>{calls++;assert.ok([...storage.rows.values()].some(raw=>raw.includes('先保存问题')));assert.match(messages[0].content,/节点甲/);delta('已收到的一半');if(calls===1)await new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('stopped','AbortError')),{once:true}));else delta('，完整了');};
 const chat=make('physics-8a-01',storage,request);chat.draft('先保存问题');const pending=chat.send('节点甲');await tick();chat.stop();await pending;
 assert.equal(chat.state.turns[0].status,'stopped');assert.equal(chat.state.turns[0].answer,'已收到的一半');
 await chat.retry(chat.state.turns[0]);assert.equal(chat.state.turns.length,1);assert.equal(chat.state.turns[0].answer,'已收到的一半，完整了');assert.equal(chat.state.turns[0].status,'done');
});
test('storage failures never send or clear draft; recoverable final-save failure stays visible',async()=>{
 const storage=memory();const put=storage.setItem;let fail=true,calls=0;storage.setItem=function(k,v){if(fail)throw Error('quota');put.call(this,k,v);};
 const chat=make('english-8a-02',storage,async(...args)=>{calls++;fail=true;await success(...args);});chat.draft('保留我的草稿');await chat.send('语法');assert.equal(calls,0);assert.equal(chat.state.draft.text,'保留我的草稿');assert.equal(chat.state.unsaved,true);
 fail=false;await chat.send('语法');assert.equal(calls,1);assert.equal(chat.state.unsaved,true);assert.ok(chat.state.turns[0].answer);
 fail=false;chat.retrySave();assert.equal(chat.state.unsaved,false);assert.equal(make('english-8a-02',storage).state.turns[0].status,'done');
});
test('account switch and disposal prevent late chunks from writing another account',async()=>{
 const storage=memory();let active=true,release;
 const chat=make('math-8a-02',storage,async(_ai,_m,_s,delta)=>{delta('旧账号内容');await new Promise(r=>release=r);delta('不应出现');},()=>{if(!active)throw Error('changed');});
 chat.draft('问题');const pending=chat.send('背景');await tick();active=false;const before=[...storage.rows.entries()];release();await pending;assert.deepEqual([...storage.rows.entries()],before);assert.equal(chat.state.turns[0].answer,'旧账号内容');
 active=true;chat.dispose();
});
test('pagination keeps every saved turn; prompt window is bounded; corrupt and concurrently changed records block overwrite',async()=>{
 const storage=memory();let prompt;
 const chat=make('english-8a-08',storage,async(ai,m,s,d)=>{prompt=m;d('解释');});
 for(let i=0;i<26;i++){chat.draft('第'+i+'个问题');await chat.send('语法');await new Promise(r=>setTimeout(r,1));}
 assert.ok(prompt.length<=18);chat.dispose();const reopened=make('english-8a-08',storage);assert.equal(reopened.state.turns.length,20);assert.equal(reopened.state.hasOlder,true);reopened.loadMore();assert.equal(reopened.state.turns.length,26);
 const other=make('english-8a-08',storage);other.draft('另一个页面');reopened.draft('本页');assert.equal(reopened.state.unsaved,true);assert.match(storage.getItem('growing-unit-chat-v1:english-8a-08:draft'),/另一个页面/);
 storage.setItem('growing-unit-chat-v1:english-8a-01:draft','{"bad":true}');assert.equal(make('english-8a-01',storage).state.blocked,true);
});
function managed(){const reports=[];return {reports,prepare:async()=>({config:{endpoint:'https://provider.test/chat/completions',apiKey:'test',model:'configured-model'},current:()=>true}),begin:()=>({report:async value=>reports.push(value)})};}
function response(text){const bytes=new TextEncoder().encode(text);return new Response(new ReadableStream({start(controller){for(const byte of bytes)controller.enqueue(new Uint8Array([byte]));controller.close();}}),{headers:{'Content-Type':'text/event-stream'}});}
test('fragmented SSE handles split UTF-8, CRLF, usage and direct managed provider config',async()=>{
 const ai=managed();let answer='',body;
 const fetcher=async(url,options)=>{assert.equal(url,'https://provider.test/chat/completions');body=JSON.parse(options.body);return response('data: {"choices":[{"delta":{"content":"中文公式"}}]}\r\n\r\ndata: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":1,"completion_tokens":2,"total_tokens":3}}\n\ndata: [DONE]\n\n');};
 await streamChat(ai,[{role:'user',content:'问题'}],new AbortController().signal,t=>answer+=t,fetcher);
 assert.equal(answer,'中文公式');assert.equal(body.stream,true);assert.equal(body.model,'configured-model');assert.equal(ai.reports[0].status,'success');assert.equal(ai.reports[0].usage.total_tokens,3);
});
test('SSE premature EOF, length limit, invalid events and missing streaming never appear successful',async()=>{
 for(const tail of ['', 'data: {"choices":[{"finish_reason":"length"}]}\n\n','data: not-json\n\n']){
  const ai=managed();let answer='';await assert.rejects(streamChat(ai,[],new AbortController().signal,t=>answer+=t,async()=>response('data: {"choices":[{"delta":{"content":"部分内容"}}]}\n\n'+tail)));assert.equal(answer,'部分内容');assert.equal(ai.reports[0].status,'error');
 }
 const ai=managed();await assert.rejects(streamChat(ai,[],new AbortController().signal,()=>{},async()=>Response.json({})),/流式/);
});
test('Markdown renders formulas and tables without executing model HTML, JS links, remote images or trusted TeX',()=>{
 const html=chatMarkdown('**重点** $x^2$\n\n$$\\frac{1}{2}$$\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n<img src=x onerror=alert(1)> [x](javascript:alert(1)) ![remote](https://tracker.test/pixel) $\\href{javascript:alert(1)}{x}$');
 assert.match(html,/<strong>重点<\/strong>/);assert.match(html,/class="katex"/);assert.match(html,/<table>/);assert.doesNotMatch(html,/<img|href="javascript:|src="https:\/\/tracker/);assert.match(html,/&lt;img/);
});
test('provider abort and account switch keep a single accurate usage report',async()=>{
 const ai=managed(),controller=new AbortController();let answer='';
 await assert.rejects(streamChat(ai,[],controller.signal,text=>{answer+=text;controller.abort();},async()=>response('data: {"choices":[{"delta":{"content":"第一段"}}]}\n\ndata: {"choices":[{"delta":{"content":"不能追加"}}]}\n\n')));
 assert.equal(answer,'第一段');assert.equal(ai.reports.length,1);assert.equal(ai.reports[0].status,'cancelled');
 let current=true;const switched=managed();switched.prepare=async()=>({config:{endpoint:'https://provider.test',apiKey:'test',model:'test'},current:()=>current});answer='';
 await assert.rejects(streamChat(switched,[],new AbortController().signal,text=>{answer+=text;current=false;},async()=>response('data: {"choices":[{"delta":{"content":"本账号"}}]}\n\ndata: {"choices":[{"delta":{"content":"迟到内容"}}]}\n\n')),/账号/);
 assert.equal(answer,'本账号');assert.equal(switched.reports[0].status,'error');
});
test('editing the next draft does not hide an unsaved answer; a new send persists it first',async()=>{
 const storage=memory(),write=storage.setItem;let failTurn=false;storage.setItem=function(k,v){if(failTurn&&!k.endsWith(':draft'))throw Error('quota');write.call(this,k,v);};
 const chat=make('math-8a-03',storage,async(a,m,s,d)=>{d('回答必须保存');failTurn=true;});
 chat.draft('问题一');await chat.send('背景');assert.equal(chat.state.unsaved,true);
 chat.draft('问题二');assert.equal(chat.state.unsaved,true);await chat.send('背景');assert.equal(chat.state.turns.length,1);
 failTurn=false;chat.retrySave();assert.equal(chat.state.unsaved,false);assert.equal(make('math-8a-03',storage).state.turns[0].answer,'回答必须保存');
});
test('a long-lived draft is ordered at send time, after already saved turns',async()=>{
 const storage=memory(),chat=make('english-8a-07',storage);chat.draft('第一问');await chat.send('语法');
 const at=chat.state.turns[0].at;chat.state.draft.at=at-10000;chat.draft('第二问');await chat.send('语法');
 const reopened=make('english-8a-07',storage);assert.deepEqual(reopened.state.turns.map(x=>x.question),['第一问','第二问']);assert.ok(reopened.state.turns[1].at>at);
});
