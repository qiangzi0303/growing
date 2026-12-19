import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';

const source = await readFile(new URL('../../app/src/main/assets/web/app-design/recall-voice.js', import.meta.url), 'utf8');
function setup(t) {
  const {window} = new JSDOM('<form><textarea maxlength="10">原稿</textarea><recall-voice></recall-voice></form>', {
    runScripts:'outside-only',url:'https://example.invalid/learn/'
  });
  t.after(() => window.close());
  window.webkitSpeechRecognition = class {
    start() { window.rec = this; }
    stop() { this.stopping = true; }
    abort() { this.aborted = true; }
    result(...texts) {
      this.onresult({results:texts.map(transcript => Object.assign([{transcript}], {isFinal:true}))});
    }
  };
  window.eval(source);
  const voice = window.document.querySelector('recall-voice');
  return {window, voice, field:window.document.querySelector('textarea'), button:voice.shadowRoot.querySelector('button')};
}

test('only final speech appends to the latest draft, including the last result after stop', t => {
  const {window, voice, field, button} = setup(t);
  const states = [];
  voice.addEventListener('dictating', event => states.push(event.detail));
  assert.equal(button.getAttribute('aria-label'), '语音输入');
  const updates = [];
  field.form.oninput = () => updates.push(field.value);
  button.click();
  const rec = window.rec;
  assert.equal(rec.lang, 'zh-CN');
  rec.onresult({results:[[{transcript:'临时'}]]});
  assert.equal(field.value, '原稿');
  rec.result('第一句');
  field.value += '。';
  button.click();
  assert.ok(rec.stopping);
  assert.deepEqual(states, [true]);
  assert.equal(button.getAttribute('aria-label'), '停止输入');
  rec.result('第一句', '第二句');
  rec.onend();
  assert.deepEqual(updates, ['原稿第一句', '原稿第一句。第二句']);
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  assert.deepEqual(states, [true,false]);
  assert.equal(button.getAttribute('aria-label'), '语音输入');
});

test('missing punctuation uses sentence boundaries, pauses and questions without duplicating existing marks', t => {
  const {window,field,button} = setup(t);
  field.maxLength = 6000;
  field.value = '';
  const updates = [];
  field.oninput = () => updates.push(field.value);
  button.click();
  const rec = window.rec;
  rec.result('声音来自振动','声音的传播需要介质','所以真空不能传声','你明白了吗');
  assert.deepEqual(updates,['声音来自振动。声音的传播需要介质，所以真空不能传声。你明白了吗']);
  rec.onend();
  assert.equal(field.value,updates[0]+'？');
  button.click();
  window.rec.result('我们再试一次。','因为速度不变所以路程增加','为什么会这样');
  window.rec.onend();
  assert.equal(field.value,updates[0]+'？我们再试一次。因为速度不变，所以路程增加。为什么会这样？');
  field.value = '';
  button.click();
  const again = window.rec;
  again.result('我们用刻度尺');
  again.onspeechend();
  again.onspeechstart();
  again.result('我们用刻度尺','测量物体的长度');
  again.onend();
  assert.equal(field.value,'我们用刻度尺，测量物体的长度。');
});

test('never split spoken operations, decimal values or joined English phrases', t => {
  const {window,field,button} = setup(t);
  field.maxLength = 6000;
  field.value = '';
  button.click();
  window.rec.result('a的平方','减b的平方','等于','c的平方。','圆周率约等于','3.14。');
  window.rec.onend();
  assert.equal(field.value,'a的平方减b的平方等于c的平方。圆周率约等于3.14。');
  field.value = '';
  button.click();
  window.rec.result('I went to','school today','What about you');
  window.rec.onend();
  assert.equal(field.value,'I went to school today. What about you?');
});

test('interim revisions do not commit on cancellation, replay or error', t => {
  const {window,field,button,voice} = setup(t);
  const previews = [];
  voice.addEventListener('interim',e => previews.push(e.detail));
  button.click();
  const rec = window.rec;
  for (const transcript of ['临时','修订','修订']) rec.onresult({results:[[{transcript}]]});
  rec.onerror({error:'network'});
  assert.deepEqual(previews,['临时','修订','']);
  assert.equal(field.value,'原稿');
});

function mockAudio(t) {
  const state = setup(t);
  const {window,voice} = state;
  voice.aliyun = true;
  const sent = [];
  const track = {stop(){this.stopped=true;}};
  const stream = {getTracks:()=>[track]};
  window.navigator.mediaDevices = {getUserMedia:async()=>stream};
  window.AudioContext = class {
    audioWorklet = {addModule:async()=>{}};
    async resume(){}
    async close(){}
    createMediaStreamSource(){return {connect:node=>node};}
  };
  window.AudioWorkletNode = class {
    connect(){}
    disconnect(){}
    port = {postMessage:data=>this.port.onmessage({data})};
  };
  window.WebSocket = class {
    readyState = 1;
    send(data){sent.push(data);}
    close(){this.readyState=3;}
    emit(message){this.onmessage({data:JSON.stringify(message)});}
  };
  return {...state,sent,track,stream};
}

test('stop during handshake drains audio in order, previews stash and commits only the confirmed tail', async t => {
  const {field,voice,button,track,sent} = mockAudio(t);
  field.value = '';
  field.maxLength = 6000;
  button.click();
  await new Promise(resolve=>setImmediate(resolve));
  const {node,ws} = voice.session;
  const frames = [new ArrayBuffer(3200),new ArrayBuffer(640)];
  for (const data of frames) node.port.onmessage({data});
  button.click();
  assert.equal(track.stopped,true);
  assert.deepEqual(sent,[]);
  ws.emit({type:'ready'});
  assert.deepEqual(sent,[...frames,'finish']);
  ws.emit({type:'final',text:'我先测量长度',next:'临时结果'});
  assert.equal(field.value,'我先测量长度');
  assert.ok(voice.pendingText.endsWith('临时结果'));
  ws.emit({type:'final',text:'再计算面积',gap:500});
  ws.emit({type:'done'});
  assert.equal(field.value,'我先测量长度，再计算面积。');
  assert.equal(voice.session,null);
});

test('late microphone permission after leaving the page releases the stream without opening a socket', async t => {
  const {window,voice,button,track,stream} = mockAudio(t);
  let grant;
  window.navigator.mediaDevices.getUserMedia = ()=>new Promise(resolve=>{grant=resolve;});
  button.click();
  const session = voice.session;
  voice.remove();
  grant(stream);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(track.stopped,true);
  assert.equal(session.ws,undefined);
});

test('changing topic or starting grading discards late results', t => {
  const {window, voice, field, button} = setup(t);
  for (const action of [() => voice.setAttribute('disabled',''), () => voice.remove()]) {
    voice.removeAttribute('disabled');
    button.click();
    const {rec} = window;
    const late = rec.onresult;
    action();
    assert.ok(rec.aborted);
    late({results:[Object.assign([{transcript:'迟到'}], {isFinal:true})]});
    assert.equal(field.value, '原稿');
  }
});

test('permission denial, unavailable recognition and the field limit keep existing text', t => {
  const {window, voice, field, button} = setup(t);
  button.click();
  window.rec.onerror({error:'not-allowed'});
  assert.match(voice.status.textContent, /麦克风/);
  assert.equal(field.value, '原稿');
  button.click();
  window.rec.result('123456789');
  assert.equal(field.value, '原稿12345678');
  assert.ok(window.rec.aborted);
  field.value = '修改';
  window.webkitSpeechRecognition = undefined;
  button.click();
  assert.match(voice.status.textContent, /打字/);
  assert.equal(field.value, '修改');
});
