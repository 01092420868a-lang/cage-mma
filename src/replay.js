'use strict';
// ---------- KO 다시보기: 최근 5초의 관절 좌표를 적어 두었다가 마지막 한 방을 옆에서 느리게 다시 보여 준다 ----------
// 경기 계산은 뒤에서 그대로 흐르고(온라인에서도 서로 기다리지 않는다) 화면에 그리는 자세만 바꾼다.
// 시각은 g.time(히트스톱·느린 화면이 반영된 경기 시간)으로 적어, 원래 화면이 느려졌던 구간도 다시보기에서는 고른 빠르기로 나온다
const REP_K = NJ * 3 + 3, REP_A = .85, REP_B = 1.7; // 한 선수의 숫자 개수, 맞기 전·후로 보여 줄 길이(초)
const _rv1 = new V3(), _rv2 = new V3(), _rv3 = new V3();
const Rep = {
  fr: [], hits: [], clip: null, pend: null, on: false, done: false, skip: false,
  reset() { if (this.on) this.end(); this.fr = []; this.hits = []; this.clip = this.pend = null; this.done = false; },
  rec(g) {
    if (g.cfg.mode === 'attract' || !g.F[0].hup || !g.F[1].hup) return;
    const t = g.time, L = this.fr.length ? this.fr[this.fr.length - 1].t : -1; if (t - L < 1 / 75) return;
    const d = new Float32Array(REP_K * 2); let o = 0;
    for (const f of g.F) { for (let j = 0; j < NJ; j++) { d[o++] = f.J[j].x; d[o++] = f.J[j].y; d[o++] = f.J[j].z; } d[o++] = f.hup.x; d[o++] = f.hup.y; d[o++] = f.hup.z; }
    this.fr.push({ t, d }); while (this.fr[0].t < t - 5) this.fr.shift();
    while (this.hits.length && this.hits[0].t < t - 5) this.hits.shift();
    const p = this.pend; if (p && t > p.t + REP_B + .1) this.cut();
  },
  hit(g, f, ji, pw, bl) { this.hits.push({ t: g.time, i: f.idx, ji, pw, bl }); },
  // 다운·KO가 난 순간. 카운트 끝에 끝난 경기는 쓰러뜨린 그 타격을 보여 준다
  mark(g, vic) { Net.rec('rm', vic.idx); this.pend = { t: g.time, v: vic.idx }; },
  cut() {
    const p = this.pend, a = p.t - REP_A - .1, b = p.t + REP_B + .1; this.pend = null;
    const fr = this.fr.filter(x => x.t >= a && x.t <= b); if (fr.length < 30 || fr[0].t > p.t - .3) return;
    this.clip = { t: p.t, v: p.v, fr, hits: this.hits.filter(x => x.t >= a && x.t <= b) };
  },
  can(g) { const m = g.netMode === 'guest' ? Net.snap && Net.snap.res && Net.snap.res.m : g.result && g.result.method; return !!this.clip && /KO/.test(m || ''); },
  // 시각 t의 두 선수 자세. 0.22배속에서는 기록 한 칸이 4~5프레임이라 직선으로 이으면 칸마다 속도가 꺾인다: 캣멀-롬으로 잇는다
  pose(t) {
    const F = this.clip.fr, n = F.length; let i = this.k || 0; if (i >= n - 1 || F[i].t > t) i = 0; while (i < n - 2 && F[i + 1].t <= t) i++; this.k = i;
    const a = F[i], b = F[i + 1], h = b.t - a.t, u = clamp((t - a.t) / h, 0, 1), z = F[Math.max(0, i - 1)], c = F[Math.min(n - 1, i + 2)], u2 = u * u, u3 = u2 * u;
    const ma = h / Math.max(1e-4, b.t - z.t), mb = h / Math.max(1e-4, c.t - a.t), P = this.P || (this.P = [0, 1].map(() => ({ J: Array.from({ length: NJ }, () => new V3()), up: new V3() }))); let o = 0;
    const v = () => { const A = a.d[o], B = b.d[o], r = (2 * u3 - 3 * u2 + 1) * A + (u3 - 2 * u2 + u) * (B - z.d[o]) * ma + (3 * u2 - 2 * u3) * B + (u3 - u2) * (c.d[o] - A) * mb; o++; return r; };
    for (const p of P) { for (const j of p.J) j.set(v(), v(), v()); p.up.set(v(), v(), v()).normalize(); }
    return P;
  },
  // s: 맞은 순간을 0으로 한 시각. 다가올 때 0.6배, 맞는 앞뒤 0.22배, 쓰러질 때 0.6배
  speed(s) { return s < 0 ? lerp(.6, .22, sstep(clamp((s + .3) / .18, 0, 1))) : lerp(.22, .6, sstep(clamp((s - .3) / .35, 0, 1))); },
  play(g, menu) {
    const c = this.clip; this.on = true; this.done = true; this.menu = !!menu; this.skip = false; this.rt = 0; this.k = 0; this.t = Math.max(c.fr[1].t, c.t - REP_A); this.t1 = Math.min(c.fr[c.fr.length - 1].t, c.t + REP_B); this.hi = 0; this.first = true; this.boom = false;
    if (menu) g.menu.hide(); for (const x of g.fx) { x.t = 1; x.s.visible = x.d.visible = false; } for (const f of g.F) f.mq.tw = Array.isArray(f.mq.tw) ? [] : {};
    // 두 선수를 잇는 선의 옆에서 본다. 두 쪽 가운데 로프에 덜 막히는(링 가운데에 가까운) 쪽을 고른다
    const P = this.pose(c.t), v = P[c.v].J[J.CHE], a = P[1 - c.v].J[J.CHE], w = Math.atan2(v.x - a.x, v.z - a.z), mx = (v.x + a.x) / 2, mz = (v.z + a.z) / 2;
    const R = s => Math.hypot(mx + Math.sin(w + s * PI / 2) * 2.4, mz + Math.cos(w + s * PI / 2) * 2.4); this.sd = R(1) < R(-1) ? 1 : -1; this.w = w + this.sd * PI / 2;
    if (!this.cam) this.cam = new THREE.PerspectiveCamera(38, 1, .04, 200); this.cam.layers.enableAll();
    document.body.classList.add('rep'); const el = $('rep'); el.onclick = () => { this.skip = true; };
  },
  end(g) {
    this.on = false; document.body.classList.remove('rep');
    if (!g) return; for (const x of g.fx) { x.t = 1; x.s.visible = x.d.visible = false; } for (const f of g.F) f.mq.tw = Array.isArray(f.mq.tw) ? [] : {}; for (const r of g.rigs) r.init = false;
    if (g.phase === 'over' && (this.menu || g.netMode !== 'guest')) g.menu.show('result'); // 온라인 참가자는 방장이 보낸 결과를 받아 연다(applySnap)
  },
  tick(g, rdt) {
    if (!this.on) {
      if (g.phase === 'fight' || g.phase === 'over' && g.phaseT < 3) this.rec(g);
      if (!this.done && g.phase === 'over' && g.phaseT > 2.2 && !g.menu.open && g.cfg.mode !== 'attract' && this.can(g)) this.play(g); else return;
    }
    this.rt += rdt; const c = this.clip, s = this.t - c.t;
    if (this.rt > .4 && g.menu.devices().some(p => [BTN.A, BTN.B, BTN.X, BTN.Y, BTN.START].some(b => p.pressed(b)))) this.skip = true;
    if (this.skip || g.phase !== 'over' || this.t >= this.t1) return this.end(g);
    const dt = rdt * this.speed(s), t = this.t = Math.min(this.t1, this.t + dt), P = this.pose(t);
    if (!this.boom && t >= c.t) { this.boom = true; SFX.slam(); g.oct.photo(14, .9); }
    while (this.hi < c.hits.length && c.hits[this.hi].t <= t) { const h = c.hits[this.hi++]; if (h.t > t - .1) (g.fx.find(x => x.t >= 1) || g.fx[0]).start(P[h.i].J[h.ji], P[1 - h.i].J[J.CHE], h.pw, h.bl); }
    for (const x of g.fx) if (x.t < 1) x.step(dt);
    g.F.forEach((f, i) => f.mq.update(P[i].J, P[i].up));
    // 카메라: 맞기 전에는 두 선수 사이를, 맞은 뒤에는 쓰러지는 선수를 본다. 전체에 걸쳐 25°쯤 천천히 돈다
    const v = P[c.v].J, a = P[1 - c.v].J, q = sstep(clamp((s + .1) / .8, 0, 1)), u = clamp((s + REP_A) / (REP_A + REP_B), 0, 1), tl = _rv1.lerpVectors(v[J.CHE], a[J.CHE], lerp(.45, .12, q)); tl.y = lerp(tl.y - .22, Math.max(.35, v[J.CHE].y - .1), q);
    const an = this.w + this.sd * lerp(-.2, .24, u), D = lerp(2.9, 2.75, q) + Math.max(0, Math.hypot(v[0].x - a[0].x, v[0].z - a[0].z) - 1.3) * .7 * (1 - q), tp = _rv2.set(tl.x + Math.sin(an) * D, lerp(1.3, 1.5, u), tl.z + Math.cos(an) * D);
    const x0 = tp.x, z0 = tp.z; arenaClamp(tp, .3); const cl = Math.hypot(tp.x - x0, tp.z - z0); tp.y += cl * .5;
    if (this.first) { (this.cp || (this.cp = new V3())).copy(tp); (this.cl || (this.cl = new V3())).copy(tl); } else { const k = kexp(7, rdt); this.cp.lerp(tp, k); this.cl.lerp(tl, k); }
  },
  render(g, W, H) {
    const cam = this.cam, asp = W / H; cam.fov = asp < 1.4 ? Math.min(90, 2 * Math.atan(Math.tan(38 * PI / 360) * 1.4 / asp) * 180 / PI) : 38; cam.aspect = asp; cam.updateProjectionMatrix();
    cam.position.copy(this.cp); cam.lookAt(this.cl); cam.updateMatrixWorld();
    if (this.first) { g.oct.snap(cam); this.first = false; } else g.oct.update(cam, g.rdt || 1 / 60);
    g.renderer.setViewport(0, 0, W, H); g.renderer.render(g.scene, cam);
  }
};
