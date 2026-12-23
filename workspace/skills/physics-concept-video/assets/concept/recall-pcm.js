// AudioContext resamples microphone input to mono 16 kHz. Leave the output silent.
class RecallPcm extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Int16Array(1600);
    this.offset = 0;
    this.port.onmessage = () => {
      this.done = true;
      if (this.offset) this.port.postMessage(this.buffer.slice(0,this.offset).buffer);
      this.port.postMessage('finish');
    };
  }
  process(inputs) {
    if (this.done) return false;
    for (const sample of inputs[0][0] || []) {
      this.buffer[this.offset++] = Math.max(-32768,Math.min(32767,Math.round(sample*32768)));
      if (this.offset === this.buffer.length) {
        this.port.postMessage(this.buffer.buffer);
        this.offset = 0;
      }
    }
    return true;
  }
}
registerProcessor('recall-pcm',RecallPcm);
