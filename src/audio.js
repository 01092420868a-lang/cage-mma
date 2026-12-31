'use strict';
// ---------- 효과음 (WebAudio 합성, 외부 파일 없음) ----------
const SFX = {
  ctx: null, on: true,
  vol: (() => { try { const v = localStorage.getItem('cage-mma-vol'); return v == null ? 1 : Math.min(1, Math.max(0, +v || 0)); } catch (e) { return 1; } })(), // 메뉴의 음량(0~1). 이 브라우저에 남는다
  // 귀는 크기를 로그로 느끼므로 제곱해서 건다(50%가 절반쯤으로 들린다)
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = .52 * v * v; try { localStorage.setItem('cage-mma-vol', String(v)); } catch (e) {} },
  init() {
    if (this.ctx) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = .52 * this.vol * this.vol; this.master.connect(this.limiter());
      const n = this.ctx.sampleRate, buf = this.ctx.createBuffer(1, n, n), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.nbuf = buf;
    } catch (e) { this.ctx = null; }
  },
  // 큰 소리가 겹쳐 1을 넘을 때 찢어지지 않게 하는 리미터. .8 아래는 직선이라 음량과 음색이 그대로고, 그 위만 1에 가까워지며 눌린다.
  //   (DynamicsCompressor는 음량을 자동으로 되올려 평소 소리까지 바뀐다.) WaveShaper는 ±1 밖의 입력을 잘라 버리므로 LIM배 줄여 넣고 곡선에서 되돌린다
  limiter() {
    const LIM = 6, K = .8, n = 6001, cv = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * LIM, a = Math.abs(x); cv[i] = a <= K ? x : Math.sign(x) * (K + (1 - K) * Math.tanh((a - K) / (1 - K))); }
    const g = this.ctx.createGain(), w = this.ctx.createWaveShaper(); g.gain.value = 1 / LIM; w.curve = cv; g.connect(w); w.connect(this.ctx.destination); return g;
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  // at: 몇 초 뒤에 시작할지, atk: 커지는 시간(초. 없으면 바로 최대에서 줄어든다)
  noise(dur, freq, q, gain, type = 'bandpass', freqEnd, at = 0, atk = 0) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + at;
    const s = c.createBufferSource(); s.buffer = this.nbuf; s.playbackRate.value = rnd(.8, 1.2);
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    s.connect(f); f.connect(this.env(t, dur, gain, atk)); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  },
  tone(f0, f1, dur, gain, type = 'sine', at = 0, atk = 0) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + at;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    o.connect(this.env(t, dur, gain, atk)); o.start(t); o.stop(t + dur + .05);
  },
  env(t, dur, gain, atk) {
    const g = this.ctx.createGain(), G = g.gain;
    if (atk > 0) { G.setValueAtTime(.0008, t); G.exponentialRampToValueAtTime(gain, t + atk); } else G.setValueAtTime(gain, t);
    G.exponentialRampToValueAtTime(.0008, t + dur); g.connect(this.master); return g;
  },
  // 같은 소리가 너무 촘촘히 겹치지 않게: 지난번에서 gap초가 안 지났으면 false
  gate(k, gap) { if (!this.ctx) return false; const t = this.ctx.currentTime, L = this.last || (this.last = {}); if (t - (L[k] ?? -9) < gap) return false; L[k] = t; return true; },
  // 맞는 소리. p: 세기(0~1), k: 무기·부위(SND, fighter.js sndK), c: 1 카운터·휘청이는 상대, 2 맨손에 가까운 MMA 글러브
  hit(p, k = 0, c = 0) {
    const v = .55 + .45 * p;
    if (k <= 1) { // 글러브: 짧고 묵직한 가죽 소리. 몸통은 더 낮고 둔하다
      const b = k === 1; this.tone(b ? 105 : 150 + p * 25, b ? 42 : 58, b ? .15 : .1 + p * .05, (b ? .55 : .42) * v);
      this.noise(.05 + p * .04, b ? 800 : 1500, .7, .75 * v, 'lowpass'); this.noise(.03, b ? 950 : 1900, 1.1, (b ? .35 : .75) * v);
      if (c & 2) this.noise(.025, 3600, 1.2, .6 * v);
    } else if (k === 2 || k === 3) { // 다리·몸통에 맞은 돌려차기: 정강이가 살을 때리는 '짝' + 울림
      const b = k === 3; this.tone(b ? 120 : 95, b ? 36 : 45, b ? .24 : .15, (b ? .7 : .45) * v);
      this.noise(.018, 3800, .8, .45 * v, 'highpass'); this.noise(b ? .11 : .075, b ? 1300 : 2300, .9, (b ? 1.3 : 1.1) * v, 'bandpass', b ? 550 : 1200);
    } else if (k === 4) { // 밀어 차기·뒤차기·오블리크: 발바닥이 누르는 둔한 소리
      this.tone(90, 34, .22, .65 * v); this.noise(.13, 620, .8, 1.1 * v, 'lowpass'); this.noise(.05, 480, 1.4, .8 * v);
    } else if (k === 5) { // 무릎·팔꿈치: 뼈가 닿는 짧고 딱딱한 소리
      this.tone(135, 40, .16, .65 * v); this.noise(.035, 1050, 2.4, 1.6 * v); this.noise(.09, 600, .7, .6 * v, 'lowpass');
    } else { // 머리에 맞은 킥: 날카로운 '빡' 뒤에 낮게 떨어진다
      this.noise(.016, 3200, .7, .7 * v, 'highpass'); this.noise(.07, 2600, 1.1, 1.25 * v, 'bandpass', 900); this.tone(170, 30, .34, .75 * v);
    }
    if (c & 1) { this.noise(.03, 2900, 1, .9 * v); this.tone(82, 24, .42, .5 * v, 'sine', .012); }
  },
  // 가드에 막힌 소리. k가 2 이상이면 킥: 팔에 부딪히는 '턱' 소리가 크다
  block(p = .3, k = 0) {
    if (k >= 2) { this.noise(.055, 1250, 1.3, .7 + .4 * p); this.tone(160, 70, .1, .28 + .2 * p); this.noise(.015, 3500, .7, .12, 'highpass'); }
    else { this.noise(.05, 850, 1.6, .5); this.tone(230, 130, .05, .2, 'triangle'); }
  },
  // 로킥 체크: 정강이끼리 부딪히는 '딱'
  check() { this.noise(.02, 1900, 5, .8); this.tone(760, 420, .045, .3, 'triangle'); this.tone(130, 60, .09, .4); },
  whoosh(p) { this.noise(.12 + p * .06, 600, 1.2, .05 + p * .05, 'bandpass', 2400); },
  thud() { this.tone(70, 30, .35, .6); this.noise(.25, 400, .7, .3, 'lowpass'); },
  // 로프에 튕길 때: 팽팽한 줄이 낮게 울리고 삐걱인다. v: 부딪힌 속도(m/s)
  rope(v = 1) { if (!this.gate('rope', .3)) return; const g = clamp(v / 2.5, .25, 1); this.tone(98, 72, .4, .24 * g, 'triangle'); this.tone(196, 145, .28, .16 * g, 'triangle', .015); this.noise(.16, 480, 3, .6 * g, 'bandpass', 900); },
  // 다운 카운트: 셀수록 높아지고 8부터는 두 번 울린다
  count(n) { const f = 380 * Math.pow(2, Math.min(n, 10) / 12); this.tone(f, f * .97, .16, .16, 'triangle'); if (n >= 8) this.tone(f * 1.5, f * 1.46, .16, .12, 'triangle', .09); },
  // 라운드 10초 전: 나무 막대를 맞부딪치는 '딱' 세 번(같은 간격)
  clap() { for (let i = 0; i < 3; i++) { const t = i * .2; this.noise(.02, 2300, 3, 1.3, 'bandpass', 0, t); this.tone(1250, 1050, .05, .32, 'triangle', t); this.tone(640, 560, .06, .22, 'triangle', t); } },
  // 휘청이거나 머리가 많이 상했을 때 내 화면에서만 나는 심장 박동(쿵-쿵). 휴대폰 스피커는 60Hz를 거의 못 내므로 두 배 높은 음을 섞는다
  heart(v) { for (let i = 0; i < 2; i++) { const g = v * (i ? .7 : 1), t = i * .17; this.tone(66, 44, .13, .5 * g, 'sine', t, .012); this.tone(140, 92, .09, .22 * g, 'sine', t, .012); } },
  // 다시보기에서 맞는 순간의 낮고 긴 '둥'. 그 기기에서만 난다
  slam() { this.tone(105, 30, .9, .8, 'sine'); this.tone(190, 48, .35, .35, 'triangle'); this.noise(.3, 900, .8, .8, 'lowpass', 200); },
  // 가드 브레이크: 묵직한 '쾅'에 팔이 벌어지는 파열음. 퍼펙트 슬립·패리: 짧고 맑은 '칭'. 그 뒤에 맞힌 카운터: 두 음이 올라가는 보너스음
  gbrk() { this.tone(88, 28, .5, .85, 'sine'); this.tone(210, 70, .16, .4, 'triangle'); this.noise(.2, 520, .8, .9, 'lowpass', 160); this.noise(.05, 1700, 1.2, .7); },
  perf(k = 0) { this.tone(k ? 1480 : 1180, k ? 1460 : 1240, .3, .2, 'sine'); this.tone(k ? 2220 : 1770, k ? 2200 : 1860, .22, .1, 'sine', .02); this.noise(k ? .03 : .16, k ? 3200 : 1500, 1.4, k ? .5 : .22, 'bandpass', k ? 0 : 3200); },
  pctr() { this.tone(660, 660, .1, .24, 'triangle'); this.tone(990, 990, .22, .24, 'triangle', .08); this.tone(110, 45, .3, .5, 'sine'); },
  bell() { [880, 1320, 1760].forEach((f, i) => this.tone(f, f * .99, 1.4 - i * .3, .18 / (i + 1), 'sine')); },
  crowd(v, dur = 2) { this.noise(dur, 520, .5, .26 * v, 'bandpass', 640, 0, .22); this.noise(dur * .8, 1150, .8, .12 * v, 'bandpass', 900, .06, .3); },
  // 큰 타격에 관중이 '오!' 하고 짧게 터진다(hitFx에서 부른다: 온라인 참가자도 자기 화면에서 낸다)
  ooh(v) { if (!this.gate('ooh', .9)) return; this.noise(.75, 430, 1.6, .5 * v, 'bandpass', 330, .05, .12); this.noise(.6, 850, 2, .26 * v, 'bandpass', 640, .05, .12); },
  click() { this.tone(900, 700, .04, .08, 'square'); }
};
