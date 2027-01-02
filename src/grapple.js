'use strict';
// ---------- 그래플링: 클린치/그라운드 포지션, 전환 경쟁, 그라운드 타격, 서브미션 ----------
// 힘겨루기 밸런스: pr 거는 쪽 힘 배율, er 막는 쪽 힘 배율, hw 기본 우세도(스태미나·대미지·난이도로 바뀜)
// 전환은 서브미션보다 빨리 끝나도록 진행·탈출 속도를 1.7배로, 대신 거는 쪽 막대를 좁게(AI끼리 성공 약 57%, 3~5초)
const STR_K = { sub: { pr: 1, er: 1, hw: .43 }, tr: { pr: 1.7, er: 1.7, hw: .28 } };
// 서브미션 게이지: 거는 쪽 막대(폭 = 우세도)가 막는 쪽 막대(좁음)를 덮고 있는 동안 잠기고, 벗어나 있는 동안 풀린다.
// vA·vD 막대 속도(트랙 길이/초), slow 겹쳐 있을 때 막는 쪽 속도 배율, nD 거는 쪽이 비틀어 막는 쪽 막대가 저절로 흔들리는 세기, wD 막는 쪽 막대 폭, rA·rD 초당 진행량
const GA = { vA: .65, vD: .75, slow: .8, nD: .5, wD: .11, rA: .6, rD: .4, rdy: 1.2, ramp: .6 }; // rdy: 게이지가 뜬 뒤 준비 시간(막대만 움직이고 진행은 멈춤), ramp: 그 뒤 진행·흔들림이 서서히 붙는 시간
// 포지션 전환도 같은 게이지로 겨룬다. TR_X0: 거는 쪽이 먼저 자세를 잡고 시작하는 만큼
const TR_X0 = .1;
// 서브미션 난이도(사람이 거는 쪽에만 적용): hw 우세도 보너스, pr 진행 배율, stuff CPU가 진입을 차단할 확률 배율. thw/tpr은 전환 힘겨루기
const SUBD = { easy: { hw: .05, pr: 1.1, stuff: .5, lock: 1.3, thw: .04, tpr: 1.06 }, normal: { hw: 0, pr: 1, stuff: .85, lock: 1, thw: .01, tpr: 1.01 }, hard: { hw: -.04, pr: .92, stuff: 1.1, lock: .85, thw: -.02, tpr: .97 } };
const _g1 = new V3(), _g2 = new V3(), _g3 = new V3(), _g4 = new V3(), _gq = new QT(), _gq2 = new QT();
const _gPT = new Pose(), _gPB = new Pose(), _gJT = Array.from({ length: NJ }, () => new V3()), _gJB = Array.from({ length: NJ }, () => new V3());
const QX = a => qAx(XV, a, new QT()), QY = a => qAx(UPV, a, new QT());

// 포지션별 포즈. 앵커 프레임: 하위(bot)는 머리가 -z 쪽으로 눕는다. 인덱스 0 = 그 파이터의 왼쪽
function buildPos(pos, T, B, A, tp, bp, tjO, bjO) {
  const P = (x, y, z, o) => fl(A.x, A.z, A.yaw, x, y, z, o);
  const D = (x, y, z, o) => flDir(A.yaw, x, y, z, o);
  const tj = tjO || T.J, bj = bjO || B.J;
  const supine = (o, roll) => o.copy(qYaw(A.yaw)).multiply(QX(-PI / 2)).multiply(QY(roll || 0));
  const kneel = (o, yawOff, tilt) => o.copy(qYaw(A.yaw + yawOff)).multiply(QX(tilt));
  const at = (o, v, x, y, z) => o.copy(v).add(D(x, y, z, _g3));
  switch (pos) {
    case 'GUARD':
      // 아래 선수는 등을 바닥에 붙이고 고개만 들어, 가슴을 누르는 위 선수의 손목(같은 쪽)을 잡는다. 전에는 허리를 세운 위 선수의 머리(1.1m)를
      // 두 손으로 잡느라 윗몸일으키기 하듯 가슴 0.32m·머리 0.5m로 떠 있었다(위 선수 손은 그 가슴을 누르는데)
      P(0, .14, 0, bp.pel); supine(bp.pq, 0); qEul(.2, 0, 0, bp.sp); qEul(.4, 0, 0, bp.nk);
      bp.h[0].lerpVectors(tj[J.HAR], tj[J.ELR], .25); bp.h[1].lerpVectors(tj[J.HAL], tj[J.ELL], .25);
      D(1, -.3, 0, bp.ep[0]); D(-1, -.3, 0, bp.ep[1]);
      P(-.03, .49, .7, bp.f[0]); P(.03, .51, .68, bp.f[1]); D(1, .46, .19, bp.kp[0]); D(-1, .46, .19, bp.kp[1]);
      D(0, .2, 1, bp.td[0]); D(0, .2, 1, bp.td[1]);
      P(0, .5, .41, tp.pel); kneel(tp.pq, PI, .2); qEul(.35, 0, 0, tp.sp); qEul(-.25, 0, 0, tp.nk);
      tp.h[0].lerpVectors(bj[J.SHR], bj[J.ELR], .5).y += .05; tp.h[1].lerpVectors(bj[J.SHL], bj[J.ELL], .5).y += .05;
      D(-1, -.5, .3, tp.ep[0]); D(1, -.5, .3, tp.ep[1]);
      P(-.17, .07, .98, tp.f[0]); P(.17, .07, .98, tp.f[1]); D(0, -1, -.7, tp.kp[0]); D(0, -1, -.7, tp.kp[1]);
      D(0, -.6, 1, tp.td[0]); D(0, -.6, 1, tp.td[1]);
      break;
    case 'HALF':
      P(.02, .14, 0, bp.pel); supine(bp.pq, -.35); qEul(.25, 0, 0, bp.sp); qEul(.3, 0, 0, bp.nk);
      at(bp.h[0], tj[J.CHE], 0, .02, .14); at(bp.h[1], tj[J.HEAD], 0, -.12, 0);
      D(1, -.2, 0, bp.ep[0]); D(-1, -.2, 0, bp.ep[1]);
      at(bp.f[0], tj[J.KNR], -.02, .12, .1); at(bp.f[1], tj[J.KNR], .1, .05, .2); D(1, .5, 0, bp.kp[0]); D(-1.09, .35, .24, bp.kp[1]);
      D(0, .2, 1, bp.td[0]); D(0, .2, 1, bp.td[1]);
      P(-.1, .42, .34, tp.pel); kneel(tp.pq, PI, .55); qEul(.6, 0, 0, tp.sp); qEul(-.4, .3, 0, tp.nk);
      at(tp.h[0], bj[J.HEAD], 0, -.07, -.06); P(.36, .06, -.2, tp.h[1]);
      D(-1, -.3, 0, tp.ep[0]); D(1, -.3, 0, tp.ep[1]);
      P(-.3, .07, .95, tp.f[0]); P(.12, .07, .78, tp.f[1]); D(0, -1, -.6, tp.kp[0]); D(0, -1, -.6, tp.kp[1]);
      D(0, -.6, 1, tp.td[0]); D(0, -.6, 1, tp.td[1]);
      break;
    case 'SIDE':
      P(0, .13, 0, bp.pel); supine(bp.pq, .3); qEul(.15, 0, 0, bp.sp); qEul(.2, -.4, 0, bp.nk);
      at(bp.h[0], tj[J.PEL], 0, .12, 0); at(bp.h[1], tj[J.HEAD], 0, -.08, 0);
      D(1, -.2, 0, bp.ep[0]); D(-1, -.2, 0, bp.ep[1]);
      P(.2, .07, .5, bp.f[0]); P(-.05, .07, .55, bp.f[1]); D(.4, 1, .3, bp.kp[0]); D(-.4, 1, .3, bp.kp[1]);
      D(0, .3, 1, bp.td[0]); D(0, .3, 1, bp.td[1]);
      P(-.48, .42, .1, tp.pel); kneel(tp.pq, PI / 2, .45); qEul(.85, 0, 0, tp.sp); qEul(-.5, 0, 0, tp.nk);
      at(tp.h[0], bj[J.HEAD], -.02, -.07, -.02); at(tp.h[1], bj[J.PEL], .2, .02, 0);
      D(0, -.3, -1, tp.ep[0]); D(0, -.3, 1, tp.ep[1]);
      P(-.95, .07, -.25, tp.f[0]); P(-1.0, .07, .35, tp.f[1]); D(.8, -1, 0, tp.kp[0]); D(.8, -1, 0, tp.kp[1]);
      D(-1, -.6, 0, tp.td[0]); D(-1, -.6, 0, tp.td[1]);
      break;
    case 'MOUNT':
      P(0, .12, 0, bp.pel); supine(bp.pq, 0); qEul(.05, 0, 0, bp.sp); qEul(.35, 0, 0, bp.nk);
      at(bp.h[0], tj[J.HIPR], 0, .05, 0); at(bp.h[1], tj[J.HIPL], 0, .05, 0);
      D(1, -.3, 0, bp.ep[0]); D(-1, -.3, 0, bp.ep[1]);
      P(.18, .07, .55, bp.f[0]); P(-.18, .07, .55, bp.f[1]); D(.3, 1, .2, bp.kp[0]); D(-.3, 1, .2, bp.kp[1]);
      D(0, .3, 1, bp.td[0]); D(0, .3, 1, bp.td[1]);
      P(0, .41, -.18, tp.pel); /* .36이면 두 몸통이 7cm 겹쳤다 */ kneel(tp.pq, PI, .1); qEul(.2, 0, 0, tp.sp); qEul(-.3, 0, 0, tp.nk);
      at(tp.h[0], bj[J.CHE], -.12, .14, .05); at(tp.h[1], bj[J.CHE], .12, .14, .05);
      D(-1, -.6, 0, tp.ep[0]); D(1, -.6, 0, tp.ep[1]);
      P(-.3, .07, .2, tp.f[0]); P(.3, .07, .2, tp.f[1]); D(-1, -.8, -.4, tp.kp[0]); D(1, -.8, -.4, tp.kp[1]);
      D(0, -.6, 1, tp.td[0]); D(0, -.6, 1, tp.td[1]);
      break;
    case 'BACK':
      P(0, .15, -.25, tp.pel); tp.pq.copy(qYaw(A.yaw)).multiply(QX(-.45)); qEul(.35, 0, 0, tp.sp); qEul(.15, 0, 0, tp.nk);
      at(tp.h[0], bj[J.CHE], -.06, -.05, .12); at(tp.h[1], bj[J.CHE], .06, .02, .12);
      D(1, -.2, -.3, tp.ep[0]); D(-1, -.2, -.3, tp.ep[1]);
      // 훅: 무릎을 상대 골반 바깥에 붙이고, 정강이가 허벅지 위를 넘어 발이 두 허벅지 안쪽에 걸린다(전에는 정강이가 뻗은 허벅지를 12cm 뚫고 지나갔다)
      at(tp.f[0], bj[J.HIPL], -.05, .27, .3); at(tp.f[1], bj[J.HIPR], .05, .27, .3); D(1, .45, 0, tp.kp[0]); D(-1, .45, 0, tp.kp[1]);
      // 백으로 넘어가는 동안(섞기 중)에는 아래 선수 무릎도 서 있던 자세에서 옮겨 가는 중이라, 그 무릎을 따라가는 발(훅)이 자기 엉덩이 0.24m 안까지 들어와
      // 다 접힌 다리의 무릎이 위아래로 뒤집혔다(클린치 백 테이크 무릎 25m/s). 섞기 후반까지는 자리 잡은 훅 위치(앵커 기준 고정점)에서 출발해 넘어간다
      { const ju = f => f.jb && !f.jb.fall ? clamp(f.jb.t / f.jb.dur, 0, 1) : 1, kb = sstep((Math.min(ju(T), ju(B)) - .5) / .5);
        if (kb < 1) { tp.f[0].lerpVectors(P(.13, .22, .46, _g4), tp.f[0], kb); tp.f[1].lerpVectors(P(-.13, .22, .46, _g4), tp.f[1], kb); } }
      D(0, 0, 1, tp.td[0]); D(0, 0, 1, tp.td[1]);
      P(0, .14, .12, bp.pel); bp.pq.copy(qYaw(A.yaw)).multiply(QX(-.25)); qEul(.15, 0, 0, bp.sp); qEul(.05, 0, 0, bp.nk);
      at(bp.h[0], tj[J.HAL], 0, .04, 0); at(bp.h[1], tj[J.HAR], 0, .04, 0);
      D(1, -.5, 0, bp.ep[0]); D(-1, -.5, 0, bp.ep[1]);
      P(.2, .07, .74, bp.f[0]); P(-.2, .07, .74, bp.f[1]); D(.49, .83, .03, bp.kp[0]); D(-.49, .83, .03, bp.kp[1]);
      D(0, .3, 1, bp.td[0]); D(0, .3, 1, bp.td[1]);
      break;
    case 'CLINCH':
      clinchPose(T, B, P(0, 0, -.38, _g1), A.yaw, tp, 'top');
      clinchPose(B, T, P(0, 0, .38, _g1), A.yaw + PI, bp, 'bot');
      break;
  }
}
// 그라운드·클린치 펀치와 엘보. 준비(어깨를 뒤로 돌려 손을 당김) → 치기(골반이 들어가고 상체가 덮으며 어깨가 돌아 나감) → 거두기.
// 전에는 손만 쥔 자리에서 목표로 곧장 뻗었다가 돌아왔고(가슴 회전 0°), 가드·사이드에서는 주먹이 얼굴 0.15m 앞에서 멈췄으며, 엘보도 주먹으로 쳤다(팔꿈치가 0.33~0.6m 떨어짐)
const _ga = Array.from({ length: 6 }, () => new V3()), _gb = new QT(), _gc = new QT();
function gsArm(gr, f, o, gs, st, ext) {
  const P = f.tp, i = gs.li, s = i ? -1 : 1, top = gr.role(f) === 'top', cl = gr.pos === 'CLINCH', bk = gr.pos === 'BACK', S = f.J[SH_IDX[i]];
  let el = gs.n === 'elbow';
  // 쉬는 손이 팔 길이(0.62m)보다 먼 곳을 짚고 있으면 어깨 옆까지 한 번에 당기느라 팔꿈치가 7cm 튀었다: 펀치는 멀수록 덜 당긴다(절반까지)
  if (gs.wk0 == null) gs.wk0 = el ? 1 : 1 - .5 * sstep((P.h[i].distanceTo(S) - .62) / .25);
  // 당기기를 0.08초 만에 끝내고 바로 되돌려 치면 손 목표가 한 프레임에 15cm씩 뒤로 갔다 와 손이 10cm 튀었다: 당기기를 절반까지 늘리고, 그사이에 치기가 서서히 시작되게 겹친다
  const u = clamp(gs.t / st, 0, 1), h0 = el ? .1 : .25, wd = gs.wk0 * sstep(u / .5) * (1 - sstep((u - .5) / .5)); // 당기기
  const hit = gs.t < st ? sstep((u - h0) / (1 - h0)) : ext; // 치기
  const tgt = _ga[0].copy(gs.d.zone === 'head' ? o.J[J.HEAD] : o.J[J.CHE]);
  // 백에서는 뒤통수가 아니라 옆으로 돌려 턱·관자놀이를 친다(뒤통수 타격은 반칙)
  if (bk) { _ga[1].subVectors(o.J[J.NOSE], o.J[J.HEAD]).normalize(); tgt.addScaledVector(_ga[1], .06).addScaledVector(leftV(f.yaw, _ga[2]), s * .1); }
  // 상체: 팔이 모자라는 만큼 숙이고 치는 어깨를 돌려 넣는다. 모자란 거리는 시작할 때 한 번만 잰다(숙인 결과를 다시 재면 흔들린다)
  if (gs.sf == null) { const D0 = S.distanceTo(tgt); gs.far = el && !top && D0 > .8; gs.sf = Math.max(0, D0 - (el && !gs.far ? DIM.up + .1 : .66)); }
  // 가드 아래에서 상대가 멀리 앉아 있으면 팔꿈치가 닿지 않는다: 반대 손으로 목덜미를 잡아 끌어내리며 친다
  if (gs.far) {
    const k = gs.t < st ? sstep(u / .6) : ext, q = o.tp;
    q.sp.multiply(_gq.setFromAxisAngle(XV, .8 * k)); q.pel.addScaledVector(fwdV(o.yaw, _ga[2]), .06 * k);
    _ga[2].subVectors(o.J[J.HEAD], o.J[J.NOSE]).normalize(); P.h[1 - i].lerp(_ga[1].copy(o.J[J.HEAD]).addScaledVector(_ga[2], .08).addScaledVector(UPV, -.06), k);
  }
  const ed = el && gr.pos !== 'MOUNT'; // 마운트 밖에서는 팔꿈치가 얼굴 10cm 앞 허공에서 멈췄다: 더 깊이 숙이고 골반을 더 넣는다
  if (el && top) tgt.y += ed ? .06 : .13; // 팔꿈치 끝이 머리 속이 아니라 이마·광대에 닿게
  const lean = Math.min(top || cl ? (ed ? 1.25 : el ? 1 : .75) : gs.far ? 1 : .75, (cl ? .04 : .15) + gs.sf * (ed ? 2.4 : 1.7)), Q = _gb.copy(P.pq).multiply(P.sp);
  const tl = _ga[1].subVectors(tgt, P.pel).applyQuaternion(_gc.copy(Q).conjugate()), hl = Math.hypot(tl.x, tl.z) || 1, ax = _ga[2].set(tl.z / hl, 0, -tl.x / hl);
  P.sp.multiply(_gq.setFromAxisAngle(ax, lean * (hit - .25 * wd)));
  P.sp.multiply(_gq.setFromAxisAngle(UPV, s * (cl ? (el ? .8 : .3) : .5) * (.7 * wd - hit) * (top || cl ? 1 : .7)));
  const pd = _ga[3].subVectors(tgt, P.pel).setY(0); if (pd.lengthSq() > 1e-4) P.pel.addScaledVector(pd.normalize(), (cl ? .03 : .055 + Math.min(ed ? .2 : .12, gs.sf * (ed ? .5 : .3))) * hit);
  P.pel.y += (top && !cl ? .03 * wd : 0) - (cl ? .01 : .035) * hit;
  // 손: 당길 때는 어깨 옆·뒤로
  const dir = _ga[3].subVectors(tgt, S), D = dir.length() || 1; dir.multiplyScalar(1 / D);
  const lat = _ga[4].subVectors(f.J[SH_IDX[i]], f.J[SH_IDX[1 - i]]).normalize(), H = _ga[5];
  H.copy(S).addScaledVector(dir, el ? .12 : .16).addScaledVector(lat, .12); if (top) H.y += .08;
  P.h[i].lerp(H, (el ? .75 : .65) * wd);
  if (el) {
    // 팔꿈치 끝이 목표에 닿도록: 어깨에서 목표 쪽으로 위팔 길이만큼이 팔꿈치, 아래팔은 접어 가슴 앞으로
    H.copy(S).addScaledVector(dir, DIM.up).addScaledVector(lat, -.2).addScaledVector(dir, -.1); if (top) H.y += .06;
    P.h[i].lerp(H, hit);
    // 거둘 때 손이 어깨 바로 앞(13cm)을 지나 팔이 다 접히면서 팔꿈치가 한 프레임에 7~8cm 튀었다: 가슴 안쪽으로 15cm까지 붙여 거둔다
    if (gs.t >= st && !cl) P.h[i].addScaledVector(lat, -.6 * hit * (1 - hit));
    P.ep[i].lerp(_ga[2].copy(dir).addScaledVector(lat, .25), Math.max(hit, .6 * wd)).normalize();
  } else {
    // 펀치는 바깥으로 살짝 휘어 들어간다(백은 크게 돌린다)
    P.h[i].lerp(tgt, hit).addScaledVector(lat, (bk ? .2 : .07) * 4 * hit * (1 - hit) * (gs.t < st ? 1 : .4));
    P.ep[i].lerp(_ga[2].copy(lat).multiplyScalar(.8).addScaledVector(UPV, bk ? 0 : -.3), .6 * Math.max(hit, wd)).normalize();
  }
}
// 기술별 몸·다리 자세. 손 위치는 buildPoses에서 따로 잡고, 여기서는 기술마다 달라 보이는 부분(다리로 감기, 눕기, 머리 끌어내리기)만 덧붙인다.
// k: 0~1 진입 정도. 좌표는 포지션 앵커 기준(아래 선수 머리가 -z).

// 전환 궤적(키: 이전 포지션.누가.다음 포지션, s = 위아래 바뀜). 관통 깊이가 가장 작아지는 값을 자동 탐색으로 찾았다(기준점 좌표, m):
// [위 선수 골반 x,y,z | 왼발 x,y,z,무릎 들기 | 오른발 x,y,z,무릎 들기 | 아래 선수 왼발 x,y,z,무릎 벌리기 | 오른발 x,y,z,무릎 벌리기]
const BMD = .50, BMY = .04, BMZ = -.22, BMB = 1.16, BMX = .68, BMR = .22, BMI = .12, BMO = .31, BMH = .14; // 백→마운트: 위 선수가 옆으로 돌아 나와 올라탄다(시간, 위·앞·옆 이동, 아래 선수 눕기·구르기, 시작·끝·눕기 시점). ARC와 함께 자동 탐색한 값.
// 반대쪽으로 0.9m 비키면 상대 몸을 뚫고 지나갔다. 탐색할 때는 끝난 뒤 자세도 봐야 한다(무릎이 안으로 뒤집힌 채 굳는 해가 있다)
const ARC_D = .6, ARC = {
  'GUARD.top.HALF': [0.02, 0.01, 0, 0.01, 0.02, -0.02, -0.02, 0.01, 0, -0.04, 0, 0.03, 0.02, 0.02, -0.02, -0.05, 0.01, -0.07, 0.01],
  'GUARD.top.SIDE': [-0.06, -0.04, -0.05, -0.01, -0.02, -0.01, 0.01, -0.04, 0, -0.06, -0.02, -0.01, -0.02, 0, 0, 0.12, 0.19, 0.09, 0.04],
  'HALF.top.SIDE': [-0.08, -0.04, -0.01, -0.02, -0.02, 0, 0.02, -0.06, -0.01, -0.01, 0, -0.02, 0.01, 0.01, 0.02, 0.18, 0.1, 0, 0.02],
  'HALF.top.MOUNT': [0.02, 0.15, -0.07, 0.01, -0.04, -0.01, 0.01, 0.02, -0.11, -0.02, -0.01, 0.11, 0.04, 0.26, 0.02, -0.02, -0.01, -0.04, 0],
  'GUARD.bot.MOUNTs': [0.22, -0.05, 0.08, 0.03, -0.05, 0.07, 0.09, 0.29, -0.02, -0.02, -0.18, 0.07, -0.07, -0.12, -0.04, -0.13, 0.08, 0.09, -0.04],
  'GUARD.bot.BACKs': [0.11, 0.01, 0.01, 0.22, -0.07, -0.15, -0.05, -0.06, 0.01, -0.07, -0.05, 0.05, -0.04, 0.14, 0.01, 0, 0.01, -0.01, 0],
  'HALF.bot.GUARD': [0.04, -0.05, -0.01, 0.03, 0.02, -0.02, 0.02, 0.05, 0, -0.01, 0, -0.01, -0.01, 0, 0.01, -0.27, 0.07, 0.02, -0.02],
  'HALF.bot.HALFs': [0.07, -0.05, 0.19, -0.03, 0.15, 0.22, 0.07, 0.24, 0.08, -0.1, -0.06, 0.13, 0.28, 0, -0.05, -0.08, 0.04, 0.06, -0.08],
  'SIDE.top.MOUNT': [0.09, 0.2, 0.03, 0.02, 0, 0, -0.01, 0.06, -0.15, 0, -0.02, -0.01, 0, -0.02, 0.02, -0.01, -0.03, 0, -0.03],
  'SIDE.top.BACK': [-0.1, 0.16, 0.06, -0.07, -0.08, -0.08, -0.06, -0.04, 0.18, 0.3, -0.08, 0.08, -0.06, 0, -0.04, -0.05, 0.14, 0, -0.07],
  'SIDE.top.HALF': [0.01, 0.02, 0.02, 0, -0.01, -0.01, 0.02, -0.01, -0.01, 0, 0, 0.02, 0.02, -0.03, 0, -0.08, 0.01, 0.02, -0.01],
  'SIDE.bot.HALF': [0.07, 0.05, -0.1, -0.01, 0, 0.1, -0.01, 0.01, -0.08, -0.04, 0, 0.03, 0.06, 0.02, -0.04, 0, -0.09, 0.04, 0.05],
  'CLINCH.top.BACK': [0.02, 0.03, -0.1, 0.08, 0.08, -0.22, 0.05, -0.11, 0.03, -0.13, -0.03, -0.02, 0.01, 0.01, -0.07, -0.03, -0.04, 0.1, 0.28],
  'SIDE.bot.GUARD': [0.14, -0.05, 0.01, 0.01, -0.03, 0.09, -0.01, -0.01, 0, 0.02, -0.01, 0.16, 0.01, 0.03, -0.01, -0.3, -0.05, -0.1, -0.04],
  'MOUNT.top.BACK': [0.16, 0.07, 0.08, 0.12, 0.1, 0.06, -0.12, 0.14, 0.25, 0.18, -0.06, -0.03, -0.03, 0.22, 0.02, 0.05, -0.07, 0.09, -0.03],
  'MOUNT.bot.HALF': [-0.04, 0.08, -0.06, -0.09, 0.03, 0.03, 0.07, 0.08, -0.11, 0.1, 0.06, 0.11, -0.3, 0.3, -0.08, -0.08, 0.06, 0.13, -0.21],
  'MOUNT.bot.GUARDs': [0.04, -0.05, -0.19, -0.08, 0.01, 0.13, -0.04, -0.3, 0.02, 0.03, 0.13, 0.05, -0.15, 0.02, 0.03, 0.02, -0.24, -0.15, 0.14],
  'BACK.top.MOUNT': [-0.05, 0.11, -0.11, 0.01, 0.21, -0.09, 0.07, -0.18, -0.09, -0.22, 0.07, 0.05, 0.04, 0.04, 0.02, -0.06, 0.01, -0.12, 0.13],
  'BACK.bot.GUARDs': [-0.06, -0.05, -0.2, 0.06, 0.02, 0.2, -0.17, 0.3, -0.24, 0.09, 0, 0.3, -0.14, 0.1, 0.24, -0.12, 0.09, 0.04, 0.29],
  'MOUNT.top.SIDE': [-0.05, -0.02, 0.01, 0, 0, 0, 0, -0.12, 0, -0.03, 0.01, 0.02, 0.01, 0, -0.01, 0, 0.01, 0, 0.03],
  'CLINCH.top.HALF': [-0.19, -0.03, -0.08, 0.05, 0.1, -0.24, 0.01, 0.12, -0.03, 0.19, 0, 0.05, 0.13, -0.23, 0.01, 0.12, -0.06, 0.14, -0.02],
  'CLINCH.top.GUARD': [-0.01, 0.01, 0.09, 0.11, -0.03, 0.27, 0.03, -0.1, -0.04, 0.16, 0, 0.18, 0.04, -0.19, 0.02, -0.18, 0.13, -0.11, 0.04],
};
// 힘겨루기 중(두 자세를 최대 45%까지 섞은 상태)에 더하는 같은 꼴의 보정
const ARCP = {
  'GUARD.top.HALF': [0.04, 0, -0.03, 0, 0, 0, 0, -0.01, 0.01, 0, 0, -0.01, 0, 0, 0.01, -0.12, 0.06, -0.1, 0.01],
  'GUARD.top.SIDE': [0.01, 0.03, -0.03, 0.01, 0.03, -0.01, -0.02, -0.04, 0, 0, 0, 0, 0.01, -0.01, 0, 0.09, -0.06, 0.1, -0.02],
  'HALF.top.MOUNT': [-0.01, 0.01, 0.01, 0.01, 0.02, -0.01, -0.01, -0.04, -0.01, 0.09, 0, 0, 0.01, 0, 0.01, 0.01, 0.06, 0.03, 0.01],
  'SIDE.top.MOUNT': [-0.04, -0.01, -0.01, 0, 0, -0.01, 0, -0.01, 0, -0.02, 0, 0, -0.02, -0.02, -0.01, 0.03, 0.02, 0, 0.02],
  'GUARD.bot.MOUNTs': [-0.03, 0.01, -0.03, 0.01, 0, 0, -0.02, 0.11, 0.04, 0.1, 0, -0.02, -0.01, 0, -0.01, 0.19, -0.1, 0.03, -0.02],
  'GUARD.bot.BACKs': [0.07, 0.11, 0.1, -0.13, 0.01, -0.01, 0, 0.01, -0.02, 0.03, 0.01, 0, -0.14, -0.16, -0.01, -0.01, 0.01, -0.02, 0],
  'HALF.bot.HALFs': [0.03, 0.03, -0.02, 0.03, -0.03, 0.03, 0.01, 0.06, 0.08, 0.05, 0, 0.03, 0.1, 0.09, 0.02, -0.11, -0.01, 0.04, 0.01],
  'SIDE.bot.GUARD': [-0.05, 0.01, -0.01, -0.01, 0.01, -0.01, 0.01, 0, 0, 0, 0.01, 0.01, -0.02, 0, 0.01, 0.16, -0.02, 0.03, 0.01],
  'HALF.bot.GUARD': [0, 0, -0.01, 0.01, 0.01, -0.01, 0, 0, 0, 0, 0, 0.01, 0, 0, 0.01, 0, -0.1, 0.03, -0.02],
  'MOUNT.top.BACK': [-0.03, 0.27, 0.18, 0.05, -0.12, -0.08, 0, 0.22, 0.14, 0.08, 0, -0.08, 0.01, 0.06, 0.01, -0.03, 0.15, -0.08, -0.03],
  'MOUNT.bot.HALF': [0.1, 0.1, 0.09, -0.04, 0, -0.15, -0.03, 0.06, 0.05, 0.02, 0.01, -0.03, -0.05, 0.02, 0.03, 0.09, -0.02, 0.06, -0.02],
  'HALF.top.SIDE': [0.03, 0.03, 0, -0.01, 0.02, 0, 0.01, 0.03, 0, -0.02, 0.01, 0.02, 0.06, 0.07, 0, -0.01, 0.08, 0.01, -0.01],
  'MOUNT.bot.GUARDs': [0.06, 0.01, 0.03, -0.01, -0.04, 0.04, -0.01, 0.19, 0.05, 0.03, 0, -0.02, 0.01, 0.03, 0.01, -0.02, 0.03, 0.02, 0.02],
  'BACK.top.MOUNT': [0.07, 0.04, -0.22, 0.03, 0.12, 0.05, -0.05, -0.18, 0.1, 0.05, -0.04, -0.01, -0.04, -0.02, 0, 0.05, -0.02, -0.01, 0],
  'BACK.bot.GUARDs': [-0.03, 0.02, -0.09, 0.03, 0.08, -0.25, 0.1, 0, 0, 0, -0.03, 0, 0, 0, 0.04, 0.03, 0.02, 0.02, 0],
  'SIDE.top.BACK': [-0.02, 0.01, 0.01, 0, 0.01, -0.03, 0, 0, 0, -0.01, -0.01, 0, 0, 0, 0, 0, 0.01, -0.01, 0],
  'SIDE.bot.HALF': [-0.02, -0.02, 0.03, -0.03, 0, 0, 0, -0.01, -0.01, -0.03, 0, 0, 0.03, 0, -0.01, 0.13, 0, 0, 0.03],
  'MOUNT.top.SIDE': [0.19, 0.15, -0.01, 0.01, -0.01, -0.01, 0.01, 0.17, -0.11, 0, 0.01, -0.01, 0.09, -0.06, -0.05, 0.08, -0.01, 0.11, -0.02],
  'SIDE.top.HALF': [-0.06, 0.03, 0.09, 0, 0, 0.03, 0.05, -0.11, -0.05, -0.18, 0.03, 0.06, 0.14, 0.08, -0.01, 0.18, 0.05, 0.3, -0.02],
};
// 서브미션 자세에 더하는 같은 꼴의 보정(키: 포지션.누가.기술). 손은 잡은 곳에 그대로 두고 골반·다리만 옮긴다
const SUBP = {
  'BACK.top.리어 네이키드 초크': [0, 0, 0, 0, 0, 0, -0.01, 0, 0, 0, -0.01, 0, 0.02, 0, -0.01, 0.01, 0, -0.01, 0],
  'BACK.top.바디 트라이앵글 암바': [0, 0, 0, -0.01, 0.02, -0.01, -0.01, -0.02, 0, 0, 0, 0.08, 0.03, 0.03, 0, 0, 0, -0.01, 0],
  'CLINCH.bot.길로틴 초크': [-0.04, 0, -0.07, 0.02, 0, 0.01, 0, 0, 0, 0.01, 0, 0.01, -0.01, 0.01, 0, 0, 0, 0, 0],
  'CLINCH.top.길로틴 초크': [-0.06, 0, -0.02, 0.02, 0.01, -0.01, 0, -0.01, 0.01, -0.01, 0, 0, 0, 0, 0, 0, -0.01, 0, 0],
  'GUARD.bot.암바': [-0.08, 0.05, 0.06, -0.01, 0, 0.01, -0.01, -0.01, 0.01, 0, -0.02, 0.08, -0.1, -0.19, 0.04, -0.01, 0, 0.01, -0.01],
  'HALF.top.다스 초크': [0, -0.1, 0.03, 0, 0.01, -0.02, 0, 0.01, 0, -0.02, 0, 0, 0, 0.01, 0.01, 0.01, 0.13, -0.12, 0.02],
  'HALF.bot.키무라': [-0.06, 0.1, 0.03, 0, 0, 0, -0.01, -0.01, -0.06, 0, 0.01, 0.01, 0.01, -0.01, 0, 0.01, 0, -0.01, -0.02],
  'MOUNT.top.암바': [-0.02, 0.02, 0, -0.04, 0.05, 0, 0, -0.03, 0.01, 0.01, 0, 0, 0, 0, 0.01, 0.01, 0, 0, 0.01],
  'MOUNT.top.암 트라이앵글': [0.25, 0, 0.01, 0.25, 0.02, -0.35, 0.01, -0.01, 0.02, -0.02, 0, -0.01, 0.02, -0.01, -0.01, -0.02, 0.01, 0, -0.01],
  'MOUNT.top.아메리카나': [-0.06, 0.08, 0, -0.01, 0, 0.01, -0.01, 0.01, 0.03, 0.02, -0.02, 0.01, 0, 0, 0.01, -0.02, 0, 0.01, -0.02],
  'SIDE.top.암 트라이앵글': [-0.01, 0.11, -0.04, 0.01, -0.02, 0.02, 0.02, 0, -0.03, -0.01, 0, 0.01, 0, -0.01, -0.01, 0.01, -0.02, 0, -0.02],
  'SIDE.top.아메리카나': [-0.04, -0.03, -0.07, 0.02, 0, 0.04, 0, 0.03, 0.03, 0.01, 0.01, 0, -0.01, -0.01, 0, -0.01, -0.01, -0.01, -0.01],
};
function arcApply(gr, a, e, nh) {
  const Q = gr.top.tp, P = gr.bot.tp, D = (x, y, z) => flDir(gr.A.yaw, x * e, y * e, z * e, _g4);
  const o = D(a[0], a[1], a[2]); for (const v of [Q.pel, Q.f[0], Q.f[1]]) v.add(o); if (!nh) { Q.h[0].add(o); Q.h[1].add(o); }
  for (let i = 0; i < 2; i++) { const j = 3 + i * 4, b = 11 + i * 4;
    Q.f[i].add(D(a[j], a[j + 1], a[j + 2])); Q.kp[i].normalize(); Q.kp[i].y += a[j + 3] * e; P.f[i].add(D(a[b], a[b + 1], a[b + 2])); P.kp[i].normalize().add(D(a[b + 3], 0, 0));
    if (Q.f[i].y < .07) Q.f[i].y = .07; if (P.f[i].y < .07) P.f[i].y = .07; if (Q.h[i].y < .05) Q.h[i].y = .05; }
  if (Q.pel.y < .16) Q.pel.y = .16;
}
const SWD = .6; // 스윕 직후 자세 보정 시간(초). 기술마다 moves.js의 sw로 바꾼다:
// y·x = 새로 위가 된 선수가 들리는 높이·옆 이동(m), by·bx = 새로 아래가 된 선수의 들림·옆 이동(m), e = 최대치까지 오르는 데 걸리는 비율(0~1)
const SW0 = { y: .3, x: 0, by: 0, bx: 0, e: .25, ln: 0 }; // ln: 올라타는 동안 상체를 앞으로 숙이는 각(rad)
const SBK = [1.1, 0.81, 0.52, -0.46, 0.23, -0.32, -0.44, 0.96, 1, -0.34, 0.16, 0.11, 0, 0.17, 0.09, 1.09, 0.16]; // 사이드→백 테이크: [구르는 기울기, 왼다리 기다리는 끝·풀리는 시간, 왼발 x,y,z, 왼무릎 방향 x,y,z, 골반 비키기 x,y,z]. ARC와 함께 자동 탐색
const BKD = .6, BKR = .9, MKX = .6, MKY = .2, MKB = 1.3; // 누운 자세→백 테이크: 아래 선수가 옆으로 굴러 일어나는 시간(초)·최대 기울기(rad), 마운트에서는 위 선수가 옆·위로 비켜 앉는 거리(m)와 아래 선수가 늦게 일어나는 뒤로 젖힘(rad)
// 포지션별 골반 자리(기준점 기준 [옆, 앞]): [위 선수, 아래 선수]. buildPos의 P(...) 값과 같게 유지한다
const GSLOT = { GUARD: [[0, .41], [0, 0]], HALF: [[-.1, .34], [.02, 0]], SIDE: [[-.48, .1], [0, 0]], MOUNT: [[0, -.18], [0, 0]], BACK: [[0, -.25], [0, .12]] };
function subPose(gr, se, k) {
  if (k <= 0) return;
  const A = gr.A, pos = gr.pos, n = se.d.n, at = se.atk, df = se.def, ap = at.tp, dp = df.tp, role = gr.role(at);
  const P = (x, y, z) => fl(A.x, A.z, A.yaw, x, y, z, _g3);
  const D = (x, y, z) => flDir(A.yaw, x, y, z, _g3);
  const mv = (v, x, y, z) => v.lerp(P(x, y, z), k);
  const tilt = (pq, yawOff, t) => pq.slerp(_gq.copy(qYaw(A.yaw + yawOff)).multiply(QX(t)), k);
  const lieAlong = (pq, dx, dz, roll) => pq.slerp(_gq.copy(qYaw(Math.atan2(dx, dz))).multiply(QX(-PI / 2)).multiply(QY(roll || 0)), k);
  if (pos === 'GUARD' && role === 'bot') {
    if (n === '트라이앵글 초크') {
      // 위 선수 머리를 끌어내리고 두 다리로 목과 한쪽 팔을 삼각형으로 감는다
      mv(dp.pel, 0, .4, .52); tilt(dp.pq, PI, 1.0);
      mv(ap.pel, 0, .2, .1);
      mv(ap.f[0], .3, .62, -.02); mv(ap.f[1], -.24, .7, .12);
      ap.kp[0].lerp(D(1, .7, 0), k); ap.kp[1].lerp(D(-1, .7, 0), k);
    } else if (n === '암바') {
      // 엉덩이를 틀어 한 다리는 얼굴 위로, 다른 다리는 옆구리에 걸고 팔을 편다
      mv(dp.pel, 0, .44, .5); tilt(dp.pq, PI, .7);
      mv(ap.pel, .12, .2, .18); ap.pq.multiply(QY(.5 * k));
      mv(ap.f[0], -.34, .74, .02); mv(ap.f[1], .38, .55, .5);
      ap.kp[0].lerp(D(0, 1, -.3), k); ap.kp[1].lerp(D(1, .5, 0), k);
    } else if (n === '키무라') {
      // 한쪽으로 상체를 세워 앉으며 팔을 등 뒤로 꺾는다
      mv(ap.pel, -.08, .16, .08); ap.sp.slerp(_gq2.copy(qEul(.9, 0, .35)), k);
      mv(ap.f[0], .2, .5, .6); mv(ap.f[1], -.25, .3, .55);
    } else if (n === '길로틴 초크') {
      // 상체를 세워 머리를 겨드랑이에 끼우고 위 선수를 앞으로 끌어 숙이게 한다
      ap.sp.slerp(_gq2.copy(qEul(.85, 0, 0)), k); mv(dp.pel, 0, .44, .5); tilt(dp.pq, PI, .95);
      mv(ap.f[0], .2, .5, .72); mv(ap.f[1], -.2, .5, .72);
    }
  } else if (pos === 'MOUNT' && n === '암바') {
    // 마운트 암바: 상대 어깨 옆으로 앉아 뒤로 눕고, 두 다리는 가슴과 얼굴 위를 지난다
    const ai = 1, sh = df.J[SH_IDX[ai]], so = df.J[SH_IDX[1 - ai]];
    _g1.subVectors(sh, so).setY(0); if (_g1.lengthSq() < 1e-4) _g1.set(1, 0, 0); _g1.normalize();
    _g2.copy(sh).addScaledVector(_g1, .14); _g2.y = .14; ap.pel.lerp(_g2, k);
    lieAlong(ap.pq, -_g1.x, -_g1.z, 0);
    _g2.copy(so).addScaledVector(_g1, -.34); _g2.y = .12; ap.f[0].lerp(_g2, k);
    _g2.copy(df.J[J.HEAD]).addScaledVector(_g1, -.46); _g2.y = .14; ap.f[1].lerp(_g2, k);
    ap.kp[0].lerp(_g3.set(0, 1, 0), k); ap.kp[1].lerp(_g3.set(0, 1, 0), k);
    ap.h[0].lerp(df.J[HA_IDX[ai]], k); ap.h[1].lerp(df.J[HA_IDX[ai]], k);
  } else if (pos === 'CLINCH' && n === '길로틴 초크') {
    // 서서 거는 길로틴: 상대 머리를 겨드랑이 아래로 눌러 허리를 숙이게 한다
    dp.sp.slerp(_gq2.copy(qEul(1.0, 0, 0)), k); dp.nk.slerp(_gq.copy(qEul(.5, 0, 0)), k);
    ap.sp.slerp(_gq2.copy(qEul(-.15, 0, 0)), k);
  } else if (pos === 'HALF' || pos === 'SIDE' || (pos === 'MOUNT' && role === 'top')) {
    // 하프·사이드 서브미션: 팔 한쪽(ai)을 잡고 꺾거나, 머리 옆으로 몸을 낮춰 목을 감는다
    const ai = 1, sh = df.J[SH_IDX[ai]], so = df.J[SH_IDX[1 - ai]], hd = df.J[J.HEAD];
    _g1.subVectors(sh, so).setY(0); if (_g1.lengthSq() < 1e-4) _g1.set(1, 0, 0); _g1.normalize(); // 몸 바깥쪽
    _g2.subVectors(hd, df.J[J.PEL]).setY(0); if (_g2.lengthSq() < 1e-4) _g2.set(0, 0, -1); _g2.normalize(); // 머리 쪽
    const toHand = (wx, wy, wh) => { _g3.copy(sh).addScaledVector(_g1, wx).addScaledVector(_g2, wh); _g3.y = wy; dp.h[ai].lerp(_g3, k); };
    if (role === 'bot') {
      // 아래에서 키무라: 옆으로 일어나 앉으며 상대 팔을 등 뒤로 돌린다. 위 선수는 앞으로 끌려 숙여진다
      mv(ap.pel, .06, .17, .04); ap.sp.slerp(_gq2.copy(qEul(.95, 0, -.4)), k);
      dp.sp.slerp(_gq2.copy(qEul(.95, 0, 0)), k); mv(dp.pel, -.08, .36, .36);
    } else if (n === '다스 초크' || n === '암 트라이앵글') {
      // 머리를 상대 머리 옆 바닥까지 낮추고, 상대 팔을 얼굴 쪽으로 밀어 붙인 채 목을 감는다
      ap.sp.slerp(_gq2.copy(qEul(1.2, 0, 0)), k); ap.nk.slerp(_gq.copy(qEul(-.1, .5, 0)), k);
      _g3.copy(ap.pel).addScaledVector(_g2, .12); _g3.y = Math.max(.24, ap.pel.y - .14);
      ap.pel.lerp(_g3, k);
      _g3.copy(hd).addScaledVector(_g1, -.08); _g3.y = hd.y + .06; dp.h[ai].lerp(_g3, k);
      for (let i = 0; i < 2; i++) { _g3.copy(hd).addScaledVector(_g1, i ? .1 : -.14); _g3.y = .08; ap.h[i].lerp(_g3, k * .8); }
      dp.nk.slerp(_gq.copy(qEul(.3, -.5, 0)), k);
      // 마운트에서는 조이려면 잡힌 팔 반대쪽으로 내려와야 한다(실전처럼 사이드로 빠지며 조인다)
      if (pos === 'MOUNT') { _g3.copy(ap.pel).addScaledVector(_g1, -.3); _g3.y = Math.max(.22, ap.pel.y - .06); ap.pel.lerp(_g3, k); }
      // 골반은 상대 몸통 옆 바닥으로 뺀다(실제로 다리를 옆으로 뻗고 엉덩이를 낮춘다). 몸통 위에 그대로 낮추면 두 몸통이 8cm 겹쳤다
      _g3.copy(ap.pel);
      { const dP = df.J[J.PEL], dC = df.J[J.CHE], ax = dC.x - dP.x, az = dC.z - dP.z, al = Math.hypot(ax, az) || 1, ux = ax / al, uz = az / al;
        const rx = _g3.x - dP.x, rz = _g3.z - dP.z, along = rx * ux + rz * uz; let px = rx - along * ux, pz = rz - along * uz; const pl = Math.hypot(px, pz);
        if (pl < 1e-3) { px = -_g1.x; pz = -_g1.z; } else { px /= pl; pz /= pl; } const need = .3 - pl; if (need > 0) { _g3.x += px * need; _g3.z += pz * need; } }
      ap.pel.lerp(_g3, k);
    } else if (n === '아메리카나') {
      // 가슴을 붙여 누르고, 상대 팔을 머리 옆 바닥에 ㄴ자로 눌러 손목을 들어 올린다
      ap.sp.slerp(_gq2.copy(qEul(1.15, 0, 0)), k); _g3.copy(ap.pel); _g3.y = Math.max(.4, ap.pel.y - .1); ap.pel.lerp(_g3, k); // 0.28까지 낮추면 가슴이 상대 가슴에 9cm 묻혔다
      // 손이 아직 멀면 목표를 바깥·위로 띄운다: 가슴 위 손이 곧장 머리 옆 바닥으로 가면 어깨 바로 위(0.12m)를 지나 팔꿈치가 한 프레임에 바닥으로 뒤집혔다(0.20).
      // 서브미션이 바로 걸리면 k가 처음부터 1이라 진행도 대신 지금 손과 바닥 목표 사이 거리로 정한다
      { _g4.copy(sh).addScaledVector(_g1, .24).addScaledVector(_g2, .22); _g4.y = .06;
        const bl = sstep((df.J[HA_IDX[ai]].distanceTo(_g4) - .08) / .4); toHand(.24 + .14 * bl, .06 + .24 * bl, .22); }
      for (let i = 0; i < 2; i++) ap.h[i].lerp(_g3, k * (i ? .9 : 1));
      dp.ep[ai].lerp(_g4.copy(_g1).setY(-.3), k);
    } else if (n === '키무라') {
      // 상체를 세워 상대 팔을 들어 등 뒤 쪽으로 돌린다(하프는 무릎 위에서, 사이드는 옆에서)
      ap.sp.slerp(_gq2.copy(qEul(pos === 'SIDE' ? .62 : .35, 0, 0)), k);
      _g3.copy(ap.pel); _g3.y += .06; ap.pel.lerp(_g3, k);
      toHand(-.05, .42, .05);
      for (let i = 0; i < 2; i++) ap.h[i].lerp(_g3, k * (i ? .85 : 1));
      dp.pq.slerp(_gq.copy(dp.pq).multiply(QY(-.35)), k);
    }
  } else if (pos === 'BACK' && n === '바디 트라이앵글 암바') {
    // 바디 트라이앵글로 허리를 묶은 채 옆으로 젖혀 눕고, 상대 팔을 자기 가슴 쪽으로 끌어 쭉 편다
    const ai = 1, sh = df.J[SH_IDX[ai]], so = df.J[SH_IDX[1 - ai]];
    _g1.subVectors(sh, so).setY(0); if (_g1.lengthSq() < 1e-4) _g1.set(1, 0, 0); _g1.normalize();
    ap.sp.slerp(_gq2.copy(qEul(-.4, 0, .45)), k); dp.sp.slerp(_gq.copy(qEul(-.2, 0, .25)), k);
    _g3.copy(at.J[J.CHE]).addScaledVector(_g1, .12); _g3.y += .05; dp.h[ai].lerp(_g3, k);
    dp.ep[ai].lerp(_g4.copy(_g1).setY(-.5), k);
    for (let i = 0; i < 2; i++) { _g3.copy(df.J[HA_IDX[ai]]).addScaledVector(_g1, i ? -.06 : .02); ap.h[i].lerp(_g3, k); }
  } else if (pos === 'BACK' && n === '리어 네이키드 초크') {
    // 뒤에서 몸을 젖혀 조르고, 다리는 허리를 감는다
    ap.sp.slerp(_gq2.copy(qEul(-.1, 0, 0)), k); dp.nk.slerp(_gq.copy(qEul(-.35, 0, 0)), k);
  }
}
// 클린치: 서서 맞잡은 자세. 발은 스텝 시스템 사용
// 주도하는 쪽은 허리를 세우고 팔꿈치를 안으로 모아 상대 머리를 아래로 당긴다. 잡힌 쪽은 허리가 접히고 고개가 숙여진다(전에는 둘 다 똑바로 서서 코를 맞댔다)
function clinchPose(f, o, root, yaw, P, role) {
  f.pos.set(root.x, 0, root.z); f.yaw = yaw;
  const ls = f.stance, top = role === 'top';
  fl(root.x, root.z, yaw, top ? .03 : .05, top ? .93 : .86, -.02, P.pel);
  qYaw(yaw - ls * .3, P.pq); qEul(top ? .14 : .78, ls * .2, 0, P.sp);
  const cq = _gq.copy(P.pq).multiply(P.sp), hq = qYaw(yaw, _gq2).multiply(QX(top ? .15 : .55));
  P.nk.copy(cq).invert().multiply(hq);
  const ob = fwdV(o.yaw, _g2).multiplyScalar(-1);
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    if (role === 'top') { P.h[i].copy(o.J[J.HEAD]).addScaledVector(ob, .05); P.h[i].y += .02; P.h[i].addScaledVector(leftV(o.yaw, _g3), -s * .06); flDir(yaw, s * .1, -1, 0, P.ep[i]); }
    else { P.h[i].lerpVectors(o.J[SH_IDX[1 - i]], o.J[EL_IDX[1 - i]], .6); flDir(yaw, s * .7, -1, 0, P.ep[i]); }
    P.f[i].copy(f.ft[i].p); flDir(yaw, s * .35, 0, 1, P.kp[i]); fwdV(yaw, P.td[i]).y = -.15;
  }
}

class Grapple {
  constructor(g, top, bot, pos, A) {
    this.g = g; this.top = top; this.bot = bot; this.pos = pos; this.A = { x: A.x, z: A.z, yaw: A.yaw };
    this.tr = null; this.sub = null; this.subE = null; this.t = 0; this.blendK = 4.5; this.idle = 0; this.hold = 0;
    this.sT = new Pose(); this.sB = new Pose();
    for (const f of [top, bot]) {
      f.state = 'grapple'; f.gr = this; f.strike = null; f.buf = null; f.sh = null; f.gs = null; f.block = false; f.cover = false;
      f.lockT = Math.max(f.lockT, .3); f.lean.x = f.lean.y = 0;
    }
  }
  role(f) { return f === this.top ? 'top' : 'bot'; }
  other(f) { return f === this.top ? this.bot : this.top; }
  update(dt) {
    this.t += dt; this.blendK = Math.min(9, this.blendK + dt * 5);
    const g = this.g, ctl = g.canAct();
    for (const f of [this.top, this.bot]) { f.tick(dt); f.cover = ctl && f.pad.held(BTN.RT) && !f.gs; }
    if (this.sub) this.updateSub(dt);
    else {
      if (ctl) for (const f of [this.top, this.bot]) this.input(f);
      this.updateTrans(dt);
      if (this.subE) { const e = this.subE; e.t += dt; if (e.t >= e.dur) { this.subE = null; if (this.lockRoll(e.atk, e.d)) this.startSub(e.atk, e.d); } }
    }
    if (g.gr !== this) return;
    for (const f of [this.top, this.bot]) {
      this.updateGS(f, dt); if (g.gr !== this) return;
      if (!this.sub) f.stam = Math.min(f.stamMax, f.stam + STAM_RG * (f.cover ? 2 : f === this.tr?.who ? 0 : 5) * (.5 + .5 * f.hp.body / 100) * dt);
    }
    if (this.pos !== 'CLINCH' && this.pos !== 'GUARD') { g.rs(this.top).score += dt * .6; g.rs(this.top).ctrl += dt; }
    if (this.pos === 'CLINCH') {
      const tp = this.top.pad, bp = this.bot.pad, live = ctl ? 1 : 0;
      const fw = fwdV(this.A.yaw, _g1), lf = leftV(this.A.yaw, _g2);
      const mx = (tp.lx * .7 + bp.lx * .4) * live, my = (tp.ly * .7 - bp.ly * .5) * live;
      const v = _g3.set(0, 0, 0).addScaledVector(fw, my).addScaledVector(lf, -mx).multiplyScalar(.6 * dt);
      this.A.x += v.x; this.A.z += v.z;
      const c = _g1.set(this.A.x, 0, this.A.z); arenaClamp(c, .8); this.A.x = c.x; this.A.z = c.z;
      this.A.yaw += (tp.lx * .3) * dt * live;
      for (const f of [this.top, this.bot]) f.updateFeet(dt);
    }
    // 심판: 공방 없이 버티기만 하면 클린치는 떼어 놓고, 그라운드는 세운다
    if (ctl && !this.tr && !this.sub && !this.subE && !this.top.gs && !this.bot.gs) {
      this.idle += dt; this.hold += dt;
      if (this.idle > (this.pos === 'CLINCH' ? 10 : 15) || this.hold > 40) { // hold: 자세가 바뀌지도, 큰 피해도 없이 지난 시간(전환 시도만 되풀이해도 쌓인다)
        g.toast(this.pos === 'CLINCH' ? '심판: 브레이크' : '심판: 스탠드업'); return g.separate(this, this.pos === 'CLINCH' ? '브레이크' : '스탠드업'); }
    }
    this.buildPoses();
    if (this.pos !== 'CLINCH') for (const f of [this.top, this.bot]) { f.pos.set(f.J[0].x, 0, f.J[0].z); }
  }
  input(f) {
    const p = f.pad, o = this.other(f), role = this.role(f), pos = this.pos, g = this.g;
    if (p.pressed(BTN.LT)) {
      if (this.subE && this.subE.atk === o && this.subE.t > .06 && f.subDefLock <= 0) return this.stuffSub(f);
      f.subDefLock = .5;
    }
    if (f.lockT > 0) return;
    // 힘겨루기 중에는 버튼·스틱이 힘겨루기 조작으로만 쓰인다
    const sg = this.struggle(); if (sg && (sg.atk === f || sg.def === f)) return;
    if (p.held(BTN.LT)) {
      const tbl = SUBS[pos] && SUBS[pos][role];
      if (tbl && !this.subE && !this.tr && !f.gs) for (const k in tbl) if (p.pressed(SUB_BTN[k])) return this.startSubEntry(f, tbl[k]);
      return;
    }
    const fd = p.rsFlick();
    if (fd) {
      if (!this.tr && !this.subE) {
        const def = GT[pos] && GT[pos][role] && GT[pos][role][fd];
        if (def && f.stam > def.c * .5) return this.startTrans(f, fd, def);
      }
    }
    if (f.gs || (this.tr && this.tr.who === f) || this.subE) return;
    const lb = p.held(BTN.LB); let n = null, li = 0;
    if (p.pressed(BTN.X)) { n = lb ? 'elbow' : 'punch'; li = 0; }
    else if (p.pressed(BTN.Y)) { n = lb ? 'elbow' : 'punch'; li = 1; }
    else if (p.pressed(BTN.A)) { n = lb ? 'hknee' : 'knee'; li = 0; }
    else if (p.pressed(BTN.B)) { n = lb ? 'hknee' : 'knee'; li = 1; }
    if (n) { const dm = (GS_DMG[pos][role] || {})[n]; if (dm) this.startGS(f, n, li, dm); }
  }
  startGS(f, n, li, dm) {
    const d = GS[n]; if (f.stam < d.stam * .5) return;
    f.gs = { n, d, li, leg: !!d.leg, t: 0, dmg: dm, done: false, id: ++SID };
    f.stam -= d.stam; f.stats.thr++; this.g.rs(f).thr++; f.unans = Math.max(0, f.unans - 1);
    SFX.whoosh(.3);
  }
  updateGS(f, dt) {
    const gs = f.gs; if (!gs) return;
    gs.t += dt; const st = gs.d.st / (.8 + .2 * f.stamF);
    if (!gs.done && gs.t >= st) { gs.done = true; this.gsHit(f, gs); if (this.g.gr !== this) return; }
    if (gs.t >= st + gs.d.rc) f.gs = null;
  }
  gsHit(f, gs) {
    const o = this.other(f), g = this.g, zone = gs.d.zone;
    let dmg = gs.dmg * .24 * (.6 + .4 * f.stamF) * (this.other(f).rockT > 0 ? 2.2 : 1); // 흔들린 상대는 제대로 막지 못한다
    if (o.cover) { dmg *= .25; o.stam -= 2; }
    // 심판이 보는 '공방 없음' 시간은 준 피해만큼만 줄인다: 막힌 잽 하나로 0이 되면 백에서 툭툭 치며 한 라운드를 버틸 수 있었다
    this.idle = Math.max(0, this.idle - dmg * 2.2); this.hold = Math.max(0, this.hold - dmg * 2.2);
    o.applyDmg(zone, dmg);
    if (zone === 'head') o.stun += dmg * .6;
    else o.stam -= dmg * .8;
    if (zone === 'head') { o.flk.vhp -= dmg * 1.2; o.flk.vhy += (gs.li ? 1 : -1) * dmg; } else o.flk.vsp += dmg * 1.1;
    if (!o.cover) { f.stats.land++; f.stats['l' + zone[0]]++; g.rs(f).land++; }
    f.stats.dmg += dmg; g.rs(f).score += dmg * (o.cover ? .3 : 1);
    if (this.tr && this.tr.who === o) { if (this.tr.st) this.tr.st.x = Math.max(-1, this.tr.st.x - .12); else this.tr.t -= .12; }
    g.hitFx(o, zone === 'head' ? J.HEAD : J.CHE, dmg, o.cover);
    if (o.cover) SFX.block(); else SFX.hit(clamp(dmg / 12, 0, 1), 0, 2);
    o.pad.rumble(clamp(dmg / 12, .1, .8), .4, 80);
    if (zone === 'head' && (o.hp.head < 30 || o.rockT > 0)) { o.unans += o.cover ? .6 : 1; o.unansT = 4; }
    const imp = { pos: o.J[J.HEAD].clone(), vec: new V3(0, -1, 0) };
    if (o.hp.head <= 0) return o.ko(f, imp, 'TKO', '그라운드 ' + gs.d.n);
    if (o.unans >= 4) return o.ko(f, imp, 'TKO', '그라운드 ' + gs.d.n);
    if (o.hp.body <= 0) { o.hp.body = 5; o.stam = 0; }
  }
  startTrans(f, dir, def) {
    const o = this.other(f);
    const dur = def.dur * (1.25 - .25 * f.stamF) * (f.rockT > 0 ? 1.3 : 1) * (.85 + .15 * o.stamF);
    this.tr = { who: f, dir, def, t: 0, dur, id: ++SID }; this.idle = Math.max(0, this.idle - 7);
    // 짧고 싼 전환(사이드로, 스탠드업, 후퇴)은 바로 되고, 나머지(패스·가드 회복·스윕·탈출·테이크다운)는 힘겨루기로 겨룬다
    if (!(def.dur <= .55 || (def.to === 'STAND' && this.role(f) === 'top' && this.pos !== 'CLINCH'))) {
      const k = STR_K.tr;
      this.tr.st = this.mkStruggle(f, 'tr', def.n, { pr: k.pr, er: k.er, hw: k.hw + (def.hw || 0), ds: def.ds || 1.2 }); // 백 테이크처럼 어려운 전환은 def.hw로 더 깎는다
      this.g.event(o, def.n + ' 막아라!', 1);
    }
    f.stam -= def.c; f.unans = Math.max(0, f.unans - 1);
    if (def.td) f.stats.tda++;
  }
  blockTrans(f) {
    const tr = this.tr; tr.who.lockT = .7; tr.who.stam -= 5; this.tr = null;
    this.g.event(f, '막아냄!'); SFX.block(); this.g.rs(f).score += 2;
  }
  updateTrans(dt) {
    const tr = this.tr; if (!tr) return;
    if (tr.st) {
      const r = this.stepStruggle(tr.st, dt); tr.t = .85 * tr.st.prog;
      if (r === 'atk') { this.tr = null; this.complete(tr); } else if (r === 'def') this.blockTrans(tr.st.def);
      return;
    }
    tr.t += dt / tr.dur;
    if (tr.t >= 1) { this.tr = null; this.complete(tr); }
  }
  // ---- 힘겨루기 미니게임 (서브미션·포지션 전환 공용) ----
  struggle() { return this.sub || (this.tr && this.tr.st) || null; }
  mkStruggle(atk, kind, n, k) {
    const sd = Math.random() < .5 ? -1 : 1;
    return { kind, atk, def: this.other(atk), d: { n }, x: kind === 'tr' ? TR_X0 : 0, prog: 0, esc: 0, t: 0, caught: false, hw: k.hw, k, na: 0, nd: 0,
      pa: .5, pd: .5 + sd * .14, wa: .26, wd: GA.wD, ov: false }; // 게이지
  }
  struggleHW(s) {
    const A = s.atk, D = s.def, k = s.k;
    let hw = k.hw + .08 * A.stamF - .08 * D.stamF + .12 * (1 - D.hp.head / 100) + (D.rockT > 0 ? .15 : 0);
    if (s.kind === 'sub') hw += (D.weak[k.lim] || 0) + subLv(k).hw;
    if (!A.ai) hw += SUBD[this.g.opts.subDiff || 'normal'][s.kind === 'sub' ? 'hw' : 'thw'];
    return clamp(hw, .3, 1.15);
  }
  // 힘겨루기: x가 +1이면 거는 쪽, -1이면 막는 쪽 승리. 서브미션과 포지션 전환 모두 게이지 겹치기
  // (거는 쪽 막대가 막는 쪽 막대를 감싸는 동안 진행). 사람·CPU·온라인 상대 모두 왼쪽 스틱 좌우로 같은 규칙을 탄다.
  stepStruggle(s, dt) {
    const A = s.atk, D = s.def, g = this.g, live = g.canAct(); s.t += dt;
    s.hw = this.struggleHW(s);
    const bonus = !A.ai ? SUBD[g.opts.subDiff || 'normal'][s.kind === 'sub' ? 'pr' : 'tpr'] : 1;
    this.stepGauge(s, dt, live, bonus);
    s.x = Math.min(1, Math.max(-1, s.x));
    s.prog = Math.max(0, s.x); s.esc = Math.max(0, -s.x); s.caught = s.x > 0;
    if (s.kind === 'sub') { A.stam = Math.max(0, A.stam - dt * 1.3); D.stam = Math.max(0, D.stam - dt * (s.ov ? 2.2 : 1.3)); }
    else { A.stam = Math.max(0, A.stam - dt * (s.k.ds || 1.2)); D.stam = Math.max(0, D.stam - dt * 1.2); } // 마운트 밑에서 브릿지·엘보 탈출은 온몸으로 밀어 올려 거는 쪽이 훨씬 지친다(def.ds) // 맞잡고 버티는 것만으로도 지친다(예전 연타와 비슷한 총소모)
    return s.x >= 1 ? 'atk' : s.x <= -1 ? 'def' : null;
  }
  // 게이지 겹치기: 왼쪽 스틱(터치는 화면을 좌우로 끌기)으로 자기 막대를 움직인다.
  // 거는 쪽 막대 폭은 우세도(기술 난이도·대미지·스태미나), 막는 쪽 막대 속도는 자기 스태미나와 충격에 따라 달라진다.
  stepGauge(s, dt, live, bonus) {
    const A = s.atk, D = s.def;
    s.wa = clamp(.12 + .32 * s.hw, .18, .46);
    const vA = GA.vA * (.75 + .25 * A.stamF), vD = GA.vD * (.6 + .4 * D.stamF) * (D.rockT > 0 ? .7 : 1);
    // 게이지가 뜨자마자 막대가 흔들리고 진행이 시작돼 손을 올릴 틈이 없었다: 처음 rdy초는 자기 막대만 움직일 수 있고(자리 잡기), 그 뒤 ramp초에 걸쳐 진행·흔들림이 붙는다
    const rk = sstep(clamp((s.t - GA.rdy) / GA.ramp, 0, 1));
    if (live) {
      // 거는 쪽이 그립을 비틀 때마다 막는 쪽 막대가 원하지 않는 방향으로 끌려간다(완벽한 회피는 없다)
      if ((s.nzT = (s.nzT || 0) - dt) <= 0) { s.nzT = rnd(.3, .7); s.nzG = rnd(-1, 1); }
      s.nz = lerp(s.nz || 0, s.nzG, Math.min(1, dt * 4));
      s.pd += s.nz * GA.nD * (1.2 - .4 * D.stamF) * rk * dt;
      s.pa = clamp(s.pa + clamp(A.pad.lx, -1, 1) * vA * dt, s.wa / 2, 1 - s.wa / 2);
      s.pd = clamp(s.pd + clamp(D.pad.lx, -1, 1) * vD * (s.ov ? GA.slow : 1) * dt, s.wd / 2, 1 - s.wd / 2); // 잡혀 있으면 빠져나가는 움직임이 둔하다
    }
    const ov = Math.abs(s.pa - s.pd) < (s.wa + s.wd) / 2;
    if (ov && !s.ov && rk > 0) { s.na++; D.pad.rumble(.15, .3, 60); }
    if (!ov && s.ov && rk > 0) s.nd++;
    s.ov = ov;
    if (!live) return;
    if (rk <= 0) return;
    if (ov) s.x += dt * rk * GA.rA * s.k.pr * bonus * (.85 + .15 * A.stamF);
    else s.x -= dt * rk * GA.rD * s.k.er * (.85 + .15 * D.stamF) * (s.t - GA.rdy > 6 ? 1.3 : 1);
  }
  complete(tr) {
    const def = tr.def, f = tr.who, g = this.g;
    if (def.to === 'STAND') return g.separate(this, def.n);
    let top = this.top, bot = this.bot;
    this.idle = 0; this.hold = 0;
    if (def.swap) [top, bot] = [bot, top];
    if (this.pos === 'CLINCH' && def.to !== 'CLINCH') {
      const P = (x, y, z) => fl(this.A.x, this.A.z, this.A.yaw, x, y, z, _g1);
      if (def.to === 'BACK') { P(0, 0, .45); this.A.yaw = this.A.yaw; } else { P(0, 0, .55); this.A.yaw += PI; }
      const c = _g1; arenaClamp(c, 1.0); this.A.x = c.x; this.A.z = c.z;
      if (def.to === 'BACK') for (const x of [top, bot]) x.startJB(.55);
      else {
        // 클린치 테이크다운(트립·바디락): 서서 태클 때처럼 밑에 깔릴 쪽이 뒤로 넘어가고 위쪽이 덮친다
        const d = new V3().subVectors(bot.pos, top.pos).setY(0); if (d.lengthSq() < 1e-4) fwdV(top.yaw, d); d.normalize();
        bot.startFall(.8, d, def.n === '트립 테이크다운' ? 1.25 : 1.4, .25, 1, { o: top, att: false, kind: 'body' }); top.startFall(.75, d, .6, .2, 0, { o: bot, att: true, kind: 'body' });
        for (const x of [top, bot]) x.lockT = Math.max(x.lockT, .6);
      }
      SFX.thud();
    } else if (this.pos === 'CLINCH') this.A.yaw += PI;
    // 스윕(위아래가 바뀜): 기준점을 그대로 두면 두 선수가 서로의 자리로 일직선으로 맞바꾸며 한가운데서 몸통·머리가 겹쳤다(하프가드 스윕 -0.30m).
    //   새 자리가 두 선수의 지금 골반 위치와 가장 가깝도록, 기준 방향을 그대로 두거나 반 바퀴 돌리는 두 경우 중 이동이 적은 쪽으로 기준점을 다시 잡는다
    if (def.swap && this.pos !== 'CLINCH' && GSLOT[def.to]) {
      const [st, sb] = GSLOT[def.to], tq = top.J[J.PEL], bq = bot.J[J.PEL], mx = (tq.x + bq.x) / 2, mz = (tq.z + bq.z) / 2; let best = null;
      for (const yw of [this.A.yaw, this.A.yaw + PI]) {
        const o = fl(0, 0, yw, (st[0] + sb[0]) / 2, 0, (st[1] + sb[1]) / 2, _g2), ax = mx - o.x, az = mz - o.z, t = fl(ax, az, yw, st[0], 0, st[1], _g3), c1 = (t.x - tq.x) ** 2 + (t.z - tq.z) ** 2, b = fl(ax, az, yw, sb[0], 0, sb[1], _g3), c = c1 + (b.x - bq.x) ** 2 + (b.z - bq.z) ** 2;
        if (!best || c < best[0]) best = [c, yw, ax, az]; }
      const c = _g1.set(best[2], 0, best[3]); arenaClamp(c, 1.0); this.A.x = c.x; this.A.z = c.z; this.A.yaw = best[1]; this.swT = this.t; this.swC = Object.assign({}, SW0, def.sw);
    }
    { const k = this.pos + '.' + this.role(f) + '.' + def.to + (def.swap ? 's' : ''); this.arc = ARC[k] ? { a: ARC[k], t: this.t } : null; }
    this.bmT = this.pos === 'BACK' && def.to === 'MOUNT' && !def.swap ? this.t : null;
    this.bkT = def.to === 'BACK' && !def.swap && (this.pos === 'MOUNT' || this.pos === 'SIDE') ? this.t : null; this.bkS = tr.dir === 'left' ? -1 : 1; this.bkP = this.pos;
    this.top = top; this.bot = bot; this.pos = def.to; this.blendK = 4;
    if (def.td) { f.stats.td++; g.rs(f).score += 6; g.event(f, '테이크다운!'); }
    else if (def.sweep) { f.stats.sweep++; g.rs(f).score += 5; g.event(f, def.n + '!'); }
    else { g.rs(f).score += 2; g.event(f, def.n); }
    for (const x of [top, bot]) x.lockT = Math.max(x.lockT, .2);
  }
  startSubEntry(f, d) {
    if (f.stam < 10) return;
    this.subE = { atk: f, def: this.other(f), d, t: 0, dur: .5, id: ++SID }; this.idle = 0; this.hold = Math.max(0, this.hold - 15);
    f.stam -= 8; f.stats.sub++; this.g.rs(f).score += 3; this.g.event(f, d.n + ' 시도');
  }
  stuffSub(f) {
    const e = this.subE; this.subE = null; e.atk.lockT = .8; e.atk.stam -= 6;
    this.g.event(f, '서브미션 차단!'); SFX.block();
  }
  // 운 요소 1: 진입이 끝나도 실제로 잠기는지는 확률이다(그립이 빠지거나 각도가 안 나온다).
  lockP(atk, d) {
    const D = this.other(atk), L = subLv(d);
    let p = L.lock + .12 * (1 - D.stamF) + .1 * (1 - D.hp.head / 100) + (D.rockT > 0 ? .12 : 0) + (D.weak[d.lim] || 0);
    if (!atk.ai) p *= SUBD[this.g.opts.subDiff || 'normal'].lock;
    return clamp(p, .05, .95);
  }
  lockRoll(atk, d) {
    if (Math.random() < this.lockP(atk, d)) return true;
    atk.lockT = .6; atk.stam = Math.max(0, atk.stam - 5);
    this.g.event(atk, d.n + ' 각이 안 나옴'); SFX.block();
    return false;
  }
  startSub(atk, d) {
    const k = STR_K.sub;
    const L = subLv(d);
    this.sub = this.mkStruggle(atk, 'sub', d.n, { pr: k.pr * L.pr, er: k.er * L.er, hw: k.hw, lim: d.lim, lv: d.lv || 3 });
    this.sub.d = d;
    // 관절기는 팔꿈치(암바) 또는 어깨(키무라·아메리카나)에 부담이 쌓인다. 어느 팔인지는 한 번 정한다
    if (d.lim === 'arm') this.sub.jt = (/암바/.test(d.n) ? 2 : 4) + (Math.random() < .5 ? 0 : 1);
    SFX.crowd(.6, 1.5); this.g.oct.cheer(.6, 2);
  }
  updateSub(dt) {
    const s = this.sub, A = s.atk, D = s.def, g = this.g;
    const r = this.stepStruggle(s, dt);
    // 깊게 걸릴수록(x>0.3) 관절에 부담이 쌓인다. 탈출해도 남아서 그 팔이 약해진다
    if (s.jt != null && s.x > .3) D.jointLoad(s.jt, INJ.subRate * (s.x - .3) / .7 * dt);
    if (r === 'atk') {
      this.sub = null;
      // 탭을 늦게 하면 관절이 먼저 꺾인다: 과부하가 쌓인 만큼 확률이 커진다(실제로는 심판이 멈추는 '테크니컬 서브미션')
      const L = s.jt != null ? D.inj.jt[s.jt] / 100 : 0;
      if (s.jt != null && chance(INJ.subBreak * (.4 + 2 * L * L))) {
        D.inj.jt[s.jt] = 100; D.state = 'tapped'; D.tapLim = s.d.lim; D.tapT = 0;
        g.event(D, (s.jt < 4 ? '팔꿈치' : '어깨') + ' 꺾임!'); g.finish(A, 'SUB', s.d.n + ' · ' + (s.jt < 4 ? '팔꿈치' : '어깨') + ' 부상', '관절 꺾임!');
      } else { D.state = 'tapped'; D.tapLim = s.d.lim; D.tapT = 0; g.finish(A, 'SUB', s.d.n); }
    }
    else if (r === 'def') {
      this.sub = null; A.lockT = 1.1; A.stam -= 8; D.weak[s.d.lim] = (D.weak[s.d.lim] || 0) + .08;
      g.event(D, '탈출!'); SFX.block();
    }
  }
  buildPoses() {
    const T = this.top, B = this.bot;
    buildPos(this.pos, T, B, this.A, T.tp, B.tp);
    // 자세 섞기(jb) 중에는 상대의 지금 관절이 옛 자세와 새 자세 사이를 지나간다. 그 관절에 손을 붙이면 손 목표가 상대를 따라
    // 엉뚱한 길(자기 어깨를 뚫는 길 등)로 움직이므로, 섞는 동안에는 상대의 목표 자세 관절을 기준으로 다시 만든다
    if ((T.jb || B.jb) && this.pos !== 'CLINCH') {
      solvePose(T.tp, _gJT); solvePose(B.tp, _gJB);
      buildPos(this.pos, T, B, this.A, _gPT, _gPB, T.jb ? _gJT : null, B.jb ? _gJB : null);
      for (let i = 0; i < 2; i++) { T.tp.h[i].copy(_gPT.h[i]); B.tp.h[i].copy(_gPB.h[i]); } // 손만 바꾼다(발은 상대 다리에 걸린 채 따라가야 한다)
    }
    if (this.pos !== 'CLINCH') {
      T.yaw = this.A.yaw + ({ SIDE: PI / 2, BACK: 0 }[this.pos] ?? PI);
      B.yaw = this.A.yaw + (this.pos === 'BACK' ? 0 : PI);
    }
    // 누운 자세에서 백 테이크 직후: 아래 선수가 그냥 윗몸일으키기로 앉으면 머리·가슴이 등 뒤 위 선수 몸통을 지나간다(겹침 0.3m).
    //   실제처럼 한쪽 팔꿈치를 짚으며 옆으로 굴러 일어나게, 아래 선수 몸 전체를 골반 앞뒤 축 둘레로 기울였다가(머리가 옆으로 돌아 나온다) 되돌린다
    if (this.bkT != null) { const u = (this.t - this.bkT) / BKD; if (u >= (this.bkP === 'SIDE' ? 1.8 : 1) || this.pos !== 'BACK') this.bkT = null;
      else { const r = (this.bkP === 'SIDE' ? SBK[0] : BKR) * Math.sin(PI * Math.min(1, u)) * this.bkS, P = B.tp, ax = fwdV(this.A.yaw, _g4), q = qAx(ax, r, _gq);
        for (const v of [P.h[0], P.h[1]]) v.sub(P.pel).applyQuaternion(q).add(P.pel);
        P.pq.premultiply(q);
        if (this.bkP === 'SIDE') { const w = sstep(u / .25) * (1 - sstep((u - SBK[1]) / SBK[2])), Q = T.tp; Q.f[0].lerp(fl(this.A.x, this.A.z, this.A.yaw, SBK[3], SBK[4], SBK[5], _g4), w); Q.kp[0].lerp(flDir(this.A.yaw, SBK[6], SBK[7], SBK[8], _g4), w); { const e = sstep((u - SBK[1]) / SBK[2]), h = Math.sin(PI * e); Q.f[0].add(flDir(this.A.yaw, SBK[12] * h, SBK[13] * h, SBK[14] * h, _g4)); Q.kp[0].add(flDir(this.A.yaw, SBK[15] * h, SBK[16] * h, 0, _g4)); } Q.pel.add(flDir(this.A.yaw, SBK[9] * w, SBK[10] * w, SBK[11] * w, _g4)); }
        // 마운트에서는 위 선수 몸통이 아래 선수 가슴 바로 위라, 굴러도 일어나는 가슴이 위 선수 골반을 지난다(-0.28m): 위 선수는 먼저 옆·위로 비켜 앉고
        //   아래 선수는 처음 0.15초는 누운 쪽으로 더 젖혀 있다가 늦게 일어난다(-0.12m)
        if (this.bkP === 'MOUNT') { const w = sstep(u / .2) * (1 - sstep((u - .5) / .5)), Q = T.tp, o = flDir(this.A.yaw, this.bkS * MKX * w, MKY * w, 0, _g4);
          for (const v of [Q.pel, Q.h[0], Q.h[1], Q.f[0], Q.f[1]]) v.add(o);
          const qb = qAx(flDir(this.A.yaw, 1, 0, 0, _g4), -MKB * (1 - sstep((u - .15) / .6)), _gq); for (const v of [P.h[0], P.h[1]]) v.sub(P.pel).applyQuaternion(qb).add(P.pel); P.pq.premultiply(qb); } } }
    if (this.bmT != null) { const u = (this.t - this.bmT) / BMD; if (u >= 1 || this.pos !== 'MOUNT') this.bmT = null;
      else { const w = sstep(u / BMI) * (1 - sstep((u - BMO) / (1 - BMO))), Q = T.tp, P = B.tp; for (const v of [Q.pel, Q.h[0], Q.h[1], Q.f[0], Q.f[1]]) { v.y += BMY * w; } { const o = flDir(this.A.yaw, BMX * w, 0, BMZ * w, _g4); for (const v of [Q.pel, Q.h[0], Q.h[1], Q.f[0], Q.f[1]]) v.add(o); }
        const qb = qAx(flDir(this.A.yaw, 1, 0, 0, _g4), BMB * (1 - sstep((u - BMH) / .6)), _gq).premultiply(qAx(fwdV(this.A.yaw, _g4), BMR * Math.sin(PI * u), _gq2)); for (const v of [P.h[0], P.h[1]]) v.sub(P.pel).applyQuaternion(qb).add(P.pel); P.pq.premultiply(qb); } }
    // 전환 직후 두 자세를 곧장 섞으면 다리가 상대 다리·몸통을 뚫고 지나갔다(최대 22cm). 그동안 발을 들어 넘기고 골반을 비키고 무릎을 벌린다
    if (this.arc) { const u = (this.t - this.arc.t) / ARC_D, a = this.arc.a; if (u >= 1) this.arc = null;
      else arcApply(this, a, sstep(u / .3) * (1 - sstep((u - .4) / .6))); }
    if (this.swT != null) { const u = (this.t - this.swT) / SWD; if (u >= 1) this.swT = null;
      else { const c = this.swC, e = sstep(u / c.e) * (1 - sstep((u - .4) / .6)), Q = T.tp, P = B.tp, o = flDir(this.A.yaw, c.x * e, c.y * e, 0, _g4); for (const v of [Q.pel, Q.h[0], Q.h[1]]) v.add(o); if (c.ln) Q.sp.multiply(QX(c.ln * e));
        if (c.bx || c.by) { const ob = flDir(this.A.yaw, c.bx * e, c.by * e, 0, _g4); for (const v of [P.pel, P.h[0], P.h[1], P.f[0], P.f[1]]) v.add(ob); } } }
    const tr = this.tr;
    if (tr && tr.def.to !== 'STAND' && this.pos !== 'CLINCH') {
      const def = tr.def, nt = def.swap ? B : T, nb = def.swap ? T : B;
      buildPos(def.to, nt, nb, this.A, this.sT, this.sB);
      const w = .45 * sstep(tr.t);
      nt.tp.toward(this.sT, w); nb.tp.toward(this.sB, w);
      { const q = ARCP[this.pos + '.' + this.role(tr.who) + '.' + def.to + (def.swap ? 's' : '')]; if (q) arcApply(this, q, w / .45); }
      // 위아래가 바뀌는 스윕(브릿지 스윕): 두 자세를 그냥 섞으면 위 선수가 아래 선수 몸통을 뚫고 내려갔다(몸통 겹침 0.3m).
      //   실제로는 아래 선수가 엉덩이를 들어 위 선수를 옆으로 굴려 넘긴다: 위 선수 몸 전체를 옆(스윕 방향)으로 빼면서 살짝 띄운다
      if (def.swap) { const u = sstep(tr.t), L = leftV(this.A.yaw, _g4).multiplyScalar((tr.dir === 'left' ? 1 : -1) * .4 * u); L.y = .12 * Math.sin(PI * u);
        const P = T.tp; P.pel.add(L); for (let i = 0; i < 2; i++) { P.h[i].add(L); P.f[i].add(L); } }
    } else if (tr) {
      const w = sstep(tr.t) * (tr.def.to === 'STAND' ? .12 : .08);
      tr.who.tp.pel.y += w;
    }
    for (const f of [T, B]) {
      const o = this.other(f), gs = f.gs, P = f.tp; let gsExt = 0;
      if (gs) {
        const st = gs.d.st / (.8 + .2 * f.stamF);
        const ext = gs.t < st ? sstep(gs.t / st) : 1 - sstep((gs.t - st) / gs.d.rc); gsExt = ext;
        if (gs.leg) {
          const fw = fwdV(f.yaw, _g1);
          _g2.copy(P.pel).addScaledVector(fw, (this.pos === 'CLINCH' ? .36 : .3) * ext); _g2.y = lerp(P.f[gs.li].y, P.pel.y - .2 + (gs.n === 'hknee' ? .25 : 0), ext);
          P.f[gs.li].lerp(_g2, ext); if (gs.t >= st) P.f[gs.li].y += .4 * ext * (1 - ext); /* 거둘 때 발을 곧장 바닥 자리로 끌면 사이드에서 무릎이 바닥(0.08m)까지 꺼졌다 튀었다(0.15): 발을 살짝 들어 내린다 */ P.kp[gs.li].copy(fw).y = .8;
          // 니킥은 무릎만 드는 게 아니라 엉덩이를 앞으로 밀어 넣고 어깨는 뒤로 젖히며, 클린치면 상대 목을 아래로 끌어당긴다
          if (this.pos === 'CLINCH') {
            P.pel.addScaledVector(fw, .04 * ext); P.sp.multiply(_gq.setFromAxisAngle(XV, -.3 * ext));
            for (let i = 0; i < 2; i++) P.h[i].y -= .06 * ext;
          }
        } else {
          // 잡혀 숙인 채로는 엘보가 머리에 30cm 못 미쳤다: 몸을 세우며 파고들어 친다
          if (this.pos === 'CLINCH' && f === B && gs.n === 'elbow') { gs.sf = .2; P.pel.addScaledVector(fwdV(f.yaw, _g1), .26 * ext); P.sp.multiply(_gq.setFromAxisAngle(XV, -.95 * ext)); }
          gsArm(this, f, o, gs, st, ext);
        }
      }
      // 커버: 손을 얼굴 앞으로. 켜고 끄는 것을 0.12초에 걸쳐 섞는다. 전에는 커버 중 타격을 시작하면 두 손 모두 커버에서 한 프레임에 풀려
      // 손 목표가 0.5~0.6m 건너뛰었다(손 0.20 튐). 치는 손은 뻗는 만큼(ext) 커버에서 빠지고, 다른 손은 커버를 유지한다
      f.cvW = clamp((f.cvW || 0) + ((f.cover ? 1 : -1) * (this.g.dt || 1 / 60)) / .12, 0, 1);
      if (f.cvW > 0) {
        _g1.copy(f.J[J.NOSE]).sub(f.J[J.HEAD]).normalize(); _g2.subVectors(f.J[J.SHL], f.J[J.SHR]).normalize();
        for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, w = sstep(f.cvW) * (gs && !gs.leg && i === gs.li ? 1 - gsExt : 1);
          if (w > 0) P.h[i].lerp(_g3.copy(f.J[J.HEAD]).addScaledVector(_g1, .14).addScaledVector(_g2, s * .07), w); }
      }
    }
    // 손이 상대 머리·몸통 속에 들어가지 않게 표면에서 멈춘다(파운딩 목표가 상대 머리 관절 중심이라 주먹이 머리를 뚫었고,
    // 마운트 아래 선수 손은 위 선수 골반 속 10cm에 있었다). 서브미션(목 조르기 등) 손은 아래에서 따로 덮어쓴다
    for (const f of [T, B]) { const o = this.other(f); for (let i = 0; i < 2; i++) softContact(f.tp.h[i], f.J[SH_IDX[i]], o.J, 1); }
    // 백에서 이어 칠 때 상대 목 너머에 있던 손을 당기면, 표면 제한이 반대편으로 바뀌며 손 목표가 한 프레임에 25cm를 건너뛰었다(팔꿈치 0.1 튐).
    // 치는 손(과 친 뒤 0.15초)의 목표는 골반 기준 속도가 초당 180m/s²보다 빨리 커지지 않게 묶는다
    { const d = Math.min(this.g.dt || 1 / 60, 1 / 30), HM = this.gsHm || (this.gsHm = [0, 1, 2, 3].map(() => ({ p: new V3(), v: 0, t: 9 })));
      for (const f of [T, B]) for (let i = 0; i < 2; i++) { const m = HM[f.idx * 2 + i], h = f.tp.h[i]; m.t = f.gs && !f.gs.leg && f.gs.li === i ? 0 : m.t + d;
        const w = _g1.subVectors(h, f.tp.pel).sub(m.p); let L = w.length(); const mx = (m.v + 180 * d) * d; if (m.t < .15 && L > mx) { h.addScaledVector(w, mx / L - 1); L = mx; }
        m.v = L / d; m.p.subVectors(h, f.tp.pel); } }
    // 맞은 반동(머리·몸통)은 보간이 느려 묻히므로 Fighter.grappleHitSnap에서 관절에 직접 얹는다
    const se = this.subE || this.sub;
    if (se) {
      const A = se.atk, D = se.def, prog = this.sub ? clamp(.74 + .22 * this.sub.x + .04 * Math.sin(this.g.time * 9), .45, 1) : sstep(se.t / se.dur);
      if (se.d.lim === 'neck') {
        _g1.lerpVectors(D.J[J.CHE], D.J[J.HEAD], .45);
        for (let i = 0; i < 2; i++) A.tp.h[i].lerp(_g1, prog * .9);
      } else {
        const ai = 1; _g1.lerpVectors(D.J[EL_IDX[ai]], D.J[HA_IDX[ai]], .5);
        for (let i = 0; i < 2; i++) A.tp.h[i].lerp(_g1, prog * .85);
        D.tp.h[ai].lerp(_g2.copy(A.J[J.CHE]), prog * .5);
      }
      for (let i = 0; i < 2; i++) D.tp.h[i === 1 && se.d.lim !== 'neck' ? 0 : i].lerp(A.J[HA_IDX[i]], .6 * prog);
      const k = this.sub ? 1 : sstep(se.t / se.dur), q = SUBP[this.pos + '.' + this.role(se.atk) + '.' + se.d.n]; subPose(this, se, k); if (q) arcApply(this, q, k, 1);
    }
    const sg = this.struggle();
    if (sg) this.strugglePose(sg);
  }
  // 힘겨루기 몸짓: 이기는 쪽으로 몸이 쏠린다. 거는 쪽이 앞서면 상대를 끌어당기며 몸을 젖히고,
  // 막는 쪽이 앞서면 손으로 상대를 밀어내며 빠져나가려 한다. 둘 다 힘을 주니 미세하게 떨린다.
  strugglePose(sg) {
    const A = sg.atk, D = sg.def, t = this.g.time, ap = A.tp, dp = D.tp;
    const x = clamp(sg.x, -1, 1);
    _g1.subVectors(ap.pel, dp.pel).setY(0);
    if (_g1.lengthSq() < 1e-4) fwdV(D.yaw, _g1); _g1.normalize();
    const win = Math.max(0, x), lose = Math.max(0, -x);
    const sh = Math.sin(t * 23) * .012 * (.4 + Math.abs(x));
    // 애쓰는 몸짓: 자기 막대를 움직이는 세기(스틱)와, 잡거나(거는 쪽) 빠져나가는(막는 쪽) 순간의 힘주기를 1초 남짓한 주기로 들썩이게 한다.
    // 전에는 힘겨루기가 몇 초씩 이어지는 동안 두 선수 자세가 거의 그대로라 멈춘 장면처럼 보였다. 목표가 튀지 않게 모두 서서히 따라간다
    const dt = this.g.dt || 1 / 60, ke = Math.min(1, dt * 8), dk = Math.exp(-dt / .25);
    if (sg._na !== sg.na) { if (sg._na != null) sg._qa = 1; sg._na = sg.na; }
    if (sg._nd !== sg.nd) { if (sg._nd != null) sg._qd = 1; sg._nd = sg.nd; }
    sg._qa = (sg._qa || 0) * dk; sg._qd = (sg._qd || 0) * dk;
    sg._ea = lerp(sg._ea || 0, Math.min(1.3, Math.abs(A.pad.lx || 0) + sg._qa), ke);
    sg._ed = lerp(sg._ed || 0, Math.min(1.3, Math.abs(D.pad.lx || 0) + sg._qd), ke);
    const ea = sg._ea * (.5 + .5 * Math.sin(t * 7.3)), ed = sg._ed * (.5 + .5 * Math.sin(t * 6.1 + 1.7));
    if (sg.kind === 'tr') {
      // 전환: 거는 쪽은 상대 쪽으로 밀어붙이고(아래에서는 엉덩이를 들고), 막는 쪽은 맞받아 밀며 몸을 앞으로 싣는다
      ap.pel.addScaledVector(_g1, -.08 * ea); dp.pel.addScaledVector(_g1, .06 * ed); dp.sp.multiply(QX(.12 * ed));
      if (this.role(A) === 'bot' && this.pos !== 'CLINCH') ap.pel.y += .07 * ea;
    } else {
      // 서브미션: 거는 쪽은 젖히며 조이고, 막는 쪽은 몸을 빼며 비튼다
      ap.sp.multiply(QX(-.14 * ea)); dp.pel.addScaledVector(_g1, -.05 * ed); dp.sp.multiply(QY(.14 * ed));
    }
    if (sg.kind === 'tr') {
      // 전환: 이기는 쪽이 상대 쪽으로 밀고 들어가고, 지는 쪽은 밀려난다
      ap.pel.addScaledVector(_g1, -.1 * win + .12 * lose + sh);
      dp.pel.addScaledVector(_g1, -.07 * win + .04 * lose - sh);
      // 클린치에서는 서로 머리를 맞대고 있어 정면으로 숙이면 머리끼리 5cm까지 박혔다(트립·바디락·백 테이크 힘겨루기에서 몸통·머리 19cm 겹침).
      //   이기는 쪽은 머리를 상대 어깨 옆으로 빼며(옆으로 기울임) 조금만 숙이고, 밀리는 쪽은 상체가 뒤로 젖혀진다
      if (win > 0) { if (this.pos === 'CLINCH') { ap.sp.multiply(QX(.1 * win)).multiply(qAx(ZV, (this.tr && this.tr.dir === 'left' ? -.3 : .3) * win, _gq)); dp.sp.multiply(QX(-.18 * win)); } else ap.sp.multiply(QX(.3 * win)); }
      if (win > 0 && this.role(A) === 'bot' && this.pos !== 'CLINCH') {
        // 아래에서 이기고 있으면 엉덩이를 쓴다: 스윕은 브리지로 위 선수를 띄우고, 탈출·회복은 엉덩이를 옆으로 뺀다(새우빼기)
        if (/스윕/.test(sg.d.n)) { ap.pel.y += .09 * win; dp.pel.y += .07 * win; }
        else { _g2.set(-_g1.z, 0, _g1.x); ap.pel.addScaledVector(_g2, (this.tr && this.tr.dir === 'left' ? -.1 : .1) * win); ap.pel.y += .03 * win; }
      }
      if (lose > 0) { ap.sp.multiply(QX(-.25 * lose)); _g2.copy(A.J[J.CHE]); _g2.y = Math.max(_g2.y, .15); for (let i = 0; i < 2; i++) dp.h[i].lerp(_g2, .5 * lose); }
      return;
    }
    ap.pel.addScaledVector(_g1, .06 * win - .03 * lose + sh);
    dp.pel.addScaledVector(_g1, .04 * win - .07 * lose - sh);
    // 기술 종류(온라인 게스트는 k가 없어 이름으로 정한다)
    const n = sg.d.n, lim = (sg.k && sg.k.lim) || (/초크|^암 트라이앵글$/.test(n) ? 'neck' : 'arm');
    if (win > 0) {
      if (/암바/.test(n)) {
        // 암바: 엉덩이를 들어(브리지) 팔꿈치를 꺾으며 몸을 젖힌다
        ap.pel.y += .08 * win; ap.sp.multiply(QX(-.3 * win));
      } else if (lim === 'neck') {
        // 조르기: 몸을 젖히며 두 손을 자기 가슴 쪽으로 끌어 조인다
        ap.sp.multiply(QX(-.28 * win));
        for (let i = 0; i < 2; i++) ap.h[i].lerp(A.J[J.CHE], .15 * win);
      } else ap.sp.multiply(QX(-.22 * win));
    }
    if (lose > 0) {
      // 막는 쪽이 앞서면 기술에 맞는 방어 손을 쓴다
      if (lim === 'neck') {
        // 목 조르기: 두 손으로 목을 감은 쪽 손목을 잡아 끌어내린다(핸드 파이팅)
        const hd = D.J[J.HEAD], hi = A.J[J.HAL].distanceToSquared(hd) < A.J[J.HAR].distanceToSquared(hd) ? J.HAL : J.HAR;
        _g2.copy(A.J[hi]); _g2.y = Math.max(.12, _g2.y - .05);
        _g3.subVectors(D.J[J.SHR], D.J[J.SHL]).setY(0).normalize();
        for (let i = 0; i < 2; i++) dp.h[i].lerp(_g4.copy(_g2).addScaledVector(_g3, i ? .04 : -.04), .6 * lose);
      } else if (lim === 'arm') {
        // 관절기: 잡힌 팔을 가슴 쪽으로 끌어 굽히고, 다른 손으로 그 손을 맞잡아 버틴다
        _g2.addVectors(A.J[J.HAL], A.J[J.HAR]).multiplyScalar(.5);
        const ti = D.J[J.HAL].distanceToSquared(_g2) < D.J[J.HAR].distanceToSquared(_g2) ? 0 : 1;
        dp.h[ti].lerp(D.J[J.CHE], .3 * lose);
        dp.h[1 - ti].lerp(dp.h[ti], .75 * lose);
      } else {
        _g2.copy(A.J[J.CHE]); _g2.y = Math.max(_g2.y, .15);
        for (let i = 0; i < 2; i++) dp.h[i].lerp(_g2, .35 * lose);
      }
      dp.sp.multiply(QX(-.18 * lose));
    }
  }
}
