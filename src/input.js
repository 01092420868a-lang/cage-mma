'use strict';
// ---------- 입력: Gamepad API(표준 매핑) + 키보드 + AI 가상 패드 ----------
const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, LS: 10, RS: 11, DU: 12, DD: 13, DL: 14, DR: 15 };
function dir4(x, y) { return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'up' : 'down'); }
function deadzone(x, y, dz) {
  const m = Math.hypot(x, y);
  if (m < dz) return [0, 0];
  const k = Math.min(1, (m - dz) / (1 - dz)) / m;
  return [x * k, y * k];
}

class Pad {
  constructor(kind, index) {
    this.kind = kind; this.index = index; // 'pad' | 'kb' | 'ai'
    this.b = new Float32Array(17); this.pb = new Float32Array(17);
    this.ax = new Float32Array(4); this.pax = new Float32Array(4);
    this.connected = kind !== 'pad'; this.id = kind === 'kb' ? '키보드' : kind === 'ai' ? 'CPU' : '';
  }
  held(i) { return this.b[i] > .5; }
  pressed(i) { return this.b[i] > .5 && this.pb[i] <= .5; }
  get lx() { return this.ax[0]; } get ly() { return -this.ax[1]; }
  get rx() { return this.ax[2]; } get ry() { return -this.ax[3]; }
  // 오른스틱 플릭(문턱 통과 순간) → 'up'|'down'|'left'|'right'
  rsFlick(th = .7) {
    const m = Math.hypot(this.ax[2], this.ax[3]), pm = Math.hypot(this.pax[2], this.pax[3]);
    return m >= th && pm < th ? dir4(this.ax[2], -this.ax[3]) : null;
  }
  // 메뉴용 방향 엣지 (D패드 + 왼스틱)
  navEdge() {
    const cur = this._nav(this.b, this.ax), prev = this._nav(this.pb, this.pax);
    return cur && cur !== prev ? cur : null;
  }
  _nav(b, ax) {
    if (b[12] > .5) return 'up'; if (b[13] > .5) return 'down'; if (b[14] > .5) return 'left'; if (b[15] > .5) return 'right';
    if (Math.hypot(ax[0], ax[1]) > .6) return dir4(ax[0], -ax[1]);
    return null;
  }
  latch() { this.pb.set(this.b); this.pax.set(this.ax); }
  clear() { this.b.fill(0); this.ax.fill(0); }
  rumble(strong, weak, ms) {
    if (this.kind !== 'pad' || !Input.vibe) return;
    try {
      const gp = navigator.getGamepads()[this.index];
      gp && gp.vibrationActuator && gp.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak });
    } catch (e) { }
  }
}

// 키보드 (P1 대체용). WASD 이동, 방향키 = 오른스틱(머리 움직임/전환)
const KMAP = {
  KeyJ: BTN.X, KeyI: BTN.Y, KeyK: BTN.A, KeyL: BTN.B, KeyU: BTN.LB, KeyO: BTN.RB,
  ShiftLeft: BTN.LT, ShiftRight: BTN.LT, Space: BTN.RT, KeyC: BTN.BACK, Escape: BTN.START, KeyP: BTN.START,
  KeyQ: BTN.LS, KeyE: BTN.RS, KeyR: BTN.DU, KeyT: BTN.DD
};
const Input = {
  keys: new Set(), kbEdge: new Set(),
  pads: [0, 1, 2, 3].map(i => new Pad('pad', i)),
  kb: new Pad('kb', -1),
  vibe: true,
  init() {
    addEventListener('keydown', e => {
      if (!this.keys.has(e.code)) this.kbEdge.add(e.code);
      this.keys.add(e.code);
      if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
      SFX.init(); SFX.resume();
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('pointerdown', () => { SFX.init(); SFX.resume(); });
  },
  poll() {
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of this.pads) {
      p.latch();
      const gp = gps[p.index];
      if (!gp || !gp.connected) { p.connected = false; p.clear(); continue; }
      p.connected = true; p.id = gp.id;
      for (let i = 0; i < 17; i++) { const bt = gp.buttons[i]; p.b[i] = bt ? (typeof bt === 'object' ? (bt.pressed ? Math.max(bt.value, .99) : bt.value) : bt) : 0; }
      const [lx, ly] = deadzone(gp.axes[0] || 0, gp.axes[1] || 0, .18);
      const [rx, ry] = deadzone(gp.axes[2] || 0, gp.axes[3] || 0, .2);
      p.ax[0] = lx; p.ax[1] = ly; p.ax[2] = rx; p.ax[3] = ry;
      if (p.b[6] + p.b[7] + p.b[0] > 0) { SFX.init(); SFX.resume(); }
    }
    if (typeof Touch !== 'undefined' && Touch.pad) Touch.poll();
    if (typeof Net !== 'undefined' && window.__mma && window.__mma.netMode === 'host') Net.pollRemote();
    const k = this.kb, K = this.keys; k.latch(); k.b.fill(0);
    for (const c in KMAP) if (K.has(c)) k.b[KMAP[c]] = 1;
    const ax = (a, b) => (K.has(a) ? 1 : 0) - (K.has(b) ? 1 : 0);
    let lx = ax('KeyD', 'KeyA'), ly = ax('KeyS', 'KeyW'), rx = ax('ArrowRight', 'ArrowLeft'), ry = ax('ArrowDown', 'ArrowUp');
    const n1 = Math.hypot(lx, ly) || 1, n2 = Math.hypot(rx, ry) || 1;
    k.ax[0] = lx / n1; k.ax[1] = ly / n1; k.ax[2] = rx / n2; k.ax[3] = ry / n2;
  },
  endFrame() { this.kbEdge.clear(); },
  kbPressed(...codes) { return codes.some(c => this.kbEdge.has(c)); },
  connectedPads() { return this.pads.filter(p => p.connected); }
};
