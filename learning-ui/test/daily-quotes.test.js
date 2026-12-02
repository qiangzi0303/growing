import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyQuote, validateQuoteData, fetchDailyQuotes } from '../src/daily-quotes.js';
const data={revision:1,quotes:[{id:'first',text:'后台第一条'},{id:'second',text:'后台第二条'},{id:'third',text:'后台第三条'}]};

test('same local day keeps its quote; local midnight advances it across a month boundary', () => {
  const morning = dailyQuote(data,new Date(2026, 10, 30, 0, 0));
  assert.equal(dailyQuote(data,new Date(2026, 10, 30, 23, 59, 59)), morning);
  assert.notEqual(dailyQuote(data,new Date(2026, 11, 1, 0, 0)), morning);
});

test('rotation follows backend order and actual count, including an empty configuration', () => {
  const cycle = Array.from({ length: 3 }, (_, day) => dailyQuote(data,new Date(2026, 10, 29 + day)));
  assert.deepEqual(cycle,data.quotes);
  assert.equal(dailyQuote(data,new Date(2026, 11, 2)),cycle[0]);
  assert.equal(dailyQuote(data,new Date(2026, 10, 28)),cycle[2]);
  assert.equal(dailyQuote({revision:2,quotes:[]}),null);
});

test('invalid backend responses cannot overwrite cached content', () => {
  for(const value of [null,{}, {...data,revision:'1'},{...data,quotes:[data.quotes[0],data.quotes[0]]},{...data,quotes:[{id:'x',text:' '}]},{...data,quotes:[{id:'x',text:'a'.repeat(8001)}]}])assert.throws(()=>validateQuoteData(value));
  assert.deepEqual(validateQuoteData(data),data);
});

test('browser and native use the configured backend without sending account credentials',async()=>{
 const previousWindow=globalThis.window,previousFetch=globalThis.fetch,requests=[];
 try{
  globalThis.fetch=async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>data};};
  globalThis.window={};assert.deepEqual(await fetchDailyQuotes(),data);
  globalThis.window={GrowingNative:{cloudApiUrl:()=> 'https://school.example/'}};await fetchDailyQuotes();
  assert.deepEqual(requests.map(r=>r.url),['/api/daily-quotes','https://school.example/api/daily-quotes']);
  assert.ok(requests.every(r=>r.options.credentials==='omit'&&r.options.cache==='no-store'));
 }finally{globalThis.window=previousWindow;globalThis.fetch=previousFetch;}
});

test('rich content survives validation and cache serialization while legacy text keeps its shape', () => {
  const content = {type:'doc',content:[
    {type:'heading',attrs:{level:2},content:[{type:'text',text:'每日进步',marks:[{type:'bold'}]}]},
    {type:'orderedList',attrs:{start:3},content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'先思考',marks:[{type:'italic'},{type:'underline'}]},{type:'hardBreak'},{type:'text',text:'再练习'}]}]}]},
    {type:'blockquote',content:[{type:'paragraph',content:[{type:'text',text:'不要放弃',marks:[{type:'strike'}]}]}]},
    {type:'horizontalRule'}
  ]};
  const rich = {revision:2,quotes:[{id:'rich',text:'每日进步\n先思考\n再练习\n不要放弃',content}]};
  assert.deepEqual(validateQuoteData(JSON.parse(JSON.stringify(validateQuoteData(rich)))),rich);
  assert.deepEqual(validateQuoteData(data),data);
});

test('untrusted rich content cannot introduce executable elements, attributes or unbounded trees', () => {
  const paragraph = {type:'paragraph',content:[{type:'text',text:'正文'}]};
  const invalid = [
    {type:'doc',content:[{type:'script',text:'alert(1)'}]},
    {type:'doc',content:[{...paragraph,attrs:{onclick:'alert(1)'}}]},
    {type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'正文',marks:[{type:'link',attrs:{href:'javascript:alert(1)'}}]}]}]},
    {type:'doc',content:[{type:'heading',attrs:{level:1},content:paragraph.content}]},
    {type:'doc',content:[{type:'orderedList',attrs:{start:-1},content:[{type:'listItem',content:[paragraph]}]}]},
    {type:'doc',content:Array.from({length:2001},()=>paragraph)},
    {type:'doc',content:[{type:'paragraph'}]},
    {type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'正文',marks:[{type:'bold'},{type:'bold'}]}]}]}
  ];
  let nested = paragraph;
  for(let i=0;i<17;i++)nested={type:'blockquote',content:[nested]};
  invalid.push({type:'doc',content:[nested]});
  for(const content of invalid)assert.throws(()=>validateQuoteData({revision:2,quotes:[{id:'rich',text:'正文',content}]}));
});
