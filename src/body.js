'use strict';
// ---------- 몸: 관절, 포즈(IK), 마네킹 렌더러, 래그돌 ----------
const J = { PEL: 0, CHE: 1, HEAD: 2, NOSE: 3, SHL: 4, ELL: 5, HAL: 6, SHR: 7, ELR: 8, HAR: 9, HIPL: 10, KNL: 11, FTL: 12, TOEL: 13, HIPR: 14, KNR: 15, FTR: 16, TOER: 17 };
const NJ = 18;
const DIM = { spine: .46, neck: .22, shX: .19, shY: -.03, up: .31, fo: .31, hipX: .095, hipY: -.08, th: .455, sh: .455, toe: .13 };
const SH_IDX = [J.SHL, J.SHR], EL_IDX = [J.ELL, J.ELR], HA_IDX = [J.HAL, J.HAR];
const HIP_IDX = [J.HIPL, J.HIPR], KN_IDX = [J.KNL, J.KNR], FT_IDX = [J.FTL, J.FTR], TOE_IDX = [J.TOEL, J.TOER];

// 2본 IK: root→mid→end, pole 방향으로 관절이 꺾임. 반환값 = 닿지 못한 거리
const _tb = { d: new V3(), dir: new V3(), p: new V3(), q: new V3() };
function twoBone(root, tgt, a, b, pole, mid, end, sw, k) {
  const d = _tb.d.subVectors(tgt, root), L = d.length();
  const dir = _tb.dir;
  if (L > 1e-6) dir.copy(d).multiplyScalar(1 / L); else dir.set(0, -1, 0);
  const reach = clamp(L, Math.abs(a - b) + .02, a + b - .0005);
  const ca = clamp((a * a + reach * reach - b * b) / (2 * a * reach), -1, 1), sa = Math.sqrt(1 - ca * ca);
  const p = _tb.p.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (p.lengthSq() < 1e-8) { p.set(dir.y, -dir.x, 0); if (p.lengthSq() < 1e-8) p.set(1, 0, 0); }
  p.normalize();
  // 팔꿈치·무릎이 꺾이는 방향(스위블)을 직전 방향에서 조금씩만 돌린다. 손이 어깨 가까이 있으면 손이 조금만 움직여도 팔꿈치가 크게 튀기 때문
  if (sw) {
    if (sw.lengthSq() > .5) { const q = _tb.q.copy(sw).addScaledVector(dir, -sw.dot(dir)); if (q.lengthSq() > 1e-6) { q.normalize(); p.lerpVectors(q, p, k).normalize(); } }
    sw.copy(p);
  }
  mid.copy(root).addScaledVector(dir, a * ca).addScaledVector(p, a * sa);
  end.copy(root).addScaledVector(dir, reach);
  return L - reach;
}

class Pose {
  constructor() {
    this.pel = new V3(0, .92, 0); this.pq = new QT(); this.sp = new QT(); this.nk = new QT();
    this.h = [new V3(), new V3()]; this.ep = [new V3(0, -1, 0), new V3(0, -1, 0)];
    this.f = [new V3(), new V3()]; this.kp = [new V3(0, 0, 1), new V3(0, 0, 1)]; this.td = [new V3(0, 0, 1), new V3(0, 0, 1)];
  }
  copy(o) {
    this.pel.copy(o.pel); this.pq.copy(o.pq); this.sp.copy(o.sp); this.nk.copy(o.nk);
    for (let i = 0; i < 2; i++) { this.h[i].copy(o.h[i]); this.ep[i].copy(o.ep[i]); this.f[i].copy(o.f[i]); this.kp[i].copy(o.kp[i]); this.td[i].copy(o.td[i]); }
    return this;
  }
  // k: 몸통 블렌드, kl: [왼손, 오른손, 왼발, 오른발] 블렌드
  toward(o, k, kl) {
    this.pel.lerp(o.pel, k); this.pq.slerp(o.pq, k); this.sp.slerp(o.sp, k); this.nk.slerp(o.nk, k);
    for (let i = 0; i < 2; i++) {
      const kh = kl ? kl[i] : k, kf = kl ? kl[2 + i] : k;
      this.h[i].lerp(o.h[i], kh); this.ep[i].lerp(o.ep[i], kh);
      this.f[i].lerp(o.f[i], kf); this.kp[i].lerp(o.kp[i], kf); this.td[i].lerp(o.td[i], kf);
    }
    return this;
  }
}

// ---------- 2차 스프링-댐퍼(임계 감쇠) ----------
// 1차 지수 보간(lerp)은 위치는 이어지지만 목표가 바뀌는 순간 속도가 뚝 끊긴다. 속도까지 이어지게 위치·속도를 함께 적분한다
function sprV(x, v, T, w, dt) {
  if (!(w < 1e3)) { v.subVectors(T, x).multiplyScalar(1 / dt); if (v.lengthSq() > 144) v.setLength(12); x.copy(T); return; }
  const e = Math.exp(-w * dt);
  for (const c of 'xyz') { const d = x[c] - T[c], t = (v[c] + w * d) * dt; v[c] = (v[c] - w * t) * e; x[c] = T[c] + (d + t) * e; }
}
const _sq = new QT(), _sv = new V3();
function sprQ(q, v, T, w, dt) {
  // 현재 = exp(d)·목표 로 두고, 회전 차이 d(축·각 벡터)를 0으로 끌어당긴다
  _sq.copy(T).invert().premultiply(q); if (_sq.w < 0) { _sq.x = -_sq.x; _sq.y = -_sq.y; _sq.z = -_sq.z; _sq.w = -_sq.w; }
  const s = Math.sqrt(_sq.x * _sq.x + _sq.y * _sq.y + _sq.z * _sq.z), ang = 2 * Math.atan2(s, _sq.w);
  if (s > 1e-7) _sv.set(_sq.x, _sq.y, _sq.z).multiplyScalar(ang / s); else _sv.set(0, 0, 0);
  if (!(w < 1e3)) { v.copy(_sv).multiplyScalar(-1 / dt); q.copy(T); return; }
  const e = Math.exp(-w * dt);
  for (const c of 'xyz') { const d = _sv[c], t = (v[c] + w * d) * dt; v[c] = (v[c] - w * t) * e; _sv[c] = (d + t) * e; }
  const a2 = _sv.length(); if (a2 < 1e-7) { q.copy(T); return; }
  _sq.setFromAxisAngle(_sv.multiplyScalar(1 / a2), a2); q.copy(_sq).multiply(T);
}
class PoseVel {
  constructor() { this.pel = new V3(); this.pq = new V3(); this.sp = new V3(); this.nk = new V3(); this.h = [new V3(), new V3()]; this.ep = [new V3(), new V3()]; this.f = [new V3(), new V3()]; this.kp = [new V3(), new V3()]; this.td = [new V3(), new V3()]; }
  zero() { for (const k of ['pel', 'pq', 'sp', 'nk']) this[k].set(0, 0, 0); for (let i = 0; i < 2; i++) for (const k of ['h', 'ep', 'f', 'kp', 'td']) this[k][i].set(0, 0, 0); }
}
// P를 목표 T 쪽으로 스프링으로 끌어간다. w: 몸통 고유진동수(rad/s), wl: [왼손, 오른손, 왼발, 오른발] (Infinity면 그대로 따라감)
function springPose(P, V, T, w, wl, dt) {
  sprV(P.pel, V.pel, T.pel, w, dt); sprQ(P.pq, V.pq, T.pq, w, dt); sprQ(P.sp, V.sp, T.sp, w, dt); sprQ(P.nk, V.nk, T.nk, w * 1.2, dt);
  for (let i = 0; i < 2; i++) {
    const wh = wl[i], wf = wl[2 + i];
    sprV(P.h[i], V.h[i], T.h[i], wh, dt); sprV(P.ep[i], V.ep[i], T.ep[i], wh, dt);
    sprV(P.f[i], V.f[i], T.f[i], wf, dt); sprV(P.kp[i], V.kp[i], T.kp[i], wf, dt); sprV(P.td[i], V.td[i], T.td[i], wf, dt);
  }
}
const _cq = new QT(), _hq = new QT();
function solvePose(P, Jo, M) {
  const sw = M ? M.sw : null, sk = M ? M.sk : null;
  Jo[J.PEL].copy(P.pel);
  _cq.copy(P.pq).multiply(P.sp); _hq.copy(_cq).multiply(P.nk);
  Jo[J.CHE].set(0, DIM.spine, 0).applyQuaternion(_cq).add(P.pel);
  Jo[J.HEAD].set(0, DIM.neck, .03).applyQuaternion(_hq).add(Jo[J.CHE]);
  Jo[J.NOSE].set(0, 0, .12).applyQuaternion(_hq).add(Jo[J.HEAD]);
  Jo[J.SHL].set(DIM.shX, DIM.shY, -.02).applyQuaternion(_cq).add(Jo[J.CHE]);
  Jo[J.SHR].set(-DIM.shX, DIM.shY, -.02).applyQuaternion(_cq).add(Jo[J.CHE]);
  const r0 = twoBone(Jo[J.SHL], P.h[0], DIM.up, DIM.fo, P.ep[0].lengthSq() > 1e-6 ? P.ep[0] : UPV, Jo[J.ELL], Jo[J.HAL], sw && sw[0], sk && sk[0]);
  const r1 = twoBone(Jo[J.SHR], P.h[1], DIM.up, DIM.fo, P.ep[1].lengthSq() > 1e-6 ? P.ep[1] : UPV, Jo[J.ELR], Jo[J.HAR], sw && sw[1], sk && sk[1]);
  Jo[J.HIPL].set(DIM.hipX, DIM.hipY, 0).applyQuaternion(P.pq).add(P.pel);
  Jo[J.HIPR].set(-DIM.hipX, DIM.hipY, 0).applyQuaternion(P.pq).add(P.pel);
  const r2 = twoBone(Jo[J.HIPL], P.f[0], DIM.th, DIM.sh, P.kp[0], Jo[J.KNL], Jo[J.FTL], sw && sw[2], sk && sk[2]);
  const r3 = twoBone(Jo[J.HIPR], P.f[1], DIM.th, DIM.sh, P.kp[1], Jo[J.KNR], Jo[J.FTR], sw && sw[3], sk && sk[3]);
  for (let i = 0; i < 2; i++) {
    const t = P.td[i]; const L = t.length() || 1;
    Jo[TOE_IDX[i]].copy(t).multiplyScalar(DIM.toe / L).add(Jo[FT_IDX[i]]);
  }
  solvePose.miss = [r0, r1, r2, r3];
}

// ---------- 마네킹 ----------
const GEO = { sph: new THREE.SphereGeometry(1, 20, 14), cyl: new THREE.CylinderGeometry(1, 1, 1, 14, 1), box: new THREE.BoxGeometry(1, 1, 1) };
const _x = new V3(), _y = new V3(), _z = new V3(), _a = new V3(), _b = new V3(), _m4 = new THREE.Matrix4();
function frameXY(xv, yv, out) {
  _x.copy(xv).normalize(); _z.crossVectors(_x, yv).normalize(); _y.crossVectors(_z, _x);
  _m4.makeBasis(_x, _y, _z); return out.setFromRotationMatrix(_m4);
}
function frameZX(zv, xv, out) {
  _z.copy(zv).normalize(); _y.crossVectors(_z, xv).normalize(); _x.crossVectors(_y, _z);
  _m4.makeBasis(_x, _y, _z); return out.setFromRotationMatrix(_m4);
}
// 두 점 사이에 원통을 놓는다. a·b로 공용 임시 벡터(_a 등)를 넘겨도 깨지지 않게 전용 벡터 _d를 쓴다.
const _d = new V3();
function placeSeg(m, a, b, r) {
  m.position.addVectors(a, b).multiplyScalar(.5);
  _d.subVectors(b, a); const L = _d.length();
  if (L > 1e-5) m.quaternion.setFromUnitVectors(UPV, _d.multiplyScalar(1 / L));
  m.scale.set(r, Math.max(L, .001), r);
}

class Mannequin {
  constructor(scene, col, idx) {
    this.skinBase = new THREE.Color(0xd9d3c9); this.hurt = new THREE.Color(0xc0574a);
    const skin = this.skin = new THREE.MeshStandardMaterial({ color: 0xd9d3c9, roughness: .55, metalness: .04 });
    const headM = this.headM = new THREE.MeshStandardMaterial({ color: 0xd9d3c9, roughness: .5, metalness: .04 });
    const joint = new THREE.MeshStandardMaterial({ color: 0x9a948b, roughness: .6 });
    const team = new THREE.MeshStandardMaterial({ color: col, roughness: .45 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x23252b, roughness: .35, metalness: .3 });
    this.g = new THREE.Group(); scene.add(this.g);
    const M = (geo, mat, headLayer) => {
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; this.g.add(m);
      if (headLayer) m.layers.set(1 + idx);
      return m;
    };
    this.head = M(GEO.sph, headM, 1); this.visor = M(GEO.sph, dark, 1); this.neck = M(GEO.cyl, skin, 1);
    this.chest = M(GEO.sph, skin); this.abd = M(GEO.sph, skin); this.pelv = M(GEO.sph, team);
    this.shJ = [M(GEO.sph, skin), M(GEO.sph, skin)];
    this.ua = [M(GEO.cyl, skin), M(GEO.cyl, skin)]; this.elJ = [M(GEO.sph, joint), M(GEO.sph, joint)];
    this.fa = [M(GEO.cyl, skin), M(GEO.cyl, skin)]; this.glove = [M(GEO.sph, team), M(GEO.sph, team)];
    this.th = [M(GEO.cyl, skin), M(GEO.cyl, skin)]; this.shorts = [M(GEO.cyl, team), M(GEO.cyl, team)];
    this.knJ = [M(GEO.sph, joint), M(GEO.sph, joint)]; this.shin = [M(GEO.cyl, skin), M(GEO.cyl, skin)];
    this.foot = [M(GEO.box, dark), M(GEO.box, dark)];
    this.qP = new QT(); this.qC = new QT(); this.qH = new QT();
  }
  setDamage(head) { this.headM.color.copy(this.skinBase).lerp(this.hurt, clamp((100 - head) / 100, 0, 1) * .65); }
  update(Jt) {
    const up = _b.subVectors(Jt[J.CHE], Jt[J.PEL]);
    const qP = frameXY(_a.subVectors(Jt[J.HIPL], Jt[J.HIPR]), up, this.qP);
    const qC = frameXY(_a.subVectors(Jt[J.SHL], Jt[J.SHR]), up, this.qC);
    const cx = _x.clone();
    const qH = frameZX(_a.subVectors(Jt[J.NOSE], Jt[J.HEAD]), cx, this.qH);
    const S = (m, p, q, sx, sy, sz) => { m.position.copy(p); m.quaternion.copy(q); m.scale.set(sx, sy, sz); };
    S(this.pelv, Jt[J.PEL], qP, .175, .13, .125);
    this.pelv.position.add(_a.set(0, -.02, 0).applyQuaternion(qP));
    S(this.abd, _a.lerpVectors(Jt[J.PEL], Jt[J.CHE], .45), qC, .148, .17, .11);
    S(this.chest, Jt[J.CHE], qC, .2, .155, .125);
    this.chest.position.add(_a.set(0, -.1, .01).applyQuaternion(qC));
    placeSeg(this.neck, Jt[J.CHE], Jt[J.HEAD], .052);
    S(this.head, Jt[J.HEAD], qH, .105, .125, .113);
    S(this.visor, Jt[J.HEAD], qH, .086, .042, .06);
    this.visor.position.add(_a.set(0, .015, .072).applyQuaternion(qH));
    for (let i = 0; i < 2; i++) {
      const sh = Jt[SH_IDX[i]], el = Jt[EL_IDX[i]], ha = Jt[HA_IDX[i]];
      this.shJ[i].position.copy(sh); this.shJ[i].scale.setScalar(.066);
      placeSeg(this.ua[i], sh, el, .05); this.elJ[i].position.copy(el); this.elJ[i].scale.setScalar(.046);
      placeSeg(this.fa[i], el, ha, .043);
      _a.subVectors(ha, el).normalize();
      this.glove[i].position.copy(ha).addScaledVector(_a, .015);
      this.glove[i].quaternion.setFromUnitVectors(ZV, _a); this.glove[i].scale.set(.062, .06, .078);
      const hp = Jt[HIP_IDX[i]], kn = Jt[KN_IDX[i]], ft = Jt[FT_IDX[i]], toe = Jt[TOE_IDX[i]];
      placeSeg(this.th[i], hp, kn, .074);
      placeSeg(this.shorts[i], hp, _b.lerpVectors(hp, kn, .45), .09);
      this.knJ[i].position.copy(kn); this.knJ[i].scale.setScalar(.058);
      placeSeg(this.shin[i], kn, ft, .054);
      const fm = this.foot[i];
      fm.position.lerpVectors(ft, toe, .4);
      _a.subVectors(toe, ft); _b.subVectors(kn, ft).cross(_a);
      if (_b.lengthSq() < 1e-8) _b.copy(XV);
      frameZX(_a, _b, fm.quaternion);
      fm.position.addScaledVector(_y, -.025);
      fm.scale.set(.085, .06, .21);
    }
  }
  visible(v) { this.g.visible = v; }
}

// ---------- 래그돌 (위치 기반 동역학) ----------
const RAG_LINKS = [
  [0, 1, 1], [1, 2, 1], [2, 3, 1], [1, 3, 1], [1, 4, 1], [1, 7, 1], [4, 7, 1], [4, 5, 1], [5, 6, 1], [7, 8, 1], [8, 9, 1],
  [0, 10, 1], [0, 14, 1], [10, 14, 1], [10, 11, 1], [11, 12, 1], [12, 13, 1], [11, 13, .8], [14, 15, 1], [15, 16, 1], [16, 17, 1], [15, 17, .8],
  [4, 10, .9], [7, 14, .9], [4, 14, .9], [7, 10, .9], [1, 10, .9], [1, 14, .9], [0, 4, .9], [0, 7, .9], [2, 4, .35], [2, 7, .35], [3, 4, .3], [3, 7, .3]
];
const RAG_MIN = [[4, 6, .22], [7, 9, .22], [10, 12, .42], [14, 16, .42], [2, 0, .45]];
const RAG_R = [.1, .12, .11, .04, .06, .05, .065, .06, .05, .065, .07, .06, .06, .03, .07, .06, .06, .03];
const RAG_W = [.5, .5, 1, 1, .8, 1, 1, .8, 1, 1, .8, 1, 1, 1, .8, 1, 1, 1];
class Ragdoll {
  constructor() {
    this.p = []; this.o = []; this.v = []; this.c = [];
    for (let i = 0; i < NJ; i++) { this.p.push(new V3()); this.o.push(new V3()); this.v.push(new V3()); }
    this.t = 0;
  }
  start(Jc, Jp, dt, imp) {
    this.t = 0;
    for (let i = 0; i < NJ; i++) {
      this.p[i].copy(Jc[i]);
      this.v[i].subVectors(Jc[i], Jp[i]).multiplyScalar(1 / Math.max(dt, 1 / 120));
      if (this.v[i].length() > 5) this.v[i].setLength(5);
    }
    if (imp) for (let i = 0; i < NJ; i++) {
      const w = Math.exp(-this.p[i].distanceTo(imp.pos) * 3.5);
      this.v[i].addScaledVector(imp.vec, w);
    }
    this.c = RAG_LINKS.map(([a, b, k]) => [a, b, Jc[a].distanceTo(Jc[b]), k]);
  }
  step(dt) {
    this.t += dt;
    const n = 3, h = dt / n, P = this.p, O = this.o, Vv = this.v;
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < NJ; i++) { Vv[i].y -= 9.8 * h; Vv[i].multiplyScalar(.996); O[i].copy(P[i]); P[i].addScaledVector(Vv[i], h); }
      for (let it = 0; it < 6; it++) {
        for (const [a, b, L, k] of this.c) this._link(a, b, L, k, 0);
        for (const [a, b, L] of RAG_MIN) this._link(a, b, L, 1, 1);
        for (let i = 0; i < NJ; i++) {
          if (P[i].y < RAG_R[i]) P[i].y = RAG_R[i];
          arenaClamp(P[i], .15);
        }
      }
      for (let i = 0; i < NJ; i++) {
        Vv[i].subVectors(P[i], O[i]).multiplyScalar(1 / h);
        if (P[i].y <= RAG_R[i] + .003) { Vv[i].x *= .82; Vv[i].z *= .82; if (Vv[i].y < 0) Vv[i].y *= -.15; }
      }
    }
  }
  _link(a, b, L, k, minOnly) {
    const P = this.p, d = _a.subVectors(P[b], P[a]), l = d.length();
    if (l < 1e-6) return;
    if (minOnly && l >= L) return;
    const wa = RAG_W[a], wb = RAG_W[b], diff = (l - L) / (l * (wa + wb)) * k;
    P[a].addScaledVector(d, wa * diff); P[b].addScaledVector(d, -wb * diff);
  }
}
