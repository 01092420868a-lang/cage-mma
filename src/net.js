'use strict';
// ---------- 온라인 2인 대전 (claude.ai 아티팩트의 room 기능) ----------
// 방 번호(4자리)로 같은 named room에 들어간다. 호스트가 경기를 계산하고(권위), 참가자는 입력만 보낸다.
// 둘 다 presence(약 30회/초로 합쳐 보내짐, 4KB 이하)만 쓴다. presence는 뷰어 권한으로도 보낼 수 있다.
// 받은 데이터는 상대가 보낸 것이라 믿지 않는다: 글자는 textContent로만 넣고, 숫자는 범위를 자른다.
// claude.ai 밖(GitHub Pages 등)에서 열면 room 대신 P2P(WebRTC, PeerJS)로 붙는다. 계정이 필요 없다.
const NET_V = 1;
// ---- P2P 전송: room 핸들과 같은 모양(presence / onPeers / leave)으로 감싼다 ----
// 신호 교환은 PeerJS 공개 서버(0.peerjs.com), 연결 후 데이터는 두 기기 사이로 직접 오간다.
// 주소 뒤 ?peer=host:port 로 신호 서버를 바꿀 수 있다(시험용 로컬 서버).
const P2P = {
  ok() { return typeof RTCPeerConnection === 'function'; },
  lib() {
    if (window.Peer) return Promise.resolve();
    return this._lp || (this._lp = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'src/vendor/peerjs.min.js'; sc.onload = res; sc.onerror = () => { this._lp = null; rej({ code: 'lib' }); }; document.head.appendChild(sc); }));
  },
  opts() {
    const o = { debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] } };
    const m = /[?&]peer=([\w.-]+):(\d+)/.exec(location.search);
    if (m) Object.assign(o, { host: m[1], port: +m[2], path: '/', secure: location.protocol === 'https:' });
    return o;
  },
  async join(code, role) {
    await this.lib();
    const id = 'cage-mma-' + NET_V + '-' + code;
    const peer = role === 'host' ? new window.Peer(id, this.opts()) : new window.Peer(this.opts());
    let conn = null, mine = {}, theirs = null, cb = null, ecb = null, dead = false, lastRx = 0;
    const emit = () => cb && cb({ peers: conn && conn.open && theirs ? [{ peer: conn.peer, sameTab: false, presence: theirs }] : [] });
    const send = m => { if (conn && conn.open) try { conn.send(m); } catch (e) { } };
    const wire = c => {
      conn = c;
      c.on('open', () => { lastRx = performance.now(); send({ full: 1, p: mine }); emit(); });
      c.on('data', d => {
        lastRx = performance.now();
        if (!d || typeof d !== 'object' || !d.p || typeof d.p !== 'object' || Array.isArray(d.p)) return;
        theirs = d.full ? Object.assign({}, d.p) : Object.assign(theirs || {}, d.p); emit();
      });
      c.on('close', () => { if (conn === c) { conn = null; theirs = null; emit(); } });
      c.on('error', () => { });
    };
    await new Promise((res, rej) => {
      setTimeout(() => { if (!peer.open) { try { peer.destroy(); } catch (e) { } rej({ code: 'network' }); } }, 10000);
      peer.on('open', () => { if (role === 'guest') wire(peer.connect(id, { reliable: true, serialization: 'json' })); res(); });
      peer.on('error', e => {
        const t = e && e.type;
        const code = t === 'unavailable-id' ? 'taken' : t === 'peer-unavailable' ? 'notfound' : t === 'browser-incompatible' ? 'browser' : t === 'network' || t === 'server-error' || t === 'socket-error' ? 'network' : t || 'error';
        if (ecb) ecb({ code }); else rej({ code });
      });
    });
    peer.on('connection', c => { if (role !== 'host' || (conn && conn.open)) { c.on('open', () => c.close()); return; } wire(c); });
    peer.on('disconnected', () => { if (!dead) try { peer.reconnect(); } catch (e) { } });
    // 상대가 탭을 닫으면 WebRTC는 한참 뒤에야 끊김을 알린다: 1초마다 신호, 6초 조용하면 끊긴 것으로
    const hb = setInterval(() => {
      if (dead) return clearInterval(hb);
      if (!conn || !conn.open) return;
      send({ k: 1 });
      if (performance.now() - lastRx > 6000) { const c = conn; conn = null; theirs = null; try { c.close(); } catch (e) { } emit(); }
    }, 1000);
    return {
      p2p: true,
      presence(o) { Object.assign(mine, o); send({ p: o }); return Promise.resolve(); },
      onPeers(f, ef) { cb = f; ecb = ef; emit(); return () => { cb = ecb = null; }; },
      async leave() { dead = true; try { conn && conn.close(); } catch (e) { } try { peer.destroy(); } catch (e) { } },
    };
  },
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Net = {
  room: null, ready: false, r: null, role: null, code: '', status: '', other: null,
  pad: null, inp: null, inC: null, flC: 0, flQ: [], sendT: 0, evq: [], evId: 0, lastEv: 0, snap: null, myC: new Array(16).fill(0), myFl: 0,
  init() {
    this.pad = new Pad('net', -1); this.pad.id = '온라인';
    // 호스트에서 난 소리를 참가자에게도 들려주려고 기록한다
    for (const n of ['hit', 'block', 'whoosh', 'thud', 'bell', 'crowd']) if (typeof SFX[n] === 'function') { const o = SFX[n].bind(SFX); SFX[n] = (...a) => { const r = o(...a); this.rec('sfx', n, ...a.filter(v => typeof v === 'number')); return r; }; }
    const c = window.claude;
    // claude.ai 아티팩트 안에서는 room, 그 밖(직접 연 페이지)에서는 P2P
    if (!c || typeof c.use !== 'function') { this.mode = P2P.ok() ? 'p2p' : null; this.status = this.mode ? 'ok' : 'none'; return; }
    this.mode = 'room'; this.status = 'wait';
    c.use('room').then(r => { this.room = r; this.status = r ? 'ok' : 'none'; }).catch(() => { this.status = 'none'; });
  },
  usable() { return this.mode === 'p2p' || !!this.room; },
  async open(role, code) {
    await this.leave();
    this.role = role; this.code = code; this.other = null; this.snap = null; this.inp = null; this.inC = null; this.flC = 0; this.lastEv = 0; this.evq = []; this.evId = 0;
    try { this.r = this.mode === 'p2p' ? await P2P.join(code, role) : await this.room.join('mma-' + code); }
    catch (e) { this.role = null; return e && e.code || 'error'; }
    this.r.presence({ role, v: NET_V });
    this.offP = this.r.onPeers(ch => this.onPeers(ch), e => this.lost(e && e.code));
    return null;
  },
  async leave() {
    if (this.offP) { this.offP(); this.offP = null; }
    if (this.r) { const r = this.r; this.r = null; try { await r.leave(); } catch (e) { } }
    this.role = null; this.other = null; this.snap = null;
  },
  // 상대 찾기: 나와 다른 역할을 가진 첫 사람
  onPeers(ch) {
    const want = this.role === 'host' ? 'guest' : 'host';
    const p = ch.peers.find(q => !q.sameTab && q.presence && q.presence.role === want);
    if (!p) { if (this.other) this.lost('left'); return; }
    if (p.presence.v !== NET_V) { game.toast('상대와 게임 버전이 달라요. 둘 다 새로고침하세요'); return; }
    const first = !this.other || this.other !== p.peer; this.other = p.peer;
    if (this.role === 'host') { this.inp = p.presence.in || null; if (first) game.netStart('host'); }
    else { const s = p.presence.s; if (s && (!this.snap || s.q !== this.snap.q)) { this.snap = s; if (first || game.netMode !== 'guest') game.netStart('guest'); } }
  },
  lost(why) {
    if (!this.role) return;
    const was = !!this.other; this.other = null;
    if (game.netMode) { game.toast(why === 'left' ? '상대가 나갔어요' : '연결이 끊겼어요'); game.netEnd(); }
    else if (!was && why && why !== 'left') {
      game.toast(Net.why(why));
      if (game.menu.open && /^on(wait|host)$/.test(game.menu.scr)) { this.leave(); game.menu.show('online'); }
    }
  },
  why(c) {
    return ({ notfound: '그 번호의 방이 없어요. 번호를 다시 확인하세요', taken: '방 번호가 겹쳤어요. 다시 만들어 주세요', network: '연결 서버에 닿지 못했어요. 인터넷 연결을 확인하세요', browser: '이 브라우저는 P2P 연결을 지원하지 않아요', lib: '온라인 모듈을 불러오지 못했어요' })[c] || '연결 실패: ' + c;
  },
  // --- 호스트: 원격 입력을 가상 패드로 ---
  pollRemote() {
    const p = this.pad; p.latch(); p.b.fill(0);
    const s = this.inp; if (!s) { p.ax.fill(0); return; }
    const h = s.h | 0, c = Array.isArray(s.c) ? s.c : [];
    if (!this.inC) this.inC = c.slice(0, 16).map(v => v | 0);
    for (let i = 0; i < 16; i++) {
      if (h & (1 << i)) p.b[i] = 1;
      const n = c[i] | 0; if (n > this.inC[i]) { this.pend = this.pend || new Array(16).fill(0); this.pend[i] += Math.min(3, n - this.inC[i]); this.inC[i] = n; }
    }
    // 새로 눌린 버튼: 이전 프레임에 안 눌려 있었으면 이번 프레임에 누른 것으로, 눌려 있었으면 한 프레임 떼고 다음에
    if (this.pend) for (let i = 0; i < 16; i++) if (this.pend[i] > 0) { if (p.pb[i] > .5) p.b[i] = 0; else { p.b[i] = 1; this.pend[i]--; } }
    const a = Array.isArray(s.a) ? s.a : [];
    for (let i = 0; i < 4; i++) p.ax[i] = clamp(+a[i] || 0, -1, 1);
    // RS 튕기기는 30회/초 합치기에 묻힐 수 있어 횟수로 받는다
    const fl = s.f | 0; if (fl > this.flC && RSDIR[s.fd]) { this.flQ.push(s.fd); this.flC = fl; }
    if (this.flQ.length) { const d = RSDIR[this.flQ[0]]; this.flN = (this.flN || 0) + 1; if (this.flN === 1) { p.ax[2] = 0; p.ax[3] = 0; } else { p.ax[2] = d[0]; p.ax[3] = d[1]; if (this.flN >= 3) { this.flQ.shift(); this.flN = 0; } } }
  },
  // --- 참가자: 내 입력을 presence로 ---
  sendInput(dev) {
    if (!this.r || !dev) return;
    let h = 0; for (let i = 0; i < 16; i++) { if (dev.b[i] > .5) h |= 1 << i; if (dev.pressed(i)) this.myC[i]++; }
    const fd = dev.rsFlick(); if (fd) { this.myFl++; this.myFd = fd; }
    const a = [0, 1, 2, 3].map(i => Math.round(dev.ax[i] * 100) / 100);
    const k = h + '|' + this.myC.join(',') + '|' + a.join(',') + '|' + this.myFl;
    if (k === this.lastK) return; this.lastK = k;
    this.r.presence({ in: { h, c: this.myC.slice(), a, f: this.myFl, fd: this.myFd || null, kind: dev.kind } }).catch(() => { });
  },
  // --- 호스트: 경기 상태를 presence로 ---
  rec(type, ...a) { if (this.role !== 'host' || !game.netMode) return; this.evq.push([++this.evId, type, ...a]); if (this.evq.length > 14) this.evq.shift(); },
  sendSnap(g, dt) {
    if (!this.r || !this.other) return;
    this.sendT -= dt; if (this.sendT > 0) return; this.sendT = 1 / 30;
    const R = v => Math.round(v * 1000);
    const fs = f => ({ J: f.J.flatMap(v => [R(v.x), R(v.y), R(v.z)]), hp: ['head', 'body', 'legs'].map(k => Math.round(f.hp[k])), cap: ['head', 'body', 'legs'].map(k => Math.round(f.cap[k])), st: Math.round(f.stam), sm: Math.round(f.stamMax), ij: [...f.inj.br, ...f.inj.jt].map(Math.round), s: f.state, rk: f.rockT > 0 ? 1 : 0, y: Math.round(f.yaw * 100) / 100, p: [R(f.pos.x), R(f.pos.z)] });
    const gr = g.gr, gf = g.F[1];
    const gi = gr ? { p: gr.pos, t: gr.top.idx, A: [R(gr.A.x), R(gr.A.z)],
      tr: gr.tr ? { w: gr.tr.who.idx, d: gr.tr.dir, n: gr.tr.def.n, t: Math.round(gr.tr.t * 100) / 100 } : null,
      se: gr.subE ? { a: gr.subE.atk.idx, n: gr.subE.d.n } : null,
      // 심리전에서 아직 공개되지 않은 선택은 참가자 자신의 것만 보낸다
      sb: (sg => sg ? { k: sg.kind, a: sg.atk.idx, n: sg.d.n, x: +sg.x.toFixed(3), na: sg.na, nd: sg.nd,
        pa: +sg.pa.toFixed(3), pd: +sg.pd.toFixed(3), wa: +sg.wa.toFixed(3), wd: +sg.wd.toFixed(3), ov: sg.ov ? 1 : 0,
        bt: +(sg.bt / RPS_BEAT).toFixed(2), nb: sg.nb, la: sg.last ? sg.last.a : '', ld: sg.last ? sg.last.d : '', ldx: sg.last ? +sg.last.dx.toFixed(2) : 0,
        mc: sg.atk === gf ? sg.ca : sg.def === gf ? sg.cd : '' } : null)(gr.struggle()) } : null;
    const kind = this.inp && this.inp.kind;
    const s = { q: (this.q = (this.q || 0) + 1), ph: g.phase, pt: Math.round(g.phaseT * 10) / 10, tm: Math.round(g.timer * 10) / 10, rd: g.round, n: g.cfg.rounds, F: g.F.map(fs), g: gi, e: this.evq,
      L: kind === 'touch' ? g.touchLayout(gf) : null, cx: kind !== 'touch' ? g.ctxFor(gf) : null, tele: g.cfg.tele ? 1 : 0 };
    if (g.phase === 'over' && g.result) {
      const r = g.result; s.res = { w: r.w ? r.w.idx : -1, m: r.method, d: r.detail || '', r: r.round, t: Math.round(r.time) };
      s.stt = g.F.map(f => f.stats);
    }
    this.r.presence({ s }).catch(e => { if (e && e.code === 'invalid_argument') { s.e = []; s.cx = null; this.r.presence({ s }).catch(() => { }); } });
  },
};
