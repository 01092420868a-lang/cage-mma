'use strict';
// ---------- CPU: 가상 패드에 입력을 넣는 방식 (사람과 같은 규칙) ----------
const AIP = {
  easy:   { tap: 5, react: .38, block: .34, slip: .12, back: .12, sprawl: .3, trBlock: .25, subDef: .25, aggr: .55, shoot: .04, subLag: .35, juke: .35, cover: .3, combo: .3, read: .15 },
  normal: { tap: 7, react: .26, block: .48, slip: .2, back: .12, sprawl: .55, trBlock: .45, subDef: .45, aggr: .85, shoot: .07, subLag: .22, juke: .55, cover: .5, combo: .55, read: .3 },
  hard:   { tap: 9, react: .17, block: .56, slip: .28, back: .1, sprawl: .8, trBlock: .65, subDef: .65, aggr: 1.1, shoot: .09, subLag: .12, juke: .75, cover: .7, combo: .8, read: .45 },
};
// 연승 도전: 단계가 오를수록 CPU가 강해진다. 1단계 쉬움 → 4단계 보통 → 7단계 어려움 → 12단계 최강(AIP_MAX)에서 멈춘다
const AIP_MAX = { tap: 11, react: .12, block: .64, slip: .34, back: .08, sprawl: .92, trBlock: .8, subDef: .8, aggr: 1.3, shoot: .1, subLag: .06, juke: .9, cover: .85, combo: .9, read: .6 };
function stageAIP(n) {
  const [A, B, t] = n <= 4 ? [AIP.easy, AIP.normal, (n - 1) / 3] : n <= 7 ? [AIP.normal, AIP.hard, (n - 4) / 3] : [AIP.hard, AIP_MAX, Math.min(1, (n - 7) / 5)];
  const o = {}; for (const k in A) o[k] = A[k] + (B[k] - A[k]) * clamp(t, 0, 1); return o;
}
const COMBOS = [['jab'], ['jab', 'cross'], ['jab', 'cross', 'lhook'], ['cross', 'lhook'], ['jab', 'rkick'], ['lkick'], ['rkick'], ['rcalf'], ['jab', 'rcalf'], ['jab', 'cross', 'rbody'], ['rhead'], ['teep'], ['lhook', 'cross'], ['jab', 'rupp', 'lhook'], ['bjab', 'lhook'],
  ['jab', 'rhook'], ['lupp', 'cross'], ['cross', 'lhook', 'rhook'], ['lhead'], ['obliq'], ['jab', 'rknee'],
  ['rbody'], ['lhook', 'rbody']]; // 리어 훅·리드 어퍼·리드 하이킥도 쓴다. 미들킥은 3연타 끝에만 있어 MMA 한 라운드(타격 130~155번)에 0~2번뿐이었다
// 특수기(킥복싱·MMA 공통)
const SP_COMBOS = [['sman'], ['jab', 'ovh'], ['swk'], ['rteep'], ['fknee'], ['jab', 'cross', 'swk'], ['ovh', 'lhook'], ['sbf'], ['lkick', 'sbf'], ['bsk'], ['jab', 'bsk'], ['fkick']];
// 킥복싱 CPU의 스타일(경기마다 하나). rg: 유지하려는 거리 더하기(m), rl: 그 거리를 바꾸는 폭(없으면 RG_L. 인파이터는 멀리 빠지지 않는다), cir: 옆으로 도는 정도, out: 치고 빠져나올 확률, dec: 공격 간격 배율, def: 가드·슬립·백스텝 배율,
//   ctr: 상대가 치고 거두는 틈에 받아칠 확률 배율과 받아치는 기술, main·sp: 주로 쓰는 콤보와 특수기, mix: [주 콤보, 특수기] 비율(나머지는 공통 COMBOS), gst: 서는 자세
const KB_STY = {
  press: { n: '인파이터', rg: -.15, rl: [-.08, 0, .05, .1, .15], cir: .6, out: .1, dec: 1, def: [1.6, 1.5, .3], ctr: 1.4, ret: ['cross', 'lhook', 'rkick'], mix: [.62, .14], gst: 'boxing',
    main: [['jab', 'cross', 'rkick'], ['jab', 'cross', 'rkick'], ['cross', 'lhook', 'rkick'], ['jab', 'cross', 'lhook'], ['blhook', 'cross'], ['jab', 'cross', 'blhook'], ['blhook', 'lhook', 'cross'], ['blhook', 'rkick'], ['rupp', 'lhook'], ['cross', 'lkick'], ['cross', 'lhook', 'rbody']],
    sp: [['jab', 'ovh'], ['ovh', 'lhook'], ['sman'], ['jab', 'cross', 'swk']] },
  kick: { n: '킥 전문가', rg: .12, cir: .7, out: .5, dec: 1.05, def: [.95, .8, 1], ctr: 1.2, ret: ['rbody', 'rkick', 'teep'], mix: [.62, .2], gst: 'kick',
    main: [['rbody'], ['rbody'], ['teep'], ['teep', 'rbody'], ['jab', 'rbody'], ['teep', 'cross'], ['rkick'], ['jab', 'rknee'], ['cross', 'rknee'], ['lhead'], ['jab', 'rhead'], ['lkick'], ['rcalf']],
    sp: [['swk'], ['rteep'], ['jab', 'cross', 'swk'], ['fknee'], ['fkick']] },
  count: { n: '카운터 파이터', rg: .1, cir: 1.3, out: .85, dec: 1.12, def: [.95, 1.4, 1.8], ctr: 1.6, ret: ['cross', 'cross', 'lhook', 'lkick', 'teep'], mix: [.58, .22], gst: 'base',
    main: [['jab'], ['jab'], ['jab', 'cross'], ['cross'], ['jab', 'rhead'], ['jab', 'cross', 'lkick'], ['lhead'], ['lkick'], ['jab', 'rcalf'], ['jab', 'teep'], ['jab', 'lhook'], ['teep']],
    sp: [['sbf'], ['bsk'], ['jab', 'bsk'], ['lkick', 'sbf'], ['rteep']] },
};
// 로킥을 체크한 뒤 받아치는 것(자료: 바로 로킥, 크로스, 팁킥)
const CHK_RET = [['rkick'], ['rkick'], ['cross'], ['cross', 'lhook'], ['teep'], ['swk']];
// 서 있는 상대에게 실제로 닿는 거리(고정 테스트 kreach)에서 0.02~0.04 뺀 값. 앞다리 킥은 스텝이 없어 뒷다리 킥보다 짧다
// (예전 값으로는 팁킥·왼 로킥을 닿지 않는 1.2~1.3m에서 차서 헛발질만 했다)
const REACH = { jab: 1.16, cross: 1.2, lhook: 1.08, rhook: 1.0, lupp: 1.0, rupp: 1.0, lkick: 1.14, rkick: 1.3, rcalf: 1.28, teep: 1.12, rbody: 1.32, lhead: 1.18, rhead: 1.25, bjab: 1.08, bcross: 1.14, blhook: 1.02, brhook: .96, obliq: 1.06, rknee: .9, sman: 1.5, ovh: 1.12, swk: 1.22, rteep: 1.22, fknee: 1.25, sbf: 1.12, bsk: 1.2, fkick: 1.3 };
const RGMIN = { sman: [1.1, 'cross'], fkick: [.95, 'rknee'], fknee: [.9, 'rknee'] }; // 뛰어드는 기술은 이보다 가까우면 대신 이것을 낸다: 붙어서 뛰면 팔다리를 뻗을 자리가 없다
const STRIKE_KEYS = { jab: ['X'], cross: ['Y'], lhook: ['LB', 'X'], rhook: ['LB', 'Y'], lupp: ['RB', 'X'], rupp: ['RB', 'Y'], lkick: ['A'], rkick: ['B'], rcalf: ['B'], lhead: ['LB', 'A'], rhead: ['LB', 'B'], teep: ['RB', 'A'], rbody: ['RB', 'B'], bjab: ['X'], bcross: ['Y'], blhook: ['LB', 'X'], brhook: ['LB', 'Y'], obliq: ['A'], rknee: ['B'], sman: ['LT', 'X'], ovh: ['LT', 'Y'], swk: ['LT', 'A'], rteep: ['LT', 'B'], fknee: ['LT', 'B'], sbf: ['LT', 'Y'], bsk: ['LT', 'A'], fkick: ['LT', 'B'] };

const FNP = [.55, 1.6]; // 페인트에 속을 확률, 속은 상대를 받아칠 확률(초당, read를 곱한다)
const _ai1 = new V3(), _ai2 = new V3();
// 킥복싱 CPU 스텝: RG_L 유지하려는 거리를 바꾸는 폭(m), RG_C 옆돌기(0이면 안 돎), RG_D 공격 결정 간격 배율(드나드느라 줄어든 타격 수를 예전만큼 맞춘다), RG_P 들어가서 치기까지 기다리는 시간(초)
const RG_L = [-.08, 0, .15, .3, .4], RG_C = [-1, -.5, 0, 0, 0, .5, 1], RG_D = .77, RG_P = .95;
class AI {
  constructor(f, diff) {
    this.f = f; this.p = typeof diff === 'object' && diff ? diff : AIP[diff] || AIP.normal; this.pad = new Pad('ai', -1); f.pad = this.pad;
    this.hist = []; this.t = 0; this.plan = []; this.decT = 1; this.circ = 1; this.circT = 0; this.ropeT = 0;
    this.holdRT = 0; this.slip = { x: 0, y: 0, t: 0 }; this.seen = new Set(); this.gT = 0; this.stickA = 0; this.subT = 0;
    this.style = pick(['striker', 'grappler', 'balanced']); this.sty = KB_STY[pick(Object.keys(KB_STY))];
  }
  snap(o, gr) {
    return {
      t: this.t, st: o.state, sid: o.strike ? o.strike.id : 0, sph: o.strike ? o.strike.ph : -1, spath: o.strike ? o.strike.d.path : '', stgt: o.strike ? o.strike.tgt : '', sr: o.strike ? o.strike.r : 0,
      bk: !!o.block, fn: o.fnQ ? o.fnN : 0, shid: o.sh ? o.sh.id : 0, sht: o.sh ? o.sh.t : 0,
      tr: gr && gr.tr && gr.tr.who === o ? { id: gr.tr.id, dir: gr.tr.dir } : null,
      se: gr && gr.subE && gr.subE.atk === o ? gr.subE.id : 0, gs: !!o.gs,
      aD: gr && gr.sub ? (gr.sub.atk === o ? gr.sub.aA : gr.sub.aD) : 0,
      gp: (sb => sb ? (sb.atk === o ? sb.pa : sb.pd) : -1)(gr && gr.struggle())
    };
  }
  seen1(id) { if (!id || this.seen.has(id)) return false; this.seen.add(id); if (this.seen.size > 200) this.seen.clear(); return true; }
  press(...names) { for (const n of names) this.pad.b[BTN[n]] = 1; }
  stick(side, x, y) { const i = side === 'L' ? 0 : 2; this.pad.ax[i] = x; this.pad.ax[i + 1] = -y; }
  update(dt) {
    const f = this.f, o = f.opp, g = f.g, pad = this.pad; this.t += dt;
    pad.latch(); pad.clear();
    this.hist.push(this.snap(o, g.gr)); while (this.hist.length > 2 && this.t - this.hist[1].t > this.p.react) this.hist.shift();
    const s = this.hist[0];
    if (!g.canAct()) return;
    const act = g.cfg.train; if (act && act !== 'free' && (f.state !== 'grapple' || act === 'stand' || act === 'guard')) return this.drill(dt, act);
    if (f.state === 'grapple' && g.gr) return this.grapple(dt, s, g.gr);
    if (f.state === 'stand' || f.state === 'reach' || f.state === 'shoot' || f.state === 'stuffed' || f.state === 'sprawl') this.stand(dt, s, o);
  }
  stand(dt, s, o) {
    const f = this.f, p = this.p, dist = f.dist || 3, sty = f.g.cfg.kb ? this.sty : null, D = sty ? sty.def : [1, 1, 1], pb = p.block * D[0], ps = p.slip * D[1], pk = p.back * D[2];
    // 방어 반응
    // 태클을 읽으면 대개 스프롤, 가까우면 가끔 카운터 니
    if (s.st === 'shoot' && this.seen1(s.shid) && s.sht < .3) { if (dist < 1.15 && f.canChain() && chance(p.read * .4)) { this.press('B'); this.stick('R', 0, -1); } else if (chance(p.sprawl)) this.press('LT'); }
    if (s.sid && s.sph >= 0 && s.sph < 2 && dist < 1.8 && this.seen1(s.sid)) {
      const r = Math.random();
      if (s.stgt === 'leg' || s.stgt === 'calf' || s.stgt === 'knee') { if (r < pb) this.press('RT'); }
      else if (r < pb) this.holdRT = rnd(.3, .5);
      else if (r < pb + ps) { this.slip.t = .28; if (s.spath === 'hook') { this.slip.x = 0; this.slip.y = -1; } else { this.slip.x = pick([-1, 1]); this.slip.y = -.3; } }
      else if (r < pb + ps + pk) this.backT = .35;
    }
    // 상대의 페인트에 속는다: 진짜 공격보다는 덜, 가드를 올리거나 한 발 물러난다. 속임수를 잘 읽을수록(read) 덜 속는다
    if (s.fn && dist < 1.9 && this.seen1('f' + s.fn) && !f.strike && chance(FNP[0] * (1 - .6 * p.read))) { if (chance(pk + .25)) this.backT = .22; else this.holdRT = Math.max(this.holdRT || 0, rnd(.25, .45)); }
    if (this.holdRT > 0) { this.holdRT -= dt; this.press('RT'); }
    if (this.slip.t > 0) { this.slip.t -= dt; this.stick('R', this.slip.x, this.slip.y); }
    // 거리 관리
    let want = sty ? 1.14 + sty.rg : this.style === 'grappler' ? 1.05 : this.style === 'striker' ? 1.22 : 1.12, my;
    const kb = f.g.cfg.kb;
    if (kb) {
      // 공방과 탐색을 번갈아 한다: 누가 치면 1.6초 동안은 서로 3배로 빨리 받아치고, 끝나면 25cm 더 떨어져 1.8~3.4초 간을 본다.
      //   전에는 한두 방 치고 1.5초 쉬는 일이 고르게 이어졌다(공방 평균 1.1~1.4초). 세계선수권 경기 분석은 공방 2.2초, 탐색 2.3초다
      //   상대가 쉬지 않고 치면 보통 속도로 받아치다가 3.2초마다 다시 몰아친다(계속 쉬는 상태로 두면 연타에 가만히 맞는다)
      this.htT = f.strike || o.strike ? 0 : (this.htT ?? 9) + dt;
      this.htN = this.htT < .8 ? ((this.htN || 0) + dt) % 3.2 : 0;
      const hot = this.htT < .8 && this.htN < 1.6;
      if (this.htO && !hot) this.decT = Math.max(this.decT, rnd(1.8, 3.4)); this.htO = hot;
      this.htW = hot ? (o.ai ? 3 : 2) : /* 사람이 상대면 덜 몰아친다: 3배면 보통 난이도에서 맞는 수가 37% 늘었다 */ this.htT < .8 ? 1 : .6; if (this.htT > .3 && !hot) want += .25;
      // 킥복싱: 한 거리에 서서 옆으로만 돌지 않고, 유지하려는 거리를 0.4~1.2초마다 바꿔 들어갔다 빠진다. 치고 나면 자주 빠져나온다
      // (전에는 서 있는 시간의 74%가 옆돌기, 앞뒤 움직임은 8%였다)
      this.rgT = (this.rgT || 0) - dt;
      if (this.wasS && !f.strike && !this.plan.length && chance(sty.out)) { this.rgO = rnd(.3, .5); this.rgT = rnd(.4, .8); }
      this.wasS = !!f.strike;
      if (this.rgT <= 0) { this.rgO = pick(sty && sty.rl || RG_L); this.rgT = rnd(.4, 1.2); }
      want += this.rgO; const e = dist - want; my = Math.abs(e) < .07 ? 0 : Math.sign(e) * clamp(Math.abs(e) / .2, .5, 1);
    } else my = dist > want + .06 ? 1 : dist < want - .22 ? -1 : 0;
    if (this.plan.length && this.planT > 0) { this.planT -= dt; if (dist > REACH[this.plan[0]] - .02) my = 1; if (this.planT <= 0) this.plan = []; }
    this.circT -= dt; if (this.circT <= 0) { this.circ = pick(kb ? RG_C : [-1, -.5, 0, .5, 1]) * (sty ? sty.cir : 1); this.circT = rnd(.6, 1.8); }
    if (this.backT > 0) { this.backT -= dt; my = -1; }
    if (f.stam < 25 && dist < 1.6) my = -.8;
    // 휘청이면 가드를 올리고 물러나거나 붙잡아 버틴다. 가끔은 받아친다(심판에게 방어 의사를 보여야 한다)
    if (f.rockT > 0) {
      my = dist < 1.5 ? -1 : my; if (!(this.holdRT > 0) && chance(dt * 3)) this.holdRT = rnd(.4, .9);
      if (dist < 1.15 && !f.g.cfg.kb && chance(dt * .8)) { this.press('LT', 'Y'); return; }
      if (dist < 1.4 && f.canChain && f.canChain() && chance(dt * .9 * p.aggr)) { this.plan = [pick(['jab', 'cross', 'lhook'])]; this.planT = .4; }
    }
    // 로프·코너 탈출: 뒤가 로프면 더 물러나지 않고 링 가운데 쪽 옆으로 돌아 나간다. 상대가 붙어 있으면 팁킥·잽으로 자리를 만든다
    // (전에는 킥복싱 CPU끼리 26.8% 시간을 로프 0.5m 안에서 보냈고, 한 번에 22초까지 몰려 맞은 타격의 45%가 로프에서 나왔다)
    { const fw = fwdV(f.yaw, _ai1); let room = 9, behind = 9;
      for (const e of ARENA_N) { const r = (ARENA_A - .35) - (f.pos.x * e.nx + f.pos.z * e.nz); room = Math.min(room, r); if (fw.x * e.nx + fw.z * e.nz < -.35) behind = Math.min(behind, r); }
      if (room < .55) {
        this.ropeT += dt;
        if (behind < .45 && my < 0) my = 0;
        if (this.ropeT > .3 + 3 * (1 - (p.juke ?? .55)) ** 2) { /* 몰린 걸 알아채는 데 걸리는 시간: 쉬움 1.6초, 보통 .9초, 어려움 .5초 */ const lf = leftV(f.yaw, _ai2), s = Math.sign(lf.x * f.pos.x + lf.z * f.pos.z) || 1; this.circ = s * 1.4; this.circT = .4; if (my > 0 && dist < 1.3) my = 0; }
        if (dist < 1.3 && !this.plan.length && f.canChain && f.canChain() && chance(dt * 1.2 * (p.aggr || 1))) { this.plan = [pick(['teep', 'jab', 'jab', 'rteep'])]; this.planT = .4; }
      } else this.ropeT = 0;
      // 컷오프: 상대가 로프 0.9m 안에 있고 내가 링 가운데 쪽이면, 상대가 옆으로 빠지는 쪽으로 같이 옆걸음해 길을 막고 거리를 좁힌다.
      // 상대 옆걸음을 읽는 정도(read)가 높을수록 자주 따라간다. 상대 옆 속도가 작으면 내 쪽 가운데를 지키며 압박만 한다
      if (this.ropeT === 0 && o.state === 'stand') { let oroom = 9; for (const e of ARENA_N) oroom = Math.min(oroom, (ARENA_A - .35) - (o.pos.x * e.nx + o.pos.z * e.nz));
        if (oroom < .9 && room > oroom + .3 && dist < 2.4) {
          const lf = leftV(f.yaw, _ai2), lv = o.vel.x * lf.x + o.vel.z * lf.z;
          if (Math.abs(lv) > .5 && chance(dt * 6 * (p.read ?? .3))) { this.circ = -Math.sign(lv) * 1.3; this.circT = .35; } // 스틱 x가 +면 오른쪽(-lf)으로 걷는다
          if (dist > want - .05 && !(f.stam < 25)) my = Math.max(my, .7);
        } } }
    // 스틱을 0.2초에 걸쳐 옮긴다: 사람 손처럼 방향이 한 프레임에 뒤집히지 않는다
    if (kb) { const c = clamp(this.circ * .7, -1, 1), m = 5 * dt; this.mvY = (this.mvY || 0) + clamp(my - (this.mvY || 0), -m, m); this.mvX = (this.mvX || 0) + clamp(c - (this.mvX || 0), -m, m); this.stick('L', this.mvX, this.mvY); }
    else this.stick('L', clamp(this.circ * .7, -1, 1), my);
    if (o.state === 'down' && dist < 1.9 && !f.g.cfg.kb && chance(dt * 2)) { this.press('LT'); return; }
    if (f.state !== 'stand') return;
    // 공격
    this.decT -= dt * (kb ? this.htW : 1);
    if (this.plan.length) {
      if (f.canChain() && dist <= REACH[this.plan[0]] + .02) {
        const q = this.plan.shift(), m = RGMIN[q], n = m && dist < m[0] ? m[1] : q; this.press(...STRIKE_KEYS[n].flatMap(k => k === 'LT' && !f.g.cfg.kb ? ['LB', 'RB'] : k)); // MMA에서는 LT가 레슬링이라 특수기를 LB+RB로 낸다
        if (n === 'bjab' || n === 'bcross' || n === 'blhook' || n === 'brhook' || n === 'obliq' || n === 'rknee' || n === 'fknee' || n === 'sbf' || n === 'bsk') this.stick('R', 0, -1); else if (n === 'fkick' || n === 'rcalf') this.stick('R', 0, 1);
      }
      return;
    }
    // 로킥을 정강이로 막았으면 찬 쪽이 다리를 거두기 전에 바로 받아친다(체크 앤 리턴). 전에는 체크하고 가만히 서 있는 일이 절반을 넘었다
    { const c = f.stats.chk, d = c > (this.ckN ?? c); this.ckN = c;
      if (d && chance(.3 + .6 * p.combo)) this.ckR = .45;
      if (this.ckR > 0) this.ckR -= dt;
      if (this.ckR > 0 && !(f.chkT > .06) && f.stam > 18 && f.rockT <= 0) { this.ckR = 0; /* 든 발이 거의 내려온 뒤에 찬다 */ const w = CHK_RET.filter(q => dist < REACH[q[0]] + .12); if (w.length) { this.plan = pick(w).slice(); this.planT = .5; this.holdRT = this.backT = 0; return; } } }
    if (o.strike && o.strike.ph === 2 && dist < 1.45 && this.seen1('p' + o.strike.id) && chance(p.aggr * .12 * (sty ? sty.ctr : 1))) { this.plan = [pick(sty ? sty.ret : ['cross', 'lhook', 'rkick'])]; this.planT = .4; return; }
    // 사거리 안에서는 가드를 자주 올려 둔다. 잽처럼 빠른 공격은 보고 막을 수 없어서 미리 올린 가드로 막아야 한다
    //   상대가 0.7초 넘게 공격하지 않으면 덜 올린다. 전에는 상대가 가만히 있어도 30~40%를 웅크리고 있어서 스탠스마다 다른 손 모양이 안 보이고 손이 굳어 보였다
    this.oaT = o.strike ? 0 : (this.oaT ?? 9) + dt;
    if (dist < 1.4 && !(this.holdRT > 0) && chance(dt * pb * (this.oaT < .7 ? 3.84 : .72))) this.holdRT = rnd(.4, .88);
    // 앞다리가 로우킥으로 많이 상하면 스탠스를 바꿔 다친 다리를 뒤로 뺀다(실제 경기에서 흔한 대응). 한 번 바꾸면 다시 돌아가지 않는다
    if (!this.swSt && f.legHurt() > .45 && !f.strike && chance(dt * .5)) { this.swSt = 1; this.press('RS'); }
    // 상대 가드가 벌어지면 바로 큰 것을 넣는다. 내 가드가 곧 깨질 것 같으면 가드를 풀고 물러난다
    if (o.gbT > .15 && dist < 1.35 && this.seen1('g' + (o.gbI > 0 ? o.g.time | 0 : 0)) && chance(.4 + .5 * p.combo)) { this.plan = pick([['cross', 'lhook'], ['cross', 'lhook'], ['lhook', 'cross'], ['jab', 'cross'], ['rbody']]).slice(); this.planT = .5; return; }
    if (f.gbG > .7 && this.holdRT > 0 && chance(dt * 6 * p.read)) { this.holdRT = 0; this.backT = .35; }
    // 상대가 휘청이면 몰아쳐 끝내러 간다
    if (o.rockT > 0 && o.state === 'stand' && f.rockT <= 0 && dist < 1.8 && f.stam > 10 && this.decT > .6) this.decT = rnd(.15, .6) / p.aggr;
    // 킥복싱: 간을 보는 동안 2~5초마다 치는 척한다. 공격을 정하기 직전이면 더 자주 건다. 상대가 속아 얼굴을 가리면 가끔 비어 있는 몸통·다리를 바로 친다
    if (kb && dist < 1.75 && f.stam > 15 && f.rockT <= 0) {
      this.fnW = (this.fnW ?? rnd(.5, 2)) - dt * (this.decT < .6 ? 2 : 1);
      if (this.fnW <= 0 && !(this.holdRT > 0) && !(this.backT > 0)) { const k = Math.abs(this.fnR || 0) > 1 ? (this.fnR > 0 ? 1 : 0) : chance(.72) ? 0 : 1; if (f.feint(k)) { const d = k ? -1 : 1; this.fnR = d * (this.fnR || 0) > 0 ? this.fnR + d : d; /* 같은 것은 두 번까지만 이어 건다 */ this.fnW = rnd(2, 5.5); this.fnG = .45; if (this.decT < .3) this.decT = .3; } else this.fnW = .2; }
      if (this.fnG > 0) { this.fnG -= dt; if (s.bk && dist < 1.3 && this.decT > .3 && chance(dt * FNP[1] * p.read)) { this.fnG = 0; this.plan = pick([['blhook'], ['rkick'], ['rcalf'], ['rbody'], ['lkick']]).slice(); this.planT = .5; return; } }
    }
    if (this.decT <= 0 && dist < 1.7 && f.stam > 18) {
      // 실제 경기처럼 거리 재기·페인트 시간을 둔다(예전엔 초당 1회 넘게 쳐서 라운드당 유효타가 너무 많았다)
      // 4~10초면 CPU끼리 둘이 합쳐 분당 14번쯤밖에 안 쳐서 밋밋했다(사용자: '박진감 넘치게'). 2.8~7초로 줄인다
      this.decT = rnd(2.8, 7) / p.aggr * (1.25 - .25 * f.stamF) * (kb ? RG_D * sty.dec : 1);
      const shootW = this.style === 'grappler' ? 2.5 : this.style === 'striker' ? .5 : 1;
      // 라운드 초반 10초는 거리를 재느라 태클을 거의 안 한다
      const feel = (f.g.cfg.rtime - f.g.timer) < 10 ? .15 : 1;
      if (dist < 1.4 && f.stam > 35 && !f.g.cfg.kb && chance(p.shoot * shootW * .5 * feel)) { this.press('LT', chance(.6) ? 'A' : 'X'); return; }
      if (dist < 1.1 && !f.g.cfg.kb && chance(.05 * shootW * feel)) { this.press('LT', 'Y'); return; }
      let c = pick(COMBOS); if (!chance(p.combo)) c = c.slice(0, 1);
      // 부상 의식: 상대가 절뚝이면(무릎 과부하) 그 다리를 더 노리고, 내 무릎이 다쳤으면 그 다리로 차는 콤보는 피한다
      const ow = Math.max(o.legW(0), o.legW(1), .7 * o.legHurt());
      if (ow > 0 && chance(.25 + .5 * ow)) c = pick([['rkick'], ['lkick'], ['rcalf'], ['obliq'], ['jab', 'rkick']]);
      const lead = f.stance > 0 ? 0 : 1, bad = n => { const k = STR[n]; return k && k.limb === 'f' && chance(1.4 * f.legW(k.lead ? lead : 1 - lead)); };
      if (c.some(bad)) c = pick([['jab', 'cross'], ['jab'], ['cross', 'lhook']]);
      // 몸통 공략: 7번에 1번꼴로(상대 몸통이 다쳤으면 더 자주) 바디 훅·바디 크로스를 섞는다. 전에는 몸통 펀치가 바디 잽 하나뿐이었다
      //   b로 시작하는 이름은 같은 버튼에 오른스틱 아래를 더한 것(목표만 몸통으로 바뀐다). 레벨을 바꿔 바디로 들어갔다가 머리로 올리는 콤보도 쓴다
      if (chance(.14 + .3 * clamp((70 - o.hp.body) / 50, 0, 1))) c = pick([['blhook'], ['jab', 'blhook'], ['jab', 'bcross'], ['bjab', 'lhook'], ['cross', 'blhook', 'lhook'], ['brhook', 'lhook'], ['jab', 'cross', 'blhook']]);
      // 킥복싱: 스타일의 주 콤보와 특수기를 mix 비율로 한 번에 나눠 고른다(따로 굴리면 뒤의 선택이 앞의 킥 콤보를 덮어써 킥이 17%만 남았다).
      //   킥 콤보를 자를 때는 킥을 남기고, 다친 다리로 차는 콤보면 펀치로 바꾼다
      if (f.g.cfg.kb) { const r = rnd(0, 1);
        if (r < sty.mix[1]) c = pick(sty.sp);
        else if (r < sty.mix[0] + sty.mix[1]) { c = pick(sty.main); if (!chance(p.combo)) c = c.slice(-1); if (c.some(bad)) c = pick([['jab', 'cross'], ['jab'], ['cross', 'lhook']]); } }
      // MMA도 특수기를 섞는다. 빗나가면 태클에 걸리기 쉬워 킥복싱(28%)보다 드물게, 그래플러는 더 드물게 쓴다
      else if (chance(this.style === 'grappler' ? .08 : .16)) { c = pick(SP_COMBOS); if (c.some(bad)) c = pick([['jab', 'ovh'], ['sman'], ['sbf']]); }
      this.plan = c.slice(); this.planT = kb ? RG_P : .7;
    }
  }
  // 게이지: 상대 막대 위치는 반응 시간만큼 늦게 본다. 거는 쪽은 쫓고, 막는 쪽은 도망치다 구석에 몰리면 반대쪽으로 빠져나간다
  gauge(dt, s, sb) {
    const f = this.f, p = this.p, atk = sb.atk === f, me = atk ? sb.pa : sb.pd, op = s.gp >= 0 ? s.gp : (atk ? sb.pd : sb.pa);
    // 막는 쪽은 빠져나가려고 더 빠르게 움직인다(전에는 AI끼리 잠긴 서브미션의 91%가 그대로 탭으로 끝났다)
    const amp = Math.min(1, p.tap / (atk ? 9 : 8)) * this.sbM;
    let lx;
    if (atk) lx = clamp((op - me) * 9, -1, 1);
    else {
      let away = Math.sign(me - op) || (me < .5 ? 1 : -1);
      if (this.jk > 0) { this.jk -= dt; lx = this.jkD; }
      else {
        const wall = (away < 0 && me < .14) || (away > 0 && me > .86);
        if (wall && Math.abs(me - op) < .32 && chance(dt * 12 * p.juke)) { this.jk = rnd(.6, .9); this.jkD = -away; lx = -away; }
        else lx = away;
      }
    }
    this.stick('L', lx * amp, 0);
  }
  grapple(dt, s, gr) {
    const f = this.f, p = this.p, role = gr.role(f), pos = gr.pos, o = gr.other(f);
    // 힘겨루기: 서브미션은 게이지 막대를 쫓거나 피하고, 전환은 박자마다 행동을 고른다
    const sb = gr.struggle();
    if (sb && (sb.atk === f || sb.def === f)) {
      if (this.sbId !== sb) { this.sbId = sb; this.jk = 0; this.sbM = rnd(.8, 1.1); }
      this.gauge(dt, s, sb);
      return;
    }
    // 반응: 전환 막기 / 서브 차단 / 커버
    if (s.se && this.seen1('s' + s.se) && chance(Math.min(.95, p.subDef * subLv(gr.subE && gr.subE.d).stuff * (gr.subE && !gr.subE.atk.ai ? SUBD[f.g.opts.subDiff || 'normal'].stuff : 1)))) { this.press('LT'); return; }
    if (s.gs && chance(p.cover)) this.coverT = .35;
    if (role === 'bot' && pos !== 'CLINCH' && !this.coverT && chance(dt * 3 * p.cover)) this.coverT = rnd(.4, 1.2);
    if (this.coverT > 0) { this.coverT -= dt; this.press('RT'); }
    if (this.flickT > 0) { this.flickT -= dt; this.stick('R', this.fx, this.fy); return; }
    if (f.lockT > 0 || gr.tr || gr.subE || f.gs) return;
    // 포지션을 잡은 직후엔 자리부터 굳힌다(바로 서브를 걸면 1분 안에 끝나는 경기가 많았다)
    if (this.posK !== pos + role) { this.posK = pos + role; this.posT = 0; }
    this.posT += dt; this.subCd = (this.subCd || 0) - dt;
    this.gT -= dt; if (this.gT > 0) return;
    // 상대가 쓰러진 뒤 흔들리는 동안엔 전환·서브보다 파운딩으로 끝내러 간다
    const dmg0 = (GS_DMG[pos] || {})[role] || {};
    if (role === 'bot' && f.rockT > 0 && chance(.6)) { this.coverT = rnd(.6, 1.2); return; } // 흔들리는 동안은 주로 버틴다(가끔 몸부림쳐 탈출 시도)
    if (role === 'top' && o.rockT > 0 && dmg0.punch) { this.gT = rnd(.3, .55); this.press(dmg0.elbow && chance(.3) ? 'LB' : 'RB', pick(['X', 'Y'])); return; }
    this.gT = rnd(.45, 1.0) / p.aggr;
    const trs = (GT[pos] && GT[pos][role]) || {}, subs = (SUBS[pos] && SUBS[pos][role]) || {}, dmg = (GS_DMG[pos] || {})[role] || {};
    const r = Math.random();
    const subKeys = Object.keys(subs);
    // 상대가 멀쩡하면 서브미션은 아껴 두고, 지치거나 맞아서 흔들릴 때 노린다
    const hurt = 1 + (o.hp.head < 60 ? .8 : 0) + (o.rockT > 0 ? 1 : 0);
    const subChance = (subKeys.length && this.posT > 4 && this.subCd <= 0 ? .05 : 0) * (1.6 - o.stamF) * hurt * (this.style === 'grappler' ? 1.6 : 1);
    if (r < subChance && f.stam > 25) {
      // 쉬운 기술일수록 자주 노린다 (lv1 가중치 5, lv5 가중치 1)
      let tot = 0; for (const k of subKeys) tot += 6 - (subs[k].lv || 3);
      let x = Math.random() * tot, key = subKeys[0];
      for (const k of subKeys) { x -= 6 - (subs[k].lv || 3); if (x <= 0) { key = k; break; } }
      if (chance(.35 + .13 * (6 - (subs[key].lv || 3)))) { this.press('LT', key); this.subCd = rnd(8, 14); return; } // 한 번 시도하면 다시 각을 만들 시간이 필요하다
    }
    const pref = this.transPref(pos, role, f, o);
    // 포지션 전진은 서두르지 않는다(위에서는 상대가 지칠수록 자주), 나쁜 자세 밑에 깔리면 탈출을 자주 시도
    const trC = role === 'top' ? .14 + .2 * (1 - o.stamF) : ({ SIDE: .4, MOUNT: .42, BACK: .5 }[pos] || .3);
    // 스태미나를 다 쓰면 서브미션에 무방비가 되므로 여유(15)를 남기고 전환을 시도한다
    if (r < subChance + trC && pref && trs[pref] && f.stam > trs[pref].c + 15) { this.flick(pref); return; }
    // 매 판단마다 치지는 않는다: 자세 유지·그립 싸움에 쓰는 시간도 있다
    if ((dmg.punch || dmg.knee) && chance(role === 'top' ? (o.rockT > 0 ? .9 : .3) : .15)) {
      if (pos === 'CLINCH' && chance(.5)) this.press(chance(.3) ? 'LB' : 'RB', pick(['A', 'B']));
      else this.press(dmg.elbow && chance(.3) ? 'LB' : 'RB', pick(['X', 'Y']));
    }
  }
  transPref(pos, role, f, o) {
    if (role === 'top') {
      if (pos === 'CLINCH') return f.stam < 30 ? 'down' : pick(['up', 'left', 'right']);
      if (this.style === 'striker' && chance(.25)) return 'up';
      return { GUARD: chance(.7) ? 'right' : 'left', HALF: chance(.7) ? 'right' : 'left', SIDE: 'right', MOUNT: chance(.15) ? 'right' : null, BACK: null }[pos];
    }
    if (pos === 'CLINCH') return chance(.6) ? 'down' : 'up';
    if (this.style === 'striker' && chance(.5)) return 'up';
    // 아래에서는 스윕·회복만큼 '일어나기'(케이지 벽 타고 일어서기)도 자주 노린다
    return { GUARD: pick(['right', 'left', 'up', 'up']), HALF: pick(['right', 'left', 'up']), SIDE: pick(['right', 'left', 'up']), MOUNT: pick(['right', 'left']), BACK: chance(.4) ? 'up' : 'right' }[pos];
  }
  flick(dir) { const v = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] }[dir]; this.fx = v[0]; this.fy = v[1]; this.flickT = .12; this.stick('R', v[0], v[1]); }
}
