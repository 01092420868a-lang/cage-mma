'use strict';
// ---------- 터치 조작 (갤럭시 탭 가로 화면 기준) ----------
// 왼쪽: 닿은 자리가 중심이 되는 이동 스틱. 오른쪽: 포지션마다 통째로 바뀌는 기술 버튼(game.touchLayout).
// 버튼 하나가 조합 입력(LB+X 등)을 한 프레임에 보내므로 한 손가락으로 모든 기술을 쓸 수 있다.
const TCODE = { A: BTN.A, B: BTN.B, X: BTN.X, Y: BTN.Y, LB: BTN.LB, RB: BTN.RB, LT: BTN.LT, RT: BTN.RT, LS: BTN.LS, RS: BTN.RS, DU: BTN.DU, BACK: BTN.BACK, START: BTN.START };
const RSDIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const Touch = {
  on: false, pad: null, el: null, sig: '',
  st: { L: { id: null, ox: 0, oy: 0, x: 0, y: 0, r: 70 }, R: { id: null, ox: 0, oy: 0, x: 0, y: 0, r: 52 } },
  held: new Map(), tapQ: [], flick: null,
  init() {
    this.pad = new Pad('touch', -1); this.pad.id = '터치';
    const E = this.el = document.getElementById('touch');
    E.innerHTML = `
      <div class="tz L"><div class="base"><div class="knob"></div></div></div>
      <div class="tinfo"><b></b><i></i></div>
      <div class="tpanel"><div class="tal"></div><div class="tcol"><div class="tz R"><div class="base"><div class="knob"></div></div><em>머리 움직임 · 아래 = 바디</em></div><div class="tside"></div></div><div class="tgrid"></div></div>
      <div class="tmash"></div>
      <div class="ttop"><button class="lp" data-k="BACK">시점<small>길게</small></button><button class="lp" data-k="START">일시정지<small>길게</small></button></div>`;
    for (const side of ['L', 'R']) this.stick(side);
    E.querySelectorAll('.ttop button').forEach(b => this.bind(b));
    // 서브미션 게이지 중에는 화면 전체가 좌우 스틱이다. 닿은 자리에서 좌우로 끈 만큼 막대가 그쪽으로 움직이고,
    // 끝까지 끈 뒤 반대로 끌면 기준점이 따라와서 바로 방향을 바꿀 수 있다.
    const m = E.querySelector('.tmash'), DR = 60;
    let did = null, dox = 0;
    m.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); if (did !== null) return;
      did = e.pointerId; dox = e.clientX; this.dragX = 0; m.setPointerCapture && m.setPointerCapture(e.pointerId); m.classList.add('hit');
    });
    m.addEventListener('pointermove', e => {
      if (e.pointerId !== did) return;
      let dx = e.clientX - dox; if (dx > DR) { dox = e.clientX - DR; dx = DR; } else if (dx < -DR) { dox = e.clientX + DR; dx = -DR; }
      this.dragX = dx / DR;
    });
    const mend = e => { if (e.pointerId !== did) return; did = null; this.dragX = 0; m.classList.remove('hit'); };
    m.addEventListener('pointerup', mend); m.addEventListener('pointercancel', mend);
    m.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('touchstart', () => { this.enable(); this.hit = true; }, { passive: true });
    if (matchMedia('(pointer: coarse)').matches) this.enable();
  },
  enable() { if (this.on) return; this.on = true; document.body.classList.add('touch'); },
  stick(side) {
    const z = this.el.querySelector('.tz.' + side), s = this.st[side], base = z.querySelector('.base'), knob = z.querySelector('.knob');
    z.addEventListener('pointerdown', e => {
      if (s.id !== null) return; s.id = e.pointerId; z.setPointerCapture(e.pointerId);
      const r = z.getBoundingClientRect();
      if (side === 'L') { const now = performance.now(); if (now - (s.lastT || 0) < 320) this.press('LS'); s.lastT = now; s.ox = e.clientX; s.oy = e.clientY; base.style.left = (e.clientX - r.left) + 'px'; base.style.top = (e.clientY - r.top) + 'px'; }
      else { const br = base.getBoundingClientRect(); s.ox = br.left + br.width / 2; s.oy = br.top + br.height / 2; }
      if (side === 'L') s.r = innerHeight <= 500 && innerWidth > innerHeight ? 50 : 70; // 휴대폰 가로 화면은 스틱 그림이 작다
      z.classList.add('act'); this.move(s, e, knob); e.preventDefault();
    });
    z.addEventListener('pointermove', e => { if (e.pointerId === s.id) this.move(s, e, knob); });
    const end = e => { if (e.pointerId !== s.id) return; s.id = null; s.x = s.y = 0; knob.style.transform = ''; z.classList.remove('act'); };
    z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
  },
  move(s, e, knob) {
    let dx = e.clientX - s.ox, dy = e.clientY - s.oy; const m = Math.hypot(dx, dy);
    if (m > s.r) { dx *= s.r / m; dy *= s.r / m; }
    s.x = dx / s.r; s.y = dy / s.r; knob.style.transform = `translate(${dx}px,${dy}px)`;
  },
  // 오조작 방지: 누르는 순간에만 발동하고, 손가락이 미끄러져 다른 버튼에 닿아도 발동하지 않는다.
  // 일시정지·시점은 길게(0.4초) 눌러야 한다.
  // 제스처 버튼: 탭 / 위·아래·옆 밀기로 기술이 갈린다. 밀기는 26px를 넘는 순간 바로 나가고, 탭은 손을 뗄 때 나간다.
  // hold: 누르는 동안 유지(가드), drag: 누른 채 움직이면 오른쪽 스틱(머리 움직임)
  bindG(b) {
    const G = b._g; let pid = null, sx = 0, sy = 0, fired = false, moved = false, tn = 0;
    const flash = t => { if (!t) return; const f = b.querySelector('.fx'); if (f) { f.textContent = t; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); } };
    const fire = (k, nm) => { if (!k) return; if (Array.isArray(k)) k = k[(tn++) % k.length]; this.press(k); this.vib(12); flash(nm); };
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); if (pid !== null) return;
      pid = e.pointerId; b.setPointerCapture && b.setPointerCapture(pid); sx = e.clientX; sy = e.clientY; fired = moved = false;
      b.classList.add('dn'); this.vib(8);
      if (G.hold) this.held.set(pid, G.hold.split('+').map(c => TCODE[c]));
      if (b._menu) { this.openMenu(b._menu, b.dataset.l); }
    });
    b.addEventListener('pointermove', e => {
      if (e.pointerId !== pid) return;
      const dx = e.clientX - sx, dy = e.clientY - sy, m = Math.hypot(dx, dy);
      if (G.drag) { const r = 50, k = Math.min(1, m / r) / (m || 1); this.st.R.x = dx * k; this.st.R.y = dy * k; moved = moved || m > 10; return; }
      if (fired || m < 26) return;
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      const k = G[dir] || ((dir === 'left' || dir === 'right') ? G.side : null);
      fired = true; if (k) fire(k, (G.n || {})[dir] || (G.n || {})[dir === 'left' || dir === 'right' ? 'side' : dir]);
    });
    const up = e => {
      if (e.pointerId !== pid) return; pid = null; b.classList.remove('dn'); this.held.delete(e.pointerId);
      if (G.drag) { this.st.R.x = this.st.R.y = 0; }
      if (!fired && G.tap && Math.hypot(e.clientX - sx, e.clientY - sy) < 26) fire(G.tap, (G.n || {}).tap);
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', e => { if (e.pointerId === pid) { pid = null; b.classList.remove('dn'); this.held.delete(e.pointerId); if (G.drag) this.st.R.x = this.st.R.y = 0; } });
    b.addEventListener('contextmenu', e => e.preventDefault());
  },
  // 서브미션·포지션 버튼: 누르면 그 자리에 선택지가 펼쳐진다. 고르거나 3초가 지나면 닫힌다.
  openMenu(items, title) {
    const grid = this.el.querySelector('.tgrid'); this.menu = true; clearTimeout(this._mt);
    const row = document.createElement('div'); row.className = 'trow tmenu';
    const close = () => { clearTimeout(this._mt); this.menu = false; this.sig = ''; };
    for (const it of items) {
      const el = this.mkBtn(Object.assign({}, it, { big: 1 }));
      el.addEventListener('pointerdown', () => setTimeout(close, 0));
      row.appendChild(el);
    }
    const x = document.createElement('button'); x.className = 'tb d'; x.textContent = '닫기';
    x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); close(); });
    row.appendChild(x);
    const hd = document.createElement('div'); hd.className = 'tmhd'; hd.textContent = title || '';
    grid.replaceChildren(hd, row);
    this.el.querySelector('.tside').style.visibility = 'hidden';
    this._mt = setTimeout(close, 3000);
  },
  mkBtn(b) {
    const el = document.createElement('button'); el.className = `tb ${b.c}${b.big ? ' big' : ''}${b.g ? ' g' : ''}`; el.dataset.k = b.k; el.dataset.l = b.l;
    if (b.h) el.dataset.h = 1;
    const t = document.createElement('span'); t.className = 'lb'; t.textContent = b.l; el.appendChild(t);
    if (b.s) { const sm = document.createElement('small'); sm.textContent = b.s; el.appendChild(sm); }
    if (b.g) { const f = document.createElement('i'); f.className = 'fx'; el.appendChild(f); el._g = b.g; if (b.menu) el._menu = b.menu; this.bindG(el); }
    else this.bind(el);
    return el;
  },
  bind(b) {
    const down = e => {
      e.preventDefault(); e.stopPropagation(); b.setPointerCapture && b.setPointerCapture(e.pointerId);
      const k = b.dataset.k; if (!k) return;
      b.classList.add('dn'); this.vib(10);
      if (b.classList.contains('lp')) { b._lp = setTimeout(() => { this.press(k); this.vib(25); b.classList.remove('dn'); }, 400); return; }
      if (b.dataset.h) { this.held.set(e.pointerId, k.split('+').map(c => TCODE[c])); return; }
      this.press(k);
    };
    const up = e => { clearTimeout(b._lp); this.held.delete(e.pointerId); b.classList.remove('dn'); };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', e => e.preventDefault());
  },
  press(k) {
    if (k.startsWith('RS:')) { this.flick = { d: RSDIR[k.slice(3)], n: 3 }; return; }
    // 'X@d': 오른스틱을 아래로 숙인 채 펀치 = 바디샷. 같은 프레임에 스틱도 내려야 몸통을 노린다
    if (k.endsWith('@d')) { this.flick = { d: RSDIR.down, n: 3, now: 1 }; k = k.slice(0, -2); }
    else if (k.endsWith('@u')) { this.flick = { d: RSDIR.up, n: 3, now: 1 }; k = k.slice(0, -2); }
    this.tapQ.push(k.split('+').map(c => TCODE[c]));
  },
  vib(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } },
  poll() {
    const p = this.pad; p.latch(); p.b.fill(0);
    for (const cs of this.held.values()) for (const c of cs) p.b[c] = 1;
    // 조합 하나는 한 프레임 눌렀다 뗀다. 같은 버튼이 연달아 오면 한 프레임 쉬어서 눌림이 두 번 읽히게 한다
    const t = this.tapQ[0];
    if (t && !t.some(c => p.pb[c] > .5)) { this.tapQ.shift(); for (const c of t) p.b[c] = 1; }
    const [lx, ly] = deadzone(this.st.L.x, this.st.L.y, .15);
    let [rx, ry] = deadzone(this.st.R.x, this.st.R.y, .2);
    // 전환 버튼 = RS 튕기기: 한 프레임 0을 거쳐 끝까지 → rsFlick이 문턱 통과로 읽는다
    if (this.flick) { const f = this.flick; if (f.n < 3 || f.now) { rx = f.d[0]; ry = f.d[1]; } else { rx = ry = 0; } if (--f.n <= 0) this.flick = null; }
    p.ax[0] = this.el.classList.contains('mash') ? this.dragX || 0 : lx; p.ax[1] = ly; p.ax[2] = rx; p.ax[3] = ry;
  },
  // 레이아웃이 바뀔 때만 버튼을 새로 만들고, 그 사이엔 쓸 수 있는지(스태미나)·강조만 갱신한다
  layout(L) {
    const E = this.el, all = L ? [L.al, ...L.side, ...L.rows.flat()].filter(Boolean) : [];
    const sig = L ? L.id + '|' + all.map(b => b.l + b.k + (b.s || '')).join(',') : '';
    if (sig !== this.sig) {
      this.sig = sig; this.held.clear();
      const mk = b => this.mkBtn(b);
      this.menu = false; clearTimeout(this._mt); E.querySelector('.tside').style.visibility = '';
      E.querySelector('.tal').replaceChildren(...(L && L.al ? [mk(L.al)] : []));
      E.querySelector('.tside').replaceChildren(...(L ? L.side.map(mk) : []));
      E.querySelector('.tgrid').replaceChildren(...(L ? L.rows.map(r => { const row = document.createElement('div'); row.className = 'trow'; row.append(...r.map(mk)); return row; }) : []));
      const mash = !!L && !!L.mash;
      if (mash !== E.classList.contains('mash')) this.dragX = 0;
      if (mash && !E.classList.contains('mash')) { this.tapQ.length = 0; for (const s of Object.values(this.st)) { s.id = null; s.x = s.y = 0; } }
      E.classList.toggle('mash', mash); E.classList.toggle('stn', !!L && /^stand/.test(L.id)); E.classList.toggle('kb', !!L && /^stand.*kb$/.test(L.id));
      E.classList.toggle('rs-head', !!L && L.rs === 'head'); E.classList.toggle('rs-sub', !!L && L.rs === 'sub');
      E.classList.add('pop'); clearTimeout(this._pop); this._pop = setTimeout(() => E.classList.remove('pop'), 200);
    }
    if (!L || this.menu) return;
    const els = [...E.querySelectorAll('.tal .tb, .tside .tb, .tgrid .tb')];
    all.forEach((b, i) => { const el = els[i]; if (!el) return; el.classList.toggle('off', !b.ok); el.classList.toggle('hot', !!b.hot); el.classList.toggle('sel', !!b.sel); });
    const inf = L.t + '|' + L.alert;
    if (E._inf !== inf) { E._inf = inf; E.querySelector('.tinfo b').textContent = L.t; const a = E.querySelector('.tinfo i'); a.textContent = L.alert; a.style.display = L.alert ? '' : 'none'; }
  },
  show(v) {
    if (this.el.classList.contains('on') === v) return;
    this.el.classList.toggle('on', v);
    if (!v) { this.held.clear(); this.tapQ.length = 0; for (const s of Object.values(this.st)) { s.id = null; s.x = s.y = 0; } }
  }
};
