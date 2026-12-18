'use strict';
// ---------- 터치 조작 (휴대폰): 왼쪽 가상 스틱 이동, 오른쪽 상황별 기술 버튼 ----------
// 터치 화면을 하나의 가상 패드로 만든다. LB·RB·LT는 한 번 누르면 다음 기술 버튼까지 걸려 있는 방식(두 손가락 동시 입력 부담을 줄이려고)
const Touch = {
  on: false, pad: null, el: null,
  st: { L: { id: null, ox: 0, oy: 0, x: 0, y: 0, r: 56 }, R: { id: null, ox: 0, oy: 0, x: 0, y: 0, r: 44 } },
  held: new Map(), latch: new Set(), tapQ: new Set(), clearLatch: false,
  init() {
    this.pad = new Pad('touch', -1); this.pad.id = '터치'; Input.touch = this.pad;
    this.el = document.getElementById('touch');
    this.el.innerHTML = `
      <div class="tz L"><div class="base"><div class="knob"></div></div></div>
      <div class="tz R"><div class="base"><div class="knob"></div></div><em>RS</em></div>
      <div class="tface">${['Y', 'X', 'B', 'A'].map(k => `<button class="fb ${k}" data-b="${BTN[k]}"><i>${k}</i><span></span></button>`).join('')}</div>
      <div class="tmods"><button data-m="${BTN.LB}">LB<span></span></button><button data-m="${BTN.RB}">RB<span></span></button><button data-m="${BTN.LT}">LT<span></span></button><button data-h="${BTN.RT}">RT<span>가드</span></button><button data-h="${BTN.LS}" class="dash">대시</button></div>
      <div class="tinfo"><b></b><i></i></div><div class="trs"></div>
      <div class="ttop"><button data-h="${BTN.BACK}">시점</button><button data-h="${BTN.START}">일시정지</button></div>`;
    const E = this.el;
    // 스틱: 왼쪽은 닿은 곳이 중심이 되는 플로팅 스틱, 오른쪽은 고정
    for (const side of ['L', 'R']) {
      const z = E.querySelector('.tz.' + side), s = this.st[side], base = z.querySelector('.base'), knob = z.querySelector('.knob');
      z.addEventListener('pointerdown', e => {
        if (s.id !== null) return; s.id = e.pointerId; z.setPointerCapture(e.pointerId);
        const r = z.getBoundingClientRect();
        if (side === 'L') { s.ox = e.clientX; s.oy = e.clientY; base.style.left = (e.clientX - r.left) + 'px'; base.style.top = (e.clientY - r.top) + 'px'; z.classList.add('act'); }
        else { const br = base.getBoundingClientRect(); s.ox = br.left + br.width / 2; s.oy = br.top + br.height / 2; }
        this.move(s, e, knob); e.preventDefault();
      });
      z.addEventListener('pointermove', e => { if (e.pointerId === s.id) this.move(s, e, knob); });
      const end = e => { if (e.pointerId !== s.id) return; s.id = null; s.x = s.y = 0; knob.style.transform = ''; z.classList.remove('act'); };
      z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
    }
    E.querySelectorAll('button').forEach(b => {
      const down = e => {
        e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId);
        if (b.dataset.m) {
          const m = +b.dataset.m;
          // LT는 스프롤·서브 차단·파운딩 추격처럼 '한 번 누르기'가 필요한 순간엔 걸어두지 않고 바로 누른다
          if (m === BTN.LT && this.ltShot) { this.tapQ.add(m); this.latch.delete(m); }
          else if (this.latch.has(m)) this.latch.delete(m);
          else { this.latch.add(m); this.latchT = performance.now(); if (m === BTN.LT) this.tapQ.add(m); }
        }
        else { const k = +(b.dataset.b || b.dataset.h); this.held.set(e.pointerId, k); this.tapQ.add(k); b.classList.add('dn'); }
        this.vib(8);
      };
      const up = e => { this.held.delete(e.pointerId); b.classList.remove('dn'); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
    addEventListener('touchstart', () => this.enable(), { passive: true });
    if (matchMedia('(pointer: coarse)').matches) this.enable();
  },
  enable() { if (this.on) return; this.on = true; document.body.classList.add('touch'); },
  move(s, e, knob) {
    let dx = e.clientX - s.ox, dy = e.clientY - s.oy; const m = Math.hypot(dx, dy);
    if (m > s.r) { dx *= s.r / m; dy *= s.r / m; }
    s.x = dx / s.r; s.y = dy / s.r; knob.style.transform = `translate(${dx}px,${dy}px)`;
  },
  vib(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } },
  poll() {
    const p = this.pad; p.latch(); p.b.fill(0);
    if (this.clearLatch || (this.latch.size && performance.now() - this.latchT > 3000)) { this.latch.clear(); this.clearLatch = false; }
    for (const k of this.held.values()) p.b[k] = 1;
    for (const k of this.latch) p.b[k] = 1;
    for (const k of this.tapQ) p.b[k] = 1;
    this.tapQ.clear();
    for (let i = 0; i < 4; i++) if (p.b[i] > .5 && p.pb[i] <= .5 && this.latch.size) this.clearLatch = true;
    const [lx, ly] = deadzone(this.st.L.x, this.st.L.y, .15), [rx, ry] = deadzone(this.st.R.x, this.st.R.y, .2);
    p.ax[0] = lx; p.ax[1] = ly; p.ax[2] = rx; p.ax[3] = ry;
    this.el.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('lat', this.latch.has(+b.dataset.m)));
  },
  // 화면 버튼에 지금 쓸 수 있는 기술 이름을 붙인다 (game.ctxFor 결과 사용)
  label(c) {
    const E = this.el;
    const inf = c ? c.t + '|' + c.alert : '', rs = c ? Object.entries(c.rs).map(([d, v]) => d === 'any' ? v : `<span class="${v[1] ? '' : 'off'}">${ARROW[d]} ${v[0]}</span>`).join('') : '';
    if (E._inf !== inf) { E._inf = inf; E.querySelector('.tinfo b').textContent = c ? c.t : ''; const a = E.querySelector('.tinfo i'); a.textContent = c ? c.alert : ''; a.style.display = c && c.alert ? '' : 'none'; }
    if (E._rs !== rs) { E._rs = rs; E.querySelector('.trs').innerHTML = rs; }
    this.ltShot = !!c && (/^LT/.test(c.alert) || c.mods.some(([k, t]) => k === 'LT' && t === '파운딩 추격'));
    for (const k of ['A', 'B', 'X', 'Y']) {
      const b = E.querySelector('.fb.' + k), v = c && c.face[k];
      const t = v ? v[0] : '';
      if (b._t !== t) { b._t = t; b.querySelector('span').textContent = t; }
      b.classList.toggle('none', !v); b.classList.toggle('off', !!v && !v[1]);
    }
    const mt = {}; if (c) for (const [k, t] of c.mods) mt[k] = t;
    E.querySelectorAll('[data-m]').forEach(b => {
      const k = { [BTN.LB]: 'LB', [BTN.RB]: 'RB', [BTN.LT]: 'LT' }[b.dataset.m], t = mt[k] || '';
      const sp = b.querySelector('span'); if (sp.textContent !== t) sp.textContent = t;
      b.classList.toggle('none', !t && !this.latch.has(+b.dataset.m));
    });
    const dash = E.querySelector('.dash'); dash.classList.toggle('none', !(c && mt['LS 클릭']));
  },
  show(v) { this.el.classList.toggle('on', v); }
};
