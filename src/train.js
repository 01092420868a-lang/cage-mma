'use strict';
// ---------- 연습 모드: 체력이 다시 차고 시간이 흐르지 않는다. 상대 행동을 골라 콤보·체크·슬립·패리를 연습한다 ----------
// cfg.train에 상대 행동을 담는다(없으면 보통 경기). free는 원래 CPU가 그대로 싸운다
const TRAIN_ACT = { stand: '가만히 서기', guard: '가드만', low: '로킥만 (체크 연습)', one: '원투만 (슬립·패리 연습)', shoot: '태클만 (스프롤 연습)', free: '자유 스파링' };
const TRAIN_FLOOR = 40; // 연습에서는 체력이 이 아래로 안 내려간다(KO 없음)
const TRAIN_RES = [{ hit: '적중', block: '막힘', check: '체크당함', parry: '패리당함', miss: '빗나감' }, { hit: '맞음', block: '막음', check: '체크 성공', parry: '패리 성공', miss: '피함' }];
const Train = {
  keys(g) { return Object.keys(TRAIN_ACT).filter(k => k !== 'shoot' || !g.cfg.kb); }, // 태클은 MMA에만 있다
  next(g, d = 1) { const K = this.keys(g), i = K.indexOf(g.cfg.train); g.cfg.train = K[(i + d + K.length) % K.length]; g.F[1].ai.plan = []; g.F[1].ai.dlT = .8; this.panel(g); },
  start(g) {
    this.pv = [null, null]; this.sum = 0; this.txt = '기술을 내 보세요'; this.rs = 0; g.F[1].name = '연습 상대';
    const b = $('trn').querySelector('button'); b.onclick = e => { e.stopPropagation(); if (g.cfg.train) this.next(g); }; this.panel(g);
  },
  panel(g) { $('trn').querySelector('button').innerHTML = `상대: <b>${TRAIN_ACT[g.cfg.train]}</b> ▸`; },
  // 때린 결과 한 줄. dmg: 실제로 깎인 체력, zn: 맞은 부위
  log(g, a, st, res, zn, dmg) {
    const c = a.cmb, n = res === 'hit' && c ? c.n : 0; this.sum = n > 1 ? this.sum + dmg : dmg;
    this.txt = `${a.idx ? '상대 ' : ''}${st.d.n} · ${TRAIN_RES[a.idx][res] || TRAIN_RES[a.idx].hit}` + (dmg > .05 ? ` · ${{ head: '머리', body: '몸통', legs: '다리' }[zn]} −${dmg.toFixed(1)}` : '') + (n > 1 ? ` · ${n}연타 합계 ${this.sum.toFixed(1)}` : '');
  },
  tick(g, dt) {
    for (const f of g.F) {
      // 다 뻗고도 안 맞은 타격은 빗나감(상대 것은 피함)
      const p = this.pv[f.idx]; if (p && f.strike !== p && !p.hit && p.t >= p.st) this.log(g, f, p, 'miss', '', 0); this.pv[f.idx] = f.strike;
      f.stam = f.stamMax = STAM_MAX;
      if (Math.min(f.lastHit.head, f.lastHit.body, f.lastHit.legs) > 1.5 && !f.gr) { for (const z of ['head', 'body', 'legs']) { f.cap[z] = 100; f.hp[z] = Math.min(100, f.hp[z] + 160 * dt); } f.inj.br.fill(0); f.inj.jt.fill(0); f.inj.wn = {}; f.stun = Math.max(0, f.stun - 40 * dt); }
      f.unans = 0; f.kdRound = 0;
    }
    this.grT = g.cfg.train === 'shoot' && g.gr ? (this.grT || 0) + dt : 0; if (this.grT > 2.5) this.place(g); // 태클 연습: 넘어가면 잠시 뒤 다시 마주 선다
    if (this.rs > 0 && (this.rs -= dt) <= 0) this.place(g); // 서브미션이 끝나면 잠시 뒤 다시 마주 선다
    const s = `${Math.min(9.99, g.F[0].dist || 0).toFixed(2)}m`, el = $('trn'), q = el.querySelector('i'), p = el.querySelector('p');
    if (q._t !== s) { q._t = s; q.textContent = s; } if (p._t !== this.txt) { p._t = this.txt; p.textContent = this.txt; }
  },
  place(g) { this.rs = this.grT = 0; for (const f of g.F) f.resetMatch(); g.startRound(); }
};
// 정해진 행동만 하는 상대. 거리를 맞추고 1.3~2.2초마다 한 번씩 낸다
AI.prototype.drill = function (dt, act) {
  const f = this.f; if (act === 'stand') return; if (act === 'guard') return this.press('RT');
  const dist = f.dist || 3, want = act === 'low' ? 1.18 : act === 'one' ? 1.1 : 1.5, e = dist - want; this.dlT = (this.dlT ?? 1) - dt;
  if (this.dl2 > 0) { this.dl2 -= dt; if (this.dl2 <= 0) this.press('Y'); return; } // 원투의 투
  if (Math.abs(e) > .08 && !f.strike) this.stick('L', 0, Math.sign(e) * clamp(Math.abs(e) / .25, .4, 1));
  if (this.dlT > 0 || e > .12 || f.state !== 'stand' || !f.canChain()) return;
  this.dlT = rnd(1.3, 2.2); if (act === 'low') this.press(chance(.6) ? 'B' : 'A'); else if (act === 'one') { this.press('X'); this.dl2 = .14; } else this.press('LT', 'A');
};
