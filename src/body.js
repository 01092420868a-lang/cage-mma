'use strict';
// ---------- 몸: 관절, 포즈(IK), 마네킹 렌더러, 래그돌 ----------
const J = { PEL: 0, CHE: 1, HEAD: 2, NOSE: 3, SHL: 4, ELL: 5, HAL: 6, SHR: 7, ELR: 8, HAR: 9, HIPL: 10, KNL: 11, FTL: 12, TOEL: 13, HIPR: 14, KNR: 15, FTR: 16, TOER: 17 };
const NJ = 18;
const DIM = { spine: .46, neck: .22, shX: .19, shY: -.03, up: .31, fo: .31, hipX: .095, hipY: -.08, th: .455, sh: .455, toe: .13 };
const SH_IDX = [J.SHL, J.SHR], EL_IDX = [J.ELL, J.ELR], HA_IDX = [J.HAL, J.HAR];
const HIP_IDX = [J.HIPL, J.HIPR], KN_IDX = [J.KNL, J.KNR], FT_IDX = [J.FTL, J.FTR], TOE_IDX = [J.TOEL, J.TOER];

// 2본 IK: root→mid→end, pole 방향으로 관절이 꺾임. 반환값 = 닿지 못한 거리
const SWA = .08, SWM = .35;
const _tb = { d: new V3(), dir: new V3(), p: new V3(), q: new V3() };
function twoBone(root, tgt, a, b, pole, mid, end, sw, k, mn, soft) {
  const d = _tb.d.subVectors(tgt, root), L = d.length();
  const dir = _tb.dir;
  if (L > 1e-6) dir.copy(d).multiplyScalar(1 / L); else dir.set(0, -1, 0);
  let reach = clamp(L, mn || Math.abs(a - b) + .02, a + b - .0005);
  // 부드러운 펴짐(soft IK): 거의 다 펴진 구간(마지막 soft m)에서는 목표 거리를 지수 곡선으로 줄여 관절이 완전히 잠기지 않게 한다.
  // 다 펴질 무렵에는 목표가 조금만 움직여도 무릎·팔꿈치가 크게 튀기 때문(뒷발이 끌려가며 펴질 때 무릎이 한 프레임에 몇 cm씩 움직였다)
  if (soft) { const ds = a + b - soft; if (reach > ds) reach = ds + soft * (1 - Math.exp((ds - L) / soft)); }
  const ca = clamp((a * a + reach * reach - b * b) / (2 * a * reach), -1, 1), sa = Math.sqrt(1 - ca * ca);
  const p = _tb.p.copy(pole).addScaledVector(dir, -pole.dot(dir)), pl = p.length() / (pole.length() || 1);
  if (p.lengthSq() < 1e-8) { p.set(dir.y, -dir.x, 0); if (p.lengthSq() < 1e-8) p.set(1, 0, 0); }
  p.normalize();
  // 팔꿈치·무릎이 꺾이는 방향(스위블)을 직전 방향에서 조금씩만 돌린다. 손이 어깨 가까이 있으면 손이 조금만 움직여도 팔꿈치가 크게 튀기 때문
  if (sw) {
    // 직전 방향이 지금 폴과 90° 넘게 어긋나면(누웠다 일어난 직후처럼 예전 자세의 방향이 남은 경우) 천천히 돌리지 않고 바로 맞춘다.
    // 그대로 두면 무릎이 한동안 뒤로 꺾여 있다
    if (sw.lengthSq() > .5) { const q = _tb.q.copy(sw).addScaledVector(dir, -sw.dot(dir)); if (q.lengthSq() > 1e-6) { q.normalize(); 
      // 폴이 팔(다리) 축과 거의 나란하면(수직 성분 35% 아래) 축에 수직인 방향이 조금만 돌아도 뒤집혀 믿을 수 없다. 이때는 직전 방향을 지킨다.
      //   몸째 도는 스피닝 백 피스트에서 폴이 팔 축을 지나며 뒤집혀(직전과 내적 -0.99) 아래 '90° 넘게 어긋나면 바로 맞춘다'에 걸려
      //   팔꿈치가 한 프레임에 반대편으로 넘어갔다(2차 차분 0.12)
      //   그 뒤 폴이 다시 커져도 반대편이라 결국 한 프레임에 넘어갔으므로, 폴이 축에 가까웠던(수직 성분 60% 아래) 반대 방향은
      //   팔 축 둘레로 프레임당 0.35rad씩 돌려 넘긴다(그보다 큰 폴의 반대 방향은 예전처럼 바로 맞춘다: 누웠다 일어난 직후 등)
      const dq = q.dot(p);
      // 팔(sw.av가 있는 것): 축 둘레 회전 속도를 프레임당 SWA rad까지만 바꾼다. 타격이 끊겨 손이 옆·뒤로 돌아가 있을 때 폴이 팔 축을 가로지르면
      //   멈춰 있던 팔꿈치가 한 프레임에 0.35rad로 돌기 시작해 0.15~0.26m 튀었다
      if (sw.av != null) { const c = _tb.c || (_tb.c = new V3()); c.crossVectors(dir, q); const an = Math.atan2(c.dot(p), dq); let st = Math.abs(an) < 1.57 ? an * k * sstep(pl / .35) : clamp(an, -SWM, SWM);
        st = clamp(st, sw.av - SWA, sw.av + SWA); if (st * an > 0 && Math.abs(st) > Math.abs(an)) st = an; sw.av = st; p.copy(q).multiplyScalar(Math.cos(st)).addScaledVector(c, Math.sin(st)).normalize(); }
      else {
      if (dq > 0) p.lerpVectors(q, p, k * sstep(pl / .35)).normalize();
      else if (pl < .6) { const c = _tb.c || (_tb.c = new V3()); c.crossVectors(dir, q); const an = Math.atan2(c.dot(p), dq), st = clamp(an, -.35, .35);
        p.copy(q).multiplyScalar(Math.cos(st)).addScaledVector(c, Math.sin(st)).normalize(); } } } }
    sw.copy(p);
  }
  mid.copy(root).addScaledVector(dir, a * ca).addScaledVector(p, a * sa);
  end.copy(root).addScaledVector(dir, reach);
  return L - reach;
}

// ---- 다리 관절 제한(실제 인체 기준) ----
// 무릎은 150°보다 더 접히지 않는다: 엉덩이-발목 거리의 최소값 = 2·허벅지·sin(15°) (허벅지=정강이 길이)
const LEG_SOFT = .04, LEG_MIN = 2 * .455 * Math.sin(15 * Math.PI / 180), KNEE_FLOOR = .055, ANKLE_FLOOR = .045, TOE_FLOOR = .012;
const _lk = { u: new V3(), c: new V3(), e1: new V3(), e2: new V3(), t: new V3() };
// 무릎이 바닥(관절 반지름) 아래로 들어가면, 엉덩이-발목 축을 중심으로 무릎을 돌려(스위블) 가장 가까운 바닥 위 위치로 옮긴다.
// 뼈 길이와 발 위치는 그대로다. 원 전체가 바닥 아래면 가장 높은 곳에 둔다
// 두 후보가 비슷하게 가까우면(무릎이 바로 아래로 처진 경우) 매 프레임 번갈아 뒤집히므로, out(바깥 방향)이 있으면 바깥으로 벌어지는 쪽을 더 쳐준다
function liftKnee(H, K, F, out, fl) {
  const KF = fl || KNEE_FLOOR;
  if (K.y >= KF) return;
  const { u, c, e1, e2 } = _lk;
  u.subVectors(F, H); const L = u.length(); if (L < 1e-5) return; u.multiplyScalar(1 / L);
  c.copy(H).addScaledVector(u, _lk.t.subVectors(K, H).dot(u));
  e1.subVectors(K, c); const r = e1.length(); if (r < 1e-4) return; e1.multiplyScalar(1 / r);
  e2.crossVectors(u, e1);
  const A = e1.y, B = e2.y, R = Math.hypot(A, B); if (R < 1e-6) return;
  const ph = Math.atan2(B, A), k = (KF - c.y) / (r * R);
  let th;
  if (k >= 1) th = ph; else { const dd = Math.acos(Math.max(-1, k)), t1 = ph + dd, t2 = ph - dd; const w = x => Math.abs(Math.atan2(Math.sin(x), Math.cos(x))); let c1 = w(t1), c2 = w(t2);
    if (out) { const o = (t) => (e1.dot(out) * Math.cos(t) + e2.dot(out) * Math.sin(t)); const bw = .8 * Math.max(0, 1 - Math.abs(c1 - c2) / .6); c1 -= bw * o(t1); c2 -= bw * o(t2); }
    th = c1 < c2 ? t1 : t2; }
  K.copy(c).addScaledVector(e1, r * Math.cos(th)).addScaledVector(e2, r * Math.sin(th));
}
// 고관절 가동 범위: 허벅지가 '아래'에서 벌어질 수 있는 최대 각(°). 앞 125(굽힘), 바깥 95(벌림, 킥 선수 기준), 뒤 35(폄), 안쪽 35(모음).
// 그 사이 방향은 cos²·sin²으로 섞는다
const HIP_LIM = { f: 125, o: 95, b: 35, i: 35 };
const _hp = { X: new V3(), Y: new V3(), Z: new V3(), d: new V3() };
function hipViol(H, K, X, Y, Z, sd) {
  const d = _hp.d.subVectors(K, H); const L = d.length(); if (L < 1e-5) return 0;
  const x = d.dot(X) * sd / L, y = d.dot(Y) / L, z = d.dot(Z) / L;
  const th = Math.acos(clamp(-y, -1, 1)) / D2R, hz = Math.hypot(x, z);
  if (hz < 1e-6) return Math.max(0, th - Math.min(HIP_LIM.f, HIP_LIM.o, HIP_LIM.b, HIP_LIM.i));
  const c = z / hz, s2 = x / hz;
  const lim = (c > 0 ? HIP_LIM.f : HIP_LIM.b) * c * c + (s2 > 0 ? HIP_LIM.o : HIP_LIM.i) * s2 * s2;
  return Math.max(0, th - lim);
}
// 고관절이 범위를 벗어나면 무릎을 엉덩이-발목 축 둘레로 돌려(발 위치·뼈 길이 그대로) 범위 안에서 지금과 가장 가까운 곳으로 옮긴다.
// 범위 안이 없으면 가장 덜 벗어나는 곳으로
// pq 대신 골반 축을 직접 넘길 수도 있다(X=왼쪽, Y=위, Z=앞; 보간된 관절에서 구한 것)
function hipFit(H, K, F, pq, sd, AX) {
  const { X, Y, Z } = _hp;
  if (AX) { X.copy(AX[0]); Y.copy(AX[1]); Z.copy(AX[2]); } else { X.set(1, 0, 0).applyQuaternion(pq); Y.set(0, 1, 0).applyQuaternion(pq); Z.set(0, 0, 1).applyQuaternion(pq); }
  if (hipViol(H, K, X, Y, Z, sd) <= 0) return;
  const { u, c, e1, e2 } = _lk;
  u.subVectors(F, H); const L = u.length(); if (L < 1e-5) return; u.multiplyScalar(1 / L);
  c.copy(H).addScaledVector(u, _lk.t.subVectors(K, H).dot(u));
  e1.subVectors(K, c); const r = e1.length(); if (r < 1e-4) return; e1.multiplyScalar(1 / r); e2.crossVectors(u, e1);
  let best = 0, bv = Infinity;
  for (let n = 1; n < 48; n++) {
    const th = (n < 24 ? n : n - 48) * (Math.PI / 24); // 가까운 각도부터 양쪽으로
    _lt.copy(c).addScaledVector(e1, r * Math.cos(th)).addScaledVector(e2, r * Math.sin(th));
    if (_lt.y < KNEE_FLOOR) continue;
    const v = hipViol(H, _lt, X, Y, Z, sd) + Math.abs(th) * .5; // 같은 수준이면 덜 돌린 쪽
    if (v < bv) { bv = v; best = th; }
  }
  // 7.5° 간격으로만 찾으면 범위 경계를 지날 때 무릎이 한 번에 7.5°씩(반지름 0.3m면 4cm) 건너뛰고, 경계가 움직이는 동안 옆으로 덜컥거렸다(팁킥 무릎 0.14).
  // 찾은 각과 그보다 0 쪽으로 한 칸 앞 사이에서 범위 경계를 이분법으로 다듬는다(경계가 연속으로 움직이면 무릎도 연속으로 움직인다)
  if (best !== 0) {
    const v0 = n => { _lt.copy(c).addScaledVector(e1, r * Math.cos(n)).addScaledVector(e2, r * Math.sin(n)); return _lt.y < KNEE_FLOOR ? Infinity : hipViol(H, _lt, X, Y, Z, sd); };
    if (v0(best) <= 0) { let a = best - Math.sign(best) * (Math.PI / 24), b = best; if (Math.sign(a) !== Math.sign(best)) a = 0;
      if (v0(a) > 0) { for (let it = 0; it < 10; it++) { const m = (a + b) / 2; if (v0(m) > 0) a = m; else b = m; } best = b; } }
  }
  K.copy(c).addScaledVector(e1, r * Math.cos(best)).addScaledVector(e2, r * Math.sin(best));
}
// 다리 하나를 제한 안에서 푼다: 발 목표는 바닥 위로, 무릎은 150° 이하로, 무릎은 바닥 위로, 고관절은 가동 범위 안으로
const _lt = new V3(), _lko = new V3();
function solveLeg(H, tgt, pole, K, F, sw, k, pq, sd, AX) {
  _lt.copy(tgt); if (_lt.y < ANKLE_FLOOR) _lt.y = ANKLE_FLOOR;
  const miss = twoBone(H, _lt, DIM.th, DIM.sh, pole, K, F, sw, k, LEG_MIN, LEG_SOFT);
  if (F.y < ANKLE_FLOOR) F.y = ANKLE_FLOOR;
  if (pq || AX) {
    if (AX) _lko.copy(AX[0]); else _lko.set(1, 0, 0).applyQuaternion(pq);
    liftKnee(H, K, F, _lko.multiplyScalar(sd || 1));
    hipFit(H, K, F, pq, sd, AX);
  } else liftKnee(H, K, F);
  return miss;
}
// 발목 제한: 발은 무릎이 굽는 평면 안에서 정강이와 60°(발등 굽힘 30°)~170°(발끝 펴기 80°) 사이,
// 평면 밖으로는 35°(정강이 회전+발목 안팎 기울기)까지만. 무릎이 앞으로 굽는데 발끝이 뒤(정강이 뒤쪽)를 보면 반대로 꺾인 것이므로 앞쪽으로 뒤집는다
const _ft = { su: new V3(), an: new V3(), ax: new V3(), f: new V3() }, D2R = Math.PI / 180;
function fixToe(H, K, F, To) {
  const { su, an, ax, f } = _ft;
  su.subVectors(F, K); const ls = su.length(); if (ls < 1e-5) return; su.multiplyScalar(1 / ls);
  f.subVectors(To, F); const lf = f.length(); if (lf < 1e-5) return;
  an.subVectors(K, H); an.addScaledVector(su, -an.dot(su)); // 정강이 앞쪽(무릎이 튀어나온 쪽)
  const bent = an.length() > .455 * Math.sin(15 * D2R);
  if (!bent) { an.copy(f).addScaledVector(su, -f.dot(su)); if (an.lengthSq() < 1e-8) return; }
  an.normalize(); ax.crossVectors(su, an);
  const fs = f.dot(su), fa = f.dot(an), fx = f.dot(ax);
  let be = Math.atan2(Math.abs(fa), -fs), ga = Math.atan2(fx, Math.hypot(fs, fa));
  if (fa < 0 && !bent) be = Math.atan2(fa, -fs);
  be = clamp(be, 60 * D2R, 170 * D2R); ga = clamp(ga, -35 * D2R, 35 * D2R);
  const cg = Math.cos(ga);
  To.copy(F).addScaledVector(su, -Math.cos(be) * cg * DIM.toe).addScaledVector(an, Math.sin(be) * cg * DIM.toe).addScaledVector(ax, Math.sin(ga) * DIM.toe);
}
// 발끝이 바닥 아래면 발목을 축으로 발을 들어 올린다(발 길이 유지)
// K를 주면, 바닥에 맞추느라 생긴 두 가지 꺾임을 발끝이 향하는 수평 방향만 돌려서(바닥 높이·발 길이 그대로) 고친다.
// ① 정강이가 바닥에 거의 누운 채 발끝이 무릎 쪽을 보면 발등이 정강이에 접힌다(발목 55° 미만, 175° 초과)
// ② H도 주면: 무릎이 굽은 면(허벅지-정강이 평면)에서 발끝이 40° 넘게 옆으로 돌아간 경우(fixToe가 맞춘 것을 바닥 보정이 깨뜨림)
// 2° 간격으로 모든 수평 방향을 벌점으로 비교해 처음보다 나은 가장 좋은 방향을 쓴다
const _tfk = new V3(), _tfd = new V3(), _tfn = new V3(), _tfh = new V3(), _tfa = new V3();
function floorToe(F, To, K, H) {
  if (To.y >= TOE_FLOOR) return;
  const dy = TOE_FLOOR - F.y; To.y = TOE_FLOOR;
  const hx = To.x - F.x, hz = To.z - F.z, hl = Math.hypot(hx, hz), want = Math.sqrt(Math.max(0, DIM.toe * DIM.toe - dy * dy));
  if (hl > 1e-5) { To.x = F.x + hx * want / hl; To.z = F.z + hz * want / hl; }
  if (!K || hl < 1e-5 || want < .02) return;
  const sk = _tfk.subVectors(K, F), lk = sk.length(); if (lk < 1e-5) return;
  let nrm = null;
  if (H) { // 무릎이 15° 넘게 굽었을 때만 굽힘 면이 정해진다
    const th = _tfh.subVectors(K, H); _tfn.crossVectors(th, sk);
    const ln = _tfn.length(); if (ln > th.length() * lk * Math.sin(15 * D2R)) {
      nrm = _tfn.multiplyScalar(1 / ln);
      // 정강이 앞쪽(무릎이 튀어나온 쪽). 발끝이 이 반대로 향하면 무릎이 거꾸로 꺾여 보인다
      _tfa.copy(th).addScaledVector(sk, -th.dot(sk) / (lk * lk)).normalize();
    }
  }
  const flat = K.y - F.y <= .12;
  const akAt = (c, sn) => { _tfd.set(c * want, -dy, sn * want); return Math.acos(clamp(_tfd.dot(sk) / (lk * DIM.toe), -1, 1)) / D2R; };
  const misAt = (c, sn) => nrm ? Math.asin(Math.min(1, Math.abs(_tfd.set(c * want, -dy, sn * want).dot(nrm)) / DIM.toe)) / D2R : 0;
  // 발의 정강이 수직 성분과 정강이 앞쪽 사이 각(110° 넘으면 무릎이 거꾸로 꺾여 보인다)
  const revAt = (c, sn) => { if (!nrm) return 0; _tfd.set(c * want, -dy, sn * want).addScaledVector(sk, -_tfd.dot(sk) / (lk * lk)); const l = _tfd.length(); return l < .03 ? 0 : Math.acos(clamp(_tfd.dot(_tfa) / l, -1, 1)) / D2R; };
  // 벌점: 옆으로 돌아감(35° 넘는 만큼), 거꾸로 꺾임(100° 넘는 만큼 ×2), 발목 범위 밖(×2, 정강이가 서 있으면 54°까지 봐준다). 돌린 각도도 조금 벌점
  const cost = (c, sn, da) => { const v = akAt(c, sn); return Math.max(0, misAt(c, sn) - 35) + 2 * Math.max(0, revAt(c, sn) - 100) + 2 * Math.max(0, (flat ? 60 : 54) - v, v - 170) + .03 * da; };
  const a0 = Math.atan2(hz, hx), c0 = Math.cos(a0), s0 = Math.sin(a0), ak = akAt(c0, s0);
  if (!(flat && (ak < 55 || ak > 175)) && misAt(c0, s0) <= 40) return;
  let best = cost(c0, s0, 0), ba = a0;
  for (let n = 1; n <= 90; n++) for (const sg of [1, -1]) {
    const a = a0 + sg * n * Math.PI / 90, k = cost(Math.cos(a), Math.sin(a), n * 2);
    if (k < best) { best = k; ba = a; }
  }
  if (ba !== a0) { To.x = F.x + Math.cos(ba) * want; To.z = F.z + Math.sin(ba) * want; }
}
// 무릎 돌림 속도 제한: 무릎이 엉덩이-발목 축을 중심으로 한 프레임에 maxA(rad)보다 많이 돌면(IK 폴이 뒤집혀 무릎이 반대편으로 튀는 경우)
// 지난 프레임 방향에서 maxA만큼만 돌린다. 축 둘레로 돌리므로 뼈 길이·발 위치는 그대로고, 발끝도 같이 돌린다.
// prev: 지난 프레임의 무릎 방향(축에 수직인 단위벡터), has: prev가 유효한지. 반환값이 다음 프레임의 has다.
// 팔에도 쓴다(H=어깨, K=팔꿈치, F=손, To=null)
const _sa = new V3(), _sk = new V3(), _sp = new V3(), _sx = new V3(), _swq = new QT(), _sK = new V3(), _sT = new V3();
function limitSwivel(H, K, F, To, prev, has, maxA, AX, sd) {
  const a = _sa.subVectors(F, H), la = a.length(); if (la < 1e-4) return has; a.multiplyScalar(1 / la);
  const k = _sk.subVectors(K, H); k.addScaledVector(a, -k.dot(a)); const lk = k.length();
  if (lk < .03) return has; // 거의 편 다리는 무릎 방향이 정해지지 않는다: 지난 방향을 그대로 기억해 둔다
  k.multiplyScalar(1 / lk);
  if (has) {
    const p = _sp.copy(prev).addScaledVector(a, -prev.dot(a)), lp = p.length();
    if (lp > .2) {
      p.multiplyScalar(1 / lp);
      const ang = Math.atan2(_sx.crossVectors(p, k).dot(a), p.dot(k));
      if (Math.abs(ang) > maxA) {
        // 위로 넘기기로 한 뒤에는 목표에 닿을 때까지 같은 방향으로 계속 돌린다(안 그러면 짧은 쪽으로 되돌아와 매 프레임 떨린다)
        const ot = prev.ot || 0, dir = ot || Math.sign(ang);
        _swq.setFromAxisAngle(a, dir * maxA - ang);
        _sK.copy(K).sub(H).applyQuaternion(_swq).add(H);
        if (ot && Math.min(K.y, KNEE_FLOOR) - _sK.y >= .02) { prev.ot = 0; _swq.setFromAxisAngle(a, Math.sign(ang) * maxA - ang); _sK.copy(K).sub(H).applyQuaternion(_swq).add(H); }
        else if (ot) { /* 계속 넘기는 중 */ }
        else
        // 짧은 쪽 길이 바닥 밑으로 깊이 지나가면, 실제 사람처럼 무릎을 들어 위로(반대 방향) 넘긴다
        // (AX=[X,Y,Z] 골반 축과 sd를 주면, 넘기는 길이 고관절 범위를 지금보다 5° 넘게 벗어날 때는 넘기지 않는다)
        if (Math.min(K.y, KNEE_FLOOR) - _sK.y >= .02) {
          _swq.setFromAxisAngle(a, -Math.sign(ang) * maxA - ang);
          _sK.copy(K).sub(H).applyQuaternion(_swq).add(H);
          if (AX && hipViol(H, _sK, AX[0], AX[1], AX[2], sd) > Math.max(5, hipViol(H, K, AX[0], AX[1], AX[2], sd) + 5)) _sK.y = -1;
          else prev.ot = -Math.sign(ang);
        }
        // 바닥에 닿은 무릎이 축 반대편으로 넘어갈 때는 그 사이 길이 바닥 밑을 지난다. 2cm 안이면 바닥 높이에 붙여 미끄러지듯 넘어가게 하고
        // (뼈 길이 오차 2cm 이하), 더 깊으면 돌리지 않는다
        let dip = Math.min(K.y, KNEE_FLOOR) - _sK.y;
        // 어느 쪽으로도 못 돌리면 목표로 바로 튀지 말고 직전 방향에 그대로 둔다(목표가 갈 수 있는 곳으로 오면 다시 따라간다)
        let keep = false;
        if (dip >= .02) {
          prev.ot = 0; _swq.setFromAxisAngle(a, -ang); _sK.copy(K).sub(H).applyQuaternion(_swq).add(H);
          dip = Math.min(K.y, KNEE_FLOOR) - _sK.y; keep = true;
        }
        // 직전 방향을 지키려는데 그 자리가 바닥 밑 2cm를 넘으면 예전엔 포기하고 목표로 튀었다(가드 위에서 스윕당할 때, 마운트 아래에서
        // 무릎이 한 프레임에 0.66~0.72m 반대편으로). 엉덩이-발목 거리가 줄어 무릎 원이 커지면 같은 방향이 바닥 밑으로 들어가기 때문이다.
        // 이때는 새 원 위에서 바닥 높이이면서 직전 방향에 가장 가까운 점에 둔다(뼈 길이 그대로)
        if (keep && dip >= .02) {
          const c = _sT.copy(H).addScaledVector(a, _sp.subVectors(K, H).dot(a)), r = _sp.subVectors(K, c).length();
          const e1 = _sp.subVectors(_sK, c).normalize(), e2 = _sx.crossVectors(a, e1);
          const A = e1.y, B = e2.y, R = Math.hypot(A, B), kk = R > 1e-6 && r > 1e-4 ? (KNEE_FLOOR - c.y) / (r * R) : 9;
          if (Math.abs(kk) <= 1) {
            const ph = Math.atan2(B, A), dd = Math.acos(kk), w = x => Math.atan2(Math.sin(x), Math.cos(x)), t1 = w(ph + dd), t2 = w(ph - dd);
            let t = Math.abs(t1) < Math.abs(t2) ? t1 : t2;
            // 그 점이 멀면(태클이 막혀 무릎을 꿇을 때 한 프레임 0.2m) 한 번에 가지 않는다: 1.2배 각속도까지만 돌고, 남는 바닥 밑 깊이는 8cm까지 들어 올려 메운다
            const tm = 1.2 * maxA; let lift = 0;
            if (Math.abs(t) > tm) { const tc = Math.sign(t) * tm, yc = c.y + r * (A * Math.cos(tc) + B * Math.sin(tc)); if (KNEE_FLOOR - yc <= .08) { t = tc; lift = Math.max(0, KNEE_FLOOR - yc); } }
            _sK.copy(c).addScaledVector(e1, r * Math.cos(t)).addScaledVector(e2, r * Math.sin(t)); _sK.y += lift;
            // 발끝을 같이 돌릴 회전: 지금 무릎 방향 → 새 무릎 방향(축 a 둘레)
            const kn = _sk.subVectors(K, c).normalize(), nn = _sx.subVectors(_sK, c).normalize();
            _swq.setFromAxisAngle(a, Math.atan2(_sp.crossVectors(kn, nn).dot(a), kn.dot(nn)));
            k.copy(kn);
            dip = 0;
          }
        }
        if (dip < .02) {
          if (dip > 0) _sK.y += dip;
          K.copy(_sK); k.applyQuaternion(_swq);
          if (To) { _sT.copy(To).sub(F).applyQuaternion(_swq).add(F); To.copy(_sT); floorToe(F, To, K, H); }
        } else prev.ot = 0;
      } else prev.ot = 0;
    }
  }
  if (!has) prev.ot = 0;
  prev.copy(k); return true;
}
const _lp = new V3();
const _rt = new V3(), _rax = [new V3(), new V3(), new V3()];
function refitLeg(H, K, F, To, Jo, sd) {
  const toeOff = _rt.subVectors(To, F);
  _lp.addVectors(H, F).multiplyScalar(.5).negate().add(K);
  if (_lp.lengthSq() < 1e-8) _lp.set(0, 0, 1);
  let AX = null;
  if (Jo) { // 골반 축: X=HIPL-HIPR, Y=골반-엉덩이 중점, Z=X×Y
    const [X, Y, Z] = _rax; X.subVectors(Jo[J.HIPL], Jo[J.HIPR]).normalize();
    Y.addVectors(Jo[J.HIPL], Jo[J.HIPR]).multiplyScalar(-.5).add(Jo[J.PEL]); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z.crossVectors(X, Y); AX = _rax;
  }
  _lt.copy(F); solveLeg(H, _lt, _lp, K, F, null, 0, null, sd, AX);
  const tl = toeOff.length(); To.copy(F).addScaledVector(toeOff, tl > 1e-5 ? DIM.toe / tl : 0); fixToe(H, K, F, To); floorToe(F, To, K, H);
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
  const r0 = twoBone(Jo[J.SHL], P.h[0], DIM.up, DIM.fo, P.ep[0].lengthSq() > 1e-6 ? P.ep[0] : UPV, Jo[J.ELL], Jo[J.HAL], sw && sw[0], sk && sk[0], 0, .06);
  const r1 = twoBone(Jo[J.SHR], P.h[1], DIM.up, DIM.fo, P.ep[1].lengthSq() > 1e-6 ? P.ep[1] : UPV, Jo[J.ELR], Jo[J.HAR], sw && sw[1], sk && sk[1], 0, .06);
  Jo[J.HIPL].set(DIM.hipX, DIM.hipY, 0).applyQuaternion(P.pq).add(P.pel);
  Jo[J.HIPR].set(-DIM.hipX, DIM.hipY, 0).applyQuaternion(P.pq).add(P.pel);
  const r2 = solveLeg(Jo[J.HIPL], P.f[0], P.kp[0], Jo[J.KNL], Jo[J.FTL], sw && sw[2], sk && sk[2], P.pq, 1);
  const r3 = solveLeg(Jo[J.HIPR], P.f[1], P.kp[1], Jo[J.KNR], Jo[J.FTR], sw && sw[3], sk && sk[3], P.pq, -1);
  for (let i = 0; i < 2; i++) {
    const t = P.td[i]; const L = t.length() || 1;
    const To = Jo[TOE_IDX[i]].copy(t).multiplyScalar(DIM.toe / L).add(Jo[FT_IDX[i]]);
    fixToe(Jo[HIP_IDX[i]], Jo[KN_IDX[i]], Jo[FT_IDX[i]], To);
    floorToe(Jo[FT_IDX[i]], To, Jo[KN_IDX[i]], Jo[HIP_IDX[i]]); // 발끝이 바닥을 뚫지 않게
  }
  solvePose.miss = [r0, r1, r2, r3];
}

// ---------- 마네킹 ----------
// 팔다리 모양: 단면 반지름 프로필(아래 a쪽 y=-.5 → 위 b쪽 y=+.5, 최대 1)을 돌려 만든 근육 윤곽. 위팔은 이두, 아래팔은 팔꿈치 쪽이 굵고 손목이 가늘다.
// 넓적다리는 엉덩이 쪽이 굵고, 정강이는 위 1/4의 종아리가 불룩하고 발목이 가늘다
function lathe(pr0) {
  // 스키닝으로 관절에서 휠 때 매끄럽도록 프로필을 길이 방향 13단으로 다시 나눈다
  const pr = []; for (let k = 0; k <= 12; k++) { const y = -.5 + k / 12; let j = 0; while (j < pr0.length - 2 && pr0[j + 1][0] < y) j++; const [y0, r0] = pr0[j], [y1, r1] = pr0[j + 1], t = clamp((y - y0) / (y1 - y0), 0, 1); pr.push([y, r0 + (r1 - r0) * t]); }
  const pts = pr.map(([y, r]) => new THREE.Vector2(r, y)); pts.unshift(new THREE.Vector2(0, pr[0][0])); pts.push(new THREE.Vector2(0, pr[pr.length - 1][0])); return new THREE.LatheGeometry(pts, 14); }
// 맨발: 바닥을 깎은 타원체, 뒤꿈치 쪽이 좁다
function footGeo() {
  const g = new THREE.SphereGeometry(1, 16, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const z = p.getZ(i); if (y < -.55) y = -.55; x *= z < 0 ? .78 + .22 * (1 + z) : 1; p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return g;
}
const GEO = {
  sph: new THREE.SphereGeometry(1, 20, 14), cyl: new THREE.CylinderGeometry(1, 1, 1, 14, 1), box: new THREE.BoxGeometry(1, 1, 1),
  ua: lathe([[-.5, .9], [-.3, 1], [-.05, 1], [.25, .86], [.5, .78]]),
  fa: lathe([[-.5, .86], [-.32, 1], [-.1, .9], [.25, .72], [.5, .66]]),
  th: lathe([[-.5, 1], [-.25, .97], [.1, .85], [.4, .7], [.5, .66]]),
  shin: lathe([[-.5, .91], [-.36, 1], [-.12, .95], [.2, .66], [.5, .52]]), // 위 끝 굵기를 넓적다리 아래 끝(0.053)에 맞춰 무릎에 턱이 지지 않는다
  shorts: lathe([[-.5, 1], [.3, 1.08], [.5, 1.13]]), // MMA 반바지: 아래로 갈수록 조금 벌어진다
  foot: footGeo()
};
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
// 팔다리 틀: 부모 틀(몸통·골반은 아래쪽 -Y, 위팔·넓적다리는 +Y)을 최소 회전으로 이어 받아 팔다리 축 둘레 비틀림이 이어진다.
// 축만 맞추는 setFromUnitVectors는 팔이 곧장 아래를 볼 때 비틀림이 한 프레임에 뒤집혀, 스키닝으로 섞는 관절 부위가 꼬였다
const _tq = new QT(), _tq2 = new QT(), _ta = new V3(), QFLIP = new QT().setFromAxisAngle(ZV, PI);
function transportQ(qPar, down, a, b, out) {
  _tq.copy(qPar); if (down) _tq.multiply(QFLIP);
  _ta.set(0, 1, 0).applyQuaternion(_tq); _d.subVectors(b, a); const L = _d.length();
  if (L > 1e-5) _tq2.setFromUnitVectors(_ta, _d.multiplyScalar(1 / L)); else _tq2.identity();
  return out.copy(_tq2).multiply(_tq);
}
function placeSegQ(m, a, b, r, qPar, down) {
  m.position.addVectors(a, b).multiplyScalar(.5); transportQ(qPar, down, a, b, m.quaternion);
  m.scale.set(r, Math.max(a.distanceTo(b), .001), r);
}
function placeSeg(m, a, b, r) {
  m.position.addVectors(a, b).multiplyScalar(.5);
  _d.subVectors(b, a); const L = _d.length();
  if (L > 1e-5) m.quaternion.setFromUnitVectors(UPV, _d.multiplyScalar(1 / L));
  m.scale.set(r, Math.max(L, .001), r);
}

class Mannequin {
  constructor(scene, col, idx) {
    // 색은 sRGB로 적고 선형으로 바꿔 넣는다(r128은 hex를 선형 값으로 받아 그대로 쓰면 밝게 뜬다). 두 선수 피부색을 다르게 해 엉켜도 구분된다
    const lin = h => new THREE.Color(h).convertSRGBToLinear();
    this.skinBase = lin(idx ? 0xd9ab8a : 0xa8734f); this.hurt = lin(0xb0483c);
    const skin = this.skin = new THREE.MeshStandardMaterial({ color: this.skinBase.clone(), roughness: .62, metalness: 0 });
    const headM = this.headM = skin.clone();
    const joint = skin.clone(); joint.color.multiplyScalar(.93);
    const team = new THREE.MeshStandardMaterial({ color: lin(col), roughness: .55 });
    const gloveM = new THREE.MeshStandardMaterial({ color: lin(0x141414), roughness: .38, metalness: .05 });
    const hairM = new THREE.MeshStandardMaterial({ color: lin(idx ? 0x3a2a1e : 0x17110d), roughness: .85 });
    this.g = new THREE.Group(); scene.add(this.g);
    const M = (geo, mat, headLayer) => {
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; this.g.add(m);
      if (headLayer) m.layers.set(1 + idx);
      return m;
    };
    // 머리: 짧은 머리카락(머리 위·뒤를 덮는 조금 큰 타원체), 코, 귀. 예전 마네킹의 검은 눈띠 대신 코·귀로 얼굴 방향이 보인다
    this.head = M(GEO.sph, headM, 1); this.hair = M(GEO.sph, hairM, 1); this.nose = M(GEO.sph, headM, 1); this.ear = [M(GEO.sph, headM, 1), M(GEO.sph, headM, 1)];
    const eyeM = new THREE.MeshStandardMaterial({ color: lin(0x0d0b0a), roughness: .3 }), browM = hairM;
    this.eye = [M(GEO.sph, eyeM, 1), M(GEO.sph, eyeM, 1)]; this.brow = [M(GEO.box, browM, 1), M(GEO.box, browM, 1)]; // 눈과 눈썹
    this.neck = M(GEO.cyl, skin, 1);
    this.chest = M(GEO.sph, skin); this.abd = M(GEO.sph, skin); this.pelv = M(GEO.sph, team);
    this.pec = [M(GEO.sph, skin), M(GEO.sph, skin)]; this.trap = M(GEO.sph, skin); // 가슴 근육 두 개와 목 뒤 승모근
    this.shJ = [M(GEO.sph, skin), M(GEO.sph, skin)];
    this.ua = [M(GEO.ua, skin), M(GEO.ua, skin)]; this.elJ = [M(GEO.sph, joint), M(GEO.sph, joint)];
    this.fa = [M(GEO.fa, skin), M(GEO.fa, skin)]; this.glove = [M(GEO.sph, gloveM), M(GEO.sph, gloveM)];
    this.cuff = [M(GEO.cyl, team), M(GEO.cyl, team)]; // 글러브 손목 띠(팀 색)
    this.th = [M(GEO.th, skin), M(GEO.th, skin)]; this.shorts = [M(GEO.shorts, team), M(GEO.shorts, team)]; this.team = team;
    this.belt = M(GEO.cyl, new THREE.MeshStandardMaterial({ color: lin(0x111214), roughness: .6 })); // 허리 밴드
    this.knJ = [M(GEO.sph, joint), M(GEO.sph, joint)]; this.shin = [M(GEO.shin, skin), M(GEO.shin, skin)];
    this.foot = [M(GEO.foot, skin), M(GEO.foot, skin)];
    this.qP = new QT(); this.qA = new QT(); this.qC = new QT(); this.qH = new QT();
    // 멍: 부위마다 피부 재질을 따로 두고 맞은 만큼 붉은 보라색으로, 관절 과부하는 무릎·팔꿈치가 붉게 부어 보인다
    const cl = m => m.clone();
    this.bm = [cl(skin), cl(skin), cl(skin), cl(skin), cl(skin)];
    this.chest.material = this.abd.material = this.pec[0].material = this.pec[1].material = this.trap.material = this.bm[0];
    for (let i = 0; i < 2; i++) { this.th[i].material = this.shin[i].material = this.bm[1 + i]; this.ua[i].material = this.fa[i].material = this.bm[3 + i]; }
    this.jm = [cl(joint), cl(joint), cl(joint), cl(joint)];
    for (let i = 0; i < 2; i++) { this.knJ[i].material = this.jm[i]; this.elJ[i].material = this.jm[2 + i]; }
    for (const m of [...this.knJ, ...this.elJ]) m.visible = false;
    this.jBase = joint.color.clone(); this.bruiseC = lin(0x5e3550); this.swellC = lin(0xa8402f);
    this._inj = ''; this.kS = [1, 1];
  }
  setInjury(inj) {
    const k = inj.br.map(v => v | 0).join() + '|' + inj.jt.map(v => v | 0).join(); if (k === this._inj) return; this._inj = k;
    for (let i = 0; i < 5; i++) this.bm[i].color.copy(this.skinBase).lerp(this.bruiseC, clamp(inj.br[i] / 100, 0, 1) * .75);
    const jt = inj.jt;
    for (let i = 0; i < 2; i++) {
      this.jm[i].color.copy(this.jBase).lerp(this.swellC, clamp((jt[i] - 20) / 80, 0, 1));
      this.jm[2 + i].color.copy(this.jBase).lerp(this.swellC, clamp((Math.max(jt[2 + i], jt[4 + i]) - 20) / 80, 0, 1));
      // 관절 구는 다쳐서 붓기 시작할 때만 보인다(스키닝으로 무릎·팔꿈치가 이어진 뒤엔 멀쩡한 관절에 공이 튀어나와 나무 인형처럼 보였다)
      this.knJ[i].visible = jt[i] > 25; this.elJ[i].visible = Math.max(jt[2 + i], jt[4 + i]) > 25;
      this.kS[i] = 1 + .25 * clamp((jt[i] - 40) / 60, 0, 1);
    }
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
    S(this.belt, Jt[J.PEL], qP, .16, .03, .116); this.belt.position.add(_a.set(0, .07, -.004).applyQuaternion(qP));
    // 배는 골반과 가슴 방향의 중간으로 둔다(스키닝의 중간 척추 뼈). 가슴 방향 그대로 두고 두 뼈를 직접 섞으면 상체를 틀 때 허리가 꺾이고 가늘어져 몸이 휘어 보였다
    S(this.abd, _a.lerpVectors(Jt[J.PEL], Jt[J.CHE], .45), this.qA.copy(qP).slerp(qC, .55), .158, .17, .118);
    S(this.chest, Jt[J.CHE], qC, .2, .155, .125);
    this.chest.position.add(_a.set(0, -.1, .01).applyQuaternion(qC));
    for (let i = 0; i < 2; i++) { S(this.pec[i], Jt[J.CHE], qC, .088, .05, .03); this.pec[i].position.add(_a.set(i ? -.068 : .068, -.06, .098).applyQuaternion(qC)); }
    S(this.trap, Jt[J.CHE], qC, .13, .06, .07); this.trap.position.add(_a.set(0, .01, -.035).applyQuaternion(qC));
    placeSeg(this.neck, Jt[J.CHE], Jt[J.HEAD], .052);
    S(this.head, Jt[J.HEAD], qH, .105, .125, .113);
    S(this.hair, Jt[J.HEAD], qH, .109, .118, .112); this.hair.position.add(_a.set(0, .022, -.012).applyQuaternion(qH));
    S(this.nose, Jt[J.HEAD], qH, .016, .026, .022); this.nose.position.add(_a.set(0, -.012, .108).applyQuaternion(qH));
    for (let i = 0; i < 2; i++) {
      S(this.eye[i], Jt[J.HEAD], qH, .011, .008, .006); this.eye[i].position.add(_a.set(i ? -.036 : .036, .016, .102).applyQuaternion(qH));
      S(this.brow[i], Jt[J.HEAD], qH, .03, .007, .008); this.brow[i].position.add(_a.set(i ? -.036 : .036, .034, .1).applyQuaternion(qH));
    }
    for (let i = 0; i < 2; i++) { S(this.ear[i], Jt[J.HEAD], qH, .014, .03, .02); this.ear[i].position.add(_a.set(i ? -.102 : .102, 0, -.005).applyQuaternion(qH)); }
    for (let i = 0; i < 2; i++) {
      const sh = Jt[SH_IDX[i]], el = Jt[EL_IDX[i]], ha = Jt[HA_IDX[i]];
      this.shJ[i].position.copy(sh); this.shJ[i].scale.setScalar(.066);
      placeSegQ(this.ua[i], sh, el, .054, qC, true); this.elJ[i].position.copy(el); this.elJ[i].scale.setScalar(.042); // 팔다리 끝 굵기에 맞춘 관절 구(더 크면 나무 인형처럼 공이 튀어나와 보였다)
      placeSegQ(this.fa[i], el, ha, .047, this.ua[i].quaternion, false); placeSeg(this.cuff[i], _b.lerpVectors(el, ha, .8), ha, .043);
      _a.subVectors(ha, el).normalize();
      this.glove[i].position.copy(ha).addScaledVector(_a, .015);
      this.glove[i].quaternion.setFromUnitVectors(ZV, _a); this.glove[i].scale.set(.062, .06, .078);
      const hp = Jt[HIP_IDX[i]], kn = Jt[KN_IDX[i]], ft = Jt[FT_IDX[i]], toe = Jt[TOE_IDX[i]];
      placeSegQ(this.th[i], hp, kn, .08, qP, true);
      placeSeg(this.shorts[i], hp, _b.lerpVectors(hp, kn, .5), .09);
      this.knJ[i].position.copy(kn); this.knJ[i].scale.setScalar(.052 * this.kS[i]);
      placeSegQ(this.shin[i], kn, ft, .058, this.th[i].quaternion, false);
      const fm = this.foot[i];
      fm.position.lerpVectors(ft, toe, .4);
      _a.subVectors(toe, ft); _b.subVectors(kn, ft).cross(_a);
      if (_b.lengthSq() < 1e-8) _b.copy(XV);
      frameZX(_a, _b, fm.quaternion);
      fm.position.addScaledVector(_y, -.022);
      fm.scale.set(.046, .055, .118);
    }
    if (!this.sk) this.buildSkin(Jt);
    for (const [bn, m] of this.sk.map) { bn.position.copy(m.position); bn.quaternion.copy(m.quaternion); bn.scale.copy(m.scale); }
  }
  // 몸통·팔다리 피부를 스키닝 메시 하나로 합친다. 조각마다 위치를 계산하는 건 그대로 두고(보이지 않는 틀), 그 틀을 뼈로 쓴다.
  // 팔다리 양 끝 30%는 이웃 뼈와 반반까지 섞어 관절이 끊기지 않고 휜다. 배는 위는 몸통, 아래는 골반을 따른다.
  // 멍 색은 예전처럼 부위별 재질(몸통·다리 둘·팔 둘)을 그룹으로 나눠 쓴다
  buildSkin(Jt) {
    this.g.updateMatrixWorld(true);
    const B = { chest: this.chest, pelv: this.pelv, abd: this.abd, ua0: this.ua[0], ua1: this.ua[1], fa0: this.fa[0], fa1: this.fa[1], th0: this.th[0], th1: this.th[1], sh0: this.shin[0], sh1: this.shin[1] };
    const names = Object.keys(B), bi = {}; names.forEach((n, i) => bi[n] = i);
    const bones = names.map(n => { const b = new THREE.Bone(), m = B[n]; b.position.copy(m.position); b.quaternion.copy(m.quaternion); b.scale.copy(m.scale); this.g.add(b); return b; });
    this.g.updateMatrixWorld(true);
    const ss = y => sstep(clamp(y, 0, 1));
    const end = (self, prox, dist) => y => { const p = prox ? .5 * ss((-.2 - y) / .3) : 0, d = dist ? .5 * ss((y - .2) / .3) : 0; return [[self, 1 - p - d], [prox, p], [dist, d]]; };
    const P = [ // [틀 메시, 그룹, 무게(국소 y → [[뼈, 무게]])]
      [this.chest, 0, () => [['chest', 1]]], [this.pec[0], 0, () => [['chest', 1]]], [this.pec[1], 0, () => [['chest', 1]]], [this.trap, 0, () => [['chest', 1]]],
      [this.abd, 0, y => { const c = .5 * ss((y - .35) / .6), p = .5 * ss((-.35 - y) / .6); return [['abd', 1 - c - p], ['chest', c], ['pelv', p]]; }]
    ];
    // 반바지는 넓적다리와 같은 무게로 섞는다(넓적다리 국소 높이로 잰다). 따로 굳어 있으면 다리를 들 때 허벅지 윗부분이 반바지를 뚫고 나왔다
    for (let i = 0; i < 2; i++) P.push([this.shorts[i], 5, end('th' + i, 'pelv', 'sh' + i), this.th[i]]);
    // 다리(엉덩이→무릎→발목)와 팔(어깨→팔꿈치→손목)은 한 줄기 관으로 만든다. 두 조각 관이 만나면 무릎·팔꿈치에 이음선이 보였다.
    // 관의 고리는 각 뼈의 바인드 틀(비틀림을 이어 받은 틀)로 놓고, 관절 앞뒤 6cm에서 두 뼈 무게와 고리 방향을 부드럽게 넘긴다
    const tube = (A, K, E, qa, qb, pa, pb, boneA, boneB, par, gid) => {
      const L1 = A.distanceTo(K), L2 = K.distanceTo(E), N = 12, M = 14, rings = [], q = new QT(), X = new V3(), Z = new V3(), c = new V3();
      const prof = (pr, u) => { let j = 0; while (j < pr.length - 2 && pr[j + 1][0] < u) j++; const [u0, r0] = pr[j], [u1, r1] = pr[j + 1]; return r0 + (r1 - r0) * clamp((u - u0) / (u1 - u0), 0, 1); };
      for (let k = 0; k <= 2 * N; k++) {
        const s = k <= N ? L1 * k / N : L1 + L2 * (k - N) / N, wb = ss((s - (L1 - .06)) / .12), wp = .5 * ss((-.2 - (Math.min(s, L1) / L1 - .5)) / .3); // 부모(골반·몸통) 쪽 섞기는 반바지와 같은 식이어야 허벅지가 반바지를 뚫지 않는다
        if (k <= N) c.lerpVectors(A, K, k / N); else c.lerpVectors(K, E, (k - N) / N);
        q.copy(qa).slerp(qb, wb); X.set(1, 0, 0).applyQuaternion(q); Z.set(0, 0, 1).applyQuaternion(q);
        const r = k <= N ? prof(pa, k / N) : prof(pb, (k - N) / N);
        rings.push({ c: c.clone(), X: X.clone(), Z: Z.clone(), r, w: [[boneA, (1 - wb) * (1 - wp)], [boneB, wb * (1 - wp)], [par, wp]] });
      }
      const G = new THREE.BufferGeometry(), gp = [], gi = [], W = [];
      rings.forEach(R => { for (let m = 0; m < M; m++) { const a = m / M * TAU; gp.push(R.c.x + R.r * (Math.cos(a) * R.X.x + Math.sin(a) * R.Z.x), R.c.y + R.r * (Math.cos(a) * R.X.y + Math.sin(a) * R.Z.y), R.c.z + R.r * (Math.cos(a) * R.X.z + Math.sin(a) * R.Z.z)); W.push(R.w); } });
      for (let k = 0; k < rings.length - 1; k++) for (let m = 0; m < M; m++) { const a = k * M + m, b = k * M + (m + 1) % M, c2 = a + M, d = b + M; gi.push(a, c2, b, b, c2, d); }
      const ce = rings.length * M; const R = rings[rings.length - 1]; gp.push(R.c.x, R.c.y, R.c.z); W.push(R.w); // 끝(발목·손목) 마개
      for (let m = 0; m < M; m++) gi.push((rings.length - 1) * M + m, ce, (rings.length - 1) * M + (m + 1) % M);
      G.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); G.setIndex(gi); G.computeVertexNormals();
      return { G, W, gid };
    };
    const tubes = [];
    for (let i = 0; i < 2; i++) {
      tubes.push(tube(Jt[HIP_IDX[i]], Jt[KN_IDX[i]], Jt[FT_IDX[i]], this.th[i].quaternion, this.shin[i].quaternion,
        [[0, .08], [.25, .0776], [.6, .068], [.9, .056], [1, .0528]], [[0, .0528], [.14, .058], [.38, .0551], [.7, .0383], [1, .0302]], 'th' + i, 'sh' + i, 'pelv', 1 + i));
      tubes.push(tube(Jt[SH_IDX[i]], Jt[EL_IDX[i]], Jt[HA_IDX[i]], this.ua[i].quaternion, this.fa[i].quaternion,
        [[0, .0486], [.2, .054], [.45, .054], [.75, .0464], [1, .0415]], [[0, .0410], [.18, .047], [.4, .0423], [.75, .0338], [1, .031]], 'ua' + i, 'fa' + i, 'chest', 3 + i));
      for (const m of [this.th[i], this.shin[i], this.ua[i], this.fa[i]]) m.visible = false;
    }
    for (const t of tubes) P.push([null, t.gid, null, null, t]);
    P.sort((a, b) => a[1] - b[1]);
    const pos = [], nor = [], si = [], sw = [], idx = [], groups = []; let vo = 0;
    const v = new V3(), nm = new THREE.Matrix3();
    const ri = new THREE.Matrix4(), v2 = new V3();
    for (const [m, gid, wf, ref, tb] of P) {
      if (tb) { // 관: 이미 바인드 자세의 월드 좌표, 무게도 정점마다 정해져 있다
        const pa = tb.G.attributes.position, na = tb.G.attributes.normal, start = idx.length;
        for (let k = 0; k < pa.count; k++) {
          pos.push(pa.getX(k), pa.getY(k), pa.getZ(k)); nor.push(na.getX(k), na.getY(k), na.getZ(k));
          const w = tb.W[k].filter(e => e[0] && e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), tw = w.reduce((s, e) => s + e[1], 0);
          for (let j = 0; j < 4; j++) { si.push(w[j] ? bi[w[j][0]] : 0); sw.push(w[j] ? w[j][1] / tw : 0); }
        }
        for (let k = 0; k < tb.G.index.count; k++) idx.push(tb.G.index.getX(k) + vo);
        vo += pa.count;
        const last = groups[groups.length - 1]; if (last && last.m === gid) last.n += idx.length - start; else groups.push({ s: start, n: idx.length - start, m: gid });
        continue;
      }
      const g = m.geometry, pa = g.attributes.position, na = g.attributes.normal, start = idx.length; nm.getNormalMatrix(m.matrixWorld); if (ref) ri.copy(ref.matrixWorld).invert();
      for (let k = 0; k < pa.count; k++) {
        v.fromBufferAttribute(pa, k); const ly = ref ? v2.copy(v).applyMatrix4(m.matrixWorld).applyMatrix4(ri).y : v.y; const w = wf(ly).filter(e => e[0] && e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
        const tw = w.reduce((s, e) => s + e[1], 0);
        v.applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(na, k).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
        for (let j = 0; j < 4; j++) { si.push(w[j] ? bi[w[j][0]] : 0); sw.push(w[j] ? w[j][1] / tw : 0); }
      }
      if (g.index) for (let k = 0; k < g.index.count; k++) idx.push(g.index.getX(k) + vo); else for (let k = 0; k < pa.count; k++) idx.push(k + vo);
      vo += pa.count;
      const last = groups[groups.length - 1]; if (last && last.m === gid) last.n += idx.length - start; else groups.push({ s: start, n: idx.length - start, m: gid });
      m.visible = false;
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    G.setIndex(idx); for (const gr of groups) G.addGroup(gr.s, gr.n, gr.m);
    const mats = [...this.bm, this.team.clone()]; for (const mt of mats) mt.skinning = true; // 팀 색 재질은 골반·손목 띠(스키닝 아님)도 쓰므로 복제해 쓴다
    const sm = new THREE.SkinnedMesh(G, mats); sm.castShadow = sm.receiveShadow = true; sm.frustumCulled = false;
    this.g.add(sm); sm.updateMatrixWorld(true); sm.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    this.sk = { sm, map: bones.map((b, i) => [b, B[names[i]]]) };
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
// 래그돌 고관절 원뿔: 넓적다리가 HIP_LIM 범위를 벗어나면 같은 방위에서 한계 각도까지 무릎을 당긴다(길이 유지)
const _rc = { X: new V3(), Y: new V3(), Z: new V3(), d: new V3(), t: new V3() };
function hipCone(P, h, k, sd, w) {
  const { X, Y, Z, d, t } = _rc;
  X.subVectors(P[J.HIPL], P[J.HIPR]); if (X.lengthSq() < 1e-8) return; X.normalize();
  Y.addVectors(P[J.HIPL], P[J.HIPR]).multiplyScalar(-.5).add(P[J.PEL]); Y.addScaledVector(X, -Y.dot(X)); if (Y.lengthSq() < 1e-8) return; Y.normalize();
  Z.crossVectors(X, Y);
  d.subVectors(P[k], P[h]); const L = d.length(); if (L < 1e-5) return;
  const x = d.dot(X) * sd / L, y = d.dot(Y) / L, z = d.dot(Z) / L, hz = Math.hypot(x, z);
  if (hz < 1e-4) return;
  const c = z / hz, s2 = x / hz, th = Math.acos(clamp(-y, -1, 1)) / D2R;
  const lim = (c > 0 ? HIP_LIM.f : HIP_LIM.b) * c * c + (s2 > 0 ? HIP_LIM.o : HIP_LIM.i) * s2 * s2;
  if (th <= lim) return;
  // 한계는 방위마다 크게 다르다(앞 125°, 안쪽 35°). 방위를 그대로 두고 각도만 줄이면 앞으로 크게 굽은 다리가
  // 조금만 안쪽으로 틀어져도 35° 쪽으로 한 번에 끌려가 무릎이 반대편으로 튄다. 주변 방위까지 보고 지금 방향과 가장 가까운 허용 방향으로 옮긴다
  const ph = Math.atan2(s2, c); let bx = 0, by = 0, bz = 0, bs = -2;
  for (let q = -9; q <= 9; q++) {
    const a = ph + q * .1745, cq = Math.cos(a), sq = Math.sin(a);
    const lq = (cq > 0 ? HIP_LIM.f : HIP_LIM.b) * cq * cq + (sq > 0 ? HIP_LIM.o : HIP_LIM.i) * sq * sq, tq = Math.min(th, lq) * D2R;
    const sn = Math.sin(tq), vx = sn * sq, vy = -Math.cos(tq), vz = sn * cq, sc = vx * x + vy * y + vz * z;
    if (sc > bs) { bs = sc; bx = vx; by = vy; bz = vz; }
  }
  t.copy(X).multiplyScalar(sd * bx).addScaledVector(Y, by).addScaledVector(Z, bz).multiplyScalar(L).add(P[h]);
  P[k].lerp(t, w);
}
const RAG_VMAX = 6, RAG_AMAX = 240; // 프레임 사이 이동 변화 한계(m/s²): 60fps에서 한 프레임 0.067m
const RAG_LEGJ = [J.KNL, J.FTL, J.TOEL, J.KNR, J.FTR, J.TOER];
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
    this.dp = this.v.map(v => v.clone().multiplyScalar(Math.max(dt, 1 / 120)));
  }
  step(dt) {
    this.t += dt;
    const n = 3, h = dt / n, P = this.p, O = this.o, Vv = this.v, S0 = this.s0 || (this.s0 = P.map(v => v.clone()));
    for (let i = 0; i < NJ; i++) S0[i].copy(P[i]);
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < NJ; i++) { Vv[i].y -= 9.8 * h; Vv[i].multiplyScalar(.996); O[i].copy(P[i]); P[i].addScaledVector(Vv[i], h); }
      for (let it = 0; it < 6; it++) {
        for (const [a, b, L, k] of this.c) this._link(a, b, L, k, 0);
        for (const [a, b, L] of RAG_MIN) { const lg = a === 10 || a === 14; this._link(a, b, L, lg ? .2 : 1, 1); } // 깔린 다리가 끝까지 접히면 지렛대처럼 엉덩이를 밀어 올려 무릎이 튀었다: 다리는 약하게 밀어 천천히 벌린다
        hipCone(P, J.HIPL, J.KNL, 1, .06); hipCone(P, J.HIPR, J.KNR, -1, .06); // 0.5면 한 프레임에 18번 거듭 당겨 다리를 휘둘렀다(보여 줄 다리는 refitLeg가 범위에 맞춘다)
        for (let i = 0; i < NJ; i++) {
          if (P[i].y < RAG_R[i]) P[i].y = RAG_R[i];
          arenaClamp(P[i], .15);
        }
      }
      for (let i = 0; i < NJ; i++) {
        Vv[i].subVectors(P[i], O[i]).multiplyScalar(1 / h);
        // 제약(특히 고관절 범위)이 관절을 크게 옮기면 그 보정이 그대로 속도가 되어 다리가 초속 30m로 휘둘린다. 넘어지는 사람 팔다리 속도 정도로 묶는다
        if (Vv[i].lengthSq() > RAG_VMAX * RAG_VMAX) Vv[i].setLength(RAG_VMAX);
        if (P[i].y <= RAG_R[i] + .003) { Vv[i].x *= .82; Vv[i].z *= .82; if (Vv[i].y < 0) Vv[i].y *= -.15; }
      }
      // 등으로 넘어지면 골반이 바닥에 멈춘 뒤에도 다리가 넘어가던 회전을 이어 가 수직으로 솟았다(0.8~1초). 힘이 빠진 다리는 그렇게 휘둘리지 않는다:
      // 골반이나 가슴이 바닥 가까이 있으면 무릎·발·발끝이 위로 올라가는 속도를 줄인다(부분 단계마다 0.7배: 발 최고 높이 0.79 → 0.13m)
      if (Math.min(P[J.PEL].y, P[J.CHE].y) < .3) for (const i of RAG_LEGJ) if (Vv[i].y > 0) Vv[i].y *= .7;
    }
    // 다리가 몸통 쪽으로 접혀 고관절 한계·바닥·뼈 길이가 서로 맞서면 한 프레임에 관절이 수십 cm 튄다.
    // 프레임당 이동을 넘어지는 팔다리 속도 정도로 묶고, 남은 보정은 다음 프레임들이 나눠 맡는다
    const mx = RAG_VMAX * 1.5 * dt;
    for (let i = 0; i < NJ; i++) { const d = _a.subVectors(P[i], S0[i]), l = d.length(); if (l > mx) P[i].copy(S0[i]).addScaledVector(d, mx / l); }
    // 이동 한계만 두면 멈춰 있던 무릎이 다음 프레임에 그 한계(0.15m)만큼 한 번에 움직였다. 프레임 사이 이동량의 변화(가속)도 묶어
    // 바닥에 걸린 다리가 풀릴 때 몇 프레임에 걸쳐 속도를 붙인다. 바닥 아래로는 내려가지 않게 한다
    const DP = this.dp || (this.dp = P.map(() => new V3())), am = RAG_AMAX * dt * dt;
    for (let i = 0; i < NJ; i++) {
      const d = _a.subVectors(P[i], S0[i]), e = _b.subVectors(d, DP[i]), l = e.length();
      if (l > am) { d.copy(DP[i]).addScaledVector(e, am / l); P[i].copy(S0[i]).add(d); if (P[i].y < RAG_R[i]) P[i].y = RAG_R[i]; }
      DP[i].subVectors(P[i], S0[i]);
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
