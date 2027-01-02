'use strict';
// ---------- 기술 데이터 ----------
// 스탠딩 타격. limb h=손 f=발, lead=리드쪽 팔다리, path: str 직선 / hook / upp / kick 라운드 / front 앞차기
// 킥 전용: pivot 골반 회전(rad), roll 골반 기울임(차는 쪽 엉덩이가 올라감), turn 디딤발 회전(rad, 뒤꿈치가 상대 쪽으로),
//   arm 차는 쪽 팔을 아래·뒤로 휘두르는 정도, bk 상체를 뒤로 젖히는 각(rad), ch 무릎을 접어 올릴 때 발 높이(m), rise 디딤발 앞꿈치로 올라서는 정도,
//   stepx/stepz 뒷발 킥 전에 앞발(디딤발)을 바깥·앞으로 내딛는 거리(m). 내딛은 뒤에 차는 발이 뜬다
//   kw 차는 다리 스프링 세기(기본 95, 짧고 빠른 킥은 더 단단하게), hwin 판정이 켜지는 시점(준비 동작 대비 비율, 기본 .75). 크게 도는 킥은 궤적이 목표 근처를 오래 지나가 늦게 켠다
// st 시동, ac 유효, rc 회수(초). twist=그 쪽 어깨를 앞으로 돌리는 양, pivot=골반 회전, roll=반대로 기울기
//   wide 킥이 옆으로 도는 폭(기본 .68).
//   chain(펀치) 몸 전체로 치기: 뒷발 앞꿈치 회전 → 골반(pivot) → 어깨(twist) → 팔 순서로 출발하고, 팔은 진행도만큼만 뻗는다.
// 데미지(dmg) 기준: 잽 4 = 1.0배. 펀치 연구(힘판·타격 센서)에서 뒷손 스트레이트·훅이 잽의 약 1.4~1.6배 힘을 내고, 스트레이트는 유효 질량이 가장 커서
// 뒷손은 잽의 2배 이상으로 둔다. 킥은 같은 선수의 뒷손 펀치보다 대략 2배 힘을 낸다는 측정이 많아 뒷발 하이킥 17(크로스의 약 2.1배),
// 앞발 킥은 도움닫기와 골반 회전이 짧아 뒷발의 약 75%로 둔다(리드 하이킥 13). 미들킥은 같은 킥이 몸통으로 가므로 14(몸통 피해는 따로 0.5배로 쌓인다).
// 니킥은 체중을 실어 밀어 올리는 기술이라 미들킥에 가깝게 13. 니킥 힘을 직접 잰 논문은 찾지 못해 이 값은 추정이다
// 킥복싱 다운 카운트 한 번의 길이(초). 실제 1초보다 빠르게 센다
const KCNT = .6;
const STR = {
  jab:   { n: '잽', limb: 'h', lead: 1, path: 'str', tgt: 'head', st: .16, ac: .07, rc: .17, dmg: 4, stam: 2.5, stun: 3, lunge: 0.27, pivot: .17, twist: .3, lean: .1, over: .09 },
  cross: { n: '크로스', limb: 'h', lead: 0, path: 'str', tgt: 'head', st: .17, ac: .08, rc: .26, dmg: 8, stam: 4.5, stun: 8, lunge: 0.22, pivot: .5, twist: .38, lean: .15, over: .09, chain: 1 },
  lhook: { n: '리드 훅', limb: 'h', lead: 1, path: 'hook', tgt: 'head', st: .19, ac: .08, rc: .27, dmg: 9, stam: 5.5, stun: 10, lunge: 0.2, pivot: .65, cht: .9, lean: .05, over: .06 }, // pivot: 골반 회전(전에는 0, 상체 비틀기 twist만 .5)
  rhook: { n: '리어 훅', limb: 'h', lead: 0, path: 'hook', tgt: 'head', st: .23, ac: .08, rc: .3, dmg: 11, stam: 6.5, stun: 12, lunge: 0.24, pivot: .65, cht: 1.05, lean: .05, over: .06 }, // 전에는 twist .7만
  lupp:  { n: '리드 어퍼', limb: 'h', lead: 1, path: 'upp', tgt: 'head', st: .19, ac: .08, rc: .27, dmg: 8, stam: 5, stun: 10, lunge: 0.2, pivot: .45, cht: .6, lean: -.05, drop: .06, over: .07 }, // 전에는 twist .3만
  rupp:  { n: '리어 어퍼', limb: 'h', lead: 0, path: 'upp', tgt: 'head', st: .22, ac: .08, rc: .3, dmg: 10, stam: 6, stun: 12, lunge: 0.3, pivot: .55, cht: .95, lean: -.05, drop: .08, over: .07 }, // 전에는 twist .5만
  lkick: { n: '카프킥', limb: 'f', lead: 1, path: 'kick', tgt: 'calf', st: .28, ac: .08, rc: .28, dmg: 6, legx: 1.35, stam: 4.5, pivot: 1.05, roll: .16, lunge: .25, turn: 1.35, arm: .7, bk: .06, ch: .2, rise: .3, hwin: .75 },
  rkick: { n: '로킥', limb: 'f', lead: 0, path: 'kick', tgt: 'leg', st: .3, ac: .1, rc: .34, dmg: 11, stam: 7.5, pivot: 1.4, roll: .2, lunge: 0.18, turn: 1.35, arm: .8, bk: .04, ch: .3, rise: .5, stepx: .07, stepz: .13 }, // ch 0.42면 접어 올릴 때 무릎이 엉덩이 높이로 앞으로 들려 니킥처럼 보였다
  // 뒷발 카프킥: 로킥과 같은 길로 차되 상대 앞다리 종아리를 노린다. 로킥보다 빠르고 가볍다
  rcalf: { n: '뒷발 카프킥', limb: 'f', lead: 0, path: 'kick', tgt: 'calf', st: .3, ac: .09, rc: .34, dmg: 8, legx: 1.35, stam: 6, pivot: 1.4, roll: .2, lunge: .18, turn: 1.35, arm: .8, bk: .05, ch: .3, rise: .3, hwin: .75, stepx: .07, stepz: .13 },
  teep:  { n: '팁 킥', limb: 'f', lead: 1, path: 'front', tgt: 'body', st: .25, ac: .1, rc: .3, dmg: 5, stam: 5, push: 2.4, lunge: 0.06, pivot: .38, roll: .2, twist: -.12, lean: -.15, turn: .15, arm: .45, bk: .2, ch: .42, rise: .3, hwin: 1.1 }, // ch .62면 무릎을 1.21까지 올렸다가 뻗으며 0.2 내리고 회수 때 다시 0.17 올렸다 내려 위아래로 출렁였다
  rbody: { n: '미들킥', limb: 'f', lead: 0, path: 'kick', tgt: 'body', st: .36, ac: .1, rc: .36, dmg: 14, stam: 9, pivot: 1.5, roll: .4, lunge: 0.17, turn: 1.9, arm: 1, bk: .1, ch: .55, rise: 1, hwin: .9, stepx: .08, stepz: .15 },
  lhead: { n: '리드 하이킥', limb: 'f', lead: 1, path: 'kick', tgt: 'head', st: .36, ac: .1, rc: .38, dmg: 13, stam: 9, stun: 21, pivot: 1.15, roll: .52, lunge: 0.24, turn: 1.6, arm: .85, bk: .2, ch: .7, rise: 1, hwin: .93 },
  // 오블리크 킥: 앞발 무릎을 들고 발끝을 바깥으로 돌린 채 뒤꿈치(발바닥)로 상대 앞다리 무릎 위를 아래로 밟듯 찍는다. 전진을 끊는 견제기
  //   lock 맞은 쪽이 잠깐 굳는 시간(초)
  obliq: { n: '오블리크 킥', limb: 'f', lead: 1, path: 'obl', tgt: 'knee', st: .24, ac: .08, rc: .22, dmg: 3.5, stam: 3.5, push: 1.6, lunge: 0.05, pivot: .22, roll: 0, turn: .35, arm: .2, bk: .1, ch: .38, rise: 0, hwin: .6, kw: 180, lock: .35 },
  // 니킥: 뒷다리 무릎을 골반으로 밀어 올린다(어깨는 살짝 뒤, 골반은 앞). 상대가 숙이거나 태클로 들어오면 머리를 노리고, 태클 카운터는 크게 들어간다
  rknee: { n: '니킥', limb: 'f', lead: 0, path: 'knee', tgt: 'body', st: .26, ac: .09, rc: .3, dmg: 13, stam: 6.5, stun: 17, push: 1.2, lunge: 0.24, pivot: .25, roll: 0, turn: .3, arm: 0, bk: .35, ch: .6, rise: .9, hwin: .65, kw: 150 },
  rhead: { n: '헤드킥', limb: 'f', lead: 0, path: 'kick', tgt: 'head', st: .42, ac: .1, rc: .42, dmg: 17, stam: 12, stun: 30, pivot: 1.6, roll: .58, lunge: 0.22, turn: 2.0, arm: 1, bk: .26, ch: .72, rise: 1, hwin: .93, stepx: .09, stepz: .15 },
  // ---- 킥복싱 전용(LT 자리: 킥복싱엔 잡기가 없다) ----
  // 슈퍼맨 펀치: 뒷발로 바닥을 차며 몸을 앞으로 던져 크로스를 꽂는다. 멀리서 들어오고 크지만 빗나가면 몸이 쏠린다
  sman:  { n: '슈퍼맨 펀치', kb: 1, limb: 'h', lead: 0, path: 'str', tgt: 'head', fly: .14, fake: 1, off: .25, st: .34, ac: .08, rc: .3, dmg: 12, stam: 7.5, stun: 13, lunge: 0.55, pivot: .6, twist: .42, lean: .28, over: .09, chain: 1 },
  // 오버핸드: 뒷손을 어깨 위로 크게 돌려 위에서 아래로 내려찍는다(상대 가드 위를 넘는다)
  ovh:   { n: '오버핸드', kb: 1, limb: 'h', lead: 0, path: 'str', ovh: 1, tgt: 'head', st: .25, ac: .08, rc: .3, dmg: 12, stam: 6.5, stun: 14, lunge: 0.26, pivot: .55, twist: .6, lean: .22, over: .07, chain: 1 },
  // 스위치 킥: 앞발로 차는 미들킥(발을 바꿔 디디며 골반을 돌린다). 뒷발 미들보다 빠르고 약하다
  swk:   { n: '스위치 킥', kb: 1, limb: 'f', lead: 1, sw: 1, path: 'kick', tgt: 'body', st: .4, ac: .1, rc: .34, dmg: 11, stam: 8, pivot: 1.15, roll: .35, lunge: 0.22, turn: 1.5, arm: .85, bk: .12, ch: .55, rise: 1, hwin: .9 },
  // 뒷발 팁킥: 뒷다리로 배를 밀어 찬다. 앞발 팁킥보다 멀리 세게 밀어낸다
  rteep: { n: '뒷발 팁킥', kb: 1, limb: 'f', lead: 0, path: 'front', tgt: 'body', st: .28, ac: .12, rc: .32, dmg: 7, stam: 6, push: 3.2, lunge: 0.1, ko: 2.2, pivot: .7, roll: .22, twist: -.5, lean: -.15, turn: .6, arm: .45, bk: .25, ch: .42, rise: .3, hwin: 1.1 },
  // 스피닝 백 피스트: 앞발을 축으로 뒤로 한 바퀴 돌며 뒷손 손등을 옆으로 휘둘러 친다. 크지만 느리고, 빗나가면 등을 보인 채 회수가 길다
  //   s360 몸 전체가 한 바퀴 돈다(앞발 축, 뒷발은 앞발 둘레로 따라 돈다)
  sbf:   { n: '스피닝 백 피스트', kb: 1, s360: 1, limb: 'h', lead: 0, path: 'hook', tgt: 'head', st: .42, ac: .08, rc: .34, dmg: 14, stam: 8, stun: 18, lunge: 0.12, twist: .1, lean: .05, over: .06 },
  // 백 스핀 킥: 앞발을 축으로 반 바퀴 돌아 등을 보인 채 뒷발 뒤꿈치로 몸통을 곧게 찌르고, 회수하며 나머지 반 바퀴를 돈다. 아주 세게 밀어내지만 느리다
  bsk:   { n: '백 스핀 킥', kb: 1, s360: .5, limb: 'f', lead: 0, path: 'back', tgt: 'body', st: .5, ac: .1, rc: .5, dmg: 15, stam: 9, stun: 16, push: 3.0, lunge: 0.08, lean: -.1, turn: 0, arm: .3, bk: .05, ch: .5, rise: .3, hwin: 1 },
  // 점프 앞차기: 앞무릎을 먼저 차올리며 뛰어 공중에서 뒷발로 얼굴을 앞차기한다(궤적은 fighter.js jkFoot). 크고 느려서 빗나가면 비어 있다
  fkick: { n: '점프 앞차기', kb: 1, jump: 1, jk: [.24, .5, .44, .32], limb: 'f', lead: 0, path: 'front', tgt: 'head', fly: .3, st: .52, ac: .1, rc: .46, dmg: 14, stam: 10, stun: 20, push: 2, lunge: .08, ko: 1.6, pivot: .5, roll: .1, twist: -.2, turn: .2, arm: .3, bk: .15, ch: .7, rise: .5, hwin: .9 },
  // 플라잉 니: 뛰어들며 뒷무릎을 올려 친다. 니킥보다 멀리서 들어가고 세다
  fknee: { n: '플라잉 니', kb: 1, jk: [.3, .5, .6, .18], limb: 'f', lead: 0, path: 'knee', tgt: 'body', fly: .2, st: .32, ac: .09, rc: .34, dmg: 16, stam: 9, stun: 22, push: 1.5, lunge: 0.42, pivot: .25, roll: 0, turn: .3, arm: 0, bk: .26, ch: .7, rise: 1, hwin: .7, kw: 150 },
};
for (const k in STR) STR[k].key = k;

const POS_NAME = { CLINCH: '클린치', GUARD: '풀 가드', HALF: '하프 가드', SIDE: '사이드 컨트롤', MOUNT: '마운트', BACK: '백 컨트롤' };
const ARROW = { up: '↑', down: '↓', left: '←', right: '→' };

// 포지션 전환: 오른스틱 플릭으로 시작, 상대가 같은 방향을 플릭하면 막힘
const GT = {
  CLINCH: {
    top: { up: { to: 'HALF', n: '트립 테이크다운', dur: .8, c: 10, td: 1 }, left: { to: 'GUARD', n: '바디락 테이크다운', dur: .65, c: 9, td: 1 }, right: { to: 'BACK', n: '백 테이크', dur: 1.15, c: 13, hw: -.06 }, down: { to: 'STAND', n: '클린치 풀기', dur: .25, c: 2 } },
    bot: { down: { to: 'STAND', n: '클린치 탈출', dur: .55, c: 6 }, up: { to: 'CLINCH', swap: 1, n: '클린치 역전', dur: .7, c: 7 } }
  },
  GUARD: {
    top: { right: { to: 'HALF', n: '가드 패스', dur: .85, c: 8 }, left: { to: 'SIDE', n: '토레안도 패스', dur: 1.1, c: 11 }, up: { to: 'STAND', n: '스탠드업', dur: .7, c: 6 } },
    bot: { right: { to: 'MOUNT', swap: 1, n: '시저 스윕', dur: .95, c: 10, sweep: 1, sw: { x: -.5, y: .2, ln: .9 } }, left: { to: 'BACK', swap: 1, n: '백 테이크', dur: 1.2, c: 12, sweep: 1, hw: -.04 }, up: { to: 'STAND', n: '일어나기', dur: 1.0, c: 9 } }
  },
  HALF: {
    top: { right: { to: 'SIDE', n: '하프 패스', dur: .8, c: 8 }, left: { to: 'MOUNT', n: '마운트 진입', dur: 1.0, c: 10 }, up: { to: 'STAND', n: '스탠드업', dur: .6, c: 5 } },
    bot: { right: { to: 'GUARD', n: '가드 회복', dur: .8, c: 8 }, left: { to: 'HALF', swap: 1, n: '하프가드 스윕', dur: 1.0, c: 10, sweep: 1 }, up: { to: 'STAND', n: '일어나기', dur: 1.1, c: 10 } }
  },
  SIDE: {
    top: { right: { to: 'MOUNT', n: '마운트 진입', dur: .85, c: 9 }, left: { to: 'BACK', n: '백 테이크', dur: 1.0, c: 10, hw: -.05 }, down: { to: 'HALF', n: '하프로 후퇴', dur: .5, c: 3 }, up: { to: 'STAND', n: '스탠드업', dur: .5, c: 4 } },
    bot: { right: { to: 'HALF', n: '하프가드 회복', dur: .85, c: 8 }, left: { to: 'GUARD', n: '가드 회복', dur: 1.1, c: 11 }, up: { to: 'STAND', n: '일어나기', dur: 1.2, c: 12 } }
  },
  MOUNT: {
    top: { right: { to: 'BACK', n: '백 테이크', dur: .8, c: 8, hw: -.03 }, left: { to: 'SIDE', n: '사이드로', dur: .5, c: 3 }, up: { to: 'STAND', n: '스탠드업', dur: .5, c: 4 } },
    bot: { right: { to: 'HALF', n: '엘보-니 탈출', dur: 1.0, c: 18, ds: 2.5 }, left: { to: 'GUARD', swap: 1, n: '브릿지 스윕', dur: 1.1, c: 22, ds: 3, sweep: 1, sw: { y: 0, bx: .8, by: .15, e: .06 } } }
  },
  BACK: {
    top: { right: { to: 'MOUNT', n: '마운트로', dur: .8, c: 8 }, up: { to: 'STAND', n: '스탠드업', dur: .6, c: 5 } },
    bot: { right: { to: 'GUARD', swap: 1, n: '백 탈출', dur: 1.15, c: 12 }, up: { to: 'STAND', n: '일어나기', dur: 1.3, c: 13 } }
  }
};

// 그라운드/클린치 타격 (판정은 추상: 시동이 끝나면 적중, 커버로 감쇄)
const GS = {
  punch: { n: '파운딩', st: .2, rc: .28, stam: 4, zone: 'head' },
  elbow: { n: '엘보', st: .27, rc: .36, stam: 6, zone: 'head' },
  knee:  { n: '니킥', st: .24, rc: .32, stam: 5, zone: 'body', leg: 1 },
  hknee: { n: '머리 니킥', st: .3, rc: .36, stam: 7, zone: 'head', leg: 1 },
};
// 포지션·역할별 데미지 (0이면 사용 불가)
const GS_DMG = {
  CLINCH: { top: { punch: 4, elbow: 7, knee: 8, hknee: 13 }, bot: { punch: 3, elbow: 5, knee: 6, hknee: 0 } },
  GUARD: { top: { punch: 2.4, elbow: 3.6 }, bot: { punch: 2.5, elbow: 4 } },
  HALF: { top: { punch: 5, elbow: 7 }, bot: { punch: 2, elbow: 0 } },
  SIDE: { top: { punch: 6, elbow: 8, knee: 7 }, bot: { punch: 1.5, elbow: 0 } },
  MOUNT: { top: { punch: 6.5, elbow: 8 }, bot: { punch: 1.5, elbow: 0 } },
  BACK: { top: { punch: 6, elbow: 0 }, bot: { punch: 0, elbow: 0 } },
};

// 서브미션: LT + 버튼. lim = neck(초크) | arm(관절)
// 서브미션별 실제 난이도 lv 1(쉬움)~5(어려움). 같은 기술이라도 포지션에 따라 다르다.
// 예) 백에서 RNC는 가장 확률 높은 마무리, 하프가드 아래 키무라는 상대 체중을 이고 걸어야 해서 어렵다.
const SUBS = {
  CLINCH: { top: { Y: { n: '길로틴 초크', lim: 'neck', lv: 4 } }, bot: { Y: { n: '길로틴 초크', lim: 'neck', lv: 5 } } },
  GUARD: { bot: { X: { n: '암바', lim: 'arm', lv: 3 }, Y: { n: '트라이앵글 초크', lim: 'neck', lv: 3 }, A: { n: '키무라', lim: 'arm', lv: 3 }, B: { n: '길로틴 초크', lim: 'neck', lv: 4 } } },
  HALF: { top: { Y: { n: '다스 초크', lim: 'neck', lv: 3 }, A: { n: '키무라', lim: 'arm', lv: 3 } }, bot: { A: { n: '키무라', lim: 'arm', lv: 5 } } },
  SIDE: { top: { X: { n: '키무라', lim: 'arm', lv: 2 }, Y: { n: '암 트라이앵글', lim: 'neck', lv: 3 }, A: { n: '아메리카나', lim: 'arm', lv: 2 } } },
  MOUNT: { top: { X: { n: '암바', lim: 'arm', lv: 3 }, Y: { n: '암 트라이앵글', lim: 'neck', lv: 2 }, A: { n: '아메리카나', lim: 'arm', lv: 2 } } },
  BACK: { top: { Y: { n: '리어 네이키드 초크', lim: 'neck', lv: 1 }, X: { n: '바디 트라이앵글 암바', lim: 'arm', lv: 3 } } },
};
// lv별 보정: hw 거는 쪽 우세도(+클수록 탭 힘이 셈), pr 거는 쪽 탭 힘, er 막는 쪽 탭 힘, stuff 진입 차단 확률 배율, lock 진입 뒤 실제로 잠길 기본 확률
const SUB_LV = [null,
  { hw: .02, pr: 1.08, er: .96, stuff: .5, lock: .32, t: '쉬움' },
  { hw: .01, pr: 1.04, er: .98, stuff: .75, lock: .26, t: '쉬운 편' },
  { hw: 0, pr: 1, er: 1, stuff: 1, lock: .2, t: '보통' },
  { hw: -.01, pr: .96, er: 1.02, stuff: 1.25, lock: .15, t: '어려움' },
  { hw: -.02, pr: .92, er: 1.04, stuff: 1.5, lock: .1, t: '매우 어려움' }];
const subLv = d => SUB_LV[d && d.lv || 3];
const SUB_BTN = { X: BTN.X, Y: BTN.Y, A: BTN.A, B: BTN.B };
