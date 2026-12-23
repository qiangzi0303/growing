// Standalone lesson copy of app-design/recall-voice.js with a labeled dark-theme button.
(() => {
  if (customElements.get('recall-voice')) return;
  const unavailable = '当前设备无法使用语音识别，请使用键盘上的麦克风或打字。';
  const retry = '没听清，请再说一次。';
  const endpoint = '/api/recall/asr';
  const scriptUrl = document.currentScript?.src || location.href;
  const errors = {
    'not-allowed': '请允许使用麦克风后再试，也可以打字。',
    'service-not-allowed': unavailable,
    'audio-capture': '麦克风不可用，请检查设备或权限。',
    'no-speech': retry,
    network: '语音识别暂时不可用，请检查网络或继续打字。',
    aborted: ''
  };

  // A final ASR segment may still be part of the same sentence (especially a formula).
  const punct = /[，。！？、；：,.!?;:…\n]$/;
  const continuation = /^(?:所以|因此|但是|可是|而且|并且|然后|比如|例如|也就是|换句话说|接下来|不过|如果说)/;
  const unfinished = /(?:[+\-*/=<>×÷≤≥（(]|因为|所以|如果|那么|但是|比如|例如|当|和|把|的|在|是|有|等于|大于|小于|(?<!增|参)加上?|减去?|乘以?|除以|分之|根号下?|三角形|角)$/;
  const mathTail = /^(?:[+\-*/=<>×÷≤≥²³]|的|平方|立方|次方|等于|不等于|大于|小于|加上?|减去?|乘以?|除以|分之|垂直于|平行于|全等于|角形|厘米|毫米|千米|千克|摄氏度|米每秒)/;
  function ending(text) {
    if (!text || punct.test(text)) return '';
    if (/[\u3400-\u9fff]/.test(text)) {
      if (/(?:吗|呢|什么|怎么|对不对|是不是|多少|怎么样)$|^(?:为什么|请问|怎样|怎么|如何|你叫什么|是不是|能不能)/.test(text)) return '？';
      return text.length>=4 || /^(?:大家好|你好|谢谢)$/.test(text) ? '。' : '';
    }
    if (!/^[a-z][a-z' -]*\s[a-z' -]+$/i.test(text)) return '';
    return /^(?:what|why|where|when|how|who|can you|do you)\b/i.test(text) ? '?' : '.';
  }
  function joinSpeech(previous, next, pause) {
    if (!previous || !next || /^[，。！？、；：,.!?;:…\s]/.test(next)) return '';
    const space = /[a-z,.?!;:]$/i.test(previous) && /^[a-z]/i.test(next) ? ' ' : '';
    if (punct.test(previous) || unfinished.test(previous) || mathTail.test(next)) return space;
    if (space && /^[a-z]/i.test(previous) && (pause<900 || (pause===undefined && /^[a-z]/.test(next)))) return space;
    const end = ending(previous);
    if (end==='？' || pause>=900 || /^(?:首先|其次|最后|接下来|第[一二三四五]点|为什么|请问)/.test(next)) return end+space;
    if (continuation.test(next) || /^(?:我觉得|我认为|首先|其次|最后)$/.test(previous)) return '，';
    if (end==='。' && pause>=0 && pause<700) return '，';
    return end+space;
  }
  function punctuate(text) {
    // Fill missing clause breaks only. Do not rewrite words, operators or existing punctuation.
    return text.replace(/^(大家好|同学们好|老师好)(?=[\u3400-\u9fff])/,'$1，')
      .replace(/([\u3400-\u9fff]{4,16}?)(所以|因此|但是|而且|然后|比如说|也就是说|换句话说|接下来|其次|最后|请问|你(?:们)?(?:明白|听懂|理解|学会)了吗)(?=[\u3400-\u9fffA-Za-z0-9]|$)/g,
        (all,before,link) => unfinished.test(before) || before.endsWith('之') ? all : before+joinSpeech(before,link)+link);
  }

  class RecallVoice extends HTMLElement {
    static get observedAttributes() { return ['disabled']; }
    constructor() {
      super();
      const root = this.attachShadow({mode:'open'});
      root.innerHTML = `
        <style>
          :host{display:flex;align-items:center;gap:10px;margin:6px 0 0;text-align:left}
          button{display:inline-flex;align-items:center;justify-content:center;gap:7px;flex:none;
            padding:8px 15px;min-height:46px;font:inherit;border:1px solid #7191ad;
            border-radius:10px;background:#143a57;color:#e3f2ff;cursor:pointer}
          button::after{content:attr(aria-label)}
          button:focus-visible{outline:3px solid #ffd166;outline-offset:2px}
          button:disabled{opacity:.55;cursor:default}
          button:active{filter:brightness(.84)}
          rect.stop,button[aria-pressed=true] g{display:none}
          button[aria-pressed=true] rect.stop{display:block}
          button[aria-pressed=true]{background:#b42e28;border-color:#ffada6;color:white}
          span[role=status]{color:var(--uc-secondary,#475569);font:14px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
        </style>
        <button type="button" aria-pressed="false" aria-label="语音输入" title="语音输入">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="currentColor">
            <g><rect x="8" y="2" width="8" height="13" rx="4"/>
            <path d="M5 11a7 7 0 0 0 14 0M12 18v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></g>
            <rect class="stop" x="5" y="5" width="14" height="14" rx="3"/>
          </svg>
        </button><span role="status"></span>`;
      this.button = root.querySelector('button');
      this.status = root.querySelector('[role=status]');
      this.button.onclick = () => this.session ? this.stop() : this.start();
      this.leave = () => this.finish();
      this.edit = () => { if (!this.session) this.status.textContent = ''; };
      this.hide = () => { if (document.hidden) this.finish(); };
    }
    connectedCallback() {
      this.editor = this.field();
      this.editor?.addEventListener('input',this.edit);
      window.addEventListener('pagehide', this.leave);
      document.addEventListener('visibilitychange', this.hide);
      // Only the authenticated Worker serves this route. Local previews use browser dictation.
      if (location.pathname.startsWith('/learn/') && navigator.mediaDevices?.getUserMedia &&
          window.AudioWorkletNode && window.AudioContext && window.WebSocket) {
        fetch(endpoint, {cache:'no-store', signal:AbortSignal.timeout(5000)})
          .then(r => r.ok ? r.json() : null).then(config => {
            if (this.isConnected && config?.enabled && config.provider==='aliyun') {
              this.aliyun = true;
              this.button.title = '语音输入（阿里云实时识别）';
              this.button.setAttribute('aria-description','语音将由阿里云实时识别。');
            }
          }).catch(() => { /* Browser recognition remains available. */ });
      }
    }
    disconnectedCallback() {
      this.editor?.removeEventListener('input',this.edit);
      this.editor = null;
      this.finish();
      window.removeEventListener('pagehide', this.leave);
      document.removeEventListener('visibilitychange', this.hide);
    }
    attributeChangedCallback() {
      this.button.disabled = this.hasAttribute('disabled');
      if (this.button.disabled) this.finish();
    }
    field() {
      const prev = this.previousElementSibling;
      return prev?.matches('textarea') ? prev : prev?.querySelector('textarea');
    }
    setDictating(active) {
      this.toggleAttribute('dictating', active);
      this.button.setAttribute('aria-pressed', String(active));
      this.button.title = active ? '停止输入' : this.aliyun ? '语音输入（阿里云实时识别）' : '语音输入';
      this.button.setAttribute('aria-label', active ? '停止输入' : '语音输入');
      this.dispatchEvent(new CustomEvent('dictating', {detail:active}));
    }
    start() {
      const field = this.field();
      if (!field || field.disabled || field.readOnly) return;
      const limit = field.maxLength > 0 ? field.maxLength : Number(this.dataset.limit || 6000);
      if (field.value.length >= limit) {
        this.status.textContent = '已达到字数上限，请先精简解答。';
        return;
      }
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!this.aliyun && !Recognition) return this.finish(unavailable);
      const session = this.session = {field, limit, received:false};
      this.setDictating(true);
      if (this.aliyun) return this.record(session);
      this.status.textContent = '请开始说话…';
      try {
        const rec = session.recognizer = new Recognition();
        rec.lang = 'zh-CN';
        rec.continuous = true;
        rec.interimResults = true;
        let next = 0, speechEnd, gap;
        rec.onspeechend = () => { speechEnd = performance.now(); };
        rec.onspeechstart = () => {
          if (speechEnd!==undefined) gap = performance.now()-speechEnd;
          speechEnd = undefined;
        };
        rec.onresult = ({results}) => {
          if (session !== this.session) return;
          const final = [];
          let preview = '';
          for (let i = next; i < results.length; i++) {
            if (results[i].isFinal) {
              final.push(results[i][0].transcript);
              next = i + 1;
            } else preview += results[i][0].transcript;
          }
          this.transcribe(session,final,preview,gap);
          if (final.length) gap = undefined;
        };
        rec.onerror = e => {
          if (session === this.session) this.finish(errors[e.error] ?? '语音识别失败，请再试一次或打字。');
        };
        rec.onend = () => {
          if (session === this.session) this.complete(session);
        };
        rec.start();
      } catch { this.finish(unavailable); }
    }
    transcribe(session, finals, interim, gap) {
      const field = session.field;
      let previous = field.readOnly || session.confirmed===field.value ? session.last : '';
      let addition = '';
      for (const raw of finals) {
        const text = punctuate(raw.trim());
        if (!text) continue;
        addition += joinSpeech(previous,text,gap) + text;
        previous = text;
        gap = undefined;
      }
      if (addition) {
        this.preview('');
        session.last = previous;
        this.append(session,addition);
        if (session!==this.session) return;
        session.confirmed = session.field.value;
      }
      const text = punctuate(interim.trim());
      this.preview(joinSpeech(previous,text,gap)+text);
    }
    complete(session) {
      this.preview('');
      if (session.confirmed === session.field.value && session.field.value.length < session.limit) {
        const mark = ending(session.last);
        if (mark) this.append(session,mark);
      }
      if (this.session===session) this.finish(session.received ? '' : retry);
    }
    preview(text) {
      // Only final results go through input and draft storage.
      if (this.pendingText===text) return;
      this.pendingText=text;
      const event = new CustomEvent('interim',{detail:text,cancelable:true});
      const legacy = this.dispatchEvent(event);
      const status = legacy && text ? text.slice(-60) : this.session?.stopped ? '正在识别最后一句…' : '正在听…';
      if (this.status.textContent!==status) this.status.textContent = status;
    }
    async record(session) {
      this.status.textContent = '正在开启麦克风…';
      session.timer = setTimeout(()=>this.finish(errors.network),20000);
      try {
        const ctx = session.ctx = new AudioContext({sampleRate:16000});
        const [stream] = await Promise.all([
          navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}})
            .then(stream => {
              if (session===this.session) session.stream = stream;
              else stream.getTracks().forEach(track=>track.stop());
              return stream;
            }),
          ctx.resume(),
          ctx.audioWorklet.addModule(new URL('recall-pcm.js?v=20261218-2',scriptUrl))
        ]);
        if (session !== this.session) return;
        const url = new URL(endpoint,location.href);
        url.protocol = location.protocol==='https:' ? 'wss:' : 'ws:';
        const ws = session.ws = new WebSocket(url);
        const fail = () => { if (this.session === session) this.finish(errors.network); };
        ws.onerror = ws.onclose = fail;
        // Capture during the handshake. Never drop the beginning or send PCM before ready.
        const pending = [];
        const started = performance.now();
        let ready = false;
        const node = session.node = new AudioWorkletNode(ctx,'recall-pcm',{channelCount:1,channelCountMode:'explicit'});
        node.onprocessorerror = fail;
        node.port.onmessage = ({data}) => {
          if (session !== this.session) return;
          if (data==='finish') this.releaseMic(session);
          if (!ready) {
            if (pending.length>=50 && data!=='finish') return fail();
            pending.push(data);
          } else if (ws.readyState!==1 || ws.bufferedAmount>160000) fail();
          else ws.send(data);
        };
        ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination);
        this.status.textContent = '正在听…';
        ws.onmessage = e => {
          if (this.session !== session) return;
          try {
            const msg = JSON.parse(e.data);
            if (msg.type==='ready' && !ready) {
              ready = true;
              for (const data of pending) ws.send(data);
              pending.length = 0;
              if (!session.stopped) {
                clearTimeout(session.timer);
                session.timer = setTimeout(()=>this.stop(),179900-(performance.now()-started));
              }
            } else if (msg.type==='partial') this.transcribe(session,[],msg.text,msg.gap);
            else if (msg.type==='final') this.transcribe(session,[msg.text],msg.next||'',msg.gap);
            else if (msg.type==='done') this.complete(session);
            else fail();
          } catch { fail(); }
        };
      } catch (e) {
        if (session === this.session) this.finish(errors[e.name === 'NotAllowedError' ? 'not-allowed' : 'audio-capture']);
      }
    }
    releaseMic(session) {
      if (session.node) {
        session.node.port.onmessage = session.node.onprocessorerror = null;
        session.node.disconnect();
      }
      session.stream?.getTracks().forEach(track=>track.stop());
      if (session.ctx && session.ctx.state!=='closed') session.ctx.close().catch(()=>{});
      session.ctx = session.stream = null;
    }
    append(session, text) {
      const {field, limit} = session;
      if (session !== this.session || !this.isConnected || this.field() !== field ||
          field.disabled || field.readOnly || !text.trim()) return;
      const remaining = limit - field.value.length;
      const addition = text.slice(0, Math.max(0,remaining)).replace(/[\uD800-\uDBFF]$/, '');
      if (addition) {
        session.received = true;
        field.value += addition;
        // Route through the same input handlers as typing, including validation and draft storage.
        field.dispatchEvent(new Event('input', {bubbles:true}));
        field.scrollTop = field.scrollHeight;
      }
      if (text.length >= remaining) this.finish('已达到字数上限，请检查解答内容。');
    }
    stop() {
      const session = this.session;
      if (!session.recognizer) {
        if (session.stopped) return;
        if (!session.node) return this.finish();
        clearTimeout(session.timer);
        session.stopped = true;
        this.status.textContent = '正在识别最后一句…';
        session.node.port.postMessage('finish');
        session.timer = setTimeout(()=>this.finish('最后一句未确认，请检查解答内容。'),10000);
        return;
      }
      if (session.timer) return;
      this.status.textContent = '正在结束…';
      session.timer = setTimeout(() => this.finish(session.received ? '' : retry), 4000);
      try { session.recognizer.stop(); } catch { this.finish(); }
    }
    finish(message = '') {
      const session = this.session;
      this.session = null;
      clearTimeout(session?.timer);
      if (session) {
        this.releaseMic(session);
        if (session.ws) {
          session.ws.onmessage = session.ws.onerror = session.ws.onclose = null;
          session.ws.close();
        }
        this.preview('');
      }
      if (session?.recognizer) {
        const rec = session.recognizer;
        rec.onspeechstart = rec.onspeechend = rec.onresult = rec.onerror = rec.onend = null;
        rec.abort();
      }
      if (session) this.setDictating(false);
      this.status.textContent = message;
    }
  }
  customElements.define('recall-voice', RecallVoice);
})();
