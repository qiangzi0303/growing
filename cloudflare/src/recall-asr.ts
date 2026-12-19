import { HttpError } from './database';
import type { RealtimeEnv } from './realtime';
import type { ManagedModel } from './managed-ai';

export interface RecallAsrEnv extends RealtimeEnv {
  QWEN_ASR_KEY?: string;
  QWEN_ASR_BASE?: string;
}
const model = 'qwen-audio-3.1-asr-flash-streaming';
const maxSeconds = 180;
type Config = {url:string; key:string};

export function asrConfig(env:RecallAsrEnv, managed?:ManagedModel):Config|undefined {
  const key = env.QWEN_ASR_KEY || managed?.apiKey || env.QWEN_REALTIME_KEY;
  if (!key) return;
  const base = env.QWEN_ASR_KEY ? env.QWEN_ASR_BASE : managed?.endpoint || env.QWEN_REALTIME_BASE;
  try {
    const url = new URL(base || 'https://dashscope.aliyuncs.com');
    if (url.protocol !== 'https:' || url.port || url.username || url.password ||
        !/^(?:dashscope(?:-intl)?\.aliyuncs\.com|[a-z0-9-]+\.(?:cn-beijing|ap-southeast-1|eu-central-1)\.maas\.aliyuncs\.com)$/.test(url.hostname)) return;
    return {url:url.origin+'/api-ws/v1/inference',key};
  } catch { return; }
}

// Some result variants carry punctuation only on individual words or output.text.
// Never substitute a different transcript, or drop a minus sign or decimal point.
function withPunctuation(text:string, output:string|undefined, words?:{text:string;punctuation?:string}[]) {
  if (!text || /[，。！？；：,!?;]/.test(text)) return text;
  const candidates = [output];
  if (Array.isArray(words)) candidates.push(words.map(w=>w.text+(w.punctuation||'')).join(''));
  return candidates.find(s => typeof s==='string' && s.length>text.length &&
    s.replace(/[，。！？；：,!?;]/g,'').replace(/\.$/,'')===text.replace(/\.$/,'')) || text;
}

// The browser can only provide mono PCM16 or finish the current task. Never relay
// arbitrary client JSON, provider errors, credentials or audio to another client.
export function bridgeAsr(client:WebSocket, cloud:WebSocket) {
  const id = crypto.randomUUID();
  let state:'starting'|'recording'|'finishing'|'closed' = 'starting';
  let total = 0, frames = 0;
  let lastEnd:number|undefined;
  const sent = new Set<number>();
  const header = (action:string) => ({action, task_id:id, streaming:'duplex'});
  const timer = setTimeout(() => close('error'), (maxSeconds+25)*1000);
  function close(event?:'done'|'error') {
    if (state === 'closed') return;
    state = 'closed';
    clearTimeout(timer);
    if (event && client.readyState === 1) client.send(JSON.stringify({type:event}));
    for (const socket of [client,cloud]) if (socket.readyState === 1) socket.close(1000);
  }
  for (const socket of [client,cloud]) {
    socket.binaryType = 'arraybuffer';
    socket.accept();
    socket.addEventListener('close',()=>close(socket===cloud?'error':undefined));
    socket.addEventListener('error',()=>close('error'));
  }
  client.addEventListener('message', ({data}) => {
    if (state !== 'recording') return close('error');
    if (data === 'finish') {
      state = 'finishing';
      cloud.send(JSON.stringify({header:header('finish-task'),payload:{input:{}}}));
      return;
    }
    if (!(data instanceof ArrayBuffer) || !data.byteLength || data.byteLength % 2 ||
        data.byteLength > 6400 || ++frames > 2000 || (total+=data.byteLength)>32000*maxSeconds) return close('error');
    cloud.send(data);
  });
  cloud.addEventListener('message', ({data}) => {
    if (state==='closed' || typeof data !== 'string') return;
    try {
      const {header, payload} = JSON.parse(data);
      if (header.task_id !== id) return;
      switch (header.event) {
        case 'task-started':
          if (state !== 'starting') return;
          state = 'recording';
          client.send(JSON.stringify({type:'ready'}));
          break;
        case 'result-generated': {
          const s = payload.output.sentence;
          if (!s || s.heartbeat || !Number.isInteger(s.sentence_id) || sent.has(s.sentence_id) || typeof s.text!=='string') return;
          const final = s.sentence_end === true;
          if (!final && !s.text && s.sentence_begin) return;
          const gap = lastEnd!==undefined && Number.isFinite(s.begin_time) ? Math.max(0,s.begin_time-lastEnd) : undefined;
          if (final) {
            sent.add(s.sentence_id);
            lastEnd = Number.isFinite(s.end_time) ? s.end_time : undefined;
          }
          const text = final ? withPunctuation(s.text,payload.output.text,s.words) : s.text;
          const next = final && s.stash?.sentence_id===s.sentence_id+1 && typeof s.stash.text==='string'
            ? s.stash.text.slice(0,6000) : undefined;
          client.send(JSON.stringify({type:final?'final':'partial',text:text.slice(0,6000),gap,next}));
          break;
        }
        case 'task-finished': close('done'); break;
        case 'task-failed': close('error'); break;
      }
    } catch { close('error'); }
  });
  cloud.send(JSON.stringify({header:header('run-task'),payload:{task_group:'audio',task:'asr',
    function:'recognition',model,parameters:{format:'pcm',sample_rate:16000,
      vad_model:'near_meeting_16k',max_sentence_silence:500,multi_threshold_mode_enabled:true},input:{}}}));
}

export async function recallAsr(request:Request, config:Config|undefined, allow:()=>Promise<boolean>) {
  if (request.method !== 'GET') throw new HttpError(405,'不支持的请求。');
  if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
    return Response.json({enabled:!!config,provider:config?'aliyun':null},{headers:{'Cache-Control':'no-store'}});
  if (request.headers.get('Origin') !== new URL(request.url).origin) throw new HttpError(403,'请从课堂页面打开语音输入。');
  if (!config) throw new HttpError(503,'未配置实时语音识别。');
  if (!(await allow())) throw new HttpError(429,'语音请求过于频繁。');
  const result = await fetch(config.url,{headers:{Upgrade:'websocket',Authorization:'Bearer '+config.key},
    redirect:'manual',signal:AbortSignal.timeout(10000)});
  if (!result.webSocket) throw new HttpError(502,'实时识别暂时无法连接。');
  const [browser,server] = Object.values(new WebSocketPair());
  bridgeAsr(server,result.webSocket);
  return new Response(null,{status:101,webSocket:browser});
}
