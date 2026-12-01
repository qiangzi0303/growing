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
