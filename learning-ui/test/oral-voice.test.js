import test from 'node:test';
import assert from 'node:assert/strict';
import {RealtimeConnection} from '../../app/src/main/assets/web/app-design/companion-duck/realtime-client.js';
import {oralVoice} from '../src/oral-voice.js';
import {courseTopic,recordTurn,startExam,summary,voiceTurn} from '../src/oral-assessment.js';

const topic=courseTopic('physics','physics-8a-04',{id:'phy-melting',title:'熔化与凝固'});
function setup(t){
 const sessions=[],exam=startExam(topic);
 globalThis.window=new EventTarget();
 globalThis.document={hidden:false};
 t.mock.method(RealtimeConnection.prototype,'start',async function({microphone}){
  const track={readyState:'live',stop(){this.readyState='ended'}};
  const channel=Object.assign(new EventTarget(),{readyState:'open',send(){},close(){}});
  const pc=Object.assign(new EventTarget(),{close(){}});
  const context={createMediaStreamSource:()=>({connect(){},disconnect(){}}),
    createAnalyser:()=>({getFloatTimeDomainData(){},disconnect(){}}),close:async()=>{}};
  Object.assign(this,{ready:true,microphone,channel,pc,context,stream:{getTracks:()=>[track]},audio:{pause(){}}});
  sessions.push({c:this,track});
 });
 let pending='',allowed=true;
 const voice=oralVoice({guide:()=>exam.question,ready:()=>exam.question,active:()=>allowed,
  change(){},heard:text=>pending=text,finished:()=>summary(exam).passed,
  commit(answer,reply){
   if(reply==='unparsed')return false;
   const result=voiceTurn(topic,exam,answer,reply);
   recordTurn(exam,answer,result);pending='';return result;
  }});
 t.after(()=>{voice.stop();delete globalThis.window;delete globalThis.document});
 const emit=(type,data={})=>sessions.at(-1).c.onEvent({type,...data});
 function ask(id,transcript){
  emit('input_audio_buffer.speech_started',{item_id:id});
  emit('conversation.item.input_audio_transcription.completed',{item_id:id,transcript});
 }
 function respond(id,transcript){
  emit('response.created',{response:{id}});
  emit('response.audio_transcript.done',{response_id:id,transcript});
  emit('response.done',{response:{id,status:'completed'}});
  emit('duck.playback.finished',{response_id:id});
 }
 return {voice,sessions,exam,ask,respond,emit,pending:()=>pending,expire:()=>allowed=false};
}

test('a one-line request for a hint, conversational replies and typing share the same microphone',async t=>{
 const {voice,sessions,exam,ask,respond,pending}=setup(t);
 const initial=exam.question;
 await voice.start();
 respond('initial',initial);
 ask('a','你给我提示一下。');respond('hint','给你一个提示。');
 const clue=exam.log.at(-1);
 assert.equal(clue.kind,'hint');assert.ok(clue.body);assert.equal(sessions[0].c.script,clue.body);
 respond('clue',clue.body);
 ask('b','我不知道了，你给我提示一下。');respond('hint2','先想想冰放在室温下会怎样。');
 ask('c','让我再想想');respond('other','好呀，慢慢来。');
 assert.equal(exam.question,initial);assert.equal(exam.index,0);assert.equal(exam.log.length,7);
 assert.equal(exam.rows[0].score,null);assert.equal(pending(),'');
 assert.equal(voice.submit('冰变成水。'),true);respond('success','答对了！换一个例子呢？');
 assert.equal(exam.rows[0].score,80);assert.equal(exam.rows[0].independent,false);
 assert.equal(sessions.length,1);assert.equal(sessions[0].track.readyState,'live');assert.ok(voice.active);
 voice.stop();assert.equal(sessions[0].track.readyState,'ended');
});

test('two incomplete hint replies give different clues without grading or moving on',()=>{
 const exam=startExam(topic),initial=exam.question;
 const answer='给我提示一下。';
 const clues=[];
 for(let i=0;i<2;i++){
  const turn=voiceTurn(topic,exam,answer,'给你一个提示。');
  assert.equal(turn.kind,'hint');assert.ok(turn.body);assert.equal(turn.followup,turn.body);
  recordTurn(exam,answer,turn);clues.push(turn.body);
 }
 assert.notEqual(clues[0],clues[1]);
 assert.equal(exam.question,initial);assert.equal(exam.index,0);assert.equal(exam.rows[0].score,null);
});

test('barge-in ignores stale transcripts; missing verdict and cancelled output leave the mic live',async t=>{
 const {voice,emit,ask,respond,sessions,exam,pending}=setup(t);
 await voice.start();respond('opening',exam.question);
 ask('a','等一下');emit('response.created',{response:{id:'old'}});
 ask('b','再说一遍');emit('response.created',{response:{id:'new'}});
 emit('response.done',{response:{id:'old',status:'cancelled'}});
 emit('response.audio_transcript.done',{response_id:'old',transcript:'答对了！下一题。'});
 emit('response.audio_transcript.done',{response_id:'new',transcript:'我再问一遍。'});
 ask('c','你说什么？');respond('unknown','unparsed');
 assert.equal(pending(),'');assert.equal(exam.index,0);
 assert.equal(exam.log.length,3);assert.equal(exam.log[1].body,'再说一遍');
 assert.equal(sessions.length,1);assert.ok(voice.active);
});

test('connection loss retries only in the open classroom, and stop cancels a scheduled retry',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {voice,sessions}=setup(t);
 await voice.start();
 sessions[0].c.channel.dispatchEvent(new Event('close'));
 assert.ok(voice.active);assert.equal(sessions[0].track.readyState,'ended');
 t.mock.timers.tick(600);await Promise.resolve();
 assert.equal(sessions.length,2);
 sessions[1].c.onError('实时语音连接已断开，请重新开启。');
 voice.stop();t.mock.timers.tick(5000);
 assert.equal(sessions.length,2);assert.ok(!voice.active);
});

test('a channel stuck closing without an event reconnects exactly once',async t=>{
 t.mock.timers.enable({apis:['setTimeout','setInterval']});
 const {voice,sessions}=setup(t);
 await voice.start();
 const channel=sessions[0].c.channel;
 channel.readyState='closing';
 t.mock.timers.tick(40);
 assert.equal(sessions[0].track.readyState,'ended');
 t.mock.timers.tick(500);await Promise.resolve();
 channel.dispatchEvent(new Event('close'));
 t.mock.timers.tick(2000);
 assert.equal(sessions.length,2);assert.equal(sessions[1].track.readyState,'live');
 assert.ok(voice.active);
});

test('account changes, page hiding and replay do not restart capture',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {voice,sessions,expire,respond}=setup(t);
 await voice.start(false);respond('read','重听');assert.ok(!voice.active);
 await voice.start();sessions[1].c.channel.dispatchEvent(new Event('close'));
 document.hidden=true;t.mock.timers.tick(5000);assert.ok(!voice.active);
 document.hidden=false;await voice.start();expire();
 sessions[2].c.channel.dispatchEvent(new Event('close'));t.mock.timers.tick(5000);
 assert.equal(sessions.length,3);assert.ok(!voice.active);
});
