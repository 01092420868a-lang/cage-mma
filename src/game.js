'use strict';
// ---------- 경기 진행, 렌더링, HUD, 메뉴 ----------
const $ = id => document.getElementById(id);
const DIFF_N = { easy: '쉬움', normal: '보통', hard: '어려움' };
const CAM_N = { shoulder: '3인칭', fp: '1인칭', broadcast: '중계 시점', split: '분할 3인칭', splitfp: '분할 1인칭' };

class Game {
  constructor() {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    $('view').appendChild(r.domElement);
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color(0x16181d); s.fog = new THREE.Fog(0x16181d, 14, 34);
    s.add(new THREE.HemisphereLight(0xdfe6ff, 0x2a2620, .6));
    const dl = new THREE.DirectionalLight(0xffffff, 1.15); dl.position.set(3, 9, 4); dl.castShadow = true;
    dl.shadow.mapSize.set(2048, 2048); const sc = dl.shadow.camera; sc.left = sc.bottom = -6; sc.right = sc.top = 6; sc.near = 1; sc.far = 25;
    dl.shadow.bias = -.0005; s.add(dl);
    const fill = new THREE.DirectionalLight(0x9fb4ff, .35); fill.position.set(-5, 4, -3); s.add(fill);
    // 임시 경기장 (옥타곤 디자인은 마지막 단계)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: .95 }));
    floor.rotation.x = -PI / 2; floor.receiveShadow = true; s.add(floor);
    const R = ARENA_APO / Math.cos(PI / 8);
    const mat = new THREE.Mesh(new THREE.CircleGeometry(R, 8), new THREE.MeshStandardMaterial({ color: 0x4b5058, roughness: .9 }));
    mat.rotation.x = -PI / 2; mat.rotation.z = 0; mat.position.y = .002; mat.receiveShadow = true; s.add(mat);
    const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; pts.push(new V3(Math.cos(a) * R, .01, -Math.sin(a) * R)); }
    s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xbfc6d0 })));
    this.F = [new Fighter(this, 0, { name: '레드', col: 0xd23a2e, css: '#e5483b' }), new Fighter(this, 1, { name: '블루', col: 0x2e6bd2, css: '#4a86ea' })];
    this.rigs = [new CamRig(62), new CamRig(62)];
    this.fx = []; const fxg = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(fxg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; s.add(m); this.fx.push({ m, t: 1 }); }
    this.time = 0; this.dt = 1 / 60; this.shake = 0; this.hitstop = 0; this.slowmo = 0;
    this.gr = null; this.phase = 'none'; this.paused = false; this.rounds = []; this.round = 1;
    this.opts = { diff: 'normal', rounds: 3, rtime: 120, tele: true, vibe: true };
    this.menu = new Menu(this);
    addEventListener('resize', () => r.setSize(innerWidth, innerHeight));
    this.startAttract();
  }
  // ---- 경기 ----
  startAttract() { this.newMatch({ mode: 'attract', ctrl: ['ai', 'ai'], diff: 'hard', rounds: 1, rtime: 90, tele: true }); this.menu.show('title'); }
  newMatch(cfg) {
    this.cfg = cfg; this.paused = false;
    const F = this.F;
    F.forEach((f, i) => {
      f.resetMatch();
      if (cfg.ctrl[i] === 'ai') f.ai = new AI(f, cfg.diff); else { f.ai = null; f.pad = cfg.ctrl[i]; }
    });
    F[0].name = cfg.mode === 'attract' ? 'CPU 레드' : 'P1'; F[1].name = cfg.mode === 'cpu' ? 'CPU' : cfg.mode === '2p' ? 'P2' : 'CPU 블루';
    this.camModes = cfg.mode === '2p' ? ['broadcast', 'split', 'splitfp'] : cfg.mode === 'cpu' ? ['shoulder', 'fp', 'broadcast'] : ['broadcast'];
    this.camMode = this.camModes[0];
    this.round = 1; this.rounds = []; this.result = null;
    $('hud').classList.toggle('on', cfg.mode !== 'attract');
    this.startRound();
  }
  startRound() {
    this.endGrapple();
    this.F[0].place(0, -1.5, 0); this.F[1].place(0, 1.5, PI);
    this.F.forEach(f => f.kdRound = 0);
    this.timer = this.cfg.rtime; this.phase = 'intro'; this.phaseT = 0;
    this.rounds[this.round - 1] = { s: [0, 1].map(() => ({ score: 0, thr: 0, land: 0, ctrl: 0 })) };
    this.flash(`${this.round}라운드`, 1.4); SFX.bell();
  }
  rs(f) { return this.rounds[this.round - 1].s[f.idx]; }
  canAct() { return this.phase === 'fight' && !this.paused; }
  endGrapple() {
    if (!this.gr) return; this.gr = null;
    for (const f of this.F) { f.gr = null; f.gs = null; f.cover = false; if (f.state === 'grapple') { f.state = 'stand'; f.pos.set(f.J[0].x, 0, f.J[0].z); f.startJB(.5); f.initFeet(); } }
  }
  startGrapple(top, bot, pos, A) {
    top.startJB(.45); bot.startJB(.5);
    this.gr = new Grapple(this, top, bot, pos, A);
  }
  takedown(a, o, kind) {
    const fw = fwdV(a.yaw, _c1);
    const A = { x: o.pos.x + fw.x * .3, z: o.pos.z + fw.z * .3, yaw: a.yaw + PI };
    const c = _c2.set(A.x, 0, A.z); arenaClamp(c, 1.0); A.x = c.x; A.z = c.z;
    const pos = kind === 'single' ? 'HALF' : (o.rockT > 0 || o.stam < 20 ? 'SIDE' : 'GUARD');
    a.stats.td++; this.rs(a).score += 6; this.event(a, '테이크다운!'); SFX.thud(); this.shake = .5;
    this.startGrapple(a, o, pos, A);
  }
  clinch(a, o) {
    const A = { x: (a.pos.x + o.pos.x) / 2, z: (a.pos.z + o.pos.z) / 2, yaw: a.yaw };
    this.event(a, '클린치'); this.startGrapple(a, o, 'CLINCH', A);
  }
  pounce(a, o) {
    const A = { x: o.rag.p[0].x, z: o.rag.p[0].z, yaw: a.yaw + PI };
    const c = _c2.set(A.x, 0, A.z); arenaClamp(c, 1.0); A.x = c.x; A.z = c.z;
    this.rs(a).score += 3; this.event(a, '파운딩 추격!');
    o.state = 'grapple';
    this.startGrapple(a, o, chance(.35) ? 'MOUNT' : 'SIDE', A);
    o.lockT = .8;
  }
  separate(gr, name) {
    const A = gr.A, cl = gr.pos === 'CLINCH';
    const tp = fl(A.x, A.z, A.yaw, 0, 0, cl ? -.6 : .8), bp = fl(A.x, A.z, A.yaw, 0, 0, cl ? .6 : -.5);
    const T = gr.top, B = gr.bot; this.gr = null;
    for (const [f, p] of [[T, tp], [B, bp]]) {
      f.gr = null; f.state = 'stand'; f.gs = null; f.cover = false; f.startJB(.5);
      f.pos.copy(p); arenaClamp(f.pos, .4); f.vel.set(0, 0, 0); f.lockT = .35;
    }
    for (const f of [T, B]) { f.yaw = Math.atan2(f.opp.pos.x - f.pos.x, f.opp.pos.z - f.pos.z); f.initFeet(); f.buildStand(); f.pose.copy(f.tp); }
    this.event(gr.top, name);
  }
  onKnockdown(f, att, why) {
    this.flash('넉다운!', 1.2); this.shake = 1; this.hitstop = .12; SFX.crowd(.8, 2);
  }
  finish(w, method, detail) {
    if (this.phase === 'over') return;
    const l = w.opp;
    this.phase = 'over'; this.phaseT = 0;
    this.result = { w, method, detail, round: this.round, time: this.cfg.rtime - this.timer };
    const wasGr = !!this.gr;
    if (this.gr) { this.gr = null; for (const f of this.F) { f.gr = null; f.gs = null; } }
    w.state = 'idle'; w.strike = null;
    if (wasGr || w.state === 'grapple') { w.pos.set(w.J[0].x, 0, w.J[0].z); w.startJB(.7); w.initFeet(); }
    if (method === 'SUB') l.state = 'tapped';
    if (method === 'KO') this.slowmo = 1.4;
    const txt = { KO: 'KO!', TKO: 'TKO!', SUB: '탭아웃!', DEC: '판정' }[method] || method;
    this.flash(txt, 2.5); SFX.crowd(1, 3); setTimeout(() => SFX.bell(), 250);
  }
  endRound() {
    this.phase = 'roundEnd'; this.phaseT = 0; SFX.bell();
    this.flash(`${this.round}라운드 종료`, 2);
    this.endGrapple();
    for (const f of this.F) { if (f.state === 'down') f.getUp(); f.strike = null; if (f.state !== 'ko' && f.state !== 'tapped') f.state = 'idle'; }
  }
  nextRound() {
    this.round++;
    for (const f of this.F) {
      for (const z of ['head', 'body', 'legs']) f.hp[z] = Math.min(100, f.hp[z] + 12);
      f.stamMax = Math.max(60, f.stamMax - 6); f.stam = f.stamMax;
    }
    this.startRound();
  }
  decide() {
    const tot = [0, 0];
    for (const r of this.rounds) {
      const a = r.s[0].score, b = r.s[1].score;
      if (Math.abs(a - b) < 3) { tot[0] += 10; tot[1] += 10; }
      else if (a > b) { tot[0] += 10; tot[1] += a - b > 55 ? 8 : 9; }
      else { tot[1] += 10; tot[0] += b - a > 55 ? 8 : 9; }
    }
    this.cards = tot;
    if (tot[0] === tot[1]) { this.phase = 'over'; this.phaseT = 0; this.result = { w: null, method: 'DRAW', round: this.round, time: this.cfg.rtime }; this.flash('무승부', 2.5); SFX.bell(); return; }
    this.finish(this.F[tot[0] > tot[1] ? 0 : 1], 'DEC', `${Math.max(...tot)}-${Math.min(...tot)}`);
  }
  // ---- 이펙트 ----
  hitFx(f, ji, pw, blocked) {
    const s = this.fx.find(x => x.t >= 1) || this.fx[0];
    s.t = 0; s.pw = pw; s.m.visible = true; s.m.position.copy(f.J[ji]);
    s.m.material.color.set(blocked ? 0x9cc4ff : pw > 9 ? 0xffd2a0 : 0xffffff);
    if (!blocked) { this.hitstop = Math.max(this.hitstop, clamp(pw / 160, .02, .09)); this.shake = Math.max(this.shake, clamp(pw / 18, .1, .9)); }
  }
  event(f, text, small) {
    const el = $('ev' + f.idx); el.textContent = text; el.style.color = f.css; el.classList.toggle('sm', !!small);
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  }
  flash(text, dur) {
    const el = $('flash'); el.textContent = text; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    el.style.animationDuration = (dur || 1.5) + 's';
  }
  // ---- 프레임 ----
  frame(rdt) {
    this.menu.update();
    const humans = this.F.filter(f => !f.ai);
    if (!this.menu.open) {
      for (const f of humans) {
        if (f.pad.pressed(BTN.START)) { this.menu.show('pause'); break; }
        if (f.pad.pressed(BTN.BACK)) { const i = this.camModes.indexOf(this.camMode); this.camMode = this.camModes[(i + 1) % this.camModes.length]; this.toast('시점: ' + CAM_N[this.camMode]); }
      }
    }
    this.paused = this.menu.open && this.cfg.mode !== 'attract';
    let dt = rdt;
    if (this.hitstop > 0) { this.hitstop -= rdt; dt *= .1; }
    if (this.slowmo > 0) { this.slowmo -= rdt; dt *= .3; }
    this.dt = dt;
    if (!this.paused) this.update(dt);
    this.render(rdt);
    this.hud();
  }
  update(dt) {
    this.time += dt; this.phaseT += dt;
    const F = this.F;
    if (this.phase === 'intro' && this.phaseT > 1.5) { this.phase = 'fight'; this.flash('파이트!', 1); }
    else if (this.phase === 'fight') { this.timer -= dt; if (this.timer <= 0) { this.timer = 0; this.endRound(); } }
    else if (this.phase === 'roundEnd' && this.phaseT > 3) { if (this.round < this.cfg.rounds) this.nextRound(); else this.decide(); }
    else if (this.phase === 'over' && this.phaseT > 4 && !this.menu.open) {
      if (this.cfg.mode === 'attract') this.newMatch(this.cfg); else this.menu.show('result');
    }
    for (const f of F) if (f.ai) f.ai.update(dt);
    if (this.gr) this.gr.update(dt);
    for (const f of F) if (f.state !== 'grapple') f.update(dt);
    // 몸 충돌
    const a = F[0], b = F[1];
    if (!this.gr && a.state !== 'down' && b.state !== 'down' && a.state !== 'ko' && b.state !== 'ko') {
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), mn = .58;
      if (d < mn && d > 1e-4) { const p = (mn - d) / 2 / d; a.pos.x -= dx * p; a.pos.z -= dz * p; b.pos.x += dx * p; b.pos.z += dz * p; }
    }
    for (const f of F) f.finalize(dt);
    this.checkHits();
    this.shake = Math.max(0, this.shake - dt * 3);
    for (const s of this.fx) if (s.t < 1) {
      s.t += dt / .18; const sc = .04 + s.t * (.12 + s.pw * .012);
      s.m.scale.setScalar(sc); s.m.material.opacity = (1 - s.t) * .85; if (s.t >= 1) s.m.visible = false;
    }
  }
  checkHits() {
    for (const a of this.F) {
      const st = a.strike; if (!st || st.hit || a.state !== 'stand') continue;
      if (!(st.t >= st.st * .75 && st.t <= st.st + st.ac)) continue;
      const o = a.opp; if (!['stand', 'shoot', 'stuffed', 'reach', 'sprawl'].includes(o.state)) continue;
      const [p, q, r] = a.strikeSeg(); const p0 = p.clone();
      let best = null; const want = st.tgt === 'leg' ? 'legs' : st.tgt;
      for (const [zn, za, zb, zr] of o.zones()) {
        const d = segDist(p0, q, za, zb);
        if (d < r + zr) { const pri = zn === want ? 0 : 1; if (!best || pri < best.pri) best = { zn, pri }; }
      }
      if (best) { st.hit = true; o.takeHit(a, st, best.zn); }
    }
  }
  render(rdt) {
    const W = innerWidth, H = innerHeight, r = this.renderer, F = this.F, m = this.camMode;
    if (m === 'split' || m === 'splitfp') {
      r.setScissorTest(true);
      for (let i = 0; i < 2; i++) {
        const rig = this.rigs[i]; rig.update(rdt, m === 'splitfp' ? 'fp' : 'shoulder', F[i], F[1 - i], this);
        rig.cam.aspect = (W / 2) / H; rig.cam.updateProjectionMatrix();
        r.setViewport(i * W / 2, 0, W / 2, H); r.setScissor(i * W / 2, 0, W / 2, H); r.render(this.scene, rig.cam);
      }
      r.setScissorTest(false);
    } else {
      const rig = this.rigs[0]; rig.update(rdt, m, m === 'broadcast' ? null : F[0], F[1], this);
      rig.cam.aspect = W / H; rig.cam.updateProjectionMatrix();
      r.setViewport(0, 0, W, H); r.render(this.scene, rig.cam);
    }
    $('split').style.display = m === 'split' || m === 'splitfp' ? 'block' : 'none';
  }
  toast(t) { const el = $('toast'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
  // ---- HUD ----
  hud() {
    if (!$('hud').classList.contains('on')) return;
    for (const f of this.F) {
      const el = $('pb' + f.idx);
      el.querySelector('.nm').textContent = f.name;
      const z = el.querySelectorAll('.dm b');
      z[0].style.width = clamp(f.hp.head, 0, 100) + '%'; z[1].style.width = clamp(f.hp.body, 0, 100) + '%'; z[2].style.width = clamp(f.hp.legs, 0, 100) + '%';
      el.querySelector('.st b').style.width = clamp(f.stam, 0, 100) + '%';
      el.querySelector('.st i').style[f.idx ? 'right' : 'left'] = f.stamMax + '%';
      el.classList.toggle('rock', f.rockT > 0);
    }
    const t = Math.max(0, Math.ceil(this.timer));
    $('tm').textContent = `${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}`;
    $('rnd').textContent = `${this.round}R / ${this.cfg.rounds}`;
    const gr = this.gr;
    $('posl').textContent = gr ? `${POS_NAME[gr.pos]} · ${gr.top.name} ${gr.pos === 'CLINCH' ? '주도' : gr.pos === 'BACK' ? '백' : '탑'}` : '';
    let tele = '';
    if (gr && gr.tr && this.cfg.tele && gr.tr.t > .3) tele = `${gr.tr.who.name} ${gr.tr.def.n}  <b>${ARROW[gr.tr.dir]}</b>`;
    if (gr && gr.subE) tele = `${gr.subE.atk.name}: ${gr.subE.d.n}!  <small>LT로 차단</small>`;
    $('tele').innerHTML = tele;
    this.drawSub();
    // 조작 힌트
    const humans = this.F.filter(f => !f.ai);
    $('hint0').innerHTML = humans[0] ? this.hintFor(humans[0]) : '';
    $('hint1').innerHTML = humans[1] ? this.hintFor(humans[1]) : '';
  }
  hintFor(f) {
    const gr = this.gr, k = (b, t) => `<span><kbd>${b}</kbd>${t}</span>`;
    if (this.phase !== 'fight') return '';
    if (gr && gr.sub) return gr.sub.atk === f ? k('RS', '상대 표식을 쫓아 잠그기') : k('RS', '붉은 범위에서 빠져나가기');
    if (gr) {
      const role = gr.role(f), tr = GT[gr.pos][role] || {}, sb = (SUBS[gr.pos] || {})[role] || {}, dm = GS_DMG[gr.pos][role];
      let h = Object.keys(tr).map(d => k('RS' + ARROW[d], tr[d].n)).join('');
      h += Object.keys(sb).map(b => k('LT+' + b, sb[b].n)).join('');
      if (dm.punch) h += k('X/Y', '펀치'); if (dm.elbow) h += k('LB+X/Y', '엘보'); if (dm.knee) h += k('A/B', '니킥');
      return h + k('RT', '커버');
    }
    if (f.opp.state === 'down') return k('LT', '파운딩 추격');
    return k('X', '잽') + k('Y', '크로스') + k('LB+', '훅') + k('RB+', '어퍼') + k('A/B', '로킥') + k('LB+A/B', '하이킥') + k('RB+A/B', '팁/미들') + k('RT', '가드') + k('RS', '머리') + k('LT+A', '태클') + k('LT+Y', '클린치') + k('BACK', '시점');
  }
  drawSub() {
    const cv = $('subui'), gr = this.gr, s = gr && gr.sub;
    cv.style.display = s ? 'block' : 'none'; if (!s) return;
    const c = cv.getContext('2d'), W = cv.width, cx = W / 2, cy = W / 2, R = W * .36;
    c.clearRect(0, 0, W, W);
    const ang = a => a - PI / 2;
    c.lineCap = 'round';
    c.lineWidth = 16; c.strokeStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
    c.lineWidth = 18; c.strokeStyle = s.atk.css; c.globalAlpha = s.caught ? .95 : .6;
    c.beginPath(); c.arc(cx, cy, R, ang(s.aA - s.hw), ang(s.aA + s.hw)); c.stroke(); c.globalAlpha = 1;
    c.lineWidth = 10; c.strokeStyle = '#fff'; c.beginPath(); c.arc(cx, cy, R, ang(s.aD - .1), ang(s.aD + .1)); c.stroke();
    c.lineWidth = 4; c.strokeStyle = s.def.css; c.beginPath(); c.arc(cx, cy, R, ang(s.aD - .1), ang(s.aD + .1)); c.stroke();
    c.lineWidth = 8; c.strokeStyle = s.atk.css; c.beginPath(); c.arc(cx, cy, R * .62, -PI / 2, -PI / 2 + TAU * clamp(s.prog, 0, 1)); c.stroke();
    c.strokeStyle = s.def.css; c.beginPath(); c.arc(cx, cy, R * .48, -PI / 2, -PI / 2 + TAU * clamp(s.esc, 0, 1)); c.stroke();
    c.fillStyle = '#fff'; c.font = '600 15px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText(s.d.n, cx, cy - 4); c.font = '13px system-ui, sans-serif'; c.fillStyle = 'rgba(255,255,255,.75)';
    c.fillText(s.caught ? '잠기는 중' : '빠져나가는 중', cx, cy + 16);
  }
}

// ---------- 메뉴 ----------
class Menu {
  constructor(g) { this.g = g; this.open = false; this.scr = null; this.sel = 0; this.join = [null, null]; this.el = $('menu'); }
  show(scr) { this.scr = scr; this.sel = 0; this.open = true; this.join = [null, null]; this.el.classList.add('on'); this.render(); }
  hide() { this.open = false; this.el.classList.remove('on'); }
  items() {
    const o = this.g.opts;
    switch (this.scr) {
      case 'title': return [
        { t: 'CPU와 대전', a: () => this.startCPU() }, { t: '2P 로컬 대전', a: () => this.show('join') },
        { t: '난이도', v: DIFF_N[o.diff], l: d => o.diff = ['easy', 'normal', 'hard'][(['easy', 'normal', 'hard'].indexOf(o.diff) + d + 3) % 3] },
        { t: '라운드', v: o.rounds + '라운드', l: d => o.rounds = [1, 3, 5][([1, 3, 5].indexOf(o.rounds) + d + 3) % 3] },
        { t: '라운드 시간', v: `${o.rtime / 60 | 0}:${String(o.rtime % 60).padStart(2, '0')}`, l: d => o.rtime = [90, 120, 180, 300][([90, 120, 180, 300].indexOf(o.rtime) + d + 4) % 4] },
        { t: '전환 방향 표시', v: o.tele ? '켜기' : '끄기', l: () => o.tele = !o.tele },
        { t: '진동', v: o.vibe ? '켜기' : '끄기', l: () => { o.vibe = !o.vibe; Input.vibe = o.vibe; } },
        { t: '조작법', a: () => this.show('help') }];
      case 'pause': return [{ t: '계속', a: () => this.hide() }, { t: '다시 시작', a: () => { this.hide(); this.g.newMatch(this.g.cfg); } }, { t: '조작법', a: () => { this.back = 'pause'; this.show('help'); } }, { t: '메인 메뉴', a: () => this.g.startAttract() }];
      case 'result': return [{ t: '재대결', a: () => { this.hide(); this.g.newMatch(this.g.cfg); } }, { t: '메인 메뉴', a: () => this.g.startAttract() }];
      case 'help': return [{ t: '돌아가기', a: () => this.show(this.back || 'title') }];
      case 'join': return [{ t: '취소', a: () => this.show('title') }];
    }
    return [];
  }
  startCPU() {
    const o = this.g.opts, dev = this.lastDev || Input.kb;
    this.hide(); this.g.newMatch({ mode: 'cpu', ctrl: [dev, 'ai'], diff: o.diff, rounds: o.rounds, rtime: o.rtime, tele: o.tele });
  }
  devices() { return [...Input.connectedPads(), Input.kb]; }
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
    if (back) { if (this.scr === 'pause') this.hide(); else if (this.scr === 'help') this.show(this.back || 'title'); }
    if (nav || ok || back) this.render();
    if (this.scr === 'title') this.renderPads();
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
      this.g.newMatch({ mode: '2p', ctrl: [this.join[0], this.join[1]], diff: o.diff, rounds: o.rounds, rtime: o.rtime, tele: o.tele });
    }
  }
  renderPads() {
    const el = $('pads'); if (!el) return;
    const pads = Input.connectedPads();
    const t = pads.length ? pads.map(p => `패드 ${p.index + 1}: ${p.id.replace(/\(.*?\)/g, '').trim().slice(0, 28)}`).join(' · ') : '패드가 안 보이면 아무 버튼이나 눌러 보세요. 키보드로도 할 수 있어요.';
    if (el.textContent !== t) el.textContent = t;
  }
  render() {
    const g = this.g, it = this.items();
    let h = '';
    if (this.scr === 'title') h += `<h1>CAGE <em>MMA</em></h1><p class="sub">타격, 레슬링, 서브미션. 패드 하나로 다 한다.</p>`;
    if (this.scr === 'pause') h += `<h2>일시정지</h2>`;
    if (this.scr === 'result') h += this.resultHTML();
    if (this.scr === 'help') h += HELP_HTML;
    if (this.scr === 'join') {
      h += `<h2>2P 로컬 대전</h2><p class="sub">각자 패드의 A 버튼을 누르세요 (키보드는 Enter).</p><div class="slots">` +
        [0, 1].map(i => `<div class="slot p${i}"><b>P${i + 1}</b><span>${this.join[i] ? (this.join[i].kind === 'kb' ? '키보드' : '패드 ' + (this.join[i].index + 1)) : '대기 중…'}</span></div>`).join('') + '</div>';
    }
    h += '<ul>' + it.map((x, i) => `<li class="${i === this.sel ? 'sel' : ''}" data-i="${i}"><span>${x.t}</span>${x.v !== undefined ? `<em>‹ ${x.v} ›</em>` : ''}</li>`).join('') + '</ul>';
    if (this.scr === 'title') h += `<p id="pads" class="pads"></p>`;
    this.el.innerHTML = `<div class="panel ${this.scr}">${h}</div>`;
    this.el.querySelectorAll('li').forEach(li => li.onclick = () => { this.sel = +li.dataset.i; const x = this.items()[this.sel]; this.lastDev = this.lastDev || Input.kb; if (x.a) x.a(); else if (x.l) x.l(1); if (this.open) this.render(); });
    if (this.scr === 'title') this.renderPads();
  }
  resultHTML() {
    const g = this.g, r = g.result; if (!r) return '';
    const M = { KO: 'KO', TKO: 'TKO', SUB: '서브미션', DEC: '판정', DRAW: '무승부' };
    const t = Math.round(r.time), tt = `${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}`;
    let h = r.w ? `<h2 style="color:${r.w.css}">${r.w.name} 승리</h2>` : `<h2>무승부</h2>`;
    h += `<p class="sub">${M[r.method] || r.method}${r.detail ? ' (' + r.detail + ')' : ''} · ${r.round}라운드 ${tt}</p>`;
    const [a, b] = g.F, row = (n, x, y) => `<tr><td>${x}</td><th>${n}</th><td>${y}</td></tr>`;
    h += `<table class="stats"><tr><td style="color:${a.css}">${a.name}</td><th></th><td style="color:${b.css}">${b.name}</td></tr>` +
      row('유효타 / 시도', `${a.stats.land} / ${a.stats.thr}`, `${b.stats.land} / ${b.stats.thr}`) +
      row('넉다운', a.stats.kd, b.stats.kd) + row('테이크다운', `${a.stats.td} / ${a.stats.tda}`, `${b.stats.td} / ${b.stats.tda}`) +
      row('스윕', a.stats.sweep, b.stats.sweep) + row('서브미션 시도', a.stats.sub, b.stats.sub) +
      row('남은 체력(머리)', Math.max(0, a.hp.head | 0), Math.max(0, b.hp.head | 0)) + '</table>';
    return h;
  }
}
const HELP_HTML = `<h2>조작법</h2><div class="help">
<h3>스탠딩</h3><p><kbd>LS</kbd> 이동 (위 = 상대 쪽) · <kbd>LS 클릭</kbd> 대시 · <kbd>RS</kbd> 머리 움직임(슬립·덕·스웨이) · <kbd>RS 클릭</kbd> 스탠스 전환</p>
<p><kbd>X</kbd> 잽 · <kbd>Y</kbd> 크로스 · <kbd>LB</kbd>+X/Y 훅 · <kbd>RB</kbd>+X/Y 어퍼컷 · RS 아래로 숙이고 펀치 = 바디샷</p>
<p><kbd>A</kbd>/<kbd>B</kbd> 로킥 · <kbd>LB</kbd>+A/B 하이킥 · <kbd>RB</kbd>+A 팁킥 · <kbd>RB</kbd>+B 미들킥</p>
<p><kbd>RT</kbd> 가드 (맞기 직전에 누르면 패리, 로킥 직전이면 체크)</p>
<p><kbd>LT</kbd>+<kbd>A</kbd> 더블렉 · <kbd>LT</kbd>+<kbd>X</kbd> 싱글렉 · <kbd>LT</kbd>+<kbd>Y</kbd> 클린치 · 상대 태클 순간 <kbd>LT</kbd> = 스프롤 · 다운된 상대에게 <kbd>LT</kbd> = 추격</p>
<h3>클린치·그라운드</h3><p><kbd>RS</kbd> 튕기기 = 포지션 전환. 상대가 전환할 때 같은 방향으로 튕기면 막는다 (틀리면 잠깐 묶임)</p>
<p><kbd>X</kbd>/<kbd>Y</kbd> 펀치 · <kbd>LB</kbd>+X/Y 엘보 · <kbd>A</kbd>/<kbd>B</kbd> 니킥(클린치) · <kbd>RT</kbd> 커버</p>
<p><kbd>LT</kbd>+버튼 = 서브미션. 상대가 걸어올 때 <kbd>LT</kbd>를 눌러 차단. 걸리면 RS로 원 위의 표식을 쫓거나 피한다</p>
<h3>기타</h3><p><kbd>BACK</kbd> 시점 전환 · <kbd>START</kbd> 일시정지</p>
<p class="kb">키보드: WASD 이동 · 방향키 RS · J/I/K/L = X/Y/A/B · U/O = LB/RB · Shift = LT · Space = RT · Q/E = 스틱 클릭 · C = BACK · Esc = START</p></div>`;

// ---------- 시작 ----------
Input.init();
const game = new Game();
window.__mma = game;
let _last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - _last) / 1000); _last = now;
  Input.poll(); game.frame(dt); Input.endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
