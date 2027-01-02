'use strict';
// ---------- 온라인 2인 대전 (claude.ai 아티팩트의 room 기능) ----------
// 방 번호(4자리)로 같은 named room에 들어간다. 호스트가 경기를 계산하고(권위), 참가자는 입력만 보낸다.
// 둘 다 presence(약 30회/초로 합쳐 보내짐, 4KB 이하)만 쓴다. presence는 뷰어 권한으로도 보낼 수 있다.
// 받은 데이터는 상대가 보낸 것이라 믿지 않는다: 글자는 textContent로만 넣고, 숫자는 범위를 자른다.
// claude.ai 밖(GitHub Pages 등)에서 열면 room 대신 P2P(WebRTC, PeerJS)로 붙는다. 계정이 필요 없다.
const NET_V = 1;
const NBW = 20, PRG = .3, PWT = .26, PWD = .02, PWK = .8, DGK = .8, PWH = .09, _n1 = new V3(), _n2 = new V3(), _n3 = new V3(), _n4 = new V3(), _n5 = new V3(), _nq = new QT();
// 보간·이어 가기·되돌리기는 관절마다 따로 섞으므로 팔다리가 크게 돌 때 뼈가 짧아졌다(0.25초 막히면 최대 0.29m). 관절 방향은 그대로 두고
//   골반에서 바깥쪽으로 뼈 길이만 마지막에 받은 자세(F)에 맞춘다. 원래 길이의 60%보다 짧게 눌린 뼈는 방향을 믿을 수 없어 다 늘리지 않는다(다 늘리면 무릎이 뒤집혀 튄다)
const NBT = [[J.CHE, J.PEL], [J.HEAD, J.CHE], [J.NOSE, J.HEAD], [J.SHL, J.CHE], [J.ELL, J.SHL], [J.HAL, J.ELL], [J.SHR, J.CHE], [J.ELR, J.SHR], [J.HAR, J.ELR], [J.HIPL, J.PEL], [J.KNL, J.HIPL], [J.FTL, J.KNL], [J.TOEL, J.FTL], [J.HIPR, J.PEL], [J.KNR, J.HIPR], [J.FTR, J.KNR], [J.TOER, J.FTR]], NBF = [J.FTL, J.TOEL, J.FTR, J.TOER];
function netBone(A, F) {
  const B = F && F.J; if (!B) return; const R = A.slice(), low = X => Math.min(...NBF.map(j => X[j * 3 + 1]));
  for (const [c, q] of NBT) { const a = c * 3, b = q * 3, x = R[a] - R[b], y = R[a + 1] - R[b + 1], z = R[a + 2] - R[b + 2], l = Math.hypot(x, y, z), L = Math.hypot(B[a] - B[b], B[a + 1] - B[b + 1], B[a + 2] - B[b + 2]), k = l > 1e-5 ? L / Math.max(l, L * .6) : 1;
    A[a] = A[b] + x * k; A[a + 1] = A[b + 1] + y * k; A[a + 2] = A[b + 2] + z * k; }
  // 길이를 맞추며 달라진 발 높이는 몸 전체를 올리거나 내려 맞춘다(발이 바닥 근처일 때)
  const lo = low(R), d = (lo - low(A)) * clamp((.2 - lo) / .1, 0, 1); for (let j = 0; j < NJ; j++) A[j * 3 + 1] += d;
}
const _netO = { J: null, p: null, ok: -1 }; // 게스트 보간 결과(선수 하나분)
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
        // 순서 없이 받는다(하나가 늦으면 뒤의 것까지 모두 기다리던 것을 없앤다): 늦게 온 옛 입력·옛 자세가 새 것을 덮지 않게 한다. 자세는 보간에 쓰므로 넘겨준다
        const o = theirs || {}, q = d.p; if (q.in && o.in && q.in.n < o.in.n) delete q.in;
        theirs = d.full ? Object.assign({}, o, q) : Object.assign({}, o, q); emit();
      });
      c.on('close', () => { if (conn === c) { conn = null; theirs = null; emit(); } });
      c.on('error', () => { });
    };
    await new Promise((res, rej) => {
      setTimeout(() => { if (!peer.open) { try { peer.destroy(); } catch (e) { } rej({ code: 'network' }); } }, 10000);
      peer.on('open', () => { if (role === 'guest') wire(peer.connect(id, { reliable: false, serialization: 'json' })); res(); });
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
      busy() { const c = conn && conn.dataChannel; return !!c && c.bufferedAmount > 12000; },
      presence(o) { Object.assign(mine, o); send({ p: o }); return Promise.resolve(); },
      onPeers(f, ef) { cb = f; ecb = ef; emit(); return () => { cb = ecb = null; }; },
      async leave() { dead = true; try { conn && conn.close(); } catch (e) { } try { peer.destroy(); } catch (e) { } },
    };
  },
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SFX_NET = ['hit', 'block', 'whoosh', 'thud', 'bell', 'crowd', 'check', 'rope', 'count', 'clap', 'gbrk', 'perf', 'pctr']; // 온라인 참가자에게 보내는 소리
const Net = {
  room: null, ready: false, r: null, role: null, code: '', status: '', other: null,
  pad: null, inp: null, inC: null, flC: 0, flQ: [], sendT: 0, evq: [], evId: 0, lastEv: 0, snap: null, myC: new Array(16).fill(0), myFl: 0,
  init() {
    this.pad = new Pad('net', -1); this.pad.id = '온라인';
    // 호스트에서 난 소리를 참가자에게도 들려주려고 기록한다
    for (const n of SFX_NET) if (typeof SFX[n] === 'function') { const o = SFX[n].bind(SFX); SFX[n] = (...a) => { const r = o(...a); this.rec('sfx', n, ...a.filter(v => typeof v === 'number')); return r; }; }
    const c = window.claude;
    // claude.ai 아티팩트 안에서는 room, 그 밖(직접 연 페이지)에서는 P2P
    if (!c || typeof c.use !== 'function') { this.mode = P2P.ok() ? 'p2p' : null; this.status = this.mode ? 'ok' : 'none'; return; }
    this.mode = 'room'; this.status = 'wait';
    c.use('room').then(r => { this.room = r; this.status = r ? 'ok' : 'none'; }).catch(() => { this.status = 'none'; });
  },
  usable() { return this.mode === 'p2p' || !!this.room; },
  async open(role, code) {
    await this.leave();
    this.role = role; this.code = code; this.other = null; this.snap = null; this.sb = []; this.sOff = null; this.evH = []; this.inp = null; this.inC = null; this.flC = 0; this.lastEv = 0; this.lastK = null; this.ld = null; this.dg = null; this.pw = null; this.sN = []; this.sW = .07; this.sX = null; this.rc = this.rcT = 0; this.sD = 0; this.pend = null; this.evq = []; this.evId = 0;
    try { this.r = this.mode === 'p2p' ? await P2P.join(code, role) : await this.room.join('mma-' + code); }
    catch (e) { this.role = null; return e && e.code || 'error'; }
    this.r.presence({ role, v: NET_V });
    // 들어왔다는 신호 하나가 사라지면 한참 시작이 안 된다: 상대를 찾을 때까지 0.5초마다 다시 알린다
    { const R = this.r; let j = 0; const t = setInterval(() => { if (this.r !== R || j > 240) return clearInterval(t); if (!this.other || j < 4) R.presence({ j: ++j }).catch(() => { }); }, 500); }
    this.offP = this.r.onPeers(ch => this.onPeers(ch), e => this.lost(e && e.code));
    return null;
  },
  async leave() {
    if (this.offP) { this.offP(); this.offP = null; }
    if (this.r) { const r = this.r; this.r = null; try { await r.leave(); } catch (e) { } }
    this.role = null; this.other = null; this.snap = null; this.sb = []; this.sOff = null; this.evH = [];
  },
  // 상대 찾기: 나와 다른 역할을 가진 첫 사람
  onPeers(ch) {
    const want = this.role === 'host' ? 'guest' : 'host';
    const p = ch.peers.find(q => !q.sameTab && q.presence && q.presence.role === want);
    if (!p) { if (this.other) this.lost('left'); return; }
    if (p.presence.v !== NET_V) { game.toast('상대와 게임 버전이 달라요. 둘 다 새로고침하세요'); return; }
    const first = !this.other || this.other !== p.peer; this.other = p.peer;
    if (this.role === 'host') { const n = p.presence.in || null; if (first || !n || !this.inp || !(n.n < this.inp.n)) { if (n && n !== this.inp && !(this.inp && n.n === this.inp.n)) this.rxAt = performance.now(); this.inp = n; } if (first) game.netStart('host'); }
    else { const s = p.presence.s; if (s && (!this.snap || s.q !== this.snap.q)) { if (!this.snap || first || !(s.q < this.snap.q)) this.snap = s; this.pushSnap(s); if (first || game.netMode !== 'guest') game.netStart('guest'); } }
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
    // 입력이 0.6초 넘게 끊기면 스틱과 누르고 있던 버튼을 놓은 것으로 본다(마지막 값대로 혼자 계속 걸어갔다)
    const old = s.n > 0 && performance.now() - (this.rxAt || 0) > 600; if (old) for (let i = 0; i < 16; i++) if (h & (1 << i)) p.b[i] = 0;
    for (let i = 0; i < 4; i++) p.ax[i] = old ? 0 : clamp(+a[i] || 0, -1, 1);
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
    // 바뀔 때만 한 번 보내면 그 하나가 사라졌을 때 스틱을 계속 밀고 있어도 호스트는 모른다(유실 25%에서 12번 밀어 8번 안 움직였다).
    //   누르고 있거나 막 바뀐 동안은 초당 30번, 가만히 있을 때는 5번 지금 상태를 되풀이해 보낸다. n은 순서 번호: 늦게 온 옛 입력을 버린다
    const now = performance.now(), chg = k !== this.lastK; if (chg) { this.lastK = k; this.inCh = now; }
    if (!chg && now - (this.inAt || 0) < (h || a[0] || a[1] || a[2] || a[3] || now - this.inCh < 400 ? 32 : 200)) return; this.inAt = now;
    this.inTs = this.inTs || new Float64Array(64); this.inTs[((this.inN || 0) + 1) & 63] = now;
    this.r.presence({ in: { n: (this.inN = (this.inN || 0) + 1), h, c: this.myC.slice(), a, f: this.myFl, fd: this.myFd || null, kind: dev.kind, kt: Roster.kit } }).catch(() => { });
  },
  // --- 게스트: 받은 관절을 호스트 시각 기준으로 보간 ---
  // 스냅샷은 초당 30번 오고 도착 간격이 들쭉날쭉하다. 가장 최근 것 쪽으로 지수 평활하면 새 것이 올 때마다 속도가 꺾여
  // 관절 가속이 실제보다 40% 컸다(모의 시험). 보낸 시각(ht)으로 줄 세워, 지금보다 조금(D) 이전 시각을 Catmull-Rom으로 보간한다.
  // D는 늦게 오거나 사라지는 만큼 스스로 늘고 준다(sW). 다음 스냅샷이 아직 없으면 마지막 속도로 이어 가다 서서히 멈춘다
  pushSnap(s) {
    if (typeof s.ht !== 'number' || !Array.isArray(s.F)) return;
    const now = performance.now() / 1000, ht = s.ht / 1000, sb = this.sb || (this.sb = []);
    if (sb.length && ht < sb[sb.length - 1].ht - 5) sb.length = 0; // 호스트 시계가 되돌아감(재시작)
    const F = s.F.slice(0, 2).map(d => d && Array.isArray(d.J) && d.J.length === NJ * 3 ? { J: d.J.map(v => clamp(+v || 0, -2e4, 2e4) / 1000), p: Array.isArray(d.p) ? [clamp(+d.p[0] || 0, -2e4, 2e4) / 1000, clamp(+d.p[1] || 0, -2e4, 2e4) / 1000] : null } : null);
    let i = sb.length; while (i > 0 && sb[i - 1].ht > ht) i--; if (i > 0 && sb[i - 1].ht === ht) return;
    const last = i > 0 && i === sb.length ? sb[i - 1].ht : null;
    // 바로 전 자세도 함께 온다: 그것이 사라졌거나 아직 안 왔으면 지금 채운다(유실 10%에서 발이 12cm 어긋나고 다리뼈가 6cm 늘어났다)
    { const v = s.pv, h1 = v && +v.t > 0 && +v.t < 300 ? ht - v.t / 1000 : null, a = h1 !== null && sb.length && h1 > sb[0].ht && Array.isArray(v.D) ? v.D : null;
      if (a && !sb.some(q => Math.abs(q.ht - h1) < .004)) { const P = F.map((f, q) => f && f.p && Array.isArray(a[q]) && a[q].length === NJ * 3 + 2 ? { J: f.J.map((x, j) => x - clamp(+a[q][j] || 0, -2e3, 2e3) / 1000), p: f.p.map((x, j) => x - clamp(+a[q][NJ * 3 + j] || 0, -2e3, 2e3) / 1000) } : null);
        if (P[0] && P[1]) { let k = i; while (k > 0 && sb[k - 1].ht > h1) k--; sb.splice(k, 0, { ht: h1, F: P }); i++; } } }
    sb.splice(i, 0, { ht, F }); while (sb.length > 12) sb.shift();
    const d = ht - now; if (this.sOff === null || d > this.sOff) this.sOff = d; else this.sOff += (d - this.sOff) * .02;
    // 이것이 오기 직전까지 버티려면 얼마나 이전 시각을 그려야 했나(늦게 온 몫 + 사라진 스냅샷 몫). 최근 60개에서 세 번째로 큰 값에 맞춘다: 한 번 막힌 것은 무시하고, 자주 사라지면 그만큼 여유를 둔다
    const N = this.sN || (this.sN = []); if (last !== null) { N.push(now + this.sOff - last); if (N.length > 60) N.shift(); }
    this.sW = clamp((N.length > 8 ? [...N].sort((a, b) => b - a)[2] : .06) + .008, .045, .14); this.sV = (this.sV || 0) + 1;
    if (!(this.sD > 0)) this.sD = .08;
  },
  // 지금 그리는 호스트 시각(보간이 안 되면 무한대: 받는 즉시)
  rt() { return this.sb && this.sb.length >= 2 && this.sOff !== null ? this.rc || performance.now() / 1000 + this.sOff - this.sD : Infinity; },
  // i번 선수의 보간된 관절(54개 숫자)과 위치를 out에 넣는다. 못 하면 false
  // 그리는 시각(rc)은 튀지 않는 시계다: 목표 시각과 어긋나면 빠르기를 ±20% 안에서 바꿔 따라잡는다. 전에는 지연이 바뀔 때마다 동작이 한 프레임씩 멈추거나 건너뛰었다.
  // 늦게 온 스냅샷 때문에 방금 그린 자세가 틀렸으면, 그 차이를 0.1초쯤에 걸쳐 속도까지 이어서 푼다(전에는 바로 새 자세로 튀었다)
  interp(i, out) {
    const sb = this.sb; if (!sb || sb.length < 2 || this.sOff === null) return false;
    const now = (game.fnow || performance.now()) / 1000;
    if (i === 0) {
      this.sD += (this.sW - this.sD) * (this.sW > this.sD ? .1 : .02); const tg = now + this.sOff - this.sD, dt = Math.min(.1, now - (this.rcT || now)); this.rcP = this.rc; this.rcT = now; this.rcD = dt;
      this.rc = !this.rc || Math.abs(tg - this.rc) > .3 ? tg : this.rc + dt * clamp(1 + (tg - this.rc) * 6, .8, 1.2);
    }
    if (!this.at(i, this.rc, out)) return false;
    const S = this.sX || (this.sX = [null, null]), n = NJ * 3, cur = out.p ? [...out.J, ...out.p] : null, dt = this.rcD; let q = S[i];
    if (!cur) { S[i] = null; return true; }
    if (!q || !(dt > 0) || dt > .09) { S[i] = { e: cur.map(() => 0), v: cur.map(() => 0), a: cur, b: cur, V: this.sV, dt: dt || .0167 }; out.J = out.J.slice(); netBone(out.J, sb[sb.length - 1].F[i]); return true; }
    if (q.V !== this.sV) { q.V = this.sV; const P = {}, Q = {};
      if (this.at(i, this.rcP, P) && this.at(i, this.rcP - .008, Q) && P.p && Q.p) { const A = [...P.J, ...P.p], B = [...Q.J, ...Q.p]; let m = 0;
        for (let j = 0; j < n + 2; j++) { const e = q.a[j] - A[j]; q.e[j] = e; q.v[j] = (q.a[j] - q.b[j]) / q.dt - (A[j] - B[j]) / .008; if (j < 3 || j >= n) m = Math.max(m, Math.abs(e)); }
        if (m > .9) { q.e.fill(0); q.v.fill(0); } } } // 라운드가 바뀌어 자리를 옮긴 것은 이어 붙이지 않는다
    const w = NBW, x = Math.exp(-w * dt); for (let j = 0; j < n + 2; j++) { const c = q.v[j] + w * q.e[j]; q.v[j] = (q.v[j] - w * c * dt) * x; q.e[j] = (q.e[j] + c * dt) * x; cur[j] += q.e[j]; }
    q.b = q.a; q.a = cur; q.dt = dt; out.J = cur.slice(0, n); netBone(out.J, sb[sb.length - 1].F[i]); out.p = [cur[n], cur[n + 1]]; return true;
  },
  // 버퍼에 있는 스냅샷으로 호스트 시각 rt의 자세를 구한다
  at(i, rt, out) {
    const sb = this.sb; let k = 0; while (k < sb.length && sb[k].ht <= rt) k++;
    const G = n => sb[Math.max(0, Math.min(sb.length - 1, n))].F[i];
    if (k === 0) { const a = G(0); if (!a) return false; out.J = a.J; out.p = a.p; return true; }
    if (k >= sb.length) { // 다음 것이 아직 없다: 마지막 두 개의 속도로 조금만 이어 간다
      const b = sb[sb.length - 1], a = sb[sb.length - 2], B = b.F[i], A = a.F[i]; if (!B) return false; if (!A) { out.J = B.J; out.p = B.p; return true; }
      // 몸(골반)은 0.15초, 팔다리는 몸에 대해 0.05초 몫까지만 이어 가며 서서히 멈춘다: 전에는 모두 0.05초 뒤에 딱 멈췄다(0.3초 막혔을 때 오차 301 → 276mm)
      const h = rt - b.ht, iv = 1 / Math.max(1e-3, b.ht - a.ht), eb = .15 * (1 - Math.exp(-h / .15)) * iv, el = .05 * (1 - Math.exp(-h / .05)) * iv, vx = (B.J[0] - A.J[0]) * (eb - el), vz = (B.J[2] - A.J[2]) * (eb - el);
      out.J = B.J.map((v, j) => v + (v - A.J[j]) * el + (j % 3 === 0 ? vx : j % 3 === 2 ? vz : 0)); out.p = B.p && A.p ? [B.p[0] + (B.p[0] - A.p[0]) * eb, B.p[1] + (B.p[1] - A.p[1]) * eb] : B.p; return true;
    }
    const s1 = sb[k - 1], s2 = sb[k], s0 = sb[Math.max(0, k - 2)], s3 = sb[Math.min(sb.length - 1, k + 1)];
    let P0 = s0.F[i], P3 = s3.F[i]; const P1 = s1.F[i], P2 = s2.F[i], far = (a, b) => Math.hypot(a.J[0] - b.J[0], a.J[2] - b.J[2]) > 800; if (!P1 || !P2 || !P0 || !P3) return false;
    if (far(P0, P1)) P0 = P1; if (far(P2, P3)) P3 = P2; if (far(P1, P2)) { out.J = P2.J; out.p = P2.p; return true; } // 새 라운드에서 자리를 옮긴 두 스냅샷 사이를 이으면 코너에서 가운데까지 몸이 날아갔다
    const h = s2.ht - s1.ht, u = clamp((rt - s1.ht) / Math.max(1e-3, h), 0, 1), u2 = u * u, u3 = u2 * u;
    const c1 = 2 * u3 - 3 * u2 + 1, c2 = u3 - 2 * u2 + u, c3 = -2 * u3 + 3 * u2, c4 = u3 - u2;
    const t02 = h / Math.max(1e-3, s2.ht - s0.ht), t13 = h / Math.max(1e-3, s3.ht - s1.ht);
    const H = (a, b, c, d) => c1 * b + c2 * (c - a) * t02 + c3 * c + c4 * (d - b) * t13;
    out.J = P1.J.map((v, j) => H(P0.J[j], v, P2.J[j], P3.J[j]));
    out.p = P0.p && P1.p && P2.p && P3.p ? [H(P0.p[0], P1.p[0], P2.p[0], P3.p[0]), H(P0.p[1], P1.p[1], P2.p[1], P3.p[1])] : P1.p;
    return true;
  },
  // --- 게스트: 내 선수를 먼저 움직여 보인다 ---
  // 스틱을 밀면 왕복 지연+보간만큼(약 0.2초) 뒤에야 내 선수가 움직여 조작이 먹지 않는 것처럼 느껴졌다. 그동안 갔을 거리를 내 스틱으로 계산해
  //   그 PRG배만큼 몸을 앞서 옮긴다. 디딘 발은 내려앉을 때의 어긋남을 그대로 지켜 미끄러지지 않고, 떠 있는 발만 몸을 따라간다
  lead(f, d, dt) {
    const s = this.snap, o = f.opp, now = (game.fnow || performance.now()) / 1000, L = this.ld || (this.ld = { v: new V3(), X: new V3(), H: [], o: new V3(), fo: [new V3(), new V3()], kp: [new V3(), new V3()], len: [0, 0], fy: [0, 0], T: .2, ia: 0 });
    if (s.ia > 0 && s.ia !== L.ia && this.inTs && this.inN - s.ia < 60) { L.ia = s.ia; const t = now - this.inTs[s.ia & 63] / 1000; L.T += (clamp(t, .03, .4) - L.T) * .1; }
    const on = game.phase === 'fight' && !s.g && f.state === 'stand' && !f.rockT && o.state !== 'down', p = f.pad;
    const mx = on ? p.lx : 0, my = on ? p.ly : 0, fw = fwdV(f.yaw, _n1), lf = leftV(f.yaw, _n2), sp = (my < -.3 ? 1.95 : 2.2) * (d.k ? .35 : 1) * (p.held(BTN.RT) ? .55 : 1) * (.4 + .6 * f.hp.legs / 100) * (.7 + .3 * clamp(f.stam / STAM_MAX, 0, 1)), k = 1 - Math.exp(-(mx * mx + my * my < .002 && !d.k ? 7 : 11) * dt); // 멈출 때는 호스트(fighter.js)와 같이 천천히
    L.v.x += ((fw.x * my - lf.x * mx) * sp - L.v.x) * k; L.v.z += ((fw.z * my - lf.z * mx) * sp - L.v.z) * k;
    L.X.addScaledVector(L.v, dt); L.H.push([now, L.X.x, L.X.z]); while (L.H.length > 2 && L.H[1][0] < now - .6) L.H.shift();
    const t0 = now - Math.min(.5, L.T + (this.sD || 0)); let i = L.H.length - 1; while (i > 0 && L.H[i][0] > t0) i--;
    const w = _n1.set(L.X.x - L.H[i][1], 0, L.X.z - L.H[i][2]).multiplyScalar(on ? PRG : 0);
    // 상대 쪽으로는 몸이 닿는 거리(0.95m)보다 더 들어가 보이지 않게, 철망 밖으로도 나가지 않게
    { const ux = o.J[0].x - f.J[0].x, uz = o.J[0].z - f.J[0].z, dl = Math.hypot(ux, uz) || 1, inn = (w.x * ux + w.z * uz) / dl, mxi = Math.max(0, dl - .95); if (inn > mxi) { w.x -= ux / dl * (inn - mxi); w.z -= uz / dl * (inn - mxi); } }
    _n2.set(f.J[0].x + w.x, 0, f.J[0].z + w.z); arenaClamp(_n2, .3); w.set(_n2.x - f.J[0].x, 0, _n2.z - f.J[0].z);
    L.o.lerp(w, 1 - Math.exp(-dt / .025)); if (L.o.lengthSq() < 1e-7 && L.fo[0].lengthSq() + L.fo[1].lengthSq() < 1e-6) return;
    const J0 = f.J; f.pos.add(L.o);
    // 무릎이 굽은 방향(옮기기 전 다리에서 잰다). 다리가 거의 펴지면 방향이 흔들리므로 굽은 만큼만 새로 따라간다
    for (let q = 0; q < 2; q++) { const h = J0[HIP_IDX[q]], a = J0[FT_IDX[q]], e = _n1.subVectors(a, h); L.len[q] = e.length(); const v = _n2.subVectors(J0[KN_IDX[q]], h); v.addScaledVector(e, -v.dot(e) / Math.max(1e-6, e.lengthSq())); const b = v.length(), K = L.kp[q]; if (b > 1e-4) { v.multiplyScalar(1 / b); if (K.lengthSq() < .5) K.copy(v); else K.lerp(v, clamp((b - .02) / .08, .05, 1)).normalize(); } }
    for (let j = 0; j < NJ; j++) if (j < J.HIPL || j === J.HIPR) J0[j].add(L.o);
    for (let q = 0; q < 2; q++) { const h = HIP_IDX[q], n = KN_IDX[q], a = FT_IDX[q], y = J0[a].y, F = L.fo[q], air = y > .115 || Math.abs(y - L.fy[q]) > .004; L.fy[q] = y;
      if (air) F.lerp(L.o, 1 - Math.exp(-dt / .04)); else { const e = _n1.subVectors(L.o, F), m = e.length(); if (m > .22) F.addScaledVector(e, (m - .22) / m); else if (L.o.lengthSq() < 1e-4 && m > 0) F.addScaledVector(e, Math.min(1, .12 * dt / m)); }
      // 몸이 앞서 다리가 끝까지 펴지면 무릎이 잠겼다 풀리며 튀었다: 원래보다 더 펴지는 몫은 부드럽게 눌러 발꿈치가 들리게 한다
      _n2.copy(F); { const e = _n1.addVectors(J0[a], F).sub(J0[h]), l = e.length(), R = Math.max(.8, L.len[q]), m = Math.max(.01, DIM.th + DIM.sh - .01 - R); if (l > R) _n2.addScaledVector(e, (R + m * (1 - Math.exp((R - l) / m))) / l - 1); }
      J0[a].add(_n2); J0[a + 1].add(_n2); _n1.copy(J0[a]); twoBone(J0[h], _n1, DIM.th, DIM.sh, L.kp[q], J0[n], J0[a]); }
  },
  // --- 게스트: 가드와 회피도 먼저 보인다 ---
  // 가드를 누르거나 몸을 빼도 왕복 지연+보간만큼(0.2~0.4초) 뒤에야 몸이 움직였다. 호스트와 같은 식으로 내 입력을 풀어 두고,
  //   '지금 값 - 그만큼 전 값'만 화면의 몸에 더한다: 진짜 자세가 도착하면 차이가 0이 되어 저절로 빠진다. 맞고 막는 판정은 그대로 호스트가 한다
  dodge(f, d, dt) {
    const s = this.snap, L = this.ld, now = (game.fnow || performance.now()) / 1000, p = f.pad; if (!L) return;
    const D = this.dg || (this.dg = { x: 0, y: 0, ix: 0, iy: 0, ih: 0, h: 0, q0: [0, 0, 0, 0], g: 0, b: 0, H: [], o: [0, 0, 0, 0, 0], w: 0, kf: 1, h0: [new V3(-.1, .1, .3), new V3(.1, .1, .3)], ok: 0 });
    const on = game.phase === 'fight' && !s.g && f.state === 'stand' && !game.menu.open, m = !on ? 0 : f.rockT ? .5 : 1, rx = p.rx * m, ry = p.ry * m, sf = .55 + .45 * clamp(f.stam / STAM_MAX, 0, 1), k = 1 - Math.exp(-(rx * rx + ry * ry < .1 ? 14 : 20) * sf * dt), kl = 1 - Math.exp(-40 * dt);
    // 호스트(fighter.js의 lnI·lean)와 같은 두 단계로 푼다. 숙이기는 호스트가 DKH초 늦게 시작하므로 그 곡선(h)을 따로 두고, 나중에 뺄 때는 그것을 쓴다
    D.dn = ry < -.6 ? (D.dn || 0) + dt : 0; D.ix += (rx - D.ix) * kl; D.iy += (ry - D.iy) * kl; D.ih += (ry * (D.dn > 0 && D.dn < DKH ? DKQ : 1) - D.ih) * kl; D.x += (D.ix - D.x) * k; D.y += (D.iy - D.y) * k; D.h += (D.ih - D.h) * k; D.g = clamp(D.g + (on && p.held(BTN.RT) ? 1 : -1) * dt / .08, 0, 1); D.b = clamp(D.b + (on && p.held(BTN.RT) ? 1 : -1) * dt / .18, 0, 1);
    if (d.k) D.kT = now; const st = now - (D.kT || 0) < this.sD + .06; D.kf += ((st ? 0 : 1) - D.kf) * (1 - Math.exp(-dt / .04)); // 치는 동안 손은 진짜 타격을 따른다
    const F = [D.x, Math.min(1, Math.abs(D.x)), Math.max(0, -D.y), Math.max(0, D.y), sstep(D.g), sstep(D.b) * (1 - .6 * Math.min(1, Math.max(0, -D.y)))], H = D.H; H.push([now, F[0], F[1], Math.max(0, -D.h), Math.max(0, D.h), F[4], F[5]]); while (H.length > 2 && H[1][0] < now - .7) H.shift();
    // 진짜 자세가 도착하는 때에 맞춰 뺀다(늦으면 겹쳐서 3~8cm 더 나갔다 돌아왔다. netdg 시험)
    const t0 = now - Math.min(.55, L.T + (this.sD || 0) - .02); let i = H.length - 1; while (i > 0 && H[i][0] > t0) i--;
    const A = H[i], B = H[Math.min(H.length - 1, i + 1)], u = B[0] > A[0] ? clamp((t0 - A[0]) / (B[0] - A[0]), 0, 1) : 0, e = 1 - Math.exp(-dt / .025), O = D.o;
    for (let q = 0; q < 4; q++) D.q0[q] = lerp(A[q + 1], B[q + 1], u);
    for (let q = 0; q < 5; q++) { const k = q < 4 ? q : 5; O[q] += ((on ? (F[k] - lerp(A[k + 1], B[k + 1], u)) * (q < 4 ? DGK : 1) : 0) - O[q]) * e; }
    const gl = lerp(A[5], B[5], u), gd = F[4] - gl; D.w += ((!on || Math.abs(gd) < .02 ? 0 : gd > 0 ? gd / (1 - gl) : gd / gl) - D.w) * e; const w = D.w * D.kf; // +면 가드 자리로, -면 가드 전 손 자리로 옮기는 비율
    const J0 = f.J, [lat, slp, duck, sway, hun] = O, P = J0[J.PEL];
    const hand = (v, x, y, z) => { const X = _n1.subVectors(J0[J.SHL], J0[J.SHR]).normalize(), Y = _n2.subVectors(J0[J.CHE], P); Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = _n3.crossVectors(X, Y); return v.copy(J0[J.CHE]).addScaledVector(X, x).addScaledVector(Y, y).addScaledVector(Z, z); };
    if (F[4] < .02 && gl < .02 && !st && !f.rockT) for (let q = 0; q < 2; q++) { hand(_n4, 0, 0, 0); const v = _n5.subVectors(J0[HA_IDX[q]], J0[J.CHE]); D.h0[q].lerp(_n4.set(v.dot(_n1), v.dot(_n2), v.dot(_n3)), .2); }
    const mv = Math.abs(lat) + slp * slp + Math.abs(duck) + Math.abs(sway) + Math.abs(hun); if (mv < .004 && Math.abs(w) < .004) return;
    if (mv >= .004) {
      const fx = [0, 1].map(q => J0[FT_IDX[q]].clone()), kp = [0, 1].map(q => { const h = J0[HIP_IDX[q]], v = J0[KN_IDX[q]].clone().sub(h), g = fx[q].clone().sub(h); return v.addScaledVector(g, -v.dot(g) / Math.max(1e-6, g.lengthSq())); });
      const o = flDir(f.yaw, -lat * .04, -.2 * duck - .08 * slp - .02 * hun, -.08 * sway - .1 * hun, new V3()), Y = qYaw(f.yaw, new QT()); const R = (a, b, c, d, h) => qEul(0, 0, .34 * a).multiply(qEul(.5 * c + .36 * b - .35 * d + .2 * h, -.45 * a, 0)), Z = D.q0;
      // 지금 몸에 이미 들어 있는 기울기(Z)를 풀고 새 기울기를 넣는다: 차이만 돌리면 돌아올 때 몸이 앞뒤로 13cm 어긋났다
      _nq.copy(Y).multiply(R(Z[0] + lat, Z[1] + slp, Z[2] + duck, Z[3] + sway, hun)).multiply(R(Z[0], Z[1], Z[2], Z[3], 0).conjugate()).multiply(Y.conjugate());
      const nz = _n4.subVectors(J0[J.NOSE], J0[J.HEAD]);
      for (let j = 0; j < J.HIPL; j++) if (j !== J.PEL && j !== J.NOSE) J0[j].sub(P).applyQuaternion(_nq).add(P).add(o);
      J0[J.NOSE].copy(J0[J.HEAD]).add(nz); P.add(o); // 고개는 상대를 계속 본다
      // 장갑 올리기(buildStand의 gy와 같은 값)
      const ga = (1 - F[4]) * D.kf; if (ga > .01) for (let q = 0; q < 2; q++) { const z = q ? -1 : 1, dy = (.1 * duck + .15 * slp + .08 * (Math.max(0, -z * (Z[0] + lat)) - Math.max(0, -z * Z[0])) * (z === f.stance ? 1 : .3)) * ga, S = J0[SH_IDX[q]], E = J0[EL_IDX[q]], N = J0[HA_IDX[q]];
        const v = _n5.subVectors(N, S), ek = E.clone().sub(S); ek.addScaledVector(v, -ek.dot(v) / Math.max(1e-6, v.lengthSq())); if (ek.lengthSq() < 1e-8) continue; ek.normalize(); const t = N.clone().addScaledVector(_n1.subVectors(J0[J.CHE], P).normalize(), dy); twoBone(S, t, DIM.up, DIM.fo, ek, E, N); }
      _nq.copy(Y).multiply(qEul(0, 0, .34 * lat)).multiply(Y.conjugate()); // 옆 피하기는 골반째 기운다
      for (let q = 0; q < 2; q++) { J0[HIP_IDX[q]].add(o).sub(P).applyQuaternion(_nq).add(P); twoBone(J0[HIP_IDX[q]], fx[q], DIM.th, DIM.sh, kp[q].lengthSq() > 1e-8 ? kp[q] : fwdV(f.yaw, _n1), J0[KN_IDX[q]], J0[FT_IDX[q]]); }
    }
    if (Math.abs(w) >= .004) for (let q = 0; q < 2; q++) { const S = J0[SH_IDX[q]], E = J0[EL_IDX[q]], N = J0[HA_IDX[q]], z = q ? -1 : 1, h = D.h0[q];
      const T = hand(_n4, h.x, h.y, h.z);
      if (w > 0) { const G = fwdV(f.yaw, _n3); G.addScaledVector(_n2, -G.dot(_n2)).normalize(); _n1.crossVectors(_n2, G); T.copy(J0[J.CHE]).addScaledVector(_n1, z * .085).addScaledVector(_n2, .11).addScaledVector(G, .19 + (z === f.stance ? .02 : 0)); } // 가드 손 자리: buildStand의 하이 가드와 같은 값(얼굴이 보는 쪽 기준)
      const v = _n5.subVectors(N, S), kp = E.clone().sub(S); kp.addScaledVector(v, -kp.dot(v) / Math.max(1e-6, v.lengthSq())).normalize();
      if (w > 0) kp.lerp(_n5.set(0, 0, 0).addScaledVector(_n1, z * .4).addScaledVector(_n2, -1).normalize(), w).normalize();
      const t = N.clone().lerp(T, Math.abs(w)); twoBone(S, t, DIM.up, DIM.fo, kp, E, N); }
  },
  // --- 게스트: 버튼을 누른 순간 먼저 어깨가 나간다 ---
  // 주먹·발차기는 왕복 지연 뒤에야 시작해 버튼이 안 먹은 것처럼 보였다. 판정은 호스트가 하므로 타격을 미리 내지는 않고,
  //   칠 쪽 어깨가 나가며 몸을 살짝 낮추는 시작 동작만 바로 보인다. 진짜 타격이 화면에 나오면 그 몫을 풀고, 받아들여지지 않으면 0.45초 뒤 푼다
  press(f) {
    const p = f.pad, s = this.snap, d = s && s.F && s.F[1]; if (!d || d.k || s.g || game.phase !== 'fight' || f.state !== 'stand' || f.rockT) return;
    const n = f.readStrike(p), D = n && STR[n]; if (!D || D.s360) return;
    const fw = fwdV(f.yaw, _n1), l0 = _n2.subVectors(f.J[J.FTL], f.J[J.FTR]).dot(fw) > 0 ? 1 : -1, side = D.lead ? l0 : -l0; // 앞에 있는 발이 앞손·앞발 쪽(왼쪽이 1)
    if (performance.now() - (this.kSeen || 0) < 1000 * this.sD + 30) return; // 화면에는 아직 앞 타격이 거두어지는 중이다
    const o = this.pw; this.pw = { t: 0, g: side * (D.limb === 'f' ? PWK : 1), at: 0, w: o ? o.w : 0, v: o ? o.v : 0, h: D.limb === 'h' ? 1 : 0 }; // w는 방향까지 담는다: 왼쪽·오른쪽을 잇달아 눌러도 이어서 돈다
  },
  windup(f, d, dt) {
    if (d.k) this.kSeen = performance.now(); const q = this.pw; if (!q) return; q.t += dt;
    if (d.k && !q.at) q.at = q.t + Math.max(0, this.sD - .03); // 최신 자세에는 이미 타격이 있다: 보간 지연만큼 뒤에 화면에 나온다
    const go = f.state === 'stand' && !(this.snap && this.snap.g) && q.t < .45 && !(q.at && q.t > q.at) ? q.g : 0, om = go ? 30 : 22;
    q.v += (om * om * (go - q.w) - 2 * om * q.v) * Math.min(dt, .02); q.w += q.v * Math.min(dt, .02);
    if (!go && Math.abs(q.w) < .01 && Math.abs(q.v) < .2) { this.pw = null; return; }
    const w = Math.abs(q.w), th = -PWT * q.w, c = Math.cos(th), sn = Math.sin(th), J0 = f.J, P = J0[0], px = P.x, pz = P.z, fx = [0, 1].map(i => J0[FT_IDX[i]].clone());
    const kp = [0, 1].map(i => { const h = J0[HIP_IDX[i]], v = J0[KN_IDX[i]].clone().sub(h), e = fx[i].clone().sub(h); return v.addScaledVector(e, -v.dot(e) / Math.max(1e-6, e.lengthSq())); });
    for (let j = 0; j < NJ; j++) if (j < J.HIPL || j === J.HIPR) { const v = J0[j], hp = j === J.HIPL || j === J.HIPR || j === J.PEL ? .4 : 1, C = hp === 1 ? c : Math.cos(th * hp), S = hp === 1 ? sn : Math.sin(th * hp), x = v.x - px, z = v.z - pz; v.x = px + x * C + z * S; v.z = pz - x * S + z * C; v.y -= PWD * w; }
    for (let i = 0; i < 2; i++) twoBone(J0[HIP_IDX[i]], fx[i], DIM.th, DIM.sh, kp[i].lengthSq() > 1e-8 ? kp[i] : fwdV(f.yaw, _n1), J0[KN_IDX[i]], J0[FT_IDX[i]]);
    // 주먹이면 칠 손도 상대 쪽으로 조금 먼저 나간다
    if (q.h) { const i = q.w > 0 ? 0 : 1, S = J0[SH_IDX[i]], E = J0[EL_IDX[i]], N = J0[HA_IDX[i]], v = _n5.subVectors(N, S), k = E.clone().sub(S); k.addScaledVector(v, -k.dot(v) / Math.max(1e-6, v.lengthSq()));
      const t = N.clone().addScaledVector(_n4.subVectors(f.opp.J[J.HEAD], N).normalize(), PWH * w); twoBone(S, t, DIM.up, DIM.fo, k.lengthSq() > 1e-8 ? k : _n4.set(0, -1, 0), E, N); }
  },
  // --- 호스트: 경기 상태를 presence로 ---
  rec(type, ...a) { if (this.role !== 'host' || !game.netMode) return; this.evq.push([++this.evId, type, ...a]); if (this.evq.length > 20) this.evq.shift(); },
  sendSnap(g, dt) {
    if (!this.r || !this.other) return;
    this.sendT -= dt; if (this.sendT > .004) return; this.sendT = Math.max(0, this.sendT + 1 / 30); // 남은 몫을 이어 센다: 반올림 때문에 3프레임마다(초당 20번) 나가곤 했다
    if (this.r.busy && this.r.busy()) return; // 보낼 것이 밀려 있으면 옛 자세를 더 쌓지 않는다
    const R = v => Math.round(v * 1000);
    const fs = f => ({ J: f.J.flatMap(v => [R(v.x), R(v.y), R(v.z)]), hp: ['head', 'body', 'legs'].map(k => Math.round(f.hp[k])), cap: ['head', 'body', 'legs'].map(k => Math.round(f.cap[k])), st: Math.round(f.stam), k: f.strike ? 1 : 0, sm: Math.round(f.stamMax), ij: [...f.inj.br, ...f.inj.jt].map(Math.round), u: f.hup ? [f.hup.x, f.hup.y, f.hup.z].map(v => Math.round(v * 100)) : 0, s: f.state, rk: f.rockT > 0 ? 1 : 0, gb: Math.round(100 * (f.gbG || 0)), y: Math.round(f.yaw * 100) / 100, p: [R(f.pos.x), R(f.pos.z)] });
    const gr = g.gr, gf = g.F[1];
    const gi = gr ? { p: gr.pos, t: gr.top.idx, A: [R(gr.A.x), R(gr.A.z)],
      tr: gr.tr ? { w: gr.tr.who.idx, d: gr.tr.dir, n: gr.tr.def.n, t: Math.round(gr.tr.t * 100) / 100 } : null,
      se: gr.subE ? { a: gr.subE.atk.idx, n: gr.subE.d.n } : null,
      sb: (sg => sg ? { k: sg.kind, a: sg.atk.idx, n: sg.d.n, x: +sg.x.toFixed(3), na: sg.na, nd: sg.nd,
        pa: +sg.pa.toFixed(3), pd: +sg.pd.toFixed(3), wa: +sg.wa.toFixed(3), wd: +sg.wd.toFixed(3), ov: sg.ov ? 1 : 0, t: +sg.t.toFixed(2) } : null)(gr.struggle()) } : null;
    const kind = this.inp && this.inp.kind;
    // ht는 이 자세를 계산한 프레임의 시각이다: 보내는 순간의 시계를 쓰면 계산이 오래 걸린 프레임만 몇 ms 늦게 찍혀, 손님 화면에서 몸이 한 프레임에 30mm씩 튀었다
    const s = { q: (this.q = (this.q || 0) + 1), ht: Math.round((g.fnow || performance.now()) * 10) / 10 % 1e9, ia: this.inp && this.inp.n | 0, ph: g.phase, pt: Math.round(g.phaseT * 10) / 10, tm: Math.round(g.timer * 10) / 10, rd: g.round, n: g.cfg.rounds, ex: g.ext ? 1 : 0, F: g.F.map(fs), g: gi, e: this.evq,
      L: kind === 'touch' ? g.touchLayout(gf) : null, cx: kind !== 'touch' ? g.ctxFor(gf) : null, tele: g.cfg.tele ? 1 : 0, kt: g.kt, kb: g.cfg.kb ? 1 : 0 };
    if (g.phase === 'over' && g.result) {
      const r = g.result; s.res = { w: r.w ? r.w.idx : -1, m: r.method, d: r.detail || '', r: r.round, t: Math.round(r.time) };
      s.stt = g.F.map(f => f.stats);
    }
    // 하나가 사라져도 다음 것으로 메우게 바로 전에 보낸 자세를 차이(mm)로 함께 싣는다. 한 번에 4KB까지라 넘칠 것 같으면 뺀다
    const V = s.F.map(f => [...f.J, ...f.p]), O = this.pv; this.pv = { t: s.ht, V };
    if (O && s.ht > O.t && s.ht - O.t < 300 && g.phase !== 'over') { const v = { t: Math.round((s.ht - O.t) * 10) / 10, D: V.map((a, q) => a.map((x, j) => x - O.V[q][j])) }; if (new TextEncoder().encode(JSON.stringify(s)).length + JSON.stringify(v).length < 3900) s.pv = v; }
    this.r.presence({ s }).catch(e => { if (e && e.code === 'invalid_argument') { s.e = []; s.cx = null; delete s.pv; this.r.presence({ s }).catch(() => { }); } });
  },
};
