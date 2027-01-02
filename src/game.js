'use strict';
// ---------- 경기 진행, 렌더링, HUD, 메뉴 ----------
const $ = id => document.getElementById(id);
const setTx = (e, t) => { if (e.textContent !== t) e.textContent = t; }; // 바뀔 때만 쓴다: 같은 글자를 매 프레임 다시 써도 화면 배치를 새로 계산한다
const setBar = (e, v) => { const t = `scaleX(${clamp(v, 0, 1).toFixed(3)})`; if (e._b !== t) { e._b = t; e.style.transform = t; } }; // 막대는 폭 대신 배율로 줄인다: 매 프레임 바뀌어도 배치를 다시 계산하지 않는다
const popEl = (e, c) => { e.classList.add(c); e.classList.toggle('alt'); }; // 글자 애니메이션을 처음부터 다시 튼다: 내용이 같은 두 키프레임을 번갈아 써서, 배치를 강제로 계산하지 않는다
const DIFF_N = { easy: '쉬움', normal: '보통', hard: '어려움' };
const CAM_N = { shoulder: '3인칭', fp: '1인칭', broadcast: '중계 시점', split: '분할 3인칭', splitfp: '분할 1인칭' };

const SEP_J = [[J.CHE, .17], [J.HEAD, .11], [J.SHL, .07], [J.SHR, .07], [J.PEL, .15]];
// 타격 효과: 맞은 자리의 짧고 부드러운 번쩍임과, 때린 방향으로 튀는 땀방울. 전에는 거의 불투명한 공이 반지름 0.4m 가까이 커져 맞은 얼굴을 다 가렸다
const _hs1 = new V3(), _hs2 = new V3(), HS_N = 18, HS_T = .5;
class HitSpark {
  constructor(sc) {
    if (!HitSpark.tex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); HitSpark.tex = new THREE.CanvasTexture(c); }
    this.t = 1; this.v = new Float32Array(HS_N * 3); this.a = new THREE.BufferAttribute(new Float32Array(HS_N * 3), 3);
    this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: HitSpark.tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', this.a);
    this.d = new THREE.Points(g, new THREE.PointsMaterial({ map: HitSpark.tex, color: 0xe6f0ff, size: .03, transparent: true, opacity: 0, depthWrite: false })); this.d.frustumCulled = false;
    this.s.visible = this.d.visible = false; sc.add(this.s, this.d);
  }
  start(p, from, pw, blocked) {
    this.t = 0; this.pw = pw; const w = from ? _hs1.subVectors(p, from).setY(0) : _hs1.set(0, 0, 1); if (w.lengthSq() < 1e-6) w.set(0, 0, 1); w.normalize();
    this.s.visible = true; this.s.position.copy(p).addScaledVector(w, -.12); this.s.material.color.set(blocked ? 0x9cc4ff : pw > 9 ? 0xffd2a0 : 0xffffff);
    const n = blocked ? 0 : Math.min(HS_N, Math.round(3 + pw * .9)), sd = _hs2.set(w.z, 0, -w.x), A = this.a.array, V = this.v, k = .8 + Math.min(1.4, pw * .07); this.n = n; this.d.visible = n > 0; this.d.geometry.setDrawRange(0, n);
    for (let i = 0; i < n; i++) { const a = Math.random() * 2 - 1, u = Math.random(), f = (.5 + 1.4 * Math.random()) * k;
      A[i * 3] = p.x + sd.x * a * .1; A[i * 3 + 1] = p.y + (u - .3) * .14; A[i * 3 + 2] = p.z + sd.z * a * .1;
      V[i * 3] = w.x * f + sd.x * a * 1.1 * k; V[i * 3 + 1] = (.2 + 1.3 * u) * k; V[i * 3 + 2] = w.z * f + sd.z * a * 1.1 * k; }
    this.a.needsUpdate = true;
  }
  step(dt) {
    this.t += dt / HS_T; const T = this.t * HS_T, f = Math.max(0, 1 - T / .1);
    this.s.material.opacity = .85 * f; this.s.scale.setScalar(.2 + Math.min(.16, this.pw * .008) + .08 * (1 - f)); if (!f) this.s.visible = false;
    if (this.n) { const A = this.a.array, V = this.v, q = Math.exp(-1.5 * dt); for (let i = 0; i < this.n * 3; i += 3) { V[i] *= q; V[i + 2] *= q; V[i + 1] -= 9.8 * dt; for (let c = 0; c < 3; c++) A[i + c] += V[i + c] * dt; if (A[i + 1] < .01) A[i + 1] = .01; } this.a.needsUpdate = true; this.d.material.opacity = .85 * Math.min(1, 2 * Math.max(0, 1 - this.t)); }
    if (this.t >= 1) this.s.visible = this.d.visible = false;
  }
}
// 퍼펙트 슬립·패리 효과. 슬립: 주먹이 지나간 방향으로 흐르는 옅은 바람 줄기, 패리: 손에서 사방으로 튀는 금빛 불꽃. 어느 시점에서든 보이게 가는 막대로 그린다
const PFX_N = 14, PFX_T = .34, _px = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pz = new V3(0, 0, 1), _pp = new V3(), _ps = new V3();
class PerfectFx {
  constructor(sc) { this.t = 1; this.L = [...Array(PFX_N)].map(() => ({ p: new V3(), v: new V3(), l: 0 })); this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), PFX_N); this.m.frustumCulled = false; this.m.visible = false; sc.add(this.m); }
  start(p, dir, k) {
    this.t = 0; this.k = k; this.m.visible = true; this.m.material.color.set(k ? 0xffc860 : 0x9fc6ff);
    for (const q of this.L) { const a = Math.random() * 2 * PI, r = k ? .04 : .12 + .16 * Math.random(); q.p.set(p.x + r * Math.cos(a) * dir.z, p.y + r * Math.sin(a), p.z - r * Math.cos(a) * dir.x);
      if (k) { q.v.set(Math.random() * 2 - 1, Math.random() * 1.6 - .5, Math.random() * 2 - 1).normalize().multiplyScalar(1.2 + 1.8 * Math.random()); q.l = .1 + .1 * Math.random(); } else { q.v.copy(dir).multiplyScalar(1.6 + 1.6 * Math.random()); q.l = .22 + .26 * Math.random(); q.p.addScaledVector(dir, -.35 * Math.random()); } }
    this.step(0);
  }
  step(dt) {
    this.t += dt / PFX_T; if (this.t >= 1) { this.m.visible = false; return; } const f = 1 - this.t, w = (this.k ? .011 : .008) * f; this.m.material.opacity = (this.k ? .95 : .6) * f;
    this.L.forEach((q, i) => { q.p.addScaledVector(q.v, dt); if (this.k) q.v.y -= 5 * dt; _pq.setFromUnitVectors(_pz, _pp.copy(q.v).normalize()); this.m.setMatrixAt(i, _px.compose(q.p, _pq, _ps.set(w, w, q.l * (this.k ? f : 1)))); }); this.m.instanceMatrix.needsUpdate = true;
  }
}
class Game {
  constructor() {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    $('view').appendChild(r.domElement);
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color(0x07080a); s.fog = new THREE.Fog(0x07080a, 12, 30);
    s.add(new THREE.HemisphereLight(0xe8ecff, 0x3a3128, .55));
    // 경기장 조명: 케이지 바로 위 조명틀에서 거의 수직으로 내리쬔다(그림자가 선수 발밑에 짧게 진다). 조금 비스듬히 둬서 얼굴 앞면에도 빛이 든다
    const dl = new THREE.DirectionalLight(0xfff4e8, 1.3); dl.position.set(1.6, 10, 3); dl.castShadow = true;
    dl.shadow.mapSize.set(2048, 2048); const sc = dl.shadow.camera; sc.left = sc.bottom = -6; sc.right = sc.top = 6; sc.near = 1; sc.far = 25;
    dl.shadow.bias = -.0005; dl.shadow.normalBias = .012; s.add(dl); // 법선 편차: 비스듬히 빛을 받는 옷 앞면에 제 그림자가 물결무늬로 찍혔다
    const fill = new THREE.DirectionalLight(0x9fb4ff, .3); fill.position.set(-5, 4, -3); s.add(fill);
    const rim = new THREE.DirectionalLight(0xffe2c4, .35); rim.position.set(2, 3, -6); s.add(rim); // 뒤에서 오는 테두리 빛: 어두운 객석 앞에서 선수 윤곽이 산다
    this.oct = new Octagon(s); // 옥타곤(매트·철망·기둥·조명·객석)
    this.F = [new Fighter(this, 0, { name: '레드', col: 0xd23a2e, css: '#e5483b' }), new Fighter(this, 1, { name: '블루', col: 0x2e6bd2, css: '#4a86ea' })];
    this.rigs = [new CamRig(62), new CamRig(62)];
    this.fx = []; for (let i = 0; i < 14; i++) this.fx.push(new HitSpark(s)); this.pfx = new PerfectFx(s);
    this.time = 0; this.dt = 1 / 60; this.shake = 0; this.hitstop = 0; this.slowmo = 0; this.hts = 1;
    this.gr = null; this.phase = 'none'; this.paused = false; this.rounds = []; this.round = 1;
    this.opts = { sport: 'mma', gst: 'base', diff: 'normal', subDiff: 'normal', rounds: 5, rtime: 300, tele: true, vibe: true };
    this.menu = new Menu(this);
    addEventListener('resize', () => r.setSize(innerWidth, innerHeight));
    this.startAttract();
    setTimeout(() => Phys.load(), 400); // Jolt(3MB)는 화면이 뜬 뒤에 받는다
  }
  // ---- 경기 ----
  // 연승 기록: 최고 기록은 브라우저에 저장한다(저장이 막힌 환경에서는 이번 접속 동안만 기억)
  // 연승 최고 기록은 종목마다 따로 둔다(MMA: 예전 키 그대로, 킥복싱: -kb). kb를 안 주면 지금 경기의 종목
  streakBest(kb = !!(this.cfg && this.cfg.kb)) { const k = 'cage-mma-streak-best' + (kb ? '-kb' : ''), B = this._skB || (this._skB = {}); if (B[k] == null) { try { B[k] = +(localStorage.getItem(k) || 0) | 0; } catch (e) { B[k] = 0; } } return B[k]; }
  streakSave(n) { if (n <= this.streakBest()) return; const k = 'cage-mma-streak-best' + (this.cfg.kb ? '-kb' : ''); this._skB[k] = n; try { localStorage.setItem(k, String(n)); } catch (e) {} }
  streakResult() { const r = this.result; if (!this.cfg.streak || !r || r.skDone) return; r.skDone = 1; if (r.w === this.F[0]) this.streakSave(this.cfg.streak); }
  streakEnd() { if (this.cfg.streak) this.streakSave(this.cfg.streak - 1); }
  // 경기장: MMA = 옥타곤, 킥복싱 = 사각 링(겉모습·선수 이동 벽·래그돌 벽을 함께 바꾼다)
  arenaKind(ring) { setArena(ring); this.oct.setKind(ring); Phys.setWalls(ring); }
  startAttract() { this.newMatch({ mode: 'attract', kb: this.opts.sport === 'kb', gst: 'base', ctrl: ['ai', 'ai'], diff: 'hard', rounds: 1, rtime: 90, tele: true }); this.menu.show('title'); }
  newMatch(cfg) {
    this.cfg = cfg; this.paused = false; Rep.reset(); this.arenaKind(cfg.kb); for (const f of this.F) f.mq.setMode(cfg.kb);
    const F = this.F;
    this.kbc = null; if ($('kbcnt')) $('kbcnt').classList.remove('on');
    F.forEach((f, i) => {
      f.resetMatch(); f.kbStay = false;
      if (cfg.ctrl[i] === 'ai') f.ai = new AI(f, cfg.streak ? stageAIP(cfg.streak) : cfg.diff); else { f.ai = null; f.pad = cfg.ctrl[i]; }
      // 서 있는 스탠스: 사람이 하는 선수는 메뉴에서 고른 것, 킥복싱 CPU는 스타일에 맞는 것, MMA CPU는 경기마다 네 가지 중 하나(온라인은 양쪽 기본: 서로 화면이 어긋나지 않게)
      f.gst = cfg.mode === 'online' ? null : cfg.gst != null ? (cfg.ctrl[i] !== 'ai' ? cfg.gst : cfg.kb ? f.ai.sty.gst : pick(GST_KEYS)) : null; if (f.gst === 'base') f.gst = null;
    });
    F[0].name = cfg.mode === 'attract' ? 'CPU 레드' : 'P1'; F[1].name = cfg.mode === 'cpu' ? 'CPU' : cfg.mode === '2p' ? 'P2' : 'CPU 블루';
    Roster.apply(this); this.oct.mop();
    this.camModes = cfg.mode === '2p' ? ['broadcast', 'split', 'splitfp'] : cfg.mode === 'cpu' || cfg.mode === 'online' ? ['shoulder', 'fp', 'broadcast'] : ['broadcast']; // 온라인 방장이 빠져 있어 옆에서 보는 중계 시점에 묶였고, 스틱(상대 쪽이 앞)이 화면과 90° 어긋났다
    if (this.camOf !== cfg.mode || !this.camModes.includes(this.camMode)) this.camMode = this.camModes[0]; this.camOf = cfg.mode; // 재대결에서는 고른 시점을 그대로 둔다
    this.round = 1; this.rounds = []; this.result = null; this.ext = 0;
    $('hud').classList.toggle('on', cfg.mode !== 'attract'); document.body.classList.toggle('train', !!cfg.train); if (cfg.train) Train.start(this);
    this.startRound();
  }
  startRound() {
    this.endGrapple(); Corner.hide(); Roster.hideVs();
    // 킥복싱: 레드 코너(-x,-z)와 블루 코너(+x,+z)를 잇는 대각선에서 서로 마주 보고 시작한다(거리 3m, MMA와 같다)
    if (this.cfg.kb) { const c = 1.5 / Math.SQRT2; this.F[0].place(-c, -c, PI / 4); this.F[1].place(c, c, -3 * PI / 4); }
    else { this.F[0].place(0, -1.5, 0); this.F[1].place(0, 1.5, PI); }
    this.F.forEach(f => f.kdRound = 0);
    this.hitstop = 0; this.shake = 0; this.slowmo = 0; this.zmp = 0; // 지난 라운드 마지막 타격의 멈춤·흔들림이 새 라운드 첫 프레임까지 이어지지 않게
    this.timer = this.cfg.rtime; this.phase = 'intro'; this.phaseT = 0;
    this.rounds[this.round - 1] = { s: [0, 1].map(() => ({ score: 0, thr: 0, land: 0, ctrl: 0, kd: 0 })) };
    // 킥복싱 첫 라운드: 두 선수를 먼저 부르고(레드 코너 vs 블루 코너) 1.3초 뒤 라운드 글자. 그만큼 시작이 1.2초 늦다
    this.introLen = 1.5; this.introRd = false;
    if (this.cfg.train) { this.introLen = .5; this.flash('연습', .9); return; }
    if (this.foe && this.round === 1) { Roster.vs(this); this.introLen = 3.5; this.introRd = true; SFX.crowd(this.boss ? 1 : .6, this.boss ? 2.5 : 1.5); if (this.boss) this.photo(16, 1.6); }
    else if (this.cfg.kb && this.round === 1 && this.cfg.mode !== 'attract') { this.flash(`${this.F[0].name}  VS  ${this.F[1].name}`, 1.3); this.introLen = 2.7; this.introRd = true; SFX.crowd(.6, 1.5); }
    else { this.flash(`${this.round}라운드`, 1.4); SFX.bell(); }
  }
  rs(f) { return this.rounds[this.round - 1].s[f.idx]; }
  canAct() { return this.phase === 'fight' && !this.paused && !this.kbc; }
  endGrapple() {
    if (!this.gr) return; this.gr = null;
    for (const f of this.F) { f.gr = null; f.gs = null; f.cover = false; if (f.state === 'grapple') { f.state = 'stand'; f.pos.set(f.J[0].x, 0, f.J[0].z); f.vel.set(0, 0, 0); f.startJB(.5); f.initFeet(); f.sepT = .5; } } // 속도를 0으로: 그라운드 중 남은 속도로 첫 걸음 목표(몸+속도×0.2초)가 1m 밖에 잡혀 발이 17m/s로 날아갔다(라운드 종료)
  }
  startGrapple(top, bot, pos, A) {
    top.startJB(.45); bot.startJB(.5); top.carryLimbs(); bot.carryLimbs();
    this.gr = new Grapple(this, top, bot, pos, A);
  }
  // (x, z)에 엉덩이를 둔 선수가 yaw 쪽으로 누울 때 머리가 철망 안에 들어오는 가장 가까운 방향
  cageYaw(x, z, yaw) {
    let yw = yaw;
    for (let k = 0; k <= 26; k++) { const y = yaw + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * PI / 18, d = fwdV(y, _c1); let ok = true;
      for (const e of ARENA_N) { const n0 = x * e.nx + z * e.nz - ARENA_A, dn = d.x * e.nx + d.z * e.nz, dt = Math.abs(d.x * e.nz - d.z * e.nx); if (n0 + dn * 1.05 > -.12 || n0 + dn * .6 + dt * .35 > -.05) { ok = false; break; } } // 뒤는 가로로 벌어진 어깨·팔꿈치
      if (ok) { yw = y; break; } }
    return yw;
  }
  takedown(a, o, kind) {
    const v0 = new V3(a.vel.x, 0, a.vel.z);
    // 철망 앞에서는 넘어지는 쪽에 자리가 없어 머리가 철망 밖으로 0.4m 나갔다가 안으로 0.6m 끌려왔다.
    // 실제 선수처럼 모서리를 돌아 철망을 따라 옆으로 넘긴다: 머리가 닿을 곳(1.05m)이 철망 안인 가장 가까운 방향(10°씩)을 고른다
    const yw = this.cageYaw(o.pos.x, o.pos.z, a.yaw);
    const fw = fwdV(yw, _c1);
    const A = { x: o.pos.x + fw.x * .3, z: o.pos.z + fw.z * .3, yaw: yw + PI };
    const c = _c2.set(A.x, 0, A.z); arenaClamp(c, .7); A.x = c.x; A.z = c.z;
    const pos = kind === 'single' ? 'HALF' : (o.rockT > 0 || o.stam < 20 ? 'SIDE' : 'GUARD');
    a.stats.td++; this.rs(a).score += 6; this.event(a, '테이크다운!'); SFX.thud(); this.shake = .5;
    this.startGrapple(a, o, pos, A);
    // 당하는 쪽은 뒤로 넘어가고, 거는 쪽은 허리를 감은 채 앞으로 덮친다
    const d = fwdV(yw, new V3());
    const leg = a.sh ? a.sh.leg : undefined;
    o.startFall(.85, d, kind === 'single' ? 1.2 : 1.4, .3, 1, { o: a, att: false, kind, v0, leg }); a.startFall(.8, d, .7, .25, 0, { o, att: true, kind, v0, leg });
    a.lockT = Math.max(a.lockT, .6); o.lockT = Math.max(o.lockT, .7);
  }
  clinch(a, o) {
    const A = { x: (a.pos.x + o.pos.x) / 2, z: (a.pos.z + o.pos.z) / 2, yaw: a.yaw };
    this.event(a, '클린치'); this.startGrapple(a, o, 'CLINCH', A);
  }
  pounce(a, o) {
    const A = { x: o.rag.p[0].x, z: o.rag.p[0].z, yaw: this.cageYaw(o.rag.p[0].x, o.rag.p[0].z, a.yaw) + PI };
    const c = _c2.set(A.x, 0, A.z); arenaClamp(c, .7); A.x = c.x; A.z = c.z; // 1m로 안쪽에 묶으면 철망 앞에서 쓰러진 상대가 가운데로 끌려온다
    this.rs(a).score += 3; this.event(a, '파운딩 추격!');
    o.state = 'grapple';
    this.startGrapple(a, o, chance(.35) ? 'MOUNT' : 'SIDE', A);
    if (o.jb) o.jb.pol = 1; o.pSnap = true; // 래그돌 다리에서 섞을 때는 엉덩이 둘레로 돌린다(fighter.js 자세 섞기)
    o.lockT = .8;
  }
  separate(gr, name) {
    const A = gr.A, cl = gr.pos === 'CLINCH';
    // 백에서는 위 선수가 아래 선수 등 뒤(A 뒤쪽)에 있다: 다른 포지션처럼 위 선수를 A 앞쪽에 세우면 일어서는 0.5초 동안
    //   아래 선수 몸을 뚫고 지나갔다(골반 사이 0.11m, 몸통 겹침 0.3m). 백은 위 선수를 뒤로, 아래 선수를 앞으로 세운다
    const bk = gr.pos === 'BACK', tp = fl(A.x, A.z, A.yaw, 0, 0, cl ? -.6 : bk ? -.45 : .8), bp = fl(A.x, A.z, A.yaw, 0, 0, cl ? .6 : bk ? .85 : -.5);
    const T = gr.top, B = gr.bot; this.gr = null;
    for (const [f, p] of [[T, tp], [B, bp]]) {
      f.gr = null; f.state = 'stand'; f.gs = null; f.cover = false; f.startJB(cl ? .3 : f === B ? .7 : .6); /* 전에는 둘 다 0.5초: 누운 선수가 손을 짚고 일어서기엔 너무 빨라 팔다리가 튀었다(시간은 추정) */
      // 누워 있던 아래 선수를 선 자세로 곧장 섞으면 발이 엉덩이 바로 밑을 지나며 다 접힌 다리의 무릎이 0.4m 뒤집혔다(사이드·마운트에서 일어날 때 14m/s).
      // 다운에서 일어설 때처럼 웅크린 자세를 거쳐 섞는다
      if (!cl && f === B) f.jb.rise = true;
      // 클린치가 풀릴 때 자리를 0.6m씩 순간 옮기면 섞는 0.5초 동안 네 발이 한꺼번에 0.33m 미끄러졌다: 제자리에서 서로 밀어내 걸음으로 물러나게 하고,
      // 자세 차이가 작으니 섞기도 0.3초로 줄인다(디딘 발 미끄러짐 합계 7.96 → 2.11m, 10번)
      if (cl) { f.pos.set(f.J[0].x, 0, f.J[0].z); _c2.subVectors(p, f.pos).setY(0); const l = _c2.length(); f.vel.copy(_c2).multiplyScalar(l > 1e-4 ? Math.min(3.2, l * 9) / l : 0); }
      else { f.pos.copy(p); f.vel.set(0, 0, 0); }
      arenaClamp(f.pos, .4); f.lockT = cl ? .35 : .5;
    }
    for (const f of [T, B]) { f.yaw = Math.atan2(f.opp.pos.x - f.pos.x, f.opp.pos.z - f.pos.z); f.initFeet(); f.buildStand(); f.pose.copy(f.tp); f.pv.zero(); }
    this.event(gr.top, name);
  }
  // 킥복싱 다운 카운트: 시계를 멈추고 심판이 센다(게임 속도로 KCNT초에 하나). 일어날 수 있으면 8까지 세고(스탠딩 에이트 카운트) 다시 싸운다.
  // 머리 체력이 바닥이면 일어나지 못하고 10에서 KO. 세는 동안 둘 다 움직이지 못하고, 때린 쪽은 떨어져 기다린다
  kbCount(f, att) {
    f.kbStay = f.hp.head <= 12 || f.stun > 60;
    this.kbc = { f, att, t: 0, n: 0, rise: 0 }; this.bkS = 0;
  }
  kbLine() {
    const c = this.kbc; if (!c) return; const f = c.f, n = c.n;
    const need = f.kbStay ? 10 : 8, dots = '●'.repeat(n) + '○'.repeat(Math.max(0, need - n));
    const st = f.kbStay ? (f.ai ? '일어나지 못한다' : `버튼 연타로 일어나라! ${'■'.repeat(Math.round(c.rise * 10))}${'□'.repeat(10 - Math.round(c.rise * 10))}`) : '8까지 세고 다시 싸운다';
    this.kbHud(`${dots}|${f.name} 다운 ${f.kdRound}/3 · ${st}${f.kdRound === 2 ? ' · 한 번 더 다운되면 TKO' : ''}`);
  }
  // 다운 카운트 안내 줄(큰 숫자 아래): 누가 몇 번째 다운인지, 카운트가 어디까지 왔는지. 빈 글자면 숨긴다. 온라인 손님도 같은 줄을 본다
  kbHud(text) {
    Net.rec('kh', text);
    const el = $('kbcnt'); if (!el) return;
    el.classList.toggle('on', !!text); if (!text) return;
    const [dots, line] = text.split('|'); el.textContent = ''; const b = document.createElement('b'); b.textContent = dots; el.append(b, '\n' + (line || ''));
  }
  kbTick(dt) {
    const c = this.kbc; c.t += dt;
    const n = Math.floor(c.t / KCNT) + 1;
    if (n !== c.n && n <= 10) {
      c.n = n; this.flash(String(n), .45); SFX.count(n);
      this.kbLine();
    }
    // 못 일어나는 다운이라도 사람이 조종하면 버튼(A·B·X·Y) 연타로 10 전에 일어날 수 있다. 다운이 쌓일수록 더 많이 쳐야 하고, 손을 놓으면 조금씩 줄어든다
    if (c.f.kbStay && !c.f.ai) {
      const p = c.f.pad; let hit = 0; for (const k of ['A', 'B', 'X', 'Y']) if (p.pressed(BTN[k])) hit++;
      const r0 = c.rise; c.rise = clamp(c.rise + hit / (8 + 3 * c.f.kdRound) - dt * .1, 0, 1);
      if (c.rise >= 1) { c.f.kbStay = false; c.f.stun = Math.min(c.f.stun, 40); c.f.hp.head = Math.max(c.f.hp.head, 14); this.event(c.f, '일어난다!'); this.kbLine(); }
      else if (Math.floor(c.rise * 10) !== Math.floor(r0 * 10)) this.kbLine();
    }
    const a = c.att, f = c.f; // 때린 쪽은 쓰러진 선수에게서 2m쯤 떨어진다
    { const d = Math.hypot(a.pos.x - f.pos.x, a.pos.z - f.pos.z); if (a.state === 'stand') this.backOff(a, f.pos.x, f.pos.z, 1.4 * clamp((2.1 - d) / .4, 0, 1)); }
    if (f.kbStay) { if (c.t >= 10 * KCNT + .3) { this.kbc = null; f.kbStay = false; this.kbHud(''); this.finish(a, 'KO', '10 카운트'); } return; }
    if (c.t >= 8 * KCNT + .3 && f.state === 'stand') { this.kbc = null; this.kbHud(''); this.flash('파이트!', .8); f.lockT = Math.max(f.lockT, .3);
      f.stun *= .3; f.rockT = Math.min(f.rockT, .5); f.hp.head = Math.min(100, f.hp.head + 5); // 8카운트를 받는 동안 정신을 조금 차린다: 인파이터가 붙어 싸우게 되자 일어나자마자 또 쓰러지는 3넉다운이 늘었다
    }
  }
  onKnockdown(f, att, why) {
    Rep.mark(this, f);
    this.flash('넉다운!', 1.2); this.shake = 1; this.hitstop = .12; SFX.crowd(.8, 2); this.oct.cheer(.8, 2); this.photo(12, 1.2);
  }
  // 경기가 끝난 뒤 이긴 선수: 쓰러진 상대 몸에서 물러나고(발이 몸을 밟은 채 가드 자세로 굳어 있었다), 1.5초 뒤 두 팔을 들어 올린다(wnK, fighter.js 가드 자리).
  //   물러나는 방향은 상대 골반의 반대쪽, 링 가장자리에서는 가운데 쪽을 섞는다. 쓰러진 관절 중 가장 가까운 것까지 1m쯤 떨어지면 멈춘다
  // 쓰러진 상대(ox, oz)에게서 속도 v로 물러난다. 로프에 가까우면 로프로 향하는 몫을 빼고 로프를 따라 옆으로 빠진다(곧장 물러나면 로프에 막혀 멈추고, 링 가운데로 당기면 상대 쪽으로 걸어 들어간다)
  backOff(a, ox, oz, v) {
    if (v <= .02) return;
    let x = a.pos.x - ox, z = a.pos.z - oz; const d = Math.hypot(x, z) || 1; x /= d; z /= d; const ax = x, az = z;
    const cut = () => { for (const e of ARENA_N) { const w = clamp((.9 - (ARENA_A - .4 - a.pos.x * e.nx - a.pos.z * e.nz)) / .6, 0, 1), o = x * e.nx + z * e.nz; if (w > 0 && o > 0) { x -= e.nx * o * w; z -= e.nz * o * w; } } };
    cut(); const q = clamp((.8 - Math.hypot(x, z)) / .4, 0, 1);
    if (q > 0) { if (!this.bkS) this.bkS = az * -a.pos.x - ax * -a.pos.z >= 0 ? 1 : -1; x += az * this.bkS * q; z -= ax * this.bkS * q; cut(); } // 옆으로 도는 쪽은 한 번 정하면 그대로 간다
    const L = Math.hypot(x, z); if (L > .05) a.bkV = [x / L * v, z / L * v];
  }
  // 공이 울리거나 판정을 기다릴 때: 두 선수가 2.3m까지 떨어진다
  apart() {
    const [a, b] = this.F, d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), v = 1.2 * clamp((2.3 - d) / .5, 0, 1) * clamp((this.phaseT - .3) / .3, 0, 1);
    for (const f of this.F) if (f.state === 'idle' && !f.jb) this.backOff(f, f.opp.pos.x, f.opp.pos.z, v);
  }
  // 라운드 사이(7초, 화면이나 버튼을 누르면 바로 다음 라운드): 0.8초 뒤 돌아서서 자기 코너로 걸어가고(레드 -, 블루 +), 닿으면 링 가운데를 보고 돌아선다. 전에는 6초 동안 마주 보고 서 있었다
  corners() {
    if (this.round >= this.cfg.rounds || this.cfg.mode === 'attract' || this.phaseT < .8) return false;
    for (const f of this.F) {
      if (f.state !== 'idle' || f.jb) continue;
      if (!f.gsr) { f.gsr = 1; if (f.gsb) { f.gsF = gstBlend(null, f.gsb, 1); f.gsT = 0; } }
      const s = f.idx ? 1 : -1, r = ARENA_A - (this.cfg.kb ? .65 : .85), o = f.opp; let dx = (this.cfg.kb ? s * r : 0) - f.pos.x, dz = s * r - f.pos.z;
      const d = Math.hypot(dx, dz); dx /= d || 1; dz /= d || 1;
      if (f.cnA || d < .25) { f.cnA = 1; f.cnY = Math.atan2(-f.pos.x, -f.pos.z); continue; }
      // 상대가 길을 막고 있으면 옆으로 비켜 지나간다
      const ox = o.pos.x - f.pos.x, oz = o.pos.z - f.pos.z, ah = ox * dx + oz * dz, sd = ox * dz - oz * dx, w = ah > 0 && ah < 2.2 ? clamp((1.2 - Math.abs(sd)) / .5, 0, 1) : 0;
      if (w > 0) { const k = (sd > 0 ? -.9 : .9) * w, x = dx + dz * k, z = dz - dx * k, l = Math.hypot(x, z) || 1; dx = x / l; dz = z / l; }
      f.cnY = Math.atan2(dx, dz); const v = clamp(d / Math.max(.5, 4.7 - this.phaseT), 1.35, 1.8) * clamp(d / .5, .25, 1) * sstep(clamp((1.3 - Math.abs(wrapA(f.cnY - f.yaw))) / .9, 0, 1)); // 거의 돌아선 뒤에 걷기 시작한다. 코너가 멀면 조금 빨리 걷는다
      f.bkV = [Math.sin(f.yaw) * v, Math.cos(f.yaw) * v];
    }
    return true;
  }
  winTick() {
    const w = this.result && this.result.w; if (!w || w.state !== 'idle' || w.jb) return;
    const l = w.opp, t = this.phaseT;
    if (l.state === 'idle') this.apart();
    if (l.state === 'ko' && t > .3) {
      let dm = 9; for (const q of l.J) dm = Math.min(dm, Math.hypot(w.pos.x - q.x, w.pos.z - q.z));
      this.backOff(w, l.J[J.PEL].x, l.J[J.PEL].z, 1.3 * clamp((1.05 - dm) / .35, 0, 1) * clamp((t - .3) / .25, 0, 1));
    }
    if (l.state === 'idle' && t > 1) l.lsK = Math.min(1, (l.lsK || 0) + this.dt / 1.4); // 판정에서 진 선수는 고개를 떨군다
    if (t <= 1.5 || Rep.on) return; // KO 다시 보기가 도는 동안에는 세리머니를 멈춰 둔다. 전에는 두 팔을 드는 장면이 다시 보기에 가려 지나갔다
    // 이긴 선수: 두 팔을 들었다가(3.4초) 내리고, 좌우로 천천히 돌아서며 한 팔씩 들어 관중에게 답한다. 전에는 두 팔을 든 채 결과 화면 내내 굳어 있었다
    w.wnK = Math.min(1, (w.wnK || 0) + this.dt / 1.1); const q = w.wnS = (w.wnS || 0) + this.dt, A = w.wnA || (w.wnA = [0, 0]), c = q - 5.6, n = Math.floor(c / 7), up = c > 0 && c - n * 7 < 3.2 ? n & 1 : -1;
    for (let i = 0; i < 2; i++) A[i] = clamp(A[i] + (q < 3.4 || up === i ? 1 : -1) * this.dt / 1.1, 0, 1);
    if (q > 3.4) { if (w.wnB == null) w.wnB = w.yaw; w.wnY = w.wnB + (Math.floor((q - 3.4) / 7) & 1 ? -.7 : .7); }
  }
  finish(w, method, detail, ftxt) {
    if (this.phase === 'over') return;
    if (this.cfg.train) { if (!(Train.rs > 0)) { Train.rs = 1.5; this.flash(ftxt || '탭아웃!', 1.2); } return; }
    const l = w.opp;
    if (/KO/.test(method) && detail !== '10 카운트') Rep.mark(this, l);
    if (this.kbc || ($('kbcnt') && $('kbcnt').classList.contains('on'))) { this.kbc = null; this.kbHud(''); }
    this.phase = 'over'; this.phaseT = 0; this.bkS = 0;
    this.result = { w, method, detail, round: this.round, time: this.cfg.rtime - this.timer };
    const wasGr = !!this.gr;
    if (this.gr) { this.gr = null; for (const f of this.F) { f.gr = null; f.gs = null; } }
    if (/^(shoot|stuffed|sprawl|reach)$/.test(w.state)) w.sbT = .35; // 숙인 자세에서 바로 서면 어깨가 프레임당 0.26m 솟았다: 스프롤이 끝날 때처럼 0.35초 부드럽게 선다
    w.state = 'idle'; w.dropStrike();
    if (wasGr || w.state === 'grapple') { w.pos.set(w.J[0].x, 0, w.J[0].z); if (method === 'SUB') w.startJB(1.25, null, .4); else w.startJB(.7); w.initFeet(); } // 서브미션은 탭을 받고 0.5초쯤 기술을 붙잡았다가 풀고 일어난다
    if (method === 'SUB') l.state = 'tapped';
    if (method === 'KO') this.slowmo = 1.4;
    const txt = ftxt || { KO: 'KO!', TKO: 'TKO!', SUB: '탭아웃!', DEC: '판정' }[method] || method;
    this.flash(txt, 2.5); SFX.crowd(1, 3); this.oct.cheer(1, 4); this.photo(method === 'DEC' ? 10 : 20, 2); setTimeout(() => SFX.bell(), 250);
  }
  endRound() {
    this.phase = 'roundEnd'; this.phaseT = 0; this.bkS = 0; SFX.bell();
    this.flash(`${this.round}라운드 종료`, 2);
    this.endGrapple();
    for (const f of this.F) { if (f.state === 'down') f.getUp(); f.dropStrike(); if (/^(shoot|stuffed|sprawl|reach)$/.test(f.state)) f.sbT = .35; if (f.state !== 'ko' && f.state !== 'tapped') f.state = 'idle'; }
  }
  nextRound() {
    this.round++;
    for (const f of this.F) {
      for (const z of ['head', 'body', 'legs']) f.hp[z] = Math.min(f.cap[z], f.hp[z] + 25); // 라운드 사이 1분 휴식
      f.stamMax = Math.max(STAM_MAX * .6, f.stamMax - 6); f.stam = f.stamMax;
    }
    this.startRound();
  }
  // UFC 방식: 부심 3명이 라운드마다 10점 필수제로 채점. 부심마다 보는 눈이 조금씩 다르다
  decide() {
    // 킥복싱 연장전(K-1식): 연장 라운드만 따로 채점하고, 10-10 없이 부심마다 반드시 한쪽을 고른다(머스트 디시전)
    const must = !!this.ext, RS = must ? this.rounds.slice(-1) : this.rounds;
    const cards = [0, 1, 2].map(() => {
      const t = [0, 0];
      for (const r of RS) {
        // 킥복싱(K-1식): 다운을 더 많이 뺏은 쪽이 그 라운드를 갖고, 다운 차이 하나마다 1점 더 깎는다(다운 1번 = 10-8, 2번 = 10-7)
        //   전에는 다운도 점수 +15로만 셌기에 다운을 뺏고도 10-9가 나오거나 라운드를 내주기도 했다
        const kdD = this.cfg.kb ? (r.s[0].kd || 0) - (r.s[1].kd || 0) : 0;
        if (kdD) { const w = kdD > 0 ? 0 : 1; t[w] += 10; t[1 - w] += Math.max(7, 9 - Math.abs(kdD)); continue; }
        const a = r.s[0].score, b = r.s[1].score, d = a - b + rnd(-1, 1) * (4 + .06 * (a + b));
        if (Math.abs(d) < .15 && !must) { t[0] += 10; t[1] += 10; continue; } // 실제 10-10 채점은 1% 미만
        const w = d > 0 ? 0 : 1, big = Math.abs(d) > 60 + .9 * Math.min(a, b) + .35 * Math.max(a, b); // 10-8은 일방적인 라운드에만. 문턱이 낮으면 10-8 한 번에 합계가 같아져 무승부가 실제(약 1%)보다 잦다
        t[w] += 10; t[1 - w] += big ? 8 : 9;
      }
      return t;
    });
    this.cards = cards;
    const v = [0, 0]; for (const t of cards) if (t[0] !== t[1]) v[t[0] > t[1] ? 0 : 1]++;
    const txt = cards.map(t => `${t[0]}-${t[1]}`).join(', ');
    // 킥복싱은 3라운드 판정이 무승부면 3분 연장 1라운드를 더 한다. 다운을 주고받은 라운드(10-8)가 엇갈려 CPU 경기 4판에 1판꼴로 비겼다
    if ((v[0] === v[1] || Math.max(...v) < 2) && this.cfg.kb && !this.ext && this.netMode !== 'guest') {
      this.ext = 1; this.cfg.rounds++; this.toast(`판정 무승부 (${txt}) · 연장전`); this.nextRound(); this.flash('연장전', 2.5); return;
    }
    if (v[0] === v[1] || Math.max(...v) < 2) {
      const n = v[0] + v[1], kind = n === 0 ? '만장일치 무승부' : n === 1 ? '다수결 무승부' : '스플릿 무승부';
      this.phase = 'over'; this.phaseT = 0; this.result = { w: null, method: 'DRAW', detail: `${kind} · ${txt}`, round: this.round, time: this.cfg.rtime }; this.flash('무승부', 2.5); SFX.bell(); return;
    }
    const w = v[0] > v[1] ? 0 : 1, kind = v[w] === 3 ? '만장일치' : v[1 - w] === 1 ? '스플릿' : '다수결';
    const own = cards.map(t => `${t[w]}-${t[1 - w]}`).join(', ');
    this.finish(this.F[w], 'DEC', `${must ? '연장 ' : ''}${kind} · ${own}`);
  }
  // ---- 이펙트 ----
  hitFx(f, ji, pw, blocked) {
    Net.rec('fx', f.idx, ji, pw, blocked ? 1 : 0); Rep.hit(this, f, ji, pw, blocked); if (!blocked && pw > 4) this.oct.drip(f.J[J.PEL], f.opp && f.opp.J[J.PEL], pw);
    const s = this.fx.find(x => x.t >= 1) || this.fx[0];
    s.start(f.J[ji], f.opp ? f.opp.J[J.CHE] : null, pw, blocked);
    // 맞는 순간 화면이 더 세게 멈추고 흔들린다(박진감). 막힌 타격도 짧게 멈춰 손맛을 준다
    if (blocked) { this.hitstop = Math.max(this.hitstop, .03); this.shake = Math.max(this.shake, .08); }
    if (!blocked) { this.hitstop = Math.max(this.hitstop, clamp(pw / 150, .035, .1)); this.shake = Math.max(this.shake, clamp(pw / 13, .15, 1)); if (pw > 9) { const v = clamp((pw - 9) / 12, .15, .5); this.oct.cheer(v, .8); this.oct.photo(Math.round(2 + v * 8), .5); SFX.ooh(v * 2); } } // 큰 타격엔 관중이 들썩인다
  }
  // 퍼펙트 슬립(k 0)·패리(k 1). 한 기기에서 할 때만 0.08초 느려진다. 온라인에서 시간을 늦추면 두 화면이 어긋나므로 효과와 소리만 보낸다
  perfect(f, att, k) {
    f.pfT = 1; f.counterT = Math.max(f.counterT, .6); this.event(f, k ? '퍼펙트 패리!' : '퍼펙트 슬립!'); SFX.perf(k); this.pfFx(f.idx, k);
    if (!this.netMode && this.F.some(x => !x.ai)) this.pslow = .08; f.pad.rumble(.1, .7, 80);
  }
  pfFx(i, k) { Net.rec('pf', i, k); const f = this.F[i], o = this.F[1 - i], d = _hs1.subVectors(f.pos, o.pos).setY(0).normalize().clone(); this.pfx.start(k ? f.J[J.HAL].clone().lerp(f.J[J.HAR], .5).addScaledVector(d, -.1) : f.J[J.HEAD], d, k); }
  // 카운터·휘청임에서 카메라가 살짝 당겨 들어갔다 돌아온다(camera.js zin). v: 세기 0~1
  punchIn(v) { Net.rec('pz', v); this.zmp = Math.max(this.zmp || 0, v); }
  // 관중석 카메라 플래시(다운·KO). 온라인 참가자 화면에서도 터지게 보낸다
  photo(n, dur) { Net.rec('ph', n, dur); this.oct.photo(n, dur); }
  // 연속 유효타·카운터 배지: 친 선수 쪽 이벤트 글자 아래. big: 금색으로 크게
  badge(f, text, big) {
    Net.rec('cb', f.idx, text, big ? 1 : 0);
    const el = $('cb' + f.idx); el.textContent = text; el.classList.toggle('l2', !!big); popEl(el, 'show');
  }
  // 깨끗이 맞힌 타격이 1.3초 안에 이어지면 센다. 맞은 쪽이 세던 것은 끊긴다
  combo(att, vic, ctr) {
    const c = att.cmb || (att.cmb = { n: 0, t: -9 }); c.n = this.time - c.t < 1.3 ? c.n + 1 : 1; c.t = this.time; if (vic.cmb) vic.cmb.n = 0;
    if (ctr || c.n > 1) this.badge(att, (ctr ? '카운터!' : '') + (c.n > 1 ? (ctr ? ' · ' : '') + c.n + ' HIT' + (c.n > 2 && !ctr ? ' · 콤보!' : '') : ''), ctr || c.n > 2);
  }
  // 위기 화면: 내 선수가 휘청이거나 머리 체력이 25% 아래면 화면 가장자리가 붉게 어두워지고 심장 소리가 난다. 이 기기에서 조작하는 선수에게만 보인다
  danger(dt) {
    const sp = this.camMode === 'split' || this.camMode === 'splitfp', me = this.F.filter(f => !f.ai && !f.remote), one = me.length === 1;
    if (this.noPl == null) this.noPl = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
    const on = this.phase === 'fight' && !this.paused && this.cfg.mode !== 'attract'; let top = 0;
    for (const f of this.F) {
      const el = $('vg' + f.idx), h = f.hp.head, w = on && me.includes(f) && (one || sp) ? Math.max(f.rockT > 0 ? .85 : 0, h < 25 ? lerp(.55, .3, clamp(h / 25, 0, 1)) : 0) : 0;
      f.vgA = (f.vgA || 0) + (w - (f.vgA || 0)) * kexp(w > (f.vgA || 0) ? 9 : 3, dt); top = Math.max(top, w);
      const b = ((this.hbT || 0) % .9) / .9, o = f.vgA < .01 ? 0 : f.vgA * (this.noPl ? .9 : .82 + .18 * Math.exp(-b * 5)), s = o.toFixed(3);
      if (el._o !== s) { el._o = s; el.style.opacity = s; }
      const cl = sp && !one ? f.idx ? '0 0 0 50%' : '0 50% 0 0' : '0'; if (el._c !== cl) { el._c = cl; el.style.inset = cl; }
    }
    if (top > 0) { const p = this.hbT || 0; this.hbT = p + dt; if (p === 0 || Math.floor(this.hbT / .9) > Math.floor(p / .9)) SFX.heart(.35 + .5 * top); } else this.hbT = 0;
  }
  event(f, text, small) {
    Net.rec('ev', f.idx, text, small ? 1 : 0);
    const el = $('ev' + f.idx); el.textContent = text; el.style.color = f.css; el.classList.toggle('sm', !!small);
    popEl(el, 'show');
  }
  flash(text, dur) {
    if (this.cfg && this.cfg.mode === 'attract') return; // 메뉴 뒤 데모 경기의 큰 글자가 메뉴 글자를 가리지 않게
    Net.rec('fl', text, dur || 1.5);
    const el = $('flash'); el.textContent = text; el.classList.toggle('lo', text === '파이트!'); popEl(el, 'show');
    el.style.animationDuration = (dur || 1.5) + 's';
  }
  // ---- 프레임 ----
  frame(rdt) {
    this.menu.update();
    if (this.netMode && !this.menu.open) this.netDev();
    if (this.netMode === 'guest') return this.guestFrame(rdt);
    const humans = this.F.filter(f => !f.ai);
    if (!this.menu.open && !Rep.on) {
      for (const f of humans) {
        if (f.pad.pressed(BTN.START)) { this.menu.show('pause'); break; }
        if (this.cfg.train && f.pad.pressed(BTN.DD)) Train.next(this);
        if (f.pad.pressed(BTN.BACK)) { const i = this.camModes.indexOf(this.camMode); this.camMode = this.camModes[(i + 1) % this.camModes.length]; this.toast('시점: ' + CAM_N[this.camMode]); }
      }
    }
    this.paused = this.menu.open && this.cfg.mode !== 'attract' && this.cfg.mode !== 'online';
    let dt = rdt;
    // 맞는 순간의 멈춤: 시간이 0.15배까지 느려졌다가 마지막 0.08초 동안 서서히 돌아온다.
    //   전에는 0.1배로 멈췄다가 한 프레임에 되돌아와, 헤드킥 발이 두 프레임 얼었다가 툭 튀고 미들킥은 0.13초 동안 두 선수가 굳었다
    // KO 느린 화면도 마지막 0.4초에 서서히 풀린다. 느려질 때도 0.05초쯤에 걸쳐 들어간다(전에는 한 프레임에 0.15배가 돼, 빠르게 휘두르던 발·손이 그 자리에 턱 섰다)
    let ts = 1;
    if (this.hitstop > 0) { ts = lerp(.15, 1, sstep(clamp(1 - this.hitstop / .08, 0, 1))); this.hitstop -= rdt; }
    if (this.slowmo > 0) { ts *= lerp(.3, 1, sstep(clamp(1 - this.slowmo / .4, 0, 1))); this.slowmo -= rdt; }
    if (this.pslow > 0) { ts = Math.min(ts, .3); this.pslow -= rdt; }
    this.hts = Math.max(ts, this.hts - rdt * 18); dt *= this.hts;
    this.dt = dt;
    if (!this.paused) this.step(dt);
    if (this.netMode === 'host') { const k = Net.inp && Net.inp.kt; if (k !== this.kin) { this.kin = k; Roster.dress(this, Roster.kit, k); } Net.sendSnap(this, rdt); }
    Rep.tick(this, rdt); this.render(rdt);
    this.hud(); this.danger(rdt);
  }
  // 프레임이 밀려 길어지면(21ms 넘게) 1/60초쯤으로 나눠 여러 번 계산한다. 한 번에 33ms를 건너뛰면 어깨가 빨라지는 중에 손이 뒤처졌다가 튀었고, 30fps 기기에서는 모든 동작이 거칠었다
  step(dt) {
    const n = clamp(Math.ceil(dt * 60 - .25), 1, 3);
    for (let i = 0; i < n; i++) {
      if (i) for (const f of this.F) if (!f.ai && f.pad) f.pad.latch(); // 누른 순간은 첫 번째 계산에서만 센다
      this.update(dt / n);
    }
  }
  // ---- 온라인 ----
  netStart(role) {
    const o = this.opts, F = this.F, dev = Net.dev || (Touch.on ? Touch.pad : Input.kb);
    this.menu.hide();
    if (role === 'host') {
      this.netMode = 'host'; this.me = 0;
      this.newMatch({ mode: 'online', kb: o.sport === 'kb', ctrl: [dev, Net.pad], diff: o.diff, rounds: o.rounds, rtime: o.rtime, tele: o.tele });
      F[1].remote = true; F[0].name = 'P1 (나)'; F[1].name = 'P2';
    } else {
      this.netMode = 'guest'; this.me = 1; this.gr = null;
      this.cfg = { mode: 'online', ctrl: [null, dev], rounds: 5, rtime: 300, tele: true };
      F.forEach(f => { f.resetMatch(); f.ai = null; f.tJ = null; });
      F[0].pad = new Pad('net', -1); F[0].remote = true; F[1].pad = dev; F[1].remote = false;
      F[0].name = 'P1'; F[1].name = 'P2 (나)'; Roster.clear(this);
      this.camModes = ['shoulder', 'fp', 'broadcast']; this.camMode = 'shoulder'; this.result = null; this.phase = 'none';
      $('hud').classList.add('on');
      const s = Net.snap; Net.lastEv = s && s.e && s.e.length ? s.e[s.e.length - 1][0] : 0;
    }
    this.toast('온라인 대전 시작');
  }
  // 온라인에서는 지금 실제로 만지는 기기로 조작한다. 초대 링크로 바로 들어오거나 키보드를 붙인 태블릿이면 키보드로 정해져 터치판이 안 떴다
  netDev() {
    const i = this.me || 0, f = this.F[i], cur = f.pad, act = p => p.b.some(v => v > .5) || Math.hypot(p.ax[0], p.ax[1]) > .5; let n = null;
    if (Touch.hit) { Touch.hit = false; if (cur !== Touch.pad) n = Touch.pad; }
    else if (!act(cur)) n = [...Input.connectedPads(), Input.kb].find(p => p !== cur && act(p));
    if (n) { f.pad = Net.dev = n; if (this.cfg.ctrl) this.cfg.ctrl[i] = n; }
  }
  netEnd() {
    const was = this.netMode; this.netMode = null; this.me = 0; this.F.forEach(f => f.remote = false);
    Net.leave();
    if (was) this.startAttract();
  }
  // 참가자: 시뮬레이션은 하지 않고 호스트가 보낸 상태를 그린다
  guestFrame(rdt) {
    const me = this.F[1];
    if (!this.menu.open && !Rep.on) {
      if (me.pad.pressed(BTN.START)) this.menu.show('pause');
      if (me.pad.pressed(BTN.BACK)) { const i = this.camModes.indexOf(this.camMode); this.camMode = this.camModes[(i + 1) % this.camModes.length]; this.toast('시점: ' + CAM_N[this.camMode]); }
    }
    if (!this.menu.open) Net.press(me);
    Net.sendInput(me.pad);
    this.applySnap(rdt);
    Rep.tick(this, rdt); this.render(rdt); this.hud(); this.danger(rdt);
  }
  applySnap(dt) {
    const s = Net.snap, F = this.F; this.dt = dt; this.time += dt;
    if (!s) return;
    const num = (v, a, b) => clamp(+v || 0, a, b);
    if (s.ph !== this.phase) { if (this.phase === 'over') Rep.reset(); Corner.hide(); this.phase = String(s.ph); this.phaseT = num(s.pt, 0, 99); if (this.phase !== 'over' && this.menu.open && this.menu.scr === 'result') this.menu.hide(); }
    else this.phaseT += dt;
    this.timer = num(s.tm, 0, 600); this.round = num(s.rd, 1, 9) | 0; this.cfg.rounds = num(s.n, 1, 9) | 0; this.ext = s.ex ? 1 : 0; this.cfg.tele = !!s.tele;
    if (Array.isArray(s.kt) && this.kt && (s.kt[0] !== this.kt[0] || s.kt[1] !== this.kt[1]) && KIT[s.kt[0]] && KIT[s.kt[1]]) Roster.dress(this, s.kt[0], s.kt[1]);
    if (!!s.kb !== !!this.cfg.kb) { this.cfg.kb = !!s.kb; this.arenaKind(this.cfg.kb); for (const f of this.F) f.mq.setMode(this.cfg.kb); } // 방장이 고른 종목(경기장·규칙)을 따른다
    const k = 1 - Math.exp(-dt * 22);
    (s.F || []).slice(0, 2).forEach((d, i) => {
      const f = F[i]; if (!d || !Array.isArray(d.J) || d.J.length !== NJ * 3) return;
      const first = !f.tJ; f.tJ = d.J;
      _netO.ok = -1;
      if (!first && Net.interp(i, _netO)) { _netO.ok = i; for (let j = 0; j < NJ; j++) f.J[j].set(_netO.J[j * 3], _netO.J[j * 3 + 1], _netO.J[j * 3 + 2]); }
      else for (let j = 0; j < NJ; j++) {
        const x = num(d.J[j * 3], -2e4, 2e4) / 1000, y = num(d.J[j * 3 + 1], -2e4, 2e4) / 1000, z = num(d.J[j * 3 + 2], -2e4, 2e4) / 1000;
        if (first) f.J[j].set(x, y, z); else f.J[j].lerp(_g1.set(x, y, z), k);
      }
      ['head', 'body', 'legs'].forEach((z, n) => { f.hp[z] = num(d.hp && d.hp[n], -50, 100); f.cap[z] = num(d.cap && d.cap[n], 0, 100); });
      f.stam = num(d.st, 0, STAM_MAX); f.stamMax = num(d.sm, 0, STAM_MAX); f.state = String(d.s || 'stand'); f.rockT = d.rk ? 1 : 0; f.gbG = num(d.gb, 0, 100) / 100;
      f.yaw = num(d.y, -10, 10); if (!first && _netO.p && _netO.ok === i) f.pos.set(_netO.p[0], 0, _netO.p[1]); else if (Array.isArray(d.p)) f.pos.set(num(d.p[0], -2e4, 2e4) / 1000, 0, num(d.p[1], -2e4, 2e4) / 1000);
      if (Array.isArray(d.ij) && d.ij.length === 11) d.ij.forEach((v, n) => { if (n < 5) f.inj.br[n] = num(v, 0, 100); else f.inj.jt[n - 5] = num(v, 0, 100); });
      { const u = Array.isArray(d.u) && d.u.length === 3 ? _g1.set(num(d.u[0], -100, 100), num(d.u[1], -100, 100), num(d.u[2], -100, 100)) : null; f.headUp(dt, u && u.lengthSq() > 100 ? u.normalize() : null); }
      if (i === 1 && _netO.ok === 1) { Net.lead(f, d, dt); Net.dodge(f, d, dt); Net.windup(f, d, dt); }
      if (!Rep.on) f.mq.update(f.J, f.hup); f.mq.setDamage(f.hp.head); f.mq.setInjury(f.inj);
    });
    const g = s.g;
    if (g && POS_NAME[g.p]) {
      const top = F[g.t ? 1 : 0], bot = top.opp, P = i => F[i ? 1 : 0];
      this.gr = { pos: g.p, top, bot, A: { x: num(g.A && g.A[0], -2e4, 2e4) / 1000, z: num(g.A && g.A[1], -2e4, 2e4) / 1000, yaw: 0 },
        tr: g.tr && RSDIR[g.tr.d] ? { who: P(g.tr.w), dir: g.tr.d, def: { n: String(g.tr.n) }, t: num(g.tr.t, 0, 9) } : null,
        subE: g.se ? { atk: P(g.se.a), d: { n: String(g.se.n) } } : null,
        sub: g.sb ? { kind: g.sb.k === 'tr' ? 'tr' : 'sub', atk: P(g.sb.a), def: P(g.sb.a).opp, d: { n: String(g.sb.n) }, x: num(g.sb.x, -1, 1), prog: Math.max(0, num(g.sb.x, -1, 1)), esc: Math.max(0, -num(g.sb.x, -1, 1)), caught: num(g.sb.x, -1, 1) > 0, na: num(g.sb.na, 0, 1e6) | 0, nd: num(g.sb.nd, 0, 1e6) | 0,
          pa: num(g.sb.pa, 0, 1), pd: num(g.sb.pd, 0, 1), wa: num(g.sb.wa, 0, 1), wd: num(g.sb.wd, 0, 1), ov: !!g.sb.ov, t: num(g.sb.t, 0, 999) } : null };
    } else this.gr = null;
    // 소리·글자·타격 이펙트 재생
    // 동작은 조금 이전 시각으로 보간해 그리므로(Net.interp), 소리·이펙트도 보낸 시각이 그 시각에 닿을 때 낸다. 안 그러면 주먹이 닿기 전에 소리가 났다
    const eq = Net.evH || (Net.evH = []);
    for (const e of Array.isArray(s.e) ? s.e : []) { if (!Array.isArray(e) || !(e[0] > Net.lastEv)) continue; Net.lastEv = e[0]; eq.push([typeof s.ht === 'number' ? s.ht / 1000 : 0, e]); }
    if (eq.length > 40) eq.splice(0, eq.length - 40);
    const rt = Net.rt();
    while (eq.length && (eq[0][0] <= rt || eq[0][0] > rt + 2)) {
      const e = eq.shift()[1];
      const [, t, a, b, c, d] = e;
      if (t === 'fl') this.flash(String(a), num(b, .3, 5));
      else if (t === 'ts') this.toast(String(a));
      else if (t === 'pz') this.punchIn(num(a, 0, 1));
      else if (t === 'kh') this.kbHud(String(a || '').slice(0, 80));
      else if (t === 'rc') { const d = String(a).split(',').map(v => num(v, 0, 999) | 0); if (d.length === 9) Corner.show(this, d); }
      else if (t === 'rm') Rep.mark(this, F[a ? 1 : 0]);
      else if (t === 'ph') this.photo(num(a, 0, 24) | 0, num(b, 0, 5));
      else if (t === 'pf') this.pfFx(a ? 1 : 0, b ? 1 : 0);
      else if (t === 'cb') this.badge(F[a ? 1 : 0], String(b).slice(0, 40), !!c);
      else if (t === 'ev') this.event(F[a ? 1 : 0], String(b), !!c);
      else if (t === 'fx') this.hitFx(F[a ? 1 : 0], num(b, 0, NJ - 1) | 0, num(c, 0, 60), !!d);
      else if (t === 'sfx' && SFX_NET.includes(a) && SFX[a]) SFX[a](...e.slice(3).map(v => num(v, -10, 10)));
    }
    this.hitstop = 0;
    this.shake = Math.max(0, this.shake - dt * 3); this.zmp = Math.max(0, (this.zmp || 0) - dt * 4);
    if (!Rep.on) for (const x of this.fx) if (x.t < 1) x.step(dt); if (this.pfx.t < 1) this.pfx.step(dt);
    if (this.phase === 'over' && s.res && this.phaseT > 4 && !this.menu.open && !this.resShown && !Rep.on) {
      const r = s.res; this.result = { w: r.w === 0 || r.w === 1 ? F[r.w] : null, method: String(r.m), detail: String(r.d || ''), round: num(r.r, 1, 9) | 0, time: num(r.t, 0, 600) };
      if (Array.isArray(s.stt)) s.stt.slice(0, 2).forEach((st, i) => { for (const key in F[i].stats) F[i].stats[key] = num(st && st[key], 0, 9999) | 0; });
      this.resShown = true; this.menu.show('result');
    }
    if (this.phase !== 'over') this.resShown = false;
  }
  update(dt) {
    this.dt = dt; this.time += dt; this.phaseT += dt;
    const F = this.F; if (this.phase === 'over') this.winTick();
    if (this.phase === 'intro' && this.introRd && this.phaseT > (this.foe ? 2.1 : 1.3)) { this.introRd = false; Roster.hideVs(); this.flash(`${this.round}라운드`, 1.4); SFX.bell(); }
    if (this.phase === 'intro' && this.phaseT > (this.introLen || 1.5)) { this.phase = 'fight'; if (!this.cfg.train) this.flash('파이트!', 1); }
    else if (this.phase === 'fight' && this.kbc) this.kbTick(dt);
    else if (this.phase === 'fight' && this.cfg.train) Train.tick(this, dt);
    else if (this.phase === 'fight') { const t0 = this.timer; this.timer -= dt; if (t0 > 10 && this.timer <= 10 && this.cfg.rtime > 20 && this.cfg.mode !== 'attract') SFX.clap(); if (this.timer <= 0) { this.timer = 0; this.endRound(); } }
    else if (this.phase === 'roundEnd') { Corner.tick(this); this.corners() || this.apart(); }
    if (this.phase === 'roundEnd' && this.phaseT > (this.round < this.cfg.rounds && this.cfg.mode !== 'attract' ? 7 : 3)) { if (this.round < this.cfg.rounds) this.nextRound(); else this.decide(); }
    if (this.phase === 'over' && this.phaseT > 4 && !this.menu.open && !Rep.on) {
      if (this.cfg.mode === 'attract') this.newMatch(this.cfg); else this.menu.show('result');
    }
    for (const f of F) if (f.ai) f.ai.update(dt);
    if (this.gr) this.gr.update(dt);
    for (const f of F) if (f.state !== 'grapple') f.update(dt);
    // 몸 충돌
    const a = F[0], b = F[1];
    if (!this.gr && a.state !== 'down' && b.state !== 'down' && a.state !== 'ko' && b.state !== 'ko') this.bodySep(a, b, dt);
    else a.ctW = b.ctW = 0;
    for (const f of F) f.finalize(dt);
    this.checkHits();
    this.shake = Math.max(0, this.shake - dt * 3); this.zmp = Math.max(0, (this.zmp || 0) - dt * 4);
    if (!Rep.on) for (const s of this.fx) if (s.t < 1) s.step(dt); if (this.pfx.t < 1) this.pfx.step(dt);
  }
  // 서서 붙었을 때: 발 사이 최소 거리만 보면 앞으로 숙인 가슴·머리가 서로 파고든다.
  // 지난 프레임 상체 관절(가슴·머리·어깨)의 수평 겹침만큼 몇 프레임에 걸쳐 부드럽게 떼어 놓고, 파고드는 속도는 깎는다.
  bodySep(a, b, dt) {
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz);
    a.ctW = b.ctW = 0;
    if (d < 1e-4 || d > 1.4) return;
    const ux = dx / d, uz = dz / d;
    let pen = -1;
    // 태클·스프롤처럼 몸이 원래 맞닿는 동작은 발 사이 거리만 본다
    if (a.state === 'stand' && b.state === 'stand') for (const [i, ri] of SEP_J) for (const [j, rj] of SEP_J) {
      const A = a.J[i], B = b.J[j], rs = ri + rj, dy = A.y - B.y;
      if (Math.abs(dy) >= rs) continue;
      const rr = Math.sqrt(rs * rs - dy * dy), h = Math.hypot(B.x - A.x, B.z - A.z);
      // 상대 쪽으로 넘어간 경우(뒤집힘)도 겹침으로 친다
      const pj = (B.x - A.x) * ux + (B.z - A.z) * uz, e = pj < 0 ? rr + h : rr - h;
      if (e > pen) pen = e;
    }
    // 닿기 직전부터 걸어 들어가는 의지를 꺾는다(fighter가 목표 속도에서 상대 쪽 성분을 뺀다)
    // 둘 다 서 있을 때는 발 사이 0.7m까지만 붙는다. 0.58m(클린치 거리)까지 붙으면 가슴 사이가 0.46m라 두 선수의 가드(팔꿈치가 가슴 앞 0.25~0.3m)가
    // 들어갈 자리가 없어 팔뚝이 X자로 서로를 뚫었다. 가장 짧은 타격(니킥 0.9m)보다 가깝다. 밀어내기는 부드럽게(초속 1.5m까지) 건다
    const ss = a.state === 'stand' && b.state === 'stand', SM = ss ? .7 : .58;
    // 돌려차기 다리가 올라올 때(준비 30~70%)부터 반쯤 거둘 때까지(회수 65%)는 걸린 다리 때문에 1.05m 안으로 못 들어온다. 닿는 순간부터 막으면 이미 0.8m까지 들어와 골반끼리 0.45m였다. 전에는 맞으면서 그대로 걸어 들어와, 거두는 다리가 상대 몸을 지나갔다
    //   한 발로 선 차는 선수는 그대로 두고 상대만 초속 1.5m까지 물러난다. 둘 다 차는 중이면 밀지 않는다
    const kv = f => { const q = f.strike; return ss && q && q.d.limb === 'f' && q.d.path === 'kick' ? q.ph === 0 ? sstep(clamp((q.t / q.st - .3) / .4, 0, 1)) : q.ph === 1 ? 1 : 1 - sstep(clamp((q.r - .4) / .25, 0, 1)) : 0; }, ka = kv(a), kb = kv(b), kw = Math.max(ka, kb), KM = SM + .35 * kw;
    if (kw > 0 && d < KM && !(a.strike && b.strike && a.strike.d.limb === 'f' && b.strike.d.limb === 'f')) {
      const o = ka > 0 ? b : a, g = ka > 0 ? 1 : -1, m = Math.min((KM - d) * kexp(20, dt), 1.5 * kw * dt); o.pos.x += ux * m * g; o.pos.z += uz * m * g; arenaClamp(o.pos, .35);
      const v = -(o.vel.x * ux + o.vel.z * uz) * g; if (v > 0) { const k = kexp(12, dt) * kw; o.vel.x += ux * v * k * g; o.vel.z += uz * v * k * g; }
    }
    const cw = Math.max(clamp((pen + .06) / .06, 0, 1), clamp((KM + .18 - d) / .16, 0, 1)); a.ctW = b.ctW = cw;
    // 그라운드에서 일어선 직후에는 서로 밀어내며 0.78m까지 벌어진다(0.5초, 초속 1.3m까지). 전에는 0.58m(클린치 거리)에 붙은 채
    // 가슴이 0.4m까지 겹쳐 서 있었다. 0.95m까지 벌리면 다시 붙어 싸우는 일이 줄어 판정승이 34% → 56%로 늘었다(CPU전 32경기)
    let sp = 0; if (a.sepT > 0 || b.sepT > 0) { a.sepT = Math.max(0, (a.sepT || 0) - dt); b.sepT = Math.max(0, (b.sepT || 0) - dt); sp = Math.min(Math.max(0, .78 - d), 1.3 * dt); }
    const hard = Math.max(0, .58 - d), s = Math.max(hard, sp, Math.min(Math.max(pen, 0) * kexp(30, dt), 1.5 * dt), ss ? Math.min(Math.max(0, SM - d) * kexp(20, dt), 1.5 * dt) : 0);
    if (s <= 0) return;
    a.pos.x -= ux * s / 2; a.pos.z -= uz * s / 2; b.pos.x += ux * s / 2; b.pos.z += uz * s / 2;
    arenaClamp(a.pos, .35); arenaClamp(b.pos, .35);
    if (pen > .01 || hard > 0) { // 걸어 들어가는 속도는 벽에 막힌 듯 줄인다(발이 제자리에서 헛걸음하지 않게)
      const k = kexp(12, dt), va = a.vel.x * ux + a.vel.z * uz, vb = -(b.vel.x * ux + b.vel.z * uz);
      if (va > 0) { a.vel.x -= ux * va * k; a.vel.z -= uz * va * k; }
      if (vb > 0) { b.vel.x += ux * vb * k; b.vel.z += uz * vb * k; }
    }
  }
  checkHits() {
    for (const a of this.F) {
      const st = a.strike; if (!st || st.hit || a.state !== 'stand') continue;
      // 이미 상대 글러브에 닿아 멈춘 주먹은 판정 구간을 기다리지 않는다: 소리와 반응이 닿은 뒤 2~3프레임 늦게 나왔다
      const o = a.opp, gt = st.gt && o.block && st.tgt === 'head' && st.t >= st.st * .5;
      // 퍼펙트 슬립: 머리를 노린 공격이 막 피한 머리 옆을 스치고 판정 구간이 끝났다
      if (st.t > st.st + st.ac) { if (!st.pfc) { st.pfc = 1; if ((st.md || 9) < PF.near && st.tgt === 'head' && o.state === 'stand' && !o.strike && o.slipT < PF.slip + st.ac && Math.hypot(o.lean.x, o.lean.y) > .3 && o.pfOk()) this.perfect(o, a, 0); } continue; }
      if (!(st.t >= st.st * (st.d.hwin || .75) || gt)) continue;
      if (!['stand', 'shoot', 'stuffed', 'reach', 'sprawl'].includes(o.state)) continue;
      const [p, q, r] = a.strikeSeg(); const p0 = p.clone();
      if (st.tgt === 'head') st.md = Math.min(st.md || 9, segDist(p0, q, o.J[J.HEAD], o.J[J.HEAD]));
      let best = null; const want = st.tgt === 'leg' || st.tgt === 'calf' || st.tgt === 'knee' ? 'legs' : st.tgt;
      const kn = st.d.path === 'knee', push = st.d.path === 'front' || st.d.path === 'back';
      for (const [zn, za, zb, zr] of o.zones()) {
        if (kn && zn === 'legs') continue; // 니킥이 허벅지에 먼저 걸려도 막힐 뿐 타격이 아니다: 몸통·머리만 본다
        // 팁킥·백 스핀 킥은 발이 허벅지 높이를 지나 올라간다: 스친 허벅지를 다리 명중으로 처리해 몸통 차기가 다리 데미지로 끝났다. 하이킥처럼 구간 마지막 프레임까지 몸통에 닿기를 기다린다
        if (push && zn === 'legs' && want !== 'legs' && st.t + this.dt <= st.st + st.ac) continue;
        const d = segDist(p0, q, za, zb);
        if (d < r + zr) { const pri = zn === want ? 0 : 1; if (!best || pri < best.pri) best = { zn, pri }; }
      }
      // 가드한 글러브에 주먹이 닿으면 거기서 막힌 것이다(얼굴까지 가지 않는다)
      if (!best && st.gt && o.block && want === 'head') best = { zn: 'head', pri: 0 };
      // 태클로 숙여 들어오는 상대는 머리가 앞장선다: 니가 몸통에 닿을 때 머리도 가까우면 머리로 친다
      // 하이킥은 발이 몸통 높이를 지나 올라간다: 판정 구간 첫머리에 몸통에 먼저 닿았다고 바로 몸통 타격으로 끝내지 않고, 구간 마지막 프레임까지 머리에 닿을 기회를 준다
      if (best && best.zn === 'body' && want === 'head' && st.d.limb === 'f' && !kn && st.t + this.dt <= st.st + st.ac) continue;
      // 손발을 짚고 엎드린(스프롤에 막힌) 상대 머리에 니킥은 반칙이다: 몸통만 맞힌다
      if (best && kn && best.zn === 'head' && o.state === 'stuffed') { best = null; for (const [zn, za, zb, zr] of o.zones()) if (zn === 'body' && segDist(p0, q, za, zb) < r + zr) best = { zn, pri: 0 }; }
      if (best && kn && best.zn === 'body' && o.state === 'shoot') { const [za, zb, zr] = o.zones()[0].slice(1); if (segDist(p0, q, za, zb) < r + zr + .16) best.zn = 'head'; }
      if (best) { st.hit = true; const h0 = o.hp[best.zn], r = o.takeHit(a, st, best.zn); if (this.cfg.train) Train.log(this, a, st, r, best.zn, h0 - o.hp[best.zn]); }
    }
  }
  render(rdt) {
    const W = innerWidth, H = innerHeight, r = this.renderer, F = this.F, m = this.camMode; if (this._vw !== W || this._vh !== H) { if (this._vw) r.setSize(W, H); this._vw = W; this._vh = H; } /* 휴대폰을 돌리거나 앱 안 화면이 커질 때 resize 이벤트가 늦거나 빠지면 그림이 눌려 보인다 */ this.oct.tick(rdt); this.oct.ropeTick(Math.min(rdt, .05), F); this.rdt = rdt;
    if (Rep.on) { $('split').style.display = 'none'; return Rep.render(this, W, H); }
    if (this._sm !== m) { this._sm = m; document.body.classList.toggle('splitsh', m === 'split'); } // 나눈 화면(어깨 시점)에서는 P1 안내판을 왼쪽 화면 오른쪽 끝으로 옮긴다(왼쪽 아래 자기 선수를 가렸다)
    if (m === 'split' || m === 'splitfp') {
      r.setScissorTest(true);
      for (let i = 0; i < 2; i++) {
        const rig = this.rigs[i]; rig.update(rdt, m === 'splitfp' ? 'fp' : 'shoulder', F[i], F[1 - i], this);
        rig.cam.aspect = (W / 2) / H; rig.cam.updateProjectionMatrix();
        r.setViewport(i * W / 2, 0, W / 2, H); r.setScissor(i * W / 2, 0, W / 2, H); this.oct.snap(rig.cam); r.render(this.scene, rig.cam);
      }
      r.setScissorTest(false);
    } else {
      const me = this.me || 0, rig = this.rigs[0]; rig.update(rdt, m, m === 'broadcast' ? null : F[me], F[1 - me], this);
      // 세로 화면(휴대폰)에서는 가로 시야가 좁아지지 않게 세로 화각을 넓힌다
      const asp = W / H; rig.f0 = rig.f0 || rig.cam.fov;
      // 어깨 시점으로 서서 싸울 때는 화각을 80도까지만 넓힌다(더 좁은 화면은 가로 시야 0.65가 들어오게). 100도까지 넓히면 선수가 화면 높이의 24%로 작았다. 그라운드와 KO 뒤에는 누운 몸이 가로로 길어 100도까지 넓힌다
      const ko = F.some(f => f.state === 'ko'), pw = m === 'shoulder' && asp < 1.4 && !this.gr && !ko ? 1 : 0; rig.pw = (rig.pw ?? pw) + (pw - (rig.pw ?? pw)) * kexp(ko ? 2.5 : 5, rdt);
      const vf = w => 2 * Math.atan(Math.tan(rig.f0 * Math.PI / 360) * w / asp) * 180 / Math.PI;
      rig.cam.fov = asp < 1.4 ? Math.min(lerp(100, Math.max(80, vf(.65)), rig.pw), vf(1.4)) : rig.f0;
      rig.cam.aspect = asp;
      // 타이틀 메뉴 뒤 데모 경기와 결과 화면: 가로 화면에서는 왼쪽 메뉴 판(45%)이 선수를 가렸다. 화면을 오른쪽으로 18% 밀어 선수를 판 옆에 둔다(0.4초에 걸쳐)
      //   어깨 시점은 내 선수가 가운데보다 왼쪽에 서서 30%를 민다. 세로 화면의 결과 표는 아래에 있어서 그림을 위로 올린다
      { const res = this.menu.open && this.menu.scr === 'result', want = (res || this.menu.open && this.cfg.mode === 'attract') && asp > 1.2 ? (res ? (m === 'shoulder' ? .3 + (rig.wn && rig.wn.ko ? .04 : -.06) * clamp(rig.wn ? rig.wn.t / 3.6 : 0, 0, 1) : .24) : .18) : 0;
        this.vu = (this.vu || 0) + ((res && asp < 1 ? (H < 700 ? .2 : .18) : 0) - (this.vu || 0)) * kexp(8, rdt);
        this.vo = (this.vo || 0) + (want - (this.vo || 0)) * kexp(8, rdt);
        const vy = (.05 + .06 * clamp((800 - H) / 130, 0, 1)) * rig.pw * clamp((1 - asp) / .3, 0, 1) + this.vu; /* 세로 화면에서는 발이 버튼에 닿지 않게 그림을 올린다. 버튼 크기는 그대로라 짧은 폰일수록 버튼이 화면 위쪽까지 오니 더 올린다 */ if (this.vo > .002 || vy > .002) rig.cam.setViewOffset(W, H, -W * this.vo, H * vy, W, H); else { this.vo = 0; if (rig.cam.view && rig.cam.view.enabled) rig.cam.clearViewOffset(); } }
      rig.cam.updateProjectionMatrix();
      this.oct.update(rig.cam, rdt); r.setViewport(0, 0, W, H); r.render(this.scene, rig.cam);
    }
    $('split').style.display = m === 'split' || m === 'splitfp' ? 'block' : 'none';
  }
  toast(t) { if (!/^시점/.test(t)) Net.rec('ts', t); const el = $('toast'); el.textContent = t; popEl(el, 'show'); }
  // ---- HUD ----
  hud() {
    if (!$('hud').classList.contains('on')) return;
    for (const f of this.F) {
      const el = $('pb' + f.idx);
      { const sn = f.ai && this.cfg.kb ? f.ai.sty.n : '', nm = el.querySelector('.nm'); setTx(nm, f.name); if (nm.dataset.sty !== sn) nm.dataset.sty = sn; } // 킥복싱 CPU의 스타일을 이름 옆에 작게 붙인다
      const z = el.querySelectorAll('.dm b');
      const cz = el.querySelectorAll('.dm s'); ['head', 'body', 'legs'].forEach((k, i) => setBar(cz[i], f.cap[k] / 100));
      setBar(z[0], f.hp.head / 100); setBar(z[1], f.hp.body / 100); setBar(z[2], f.hp.legs / 100);
      el.classList.toggle('leg', f.hp.legs < 35); setBar(el.querySelector('.st b'), f.stam / STAM_MAX);
      el.querySelector('.st i').style[f.idx ? 'right' : 'left'] = f.stamMax + '%';
      { const e = el.querySelector('.gd'), v = f.gbG || 0; e.classList.toggle('on', v > .08); e.classList.toggle('hi', v > .66); setBar(e.firstChild, v); }
      el.classList.toggle('rock', f.rockT > 0);
    }
    const t = Math.max(0, Math.ceil(this.timer));
    setTx($('tm'), this.cfg.train ? '연습' : `${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}`);
    setTx($('rnd'), this.cfg.train ? '' : this.ext && this.round === this.cfg.rounds ? '연장 라운드' : this.cfg.streak ? `${this.cfg.streak}단계` : `${this.round}R / ${this.cfg.rounds}`);
    const gr = this.gr;
    setTx($('posl'), gr ? `${POS_NAME[gr.pos]} · ${gr.top.name} ${gr.pos === 'CLINCH' ? '주도' : gr.pos === 'BACK' ? '백' : '탑'}` : '');
    let tele = '';
    if (gr && gr.tr && this.cfg.tele && gr.tr.t > .3) tele = `${esc(gr.tr.who.name)} ${esc(gr.tr.def.n)}  <b>${ARROW[gr.tr.dir]}</b>`;
    if (gr && gr.subE) tele = `${esc(gr.subE.atk.name)}: ${esc(gr.subE.d.n)}!  <small>LT로 차단</small>`;
    { const e = $('tele'); if (e._h !== tele) { e._h = tele; e.innerHTML = tele; } }
    this.drawSub();
    // 조작 힌트
    let tf = null;
    for (const f of this.F) {
      if (!f.ai && !f.remote && f.pad === Touch.pad) tf = f;
      const h = f.ai || f.remote || f.pad === Touch.pad ? '' : this.ctxHTML(f), el = $('ctx' + f.idx);
      if (el._h !== h) { el._h = h; el.innerHTML = h; }
    }
    // 터치로 하는 선수가 있으면 그 선수의 포지션 전용 버튼 구성을 띄운다
    const lay = tf ? this.touchLayout(tf) : null;
    Touch.show(!!lay && !this.menu.open && this.phase !== 'over');
    Touch.layout(lay);
  }
  // 지금 상황에서 쓸 수 있는 기술만 버튼으로 보여준다
  ctxFor(f) {
    if (this.netMode === 'guest') { const c = Net.snap && Net.snap.cx; return f === this.F[1] && c && typeof c === 'object' ? { t: c.t, alert: c.alert, face: c.face || {}, rs: c.rs || {}, mods: Array.isArray(c.mods) ? c.mods : [] } : null; }
    if (this.phase !== 'fight' || this.paused) return null;
    const p = f.pad, gr = this.gr, lb = p.held(BTN.LB), rb = p.held(BTN.RB), lt = p.held(BTN.LT), o = f.opp;
    const c = { t: '', face: {}, rs: {}, mods: [], alert: '' };
    const sOK = n => f.stam >= n;
    if (gr) {
      const role = gr.role(f), pos = gr.pos;
      const sg = gr.struggle();
      if (sg) {
        const at = sg.atk === f; c.t = sg.d.n + (sg.kind === 'sub' ? (at ? ' 잠그는 중' : ' 방어 중') : (at ? ' 시도 중' : ' 막는 중'));
        c.alert = '왼쪽 스틱 좌우로 막대 이동 · ' + (at ? '상대 막대를 감싸라' : '상대 막대에서 빠져나가라');
        return c;
      }
      c.t = POS_NAME[pos] + (pos === 'CLINCH' ? (role === 'top' ? ' (주도)' : ' (수비)') : role === 'top' ? (pos === 'BACK' ? ' (백 잡음)' : ' (위)') : ' (아래)');
      const tr = GT[pos][role] || {}, sb = (SUBS[pos] || {})[role] || {}, dm = GS_DMG[pos][role] || {};
      if (gr.subE && gr.subE.atk === o) c.alert = 'LT 서브미션 차단!';
      if (lt) { for (const k in sb) c.face[k] = [sb[k].n + ' (' + subLv(sb[k]).t + ')', sOK(10)]; c.t += ' · 서브미션'; return c; }
      for (const d in tr) c.rs[d] = [tr[d].n, sOK(tr[d].c * .5)];
      const n = lb ? 'elbow' : 'punch';
      if (dm[n]) { c.face.X = [lb ? '왼 엘보' : '왼 펀치', sOK(2)]; c.face.Y = [lb ? '오른 엘보' : '오른 펀치', sOK(2)]; }
      const kn = lb ? 'hknee' : 'knee';
      if (dm[kn]) { c.face.A = [lb ? '머리 니킥' : '왼 니킥', sOK(3)]; c.face.B = [lb ? '머리 니킥' : '오른 니킥', sOK(3)]; }
      if (Object.keys(sb).length) c.mods.push(['LT', '서브미션']);
      if (dm.elbow || dm.hknee) c.mods.push(['LB', lb ? '기본 타격' : '엘보/니']);
      c.mods.push(['RT', '커버']);
      return c;
    }
    if (f.state === 'down' && this.kbc && this.kbc.f === f && f.kbStay) { c.t = '다운 · 카운트'; c.alert = '버튼을 마구 눌러 일어나세요'; for (const k of ['A', 'B', 'X', 'Y']) c.face[k] = ['일어나기', 1]; return c; }
    if (f.state === 'down') { c.t = '다운'; return c; }
    if (o.state === 'down') { c.t = '상대 다운'; if (!this.cfg.kb) c.mods.push(['LT', '파운딩 추격']); return c; }
    c.t = '스탠딩';
    if (o.state === 'shoot') c.alert = 'LT 스프롤!';
    if (lt && !this.cfg.kb) {
      c.t += ' · 레슬링';
      c.face = { A: ['더블렉 태클', sOK(10)], X: ['싱글렉 태클', sOK(10)], Y: ['클린치', sOK(6)] };
      return c;
    }
    if (lt || lb && rb) { // 특수기(LB+RB, 킥복싱은 LT도). 머리를 숙이면(RS 아래) 다른 기술
      const dn = f.lean.y < -.45, up = f.lean.y > .45; c.t += ' · 특수기';
      c.face = { X: ['슈퍼맨 펀치', sOK(7)], Y: [dn ? '스피닝 백 피스트' : '오버핸드', sOK(7)], A: [dn ? '백 스핀 킥' : '스위치 킥', sOK(8)], B: [dn ? '플라잉 니' : up ? '점프 앞차기' : '뒷발 팁킥', sOK(8)] };
      return c;
    }
    const body = f.lean.y < -.45;
    if (lb) c.face = { X: [body ? '리드 바디 훅' : '리드 훅', sOK(2)], Y: [body ? '리어 바디 훅' : '리어 훅', sOK(2)], A: ['리드 하이킥', sOK(5)], B: ['헤드킥', sOK(6)] };
    else if (rb) c.face = { X: ['리드 어퍼', sOK(2)], Y: ['리어 어퍼', sOK(2)], A: ['팁킥', sOK(3)], B: ['미들킥', sOK(5)] };
    else c.face = { X: [body ? '바디 잽' : '잽', true], Y: [body ? '바디 크로스' : '크로스', sOK(2)], A: [body ? '오블리크 킥' : '카프킥', sOK(3)], B: [body ? '니킥' : '로킥', sOK(4)] };
    c.rs.any = '머리 움직임';
    c.mods.push(['LB', '훅·하이킥'], ['RB', '어퍼·바디'], ['LT', this.cfg.kb ? '특수기' : '레슬링'], ...(this.cfg.kb ? [] : [['LB+RB', '특수기']]), ['RT', '가드']);
    if (f.hp.legs > 30) c.mods.push(['LS 클릭', '대시']);
    return c;
  }
  ctxHTML(f) {
    const c = this.ctxFor(f); if (!c) return '';
    const btn = k => { const v = c.face[k]; return v ? `<div class="fb ${k}${v[1] ? '' : ' off'}"><i>${k}</i><span>${esc(v[0])}</span></div>` : `<div class="fb ${k} none"><i>${k}</i></div>`; };
    let h = `<div class="ttl">${esc(c.t)}</div>`;
    if (c.alert) h += `<div class="alert">${esc(c.alert)}</div>`;
    if (Object.keys(c.face).length) h += `<div class="diamond"><div></div>${btn('Y')}<div></div>${btn('X')}<div></div>${btn('B')}<div></div>${btn('A')}<div></div></div>`;
    const rs = Object.entries(c.rs);
    if (rs.length) h += '<div class="rsl">' + rs.map(([d, v]) => d === 'any' ? `<span><kbd>RS</kbd>${esc(v)}</span>` : `<span class="${v[1] ? '' : 'off'}"><kbd>RS ${ARROW[d] || ''}</kbd>${esc(v[0])}</span>`).join('') + '</div>';
    if (c.mods.length) h += '<div class="mods">' + c.mods.map(([k, t]) => `<span><kbd>${esc(k)}</kbd>${esc(t)}</span>`).join('') + '</div>';
    return h;
  }
  // 터치 버튼 레이아웃: 포지션마다 전용 버튼 구성(목록·개수·배치)이 따로 있다.
  // 버튼 하나가 조합 입력을 통째로 보낸다(k: 'LB+X', 'LT+A', 'RS:right', 'RT'(누르고 있기) 등).
  // rows는 위에서 아래 순서, 마지막 줄이 엄지에 가장 가깝다. al은 왼쪽 큰 경고 버튼, side는 방어 열.
  touchLayout(f) {
    if (this.netMode === 'guest') {
      const L = Net.snap && Net.snap.L; if (f !== this.F[1] || !L || typeof L !== 'object') return null;
      const K = v => Array.isArray(v) ? v.slice(0, 4).map(String).filter(x => /^[A-Za-z+:@]{1,12}$/.test(x)) : typeof v === 'string' && /^[A-Za-z+:@]{1,12}$/.test(v) ? v : undefined;
      const okG = g => { if (!g || typeof g !== 'object') return undefined; const o = { n: {} }; for (const k of ['tap', 'up', 'down', 'left', 'right', 'side', 'hold']) { const v = K(g[k]); if (v !== undefined) o[k] = v; if (g.n && typeof g.n[k] === 'string') o.n[k] = String(g.n[k]).slice(0, 20); } if (g.drag) o.drag = 1; return o; };
      const okB = (b, d = 0) => b && typeof b === 'object' ? { l: String(b.l), k: String(b.k), c: String(b.c).replace(/\W/g, ''), ok: !!b.ok, s: b.s ? String(b.s) : '', h: b.h ? 1 : 0, big: b.big ? 1 : 0, hot: !!b.hot, sel: !!b.sel, g: okG(b.g), menu: !d && Array.isArray(b.menu) ? b.menu.slice(0, 6).map(x => okB(x, 1)).filter(Boolean) : undefined } : null;
      const arr = a => Array.isArray(a) ? a.map(x => okB(x)).filter(Boolean) : [];
      return { t: String(L.t || ''), alert: String(L.alert || ''), rs: L.rs === 'head' || L.rs === 'sub' ? L.rs : null, mash: L.mash ? 1 : 0, id: String(L.id || ''), al: okB(L.al), side: arr(L.side), rows: Array.isArray(L.rows) ? L.rows.map(arr) : [] };
    }
    if (this.phase !== 'fight' && this.phase !== 'intro') return null;
    const gr = this.gr, o = f.opp, ok = n => f.stam >= n, L = { t: '', alert: '', rs: null, rows: [], side: [], al: null, id: '' };
    const B = (l, k, c, okv = true, x = {}) => Object.assign({ l, k, c, ok: okv }, x);
    if (gr) {
      const role = gr.role(f), pos = gr.pos;
      L.id = pos + role;
      L.t = POS_NAME[pos] + (pos === 'CLINCH' ? (role === 'top' ? ' (주도)' : ' (수비)') : role === 'top' ? (pos === 'BACK' ? ' (백 잡음)' : ' (위)') : ' (아래)');
      // 힘겨루기 중(서브미션·패스·가드 회복 등): 버튼을 치우고 큰 스틱 하나만
      const sg = gr.struggle();
      if (sg) {
        const at = sg.atk === f; L.id += 'sg' + sg.kind + at; L.t = sg.d.n + (sg.kind === 'sub' ? (at ? ' 잠그는 중' : ' 방어 중') : (at ? ' 시도 중' : ' 막는 중'));
        // 서브미션·전환 모두: 화면 어디든 대고 좌우로 끌면 막대가 움직인다
        L.alert = '화면을 좌우로 끌어 ' + (at ? '상대 막대를 감싸세요' : '상대 막대에서 빠져나가세요'); L.mash = 1; return L;
      }
      if (gr.subE && gr.subE.atk === o) { L.id += 'stuff'; L.alert = gr.subE.d.n + '!'; L.al = B('차단!', 'LT', 'a'); }
      const tr = GT[pos][role] || {}, sb = (SUBS[pos] || {})[role] || {}, dm = GS_DMG[pos][role] || {};
      // 버튼 넷: 포지션(펼침), 서브미션(펼침), 타격(탭·밀기), 커버(누르고 있기)
      const trs = Object.keys(tr).map(d => B(tr[d].n, 'RS:' + d, 't', ok(tr[d].c * .5), { s: ARROW[d] }));
      const subs = Object.keys(sb).map(k => B(sb[k].n, 'LT+' + k, 's', ok(10), { s: subLv(sb[k]).t }));
      const top = [];
      if (trs.length) top.push(B('포지션', 'M', 't', true, { g: {}, menu: trs, s: trs.length + '개' }));
      if (subs.length) top.push(B('서브미션', 'M', 's', ok(10), { g: {}, menu: subs, s: subs.length + '개' }));
      if (top.length) L.rows.push(top);
      const g = { n: {} }, hint = [];
      if (dm.punch) { g.tap = ['X', 'Y']; g.n.tap = '펀치'; hint.push('탭 펀치'); }
      if (dm.elbow) { g.up = ['LB+X', 'LB+Y']; g.n.up = '엘보'; hint.push('↑ 엘보'); }
      if (dm.knee) { g.down = ['A', 'B']; g.n.down = '니킥'; hint.push('↓ 니킥'); }
      if (dm.hknee) { g.side = 'LB+A'; g.n.side = '머리 니킥'; hint.push('↔ 머리 니'); }
      const bot = [];
      if (hint.length) bot.push(B('타격', 'G', 'p', ok(2), { big: 1, g, s: hint.join(' · ') }));
      bot.push(B('커버', 'G', 'd', true, { big: 1, g: { hold: 'RT' }, s: '누르고 있기' }));
      L.rows.push(bot);
      return L;
    }
    if (f.state === 'down' && this.kbc && this.kbc.f === f && f.kbStay) { L.t = '다운 · 카운트'; L.id = 'downkb'; L.alert = '버튼을 마구 눌러 일어나세요'; L.al = B('일어나! (연타)', 'A', 'a'); return L; }
    if (f.state === 'down' || f.state === 'ko' || f.state === 'tapped') { L.t = '다운'; L.id = 'down'; return L; }
    if (o.state === 'down' && this.cfg.kb) { L.t = '상대 다운 · 카운트'; L.id = 'odownkb'; return L; }
    if (o.state === 'down') { L.t = '상대 다운'; L.id = 'odown'; L.al = B('파운딩 추격', 'LT', 'a'); L.side.push(B('가드', 'RT', 'd', true, { h: 1 })); return L; }
    L.t = '스탠딩'; L.id = 'stand';
    if (o.state === 'shoot') { L.alert = '태클!'; L.al = B('스프롤!', 'LT', 'a'); L.id += 'spr'; }
    // 오른손 엄지: 손 둘·발 둘. 탭은 기본기, 밀면 다른 기술. 왼손 엄지: 이동(두 번 톡 = 대시), 가드·잡기
    const G = (tap, n, ex) => Object.assign({ tap, n: Object.assign({ tap: n }, ex.n) }, ex.k);
    L.rows.push([
      B('왼손', 'G', 'p', true, { big: 1, s: '탭 잽 · ↔ 훅 · ↑ 어퍼 · ↓ 바디 훅', g: G('X', '잽', { k: { side: 'LB+X', up: 'RB+X', down: 'LB+X@d' }, n: { side: '리드 훅', up: '리드 어퍼', down: '바디 훅' } }) }),
      B('오른손', 'G', 'p', ok(2), { big: 1, s: '탭 크로스 · ↔ 훅 · ↑ 어퍼 · ↓ 바디', g: G('Y', '크로스', { k: { side: 'LB+Y', up: 'RB+Y', down: 'Y@d' }, n: { side: '리어 훅', up: '리어 어퍼', down: '바디 크로스' } }) })]);
    L.rows.push([
      B('왼발', 'G', 'k', ok(3), { big: 1, s: '탭 카프 · ↑ 하이킥 · ↔ 팁킥 · ↓ 오블리크', g: G('A', '카프킥', { k: { up: 'LB+A', side: 'RB+A', down: 'A@d' }, n: { up: '리드 하이킥', side: '팁킥', down: '오블리크 킥' } }) }),
      B('오른발', 'G', 'k', ok(4), { big: 1, s: '탭 로킥 · ← 미들 · → 카프 · ↑ 헤드킥 · ↓ 니킥', g: G('B', '로킥', { k: { left: 'RB+B', right: 'B@u', up: 'LB+B', down: 'B@d' }, n: { left: '미들킥', right: '뒷발 카프킥', up: '헤드킥', down: '니킥' } }) })]);
    // 특수기 두 버튼은 두 종목이 같다. MMA에서는 LT가 레슬링이라 LB+RB로 보낸다
    const q = this.cfg.kb ? 'LT+' : 'LB+RB+',
      sh = B('특수 손', 'G', 'p', ok(7), { s: '탭 슈퍼맨 · ↔ 오버핸드 · ↑ 백 피스트', g: G(q + 'X', '슈퍼맨 펀치', { k: { side: q + 'Y', up: q + 'Y@d' }, n: { side: '오버핸드', up: '스피닝 백 피스트' } }) }),
      sf = B('특수 발', 'G', 'k', ok(8), { s: '탭 스위치 킥 · ↓ 팁킥 · ↑ 니 · ← 백스핀 · → 점프킥', g: G(q + 'A', '스위치 킥', { k: { down: q + 'B', up: q + 'B@d', left: q + 'A@d', right: q + 'B@u' }, n: { down: '뒷발 팁킥', up: '플라잉 니', left: '백 스핀 킥', right: '점프 앞차기' } }) }),
      gd = B('가드', 'G', 'd', true, { big: 1, s: '누른 채 밀면 피하기', g: { hold: 'RT', drag: 1 } }), sb = B('스탠스', 'DU', 'd', true, { s: GST_N[f.gst || 'base'] });
    L.rows.unshift([sh, sf]);
    // 킥복싱은 잡기가 없는 만큼 특수기·스탠스도 큰 버튼으로 하고, 패널 전체를 키운다(Touch가 id의 kb를 보고 #touch.kb를 붙인다)
    if (this.cfg.kb) { L.id += 'kb'; sh.big = sf.big = sb.big = 1; L.side.push(sb, gd); return L; }
    L.side.push(sb, B('잡기', 'G', 'w', ok(6), { s: '탭 클린치 · ↓ 더블렉 · ↔ 싱글렉', g: G('LT+Y', '클린치', { k: { down: 'LT+A', side: 'LT+X' }, n: { down: '더블렉', side: '싱글렉' } }) }), gd);
    return L;
  }
  drawSub() {
    const cv = $('subui'), gr = this.gr, s = gr && (gr.struggle ? gr.struggle() : gr.sub);
    cv.style.display = s ? 'block' : 'none'; document.body.classList.toggle('strug', !!s); if (!s) { this._sbf = null; return; }
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, u = W / 300, cx = W / 2, cy = H / 2;
    // 화면 앞의 사람이 한 명일 때만 그 사람 기준 안내와 선택을 보여 준다(같은 기기 2인은 서로 선택을 숨긴다)
    const hum = this.F.filter(f => !f.ai && !f.remote), me = this.netMode === 'guest' ? this.F[1] : hum.length === 1 ? hum[0] : null;
    const role = me === s.atk ? 'atk' : me === s.def ? 'def' : null;
    const now = performance.now(), F = this._sbf || (this._sbf = { na: s.na, ta: 0 });
    if (s.na !== F.na) { F.na = s.na; F.ta = now; }
    c.clearRect(0, 0, W, H);
    const bw = W * .84, x0 = cx - bw / 2, txt = (t, x, y, sz, al = 'center', col = '#fff', w = 600) => { c.font = `${w} ${sz * u}px system-ui, sans-serif`; c.textAlign = al; c.fillStyle = col; c.fillText(t, x, y); };
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x0 - 8 * u, cy - 58 * u, bw + 16 * u, 122 * u);
    txt(s.d.n, cx, cy - 40 * u, 15);
    // 진행 막대: 왼쪽 끝 = 막는 쪽 승리, 오른쪽 끝 = 거는 쪽 승리
    const meter = (y, h) => {
      const mx = cx + clamp(s.x, -1, 1) * bw / 2;
      c.globalAlpha = .55; c.fillStyle = s.def.css; c.fillRect(x0, y, mx - x0, h); c.fillStyle = s.atk.css; c.fillRect(mx, y, x0 + bw - mx, h); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5 * u; c.strokeRect(x0, y, bw, h);
      c.fillStyle = '#fff'; c.fillRect(mx - 3 * u, y - 4 * u, 6 * u, h + 8 * u);
      txt(s.kind === 'tr' ? '막는 쪽' : '탈출', x0, y + h + 13 * u, 11, 'left', 'rgba(255,255,255,.8)', 400);
      txt(s.kind === 'tr' ? '거는 쪽' : '탭', x0 + bw, y + h + 13 * u, 11, 'right', 'rgba(255,255,255,.8)', 400);
    };
    {
      // 게이지(서브미션·전환 공용): 넓은 막대 = 거는 쪽, 좁은 막대 = 막는 쪽. 겹치면 테두리가 금색으로 번쩍인다
      const ty = cy - 24 * u, th = 26 * u, X = v => x0 + v * bw;
      c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x0, ty, bw, th);
      c.globalAlpha = .8; c.fillStyle = s.atk.css; c.fillRect(X(s.pa - s.wa / 2), ty + 3 * u, s.wa * bw, th - 6 * u); c.globalAlpha = 1;
      c.fillStyle = s.def.css; c.fillRect(X(s.pd - s.wd / 2), ty - 4 * u, s.wd * bw, th + 8 * u);
      c.strokeStyle = '#fff'; c.lineWidth = 2 * u; c.strokeRect(X(s.pd - s.wd / 2), ty - 4 * u, s.wd * bw, th + 8 * u);
      const fl = Math.max(0, 1 - (now - F.ta) / 250);
      c.strokeStyle = s.ov ? `rgba(240,195,60,${.7 + .3 * fl})` : 'rgba(255,255,255,.35)'; c.lineWidth = (s.ov ? 3 : 1.5) * u; c.strokeRect(x0, ty, bw, th);
      meter(cy + 14 * u, 8 * u);
      txt(role === 'atk' ? '좌우로 끌어 상대 막대를 감싸라' : role === 'def' ? '좌우로 끌어 막대를 빼내라' : '거는 쪽은 감싸고, 막는 쪽은 빠져나간다', cx, cy + 52 * u, 13, 'center', '#fff', 700);
      // 준비 시간: 남은 시간을 줄어드는 띠와 숫자로 보여 준다(이 동안은 막대만 움직이고 진행은 멈춰 있다)
      const rl = GA.rdy - (s.t || 0);
      if (rl > 0) { const k = rl / GA.rdy; c.fillStyle = 'rgba(240,195,60,.9)'; c.fillRect(cx - bw / 2 * k, ty - 10 * u, bw * k, 3 * u);
        txt('준비', x0 + bw, cy - 40 * u, 13, 'right', 'rgba(240,195,60,1)', 800); }
    }
  }
}

// ---------- 메뉴 ----------
class Menu {
  constructor(g) { this.g = g; this.open = false; this.scr = null; this.sel = 0; this.join = [null, null]; this.el = $('menu'); }
  // 결과표가 뜨면 끝날 때 띄운 큰 글자('판정' 등)와 양옆 사건 글자('패리!' 등)를 지운다(남아 있으면 결과표 위·옆에 겹쳤다)
  show(scr) { if (scr === 'result') { this.g.streakResult(); for (const id of ['flash', 'ev0', 'ev1', 'cb0', 'cb1']) $(id).classList.remove('show'); } this.scr = scr; this.sel = 0; this.open = true; this.join = [null, null]; this.el.classList.add('on'); document.body.classList.add('mopen'); document.body.classList.toggle('mres', scr === 'result'); this.render(); }
  hide() { this.open = false; this.el.classList.remove('on'); document.body.classList.remove('mopen', 'mres'); }
  items() {
    const o = this.g.opts;
    switch (this.scr) {
      case 'title': return [
        { t: 'CPU와 대전', a: () => this.startCPU() }, { t: '연습', note: '지지 않고 기술·체크·패리 연습', a: () => this.startTrain() }, { t: '연승 도전', note: (b => `${o.sport === 'kb' ? '킥복싱 ' : ''}${b ? '최고 ' + b + '연승' : '아직 기록 없음'} · 질 때까지 점점 강해지는 CPU`)(this.g.streakBest(o.sport === 'kb')), a: () => this.startStreak(1) }, this.onItem('온라인 대전'), { t: '2P 같은 기기', a: () => this.show('join') },
        // 종목: MMA(타격·레슬링·서브미션) / 킥복싱(서서 치는 타격만, 다운되면 카운트). 바꾸면 그 종목의 기본 라운드로 맞춘다(MMA 5×5분, 킥복싱 3×3분)
        { t: '종목', v: o.sport === 'kb' ? '킥복싱' : 'MMA', l: () => { o.sport = o.sport === 'kb' ? 'mma' : 'kb'; if (o.sport === 'kb') { o.rounds = 3; o.rtime = 180; } else { o.rounds = 5; o.rtime = 300; } this.g.cfg.kb = o.sport === 'kb'; this.g.arenaKind(this.g.cfg.kb); } }, // 뒤 화면도 그 종목 경기장으로
        { t: '스탠스', v: GST_N[o.gst || 'base'], l: d => o.gst = GST_KEYS[(GST_KEYS.indexOf(o.gst || 'base') + d + GST_KEYS.length) % GST_KEYS.length] },
        { t: '내 색', v: Roster.kit ? KIT[Roster.kit][0] : '코너 색', l: d => { Roster.setKit(KIT_K[(KIT_K.indexOf(Roster.kit) + d + KIT_K.length) % KIT_K.length]); Roster.dress(this.g, Roster.kit, ''); } }, // 뒤 화면 레드 코너 선수에게 바로 입혀 보여 준다
        { t: '상대', v: o.foe ? Roster.get(o.foe).n : '무작위', l: d => { const K = ['', ...ROSTER.map(r => r.id)]; o.foe = K[(K.indexOf(o.foe || '') + d + K.length) % K.length]; } },
        { t: '난이도', v: DIFF_N[o.diff], l: d => o.diff = ['easy', 'normal', 'hard'][(['easy', 'normal', 'hard'].indexOf(o.diff) + d + 3) % 3] },
        ...(o.sport === 'kb' ? [] : [{ t: '서브미션 걸기', v: DIFF_N[o.subDiff], l: d => o.subDiff = ['easy', 'normal', 'hard'][(['easy', 'normal', 'hard'].indexOf(o.subDiff) + d + 3) % 3] }]), // 킥복싱엔 서브미션이 없다
        { t: '라운드', v: o.rounds + '라운드', l: d => o.rounds = [1, 3, 5][([1, 3, 5].indexOf(o.rounds) + d + 3) % 3] },
        { t: '라운드 시간', v: `${o.rtime / 60 | 0}:${String(o.rtime % 60).padStart(2, '0')}`, l: d => o.rtime = [90, 120, 180, 300][([90, 120, 180, 300].indexOf(o.rtime) + d + 4) % 4] },
        { t: '전환 방향 표시', v: o.tele ? '켜기' : '끄기', l: () => o.tele = !o.tele },
        { t: '진동', v: o.vibe ? '켜기' : '끄기', l: () => { o.vibe = !o.vibe; Input.vibe = o.vibe; } },
        this.volItem(),
        { t: '조작법', a: () => this.show('help') }];
      case 'online': return [{ t: '방 만들기', a: () => this.hostRoom() }, { t: '방 번호로 참가', a: () => { this.codeIn = ''; this.show('onjoin'); } }, { t: '돌아가기', a: () => this.show('title') }];
      case 'onhost': case 'onwait': return [{ t: '취소', a: () => { Net.leave(); this.show('online'); } }];
      case 'onjoin': return [{ t: '입장', a: () => this.joinRoom() }, { t: '취소', a: () => this.show('online') }];
      case 'pause': if (this.g.netMode) return [{ t: '계속', a: () => this.hide() }, this.volItem(), { t: '조작법', a: () => { this.back = 'pause'; this.show('help'); } }, { t: '나가기', a: () => this.g.netEnd() }];
        if (this.g.cfg.train) return [{ t: '계속', a: () => this.hide() }, { t: '상대', v: TRAIN_ACT[this.g.cfg.train], l: d => Train.next(this.g, d) }, { t: '처음 자리로', a: () => { this.hide(); Train.place(this.g); } }, this.volItem(), { t: '조작법', a: () => { this.back = 'pause'; this.show('help'); } }, { t: '메인 메뉴', a: () => this.g.startAttract() }];
        if (this.g.cfg.streak) return [{ t: '계속', a: () => this.hide() }, this.volItem(), { t: '포기 (기록 끝)', a: () => { this.g.streakEnd(); this.g.startAttract(); } }, { t: '조작법', a: () => { this.back = 'pause'; this.show('help'); } }];
        return [{ t: '계속', a: () => this.hide() }, { t: '다시 시작', a: () => { this.hide(); this.g.newMatch(this.g.cfg); } }, this.volItem(), { t: '조작법', a: () => { this.back = 'pause'; this.show('help'); } }, { t: '메인 메뉴', a: () => this.g.startAttract() }];
      case 'result': { const rp = Rep.can(this.g) ? [{ t: 'KO 다시보기', a: () => Rep.play(this.g, true) }] : [];
        if (this.g.netMode === 'guest') return [...rp, { t: '나가기', a: () => this.g.netEnd() }];
        if (this.g.netMode === 'host') return [{ t: '재대결', a: () => { this.hide(); this.g.newMatch(this.g.cfg); this.g.F[1].remote = true; this.g.F[0].name = 'P1 (나)'; this.g.F[1].name = 'P2'; } }, ...rp, { t: '나가기', a: () => this.g.netEnd() }];
        if (this.g.cfg.streak) { const r = this.g.result, n = this.g.cfg.streak, won = r && r.w === this.g.F[0];
          return [won ? { t: `다음 단계 (${n + 1}단계)`, a: () => this.startStreak(n + 1) } : r && !r.w ? { t: `다시 도전 (${n}단계)`, a: () => this.startStreak(n) } : { t: '처음부터 다시 (1단계)', a: () => this.startStreak(1) }, ...rp, { t: '메인 메뉴', a: () => this.g.startAttract() }]; }
        return [{ t: '재대결', a: () => { this.hide(); this.g.newMatch(this.g.cfg); } }, ...rp, { t: '메인 메뉴', a: () => this.g.startAttract() }]; }
      case 'help': return [{ t: '돌아가기', a: () => this.show(this.back || 'title') }];
      case 'join': return Touch.on ? [this.onItem('온라인 대전으로'), { t: '취소', a: () => this.show('title') }] : [{ t: '취소', a: () => this.show('title') }];
    }
    return [];
  }
  volItem() { return { t: '음량', v: SFX.vol ? Math.round(SFX.vol * 100) + '%' : '끔', l: d => { const n = Math.round(SFX.vol * 4) + d; SFX.setVol(clamp((n + 5) % 5 / 4, 0, 1)); SFX.hit(.6, 0); } }; } // 바꾸면 타격음을 한 번 들려준다
  // 인터넷이 없으면(와이파이 끊김·비행기 모드) 온라인 대전은 흐리게 두고 누르면 안내만 한다. 같은 주소·앱으로 혼자 CPU 대전은 그대로 된다
  onItem(t) { return navigator.onLine === false ? { t, off: 1, note: '인터넷 연결 필요', a: () => this.g.toast('인터넷에 연결되면 친구와 온라인 대전을 할 수 있어요. 지금은 CPU와 대전하세요') } : { t, a: () => this.show('online') }; }
  dev() { return this.lastDev || (Touch.on ? Touch.pad : Input.kb); }
  async hostRoom() {
    if (navigator.onLine === false) { this.g.toast('인터넷 연결이 없어요'); return; }
    if (!Net.usable()) { this.g.toast('온라인 기능을 쓸 수 없어요 (아래 설명 참고)'); return; }
    Net.dev = this.dev(); let err;
    // P2P는 공개 신호 서버를 같이 쓰므로 번호가 이미 쓰이고 있으면 다른 번호로 다시
    for (let i = 0; i < 4; i++) {
      this.code = String(1000 + Math.floor(Math.random() * 9000)); this.show('onhost');
      err = await Net.open('host', this.code); if (err !== 'taken') break;
    }
    if (err) { this.g.toast(Net.why(err)); this.show('online'); }
  }
  invite() { return location.origin + location.pathname + location.search + '#r' + this.code; }
  async joinRoom() {
    if (!/^\d{4}$/.test(this.codeIn || '')) { this.g.toast('방 번호 4자리를 넣어 주세요'); return; }
    if (navigator.onLine === false) { this.g.toast('인터넷 연결이 없어요'); return; }
    if (!Net.usable()) { this.g.toast('온라인 기능을 쓸 수 없어요'); return; }
    Net.dev = this.dev(); this.code = this.codeIn; this.show('onwait');
    const err = await Net.open('guest', this.code);
    if (err) { this.g.toast(Net.why(err)); this.show('online'); return; }
    clearTimeout(this._jt); this._jt = setTimeout(() => { if (this.open && this.scr === 'onwait') { this.g.toast('그 번호의 방을 찾지 못했어요'); Net.leave(); this.show('online'); } }, 12000);
  }
  // 연승 도전: 1라운드 3분. 이기면 다음 단계, 지면 1단계부터, 무승부면 같은 단계를 다시
  startStreak(n) {
    const o = this.g.opts, dev = this.lastDev || (Touch.on ? Touch.pad : Input.kb);
    this.hide(); this.g.newMatch({ mode: 'cpu', kb: o.sport === 'kb', streak: n, gst: o.gst, ctrl: [dev, 'ai'], diff: n < 4 ? 'easy' : n < 7 ? 'normal' : 'hard', rounds: 1, rtime: 180, tele: o.tele });
    this.g.toast(`연승 도전 ${n}단계` + (n > 1 ? ` · 지금 ${n - 1}연승` : ''));
  }
  startTrain() {
    const o = this.g.opts, dev = this.lastDev || (Touch.on ? Touch.pad : Input.kb);
    this.hide(); this.g.newMatch({ mode: 'cpu', train: 'stand', kb: o.sport === 'kb', gst: o.gst, ctrl: [dev, 'ai'], diff: o.diff, rounds: 1, rtime: 600, tele: o.tele });
  }
  startCPU() {
    const o = this.g.opts, dev = this.lastDev || (Touch.on ? Touch.pad : Input.kb);
    this.hide(); this.g.newMatch({ mode: 'cpu', foe: o.foe, kb: o.sport === 'kb', gst: o.gst, ctrl: [dev, 'ai'], diff: o.diff, rounds: o.rounds, rtime: o.rtime, tele: o.tele });
  }
  devices() { return [...Input.connectedPads(), ...(Touch.on ? [Touch.pad] : []), Input.kb]; }
  update() {
    if (!this.open) return;
    let nav = null, ok = false, back = false;
    for (const p of this.devices()) {
      const n = p.navEdge(); if (n) nav = n;
      if (p.pressed(BTN.A) || p.pressed(BTN.START)) { ok = true; this.lastDev = p; }
      if (p.pressed(BTN.B)) back = true;
    }
    if (Input.kbPressed('ArrowUp', 'KeyW')) nav = 'up'; if (Input.kbPressed('ArrowDown', 'KeyS')) nav = 'down';
    if (Input.kbPressed('ArrowLeft', 'KeyA')) nav = 'left'; if (Input.kbPressed('ArrowRight', 'KeyD')) nav = 'right';
    if (Input.kbPressed('Enter', 'Space')) { ok = true; this.lastDev = Input.kb; }
    if (Input.kbPressed('Escape', 'Backspace')) back = true;
    if (this.scr === 'join') return this.updateJoin(back);
    const it = this.items();
    if (nav === 'up') this.sel = (this.sel + it.length - 1) % it.length;
    if (nav === 'down') this.sel = (this.sel + 1) % it.length;
    const cur = it[this.sel];
    if ((nav === 'left' || nav === 'right') && cur && cur.l) cur.l(nav === 'left' ? -1 : 1);
    if (ok && cur) { if (cur.a) cur.a(); else if (cur.l) cur.l(1); SFX.click(); }
    if (back) { if (this.scr === 'pause') this.hide(); else if (this.scr === 'help') this.show(this.back || 'title'); else if (this.scr === 'online') this.show('title'); else if (/^on/.test(this.scr)) { Net.leave(); this.show('online'); } }
    if (nav || ok || back) this.render();
    if (this.scr === 'title') this.renderPads();
    const cp = this.el.querySelector('.copy');
    if (cp) cp.onclick = e => {
      e.stopPropagation(); const u = this.invite();
      const ok = () => { cp.textContent = '복사됨'; }, no = () => { cp.textContent = '복사 실패: 위 주소를 길게 눌러 복사'; };
      try { navigator.clipboard.writeText(u).then(ok, no); } catch (er) { no(); }
      if (navigator.share) navigator.share({ title: 'CAGE MMA 같이 하자', url: u }).catch(() => { });
    };
  }
  updateJoin(back) {
    if (back && !this.join[0]) { this.show('title'); return; }
    for (const p of this.devices()) {
      const press = p.kind === 'kb' ? Input.kbPressed('Enter', 'Space') : p.pressed(BTN.A);
      if (!press || this.join.includes(p)) continue;
      const i = this.join[0] ? 1 : 0; this.join[i] = p; SFX.click();
    }
    if (back && this.join[0]) { this.join = [null, null]; }
    this.render();
    if (this.join[0] && this.join[1]) {
      const o = this.g.opts; this.hide();
      this.g.newMatch({ mode: '2p', kb: o.sport === 'kb', gst: o.gst, ctrl: [this.join[0], this.join[1]], diff: o.diff, rounds: o.rounds, rtime: o.rtime, tele: o.tele });
    }
  }
  renderPads() {
    const el = $('pads'); if (!el) return;
    const pads = Input.connectedPads();
    const t = pads.length ? pads.map(p => `패드 ${p.index + 1}: ${p.id.replace(/\(.*?\)/g, '').trim().slice(0, 28)}`).join(' · ') : Touch.on ? '터치로 플레이합니다. 메뉴는 눌러서 고르세요. 패드를 연결하면 패드로도 할 수 있어요.' : '패드가 안 보이면 아무 버튼이나 눌러 보세요. 키보드로도 할 수 있어요.';
    if (el.textContent !== t) el.textContent = t;
  }
  render() {
    const g = this.g, it = this.items();
    let h = '';
    if (this.scr === 'title') h += `<h1>CAGE <em>MMA</em></h1><p class="sub">${this.g.opts.sport === 'kb' ? '킥복싱: 서서 치는 타격만. 링에서 3라운드, 다운되면 카운트.' : '타격, 레슬링, 서브미션. 패드 하나로 다 한다.'}</p>`;
    if (this.scr === 'pause') h += `<h2>일시정지</h2>`;
    if (this.scr === 'result') h += this.resultHTML();
    if (this.scr === 'help') h += document.body.classList.contains('touch') ? HELP_TOUCH : HELP_HTML;
    if (this.scr === 'online') {
      const st = navigator.onLine === false ? '<p class="sub warn">인터넷에 연결되어 있지 않아요. 와이파이나 데이터를 켜면 친구와 온라인 대전을 할 수 있어요. 인터넷 없이는 메인 메뉴의 \'CPU와 대전\'을 하세요.</p>'
        : Net.status === 'ok' && Net.mode === 'p2p' ? '<p class="sub">계정 없이 됩니다. 방을 만들고 초대 링크를 친구에게 보내면, 친구가 링크를 여는 순간 바로 붙습니다. 방 번호를 직접 넣어도 돼요. 방을 만든 쪽 기기가 경기를 계산하고, 들어온 쪽은 조작만 보냅니다.</p>'
        : Net.status === 'ok' ? '<p class="sub">각자 자기 기기에서 이 페이지를 열고, 한 명이 방을 만들면 다른 한 명이 방 번호로 들어옵니다. 방을 만든 쪽 기기가 경기를 계산하고, 들어온 쪽은 조작만 보냅니다.</p><p class="sub">친구가 claude.ai 계정이 없으면 GitHub Pages 주소로 둘 다 열어야 합니다(개발 일지 맨 위 참고).</p>'
        : Net.status === 'wait' ? '<p class="sub">온라인 연결을 확인하는 중…</p>'
        : '<p class="sub warn">지금 이 화면에서는 온라인을 쓸 수 없어요. claude.ai에 로그인한 상태로 이 아티팩트 링크를 열어야 하고, 상대도 이 아티팩트에 초대(공유)돼 있어야 합니다.</p>';
      h += `<h2>온라인 대전</h2>${st}`;
    }
    if (this.scr === 'onhost') {
      h += `<h2>방 번호 <span class="code">${esc(this.code)}</span></h2><p class="sub">상대에게 이 번호를 알려 주세요. 상대가 들어오면 바로 시작합니다.</p>`;
      if (Net.mode === 'p2p') h += `<p class="sub invl">${esc(this.invite())}</p><p><button class="copy">초대 링크 복사</button></p>`;
    }
    if (this.scr === 'onwait') h += `<h2>방 ${esc(this.code)}</h2><p class="sub">호스트를 찾는 중…</p>`;
    if (this.scr === 'onjoin') {
      h += `<h2>방 번호 입력</h2><div class="codein">${esc((this.codeIn || '').padEnd(4, '·'))}</div><div class="kp">` +
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map(d => `<button data-d="${d}">${d}</button>`).join('') + '</div>';
    }
    if (this.scr === 'join') {
      h += `<h2>2P 로컬 대전</h2><p class="sub">${Touch.on ? '한 명은 아래 P1 칸을 눌러 터치로, 다른 한 명은 블루투스 패드의 A 버튼(키보드는 Enter)으로 참가합니다. 패드가 없으면 각자 기기로 온라인 대전을 하세요.' : '각자 패드의 A 버튼을 누르세요 (키보드는 Enter).'}</p><div class="slots">` +
        [0, 1].map(i => `<div class="slot p${i}"><b>P${i + 1}</b><span>${this.join[i] ? (this.join[i].kind === 'kb' ? '키보드' : this.join[i].kind === 'touch' ? '터치' : '패드 ' + (this.join[i].index + 1)) : '대기 중…'}</span></div>`).join('') + '</div>';
    }
    h += '<ul>' + it.map((x, i) => `<li class="${i === this.sel ? 'sel' : ''}${x.off ? ' off' : ''}" data-i="${i}"><span>${x.t}</span>${x.v !== undefined ? `<em>‹ ${x.v} ›</em>` : ''}${x.note ? `<em class="nt">${x.note}</em>` : ''}</li>`).join('') + '</ul>';
    if (this.scr === 'title') h += `<p id="pads" class="pads"></p>`;
    this.el.innerHTML = `<div class="panel ${this.scr}">${h}</div>`;
    this.el.querySelectorAll('li').forEach(li => li.onclick = () => { this.sel = +li.dataset.i; const x = this.items()[this.sel]; this.lastDev = Touch.on ? Touch.pad : this.lastDev || Input.kb; if (x.a) x.a(); else if (x.l) x.l(1); if (this.open) this.render(); });
    if (this.scr === 'title') this.renderPads();
    const cp = this.el.querySelector('.copy');
    if (cp) cp.onclick = e => {
      e.stopPropagation(); const u = this.invite();
      const ok = () => { cp.textContent = '복사됨'; }, no = () => { cp.textContent = '복사 실패: 위 주소를 길게 눌러 복사'; };
      try { navigator.clipboard.writeText(u).then(ok, no); } catch (er) { no(); }
      if (navigator.share) navigator.share({ title: 'CAGE MMA 같이 하자', url: u }).catch(() => { });
    };
    if (this.scr === 'onjoin') this.el.querySelectorAll('.kp button').forEach(b => b.onclick = e => {
      e.stopPropagation(); const d = b.dataset.d; this.codeIn = this.codeIn || '';
      if (d === '⌫') this.codeIn = this.codeIn.slice(0, -1); else if (d === 'OK') return this.joinRoom(); else if (this.codeIn.length < 4) this.codeIn += d;
      this.render();
    });
    if (this.scr === 'join') this.el.querySelector('.slots').onclick = () => { if (Touch.on && !this.join.includes(Touch.pad)) { this.join[this.join[0] ? 1 : 0] = Touch.pad; this.render(); } };
  }
  resultHTML() {
    const g = this.g, r = g.result; if (!r) return '';
    const sk = g.cfg.streak ? (r.w === g.F[0] ? `<p class="sub">${g.cfg.streak}연승! · 최고 ${Math.max(g.streakBest(), g.cfg.streak)}연승</p>` : r.w ? `<p class="sub">${g.cfg.streak > 1 ? '연승 끝: ' + (g.cfg.streak - 1) + '연승 · ' : '1단계에서 졌습니다 · '}${g.streakBest() ? '최고 ' + g.streakBest() + '연승 · ' : ''}1단계부터 다시</p>` : `<p class="sub">무승부: ${g.cfg.streak}단계를 다시 합니다${g.cfg.streak > 1 ? ' · 지금 ' + (g.cfg.streak - 1) + '연승' : ''}</p>`) : '';
    const M = { KO: 'KO', TKO: 'TKO', SUB: '서브미션', DEC: '판정', DRAW: '무승부' };
    const t = Math.round(r.time), tt = `${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}`;
    let h = r.w ? `<h2 style="color:${r.w.css}">${r.w.name} 승리</h2>` : `<h2>무승부</h2>`;
    h += `<p class="sub">${esc(M[r.method] || r.method)}${r.detail ? ' (' + esc(r.detail) + ')' : ''} · ${r.round}라운드 ${tt}</p>`;
    h += sk;
    const [a, b] = g.F, row = (n, x, y) => `<tr><td>${x}</td><th>${n}</th><td>${y}</td></tr>`;
    h += `<table class="stats"><tr><td style="color:${a.css}">${a.name}</td><th></th><td style="color:${b.css}">${b.name}</td></tr>` +
      row('유효타 / 시도', `${a.stats.land} / ${a.stats.thr}`, `${b.stats.land} / ${b.stats.thr}`) +
      row('머리 · 몸통 · 다리', `${a.stats.lh} · ${a.stats.lb} · ${a.stats.ll}`, `${b.stats.lh} · ${b.stats.lb} · ${b.stats.ll}`) +
      row('넉다운', a.stats.kd, b.stats.kd) +
      // 킥복싱엔 그래플링이 없으니 막은 타격·체크한 로우킥과 다리 체력을 보여 준다
      (g.cfg.kb ? row('막은 타격', a.stats.blk, b.stats.blk) + row('체크한 로우킥', a.stats.chk, b.stats.chk) +
        row('남은 체력(머리 · 다리)', `${Math.max(0, a.hp.head | 0)} · ${Math.max(0, a.hp.legs | 0)}`, `${Math.max(0, b.hp.head | 0)} · ${Math.max(0, b.hp.legs | 0)}`)
      : row('테이크다운', `${a.stats.td} / ${a.stats.tda}`, `${b.stats.td} / ${b.stats.tda}`) +
        row('스윕', a.stats.sweep, b.stats.sweep) + row('서브미션 시도', a.stats.sub, b.stats.sub) +
        row('남은 체력(머리)', Math.max(0, a.hp.head | 0), Math.max(0, b.hp.head | 0))) + '</table>';
    return h;
  }
}
const HELP_HTML = `<h2>조작법</h2><div class="help">
<h3>스탠딩</h3><p><kbd>LS</kbd> 이동 (위 = 상대 쪽) · <kbd>LS 클릭</kbd> 대시 · <kbd>RS</kbd> 머리 움직임(슬립·덕·스웨이) · <kbd>RS 클릭</kbd> 오소독스·사우스포 바꾸기 · <kbd>D패드 ↑</kbd>(키보드 <kbd>R</kbd>, 터치 '스탠스') 스탠스 바꾸기: 기본 → 복싱 → 킥복싱 → MMA</p>
<p><kbd>X</kbd> 잽 · <kbd>Y</kbd> 크로스 · <kbd>LB</kbd>+X/Y 훅 · <kbd>RB</kbd>+X/Y 어퍼컷 · RS 아래로 숙이고 펀치 = 바디샷</p>
<p>특수기(<kbd>LB</kbd>+<kbd>RB</kbd>를 함께 누른 채, 킥복싱은 <kbd>LT</kbd>로도 된다. 터치 '특수 손'·'특수 발'): X 슈퍼맨 펀치 · Y 오버핸드 · RS 아래로 + Y 스피닝 백 피스트 · A 스위치 킥 · RS 아래로 + A 백 스핀 킥 · B 뒷발 팁킥 · RS 아래로 + B 플라잉 니 · RS 위로 + B 점프 앞차기. 킥복싱엔 잡기·그라운드가 없고, 다운되면 카운트(8에 재개, 10이면 KO, 한 라운드 3번 다운이면 TKO).</p>
<p><kbd>A</kbd> 카프킥(앞발) · <kbd>B</kbd> 로킥(뒷발) · 오른스틱 ↑+B 뒷발 카프킥 · <kbd>LB</kbd>+A/B 하이킥 · <kbd>RB</kbd>+A 팁킥 · <kbd>RB</kbd>+B 미들킥 · 오른스틱 ↓+A 오블리크 킥 · 오른스틱 ↓+B 니킥(숙이거나 태클로 들어오는 상대에겐 머리)</p>
<p><kbd>RT</kbd> 가드 (맞기 직전에 누르면 패리, 로킥 직전이면 체크)</p>
<p>센 킥과 연타를 계속 막으면 파란 가드 막대가 차고, 다 차면 0.5초 동안 가드가 열린다</p>
<p>아슬아슬하게 패리하거나 피하면 퍼펙트: 바로 받아치면 더 빠르고 세다</p>
<p><kbd>LT</kbd>+<kbd>A</kbd> 더블렉 · <kbd>LT</kbd>+<kbd>X</kbd> 싱글렉 · <kbd>LT</kbd>+<kbd>Y</kbd> 클린치 · 상대 태클 순간 <kbd>LT</kbd> = 스프롤 · 다운된 상대에게 <kbd>LT</kbd> = 추격</p>
<h3>클린치·그라운드</h3><p><kbd>RS</kbd> 튕기기 = 포지션 전환. 상대가 전환할 때 같은 방향으로 튕기면 막는다 (틀리면 잠깐 묶임)</p>
<p><kbd>X</kbd>/<kbd>Y</kbd> 펀치 · <kbd>LB</kbd>+X/Y 엘보 · <kbd>A</kbd>/<kbd>B</kbd> 니킥(클린치) · <kbd>RT</kbd> 커버</p>
<p><kbd>LT</kbd>+버튼 = 서브미션. 상대가 걸어올 때 <kbd>LT</kbd>를 눌러 차단.</p><p>서브미션 힘겨루기는 게이지 겹치기다. 왼쪽 스틱(터치는 화면 아무 데나 대고 좌우로 끌기)으로 자기 막대를 움직인다. 거는 쪽은 넓은 막대로 상대의 좁은 막대를 덮고 있으면 잠기고, 막는 쪽은 막대를 빼내 있으면 풀린다. 진행 막대가 끝까지 가면 탭 또는 탈출이다. 거는 쪽 막대 폭은 기술 난이도, 상대의 대미지와 스태미나에 따라 넓어진다. 막는 쪽 막대는 지칠수록 느리고, 덮인 동안에는 더 둔해진다. 구석에 몰리면 상대 막대를 뚫고 반대쪽으로 빠져나가야 한다. 서브미션은 진입 동작이 끝나도 그립·각도가 안 나오면 그대로 실패한다(쉬운 기술일수록, 상대가 지치거나 흔들렸을수록 잘 잠긴다). 메뉴의 '서브미션 걸기'로 거는 난이도를 바꾼다.</p><p>패스·가드 회복·스윕·탈출·테이크다운 힘겨루기도 같은 게이지다. 거는 쪽이 상대 막대를 감싸고 있으면 전환이 진행되고, 막는 쪽이 빠져나와 있으면 막힌다. 거는 쪽이 조금 앞선 채로 시작한다.</p>
<h3>기타</h3><p><kbd>BACK</kbd> 시점 전환 · <kbd>START</kbd> 일시정지 · 연습 모드에서 <kbd>D패드 ↓</kbd>(키보드 <kbd>T</kbd>, 터치는 화면 위 '상대' 버튼) 상대 행동 바꾸기</p>
<h3>터치 (태블릿·휴대폰)</h3><p>휴대폰을 가로로 들면 버튼이 작아지고 설명이 숨는다. 버튼을 누르고 있으면 밀기 방향별 기술이 위에 뜬다.</p><p>왼손 엄지: 왼쪽 아무 데나 대고 끌면 이동, 두 번 톡 치면 대시.</p><p>스탠딩, 오른손 엄지: 왼손·오른손·왼발·오른발 네 버튼. 톡 치면 기본기(잽, 크로스, 카프킥, 로킥), 옆으로 밀면 훅·팁킥·미들킥(오른발은 왼쪽으로 밀면 미들킥, 오른쪽으로 밀면 뒷발 카프킥), 위로 밀면 어퍼·하이킥·헤드킥, 손 버튼을 아래로 밀면 바디 펀치, 왼발을 아래로 밀면 오블리크 킥(상대 앞무릎을 밟아 전진을 끊는다), 오른발을 아래로 밀면 니킥(태클로 들어오는 상대에게 카운터로 크게 들어간다). 가드는 누르고 있는 동안 막고, 누른 채 밀면 머리를 빼서 피한다. 잡기는 톡 = 클린치, 아래로 = 더블렉, 옆으로 = 싱글렉. 기술이 나가면 버튼 위에 이름이 잠깐 뜬다.</p><p>그라운드·클린치: 포지션, 서브미션, 타격, 커버 네 버튼. 포지션과 서브미션은 누르면 지금 쓸 수 있는 것만 펼쳐지고(서브미션에는 난이도가 적힌다), 고르거나 3초가 지나면 닫힌다. 타격은 톡 = 펀치(좌우 번갈아), 위로 = 엘보, 아래로 = 니킥. 스프롤·서브미션 차단처럼 노란 버튼이 뜨면 바로 누른다. 서브미션 힘겨루기(서브미션·전환) 중에는 화면을 좌우로 끌어 막대를 움직인다. 위의 "시점"·"일시정지"는 길게 누른다.</p>
<h3>부상</h3><p>맞은 부위에 멍이 들고, 킥과 관절기를 받으면 무릎·팔꿈치·어깨에 부담이 쌓인다(관절이 붉게 붓는다). 많이 쌓이면 절뚝이거나 그 팔다리가 느리고 약해진다. 체중이 실린 앞다리에 오블리크 킥이 제대로 들어가면 드물게 무릎이 꺾여 TKO(무릎 부상)로 끝나고, 관절기에 탭이 늦으면 드물게 관절이 꺾인다(테크니컬 서브미션).</p>
<h3>규칙 (UFC)</h3><p>5분 5라운드, 라운드 사이 1분 휴식. 부심 3명이 10점 필수제로 채점(만장일치·스플릿·다수결). 3넉다운 룰 없음, 대신 심판이 위험하다고 보면 멈춘다. 쓰러진 상대 머리에 니킥 금지. 공방 없이 버티면 심판이 클린치를 떼거나 스탠드업시킨다.</p>
<p class="kb">키보드: WASD 이동 · 방향키 RS · J/I/K/L = X/Y/A/B · U/O = LB/RB · Shift = LT · Space = RT · Q/E = 스틱 클릭 · C = BACK · Esc = START</p></div>`;

// 태블릿·휴대폰(터치)에서는 패드 설명이 길어 맨 아래 터치 설명까지 스크롤해야 했다: 터치 설명을 맨 위로 올린다
const HELP_TOUCH = (() => { const m = HELP_HTML.match(/<h3>터치 \(태블릿\)<\/h3>[\s\S]*?(?=<h3>)/); return m ? HELP_HTML.replace(m[0], '').replace('<div class="help">', '<div class="help">' + m[0]) : HELP_HTML; })();
// ---------- 시작 ----------
Input.init(); Touch.init(); Net.init();
const game = new Game();
window.__mma = game;
let _last = -1;
// 화질 자동 조절: 화면이 초당 48프레임을 못 따라가면(평균 간격 21ms 초과가 3초 이어지면) 해상도 배율을 한 단계씩 낮춘다(2 → 1.5 → 1.25 → 1).
// 태블릿에서 프레임이 끊기면 동작을 아무리 매끄럽게 만들어도 뚝뚝 끊겨 보인다. 백그라운드·일시 멈춤(간격 0.5초 이상)은 재지 않는다
const PERF = { ema: 16.7, slow: 0, steps: [1.5, 1.25, 1] };
function perfWatch(ms) {
  if (document.hidden || ms > 500) return;
  PERF.ema += (ms - PERF.ema) * .05;
  PERF.slow = PERF.ema > 21 ? PERF.slow + ms : 0;
  if (PERF.slow < 3000) return;
  const r = game.renderer, nx = PERF.steps.find(s => s < r.getPixelRatio() - .01);
  if (nx) { r.setPixelRatio(nx); r.setSize(innerWidth, innerHeight); }
  PERF.slow = 0; PERF.ema = 16.7;
}
// 첫 프레임의 rAF 시각은 스크립트가 끝난 시각보다 이를 수 있다: 빼면 dt가 음수가 되고, 페이지가 늦게 뜨는 기기(-1초 안팎)에서는 팔 좌표가 NaN이 되어 몇 초 뒤 오류로 게임이 멈췄다.
// 첫 프레임은 1/60초로 치고, 시간이 흐르지 않은 프레임은 건너뛴다. 다음 프레임을 먼저 예약해 한 번의 오류로 화면이 굳지 않게 한다
function loop(now) {
  requestAnimationFrame(loop);
  const ms = _last < 0 ? 1000 / 60 : now - _last; if (ms <= 0) return; _last = now;
  perfWatch(ms);
  game.fnow = now; Input.poll(); try { game.frame(Math.min(.05, ms / 1000)); } finally { Input.endFrame(); }
}
requestAnimationFrame(loop);
// 초대 링크(#r1234)로 열면 바로 그 방에 들어간다
{
  const m = /^#r(\d{4})$/.exec(location.hash);
  if (m && Net.mode === 'p2p') { history.replaceState(null, '', location.pathname + location.search); game.menu.codeIn = m[1]; game.menu.joinRoom(); }
}
// 와이파이가 끊기거나 다시 붙으면 열려 있는 메뉴를 다시 그려 온라인 대전 표시를 바꾼다
for (const ev of ['online', 'offline']) addEventListener(ev, () => { if (game.menu.open) game.menu.render(); });
