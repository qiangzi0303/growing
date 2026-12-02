import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { connect, Store, type Database } from '../src/database';
import { hash } from '../src/auth';
import { createHandler, type Env } from '../src/index';
import { DailyQuotes, type DailyQuoteConfig } from '../src/daily-quotes';

const mf = new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-10-22',d1Databases:['DB']}));
let db: Database;
const handler = createHandler(() => db);
const tokens = {admin:'a'.repeat(64),student:'b'.repeat(64),parent:'c'.repeat(64)};
async function call(path: string, method='GET', data?: unknown, who: keyof typeof tokens|'none'='admin', client=true) {
  return handler(new Request('https://example.test'+path,{method,headers:{
    ...(client?{'X-Growing-Client':'1'}:{}),...(who==='none'?{}:{Authorization:'Bearer '+tokens[who]}),
    'Content-Type':'application/json',Origin:'https://appassets.androidplatform.net'
  },body:data===undefined?undefined:JSON.stringify(data)}),{} as Env,{waitUntil(){}});
}
const read = async () => (await (await call('/api/admin/daily-quotes')).json()) as DailyQuoteConfig;
before(async () => {
  db = connect(await mf.getD1Database('DB'));
  for(const file of (await readdir(new URL('../migrations/',import.meta.url))).filter(f=>f.endsWith('.sql')).sort()){
    const sql=await readFile(new URL('../migrations/'+file,import.meta.url),'utf8');
    for(const statement of sql.replace(/^\s*--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean)) await db.query(statement);
  }
  const store=new Store(db);
  for(const name of ['admin','student','parent'] as const){
    const role=name==='parent'?'Parent':'Student';
    await store.register({id:name,username:name,displayName:name,role,roleConfirmed:1,passwordHash:'test'});
    await store.createSession(await hash(tokens[name]),name,new Date(Date.now()+86400000).toISOString(),'test',role);
  }
  await db.query('INSERT INTO GrowingAdministrators(UserId) VALUES (?)',['admin']);
});
after(async () => mf.dispose());

test('migration seeds the seven original messages; only the public text is anonymously readable',async () => {
  const initial=await read();
  assert.equal(initial.revision,1);
  assert.deepEqual(initial.quotes.map(q=>q.id),['action','opportunity','learning','discipline','mistakes','games','persistence']);
  assert.ok(initial.quotes.every(q=>q.enabled));
  assert.equal(initial.quotes[2].text,'学习得走完整闭环才行，只听课不做题、只做题不改错、只改错不刷透，这些其实都是无效学习。提分的核心，就是把知识点吃透。真正学会不是说听懂了、当场做对了就完事，而是过了很久之后，你依然能掌握。打个比方吧，听课像是借光，做题是自己点灯，改错是在修路，只有吃透知识点，才能自己发光，把知识真正变成自己的能力。');
  assert.match(initial.quotes[0].text,/告诉孩子做个厉害的人\n\n世界上最厉害的人/);
  const response=await call('/api/daily-quotes','GET',undefined,'none',false);
  assert.equal(response.status,200);assert.match(response.headers.get('Cache-Control')||'',/no-store/);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),'https://appassets.androidplatform.net');
  assert.deepEqual(await response.json(),{revision:1,quotes:initial.quotes.map(({id,text})=>({id,text}))});
});

test('editing requires an administrator and the existing client header',async () => {
  const current=await read();
  assert.equal((await call('/api/admin/daily-quotes','GET',undefined,'none')).status,401);
  for(const who of ['student','parent'] as const){
    assert.equal((await call('/api/admin/daily-quotes','GET',undefined,who)).status,403);
    assert.equal((await call('/api/admin/daily-quotes','PUT',current,who)).status,403);
  }
  assert.equal((await call('/api/admin/daily-quotes','PUT',current,'admin',false)).status,400);
  assert.deepEqual(await read(),current);
});

test('saved order and enabled status persist; stale revisions cannot overwrite a newer save',async () => {
  const before=await read();
  const quotes=[{id:'new-message',text:'新的正文\n保留换行与 <标签> 原文。',enabled:true},{...before.quotes[0],enabled:false},before.quotes[2]];
  const response=await call('/api/admin/daily-quotes','PUT',{revision:before.revision,quotes});
  assert.equal(response.status,200);
  const expected={revision:before.revision+1,quotes};
  assert.deepEqual(await response.json(),expected);
  assert.deepEqual(await new DailyQuotes(db).list(),expected);
  assert.deepEqual(await (await call('/api/daily-quotes','GET',undefined,'none')).json(),{revision:expected.revision,quotes:[quotes[0],quotes[2]].map(({id,text})=>({id,text}))});
  assert.equal((await call('/api/admin/daily-quotes','PUT',before)).status,409);
  assert.deepEqual(await read(),expected);
});

test('invalid, duplicated, oversized or untyped content is rejected without changing saved messages',async () => {
  const current=await read(),valid={id:'safe-id',text:'正文',enabled:true};
  const invalid=[null,{},[null],[{...valid,id:'../path'}],[{...valid,id:'x'.repeat(65)}],[valid,valid],
    [{...valid,text:''}],[{...valid,text:'  \n '}],[{...valid,text:'x'.repeat(8001)}],[{...valid,text:'bad\u0000text'}],
    [{...valid,enabled:1}],Array.from({length:61},(_,i)=>({...valid,id:'message-'+i}))];
  for(const quotes of invalid)assert.equal((await call('/api/admin/daily-quotes','PUT',{revision:current.revision,quotes})).status,400);
  for(const revision of [-1,1.5,'1',Number.MAX_SAFE_INTEGER])assert.equal((await call('/api/admin/daily-quotes','PUT',{revision,quotes:[valid]})).status,400);
  assert.deepEqual(await read(),current);
});

test('two concurrent saves have one winner; disabling all content and empty lists are valid',async () => {
  const current=await read();
  const configs=[{revision:current.revision,quotes:[{id:'first',text:'甲',enabled:true}]},{revision:current.revision,quotes:[{id:'second',text:'乙',enabled:true}]}];
  const responses=await Promise.all(configs.map(value=>call('/api/admin/daily-quotes','PUT',value)));
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  const saved=await read();assert.equal(saved.revision,current.revision+1);
  assert.deepEqual(saved.quotes,configs[responses.findIndex(r=>r.status===200)].quotes);
  let response=await call('/api/admin/daily-quotes','PUT',{revision:saved.revision,quotes:saved.quotes.map(q=>({...q,enabled:false}))});
  assert.equal(response.status,200);
  assert.deepEqual(await (await call('/api/daily-quotes','GET',undefined,'none')).json(),{revision:saved.revision+1,quotes:[]});
  response=await call('/api/admin/daily-quotes','PUT',{revision:saved.revision+1,quotes:[]});assert.equal(response.status,200);
  assert.deepEqual(await read(),{revision:saved.revision+2,quotes:[]});
});

test('rich documents persist and publish formatting with server-derived plain text for old clients', async () => {
  const current = await read();
  const content = { type: 'doc', content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '每天进步', marks: [{ type: 'bold' }] }] },
    { type: 'paragraph', content: [{ type: 'text', text: '先思考', marks: [{ type: 'italic' }, { type: 'underline' }] }, { type: 'hardBreak' }, { type: 'text', text: '<script>只是文字</script>' }] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '再练习' }] }] }] },
    { type: 'orderedList', attrs: { start: 2 }, content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '回顾' }] }] }] },
    { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: '旧想法', marks: [{ type: 'strike' }] }] }] },
    { type: 'horizontalRule' }, { type: 'paragraph' }
  ] };
  const response = await call('/api/admin/daily-quotes', 'PUT', {
    revision: current.revision, quotes: [{ id: 'rich', text: '客户端过时的正文', enabled: true, content }, { id: 'legacy', text: '纯文本\n仍然兼容', enabled: false }]
  });
  assert.equal(response.status, 200);
  const saved = await response.json() as DailyQuoteConfig;
  assert.equal(saved.quotes[0].text, '每天进步\n先思考\n<script>只是文字</script>\n再练习\n回顾\n旧想法\n\n');
  assert.deepEqual(saved.quotes[0].content, content);
  assert.deepEqual(saved.quotes[1], { id: 'legacy', text: '纯文本\n仍然兼容', enabled: false });
  assert.deepEqual(await new DailyQuotes(db).list(), saved);
  assert.deepEqual(await (await call('/api/daily-quotes', 'GET', undefined, 'none')).json(), {
    revision: saved.revision, quotes: [{ id: 'rich', text: saved.quotes[0].text, content }]
  });
});

test('rich content rejects executable attributes, unsupported nodes and malformed or excessive trees atomically', async () => {
  const current = await read();
  const paragraph = { type: 'paragraph', content: [{ type: 'text', text: '正文' }] };
  const doc = (node: unknown) => ({ type: 'doc', content: [node] });
  let deep: unknown = paragraph;
  for (let i = 0; i < 17; i++) deep = { type: 'blockquote', content: [deep] };
  const invalid = [null, {}, paragraph, { type: 'doc', content: [] },
    doc({ ...paragraph, attrs: { onclick: 'alert(1)' } }),
    doc({ type: 'image', attrs: { src: 'javascript:alert(1)' } }),
    doc({ type: 'heading', attrs: { level: 1 }, content: paragraph.content }),
    doc({ type: 'heading', attrs: { level: 2, style: 'color:red' }, content: paragraph.content }),
    doc({ type: 'orderedList', attrs: { start: -1 }, content: [] }),
    doc({ type: 'bulletList', content: [paragraph] }),
    doc({ type: 'listItem', content: [paragraph] }),
    doc({ type: 'paragraph', content: [paragraph] }),
    doc({ type: 'paragraph', content: [{ type: 'text', text: '正文', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }] }),
    doc({ type: 'paragraph', content: [{ type: 'text', text: '正文', marks: [{ type: 'bold', attrs: {} }] }] }),
    doc({ type: 'paragraph', content: [{ type: 'text', text: '正文', marks: [{ type: 'bold' }, { type: 'bold' }] }] }),
    doc({ type: 'paragraph', content: [{ type: 'hardBreak', text: '偷偷附加正文' }] }),
    doc({ type: 'paragraph', content: [{ type: 'text', text: '\u0000' }] }),
    doc({ type: 'paragraph', content: [{ type: 'text', text: 'x'.repeat(8001) }] }),
    doc({ type: 'paragraph', content: [{ type: 'text', text: 'x'.repeat(4000) }, { type: 'text', text: 'y'.repeat(4001) }] }),
    doc(deep), { type: 'doc', content: Array.from({ length: 2001 }, () => ({ type: 'paragraph' })) },
    doc({ type: 'paragraph', content: Array.from({ length: 800 }, () => ({ type: 'text', text: '字', marks: [{ type: 'bold' }, { type: 'italic' }, { type: 'strike' }, { type: 'underline' }] })) }),
    doc({ type: 'paragraph' })
  ];
  for (const content of invalid) {
    const response = await call('/api/admin/daily-quotes', 'PUT', { revision: current.revision, quotes: [{ id: 'bad', text: '客户端声称有效', enabled: true, content }] });
    assert.equal(response.status, 400, JSON.stringify(content).slice(0, 180));
  }
  assert.deepEqual(await read(), current);
});
