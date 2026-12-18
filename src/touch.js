'use strict';
// ---------- 터치 조작 (갤럭시 탭 가로 화면 기준) ----------
// 왼쪽: 닿은 자리가 중심이 되는 이동 스틱. 오른쪽: 포지션마다 통째로 바뀌는 기술 버튼(game.touchLayout).
// 버튼 하나가 조합 입력(LB+X 등)을 한 프레임에 보내므로 한 손가락으로 모든 기술을 쓸 수 있다.
const TCODE = { A: BTN.A, B: BTN.B, X: BTN.X, Y: BTN.Y, LB: BTN.LB, RB: BTN.RB, LT: BTN.LT, RT: BTN.RT, LS: BTN.LS, RS: BTN.RS, BACK: BTN.BACK, START: BTN.START };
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
    // 연타 줄다리기 중에는 화면 전체가 연타 버튼이다. 손가락 여러 개도 된다(초당 상한은 게임 쪽에서 센다).
    // A·B를 번갈아 넣어 매 프레임 눌림이 새로 읽히게 하고, 밀린 탭은 3개까지만 쌓는다.
    const m = E.querySelector('.tmash');
    m.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (this.tapQ.length < 3) this.tapQ.push([(this.mashN = (this.mashN || 0) + 1) % 2 ? BTN.A : BTN.B]);
      this.vib(8); m.classList.add('hit'); clearTimeout(m._h); m._h = setTimeout(() => m.classList.remove('hit'), 70);
    });
    m.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('touchstart', () => this.enable(), { passive: true });
    if (matchMedia('(pointer: coarse)').matches) this.enable();
  },
  enable() { if (this.on) return; this.on = true; document.body.classList.add('touch'); },
  stick(side) {
    const z = this.el.querySelector('.tz.' + side), s = this.st[side], base = z.querySelector('.base'), knob = z.querySelector('.knob');
    z.addEventListener('pointerdown', e => {
      if (s.id !== null) return; s.id = e.pointerId; z.setPointerCapture(e.pointerId);
      const r = z.getBoundingClientRect();
      if (side === 'L') { s.ox = e.clientX; s.oy = e.clientY; base.style.left = (e.clientX - r.left) + 'px'; base.style.top = (e.clientY - r.top) + 'px'; }
      else { const br = base.getBoundingClientRect(); s.ox = br.left + br.width / 2; s.oy = br.top + br.height / 2; }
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
    if (this.flick) { const f = this.flick; if (f.n < 3) { rx = f.d[0]; ry = f.d[1]; } else { rx = ry = 0; } if (--f.n <= 0) this.flick = null; }
    p.ax[0] = lx; p.ax[1] = ly; p.ax[2] = rx; p.ax[3] = ry;
  },
  // 레이아웃이 바뀔 때만 버튼을 새로 만들고, 그 사이엔 쓸 수 있는지(스태미나)·강조만 갱신한다
  layout(L) {
    const E = this.el, all = L ? [L.al, ...L.side, ...L.rows.flat()].filter(Boolean) : [];
    const sig = L ? L.id + '|' + all.map(b => b.l + b.k + (b.s || '')).join(',') : '';
    if (sig !== this.sig) {
      this.sig = sig; this.held.clear();
      const mk = b => {
        const el = document.createElement('button'); el.className = `tb ${b.c}${b.big ? ' big' : ''}`; el.dataset.k = b.k;
        if (b.h) el.dataset.h = 1;
        el.textContent = b.l; if (b.s) { const sm = document.createElement('small'); sm.textContent = b.s; el.appendChild(sm); }
        this.bind(el); return el;
      };
      E.querySelector('.tal').replaceChildren(...(L && L.al ? [mk(L.al)] : []));
      E.querySelector('.tside').replaceChildren(...(L ? L.side.map(mk) : []));
      E.querySelector('.tgrid').replaceChildren(...(L ? L.rows.map(r => { const row = document.createElement('div'); row.className = 'trow'; row.append(...r.map(mk)); return row; }) : []));
      const mash = !!L && !!L.mash;
      if (mash && !E.classList.contains('mash')) { this.tapQ.length = 0; for (const s of Object.values(this.st)) { s.id = null; s.x = s.y = 0; } }
      E.classList.toggle('mash', mash);
      E.classList.toggle('rs-head', !!L && L.rs === 'head'); E.classList.toggle('rs-sub', !!L && L.rs === 'sub');
      E.classList.add('pop'); clearTimeout(this._pop); this._pop = setTimeout(() => E.classList.remove('pop'), 200);
    }
    if (!L) return;
    const els = [...E.querySelectorAll('.tal .tb, .tside .tb, .tgrid .tb')];
    all.forEach((b, i) => { const el = els[i]; if (!el) return; el.classList.toggle('off', !b.ok); el.classList.toggle('hot', !!b.hot); });
    const inf = L.t + '|' + L.alert;
    if (E._inf !== inf) { E._inf = inf; E.querySelector('.tinfo b').textContent = L.t; const a = E.querySelector('.tinfo i'); a.textContent = L.alert; a.style.display = L.alert ? '' : 'none'; }
  },
  show(v) {
    if (this.el.classList.contains('on') === v) return;
    this.el.classList.toggle('on', v);
    if (!v) { this.held.clear(); this.tapQ.length = 0; for (const s of Object.values(this.st)) { s.id = null; s.x = s.y = 0; } }
  }
};
