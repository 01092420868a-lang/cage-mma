'use strict';
// ---------- 효과음 (WebAudio 합성, 외부 파일 없음) ----------
const SFX = {
  ctx: null, on: true,
  init() {
    if (this.ctx) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = .55; this.master.connect(this.ctx.destination);
      const n = this.ctx.sampleRate, buf = this.ctx.createBuffer(1, n, n), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.nbuf = buf;
    } catch (e) { this.ctx = null; }
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  noise(dur, freq, q, gain, type = 'bandpass', freqEnd) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.nbuf; s.playbackRate.value = rnd(.8, 1.2);
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  },
  tone(f0, f1, dur, gain, type = 'sine') {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .05);
  },
  hit(p) { this.tone(110 + p * 40, 40, .12 + p * .1, .35 + p * .4); this.noise(.07 + p * .05, 1800, .8, .25 + p * .3, 'lowpass'); this.noise(.035, 3200, 1.5, .12 + p * .18); }, // 마지막은 맞는 순간의 '딱' 소리
  block() { this.noise(.06, 900, 2, .25); this.tone(220, 120, .05, .15, 'triangle'); },
  whoosh(p) { this.noise(.12 + p * .06, 600, 1.2, .05 + p * .05, 'bandpass', 2400); },
  thud() { this.tone(70, 30, .35, .6); this.noise(.25, 400, .7, .3, 'lowpass'); },
  bell() { [880, 1320, 1760].forEach((f, i) => this.tone(f, f * .99, 1.4 - i * .3, .18 / (i + 1), 'sine')); },
  crowd(v, dur = 2) { this.noise(dur, 700, .4, .08 * v, 'bandpass', 500); },
  click() { this.tone(900, 700, .04, .08, 'square'); }
};
