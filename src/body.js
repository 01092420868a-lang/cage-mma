'use strict';
// ---------- 몸: 관절, 포즈(IK), 마네킹 렌더러, 래그돌 ----------
const J = { PEL: 0, CHE: 1, HEAD: 2, NOSE: 3, SHL: 4, ELL: 5, HAL: 6, SHR: 7, ELR: 8, HAR: 9, HIPL: 10, KNL: 11, FTL: 12, TOEL: 13, HIPR: 14, KNR: 15, FTR: 16, TOER: 17 };
const NJ = 18;
const DIM = { spine: .46, neck: .22, shX: .19, shY: -.03, up: .31, fo: .31, hipX: .095, hipY: -.08, th: .455, sh: .455, toe: .13 };
const SH_IDX = [J.SHL, J.SHR], EL_IDX = [J.ELL, J.ELR], HA_IDX = [J.HAL, J.HAR];
const HIP_IDX = [J.HIPL, J.HIPR], KN_IDX = [J.KNL, J.KNR], FT_IDX = [J.FTL, J.FTR], TOE_IDX = [J.TOEL, J.TOER];

// 2본 IK: root→mid→end, pole 방향으로 관절이 꺾임. 반환값 = 닿지 못한 거리
const SWA = .08, SWM = .35; let _swk = 1;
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
      if (sw.av != null) { const c = _tb.c || (_tb.c = new V3()); c.crossVectors(dir, q); const an = Math.atan2(c.dot(p), dq); let st = Math.abs(an) < 1.57 ? an * k * sstep(pl / .35) : clamp(an, -SWM * _swk, SWM * _swk);
        st = clamp(st, (sw.av - SWA * _swk) * _swk, (sw.av + SWA * _swk) * _swk); if (st * an > 0 && Math.abs(st) > Math.abs(an)) st = an; sw.av = st / _swk; p.copy(q).multiplyScalar(Math.cos(st)).addScaledVector(c, Math.sin(st)).normalize(); }
      else {
      if (dq > 0) p.lerpVectors(q, p, k * sstep(pl / .35)).normalize();
      else if (pl < .6) { const c = _tb.c || (_tb.c = new V3()); c.crossVectors(dir, q); const an = Math.atan2(c.dot(p), dq), st = clamp(an, -.35 * _swk, .35 * _swk);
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
// 비슷하게 좋은 자리가 양쪽에 있으면 프레임마다 반대편을 골라 무릎이 가다 되돌아왔다(헤드킥을 거두며 펀치로 이을 때 0.15~0.18m).
// 자세를 푸는 동안(solvePose)은 지난 프레임의 무릎 방향(_hfp)에 가까운 쪽을 더 쳐준다(1rad에 3점)
// _hfs: 끊긴 킥 다리는 돌리는 각(a)과 그 속도(v)를 기억해 프레임마다 HSA(rad)씩만 빨라지게 한다. 접는 도중 허벅지가 안쪽 한계를 넘는 순간 무릎이 한 번에 7cm 튀었다
const HSA = .07; let _hfp = null, _hfs = null; const _hfd = new V3();
function hipFit(H, K, F, pq, sd, AX) {
  const { X, Y, Z } = _hp;
  if (AX) { X.copy(AX[0]); Y.copy(AX[1]); Z.copy(AX[2]); } else { X.set(1, 0, 0).applyQuaternion(pq); Y.set(0, 1, 0).applyQuaternion(pq); Z.set(0, 0, 1).applyQuaternion(pq); }
  const hs = _hfs, v1 = hipViol(H, K, X, Y, Z, sd); if (v1 <= 0 && !(hs && (hs.a || hs.v))) { if (hs) hs.v = 0; return; }
  const { u, c, e1, e2 } = _lk;
  u.subVectors(F, H); const L = u.length(); if (L < 1e-5) return; u.multiplyScalar(1 / L);
  c.copy(H).addScaledVector(u, _lk.t.subVectors(K, H).dot(u));
  e1.subVectors(K, c); const r = e1.length(); if (r < 1e-4) return; e1.multiplyScalar(1 / r); e2.crossVectors(u, e1);
  let best = 0, bv = Infinity, pa = null; if (v1 > 0) { if (_hfp && _hfp.lengthSq() > .5) pa = Math.atan2(_hfp.dot(e2), _hfp.dot(e1)); // e1·e2는 다리 축에 수직이라 그대로 내적해도 된다
  for (let n = 1; n < 48; n++) {
    const th = (n < 24 ? n : n - 48) * (Math.PI / 24); // 가까운 각도부터 양쪽으로
    _lt.copy(c).addScaledVector(e1, r * Math.cos(th)).addScaledVector(e2, r * Math.sin(th));
    if (_lt.y < KNEE_FLOOR) continue;
    const v = hipViol(H, _lt, X, Y, Z, sd) + Math.abs(th) * .5 + (pa === null ? 0 : 3 * Math.abs(Math.atan2(Math.sin(th - pa), Math.cos(th - pa)))); // 같은 수준이면 덜 돌린 쪽
    if (v < bv) { bv = v; best = th; }
  }
  // 7.5° 간격으로만 찾으면 범위 경계를 지날 때 무릎이 한 번에 7.5°씩(반지름 0.3m면 4cm) 건너뛰고, 경계가 움직이는 동안 옆으로 덜컥거렸다(팁킥 무릎 0.14).
  // 찾은 각과 그보다 0 쪽으로 한 칸 앞 사이에서 범위 경계를 이분법으로 다듬는다(경계가 연속으로 움직이면 무릎도 연속으로 움직인다)
  if (best !== 0) {
    const v0 = n => { _lt.copy(c).addScaledVector(e1, r * Math.cos(n)).addScaledVector(e2, r * Math.sin(n)); return _lt.y < KNEE_FLOOR ? Infinity : hipViol(H, _lt, X, Y, Z, sd); };
    if (v0(best) <= 0) { let a = best - Math.sign(best) * (Math.PI / 24), b = best; if (Math.sign(a) !== Math.sign(best)) a = 0;
      if (v0(a) > 0) { for (let it = 0; it < 10; it++) { const m = (a + b) / 2; if (v0(m) > 0) a = m; else b = m; } best = b; } }
  } }
  if (hs) { const A = HSA * _swk, g = best - hs.a, w = clamp(Math.sign(g) * Math.min(Math.abs(g), Math.sqrt(2 * A * Math.abs(g)) * .8 + A * .5), hs.v - A, hs.v + A); hs.v = w; hs.a += w; if (!best && Math.abs(hs.a) < .005) hs.a = hs.v = 0; best = hs.a; }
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
    _hfs = sw && sw.hs; hipFit(H, K, F, pq, sd, AX); _hfs = null;
  } else liftKnee(H, K, F);
  return miss;
}
// 발목 제한: 발은 무릎이 굽는 평면 안에서 정강이와 60°(발등 굽힘 30°)~170°(발끝 펴기 80°) 사이,
// 평면 밖으로는 35°(정강이 회전+발목 안팎 기울기)까지만. 무릎이 앞으로 굽는데 발끝이 뒤(정강이 뒤쪽)를 보면 반대로 꺾인 것이므로 앞쪽으로 뒤집는다
const _ft = { su: new V3(), an: new V3(), ax: new V3(), f: new V3() }, D2R = Math.PI / 180;
// lim을 주면 평면 밖 한계를 lim도로 하고, 그 60%부터 부드럽게 눌러 한계에서 멈추는 티가 안 나게 한다
function fixToe(H, K, F, To, lim) {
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
  be = clamp(be, 60 * D2R, 170 * D2R); if (lim) { const k = lim * .6 * D2R, r = lim * .4 * D2R, g = Math.abs(ga); if (g > k) ga = Math.sign(ga) * (k + r * (1 - Math.exp(-(g - k) / r))); } else ga = clamp(ga, -35 * D2R, 35 * D2R);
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
function springPose(P, V, T, w, wl, dt, wn) { // wn: 목 스프링 세기(없으면 몸의 1.2배)
  sprV(P.pel, V.pel, T.pel, w, dt); sprQ(P.pq, V.pq, T.pq, w, dt); sprQ(P.sp, V.sp, T.sp, w, dt); sprQ(P.nk, V.nk, T.nk, wn || w * 1.2, dt);
  for (let i = 0; i < 2; i++) {
    const wh = wl[i], wf = wl[2 + i];
    sprV(P.h[i], V.h[i], T.h[i], wh, dt); sprV(P.ep[i], V.ep[i], T.ep[i], wh, dt);
    sprV(P.f[i], V.f[i], T.f[i], wf, dt); sprV(P.kp[i], V.kp[i], T.kp[i], wf, dt); sprV(P.td[i], V.td[i], T.td[i], wf, dt);
  }
}
const _cq = new QT(), _hq = new QT();
function keepHip(d, H, K, F) { const u = _hfd.subVectors(F, H).normalize(); d.subVectors(K, H); d.addScaledVector(u, -d.dot(u)); if (d.lengthSq() > 1e-6) d.normalize(); }
function solvePose(P, Jo, M) {
  const hf = M && !M.gr ? M.hf || (M.hf = [new V3(), new V3()]) : null; // 그라운드(gr)에서는 쓰지 않는다: 몸 안쪽으로 잘못 들어간 무릎이 그대로 굳었다(마운트 허벅지가 상대 몸통에 16cm)
  const sw = M ? M.sw : null, sk = M ? M.sk : null; _swk = M && M.k60 || 1;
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
  _hfp = hf && hf[0]; const r2 = solveLeg(Jo[J.HIPL], P.f[0], P.kp[0], Jo[J.KNL], Jo[J.FTL], sw && sw[2], sk && sk[2], P.pq, 1);
  _hfp = hf && hf[1]; const r3 = solveLeg(Jo[J.HIPR], P.f[1], P.kp[1], Jo[J.KNR], Jo[J.FTR], sw && sw[3], sk && sk[3], P.pq, -1); _hfp = null;
  if (hf) for (let i = 0; i < 2; i++) keepHip(hf[i], Jo[HIP_IDX[i]], Jo[KN_IDX[i]], Jo[FT_IDX[i]]);
  for (let i = 0; i < 2; i++) {
    const t = P.td[i]; const L = t.length() || 1;
    const To = Jo[TOE_IDX[i]].copy(t).multiplyScalar(DIM.toe / L).add(Jo[FT_IDX[i]]);
    fixToe(Jo[HIP_IDX[i]], Jo[KN_IDX[i]], Jo[FT_IDX[i]], To);
    floorToe(Jo[FT_IDX[i]], To, Jo[KN_IDX[i]], Jo[HIP_IDX[i]]); // 발끝이 바닥을 뚫지 않게
  }
  solvePose.miss = [r0, r1, r2, r3];
}

// ---------- 사람 몸 ----------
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
// 몸은 MakeHuman 기본 인체 메쉬(CC0)를 게임 뼈대 길이에 맞춰 변형한 것(src/human.js, tools/human/). 바인드 자세는 팔을 45° 내린 자세다.
// 뼈 회전은 모두 "바인드 자세에서 얼마나 돌았나"로 둔다(바인드 = 단위 회전). 관절 위치 18개만으로 정한다:
//   팔다리는 부모 회전을 이어 받아 뼈 방향으로 최소 회전 → 팔꿈치·무릎이 실제로 접히는 면에 맞춰 축 둘레로 비튼다(비틀림은 어깨 쪽 절반, 팔꿈치 쪽 전부).
//   관절마다 절반만 도는 뼈(sh·el·hip·kn)를 끼워 접힌 자리의 살이 찌그러지지 않게 한다
const HM = (() => {
  const raw = atob(HUMAN.bin), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
  const T = { '<i2': Int16Array, '<u2': Uint16Array, '|u1': Uint8Array, '|i1': Int8Array }, o = {};
  for (const k in HUMAN.map) { const [off, n, t] = HUMAN.map[k]; o[k] = new T[t](u8.buffer, off, n); }
  const tri = q => { const r = new Uint16Array(q.length / 4 * 6); for (let i = 0, j = 0; i < q.length; i += 4) { r[j++] = q[i]; r[j++] = q[i + 1]; r[j++] = q[i + 2]; r[j++] = q[i]; r[j++] = q[i + 2]; r[j++] = q[i + 3]; } return r; };
  o.tb = tri(o.qb); o.th = tri(o.qh); o.tf = tri(o.qf); o.ts = tri(o.sq); o.ta = tri(o.qa); o.ti = tri(o.hq); o.B = {}; HUMAN.bones.forEach((n, i) => o.B[n] = i); return o;
})();
const QZ = 1 / 16000;
// 정점 위치(이어 붙은 메쉬)에서 법선을 구한다
function weldNormals(P, idx) {
  const N = new Float32Array(P.length);
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
}
function pick3(A, ref) { const r = new Float32Array(ref.length * 3); for (let i = 0; i < ref.length; i++) { const k = ref[i] * 3; r[i * 3] = A[k]; r[i * 3 + 1] = A[k + 1]; r[i * 3 + 2] = A[k + 2]; } return r; }
function pick4(A, ref, T) { const r = new T(ref.length * 4); for (let i = 0; i < ref.length; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = A[ref[i] * 4 + j]; return r; }
const _bq = new QT(), _bq2 = new QT(), _bu = new V3(), _bv = new V3(), _bw = new V3(), _bc = new V3(), _bd = new V3(), _be = new V3(), _bz = new V3();
// 부모 회전 qp를 이어 받아 바인드 방향 d0이 지금 방향 d를 향하게 하는 최소 회전
function swingQ(qp, d0, d, out) { _bu.copy(d0).applyQuaternion(qp); _bq.setFromUnitVectors(_bu, d); return out.copy(_bq).multiply(qp); }
function twistQ(q, d, a, out) { _bq.setFromAxisAngle(d, a); return out.copy(_bq).multiply(q); }
// 축 d 둘레로 벡터 a가 c를 향하려면 돌아야 하는 각
function axAng(d, a, c) { const x = _bv.copy(a).addScaledVector(d, -a.dot(d)), y = _bw.copy(c).addScaledVector(d, -c.dot(d)); return Math.atan2(_be.crossVectors(x, y).dot(d), x.dot(y)); }
const DFOOT = new V3(0, -.152, .9884); // 딛고 선 발의 발목→발끝 방향(발목 높이 7cm, 발끝 5cm)

class Mannequin {
  constructor(scene, col, idx) {
    // 색은 sRGB로 적고 선형으로 바꿔 넣는다(r128은 hex를 선형 값으로 받아 그대로 쓰면 밝게 뜬다)
    const lin = h => new THREE.Color(h).convertSRGBToLinear(), md = HUMAN.meta[idx % 2], H = HM, sfx = idx % 2;
    this.g = new THREE.Group(); scene.add(this.g); this.idx = idx;
    const vec = a => new V3(a[0], a[1], a[2]), BJ = {}; for (const k in md.j) BJ[k] = vec(md.j[k]);
    this.BJ = BJ; const dir = (a, b) => new V3().subVectors(BJ[b], BJ[a]).normalize();
    const nm = HUMAN.bones, bp = { pelv: BJ.PEL, abd: new V3().lerpVectors(BJ.PEL, BJ.CHE, .45), chest: BJ.CHE, neck: BJ.CHE, head: BJ.HEAD };
    for (const s of '01') Object.assign(bp, { ['sh' + s]: BJ['SH' + s], ['uaT' + s]: BJ['SH' + s], ['ua' + s]: BJ['SH' + s], ['el' + s]: BJ['EL' + s], ['fa' + s]: BJ['EL' + s], ['faT' + s]: BJ['EL' + s], ['hand' + s]: BJ['WR' + s], ['hip' + s]: BJ['HIP' + s], ['thT' + s]: BJ['HIP' + s], ['th' + s]: BJ['HIP' + s], ['kn' + s]: BJ['KN' + s], ['shin' + s]: BJ['KN' + s], ['foot' + s]: BJ['FT' + s], ['toe' + s]: BJ['BALL' + s] });
    this.b = {}; const bones = nm.map(n => { const b = new THREE.Bone(); b.position.copy(bp[n]); this.g.add(b); this.b[n] = b; return b; });
    const inv = nm.map(n => new THREE.Matrix4().makeTranslation(-bp[n].x, -bp[n].y, -bp[n].z));
    this.skel = new THREE.Skeleton(bones, inv);
    this.L = [0, 1].map(i => { const v = k => vec(md.m[k + i]).normalize(), x = new V3(-1, 0, i ? -.12 : .12).normalize();
      const o = { ua: dir('SH' + i, 'EL' + i), fa: dir('EL' + i, 'WR' + i), th: dir('HIP' + i, 'KN' + i), sn: dir('KN' + i, 'FT' + i), elA: v('el'), knA: x, hd: v('hd'), tb: v('hs').multiplyScalar(-1), pn: v('hn') };
      o.psi = axAng(o.fa, o.tb, new V3().crossVectors(o.elA, o.fa)); return o; });
    this.nk0 = dir('CHE', 'HEAD'); this.tw = [null, null, null, null];
    // ---- 피부: 몸·손·머리가 정점을 함께 쓴다(면만 나눔). 머리는 1인칭 때 숨기려고 따로 둔 층에 넣는다
    const P = new Float32Array(H['p' + sfx].length); for (let i = 0; i < P.length; i++) P[i] = H['p' + sfx][i] * QZ;
    const N = weldNormals(P, H.ta), A = { position: new THREE.BufferAttribute(pick3(P, H.ref), 3), normal: new THREE.BufferAttribute(pick3(N, H.ref), 3), skinIndex: new THREE.BufferAttribute(pick4(H.wi, H.ref, Uint8Array), 4), skinWeight: new THREE.BufferAttribute(pick4(H.ww, H.ref, Uint8Array), 4, true), uv: new THREE.BufferAttribute(new Uint16Array(H.uv), 2, true) };
    this.P = P; this.colA = A.color = new THREE.BufferAttribute(new Float32Array(H.ref.length * 3).fill(1), 3);
    const tex = new THREE.Texture(); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; const im = new Image(); im.onload = () => { tex.image = im; tex.needsUpdate = true; }; im.src = 'data:image/jpeg;base64,' + HUMAN.tex[sfx];
    const skin = this.skin = new THREE.MeshStandardMaterial({ map: tex, roughness: .56, metalness: 0, vertexColors: true, skinning: true });
    // 머리카락·눈썹·수염(어두운 텍셀)은 무광으로: 피부와 같은 윤기면 머리가 플라스틱 모자처럼 번들거렸다
    skin.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(1., roughnessFactor, smoothstep(.02, .16, dot(texture2D(map, vUv).rgb, vec3(.5))));'); };
    const mk = (attr, index, mat, head) => { const G = new THREE.BufferGeometry(); for (const k in attr) G.setAttribute(k, attr[k]); G.setIndex(new THREE.BufferAttribute(index, 1)); const m = new THREE.SkinnedMesh(G, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (head) m.layers.set(1 + idx); this.g.add(m); m.bind(this.skel, new THREE.Matrix4()); return m; };
    this.body = mk(A, H.tb, skin); this.hands = mk(A, H.th, skin); this.head = mk(A, H.tf, skin, 1); this.gl = [[], []];
    // ---- 머리카락: 두피를 조금씩 띄운 껍질을 겹치고, 껍질마다 털 끝이 닿지 않는 점은 버린다. 뿌리는 어둡고 끝은 밝다
    { const hs = H.hs, n = hs.length, Ly = idx % 2 ? 6 : 3, len = idx % 2 ? .013 : .0045, hp = new Float32Array(n * Ly * 3), hn = new Float32Array(n * Ly * 3), hu = new Float32Array(n * Ly * 2), hl = new Float32Array(n * Ly * 2), si = new Uint8Array(n * Ly * 4), sw = new Uint8Array(n * Ly * 4), ix = new Uint16Array(H.ti.length * Ly), hh = H['h' + sfx];
      for (let l = 0; l < Ly; l++) { const t = (l + 1) / Ly; for (let v = 0; v < n; v++) { const u = hs[v], k = H.ref[u], o = l * n + v, w = hh[v] / 255; for (let c = 0; c < 3; c++) { hn[o * 3 + c] = N[k * 3 + c]; hp[o * 3 + c] = P[k * 3 + c] + (N[k * 3 + c] + (c === 2 ? .35 : c === 1 ? -.1 : 0) * t) * len * t * (.35 + .65 * w); } hu[o * 2] = H.uv[u * 2] / 65535; hu[o * 2 + 1] = H.uv[u * 2 + 1] / 65535; hl[o * 2] = t; hl[o * 2 + 1] = w; for (let c = 0; c < 4; c++) { si[o * 4 + c] = H.wi[k * 4 + c]; sw[o * 4 + c] = H.ww[k * 4 + c]; } } for (let q = 0; q < H.ti.length; q++) ix[l * H.ti.length + q] = H.ti[q] + l * n; }
      const hm = new THREE.MeshStandardMaterial({ color: lin(idx % 2 ? 0x5a3d28 : 0x1b1614), map: hairTex(), roughness: .78, skinning: true });
      hm.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 lay;varying vec2 vLay;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vLay = lay;'); sh.fragmentShader = 'varying vec2 vLay;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'float sd = texture2D(map, vec2(vUv.x * 5.5, vUv.y * 4.)).g; if (sd * vLay.y < .09 + vLay.x * .78) discard; diffuseColor.rgb *= (.38 + .7 * vLay.x) * (.25 + 1.25 * sd * sd);'); };
      this.hair = mk({ position: new THREE.BufferAttribute(hp, 3), normal: new THREE.BufferAttribute(hn, 3), uv: new THREE.BufferAttribute(hu, 2), lay: new THREE.BufferAttribute(hl, 2), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true) }, ix, hm, 1); this.hair.castShadow = false; }
    // ---- 반바지
    const Ps = new Float32Array(H['s' + sfx].length); for (let i = 0; i < Ps.length; i++) Ps[i] = H['s' + sfx][i] * QZ;
    const ws = new Uint16Array(H.ts.length); for (let i = 0; i < ws.length; i++) ws[i] = H.sref[H.ts[i]];
    const uvS = new Float32Array(H.suv.length); for (let i = 0; i < uvS.length; i++) uvS[i] = H.suv[i] / 30000;
    this.team = new THREE.MeshStandardMaterial({ map: shortsTex(col), roughness: .62, side: THREE.DoubleSide, skinning: true });
    this.shorts = mk({ position: new THREE.BufferAttribute(pick3(Ps, H.sref), 3), normal: new THREE.BufferAttribute(pick3(weldNormals(Ps, ws), H.sref), 3), skinIndex: new THREE.BufferAttribute(pick4(H.si, H.sref, Uint8Array), 4), skinWeight: new THREE.BufferAttribute(pick4(H.sw, H.sref, Uint8Array), 4, true), uv: new THREE.BufferAttribute(uvS, 2) }, H.ts, this.team);
    // ---- 글러브: 손 뼈에 그대로 붙는다. 국소 축(주먹 앞, 손바닥, 엄지)을 바인드 자세의 손 방향으로 옮긴다
    for (const kb of [0, 1]) { const g = kb ? 'gb' : 'gm', leather = kb ? lin(col) : lin(0x17181a), strap = kb ? lin(0xe9e6df) : lin(col), gm = new THREE.MeshStandardMaterial({ roughness: kb ? .34 : .5, vertexColors: true });
    for (let i = 0; i < 2; i++) {
      const l = this.L[i], d = l.hd, p = _bu.copy(l.pn).addScaledVector(d, -l.pn.dot(d)).normalize().clone(), t = new V3().crossVectors(d, p); if (t.dot(l.tb) < 0) t.multiplyScalar(-1);
      const flip = _bv.crossVectors(d, p).dot(t) < 0, q = H[g + 'p'], nn = H[g + 'n'], ii = H[g + 'i'], z = H[g + 'z'], n = z.length, gp = new Float32Array(n * 3), gn = new Float32Array(n * 3), gc = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { const a = q[k * 3] * QZ, b = q[k * 3 + 1] * QZ, c = q[k * 3 + 2] * QZ, x = nn[k * 3] / 127, y = nn[k * 3 + 1] / 127, w = nn[k * 3 + 2] / 127, cc = z[k] ? strap : leather;
        gp[k * 3] = d.x * a + p.x * b + t.x * c; gp[k * 3 + 1] = d.y * a + p.y * b + t.y * c; gp[k * 3 + 2] = d.z * a + p.z * b + t.z * c; gn[k * 3] = d.x * x + p.x * y + t.x * w; gn[k * 3 + 1] = d.y * x + p.y * y + t.y * w; gn[k * 3 + 2] = d.z * x + p.z * y + t.z * w; gc[k * 3] = cc.r; gc[k * 3 + 1] = cc.g; gc[k * 3 + 2] = cc.b; }
      const ix = new Uint16Array(ii); if (flip) for (let k = 0; k < ix.length; k += 3) { const s = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = s; }
      const G = new THREE.BufferGeometry(); G.userData.z = z; G.setAttribute('position', new THREE.BufferAttribute(gp, 3)); G.setAttribute('normal', new THREE.BufferAttribute(gn, 3)); G.setAttribute('color', new THREE.BufferAttribute(gc, 3)); G.setIndex(new THREE.BufferAttribute(ix, 1));
      const m = new THREE.Mesh(G, gm); m.castShadow = m.receiveShadow = true; this.b['hand' + i].add(m); this.gl[kb].push(m);
    } }
    for (let i = 0; i < 2; i++) { // 눈알
      const eg = new THREE.SphereGeometry(md.m.eyeRad, 18, 16); eg.rotateX(PI / 2); const em = new THREE.Mesh(eg, new THREE.MeshStandardMaterial({ map: eyeTex(idx), roughness: .12 })); em.position.set(md.m.eyeC[0] * (i ? -1 : 1), md.m.eyeC[1], md.m.eyeC[2]).sub(BJ.HEAD); em.layers.set(1 + idx); this.b.head.add(em);
    }
    // ---- 멍: 정점마다 부위 무게를 미리 구해 두고 다칠 때만 색을 다시 칠한다
    const nv = P.length / 3, B = H.B, R = this.reg = new Float32Array(nv * 9), hc = BJ.HEAD, ec = md.m.eyeC;
    const grp = {}; const put = (n, k) => grp[B[n]] = k; for (const n of ['abd', 'chest']) put(n, 0); for (let i = 0; i < 2; i++) { for (const n of ['hip', 'thT', 'th', 'shin']) put(n + i, 1 + i); for (const n of ['sh', 'uaT', 'ua', 'fa', 'faT']) put(n + i, 3 + i); put('kn' + i, 5 + i); put('el' + i, 7 + i); }
    this.fm = new Float32Array(nv);
    for (let v = 0; v < nv; v++) { const x = P[v * 3], y = P[v * 3 + 1], zz = P[v * 3 + 2], blot = .55 + .45 * Math.sin(x * 47 + 1.3 * Math.sin(y * 31)) * Math.sin(y * 39 + 1.7 * Math.sin(zz * 43)); let hw = 0;
      for (let j = 0; j < 4; j++) { const w = H.ww[v * 4 + j] / 255, k = grp[H.wi[v * 4 + j]]; if (H.wi[v * 4 + j] === B.head) hw = w; if (k == null) continue; if (k >= 5) { R[v * 9 + k] += w; R[v * 9 + k - (k > 6 ? 4 : 4)] += w * blot; } else R[v * 9 + k] += w * blot; }
      if (hw > .5 && zz > hc.z + .02) { const f = (cx, cy, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r)), s = idx ? 1 : -1; this.fm[v] = clamp(.95 * f(s * (ec[0] + .012), ec[1] - .012, .026) + .6 * f(-s * ec[0], ec[1] - .03, .024) + .45 * f(0, ec[1] - .042, .016) + .5 * f(-s * .03, ec[1] - .085, .02) + .12, 0, 1); } }
    this.bruiseC = [.62, .36, .47]; this.swellC = [1, .42, .36]; this.hurtC = [.86, .34, .32]; this._inj = ''; this._hd = 0; this.br = [0, 0, 0, 0, 0, 0, 0, 0, 0]; this.setMode(0);
  }
  // 겉모습: 트렁크·글러브 색, 피부에 곱하는 색, 머리 색(null이면 민머리, 없으면 원래 색), 몸통·다리 굵기. 뼈 길이는 판정과 맞물려 있어 그대로 두고 굵기만 바꾼다
  setLook(L) {
    const lin = h => new THREE.Color(h).convertSRGBToLinear(), k = JSON.stringify(L); if (k === this._lk) return; const first = this._lk == null && Object.keys(L).length === 1; this._lk = k; if (first) return;
    this.team.map.dispose(); this.team.map = shortsTex(L.col); this.team.needsUpdate = true;
    for (const kb of [0, 1]) { const a = kb ? lin(L.col) : lin(0x17181a), s = kb ? lin(L.col === 0xe9e6df ? 0x2a2c31 : 0xe9e6df) : lin(L.col); for (const m of this.gl[kb]) { const z = m.geometry.userData.z, c = m.geometry.attributes.color; for (let i = 0; i < z.length; i++) { const q = z[i] ? s : a; c.setXYZ(i, q.r, q.g, q.b); } c.needsUpdate = true; } }
    this.skin.color.copy(L.skin ? lin(L.skin) : lin(0xffffff)); const hm = this.hair.material; if (!this.hc0) this.hc0 = hm.color.clone();
    this.hair.visible = !(L.skin || L.bd) || L.hair != null; hm.color.copy(L.hair != null ? lin(L.hair) : this.hc0);
    const [t, l] = L.bd || [1, 1], b = this.b; for (const n of ['abd', 'chest', 'pelv']) b[n].scale.set(t, 1, t); for (const i of [0, 1]) for (const n of ['hip', 'thT', 'th', 'kn', 'shin']) b[n + i].scale.set(l, 1, l);
  }
  // 킥복싱은 권투 글러브(안의 손은 그리지 않는다), MMA는 손가락이 나온 오픈 핑거 글러브
  setMode(kb) { this.hands.visible = !kb; this.gl[0].forEach(m => m.visible = !kb); this.gl[1].forEach(m => m.visible = !!kb); }
  paint() {
    const n = this.P.length / 3, c = this._pc || (this._pc = new Float32Array(n * 3)), b = this.br, R = this.reg, bc = this.bruiseC, sc = this.swellC, hc = this.hurtC;
    for (let v = 0; v < n; v++) { let w = 0, s = 0; for (let k = 0; k < 5; k++) w += R[v * 9 + k] * b[k]; for (let k = 5; k < 9; k++) s += R[v * 9 + k] * b[k]; const h = this.fm[v] * this._hd;
      for (let k = 0; k < 3; k++) c[v * 3 + k] = (1 - w + w * bc[k]) * (1 - s + s * sc[k]) * (1 - h + h * hc[k]); }
    const A = this.colA.array, ref = HM.ref; for (let i = 0; i < ref.length; i++) { const k = ref[i] * 3; A[i * 3] = c[k]; A[i * 3 + 1] = c[k + 1]; A[i * 3 + 2] = c[k + 2]; } this.colA.needsUpdate = true;
  }
  setInjury(inj) {
    const k = inj.br.map(v => v / 4 | 0).join() + '|' + inj.jt.map(v => v / 4 | 0).join(); if (k === this._inj) return; this._inj = k; const jt = inj.jt;
    for (let i = 0; i < 5; i++) this.br[i] = clamp(inj.br[i] / 100, 0, 1) * .95;
    for (let i = 0; i < 2; i++) { this.br[5 + i] = clamp((jt[i] - 20) / 80, 0, 1); this.br[7 + i] = clamp((Math.max(jt[2 + i], jt[4 + i]) - 20) / 80, 0, 1); }
    this.paint();
  }
  setDamage(head) { const h = Math.round(clamp((100 - head) / 100, 0, 1) * 25) / 25; if (h === this._hd) return; this._hd = h; this.paint(); }
  // hu: 머리 위쪽 방향(선수가 넘긴다). 관절은 머리 가운데·코 두 점뿐이라 옆 기울기가 없어, 없으면 가슴 옆축에 맞춰 세운다
  update(Jt, hu) {
    const b = this.b, up = _bz.subVectors(Jt[J.CHE], Jt[J.PEL]), S = (n, p, q) => { const o = b[n]; o.position.copy(p); if (q) o.quaternion.copy(q); };
    frameXY(_a.subVectors(Jt[J.HIPL], Jt[J.HIPR]), up, b.pelv.quaternion); frameXY(_a.subVectors(Jt[J.SHL], Jt[J.SHR]), up, b.chest.quaternion);
    const qP = b.pelv.quaternion, qC = b.chest.quaternion; _bc.set(1, 0, 0).applyQuaternion(qC); _a.subVectors(Jt[J.NOSE], Jt[J.HEAD]); if (hu) _bc.crossVectors(hu, _a); frameZX(_a, _bc, b.head.quaternion);
    S('pelv', Jt[J.PEL]); S('chest', Jt[J.CHE]); S('head', Jt[J.HEAD]);
    b.abd.position.lerpVectors(Jt[J.PEL], Jt[J.CHE], .45); b.abd.quaternion.copy(qP).slerp(qC, .5);
    _bq2.copy(qC).slerp(b.head.quaternion, .5); S('neck', Jt[J.CHE]); swingQ(_bq2, this.nk0, _bd.subVectors(Jt[J.HEAD], Jt[J.CHE]).normalize(), b.neck.quaternion);
    // 비틀림 각은 앞 프레임 값에서 이어 간다. 팔꿈치·무릎이 거의 펴지면 접히는 면을 알 수 없어 그대로 둔다
    // 각은 ±π 안에서만 다룬다: 이어 붙여 쌓으면 한 바퀴를 넘어 절반만 도는 뼈가 180° 어긋나고 허벅지가 사탕 껍질처럼 꼬였다
    const tws = (k, t, w, m) => { t = clamp(t, -m, m); if (this.tw[k] == null) return this.tw[k] = t; return this.tw[k] += clamp((t - this.tw[k]) * w, -.7, .7); };
    for (let i = 0; i < 2; i++) {
      const l = this.L[i], sh = Jt[SH_IDX[i]], el = Jt[EL_IDX[i]], ha = Jt[HA_IDX[i]], du = _a.subVectors(el, sh).normalize(), df = _b.subVectors(ha, el).normalize();
      const Qs = _hq1; swingQ(qC, l.ua, du, Qs); const cx = _bc.crossVectors(du, df), sn = cx.length(), w = sstep(clamp((sn - .06) / .3, 0, 1)), a0 = _bd.copy(l.elA).applyQuaternion(Qs), ph = tws(i, w > 0 ? axAng(du, a0, cx) : 0, this.tw[i] == null ? 1 : w, 2.4);
      twistQ(Qs, du, ph * .5, b['uaT' + i].quaternion); twistQ(Qs, du, ph, b['ua' + i].quaternion); const qU = b['ua' + i].quaternion;
      b['sh' + i].quaternion.copy(qC).slerp(b['uaT' + i].quaternion, .5); S('sh' + i, sh); S('uaT' + i, sh); S('ua' + i, sh);
      const qF = b['fa' + i].quaternion; swingQ(qU, l.fa, df, qF); b['el' + i].quaternion.copy(qU).slerp(qF, .5); S('el' + i, el); S('fa' + i, el); S('faT' + i, el);
      // 주먹: 팔을 굽히면 엄지가 위(위팔 쪽), 곧게 뻗으면 손등이 위로 돌아간다
      const th = Math.acos(clamp(du.dot(df), -1, 1)), psi = l.psi + (i ? -1 : 1) * (.25 + 1.05 * (1 - sstep((th - .45) / 1.1)));
      twistQ(qF, df, psi * .5, b['faT' + i].quaternion); twistQ(qF, df, psi, _hq2); const wr = _bd.subVectors(this.BJ['WR' + i], this.BJ['EL' + i]).applyQuaternion(qF).add(el); swingQ(_hq2, l.hd, df, b['hand' + i].quaternion); b['hand' + i].position.copy(wr);
      // 다리
      const hp = Jt[HIP_IDX[i]], kn = Jt[KN_IDX[i]], ft = Jt[FT_IDX[i]], toe = Jt[TOE_IDX[i]], dt = _a.subVectors(kn, hp).normalize(), ds = _b.subVectors(ft, kn).normalize();
      swingQ(qP, l.th, dt, Qs); const ff = _hv1.subVectors(toe, ft).normalize(), kx = _bc.crossVectors(ds, dt), kl = kx.length(), kw = sstep(clamp((kl - .08) / .3, 0, 1)), alt = _hv2.crossVectors(ff, _hv3.copy(dt).negate()).normalize();
      kx.multiplyScalar(kw / (kl || 1)).addScaledVector(alt, 1 - kw); const kp = tws(2 + i, axAng(dt, _bd.copy(l.knA).applyQuaternion(Qs), kx), .6, 1.9);
      twistQ(Qs, dt, kp * .5, b['thT' + i].quaternion); twistQ(Qs, dt, kp, b['th' + i].quaternion); const qT = b['th' + i].quaternion; b['hip' + i].quaternion.copy(qP).slerp(b['thT' + i].quaternion, .5); S('hip' + i, hp); S('thT' + i, hp); S('th' + i, hp);
      const qS = b['shin' + i].quaternion; swingQ(qT, l.sn, ds, qS); b['kn' + i].quaternion.copy(qT).slerp(qS, .5); S('kn' + i, kn); S('shin' + i, kn);
      // 발: 바닥 가까이에서는 발바닥이 바닥을 향하고, 공중에서는 정강이를 따른다. 뒤꿈치가 들리면 발가락은 바닥에 남아 꺾인다
      const gw = 1 - sstep((ft.y - .12) / .14), qO = b['foot' + i].quaternion; swingQ(qS, DFOOT, ff, qO);
      if (gw > 0 && Math.abs(ff.y) < .97) { const x = _hv2.crossVectors(UPV, ff).normalize(), y = _hv3.crossVectors(ff, x); _m4.makeBasis(x, y, ff); _hq2.setFromRotationMatrix(_m4).multiply(FOOTI); qO.slerp(_hq2, gw); }
      S('foot' + i, ft); const bl = b['toe' + i]; bl.position.subVectors(this.BJ['BALL' + i], this.BJ['FT' + i]).applyQuaternion(qO).add(ft);
      const pt = Math.asin(clamp(-ff.y, -1, 1)) - .1526, fx = clamp(pt, 0, 1) * (1 - sstep((bl.position.y - .06) / .09)); bl.quaternion.copy(qO); if (fx > 0) bl.quaternion.multiply(_bq.setFromAxisAngle(XV, -fx));
    }
  }
  visible(v) { this.g.visible = v; }
}
const _hq1 = new QT(), _hq2 = new QT(), _hv1 = new V3(), _hv2 = new V3(), _hv3 = new V3();
const FOOTI = (() => { const x = new V3(1, 0, 0), y = new V3().crossVectors(DFOOT, x); return new QT().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, DFOOT)).invert(); })();
// 반바지 무늬: 허리 밴드, 옆선, 밑단
function shortsTex(col) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'), h = '#' + new THREE.Color(col).getHexString(); x.fillStyle = h; x.fillRect(0, 0, 1024, 256);
  for (const u of [256, 768]) { x.fillStyle = '#f2efe8'; x.fillRect(u - 34, 0, 68, 256); x.fillStyle = '#111316'; x.fillRect(u - 22, 0, 44, 256); }
  x.fillStyle = '#111316'; x.fillRect(0, 0, 1024, 44); x.fillStyle = '#f2efe8'; x.fillRect(0, 40, 1024, 5); x.fillRect(0, 240, 1024, 6);
  x.fillStyle = '#f2efe8'; x.font = '900 30px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CAGE', 512, 21);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
// 털 씨앗: 점마다 털 길이(0~1). 밉맵에서 뭉개져도 아래 껍질은 남아 멀리서는 매끈한 짧은 머리가 된다
let _hairT = null;
function hairTex() {
  if (_hairT) return _hairT; const n = 256, d = new Uint8Array(n * n * 4); let s = 7; for (let i = 0; i < n * n; i++) { s = (s * 16807) % 2147483647; const v = 60 + 195 * Math.pow(s / 2147483647, .7); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const t = _hairT = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function eyeTex(idx) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256), A = a => a / 180; // 위 끝 = 앞쪽 극
  const ir = idx % 2 ? ['#5b7380', '#2f4350'] : ['#4a2d18', '#24140a']; for (const [a, k] of [[0, '#050505'], [10, '#050505'], [12, ir[0]], [24, ir[0]], [28, ir[1]], [31, '#cfc7bf'], [50, '#d9d1c9'], [90, '#c79f95'], [180, '#a06a60']]) g.addColorStop(A(a), k);
  x.fillStyle = g; x.fillRect(0, 0, 8, 256); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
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
// 래그돌 팔이 몸통을 뚫지 않게 한다. 팔꿈치는 어깨 안쪽으로 조금만 넘어가고(가슴 앞쪽으로 나온 만큼 더 넘어갈 수 있다), 아래팔은 몸통 축에서 AOR m 밖으로 민다
const AOR = .17, AOK = .12, _aoX = new V3(), _aoY = new V3(), _aoZ = new V3(), _aoD = new V3(), _aoC = new V3();
function ragArm(P, sh, el, ha, sd, k) {
  const X = _aoX.subVectors(P[J.SHL], P[J.SHR]), Y = _aoY.subVectors(P[J.CHE], P[J.PEL]), H = Y.length(); if (H < .1 || X.lengthSq() < .01) return;
  Y.multiplyScalar(1 / H); X.addScaledVector(Y, -X.dot(Y)).normalize(); const Z = _aoZ.crossVectors(X, Y); X.multiplyScalar(sd);
  const e = _aoD.subVectors(P[el], P[sh]), x = e.dot(X) + .1 + .8 * Math.max(0, e.dot(Z)); if (x < 0) P[el].addScaledVector(X, -x * k);
  for (const [t, f] of [[0, 1], [.5, .5], [1, 1]]) {
    const q = _aoC.lerpVectors(P[el], P[ha], t), d = _aoD.subVectors(q, P[J.PEL]), y = clamp(d.dot(Y), .25 * H, .88 * H); d.addScaledVector(Y, -y);
    const l = d.length(), m = AOR - l; if (m <= 0) continue;
    d.addScaledVector(X, .06); if (d.y < 0) d.y *= clamp((q.y - .08) / .15, 0, 1); d.normalize(); // 바닥에 닿은 팔은 옆으로 빠진다
    if (t < 1) P[el].addScaledVector(d, m * k * f); if (t > 0) P[ha].addScaledVector(d, m * k * f);
  }
}
const RAG_VMAX = 6, RAG_AMAX = 240; // 프레임 사이 이동 변화 한계(m/s²): 60fps에서 한 프레임 0.067m
const RAG_LEGJ = [J.KNL, J.FTL, J.TOEL, J.KNR, J.FTR, J.TOER];
// 쓰러지는 몸은 빨리 내려가는데 힘 빠진 팔은 뒤처져, 가드하던 손이 머리 위로 떠올랐다(실제 물리에서 10번 중 9번 8cm 넘게).
//   가슴보다 5cm 넘게 높이 있는 손·팔꿈치는 아래로 더 당기고, 가슴보다 빨리 올라가는 속도를 줄인다. 값은 가속도(m/s²)
const LIMPA = [[J.ELL, .5], [J.ELR, .5], [J.HAL, 1], [J.HAR, 1]];
function limpArm(y, vy, cy, cvy) { const w = sstep(clamp((y - cy - .05) / .2, 0, 1)); return w * (50 + 15 * Math.max(0, vy - cvy)); }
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
    this.dp = this.v.map(v => v.clone().multiplyScalar(Math.max(dt, 1 / 120))); this.pdt = Math.max(dt, 1 / 120);
  }
  step(dt) {
    this.t += dt;
    // 감쇠(d1~d3)와 이동 변화 한도는 1/180초 단계에서 맞춘 값이다: 프레임 길이가 바뀌면(느린 화면, 프레임 밀림) 실제 시간에 맞춰 바꾼다.
    //   전에는 간격이 들쭉날쭉하면 지난 프레임의 이동량을 다른 길이의 프레임에 그대로 써서, KO된 몸이 눕지 못하고 계속 튀어 올랐다(머리 높이 최대 1.7m)
    const n = 3, h = dt / n, kq = clamp(h * 180, .02, 3), d1 = .996 ** kq, d2 = .82 ** kq, d3 = .7 ** kq, P = this.p, O = this.o, Vv = this.v, S0 = this.s0 || (this.s0 = P.map(v => v.clone()));
    for (let i = 0; i < NJ; i++) S0[i].copy(P[i]);
    for (let s = 0; s < n; s++) {
      for (const [i, q] of LIMPA) Vv[i].y -= q * limpArm(P[i].y, Vv[i].y, P[J.CHE].y, Vv[J.CHE].y) * h;
      for (let i = 0; i < NJ; i++) { Vv[i].y -= 9.8 * h; Vv[i].multiplyScalar(d1); O[i].copy(P[i]); P[i].addScaledVector(Vv[i], h); }
      for (let it = 0; it < 6; it++) {
        for (const [a, b, L, k] of this.c) this._link(a, b, L, k, 0);
        for (const [a, b, L] of RAG_MIN) { const lg = a === 10 || a === 14; this._link(a, b, L, lg ? .2 : 1, 1); } // 깔린 다리가 끝까지 접히면 지렛대처럼 엉덩이를 밀어 올려 무릎이 튀었다: 다리는 약하게 밀어 천천히 벌린다
        hipCone(P, J.HIPL, J.KNL, 1, .06); hipCone(P, J.HIPR, J.KNR, -1, .06); // 0.5면 한 프레임에 18번 거듭 당겨 다리를 휘둘렀다(보여 줄 다리는 refitLeg가 범위에 맞춘다)
        ragArm(P, J.SHL, J.ELL, J.HAL, 1, AOK); ragArm(P, J.SHR, J.ELR, J.HAR, -1, AOK);
        for (let i = 0; i < NJ; i++) {
          if (P[i].y < RAG_R[i]) P[i].y = RAG_R[i];
          arenaClamp(P[i], .15);
        }
      }
      for (let i = 0; i < NJ; i++) {
        Vv[i].subVectors(P[i], O[i]).multiplyScalar(1 / h);
        // 제약(특히 고관절 범위)이 관절을 크게 옮기면 그 보정이 그대로 속도가 되어 다리가 초속 30m로 휘둘린다. 넘어지는 사람 팔다리 속도 정도로 묶는다
        if (Vv[i].lengthSq() > RAG_VMAX * RAG_VMAX) Vv[i].setLength(RAG_VMAX);
        if (P[i].y <= RAG_R[i] + .003) { Vv[i].x *= d2; Vv[i].z *= d2; if (Vv[i].y < 0) Vv[i].y *= -.15; }
      }
      // 등으로 넘어지면 골반이 바닥에 멈춘 뒤에도 다리가 넘어가던 회전을 이어 가 수직으로 솟았다(0.8~1초). 힘이 빠진 다리는 그렇게 휘둘리지 않는다:
      // 골반이나 가슴이 바닥 가까이 있으면 무릎·발·발끝이 위로 올라가는 속도를 줄인다(부분 단계마다 0.7배: 발 최고 높이 0.79 → 0.13m)
      if (Math.min(P[J.PEL].y, P[J.CHE].y) < .3) for (const i of RAG_LEGJ) if (Vv[i].y > 0) Vv[i].y *= d3;
    }
    // 다리가 몸통 쪽으로 접혀 고관절 한계·바닥·뼈 길이가 서로 맞서면 한 프레임에 관절이 수십 cm 튄다.
    // 프레임당 이동을 넘어지는 팔다리 속도 정도로 묶고, 남은 보정은 다음 프레임들이 나눠 맡는다
    const mx = RAG_VMAX * 1.5 * dt;
    for (let i = 0; i < NJ; i++) { const d = _a.subVectors(P[i], S0[i]), l = d.length(); if (l > mx) P[i].copy(S0[i]).addScaledVector(d, mx / l); }
    // 이동 한계만 두면 멈춰 있던 무릎이 다음 프레임에 그 한계(0.15m)만큼 한 번에 움직였다. 프레임 사이 이동량의 변화(가속)도 묶어
    // 바닥에 걸린 다리가 풀릴 때 몇 프레임에 걸쳐 속도를 붙인다. 바닥 아래로는 내려가지 않게 한다
    const DP = this.dp || (this.dp = P.map(() => new V3())), am = RAG_AMAX * dt * dt, dr = clamp(dt / (this.pdt || dt), .05, 20); this.pdt = dt;
    for (let i = 0; i < NJ; i++) {
      DP[i].multiplyScalar(dr); const d = _a.subVectors(P[i], S0[i]), e = _b.subVectors(d, DP[i]), l = e.length();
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
