import test from 'node:test';
import assert from 'node:assert/strict';
import { asrConfig, bridgeAsr, recallAsr } from '../src/recall-asr';

const path = 'https://example.invalid/api/recall/asr';
const config = asrConfig({QWEN_ASR_KEY:'test-only'});
const upgrade = (origin='https://example.invalid') => new Request(path,{headers:{Upgrade:'websocket',origin}});

test('same-origin authenticated route exposes only capabilities and rejects invalid requests', async () => {
  const yes = async()=>true;
  assert.equal(asrConfig({QWEN_ASR_KEY:'test',QWEN_ASR_BASE:'https://other.invalid'}),undefined);
  const managed = asrConfig({}, {id:'realtime',purpose:'realtime',model:'omni',revision:1,apiKey:'secret',
    endpoint:'https://space.cn-beijing.maas.aliyuncs.com/api/v1/webrtc/realtime'});
  assert.equal(managed?.url,'https://space.cn-beijing.maas.aliyuncs.com/api-ws/v1/inference');
  assert.deepEqual(await (await recallAsr(new Request(path),managed,yes)).json(),{enabled:true,provider:'aliyun'});
  assert.deepEqual(await (await recallAsr(new Request(path),undefined,yes)).json(),{enabled:false,provider:null});
  await assert.rejects(recallAsr(upgrade('https://other.invalid'),config,yes),{status:403});
  await assert.rejects(recallAsr(upgrade(),undefined,yes),{status:503});
  await assert.rejects(recallAsr(upgrade(),config,async()=>false),{status:429});
  await assert.rejects(recallAsr(new Request(path,{method:'POST'}),config,yes),{status:405});
});

class Socket extends EventTarget {
  sent:any[]=[];
  readyState=1;
  accept(){}
  close(){this.readyState=3;}
  send(data:unknown){this.sent.push(typeof data==='string'?JSON.parse(data):data);}
  receive(data:unknown){this.dispatchEvent(Object.assign(new Event('message'),{data}));}
}
function session(){
  const client=new Socket(),cloud=new Socket();
  bridgeAsr(client as unknown as WebSocket,cloud as unknown as WebSocket);
  const start=cloud.sent[0];
  assert.equal(start.header.action,'run-task');
  assert.equal(start.payload.model,'qwen-audio-3.1-asr-flash-streaming');
  assert.deepEqual(start.payload.parameters,{format:'pcm',sample_rate:16000,vad_model:'near_meeting_16k',
    max_sentence_silence:500,multi_threshold_mode_enabled:true});
  function emit(event:string,sentence?:unknown,text?:string){
    cloud.receive(JSON.stringify({header:{event,task_id:start.header.task_id},payload:{output:{sentence,text}}}));
  }
  emit('task-started');
  return {client,cloud,emit};
}

test('stream forwards PCM, replaces interim text, waits for the tail and ignores duplicate finals',()=>{
  const {client,cloud,emit}=session();
  const frame=new ArrayBuffer(3200);
  client.receive(frame);
  assert.equal(cloud.sent[1],frame);
  emit('result-generated',{sentence_id:1,text:'中',sentence_end:false});
  client.receive('finish');
  assert.equal(cloud.sent[2].header.action,'finish-task');
  const s={sentence_id:1,text:'中间有减号。',sentence_end:true};
  emit('result-generated',s);
  emit('result-generated',s);
  emit('task-finished');
  assert.deepEqual(client.sent,[{type:'ready'},{type:'partial',text:'中'},{type:'final',text:s.text},{type:'done'}]);
  assert.equal(client.readyState,3);
  assert.equal(cloud.readyState,3);
});

test('restore only matching punctuation and preview the next sentence without committing it',()=>{
  const {client,emit}=session();
  emit('result-generated',{sentence_id:1,text:'速度不变',end_time:1800,sentence_end:true,
    words:[{text:'速度不变',punctuation:'，'}],stash:{sentence_id:2,text:'所以'}});
  emit('result-generated',{sentence_id:2,sentence_begin:true,text:''});
  emit('result-generated',{sentence_id:2,text:'所以路程增加',begin_time:2350,end_time:3800,sentence_end:true},'所以路程增加。');
  emit('result-generated',{sentence_id:3,text:'3.14减2',begin_time:4950,sentence_end:true},'3.14加2。');
  emit('task-finished');
  assert.deepEqual(client.sent.slice(1,-1),[
    {type:'final',text:'速度不变，',next:'所以'},
    {type:'final',text:'所以路程增加。',gap:550},
    {type:'final',text:'3.14减2',gap:1150}
  ]);
});

test('bad frames, arbitrary commands and upstream failures close both sockets',()=>{
  for (const frame of [new ArrayBuffer(3), new ArrayBuffer(6402),'run-task',null]) {
    const {client,cloud,emit}=session();
    if (frame===null) emit('task-failed'); else client.receive(frame);
    assert.equal(cloud.sent.length,1);
    assert.deepEqual(client.sent.at(-1),{type:'error'});
    assert.equal(cloud.readyState,3);
  }
});
