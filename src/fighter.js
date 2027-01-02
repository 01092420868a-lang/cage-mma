const _hkA = new QT(), _hkB = new QT(), _hkC = new QT(), _hkD = new QT();
const FHK = [['hp', 'vhp'], ['hy', 'vhy'], ['hr', 'vhr']];
const MVF = .2, MVO = .3, MVA = .045, MVH = .04, MVB = .9, MVP = .93, MVU = .005, MVD = .022, TDA = 300, KFF = [1.8, .75, .5], GRW = .8, XKD = .3, KFK = [1.5, .82, .3], KFR = [1.8, .78, .2], KFH = [1.8, .78, 0], KFL = [1.8, .88, .5], KTA = .35, LKF = 18, BWS = .75, DKH = .085, DKQ = .15, HFE = .95, FSM = .6, HST = .14, HSG = .35, HSV = .7, HSN = .02, KTW = 2.5, PGC = .04, PVL = .035, PVB = .12, _pvb = new V3(); // 이동 중 통통 튀기: 걸음 늘림, 두 발이 함께 뜨는 비율 상한, 앞질러 딛기 줄임(s), 함께 딛는 시간(s), 세기, 앞발이 떠날 때의 위상, 올라가는·눌리는 높이(m)
'use strict';
// 3차 베지어를 길이 비율 f만큼 간 곳의 매개변수. 매개변수를 그대로 쓰면 조절점 간격에 따라 발이 빨라졌다 느려졌다 한다
const _baL = new Float64Array(17), _baP = new V3(), _baQ = new V3();
function bezArc(A, B, C, D, f) {
  _baQ.copy(A); for (let i = 1; i <= 16; i++) { bez3(A, B, C, D, i / 16, _baP); _baL[i] = _baL[i - 1] + _baP.distanceTo(_baQ); _baQ.copy(_baP); }
  const L = clamp(f, 0, 1) * _baL[16]; let i = 1; while (i < 16 && _baL[i] < L) i++;
  return (i - 1 + (L - _baL[i - 1]) / Math.max(_baL[i] - _baL[i - 1], 1e-6)) / 16;
}
// 페인트(feint): 치는 척 앞어깨와 앞손을 짧게 내밀었다 거둔다. t 걸리는 시간(초), z·y 앞손이 나가는·내려가는 거리(m), tw 앞어깨를 미는 각(rad), dip 무릎을 낮추는 깊이(m), ln 앞으로 숙이는 각, fw 몸이 나가는 거리(m)
//   0: 잽 시늉, 1: 몸통을 노리는 척 낮추기
const FNT = [{ t: .3, z: .15, y: -.02, tw: .2, dip: .015, ln: .05, fw: .05 }, { t: .36, z: .06, y: -.03, tw: .12, dip: .075, ln: .14, fw: .05 }];
const GIN = .2; // 테이크다운으로 넘어질 때 손을 어깨에서 떼어 놓는 제한을 이 시간(초)에 걸쳐 건다: 첫 프레임부터 걸면 가드하던 팔이 11cm 튀었다
const CKP = [.04, .14, .7, .015]; // 체크하려고 든 다리가 로킥에 밀리는 속도: 프레임마다 더해지는 양, 최대(rad/프레임), 떨어진 뒤 프레임마다 남는 비율, 되돌아오는 속도가 프레임마다 늘어나는 양. 한 번에 0.2로 밀리고 떨어지면 바로 멎어 발이 8~11cm 튀었다.
//   되돌리는 것은 내려 딛기 전에 시작한다: 발이 낮아지면 밀린 각도를 높이에 맞춰 지우므로, 남아 있으면 딛는 발이 옆으로 휙 돌아와 7~8cm 튀었다
const CSK = .12; // 몸 전체 펀치: 어깨-손 거리 한계가 늘어나기 시작하는 모서리를 둥글리는 폭(m)
const STK = [.9, .8]; // 뒤처진 발을 일찍 떼는 다리 길이(m), 앞 발과 겹치는 비율
const FMIN = .28; // 걸음을 디딜 때 두 발 사이 최소 거리(m)
// 뒷발 헤드킥을 막는 팔(v0.12.493): at 준비 시간의 이만큼 지나면 올리고, off 회수의 이만큼 지나면 내린다. x·y·z 가슴 기준 손 자리(m), ex·ey·ez 팔꿈치 방향
const HKB = { at: .35, off: .4, x: .17, y: .17, z: .13, ex: .45, ey: -1, ez: .25 };
// ---------- 파이터: 스탠딩 이동, 타격, 태클, 데미지, 다운/KO ----------
const STAND_H = .99, BOB_H = .02, KBK_B = 1.3, KBK_H = 1.4; // BOB_H: 걸음 오르내림 최고 높이(m). KBK_B·KBK_H: 미들킥·하이킥을 찰 때 확보하는 거리(m) // 걸음 오르내림 최고 높이(m)
// 타격 템포: 모든 타격의 준비·회수 시간에 곱한다(1 = moves.js 그대로). 사용자 요청 '박진감 넘치게 스피드하게'로 0.8
const STRIKE_TEMPO = .8;
const KICK_PEN = -.17; // 다리 킥 펴기 상한 여유(m): 목표 표면에서 멈춘다
const UPPER_J = [J.CHE, J.HEAD, J.NOSE, J.SHL, J.SHR, J.ELL, J.ELR, J.HAL, J.HAR];
const TD_UP_J = [J.PEL, J.HIPL, J.HIPR, ...UPPER_J];
const _kg1 = new V3(), _kg2 = new V3(), _kg3 = new V3();
const _tdp1 = new V3(), _tdp2 = new V3(), _tdp3 = new V3(), _tdp4 = new V3(), _tdp5 = new V3();
// 차는 다리는 펀치처럼 즉시 따라가게 두면 단계가 바뀌는 순간(뻗기→회수) 꺾임이 그대로 보여서, 아주 빠른 스프링으로만 다듬는다
// 미들킥(PKB)·헤드킥(PKH) 경로(polPath): 빨라지는 구간, 펴기 시작, 다 펴기, 접은 반경(m), 오르기 시작·끝, 지나치는 비율, 더 펴기(m), 치는 구간 길이 비율, 돌아 나가는 최소 각도(rad)
// PKL 리드 하이킥, PKR 로킥, PKC 카프킥, PKS 스위치 킥
const PKB = [.1, .223, 1.054, .404, .173, 1.096, 1.004, .075, .862], PKH = [.311, .265, 1.076, .412, .003, 1.053, 1, .048, 1.098], PKL = [.423, .335, 1.113, .479, .239, 1.035, 1.002, .075, 1.237, 1.591], PKC = [.3, .2, .78, .32, .285, 1.2, 1.055, 0, 1, 1.8, .17, .65], PKR = [.1, .231, .79, .304, .285, 1.3, 1.13, -.06, .944, 1.204, .22, .58], PKS = [.315, .319, 1.055, .41, .157, 1.218, .95, .079, 1.046, 1.513];
let KICK_W = 95, KICK_SK = 6;
// 회수 중 발 스프링: 판정이 없는 구간이라 조금 늦게 따라가도 된다. 95 그대로면 하이킥 회수 때 발이 초속 14m로 몸 앞을 가로질러 무릎이 튀었다
let KICK_W_RC = 40;
// [초당 회복량, 회복 시작까지 초]. 머리는 정신을 차리는 만큼만 천천히 돌아온다: 예전(3.2/s, 2초 뒤)에는 5초마다 정타를 맞아도 거의 다 회복해서
// 가드 없이 한 라운드에 머리 정타 59대를 맞고도 서 있었다. 실제로는 그 절반 전에 심판이 멈춘다
const REGEN = { head: [1.4, 4], body: [.6, 4], legs: [.35, 3] };
// 스태미나 시스템 켜기/끄기(사용자 요청으로 당분간 꺼 둔다. true로 바꾸면 예전처럼 지친다)
// 스태미나: 최대치 120(전에는 100), 회복은 전보다 1.5배 빠르다. 100 이상이면 성능은 가득 찬 것과 같고, 남는 20은 여유분이다
let STAM_ON = true; const STAM_MAX = 120, STAM_RG = 1.5;
const PERM = { head: .13, body: .25, legs: .25 }; // 맞은 양 중 영구 손상 비율(라운드가 갈수록 맷집이 줄어든다)
let SID = 0;
// 부상 확률(드물게): oblBreak 오블리크 정타 1회당 무릎 꺾임(과부하가 쌓이면 최대 3.5배, 들어오는 체중이면 더),
// subBreak 관절기 마무리 때 탭 대신 관절이 꺾일 확률(과부하에 비례해 커짐), subRate 깊게 걸린 관절기의 초당 과부하
const INJ = { oblBreak: .002, subBreak: .06, subRate: 26 };
const ROCK_T = 4; // 휘청임 지속(초). 맞을 때마다 최소 1.2초로 다시 늘어난다
const PN_D = .75; // 쓰러진 상대를 바로 덮치는 거리(이보다 멀면 먼저 뛰어 들어간다)
const bmp = x => 16 * x * x * (1 - x) * (1 - x);
// 모캡 타격 동작(clipBody·clipArms·clipLimb): CLIN 준비의 이 비율까지 클립으로 넘어가고, CLOUT 회수의 이 비율부터 스탠스로 푼다.
//   CLB 몸통, CLA 나머지 팔·디딤발, CLL 차는 다리가 클립을 따르는 정도, CLQ 준비의 이 비율부터 손발을 상대에게 겨눈다. CN0 팁킥은 이 거리(m)보다 붙으면 클립을 쓰지 않는다(다리가 접힐 자리가 없어 무릎이 뒤집혔다). CHS 같은 손을 바로 이어 칠 때 치는 손의 클립 비율
// 킥 마무리: KHD 맞은 돌려차기를 거두기 시작할 때까지(초), KRW·KRE 회수 초반을 당기는 정도와 발이 닿는 시점(회수 비율), KGT 거둔 뒤 클립을 이어 재생하는 시간(초),
//   CWE·CWA 회수 끝에 남기는 클립 비율(몸통·팔), CLK 킥에서 팔이 클립을 따르는 정도, KGA 그중 가드 손의 비율, HTL 고개가 상체와 같이 기우는 정도, HDW 클립 고개를 따르는 정도
// 연타: 디딤발이 이만큼(m, 찼던 발은 RSL, 다음 킥을 눌러 둔 상태에서 그 킥을 찰 발은 RSN) 벗어나면 고쳐 딛는다, 기다리는 한계(초), 도는·뛰는 기술 뒤 최소로 쉬는 시간(초), 기다리는 동안의 이동 속도 비율
const RSN = .35, RSE = .08, RSL = .2, RST = .4, RSM = .15, RPV = .25;
const _evj = new V3(), _jk1 = new V3(), _jk2 = new V3(), _jk3 = new V3(), SCT = .05, KHD = .02, KRW = .5, KRE = .95, KGT = .45, CWE = .55, CWA = .2, CLK = .9, KGA = .5, HTL = .45, HDW = .6;
// 킥 착지: KLL 디딜 때 엉덩이-발 거리(m, 다리 길이 0.91), KLC 골반을 낮추는 한도(m), KLH·KLO 디딘 뒤 버티고 푸는 시간(초), KSA·KSB 디딤발에서 이만큼 벗어나면 몸을 멈춘다(m)
const KLL = .78, KLC = .14, KLH = .1, KLO = .4, KSA = .1, KSB = .15, KPB = .3; // KPB 거두며 몸을 디딤발 위로 되돌리는 한도(m)
// 카프킥 디딤발의 회전 꼬리: 거두기 시작해 .04초부터 .46초까지 천천히 되돌린다. 전에는 찬 발이 아직 공중인 0.2초 동안 45°를 되돌아 돌았다
const SGA = .4, SGT = .18; // 걸음마다 몸 속도가 출렁이는 비율, 앞서 가는 발이 디딘 뒤 다시 가장 빨라질 때까지(초)
const pvTail = q => q.a * (1 - sstep(clamp((q.t - .04) / .42, 0, 1)));
const HUW = 14, _hu1 = new V3(), _hu2 = new V3(), _hu3 = new V3();
const KVT = .1, KVR = .2, JVT = .05, JVR = .4;
const XH = .25, KDW = .25; // 끊긴 킥 뒤 KDW초 동안은 손이 어깨보다 XH(m) 앞에 와야 펀치를 낸다
// 다 뻗은 다리가 허공에 멈춰 보이던 것: KAC 적중 단계 길이 배율, KXK·KXKS 회수에서 무릎을 다 접는 시점(맞음 / 헛침), KRS 헛친 킥의 회수 초반 당김
const KAC = { d: .6, rhead: .7, lhead: .8 }, KXK = .7, KXKS = { rbody: .5, rhead: .5, swk: .5, rkick: .8 }, KRS = { d: .9, rhead: .6, lhead: .7, rkick: .5 }; // 하이킥은 발이 높아 서두르면 발목이 튀고, 로우킥은 발이 낮아 서두르면 편 다리로 딛는다
const KRM = 1.15; // 돌려차기 발 목표를 엉덩이에서 이보다(m) 멀리 두지 않는다: 멀리서 헛치다 끊기면 2m 앞의 목표 속도로 발이 튀었다
const SFK = 1, SFB = .13, SFL = .62; // 돌려차기 디딤발: 클립 대신 기술의 회전(turn)을 따르는 정도, 발목에서 앞꿈치까지(m), 앞발 킥(뒷발이 디딤발이라 처음부터 35° 더 열려 있다)의 회전 비율
const CHS = .4, GHT = .25, CN0 = .85, CLIN = .4, CLOUT = .35, CLB = .85, CLA = .7, CLL = .9, CLQ = .5;
const _cl1 = new QT(), _cl2 = new QT(), _cl3 = new QT(), _cv1 = new V3(), _cv2 = new V3(), _cv3 = new V3();
const LIMB_J = [J.KNL, J.FTL, J.TOEL, J.KNR, J.FTR, J.TOER, J.ELL, J.HAL, J.ELR, J.HAR];
const _f1 = new V3(), _f2 = new V3(), _f3 = new V3(), _f4 = new V3(), _fc = new V3(), _fc2 = new V3(), _fd = new V3();
const _fb1 = new V3(), _fb2 = new V3(), _fb3 = new V3(), _fb4 = new V3(), _fb5 = new V3(), _fb6 = new V3(), _fb7 = new V3(), _fb8 = new V3();
// 펀치 손 진행도. 준비(0 → .88)와 적중(.88 → 1)의 손 속도를 잇는다: 전에는 준비 끝에서 가장 빠르다가 적중이 시작되는 프레임에 속도가 5분의 1로 꺾여
//   손·팔꿈치가 튀었다(리드 어퍼 0.157, 크로스 0.118). PM은 준비 끝 속도(1이면 평균 속도), 적중 동안은 그 속도에서 부드럽게 멈춘다. off: 손이 늦게 떠나는 만큼
const PM = 1.1;
const punchE = (st, T, off) => {
  if (T < st.st) { const x = clamp((T / st.st - off) / (1 - off), 0, 1); return .88 * ((3 - PM) * x * x + (PM - 2) * x * x * x); }
  const w = clamp((T - st.st) / st.ac, 0, 1), k = clamp(.88 * PM * st.ac / ((1 - off) * st.st * .12), 1, 8); return .88 + .12 * (1 - Math.pow(1 - w, k));
};
const T1s = st => Math.min(1, st.t / (st.st + st.ac * .5)); // 백 피스트 팔 휘두르기 진행(시간 기준: e는 뒤로 갈수록 빨라져 몸 회전이 가장 빠른 순간과 겹쳤다)
const _fcA = new V3(), _fcH = new V3(); // 펀치 접촉 전 손 목표
const _fcK = new V3(); // 하이킥 회수 경로를 엉덩이 쪽으로 옮기는 양
const _fr1 = new V3(); // 딛은 발 닿기: 엉덩이 관절 위치
// p에서 선분 ab 위 가장 가까운 점을 out에 넣는다
function segClosest(p, a, b, out) { out.subVectors(b, a); const L2 = out.lengthSq(), t = L2 > 1e-9 ? clamp(_fb6.subVectors(p, a).dot(out) / L2, 0, 1) : 0; return out.multiplyScalar(t).add(a); }
// 손 목표 h를 상대 관절 oj의 머리(중심에서 .19)·몸통(골반→가슴 선분에서 .21) 표면 밖으로 민다(sh: 자기 어깨, kw: 거는 정도 0~1).
// 들어선 깊이만큼 미는 방향을 바깥(법선)에서 어깨 쪽으로 기울여, 들어서는 순간 위치가 이어지고(옆에서 들어오면 표면을 따라 미끄러진다)
// 정중앙을 겨눈 손은 얼굴 앞에서 멈춘다. 깊이 din은 6cm·tanh(din/6cm)만큼 허용해 몇 cm에 걸쳐 눌리며 멈춘다(딱딱한 벽이면
// 초속 8m 글러브가 한 프레임에 멈춰 팔꿈치가 0.25m 튀었다). 머리·몸통 밀어냄은 원래 점 기준으로 각각 구해 더한다(차례로 하면 번갈아 밀어 떨렸다)
// tl: 어깨(엉덩이) 쪽 기울임 비율. 킥은 1: 가까이서 찬 미들킥 발이 몸통 축을 넘어서며 미는 방향이 뒤집혀 0.25m 튀었다
// 정강이(무릎→발)가 상대 머리·몸통을 뚫고 지나가지 않게 발 목표 f를 민다(k: 지난 프레임 무릎). 발 끝점은 softContact가 맡으므로
// 정강이 가운데 쪽 몇 점만 본다. 그 점이 들어간 깊이를 발까지의 지렛대(1/t)만큼 키워 바깥으로 민다(한 프레임 최대 15cm, 8cm에 걸쳐 눌리며 멈춤: 더 딱딱하게 막으면 발이 튄다). 헤드킥 발이 머리 뒤까지 넘어가
// 정강이가 얼굴을 관통하던 것(발은 표면에서 멈춰도 정강이는 검사하지 않았다)
// 빠른 킥은 한 프레임에 정강이가 머리 중심을 넘어가 버린다(초속 10m면 프레임당 17cm): 미는 방향은 지난 프레임 정강이(k→f0)가 있던 쪽으로 잡고,
// 그쪽 방향으로 잰 거리로 깊이를 구한다(넘어간 경우 R보다 깊다)
const _lw1 = new V3(), _lw2 = new V3(), _lw3 = new V3(), _lw4 = new V3(); // 킥 다리가 상대 몸통을 뚫지 않게 돌리는 계산용(strikePose)
function shinContact(f, k, f0, oj, kw) {
  if (kw <= 0) return f;
  let best = 0; const n = _fb7.set(0, 0, 0), m = _fb8;
  for (const t of [.35, .5, .65, .8]) {
    const p = _fb5.lerpVectors(k, f, t);
    for (let z = 0; z < 2; z++) {
      const c = z ? segClosest(p, _fb1.lerpVectors(oj[J.PEL], oj[J.CHE], .1), _fb2.lerpVectors(oj[J.PEL], oj[J.CHE], .95), _fb3) : oj[J.HEAD], R = z ? .19 : .17;
      const w = _fb4.subVectors(p, c); if (w.lengthSq() >= R * R) continue;
      m.lerpVectors(k, f0, t).sub(c); const ml = m.length(); if (ml < 1e-4) continue; m.multiplyScalar(1 / ml);
      const din = R - w.dot(m); if (din <= 0) continue;
      const q = Math.min(.15, (din - .08 * Math.tanh(din / .08)) / t);
      if (q > best) { best = q; n.copy(m); }
    }
  }
  return best > 0 ? f.addScaledVector(n, best * kw) : f;
}
// 다리 킥(로킥)용: 정강이가 상대 허벅지(엉덩이-무릎, 반지름 0.075)·정강이(무릎-발, 0.055)를 뚫지 않게 발 목표를 민다(내 정강이 0.06 포함).
// 맞으면 킥 목표는 멈추지만 실제 발은 스프링으로 0.08m 뒤처져 따라오다 허벅지 속 목표까지 들어가 0.13m(두 다리 굵기 합 0.135) 파고들었다
const _lc1 = new V3(), _lc2 = new V3();
const _hcv1 = new V3(), _hcv2 = new V3(), _hcv3 = new V3(), _hcv4 = new V3(); // 일어설 때 아래팔이 얼굴을 비키는 계산용
// hd(맞은 뒤): 덜 눌리고 더 세게 민다. 맞기 전부터 이러면 먼 거리에서 덜 맞았다
function legContact(f, k, f0, oj, kw, hd) {
  if (kw <= 0) return f;
  const cap = hd ? .3 /* .16이면 앞으로 밀고 들어온 만큼 다 못 막아 정강이가 허벅지 한가운데까지 들어갔다 */ : .15, sf = hd ? .015 : .03;
  let best = 0; const n = _fb7.set(0, 0, 0), m = _fb8;
  for (const t of [.35, .5, .65, .8, 1]) {
    const p = _fb5.lerpVectors(k, f, t);
    for (const [a, b, R] of [[HIP_IDX[0], KN_IDX[0], .135], [HIP_IDX[1], KN_IDX[1], .135], [KN_IDX[0], FT_IDX[0], .115], [KN_IDX[1], FT_IDX[1], .115]]) {
      const c = segClosest(p, oj[a], oj[b], _lc1);
      const w = _fb4.subVectors(p, c); if (w.lengthSq() >= R * R) continue;
      m.lerpVectors(k, f0, t).sub(c); m.y = 0; const ml = m.length(); if (ml < 1e-4) continue; m.multiplyScalar(1 / ml);
      const din = R - _lc2.copy(w).setY(0).dot(m); if (din <= 0) continue;
      const q = Math.min(cap, (din - sf * Math.tanh(din / sf)) / t);
      if (q > best) { best = q; n.copy(m); }
    }
  }
  return best > 0 ? f.addScaledVector(n, best * kw) : f;
}
function softContact(h, sh, oj, kw, tl = .5) {
  if (kw <= 0) return h;
  const u = _fb4.subVectors(h, sh), ul = u.length(); if (ul < 1e-4) return h;
  u.multiplyScalar(1 / ul);
  const H0 = _fb7.copy(h), w = _fb5, dsum = _fb8.set(0, 0, 0);
  for (let z = 0; z < 2; z++) {
    const c = z ? segClosest(H0, _fb1.lerpVectors(oj[J.PEL], oj[J.CHE], .1), _fb2.lerpVectors(oj[J.PEL], oj[J.CHE], .95), _fb3) : oj[J.HEAD], R = z ? .21 : .19;
    w.subVectors(H0, c); const wl = w.length(); if (wl >= R) continue;
    const din = R - wl; w.addScaledVector(u, -tl * din); const nl = w.length();
    if (nl < 1e-5) continue;
    dsum.add(w.multiplyScalar((R - .06 * Math.tanh(din / .06)) / nl).add(c).sub(H0));
  }
  return h.copy(H0).addScaledVector(dsum, kw);
}
// 가드한 상대의 글러브에 주먹이 막힌다(oj: 상대 관절, st: 직선 펀치면 1). 직선은 글러브 앞면에서 멈추고 훅·어퍼는 글러브 옆면에 걸린다. 닿으면 1을 돌려준다.
// 붙어 있어도 손을 어깨 앞 0.22m보다 안으로 접지 않는다(접으면 손이 50cm 밀려 팔꿈치가 뒤집혔다)
// 팁킥·앞차기: 엉덩이에서 발 목표(f)로 가는 길이 상대 몸통과 만나면 몸 앞에서 4cm에 걸쳐 눌리며 멈춘다. softContact는 목표점만 봐서,
//   목표가 상대 등 뒤에 있으면 닿지 않은 것으로 보고 발이 몸을 통과했다(맞은 팁킥의 절반이 몸통 가운데를 넘었다). 스치는 만큼은 덜 막는다
//   실제 발은 목표보다 5cm쯤 더 나가서, 몸 반지름(0.25)에 맞추면 발목이 몸통 축 8~15cm 앞까지 들어가 발이 배에 묻혔다: 4cm 더 앞(0.29)에서 멈추고, 붙어 있을 때는 엉덩이 앞 0.2m까지 접는다
function pushStop(f, H, oj, kw, R = .29) {
  const u = _fb4.subVectors(f, H), L = u.length(); if (L < .1 || kw <= 0) return; u.multiplyScalar(1 / L);
  const B = .04, d = segDist(H, _fb7.copy(H).addScaledVector(u, 1.6), _fb5.lerpVectors(oj[J.PEL], oj[J.CHE], .1), _fb6.lerpVectors(oj[J.PEL], oj[J.CHE], 1.05)), q = R * R - d * d; if (q <= 0) return;
  const e = Math.max(.2, _sd.c1.distanceTo(H) - Math.sqrt(q)); if (L > e) f.addScaledVector(u, (e + B * Math.tanh((L - e) / B) - L) * sstep(Math.min(1, q / (R * R * .5))) * kw);
}
// 거두는 팁킥 발이 상대 허벅지·정강이 가까이(0.3m, 0.27m) 내려오면 자기 엉덩이 쪽으로 민다. 실제 발이 목표보다 8~10cm 늦어서 넉넉히 잡는다. K: 지난 프레임 무릎
function thighOut(f, H, K, oj, kw) {
  if (kw <= 0) return; const bk = _fb4.set(H.x - f.x, 0, H.z - f.z), bl = bk.length(); if (bl < .05) return; bk.multiplyScalar(1 / bl); let mx = 0;
  for (let j = 0; j < 2; j++) for (let m = 0; m < 2; m++) { const a = m ? oj[KN_IDX[j]] : oj[HIP_IDX[j]], b = m ? oj[FT_IDX[j]] : oj[KN_IDX[j]], r = m ? .27 : .3, d = segDist(_fb7.copy(f).lerp(K, .35), f, a, b); if (d >= r) continue;
    const n = _fb5.subVectors(_sd.c1, _sd.c2), nb = n.x * bk.x + n.z * bk.z; mx = Math.max(mx, -nb + Math.sqrt(Math.max(0, nb * nb + r * r - d * d))); }
  if (mx > 0) f.addScaledVector(bk, Math.min(mx, Math.max(0, bl - .05), .45) * kw);
}
const GFO = .05, GZA = .07, GZB = .06, GMN = .22, GWQ = .15, _gcA = new V3(); // 손목에서 글러브 가운데까지, 멈추기 시작하는 거리, 멈추는 데 쓰는 거리, 어깨에서 손까지 최소(m), 비껴 닿을 때 막는 정도
// 훅·어퍼는 치는 글러브의 가운데(el→ha 방향으로 손목에서 7cm)로 잰다: 손목으로 재면 글러브가 상대 글러브 속으로 5~7cm 들어갔다
//   직선의 GZA, GZB는 글러브 모양(반지름 6.5cm, 손목 앞 16cm)으로 재서 멈췄을 때 잽은 막 닿고 크로스는 3cm 눌리게 맞췄다
// kb: 권투 글러브(두 글러브 반지름 합 R 17cm), 아니면 MMA 오픈 핑거 글러브(13.5cm: 앞으로 4.6cm 짧고 2.5cm 얇다)
function guardStop(h, sh, oj, kw, st, el, ha, kb) {
  if (kw <= 0) return 0; const R = kb ? .17 : .135;
  const u = _fb4.subVectors(h, sh), L = u.length(); if (L < 1e-4) return 0; u.multiplyScalar(1 / L);
  let lim = L, hit = 0; const sum = _fb8.set(0, 0, 0), hg = st ? h : _gcA.subVectors(ha, el).normalize().multiplyScalar(kb ? .07 : .045).add(h);
  for (let i = 0; i < 2; i++) {
    const ax = _fb6.subVectors(oj[HA_IDX[i]], oj[EL_IDX[i]]).normalize(), c = _fb5.copy(oj[HA_IDX[i]]).addScaledVector(ax, GFO);
    // 글러브는 공이 아니라 손목에서 손끝까지 긴 모양이다: 주먹이 지나는 길(직선)이나 주먹(훅)에서 가장 가까운 자리를 가운데로 쓴다
    { const v = _fb7.subVectors(st ? sh : hg, c), k = st ? ax.dot(u) : 0, q = 1 - k * k; c.addScaledVector(ax, clamp(q > .05 ? (v.dot(ax) - (st ? v.dot(u) * k : 0)) / q : 0, 0, .08)); }
    if (st) { const v = _fb7.subVectors(c, sh), t = v.dot(u), q = R * R - v.lengthSq() + t * t; if (q <= 0) continue; const e = Math.max(GMN, t - Math.sqrt(q) - GZA); if (L <= e) continue; if (L > e + GZA - .02) hit = 1; const w = sstep(Math.min(1, q / (R * R * GWQ))); lim = Math.min(lim, L + (e + GZB * Math.tanh((L - e) / GZB) - L) * w); }
    else { const w = _fb7.subVectors(hg, c), d = w.length(); if (d >= R + .015) continue; hit = 1; if (d >= R || d < 1e-4) continue; const din = R - d; w.addScaledVector(u, -.5 * din); const n = w.length(); if (n > 1e-5) sum.add(w.multiplyScalar((R - .03 * Math.tanh(din / .03)) / n).add(c).sub(hg)); }
  }
  { const l = sum.length(); if (l > .12) sum.multiplyScalar((.12 + .04 * Math.tanh((l - .12) / .04)) / l); }
  h.addScaledVector(u, (lim - L) * kw).addScaledVector(sum, kw); return hit;
}
const _fq = new QT(), _fq2 = new QT(), _fq3 = new QT(), _fq4 = new QT(), _fv = new V3();
const mkJ = () => Array.from({ length: NJ }, () => new V3());
// 관성 보간을 거는 관절(팔꿈치·손)과 그 기준 어깨
const IN_J = [J.ELL, J.HAL, J.ELR, J.HAR], IN_S = [J.SHL, J.SHL, J.SHR, J.SHR];
const _FTG = mkJ(), _fpa = new V3(), _fpb = new V3(), _fkp1 = new V3(), _fkp2 = new V3(), _fkp3 = new V3();
// 벡터 a를 b 쪽으로 t만큼: 방향은 구면으로, 길이는 따로 섞는다(원점을 뚫고 지나가지 않는다)
const _smx = new V3(), _smb = new V3();
function sphMix(a, b, t) {
  const la = a.length(), lb = b.length(); if (la < 1e-4 || lb < 1e-4) return a.lerp(b, t);
  a.multiplyScalar(1 / la); _smb.copy(b).multiplyScalar(1 / lb); const an = Math.acos(clamp(a.dot(_smb), -1, 1));
  _smx.crossVectors(a, _smb); if (_smx.lengthSq() < 1e-8) _smx.set(a.y, -a.x, 0); if (_smx.lengthSq() < 1e-8) _smx.set(0, a.z, -a.y);
  return a.applyAxisAngle(_smx.normalize(), an * t).multiplyScalar(lerp(la, lb, t));
}
const _RJ = mkJ(), _rs = Array.from({ length: 9 }, () => new V3()), _rq = Array.from({ length: 9 }, () => new QT()), _rm = new THREE.Matrix4(); // 다운에서 일어서기 계산용
const _FT = mkJ(), _FF = mkJ(), _fc3 = new V3(), _fc4 = new V3(), _fc5 = new V3(), _fc6 = new V3(), _fdr = new V3(), _epg = new V3(), _gk1 = new V3(), _gk2 = new V3(), _gk3 = new V3(); // _gk: 킥 때 가드 손 위치 계산용

// 자세 섞기(jb)에서 팔(팔꿈치·손)은 어깨 기준 상대 위치로 섞는다. 위치로 따로 섞으면 넘어지며 어깨가 손 위를 지나갈 때
// 어깨-손이 0.1m까지 붙어 팔꿈치 방향이 한 프레임에 뒤집혔다(하프 위 0.135). k=0: 섞기 전 목표 자세의 어깨 기준 팔을 기억, k=1: 섞은 어깨에 다시 붙인다
const _jbA2 = new V3(), _jbR = [new V3(), new V3(), new V3(), new V3()], _jbA = new V3(), _jbB = new V3(), _jbQ = new THREE.Quaternion(), _jbI = new THREE.Quaternion();
// 크게 뛰어드는 기술이 앞으로 나갈 수 있는 비율: 발 사이 1.03m까지는 뛰어들 자리가 없다(앞으로 숙인 머리가 상대 머리에 닿는다)
function bigLungeLm(dd, lunge) { return clamp((dd - 1.03) / lunge, .1, 1); } // .95면 1.25~1.5m에서 슈퍼맨 펀치가 팔꿈치 약 100°로 접힌 채 맞았다
const LEG_POL = [J.HIPL, J.KNL, J.FTL, J.TOEL, J.HIPR, J.KNR, J.FTR, J.TOER];
// 엉덩이 기준 벡터 a → b를 원기둥 좌표로 섞는다: 수직축 둘레 각도·수평 거리·높이를 따로. 구면 보간은 두 방향이 거의 정반대면 아래쪽을 거쳐 돌아
//   발이 바닥에 눌려 엉덩이 바로 밑(0.17m)에 오고 무릎이 0.56m 뒤집혔다. 각도 차는 섞는 동안 연속이 되게 지난 값(jb.pd[key]) 쪽으로 2π를 맞춘다
function jbCyl(a, b, p, out, jb, key) {
  const pa = Math.atan2(a.x, a.z), pb = Math.atan2(b.x, b.z); let d = pb - pa; d -= Math.round(d / (2 * PI)) * 2 * PI;
  const pd = jb.pd || (jb.pd = {}); if (pd[key] != null) d += Math.round((pd[key] - d) / (2 * PI)) * 2 * PI; pd[key] = d;
  const ra = Math.hypot(a.x, a.z), rb = Math.hypot(b.x, b.z), r = ra * (1 - p) + rb * p, ph = pa + d * p;
  // 수평 거리가 0에 가까우면 각도가 정해지지 않아 한 프레임에 크게 돌았다(사이드 아래 자세는 무릎을 세워 발이 엉덩이 가까이 온다, 발 0.18m).
  // 짧은 쪽 수평 거리가 0.15m 안이면 수평 성분은 선형 섞기 쪽으로 넘긴다(그쪽은 b에 대해 연속이다)
  const k = 1 - sstep(Math.min(ra, rb) / .15), hx = Math.sin(ph) * r, hz = Math.cos(ph) * r;
  return out.set(hx + (a.x + (b.x - a.x) * p - hx) * k, a.y + (b.y - a.y) * p, hz + (a.z + (b.z - a.z) * p - hz) * k);
}
// 무릎·팔꿈치 방향 t(축 ax에 수직, 길이 1)가 매트에 닿으면(축 가운데 높이 cy, 튀어나온 길이 h) 닿지 않을 만큼 바깥(lf·sd)으로 눕힌다
const _mpU = new V3(), _mpV = new V3();
function matPole(t, ax, cy, h, lf, sd, c = .06) {
  const U = _mpU.set(0, 1, 0).addScaledVector(ax, -ax.y), ul = U.length(); if (ul < .2) return t; U.multiplyScalar(1 / ul);
  const mn = Math.min(.95, (c - cy) / (h * ul)); if (t.dot(U) >= mn) return t;
  const V = _mpV.crossVectors(ax, U), sg = V.dot(lf) * sd < 0 ? -1 : 1; return t.copy(U).multiplyScalar(mn).addScaledVector(V, sg * Math.sqrt(1 - mn * mn));
}
function jbArmRel(Jn, F, k, w) {
  for (let i = 0; i < 2; i++) {
    const S = SH_IDX[i], E = EL_IDX[i], H = HA_IDX[i];
    if (k === 0) { _jbR[i * 2].subVectors(Jn[E], Jn[S]); _jbR[i * 2 + 1].subVectors(Jn[H], Jn[S]); }
    else for (const [j, r] of [[E, _jbR[i * 2]], [H, _jbR[i * 2 + 1]]]) {
      // 방향은 구면 보간, 길이는 선형: 그냥 섞으면(위치 보간과 같다) 두 방향이 크게 다를 때 길이가 줄어 팔이 접혔다
      const a = _jbA.subVectors(F[j], F[S]), la = a.length(), lb = r.length();
      if (la < 1e-4 || lb < 1e-4) continue;
      a.multiplyScalar(1 / la); _jbB.copy(r).multiplyScalar(1 / lb);
      // 거의 반대 방향이면 돌 축이 정해지지 않아 위치 보간을 쓴다. 경계에서 한 번에 바꾸면 손이 0.25m 튀어서(사이드 아래 섞기)
      // -0.98부터 -0.83까지 위치 보간 → 구면 보간으로 서서히 넘어간다
      // 한쪽 팔이 거의 다 접혀 손이 어깨 0.1m 안에 있으면 그 방향이 손의 작은 움직임에도 크게 돌아, 구면 보간한 손이 한 프레임에 0.4m 튀었다
      // (테이크다운으로 넘어지며 사이드 위로 섞일 때). 어깨-손 거리 0.08~0.25m에서 위치 보간으로 서서히 넘어간다
      const dt = a.dot(_jbB), c = sstep((dt + .98) / .15) * sstep((Math.min(la, lb) - .08) / .17); if (c <= 0) continue;
      _jbQ.setFromUnitVectors(a, _jbB); _jbQ.slerp(_jbI, 1 - w);
      _jbA2.copy(a.applyQuaternion(_jbQ)).multiplyScalar(la + (lb - la) * w).add(Jn[S]); Jn[j].lerp(_jbA2, c);
    }
  }
}
const HK_REF = [.66, .2]; // 헤드킥 반사 가드 확률 [사람, CPU] (hkGuard)
// 킥 디딤 무릎: 차는 발이 뜨는 동안 KLOAD(m)만큼 눌렀다가, 골반이 돌며 KEXT(m)만큼 펴고 선다.
//   모캡 돌려차기는 68°까지 굽혔다가 맞는 순간 41°로 편다. 전에는 거꾸로 36°에서 58°로 점점 주저앉으며 찼다
const AHL = .3, LSR = .88, LND = 16; // 반대 발이 공중일 때 디딤발 걸음 높이 배율, 그때 먼저 걸음을 떼는 다리 길이(m), 뜬 채 남은 디딘 발이 내려가는 빠르기
const ADL = .45; // 끊긴 킥 다리를 접어 들이는 길이(m)
const _kpb = new V3();
const SPIN_R = .1; // 백 피스트 회전을 붙이는 구간(비율)
const ARM_MIN = .2; // 관성 보간 중이나 펀치 준비 중에 손이 어깨에 다가갈 수 있는 최소 거리(m)
const KLOAD = .07, KEXT = .085;
// 골반이 도는 만큼 골반을 더 올려 디딤다리를 편다(m): KUP 모든 킥, KUC 골반 높이를 클립에서 가져오는 킥에 더.
//   모캡은 맞는 순간 디딤 무릎이 19~45°인데 게임은 40~60° 굽힌 채 끝까지 버텨 주저앉아 차는 것 같았다
const KUP = .03, KUC = .06;
const PSI = .12; // 서서 치는 잽·크로스에서 앞발을 내딛는 거리
const TPF = .5; // 앞발 팁킥 디딤발이 클립 발끝 방향을 따르는 비율: 다 따르면 바깥으로 82°까지 돌아갔다
// 백 스핀 킥(태권도 뒤차기 순서: 돌며 무릎 접기 → 어깨 너머로 보기 → 뒤꿈치를 곧게 밀기 → 같은 선으로 다시 접기 → 마저 돌아 딛기)
//   자세: 숙이기 시작(준비 비율), 풀기 시작·끝(회수 비율), 골반 숙임, 가슴을 도로 세우는 양, 가슴 비틀기, 고개 돌림(rad), 팔꿈치 내림
const BSK0 = .35, BSK2 = 0, BSK3 = .6, BSKP = 1.05, BSKS = .3, BSKT = .65, BSKH = 2.2, BSKE = 1.5, BSKO = 1;
//   회전: 반 바퀴를 마치는 때(준비 비율), 나머지 반 바퀴를 시작하는 때(회수 비율). 거리: BSKD m보다 가까우면 모자란 만큼(최대 BSKM) 디딤발을 물린다(준비의 BSKQ 동안)
const BSKR = .75, BSKU = .25, BSKD = 1.6, BSKM = .6, BSKQ = .75;
//   발: 다 접는 때·밀기 시작(준비 비율), 맞은 뒤 더 뻗는 양, 노리는 높이(골반 0~가슴 1), 다시 다 접는 때·딛기 시작(회수 비율), 엉덩이~발 최소 거리
const BSKW = .5, BSKX = .5, BSKF = .3, BSKA = .35, BSKV = .5, BSKL = .5, BSKN = .43;
//   접는 자리(골반 아래로, 앞으로 m): 차기 전, 거둘 때
const BSKc = .32, BSKz = .2, BSKC = .48, BSKZ = .05;
// 스피닝 백 피스트: 먼저 도는 고개(rad)와 다 도는 때(준비 비율), 두 발 최소 간격(m)과 부드럽기
const SBFH = 1.6, SBFU = .9, SBFG = .33, SBFW = .09, SBFR = 5;
const _bk1 = new V3(), _bk2 = new V3();
function kickLoad(st) { return st.ph === 0 ? Math.sin(PI * clamp(st.t / st.st / .7, 0, 1)) ** 2 : 0; }
// ---------- 킥복싱 다운: 바디를 맞으면 웅크리며 무릎부터 주저앉고, 일어날 때는 한쪽 무릎을 꿇고 8까지 쉰다 ----------
const _kq = new QT(), _ke = new THREE.Euler(0, 0, 0, 'YXZ'), _kv = new V3(), _kf = new V3(), _kl = new V3(), _KP = new Pose(), _KK = new Pose(), _KH = new Pose(), _KJ = mkJ();
// 골반 기울기 a, 허리 b, 목 c(모두 앞으로 +)로 몸통 자세를 정한다
function kTorso(P, yaw, a, b, c, tw = 0) { P.pq.setFromEuler(_ke.set(a, yaw, 0, 'YXZ')); P.sp.setFromEuler(_ke.set(b, tw, 0, 'YXZ')); P.nk.setFromEuler(_ke.set(c, -tw * .6, 0, 'YXZ')); }
// 가슴에서 본 위치(왼쪽, 위, 앞)를 세계 좌표로
function kChest(P, x, y, z, out) { _kq.copy(P.pq).multiply(P.sp); return out.set(0, DIM.spine, 0).applyQuaternion(_kq).add(P.pel).add(_kv.set(x, y, z).applyQuaternion(_kq)); }
// 래그돌과 같은 모양(p, start, step)으로 쓰는 바디 다운: 0.15초쯤 서서 몸을 접다가 무릎이 풀려 두 무릎으로 떨어지고, 한 손은 옆구리를 감싸고 한 손은 바닥을 짚는다
class KneelRag {
  constructor() { this.p = mkJ(); this.e = mkJ(); this.K = [0, 1, 2, 3].map(() => new Pose()); this.t = 0; }
  start(f, leg) {
    this.leg = !!leg; if (leg) return this.startLeg(f, leg);
    const [A, B, C, D] = this.K, yaw = f.yaw, fw = fwdV(yaw, _kf), lf = leftV(yaw, _kl); this.t = 0; A.copy(f.pose);
    const rr = _f1.subVectors(A.f[0], A.f[1]).dot(fw) > 0 ? 1 : 0; // 뒷발
    const bx = A.f[rr].x + fw.x * .22 - lf.x * (rr ? -1 : 1) * .15, bz = A.f[rr].z + fw.z * .22 - lf.z * (rr ? -1 : 1) * .15;
    B.copy(A); B.pel.y -= .1; B.pel.addScaledVector(fw, -.05); kTorso(B, yaw, .25, .5, .1);
    for (const [P, y, a, b, c] of [[C, .5, .3, .55, .15], [D, .4, .72, .5, .3]]) {
      P.copy(A); P.pel.set(bx, y, bz); kTorso(P, yaw, a, b, c, P === D ? -.18 : 0);
      for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; P.f[i].set(bx, .09, bz).addScaledVector(fw, -.22).addScaledVector(lf, sd * .15); P.kp[i].copy(fw).addScaledVector(lf, sd * .35).setY(-.4); P.td[i].copy(fw).multiplyScalar(.5).setY(-.6); }
    }
    for (const P of [B, C, D]) for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; // 오른손은 간(오른쪽 옆구리), 왼손은 배 → 바닥
      kChest(P, i ? -.12 : .06, -.27, .17, P.h[i]); P.ep[i].copy(lf).multiplyScalar(sd * .8).addScaledVector(fw, -.4).setY(-.3);
      if (P === D && !i) { kChest(P, 0, 0, 0, P.h[0]).addScaledVector(fw, .1).addScaledVector(lf, .2).setY(.06); P.ep[0].copy(lf).multiplyScalar(.6).addScaledVector(fw, -.7).setY(.1); } }
    solvePose(A, _KJ); for (let j = 0; j < NJ; j++) this.e[j].subVectors(f.J[j], _KJ[j]); // 맞는 순간 보이던 관절과의 차이는 0.15초쯤에 걸쳐 푼다
    this.step(0);
  }
  // 다리 다운: 맞은 다리가 꺾이며 그쪽 뒤로 엉덩방아를 찧고, 한 손은 뒤를 짚고 한 손은 맞은 허벅지를 잡는다. 정신은 있어 고개를 든다
  startLeg(f, leg) {
    const [A, B, C, D] = this.K, yaw = f.yaw, fw = fwdV(yaw, _kf), lf = leftV(yaw, _kl); this.t = 0; A.copy(f.pose);
    const k = f.J[J.KNL].distanceTo(leg) < f.J[J.KNR].distanceTo(leg) ? 0 : 1, sk = k ? -1 : 1, o = 1 - k; // 맞은 다리
    B.copy(A); B.pel.y -= .16; B.pel.addScaledVector(lf, sk * .07).addScaledVector(fw, -.05); kTorso(B, yaw, .15, .35, .1, sk * .15);
    C.copy(A); C.pel.y = .46; C.pel.addScaledVector(lf, sk * .13).addScaledVector(fw, -.32); kTorso(C, yaw, .05, .4, .05, sk * .2);
    D.copy(A); D.pel.y = .135; D.pel.addScaledVector(lf, sk * .16).addScaledVector(fw, -.56); kTorso(D, yaw, -.42, .32, .12, sk * .22);
    for (const P of [B, C, D]) {
      const m = P === D ? 1 : P === C ? .6 : .1;
      for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1, z = _f1.subVectors(A.f[i], D.pel).dot(fw), x = _f1.dot(lf), z1 = clamp(z, i === k ? .62 : .3, i === k ? .76 : .5), x1 = sd * clamp(sd * x, .1, .26);
        P.f[i].lerp(_f2.copy(D.pel).addScaledVector(fw, z1).addScaledVector(lf, x1).setY(.07), m); P.kp[i].copy(fw).multiplyScalar(.5).addScaledVector(lf, sd * (i === k ? .35 : .2)).setY(i === k ? .5 : .9); P.td[i].copy(fw).addScaledVector(lf, sd * .3).setY(i === k ? .5 * m : -.1); }
      if (P === B) continue;
      P.h[o].copy(P.pel).addScaledVector(fw, P === D ? -.3 : -.16).addScaledVector(lf, -sk * .3).setY(P === D ? .05 : .5); P.ep[o].copy(fw).multiplyScalar(-.7).addScaledVector(lf, -sk * .4).setY(.2);
      P.h[k].copy(P.pel).addScaledVector(fw, .27).addScaledVector(lf, sk * .14).setY(P === D ? .34 : .6); P.ep[k].copy(lf).multiplyScalar(sk * .8).setY(-.5);
    }
    solvePose(A, _KJ); for (let j = 0; j < NJ; j++) this.e[j].subVectors(f.J[j], _KJ[j]);
    this.step(0);
  }
  step(dt) {
    this.t += dt; const t = this.t, [A, B, C, D] = this.K, P = this.P || (this.P = new Pose()), q = clamp((t - (this.leg ? .06 : .16)) / (this.leg ? .4 : .46), 0, 1), k2 = q * q * (2.2 - 1.2 * q);
    P.copy(A).toward(B, sstep(t / (this.leg ? .2 : .3))).toward(C, k2).toward(D, this.leg ? sstep((t - .22) / .48) : sstep((t - .5) / .6));
    for (let i = 0; i < 2; i++) P.f[i].y += Math.sin(PI * k2) * Math.min(.07, .2 * Math.hypot(A.f[i].x - C.f[i].x, A.f[i].z - C.f[i].z)); // 앞발은 살짝 들어 뒤로 끈다
    if (t > 1.1) P.pel.y += .006 * Math.sin((t - 1.1) * 5); // 거친 숨
    P.pq.normalize(); solvePose(P, this.p); const x = Math.exp(-t / .06) * (1 + t / .06); if (x > .002) for (let j = 0; j < NJ; j++) this.p[j].addScaledVector(this.e[j], x);
  }
}

// 타격음 종류(audio.js hit): 0 글러브-머리, 1 글러브-몸, 2 다리 킥, 3 미들킥, 4 밀어 차기·뒤차기, 5 무릎, 6 머리 킥
const sndK = (d, z) => d.limb === 'h' ? (z === 'head' ? 0 : 1) : d.path === 'knee' ? 5 : d.path === 'kick' ? (z === 'legs' ? 2 : z === 'body' ? 3 : 6) : z === 'head' ? 6 : 4;
const _wq = new QT();
// 가드 브레이크: 막은 공격의 데미지 1마다 차는 양(발·손), 줄기 시작하는 시간(초), 초당 주는 양, 벌어진 시간, 못 움직이는 시간, 다음 게이지가 차기까지 쉬는 시간
const GB = { kick: .035, punch: .031, wait: 1.6, dec: .22, dur: .5, lock: .38, safe: 2.5 };
// 퍼펙트: 가드를 누른 지 이 시간(초) 안에 쳐 낸 패리, 피하기 시작한 지 이 시간 안에 머리로 온 공격이 이 거리(m) 안을 스쳐 지나간 슬립
const PF = { parry: .075, slip: .34, near: .42 };
// 절뚝임: 골반이 꺼지는 양(m), 상체가 기우는 양(rad). 값은 추정
const LMP = [.1, .3];
const DSHT = .1; // 대시가 빨라지는 시간(초)
class Fighter {
  constructor(g, idx, o) {
    this.g = g; this.idx = idx; this.name = o.name; this.col = o.col; this.css = o.css;
    this.pad = Input.kb; this.ai = null;
    this.mq = new Mannequin(g.scene, o.col, idx);
    this.J = mkJ(); this.Jp = mkJ(); this.jb = null;
    this.pose = new Pose(); this.tp = new Pose(); this.rag = this.prag = new Ragdoll();
    this.pv = new PoseVel(); this.swm = { sw: [new V3(), new V3(), new V3(), new V3()], sk: [1, 1, 1, 1] }; this.swm.sw[0].av = this.swm.sw[1].av = 0; // 스프링 속도, 팔꿈치·무릎 방향 기억
    this.pos = new V3(); this.vel = new V3(); this.yaw = 0; this.stance = 1;
    this.ft = [0, 1].map(() => ({ p: new V3(), a: new V3(), b: new V3(), t: 1, d: .16 }));
    this.lean = { x: 0, y: 0 };
    this.flk = { hp: 0, hy: 0, hr: 0, sp: 0, br: 0, by: 0, vbr: 0, vby: 0, vhp: 0, vhy: 0, vhr: 0, vsp: 0, px: 0, pz: 0, vpx: 0, vpz: 0 }; this.acc = new V3(); this.pvel = new V3();
    this.resetMatch();
  }
  get opp() { return this.g.F[1 - this.idx]; }
  get stamF() { return clamp(this.stam / 100, 0, 1); }
  // 스태미나(지침)는 STAM_ON으로 켜고 끈다. 끄면 소모·회복 코드는 그대로 돌지만 읽을 때는 늘 가득(STAM_MAX)이다
  get stam() { return STAM_ON ? this._st : STAM_MAX; } set stam(v) { this._st = v; }
  get stamMax() { return STAM_ON ? this._sm : STAM_MAX; } set stamMax(v) { this._sm = v; }
  resetMatch() {
    this.hp = { head: 100, body: 100, legs: 100 }; this.stamMax = STAM_MAX; this.stam = STAM_MAX;
    this.cap = { head: 100, body: 100, legs: 100 }; this.lastHit = { head: 9, body: 9, legs: 9 };
    this.stats = { thr: 0, land: 0, lh: 0, lb: 0, ll: 0, dmg: 0, td: 0, tda: 0, kd: 0, sub: 0, sweep: 0, blk: 0, chk: 0 }; // blk 가드로 막은 타격, chk 정강이로 막은 로우킥
    this.weak = { neck: 0, arm: 0 }; this.stance = 1;
    // 부상: br 멍(몸통, 왼·오른다리, 왼·오른팔), jt 관절 과부하(왼·오른무릎, 왼·오른팔꿈치, 왼·오른어깨), 0~100. 경기 내내 남는다
    this.inj = { br: [0, 0, 0, 0, 0], jt: [0, 0, 0, 0, 0, 0], wn: {} }; this.brk = -1;
  }
  place(x, z, yaw) {
    this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.gsb = null; this.cnY = null; this.cnA = this.gsr = this.gsw = this.cnR = 0;
    this.state = 'stand'; this.strike = null; this.buf = null; this.sh = null; this.gr = null; this.gs = null;
    this.stun = 0; this.rockT = 0; this.rockS = 9; this.stumT = 0; this.stumX = 0; this.stumZ = 0; this.block = false; this.cover = false;
    this.rtT = 9; this.ltT = 9; this.chkT = 0; this.chkD = .45; this.chkLi = 0; this.slipT = 9; this.gbG = 0; this.gbW = 9; this.gbT = 0; this.hrL = null; this.lgE = 0; this.gbK = 0; this.gbI = 0; this.pfT = 0; this.prevLm = 0; this.dashCd = 0; this.lockT = 0; this.sprawlLock = 0; this.sprw = false;
    this.downT = 0; this.kdRound = 0; this.counterT = 0; this.rsT = 0; this.rsF = [false, false]; this.unans = 0; this.unansT = 0; this.subDefLock = 0; this.riseT = 0; this.pnT = 0; this.jb = null; this.tapAx = null; this.tapT = 0; this.wnK = this.wnS = this.lsK = 0; this.wnA = this.wnY = this.wnB = null; this.tapLim = null;
    this.lndT = 9; this.lndW = this.lowS = 0; // 비워 두면 첫 킥을 디딜 때까지 lkw가 NaN이라 골반을 디딘 발에 맞춰 낮추지 못했다
    this.lean.x = this.lean.y = 0; for (const k in this.flk) this.flk[k] = 0; this.hrc = this.hr0 = this.hrV = null; this.hrw = 1;
    this.arcQ = null; this.elR = null; this.inNew = false; this.inE = this.inD = 0; // 차던 중에 라운드가 끝나면 끊긴 팔의 보간이 남아 새 자리로 끌려왔다
    // 무릎·팔꿈치·발끝 방향 기억도 지운다: 새 라운드가 같은 자리에서 시작되면 지난 자세의 방향이 남아 무릎을 0.3m 비틀었다
    if (this.swh) this.swh.fill(false); if (this.swo) this.swo.fill(false); if (this.tdh) this.tdh[0] = this.tdh[1] = false; this.rtdOn = false; this.sbT = 0; this.kdOk = false;
    // 지난 라운드·경기의 움직임 기억(골반 속도·가속, 가드 섞기, 들썩임, 손 흔들림 타이머, 팔꿈치·무릎 방향 기억, 거리)도 지운다.
    //   남아 있으면 새 라운드 첫 자세가 지난 장면(예: 거리 1.1m의 붙은 가드)에서 출발해 매번 달라졌고, 같은 시드로 돌려도 첫 프레임부터 손이 5cm 달랐다
    this.acc.set(0, 0, 0); this.pvel.set(0, 0, 0); this.inr = this.dsh = null; this.bnc = 0; this.hopO = this.hopG = null; this.gdk = null; this.lgh = 0; this.gbk = 0; this.gk = 0; this.gkb = 0; this.dist = 3; this.hbT = 0; this.hsA = null; this.hjT = null; this.hjP = null; this.hl = null; this.pkk = false; this.pst = null; this.kdp = null; this.Jpp = null; this.hlf = 125; this.bhw = 0; this.bhOn = false; this.swv = null; this.tdv = null;
    for (const v of this.swm.sw) v.set(0, 0, 0); this.swm.hf = null; this.swm.sk.fill(1); this.swm.sw[0].av = this.swm.sw[1].av = 0;
    this.initFeet();
    this.buildStand(); this.pose.copy(this.tp); this.pv.zero(); solvePose(this.pose, this.J);
    for (let i = 0; i < NJ; i++) this.Jp[i].copy(this.J[i]);
  }
  footLocal(i) { // 스탠스상 발 위치(로컬)
    const s = i === 0 ? 1 : -1, lead = s === this.stance;
    const k = .72 + .28 * clamp(this.hp.legs / 100, 0, 1); // 다리가 상하면 보폭이 줄어든다
    const GS = this.gsb || GSTANCE[this.gsr ? 'rest' : !this.gst || this.gst === 'base' ? 'std' : this.gst], f = lead ? GS.fLead : GS.fRear; const o = this.hopG; return [s * (f[0] + (this.cnR > 0 ? .07 : 0)) + (o ? o[0] : 0), f[1] * k + (o ? o[1] : 0)]; // 스탠스의 발 위치(기본: 옆 31cm, 앞뒤 51cm). 바꾸는 중에는 섞인 값
  }
  initFeet() {
    for (let i = 0; i < 2; i++) { const [x, z] = this.footLocal(i); fl(this.pos.x, this.pos.z, this.yaw, x, .07, z, this.ft[i].p); this.ft[i].a.copy(this.ft[i].p); this.ft[i].b.copy(this.ft[i].p); this.ft[i].t = 1; this.ft[i].d = .16; this.ft[i].air = false; }
  }
  tick(dt) {
    this.rtT += dt; this.ltT += dt; this.slipT += dt; this.dashCd -= dt; this.lockT -= dt; this.sprawlLock -= dt; this.counterT -= dt; this.pfT -= dt;
    this.gbT -= dt; this.gbI -= dt; this.gbW += dt; if (this.gbW > GB.wait) this.gbG = Math.max(0, this.gbG - GB.dec * dt); // 가드 게이지: 잠깐 안 막으면 줄어든다
    this.rockT -= dt; this.rockS += dt; this.riseT -= dt; this.unansT -= dt; this.subDefLock -= dt;
    if (this.unansT <= 0) this.unans = 0;
    const p = this.pad;
    if (p.pressed(BTN.RT)) { this.rtT = 0;
      // 다리 킥이 들어오는 중에 가드를 누르면 앞다리를 들어 정강이로 받는다(체크). 판정(0.3초 안)과 같은 창이다
      const os = this.opp && this.opp.strike; if (os && os.ph < 2 && os.d.limb === 'f' && (os.tgt === 'leg' || os.tgt === 'calf') && this.state === 'stand' && !this.strike) this.startCheck(); }
    this.chkT -= dt; if (this.hsT > 0) this.hsT -= dt;
    if (p.pressed(BTN.LT)) this.ltT = 0;
    this.stun = Math.max(0, this.stun - (this.rockT > 0 ? 3 : 6) * (.5 + .5 * clamp(this.hp.head / 100, 0, 1)) * dt); // 머리가 상할수록 충격이 늦게 가신다
    // 자연 회복: 마지막 피격 후 잠시 뒤부터 회복. 영구 손상(cap)까지만 돌아온다
    for (const z in REGEN) {
      this.lastHit[z] += dt;
      if (this.lastHit[z] > REGEN[z][1] && this.hp[z] > 0 && !(this.state === 'ko' || this.state === 'tapped')) this.hp[z] = Math.min(this.cap[z], this.hp[z] + REGEN[z][0] * dt);
    }
    const f = this.flk, K = 170, C = 17;
    // 맞은 고개는 돌아갈 때 빠르고 돌아올 때 느리다: 돌아가는 동안만 시간을 1.4배로, 돌아올 때는 0.9배로 흐르게 한다(최대 각은 전과 비슷하게 1.25배로 메운다).
    //   전에는 0.15초에 걸쳐 천천히 돌아(초속 3~9rad) 맞은 것이 물렁해 보였다. 럭비·복싱 충격을 본뜬 머리 모형 낙하 시험은 초속 11~41rad이다
    for (const [q, v] of FHK) { const go = f[q] * f[v] >= 0, h = dt * (go ? 1.4 : .9); f[v] += (-K * f[q] - C * f[v]) * h; f[q] += f[v] * h * (go ? 1.25 : 1); }
    f.vsp += (-K * f.sp - C * f.vsp) * dt; f.sp += f.vsp * dt;
    f.vbr += (-110 * f.br - 13 * f.vbr) * dt; f.br += f.vbr * dt; f.vby += (-110 * f.by - 13 * f.vby) * dt; f.by += f.vby * dt; // 막은 힘에 상체가 기울고(br) 도는(by) 정도: 0.15초에 가장 크고 0.4초면 돌아온다
    // 맞으면 골반(무게중심)이 맞은 방향으로 밀렸다가 덜 감쇠된 스프링처럼 몇 번 흔들리며 돌아온다
    if (this.gdk) for (const b of this.gdk) { b.v.addScaledVector(b.p, -260 * dt).multiplyScalar(Math.max(0, 1 - 22 * dt)); b.p.addScaledVector(b.v, dt); }
    f.vpx += (-95 * f.px - 9 * f.vpx) * dt; f.px += f.vpx * dt; f.vpz += (-95 * f.pz - 9 * f.vpz) * dt; f.pz += f.vpz * dt;
    // 관성: 몸의 가속도(부드럽게 걸러서)를 기억해 두고 자세를 기울이는 데 쓴다
    if (dt > 0) { _f5.subVectors(this.vel, this.pvel).multiplyScalar(1 / dt); _f5.y = 0; if (_f5.lengthSq() > 900) _f5.setLength(30); this.acc.lerp(_f5, kexp(9, dt)); }
    this.pvel.copy(this.vel);
    this.stam = clamp(this.stam, 0, this.stamMax);
  }
  update(dt) {
    this.k60 = clamp(dt * 60, .05, 2); this.swm && (this.swm.k60 = this.k60); // 프레임당 정한 한도를 실제 시간에 맞춘다
    this.tick(dt);
    const S = this.state;
    if (S === 'down') return this.updateDown(dt);
    if (S === 'ko') { this.rag.step(dt, this.g.time); return; }
    if (S === 'tapped') { this.buildTapped(dt); return; }
    if (S === 'grapple') return;
    this.updateStand(dt);
  }
  canAct() { return this.g.canAct() && this.lockT <= 0 && this.state === 'stand'; }

  updateStand(dt) {
    const p = this.pad, o = this.opp, S = this.state;
    const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z, dist = Math.hypot(dx, dz); this.dist = dist;
    const live = this.g.canAct() && S !== 'idle';
    const act = this.canAct();
    // 상대를 향해 회전 (회전 속도 제한 → 빠르게 돌면 각도를 뺏을 수 있음)
    let want = Math.atan2(dx, dz);
    let tr = this.strike ? 3 : 7.5; if (this.rockT > 0) tr *= .5; if (S !== 'stand' && S !== 'idle') tr = 1.2;
    if (S === 'idle' && this.g.phase === 'roundEnd' && this.cnY != null) { want = this.cnY; tr = Math.min(3.6, .6 + 5 * Math.abs(wrapA(want - this.yaw))); } // 코너로 돌아선다
    if (this.wnY != null && S === 'idle' && this.g.phase === 'over') { want = this.wnY; tr = Math.min(1.1, .1 + 2 * Math.abs(wrapA(want - this.yaw))); } // 이긴 뒤 관중 쪽으로 천천히 돌아선다
    const sp = this.strike && this.strike.d.s360 ? this.strike : null;
    if (sp) {
      // 한 바퀴 돌기: 처음 방향(y0, 상대를 천천히 따라간다)에서 뒷손 쪽 어깨가 뒤로 가는 방향으로 돈다. 치는 순간 2π-0.75(손등이 상대 쪽으로 휘두르며 나감), 회수 끝에 2π.
      // 몸 중심과 뒷발은 앞발 둘레로 같이 돈다(앞발이 축이라 미끄러지지 않는다)
      if (sp.y0 == null) { sp.y0 = this.yaw; sp.ya = 0; }
      sp.y0 += clamp(wrapA(want - sp.y0), -1.5 * dt, 1.5 * dt);
      // 팔다리(updateStrike 뒤)보다 늘 1/60초 늦게 돈다. 전에는 '한 프레임' 늦어서, 프레임이 길어지면 몸이 절반만 돌고 다음 프레임에 두 배로 돌았다
      const T = Math.max(0, sp.t + dt - 1 / 60), T1 = sp.st + sp.ac, A1 = sp.d.s360 === .5 ? PI : TAU - .75; // 백 스핀 킥은 치는 순간 반 바퀴(등이 상대 쪽), 회수하며 나머지 반 바퀴
      // 백 스핀 킥은 먼저 돌고(등이 상대 쪽, 어깨 너머로 본다) 그다음 뒤꿈치를 민다: 치기 단계 80%에 반 바퀴를 마친다.
      //   치는 순간(T1)에 맞춰 돌면 발이 닿을 때 몸이 140°쯤만 돌아 있어 옆차기처럼 보였다
      const Tr = sp.d.s360 === .5 ? sp.st * BSKR : T1;
      // 회수: 다리를 접어 들이며 천천히 돌기 시작해(6%부터) 나머지 반 바퀴를 돌고, 끝으로 갈수록 길게 느려진다.
      //   전에는 25%~96% 사이에 앞뒤가 똑같은 곡선으로 돌아, 초당 15rad로 돌던 몸이 끝에서 여운 없이 딱 섰다
      const x = clamp(((T - T1) / Math.max(.05, sp.rc) - .06) / .94, 0, 1);
      let a = T < T1 ? A1 * sstep(Math.min(1, T / Tr)) : A1 + (TAU - A1) * sstep(x * (1.3 - .3 * x));
      // 백 피스트는 처음 18% 동안 속도를 붙인 뒤 같은 속도로 돌고, 치는 순간 멈추지 않고 지나가며 감속한다. S곡선은 가운데 한순간에 회전이 몰리고 치는 순간 섰다가 다시 돌아 손이 0.19 튀었다
      if (sp.d.s360 !== .5) { const T0 = SPIN_R * T1, w = A1 / (T1 - T0 / 2), Td = 2 * (TAU - A1) / w, u = Math.min(T - T1, Td);
        a = T < T0 ? w * T * T / (2 * T0) : T < T1 ? w * (T - T0 / 2) : A1 + w * (u - u * u / (2 * Td)); }
      const dy = sp.s * (a - sp.ya); sp.ya = a; this.yaw = sp.y0 + sp.s * a;
      // 축은 앞발에서 몸 중심 쪽으로 30%(앞발도 작은 원을 그리며 0.17m쯤 비스듬히 옮겨 딛는다). 앞발을 축으로 돌면 반 바퀴에서 몸 중심이 0.5m 앞으로 나가
      //   마주 들어오던 상대 몸통에 머리가 6cm 파고들었다(CPU 킥복싱 3판 중 2판). 축을 가운데(50%)까지 옮기면 감는 손의 팔꿈치가 0.18m 튀었다
      const L = this.ft[this.stance > 0 ? 0 : 1], R = this.ft[this.stance > 0 ? 1 : 0], c = Math.cos(dy), sn = Math.sin(dy);
      const pc = sp.pc || (sp.pc = [L.p.x + (this.pos.x - L.p.x) * .3, L.p.z + (this.pos.z - L.p.z) * .3]), px = pc[0], pz = pc[1];
      if (sp.ro) R.p.sub(sp.ro);
      for (const q of [this.pos, R.p, L.p]) { const x = q.x - px, z = q.z - pz; q.x = px + x * c + z * sn; q.z = pz - x * sn + z * c; }
      // 백 피스트: 뒷발은 바닥을 끌지 않고 들어서 돌려 딛는다(도는 동안 9cm, 돌아올 때 5cm). 앞발은 축이라 그대로 붙어 있다
      if (sp.d.s360 !== .5) R.p.y = .07 + (T < T1 ? .09 * Math.sin(PI * T / T1) ** 2 : .05 * Math.sin(PI * clamp((T - T1) / Math.max(.05, sp.rc * .8), 0, 1)) ** 2);
      // 축발은 발바닥을 붙인 채 뒤꿈치 뒤쪽을 축으로 돌아 앞꿈치가 바닥을 1.2m 쓸었다: 앞꿈치를 제자리에 두고 발목이 그 둘레를 돌게 한다.
      //   몸은 위에서처럼 돌므로 반 바퀴에서 몸 중심이 앞꿈치 바로 위에 온다. 도는 빠르기에 맞춰 뒤꿈치를 든다(발목 PVL)
      { const fy = y => fwdV(y - this.stance * .25, _pvb); if (!sp.pb) sp.pb = L.p.clone().addScaledVector(fy(this.yaw - dy), PVB); L.p.copy(sp.pb).addScaledVector(fy(this.yaw), -PVB); }
      this.pvh = lerp(this.pvh || 0, PVL * clamp(Math.abs(dy) / dt / 9, 0, 1), kexp(25, dt)); L.p.y = .07 + this.pvh;
      // 백 피스트: 축발은 제자리인데 몸과 뒷발은 앞으로 돌아 나가, 치는 순간 두 발이 0.6m에서 0.23m로 모여 다리가 꼬여 보였다. 뒷발을 축발에서 SBFG m쯤 떨어뜨려 딛는다(더 벌리면 뒷발이 튄다)
      if (sp.d.s360 !== .5) { const o = sp.ro || (sp.ro = new V3()); o.subVectors(R.p, L.p).setY(0); 
        // 뒷발이 축발 바로 옆을 스치면 미는 방향이 두 프레임 만에 뒤집혀 발 목표가 0.5m 건너뛰었다: 미는 방향을 몸 기준 각도로 기억하고 초당 SBFR rad까지만 바꾼다
        const h = Math.atan2(o.x, o.z) - this.yaw; sp.oa = sp.oa == null ? h : sp.oa + clamp(wrapA(h - sp.oa), -SBFR * dt, SBFR * dt);
        const e = sp.oa + this.yaw, ex = Math.sin(e), ez = Math.cos(e), l = o.x * ex + o.z * ez, m = SBFW * Math.log(1 + Math.exp((SBFG - l) / SBFW)) * sstep(clamp(T / .12, 0, 1)); o.set(ex * m, 0, ez * m); R.p.add(o); }
      // 무릎 방향의 기억(swm·swv)은 월드 기준이라 몸이 도는 만큼 뒤처져, 도는 내내 디딤 무릎이 발끝보다 40° 넘게 바깥을 봤다.
      //   몸이 돈 만큼 디딤다리의 기억과 방향도 같이 돌린다. 발끝은 그대로 둔다(같이 돌리면 앞꿈치가 바닥을 더 쓸었다)
      { const i = this.stance > 0 ? 0 : 1; for (const v of [this.pose.kp[i], this.pv.kp[i], this.swm.sw[2 + i], this.swv && this.swv[i]]) if (v) v.applyAxisAngle(UPV, dy);
        // 백 스핀 킥으로 찬 다리도 거두는 동안 같이 돌린다: 몸은 프레임당 14°씩 도는데 무릎은 6°로 묶여, 무릎이 정면에서 100° 옆을 보는 채 딛고 0.15초 동안 휙 돌아왔다
        // 준비·뻗기 동안에는 7할만 돌린다: 안 돌리면 무릎이 뒤처져 디딤 허벅지를 13cm까지 뚫고 뒤로 넘어갔고, 다 돌리면 무릎이 바깥으로 35cm 벌어졌다
        if (sp.d.s360 === .5) { const k = sp.li, w = dy * (sp.ph === 2 ? lerp(.7, 1, sstep(clamp(sp.r / .1, 0, 1))) : .7); for (const v of [this.pose.kp[k], this.pv.kp[k], this.swm.sw[2 + k], this.swv && this.swv[k]]) if (v) v.applyAxisAngle(UPV, w); } }
      // 백 스핀 킥은 상대가 가까우면 돌면서 디딤발을 반 보 뒤로 옮겨 다리를 뻗을 자리를 만든다. 제자리에서 차면 엉덩이가 상대 0.55m 앞이라 무릎이 80~110° 굽은 채 맞았다
      if (sp.d.s360 === .5) {
        const dc = () => (pc[0] - o.pos.x) * sp.bsX + (pc[1] - o.pos.z) * sp.bsZ; // 회전축에서 상대까지(물러난 만큼 는다)
        if (sp.bsD == null) { sp.bsX = -Math.sin(sp.y0); sp.bsZ = -Math.cos(sp.y0); let b = BSKM; // 로프·철망 앞에서는 남은 자리만큼만
          for (const e of ARENA_N) { const v = sp.bsX * e.nx + sp.bsZ * e.nz; if (v > .05) b = Math.min(b, Math.max(0, (ARENA_A - .35 - this.pos.x * e.nx - this.pos.z * e.nz) / v)); }
          sp.bsD = b; sp.bsQ = 0; sp.bsC = dist - dc(); }
        const u = clamp(T / (sp.st * BSKQ), 0, 1); // 도는 사이 상대가 물러나면 그만큼 덜 물린다
        if (u < 1 || !sp.bsE) { if (u >= 1) sp.bsE = 1; const k = Math.max(0, clamp(BSKD - (dc() + sp.bsC - sp.bsQ), 0, sp.bsD) * sstep(u) - sp.bsQ); sp.bsQ += k;
          for (const v of [this.pos, R.p, L.p, sp.pb]) { v.x += sp.bsX * k; v.z += sp.bsZ * k; } pc[0] += sp.bsX * k; pc[1] += sp.bsZ * k; }
        L.p.y += .16 * sp.bsQ * Math.sin(PI * u) ** 2; }
      for (const F of [L, R]) { F.a.copy(F.p); F.b.copy(F.p); F.t = 1; }
    } else this.yaw += clamp(wrapA(want - this.yaw), -tr * dt, tr * dt);
    // 오른스틱 = 머리 움직임 (슬립/덕/스웨이)
    let rx = live && S === 'stand' ? p.rx : 0, ry = live && S === 'stand' ? p.ry : 0;
    if (this.rockT > 0) { rx *= .5; ry *= .5; }
    if (this.strike && (this.strike.d.limb === 'f' || this.strike.d.s360)) ry = Math.max(0, ry); // 오른스틱 아래 + 버튼으로 내는 발 기술(니킥·오블리크·백 스핀 등)은 숙이기로 읽지 않는다: 차면서 몸이 웅크러졌다
    // 숙이기는 누른 뒤 0.085초까지 천천히 시작한다: 키보드는 한 프레임에 끝까지 눌려, 아래 방향키 + 발(니킥·오블리크)을 이어 누르는 0.1초 사이에 몸이 확 숙여졌다가 차면서 솟았다
    this.dnT = ry < -.6 ? (this.dnT || 0) + dt : 0; if (!this.ai && this.dnT > 0 && this.dnT < DKH) ry *= DKQ;
    const lk = this.strike && (this.strike.d.limb === 'f' || this.strike.d.s360) && this.lean.y < 0 ? kexp(LKF, dt) : kexp((rx * rx + ry * ry < .1 ? 14 : 20) * (.55 + .45 * this.stamF), dt);
    // 상체를 기울이는 입력은 둥글게 시작한다(40): 첫 프레임부터 가장 빠르게 기울어 머리가 2cm/프레임² 튀었다. 80%까지 기우는 시간(7프레임)은 전과 같다. 돌아올 때(14)는 조금 천천히
    const ln = this.lnI || (this.lnI = { x: 0, y: 0 }), lq = kexp(40, dt); ln.x += (rx - ln.x) * lq; ln.y += (ry - ln.y) * lq;
    this.lean.x += (ln.x - this.lean.x) * lk; this.lean.y += (ln.y - this.lean.y) * lk;
    const lm = Math.hypot(rx, ry);
    if (lm > .6 && this.prevLm <= .6) { this.slipT = 0; this.stam -= 1.2; }
    this.prevLm = lm;
    this.block = live && S === 'stand' && !this.strike && !(this.gbT > 0) && (p.held(BTN.RT) || this.hkGuard());
    // 이동 (스틱 위 = 상대 쪽)
    let mx = live && S === 'stand' ? p.lx : 0, my = live && S === 'stand' ? p.ly : 0;
    if (this.lockT > 0) { mx *= .3; my *= .3; }
    // 다운에서 일어서는 동안(엉덩이가 아직 낮을 때)은 스틱으로도, 휘청임으로도 움직이지 않는다: 앉은 채 초속 0.75m로 미끄러지고, 딛을 자리가 걸음을 따라 옮겨 다녀 무릎이 튀었다
    const rz = this.jb && this.jb.kd ? sstep(clamp((this.jb.t / this.jb.dur - .75) / .2, 0, 1)) : 1; mx *= rz; my *= rz;
    const fw = fwdV(this.yaw, _f1), lf = leftV(this.yaw, _f2);
    const base = my < -.3 ? 1.95 : 2.2;
    const mul = (1 - .3 * Math.max(this.legW(0), this.legW(1))) * (.4 + .6 * this.hp.legs / 100) * (.7 + .3 * this.stamF) * (this.strike ? this.strike.d.s360 ? 0 : .35 : this.rsP() >= 0 ? RPV : 1) * (this.block ? .55 : 1) * (this.rockT > 0 ? .55 : 1) * (this.chkT > .1 ? .3 : 1);
    if (S !== 'shoot') {
      let tvx = (fw.x * my - lf.x * mx) * base * mul, tvz = (fw.z * my - lf.z * mx) * base * mul;
      // 휘청이면 발이 꼬여 제멋대로 비틀거린다(주로 뒤나 옆으로)
      if (this.rockT > 0 && S === 'stand') {
        if ((this.stumT -= dt) <= 0) { this.stumT = rnd(.45, .9); const a = rnd(-2.2, 2.2); this.stumX = -fw.x * Math.cos(a) + lf.x * Math.sin(a); this.stumZ = -fw.z * Math.cos(a) + lf.z * Math.sin(a); }
        const sm = .75 * rz * Math.min(1, this.rockT); tvx += this.stumX * sm; tvz += this.stumZ * sm;
      }
      // 상체가 상대에게 닿아 있으면 더 밀고 들어가지 못한다(제자리 헛걸음·몸 겹침 방지)
      if (this.ctW > 0 && S === 'stand') { const ux = o.pos.x - this.pos.x, uz = o.pos.z - this.pos.z, ul = Math.hypot(ux, uz) || 1, inn = (tvx * ux + tvz * uz) / ul; if (inn > 0) { tvx -= ux / ul * inn * this.ctW; tvz -= uz / ul * inn * this.ctW; } }
      // 다운 카운트 때 물러나기(game.js kbTick이 매 프레임 넣는다): 속도로 움직여 보통 뒷걸음이 나오게 한다. 전에는 자리만 옮겨 발이 끌렸다
      if (this.bkV) { tvx = this.bkV[0]; tvz = this.bkV[1]; this.bkV = null; }
      if (this.pnT > 0 && S === 'stand') { const ux = o.pos.x - this.pos.x, uz = o.pos.z - this.pos.z, ul = Math.hypot(ux, uz) || 1; tvx = ux / ul * 3; tvz = uz / ul * 3; }
      const ak = kexp(S === 'stand' && !this.strike && tvx * tvx + tvz * tvz < .01 ? 7 : S === 'stand' || S === 'idle' ? 11 : 5, dt); // 스틱을 놓으면 실제 기록(ACCAD E3 Advance·E5 Retreat)처럼 0.4초쯤에 걸쳐 선다. 치기 시작하면 전처럼 바로 선다
      this.vel.x += (tvx - this.vel.x) * ak; this.vel.z += (tvz - this.vel.z) * ak;
    }
    if (act && p.pressed(BTN.LS) && this.dashCd <= 0 && this.stam > 8 && this.hp.legs > 30 && Math.max(this.legW(0), this.legW(1)) < .5) {
      let ddx = fw.x * my - lf.x * mx, ddz = fw.z * my - lf.z * mx; const m = Math.hypot(ddx, ddz);
      if (m < .2) { ddx = -fw.x; ddz = -fw.z; } else { ddx /= m; ddz /= m; }
      this.dsh = { t: 0, x: ddx * 3.3, z: ddz * 3.3 }; this.stam -= 6; this.dashCd = .5;
    }
    // 대시는 DSHT초에 걸쳐 빨라진다(나가는 거리는 같다). 전에는 한 프레임에 초속 3.3m가 됐다. 몸을 낮추고 가는 쪽으로 기울이는 것은 buildStand의 dsh
    if (this.dsh) { const q = this.dsh, h = Math.min(dt, Math.max(0, DSHT - q.t)) / DSHT; if (S !== 'stand') this.dsh = null; else { this.vel.x += q.x * h; this.vel.z += q.z * h; if ((q.t += dt) > .45) this.dsh = null; } }
    if (this.pnT > 0) { this.pnT -= dt; if (o.state !== 'down' || S !== 'stand' || this.g.gr) this.pnT = 0; else if (dist < PN_D) { this.pnT = 0; this.g.pounce(this, o); } }
    // 바로 위에서 덮치기(pounce)로 그라운드에 들어갔으면 이번 프레임 입력은 읽지 않는다: 읽으면 그라운드에 들어간 뒤에 킥이 시작돼
    // 그라운드 내내 그 다리를 킥이 붙잡고 있다가 자세가 바뀔 때 무릎이 0.57m 튀었다
    if (act && this.state === S) this.readActions(p, dist, o);
    if (S === 'shoot') this.updateShoot(dt, dist, o);
    // 막힌 태클·스프롤에서 일어설 때는 낮게 꿇은 자세에서 선 자세로 한 번에 목표가 바뀌어 무릎이 0.15m 튀었다: 섞기(jb)로 일어선다
    else if (S === 'stuffed') {
      this.stuffT -= dt; if (this.stuffT <= 0) { this.state = 'stand'; this.sprw = false; this.sbT = .35; this.startJB(.5); this.ftFromPose(); }
      // 스프롤에 막혀도 들어오던 몸은 상대에게 닿을 때까지 미끄러져 들어간다(멀리서 스프롤하면 허공에 막히던 문제)
      else if (this.sprw && dist > .82 && o.state === 'sprawl') {
        const sp = Math.min(3.6, (dist - .82) * 7), k2 = kexp(14, dt);
        this.vel.x += (fw.x * sp - this.vel.x) * k2; this.vel.z += (fw.z * sp - this.vel.z) * k2;
      }
    }
    else if (S === 'sprawl') { this.sprT -= dt; if (this.sprT <= 0) { this.state = 'stand'; this.dsgT = .4; this.sbT = .35; this.startJB(.4); this.ftFromPose(); } }
    else if (S === 'reach') this.updateReach(dt, dist, o);
    // 스프롤을 풀 때 막은 사람은 뒤로 물러나며 일어선다. 제자리에서 일어서면 아직 엎드린 상대의 몸통을 허벅지가 18~23cm 뚫었다(0.4초 동안, 1.25m까지)
    if (this.dsgT > 0) { this.dsgT -= dt; if (this.state === 'stand' && o.state === 'stuffed' && dist < 1.25) { const sp = Math.min(3.2, (1.25 - dist) * 9), k2 = kexp(18, dt); this.vel.x += (-fw.x * sp - this.vel.x) * k2; this.vel.z += (-fw.z * sp - this.vel.z) * k2; } }
    if (this.strike) this.updateStrike(dt, o);
    if (this.pvTl && !(this.strike && this.strike.d.limb === 'f' && this.strike.ph < 2)) this.pvTl.t += dt;
    // 차는 중에 디딤다리를 맞고 주저앉은 정도(m, 골반이 내려가는 깊이): 0.16초에 내려가고 0.22초부터 0.4초에 걸쳐 일어선다
    if (this.swp && ((this.swp.t += dt) > .62 || this.state !== 'stand')) this.swp = null;
    if (this.jfl) { const f = this.jfl; if (f.s == null) { f.v -= 9.8 * dt; f.y += f.v * dt; if (f.y <= 0) f.s = 0; } else { f.s += dt; f.y = f.v * f.s * Math.exp(-f.s / .1); } if (f.s > .6 || this.strike && this.strike.hj || this.state === 'ko' || this.state === 'down') this.jfl = null; }
    if (this.shB) { this.shB.t -= dt; if (this.shB.t <= 0 || this.state !== 'stand') this.shB = null; else if (!this.kickUp()) this.startShoot(this.shB.kind); }
    if (this.buf) { if (!(this.jfl && this.jfl.s == null) && !this.cutK() && !this.away() && !this.rsW(this.buf.n) && !this.supUp(this.buf.n) && !this.kickBusy(this.buf.n) && !(STR[this.buf.n].limb === 'h' && !this.strike && this.armOut(STR[this.buf.n]))) this.buf.t -= dt; /* 돌아서거나 공중에서 떨어지는 동안 누른 버튼은 그 뒤에 나간다 */ if (this.buf.t <= 0) this.buf = null; else if (this.state === 'stand' && this.canChain(this.buf.n)) { this.startStrike(this.buf.n); this.buf = null; } }
    // 킥을 거두며 한 발로 서 있을 때는 디딤발에서 멀어지는 쪽으로 미끄러지지 않는다: 회수하는 동안 몸만 0.3~0.5m 흘러가, 내려설 때 뒤에 남은 디딤 다리가 끝까지 펴졌다(킥의 20~30%)
    { const st = this.strike; if (st && st.d.limb === 'f' && st.ph === 2 && !st.d.fly && !st.d.s360) { const F = this.ft[1 - st.li]; if (F.t >= 1) { const [lx, lz] = this.footLocal(1 - st.li), e = fl(this.pos.x, this.pos.z, this.yaw, lx, 0, lz, _f3).sub(F.p).setY(0), l = e.length();
      // 거두는 동안 몸 기준점을 디딤발 위로 되돌린다: 차며 나간 몸에 스탠스를 맞추느라, 찬 발이 땅에 닿는 순간 디딤발을 떼어 15~38cm를 고쳐 디뎌 불안해 보였다
      if (!st.d.jump && l > .005) { const S = sstep(clamp(st.r / .9, 0, 1)), q = (S - (st.rsS || 0)) / Math.max(.02, 1 - (st.rsS || 0)); st.rsS = S; this.pos.addScaledVector(e, -clamp(q, 0, 1) * Math.min(1, KPB / l)); }
      if (l > KSA) { const c = (this.vel.x * e.x + this.vel.z * e.z) / l; if (c > 0) { const k = c * sstep((l - KSA) / KSB) / l; this.vel.x -= e.x * k; this.vel.z -= e.z * k; } } } } }
    this.pos.addScaledVector(this.vel, dt);
    if (ARENA_N === RING_N) { const r = ropeBounce(this.pos, this.vel, .35); if (r) this.g.oct.rope(r.i, r.v, this.pos.x, this.pos.z); }
    arenaClamp(this.pos, .35);
    const moving = Math.hypot(this.vel.x, this.vel.z) > .4;
    if (!this.strike && S === 'stand') {
      let r = STAM_RG * (moving ? 6 : 11) * (.5 + .5 * this.hp.body / 100); if (this.block) r = 3 * STAM_RG;
      this.stam = Math.min(this.stamMax, this.stam + r * dt);
    }
    this.stam = Math.max(0, this.stam);
    this.updateFeet(dt);
    this.hopTick(dt);
    this.evenJ(dt);
  }
  // 자세를 만들 때 쓰는 '지난 관절'(J, Jp)을 프레임 길이와 상관없이 늘 1/60초 간격으로 맞춘다. 손은 지난 프레임의 어깨를 기준으로 뻗는데,
  //   프레임이 33ms로 길어지면 어깨가 두 배 뒤처져 손이 멈칫했다가 튀었다(백 피스트 0.36m, 크로스 0.17m). 120Hz 화면에서 프레임이 들쭉날쭉할 때도 같다
  evenJ(dt) {
    const q = dt - 1 / 60, pd = this.fdt; if (Math.abs(q) < 1e-4 && Math.abs(pd - 1 / 60) < 1e-4 || !pd) return this.buildStand();
    const A = this.J, B = this.Jp, X = this.Jx || (this.Jx = mkJ()), Y = this.Jy || (this.Jy = mkJ()), k = 1 / Math.max(pd, .001);
    for (let i = 0; i < NJ; i++) { const v = _evj.subVectors(A[i], B[i]).multiplyScalar(k).clampLength(0, 15); X[i].copy(A[i]).addScaledVector(v, q); Y[i].copy(X[i]).addScaledVector(v, -1 / 60); }
    // 상대 관절도 지난 프레임 것이라 같은 시각으로 맞춘다. 그대로 두면 맞닿은 손발이 프레임 길이에 따라 2~3cm씩 앞뒤로 흔들렸다
    const o = this.opp, OA = o && o.J, OB = o && o.Jp, ov = o && o.state === 'stand';
    if (ov) { const OX = o.Jx || (o.Jx = mkJ()), OY = o.Jy || (o.Jy = mkJ()); for (let i = 0; i < NJ; i++) { const v = _evj.subVectors(OA[i], OB[i]).multiplyScalar(k).clampLength(0, 15); OX[i].copy(OA[i]).addScaledVector(v, q); OY[i].copy(OX[i]).addScaledVector(v, -1 / 60); } o.J = OX; o.Jp = OY; }
    this.J = X; this.Jp = Y; try { this.buildStand(); } finally { this.J = A; this.Jp = B; if (ov) { o.J = OA; o.Jp = OB; } }
  }
  readActions(p, dist, o) {
    if (p.held(BTN.LT) && this.g.cfg.kb) { const n = this.readStrike(p); if (n) { if (this.canChain(n)) this.startStrike(n); else this.buf = { n, t: .22 }; } return; } // 킥복싱: 테이크다운·클린치·파운딩 대신 전용 기술
    if (p.held(BTN.LT)) {
      if (p.pressed(BTN.A)) return this.tryShoot('double');
      if (p.pressed(BTN.X)) return this.tryShoot('single');
      if (p.pressed(BTN.Y)) return this.startReach();
      if (p.pressed(BTN.LT)) {
        // 쓰러진 상대에게 2m 밖에서 바로 덮치면 다리가 미끄러지며 0.45초에 2m를 날아갔다: 0.75m 안쪽이 아니면 먼저 뛰어 들어간 뒤 덮친다
        if (o.state === 'down' && dist < 2) { if (dist < PN_D) return this.g.pounce(this, o); this.pnT = .8; return; }
        this.trySprawl(o);
      }
      return;
    }
    if (p.pressed(BTN.RS) && !this.strike) this.stance = -this.stance;
    // 스탠스 바꾸기(D패드 위·R키·터치 '스탠스' 버튼): 기본 → 복싱 → 킥복싱 → MMA. 자세는 buildStand에서 0.18초 시간상수로 섞인다. 온라인은 양쪽 화면이 어긋나지 않게 막는다
    if (p.pressed(BTN.DU) && !this.strike && !this.g.netMode) { const i = GST_KEYS.indexOf(this.gst || 'base'); this.gst = GST_KEYS[(i + 1) % GST_KEYS.length]; if (this.gst === 'base') this.gst = null; this.g.event(this, GST_N[this.gst || 'base'] + ' 스탠스', true);
      if (this.gsb) { this.gsF = gstBlend(null, this.gsb, 1); this.gsT = 0; } this.gsStep = 1.2; } // 1.2초 동안은 발이 4cm만 어긋나도 새 자리로 한 걸음 옮긴다
    const n = this.readStrike(p);
    if (n) { if (this.canChain(n)) this.startStrike(n); else this.buf = { n, t: .22 }; }
  }
  readStrike(p) {
    const lb = p.held(BTN.LB), rb = p.held(BTN.RB);
    // 특수기(슈퍼맨 펀치·스위치 킥 등): LB+RB를 함께 누른 채. LT가 레슬링이 아닌 킥복싱에서는 LT로도 나간다
    if (lb && rb || this.g.cfg.kb && p.held(BTN.LT)) { if (p.pressed(BTN.X)) return 'sman'; if (p.pressed(BTN.Y)) return p.ry < -.6 ? 'sbf' : 'ovh'; if (p.pressed(BTN.A)) return p.ry < -.6 ? 'bsk' : 'swk'; if (p.pressed(BTN.B)) return p.ry < -.6 ? 'fknee' : p.ry > .6 ? 'fkick' : 'rteep'; return null; }
    if (p.pressed(BTN.X)) return lb ? 'lhook' : rb ? 'lupp' : 'jab';
    if (p.pressed(BTN.Y)) return lb ? 'rhook' : rb ? 'rupp' : 'cross';
    const dn = !lb && !rb && p.ry < -.6; // 오른스틱을 아래로 내린 채 발 = 오블리크 킥(앞발) / 니킥(뒷발)
    if (p.pressed(BTN.A)) return lb ? 'lhead' : rb ? 'teep' : dn ? 'obliq' : 'lkick';
    if (p.pressed(BTN.B)) return lb ? 'rhead' : rb ? 'rbody' : dn ? 'rknee' : !lb && !rb && p.ry > .6 ? 'rcalf' : 'rkick'; // 오른스틱을 위로 + B = 뒷발 카프킥
    return null;
  }
  // 상대를 50° 넘게 벗어나 보고 있나(회전 기술이 끊겨 등을 돌린 채 남았을 때)
  away() { const o = this.opp; return !!o && this.state === 'stand' && Math.abs(wrapA(Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z) - this.yaw)) > .87; }
  // 킥이 끊긴 직후 균형을 잡느라 뒤로 뻗은 손이 아직 어깨 앞으로 돌아오지 않았나: 거기서 바로 펀치를 내면 팔이 어깨 옆을 0.07초에 휘돌아 팔꿈치가 0.24m 튀었다.
  //   손이 어깨보다 XH만큼 앞에 올 때까지(0.1초 안팎) 펀치를 버퍼에 두고 기다린다
  armOut(d) {
    const q = this.g.time - this.kdAt; if (!(q >= 0 && q < KDW)) return false;
    const li = (d.lead ? this.stance : -this.stance) > 0 ? 0 : 1, fw = fwdV(this.yaw, _fv), H = this.J[HA_IDX[li]], S = this.J[SH_IDX[li]];
    return (H.x - S.x) * fw.x + (H.z - S.z) * fw.z < XH;
  }
  // 킥·도는 기술이 끝났을 때 디딤발이 스탠스 자리에서 벗어나 있으면, 그 발을 고쳐 딛은 뒤에 다음 킥이 나간다.
  //   전에는 발은 그대로 둔 채 몸만 흘러간 자세에서 바로 다시 차서, 연타할수록 벌어져(뒤차기 4번째 1.6m) 몸이 발을 축으로 크게 휘둘렸다
  rsP() { const b = this.buf; if (!b || !this.rsW(b.n)) return -1; const d = STR[b.n]; return d.s360 ? 2 : (d.lead ? this.stance : -this.stance) > 0 ? 0 : 1; } // 기다리는 킥이 있으면 찰 발(없으면 -1, 도는 기술 2)
  rsW(n) {
    const d = STR[n]; if (!(this.rsT > 0) || this.strike || !(d.limb === 'f' || d.s360)) return false;
    return this.rsT > this.rsM || this.rsF[0] || this.rsF[1];
  }
  // 킥이 끊겨 차던 발이 아직 높이 떠 있는지. 내려오는 길의 60%까지는 다음 기술을 기다린다(누른 입력은 버퍼에 남는다):
  //   전에는 맞아서 끊긴 바로 다음 프레임에 펀치가 나가, 한쪽 무릎을 든 채 크로스를 뻗었고 손·무릎이 한 프레임에 13cm씩 꺾였다
  cutK() { return !this.strike && this.ft.some(f => f.t < .6 && f.air && f.a.y > .25); }
  // 새 킥의 디딤발이 아직 바닥에 안 닿았나(보이는 발 높이). 앞 킥을 거두거나 체크·카프킥 뒤에 내려오는 발을 디딤발 삼아 바로 차면 두 발이 다 떠 있었다
  //   카프킥에 맞거나 체크하느라 이제 막 뜨기 시작한 발도 마찬가지다(높이로는 아직 바닥이라, 차기 시작한 뒤에 33cm까지 떴다)
  supUp(n) {
    const d = STR[n]; if (!d || d.limb !== 'f' || this.state !== 'stand') return false;
    const k = (d.lead ? this.stance : -this.stance) > 0 ? 1 : 0, f = this.ft[k];
    return this.J[FT_IDX[k]].y > .16 || f.air && f.t < .6 || this.chkT > .12 && this.chkLi === k;
  }
  // 새 킥을 찰 발이 앞 킥에서 아직 내려오는 중인가. 그동안은 버튼 입력(0.22초)이 사라지지 않게 버퍼 시간을 멈춘다
  kickBusy(n) { const d = STR[n]; if (!d || d.limb !== 'f' || this.state !== 'stand') return false; const li = (d.lead ? this.stance : -this.stance) > 0 ? 0 : 1, s = this.strike, f = this.ft[li]; return s ? s.d.limb === 'f' && s.li === li && s.ph === 2 : f.t < 1 && f.a.y > .12; }
  canChain(n) {
    const s = this.strike; if (s && !(s.ph === 2 && s.r > (s.d.limb === 'f' ? .6 : n === s.n && n === 'lhook' ? .5 : .35))) return false; // 앞손 훅을 이어 치면 팔을 거의 뻗은 채 12cm만 거뒀다 다시 쳤다: 절반은 거둔 뒤 나간다
    // 빗나간 킥의 스핀 스루 중에는 잇지 않는다. 몸통이 크게 비틀린 채 다음 타격이 끼어들면 그 비틀림이 한꺼번에 풀려 어깨가 프레임당 0.28m씩 움직였다(팔꿈치 0.33).
    // 원래도 '빗나가면 회수가 길어 반격에 노출'되는 설계다. 입력은 버퍼에 남아 스핀이 끝나면 나간다
    if (s && s.spin) return false;
    // 킥이 끊겨(맞음 등) 발이 공중에서 내려 딛는 중이면 같은 다리로 새 킥을 시작하지 않는다.
    // 시작하면 새 킥이 그 공중 위치를 출발점으로 잡아, 초속 12m로 내려오던 발이 한 프레임에 멈췄다. 발이 닿을 때까지 입력은 버퍼에 남는다
    const d = n && STR[n];
    // 회전 기술이 끊기거나 다 돌기 전에 이으면 등을 돌린 채 뒤에 있는 상대에게 펀치를 냈다(팔이 몸을 가로질러 0.26~0.74 튐): 상대를 50° 안으로 볼 때까지 기다린다
    if (this.hsT > 0) return false;
    if (this.jfl && this.jfl.s == null) return false; // 뛰는 기술이 공중에서 끊기면 내려설 때까지 기다린다: 떠 있는 채로 팁킥을 시작해 디디려던 발이 한 프레임에 0.4m 건너뛰었다
    if (this.cutK()) return false;
    if (this.away()) return false;
    if (d && this.rsW(n)) return false;
    if (this.supUp(n)) return false;
    if (s && s.d.s360 && d && (d.limb === 'f' || d.s360)) return false; // 다 돌고 두 발로 선 뒤에 잇는다
    if (d && d.limb === 'h' && !s && this.armOut(d)) return false;
    // 스피닝 백 피스트는 두 발로 딛고 돈다: 끊긴 킥의 발이 아직 높이 떠 있을 때(최고 1.5m) 돌기 시작하면 그 발이 0.2초 만에 바닥으로 떨어지며 몸을 따라 돌았다. 디딜 때까지 입력은 버퍼에 남는다
    if (d && d.s360 && d.limb === 'h' && (s && s.d.limb === 'f' || this.ft.some(f => f.t < 1 && f.a.y > .12))) return false;
    if (d && d.limb === 'f') { const li = (d.lead ? this.stance : -this.stance) > 0 ? 0 : 1, f = this.ft[li]; if (f.t < 1 && f.a.y > .12) return false;
      // 같은 다리로 이어 차면 새 킥이 바닥 디딤점에서 출발해 아직 0.5m 떠 있던 발이 한 프레임에 바닥으로 떨어졌다. 앞 킥이 끝날 때까지 기다린다
      if (s && s.d.limb === 'f' && s.li === li) return false; }
    return true;
  }
  // 헤드킥은 위력이 커서 쉽게 맞으면 안 된다(사용자 요청: 10번에 3번꼴): 서서 상대를 보고 있으면 가드를 누르지 않아도 HK_REF 확률로 팔이 올라가 막는다.
  //   킥 하나에 한 번만 정하고, 준비 동작의 35%쯤(0.15초)에 반응한다. 치는 중·휘청일 때·옆이나 뒤에서 차이면 못 막는다. CPU는 스스로 막고 피하므로 조금만 더한다
  // 막은 뒤에는 상대가 다리를 거의 거둘 때까지(회수 70%, 0.27초쯤) 버틴다: 정강이가 닿자마자 가드를 내려 막은 사람이 발 쪽으로 몸을 내밀었다
  hkGuard() {
    const o = this.opp, st = o && o.strike; if (!st || (st.d.path !== 'kick' && !st.d.jump) || st.tgt !== 'head' || (st.ph > 1 ? !(st.hkR && st.r < .7) : st.t < st.st * .35) || this.rockT > 0) return false;
    if (Math.abs(wrapA(Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z) - this.yaw)) > 1.1) return false;
    if (st.hkR == null) st.hkR = chance(this.ai ? HK_REF[1] : HK_REF[0]);
    return st.hkR;
  }
  startStrike(n) {
    const d = STR[n]; if (!d || this.stam < 2) return;
    // 킥 회수 중(r>0.6)에 다음 타격으로 이으면 차던 다리가 공중(무릎 높이)에서 한 프레임에 디딤 자리로 떨어졌다(무릎 0.17m 튐): 공중 스텝으로 내려 딛게 넘긴다
    if (this.strike && this.strike.d.limb === 'f') this.dropStrike();
    if (this.chkT > 0) this.chkT = d.limb === 'f' && this.chkLi === ((d.lead ? this.stance : -this.stance) > 0 ? 0 : 1) ? 0 : Math.min(this.chkT, .12); // 체크하던 발은 바로 내려 디딤발이 된다: 든 채로 반대 발을 차 두 다리가 다 떴다
    // 새 타격은 실제 손 위치에서 출발해 스스로 이어진다: 앞 타격이 끊겨 걸어 둔 관성 보간을 끈다(남겨 두면 뻗는 손을 끌어당겨 팔꿈치가 0.38m 튀었다)
    // 단 치지 않는 팔에 걸린 것은 남긴다: 이어 치던 펀치가 끊긴 바로 다음 발을 차면 보간이 한 프레임에 사라져 팔꿈치가 0.31 튀었다
    const in2 = d.limb === 'h' && this.inArm < 0 && (this.inNew || this.inE < this.inD); // 두 팔 다 걸려 있었다: 치는 팔만 새로 걸면 다른 팔의 보간이 한 프레임에 사라진다
    { const li = d.limb === 'h' ? ((d.lead ? this.stance : -this.stance) > 0 ? 0 : 1) : -1, on = this.inNew || this.inE < this.inD;
      if (on && li >= 0 && this.inArm < 0) this.inArm = 1 - li; else if (!on || li >= 0 && this.inArm === li) { this.inNew = false; this.inE = this.inD = 0; } } // 킥은 끄지 않는다: 끊긴 킥 뒤에 바로 차면 두 팔의 보간이 한 프레임에 사라져 손이 0.12~0.19 튀었다
    // 치던 중 맞아 끊기거나 킥을 거두던 중에 눌러 둔 펀치가 바로 나가면, 움직이던 손이 새 타격의 출발점에서 한 프레임에 멈췄다(뒷발 팁킥 → 뒷손 0.14m 튐).
    //   그 손이나 팔꿈치가 어깨 기준 초속 1.5m보다 빠르면 속도를 이어받는다.
    //   뻗은 채 멈춘 손(어깨에서 0.38m 넘게)도 그렇다: 잽이 닿은 순간 바로 앞손 훅으로 이으면 팔꿈치가 첫 프레임에 0.12m 접혔다
    if (d.limb === 'h') { const li = (d.lead ? this.stance : -this.stance) > 0 ? 0 : 1, S = SH_IDX[li], dv = Math.max(this.fdt || 1 / 60, 1 / 480), v = j => _f1.subVectors(this.J[j], this.Jp[j]).add(this.Jp[S]).sub(this.J[S]).length() / dv;
      if (Math.max(v(HA_IDX[li]), v(EL_IDX[li])) > 1.5 || this.J[HA_IDX[li]].distanceTo(this.J[S]) > .38) { this.inNew = true; this.inD = .26; this.inArm = in2 ? -1 : li; } }
    let re = 0;
    // 펀치를 회수하는 도중(팔꿈치 초속 10m)에 펀치를 이어 치면 새 타격이 지금 손 위치에서 속도 0으로 출발해 팔꿈치가 한 프레임에 멈췄다(0.18 튐).
    // 이때는 팔에 관성 보간을 새로 건다: 지난 속도로 조금 더 가다가 0.26초 안에 새 궤적으로 붙는다
    // 다른 팔로 이어 치면(잽 → 크로스) 회수하던 팔은 가드 자세로 스프링이 잇는다: 그 팔까지 걸면 외삽한 팔꿈치가 0.26 튀었다
    if (this.strike && this.strike.d.limb === 'h' && d.limb === 'h' && this.strike.li === ((d.lead ? this.stance : -this.stance) > 0 ? 0 : 1)) { re = 1 - this.strike.r; this.inNew = true; this.inD = .26; this.inArm = this.strike.li; }
    // 일어서는 섞기(jb) 중에 펀치를 내면 섞기가 '섞기 전 자세(from)'와 새 펀치 시작 자세를 다시 섞어, 실제 손 위치에서 출발한 펀치가
    // 한 프레임에 0.27m 끌려갔다(일어서며 크로스). 치는 팔의 from을 지금 보이는 팔(어깨 기준)로 바꿔 거기서 이어지게 한다
    if (this.jb && !this.jb.fall && d.limb === 'h') {
      const li = (d.lead ? this.stance : -this.stance) > 0 ? 0 : 1, F = this.jb.from, S = SH_IDX[li];
      for (const j of [EL_IDX[li], HA_IDX[li]]) F[j].subVectors(this.J[j], this.J[S]).add(F[S]);
      this.inNew = true; this.inD = .26; this.inArm = li; // 그래도 남는 어긋남은 관성 보간으로 잇는다(지난 속도로 조금 더 가다가 0.2초 안에 붙는다)
    }
    const sm = .75 + .25 * this.stamF, s = d.lead ? this.stance : -this.stance;
    let tgt = d.tgt; if (d.path === 'knee' && this.opp.state !== 'stuffed' && (this.opp.state === 'shoot' || this.opp.J[J.HEAD].y < 1.3)) tgt = 'head'; // 숙인 머리·태클로 들어오는 머리
    // 숙이는 중이거나 스틱을 막 내린 순간. 킥복싱 전용 손 기술은 빼다: 스피닝 백 피스트는 LT+스틱 아래+Y로 내므로 늘 몸통을 노리는 주먹이 되어 버렸다
    if (d.limb === 'h' && !d.kb && (this.lean.y < -.45 || (this.pad && this.pad.ry < -.6))) tgt = 'body';
    const cz = clamp((Math.hypot(this.opp.pos.x - this.pos.x, this.opp.pos.z - this.pos.z) - .85) / .3, 0, 1); // 바짝 붙어 찬 킥(0.85m 안)은 다리가 접힌 채라 서둘러 거두면 무릎이 튄다: 예전 속도 그대로
    const st = this.strike = { d, n, id: ++SID, t: 0, st: d.st / sm * STRIKE_TEMPO, ac: d.ac * (.5 + .5 * STRIKE_TEMPO) * (d.path === 'kick' && d.tgt !== 'calf' ? lerp(1, KAC[n] || KAC.d, cz) : 1), cz, rc: d.rc / sm * STRIKE_TEMPO, s, li: s > 0 ? 0 : 1, tgt, e: 0, ph: 0, r: 0, hit: false, aim: new V3(), dir: new V3(0, 0, 1), G: new V3(), bonus: 1, kc: 0, kr: 0, kx: 0, fp: 0, pv: 0, cv: 0, kf: 0, kp: 0, ks: 0 };
    { const o = this.opp, dd = Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); st.lm = clamp((dd - .62) / (d.path === 'str' ? .62 : .4), .15, 1); /* 곧은 펀치는 팔이 펴질 자리가 있어야 한다: 1.02m부터 몸을 다 실으면 1m에서 크로스가 85° 접힌 채 맞았다 */ if (tgt === 'leg') st.lm *= clamp((dd - .9) / .5, .2, 1); else if (d.path === 'kick' && d.stepz) st.lm *= clamp((dd - 1.1) / .4, .2, 1); if (d.lunge > .3 && d.limb === 'h') st.lm = Math.min(st.lm, bigLungeLm(dd, d.lunge)); } // 바짝 붙어 있으면 상체를 내밀 공간이 없다: 체중 이동을 줄인다
    if (re > 0 && (d.chain || d.path === 'hook' || d.path === 'upp')) st.st *= 1 + .4 * re; // 같은 뒷손을 이어 치면 뒤로 빠지던 어깨가 바로 앞으로 튀었다(크로스 → 크로스 손 0.135): 덜 거둔 만큼 다시 장전할 시간을 준다. 훅·어퍼도 같다(앞손 훅 → 앞손 훅 팔꿈치 0.079 → 0.056)
    // 카운터 크로스·어퍼컷은 손을 뒤로 뺐다 치는 준비(모캡 클립)를 20%만 쓴다: 빨라진 준비 시간 안에 손이 9cm 내려갔다 튀어나가 팔꿈치가 0.1m 튀었다. 실제로도 가드 자리에서 바로 나간다.
    //   준비 시간 단축도 이 둘은 .8 대신 .9배로 한다(.8이면 손이 3프레임째 0.1m 튀었다)
    if (this.counterT > 0) { st.ctr = d.path === 'upp' || d.path === 'str' && !d.lead; st.st *= st.ctr ? .9 : .8; st.bonus = 1.3; this.counterT = 0; }
    { const w = d.limb === 'f' ? this.legW(st.li) : this.armW(st.li); if (w > 0) { st.st *= 1 + .25 * w; st.rc *= 1 + .2 * w; } } // 다친 팔다리는 느리다
    if (this.slipT < .5) st.bonus = Math.max(st.bonus, 1.25);
    if (this.pfT > 0) { st.pf = 1; this.pfT = 0; }
    // 걷던 중에 도는 기술을 시작하면 떠 있던 발의 속도와 높이를 적어 두었다가 spinCarry에서 이어 준다
    if (d.s360) { const k = 1 / clamp(this.fdt || 1 / 60, 1 / 480, 1 / 20); st.fc = this.ft.map((f, i) => f.t < 1 && !(d.limb === 'f' && i === st.li) ? { v: this.J[FT_IDX[i]].clone().sub(this.Jp[FT_IDX[i]]).multiplyScalar(k).clampLength(0, 6), y: f.p.y - .07, t: 0 } : null); }
    if (d.limb === 'f') {
      // 킥 경로는 지금 발이 실제로 있는 곳(스프링을 거친 자세의 발)에서 시작한다. 걸음 중인 발은 스프링 때문에 걸음 경로보다 0.2~0.3m 뒤처져 있어,
      // 걸음 위치에서 시작하면 첫 프레임에 발이 그만큼 끌려가 튀었다(옆걸음하며 스탠스를 바꾸고 바로 앞발 킥 0.17). 움직이던 속도(vs)는 KVT초 시간상수로
      // 줄이며 킥 궤적에 얹는다: 멈춘 자리에서 출발하면 걸어 들어가며 차는 카프킥의 발이 한 번 섰다가 다시 나갔다(발끝 111 → 55mm). 디딘 발은 걸음 위치 그대로다
      // 걸음은 끝났어도 실제 발이 2cm 넘게 뒤처져 있으면(맞고 난 뒤 무른 스프링, 훅에 이은 로킥) 똑같이 실제 발에서 출발한다: 걸음 끝자리에서 출발하면 발이 0.1m, 무릎이 0.13~0.18m 끌려갔다
      if (this.ft[st.li].t < 1 || this.pose.f[st.li].distanceToSquared(this.ft[st.li].p) > 4e-4) { st.G.copy(this.pose.f[st.li]); if (st.G.y < .07) st.G.y = .07; st.vs = new V3().copy(this.pv.f[st.li]); if (st.vs.length() > 8) st.vs.setLength(8); } else st.G.copy(this.ft[st.li].p); this.ft[st.li].t = 1;
      // 뒷발 킥: 앞발을 바깥 사선 앞으로 먼저 내딛어 골반이 열리고 무게중심이 디딤발 위로 온다(코칭 글의 '스텝 앤 피벗')
      const sp = this.ft[1 - st.li];
      // 미들킥·하이킥도 경기 거리(골반 사이 1.13m)에서는 공간이 모자라 상체가 뒤로 45° 꺾이고 다리가 접혀 상대 몸을 파고들거나(미들킥)
      //   거의 수직으로 올라갔다(하이킥, 도끼 차기처럼). 몸통은 1.3m, 머리는 1.4m 거리가 되도록 뒤로 빠지며 차고, 앞으로 내미는 체중 이동(lunge)도 줄인다
      // 0.9m보다 가까우면 라운드킥(뒷발)을 찰 공간이 없어 발이 자기 엉덩이 옆을 지나며 다리가 다 접히고 무릎이 뒤집혔다(0.6m 0.23).
      // 실제처럼 디딤발을 그만큼 뒤로 딛고, 무릎을 접어 올리는 동안(st의 70%) 몸도 뒤로 빼서 거리를 만든다(최대 0.3m)
      { const o = this.opp, dd = Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); st.bk = d.path === 'kick' && d.stepz ? (st.tgt === 'leg' || st.tgt === 'calf' ? clamp(1.3 - dd, 0, .35) : st.tgt === 'head' ? clamp(KBK_H - dd, 0, .4) + clamp(1.1 - dd, 0, .3) * .8 : clamp(KBK_B - dd, 0, .35)) : st.tgt === 'calf' ? -clamp(dd - .95, 0, .4) : st.n === 'teep' ? -clamp(dd - 1.0, 0, .35) : st.n === 'rteep' ? clamp(1.25 - dd, 0, .3) : 0; /* 앞발 팁킥도 뒷발을 끌어 붙이며 들어간다: 뒷발에 체중이 남아 1.1m까지밖에 안 닿았다 */ st.bkU = 0; } // 카프킥은 멀면(0.95m 넘게) 그만큼 미끄러져 들어가며 찬다(최대 0.4m) // 로우킥은 1.3m 안이면 물러나며 찬다: 1.1m에서 파고들면 엉덩이가 상대 허벅지 0.5m 앞까지 가 다리를 못 펴고 무릎이 접힌 채 엉덩이 위로 솟았다(니킥 모양)
      st.sd = st.tgt === 'calf' && d.lead ? -s * .25 : 0; // 앞발 카프킥은 디딤발을 차는 쪽 반대편 사선으로 디디며 비켜 선다: 정면에서는 정강이가 종아리에 비스듬히 닿지 않는다
      if ((st.bk < 0 || st.sd) && sp.t >= 1) { // 카프킥 미끄러져 들어가기: 디딤발(뒷발)을 그만큼 끌어 붙인다. 몸 기준점만 옮기면 골반이 제자리 디딤발 위에 남아 발이 목표에 못 미쳤다
        sp.a.copy(sp.p); fl(sp.p.x, sp.p.z, this.yaw, st.sd, .07, -st.bk, sp.b); sp.t = 0; sp.air = false; sp.d = st.st * .5;
      }
      // 뒷발 팁킥: 앞발로 체중이 옮겨 가며 골반이 0.25m 나가, 0.8m에서 차면 무릎이 95°까지밖에 안 펴졌다. 가까울수록 앞발을 뒤로 끌어 딛으며 찬다
      if (st.n === 'rteep' && st.bk > .02 && sp.t >= 1) { const fw = fwdV(this.yaw, _f1); sp.a.copy(sp.p); sp.b.set(sp.p.x - fw.x * st.bk, .07, sp.p.z - fw.z * st.bk); sp.t = 0; sp.air = false; sp.d = st.st * .45; }
      if (d.stepz && sp.t >= 1) {
        sp.a.copy(sp.p); fl(sp.p.x, sp.p.z, this.yaw, -s * d.stepx, .07, d.stepz - st.bk - (st.tgt === 'head' ? .08 : d === STR.rbody ? .06 : 0), sp.b); sp.t = 0; sp.air = false; sp.d = st.st * .42; st.kd = .36;
      }
      // 스위치 킥: 앞발을 그냥 들어 찼다. 실제처럼 먼저 발을 바꿔 딛는다(작게 뛰며 앞발은 뒷발 쪽으로 60% 빠지고, 뒷발은 앞발 쪽으로 45% 나온다).
      //   차는 발은 바뀐 자리에서 출발한다(kickPhase에서 st.G를 G0 → Gs로 옮긴다)
      if (d.sw && sp.t >= 1) {
        st.G0 = st.G.clone(); st.Gs = new V3().lerpVectors(st.G, sp.p, .6); st.Gs.y = .07;
        sp.a.copy(sp.p); sp.b.lerpVectors(sp.p, st.G0, .45); sp.b.y = .07; sp.t = 0; sp.air = false; sp.d = st.st * .38; st.kd = .36;
      }
    }
    { const c = SCLIP[st.tgt === 'body' && d.limb === 'h' && SCLIP['b' + n] ? 'b' + n : n]; if (c) { st.clip = c; st.cmir = c.side !== s; st.chs = this.cg && this.cg.st && !this.cg.kick && this.cg.li === st.li ? CHS : st.ctr ? .2 : 1; /* 같은 손을 이어 칠 때 */ const o = this.opp; st.cn = d.path === 'front' && !d.jump ? sstep((Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z) - CN0) / .25) : 1; } } // 모캡 타격 동작(mocap.js SCLIP)
    if (d.limb === 'h' && !d.s360 && !d.fly && this.state === 'stand') this.stepIn(st);
    this.aimAt(st, this.opp);
    this.stam -= d.stam; this.stats.thr++; this.g.rs(this).thr++; this.unans = Math.max(0, this.unans - .5);
    SFX.whoosh(d.limb === 'f' ? 1 : .4);
  }
  // 걸으며 치는 펀치: 가는 쪽 발(들어가면 앞발, 물러나면 뒷발)이 딛는 때를 주먹이 맞는 때에 맞춘다.
  //   전에는 걸음과 펀치가 따로라 발이 맞기 0.1초 전~맞고 0.17초 뒤 아무 때나 닿았다. A는 몸이 앞서 갈 몫(초): 0.2로 하면 들어갈 때 몸이 앞발 위에 올라타 다리가 벌어지지 않았다
  stepIn(st) {
    const fw = fwdV(this.yaw, _f1), v = this.vel.x * fw.x + this.vel.z * fw.z, li = (this.stance > 0) === (v > 0) ? 0 : 1, f = this.ft[li], o = this.ft[1 - li], T = st.st * (st.d.path === 'str' ? st.d.lead ? .75 : .88 : 1.05), A = v > 0 ? .26 : .2;
    // 서서 멀리 치는 잽·크로스: 앞발을 PSI(12cm)까지 짧게 내딛고 치고 나서 되돌린다. 전에는 발을 붙인 채 몸만 실어 머리가 앞발 끝보다 5cm 앞으로 나갔다
    if (Math.hypot(this.vel.x, this.vel.z) < .6) {
      const l = this.stance > 0 ? 0 : 1, q = this.ft[l], b = this.ft[1 - l], z = PSI * clamp(((st.lm ?? 1) - .5) / .4, 0, 1); if (st.n !== 'jab' && st.n !== 'cross' || z < .04 || q.t < 1 || b.t < 1 || q.air || b.air) return;
      const [lx, lz] = this.footLocal(l); fl(this.pos.x, this.pos.z, this.yaw, lx, .07, lz + z, _f3); const L = Math.hypot(_f3.x - q.p.x, _f3.z - q.p.z); if (L < .04 || L > .35) return;
      q.a.copy(q.p); q.b.copy(_f3); q.t = 0; q.air = false; q.d = Math.max(.1, T); q.hd = 0; q.fz = z; return; }
    if (Math.abs(v) < .6 || f.air || o.air) return;
    if (f.t < 1) { f.d *= clamp(T / ((1 - f.t) * f.d), .8, 1.7); f.hd = Math.max(f.hd || 0, A - T); return; }
    if (o.t < .5) return; // 다른 발이 막 떴으면 두 발이 다 뜨지 않게 그대로 둔다
    const [lx, lz] = this.footLocal(li); fl(this.pos.x + this.vel.x * A, this.pos.z + this.vel.z * A, this.yaw, lx, .07, lz, _f3); this.uncross(li, lx, _f3);
    const L = Math.hypot(_f3.x - f.p.x, _f3.z - f.p.z); if (L < .12) return;
    f.a.copy(f.p); f.b.copy(_f3); f.t = 0; f.air = false; f.d = Math.max(.09, T, L / 3.7); f.hd = Math.max(0, A - f.d);
  }
  aimAt(st, o) {
    const oj = o.J;
    if (st.tgt === 'head') st.aim.copy(oj[J.HEAD]);
    // 몸통 돌려차기(미들킥·스위치 킥)는 가슴 쪽 90%를 노린다. 60%(손 기술과 같은 곳)를 노리면 다리가 다 펴지기 전에 정강이가 먼저 닿아
    // 배꼽·허리띠 높이(정강이 1.05~1.1m)를 찼다. 90%면 맞는 순간 발이 1.18~1.22m(갈비뼈)까지 올라가고, 무릎이 덜 급하게 멈춰 튐도 0.184 → 0.156
    else if (st.tgt === 'body') st.aim.lerpVectors(oj[J.PEL], oj[J.CHE], st.d.path === 'kick' ? .9 : st.d.path === 'back' ? BSKA : st.d.path === 'front' && !st.d.jump ? .35 : .6);
    else if (st.tgt === 'knee') { const li = o.stance > 0 ? 0 : 1; st.aim.lerpVectors(oj[KN_IDX[li]], oj[HIP_IDX[li]], .14); 
      // 상대가 킥을 차려고 앞무릎을 들면 목표가 1.02m까지 따라 올라가 밟는 킥이 허리 높이로 솟았다(무릎 0.22 튐): 선 다리의 무릎 높이(0.55m쯤)를 넘지 않게 한다
      if (st.aim.y > .55) st.aim.y = .55 + .06 * Math.tanh((st.aim.y - .55) / .06); }
    else if (st.tgt === 'calf') { const li = o.stance > 0 ? 0 : 1; st.aim.lerpVectors(oj[KN_IDX[li]], oj[FT_IDX[li]], .35); }
    else { const li = o.stance > 0 ? 0 : 1; st.aim.lerpVectors(oj[HIP_IDX[li]], oj[KN_IDX[li]], .7); } // 로우킥은 허벅지 아래쪽(무릎 위)을 친다
  }
  updateStrike(dt, o) {
    const st = this.strike; st.t += dt;
    // 뛰어서 치는 기술(플라잉 니): 치기 단계 30%에서 뛰어올라 무릎이 맞는 무렵 가장 높고 회수 중간에 내려앉는다.
    // sin²이라 뛰는 순간·내려앉는 순간 속도가 0이다(관절이 튀지 않게). 높이는 몸 전체(골반·디딤발)에 같이 얹는다
    // 뛰는 동안 몸이 실제로 앞으로 날아간다(맞는 순간까지 최대 0.45m, 발 사이 0.86m보다는 붙지 않게). 전에는 제자리에서 차서 0.95m까지만 닿았는데
    // CPU는 1.25m에서 써서 헛발질만 했다
    // 뛰는 높이는 포물선에 가깝게 오르내린다: sin²이면 꼭대기에서 중력의 3배 넘게 꺾여 휙 떴다 뚝 떨어졌다(플라잉 니)
    if (st.d.fly) { const kj = st.d.limb === 'f', u = clamp((st.t - .3 * st.st) / (.7 * st.st + st.ac + (kj ? .7 : .5) * st.rc), 0, 1); st.hj = st.d.fly * Math.sin(PI * u) ** (kj ? 1.4 : 2); if (st.d.jk) st.hj = this.jkY(st) || 1e-6;
      if (st.fD == null) { const o = this.opp; st.fD = o && st.d.limb === 'f' ? clamp(Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z) - (st.d.jump ? 1.2 : .86), st.d.jump ? -.35 : 0, st.d.jump ? .5 : .45) : 0; st.fU = 0; }
      const fu = sstep(clamp((st.t - (st.d.jump ? .25 : .12) * st.st) / (.85 * st.st), 0, 1)), dfu = fu - st.fU; st.fU = fu;
      if (dfu > 0 && st.fD) { const fw = fwdV(this.yaw, _f1), mx = fw.x * st.fD * dfu, mz = fw.z * st.fD * dfu; this.pos.x += mx; this.pos.z += mz; for (const f of this.ft) { f.p.x += mx; f.p.z += mz; } } }
    // 크게 뛰어드는 손 기술(슈퍼맨 펀치 0.55m)은 뛰어드는 동안에도 거리를 다시 잰다: 시작할 때 거리로만 정하면 상대가 마주 들어올 때
    // 머리끼리 5cm, 몸통 7cm 겹쳤다. 줄일 때는 초당 3(0.55m 기술이면 초속 1.65m)까지만 줄여 몸이 한 프레임에 끌려오지 않게 한다
    if (st.d.lunge > .3 && st.d.limb === 'h' && st.lm != null && st.ph < 2) { const o = this.opp, dd = Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); st.lm = Math.min(st.lm, Math.max(bigLungeLm(dd, st.d.lunge), st.lm - 3 * dt)); }
    if (st.t < st.st * .6) this.aimAt(st, o);
    const T = st.t;
    if (st.bk || st.sd) { const u = sstep(Math.min(1, T / (st.st * .7))), du = u - st.bkU; st.bkU = u; const v = flDir(this.yaw, (st.sd || 0) * .8, 0, -st.bk, _f1); this.pos.x += v.x * du; this.pos.z += v.z * du; }
    // 맞은 돌려차기: 전에는 닿은 뒤에도 남은 준비·적중 시간을 다 채우느라 뻗은 다리를 0.13초쯤 허공에 들고 멈춰 있었다. 닿고 KHD초 뒤 바로 거두고, 남은 시간은 회수에 보탠다
    if (st.hit && st.te == null && st.ph < 2 && st.d.path === 'kick' && st.tH != null && st.tH + KHD < st.st + st.ac) { st.te = st.tH + KHD; }
    const Te = strTe(st);
    if (T < st.st && T < Te) { st.ph = 0; st.e = st.d.limb === 'h' ? punchE(st, T, 0) : .88 * easeIn(T / st.st); }
    else if (T < Te) { st.ph = 1; st.e = st.d.limb === 'h' ? punchE(st, T, st.d.off || 0) : .88 + .12 * ((T - st.st) / st.ac); }
    else {
      if (st.ph < 2) { st.eE = st.te != null ? st.e : 1; st.krE = st.te != null ? st.kr : 1; st.ph = 2; if (!st.hit) { st.whiff = true; st.rc += .07; this.stam -= 1;
        // 빗나간 라운드킥은 받쳐 줄 몸이 없어 골반이 조금 더 돌아갔다 온다. 회수가 더 길어 반격에 노출된다
        if (st.d.path === 'kick' && st.tgt !== 'calf') { st.spin = true; st.rc += .1; } } }
      st.r = (T - Te) / strRc(st); st.e = st.eE * (1 - sstep(st.r));
      // 찬 발은 떠난 자리가 아니라 지금 몸의 스탠스 자리로 내려놓는다. 차는 동안 몸은 10~20cm 움직이는데 발만 옛 자리로 돌아가고, 끝나는 순간에는 스프링에 10cm 뒤처진
      //   실제 발 위치를 디딤점으로 박아서, 로우킥 뒤 앞뒤 스탠스가 51 → 37cm로 좁아진 채 굳고 미들·하이킥은 디딘 지 0.1초 만에 발을 또 떼어 뒤로 옮겼다
      const lnd = st.d.limb === 'f' && !st.d.s360;
      if (lnd) { const [lx, lz] = this.footLocal(st.li), tl = Math.min(.3, Math.max(0, 1 - st.r) * strRc(st)); fl(this.pos.x + this.vel.x * tl, this.pos.z + this.vel.z * tl, this.yaw, lx, .07, lz, st.G); this.uncross(st.li, lx, st.G); }
      if (st.r >= 1) { this.strike = null; if (st.d.limb === 'f') { this.ft[st.li].p.copy(lnd ? st.G : this.J[FT_IDX[st.li]]); this.ft[st.li].p.y = .07; }
        if (st.d.limb === 'f' || st.d.s360) { this.rsT = RST; this.rsM = st.d.fly || st.d.s360 ? RST - RSM : 9; const bd = this.buf && STR[this.buf.n], nx = bd && bd.limb === 'f' && !bd.s360 ? (bd.lead ? this.stance : -this.stance) > 0 ? 0 : 1 : -1; /* 바로 이어 찰 발 */ for (let i = 0; i < 2; i++) { const [lx, lz] = this.footLocal(i), f = this.ft[i]; fl(this.pos.x, this.pos.z, this.yaw, lx, .07, lz, _f3); this.rsF[i] = f.t < 1 || Math.hypot(_f3.x - f.p.x, _f3.z - f.p.z) > (i === nx ? RSN : i === st.li && !st.d.s360 ? RSL : RSE); } } }
    }
    if (st.d.limb === 'f') this.kickPhase(st, T);
    else if (st.d.chain) this.chainPhase(st, T);
    else if (st.d.cht) {
      // 훅·어퍼: 골반이 먼저 돌고 가슴이 뒤따른다(모캡 Punching: 골반 71°가 가슴 80°보다 0.1초쯤 앞선다). 나가기 직전 가슴이 살짝 반대로 감긴다. 회수는 가슴부터
      //   전에는 골반과 가슴이 팔 진행도(e)에 맞춰 한꺼번에 합쳐 30~40°만 돌아 팔로만 치는 것처럼 보였다
      if (st.ph === 0) { const u = T / st.st, b = u < .5 ? Math.sin(PI * u / .5) : 0; st.pv = sstep(u / .85); st.cv = sstep((u - .15) / .95) - .08 * b * b; }
      else if (st.ph === 1) { st.pv = 1; st.cv = sstep((T / st.st - .15) / .95); }
      else { const r = st.r; st.cv = 1 - sstep(r / .9); st.pv = 1 - sstep((r - .08) / .92); }
    }
  }
  // 몸 전체로 치는 펀치(크로스): 뒷발 앞꿈치 회전 → 골반 → 어깨 → 팔 순서로 조금씩 늦게 출발한다.
  // 회수는 반대로 팔이 먼저 같은 길로 돌아오고, 어깨·골반·발이 뒤따른다
  chainPhase(st, T) {
    if (st.ph === 0) {
      const u = T / st.st;
      st.kf = sstep(u / .5); st.kp = sstep((u - .05) / .6); st.ks = sstep((u - .2) / .65);
      st.e = punchE(st, T, st.d.off || 0);
    } else if (st.ph === 1) { st.kf = st.kp = st.ks = 1; }
    else { const r = st.r; st.ks = 1 - sstep((r - .05) / .8); st.kp = 1 - sstep((r - .12) / .85); st.kf = 1 - sstep((r - .2) / .8); }
  }
  // 킥 단계: 실제 킥은 골반부터 돌고(근위→원위) 무릎이 먼저 접혀 올라간 뒤, 골반 회전이 거의 끝날 무렵 무릎이 펴지며 정강이가 들어간다.
  // kc 무릎 접기, kr 골반·디딤발 회전, kx 무릎 펴기(0~1). fp는 발이 궤적 위 어디쯤인지.
  kickPhase(st, T) {
    if (st.ph === 0) {
      const u = T / st.st;
      // 스텝이 있으면 차는 발은 디딤발이 땅에 닿을 무렵부터 뜬다(두 발이 동시에 뜨지 않게)
      const u0 = (st.kd || 0) * .8, v = Math.max(0, u - u0) / (1 - u0);
      if (st.Gs) { const a = sstep(clamp(u / Math.max(u0, .01), 0, 1)); st.G.lerpVectors(st.G0, st.Gs, a); st.G.y += .05 * Math.sin(PI * a); } // 높이도 G0에서 이어 간다: 로킥을 체크하느라 든 발이 한 프레임에 바닥으로 떨어졌다
      // 미들·하이킥(rk)은 모캡 라운드하우스 순서에 맞춘다: 골반은 맞는 순간까지 계속 돌고, 발은 일찍부터 앞으로 나온다.
      //   전에는 골반이 준비 80%에 다 돌아 버리고 발은 뒤에 처져, 무릎이 접힌 채(88°) 맞고 막판에 무릎이 안쪽으로 0.15m 튀었다
      const rk = st.d.path === 'kick' && st.d.turn > 1.3, x0 = rk ? .2 : .42, ka = rk ? .5 : .4;
      // 로킥은 접는 동작(kc)을 준비 85%까지 늘린다: 절반 만에 다 접으면 발이 0.1초에 초속 9~12m까지 튀어 나갔다가 중간에 4~8m로 멈칫하고 다시 나갔다(무릎 63~69mm 튐)
      st.kc = sstep(v / (rk && st.d.tgt === 'leg' ? .85 : .5)); st.kr = rk ? sstep((u - .15) / .9) : sstep((u - .08) / .72); st.kx = sstep((v - x0) / ((rk ? .7 : 1) - x0)); // 돌려차기는 준비 70%에 다 펴기 시작해 닿을 때 다리가 펴져 있게 한다(1이면 무릎이 70° 굽은 채 닿았다)
      // 발 진행도: kx(sstep)를 그대로 쓰면 준비 끝에서 발이 0.88 지점에 거의 멈췄다가 적중 단계에서 일정한 속도(0.12/ac)로 다시 출발해
      // 무릎·발이 튀었다(팁킥 0.18). 끝 기울기가 m인 3차 곡선(시작 기울기 0)으로 바꿔 두 단계의 발 속도를 잇는다
      // 킥(돌려차기·앞차기): 전에는 발이 준비 중간에 가장 빠르고 목표 앞에서 미리 느려져, 맞는 순간 속도가 최고 속도의 35~59%였다(갖다 대고 미는 모양).
      //   준비 끝 진행도를 FE로 낮추고 끝 속도(m)를 높여 닿을 때까지 빨라지게 한다. 두 구간(kc·kx) 사이에서 발이 멈칫하지 않게 뻗는 구간도 일찍(xf) 시작한다
      //   오블리크 킥도 같다: 전에는 접힌 채 있다가 마지막 3프레임에 한꺼번에 펴져 무릎이 7~12cm 튀었다
      { const sn = st.d.path === 'obl' || st.d.path === 'kick' || st.d.path === 'front' || st.d.path === 'back', kf = st.d.path === 'obl' ? [1.5, .65, .5] : st.d.path === 'front' || st.d.path === 'back' ? KFF : st.d.tgt === 'leg' ? KFL : rk && !st.d.lead ? st.d.tgt === 'head' ? KFH : KFR : KFK, xf = sn ? x0 * kf[2] : x0, x = clamp((v - xf) / (1 - xf), 0, 1), m = sn ? kf[0] : clamp(.12 * (1 - x0) * (1 - u0) * st.st / (.88 * (1 - ka) * (st.ac || .1)), 0, 1), FE = sn ? kf[1] : .88;
        st.fE = FE; if (sn) st.fS = FE * (1 - ka) * m / ((1 - xf) * (1 - u0) * st.st);
        st.fp = FE * (ka * st.kc + (1 - ka) * ((3 - m) * x * x + (m - 2) * x * x * x));
        if (rk) { const a = (1 - u0) * st.st, K = st.pK = st.d.tgt === 'calf' && st.d.lead ? PKC : st.d.tgt === 'leg' || st.d.tgt === 'calf' ? PKR : st.d.lead ? st.d.sw ? PKS : PKL : st.d.tgt === 'head' ? PKH : PKB; st.pol = a / (a + st.ac * K[8]); st.fp = st.pol * v; } }
    // 치는 단계: 준비 끝의 발 속도(q)에서 이어서 시작한다. q < 1이면 3차 곡선(끝 기울기 1.4)으로 맞을 때까지 빨라진다
    //   (전에는 바로 일정한 속도로 넘어가 발이 한 프레임에 두 배로 빨라지며 발끝·무릎이 0.1m 튀었다)
    } else if (st.ph === 1) { st.kc = st.kx = 1; st.kr = st.d.path === 'kick' && st.d.turn > 1.3 ? sstep((T / st.st - .15) / .9) : 1; { const w = clamp((T - st.st) / st.ac, 0, 1); const q = st.fS ? st.fS * st.ac / (1 - st.fE) : 0; st.fp = st.pol ? st.pol + (1 - st.pol) * w : !st.fS ? .88 + .12 * w : st.fE + (1 - st.fE) * (q < 1 ? w * ((1 - w) * (1 - w) * q + w * (3 - 2 * w) + 1.4 * w * (w - 1)) : 1 - Math.pow(1 - w, clamp(q, 1, 8))); } }
    else {
      // 회수: 무릎을 먼저 다시 접고, 골반은 조금 늦게 풀리며, 마지막에 발을 내려놓는다
      // 다 편 다리를 접는 데 조금 더 걸린다(0.6이면 무릎이 한 프레임에 40° 접혔다)
      const r = st.d.path === 'back' ? st.r : Math.min(1, st.r / KRE * (1 + (st.spin ? lerp(KRW, KRS[st.n] || KRS.d, st.cz) : KRW) * (1 - Math.min(1, st.r / KRE)))); // 백 스핀 킥은 몸이 반 바퀴 도는 중이라 서두르면 무릎이 튄다
      st.kx = 1 - sstep(r / lerp(.8, st.spin && KXKS[st.n] || KXK, st.cz)); st.kr = 1 - sstep((r - .08) / .8); st.kc = 1 - sstep((r - .3) / .7);
      if (st.spin) st.kr = 1 - sstep((r - .3) / .7) + .25 * Math.sin(PI * clamp(r / .75, 0, 1));
      if (st.te != null) st.kr *= st.krE;
      st.fp = .4 * st.kc + .6 * st.kx;
      if (st.fpH != null) st.kx *= st.kxE; // 맞고 멈춘 킥: 멈춘 만큼 편 다리에서 접기 시작한다
    }
    // 몸통·머리 킥이 맞으면 거기서 멈춘다: 안 그러면 빗나간 킥처럼 궤적 끝(목표 너머 0.28m)까지 그대로 가서 정강이가 상대 몸통 한가운데를 지나
    // 반대편으로 빠졌다(맞는 거리 1.1m에서도 다리 축이 몸통 축 0.01m까지). 맞은 뒤 진행(fp)과 펴기(kx)는 4~5%만 더 가고 0.03초에 걸쳐 멈춘다
    // 백 스핀 킥도 맞은 뒤 발이 궤적 끝까지 계속 올라가(0.92 → 1.21m) 몸통을 0.2m(다리+몸통 굵기 전부) 뚫고 들어갔다: 같이 멈춘다
    if (st.ph < 2 && st.hit && (st.d.path === 'kick' || st.d.path === 'back')) { // 로우킥·카프킥도 맞으면 멈춘다(안 멈추면 발이 허벅지를 뚫고 두 다리 사이로 지나갔다)
      if (st.fpH == null) { st.fpH = st.fp; st.kxH = st.kx; st.tH = T; }
      const c = 1 - Math.exp(-(T - st.tH) / .03); const bk = st.d.path === 'back' ? BSKF : .04; st.fp = Math.min(st.fp, st.fpH + bk * c); st.kx = Math.min(st.kx, st.kxH + (bk + .01) * c); st.kxE = st.kx;
    }
  }
  // 타격 판정용 선분
  strikeSeg() {
    const st = this.strike, d = st.d, i = st.li, Jn = this.J;
    if (d.limb === 'h') return [_f3.lerpVectors(Jn[EL_IDX[i]], Jn[HA_IDX[i]], .55), Jn[HA_IDX[i]], .065];
    // 팁킥은 발끝을 세우고 발바닥(앞꿈치)으로 밀기 때문에 발목에서 앞쪽으로 판정을 낸다
    if (d.path === 'front' || d.path === 'back') return [Jn[FT_IDX[i]], fwdV(this.yaw + (d.path === 'back' ? PI : 0), _f3).multiplyScalar(.14).add(Jn[FT_IDX[i]]), .07]; // 백 스핀 킥은 등 뒤(상대 쪽)로 뒤꿈치를 민다
    // 니킥은 무릎 끝, 오블리크 킥은 뒤꿈치·발바닥으로 맞힌다
    if (d.path === 'knee') return [_f3.lerpVectors(Jn[HIP_IDX[i]], Jn[KN_IDX[i]], .6), _f5.copy(Jn[KN_IDX[i]]).addScaledVector(fwdV(this.yaw, _f4), .07), .085];
    if (d.path === 'obl') return [_f3.lerpVectors(Jn[KN_IDX[i]], Jn[FT_IDX[i]], .7), Jn[FT_IDX[i]], .075];
    return [_f3.copy(Jn[KN_IDX[i]]), Jn[TOE_IDX[i]], .075];
  }
  // ---- 태클 ----
  // 차는 발이 아직 떠 있으면(0.3m 위) 태클을 바로 걸지 않고 발이 내려올 때까지(최대 0.4초) 미뤄 둔다.
  // 킥 도중 태클로 넘어가면 가슴 높이에 있던 발이 몇 프레임 만에 바닥으로 끌려 내려오며 무릎이 반대쪽으로 뒤집혔다(무릎 초속 33~43m)
  kickUp() { const st = this.strike; return !!(st && st.d.limb === 'f' && this.J[FT_IDX[st.li]].y > .3); }
  tryShoot(kind) { if (this.kickUp()) { this.shB = { kind, t: .4 }; return; } this.startShoot(kind); }
  startShoot(kind) {
    this.shB = null;
    if (this.stam < 10) return;
    this.state = 'shoot'; this.dropStrike(); this.buf = null;
    // 싱글렉은 처음부터 가까운(앞) 다리 하나를 노린다
    { const o = this.opp; this.sh = { kind, t: 0, id: ++SID, done: false, leg: o.J[J.KNL].distanceToSquared(this.J[J.PEL]) < o.J[J.KNR].distanceToSquared(this.J[J.PEL]) ? 0 : 1 }; }
    this.stam -= kind === 'double' ? 13 : 10; this.stats.tda++; SFX.whoosh(.8);
  }
  updateShoot(dt, dist, o) {
    const s = this.sh; s.t += dt;
    const fw = fwdV(this.yaw, _f1), spd = s.t < .1 ? 1.2 : s.t < .36 ? 4.3 : 0, k = kexp(12, dt);
    this.vel.x += (fw.x * spd - this.vel.x) * k; this.vel.z += (fw.z * spd - this.vel.z) * k;
    if (!s.done && s.t >= .28 && dist < 1.0 && o.takeable()) { s.done = true; this.g.takedown(this, o, s.kind); return; }
    if (s.t >= .45 && !s.done) { s.done = true; this.state = 'stuffed'; this.stuffT = .5; this.sprw = false; this.vel.multiplyScalar(.3); }
  }
  trySprawl(o) {
    if (this.sprawlLock > 0) return;
    // 다리가 떠 있으면(킥을 차는 중이거나 끊긴 킥 발이 내려오는 중) 스프롤할 수 없다. 실제로도 킥에 태클을 맞추면 넘어간다.
    // 전에는 차던 다리가 한 번에 몸 뒤로 던져져 발·무릎이 0.3~0.6m 튀었다. 잠금 없이 무시만 해서 발이 닿은 뒤 다시 누르면 된다
    if ((this.strike && this.strike.d.limb === 'f') || this.ft.some(f => f.air)) return;
    if (o.state === 'shoot' && o.sh && !o.sh.done && o.sh.t > .03 && o.sh.t < .34) o.sprawledBy(this);
    else this.sprawlLock = .35;
  }
  sprawledBy(o) {
    this.sh.done = true; this.state = 'stuffed'; this.stuffT = .9; this.stam -= 8; this.sprw = true;
    if (this.pos.distanceTo(o.pos) < .9) this.vel.multiplyScalar(.2);
    // 막는 순간의 손(어깨 기준)·발·골반 높이에서 출발해 새 자세로 옮긴다: 목표가 한 프레임에 바뀌어 무릎·팔꿈치가 0.10~0.15m씩 튀었다
    o.state = 'sprawl'; o.sprT = .55; o.dropStrike(); for (const f of [this, o]) f.spr0 = [f.J[J.HAL].clone().sub(f.J[J.SHL]), f.J[J.HAR].clone().sub(f.J[J.SHR]), f.J[J.FTL].clone(), f.J[J.FTR].clone(), f.J[J.PEL].y];
    this.g.event(o, '스프롤!'); this.g.rs(o).score += 3; SFX.thud();
  }
  takeable() { return ['stand', 'stuffed', 'shoot', 'reach', 'sprawl'].includes(this.state); }
  startReach() {
    if (this.stam < 6) return;
    this.state = 'reach'; this.rcT = 0; this.rcDone = false; this.stam -= 5; this.dropStrike();
  }
  updateReach(dt, dist, o) {
    this.rcT += dt;
    if (!this.rcDone && this.rcT >= .2) {
      this.rcDone = true;
      if (dist < 1.05 && o.takeable() && o.state !== 'shoot') {
        if (o.ltT < .25) { this.g.event(o, '클린치 방어'); this.vel.addScaledVector(fwdV(this.yaw, _f1), -1.5); }
        else return this.g.clinch(this, o);
      }
    }
    if (this.rcT >= .45) this.state = 'stand';
  }
  // ---- 피격 ----
  // 체크로 다리를 든 정도(0~1): 0.08초에 올리고 끝 0.12초에 내린다
  chkU() { return this.chkT > 0 ? sstep(clamp((this.chkD - this.chkT) / .08, 0, 1)) * sstep(clamp(this.chkT / .12, 0, 1)) : 0; }
  // 끊긴 킥의 발이 아직 떠 있으면 그 발로 받는다(다른 발까지 들면 두 발이 다 떴다)
  startCheck(d = .45) { const l = this.stance > 0 ? 0 : 1; this.chkLi = this.ft[1 - l].air && this.ft[1 - l].t < 1 ? 1 - l : l; this.chkT = this.chkD = d; }
  takeHit(att, st, zone) {
    const d = st.d, g = this.g, rock0 = this.rockT > 0;
    let dmg = d.dmg * (att.pw ? att.pw[d.limb === 'f' ? 1 : 0] : 1) * (.6 + .4 * att.stamF) * st.bonus * (1 - .35 * (d.limb === 'f' ? att.legW(st.li) : att.armW(st.li))); // 다친 팔다리로 치면 약하다
    const counter = (this.strike && this.strike.ph < 2) || this.state === 'shoot';
    if (counter) dmg *= 1.35;
    const kc = d.path === 'knee' && this.state === 'shoot'; if (kc) dmg *= 1.6; // 태클로 숙여 들어오는 머리에 니: 들어오는 힘까지 더해진다
    const ang = Math.abs(wrapA(Math.atan2(att.pos.x - this.pos.x, att.pos.z - this.pos.z) - this.yaw));
    if (ang > .6) dmg *= 1.2;
    const ready = this.state === 'stand' && !this.strike;
    if (zone === 'legs' && this.rtT < .3 && ready) {
      att.applyDmg('legs', d.dmg * .6); att.stam -= 4; st.rc += .15;
      if (!(this.chkT > 0)) this.startCheck(.35); this.stats.chk++; g.event(this, '체크!'); SFX.check(); this.pad.rumble(.2, .4, 80); return 'check';
    }
    if (zone !== 'legs' && d.limb === 'h' && this.rtT < .13 && ready) {
      st.rc += .3; this.counterT = .6; SFX.block(); this.pad.rumble(.1, .5, 60); if (this.rtT < PF.parry && this.pfOk()) g.perfect(this, att, 1); else g.event(this, '패리!'); return 'parry';
    }
    let blocked = false;
    if (zone !== 'legs' && this.block && ang < 1.1) { blocked = true; dmg *= zone === 'head' ? .15 : .3; this.stam -= d.dmg * .9; this.bruise(3, d.dmg * .25); this.bruise(4, d.dmg * .25); } // 막은 팔뚝에 멍
    // 맞은 방향
    // 맞는 방향은 치는 쪽이 바라보는 방향이다. 단 몸을 돌려 치는 기술(백 스핀 킥·스피닝 백 피스트)은 그 순간 등이 상대 쪽이라
    //   그대로 쓰면 밀려나야 할 상대가 거꾸로 치는 쪽으로 끌려왔다(백 스핀 킥: 골반이 0.33m 다가와 회수하는 다리에 묻혔다). 이때는 상대 쪽 방향을 쓴다
    const ayw = d.s360 ? Math.atan2(this.pos.x - att.pos.x, this.pos.z - att.pos.z) : att.yaw;
    const afw = fwdV(ayw, _f1), alf = leftV(ayw, _f2), dir = _fd.copy(afw);
    if (d.path === 'hook' || d.path === 'kick') dir.multiplyScalar(.5).addScaledVector(alf, -st.s * .85);
    if (d.path === 'upp') dir.multiplyScalar(.5).y = .8;
    dir.normalize();
    // 밀어 차기(팁 킥류)는 피해가 작아 배를 맞고도 꼿꼿이 선 채 밀리기만 했다. 미는 힘(push)도 몸이 접히는 양(pp)에 넣는다(피해·다운에는 쓰지 않는다)
    const mfw = fwdV(this.yaw, _f3), mlf = leftV(this.yaw, _f4), mlf0 = mlf.clone(), fk = this.flk, pw = dmg * (blocked ? .3 : 1), pp = zone === 'body' && d.path === 'front' ? pw + 2.5 * (d.push || 0) * (blocked ? .3 : 1) : pw;
    dmg *= zone === 'head' ? .62 : zone === 'body' ? .5 : .75 * (d.legx || 1); // 몸통은 더 천천히 쌓인다
    if (zone === 'head') {
      this.applyDmg('head', dmg); if (!blocked) this.nkT = .25; // 목 스프링을 0.2초쯤 4배로: 고개가 충격을 바로 따라 돈다
      this.stun += (d.stun || dmg) * (blocked ? .15 : 1) * (1 + (100 - this.hp.head) / 80) * (counter ? 1.4 : 1) * (kc ? 1.8 : 1);
      fk.vhp += dir.dot(mfw) * pw * 1.6 - (d.path === 'upp' ? pw : 0); fk.vhy += dir.dot(mlf) * pw * 1.8; fk.vhr -= dir.dot(mlf) * pw * .8; /* 고개 옆 기울기(hr)는 +가 정수리를 오른쪽(-x)으로 눕힌다. 왼쪽(+x)으로 밀리면 정수리도 왼쪽으로 가야 해 부호를 뒤집었다(전에는 훅·하이킥에 정수리가 주먹 쪽으로 기울었다: 외부 검토 지적, 회전 순서로 확인) */
    } else if (zone === 'body') {
      this.applyDmg('body', dmg); this.stam -= dmg * (blocked ? .3 : .9); fk.vsp += pp * 1.4; if (!blocked) this.bruise(0, dmg * 1.3);
    } else { this.applyDmg('legs', dmg); fk.vsp += pw * .4; }
    // 다리: 맞은 쪽(공격 발에 가까운 무릎)에 멍과 무릎 부담. 오블리크 킥 정타는 무릎을 뒤로 꺾을 수 있다
    let kneeBreak = false;
    if (zone === 'legs' && !blocked) {
      const tip = att.J[d.limb === 'f' ? FT_IDX[st.li] : HA_IDX[st.li]], li = tip.distanceTo(this.J[J.KNL]) < tip.distanceTo(this.J[J.KNR]) ? 0 : 1;
      this.bruise(1 + li, dmg * 1.4);
      if (d.limb === 'f') {
        const lead = li === (this.stance > 0 ? 0 : 1), clean = d.path === 'obl' && lead && this.ft[li].t >= 1 && this.kneeFlex(li) < 54; // 땅을 딛고 체중이 실린 앞다리, 평소 스탠스(약 50°)보다 펴진 무릎
        const into = Math.max(0, this.vel.dot(fwdV(this.yaw, _f1))); // 앞으로 들어오며 체중을 실은 다리
        this.jointLoad(li, d.path === 'obl' ? (clean ? 9 + 4 * into : 3) : dmg * .18);
        if (clean) { const L = this.inj.jt[li] / 100; kneeBreak = chance(INJ.oblBreak * (1 + 2.5 * L * L) * (1 + Math.min(1.5, into))); }
        st.clean = clean;
        // 로우킥·카프킥을 맞으면 맞은 발이 차는 방향(정강이가 쓸고 가는 쪽)으로 밀려 미끄러지고 무릎이 꺾이며 주저앉는다.
        // 전에는 몸통이 살짝 숙여질 뿐 맞은 다리가 그대로 서 있어 다리를 걷어차인 느낌이 없었다. 밀린 발은 보통 걸음처럼 제자리로 돌아온다
        if (d.path === 'kick') {
          const f = this.ft[li];
          if (f.t >= 1 && this.state === 'stand' && !(this.strike && this.strike.d.limb === 'f' && this.strike.li === li)) {
            const calf = st.tgt === 'calf', m = calf ? clamp(.1 + pw * .008, .1, .2) : clamp(.07 + pw * .006, .07, .17);
            // 차는 중(다른 발이 떠 있음)에 디딤다리를 맞으면 발이 뜨지 않고 바닥에서 쓸려 밀리며 몸이 주저앉고, 차던 발을 급히 내려 딛는다. 전에는 차던 발이 88cm 높이에 있는데 디딤발도 35cm 떠서 허공에 매달린 것 같았다
            const o = this.ft[1 - li], sp = this.strike && this.strike.d.limb === 'f' && this.strike.li !== li || o.t < .6 && o.air;
            if (sp) this.swp = { t: 0, m: calf ? .14 : .1 };
            f.a.copy(f.p); f.b.set(f.p.x + dir.x * m, .07, f.p.z + dir.z * m); f.t = 0; f.air = false; f.d = calf ? .24 : .17;
            // 카프킥은 종아리 아래를 쓸어 앞발이 땅에서 뜬다(실제 경기에서 맞은 발이 들리며 중심이 무너진다). 공중 스텝의 초속도로 발을 띄웠다가 내려 딛는다
            if (calf && !sp) { f.v0 = f.v0 || new V3(); f.v0.set(dir.x * 2.2, 3.6, dir.z * 2.2); f.air = true; f.te = 0; f.lo = false; f.k0 = null; f.kw = 40; }
          }
          fk.vsp += pw * .5;
        }
      }
    }
    { const m = (zone === 'legs' ? .012 : .03) * pp; fk.vpx += dir.x * m; fk.vpz += dir.z * m; }
    // 막아도 세게 차이면 가드째로 몸이 밀린다: 막은 피해(5% 미만)로만 밀면 헤드킥을 막고도 머리가 2cm밖에 안 움직여 벽을 찬 것 같았다
    if (blocked && zone !== 'legs' && d.dmg >= 7) { const q = d.dmg * (d.limb === 'f' ? 1 : .6); fk.vpx += dir.x * .05 * q; fk.vpz += dir.z * .05 * q; fk.vhr -= dir.dot(mlf0) * q * .4; fk.vhp += dir.dot(fwdV(this.yaw, _f3)) * q * .7; fk.vbr -= dir.dot(mlf0) * q * .22; fk.vby -= dir.dot(mlf0) * q * .1; }
    // 헤드킥·스피닝 백 피스트를 깨끗이 맞으면 상체가 맞은 쪽으로 휘청이고 몸도 그쪽으로 밀린다. 머리가 밀리는 거리가 24~26cm로 오버핸드(31cm)보다 작아서 큰 기술에 맞은 티가 안 났다(값은 추정)
    if (!blocked && zone === 'head' && this.state === 'stand' && (d.path === 'kick' || d.s360)) { const q = pw * .8, x = dir.dot(mlf0); fk.vbr -= x * q * .3; fk.vby -= x * q * .12; fk.vpx += dir.x * .06 * q; fk.vpz += dir.z * .06 * q; this.vel.x += dir.x * .8; this.vel.z += dir.z * .8; }
    if (blocked) { this.guardHit(dir, d, zone, mlf0); this.guardLoad(att, d, dir); }
    // 센 킥은 가드로 막아도 몸째로 밀려 한두 걸음 옮긴다(전에는 헤드킥을 막고도 발이 제자리였다). 밀리는 크기는 추정
    const push = (d.push || .7) * (blocked ? .6 : 1) + (blocked && d.limb === 'f' && zone !== 'legs' ? Math.max(0, d.dmg - 5) * .15 : 0);
    this.vel.x += dir.x * push; this.vel.z += dir.z * push;
    // 링: 로프 가까이에서 맞아 로프 쪽으로 밀리면 바로 로프에 튕긴다(다음 프레임엔 걷기 입력이 밀린 속도를 금방 지워 로프까지 못 갔다)
    if (ARENA_N === RING_N) { const r = ropeBounce(this.pos, this.vel, .5); if (r) g.oct.rope(r.i, r.v, this.pos.x, this.pos.z); }
    if (!blocked) { att.stats.land++; att.stats['l' + zone[0]]++; att.g.rs(att).land++; } else { this.stats.blk++; const q = g.rs(this); q.blk = (q.blk || 0) + 1; }
    att.stats.dmg += dmg; g.rs(att).score += dmg * (blocked ? .25 : 1);
    g.hitFx(this, zone === 'head' ? J.HEAD : J.CHE, pw, blocked);
    { const k = sndK(d, zone), p = clamp(dmg / 15, 0, 1); if (blocked) SFX.block(clamp(d.dmg / 15, 0, 1), k); else { const big = counter && d.dmg >= 5 || rock0 && zone === 'head'; SFX.hit(p, k, (big ? 1 : 0) | (g.cfg.kb ? 0 : 2)); if (big) g.punchIn(clamp(.35 + pw / 25, 0, 1)); if (st.pf) { SFX.pctr(); g.punchIn(.6); g.badge(att, '퍼펙트 카운터!', true); } else g.combo(att, this, counter && d.dmg >= 5); } }
    this.pad.rumble(clamp(pw / 15, .1, 1), .5, 90 + pw * 6); att.pad.rumble(.05, clamp(pw / 20, .1, .6), 50);
    // 휘청이는 채 가드만 올리고 맞고만 있는 것도 심판은 '방어 의사 없음'으로 본다
    if (blocked) { if (zone === 'head' && this.rockT > 0 && this.hurtHit(att, dir, .3, d)) return 'ko'; return 'block'; }
    this.dropStrike();
    // 몸통·다리에는 이런 틈이 없어서, 팁킥이나 미들킥을 배에 맞고 다음 프레임에 크로스를 치기 시작했다(다섯에 하나쯤). 몸통 킥 0.2초, 몸통 펀치 0.08초, 다리 킥 0.1초 동안 새 공격을 막는다(값은 추정)
    if (zone !== 'head') this.hsT = Math.max(this.hsT || 0, zone === 'body' ? (d.limb === 'f' ? .2 : .08) : d.limb === 'f' ? .1 : 0);
    if (zone === 'head') this.hsT = .08; // 머리를 깨끗이 맞으면 5프레임 동안 새 공격을 시작하지 못한다(고개가 젖혀지는 바로 그 순간 훅이 나가 손이 0.2 튀었다). 누른 버튼은 남아 있다 나간다
    if (d.lock) { this.lockT = Math.max(this.lockT, d.lock); if (this.state === 'stand') { const fw = fwdV(this.yaw, _f1), v = this.vel.dot(fw); if (v > 0) this.vel.addScaledVector(fw, -v); } } // 전진을 끊고 잠깐 굳는다
    if (this.state === 'shoot') { this.state = 'stuffed'; this.stuffT = .6; this.sprw = false; this.sh.done = true; }
    const imp = { pos: this.J[zone === 'head' ? J.HEAD : J.CHE].clone(), vec: dir.clone().multiplyScalar(2 + dmg * .18) };
    if (g.cfg.train) { this.stun = Math.min(this.stun, 30); if (zone === 'head' && this.stun >= 26 && this.rockT <= 0) { this.rockT = 1.5; this.rockS = 0; this.stun = 0; g.event(this, '휘청!'); g.punchIn(.8); } this.hitReact(d, zone, dir.dot(mlf0), pp); return 'hit'; } // 연습에서는 쓰러지지 않는다
    if (kneeBreak) { this.inj.jt[this.brk = (this.J[J.KNL].distanceTo(att.J[FT_IDX[st.li]]) < this.J[J.KNR].distanceTo(att.J[FT_IDX[st.li]]) ? 0 : 1)] = 100; g.event(this, '무릎 꺾임!'); imp.pos.copy(this.J[KN_IDX[this.brk]]); imp.vec.copy(dir).multiplyScalar(1.4).setY(-.6); return this.ko(att, imp, 'TKO', '무릎 부상'); }
    if (this.hp.head <= 0) return this.ko(att, imp, 'KO', d.n);
    if (zone === 'head' && this.hp.head < 35 && (dmg >= 10 || counter) && chance((35 - this.hp.head) / 35 * (counter ? .32 : .14) * Math.min(1.4, dmg / 12))) return this.ko(att, imp, 'KO', d.n);
    // 한 방: 체력이 남아 있어도 깨끗하게 들어간 강타(특히 카운터·헤드킥)는 드물게 바로 눕힌다. 실제 UFC 피니시의 절반가량이 1라운드에 나오는 이유
    if (zone === 'head' && !blocked && d.dmg >= 8) {
      const fk = .0145 * (d.dmg / 10) * (counter ? 2.5 : 1) * (1.6 - .6 * this.hp.head / 100);
      const r = Math.random();
      if (r < fk * .22) return this.ko(att, imp, 'KO', d.n);
      if (r < fk * .62) { this.applyDmg('head', 22); return this.knockdown(att, imp, 'head'); }
    }
    // 휘청이는 상대에게 강타가 깨끗이 들어가면 버티지 못하고 쓰러진다(머리가 상했을수록 잘 쓰러진다)
    if (zone === 'head' && this.rockT > 0 && d.dmg >= 8 && chance(.2 + .3 * (1 - clamp(this.hp.head / 60, 0, 1)))) return this.knockdown(att, imp, 'head');
    // 스탠딩 심판 스톱: 휘청이거나 머리가 많이 상한 채 받아치지 못하고 연달아 맞으면 심판이 멈춘다(실제 UFC TKO의 상당수)
    if (zone === 'head' && (this.rockT > 0 || this.hp.head < 30) && this.hurtHit(att, dir, dmg >= 8 ? 1 : .6, d)) return 'ko';
    // 실제 UFC 넉다운은 경기당 0.5회 안팎이라 문턱을 높게 둔다
    if (zone === 'head' && this.stun >= 59) return this.knockdown(att, imp, 'head');
    if (zone === 'body' && this.hp.body <= 0) { this.hp.body = 14; return this.knockdown(att, imp, 'body'); }
    if (zone === 'legs' && !this.lgE && this.hp.legs < 45) { this.lgE = 1; g.event(this, '다리가 풀렸다!'); } // 이때부터 절뚝임이 눈에 띈다
    if (zone === 'legs' && this.hp.legs <= 0) { this.hp.legs = 14; return this.knockdown(att, imp, 'legs'); }
    if (zone === 'head' && this.stun >= 26 && this.rockT <= 0) { this.rockT = ROCK_T; this.rockS = 0; g.event(this, '휘청!'); g.punchIn(.8); }
    this.hitReact(d, zone, dir.dot(mlf0), pp);
    return 'hit';
  }
  // 깨끗이 맞은 강타에 모캡 피격 동작을 건다. 약한 잽은 고개만 젖히는 지금 반동(flk)으로 충분해 빼고, 세기만큼 크게 얹는다. lt: 맞은 힘의 왼쪽 성분
  hitReact(d, zone, lt, pw) {
    if (this.state !== 'stand' || zone === 'legs') return;
    const amp = Math.min(.65, clamp((pw - 4) / 10, 0, 1) * .55 * (1.25 - .25 * this.hp[zone] / 100)); if (amp < .06) return;
    const k = zone === 'body' ? 'body' : d.path === 'hook' || d.path === 'kick' ? 'side' : 'up';
    // 앞 동작이 남아 있으면 그 자세(hrV)를 h0에 옮겨 두고 0.09초 시간상수로 지우며 새 동작을 얹는다
    const V = this.hrV, H = this.hr0 || (this.hr0 = new Array(15).fill(0)); for (let i = 0; i < 15; i++) H[i] = V ? V[i] : 0;
    this.hrc = { k, t: 0, amp: k === 'body' ? amp * .85 : amp, mir: k === 'body' ? lt < 0 : lt > 0, lat: k === 'up' ? 1 : clamp(Math.abs(lt) * 1.4, .25, 1) };
  }
  // 피격 동작 진행. 치거나 막거나 피하기 시작하면 0.06초에 걷어 내 조작을 방해하지 않는다. 돌려주는 값: 얹을 15채널(없으면 null)
  hitReactTick(dt) {
    const c = this.hrc, V = this.hrV || (this.hrV = new Array(15).fill(0)), H = this.hr0; if (!c && !H) return null;
    const on = this.state === 'stand' && !this.strike && !this.block && this.slipT > .3; V.fill(0);
    this.hrw = on ? Math.min(1, (this.hrw ?? 1) + dt / .12) : (this.hrw ?? 1) * Math.exp(-dt / .06);
    if (c) { c.t += dt; const x = c.t * 34; // 원본(30fps)보다 조금 빠르게
      if (x >= HREACT[c.k].length - 1 || this.hrw < .02) { this.hrc = null; } else hreactAdd(V, c.k, x, c.amp * this.hrw, c.mir, c.lat); }
    if (H) { const q = Math.exp(-dt / .09); let m = 0; for (let i = 0; i < 15; i++) { H[i] *= q; V[i] += H[i]; m = Math.max(m, Math.abs(H[i])); } if (m < 1e-3) this.hr0 = null; }
    if (!this.hrc && !this.hr0) this.hrw = 1;
    return V;
  }
  // 휘청이는 중에 받은 타격을 '받아치지 못한 타격'으로 센다. 1.8이 차면 심판이 멈춘다. 직접 타격을 내면 0.5씩 깎인다
  hurtHit(att, dir, w, d) {
    if (this.g.cfg.train) return false;
    this.unans += w; this.unansT = 3.5; if (this.rockT > 0) this.rockT = Math.max(this.rockT, 1.2);
    if (this.unans < 1.8) return false;
    this.ko(att, { pos: this.J[J.HEAD].clone(), vec: dir.clone().multiplyScalar(2.5) }, 'TKO', d.limb === 'f' ? '킥 연타' : '펀치 연타'); return true;
  }
  // ---- 부상 ----
  bruise(k, a) { this.inj.br[k] = Math.min(100, this.inj.br[k] + a); }
  // 관절 과부하: 55를 넘으면 경고(절뚝임·기능 저하)를 한 번 띄운다
  jointLoad(j, a) {
    const t = this.inj.jt, b = t[j]; t[j] = Math.min(100, b + a);
    if (b < 55 && t[j] >= 55 && !this.inj.wn[j]) { this.inj.wn[j] = 1; this.g.event(this, ['절뚝임', '절뚝임', '팔꿈치 통증', '팔꿈치 통증', '어깨 통증', '어깨 통증'][j]); }
  }
  // 경고 단계 기능 저하(0~1): 과부하 45부터 100까지
  legW(i) { return clamp((this.inj.jt[i] - 45) / 55, 0, 1); }
  // 다리 체력이 깎인 정도(0~1): 55에서 시작해 10이면 1. 앞다리에 체중을 덜 싣고(앞꿈치로 딛기) 절뚝인다
  legHurt() { return clamp((55 - this.hp.legs) / 45, 0, 1); }
  armW(i) { return clamp((Math.max(this.inj.jt[2 + i], this.inj.jt[4 + i]) - 45) / 55, 0, 1); }
  kneeFlex(i) { const J0 = this.J, a = _f1.subVectors(J0[KN_IDX[i]], J0[HIP_IDX[i]]), b = _f2.subVectors(J0[FT_IDX[i]], J0[KN_IDX[i]]); return Math.acos(clamp(a.dot(b) / (a.length() * b.length() || 1), -1, 1)) * 57.3; }
  applyDmg(z, d) {
    this.hp[z] -= d; this.lastHit[z] = 0; if (this.g.cfg.train) this.hp[z] = Math.max(TRAIN_FLOOR, this.hp[z]);
    this.cap[z] = Math.max(25, this.cap[z] - d * PERM[z]);
  }
  knockdown(att, imp, why) {
    this.state = 'down'; this.downT = 0; this.strike = null; this.sh = null; this.buf = null; this.kdRound++;
    att.stats.kd++; this.g.rs(att).score += 15; this.g.rs(att).kd = (this.g.rs(att).kd || 0) + 1; this.stun = 18; this.rockT = 9; // 쓰러진 뒤 몇 초는 흔들린 상태: 파운딩을 막지 못하면 심판이 멈춘다
    if (why === 'body' || why === 'legs') { this.rag = this.krag || (this.krag = new KneelRag()); this.rag.start(this, why === 'legs' ? imp.pos : null); } else this.ragStart(imp);
    SFX.thud(); this.g.onKnockdown(this, att, why);
    // UFC엔 3넉다운 룰이 없다. 다만 같은 라운드에 거듭 쓰러지고 머리가 많이 상했으면 심판이 멈춘다
    if (this.g.cfg.kb) { if (this.kdRound >= 3) this.g.finish(att, 'TKO', '3 넉다운'); else this.g.kbCount(this, att); return 'kd'; } // 킥복싱: 같은 라운드 3번 다운이면 TKO, 아니면 카운트
    if (this.kdRound >= 3 && this.hp.head < 45) this.g.finish(att, 'TKO', '심판 스톱');
    return 'kd';
  }
  // Jolt가 준비됐으면 Jolt 래그돌, 아니면 점-막대 래그돌
  ragStart(imp, out) {
    this.rag = Phys.ready ? (this.jrag || (this.jrag = new JoltRagdoll(this.idx))) : this.prag;
    this.rag.out = !!out; this.rag.start(this.J, this.Jp, this.fdt || this.g.dt, imp, this.g.time);
  }
  updateDown(dt) {
    this.rag.step(dt, this.g.time); this.downT += dt;
    this.pos.set(this.rag.p[0].x, 0, this.rag.p[0].z);
    if (this.downT > 2.3 && this.g.phase === 'fight' && !this.kbStay) this.getUp();
  }
  getUp() {
    // 섞기 시작점은 화면에 보이던 관절이다. 래그돌 원래 점(rag.p)에서 시작하면 쓰러진 동안 다시 맞춘 무릎·발끝과 달라 일어서는 첫 프레임에 그 차이만큼 튈 수 있다
    const from = this.J.map(v => v.clone());
    const o = this.opp; this.pos.set(this.rag.p[0].x, 0, this.rag.p[0].z); arenaClamp(this.pos, .5);
    this.yaw = Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z);
    this.state = 'stand'; this.vel.set(0, 0, 0); this.initFeet(); this.buildStand(); this.pose.copy(this.tp); this.pv.zero();
    const dur = this.g.cfg.kb ? 1.7 : 1.2; // 킥복싱은 카운트 안에서 천천히, MMA는 추격당하기 전에 빨리
    this.jb = { from, t: 0, dur, rise: true, kd: true }; /* kd: 다운에서 천천히 일어서기(그라운드가 풀려 0.5초 만에 서는 것과 구분) */ this.lockT = dur; this.rockT = dur + .8;
    // 킥복싱: 한쪽 무릎을 꿇은 채 8을 셀 때까지 쉬었다가 일어난다(a 무릎 꿇기까지, h 쉬는 시간, c 서기까지). a가 1.4초일 때는 누운 상체를 0.6초 만에 세워 벌떡 일어나 보였다
    const c = this.g.kbc; if (this.g.cfg.kb && c && c.f === this) { const kr = this.krag && this.rag === this.krag && !this.krag.leg, kn = this.jb.kn = { a: kr ? .9 : 1.8, c: .85, P: kr ? new Pose().copy(this.krag.P) : null }; kn.h = Math.max(.15, 8 * KCNT + .3 - kn.c - c.t - kn.a); this.jb.dur = this.lockT = kn.a + kn.h + kn.c; this.rockT = this.lockT + .8; if (!kr) this.proneRise(kn, from); }
  }
  // 엎드려 쓰러졌으면 팔로 밀어 네발로 엎드렸다가 상대 쪽으로 돌며 한 발을 앞에 딛는다. 전에는 엉덩이로 돌아앉느라 한쪽 다리가 옆으로 높이 들려 돌아갔다
  //   누운 관절을 자세 값(D)으로 바꾸고, 남는 차이(e)는 0.3초쯤에 걸쳐 푼다
  proneRise(kn, F) {
    const X = _f1.subVectors(F[J.SHL], F[J.SHR]).normalize(), Y = _f2.subVectors(F[J.CHE], F[J.PEL]).normalize(), z = _f3.crossVectors(X, Y); if (z.y > -.6 || Math.abs(Y.y) > .5) return;
    const y0 = Math.atan2(Y.x, Y.z), tw = wrapA(this.yaw - y0);
    const D = new Pose().copy(this.pose), fr = (l, r, q) => { const x = _f1.subVectors(F[l], F[r]).normalize(), y = _f2.subVectors(F[J.CHE], F[J.PEL]); y.addScaledVector(x, -y.dot(x)).normalize(); return q.setFromRotationMatrix(_rm.makeBasis(x, y, _f3.crossVectors(x, y))); };
    fr(J.HIPL, J.HIPR, D.pq); fr(J.SHL, J.SHR, D.sp).premultiply(_kq.copy(D.pq).invert()); D.nk.identity(); D.pel.copy(F[J.PEL]);
    for (let i = 0; i < 2; i++) { D.h[i].copy(F[HA_IDX[i]]); D.f[i].copy(F[FT_IDX[i]]); D.ep[i].addVectors(F[SH_IDX[i]], F[HA_IDX[i]]).multiplyScalar(-.5).add(F[EL_IDX[i]]); D.kp[i].addVectors(F[HIP_IDX[i]], F[FT_IDX[i]]).multiplyScalar(-.5).add(F[KN_IDX[i]]); D.td[i].subVectors(F[TOE_IDX[i]], F[FT_IDX[i]]); for (const v of [D.ep[i], D.kp[i]]) if (v.lengthSq() > 1e-4) v.normalize(); }
    solvePose(D, _KJ); kn.F = { D, y0, tw, ft: [0, 1].map(i => lerp(.26, .52, sstep(clamp((.8 - F[HIP_IDX[i]].distanceTo(F[FT_IDX[i]])) / .35, 0, 1)))), sp: [D.ep[0], D.ep[1], D.kp[0], D.kp[1]].map(v => ({ p: v.clone(), v: 0, a: null })), e: F.map((v, j) => v.clone().sub(_KJ[j])) };
  }
  // 네발로 엎드려 가는 자세(머리 방향 yaw, 골반 자리 x·z). q는 매트에 댄 무릎에서 허벅지가 선 각도(0 엎드림, π/2 네발)
  //   엉덩이 높이와 발 자리를 허벅지 각도에서 정한다: 엉덩이와 발을 따로 옮기면 무릎이 매트 밑으로 들어가야 해서 위로 뒤집혔다
  fourPose(K, yaw, x, z, q) {
    const fw = fwdV(yaw, _kf), lf = leftV(yaw, _kl), hy = .07 + DIM.th * Math.sin(q), c = Math.cos(q), m = sstep(q / PI * 2); K.copy(this.pose); K.pel.set(x, hy + .035 * m + .03, z); kTorso(K, yaw, lerp(1.5, 1.28, m), lerp(-.1, .12, m), -.55);
    for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1;
      K.f[i].copy(K.pel).addScaledVector(fw, -.07 - DIM.th * c - DIM.sh * .97).addScaledVector(lf, sd * .15).setY(.09); K.kp[i].copy(fw).multiplyScalar(DIM.th * (1 - c)).setY(-hy).addScaledVector(lf, sd * .05).normalize(); K.td[i].copy(fw).multiplyScalar(.4).setY(-.7);
      kChest(K, sd * .2, 0, 0, K.h[i]).addScaledVector(fw, .08).setY(.06); K.ep[i].copy(lf).multiplyScalar(sd * .6).addScaledVector(fw, -.6).setY(.2); }
    return K;
  }
  proneStep(n, u, K, dt) {
    const q = n.F, D = q.D, S = this.J, a = v => sstep(clamp(v, 0, 1)), r = a((u - .3) / .68), h0 = fwdV(q.y0, _f1), wa = a((u - .04) / .5), wh = a(u / .26), l = this.stance > 0 ? 0 : 1, sl = l ? -1 : 1;
    const H = this.fourPose(_KH, q.y0 + q.tw * r, D.pel.x - h0.x * .14 * wa, D.pel.z - h0.z * .14 * wa, wa * PI / 2), P = _KP.copy(D).toward(H, wh, [wh, wh, a(u / q.ft[0]), a(u / q.ft[1])]); // 접힌 다리는 발을 천천히 옮긴다: 빨리 옮기면 뒤로 뻗었다가 다시 당기며 발이 엉덩이 옆을 휙 지나가 무릎이 튀었다
    for (let i = 0; i < 2; i++) { P.h[i].y += Math.sin(PI * wh) * .04; P.kp[i].copy(H.kp[i]); P.ep[i].copy(H.ep[i]); }
    const wt = a((u - .52) / .46), wl = a((u - .5) / .42), wr = a((u - .5) / .5), wg = a((u - .5) / .4); P.toward(K, wt, l ? [wg, wt, wr, wl] : [wt, wg, wl, wr]);
    // 앞발은 엉덩이 옆 바깥으로 돌아 앞에 딛는다
    const b = Math.sin(PI * wl), o = leftV(this.yaw, _f2).multiplyScalar(sl * b); P.f[l].y += .1 * b; P.f[l].addScaledVector(o, .1); P.kp[l].addScaledVector(o, .5);
    solvePose(P, _KJ);
    // 무릎과 팔꿈치는 누워 있던 방향에서 팔다리 축 둘레로 돌아간다(스프링). 방향을 곧장 섞으면 0을 지나며 한 프레임에 뒤집혔다. 매트 밑으로 돌게 되면 반대쪽으로 돈다
    const wz = a((u - .8) / .2);
    for (let c = 0; c < 4; c++) { const i = c & 1, leg = c > 1, e = q.sp[c], T = (leg ? P.kp : P.ep)[i], A = _KJ[(leg ? HIP_IDX : SH_IDX)[i]], ax = _f1.subVectors(leg ? P.f[i] : P.h[i], A).normalize(), t = _f2.copy(T);
      e.p.addScaledVector(ax, -e.p.dot(ax)); t.addScaledVector(ax, -t.dot(ax)); if (e.p.lengthSq() < 1e-6) e.p.copy(t); e.p.normalize(); if (t.lengthSq() < 1e-4) continue; t.normalize();
      // 엉덩이가 아직 낮으면 무릎이 몸 밑으로 들어갈 자리가 없다: 목표 방향을 매트에 안 닿을 만큼 바깥으로 눕힌다
      const L = leg ? DIM.th : DIM.up, B = (leg ? P.f : P.h)[i], cy = (A.y + B.y) / 2, h = Math.sqrt(Math.max(1e-4, L * L - A.distanceToSquared(B) / 4));
      matPole(t, ax, cy, h, leftV(q.y0 + q.tw * r, _f5), i ? -1 : 1);
      let an = Math.atan2(_f3.crossVectors(e.p, t).dot(ax), e.p.dot(t)); if (e.a != null) an += TAU * Math.round((e.a - an) / TAU); /* 처음 고른 쪽에서 각도를 이어 센다 */ else if (Math.abs(an) > .5) {
        // 도는 동안 무릎·팔꿈치가 가장 낮아지는 높이를 두 방향으로 재서, 매트에 닿게 되면 덜 내려가는 쪽으로 돈다: 매트에 걸렸다가 풀리며 한 프레임에 6~8cm 튀었다
        const low = w => { let m = 9; for (let z = 1; z < 6; z++) m = Math.min(m, cy + h * _f3.copy(e.p).applyAxisAngle(ax, w * z / 6).y); return m; }, a2 = an - Math.sign(an) * TAU, y1 = low(an); if (y1 < .06 && low(a2) > y1 + .03) an = a2; } e.a = an;
      const d = Math.min(dt, 1 / 30), W = 10; e.v = (e.v + W * W * clamp(an, -1.2, 1.2) * d) / (1 + 2 * W * d); e.p.applyAxisAngle(ax, e.v * d);
      if (!leg) { const c = matPole(_f3.copy(e.p), ax, cy, h, e.p, 1, .04), b = Math.atan2(_f4.crossVectors(e.p, c).dot(ax), e.p.dot(c)), m = 10 * d * a(u / .06); e.p.applyAxisAngle(ax, clamp(b, -m, m)); } // 팔꿈치가 매트 밑으로 들어가면 바깥으로 민다(risePose와 같다)
      T.copy(t).multiplyScalar(wz).addScaledVector(e.p, 1 - wz); }
    solvePose(P, _KJ); const x = 1 - a(u / .22); for (let j = 0; j < NJ; j++) { S[j].copy(_KJ[j]); if (x > 0) S[j].addScaledVector(q.e[j], x); }
    // 무릎·팔꿈치 자리는 위에서 정한 방향으로만 둔다(뼈 길이는 뒤에서 맞춘다): 남는 차이를 더하면 팔다리 축을 가로질러 뒤집혔다
    if (wz < 1) for (let c = 0; c < 4; c++) { const i = c & 1, leg = c > 1, m = (leg ? KN_IDX : EL_IDX)[i], A = S[(leg ? HIP_IDX : SH_IDX)[i]], B = S[(leg ? FT_IDX : HA_IDX)[i]], L = leg ? DIM.th : DIM.up, h = Math.sqrt(Math.max(1e-4, L * L - A.distanceToSquared(B) / 4)); S[m].lerp(_f1.addVectors(A, B).multiplyScalar(.5).addScaledVector(q.sp[c].p, h), 1 - wz); }
  }
  // 한쪽 무릎 꿇은 자세: 앞발은 설 자리에 딛고 뒤 무릎을 매트에 댄다. 앞 팔뚝은 무릎에 얹고 고개를 든다
  oneKnee(K, t) {
    const S = this.pose, fw = fwdV(this.yaw, _kf), lf = leftV(this.yaw, _kl), l = this.stance > 0 ? 0 : 1, r = 1 - l, sl = l ? -1 : 1; K.copy(S);
    K.pel.copy(S.f[l]).addScaledVector(fw, -.36).addScaledVector(lf, -sl * .12); K.pel.y = .55 + .005 * Math.sin(t * 4.5); kTorso(K, this.yaw, .12, .3 + .015 * Math.sin(t * 4.5), -.22);
    K.f[r].copy(K.pel).addScaledVector(fw, -.24).addScaledVector(lf, -sl * .13).setY(.1); K.kp[r].copy(fw).addScaledVector(lf, -sl * .2).setY(-.5); K.td[r].copy(fw).multiplyScalar(.5).setY(-.6);
    K.kp[l].copy(fw).addScaledVector(lf, sl * .25).setY(.3);
    K.h[l].copy(S.f[l]).addScaledVector(fw, -.06).addScaledVector(lf, sl * .02).setY(.62); K.ep[l].copy(lf).multiplyScalar(sl * .7).addScaledVector(fw, -.3).setY(-.5);
    kChest(K, -sl * .13, -.12, .27, K.h[r]); K.ep[r].copy(lf).multiplyScalar(-sl * .5).setY(-.8); return K;
  }
  kneelRise(jb, dt) {
    const n = jb.kn, t = jb.t, K = this.oneKnee(_KK, t), S = this.J;
    if (t < n.a + n.h) { const u = clamp(t / n.a, 0, 1);
      if (n.P) { const w = sstep(u), l = this.stance > 0 ? 0 : 1; _KP.copy(n.P).toward(K, w); _KP.f[l].y += .08 * Math.sin(PI * w); solvePose(_KP, _KJ); for (let j = 0; j < NJ; j++) S[j].copy(_KJ[j]); }
      else if (n.F) this.proneStep(n, u, K, dt);
      else { solvePose(K, _KJ); for (let j = 0; j < NJ; j++) S[j].copy(_KJ[j]); if (u < 1) this.risePose(jb, u, dt); }
      return; }
    const w = sstep((t - n.a - n.h) / n.c), z = sstep((w - .7) / .3), r = this.stance > 0 ? 1 : 0; _KP.copy(K).toward(this.pose, w); _KP.f[r].y += .04 * Math.sin(PI * w); solvePose(_KP, _KJ); for (let j = 0; j < NJ; j++) S[j].lerpVectors(_KJ[j], S[j], z);
  }
  // 다운에서 일어서기(지금 J = 선 자세 목표를 덮어쓴다): 누움 → 엉덩이를 붙인 채 웅크려 한 손을 매트에 짚음 → 두 발을 차례로 딛고 밀어 올려 가드로 선다.
  // 몸통은 골반·가슴의 회전으로 섞는다. 전에는 관절 위치를 곧장 섞어, 등을 돌리고 쓰러진 뒤 일어나면 어깨 폭이 38cm에서 22cm로 쪼그라들며 몸통이 뒤집혔고 손도 짚지 않고 떠올랐다
  risePose(jb, u, dt) {
    const S = this.J, F = jb.from, w = sstep(u), w1 = 1 - w, B0 = w1 * w1 * w1, Bk = 3 * w * w1, B3 = w * w * w, fw = fwdV(this.yaw, _rs[0]), lf = leftV(this.yaw, _rs[1]);
    const frame = (A, l, r, q) => { const x = _rs[2].subVectors(A[l], A[r]).normalize(), y = _rs[3].subVectors(A[J.CHE], A[J.PEL]); y.addScaledVector(x, -y.dot(x)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0); y.normalize(); return q.setFromRotationMatrix(_rm.makeBasis(x, y, _rs[4].crossVectors(x, y))); };
    if (!jb.r) { // 첫 프레임에 누운 쪽 틀과 웅크린 자세의 회전을 정해 둔다. 짚는 손은 누운 몸이 기운 쪽(더 낮은 어깨)
      const q0 = frame(F, J.HIPL, J.HIPR, new QT()), q0c = frame(F, J.SHL, J.SHR, new QT()), side = F[J.SHL].y < F[J.SHR].y ? 0 : 1, sg = side ? -1 : 1;
      const base = new QT().setFromAxisAngle(UPV, this.yaw), qk = base.clone().multiply(new QT().setFromEuler(new THREE.Euler(.45, sg * .35, -sg * .22, 'YXZ'))), qkc = base.clone().multiply(new QT().setFromEuler(new THREE.Euler(.62, sg * .5, -sg * .3, 'YXZ')));
      jb.r = { bk: sstep(clamp((_rs[7].set(0, 0, 1).applyQuaternion(q0c).y + .1) / .5, 0, 1)), q0, q0c, qk, c0: q0.clone().invert().multiply(q0c), ck: qk.clone().invert().multiply(qkc), side, sg, first: this.stance > 0 ? 0 : 1, ep: [0, 1].map(() => ({ p: new V3(), v: 0 })), kp: [0, 1].map(() => ({ p: new V3(), v: 0 })) };
    }
    const R = jb.r, q3 = frame(S, J.HIPL, J.HIPR, _rq[0]), q3c = frame(S, J.SHL, J.SHR, _rq[1]);
    // 회전의 3차 베지어(가운데 두 점은 웅크린 자세)
    const cub = (a, k, b, o) => { const ak = _rq[2].copy(a).slerp(k, w), kb = _rq[3].copy(k).slerp(b, w); o.copy(ak).slerp(k, w); kb.copy(_rq[4].copy(k).slerp(kb, w));
      // 마지막 섞기는 도는 쪽을 처음 것(a→k)으로 묶는다: 매 프레임 짧은 쪽을 다시 고르면 크게 돌아 일어날 때 중간에 반대로 뒤집혀 골반이 한 프레임에 7cm 옮겨 갔다
      const sg = a.dot(k) < 0 ? -1 : 1, co = clamp(o.dot(kb) * sg, -1, 1), th = Math.acos(co), sn = Math.sin(th); if (sn < 1e-3) return o.slerp(kb, w);
      const wa = Math.sin((1 - w) * th) / sn, wb = sg * Math.sin(w * th) / sn; return o.set(o.x * wa + kb.x * wb, o.y * wa + kb.y * wb, o.z * wa + kb.z * wb, o.w * wa + kb.w * wb).normalize(); };
    const Q = cub(R.q0, R.qk, q3, _rq[5]), Qc = cub(R.c0, R.ck, _rq[8].copy(q3).invert().multiply(q3c), _rq[6]).premultiply(Q); // 가슴은 골반 기준으로 섞는다: 따로 섞으면 반 바퀴 가까이 돌 때 둘이 반대로 돌아 어깨선이 등뼈에서 25°까지 꺾였다
    const off = (A, j, o, qa, out) => out.subVectors(A[j], A[o]).applyQuaternion(_rq[7].copy(qa).invert()); // 틀 안에서 본 위치
    const L = (j, o, qa, qb, out) => { off(F, j, o, qa, out); return out.lerp(off(S, j, o, qb, _rs[5]), w); };
    const O = _RJ, P3 = _rs[6].copy(S[J.PEL]);
    // 골반: 누운 곳 → 발 뒤 0.34m·높이 0.42m → 선 자리
    O[J.PEL].copy(F[J.PEL]).multiplyScalar(B0).addScaledVector(_rs[7].copy(P3).addScaledVector(fw, -.34).setY(jb.kn ? .35 : .42), Bk).addScaledVector(P3, B3);
    L(J.CHE, J.PEL, R.q0, q3, O[J.CHE]).applyQuaternion(Q).add(O[J.PEL]);
    for (const j of [J.HIPL, J.HIPR]) L(j, J.PEL, R.q0, q3, O[j]).applyQuaternion(Q).add(O[J.PEL]);
    for (const j of [J.SHL, J.SHR, J.HEAD, J.NOSE]) L(j, J.CHE, R.q0c, q3c, O[j]).applyQuaternion(Qc).add(O[J.CHE]);
    // 머리: 웅크린 동안 고개를 들어 상대를 본다
    { const n = _rs[7].subVectors(O[J.NOSE], O[J.HEAD]), nl = n.length(); n.addScaledVector(fw, nl * 1.2 * Bk).setLength(nl); O[J.NOSE].addVectors(O[J.HEAD], n); }
    // 발: 한 발씩 들어 선 자리에 딛는다(골반이 아직 낮을 때). 무릎은 엉덩이 기준으로 섞고 웅크린 동안 위·앞·바깥을 향한다
    for (let i = 0; i < 2; i++) {
      // 킥복싱(kn)은 앉은 채 뒷다리를 옆으로 접어 무릎부터 대고 몸을 세운다. 전에는 두 발로 쪼그려 앉은 채 뒷발이 공중으로 돌아가 꿇었다
      const lead = i === R.first, ft = FT_IDX[i], to = TOE_IDX[i], kn = KN_IDX[i], h = HIP_IDX[i], sd = i ? -1 : 1;
      // 앞발은 바로 선 자리에. 뒷발은 먼저 엉덩이 앞에 당겨 딛고, 엉덩이가 뜬 뒤에 뒤로 빼 딛는다(낮을 때 빼면 발이 엉덩이 바로 밑을 지나 무릎이 뒤집혔다)
      const p1 = sstep((u - .02) / (jb.kd ? .5 : .4)), p = lead ? p1 : sstep((u - .42) / .42), kz = !!jb.kn && !lead, M = lead ? S[ft] : kz ? _rs[2].copy(P3).addScaledVector(fw, -.3).addScaledVector(lf, sd * .42).setY(.09) : _rs[2].copy(P3).addScaledVector(fw, .2).addScaledVector(lf, sd * .17).setY(.07);
      const D = Math.hypot(F[ft].x - M.x, F[ft].z - M.z), D2 = lead ? 0 : Math.hypot(S[ft].x - M.x, S[ft].z - M.z);
      // 발은 엉덩이 둘레의 각도와 거리로 섞는다: 엎드려 쓰러지면 발이 엉덩이 뒤에 있는데, 앞으로 곧장 옮기면 엉덩이 0.24m 옆을 지나며 다리가 다 접혀 무릎이 홱 돌았다(360번 중 44번이 80mm 넘게 튐 → 0번)
      //   뒤에 있던 발은 바깥쪽으로 돌고, 엉덩이 0.42m 안에서는 바깥으로 부드럽게 민다
      //   그라운드가 풀려 0.5초 만에 설 때는 돌아갈 시간이 모자라(초속 5m 한계에 걸려 발이 160mm 튐) 곧장 옮긴다
      if (jb.kd) {
        const A = _rs[7].subVectors(F[ft], F[h]), ax = A.dot(fw), ay = A.dot(lf) * sd, B = _rs[8].subVectors(M, O[h]), bx = B.dot(fw), by = B.dot(lf) * sd; let a0 = Math.atan2(ay, ax), a1 = Math.atan2(by, bx); if (a0 < -2.2) a0 += TAU;
        // 디딜 자리가 엉덩이 바로 뒤를 가로지르면 목표 각도가 ±180°에서 한 바퀴 넘어가 발이 한 프레임에 10cm 넘게 되돌아왔다: 지난 프레임 각도에서 이어 간다
        { const A1 = R.a1 || (R.a1 = [null, null]); if (A1[i] == null) { if (a1 < -2.2) a1 += TAU; } else a1 -= TAU * Math.round((a1 - A1[i]) / TAU); A1[i] = a1; }
        const an = lerp(a0, a1, p1), r0 = lerp(Math.hypot(ax, ay), Math.hypot(bx, by), p1), y = lerp(F[ft].y, M.y, p1), rr = r0 + 0.5 * Math.max(0, 1 - Math.hypot(r0, y - O[h].y) / .42) * sstep(u / .12);
        O[ft].copy(O[h]).addScaledVector(fw, rr * Math.cos(an)).addScaledVector(lf, sd * rr * Math.sin(an)).setY(y);
      } else O[ft].lerpVectors(F[ft], M, p1);
      if (!lead) O[ft].lerp(S[ft], p); O[ft].y += Math.sin(PI * p1) ** 2 * Math.min(.1, .02 + .1 * D) + Math.sin(PI * p) ** 2 * Math.min(.06, .15 * D2);
      // 엎드리거나 다리를 접고 쓰러졌으면 발이 엉덩이 바로 옆을 지나가 무릎이 반대편으로 뒤집혔다: 엉덩이 0.42m 안에서는 바깥·앞으로 부드럽게 밀어 돌아 나오게 한다
      if (!jb.kd || p > 0 && !lead) { const e = 1 - sstep(clamp((u - .7) / .3, 0, 1)), g = sstep(u / .12), q = Math.max(0, 1 - O[ft].distanceTo(O[h]) / .42) * e * g; const t = _rs[8].set(0, 0, 0); if (q > 0) { const kx = sstep(clamp((_rs[7].subVectors(O[ft], O[h]).dot(lf) * sd + .1) / .2, 0, 1)); /* 다리가 꼬여 반대쪽에 있으면 앞으로 */ t.addScaledVector(lf, sd * .42 * q * kx).addScaledVector(fw, (.5 - .3 * kx) * q); }
        // 그라운드가 풀려 빨리 설 때는 미는 양을 0.05초쯤 늦춰 따라가게 한다: 발이 엉덩이 옆을 빨리 지나가면 미는 양이 한두 프레임에 바뀌어 발이 13cm 튀었다
        if (jb.kd) O[ft].add(t); else { const V = (R.fo || (R.fo = [new V3(), new V3()]))[i]; V.lerp(t, kexp(20, dt)); O[ft].addScaledVector(V, 1 - sstep(clamp((u - .8) / .2, 0, 1))); } }
      O[to].subVectors(F[to], F[ft]).lerp(_rs[7].subVectors(S[to], S[ft]), p).add(O[ft]);
      O[kn].subVectors(F[kn], F[h]).lerp(kz ? _rs[7].copy(fw).multiplyScalar(.3).addScaledVector(lf, sd * .25).setY(.2 - O[h].y) : _rs[7].copy(fw).multiplyScalar(.3).addScaledVector(lf, sd * .16).setY(.26), sstep(u / (jb.kd ? .4 : .3))).lerp(_rs[7].subVectors(S[kn], S[h]), sstep((u - .35) / .65)).add(O[h]);
      if (jb.kn) { // 무릎 방향도 팔꿈치처럼 엉덩이-발 축 둘레의 각도를 스프링으로 돌린다: 곧장 섞으면 엎드려 쓰러졌다 일어날 때 무릎이 한 프레임에 70mm 튀었다
        const mid = (A, o) => o.addVectors(A[h], A[ft]).multiplyScalar(.5).negate().add(A[kn]), W = 12;
        const ax = _rs[2].subVectors(O[ft], O[h]).normalize(), e = R.kp[i], t = mid(O, _rs[3]), tl = t.length(); if (!R.on) mid(F, e.p);
        e.p.addScaledVector(ax, -e.p.dot(ax)); t.addScaledVector(ax, -t.dot(ax)); if (e.p.lengthSq() < 1e-6) e.p.copy(t); e.p.normalize();
        if (t.lengthSq() > 1e-4) { let an = Math.atan2(_rs[7].crossVectors(e.p, t).dot(ax), e.p.dot(t)); if (Math.abs(an) > 2.4 && e.v * an < 0) an -= Math.sign(an) * TAU;
          // 짧은 쪽으로 돌면 무릎이 매트 밑을 지나갈 때는 위로 넘긴다: 그대로 두면 뒤의 돌림 제한이 무릎을 반대편에 붙잡았다가 놓으면서 한 프레임에 15cm씩 돌았다
          if (Math.abs(an) > .5) { const cy = (O[h].y + O[ft].y) / 2, L2 = O[h].distanceTo(O[ft]) / 2, r = Math.sqrt(Math.max(.01, .2 - L2 * L2)), side = _rs[7].crossVectors(ax, e.p).y, low = q => { let m = 9; for (let z = 1; z < 4; z++) { const c = q * z / 4; m = Math.min(m, cy + r * (e.p.y * Math.cos(c) + side * Math.sin(c))); } return m; }, a2 = an - Math.sign(an) * TAU, y1 = low(an); if (y1 < .05 && low(a2) > y1 + .03) an = a2; }
          const d = Math.min(dt, 1 / 30), k = W * W * sstep(t.length() / .1); e.v = (e.v + k * clamp(an, -1.6, 1.6) * d) / (1 + 2 * W * d); e.p.applyAxisAngle(ax, e.v * d); }
        O[kn].addVectors(O[h], O[ft]).multiplyScalar(.5).addScaledVector(e.p, Math.max(.1, tl));
      }
    }
    // 손: 어깨 기준으로 섞되, 짚는 손은 엉덩이 옆 뒤 매트에 붙였다가(u .12~.62) 밀고 일어나며 뗀다. 다른 손은 앞 무릎 위로 가드
    for (let i = 0; i < 2; i++) {
      const ha = HA_IDX[i], el = EL_IDX[i], sh = SH_IDX[i], sd = i ? -1 : 1, me = i === R.side, m = me ? sstep((u - .02) / .36) * (1 - sstep((u - (jb.kd ? .46 : .3)) / (jb.kd ? .3 : .6))) : 0; /* 그라운드가 풀려 빨리 설 때는 짚은 손을 더 천천히 뗀다 */
      // 팔은 가슴 틀 안에서 섞는다(누운 몸통이 돌아 있어, 선 방향을 기준으로 잡으면 팔꿈치가 몸 안쪽으로 뒤집혔다)
      //   손은 어깨에서 본 방향(구면)과 거리로 나눠 섞는다: 위치로 섞으면 등 뒤에 깔린 손이 어깨를 뚫고 지나가며 팔꿈치가 뒤집혔다
      const c = off(F, ha, sh, R.q0c, _rs[2]);
      { const b = !me && jb.kn ? R.bk : 0; /* 뒤로 누웠다 일어날 때 남는 손은 배·허벅지 쪽에 둔다: 가슴 앞에 두면 상체가 뒤로 기운 동안 글러브가 머리 높이까지 들렸다 */ sphMix(c, _rs[7].set(sd * lerp(.08, .02, b), lerp(-.2, -.4, b), lerp(.28, .16, b)), sstep(u / .42)); } sphMix(c, off(S, ha, sh, q3c, _rs[7]), sstep((u - .35) / .65)); c.applyQuaternion(Qc);
      if (m > 0) sphMix(c, _rs[7].copy(P3).addScaledVector(fw, -.3).addScaledVector(lf, sd * .42).setY(.05).sub(O[sh]), m);
      O[ha].copy(c).add(O[sh]); /* 손과 팔꿈치는 매트 위로 쓸고 지나간다(전에는 매트 밑으로 15cm까지 내려갔다) */ const fy = sstep(u / .12), flr = v => { if (v.y < .1) v.y = lerp(v.y, .05 + .05 * Math.exp((v.y - .1) / .05), fy); }; flr(O[ha]);
      // 팔꿈치: 어깨-손 축 둘레의 각도를 스프링(고유진동수 9)으로 돌려 누운 방향 → 바깥·아래·살짝 뒤 → 가드 방향으로 간다.
      //   방향 벡터를 곧장 섞으면 두 방향이 정반대일 때 0을 지나며 한 프레임에 뒤집혔다(0.38m)
      const mid = (A, o) => o.addVectors(A[sh], A[ha]).multiplyScalar(.5).negate().add(A[el]);
      const ax = _rs[2].subVectors(O[ha], O[sh]).normalize(), e = R.ep[i], t = _rs[3].set(sd * .2, -.16, -.06).applyQuaternion(Qc).lerp(mid(S, _rs[7]), sstep((u - .4) / .5));
      if (!R.on) mid(F, e.p);
      e.p.addScaledVector(ax, -e.p.dot(ax)); t.addScaledVector(ax, -t.dot(ax));
      if (e.p.lengthSq() < 1e-6) e.p.copy(t); e.p.normalize();
      if (t.lengthSq() > 1e-4) { const cy = (O[ha].y + O[sh].y) / 2; let h = 0; if (jb.kd) { const D2 = O[ha].distanceToSquared(O[sh]) / 4; h = Math.sqrt(Math.max(1e-4, DIM.up * DIM.up - D2)); matPole(t.normalize(), ax, cy, h, lf, sd); }
        let an = Math.atan2(_rs[7].crossVectors(e.p, t).dot(ax), e.p.dot(t)); if (Math.abs(an) > 2.4 && e.v * an < 0) an -= Math.sign(an) * TAU; const d = Math.min(dt, 1 / 30); e.v = (e.v + 81 * clamp(an, -1, 1) * d) / (1 + 18 * d); e.p.applyAxisAngle(ax, e.v * d);
        // 도는 동안에도 매트 밑으로 내려가지 않게 초당 10rad까지 바깥으로 민다. 전에는 팔꿈치 높이만 잘라 올려, 팔꿈치가 바로 밑을 향하면 남은 옆 성분이 작아 한 프레임에 15~25cm 튀었다
        if (h) { const c = matPole(_rs[7].copy(e.p), ax, cy, h, e.p, 1, .04), a = Math.atan2(_rs[8].crossVectors(e.p, c).dot(ax), e.p.dot(c)), m = 10 * d * fy; e.p.applyAxisAngle(ax, clamp(a, -m, m)); } }
      O[el].addVectors(O[sh], O[ha]).multiplyScalar(.5).addScaledVector(e.p, .25); if (!jb.kd) flr(O[el]);
    }
    R.on = true; for (let i = 0; i < NJ; i++) S[i].copy(O[i]);
  }
  ko(att, imp, how, det) {
    if (this.state === 'ko') return 'ko';
    if (this.gr) this.g.endGrapple(true);
    this.state = 'ko'; this.strike = null; this.gs = null;
    this.ragStart(imp, true);
    SFX.thud(); this.g.finish(att, how, det);
    return 'ko';
  }
  // 페인트를 건다(k: FNT 종류). 치거나 막거나 다쳤을 때는 걸지 않는다
  feint(k) {
    if (this.state !== 'stand' || this.strike || this.block || this.fnQ || this.rockT > 0 || this.chkT > 0 || this.stun > 0) return false;
    this.fnQ = { k, t: 0 }; this.fnN = (this.fnN || 0) + 1; return true;
  }
  // 타격을 중간에 끊는다. 킥이면 공중의 발을 그 자리에서 스텝으로 내려 딛게 해 발이 순간이동하지 않게 한다
  dropStrike() {
    const st = this.strike; if (!st) return; this.strike = null;
    if (st.d.limb === 'f' && !(st.ph === 2 && st.r > .85)) { this.inNew = true; this.inD = .25; this.inArm = -1; this.arcQ = { t: 0, r: [0, 1].map(i => this.J[HA_IDX[i]].distanceTo(this.J[SH_IDX[i]])), w: [1, 1], o: [0, 0], e: [false, false], d: [0, 1].map(i => this.J[HA_IDX[i]].clone().sub(this.J[SH_IDX[i]]).normalize()) }; }
    // 같은 손을 이어 치다 끊기면(맞음) 스프링은 보간이 더해진 실제 손 자리에서 출발하는데 남은 보간이 또 더해져 팔이 0.3m 건너뛰었다(경기 중 최대 0.45).
    // 보간을 지금 자리와 속도에서 새로 시작한다
    if (st.d.limb === 'h' && !this.inNew && this.inE < this.inD && this.inArm === st.li) { this.inNew = true; this.inD = .26; }
    if (st.d.limb !== 'f') { // 펀치도 끊기면 비튼 몸통이 한 프레임에 풀려 머리가 튀었다(크로스 중앙값 63 → 37mm). 0.25초면 맞고 젖혀지는 폭까지 19% 줄어 0.18초만 무르게 한다
      if (!(st.ph === 2 && st.r > .7)) this.sbT = Math.max(this.sbT || 0, .18);
      return;
    }
    if (st.d.jk && st.hj > .02) { // 공중에서 끊기면 그 높이와 속도에서 그대로 떨어진다: 뜬 몸이 바로 바닥 자세로 당겨져 무릎이 0.11m 튀었다
      const n = 1 - st.li, h0 = st.hj, t0 = st.t; st.t = t0 - .01; const vy = (h0 - this.jkY(st)) / .01; st.t = t0;
      this.jfl = { y: h0, h: h0, v: vy, i: n, o: new V3().subVectors(this.tp.f[n], this.ft[n].p), kp: this.tp.kp[n].clone(), td: this.tp.td[n].clone(), s: null };
    }
    this.kdAt = this.g.time;
    this.fkg = st.d.path === 'front' && !st.d.jump ? { i: st.li, q: new V3() } : null;
    this.ft[st.li].kw = st.ph === 2 ? Math.min(st.d.kw || KICK_W, KICK_W_RC) : st.d.kw || KICK_W;
    // 차던 중에 끊기면 킥 자세(몸 젖힘·골반 회전)가 한 프레임에 사라져 골반이 0.13m, 무릎이 0.15m 튀었다: 잠깐 몸 스프링을 무르게 해 따라가게 한다
    if (!(st.ph === 2 && st.r > .85)) this.sbT = Math.max(this.sbT || 0, .25);
    const i = st.li, f = this.ft[i], [lx, lz] = this.footLocal(i);
    f.a.copy(this.J[FT_IDX[i]]); f.a.addScaledVector(_f1.subVectors(this.tp.f[i], f.a).clampLength(0, .22), .6); /* 보이는 발은 목표를 한 박자 늦게 따라간다: 목표를 발 자리로 되돌리면 그만큼 멈칫한다 */ f.a.y = Math.max(.07, f.a.y); f.p.copy(f.a); if (this.chkT > 0 && this.chkLi === i) this.chkT = 0; f.k0 = (f.k0 || new V3()).copy(this.tp.kp[i]);
    // 공중 발이 내려오는 길이 골반 옆을 스치면 다리 IK 최소 길이(0.24m) 구를 따라 발이 반대편으로 휙 넘어간다(0.4m 튐).
    // 끊긴 순간의 골반→발 수평 방향을 기억해 두고, 내려오는 동안 그 방향으로만 밀어 골반과 거리를 둔다
    const H = this.J[HIP_IDX[i]]; f.u = f.u || new V3(); f.u.set(f.a.x - H.x, 0, f.a.z - H.z);
    if (f.u.lengthSq() < .0025) fwdV(this.yaw, f.u); f.u.normalize();
    fl(this.pos.x, this.pos.z, this.yaw, lx, .07, lz, f.b);
    f.t = 0; f.d = clamp(.14 + (f.a.y - .07) * .25, .14, .33) * (st.ph === 2 && st.r > .5 ? 1 : 1.3) * (this.swp && this.swp.t < .05 ? .7 : 1);
    // 끊긴 순간 발이 움직이던 속도를 이어받는다: 공중 스텝이 정지 상태에서 출발하면 회수하던 하이킥 발이 한 프레임에 멈춰 무릎이 0.16m 튀었다
    const ddt = Math.max(this.fdt || 1 / 60, 1 / 480); f.v0 = f.v0 || new V3(); f.v0.subVectors(this.J[FT_IDX[i]], this.Jp[FT_IDX[i]]).multiplyScalar(1 / ddt);
    if (f.v0.lengthSq() > 196) f.v0.setLength(14); f.air = true; f.te = 0; f.lo = st.ph === 2 && st.r > .5;
  }
  // ---- 발 스텝 ----
  // 제자리 스텝: 앞꿈치로 통통 튀다가(초당 2번쯤) 잠깐 발을 붙이고, 튀는 사이사이 앞뒤·옆으로 몇 cm씩 자리를 고쳐 딛는다.
  //   치거나 막거나 맞으면 0.1초쯤에 발을 붙이고, 끝나면 0.4초쯤에 걸쳐 다시 튄다. 지칠수록 작고 뜸하다
  // 막은 팔: 맞은 방향으로 밀렸다가 돌아온다(펀치 최대 12cm, 킥 16cm로 민 스프링. 실제로는 2~14cm). 옆에서 온 타격은 그쪽 팔이 더 많이 밀린다
  guardHit(dir, d, zone, lv) {
    const B = this.gdk || (this.gdk = [0, 1].map(() => ({ p: new V3(), v: new V3() }))), sd = dir.dot(lv), f = d.limb === 'f', m = Math.min(1, d.dmg / (f ? 16 : 11)) * (f ? .16 : .12) * (1 + .5 * (this.gbG || 0)), w0 = 30;
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, w = Math.abs(sd) > .4 ? (sd * s < 0 ? 1 : .35) : .8; B[i].v.addScaledVector(dir, m * w * w0); if (zone === 'body') B[i].v.y -= .6 * m * w * w0; }
  }
  // CPU는 보고 누르는 시점이 늘 비슷해 퍼펙트가 한 경기에 열 번 가까이 나왔다: 난이도(상대를 읽는 정도)에 따라 가끔만 인정한다
  pfOk() { return !this.ai || chance(this.ai.p.read * .35); }
  // 가드 게이지: 막을 때마다 막은 공격의 세기만큼 찬다. 다 차면 두 팔이 벌어지며 0.5초 동안 가드를 못 올린다
  guardLoad(att, d, dir) {
    if (this.gbI > 0) return; this.gbW = 0; this.gbG += d.dmg * (d.limb === 'f' ? GB.kick : GB.punch); if (this.gbG < 1) return;
    const g = this.g; this.gbG = 0; this.gbT = GB.dur; this.gbI = GB.dur + GB.safe; this.block = false; this.lockT = Math.max(this.lockT, GB.lock); this.stam -= 6; this.vel.x += dir.x * .5; this.vel.z += dir.z * .5; if (d.limb === 'h' && att.strike) att.strike.rc *= .8; // 연타가 이어지게 친 손을 조금 빨리 거둔다
    g.event(this, '가드 브레이크!'); SFX.gbrk(); g.punchIn(.7); this.pad.rumble(.6, .9, 260); att.pad.rumble(.2, .6, 120);
  }
  hopTick(dt) {
    const spd = Math.hypot(this.vel.x, this.vel.z), free = this.state === 'stand' && !this.strike && this.rockT <= 0 && this.chkT <= 0 && this.flk.sp * this.flk.sp + this.flk.hp * this.flk.hp < .01 && !(this.hrc && this.hrc.t < .5);
    const hz = 1.9 + .25 * Math.sin(this.idx * 2.4 + 1) + .3 * Math.min(1, spd);
    // 이동 중에도 튄다: 짝 스텝의 박자(stHz)에 맞춰, 두 발이 떠 있을 때 몸이 올라가고 함께 디딜 때 무릎이 눌린다. 박자는 앞서 가는 발이 떠나는 순간(updateFeet)마다 맞춘다
    const mv = free ? sstep(clamp((spd - .5) / .6, 0, 1)) : 0; this.bncM = (this.bncM || 0) + (mv - (this.bncM || 0)) * (1 - Math.exp(-dt / (mv > (this.bncM || 0) ? .15 : .1)));
    const hq = (this.hopE || 0) * (1 - Math.exp(-dt / .07)); this.hopE = (this.hopE || 0) - hq;
    this.hopP = (this.hopP ?? this.idx * .37) + dt * lerp(hz, this.stHz || 3.3, this.bncM) + hq;
    // 쉬었다 튀었다: 3~5초 튀고 1~2초 붙어 있는 흐름(주기가 다른 두 물결을 겹쳐 되풀이가 티 나지 않게)
    const t = this.g.time + this.idx * 5.3, mood = sstep(clamp(.75 + .8 * Math.sin(t * 1.05) + .55 * Math.sin(t * .63 + 2), 0, 1));
    const lull = lerp(.18, .7, mv), want = free ? (lull + (1 - lull) * mood) * (.45 + .55 * this.stamF) * (1 - .6 * this.legHurt()) * (this.block ? .6 : 1) * Math.max(clamp(1.3 - spd, 0, 1), mv * MVB) : 0;
    this.bnc = (this.bnc || 0) + (want - (this.bnc || 0)) * (1 - Math.exp(-dt / (want > (this.bnc || 0) ? .4 : .07)));
    // 자리 고치기: 3박자마다 새 자리(앞뒤 ±7cm, 옆 ±3cm). 떨어져 있을 때만 하고, 발은 updateFeet이 박자에 맞춰 한 발씩 옮긴다
    const n = Math.floor(this.hopP / 3), o = this.hopO || (this.hopO = [0, 0]), g = this.hopG || (this.hopG = [0, 0]);
    if (n !== this.hopN) { this.hopN = n; const h = k => { const v = Math.sin(n * 12.99 + this.idx * 78.2 + k) * 43758.5; return (v - Math.floor(v)) * 2 - 1; };
      const on = free && spd < .3 && this.bnc > .4; g[0] = on ? h(0) * .03 : 0; g[1] = on ? h(3.7) * .07 : 0; if (on) this.gsStep = Math.max(this.gsStep || 0, .7); }
    if (!free) g[0] = g[1] = 0; // 치기 시작하면 몸은 바로 제자리로(뒤로 간 채 치면 어퍼·훅이 거리 끝에서 짧았다)
    const k = 1 - Math.exp(-dt / (free ? .16 : .06)); o[0] += (g[0] - o[0]) * k; o[1] += (g[1] - o[1]) * k;
  }
  // 디딜 자리 t가 다른 발 옆을 넘어가 엇갈리지 않게 한다: 몸 좌우 방향으로 원래 자리 쪽에 다른 발보다 10cm 넘게 남긴다. 다른 발이 옮기는 중이면 디딜 자리로 본다
  uncross(i, lx, t) {
    const f = this.ft[1 - i], o = f.t < 1 ? f.b : f.p, [ox] = this.footLocal(1 - i), sg = Math.sign(lx - ox) || 1, lv = leftV(this.yaw, _f4), c = ((t.x - o.x) * lv.x + (t.z - o.z) * lv.z) * sg;
    if (c < .1) t.addScaledVector(lv, (.1 - c) * sg);
    // 스탠스 방향(다른 발 → 이 발)으로도 FMIN보다 가까이 디디지 않는다: 초속 2m쯤으로 비스듬히 움직이면 따라오는 발이 다른 발 15~20cm 옆까지 와서 두 발을 모으고 선 모양이 됐다
    if (this.gsr) return; // 코너로 걸어갈 때는 보통 걸음이라 발이 서로 지나간다
    const [ax, az] = this.footLocal(i), [bx, bz] = this.footLocal(1 - i), fw = fwdV(this.yaw, _f4), L = Math.hypot(ax - bx, az - bz) || 1, u = (ax - bx) / L, v = (az - bz) / L, nx = u * fw.z + v * fw.x, nz = v * fw.z - u * fw.x, e = Math.min(FMIN, L) - (t.x - o.x) * nx - (t.z - o.z) * nz;
    if (e > 0) { t.x += nx * e; t.z += nz * e; }
  }
  // 도는 기술을 시작할 때 떠 있던 발: SCT초에 걸쳐 속도를 줄이며 그만큼 더 가서 내려 딛는다.
  //   전에는 그 자리에 한 프레임 멈췄다가 바닥으로 뚝 떨어져, 옆이나 뒤로 가다가 돌면 발이 한 프레임에 9cm 튀었다
  spinCarry(st, i, f, dt) {
    const c = st.fc && st.fc[i]; if (!c) return;
    const k0 = Math.exp(-c.t / SCT); c.t += dt; const e = Math.exp(-c.t / SCT), k = SCT * (k0 - e);
    for (const p of st.pb && i === (this.stance > 0 ? 0 : 1) ? [f.p, st.pb] : [f.p]) { p.x += c.v.x * k; p.z += c.v.z * k; }
    f.p.y = Math.max(.07, (st.y0 == null ? .07 : f.p.y) + (c.y + (c.v.y + c.y / SCT) * c.t) * e); if (c.t > .35) st.fc[i] = null;
  }
  updateFeet(dt) {
    const yaw = this.yaw, vx = this.vel.x, vz = this.vel.z, spd = Math.hypot(vx, vz);
    if (this.gsStep > 0) this.gsStep -= dt;
    if (!this.strike) for (const f of this.ft) if (f.fz && f.t >= 1) { f.fz = 0; this.gsStep = Math.max(this.gsStep || 0, .4); } // 내디딘 앞발(stepIn)을 스탠스 자리로 되돌린다
    if (this.rsT > 0) this.rsT -= dt;
    // 몸이 도는 빠르기(초당 rad, 0.08초 평균). 상대를 축으로 돌면 한 걸음 사이에 몸이 15° 넘게 돌아, 디딜 자리는 돈 뒤의 방향으로 잡아야 한다
    { const w = this.ywl == null ? 0 : wrapA(yaw - this.ywl) / Math.max(dt, 1e-3); this.ywl = yaw; this.ywr = (this.ywr || 0) + (clamp(w, -3, 3) - (this.ywr || 0)) * kexp(12, dt); if (this.state !== 'stand' || this.strike) this.ywr = 0; }
    const yr = this.ywr, foot = (t, lx, lz, o) => { const a = yr * t, c = Math.cos(a / 2), n = Math.sin(a / 2); return fl(this.pos.x + (vx * c + vz * n) * t, this.pos.z + (vz * c - vx * n) * t, yaw + a, lx, .07, lz, o); };
    let worst = -1, we = -9;
    for (let i = 0; i < 2; i++) {
      const f = this.ft[i];
      if (this.strike && this.strike.d.limb === 'f' && this.strike.li === i) continue;
      if (this.strike && this.strike.d.s360) { this.spinCarry(this.strike, i, f, dt); continue; } // 한 바퀴 도는 동안 발은 위(앞발 축 회전)에서 직접 놓는다
      // 체크로 든 발은 걸음을 옮기지 않지만 몸은 따라간다. 전에는 딛고 있던 바닥 자리 위로만 들어, 물러나며 체크하면 발이 골반보다 0.8m 앞에 남았다
      if (this.chkT > 0 && this.chkLi === i && !f.air) { const u = this.chkU(); if (u > 0) { const [lx, lz] = this.footLocal(i); foot(Math.min(.12, this.chkT), lx, lz, _f3); const k = u * kexp(16, dt); f.p.x += (_f3.x - f.p.x) * k; f.p.z += (_f3.z - f.p.z) * k; f.p.y += (.07 - f.p.y) * k; f.a.copy(f.p); f.b.copy(f.p); f.t = 1; } continue; }
      if (f.t < 1) {
        // 떠 있는 발도 디딜 자리를 다시 잡는다: 몸이 방향을 바꾸거나 멈추면 새 속도로 내려앉을 때의 자리 쪽으로 목표를 옮긴다(초속 최대 5m, 끝으로 갈수록 덜).
        //   전에는 떠날 때 정한 옛 자리에 내려앉아 급히 좌우를 바꾸면 발이 몸에서 0.78m까지 뒤처졌고, 다음 걸음이 한 번에 1.24m를 뛰었다
        if ((f.air || f.a.y < .1) && this.state === 'stand') { // 끊긴 킥의 공중 발도: 전에는 끊긴 순간의 자리에 내려와 몸이 밀리면 스탠스에서 21~29cm 어긋나 딛고 바로 한 걸음 더 갔다
          const [lx, lz] = this.footLocal(i), tl = (1 - f.t) * f.d + (spd > .3 ? (f.hd || 0) : 0); foot(tl, lx, lz + (this.strike && f.fz || 0), _f3); this.uncross(i, lx, _f3);
          const dx = _f3.x - f.b.x, dz = _f3.z - f.b.z, L = Math.hypot(dx, dz), m = 5 * dt * (1 - f.t); if (L > .02) { const k = Math.min(1, m / L); f.b.x += dx * k; f.b.z += dz * k; }
        }
        f.t = Math.min(1, f.t + dt / f.d * (this.chkT > 0 && !f.air ? 1.8 : 1)); if (f.t > .9) this.rsF[i] = false; /* 옆으로 가는 것은 HFE에서 끝내고 남은 동안은 곧게 내려 딛는다: 내려앉는 프레임에도 1~2cm씩 미끄러졌다 */ { const u = f.air ? f.t : Math.min(1, f.t / HFE); f.p.lerpVectors(f.a, f.b, lerp(sstep(u), u * u * u * (10 + u * (6 * u - 15)), f.air ? 0 : FSM)); } /* 떠날 때와 닿을 때 더 천천히(FSM): 거의 편 뒷다리에서 발이 첫 프레임부터 최대로 가속해 무릎이 튀듯 꺾였다 */ f.p.y = lerp(f.a.y, .07, sstep(f.t)) + Math.sin(PI * f.t) * .07 * clamp(Math.hypot(f.b.x - f.a.x, f.b.z - f.a.z) / .2, .4, 1) * (!f.air && (this.ft[1 - i].air || this.chkT > 0) ? AHL : 1); // 짧은 걸음은 낮게 든다. 공중에서 시작한 스텝(끊긴 킥)은 그 높이에서 내려온다
        // 끊긴 킥의 발은 몸 앞에서 무릎을 접어 아래로 내린 뒤 디딜 자리로 간다(골반 앞 45cm, 바닥 쪽 조절점을 지나는 곡선).
        //   전에는 머리 높이에서 뒤쪽 디딜 자리까지 곧장 내려와 골반 24cm 옆을 스치며 무릎이 몸 뒤로 뒤집혔다(헤드킥이 끊긴 뒤 크로스를 치면 0.32 튐)
        if (f.air && f.a.y > .35) { const w = 2 * sstep(f.t) * (1 - sstep(f.t)) * clamp((f.a.y - .35) / .4, 0, 1), H = this.J[HIP_IDX[i]]; f.p.x += (H.x + f.u.x * .45 - (f.a.x + f.b.x) / 2) * w; f.p.z += (H.z + f.u.z * .45 - (f.a.z + f.b.z) / 2) * w; f.p.y += (-.15 - (f.a.y + f.b.y) / 2) * w; }
        // 끊긴 킥은 무릎을 접어 들인 뒤 내려놓는다: 전에는 관성으로 다리를 0.15초 넘게 편 채 떠 있다가 내려왔다. 스텝의 40%까지 엉덩이-발 거리의 한계를 ADL로 줄였다가 50%부터 푼다
        //   다 거둬들인 킥(lo)에서 펀치로 이을 때는 접지 않고 그대로 내려 딛는다. 전에는 19cm까지 내려온 발이 엉덩이 쪽으로 다시 42cm까지 올라가, 한 발로 선 채 크로스를 쳤다
        if (f.air) { f.te += dt; const vq = k => k * (2 - (2 + f.te / k) * Math.exp(-f.te / k)) * (1 - sstep(f.t)), y0 = f.p.y; f.p.addScaledVector(f.v0, vq(.035));
          if (f.v0.y > 0) f.p.y = y0 + f.v0.y * vq(.02); /* 올라가던 속도는 빨리 줄인다: 팁킥을 들다 끊기면 발이 0.28m 더 올라가 접힌 무릎이 가슴까지 솟았다 */ if (f.p.y < .07) f.p.y = .07; { const H = this.J[HIP_IDX[i]], w = _f3.subVectors(f.p, H), L = w.length(); const fh = f.lo ? sstep(clamp((f.a.y - .35) / .3, 0, 1)) : 1, R = lerp(lerp(.78, f.lo ? 1.05 : .78, sstep(clamp((f.t - .5) / .4, 0, 1))), ADL, fh * sstep(f.t / .4) * (1 - sstep((f.t - .5) / .4))); if (L > R) f.p.copy(H).addScaledVector(w, (R + .14 * (1 - Math.exp((R - L) / .14))) / L); } /* 다리가 다 펴지기 전에 부드럽게 멈춘다 */ if (f.t >= 1) f.air = false; }
        if (f.a.y > .12 && f.u) { const H = this.J[HIP_IDX[i]], w = _f3.subVectors(f.p, H), c = w.lengthSq() - .32 * .32; if (c < 0) { const b = w.dot(f.u); f.p.addScaledVector(f.u, -b + Math.sqrt(b * b - c)); } }
        continue;
      }
      // 디딘 발은 바닥에 있어야 한다: 도는 킥이 끊기거나 공중 발이 다리 길이에 막혀 다 내려오지 못하면 발이 6~9cm 떠 있는 채로 굳어 0.25~1초를 서 있었다
      if (f.p.y > .07) { f.p.y += (.07 - f.p.y) * kexp(LND, dt); if (f.p.y < .072) f.p.y = .07; }
      // 슈퍼맨 펀치의 뒷발은 떠 있는 동안 걸음을 새로 시작하지 않고(목표가 한 프레임에 25cm 뛰었다), 디딜 자리 쪽으로 초속 3m까지 따라간다
      if (this.strike && this.strike.d.fake && this.strike.ph < 2 && i === (this.stance > 0 ? 1 : 0)) {
        const [lx, lz] = this.footLocal(i); fl(this.pos.x + vx * .2, this.pos.z + vz * .2, yaw, lx, .07, lz, _f3); const dx = _f3.x - f.p.x, dz = _f3.z - f.p.z, L = Math.hypot(dx, dz);
        if (L > .05) { const k = Math.min(1, 3 * dt * sstep(clamp((this.strike.t / this.strike.st - .15) / .35, 0, 1)) / L) * sstep(clamp((L - .05) / .1, 0, 1)); f.p.x += dx * k; f.p.z += dz * k; }
        continue;
      }
      if (this.chkT > 0 && _f3.copy(this.J[HIP_IDX[i]]).setY(.07).distanceTo(f.p) < .4) continue; // 체크하는 동안 디딤발은 붙어 있는다(걸으며 체크하면 두 발이 다 떠 있었다). 많이 밀렸을 때만 낮게 옮긴다
      if (this.rsP() === i && !this.rsF[i]) continue; // 곧 찰 발은 멀리 벗어났을 때만 고쳐 딛는다
      const [lx, lz] = this.footLocal(i);
      foot(.12, lx, lz, _f3);
      const err = _f3.distanceTo(f.p);
      // 움직이는 쪽에 있는 발부터 옮긴다(오른쪽으로 돌면 오른발 먼저). 몸 전체가 옮겨 가면 두 발의 오차가 거의 같아 먼저 확인한 발이 나가곤 했는데,
      //   반대쪽 발이 먼저 나가면 다른 발 앞을 지나 3~8cm 엇갈려 딛었다(옆으로 돌 때 서 있는 시간의 8%가 다리 꼬임)
      const sc = err + (spd > .3 ? .5 * ((_f3.x - this.pos.x) * vx + (_f3.z - this.pos.z) * vz) / spd : 0);
      if (err > (this.rsT > 0 && this.rsF[i] ? .04 : spd > .3 ? .13 : this.gsStep > 0 ? .04 : .2) && sc > we) { we = sc; worst = i; }
    }
    // 코너로 걸어갈 때(wk)는 두 발이 번갈아 앞으로 나가는 보통 걸음이다: 한 걸음 0.38초, 두 발을 딛고 0.08초(분당 133걸음). 전에는 0.3초·0.05초라 분당 171걸음으로 종종걸음을 쳤다
    // 푸시 스텝: 가는 쪽 발이 먼저 나가고, 3분의 1쯤 갔을 때 뒤따르는 발이 떠서 두 발이 '타닥' 짝지어 옮겨진 뒤 잠깐 함께 딛는다(실제 선수의 전진·후진·옆 스텝).
    //   전에는 두 발이 같은 간격으로 번갈아 나가 종종걸음처럼 보였다. 느린 걸음(초속 0.8m 아래)은 한 발씩 옮긴다
    const wk = this.gsr ? 1 : 0, pu = clamp((spd - .8) / .6, 0, 1) * (1 - wk), hbs = pu * (this.bnc || 0) * (this.bncM || 0), fdur = wk ? lerp(.24, .38, clamp(spd / 1.1, 0, 1)) : clamp(.23 - spd * .02, .13, .3) * (1 + MVF * hbs); let ld = false;
    if (worst >= 0 && spd > .3) { const [ax, az] = this.footLocal(worst), [bx, bz] = this.footLocal(1 - worst), fw = fwdV(yaw, _f4), dx = ax - bx, dz = az - bz; ld = (dx * fw.z + dz * fw.x) * vx + (dz * fw.z - dx * fw.x) * vz > 0; }
    if (this.ft[0].t >= 1 && this.ft[1].t >= 1) this.ftH = (this.ftH || 0) + dt; else this.ftH = 0; // 두 발이 함께 딛고 있은 시간
    // 두 발 겹침(MVO): 앞 발이 70% 갔을 때 뒤따르는 발이 뜬다. 전에는 20%(튀는 스텝)에서 떠 이동 시간의 46%를 두 발이 다 떠 있었고, 뒷발로 바닥을 미는 모습이 없었다
    const lq = Math.min(MVO, .65 * pu), lap = ld ? 0 : lq, hold = wk ? .08 : ld ? MVH * hbs : 0, T = fdur * (1 + pu - lq) + .015 * pu + MVH * hbs; // T: 한 발이 다시 나갈 때까지의 시간(짝 스텝)
    const ahead = wk ? fdur * 1.6 : this.rsP() >= 0 ? fdur : lerp(fdur * 1.5, (T + fdur) / 2 - MVA, pu); // MVA: 다 앞질러 디디면 앞다리가 끝까지 펴진 채 바닥에 못 닿고 떠서 끌려갔다
    // 끊긴 킥의 발이 아직 공중이어도, 몸이 밀려 디딤다리가 다 펴지면 디딤발이 낮게 반 걸음 따라간다: 전에는 기다리다가 다리에 끌려 바닥에서 7~10cm 떠올랐다
    const ovr = worst >= 0 && this.ft[1 - worst].air && this.J[HIP_IDX[worst]].distanceTo(this.ft[worst].p) > LSR;
    // 뒤에 남은 다리가 다 펴지면(엉덩이-디딘 점 STK[0]m부터 5cm에 걸쳐) 앞 발이 20% 갔을 때부터 따라 뜬다: 방향을 급히 꺾은 뒤 앞 발이 70% 갈 때까지 기다리느라
    //   뒷발이 몸에서 0.97m까지 뒤처지고, 다 편 다리에 끌려 바닥에서 34cm까지 떠올랐다
    const stw = worst >= 0 && !ld && !wk ? clamp((this.J[HIP_IDX[worst]].distanceTo(this.ft[worst].p) - STK[0]) / .05, 0, 1) : 0;
    if (worst >= 0 && (ovr || this.ft[1 - worst].t >= 1 - lerp(lap, Math.max(lap, STK[1]), stw)) && (!hold || this.ftH >= hold) && !(this.strike && this.strike.d.limb === 'f') && !(this.state !== 'stand' && this.state !== 'idle' && this.state !== 'grapple')) {
      const f = this.ft[worst], [lx, lz] = this.footLocal(worst);
      f.a.copy(f.p);
      // 태클·스터프·스프롤처럼 발을 자세로 직접 놓는 상태에서는 디딤점 기록(p)이 갱신되지 않는다. 그 사이 몸이 멀리 가면
      // 서기로 돌아와 첫 걸음을 2m 넘게 떨어진 옛 자리에서 시작해 발이 한 프레임에 0.5m 튀었다: 실제 발과 15cm 넘게 다르면 실제 발에서 출발한다
      // 다운에서 일어나는 동안은 빼고: 보이는 발은 아직 누운 다리라, 거기서 출발하면 무릎 꿇는 자세의 기준인 앞발 자리가 한 프레임에 20cm 넘게 옮겨 가 골반이 7cm 튀었다
      if (!(this.jb && this.jb.kd)) { const Fj = this.J[FT_IDX[worst]]; if (_f3.set(Fj.x - f.p.x, 0, Fj.z - f.p.z).lengthSq() > .0225) f.a.set(Fj.x, Math.max(.07, Math.min(Fj.y, .3)), Fj.z); } foot(ahead, lx, lz, f.b); // 딛고 있는 동안의 가운데에서 몸이 제자리를 지나게 앞질러 딛는다
      // 내딛는 발이 다른 발 옆을 넘어가 엇갈리지 않게 한다: 몸 좌우 방향으로 원래 자리 쪽에 다른 발보다 10cm 넘게 남긴다
      //   (옆으로 빨리 돌 때 앞질러 보는 거리(속도×0.2초)가 스탠스 폭보다 커서 뒤쪽 발이 다른 발 너머에 내려앉았다)
      this.uncross(worst, lx, f.b);
      // 다른 발에 막혀 제자리걸음이 되는 걸음은 떼지 않는다: 그 5cm 걸음을 걷는 동안 정작 나가야 할 발이 못 나갔다
      const sd = Math.hypot(f.b.x - f.a.x, f.b.z - f.a.z); if (spd > .3 && sd < .08 && f.a.y < .1) return;
      f.hd = Math.max(0, ahead - fdur); // 내려앉은 뒤에도 몸이 앞서 갈 시간
      // 앞서 가는 발이 떠나는 순간이 튀는 박자의 기준이다: 걸음 간격으로 빠르기를, 어긋난 만큼 위상을 고친다
      if (ld && pu > .2) { const c = this.g.time - (this.ldT || 0); this.ldT = this.g.time; if (c > .2 && c < .6) this.stHz = (this.stHz || 3.3) + (1 / c - (this.stHz || 3.3)) * .5; const e = MVP - this.hopP; this.hopE = e - Math.round(e); }
      f.t = 0; f.air = false; f.d = fdur * (1 + (1 - clamp(this.hp.legs / 100, 0, 1)) * .8) * (wk ? 1 : Math.max(1, Math.sqrt(sd / .7))); // 큰 걸음은 그만큼 오래 걸린다
    }
  }
  // ---- 탭아웃 뒤 ----
  // 항복한 선수: 바닥에 등을 대고 누우며, 한 손으로 매트를 빠르게 세 번 치고(탭), 다른 손은 공격당한 목이나 팔을 감싼다.
  // 서브미션이 걸렸던 자세(엎드림·앉음 등)에서 느린 스프링(w≈11)으로 천천히 풀려 눕는다
  buildTapped(dt) {
    const t = this.tapT = (this.tapT || 0) + dt, P = this.tp, Jn = this.J;
    if (!this.tapAx) {
      // 누울 방향: 지금 골반→머리 방향(바닥 평면). 거의 서 있거나 앉아 있었으면 뒤로 눕는다
      const hd = new V3().subVectors(Jn[J.HEAD], Jn[J.PEL]).setY(0);
      if (hd.lengthSq() < .04) hd.copy(fwdV(this.yaw)).multiplyScalar(-1);
      hd.normalize();
      const X = new V3().crossVectors(hd, UPV), m = new THREE.Matrix4().makeBasis(X, hd, UPV);
      this.tapAx = { q: new QT().setFromRotationMatrix(m), hd, X, x: Jn[J.PEL].x, z: Jn[J.PEL].z, side: this.tapLim === 'arm' ? 1 : 0 };
    }
    const A = this.tapAx, L = (x, y, z, o) => o.set(A.x, .13, A.z).addScaledVector(A.X, x).addScaledVector(A.hd, y).add(_f5.set(0, z, 0));
    P.pel.set(A.x, .13, A.z); P.pq.copy(A.q); qEul(.08, 0, 0, P.sp); qEul(.3 + (t < 1.4 ? .15 : 0), t < 1.4 ? 0 : .35, 0, P.nk);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      L(s * .17, -.5, -.06, P.f[i]); P.kp[i].copy(A.X).multiplyScalar(s * .35).add(UPV);
      P.td[i].copy(A.hd).multiplyScalar(-1).y = .6;
    }
    // 탭하는 손(i=0): 1.2초 동안 초당 3번 매트를 친다. 그 뒤에는 옆에 내려놓는다
    const tap = t < 1.2 ? Math.max(0, Math.sin(t * PI * 2 * 2.6)) : 0;
    L(.42, .15, -.06 + tap * .16, P.h[0]); P.ep[0].copy(UPV);
    // 다른 손: 목 조르기였으면 목을, 관절기였으면 반대쪽 팔꿈치를 감싼다
    if (A.side) L(.16, .24, .14, P.h[1]); else L(-.03, .5, .12, P.h[1]);
    P.ep[1].copy(A.X).multiplyScalar(-1).y = .3;
  }
  // ---- 스탠딩 포즈 생성 ----
  // 제자리 흔들림(모캡 대기 클립): 지금 스탠스의 클립을 얹고, 스탠스를 바꾸면 앞 클립을 0.5초쯤에 걸쳐 새 클립으로 섞는다
  // 골반 높이를 정하는 빠르기. 실제 속도를 그대로 쓰면 로프에 닿아 멈추는 순간(속도가 한 번에 0) 골반이 1cm 튀었다: 0.15초쯤 늦게 부드럽게 따라간다
  phVt(v) {
    const q = this.phq || (this.phq = { x: v, v: 0, t: -1 }), d = Math.min(1 / 30, this.g.dt || 1 / 60); if (q.t !== this.g.time) { q.t = this.g.time; const w = 14, e = Math.min(v, 1.2) - q.x; q.v += (w * w * e - 2 * w * q.v) * d; q.x += q.v * d; } return Math.max(0, q.x);
  }
  // 걸음마다 몸이 나가는 속도가 출렁인다: 앞서 가는 발이 떠날 때(뒷발이 미는 순간) 가장 빠르고, 그 발이 디딜 때 가장 느리다
  //   전에는 초속 2.2m로 똑같이 미끄러져 갔다. 실제 격투 스텝 기록(ACCAD Male2_E4_QuickAdvance)은 걸음마다 1.3~2.6m/s를 오간다. 보이는 골반만 앞뒤로 3cm쯤 움직이고 선수 위치(pos)는 그대로다
  // 골반 관성: 출발하면 골반이 발보다 조금 늦게 따라오고, 멈추면 가던 쪽으로 조금 더 나갔다가 돌아온다
  inertia(dt, pel) {
    const q = this.inr || (this.inr = { x: 0, z: 0, u: 0, w: 0, px: 0, pz: 0 }), G = this.state !== 'stand' || this.jb || this.strike && this.strike.d.limb === 'f' ? 0 : this.strike ? .2 : .4;
    if (dt > 0) {
      let ax = this.vel.x - q.px, az = this.vel.z - q.pz; q.px = this.vel.x; q.pz = this.vel.z; const m = Math.hypot(ax, az), M = 25 * dt; if (m > M) { ax *= M / m; az *= M / m; } // 맞아서 떠밀리는 순간은 작게
      q.u -= ax * G; q.w -= az * G;
      for (let n = Math.max(1, Math.ceil(dt * 120)), i = 0, h = dt / n; i < n; i++) { q.u += (-64 * q.x - 9.6 * q.u) * h; q.w += (-64 * q.z - 9.6 * q.w) * h; q.x += q.u * h; q.z += q.w * h; }
    }
    pel.x += q.x; pel.z += q.z;
  }
  surge(dt, pel) {
    const q = this.srg || (this.srg = { x: 0, z: 0, c: 0, tg: 9, L: -1, m: 0 }), vx = this.vel.x, vz = this.vel.z, sp = Math.hypot(vx, vz), on = this.state === 'stand' && !this.jb && !(this.strike && this.strike.d.limb === 'f') && sp > .5;
    if (!(dt > 0)) { pel.x += q.x; pel.z += q.z; return; }
    q.m += ((on ? clamp((sp - .5) / .7, 0, 1) : 0) - q.m) * kexp(8, dt);
    if (on) { const [ax, az] = this.footLocal(0), [bx, bz] = this.footLocal(1), fw = fwdV(this.yaw, _gk1), dx = ax - bx, dz = az - bz, i = (dx * fw.z + dz * fw.x) * vx + (dz * fw.z - dx * fw.x) * vz > 0 ? 0 : 1, f = this.ft[i]; if (i !== q.L) { q.L = i; q.tg = 9; }
      if (f.t < 1) q.tg = 0; else q.tg += dt; const c = f.t < 1 ? Math.cos(PI * f.t) : q.tg < SGT ? -Math.cos(PI * q.tg / SGT) : Math.exp(-(q.tg - SGT) / .08); q.c += (c - q.c) * kexp(30, dt); const a = SGA * q.m * q.c * dt; q.x += vx * a; q.z += vz * a; }
    const k = Math.exp(-dt * 3); q.x *= k; q.z *= k; pel.x += q.x; pel.z += q.z;
  }
  gstSway(ov, dt) {
    const t = this.g.time + this.idx * 1.37, A = gstOverlay(ov, t, this.gsOa || (this.gsOa = mkGstO()));
    if (this.gsOv !== ov) { if (this.gsOv) { this.gsOp = this.gsOv; this.gsOw = 0; } this.gsOv = ov; }
    if (this.gsOp) { this.gsOw += dt / .7; if (this.gsOw >= 1) this.gsOp = null; else gstLerp(A, gstOverlay(this.gsOp, t, this.gsOb || (this.gsOb = mkGstO())), gstOverlay(ov, t, _gstO), sstep(this.gsOw)); }
    return A;
  }
  buildStand() {
    const P = this.tp, ls = this.stance, yaw = this.yaw, st = this.strike, fk = this.flk, o = this.opp, S = this.state;
    const duck = Math.max(0, -this.lean.y), sway = Math.max(0, this.lean.y), lat = this.lean.x;
    let lunge = 0, twist = 0, leanF = 0, pivot = 0, roll = 0, drop = 0, hrk = 0; // hrk: 미들·하이킥이면 1
    let kick = null;
    // 고른 스탠스(mocap.js GSTANCE: 모캡 준비 자세에서 뽑은 골반 높이·숙임·몸 비틀기·가드 손 위치). base는 null(원래 값)
    //   MMA 스탠스는 Fighting Idle 클립의 반복 움직임을 얹는다: 치거나 막지 않고 서 있을 때만, 0.25초에 걸쳐 들어오고 빠지며 걸을수록 줄인다
    //   경기 중에 스탠스를 바꾸면(gst) 바꾼 순간의 자세 값(gsF)에서 새 스탠스로 0.4초 동안 sstep으로 섞는다(시작·끝 속도 0: 지수로 따라가면 바꾸는 순간 손이 16.7mm/프레임²로 튀었다).
    //   제자리 흔들림(모캡 대기 클립)도 같이 섞는다(gstSway). 라운드 시작(place)에는 섞지 않고 바로 그 스탠스로 선다
    const dtg = this.g.dt || 1 / 60, GT = GSTANCE[this.gsr ? 'rest' : !this.gst || this.gst === 'base' ? 'std' : this.gst];
    if (!this.gsb) { this.gsb = gstBlend(null, GT, 1); this.gsF = null; }
    else if (this.gsF) { this.gsT += dtg; const w = sstep(Math.min(1, this.gsT / .7)); gstLerp(this.gsb, this.gsF, GT, w); if (w >= 1) this.gsF = null; }
    else { const kg = 1 - Math.exp(-dtg / .18); gstBlend(this.gsb, GT, kg); } // 섞기 없이 gst만 바뀐 경우(시험 등)
    const GS = this.gsb;
    const gl = (S === 'stand' || S === 'idle') && !st && this.rockT <= 0;
    this.gstW = clamp((this.gstW || 0) + (gl ? 1 : -1) * dtg / .25, 0, 1);
    const gow = sstep(this.gstW) * clamp(1.2 - Math.hypot(this.vel.x, this.vel.z) / 1.5, .7, 1) * lerp(1, .55, sstep(this.gk || 0)), go = gow ? this.gstSway(GT.ov, dtg) : null;
    const gv = k => GS[k] + (go ? go[k] * gow : 0);
    if (st) { const d = st.d, e = st.e; lunge = (d.lunge || 0) * e * (st.lm ?? 1); twist = -st.s * (d.twist || 0) * e; leanF = (d.lean || 0) * e; pivot = -st.s * (d.pivot || 0) * e; roll = st.s * (d.roll || 0) * e; drop = (d.drop || 0) * e;
      // 어퍼는 다리로 올려 친다: 먼저 무릎을 굽혀 내려갔다가 치면서 골반이 솟는다(실제 기록 ACCAD E8 UppercutRight: 골반 1.00 → 0.91 → 1.05m). 전에는 맞는 순간 가장 낮았다
      if (d.path === 'upp' && st.tgt !== 'body') { if (st.ph < 2) { const u = clamp(st.t / (st.st + st.ac), 0, 1); drop = st.upD = .1 * Math.sin(PI * Math.min(1, u / .65)) - .07 * sstep(clamp((u - .45) / .55, 0, 1)); } else drop = (st.upD || 0) * e / (st.eE || 1); }
      // 바디 펀치: 실제처럼 무릎을 굽혀 높이를 낮추고(0.1m) 상체를 조금 숙여 친다. 허리를 세운 채 팔만 내리면 어깨에서 손이 아래로 꺾여 보였다
      if (d.limb === 'h' && st.tgt === 'body') { drop += .1 * e; leanF += .06 * e; }
      // 킥은 골반 회전·기울임을 발보다 먼저 kr로 몰고, 높이 찰수록 상체를 뒤로 젖히고 디딤발 앞꿈치로 올라선다
      if (d.limb === 'f') { kick = st; const k = st.kr, k1 = Math.min(1, k); pivot = -st.s * (d.pivot || 0) * k; roll = st.s * (d.roll || 0) * k1; leanF -= (d.bk || 0) * k1; drop -= (KEXT * (st.tgt === 'calf' ? .4 : st.tgt === 'knee' ? 0 : lerp(.4, 1, d.rise || 0)) + KUP) * k1 - KLOAD * lerp(.5, 1, d.rise || 0) * kickLoad(st);
        // 미들·하이킥: 가슴이 골반보다 먼저 돌았다가 맞는 순간 반대로 감긴다(모캡 rkTwist). 전에는 골반·가슴이 한 덩어리로 돌아 몸을 던져 차는 느낌이 없었다
        if (d.path === 'kick' && d.turn > 1.3) { hrk = 1; twist = -st.s * .8 * rkTwist(st); } }
      // 체중 이동(lunge)과 골반 회전은 골반 단계(kp), 어깨 비틀기·숙임은 어깨 단계(ks)를 따른다
      else if (d.chain) { lunge = (d.lunge || 0) * st.kp * (st.lm ?? 1); pivot = -st.s * (d.pivot || 0) * st.kp; twist = -st.s * (d.twist || 0) * st.ks; leanF = (d.lean || 0) * st.ks; }
      else if (d.cht) { pivot = -st.s * d.pivot * st.pv; twist = -st.s * (d.cht * st.cv - d.pivot * st.pv); } } // cht: 가슴이 도는 각 전체(골반 포함)
    const chn = st && st.d.chain ? st : null;
    // 펀치를 이어 칠 때는 앞으로 실은 체중을 거의 그대로 두고 다음 펀치로 넘어간다: 전에는 칠 때마다 몸이 뒤로 빠졌다가(앞발 쪽 81% → 65%) 다시 나갔다. 이어 치지 않으면 바로 돌아온다
    if (lunge > (this.lgh || 0)) this.lgh = lunge;
    else { const nx = this.buf && STR[this.buf.n], on = st && st.d.limb === 'h' && (st.ph < 2 || nx && nx.limb === 'h'); this.lgh = Math.max(lunge, (this.lgh || 0) * Math.exp(-dtg / (on ? .45 : .05))); }
    // 주먹이 가드에 막히면 몸도 덜 나간다(최대 15cm): 전에는 주먹이 글러브에서 멈춰도 골반은 얼굴을 치는 만큼 다 들어가 팔이 120° 접히고 머리끼리 가까웠다
    { const w = st && st.gD && st.d.limb === 'h' && !st.d.s360 ? sstep(clamp(st.gD.length() / .15, 0, 1)) : 0; this.gbk = (this.gbk || 0) + (w - (this.gbk || 0)) * (1 - Math.exp(-dtg / (w > (this.gbk || 0) ? .04 : .1))); }
    // 절뚝임: 다친 무릎에 체중이 실릴 때마다 골반이 툭 떨어진다(걸을수록 크게)
    // 로우킥이 쌓여 다리 체력이 55 밑으로 내려가도 절뚝인다(관절 과부하는 로우킥 28번쯤 맞아야 차서, 다리가 다 꺾일 때까지 멀쩡히 걸었다)
    //   멀쩡한 발을 옮기느라 다친 다리로만 서 있는 동안 골반이 꺼지고 상체가 다친 쪽으로 기운다. 전에는 걸음과 상관없이 정해진 박자로 까딱여 절뚝이는 것처럼 보이지 않았다
    const hB = this.inj.br, hw0 = this.legW(0) * 100 + hB[1], hw1 = this.legW(1) * 100 + hB[2]; if (this.hrL == null || Math.abs(hw0 - hw1) > 8) this.hrL = hw0 === hw1 ? (this.stance > 0 ? 0 : 1) : hw0 > hw1 ? 0 : 1;
    const hfT = this.ft[1 - this.hrL], ldw = hfT.t < 1 ? Math.sin(PI * clamp(hfT.t, 0, 1)) ** 2 : 0;
    const lw = Math.max(this.legW(0), this.legW(1), .7 * this.legHurt()), limp = lw > 0 && (S === 'stand' || S === 'idle') ? lw * clamp(Math.hypot(this.vel.x, this.vel.z) / 1.2, .25, 1) * ldw : 0;
    if (limp > 0) roll -= (this.hrL ? -1 : 1) * LMP[1] * limp;
    // 페인트: 3분의 1 지점에서 가장 나갔다가 거둔다. 도중에 치거나 막으면 그 자리에서 잦아든다
    let fnA = null, fnk = 0;
    if (this.fnQ) { const q = this.fnQ; fnA = FNT[q.k]; if (S !== 'stand' || st || this.block) q.c = 1; q.t += dtg; const u = q.t / fnA.t, e = u < 1 && !q.c ? Math.sin(PI * Math.min(1, u) ** .63) ** 2 : 0; this.fnK = (this.fnK || 0) + (e - (this.fnK || 0)) * (1 - Math.exp(-dtg / (q.c ? .05 : .015))); fnk = this.fnK; if (e === 0 && fnk < .01) { this.fnQ = null; this.fnK = 0; }
      twist -= ls * fnA.tw * fnk; lunge = Math.max(lunge, fnA.fw * fnk); }
    if (!kick) lunge = Math.max(lunge, this.lgh); lunge -= .15 * this.gbk; roll += fk.br; twist += fk.by;
    // 칠 때 스탠스를 기본 쪽으로 푸는 정도(gsk). 높이·숙임·튼 각도에 같이 쓴다(이유는 아래 골반 방향 계산에)
    { const w = !st ? 0 : kick ? Math.min(1, st.kr) : chn ? st.kp : Math.min(1, st.e / .8); this.gsk = (this.gsk || 0) + (clamp(w, 0, 1) - (this.gsk || 0)) * (1 - Math.exp(-dtg / .03)); }
    const gpt = lerp(gv('pitch'), GSTANCE.base.pitch, this.gsk);
    // 코너에서 쉬기: 가운데를 보고 돌아선 뒤 0.9초에 걸쳐 두 팔을 맨 위 로프에 걸치고(MMA는 허리에 손) 뒤로 조금 기대 크게 숨을 쉰다
    this.cnR = this.cnA && S === 'idle' ? clamp((this.cnR || 0) + (Math.abs(wrapA(this.cnY - yaw)) < .3 ? dtg / .8 : 0), 0, 1) : 0; if (this.cnR > 0 && this.cnR < 1) this.gsStep = 1; /* 어깨너비로 고쳐 딛는다 */ const crw = sstep(this.cnR);
    // 휘청임: 불규칙하게 흔들리고, 무릎이 풀렸다 버텼다 하며, 턱이 떨어진다
    // 휘청임은 0.4초에 걸쳐 들어온다(rockS: 휘청이기 시작한 뒤 시간). 맞는 순간 바로 최대로 걸면 턱 떨굼(+0.22rad)과 앞으로 숙임이
    //   그 타격에 고개·상체가 뒤로 젖혀지는 반동을 첫 프레임부터 덮어 맞은 반대쪽으로 꺾였다가 바로 앞으로 고꾸라졌다
    const ra = this.rockT > 0 ? Math.min(1, this.rockT, .1 + (this.rockS ?? 9) / .4) : 0, tm = this.g.time;
    const rk = ra * (Math.sin(tm * 3.1) * .11 + Math.sin(tm * 5.3 + 1) * .06), kb = ra * (.05 + .05 * Math.max(0, Math.sin(tm * 2.3)));
    // 바운스(hopTick): 무릎으로 눌렀다가 앞꿈치로 떠오른다. 골반이 3cm쯤 오르내리고, 떠오를 때 뒤꿈치가 2cm 들리며(발끝은 바닥), 어깨·손은 조금 늦게 따라온다
    // hwt: 제자리에서 튈 때 두 박자에 한 번 무게가 앞발과 뒷발을 오간다(실제 기록 ACCAD Male2_E8_Bounce: 앞뒤 ±4cm, 발목 높이 5~13cm). 가벼워진 발은 뒤꿈치가 더 들린다
    const hb = this.bnc || 0, hop = this.hopP || 0 /* 경기 시작 첫 자세는 hopTick보다 먼저 만든다: 비어 있으면 NaN이 몸 메시 뼈에 남아 몸이 사라졌다 */, hs = Math.sin(hop * 2 * PI), hup = hb * sstep(clamp((hs + .1) / 1.1, 0, 1)), hlag = hb * Math.sin(hop * 2 * PI - 1.1), bn = hb * (.5 - .5 * hs), hmv = hb * (this.bncM || 0), hwt = (1 - (this.bncM || 0)) * Math.min(1, hb * 2) * Math.sin(hop * PI);
    // 높이 서는 스탠스는 움직일 때 무릎을 굽혀 0.98m까지 낮춘다(0.96은 옆걸음에서 무릎이 54~57° 굽어 앉은 채 걷는 것 같았다): 다리가 다 펴진 높이라 옆으로 걸을 때 발이 벌어질 때마다 골반이 6cm씩 꺼졌다 올라왔다
    const phS = lerp(gv('ph'), GSTANCE.base.ph, this.gsk), phV = this.phVt(Math.hypot(this.vel.x, this.vel.z)), phM = this.gsr ? phS + .03 * sstep(clamp(phV, 0, 1)) : Math.min(phS, lerp(phS, .98, sstep(clamp((phV - .15) / 1, 0, 1))));
    // 옆으로 빼기: 허리만 옆으로 꺾지 않고(전에는 22°) 무릎을 조금 굽히고 골반을 옮기며 어깨를 빼는 쪽으로 돌린다
    // 옆 피하기(슬립): 골반은 거의 제자리에 두고 무릎을 굽히며 머리를 옆·앞·아래로 뺀다(실제 기록 ACCAD E19 DodgeLeft: 머리 옆 38·앞 17·아래 26cm, 골반 옆 0·아래 7cm).
    //   전에는 몸을 세운 채 골반까지 옆으로 밀려 몸통이 통째로 미끄러졌다(머리 옆 29·앞 -2·아래 8cm)
    const slp = Math.min(1, Math.abs(lat)), dsw = this.dsh && S === 'stand' ? Math.sin(PI * Math.min(1, this.dsh.t / .45)) ** 2 : 0; // 대시: 몸을 5cm 낮추며 민다(실제 기록 ACCAD E4 QuickAdvance: 골반 0.99 → 0.92m)
    let ph = phM - duck * .2 - .08 * slp - .05 * dsw - drop - (this.stam < 15 ? .03 : 0) - kb - LMP[0] * limp + .03 * sstep(this.rstK || 0) - (.03 + .012 * (1 - (this.bncM || 0))) * bn - (fnA ? fnA.dip * fnk : 0) + hmv * (MVU * (.5 + .5 * hs) - MVD * (.5 - .5 * hs));
    // 걸음 오르내림: 걸을 때 골반 높이가 0.3~0.7cm밖에 안 변해 미끄러지듯 움직였다(v0.12.30 비교 녹화). 발을 드는 동안 디딤발 위로 몸이 조금 올라섰다가
    //   딛으며 내려앉게 한다(최고 BOB_H). 발차기 중에는 디딤발 동작이 따로 있어 넣지 않는다
    if ((S === 'stand' || S === 'idle') && !kick) for (const F of this.ft) if (F.t < 1) ph += BOB_H * Math.sin(PI * clamp(F.t, 0, 1)) ** 2; // 제곱: 시작·끝에서 속도 0(그냥 sin이면 발을 떼고 디딜 때마다 몸 전체가 5mm/프레임²로 꺾였다)
    // 몸통을 맞고 앞으로 접히는 반동은 앞에 남은 공간만큼만: 붙어서 니킥을 맞으면 접힌 상체가 무릎을 찬 상대(상체가 0.4m 앞으로 나와 있다)
    // 몸통 속으로 11cm 파고들었다. 상대 머리가 내 쪽으로 나온 만큼을 뺀 거리가 0.7m 아래로 줄면 접힘을 줄인다(0.35m에서 0)
    let fkSp = fk.sp; if (fkSp > 0 && this.opp) { const o = this.opp, dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z, dd = Math.hypot(dx, dz) || 1;
      const ofw = -((o.J[J.HEAD].x - o.pos.x) * dx + (o.J[J.HEAD].z - o.pos.z) * dz) / dd; fkSp *= clamp((dd - ofw - .35) / .35, 0, 1); }
    if (st && st.d.jump) { drop = 0; leanF = this.jkLean(st); }
    // 뛰어서 치는 기술(플라잉 니·슈퍼맨 펀치): 몸 전체가 뜬다
    // (전에는 drop에서 뺐는데 drop은 바로 위 ph 계산에 이미 쓰인 뒤라 몸이 전혀 뜨지 않고 발만 엉덩이 높이까지 올라왔다: 디딤발 무릎이 한 프레임에 0.5m 튐)
    if (this.swp) { const t = this.swp.t; ph -= this.swp.m * sstep(t / .16) * (1 - sstep((t - .22) / .4)); }
    if (st && st.hj) ph += st.hj; else if (this.jfl) ph += this.jfl.y;
    // 머리를 맞으면 고개만 젖히지 않고 상체도 같이 뒤로 젖힌다(fk.hp의 45%). 전에는 머리·가슴·골반이 거의 한 덩어리로 같은 거리(잽 6cm)를 밀려나
    //   맞은 게 아니라 통째로 떠밀린 것처럼 보였다
    let sprL = 0, pitch = gpt - crw * (.1 + .025 * Math.sin(this.g.time * 3.2 + this.idx * 2)) + duck * .5 + .36 * slp + (dsw ? .12 * dsw * clamp((this.dsh.x * Math.sin(yaw) + this.dsh.z * Math.cos(yaw)) / 3.3, -.5, 1) : 0) - sway * .35 + leanF + fkSp + .45 * fk.hp + kb * 1.5 + .025 * bn + (fnA ? fnA.ln * fnk : 0), fwdOff = lunge - sway * .08 + (this.hopO ? this.hopO[1] : 0), k = 0;
    // 배를 맞고 접힐 때 엉덩이를 뒤로 뺀다(최대 25cm). 전에는 골반은 제자리인데 상체만 앞으로 접혀, 인사하듯 숙이며 찬 상대의 정강이 위로 가슴이 덮였다
    if (S === 'stand' && fkSp > 0) fwdOff -= .25 * Math.tanh(fkSp * 2);
    if (S === 'shoot') { k = sstep(this.sh.t / .26); ph = lerp(ph, .52, k); pitch = lerp(pitch, 1.0, k); fwdOff += k * .12; }
    else if (S === 'stuffed') { if (this.sprw) { ph = lerp(this.spr0 ? this.spr0[4] : .34, .34, sstep(clamp((.9 - this.stuffT) / .5, 0, 1))); pitch = 1.45; } else { ph = .45; pitch = 1.15; } }
    // 스프롤: 다리를 뒤로 쭉 빼고 골반을 바닥 쪽으로 떨어뜨려, 가슴으로 상대 등(어깻죽지)을 위에서 누른다
    else if (S === 'sprawl') {
      // 골반은 다리를 뒤로 던지는 0.2초 동안 천천히 내린다: 처음부터 0.3m로 떨어뜨리면 발이 아직 엉덩이 가까이 있을 때 무릎이 바닥에 닿아 옆으로 0.12m 밀렸다
      const oc = o.J[J.CHE], cy = oc.y + .19, su = clamp((.55 - this.sprT) / .2, 0, 1); ph = .3 + .22 * (1 - sstep(su));
      pitch = Math.acos(clamp((cy - ph) / DIM.spine, .2, .95));
      fwdOff = clamp(_f5.subVectors(oc, this.pos).dot(fwdV(yaw, _f4)) - Math.sin(pitch) * DIM.spine - .02, -.9, .6);
      this.sprO = fwdOff;
      // 상대 머리가 몸 가운데로 파고들었다(머리-몸통 0.10m, 몸통끼리 0.10m: 머리가 배 속에 묻혀 보임). 실제 스프롤처럼 상대 머리 반대쪽으로 0.18m 비켜
      // 가슴을 등·어깨에 얹는다. 비킬 쪽은 처음에 정하고, 상대 머리가 그쪽으로 8cm 넘게 넘어올 때만 바꾼다
      { const oh = o.J[J.HEAD], lh = (oh.x - this.pos.x) * Math.cos(yaw) - (oh.z - this.pos.z) * Math.sin(yaw);
        if (!this.sprS || this.sprS * lh > .08) this.sprS = lh > 0 ? -1 : 1;
        sprL = this.sprS * .18 * sstep(su); }
    }
    // 관성: 앞으로 가속하면 상체가 앞으로 숙고 골반은 뒤에 남는다(멈출 때는 반대). 옆으로도 같은 원리
    const af = this.acc.dot(fwdV(yaw, _f5)), al = this.acc.dot(leftV(yaw, _f5)), live = S === 'stand' || S === 'idle';
    //   크기는 tanh로 부드럽게 막고(최대 4.6°·3.4°), 절반은 골반째 기울인다: 허리에서만 최대 7.4° 꺾여 걷기 시작하고 멈출 때마다 몸이 휘어 보였다
    const iP = live ? .08 * Math.tanh(af * .2) : 0, iR = live ? .06 * Math.tanh(al * .2) : 0; fwdOff -= live ? clamp(af * .005, -.035, .035) : 0;
    // 스프롤이 끝나도 옆으로 비킨 몫은 한 번에 0으로 돌리지 않고 약 0.1초 시간상수로 줄인다
    // 싱글렉은 잡을 다리 앞으로 몸통을 옮겨 들어간다(머리는 상대 몸 안쪽)
    if (S === 'shoot' && this.sh.kind === 'single' && this.sh.leg != null) { const q = o.J[KN_IDX[this.sh.leg]], lv = leftV(yaw, _f2); this.sprLv = clamp((q.x - this.pos.x) * lv.x + (q.z - this.pos.z) * lv.z, -.2, .2) * k; }
    else if (S === 'sprawl') this.sprLv = sprL; else if (this.sprLv) { this.sprLv *= Math.exp(-(this.g.dt || 1 / 60) * 10); if (Math.abs(this.sprLv) < 1e-3) this.sprLv = 0; }
    fl(this.pos.x, this.pos.z, yaw, -lat * .04 + rk * .3 + (this.sprLv || 0) + ls * GS.pelX * .5 + (this.hopO ? this.hopO[0] : 0), ph, fwdOff, P.pel);
    P.pel.x += fk.px; P.pel.z += fk.pz;
    this.surge(dtg, P.pel); this.inertia(dtg, P.pel);
    if (hwt) { const a = this.ft[0].p, b = this.ft[1].p, k = (this.stance > 0 ? 1 : -1), dx = (a.x - b.x) * k, dz = (a.z - b.z) * k, L = Math.hypot(dx, dz) || 1; P.pel.x += dx / L * hwt * .035; P.pel.z += dz / L * hwt * .035; } // 두 번 뛰는 동안 무게가 앞발과 뒷발을 한 번 오간다
    // 니킥·플라잉 니: 골반끼리 0.58m(넓적다리 + 배 반쪽) 안으로 들어가지 않게 부드럽게 민다. 몸을 앞으로 싣는 거리(lunge 0.42m)를 상대와 상관없이 다 써서
    //   상대가 마주 들어오면 두 몸통이 3cm까지 겹쳐 서로를 통과했다
    if (st && st.d.path === 'knee' && this.opp && this.opp.state === 'stand') { const q = this.opp.J[J.PEL], dx = P.pel.x - q.x, dz = P.pel.z - q.z, L = Math.hypot(dx, dz), R = .58, B = .05;
      if (L > .02 && L < R + 4 * B) { const m = (R + B * Math.log1p(Math.exp((L - R) / B)) - L) / L; P.pel.x += dx * m; P.pel.z += dz * m; } }
    const hr = this.hitReactTick(dtg); if (hr) { P.pel.addScaledVector(leftV(yaw, _f5), hr[0]).addScaledVector(fwdV(yaw, _f5), hr[2]); P.pel.y += hr[1]; }
    // 킥은 골반째 디딤발 쪽으로 더 기운다(실제 하이킥은 골반이 기울어 고관절이 열린다). 몸통 전체 기울기(골반+척추 = 1.6·roll)는 그대로.
    //   미들·하이킥은 거의 전부 골반에서 기울인다(1.5 + 0.1): 모캡은 맞는 순간 골반이 58~67° 기울고 허리는 곧은데, 전에는 골반 31°에 허리가 옆으로 꺾였다
    // 태클·스프롤 등에서는 몸을 옆으로 튼 스탠스를 0.15초쯤에 걸쳐 기본 각도로 푼다(옆을 본 채 허리를 숙이면 옆으로 접혔다)
    this.gsq = this.gsq == null ? 1 : this.gsq + ((live ? 1 : 0) - this.gsq) * (1 - Math.exp(-dtg / .06));
    // 칠 때는 골반·가슴을 튼 각도도 기술의 골반 단계만큼 기본 스탠스로 푼다. 기술의 회전량(pivot·twist)은 기본 스탠스에서 맞춘 값이라, 더 튼 스탠스에서 그대로 더하면
    //   골반이 덜 돌아 뒷손 훅·어퍼와 앞발 하이킥이 같은 거리에서 모두 빗나갔고, 앞발 하이킥은 몸이 옆으로 46° 누웠다. 0.03초로 따라가 연타에서 기술이 바뀌어도 이어진다
    const gwk = this.gsq * (1 - this.gsk), gpy = lerp(GSTANCE.base.py, gv('py'), gwk), gcy = lerp(GSTANCE.base.cy, gv('cy'), gwk); qYaw(yaw - ls * gpy + pivot, P.pq); if (roll) P.pq.multiply(qEul(0, 0, roll * (hrk ? 1.5 : kick ? 1.1 : .6), _fq));
    // 걸음에 골반이 따라 돈다: 앞으로 나간 발 쪽 엉덩이가 앞으로 가고(발 앞뒤 간격 0.1m에 3.4°), 드는 다리 쪽 엉덩이가 최대 5° 처진다. 어깨는 반대로 조금 감긴다(stpS·stlS)
    let stp = 0, stl = 0;
    if (live && !st) { const F = fwdV(yaw, _f5), A = this.ft[0], B = this.ft[1], sep = (A.p.x - B.p.x) * F.x + (A.p.z - B.p.z) * F.z, sep0 = ls * (GS.fLead[1] - GS.fRear[1]); stp = -.6 * clamp(sep - sep0, -.4, .4);
      // 옆걸음: 발이 벌어질 때 가는 쪽으로 골반이 열렸다가 모이면 돌아온다
      const L = leftV(yaw, _f5), wd = Math.abs((A.p.x - B.p.x) * L.x + (A.p.z - B.p.z) * L.z) - GS.fLead[0] - GS.fRear[0], vs = Math.tanh(1.5 * (this.vel.x * L.x + this.vel.z * L.z)), wc = clamp(wd, -.25, .25) * vs; stp += .6 * wc; stl += .25 * wc;
      for (let i = 0; i < 2; i++) { const Q = this.ft[i]; if (Q.t < 1 && !Q.air) stl -= (i ? -1 : 1) * .09 * Math.sin(PI * clamp(Q.t, 0, 1)) ** 2 * clamp(Math.hypot(Q.b.x - Q.a.x, Q.b.z - Q.a.z) / .2, 0, 1); } }
    { const k = 1 - Math.exp(-dtg / .06); this.stpS = (this.stpS || 0) + (stp - (this.stpS || 0)) * k; this.stlS = (this.stlS || 0) + (stl - (this.stlS || 0)) * k; stp = this.stpS; stl = this.stlS; }
    if (stp) P.pq.multiply(qEul(0, stp, 0, _fq));
    // 스프롤은 골반째 앞으로 엎어진다(허리만 숙이면 뒤로 뺀 다리가 고관절 뒤쪽 한계 35°를 넘는다)
    if (S === 'sprawl') { const a = pitch * .95; P.pq.multiply(qEul(a, 0, 0, _fq)); pitch -= a; }
    // 관성 기울기의 절반: 골반 방향(yaw - ls·gpy + pivot)이 옆을 봐도 움직이는 쪽으로 기울게 축을 돌려 넣는다
    // 옆 피하기는 골반째 기울인다(.34rad): 허리만 꺾으면 두 무릎이 똑같이 굽는다. 실제 기록(ACCAD E19)은 피하는 쪽 무릎만 25° 더 굽는다
    { const f = -ls * gpy + pivot, c = Math.cos(f), n = Math.sin(f), r = iR * IR_SIGN + 2 * stl + .68 * lat; P.pq.multiply(qEul((iP * c - r * n) * .5, 0, (iP * n + r * c) * .5, _fq)); }
    // 모캡 피격 동작: 골반을 돌리고, 상체 기울기의 35%는 골반째, 나머지는 허리에서 기울인다(축은 몸이 보는 방향 기준이라 골반·가슴 방향만큼 돌려 넣는다)
    let hrP = 0, hrR = 0, hrT = 0;
    if (hr) { const lean = (A, L, f, w) => { const c = Math.cos(f), n = Math.sin(f); hrP = (A * c + L * n) * w; hrR = -(L * c - A * n) * w; };
      lean(hr[3], hr[4], -ls * gpy + pivot + hr[5], .35); P.pq.multiply(qEul(hrP, hr[5], hrR, _fq)); hrT = hr[6] - hr[5]; lean(hr[3], hr[4], -ls * gcy + hr[6], .65); }
    // 숙이기·피하기·맞은 반동·관성은 몸이 보는 방향(yaw) 기준인데 척추 축은 가슴 방향(스탠스 cy만큼 옆)이다. 가슴을 58° 튼 MMA 스탠스로 앞으로 걸으면
    //   상체가 앞이 아니라 옆으로 16°씩 휘청였다: 기본 스탠스(cy .18)와의 차이만큼 축을 돌려 넣는다. 기본 스탠스는 그대로다
    // 백 스핀 킥: 등을 돌리고 다리를 뻗는 만큼 골반째 앞(상대 반대쪽)으로 숙인다. 선 채로 차면 고관절이 뒤로 35°밖에 안 젖혀져 무릎이 꺾인 채 뒷발질하듯 나갔다
    //   가슴은 골반보다 덜 숙이고 차는 쪽으로 튼다(어깨 너머로 상대를 본다)
    //   숙임은 닿자마자 풀기 시작해 회수 60%에서 끝낸다: 20~80%에 풀면 숙인 채 몸이 되돌아 상체가 초당 484°로 벌떡 일어섰다
    const bkw = st && st.d.path === 'back' ? st.ph < 2 ? sstep(clamp((st.t / st.st - BSK0) / (1.05 - BSK0), 0, 1)) : 1 - sstep(clamp((st.r - BSK2) / (BSK3 - BSK2), 0, 1)) : 0;
    if (bkw > 0) { const f = -ls * gpy + pivot, A = BSKP * bkw; P.pq.multiply(qEul(A * Math.cos(f), 0, A * Math.sin(f), _fq)); pitch -= BSKS * bkw; }
    const bkt = this.bskTw(st); if (bkt) twist += bkt; twist -= .45 * lat * (1 - this.gsk);
    { const f = -ls * (gcy - GSTANCE.base.cy), c = Math.cos(f), n = Math.sin(f), p0 = gpt, dp = pitch - p0 + iP * .5, dr = rk + iR * IR_SIGN * .5 - stl;
      qEul(p0 + dp * c - dr * n + hrP, ls * (gpy - gcy) + twist + hrT - 1.4 * stp, dp * n + dr * c + roll * (hrk ? .1 : kick ? .5 : 1) + hrR, P.sp); }
    this.clipGhost(P, st, live, dtg, yaw);
    if (st && st.clip) this.clipBody(P, st, drop, yaw);
    // 하이 가드: 팔만 들지 않고 등을 웅크리고 턱을 당긴다. 머리가 내려온 만큼 손을 낮게 둬도 얼굴이 가려져 팔꿈치가 갈비뼈 쪽으로 내려온다.
    //   골반을 뒤로 빼 머리가 앞으로 나가지 않게 한다. 몸은 손보다 천천히(0.18초) 따라온다
    this.gkb = clamp((this.gkb || 0) + (this.block ? 1 : -1) * (this.g.dt || 1 / 60) / .18, 0, 1);
    { const g0 = sstep(this.gkb) * (1 - .6 * Math.min(1, duck)) * (1 - .6 * this.chkU()); if (g0 > 0) { P.sp.multiply(qEul(.2 * g0, 0, 0, _fq3)); P.pel.y -= .02 * g0; P.pel.addScaledVector(fwdV(yaw, _gk1), -.1 * g0); } }
    // 체크: 디딤발 쪽으로 무게를 옮기며 일어선다(전에는 다리를 든 채 디딤 무릎이 80°까지 굽어 주저앉았다)
    { const u = S === 'stand' ? this.chkU() : 0; if (u > 0) { const G = this.ft[1 - this.chkLi].p, ks = .35 * u; P.pel.x += clamp(G.x - P.pel.x, -.3, .3) * ks; P.pel.z += clamp(G.z - P.pel.z, -.3, .3) * ks; P.pel.y += Math.max(0, 1.01 - P.pel.y) * u; } }
    const cq = _fq2.copy(P.pq).multiply(P.sp);
    if ((live || S === 'reach') && !(st && st.d.jump)) this.balance(P, cq, st);
    // 딛은 발이 다리 길이(0.91m) 밖으로 나가면 다리가 발을 바닥에서 끌어 올렸다: 잽에 뒷발 발목이 목표보다 3.4cm 뜨고 발끝이 들렸다(엉덩이-발 0.943m).
    //   골반을 앞으로 내밀거나 걸음 오르내림으로 올라간 만큼, 딛은 발(걷는 중이 아니고 차는 다리가 아닌 발)에 닿도록 골반을 낮춘다(외부 검토 지적, 재현 확인).
    //   엉덩이-발 거리 0.87m부터 부드럽게 낮추고 최대 7cm까지만
    // 킥을 디딜 때는 무릎으로 받는다: 골반을 KLL(엉덩이-발 거리)까지 더 낮췄다가 디딘 뒤 KLH초부터 KLO초에 걸쳐 푼다. 발이 닿기 전부터 낮추기 시작한다
    const lk = kick && st.ph === 2 && !st.d.s360 ? st : null;
    if (lk) { this.lndT = 0; this.lndW = sstep((lk.r - .5) / .4); this.lndI = lk.li; } else if (this.lndW > 0 && !(kick && !lk)) { this.lndT += dtg; if (this.lndT > KLH + KLO) this.lndW = 0; } else this.lndW = 0;
    const lkw = (this.lndW || 0) * (1 - sstep((this.lndT - KLH) / KLO));
    if (live || S === 'reach') { let low = 0;
      for (let i = 0; i < 2; i++) { const F = this.ft[i], kf = lk && i === lk.li, sg = F.t < 1 && !kf, sw = this.chkT > 0 && i === this.chkLi ? 1 - this.chkU() : sg ? lkw : 1; /* 킥 직후 첫 걸음: 발을 떼는 순간부터 딛을 자리에 맞춰 낮춘다(빠르게 전진하면 0.5m 앞에 편 다리로 딛었다) */ if (sw <= 0 || F.air || (kick && i === kick.li && !(kf && lkw > 0)) || (st && st.hj) || this.jfl) continue; const Fp = kf ? lk.G : F.p;
        const H = _fr1.set(i ? -DIM.hipX : DIM.hipX, DIM.hipY, 0).applyQuaternion(P.pq).add(P.pel); if (sg) H.addScaledVector(this.vel, (1 - F.t) * F.d);
        const dh = Math.hypot(H.x - Fp.x, H.z - Fp.z), dv = H.y - Fp.y - .01;
        const L0 = lerp(.87, KLL, lkw), d = Math.hypot(dh, dv); if (d <= L0 || dv <= 0) continue;
        const Lt = L0 + .035 * Math.tanh((d - L0) / .035), need = dv - Math.sqrt(Math.max(0, Lt * Lt - dh * dh)); low = Math.max(low, kf ? need * lkw : need * sw); }
      // 발을 들고 딛을 때마다 켜졌다 꺼져 골반이 덜컥 오르내렸다: 0.06초에 걸쳐 옮긴다
      this.lowS = (this.lowS || 0) + (low - (this.lowS || 0)) * (1 - Math.exp(-dtg / .06));
      const lc = lerp(.07, KLC, lkw); if (this.lowS > 1e-4) P.pel.y -= lc * Math.tanh(this.lowS / lc); } else this.lowS = 0;
    // 크로스: 턱을 당겨 치는 쪽 어깨 뒤로 숨긴다(고개를 숙이고 앞손 쪽으로 살짝 기울인다)
    const chin = chn ? chn.ks : 0;
    // 훅·어퍼도 크로스처럼 아래에서 돈다: 치는 쪽 발 뒤꿈치를 들어 바깥으로 돌리고(골반 회전 pivot과 같은 방향), 반대 손은 얼굴을 가린다.
    //   전에는 골반·발이 그대로인 채 상체만 최대 0.7rad 비틀고 반대 손이 가슴 높이에 남았다(외부 검토 지적). 손 궤적·타이밍은 그대로 두고 진행도(e)를 따른다
    const hkc = !chn && st && st.d.limb === 'h' && (st.d.path === 'hook' || st.d.path === 'upp') ? st : null, hkw = hkc ? sstep(Math.min(1, (hkc.e || 0) / .7)) : 0;
    // 백 스핀 킥: 고개가 몸보다 먼저 돌아 차는 쪽 어깨 너머로 상대를 찾고, 몸이 나머지 반 바퀴를 도는 동안 정면으로 돌아온다
    const bkh = this.bskHd(st);
    if (this.lsK > 0 && (S !== 'idle' || this.g.phase !== 'over')) this.lsK = 0; const lsk = sstep(this.lsK || 0); // 진 선수 고개
    const hq = qYaw(yaw + bkh + fk.hy + (hr ? hr[14] * .7 : 0), _fq3).multiply(qEul((S === 'stuffed' && this.sprw ? .75 : S === 'sprawl' ? .55 : 0) + .08 + .38 * sstep(this.gkb) * (1 - .6 * Math.min(1, duck)) + duck * .15 + fk.hp + (hr ? hr[13] * .7 : 0) + ra * .22 + .16 * chin + .5 * lsk, 0, lat * .2 + fk.hr - (hr ? hr[4] * .5 : 0) + rk * 1.6 + (chn ? chn.s : 0) * .12 * chin, _fq4));
    this.headSoft(P, st, cq, hq, dtg);
    this.kickHead(P, st, cq, hq);
    P.nk.copy(cq).invert().multiply(hq);
    const che = _f1.set(0, DIM.spine, 0).applyQuaternion(cq).add(P.pel);
    // 가드: 올리고 내리는 목표를 0.08초에 걸쳐 부드럽게 옮긴다. 목표가 한 프레임에 뛰면 스프링을 거쳐도 손이 튄다. 막기 판정(this.block)은 그대로 즉시다
    this.gk = clamp((this.gk || 0) + (this.block ? 1 : -1) * (this.g.dt || 1 / 60) / .08, 0, 1);
    const gw = sstep(this.gk);
    { const h = this.g.dt || 1 / 60, on = this.gbT > .12 && S === 'stand'; this.gbK = clamp((this.gbK || 0) + (on ? h / .09 : -h / .28), 0, 1); } const gbk = sstep(this.gbK); // 가드 브레이크: 0.09초에 벌어지고 0.28초에 걸쳐 돌아온다
    // 상대가 다운 카운트를 받는 동안: 0.5초에 걸쳐 손을 내리고, 다시 싸우면 0.25초에 올린다
    { const c = this.g.kbc, on = c && c.att === this && c.t > .5 && S === 'stand'; this.cdK = clamp((this.cdK || 0) + (on ? 2 : -4) * (this.g.dt || 1 / 60), 0, 1); }
    // 라운드·경기가 끝나면 가드를 내리고 선다(rstK). 전에는 공이 울린 뒤에도 코앞에서 가드를 올린 채 굳어 있었다
    { const g = this.g, on = S === 'idle' && (g.phase === 'roundEnd' ? g.phaseT > .25 : g.phase === 'over' && (g.phaseT > .5 || this.rstK > 0)); this.rstK = clamp((this.rstK || 0) + (on ? 1.4 : -2.5) * (g.dt || 1 / 60), 0, 1); }
    this.gsw = this.gsr ? Math.min(1, (this.gsw || 0) + (this.g.dt || 1 / 60) / .5) : 0;
    const cdk = sstep(this.cdK), rst = sstep(this.rstK || 0);
    // 가드한 채 헤드킥이 오면 차는 쪽 팔을 조금 더 올려 팔뚝으로 귀 옆을 막는다. 전에는 두 글러브가 얼굴 앞에 그대로 있고 정강이가 어깨 위로 넘어왔다.
    //   리드 하이킥은 발이 가운데로 올라와 팔을 벌리면 글러브 사이로 들어오므로 뺀다
    { const K = this.hkK || (this.hkK = [0, 0]), q = live && o && this.block && o.strike, h = this.g.dt || 1 / 60, on = q && q.d.limb === 'f' && !q.d.lead && q.d.path === 'kick' && q.d.tgt === 'head' && (q.ph === 1 || (q.ph === 0 ? q.t > HKB.at * q.st : q.r < HKB.off));
      for (let i = 0; i < 2; i++) K[i] = clamp(K[i] + (on && q.li === 1 - i ? h / .12 : -h / .24), 0, 1); }
    // 서로 붙어 있으면(발 사이 0.7~0.95m) 두 선수 앞손이 각자 가슴 앞 0.31m에 나와 있어 가운데서 글러브와 팔뚝이 겹쳤다.
    // 가까울수록 앞손을 얼굴 앞으로 당긴다(목표는 거리에 연속)
    const cd = live && o ? Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z) : 9, cl = sstep((.95 - cd) / .25);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1, lead = s === ls;
      let gx, gy, gz;
      { const G = lead ? GS.lead : GS.rear, o = go ? (lead ? go.lead : go.rear) : null; gx = s * (G[0] + (o ? o[0] * gow : 0)); gy = G[1] + (o ? o[1] * gow : 0); gz = G[2] + (o ? o[2] * gow : 0);
        if (lead) { gy += .08 * cl; gz -= .12 * cl; if (fnA) { const q = fnk * (1 - cl); gz += fnA.z * q; gy += fnA.y * q; } } }
      // 손 자리는 가슴 기준 값인데 가슴은 옆으로 28~32° 틀어져 있다. 그대로 두면 두 손이 같이 돌아가 뒷손은 얼굴 옆으로 벗어나고 앞손이 얼굴 반대쪽까지 넘어왔다:
      //   가슴을 튼 만큼 거의 다 되돌려 얼굴이 보는 쪽에 놓는다
      { const a = -ls * (gcy - GSTANCE.base.cy * .3), c = Math.cos(a), n = Math.sin(a), x = gx - (lead ? 0 : s * .03), z = gz; gx = x * c - z * n; gz = x * n + z * c; }
      gy -= .016 * hlag; gy += .1 * Math.min(1, duck) + .15 * slp + .08 * Math.max(0, -s * lat) * (lead ? 1 : .3); // 숙이면 고개가 가슴보다 더 내려가 손이 얼굴에서 멀어진다: 그만큼 올린다
      if (gw > 0) { // 하이 가드: 글러브를 두 볼 앞에 둔다. 자리는 얼굴이 보는 쪽 기준
        const q = go ? (lead ? go.lead : go.rear) : null, m = gow, a = -ls * gcy, c = Math.cos(a), n = Math.sin(a), x = s * .085, z = .19 + (lead ? .02 : 0); gx = lerp(gx, x * c - z * n + (q ? s * q[0] * m : 0), gw); gy = lerp(gy, .11 + (q ? q[1] * m : 0), gw); gz = lerp(gz, x * n + z * c + (q ? q[2] * m : 0), gw); }
      const hkk = gw * sstep(this.hkK[i]);
      if (hkk > 0) { const a = -ls * gcy, c = Math.cos(a), n = Math.sin(a), x = s * HKB.x, z = HKB.z; gx = lerp(gx, x * c - z * n, hkk); gy = lerp(gy, HKB.y, hkk); gz = lerp(gz, x * n + z * c, hkk); }
      // 휘청일 때 손을 0.14m 내리기만 하면 뒷손 가드가 어깨 11cm까지 붙어, 크로스를 거두며 숙였던 몸이 돌아올 때 팔꿈치가 한 프레임에 0.27m 뒤집혔다: 앞으로도 0.08m 내민다
      if (this.rockT > 0) { gy -= .14; gz += .08; } else if (this.stam < 20) gy -= .07;
      if (cdk > 0) { gx += s * .02 * cdk; gy -= .15 * cdk * (1 - gw); gz += .05 * cdk * (1 - gw); } // 상대가 카운트를 받는 동안은 손을 조금 내리고 기다린다
      if (rst > 0) { gx = lerp(gx, s * .28, rst); gy = lerp(gy, -.61, rst); gz = lerp(gz, 0, rst); if (this.gsw > 0) { const F = this.J[FT_IDX[i]], O = this.J[FT_IDX[1 - i]], q = fwdV(yaw, _f2); gz += .3 * rst * sstep(this.gsw) * ((O.x - F.x) * q.x + (O.z - F.z) * q.z); gy += rst * gz * gz / 1.16; } } // 걸을 때 팔은 반대쪽 발과 같이 흔들린다
      if (hr) { const q = .6 * (1 - gw), b = i ? 10 : 7; gx += hr[b] * q; gy += hr[b + 1] * q; gz += hr[b + 2] * q; } // 놓친 가드: 손이 벌어지고 처졌다 돌아온다
      if (gbk > 0) { gx = lerp(gx, s * .47, gbk); gy = lerp(gy, -.1 + (lead ? .05 : 0), gbk); gz = lerp(gz, .2, gbk); }
      P.h[i].set(gx, gy, gz).applyQuaternion(cq).add(che);
      if (this.gdk && gw > 0) P.h[i].addScaledVector(this.gdk[i].p, gw);
      P.ep[i].set(lerp(lerp(s * .6, s * .4, gw), s * HKB.ex, hkk), lerp(-1, HKB.ey, hkk), lerp(-.2 * (1 - gw), HKB.ez, hkk)).applyQuaternion(cq);
      if (rst > 0) P.ep[i].lerp(_f2.set(s * .5, -.35, -.8).applyQuaternion(cq), rst);
      if (crw > 0) {
        if (ARENA_N === RING_N) { const X = this.pos.x > 0 ? 1 : -1, Z = this.pos.z > 0 ? 1 : -1, lx = leftV(yaw, _f2).x * s * X > 0; // 이 손이 x쪽 로프를 잡나 z쪽 로프를 잡나
          P.h[i].lerp(_f2.set(lx ? X * RING_APO : this.pos.x - X * .42, 1.47, lx ? this.pos.z - Z * .42 : Z * RING_APO), crw); P.ep[i].lerp(_f2.set(0, -1, 0), crw);
        } else { P.h[i].lerp(_f2.set(s * .2, -.36, .05).applyQuaternion(cq).add(che), crw); P.ep[i].lerp(_f2.set(s, -.1, -.45).applyQuaternion(cq), crw); }
      }
      if (this.wnK > 0) { // 이긴 뒤 팔 들기(game.js winTick): 1.1초에 걸쳐 바깥으로 크게 돌아 올라가고, 든 채로 조금씩 흔든다
        if (S !== 'idle' || this.g.phase !== 'over') { this.wnK = this.wnS = 0; this.wnA = this.wnY = this.wnB = null; }
        else { const w = sstep(this.wnA ? this.wnA[i] : 0), pu = .035 * Math.sin(this.wnS * 7) * w; qYaw(yaw, _wq);
          P.h[i].lerp(_f2.set(s * (.36 + .25 * Math.sin(PI * w)), .6 + pu, .1).applyQuaternion(_wq).add(che), w); P.ep[i].lerp(_f2.set(s, -.3, .1).applyQuaternion(_wq), w); } }
      // 실제 오소독스 스탠스: 무릎은 발끝 방향을 따라간다(앞무릎은 거의 정면, 45° 돌린 뒷발의 무릎은 그 사이쯤). 뒤꿈치는 뒷발만 살짝 든다(앞꿈치로 딛기)
      // 뒤꿈치 높이는 스탠스를 바꿔도 튀지 않게 0.2초에 걸쳐 옮긴다
      const hl = this.hl || (this.hl = [0, 0]); hl[i] += clamp((!lead && live ? 1 : 0) + (lead && live ? .8 * this.legHurt() : 0) - hl[i], -5 * (this.g.dt || 1 / 60), 5 * (this.g.dt || 1 / 60));
      P.f[i].copy(this.ft[i].p);
      // 스프링은 움직이는 목표를 2/w초(약 0.04초)만큼 늦게 따라간다. 그만큼 앞선 자리를 목표로 줘서 발이 계획한 순간에 내려앉게 한다
      //   (전에는 디딘 뒤에도 3프레임 동안 8cm쯤 미끄러지며 도착했다). 차는 동안에는 0.1초에 걸쳐 뺀다
      { const F = this.ft[i], fv = this.ffv || (this.ffv = [0, 0]); fv[i] += clamp((kick ? 0 : .8) - fv[i], -.13, .13);
        const cr = st && st.fc && st.fc[i]; if (cr) P.f[i].addScaledVector(cr.v, fv[i] * .0388 * Math.exp(-cr.t / SCT)); // 도는 기술로 이어 간 발(spinCarry)
        else if (F.t < 1 && !F.air && F.a.y < .1) { const ht = Math.min(1, F.t / HFE), hu = ht * (1 - ht), q = fv[i] * .0388 * lerp(6 * hu, 30 * hu * hu, FSM) / (F.d * HFE); P.f[i].x += (F.b.x - F.a.x) * q; P.f[i].z += (F.b.z - F.a.z) * q; } }
      // 코너로 걸을 때 몸이 지나간 뒤에 남은 발은 떼기 전에 뒤꿈치가 7cm까지 들린다: 다리 길이가 모자라 발이 끌려가던 것을 막는다
      { let wh = 0; if (this.gsw > 0 && this.ft[i].t >= 1) { const q = fwdV(yaw, _gk1); wh = sstep(((P.pel.x - P.f[i].x) * q.x + (P.pel.z - P.f[i].z) * q.z - .1) / .3) * sstep(this.gsw); }
        const w = this.whl || (this.whl = [0, 0]); w[i] += clamp(wh - w[i], -6 * dtg, 12 * dtg); if (w[i] > 0) { P.f[i].y += .07 * w[i]; P.f[i].addScaledVector(fwdV(yaw, _gk1), .03 * w[i]); } }
      P.f[i].y += .02 * hl[i] + .016 * (hb - hmv) * hup * (1 + hwt * (lead ? -1 : 1)) + (this.ft[i].t >= 1 ? .018 * hup : .018 * hup * (1 - Math.sin(PI * this.ft[i].t)));
      // 슈퍼맨 펀치: 뒷발로 차는 시늉을 하며 앞발로 뛰어오른다. 뒷발은 뒤·위로 차 올리고 앞발은 몸과 함께 뜬다
      //   손 기술만: 플라잉 니는 아래 킥 쪽에서 디딤발을 따로 띄우는데 여기까지 걸려 디딤발이 0.78m로 두 번 떴다
      if (st && st.hj && st.d.fly && st.d.limb === 'h') { const r = st.hj / st.d.fly; P.f[i].y += st.hj + (lead ? .04 : .3) * r; if (!lead) P.f[i].addScaledVector(fwdV(yaw, _gk1), -.18 * r); }
      // 뛰기 전에 뒷무릎을 차는 척 앞으로 들었다가 뒤로 뻗으며 친다
      if (st && st.d.fake && !lead && st.t < st.st * .85) { const b = Math.sin(PI * st.t / (st.st * .85)) ** 2; P.f[i].y += .3 * b; P.f[i].addScaledVector(fwdV(yaw, _gk1), .32 * b); }
      // 뒤로 뻗는 발 목표가 다리 길이보다 20~30cm 멀어, 접었던 다리가 다 펴지는 순간 무릎이 걸려 튀었다: 엉덩이에서 0.7m부터 부드럽게 눌러 0.89m를 넘지 않게 한다
      if (st && st.d.fake && !lead) { const H = this.J[HIP_IDX[i]], L = P.f[i].distanceTo(H), a = .7, b = .19; if (L > a) P.f[i].lerp(_gk1.copy(P.f[i]).sub(H).multiplyScalar((a + b * (1 - Math.exp((a - L) / b))) / L).add(H), sstep(clamp((st.t / st.st - .3) / .2, 0, 1)) * (1 - sstep(clamp((st.r - .3) / .7, 0, 1)))); }
      flDir(yaw, s * lerp(lead ? .05 : .5, .1, sstep(this.gsw)), 0, 1, P.kp[i]);
      if (this.ft[i].air && this.ft[i].k0) P.kp[i].lerp(this.ft[i].k0, 1 - sstep(this.ft[i].t / .8)); // 끊긴 킥: 들려 있던 무릎 방향을 서서히 푼다(한 번에 바꾸면 무릎이 0.19m 홱 돌았다)
      const wkq = sstep(this.gsw); // 코너로 걸을 때: 싸우는 스탠스의 발끝(뒷발 49° 바깥)이 아니라 7°만 벌린다
      fwdV(lerp(yaw - ls * (lead ? .25 : .85), yaw + s * .13, wkq), P.td[i]).y = -.15 - .3 * hl[i] - .22 * hup - 12 * .016 * (hb - hmv) * hup * (1 + hwt * (lead ? -1 : 1)) - 1.3 * (this.whl ? this.whl[i] : 0) - (st && st.d.s360 && lead ? 9 * (this.pvh || 0) : 0);
      // 체크: 앞다리 무릎을 바깥·위로 들어 정강이를 킥 쪽으로 세운다. 0.08초에 올리고 끝 0.12초에 내린다. 발은 무릎 밑(정강이 높이 0.3m)
      if (this.chkT > 0 && i === this.chkLi) {
        const u = this.chkU();
        fl(this.ft[i].p.x, this.ft[i].p.z, yaw, s * .03, this.ft[i].p.y + .36 * u, .05 * u, _gk1); P.f[i].lerp(_gk1, this.ft[i].air ? u : u > 0 ? 1 : 0); /* 끊긴 킥의 발이 아직 공중이면 그 자리에서 서서히 섞는다: 바닥부터 다시 들어 발이 0.6m 떨어졌다 올라갔다 */
        P.kp[i].lerp(flDir(yaw, s * .7, .35, .7, _gk2), u); P.td[i].lerp(flDir(yaw, s * .3, -.8, .5, _gk2), u);
      }
      if (chn) {
        if (i === chn.li) {
          // 뒷발: 앞꿈치를 축으로 뒤꿈치를 바깥으로 돌리며 들어 올린다(골반과 같은 방향)
          fwdV(yaw - ls * (lead ? .25 : .85) - chn.s * .8 * chn.kf, P.td[i]).y = -.15 - .45 * chn.kf;
          P.kp[i].applyAxisAngle(UPV, -chn.s * .56 * chn.kf); // 무릎도 발끝의 70%만큼 같이 돈다: 발끝만 돌려 무릎이 바깥으로 31° 남았다
          P.f[i].y += .03 * chn.kf;
        } else { _f2.set(s * .05, .15, .2).applyQuaternion(cq).add(che); P.h[i].lerp(_f2, .85 * chn.ks); } // 반대 손은 얼굴 가드
      } else if (hkc && hkw > 0) {
        if (i === hkc.li) { fwdV(yaw - ls * (lead ? .25 : .85) - hkc.s * .6 * hkw, P.td[i]).y = -.15 - .35 * hkw; P.kp[i].applyAxisAngle(UPV, -hkc.s * (lead ? .6 : .42) * hkw); P.f[i].y += .02 * hkw; }
        else { _f2.set(s * .05, .15, .2).applyQuaternion(cq).add(che); P.h[i].lerp(_f2, .8 * hkw); }
      }
      if (!kick && this.pvTl && this.pvTl.i === i) { const a = pvTail(this.pvTl); if (!a || this.state !== 'stand') this.pvTl = null; else { const y0 = yaw - ls * (lead ? .25 : .85), ty = P.td[i].y; P.f[i].addScaledVector(fwdV(y0, _gk1), SFB).addScaledVector(fwdV(y0 - a, _gk1), -SFB); fwdV(y0 - a, P.td[i]).y = ty; P.kp[i].applyAxisAngle(UPV, -a); } }
      if (kick) {
        const d = kick.d, k = kick.kr, ka = Math.min(1, k); // 스핀 스루 때는 kr이 1을 넘는다: 몸통·디딤발만 더 돌고 팔은 끝 자세에 머문다
        if (i === kick.li) {
          // 차는 쪽 팔: 아래·뒤로 내려 휘두르며 회전의 반작용을 잡는다(무에타이 코칭의 '팔을 뒤로 던져라')
          // 상체가 기울어도 손은 실제로 엉덩이 높이 뒤쪽으로 가야 하므로 골반 회전(pq)만 쓰고 높이는 월드 기준으로 정한다
          _f2.set(s * .3, 0, -.22).applyQuaternion(P.pq).add(P.pel); _f2.y = P.pel.y + .12;
          // 가드에서 곧장 엉덩이 뒤로 보간하면, 몸이 돌며 어깨가 앞으로 나오는 사이 손 목표가 어깨 7cm 앞까지 붙었다.
          // 팔이 다 접혀 팔꿈치 방향이 정해지지 않고 어깨 위(1.53m)로 뒤집히며 4프레임에 30cm 튀었다.
          // 손은 어깨 바깥·아래(가슴 옆)를 거쳐 곡선으로 내려간다
          _fc5.set(s * .42, -.28, .04).applyQuaternion(cq).add(che);
          bez(_fc6.copy(P.h[i]), _fc5, _f2, (d.arm || 0) * ka, P.h[i]);
          // 팔꿈치 방향은 뒤·바깥에 아래를 섞는다
          _f2.set(s * .45, -.75, -.7).applyQuaternion(P.pq); P.ep[i].lerp(_f2, (d.arm || 0) * ka);
        } else {
          // 디딤발: 골반과 함께 돌아 뒤꿈치가 상대 쪽을 향하고, 앞꿈치로 살짝 올라선다
          let sva = kick.s * (d.turn || 0) * (d.path === 'kick' && d.lead ? SFL : 1) * k;
          if (d.tgt === 'calf') { if (kick.ph < 2) this.pvTl = { i, a: sva, t: 0 }; else if (this.pvTl && this.pvTl.i === i) { const a = pvTail(this.pvTl); if (Math.abs(a) > Math.abs(sva)) sva = a; } }
          { const y0 = yaw - ls * (lead ? .25 : .85), y1 = y0 - sva; if (d.path === 'kick') P.f[i].addScaledVector(fwdV(y0, _gk1), SFB).addScaledVector(fwdV(y1, _gk1), -SFB); // 앞꿈치를 제자리에 두고 뒤꿈치가 돈다
            fwdV(y1, P.td[i]).y = -.15 - .5 * (d.rise || 0) * ka; }
          // 디딤 무릎도 발끝과 같이 돈다: 전에는 무릎 방향(kp)을 스탠스 그대로 두어 하이킥 때 무릎은 정면(+3°), 발끝은 72°, 골반은 103°로
          //   무릎과 발이 70° 비틀려 보였다(외부 검토 지적, 재현 확인). 발끝을 돌리는 각만큼 무릎 방향도 세로축으로 돌린다
          P.kp[i].applyAxisAngle(UPV, -sva + (lead ? 0 : s * .6 * ka)); // 앞발 킥은 뒷발이 디딘다: 스탠스의 무릎 방향이 발끝보다 22° 안쪽이라 무릎이 안으로 18~24cm 꺾여 보였다. 그만큼 밖으로 연다
          P.f[i].y += .035 * (d.rise || 0) * ka;
          // 뛰는 동안 디딤발도 몸과 같이 떠서 엉덩이 뒤로 접힌다(무릎을 굽혀 발을 끌어올린다)
          if (kick.hj > 0) { const r = kick.hj / d.fly; P.f[i].y += kick.hj + .14 * r; P.f[i].addScaledVector(fwdV(yaw, _gk1), -.1 * r); }
          // 반대 팔은 얼굴을 가린다
          // 가슴 기준으로 잡으면 골반·상체가 60° 넘게 돌 때 손이 몸 옆으로 날개처럼 벌어졌다(뒤에서 보면 앞손이 어깨 높이로 옆에 떠 있었다).
          // 손은 상대 쪽(몸 방향) 얼굴 앞에 둔다. 가슴 기준과 반반 섞어 상체 기울기는 따라간다
          _f2.set(s * .06, .14, .22).applyQuaternion(cq).add(che);
          { const fw = fwdV(yaw, _gk1), H0 = this.J[J.HEAD]; _gk2.set(H0.x, H0.y - .06, H0.z).addScaledVector(fw, .22).addScaledVector(leftV(yaw, _gk3), s * .07); _f2.lerp(_gk2, .6); }
          P.h[i].lerp(_f2, .7 * ka);
        }
      }
      // 상태별 덮어쓰기
      if (S === 'shoot') {
        // 싱글렉: 두 손으로 한쪽 무릎 뒤를 감는다(바깥 손은 위, 안쪽 손은 아래). 더블렉은 두 무릎을 하나씩 잡는다
        const sg = this.sh.kind === 'single' && this.sh.leg != null;
        if (sg) { const ou = this.sh.leg === 0 ? 1 : 0; _f2.copy(o.J[KN_IDX[this.sh.leg]]).addScaledVector(fwdV(yaw, _f3), .06).addScaledVector(leftV(yaw, _f3), (i ? -1 : 1) * .08); _f2.y += i === ou ? .1 : -.06; }
        else { _f2.copy(o.J[KN_IDX[1 - i]]); _f2.y += .1; }
        P.h[i].lerp(_f2, k);
        // 상대 무릎이 팔 길이보다 멀면 팔이 한 프레임에 쭉 펴지며 팔꿈치가 튄다(IK 끝점 특이점).
        // 어깨에서 손까지 거리를 팔 길이(.62)의 97% 안쪽으로 부드럽게 눌러 둔다
        const shj = this.J[SH_IDX[i]], hv = _f3.subVectors(P.h[i], shj), hd = hv.length(), R0 = .45, RM = .6;
        if (hd > R0) P.h[i].copy(shj).addScaledVector(hv, (R0 + (RM - R0) * Math.tanh((hd - R0) / (RM - R0))) / hd);
        if (lead) {
          // 앞발은 몸과 함께 미끄러지지 않고 깊게 한 걸음 내딛는다(페네트레이션 스텝): 시작 위치에서 0.22초에 걸쳐
          // 출발점 앞 0.89m(테이크다운 순간 몸 앞 0.32m가 되는 곳)로 들어 옮겨 딛고, 그 뒤로는 바닥에 붙어 있다.
          // 전에는 발이 골반을 따라 초속 4m로 바닥을 미끄러졌다. 몸이 덜 나가면 몸 앞 0.6m를 넘지 않게 당긴다
          const sh = this.sh;
          if (!sh.lf) { sh.lf0 = this.J[FT_IDX[i]].clone(); sh.lf = fl(this.pos.x, this.pos.z, yaw, s * .15, .07, .89, new V3()); }
          const u = clamp(sh.t / .22, 0, 1), e = sstep(u), fw = fwdV(yaw, _f3);
          P.f[i].lerpVectors(sh.lf0, sh.lf, e); P.f[i].y = lerp(Math.max(.07, sh.lf0.y), .07, e) + Math.sin(PI * u) * .08;
          const rel = (P.f[i].x - this.pos.x) * fw.x + (P.f[i].z - this.pos.z) * fw.z; if (rel > .6) P.f[i].addScaledVector(fw, .6 - rel);
        } else { flDir(yaw, 0, -1, .6, P.kp[i]); // 뒷무릎을 꿇으면 발등이 바닥에 눕는다(발끝은 뒤로).
          // 바깥으로 돌아간 발끝을 뒤쪽으로 곧장 보간하면 중간에 발끝이 옆을 봐서 무릎-발끝이 어긋난다.
          // 그래서 먼저 발끝을 앞으로 돌리고(k 0~0.5), 뒤꿈치를 들어 발끝이 앞 → 아래 → 뒤로 무릎이 굽는 면 안에서 돌게 한다
          const hy = yaw - ls * .85 * Math.max(0, 1 - 2 * k), pa = lerp(.149, 2.95, k), cp = Math.cos(pa);
          P.td[i].set(Math.sin(hy) * cp, -Math.sin(pa), Math.cos(hy) * cp);
          // 발끝이 아래를 향하는 동안은 발끝으로 서서 뒤꿈치(발목)가 발 길이만큼 들린다. 안 그러면 발끝이 바닥을 뚫고 앞뒤로 뒤집힌다
          fl(this.pos.x, this.pos.z, yaw, s * .15, Math.max(.07, .014 + DIM.toe * Math.sin(pa)), -.5, P.f[i]);
          // 뒷발도 시작 위치에서 0.18초에 걸쳐 옮긴다(스탠스를 바꾸는 중이거나 움직이던 발이 첫 프레임에 0.2~0.5m 순간이동했다)
          const sh = this.sh; if (!sh.tf0) sh.tf0 = this.J[FT_IDX[i]].clone();
          const ut = clamp(sh.t / .18, 0, 1); if (ut < 1) { const yt = P.f[i].y; P.f[i].lerpVectors(sh.tf0, P.f[i], sstep(ut)); P.f[i].y = lerp(Math.max(.07, sh.tf0.y), yt, sstep(ut)) + Math.sin(PI * ut) * .05; } }
      } else if (S === 'stuffed') {
        fl(this.pos.x, this.pos.z, yaw, s * .22, .06, .42, P.h[i]);
        fl(this.pos.x, this.pos.z, yaw, s * .15, .07, -.45, P.f[i]); flDir(yaw, 0, -1, .6, P.kp[i]); flDir(yaw, 0, -.2, -1, P.td[i]);
        // 엉덩이가 낮은데 발이 엉덩이 뒤로 멀면 무릎이 앞쪽 바닥 밑으로 가야 해서, 바닥 제한이 무릎을 옆으로 0.15m 밀어냈다.
        // 지난 프레임 엉덩이 높이로 무릎이 바닥(0.07) 위 앞쪽에 꿇을 수 있는 만큼만 발을 뒤에 둔다
        { const H = this.J[HIP_IDX[i]], fw = fwdV(yaw, _f2), a = Math.sqrt(Math.max(0, DIM.th * DIM.th - Math.pow(Math.max(0, H.y - .07), 2)));
          const rel = (P.f[i].x - H.x) * fw.x + (P.f[i].z - H.z) * fw.z, mn = a - DIM.sh * .96; if (rel < mn) P.f[i].addScaledVector(fw, mn - rel); }
        if (this.sprw && this.spr0) { const t = .9 - this.stuffT, u = sstep(clamp(t / .22, 0, 1)), v = clamp(t / .3, 0, 1); P.h[i].lerpVectors(_f5.copy(this.spr0[i]).add(this.J[SH_IDX[i]]), P.h[i], u); if (v < 1) { const y = P.f[i].y; P.f[i].lerpVectors(this.spr0[2 + i], P.f[i], sstep(v)); P.f[i].y = lerp(Math.max(.07, this.spr0[2 + i].y), y, sstep(v)) + .05 * Math.sin(PI * v); } }
      } else if (S === 'sprawl') {
        // 두 팔은 상대 등을 넘어 옆구리(광배)를 감싸고, 발은 골반에서 다리 길이만큼 뒤로 벌려 발끝으로 딛는다
        P.h[i].copy(o.J[J.CHE]).addScaledVector(leftV(o.yaw, _f2), -s * .2); P.h[i].y -= .07; if (this.spr0) { const u = clamp((.55 - this.sprT) / .4, 0, 1), q = Math.min(1, u * 3); P.h[i].lerpVectors(_f5.copy(this.spr0[i]).add(this.J[SH_IDX[i]]).addScaledVector(fwdV(yaw, _f2), .25 * q).addScaledVector(UPV, -.35 * q), P.h[i], sstep(u)); }
        fl(this.pos.x, this.pos.z, yaw, s * .34, .06, (this.sprO || 0) - .86, P.f[i]); flDir(yaw, 0, -1, .3, P.kp[i]); flDir(yaw, 0, -1, -.25, P.td[i]);
        // 다리를 바닥에 끌지 않고 들어서 뒤로 던진다(처음 0.2초 동안 최고 14cm). 전에는 발이 바닥을 초속 1.5m로 미끄러지며 빠졌다
        { const u = clamp((.55 - this.sprT) / .2, 0, 1); P.f[i].y += .14 * Math.sin(PI * u); }
      } else if (S === 'reach') {
        _f2.copy(o.J[J.HEAD]); _f2.y -= .12; _f2.addScaledVector(leftV(o.yaw, _f3), -s * .07);
        // 팔이 닿는 데(0.62m)보다 먼 목표를 그대로 쓰면 팔꿈치가 다 펴져 잠겼다가 돌아오는 첫 프레임에 9cm 꺾였다: 어깨에서 0.56m까지만 부드럽게 뻗는다(팔꿈치 약 130°)
        { const w = _f3.subVectors(_f2, this.J[SH_IDX[i]]), L = w.length(); if (L > .48) _f2.addScaledVector(w, (.48 + .08 * (1 - Math.exp((.48 - L) / .08))) / L - 1); }
        P.h[i].lerp(_f2, sstep(this.rcT / .2));
      }
      // 태클로 숙이면 어깨가 손 목표 쪽으로 내려와 어깨-손이 7cm까지 붙었다. 그러면 팔꿈치 방향을 정할 축이 사라져 팔꿈치가 한 프레임에 반대편으로 튄다.
      // 어깨에서 0.28m 구 밖으로, 앞·아래 고정 방향으로 민다(손 목표 위치에 대해 연속)
      if (S === 'shoot' || S === 'stuffed' || S === 'sprawl') {
        // 어깨는 빠르게 내려오는 중이라 지난 프레임 위치에 이번 프레임 이동만큼 더해 예측한다
        const shj = _f4.copy(this.J[SH_IDX[i]]).multiplyScalar(2).sub(this.Jp[SH_IDX[i]]), w = _f3.subVectors(P.h[i], shj), c = w.lengthSq() - .28 * .28;
        if (c < 0) { const u = fwdV(yaw, _f2); u.y = -.6; u.normalize(); const b = w.dot(u); P.h[i].addScaledVector(u, -b + Math.sqrt(b * b - c)); }
      }
    }
    if (this.cgW > 0) { const g = this.cgg; this.clipArms(P, st, cq, che, g, this.cgW * (g.kick ? CLK * (1 - sstep(g.t / GHT)) : CLA) * g.wa * (1 - sstep(this.gk || 0)), g.kick, g.li); }
    if (st && st.clip) this.clipArms(P, st, cq, che, this.cpB, (st.d.limb === 'f' ? st.cwa * CLK : st.cw * CLA) * (st.clip.a ?? 1), st.d.limb === 'f', st.li);
    if (st) this.strikePose(P, duck);
    // 팁킥이 끊기면(차다가 펀치를 맞음) 들린 발이 상대를 막는 처리 없이 내려와 몸통을 15cm까지 뚫었다: 디딜 때까지 몸통 앞에 두고, 허벅지에 걸리면 뒤로 먼저 뺀다
    if (this.fkg) { const k = this.fkg, i = k.i, F = this.ft[i], o = this.opp; if (F.t >= 1 || !F.air || !o || o.state !== 'stand' || st && st.d.limb === 'f' || !live) this.fkg = null; else {
      const f0 = _fcH.copy(P.f[i]), H = this.J[HIP_IDX[i]], w = 1 - sstep(clamp((F.t - .6) / .4, 0, 1)); pushStop(P.f[i], H, o.J, w); thighOut(P.f[i], H, this.J[KN_IDX[i]], o.J, w);
      const D = P.f[i].sub(f0), dv = _fc2.subVectors(D, k.q), L = dv.length(), m = .09 * (this.k60 || 1); if (L > m) D.copy(k.q).addScaledVector(dv, m / L); k.q.copy(D); P.f[i].add(f0); } }
    if (st && st.clip) this.clipLimb(P, st);
    if (st && st.d.jump) this.jkLegs(P, st, yaw);
    else if (this.jfl && live) { const f = this.jfl, w = clamp(f.y / f.h, 0, 1); P.f[f.i].addScaledVector(f.o, w * w * (3 - 2 * w)); P.kp[f.i].normalize().lerp(f.kp, w); P.td[f.i].normalize().lerp(f.td, w); }
    // 철망 앞에서 차거나 스프롤로 다리를 뻗으면 발이 철망을 29cm까지 뚫고 나갔다: 손발 목표를 철망 안쪽에 묶는다(링 로프는 다리가 지나갈 수 있어 그대로 둔다)
    if (ARENA_N === OCT) for (let i = 0; i < 2; i++) { arenaClamp(P.f[i], .14); arenaSoft(P.h[i], .05, .2); }
  }
  // 걷던 발로 바로 찰 때, 떠 있던 발의 속도(vs)를 KVT초에 걸쳐 줄이며 킥 궤적에 얹는다.
  //   발을 끄는 스프링은 움직이는 목표보다 2/w초만큼 뒤처지므로 그 60%(앞발 하이킥은 30%)를 미리 더한다(백 스핀 킥은 130%): 안 더하면 첫 프레임에 발 속도가 반으로 뚝 떨어졌다
  // 백 스핀 킥의 가슴 비틀기와 고개(몸 방향 기준 rad). 태권도 뒤차기처럼 어깨와 고개가 골반보다 먼저 돌아 다리가 나가기 전에 어깨 너머로 상대를 보고,
  //   거둘 때는 몸이 마저 도는 동안 상대를 계속 본다(남은 각만큼만 돌린다). 고개는 스피닝 백 피스트도 같이 쓴다
  bskTw(st) { return st && st.d.path === 'back' ? st.s * BSKT * sstep(clamp(st.t / st.st / .5, 0, 1)) * (st.ph < 2 ? 1 : 1 - sstep(clamp((st.r - BSKU) / (.85 - BSKU), 0, 1))) : 0; }
  bskHd(st) {
    if (!(st && st.d.s360)) return 0;
    const b = st.d.path === 'back', L = Math.max(0, TAU - (st.ya || 0)), h = (b ? BSKH : SBFH) * sstep(clamp((st.t / st.st - .03) / (b ? .75 : SBFU), 0, 1)), w = .5, q = clamp(.5 + .5 * (L - h) / w, 0, 1);
    return st.s * Math.max(0, lerp(L, h, q) - w * q * (1 - q));
  }
  // 백 스핀 킥 발 경로: 무릎을 몸 앞으로 접어 올렸다가(C) 뒤꿈치를 목표까지 곧게 밀고, 같은 선으로 다시 접어 들인 뒤 스탠스 자리(G)에 내려놓는다
  bskPath(st, A, F) {
    const H = this.J[J.PEL], yaw = this.yaw, u = st.t / st.st, p2 = st.ph === 2, C = fl(H.x, H.z, yaw, st.s * .1, Math.max(.35, H.y - (p2 ? BSKC : BSKc)), p2 ? BSKZ : BSKz, _bk1);
    if (st.ph < 2) {
      const T1 = st.st + st.ac, x = clamp((st.t - BSKX * st.st) / (T1 - BSKX * st.st), 0, 1); let w = x * x * (2 - x);
      if (st.hit) { if (st.wH == null) { st.wH = w; st.tW = st.t; } w = Math.min(w, st.wH + BSKF * (1 - Math.exp(-(st.t - st.tW) / .05))); }
      const q = sstep(clamp(u / BSKW, 0, 1)); F.lerpVectors(st.G, C, q); F.y += .05 * Math.sin(PI * q); F.lerp(A, w); (st.Fe || (st.Fe = new V3())).copy(F);
    } else {
      const e = sstep(clamp(st.r / BSKV, 0, 1)), l = sstep(clamp((st.r - BSKL) / (1 - BSKL), 0, 1)), rm = st.s * (TAU - (st.ya || 0)), c = Math.cos(rm), n = Math.sin(rm), pc = st.pc || [this.pos.x, this.pos.z];
      const x = this.pos.x - pc[0], z = this.pos.z - pc[1], [lx, lz] = this.footLocal(st.li);
      const G = fl(pc[0] + x * c + z * n, pc[1] - x * n + z * c, yaw + rm, lx, .07, lz, _bk2);
      F.lerpVectors(st.Fe || A, C, e).lerp(G, l);
    }
    return F;
  }
  // 돌려차기의 발 경로: 엉덩이 둘레의 각도와 반경으로 만든다. 전에는 3차 베지어라 발이 엉덩이 가까이(0.3m)서 옆까지 휙 돌아온 뒤 곧게 찔러 나가다가,
  //   다 펴진 다음 남은 20°를 느리게 돌았다(맞을 때 속도가 최고의 51~71%). 이제 거의 고른 각속도로 돌면서 다리가 펴져 닿을 때 가장 빠르다
  polPath(st, s, A, yaw, out) {
    const H = this.J[HIP_IDX[st.li]], K = st.pK, fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz * s, lz = -fx * s, t = clamp(st.fp, 0, 1);
    const gx = st.G.x - H.x, gz = st.G.z - H.z, ax = A.x - H.x, az = A.z - H.z;
    let a0 = Math.atan2(gx * lx + gz * lz, gx * fx + gz * fz); const a1 = Math.atan2(ax * lx + az * lz, ax * fx + az * fz), rg = Math.hypot(gx, gz);
    // 시작 각도는 발이 뜨면서 굳힌다: 골반이 발 뗀 자리 바로 위를 지나면 각도가 한 프레임에 70°씩 돌았다. 앞이나 안쪽에서 뜬 발도 바깥(69~100° 이상)으로 돌아 나간다
    //   (뜨기 전에는 매번 새로 잡아 한 바퀴를 잘못 세지 않는다. 스위치 킥은 발을 바꾸는 동안의 각도를 이어 쓴다)
    if (st.pa == null || t <= 0 && !st.d.sw) { st.pa = a0 < -PI / 2 ? a0 + 2 * PI : a0; st.pg = rg; }
    else { const w = 1 - sstep(t / .15); a0 += 2 * PI * Math.round((st.pa - a0) / (2 * PI)); st.pa += (a0 - st.pa) * w * sstep(rg / .2); st.pg += (rg - st.pg) * w; }
    a0 = lerp(st.pa, clamp(st.pa, K[9] || 1.75, 3.23), sstep(t / .35));
    const q = K[0], k = (t < q ? t * t / (2 * q) : t - q / 2) / (1 - q / 2) * K[6], p = st.pr = sstep((t - K[1]) / (K[2] - K[1]));
    const a = a0 + (a1 - a0) * k, r = lerp(lerp(st.pg, K[3], sstep(t / K[1])), Math.min(Math.hypot(ax, az), KRM), p), cx = Math.cos(a) * r, sx = Math.sin(a) * r;
    // 로킥: 발이 맞은 뒤까지 계속 올라가 허벅지를 아래에서 쓸어 올렸다. 먼저 올렸다가 닿을 때 살짝 내려온다(무지개 모양).
    //   끝 높이는 노리는 곳보다 22cm 낮다: 무릎이 발보다 높아 정강이가 비스듬히 허벅지에 닿는다. 카프킥은 거의 수평으로 들어간다
    //   낮은 킥은 발을 뗀 뒤 K[10]m만큼 더 들었다가 K[11]쯤 도로 내린다: 들지 않으면 무릎이 접히지 않고 편 다리로 바닥을 쓸 듯 나갔다(굽힘 47° → 23°로 펴지기만 함)
    let y = st.tgt === 'leg' ? lerp(st.G.y, A.y - .1, sstep((t - .15) / .65)) - .12 * sstep((t - .55) / .45) : st.tgt === 'calf' ? lerp(st.G.y, A.y - .05, sstep((t - .15) / .65)) - .05 * sstep((t - .55) / .45) : lerp(st.G.y, A.y, sstep((t - K[4]) / ((st.tgt === 'head' && !st.d.lead ? K[5] * .9 : K[5]) - K[4]))); // 뒷발 헤드킥은 발을 조금 더 일찍 올린다: 골반이 앞으로 온 만큼 발이 가슴 높이를 지날 때 몸통에 더 가깝다
    if (K[10] && t < K[11]) { const w = t / K[11]; y += K[10] * 16 * w * w * (1 - w) * (1 - w); }
    return out.set(H.x + fx * cx + lx * sx, y, H.z + fz * cx + lz * sx);
  }
  // ---- 점프 앞차기(태권도 뛰어 앞차기) ----
  // 무릎을 굽혔다가 뒷발로 밀며 앞무릎을 끌어 올려 뛰고, 공중에서 앞다리를 접은 채 뒷다리를 접었다 뻗어 찬 뒤, 다시 접고 앞발부터 내려선다.
  //   전에는 모캡 클립을 따라, 굽히는 준비 없이 몸이 떠오르고 앞무릎은 거의 안 올라갔으며 안 차는 다리가 축 늘어져 있었다
  // 골반 높이: 굽히기 → 밀어 올리기 → 포물선 → 무릎으로 받기. d.jk = [다 굽힌 때, 발이 떨어지는 때(준비 시간의 비율), 내려서는 때(회수 시간의 비율), 뜨는 높이(m)]. 플라잉 니도 쓴다. 속도가 이어지도록 굽히는 깊이를 뛰는 속도에서 구한다
  jkT(st) { const q = st.d.jk; return [q[0] * st.st, q[1] * st.st, strTe(st) + q[2] * strRc(st)]; }
  jkY(st) {
    const [tc, to, tl] = this.jkT(st), t = st.t, h = st.d.jk[3], v = 4 * h / (tl - to), C = .5 * v * (to - tc);
    if (t < tc) return -C * sstep(t / tc);
    if (t < to) return -C + .5 * v * (t - tc) * (t - tc) / (to - tc);
    if (t < tl) { const x = (t - to) / (tl - to); return 4 * h * x * (1 - x); }
    const s = t - tl, end = st.st + st.ac + st.rc; return -v * s * Math.exp(-s / .1) * (1 - sstep(clamp((t - lerp(tl, end, .4)) / (.6 * (end - tl)), 0, 1)));
  }
  jkLean(st) { // 앞으로 숙임(+): 굽힐 때 조금 숙이고, 뜨면서 세우고, 찰 때만 살짝 젖힌다
    const [tc, to, tl] = this.jkT(st), t = st.t, Te = strTe(st);
    return .2 * sstep(t / tc) * (1 - sstep((t - tc) / (to - tc) * .8)) - .13 * sstep((t - to) / (Te - to)) * (1 - sstep(clamp((t - Te) / (tl - Te), 0, 1))) + .16 * sstep(clamp((t - Te) / (tl - Te), 0, 1)) * (1 - sstep(clamp((t - tl) / (st.st + st.ac + st.rc - tl), 0, 1)));
  }
  // 발 자리(엉덩이 기준 앞·위, m)를 시각별로 정해 두고 부드럽게 잇는다. 딛고 있을 때(G)는 바닥 자리 그대로다
  jkFoot(st, i, yaw, F, A) {
    const H = this.J[HIP_IDX[i]], [tc, to, tl] = this.jkT(st), S = st.st, Te = strTe(st), rc = strRc(st), kick = i === st.li, t = st.t, fx = Math.sin(yaw), fz = Math.cos(yaw);
    const rel = p => [(p.x - H.x) * fx + (p.z - H.z) * fz, p.y - H.y, (p.x - H.x) * fz - (p.z - H.z) * fx];
    const G = kick ? st.ph === 2 ? st.G : st.G0j || (st.G0j = st.G.clone()) : this.ft[i].p, g = rel(G), sd = i ? -1 : 1;
    const K = kick
      ? [[to, ...g], [.64 * S, -.3, -.66, 0], [.78 * S, -.08, -.46, 0], [.88 * S, .3, -.32, sd * -.02], [S + .9 * st.ac, ...rel(A)], [Te + .02, ...rel(A)], [Te + .3 * rc, .36, -.4, sd * -.02], [Te + .42 * rc, .14, -.6, 0], [Te + .72 * rc, ...g]]
      : [[.3 * S, ...g], [.44 * S, .2, -.58, 0], [.58 * S, .33, -.38, 0], [.76 * S, .16, -.42, 0], [S, -.14, -.46, 0], [Te + .12 * rc, -.12, -.52, 0], [tl, ...g]];
    let o; const n = K.length;
    if (t <= K[0][0]) o = K[0].slice(1); else if (t >= K[n - 1][0]) o = K[n - 1].slice(1);
    else { let k = 0; while (t > K[k + 1][0]) k++; const a = K[k], b = K[k + 1], h = b[0] - a[0], u = (t - a[0]) / h, m = (j, q) => j <= 0 || j >= n - 1 ? 0 : (K[j + 1][q] - K[j - 1][q]) / (K[j + 1][0] - K[j - 1][0]);
      o = [1, 2, 3].map(q => { const u2 = u * u, u3 = u2 * u; return a[q] * (2 * u3 - 3 * u2 + 1) + m(k, q) * h * (u3 - 2 * u2 + u) + b[q] * (3 * u2 - 2 * u3) + m(k + 1, q) * h * (u3 - u2); }); }
    F.set(H.x + fx * o[0] + fz * o[2], H.y + o[1], H.z + fz * o[0] - fx * o[2]); if (F.y < .07) F.y = .07;
  }
  jkLegs(P, st, yaw) {
    const [tc, to, tl] = this.jkT(st), S = st.st, Te = strTe(st), rc = strRc(st), t = st.t;
    for (let i = 0; i < 2; i++) {
      const kick = i === st.li, H = this.J[HIP_IDX[i]], F = P.f[i]; if (!kick) this.jkFoot(st, i, yaw, F, null);
      const t0 = kick ? to : .3 * S, t1 = kick ? Te + .72 * rc : tl, w = sstep(clamp((t - t0) / .07, 0, 1)) * (1 - sstep(clamp((t - t1 + .09) / .09, 0, 1)));
      const fw = fwdV(yaw, _jk1), v = _jk2.subVectors(this.J[FT_IDX[i]], H), a = v.dot(fw), y = v.y, l = Math.hypot(a, y) || 1;
      // 무릎은 늘 다리 앞쪽(엉덩이-발 선에 직각)으로 굽는다: 뒤로 접든 앞으로 뻗든 한 식으로 이어진다. 발의 목표가 아니라 실제 발로 잰다(목표가 앞서가 다시 접을 때 무릎이 옆으로 나갔다 왔다)
      const kp = _jk3.copy(fw).multiplyScalar(-y / l); kp.y = a / l; kp.addScaledVector(leftV(yaw, _jk2), (i ? -1 : 1) * .22);
      P.kp[i].normalize().lerp(kp, w);
      // 발끝: 떠 있을 때는 발목을 늘어뜨리고, 찰 때만 발끝을 당겨 앞꿈치로 민다. 미는 동안(도약)은 뒤꿈치를 든다
      const Jn = this.J, sh = _jk2.subVectors(Jn[FT_IDX[i]], Jn[KN_IDX[i]]).normalize(), sa = sh.dot(fw), sy = sh.y, q = kick ? sstep(clamp((t - .9 * S) / (.12 * S), 0, 1)) * (1 - sstep(clamp((t - Te) / (.25 * rc), 0, 1))) : 0, c = lerp(.55, 1.2, q);
      const td = _jk3.copy(fw).multiplyScalar(sa * .8 - sy * c); td.y = sy * .8 + sa * c;
      P.td[i].normalize().lerp(td.normalize(), w);
      const pu = kick ? sstep(clamp((t - tc) / (to - tc), 0, 1)) * (1 - w) * (t < to + .1 ? 1 : 0) : 0; if (pu > 0) { P.td[i].y -= .9 * pu; F.y += .05 * pu; }
    }
  }
  kickCarry(F, st) {
    if (!st.vs || st.t >= KVR) return;
    F.addScaledVector(st.vs, (KVT * (1 - Math.exp(-st.t / KVT)) + (st.d.path === 'back' || st.d.path === 'knee' || st.d.jump ? 2.6 : st.d.lead || st.tgt === 'leg' ? 1.2 : 1.9) / (st.d.kw || KICK_W)) * (1 - sstep(st.t / KVR))); if (F.y < .07) F.y = .07;
  }
  // ---- 모캡 타격 동작 ----
  // 클립 동작이 끝까지 가지 못하고 끊기면(맞거나 다음 타격으로 이을 때) 마지막 클립 자세를 GHT초에 걸쳐 스탠스(또는 다음 타격)로 푼다.
  //   바로 놓으면 60~90° 돌아 있던 골반의 목표가 한 프레임에 스탠스로 돌아가 팔까지 같이 튀었다
  clipGhost(P, st, live, dt, yaw) {
    let g = this.cg; this.cgW = 0; if (!g || !g.st || g.st === st) g = this.cgO; if (!g || !g.st || g.st === st) return;
    this.cgg = g; if (!live) { g.st = null; return; }
    // 킥을 다 거둔 뒤에는 클립을 멈추지 않고 이어 재생하며 KGT초에 걸쳐 푼다: 바로 스탠스로 보내면 뒤로 젖혔던 상체가 프레임당 6cm로 튕겨 돌아와 딱 멈췄다
    g.t += dt; const f = 1 - sstep(g.t / (g.cl ? KGT : GHT)); if (f <= 0) { g.st = null; return; }
    if (g.cl) { g.x = Math.min(g.x + g.v * dt * (1 - .5 * g.t / KGT), g.cl.f[3] + 14); const y = g.y; clipSample(g.cl.k, g.x, g.mir, g); g.y = y; }
    this.cgW = f; const wb = f * g.wb, qy = qYaw(yaw, _cl1), q = _cl2.copy(P.pq).multiply(P.sp).slerp(_cl3.copy(qy).multiply(g.cq), wb);
    P.pq.slerp(_cl3.copy(qy).multiply(g.pq), wb * g.p); P.sp.copy(P.pq).invert().multiply(q); P.pel.y += f * g.y;
  }
  // 킥 중 머리: 전에는 상체가 옆으로 23°, 뒤로 41° 누워도 머리는 상대를 향해 수평으로 못 박혀 있어 목만 꺾였다.
  //   고개가 상체 기울기의 HTL만큼 같이 기울고, 클립이 있는 킥은 클립의 고개 방향을 HDW만큼 따른다
  kickHead(P, st, cq, hq) {
    const g = this.cgW > 0 && this.cgg.kick ? this.cgg : null, k = st && st.d.limb === 'f' ? st : null; let w = 0, c = null, wc = 0;
    if (k) { w = k.clip ? k.cw : k.ph === 0 ? sstep(clamp(k.t / k.st, 0, 1)) : k.ph === 1 ? 1 : 1 - sstep(clamp(k.r, 0, 1)); if (k.clip) { c = this.cpB; wc = w; } }
    if (g) { const x = this.cgW * g.w; w = Math.max(w, x); if (!c || x > wc) { c = g; wc = x; } }
    if (w <= 0) return;
    const u = _cv1.set(0, 1, 0).applyQuaternion(cq).multiplyScalar(HTL * w); u.y += 1 - HTL * w; hq.premultiply(_cl1.setFromUnitVectors(_cv2.set(0, 1, 0), u.normalize()));
    if (c) hq.slerp(qYaw(this.yaw, _cl2).multiply(c.hq), HDW * wc);
  }
  // 몸통: 골반·가슴 방향과 골반 높이를 클립 자세로 옮긴다. 준비 40%에 걸쳐 들어오고, 회수 35%부터 스탠스로 풀린다.
  //   몸통 스프링이 0.035초쯤 늦게 따라오므로 그만큼 앞선 프레임을 목표로 준다
  // 클립의 bo: 거두는 10~70%에서 상체가 클립을 따르는 비율을 이만큼 더 줄인다. 팁킥은 발이 디딤발 옆까지 돌아왔는데도 상체가 19° 젖혀져 뒤로 넘어질 것 같았다(다른 킥은 13° 아래)
  clipBody(P, st, drop, yaw) {
    const c = clipSample(st.clip.k, clipX(st, st.t + .035), st.cmir, this.cpB || (this.cpB = mkClipPose())), u = st.t / st.st, r = clamp((st.t - strTe(st)) / strRc(st), 0, 1);
    const w0 = sstep(u / (st.clip.in || CLIN)), ro = sstep((r - CLOUT) / (1 - CLOUT)), w = st.cw = w0 * (1 - (st.d.limb === 'f' ? 1 - CWE : 1) * ro), wb = w * CLB * (st.clip.b ?? 1) * st.cn * (1 - (st.clip.bo || 0) * sstep(clamp((r - .1) / .6, 0, 1))), qy = qYaw(yaw, _cl1), q = _cl2.copy(P.pq).multiply(P.sp).slerp(_cl3.copy(qy).multiply(c.cq), wb);
    P.pq.slerp(_cl3.copy(qy).multiply(c.pq), wb * (st.clip.p ?? 1)); P.sp.copy(P.pq).invert().multiply(q);
    // 팔만 늦게 들어오는 클립(ia): 뒷발 팁킥은 뒷손이 0.08초 만에 가드에서 엉덩이 뒤까지 50cm를 갔다
    st.cwa = (st.clip.ia ? sstep(u / st.clip.ia) : w0) * (1 - (st.d.limb === 'f' ? 1 - CWA : 1) * ro);
    const y0 = P.pel.y + drop;
    if (st.d.limb === 'h') P.pel.y += wb * (drop + c.y - (st.cy0 ?? (st.cy0 = clipSample(st.clip.k, st.clip.f[0], st.cmir, mkClipPose()).y)));
    else P.pel.y += wb * (Math.min(c.y, st.clip.air ? 9 : 1.02) + (st.clip.air ? 0 : KUC * Math.min(1, st.kr)) - P.pel.y);
    if (this.cg && this.cg.st && this.cg.st !== st) { const o = this.cgO; this.cgO = this.cg; this.cg = o; } // 아직 풀리는 중인 앞 동작의 자세는 따로 두고 끝까지 푼다: 덮어쓰면 남은 비틀림이 한 프레임에 사라졌다(리드 하이킥 연타 때 어깨가 첫 프레임부터 초당 7rad로 돌았다)
    const g = this.cg || (this.cg = mkClipPose()); g.pq.copy(c.pq); g.cq.copy(c.cq); g.y = P.pel.y - y0; g.w = w; g.p = st.clip.p ?? 1; g.wa = st.cwa * (st.clip.a ?? 1); g.gd = st.clip.g; g.hi = st.d.tgt === 'head'; /* 클립마다 정한 골반·팔 비율은 풀 때도 지킨다: 빠뜨려서 스위치 킥이 끝나는 프레임에 골반이 30% → 100%로 클립을 따라 휙 돌았다 */ g.wb = wb; g.kick = st.d.limb === 'f'; g.li = st.li; g.path = st.d.path; g.kr = st.kq || 0; g.st = st; g.t = 0; g.hq.copy(c.hq);
    for (let i = 0; i < 2; i++) for (const k of ['h', 'ep', 'kp', 'td']) g[k][i].copy(c[k][i]);
    // 차고 거두던 중이었으면 이어질 클립 프레임을 기억한다(clipGhost)
    g.cl = g.kick && st.ph === 2 ? st.clip : null; g.x = clipX(st, st.t + .035); g.v = (st.clip.f[3] - st.clip.f[2]) / strRc(st); g.mir = st.cmir;
  }
  // 치지 않는 팔(펀치) 또는 두 팔(킥): 어깨 기준 손 위치와 팔꿈치 방향을 클립에서 가져와 지금 가슴 방향에 붙인다. 디딤발 발끝·무릎 방향도 따라간다
  //   킥에서 반대 손은 가드라 KGA만큼만 따른다: 클립 배우는 가드를 허리까지 내려, 그대로 따르면 찬 뒤 0.3초쯤 얼굴이 비었다
  clipArms(P, st, cq, che, c, wk, kick, li) {
    const q = _cl1.copy(cq).multiply(_cl2.copy(c.cq).invert());
    // 돌려차기의 차는 쪽 팔은 클립보다 아래로 내린다: 상체가 디딤발 쪽으로 기울면 클립 팔이 같이 들려 팔꿈치가 어깨 높이에서 날개처럼 벌어졌다.
    //   내릴 때는 몸이 도는 만큼(kr) 내리고 한 번 내린 정도는 거둘 때까지 지킨다(kq): 준비가 짧은 로킥에서 한꺼번에 내리면 팔꿈치가 31 → 48mm 튀었다
    const own = c === this.cgg ? null : st, swg = kick && (own ? own.d.path : c.path) === 'kick', kq = own ? st.kq = Math.max(st.kq || 0, Math.min(1, st.kr || 0)) : c.kr, hi = own ? own.d.tgt === 'head' : c.hi;
    // 팔은 옆이 아니라 엉덩이를 지나 아래·뒤로 던진다(docs/motion-refs.md): 전에는 어깨 옆으로 44cm, 아래로 38°만 내려가 옆으로 벌린 팔처럼 보였다. 하이킥은 팔이 이미 뒤로 가 있어 더 밀면 허벅지에 닿는다: 예전 그대로 둔다
    for (let i = 0; i < 2; i++) { if ((!kick && i === li) || (st && st.d.limb === 'h' && i === st.li)) continue; const w = kick && i !== li ? wk * ((own ? own.clip.g : c.gd) ?? KGA) : wk;
      _cv1.copy(c.h[i]).applyQuaternion(q); _cv2.set(i ? -DIM.shX : DIM.shX, DIM.shY, -.02).applyQuaternion(cq).add(che);
      if (kick) { // 킥은 방향과 길이를 따로 섞는다: 손 위치만 섞으면 뒤로 뻗는 팔과 가드 사이 지름길에서 짧아져, 팔꿈치가 어깨 높이로 들린 채 접혀 있었다
        const h = P.h[i].sub(_cv2), l = lerp(h.length(), _cv1.length(), Math.min(1, w * 1.1)), rs = swg && i === li ? w * kq : 0; h.lerp(_cv1, w); h.y -= (hi ? .27 : .45) * rs; if (rs && !hi) { const ox = h.dot(_cv3.set(i ? -1 : 1, 0, 0).applyQuaternion(cq).setY(0)); if (ox > 0) h.addScaledVector(_cv3, -.4 * ox * rs); h.addScaledVector(_cv3.set(0, 0, 1).applyQuaternion(cq).setY(0), -.2 * rs); } const m = h.length(); if (m > .1) h.multiplyScalar(rs ? l / m : Math.max(1, l / m)); h.add(_cv2);
      } else P.h[i].lerp(_cv1.add(_cv2), w);
      P.ep[i].lerp(_cv1.copy(c.ep[i]).applyQuaternion(q), w); if (swg && i === li) P.ep[i].y -= w * kq;
      // 팁킥류를 거둘 때 차는 쪽 팔꿈치: 클립의 팔꿈치 방향(안쪽 위)과 가드(바깥 아래)가 거의 반대라 섞는 도중 팔꿈치가 배를 가로질렀다. 먼저 뒤·아래로 돌려 옆구리를 스쳐 올라오게 한다
      const fr = kick && i === li && (own ? own.d.path : c.path) === 'front' && !(own && own.d.jump) ? own ? own.ph === 2 ? sstep(own.r / .45) : 0 : Math.min(1, w / CWA) : 0;
      if (fr > 0) P.ep[i].normalize().lerp(_cv1.set((i ? -1 : 1) * .5, -.7, -.6).applyQuaternion(cq), fr); }
    if (kick && !(st && c === this.cgg)) { const i = 1 - li, w = wk, yq = qYaw(this.yaw, _cl3);
      if (st && st.clip.air) { _cv1.copy(c.f[i]).applyQuaternion(yq).add(this.J[HIP_IDX[i]]); if (_cv1.y < .07) _cv1.y = .07; P.f[i].lerp(_cv1, w); } // 뛰어 차는 기술은 디딤발도 뜬다
      // 돌려차기의 디딤발은 클립을 따르지 않는다: 클립 배우는 디딤발을 거의 돌리지 않아, 뒤꿈치가 상대 쪽으로 돌아야 할 때 발끝이 상대를 보고 있었다
      const wf = w * (st && st.d.path === 'kick' ? 1 - SFK : st && st.d.path === 'front' && st.d.lead ? TPF : st && st.n === 'rteep' ? 0 : 1); // 뒷발 팁킥: 클립은 골반이 바깥으로 도는데 디딤 발끝은 안쪽으로 42° 돌았다
      P.td[i].normalize().lerp(_cv1.copy(c.td[i]).applyQuaternion(yq), wf); P.kp[i].normalize().lerp(_cv1.copy(c.kp[i]).applyQuaternion(yq), wf);
      // 디딤다리 무릎은 발끝 쪽으로 KTA 넘게 틀어지지 않게 한다: 다리가 거의 펴진 클립에서는 무릎 방향이 부정확해, 뒷발 앞차기는 무릎이 안쪽·발끝이 바깥쪽으로 77° 어긋나 있었다
      const k = P.kp[i], td = P.td[i], hk = Math.hypot(k.x, k.z), ht = Math.hypot(td.x, td.z);
      if (hk > .05 && ht > .05) { const a = Math.atan2(k.z * td.x - k.x * td.z, k.x * td.x + k.z * td.z), m = Math.max(0, Math.abs(a) - KTA) * Math.sign(a) * Math.min(1, w * KTW); if (m) k.applyAxisAngle(UPV, m); } }
  }
  // 치는 손·차는 발: 준비 동안과 회수 때는 클립 궤적을 따르고, 맞을 무렵에는 상대를 겨눈 궤적(strikePose)으로 넘어간다
  clipLimb(P, st) {
    const i = st.li, h = st.d.limb === 'h', c = clipSample(st.clip.k, clipX(st, st.t), st.cmir, this.cpL || (this.cpL = mkClipPose())), u = st.t / st.st, r = clamp((st.t - strTe(st)) / strRc(st), 0, 1);
    const q = st.ph < 2 ? st.qE = sstep((u - CLQ) / (1 - CLQ)) : (st.te != null ? st.qE ?? 1 : 1) * (1 - sstep(r / .35)), w = h ? st.clip.h * st.chs * (st.ph < 2 ? bmp(clamp(u, 0, 1)) : bmp(r)) : sstep(u / (st.clip.in || CLIN)) * (1 - q) * (1 - sstep((r - CLOUT) / (1 - CLOUT))) * CLL * (st.clip.l ?? 1) * st.cn * (st.clip.near ? sstep((Math.hypot(this.opp.pos.x - this.pos.x, this.opp.pos.z - this.pos.z) - st.clip.near) / .3) : 1), yq = qYaw(this.yaw, _cl1); if (w <= 0) return;
    if (h) { P.h[i].lerp(_cv1.copy(c.h[i]).applyQuaternion(yq).add(this.J[SH_IDX[i]]), w); P.ep[i].lerp(_cv1.copy(c.ep[i]).applyQuaternion(yq), w); return; }
    const N = _cv1.copy(c.f[i]).applyQuaternion(yq).add(this.J[HIP_IDX[i]]); if (N.y < .07) N.y = .07;
    P.f[i].lerp(N, w);
    P.kp[i].normalize().lerp(_cv1.copy(c.kp[i]).applyQuaternion(yq), w * (st.clip.kw ?? 1));
    // 무릎 방향을 클립에서 덜 가져오면(kw) 발끝의 수평 방향도 그만큼 덜 가져온다: 앞발 팁킥은 무릎이 정면인데 발끝만 63° 돌아가 발목이 옆으로 59° 꺾였다
    const T = P.td[i].normalize(), C = _cv1.copy(c.td[i]).applyQuaternion(yq), kw = st.clip.kw ?? 1; if (kw < 1) C.applyAxisAngle(UPV, Math.atan2(T.x * C.z - T.z * C.x, T.x * C.x + T.z * C.z) * (1 - kw)); T.lerp(C, w);
  }
  // 무게중심(골반과 상체 질량)을 발이 딛고 있는 범위 안으로 옮긴다. 킥을 찰 때는 디딤발 위로, 걸음 중에는 딛고 있는 발 쪽으로
  balance(P, cq, st) {
    const up = _fb.set(0, DIM.spine * .45, 0).applyQuaternion(cq); if (st && st.d.path === 'back') up.x = up.z = 0; // 백 스핀 킥은 상체와 뻗은 다리가 서로 균형을 잡는다: 숙인 만큼 골반을 상대 쪽으로 당기지 않는다
    const cx = P.pel.x + up.x, cz = P.pel.z + up.z;
    // 뒷발 헤드킥: 상체를 크게 젖히는데 위 계산은 척추의 45%까지만 봐서, 한 발로 선 내내 무게중심이 디딤발보다 19~34cm 뒤에 있었다(실제라면 넘어질 자세).
    //   이 기술만 상체를 더 크게 치고(0.8) 더 일찍 더 많이(80%) 옮긴다. 더 옮기는 몫(bxs)은 따로 두고 0.13초에 걸쳐 넣고 뺀다: 바로 넣고 빼면 킥이 끝나거나 다음 기술로 넘어갈 때 튀었다.
    //   0.8~1.1m로 붙어 있으면 그만큼 줄인다(골반이 상대에게 붙어 발이 몸통을 지나갔다)
    const X = this.bxs || (this.bxs = { x: 0, z: 0 }); { let wx = 0, wz = 0;
      // 미들킥도 70%만 같은 식으로 옮기고(맞는 순간 디딤발 뒤 13~18cm → 7~10cm), 붙었을 때 줄이기를 0.95m부터 시작한다
      const mid = st && st.d === STR.rbody, bw = mid ? .7 : st && st.d.tgt === 'head' && st.d.path === 'kick' && !st.d.lead ? 1 : 0;
      if (bw) { const S = this.ft[1 - st.li], o = this.opp.pos, k = clamp((Math.hypot(o.x - this.pos.x, o.z - this.pos.z) - (mid ? .95 : .8)) / .3, 0, 1), g = bw * k * (S.t < 1 ? sstep(S.t) : 1);
        const b0 = .75 * clamp(st.e * 1.5, 0, 1) * g, b1 = .8 * clamp(st.e * 3, 0, 1) * g, u = .8 / .45; wx = (S.p.x - P.pel.x - up.x * u) * b1 - (S.p.x - cx) * b0; wz = (S.p.z - P.pel.z - up.z * u) * b1 - (S.p.z - cz) * b0; }
      const q = 1 - Math.exp(-(this.dt || 1 / 60) / .13); X.x += (wx - X.x) * q; X.z += (wz - X.z) * q; P.pel.x += X.x; P.pel.z += X.z; }
    // 앞발 팁킥: 뻗은 다리 무게만큼 무게중심이 디딤발 앞 16cm까지 나가 있었다. 골반을 5cm 뒤에 남긴다(더 남기면 1.3m에서 닿지 않는다)
    if (st && st.d === STR.teep) { const q = .05 * sstep(clamp(st.e * 1.4, 0, 1)); P.pel.x -= Math.sin(this.yaw) * q; P.pel.z -= Math.cos(this.yaw) * q; }
    const kick = st && st.d.limb === 'f' ? st.li : -1, A = this.ft[0], B = this.ft[1];
    let tx, tz, beta;
    // 걷는 빠르기 v(0.2초쯤 걸려 줄어든다)와 가던 방향축(a b c = xx xz zz, 앞뒤를 가리지 않고 서서히 돈다. 한 번에 바꾸면 천천히 방향을 틀 때 골반이 2cm 튀었다): 스틱을 반대로 꺾으면 속도가 0을 지나는 한 프레임만 '멈췄다'고 보고 아래의 체중 옮기기가 통째로 되살아나, 골반이 6cm 튀었다 되돌아왔다(가속이 평소의 네 배)
    const W = this.wsU || (this.wsU = { a: 0, b: 0, c: 0, v: 0 }), sv = Math.hypot(this.vel.x, this.vel.z); W.v = Math.max(sv, W.v * Math.exp(-5 * (this.dt || 1 / 60))); if (sv > .01) { const q = kexp(12 * clamp(sv / .6, 0, 1), this.dt || 1 / 60), x = this.vel.x / sv, z = this.vel.z / sv; W.a += (x * x - W.a) * q; W.b += (x * z - W.b) * q; W.c += (z * z - W.c) * q; }
    // 킥 중 디딤발이 아직 걸음 중이면(걸어가다 바로 찰 때, 카프킥 미끄러져 들어가기·뒷발 킥 스텝) 내려앉는 순간에야 체중 이동(0.75)이 한꺼번에 들어가
    //   골반이 디딤발 쪽으로 프레임당 0.1m(6m/s) 튀었다(옆걸음 중 카프킥 발끝 0.22). 걸음 진행만큼 지금 디딤발 자리로 서서히 옮긴다
    if (kick >= 0) { const S = kick === 0 ? B : A; tx = S.p.x; tz = S.p.z; beta = .75 * clamp(st.e * 1.5, 0, 1) * (S.t < 1 ? sstep(S.t) : 1); P.pel.x += (tx - cx) * beta; P.pel.z += (tz - cz) * beta; return; }
    // 두 발로 딛고 있을 때는 기본 자세가 이미 두 발 사이에 무게중심이 오게 짜여 있어 손대지 않는다.
    // 걸음 중이면 발을 든 정도(sin)만큼만 디딤발(다른 발)로 체중을 옮겨, 발을 들고 내리는 순간 골반이 튀지 않게 한다. 두 발이 잠깐 겹쳐 떠도 이어지게 발마다 따로 더한다
    // 움직이는 방향으로는 옮기지 않는다(초속 0.6m부터 전부 뺀다): 뒤에 남은 디딤발로 당겼다 놓아, 고르게 걷는데도 골반 속도가 40~70%씩 출렁였다
    // 가는 방향의 수직으로도 빠른 스텝에서는 25%만 옮긴다(BWS): 걸음이 1초에 5~6번이면 몸이 걸음마다 디딤발 위로 갈 시간이 없는데, 옆으로 돌 때 상체 전체가 상대 쪽으로 12~16cm씩, 앞뒤로 갈 때 좌우로 8cm씩 흔들렸다
    let mx = 0, mz = 0;
    for (let i = 0; i < 2; i++) { const sw = this.ft[i], F = this.ft[1 - i]; if (sw.t >= 1) continue; const w = .3 * Math.sin(Math.PI * clamp(sw.t, 0, 1)) * clamp(Math.hypot(sw.b.x - sw.a.x, sw.b.z - sw.a.z) / .3, .15, 1); /* 몇 cm짜리 자리 고치기에서는 체중을 거의 옮기지 않는다 */ mx += (F.p.x - cx) * w; mz += (F.p.z - cz) * w; }
    if (!mx && !mz) return;
    if (W.v > .01) { const a = clamp(W.v / .6, 0, 1), ex = (W.a * mx + W.b * mz) * a, ez = (W.b * mx + W.c * mz) * a; mx -= ex; mz -= ez; const q = 1 - BWS * clamp((W.v - .6) / .8, 0, 1); mx *= q; mz *= q; }
    P.pel.x += mx; P.pel.z += mz;
  }
  // 서 있을 때의 고개: 턱을 당기고(HST), 몸이 흔들리는 몫의 35%를 따라가고(HSG), 머리가 오르내리는 만큼 반대로 끄덕여 시선을 맞추고(HSV), 아주 조금 천천히 흔든다(HSN).
  //   전에는 고개가 상대 쪽으로 완전히 고정돼, 몸통이 4~12° 흔들려도 머리는 0.3°도 움직이지 않아 마네킹 같았다. 몸 기준(p·r·y)은 0.5초 평균이다
  headSoft(P, st, cq, hq, dt) {
    const h = this.hsm || (this.hsm = { p: null, r: 0, y: 0, a: 0, b: 0, w: 0 }), on = this.state === 'stand' && !(st && (st.d.limb === 'f' || st.d.s360)) && this.rockT <= 0;
    const u = _fb.set(0, 1, 0).applyQuaternion(cq), c = Math.cos(this.yaw), s = Math.sin(this.yaw), pt = Math.atan2(u.x * s + u.z * c, u.y), rl = Math.atan2(u.x * c - u.z * s, u.y), y = P.pel.y;
    if (h.p == null || dt > .1) { h.p = pt; h.r = rl; h.y = y; }
    const k = 1 - Math.exp(-dt / .5); h.p += (pt - h.p) * k; h.r += (rl - h.r) * k; h.y += (y - h.y) * k;
    h.w += ((on ? 1 : 0) - h.w) * (1 - Math.exp(-dt / .12));
    const t = this.g.time + this.idx * 2.3, a = HST * (1 - sstep(this.gkb)) + HSV * (y - h.y) + HSG * clamp(pt - h.p, -.3, .3) + HSN * (Math.sin(t * 2.1) + .6 * Math.sin(t * 3.7 + 1)), b = -HSG * clamp(rl - h.r, -.3, .3) + HSN * (Math.sin(t * 1.7 + 2) + .6 * Math.sin(t * 2.9));
    const q = 1 - Math.exp(-dt / .05); h.a += (a * h.w - h.a) * q; h.b += (b * h.w - h.b) * q;
    hq.multiply(qEul(h.a, 0, h.b, _fq4));
  }
  strikePose(P, duck) {
    const st = this.strike, d = st.d, i = st.li, yaw = this.yaw, px = this.pos.x, pz = this.pos.z;
    if (d.limb === 'h') {
      const G = _f3.copy(P.h[i]);
      // 연타에서 다음 펀치가 시작될 때 손은 앞 펀치를 거두는 중이라 가드 자리에 없다. 펀치 중엔 손에 스프링이 없어(wl=∞)
      // 가드 자리에서 궤적을 시작하면 첫 프레임에 손이 순간이동한다(초속 15m). 시작 순간의 실제 손 위치와 가드의 차이를 기억해
      // 출발점에 더하고, 진행도 e가 0.6이 될 때까지 0으로 줄인다
      // 몸째 도는 기술에서는 이 차이도 몸과 같이 돌린다: 월드 방향으로 두면 몸이 90° 도는 사이 앞쪽 차이가 옆쪽 차이가 되어 손이 몸 안쪽으로 밀리고,
      //   뒷손 훅·오버핸드 뒤에 바로 돌면 팔꿈치가 0.14m 튀었다
      if (st.h0 && d.s360) { const q = yaw - st.hy; for (const v of [st.h0, st.hv, st.pg]) if (v) v.applyAxisAngle(UPV, q); } st.hy = yaw;
      if (!st.h0) { st.h0 = this.J[HA_IDX[i]].clone().sub(G); // 실제 손 위치에서 출발(잡으러 뻗은 팔은 포즈 목표가 팔 길이 밖이라 손이 0.37m 튀었다)
        // 이번 프레임에 몸이 옮겨 간 만큼(가슴이 지난 프레임에 움직인 거리, 6cm까지) 출발점도 옮긴다: 지난 프레임의 손 자리에서 출발하면
        //   걸어가며 칠 때 손만 한 프레임 멈췄다가 다음 프레임에 따라잡아 튀었다(잽 둘째 프레임 65 → 45mm)
        st.h0.add(_f2.subVectors(this.J[J.CHE], this.Jp[J.CHE]).clampLength(0, .06));
        st.pg = G.clone().sub(_f2.set(px, 0, pz));
        // 킥이 끊긴 직후처럼 손이 가드에서 멀리(0.3m 넘게) 휘둘려 있으면 그 거리를 준비 시간 안에 다 건너와야 해 팔꿈치가 0.44 튀었다: 먼 만큼 준비를 늘린다(최대 1.5배)
        if (st.ph === 0 && !d.s360) st.st *= 1 + clamp((st.h0.length() - .3) / .4, 0, .5);
        // 시작하는 순간 손이 움직이던 속도(몸 기준, 초속 5m까지)도 이어받아 0.035초에 걸쳐 잦아들게 한다: 페인트로 끊긴 잽에서 바로 훅·크로스를 내면 앞으로 나가던 손이 한 프레임에 멈췄다(0.18~0.25)
        st.hv = this.J[HA_IDX[i]].clone().sub(this.Jp[HA_IDX[i]]).sub(this.J[J.CHE]).add(this.Jp[J.CHE]).multiplyScalar(60); if (st.hv.length() > 5) st.hv.setLength(5);
        { const c = st.hv.dot(_f2.subVectors(st.aim, this.J[HA_IDX[i]]).normalize()) / 2; st.hv.multiplyScalar(clamp(c, 0, 1)); } } // 거두던 손(목표 반대쪽)은 그대로 바꿔 나간다: 이어받으면 잽 → 잽이 0.12 → 0.20으로 커졌다
      // 펀치가 시작되며 가드 목표 자체가 한 프레임에 크게 바뀌면(커버를 풀 때 등) 손이 그만큼 튀었다(잽 시작 0.15m).
      // 몸 기준 가드 목표가 한 프레임에 2cm보다 크게 움직이면 넘친 몫을 오프셋에서 빼 상쇄한다(몸이 돌며 생기는 보통 움직임은 그대로 따른다)
      { const dg = _f2.set(px, 0, pz).sub(G).add(st.pg).negate(), L = dg.length(); const m = .02 * (this.k60 || 1) * clamp(st.t / .1, 0, 1); /* 치기 시작하며 몸이 비틀리는 몫은 0.1초에 걸쳐 서서히 넣는다 */ if (L > m) st.h0.addScaledVector(dg, -(1 - m / L)); st.pg.copy(G).sub(_f2.set(px, 0, pz)); }
      if (st.ph < 2) G.addScaledVector(st.h0, 1 - sstep(Math.min(1, st.e / .6))).addScaledVector(st.hv, .035 * (1 - Math.exp(-(st.t + (this.dt || 1 / 60)) / .035)) * (1 - sstep(Math.min(1, st.e / .6)))); /* 첫 프레임(st.t 0)부터 한 프레임 몫을 넣는다: 빼먹으면 킥을 거두며 올라오던 손이 한 프레임 멈췄다가 따라잡아 니킥 → 크로스 팔꿈치가 0.1 튀었다 */
      st.dir.subVectors(st.aim, G).normalize();
      const A = _f4.copy(st.aim).addScaledVector(st.dir, d.over || .08);
      // 상대가 멀면 목표가 팔 닿는 거리(0.62m) 밖 몇 m라, 손이 초속 9m로 뻗다가 팔 길이에서 한 프레임에 멈췄다(잽 팔꿈치 0.15 튐).
      // 어깨에서 목표까지를 R0(0.95m, 닿는 거리의 펀치는 그대로)부터 부드럽게 줄여 R1(1.15m)을 넘지 않게 한다
      // 훅·어퍼는 뺀다: 몸통과 함께 크게 도는 어깨를 매 프레임 기준으로 삼으면 목표도 같이 흔들려 잽 → 훅 연타 팔꿈치가 0.058 → 0.127로 커졌다
      // 거둘 때(ph2)는 뻗기 끝의 목표에 고정한다: 거두며 돌아가는 어깨를 따라 목표가 움직여 회수 경로가 바뀌고, 이어 치는 훅 팔꿈치가 0.058 → 0.095로 커졌다
      if (d.path !== 'hook' && d.path !== 'upp') {
        if (st.ph === 2 && st.Ac) A.copy(st.Ac);
        else { const sh = this.J[SH_IDX[i]], v = _fc2.subVectors(A, sh), L = v.length(), R0 = .95, R1 = 1.15;
          if (L > R0) A.copy(sh).addScaledVector(v, (R0 + (R1 - R0) * Math.tanh((L - R0) / (R1 - R0))) / L);
          (st.Ac || (st.Ac = new V3())).copy(A); }
      }
      if (st.ph < 2) {
        let C;
        if (d.path === 'hook') C = fl(px, pz, yaw, st.s * (d.lead ? .65 : .75), (st.tgt === 'body' ? 1.36 : 1.5) - duck * .2, d.lead ? .45 : .35, _fc); // 바깥으로 돌아 들어간다(.5면 앞으로 찌르다 끝에 가서야 옆으로 돌았다. 머리 훅은 주먹이 턱 높이에서 바로 돌아 나간다: 1.36이면 내려갔다 올라왔다)
        else if (d.path === 'upp') C = fl(px, pz, yaw, st.s * .1, 1 - duck * .2, .3, _fc); // 주먹이 가슴 아래(1.2m)까지 내려갔다가 올라온다. 실제 기록은 0.87m까지 내려간다
        else if (d.ovh) { C = _fc.lerpVectors(G, A, .45); C.y += .32; C.addScaledVector(leftV(yaw, _fc2), st.s * .22); } // 오버핸드: 어깨 위·바깥으로 크게 돌려 내려찍는다
        else C = _fc.lerpVectors(G, A, .5);
        bez(G, C, A, st.e, P.h[i]);
      } else {
        // 멀리서 헛친 훅·어퍼는 목표가 팔 길이 밖에 있어, 거두기 시작해도 손 목표가 팔이 닿는 데로 돌아올 때까지 0.2초쯤 팔을 뻗은 채 떠 있었다.
        // 거두는 동안 목표를 팔이 닿는 거리(Lc) 안으로 서서히 당긴다(진행도가 절반 줄 때까지). 더 빨리 당기면 앞손 훅 연타의 팔꿈치가 자주 튄다
        const u = d.path === 'upp', hk = d.path === 'hook'; let B = A;
        if ((hk || u) && !d.s360) { const sh = this.J[SH_IDX[i]], v = _fcA.subVectors(A, sh), L = v.length(), AL = DIM.up + DIM.fo, R0 = AL * (hk ? .66 : d.lead ? .75 : .78), R1 = AL * (hk ? .8 : d.lead ? .92 : .95), Lc = R0 + (R1 - R0) * 2.2;
          if (L > Lc) B = v.multiplyScalar(lerp(1, Lc / L, sstep(clamp((1 - st.e) / .5, 0, 1)))).add(sh); }
        P.h[i].lerpVectors(G, B, st.e); }
      // 스피닝 백 피스트: 손을 가슴 앞에 감아 둔 채 돌다가, 어깨 둘레로 안쪽 → 바깥으로 휘둘러 친다. 어깨 기준 방향각과 거리로 몸과 같이 도는 궤적을 만든다.
      //   전에는 몸이 도는 동안에도 상대 쪽으로 곧게 가는 훅 궤적을 써서 손이 어깨 관절 8cm 안쪽(몸속)을 지나가고 팔꿈치가 한 프레임에 0.2~0.4m 뒤집혔다
      // 손은 일찍부터 천천히 바깥으로 풀리고(15%부터), 팔은 늦게 뻗는다(w^1.5): 늦게 한꺼번에 풀면 몸 회전과 겹쳐 손이 0.09~0.14m 튀었다
      if (d.s360) { const sh = this.J[SH_IDX[i]], fw = fwdV(yaw, _fc2), lf = leftV(yaw, _fc3), ax = A.x - sh.x, az = A.z - sh.z, w = st.ph < 2 ? sstep(clamp((T1s(st) - .15) / .85, 0, 1)) : 1, w0 = st.ph < 2 ? sstep(clamp(T1s(st) / .5, 0, 1)) : st.e;
        let th = Math.atan2(st.s * (ax * lf.x + az * lf.z), ax * fw.x + az * fw.z); if ((st.ya || 0) < PI) th = PI; else if (th < -PI / 2) th += TAU; // 정면 0, 바깥 +90°. 반 바퀴 돌 때까지 상대는 안쪽·뒤에 있으므로 바깥 끝에서 기다린다
        // 상대가 옆·뒤 경계에 있으면 목표 각이 한 프레임에 0.6 ↔ 1.3으로 바뀌어 손이 0.33m 튀었다: 초당 4rad까지만 옮긴다
        { const g = clamp(th, .6, 1.3), dq = 4 * Math.max(0, st.t - (st.thT ?? st.t)); st.thT = st.t; st.thS = st.thS == null ? g : st.thS + clamp(g - st.thS, -dq, dq); }
        const a = lerp(.4, st.thS, w), q = lerp(.26, .6, w ** 2.5), y = lerp(.02, clamp(A.y - sh.y, -.1, .3), w);
        _fc4.copy(sh).addScaledVector(fw, Math.cos(a) * q).addScaledVector(lf, st.s * Math.sin(a) * q); _fc4.y += y; P.h[i].lerpVectors(G, _fc4, w0); }
      // 훅·어퍼는 팔을 굽힌 채 친다: 상대가 조금 멀면 손이 팔 길이 끝까지 뻗으며, 굽어 있던 팔꿈치가 어깨-손 직선 위로
      // 한 프레임에 0.18m 솟았다(리드 어퍼 0.14). 어깨-손 거리를 팔 길이의 60~78%부터 부드럽게 줄여 끝까지 펴지지 않게 한다(닿는 거리는 거의 그대로)
      // 훅은 팔꿈치를 90~105도로 굽힌 채 옆에서 돌아 들어가야 한다(다 펴면 크로스처럼 보였다): 어깨-손 거리를 팔 길이의 66~80%로 묶는다
      if (d.path === 'upp' || d.path === 'hook') { const sh = this.J[SH_IDX[i]], v = _fc2.subVectors(P.h[i], sh), L = v.length(), AL = DIM.up + DIM.fo, hk = d.path === 'hook', R0 = AL * (d.s360 ? .82 : hk ? .66 : d.lead ? .6 : .78), R1 = AL * (d.s360 ? .98 : hk ? .8 : d.lead ? .92 : .95); // 백 피스트는 스피닝 엘보와 같은 몸 쓰기에 팔을 편 기술이라 훅처럼 묶지 않는다(맞을 때 팔꿈치 74~86° → 39~53°). 앞손 어퍼는 60%부터 줄인다: 75%면 콤보에서 초속 9~11m로 뻗다가 한 프레임에 멈췄다(0.12~0.14m)
        if (L > R0) P.h[i].copy(sh).addScaledVector(v, (R0 + (R1 - R0) * Math.tanh((L - R0) / (R1 - R0))) / L); }
      // 잽·크로스도 목표가 팔 길이 밖이면 손이 초속 10m로 뻗다가 팔 길이에서 한 프레임에 멈췄다(팁킥 뒤 바로 낸 잽은 어깨가 뒤에 남아 팔꿈치 0.12 튐).
      // 어깨-손 거리를 팔 길이의 65%부터 부드럽게 줄여 끝에서 미리 감속한다(먼 목표는 그대로 팔 끝까지 뻗는다. 맞는 거리는 1cm 안팎, 가장 먼 거리 판정이 1프레임 늦다)
      else { const sh = this.J[SH_IDX[i]], v = _fc2.subVectors(P.h[i], sh), L = v.length(), AL = DIM.up + DIM.fo, R0 = AL * .65, R1 = AL;
        if (L > R0) P.h[i].copy(sh).addScaledVector(v, (R0 + (R1 - R0) * Math.tanh((L - R0) / (R1 - R0))) / L); }
      // 몸 전체 펀치: 목표가 팔 길이보다 멀어도 팔이 처음부터 다 펴지지 않게, 어깨-손 거리를 진행도(e)만큼만 허용한다.
      // 그래야 골반·어깨가 먼저 돌고 팔은 마지막에 뻗는다
      // 시작할 때 팔이 이미 뻗어 있었으면(잡으러 뻗은 팔 등) 그 길이에서 서서히 줄인다: 0.24m로 바로 묶으면 손이 한 프레임에 0.37m 끌려왔다
      // 그 길이를 끝까지(0.24m 쪽으로) 줄이면 커지는 허용 길이와 0.33m에서 만나 손이 0.12m 뒤로 끌려왔다가 다시 나갔다: 처음 길이를 지킨다
      if (d.chain) { const sh = this.J[SH_IDX[i]], v = _fc2.subVectors(P.h[i], sh), L = v.length();
        if (st.L0 == null) st.L0 = this.J[HA_IDX[i]].distanceTo(sh);
        // 처음 길이를 20% 줄였다가 갑자기 늘리면, 크로스를 내기 직전 손이 어깨 쪽(아래)으로 끌려갔다가 한 프레임에 초속 2 → 6m로 튀어 나갔다: 줄이지 않고, 늘어나기 시작하는 모서리를 CSK만큼 둥글린다
        const La = .24 + .38 * st.e, Lm = Math.max(La, st.L0) + (st.ph < 2 ? CSK * Math.log(1 + Math.exp(-Math.abs(La - st.L0) / CSK)) * (1 - st.e) * Math.min(1, st.e / .1) : 0); if (L > Lm) P.h[i].copy(sh).addScaledVector(v, Lm / L); }
      // 동작이 끊긴 직후에 치면 어깨는 프레임당 8cm씩 앞으로 도는데 손은 턱 옆에 남아, 손이 어깨 위·뒤로 넘어가며 팔꿈치가 한 프레임에 45cm 뒤집혔다(슈퍼맨 펀치):
      //   치기 시작하는 손을 어깨보다 0.12m 앞에 둔다(그보다 앞에 있으면 거의 그대로다)
      if (st.ph === 0) { const sh = this.J[SH_IDX[i]], fx = Math.sin(yaw), fz = Math.cos(yaw), q = (.12 - (P.h[i].x - sh.x) * fx - (P.h[i].z - sh.z) * fz) / .025, w = q > 20 ? .025 * q : .025 * Math.log(1 + Math.exp(q)); P.h[i].x += fx * w; P.h[i].z += fz * w; }
      // 접촉: 글러브가 상대 얼굴·몸통 속으로 파고들지 않게 한다(전에는 잽·크로스가 머리 속 16cm까지 들어갔다). 판정 거리(머리 .185, 몸통 .225)보다
      // 안쪽까지는 눌려 들어가므로 적중은 그대로 잡힌다. 타격 시작·끝(e가 0 근처)에는 서서히 건다(붙어 있을 때 첫 프레임에 손이 튀었다)
      const o = this.opp;
      const odn = !o || o.state === 'down' || o.state === 'ko';
      if (!odn || (st.cD && st.cD.lengthSq() > 1e-6)) { // 상대가 쓰러진 뒤에도 밀려 있던 양은 서서히 푼다
        // 눌려 있던 손은 상대 머리가 빠져도 한 프레임에 풀리지 않는다(빠지는 순간 막혀 있던 손이 18cm 튀어 나갔다): 밀어낸 양이 줄 때는 프레임마다 25%씩만 줄인다
        const h0 = _fcH.copy(P.h[i]); if (!odn) softContact(P.h[i], this.J[SH_IDX[i]], o.J, sstep(Math.min(1, st.e / .4)));
        const D = P.h[i].sub(h0), cD = st.cD || (st.cD = new V3());
        const k6 = (this.k60 || 1); if (cD.lengthSq() > D.lengthSq()) D.lerp(cD, .75 ** k6);
        // 거두는 중(ph2)에는 미는 양이 커지거나 방향이 바뀌는 것도 프레임당 3cm로 묶는다: 뻗은 손이 상대 머리 옆에 걸친 채 상대가 움직이면
        // 미는 방향이 한 프레임에 바뀌어 손이 0.09m, 팔꿈치가 0.17m 튀었다(거둘 때는 손이 상대에서 멀어지므로 조금 파고들어도 보이지 않는다)
        // 맞히기 전에도 묶는다(PGC): 숙이거나 들어오는 상대 머리에 스치면 막는 양이 한 프레임에 9cm 늘어 글러브가 위로 11cm 튀었다
        // 맞힌 뒤(st.hit)에도 묶는다(프레임당 5cm): 상대 머리가 밀려나며 미는 방향이 한 프레임에 반대로 바뀌어 주먹이 옆으로 12cm 튀었다(최대 0.27)
        //   백 피스트는 주먹이 머리를 스치듯 지나 미는 방향이 금방 바뀌어, 맞힌 뒤 5cm로 두면 손이 최대 89mm 튀었다(2.5cm면 64~78mm, 머리에 1cm쯤 더 눌린다)
        { const dd = _fc2.subVectors(D, cD), l = dd.length(); let q = st.ph === 2 ? .03 : st.hit ? d.s360 ? .025 : .05 : PGC; if (l > (q *= k6)) D.copy(cD).addScaledVector(dd, q / l); }
        cD.copy(D); P.h[i].add(h0);
        // 가드한 상대: 주먹은 글러브에서 멈춘다. 상대가 가드를 내리거나 글러브가 비켜도 한 프레임에 3~5cm보다 크게 바뀌지 않는다(묶지 않으면 손이 12~15cm 튀었다)
        if (!d.s360) { const gk = !odn && o.state === 'stand' && Math.abs(wrapA(Math.atan2(px - o.pos.x, pz - o.pos.z) - o.yaw)) < 1.1 ? sstep(o.gk || 0) : 0, g0 = _fcH.copy(P.h[i]), stp = d.path !== 'hook' && d.path !== 'upp';
          st.gt = guardStop(P.h[i], this.J[SH_IDX[i]], o.J, gk * sstep(Math.min(1, st.e / .4)), stp, this.J[EL_IDX[i]], this.J[HA_IDX[i]], this.g.cfg.kb) && gk > .5;
          const D = P.h[i].sub(g0), gD = st.gD || (st.gD = new V3()), dd = _fc2.subVectors(D, gD), l = dd.length(); { const q = (!this.g.cfg.kb ? .028 : st.ph === 2 ? .03 : stp ? .05 : .04) * k6; if (l > q) D.copy(gD).addScaledVector(dd, q / l); } gD.copy(D); P.h[i].add(g0); }
      }
      // 거두는 동안에는 팔이 다시 펴지지 않는다: 막힌 잽은 글러브에 눌려 어깨-손이 27cm까지 접혔는데, 몸은 뒤로 빠지고 주먹만 상대 글러브에 남아 43cm까지 다시 펴졌다가 돌아왔다
      //   팔은 거두는 진행률(r)만큼은 접힌다: 몸이 먼저 빠지고 주먹은 상대 쪽에 남아, 서너 프레임 다 편 채 멈췄다가 한 번에 초속 7m로 당겨져 손이 최대 156mm 튀었다
      if (!d.s360) { const sh = this.J[SH_IDX[i]], v = _fc2.subVectors(P.h[i], sh), L = v.length(); if (st.ph === 2 && st.Lp != null) { if (st.Lrc == null) st.Lrc = Math.min(st.Lp, .6); const m = Math.min(st.Lp + .01 * (this.k60 || 1) * (1 - sstep(clamp(st.r / .1, 0, 1))), .25 + (st.Lrc - .24) * (1 - sstep(clamp(st.r, 0, 1)))); if (L > m) P.h[i].copy(sh).addScaledVector(v, m / L); st.Lp = Math.min(L, m); } else st.Lp = L; }
      _epg.copy(P.ep[i]); // 가드 때 팔꿈치 방향
      if (d.s360) { const w = st.ph < 2 ? sstep(clamp((st.e - .3) / .5, 0, 1)) : sstep(st.e); flDir(yaw, st.s * lerp(.6, .25, w), lerp(-1, -.5, w), lerp(-.2, -1, w), P.ep[i]); } // 팔꿈치가 먼저 돌고 손이 뒤따라 휘둘러진다
      else if (d.path === 'hook') flDir(yaw, st.s, .35, -.2, P.ep[i]);
      else if (d.path === 'upp') flDir(yaw, st.s * .4, -1, -.3, P.ep[i]);
      else if (d.ovh) flDir(yaw, st.s, .45, -.15, P.ep[i]); // 오버핸드는 팔꿈치가 바깥·위로 들린다
      else flDir(yaw, st.s * .5, -1, -.1, P.ep[i]);
      // 팔꿈치 방향(폴)도 펀치 중엔 스프링이 없어 한 프레임에 바뀐다(훅 시작 때 팔꿈치가 초속 11m로 튐). 시작 때 방향에서 e 0.4까지 넘어간다
      // 몸째 도는 기술은 출발 방향도 몸과 같이 돌린다: 월드에 고정해 두면 몸이 100° 도는 사이 섞는 중간에 팔꿈치 방향이 뒤집혔다
      if (!st.ep0) { st.ep0 = this.pose.ep[i].clone(); st.epy = yaw; } else if (d.s360) { st.ep0.applyAxisAngle(UPV, yaw - st.epy); st.epy = yaw; }
      if (st.ph < 2) P.ep[i].lerpVectors(st.ep0, _fc2.copy(P.ep[i]), sstep(Math.min(1, st.e / (d.path === 'hook' ? .8 : .4)))); // 훅은 더 천천히: .4면 치기 시작할 때 팔꿈치가 튀었다
      // 훅·오버핸드를 거둘 때 팔꿈치도 손과 같이 내린다: 끝까지 바깥·위를 보게 두면 손은 가드에 왔는데 팔꿈치만 어깨 위 13~18cm에 떠 있었다
      else if (d.path === 'hook' || d.ovh) P.ep[i].normalize().lerp(_epg.normalize(), sstep(clamp((st.r - .1) / .9, 0, 1)));
    } else if (d.path === 'obl' || d.path === 'knee') {
      const s = st.s, Jn = this.J, fw = fwdV(yaw, _f5), ka = Math.min(1, st.kr), kc = Math.min(1, st.kc * 1.5), kpb = _kpb.copy(P.kp[i]).normalize();
      if (d.path === 'obl') {
        // 오블리크 킥: 무릎을 들어 발을 상대 무릎 위 앞에 띄운 뒤(P2) 아래·앞으로 밟아 내린다(목표보다 4cm 아래까지 찍고 지나간다).
        // 고관절을 바깥으로 돌려 무릎과 발끝이 함께 바깥을 향하고, 뒤꿈치·발바닥이 상대 무릎에 닿는다
        const A = _f4.copy(st.aim).addScaledVector(fw, .05); A.y = Math.max(.12, A.y - .04);
        // 상대가 멀면 목표(상대 무릎)가 다리 닿는 거리 밖이라 발이 끝에서 덜컥 멈췄다(1.4~2.6m에서 발·무릎 0.12~0.15): 엉덩이에서 0.95m부터 1.1m까지 부드럽게 당긴다(다리 길이 0.91m 바로 바깥. 0.85~1.0m로 더 당기면 발은 좋아졌지만 다리가 덜 펴져 무릎이 0.17 튀었다)
        { const H = Jn[HIP_IDX[i]], v = _f3.subVectors(A, H), L = v.length(), R0 = .95, R1 = 1.1;
          if (L > R0) A.copy(H).addScaledVector(v, (R0 + (R1 - R0) * Math.tanh((L - R0) / (R1 - R0))) / L); }
        // 접는 자리가 엉덩이 바로 앞(0.1m)이면 다리가 다 접혀 무릎이 1.3m까지 솟았다: 0.3m 앞에서 접고 무릎은 거의 앞을 보게 한다
        const P1 = fl(px, pz, yaw, s * .14, d.ch, .3, _fc), P2 = _fc2.lerpVectors(P1, A, .55); P2.y = Math.max(A.y + .15, d.ch);
        st.dir.subVectors(A, st.G).normalize();
        if (st.ph < 2) { bez3(st.G, P1, P2, A, st.fp, P.f[i]); this.kickCarry(P.f[i], st); } else bez(A, P1, st.G, 1 - st.fp, P.f[i]);
        flDir(yaw, s * .55, .1, .8, P.kp[i]);
        P.td[i].lerp(flDir(yaw, s * .8, .12, .55, _f3), kc);
      } else {
        // 니킥: 무릎 목표는 엉덩이에서 목표 쪽으로 넓적다리 길이만큼. 고관절 굽힘이 115°를 넘지 않게 앙각을 25°로 묶는다.
        // 정강이는 무릎 아래 뒤로 접히고(발끝은 아래), 발은 뒤꿈치를 먼저 뒤로 들었다가 무릎을 따라 올라온다
        const H = Jn[HIP_IDX[i]], K = _f4.subVectors(st.aim, H), hz = Math.hypot(K.x, K.z) || 1e-3;
        const el = clamp(Math.atan2(K.y, hz), -.9, .44), L = DIM.th * .97;
        K.set(K.x / hz * Math.cos(el), Math.sin(el), K.z / hz * Math.cos(el)).multiplyScalar(L).add(H);
        // 무릎이 상대 몸통·머리 속으로 들어가지 않게 무릎 목표를 표면에서 멈추고, 발은 그 무릎에서 다시 잡는다(전에는 몸통 축 1.5cm까지 들어갔다)
        //   미는 양은 프레임당 5cm까지만 바뀐다: 태클로 들어오다 맞은 상대가 무릎 밑으로 꺼지면 미는 방향이 한 프레임에 아래에서 위로 뒤집혀 무릎이 20cm 튀었다
        { const o = this.opp, K0 = _fc.copy(K); if (o && o.state !== 'down' && o.state !== 'ko' && st.ph < 2) softContact(K, H, o.J, Math.min(1, st.kc));
          const D = K.sub(K0), c = st.kcD || (st.kcD = new V3()), e = _fc2.subVectors(D, c), l = e.length(), q = .05 * (this.k60 || 1); if (l > q) D.copy(c).addScaledVector(e, q / l); c.copy(D); K.add(K0); }
        const F = _f3.copy(K).addScaledVector(fw, -.16); F.y -= .42; F.sub(K).setLength(DIM.sh * .98).add(K);
        const P1 = fl(px, pz, yaw, s * .12, .25, -.12, _fc), P2 = fl(px, pz, yaw, s * .08, .45, .1, _fc2);
        st.dir.subVectors(K, st.G).normalize();
        if (st.ph < 2) { bez3(st.G, P1, P2, F, st.fp, P.f[i]); this.kickCarry(P.f[i], st); } else {
          // 물러나며 차면 처음 딛던 자리(G)가 앞으로 나간 엉덩이에서 0.8m 뒤라, 발이 뒤로 끌려가다 고관절 한계에 걸려 무릎이 0.09m 튀었다: 엉덩이 뒤 0.3m부터 부드럽게 눌러 0.45m를 넘지 않게 하고, 당긴 만큼 발을 든다
          bez(F, P1, st.G, 1 - st.fp, P.f[i]); const b = _fc.subVectors(H, P.f[i]).dot(fw); if (b > .3) { const e = b - .3 - .15 * Math.tanh((b - .3) / .15); P.f[i].addScaledVector(fw, e); P.f[i].y += .6 * e; }
        }
        flDir(yaw, 0, .5, 1, P.kp[i]);
        P.td[i].lerp(flDir(yaw, 0, -1, .3, _f2), kc);
        // MMA에서 붙어 있을 때: 두 손은 앞으로 뻗어 상대 목·어깨를 잡고 무릎 쪽으로 끌어내린다.
        // 킥복싱(잡기 없음)이나 떨어져서 찰 때: 반대 손은 턱을 가리고, 차는 쪽 손은 아래·뒤로 휘둘러 골반을 밀어 준다(전에는 허공을 잡아당겼다)
        const ch = Jn[J.CHE], lf = leftV(yaw, _f2), op = this.opp, open = this.g.cfg.kb || !op || Math.hypot(op.pos.x - px, op.pos.z - pz) > .95 ? 1 : 0;
        // 차는 도중 거리가 0.95m를 넘나들면 두 손이 한 프레임에 다른 자세로 건너뛰었다(MMA 팔꿈치 0.21): 두 자세를 0.25초에 걸쳐 섞는다
        { const dq = 4 * Math.max(0, st.t - (st.opT ?? st.t)); st.opT = st.t; st.opn = st.opn == null ? open : st.opn + clamp(open - st.opn, -dq, dq); }
        const wo = sstep(st.opn), dn = Math.min(1, st.kx);
        for (let j = 0; j < 2; j++) {
          _fc.copy(ch).addScaledVector(fw, .34).addScaledVector(lf, (j ? -1 : 1) * .13); _fc.y += .1 - .2 * dn;
          if (j === i) { _fc2.copy(ch).addScaledVector(fw, .16 - .36 * dn).addScaledVector(lf, s * lerp(.3, .24, dn)); _fc2.y -= lerp(.46, .72, dn); }
          else { _fc2.copy(ch).addScaledVector(fw, .2).addScaledVector(lf, -s * .05); _fc2.y += .16; }
          P.h[j].lerp(_fc.lerp(_fc2, wo), lerp(.7, j === i ? .8 : .85, wo) * ka);
        }
        P.ep[i].lerp(flDir(yaw, s * .7, 0, -1, _fc), ka * wo); // 손은 엉덩이 뒤까지 내려 뻗는다: 덜 내리면 팔이 접힌 채 팔꿈치만 날개처럼 옆으로 들렸다. 떨어져서 찰 때는 팔이 거의 아래로 펴지므로 팔꿈치는 바깥·뒤를 향하게 잡아 둔다(기본 방향인 아래와 겹치면 팔꿈치가 뒤집혔다)
      }
      if (st.ph === 2) P.kp[i].normalize().lerp(kpb, sstep(clamp(st.r / .65, 0, 1))); // 아래 킥들처럼 거두며 무릎을 스탠스 방향으로 돌린다
    } else {
      // 백 스핀 킥(path 'back'): 몸이 반 바퀴 돌아 등을 보인 채 뒷발 뒤꿈치를 등 뒤(상대 쪽)로 곧게 민다. 팁킥 궤적을 등 뒤 방향(ky = yaw + π)으로 쓴다
      const front = d.path === 'front' || d.path === 'back', ky = d.path === 'back' ? yaw + PI : yaw, s = st.s, ch = d.ch || .5;
      // 발 목표는 목표 너머(차는 방향)로 옮겨 다리가 목표를 가로지르게 한다. 몸통·머리는 몸 가운데라 0.28m 너머까지 가도 되지만,
      // 로우킥 목표(상대 앞다리 허벅지)는 몸 한쪽이라 0.28m 너머면 발이 두 다리 사이로 들어가고 정강이는 허벅지 안쪽 0.2m를 지나 아무것도 못 맞혔다
      const lowK = st.tgt === 'leg' || st.tgt === 'calf', rk = d.path === 'kick' && d.turn > 1.3;
      const A = _f4.copy(st.aim).addScaledVector(leftV(yaw, _f3), front ? 0 : -s * (st.tgt === 'leg' ? .06 : st.tgt === 'calf' ? .14 : .28));
      if (front) A.addScaledVector(fwdV(ky, _f3), .12);
      // 상대가 2m 넘게 떨어져 있으면 목표가 다리 닿는 거리 밖이라 발이 짧은 시간에 먼 길을 갔다가(초속 19m) 끝에서 세 프레임 만에 멈춰
      // 발·무릎이 0.23m 튀었다. 엉덩이에서 목표까지를 R0(1.1m)부터 부드럽게 줄여 R1(1.35m)을 넘지 않게 한다(닿는 거리 안의 킥은 그대로. 1.0m부터 줄이면 0.8m 헤드킥 무릎이 0.04 → 0.07로 커졌다)
      { const H = this.J[HIP_IDX[i]], v = _f3.subVectors(A, H), L = v.length(), R0 = 1.1, R1 = 1.35;
        if (lowK) {
          // 로우·카프킥은 높이를 지키고 수평으로만 줄인다: 엉덩이→목표 방향으로 줄이면 닿지 않는 낮은 목표를 향해 다리가 장대처럼 곧게
          // 0.5m 높이로 뻗어 앞차기처럼 보였다(카프킥 1.3m). 다리 길이(0.89m) 안쪽 0.8~0.9m에서 부드럽게 멈춘다
          const vy = v.y, hz = Math.hypot(v.x, v.z), r0 = Math.sqrt(Math.max(0, .8 * .8 - vy * vy)), r1 = Math.sqrt(Math.max(0, .9 * .9 - vy * vy));
          if (hz > r0 && hz > 1e-3 && r1 > r0) { const k = (r0 + (r1 - r0) * Math.tanh((hz - r0) / (r1 - r0))) / hz; A.x = H.x + v.x * k; A.z = H.z + v.z * k; }
        } else if (L > R0) A.copy(H).addScaledVector(v, (R0 + (R1 - R0) * Math.tanh((L - R0) / (R1 - R0))) / L); }
      st.dir.subVectors(A, st.G).normalize();
      // 3차 베지어: 발을 엉덩이 옆으로 접어 올린 뒤(P1), 옆으로 크게 돌아(P2) 목표를 가로지른다. 팁킥은 무릎을 가슴 앞으로 올렸다가 곧게 민다
      // 뒷발 헤드킥은 도는 중간점을 1.15m로 높인다(뻗는 속도를 올리니 발이 덜 올라온 채 지나가 몸통에 걸리는 킥이 늘었다. 1.3m면 머리에 너무 잘 맞는다)
      const h = st.tgt === 'head' ? (rk && !d.lead && st.ph < 2 ? 1.15 : 1.05) : st.tgt === 'body' ? .8 : st.tgt === 'calf' ? .38 : .55;
      let P1, P2;
      // 팁킥은 차는 동안 골반이 몸 기준점(pos)보다 0.3m 넘게 앞으로 나간다. 접어 올리는 점을 pos 기준으로 잡으면 P2가 실제 골반 0.1m 앞이라
      // 다리가 다 접혀 무릎이 엉덩이 위 뒤로 올라가고 양옆으로 0.2m씩 흔들렸다(걸으며 스탠스를 바꾸고 바로 찰 때 0.24). 지금 골반 위치를 기준으로 잡는다
      if (front) { const bx = this.J[J.PEL].x, bz = this.J[J.PEL].z; /* 팁킥: 발을 허리 높이까지 먼저 올린 뒤 앞으로 민다. 낮게 접었다 뻗으면 발이 상대 배를 22~30cm 쓸며 올라갔다 */ const tp = d.path === 'front' && !d.jump; P1 = fl(bx, bz, ky, s * .12, ch + (tp ? .3 : 0), .12, _fc); P2 = fl(bx, bz, ky, s * .06, ch + .12 + (tp ? .2 : 0), tp ? .5 : .45, _fc2); }
      else if (st.tgt === 'leg') { P1 = fl(px, pz, yaw, s * .5, ch, .16, _fc); P2 = fl(px, pz, yaw, s * .72, h, .5, _fc2); } // 로우킥: 발을 처음부터 옆·앞으로 뺀다(엉덩이 옆 뒤에서 접어 올리면 정강이가 뒤로 눕고 뒤꿈치가 엉덩이 쪽으로 들렸다)
      else { P1 = fl(px, pz, yaw, s * .3, ch, rk ? .15 : -.02, _fc); P2 = fl(px, pz, yaw, s * (d.wide || (rk ? .95 : .68)), h, rk ? .6 : .32, _fc2); } // 카프킥은 옆으로 크게 돌지 않고 짧게 끊어 찬다(wide)
      // 도는 점(P2)은 지금 엉덩이보다 0.55m 이상 앞에 둔다: 걸으며 차면 골반이 앞으로 나가 발 경로가 엉덩이 0.2~0.37m 옆을 스쳤고,
      // 그 방향으로 다리를 펴면 방향이 한 프레임에 크게 돌아 발이 0.10~0.15m 튀었다(경기 중 헤드킥·로킥의 가장 큰 튐). 끝점(A)도 같은 까닭으로 0.4m 앞에 둔다
      if (!front && st.ph < 2) { const H = this.J[HIP_IDX[i]], fx = fwdV(yaw, _f2); P2.addScaledVector(fx, Math.max(0, .55 - (P2.x - H.x) * fx.x - (P2.z - H.z) * fx.z)); A.addScaledVector(fx, Math.max(0, .4 - (A.x - H.x) * fx.x - (A.z - H.z) * fx.z)); }
      // 회수는 왔던 큰 원을 되짚지 않고 무릎을 접어 엉덩이 옆(P1)으로 당겼다가 내려놓는다.
      // 하이킥은 높은 목표에서 곧장 내려오면 발이 자기 엉덩이 관절 15cm 옆을 지나 다리가 다 접혀도 못 닿고 무릎이 뒤집힌다:
      // 목표가 높을수록 당기는 점을 더 바깥·뒤·위로 둬서 발이 엉덩이를 비켜 돌아오게 한다
      const hk = clamp((h - .8) / .25, 0, 1);
      // 회수 당김점은 지금 골반 수평 위치를 기준으로 잡는다. 킥을 차면 골반이 디딤발 위로 0.5m 가까이 나가는데 당김점을 몸 기준점(pos)에서 잡으면
      // 발이 실제 엉덩이 0.2m 옆을 지나 다리가 다 접히고 무릎이 한 프레임에 0.54m 튀었다(하이킥이 맞은 뒤). 골반은 부드럽게 움직여 경로도 연속이다
      const qx = this.J[J.PEL].x, qz = this.J[J.PEL].z;
      if (st.ph === 2 && st.Fp) A.copy(st.Fp); // 맞고 멈춘 킥은 멈춘 자리에서 회수한다
      if (d.jump) { if (!st.hit) (st.Aj || (st.Aj = new V3())).copy(A); this.jkFoot(st, i, yaw, P.f[i], st.Aj || A); if (st.ph < 2) this.kickCarry(P.f[i], st); }
      else if (d.path === 'back') { this.bskPath(st, A, P.f[i]); if (st.ph < 2) this.kickCarry(P.f[i], st); }
      else if (st.ph < 2 && st.pol) { this.polPath(st, s, A, yaw, P.f[i]); this.kickCarry(P.f[i], st); (st.Fp || (st.Fp = new V3())).copy(P.f[i]); }
      else if (st.ph < 2) { bez3(st.G, P1, P2, A, st.fp, P.f[i]); this.kickCarry(P.f[i], st); if (st.fpH != null) (st.Fp || (st.Fp = new V3())).copy(P.f[i]); }
      // 빗나간 킥도 맞은 킥과 같은 길로 접어 돌아온다. 전에는 다리가 몸 앞을 가로질러 반대쪽에 떨어져, 두 발을 모으고 무릎을 거의 편 채 0.2초쯤 서 있다가 뒤늦게 발을 뺐다
      // 팁킥 회수: 발을 높게 둔 채 먼저 몸 쪽으로 당기고 그다음 내려놓는다(실제 기록 ACCAD G2 FrontKick: 뻗은 뒤 무릎이 23° → 101°로 접히고 나서 발이 내려온다).
      // 전에는 편 다리가 그대로 떨어졌다(무릎 45°). 점프 앞차기와 뒤차기는 위에서 따로 처리한다
      else if (front) bez3(A, fl(qx, qz, ky, s * .12, 1, .05, _fc), fl(qx, qz, ky, s * .12, .45, .1, _fc2), st.G, 1 - st.fp, P.f[i]);
      // 미들킥 회수: 발이 상대 앞무릎 높이로 내려갈 때 아직 상대 쪽으로 60~80cm 나가 있어 허벅지에 걸렸다. 높이를 둔 채 무릎을 접어 바깥으로 당기고 그다음 내려놓는다
      else if (hk <= 0 && st.n === 'rbody') bez3(A, fl(qx, qz, yaw, s * .55, 1, 0, _fc), fl(qx, qz, yaw, s * .4, .6, -.15, _fc2), st.G, 1 - st.fp, P.f[i]);
      else if (hk <= 0) bez(A, fl(qx, qz, yaw, s * .26, ch * .65, .14, _fc), st.G, 1 - st.fp, P.f[i]);
      else {
        // 하이킥 회수: 목표(몸 앞 반대쪽)에서 당김점(엉덩이 뒤 옆)으로 곧장 가면 발이 골반 수평 0.33m 옆을 직선으로 스쳐
        // 골반 둘레를 한 프레임에 58°씩 돌았다(무릎 0.25 튐). 차고 들어온 바깥 호(P2 쪽)를 먼저 되짚어 큰 반지름으로 돌아온다.
        // 2차 곡선(A, Pp, G)을 3차로 올린 것과 hk만큼 섞어 미들킥 쪽은 예전 경로와 같다
        const Pp = fl(qx, qz, yaw, s * lerp(.26, .55, hk), ch * lerp(.65, 1, hk), lerp(.14, -.15, hk), _fc);
        const Q = fl(qx, qz, yaw, s * (d.wide || .68) * .9, h * .95, .3, _f2);
        const C1 = _f1.copy(A).add(Pp).add(Pp).multiplyScalar(1 / 3).lerp(Q, hk);
        const C2 = Q.copy(Pp).multiplyScalar(2).add(st.G).multiplyScalar(1 / 3);
        bez3(A, C1, C2, st.G, 1 - st.fp, P.f[i]);
      }
      // 헛친 돌려차기: 한 프레임에 10°씩 돌던 발 목표가 회수 첫 프레임에 딱 멈춰 발이 9~10cm 튀었다. 돌던 각속도(st.wF)를 0.05초에 걸쳐 줄이며 조금 더 지나갔다가 돌아온다
      if (rk && st.ph === 2 && !(st.hit && st.n === 'lhead')) { // 맞은 리드 하이킥은 더 돌리면 발끝이 튀어(7 → 8cm) 뺀다
        const H = this.J[HIP_IDX[i]], F = P.f[i], dt = 1 / 60;
        if (st.wF == null) { const p = this.J[FT_IDX[i]], p0 = this.Jp[FT_IDX[i]], H0 = this.Jp[HIP_IDX[i]], ax = p.x - H.x, az = p.z - H.z, bx = p0.x - H0.x, bz = p0.z - H0.z; st.wF = clamp(Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / dt, -14, 14); st.tF = st.t - dt; }
        const a = st.wF * .05 * (1 - Math.exp(-(st.t - st.tF) / .05)) * (1 - sstep(clamp(st.r / .6, 0, 1))), c = Math.cos(a), n = Math.sin(a), x = F.x - H.x, z = F.z - H.z;
        F.x = H.x + x * c + z * n; F.z = H.z - x * n + z * c;
      }
      // 라운드킥은 다리를 거의 편 채 정강이로 맞힌다. 베지어만 따르면 맞는 순간에도 발이 바깥 조절점(P2) 쪽에 28%쯤 남아
      // 무릎이 110~130° 접힌 채 맞았다(접은 다리로 때리는 모양). 펴는 단계(kx)만큼 엉덩이에서 발까지를 다리 길이의 98%까지 밀어 낸다.
      // 방향은 그대로라 발은 같은 궤적의 바깥 원을 돌고, 회수 때는 kx가 먼저 줄어 무릎이 다시 접힌다
      // 발이 아직 몸 옆·뒤에 있을 때 밀면 다리가 뒤로 쭉 뻗었다가 180° 넘게 휘돌아 '늘어나는' 것처럼 보였다:
      // 엉덩이→발 방향이 목표 쪽을 향한 만큼만 편다(무릎이 목표를 겨눈 뒤 정강이가 뻗는 실제 순서)
      if (!front && st.kx > 0) {
        // 높이는 그대로 두고 수평으로만 편다: 엉덩이→발 방향으로 밀면 하이킥 발이 머리 위(1.77m)로 솟아 다리가 장대처럼 섰다.
        // 실제 하이킥은 다리가 비스듬히(수평 위 40°쯤) 머리 옆을 감아 돈다
        const H = this.J[HIP_IDX[i]], v = _f3.subVectors(P.f[i], H), L = v.length(), hz = Math.hypot(v.x, v.z);
        if (L > 1e-4 && hz > 1e-3) {
          _f2.subVectors(st.aim, H).setY(0);
          const al = (v.x * _f2.x + v.z * _f2.z) / (hz * (_f2.length() || 1));
          // 펴는 정도(kx)는 초당 6(미들·하이킥 14)까지만 오른다. 포즈가 한 프레임에 여러 번 계산될 수 있어 타격 시간(st.t)으로 잰다.
          const dt = Math.max(0, st.t - (st.xeT || 0)); st.xeT = st.t;
          st.xe = Math.min(st.kx, (st.xe || 0) + (rk ? 14 : 6) * dt); // 내려갈 때는 kx를 바로 따른다(늦으면 킥이 끝나는 순간 남은 펴기가 사라지며 발이 튄다)
          if (st.fpH != null) { if (st.xeH == null) st.xeH = st.xe; st.xe = Math.min(st.xe, st.xeH + .05); } // 맞고 멈춘 킥은 더 펴지 않는다(편 다리가 몸 반대편으로 빠지지 않게)
          // 회수 중에는 맞힌 순간의 방향 조건을 그대로 쓴다(발이 돌아오며 방향이 바뀌어도 펴기가 갑자기 꺼지지 않게)
          // 발이 골반 가까이(수평 0.25m)를 돌 때는 방향 조건이 한 프레임에 0 → 1로 넘어가 펴기가 한꺼번에 들어가며 무릎이 튀었다(미들킥 0.24).
          // 오를 때만 초당 15(4프레임)까지로 묶는다(10/s 이하로 늦추면 하이킥이 머리에 닿기 전에 덜 펴져 몸통에 맞았다)
          if (st.ph < 2) { const tg = sstep((al - .3) / .55); st.xg = tg > (st.xg || 0) ? Math.min(tg, (st.xg || 0) + 15 * dt) : tg; if (st.pol) { st.xe = 1; st.xg = st.pr; } }
          // 회수 중 발이 엉덩이 밑을 지나 뒤로 가면, 펴기가 엉덩이→발 수평 방향(이제 뒤쪽)으로 다리를 밀어 발 목표가 한 프레임에 0.2m 넘게 뒤로 건너뛰었다.
          // 회수 때는 발이 목표 쪽(al > 0)에 있는 만큼만 편다
          // 실제 발은 목표를 부드럽게 따라가며 호를 안쪽으로 질러, 목표를 다리 길이(0.89m)에 두면 엉덩이에서 0.80m까지만 나가 무릎이 55~65° 굽은 채 닿았다.
          // 휘두르는 동안에는 목표를 그만큼 더 멀리 두고, 멈추는 동안(ph1) 되돌린다. 처음부터 더 멀리 두면 맞기 3프레임 전에 무릎이 다 펴져 발이 거기 걸려 느려졌다가 다시 튀어 나갔다: 준비 40%부터 맞을 때까지 서서히 늘린다. 목표가 코앞(0.4m)이면 발이 엉덩이 둘레를 빨리 돌아 더 튀므로 빼 둔다
          const lk0 = st.tgt === 'leg', ex = st.xe * (st.xg || 0) * (st.ph === 2 ? sstep((al + .1) / .5) : 1), want = lerp(L, .89 + (rk && !lk0 ? (d.lead && !st.pol ? .03 : st.ph === 2 ? st.xo ?? .09 : st.xo = (st.pol ? st.pK[7] : .09) * sstep((st.t / st.st - .4) / .7)) * sstep((_f2.length() - .4) / .3) * (st.ph < 2 ? st.xk = 1 - XKD * sstep(clamp((st.t - st.st) / st.ac, 0, 1)) : (st.xk || 0) * (1 - sstep(clamp(st.r / .3, 0, 1)))) : 0), ex);
          if (L < want) {
            // 수평 펴기: 수평 거리가 짧으면 방향이 불안정하니 0으로 줄인다
            const eh = sstep((hz - .04) / .2), wh = lerp(L, want, eh);
            const kh = Math.abs(v.y) < wh ? Math.sqrt(wh * wh - v.y * v.y) / hz : 1;
            // 가까이서 차면 다리 길이만큼 펴는 것이 발을 목표 너머 40cm까지 밀어 정강이가 상대 다리·몸을 뚫었다.
            // 다리 킥은 엉덩이→목표 방향으로 본 발의 거리가 목표 거리 + 여유(음수, 표면에서 멈춤)를 넘지 않게 펴기를 줄인다(하이·미들킥은 무릎이 튀어 그대로 둔다)
            const lk = st.tgt === 'leg' || st.tgt === 'calf', kc = lk ? Math.max(1, (_f2.length() + (st.tgt === 'leg' ? .18 : KICK_PEN)) / Math.max(al, .3) / hz) : kh; // 로우킥은 목표 중심까지 편다(발 앞 17cm에서 멈추면 무릎이 90° 접힌 채 맞았다). 맞는 순간 발이 멈춰 더 들어가지 않는다
            // 두 한계(다리 길이의 원, 목표 앞에서 멈추는 선)가 바뀌는 모서리에서 발이 한 프레임에 45° 꺾여 튀었다(로킥 0.14, 카프킥): 0.45m 폭으로 둥글게 잇는다
            let km = Math.min(kh, kc); if (lk) { const w = .45 / hz, q = clamp(.5 + .5 * (kc - kh) / w, 0, 1); km = Math.max(1, lerp(kc, kh, q) - w * q * (1 - q)); }
            P.f[i].set(H.x + v.x * km, P.f[i].y, H.z + v.z * km);
          }
        }
      }
      // 앞차기·백 스핀 킥: 다 펴지기 직전에는 발이 조금만 나가도 무릎이 두 프레임에 50°씩 펴졌다가 딱 멈췄다(무릎 66mm, 헛친 백 스핀 킥 110mm).
      // 엉덩이~발 거리를 a부터 부드럽게 눌러 0.91m를 넘지 않게 한다(무릎을 살짝 남기고 민다)
      // 돌려차기는 거둘 때만 건다: 맞고 멈춘 발 목표가 다리 길이 너머(1.09m)에 있다가 네 프레임 만에 0.58m로 당겨져 발·무릎이 튀었다. 찰 때도 걸면 맞는 순간 무릎이 20° 대신 35~40° 굽어 있다
      if (front || st.ph === 2) { const H = this.J[HIP_IDX[i]], v = _f2.subVectors(P.f[i], H), L = v.length(), a = d.path === 'front' ? .82 : .78, b = .91 - a; if (L > a) P.f[i].copy(H).addScaledVector(v, lerp(1, (a + b * (1 - Math.exp((a - L) / b))) / L, front || st.hit ? 1 : sstep(clamp((st.r + .04) / .2, 0, 1)))); } // 헛친 돌려차기는 회수 20%에 걸쳐 건다
      // 회수 때 하이킥 발이 몸 앞을 가로질러 돌아오며 엉덩이 24cm 옆까지 붙어 지나가 다리가 다 접히고 무릎이 한 프레임에 30cm 튀었다.
      // 엉덩이와 발 사이를 최소 0.5m로 지킨다(엉덩이→발 방향으로만 밀어 위치에 대해 연속이다)
      // 차는 중(ph0~1)에도 지킨다(0.4m): 가까이(0.6~0.7m)서 미들킥을 차면 발 경로가 엉덩이 16cm 옆을 지나 다리가 다 접히고
      // 무릎이 한 프레임에 0.27~0.28m 뒤집혔다. 회수 때(0.5m)와 같은 방식으로 밀어낸다
      // 팁킥은 회수 때만 지킨다: 상대가 가까우면(0.7m) 발이 엉덩이 앞 0.2m에서 내려오며 다리가 다 접혀 무릎이 0.4m 튀었다(걸으며 스탠스를 바꾸고 바로 찰 때).
      // 차는 중(접어 올리기)에는 원래 발이 엉덩이 가까이 오는 동작이라 밀면 오히려 무릎이 튀었다(0.25)
      {
        const H = this.J[HIP_IDX[i]], v = _f3.subVectors(P.f[i], H), L = v.length(), m = (d.path === 'back' ? BSKN : st.ph === 2 ? .5 : front ? 0 : .4) * Math.min(1, st.kc * 1.5);
        // 엉덩이→발 방향으로만 밀면 발 경로가 엉덩이 바로 옆(0.12m)을 지날 때 미는 방향이 한 프레임에 앞→아래로 바뀌어 발 목표가 0.55m 건너뛰고
        // 무릎이 0.37m 튀었다. 회수 시작 때 엉덩이→목표 수평 방향(ru)을 정해 두고, 안쪽 깊이 들어올수록 미는 방향을 그쪽으로 기울인다(경계에서는 원래 방향이라 연속)
        if (!st.ru) { st.ru = new V3(st.aim.x - H.x, 0, st.aim.z - H.z); if (st.ru.lengthSq() < 1e-4) fwdV(yaw, st.ru); st.ru.normalize(); }
        const f0 = _fcK.copy(P.f[i]);
        if (L < m) { v.addScaledVector(st.ru, .25 * Math.min(1, st.kc * 1.5) * (1 - L / m)); const l2 = v.length(); if (l2 > 1e-4) P.f[i].copy(H).addScaledVector(v, m / l2); }
        else if (L > 1e-3 && L < m) P.f[i].copy(H).addScaledVector(v, m / L);
        // 그래도 발 경로가 엉덩이 가까이를 지나는 동안에는 구 표면에 투영한 점이 빨리 돌아 미는 양이 한 프레임에 0.3m씩 바뀌었다:
        // 미는 양(구 밖으로 꺼낸 변위)의 변화를 초당 6m로 묶는다(포즈가 한 프레임에 여러 번 계산될 수 있어 타격 시간으로 잰다)
        { const mD = st.mD || (st.mD = new V3()), dtm = Math.max(0, st.t - (st.mT || st.t)); st.mT = st.t;
          const D = P.f[i].sub(f0); D.sub(mD); const lim = 6 * dtm, dl = D.length(); if (dl > lim) D.multiplyScalar(lim / dl); mD.add(D); P.f[i].copy(f0).add(mD); }
      }
      // 몸통·머리 킥 발이 상대 몸 속으로 들어가지 않게 표면에서 멈춘다(미들킥 발이 몸통 축 7cm까지 들어갔다). 다리 킥은 위에서 펴기를 줄여 따로 막는다.
      // 차고 들어갈 때(kx)만 건다: 회수는 이미 빠져나오는 길이다
      if (st.tgt === 'body' || st.tgt === 'head') { const o = this.opp, dn = !o || o.state === 'down' || o.state === 'ko'; if (!dn || (st.cD && (st.wk || st.cD.lengthSq() > 1e-6))) { // 상대가 쓰러지면 새로 막지는 않되, 그때까지 밀려 있던 양은 서서히 푼다(한 번에 없애면 KO 순간 발이 0.37m 튀었다)
        const f0 = _fcH.copy(P.f[i]);
        // 정강이(무릎~발)가 상대 몸통 앞을 가로질러 반대편으로 빠졌다(정강이가 몸통 축 1~5cm까지, 발이 등 뒤로 0.6m). 정강이는 발·무릎 방향으로 정해지니
        // 지난 프레임 정강이(한 프레임 앞으로 내다본 위치)가 몸통에 파고든 만큼 다리 전체(발 목표·무릎 방향)를 엉덩이 수직축으로 돌려 몸 옆면에 걸치게 한다.
        // 돌린 각은 이어서 쌓고(되먹임, 초당 12rad까지), 안 닿으면 천천히 푼다. 도는 방향은 처음 닿을 때 정한다(축 한가운데서 뒤집히지 않게)
        {
          const H = this.J[HIP_IDX[i]], K = this.J[KN_IDX[i]], dtk = Math.max(0, st.t - (st.wkT ?? st.t)); st.wkT = st.t;
          // 빨리 들어오는 다리라 한 프레임 앞(지금 + 지난 프레임 변화)을 보고 판단한다. 스위치 킥은 발이 더 빨라(프레임당 10cm) 몸통 한가운데까지 들어갔다: 0.28m부터 일찍 돌린다. 미들킥도 CPU 경기에서 일곱에 하나는 정강이가 배에 8cm 넘게 묻혀 0.3m부터 돌린다
          const K2 = _lw3.copy(K).multiplyScalar(2).sub(this.Jp[KN_IDX[i]]), F2 = _lw4.copy(this.J[FT_IDX[i]]).multiplyScalar(2).sub(this.Jp[FT_IDX[i]]);
          const dk = segDist(K2, F2, _lw1.lerpVectors(o.J[J.PEL], o.J[J.CHE], .1), _lw2.lerpVectors(o.J[J.PEL], o.J[J.CHE], .95)), x = ((st.tgt === 'head' && st.ph < 2 && !st.hit) || st.n === 'swk' ? .28 : st.n === 'rbody' ? .3 : .2) - dk, lv = Math.hypot(_sd.c1.x - H.x, _sd.c1.z - H.z);
          let want = st.wk || 0;
          // 백 스핀 킥은 뒤꿈치를 몸통 가운데로 곧게 미는 기술이라 다리를 옆으로 돌려 걸치지 않는다(회수 중 무릎이 0.17m 튀었다). 팁킥·앞차기도 앞으로 미는 기술이라 뺀다(발이 배에서 옆으로 미끄러져 등 뒤로 빠졌다)
          if (!dn && x > 0 && lv > .1 && d.path === 'kick') { if (!st.wsg) { const c = _sd.c2, F = F2; st.wsg = (F.x - H.x) * (c.z - H.z) - (F.z - H.z) * (c.x - H.x) > 0 ? -1 : 1; } want = Math.min(.9, Math.abs(want) + (x < .04 ? x * x / .08 : x - .02) / lv) * st.wsg; }
          else want *= Math.exp(-dtk * 5);
          if (dtk > 0) { const vw = clamp((want - (st.wk || 0)) / dtk, -12, 12), av = 300 * dtk; st.wkv = (st.wkv || 0) + clamp(vw - (st.wkv || 0), -av, av); // 도는 속도도 갑자기 붙지 않게(첫 닿는 프레임에 무릎이 튀었다)
            st.wk = (st.wk || 0) + st.wkv * dtk; if ((want - st.wk) * st.wkv < 0 && Math.abs(want - st.wk) < Math.abs(st.wkv * dtk)) { st.wk = want; st.wkv = 0; } }
          if (st.wk) { const th = st.wk, c = Math.cos(th), sn = Math.sin(th), vx = P.f[i].x - H.x, vz = P.f[i].z - H.z; P.f[i].x = H.x + vx * c - vz * sn; P.f[i].z = H.z + vx * sn + vz * c; st.wkC = c; st.wkS = sn; } else st.wkC = null;
        }
        // 미들킥은 발끝보다 정강이로 막는다(헤드킥은 둘 다 약하게: 발끝을 세게 밀면 무릎이, 정강이를 세게 밀면 발끝이 튀었다): 발끝을 엉덩이 쪽으로 밀어내면 편 다리가 두 프레임 만에 접혀 무릎이 튀어 나갔다(평균 60 → 49mm). 발은 몸을 감고 돈다
        // 백 스핀 킥은 회수 중에도 발을 막는다(맞은 상대가 접혔다 펴지며 상체가 발 쪽으로 0.23m 돌아와 발이 배 속 0.15m에 묻혔다)
        if (dn) { /* 막을 몸이 없다 */ } else if (st.ph < 2) softContact(P.f[i], this.J[HIP_IDX[i]], o.J, Math.min(1, st.kx) * (d.path === 'kick' ? st.tgt === 'body' ? .3 : .5 : 1), 1); else if (d.path === 'back') softContact(P.f[i], this.J[HIP_IDX[i]], o.J, st.kc, 1);
        // 백 스핀 킥: 맞은 상대가 배를 접으며 앞으로 숙이면 뒤꿈치가 몸통 한가운데까지 묻혔다. 맞은 뒤 4프레임에 걸쳐 팁킥처럼 몸 앞에서 멈추게 한다(한 번에 걸면 0.2m 튀었다)
        if (!dn && d.path === 'back' && st.hit) { st.hpw = Math.min(1, (st.hpw || 0) + .25 * (this.k60 || 1)); pushStop(P.f[i], this.J[HIP_IDX[i]], o.J, st.hpw * (st.ph < 2 ? 1 : st.kc), .24); }
        if (!dn && d.path === 'front') pushStop(P.f[i], this.J[HIP_IDX[i]], o.J, 1);
        if (!dn && d.path === 'front' && !d.jump && st.ph === 2) thighOut(P.f[i], this.J[HIP_IDX[i]], this.J[KN_IDX[i]], o.J, sstep(st.r / .15) * (1 - sstep((st.r - .8) / .2)));
        if (!dn) shinContact(P.f[i], this.J[KN_IDX[i]], this.J[FT_IDX[i]], o.J, (st.ph < 2 ? 1 : st.kc) * (d.path === 'kick' ? st.tgt === 'body' ? 1.7 : .8 : 1));
        // 펀치처럼, 맞은 상대 머리·몸통이 빠져도 눌려 있던 발이 한 프레임에 튀어 나가지 않게 밀어낸 양을 프레임마다 25%씩만 줄인다
        const D = P.f[i].sub(f0), cD = st.cD || (st.cD = new V3());
        // 헤드킥으로 상대가 쓰러지면 밀어낸 양이 0.8m까지 커서 25%도 0.2m라 발이 건너뛰었다: 한 번에 6cm까지만 푼다
        const k6 = (this.k60 || 1); if (cD.lengthSq() > D.lengthSq()) { D.lerp(cD, .75 ** k6); const dv = _fc2.subVectors(D, cD), L = dv.length(); if (L > .06 * k6) D.copy(cD).addScaledVector(dv, .06 * k6 / L); }
        else if (st.ph < 2 && d.path !== 'back') D.lerp(cD, (1 - GRW) ** k6); // 막는 양이 한두 프레임에 다 들어오면 뻗은 다리가 도로 접히며 무릎이 튀어나왔다: 늘어날 때도 나눠 넣는다
        cD.copy(D); P.f[i].add(f0);
      } }
      else if (st.tgt === 'leg' || st.tgt === 'calf') { const o = this.opp; if (o && o.state !== 'down' && o.state !== 'ko') {
        // 로킥·카프킥: 정강이가 상대 다리를 뚫고 지나가지 않게 막는다(위 몸통 킥과 같이, 밀어낸 양은 프레임마다 25%씩만 줄인다)
        const f0 = _fcH.copy(P.f[i]);
        legContact(P.f[i], this.J[KN_IDX[i]], this.J[FT_IDX[i]], o.J, st.ph < 2 ? 1 : st.kc, st.hit);
        // 발만 밀면 맞은 직후 다리가 접히며 무릎이 솟아(굽힘 28 → 66°, 무릎 78 → 91cm) 니킥처럼 보였다: 미들킥처럼 다리 전체를 엉덩이 수직축으로 되돌려 편 채로 걸친다
        if (d.path === 'kick') { const H = this.J[HIP_IDX[i]], rx = f0.x - H.x, rz = f0.z - H.z, h2 = rx * rx + rz * rz; if (h2 > .09) { /* 밀 방향이 도는 방향과 어긋난 만큼 덜 밀려 정강이가 8cm 파고들었다: nt로 나눠 메운다 */ const dx = P.f[i].x - f0.x, dz = P.f[i].z - f0.z, tq = dz * rx - dx * rz, nt = tq * tq / Math.max(1e-9, h2 * (dx * dx + dz * dz)), th = clamp(tq / h2 / lerp(1, Math.max(.3, nt), st.hit ? .8 : .5), -.6, .6), c = Math.cos(th), sn = Math.sin(th); P.f[i].x = H.x + rx * c - rz * sn; P.f[i].z = H.z + rx * sn + rz * c; } }
        const D = P.f[i].sub(f0), cD = st.cD || (st.cD = new V3());
        if (cD.lengthSq() > D.lengthSq()) D.lerp(cD, .75 ** (this.k60 || 1));
        else { const dv = _lc2.subVectors(D, cD), L = dv.length(), gl = .13 * (this.k60 || 1); if (L > gl) D.copy(cD).addScaledVector(dv, gl / L); } // 막는 양이 한 프레임에 한꺼번에 들어오면 발이 튀었다(이어 치기 시험의 로킥 튐: 제한 18cm 43번, 13cm 23번)
        cD.copy(D); P.f[i].add(f0);
      } }
      // 무릎 방향: 접을 때는 앞·위, 골반이 넘어가면(turn over) 무릎이 차는 방향(가로)을 향해 정강이가 수평으로 눕는다
      // 백 스핀 킥: 무릎 앞면은 다리 방향에 직각으로 둔다(다리를 뒤로 뻗으면 무릎·발끝이 바닥, 내리면 앞). 팁킥처럼 '위'로 두면 무릎이 솟고, 다리를 내릴 때 폴과 나란해져 0.16~0.23m 뒤집혔다
      const kpb = _kpb.copy(P.kp[i]).normalize();
      if (d.path === 'back') { const v = _f3.subVectors(P.f[i], this.J[HIP_IDX[i]]).normalize(), x = leftV(yaw, _f2); P.kp[i].crossVectors(v, x).addScaledVector(x, s * .12); }
      // 뒷발 팁킥(ko): 다리가 접혀 있을수록 무릎을 바깥으로 연다. 곧장 위로만 두면 가까운 상대를 찰 때 고관절 굽힘 한계(125°)에 닿은 무릎이 안팎으로 0.2m씩 흔들렸다. 다 뻗어도 6할은 열어 둔다: 뻗는 몇 프레임 사이에 다 닫으면 무릎이 안으로 0.14m 튀었다
      else if (front) flDir(yaw, d.ko ? s * d.ko * (1 - .4 * sstep(clamp((P.f[i].distanceTo(this.J[HIP_IDX[i]]) - .5) / .4, 0, 1))) : 0, 1, .6, P.kp[i]);
      else {
        const tov = clamp(.35 + (d.roll || 0) * 1.4, 0, 1) * Math.min(1, st.ph === 2 ? Math.max(st.kx, st.kc) : st.kx * (rk ? sstep((this.J[FT_IDX[i]].distanceTo(this.J[HIP_IDX[i]]) - .45) / .3) : 1)); // 다리가 아직 접혀 있으면 무릎을 눕히지 않는다(무릎만 안쪽으로 넘어갔다) // 회수 때는 kx(r 0.3~0.5에서 가장 빨리 줄어 발이 몸 앞을 지나는 순간과 겹친다) 대신 더 늦게 줄어드는 kc를 따라 무릎을 천천히 세운다 // 접어 올릴 때는 무릎이 앞·위, 펼 때 가로로 눕는다(골반 회전 kr에 맞추면 무릎이 일찍 옆으로 누워 발만 뒤로 튀어 올랐다)
        // 다리 킥(로우·카프)은 무릎을 위로 접어 올리지 않는다: 폴이 위(0.6)를 향하면 발이 낮은 목표로 가는 동안 무릎이 엉덩이 위(1.1m)로 솟아
        // 넓적다리가 수평 위 20°까지 들린 니킥 모양이 됐다. 접을 때 무릎은 바깥·앞(차는 쪽)을 향해 발이 무릎 밑에 오고, 골반이 넘어가면 차는 방향으로 눕는다.
        // 안쪽(-s)을 향하면 무릎이 몸 가운데로 넘어가고 발은 무릎 뒤에 처져 뒤꿈치가 엉덩이 쪽으로 들렸다
        const lkp = st.tgt === 'leg' || st.tgt === 'calf';
        P.kp[i].copy(flDir(yaw, lkp ? s * .5 : -s * .2, lkp ? 0 : .6, lkp ? .85 : 1, _f3).normalize().multiplyScalar(1 - tov)).add(flDir(yaw, -s, lkp ? -.45 : .35, lkp ? .3 : .2, _f2).normalize().multiplyScalar(tov));
        // 발이 엉덩이 옆을 지나며 엉덩이-발 축이 무릎 폴 방향을 지나가면 무릎 목표가 축 반대편으로 뒤집혀, 무릎이 회전 속도 상한으로 휙 돌았다(헤드킥 적중 뒤 0.19m 튐).
        // 지금 무릎이 있는 쪽을 폴에 섞어(회수 4×kc, 차기 2×kc) 무릎이 원래 쪽에서 움직이게 한다. kc가 0에 가까워지면 원래 폴로 돌아간다
        { const kw = (st.ph === 2 ? 4 * st.kc : 2 * st.kc) * (lkp ? st.tgt === 'leg' ? .2 : .35 : 1); // 로우킥은 무릎이 엉덩이 옆을 크게 돌지 않아 뒤집힐 일이 적다: 덜 섞어야 무릎이 아래로 눕는다
          const Jn = this.J, ax = _fb1.subVectors(Jn[FT_IDX[i]], Jn[HIP_IDX[i]]), al = ax.length();
          if (kw > 0 && al > 1e-4) { ax.multiplyScalar(1 / al); const c = _fb2.subVectors(Jn[KN_IDX[i]], Jn[HIP_IDX[i]]); c.addScaledVector(ax, -c.dot(ax)); const cl = c.length(); if (cl > 1e-3) P.kp[i].addScaledVector(c, kw / cl); }
        }
        if (st.wkC != null) { const k = P.kp[i], x = k.x; k.x = x * st.wkC - k.z * st.wkS; k.z = x * st.wkS + k.z * st.wkC; } // 무릎을 몸 밖으로 돌린 만큼 무릎 방향도 같이 돈다
      }
      // 거두는 동안 무릎 방향을 스탠스 쪽으로 서서히 돌린다: 끝까지 킥의 무릎 방향을 쓰다가 딛고 나서 바꾸면, 디딘 다리의 무릎이 0.13초 동안 20~42° 돌았다(뒷발 팁킥·점프 앞차기는 60° 벌린 채, 헤드킥은 안으로 25° 모은 채 딛었다)
      if (st.ph === 2) P.kp[i].normalize().lerp(kpb, sstep(clamp(st.r / .65, 0, 1)));
      // 발끝: 라운드킥은 발등을 펴서 정강이 연장선, 팁킥은 발끝을 세워 발바닥(앞꿈치)으로 민다
      if (d.path === 'back') P.td[i].lerp(flDir(yaw, 0, -1, .15, _f3), st.kc); // 발끝은 아래, 뒤꿈치로 민다
      else if (front) P.td[i].lerp(flDir(yaw, s * (d.ko || 0) * .4 * (1 - st.kx), .25 + .75 * st.kx, 1 - .6 * st.kx, _f3), Math.min(1, st.kc * 1.6)); // 접는 동안은 발끝도 연 무릎 쪽으로 연다
      else {
        // 라운드킥 발: 발이 뜨면 발등을 펴서(발끝을 정강이 방향으로, 정강이 앞쪽으로 살짝) 찬다. 전에는 무릎을 접은 동안 발끝이
        // 앞을 보고 있어 정강이와 반대로 꺾였다. 바닥에 있을 때(kc≈0)만 스탠스 방향으로 섞는다
        const Jn = this.J, su = _f3.subVectors(Jn[FT_IDX[i]], Jn[KN_IDX[i]]).normalize(), th = _f2.subVectors(Jn[KN_IDX[i]], Jn[HIP_IDX[i]]);
        th.addScaledVector(su, -th.dot(su)); if (th.lengthSq() > 1e-6) th.normalize();
        _fc2.copy(su).addScaledVector(th, .5);
        P.td[i].lerp(_fc2, Math.min(1, st.kc * 1.6));
      }
    }
  }
  // ---- 최종 포즈 → 관절 → 메쉬 ----
  finalize(dt) {
    // 고관절 앞 굽힘 한계: 킥을 차는 동안만 135°(파이터의 유연성), 그 밖에는 125°.
    // 팁킥은 무릎을 엉덩이보다 27cm 올려 접는데 125°에 걸리면 무릎이 옆으로 0.16m 돌았다. 그라운드까지 넓히면 거기 튐이 늘어서(493 → 520회) 킥에만 쓴다
    // 킥이 중간에 끊겨 무릎이 높은 채로 한계가 한 번에 125°로 돌아오면 무릎이 옆으로 돌 수 있어 초당 60°씩 되돌린다
    this.hlf = this.strike && this.strike.d.limb === 'f' ? 135 : Math.max(125, (this.hlf || 125) - 60 * (dt || 1 / 60));
    HIP_LIM.f = this.hlf;
    if (!this.Jpp) this.Jpp = mkJ(); this.fdr = this.fdt ? clamp(dt / this.fdt, .05, 20) : 1; this.fdt = dt; const fr = this.fdr; // fdt: J와 Jp 사이의 시간, fdr: 이번 프레임이 지난 프레임의 몇 배인가
    for (let i = 0; i < NJ; i++) { this.Jpp[i].copy(this.Jp[i]); this.Jp[i].copy(this.J[i]); }
    if (this.state === 'down' || this.state === 'ko') {
      for (let i = 0; i < NJ; i++) this.J[i].copy(this.rag.p[i]); this.wasRag = true;
      // 래그돌은 점과 막대뿐이라 무릎이 반대로 꺾일 수 있다: 보여 줄 관절만 무릎 경첩·고관절 범위에 다시 맞춘다
      for (let i = 0; i < 2; i++) {
        const H = this.J[HIP_IDX[i]], K = this.J[KN_IDX[i]], Fo = this.J[FT_IDX[i]], To = this.J[TOE_IDX[i]];
        refitLeg(H, K, Fo, To, this.J, i ? -1 : 1);
        // 오블리크 킥으로 꺾인 무릎: 접히는 반대쪽으로 25° 과신전된 채 쓰러진다
        if (this.brk === i) {
          const u = _f1.subVectors(Fo, H).normalize(), c = _f2.copy(H).addScaledVector(u, _f3.subVectors(K, H).dot(u)), n = _f3.subVectors(K, c);
          if (n.lengthSq() > 1e-8) { n.normalize(); const tf = _f4.subVectors(To, Fo); Fo.copy(H).addScaledVector(u, 2 * DIM.th * Math.cos(.218)); K.copy(H).addScaledVector(u, DIM.th * Math.cos(.218)).addScaledVector(n, -DIM.th * Math.sin(.218)); To.copy(Fo).add(tf); }
        }
        // 쓰러진 동안 래그돌 다리를 다시 맞추면 발목 각도·바닥 제한 때문에 발끝 방향이 프레임마다 뒤집혔다(한 프레임 0.4m).
        // 보여 줄 발끝 방향은 회전 속도(초당 12rad)를 묶어 따라간다. 벡터 보간은 방향이 거의 뒤집힐 때 길이가 0을 지나며 한 번에 튀었다
        const rt = this.rtd || (this.rtd = [new V3(), new V3()]);
        _f1.subVectors(To, Fo); const tl = _f1.length();
        if (tl > 1e-5) {
          _f1.multiplyScalar(1 / tl);
          if (!this.rtdOn || rt[i].lengthSq() < .5) rt[i].copy(_f1);
          else {
            const ang = Math.acos(clamp(rt[i].dot(_f1), -1, 1)), mx = 12 * Math.min(dt || 1 / 60, 1 / 30);
            if (ang <= mx) rt[i].copy(_f1);
            else {
              const ax = _f2.crossVectors(rt[i], _f1); if (ax.lengthSq() < 1e-8) ax.crossVectors(rt[i], _f3.subVectors(Fo, K)); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0);
              rt[i].applyQuaternion(_fq.setFromAxisAngle(ax.normalize(), mx)).normalize();
            }
          }
          To.copy(Fo).addScaledVector(rt[i], DIM.toe); if (To.y < .01) To.y = .01;
        }
      }
      this.rtdOn = true;
      // 쓰러져 1초쯤 지나면 정신을 차린다: 가쁜 숨에 가슴이 오르내리고, 고개를 바닥에서 조금 들며 얼굴을 위쪽으로 돌린다(전에는 일어서기 전 0.4~0.9초 동안 온몸이 굳어 있었다). KO로 쓰러진 몸은 움직이지 않는다
      if (this.state === 'down' && this.downT > 1) { const Jn = this.J, t = this.downT - 1, w = sstep(clamp(t / .5, 0, 1)), b = .014 * w * (.5 - .5 * Math.cos(t * 4.2)), hw = sstep(clamp((t - .15) / .9, 0, 1));
        Jn[J.CHE].y += b; for (const q of [J.SHL, J.SHR, J.HEAD, J.NOSE]) Jn[q].y += b * .5;
        const H = Jn[J.HEAD], nk = _hcv1.addVectors(Jn[J.SHL], Jn[J.SHR]).multiplyScalar(.5), k = _f1.subVectors(H, nk), no = _f2.subVectors(Jn[J.NOSE], H), ax = _f3.copy(k).normalize(); // 목에서 머리로 가는 축 둘레로 얼굴을 위로 돌린다
        const up = _f4.crossVectors(ax, no).y > 0 ? 1 : -1; no.applyAxisAngle(ax, up * .3 * hw * Math.sin(1.1 * t + .3));
        const kl = k.length(); k.y += .035 * hw * (.8 + .2 * Math.sin(t * 2.6)); k.setLength(kl); H.addVectors(nk, k); Jn[J.NOSE].addVectors(H, no); }
    } else {
      this.rtdOn = false;
      // 2차 스프링: 예전 1차 보간(초당 비율 r)과 반응 시간이 비슷하도록 고유진동수 w ≈ 2.15r
      // 태클 막힘·스프롤은 자세가 크게 바뀌어(발이 앞 0.3m → 뒤 0.45m) 보통 속도(약 0.02초)로 따라가면 무릎이 한 프레임에 0.3m씩 미끄러졌다.
      // 그 자세와 거기서 일어서는 0.35초 동안은 약 0.2초에 걸쳐 따라간다
      this.sbT = (this.sbT || 0) - dt; const crouch = this.state === 'stuffed' || this.state === 'sprawl', soft = crouch || this.sbT > 0;
      // 스프롤·태클 막힘에서 일어서는 첫 0.15초는 스프링을 더 느리게 시작한다: 처음부터 같은 세기로 당기면 엉덩이가 한 번에 솟아
      // 바닥에 닿은 무릎이 한 프레임에 0.17m씩 끌려갔다
      const rise = !crouch && this.sbT > 0 ? .45 + .55 * clamp((.35 - this.sbT) / .15, 0, 1) : this.state === 'sprawl' ? .5 + .5 * clamp((.55 - this.sprT) / .1, 0, 1) /* 들어갈 때도 가슴이 한 프레임 만에 초속 4m로 떨어져 손이 남고 팔꿈치가 튀었다 */ : 1;
      // 덮치기로 들어간 아래 선수: 스프링 자세가 다운 전 선 자세에 남아 있어, 섞기(jb) 목표가 엉덩이 0.84m에서 내려오는 자세가 됐다.
      //   목표 발이 엉덩이 밑을 지나며 무릎이 튀었다(0.2). 래그돌에서 섞기가 따로 이어 주므로 첫 프레임에 그라운드 목표로 바로 맞춘다
      //   손(h)·팔꿈치 방향(ep)은 예전처럼 스프링으로 따라가게 둔다(같이 맞추면 손이 어깨 기준 속도 제한에 오래 걸려 팔꿈치가 0.33 튀었다)
      if (this.pSnap) { this.pSnap = false; const h0 = this.pose.h.map(v => v.clone()), e0 = this.pose.ep.map(v => v.clone()); this.pose.copy(this.tp); for (let i = 0; i < 2; i++) { this.pose.h[i].copy(h0[i]); this.pose.ep[i].copy(e0[i]); } }
      // 그라운드 타격 중에는 몸통도 빠르게 따라간다(보통 그라운드 스프링으로는 0.2초 안에 어깨가 돌지 못한다). 끝나면 0.25초에 걸쳐 되돌린다
      this.gsW = this.gs && !this.gs.leg ? Math.min(1, (this.gsW || 0) + dt / .06) : Math.max(0, (this.gsW || 0) - dt / .25);
      // 무르게 한 시간이 끝나면 0.15초에 걸쳐 보통 세기로 되돌린다: 한 프레임에 되돌리면 맞고 바로 반격할 때 몸통이 갑자기 돌아 팔꿈치가 0.13m 튀었다
      const w = 2.15 * (this.gr ? lerp(this.gr.blendK, Math.max(this.gr.blendK, 14), this.gsW) : this.state === 'tapped' ? 5 : (this.riseT > 0 ? 7 : soft ? 11 * rise : lerp(11, 24, sstep(clamp(-this.sbT / .15, 0, 1))))), wl = [w, w, w, w], sk = this.swm.sk;
      for (let i = 0; i < 4; i++) sk[i] = kexp(this.gr ? 12 : 16, dt);
      // 킥이 끊겨 공중에서 접히는 다리: 고관절 범위 보정을 서서히 건다(body.js hipFit). 보정이 다 풀리거나 그 발로 다시 차면 끝낸다
      for (let i = 0; i < 2; i++) { const q = this.swm.sw[2 + i], k = this.strike && this.strike.d.limb === 'f' && this.strike.li === i; if (this.state === 'stand' && this.ft[i].air && !k) q.hs = q.hs || { a: 0, v: 0 }; else if (q.hs && (this.state !== 'stand' || k || !q.hs.a)) q.hs = null; }
      if (this.strike) { const h = this.strike.d.limb === 'h', i = h ? this.strike.li : 2 + this.strike.li; wl[i] = h ? Infinity : this.strike.ph === 2 ? Math.min(this.strike.d.kw || KICK_W, KICK_W_RC) : (this.strike.d.kw || KICK_W); sk[i] = kexp(h ? 40 : KICK_SK + (this.strike.ph === 2 && this.strike.d.path !== 'back' ? 30 * sstep(clamp((this.strike.r - .3) / .3, 0, 1)) : 0), dt); }
      // 맞아서 끊기면 몸 스프링이 물러지는데(sbT) 차던 다리까지 한 번에 물러지면 발이 한 프레임에 40% 느려졌다: 공중에 있는 그 발만 킥 때 세기에서 0.1초에 걸쳐 낮춘다
      if (!this.gr && !(this.strike && this.strike.d.s360)) for (let i = 0; i < 2; i++) if (this.ft[i].air && !(this.strike && this.strike.d.limb === 'f' && this.strike.li === i)) wl[2 + i] = lerp(this.ft[i].kw || KICK_W, 40, sstep(this.ft[i].te / .1));
      if (this.gs) { const i = this.gs.li + (this.gs.leg ? 2 : 0); wl[i] = 69; sk[i] = kexp(40, dt); }
      // 펀치는 손이 목표를 그대로 따라가다(스프링 없음) 끝나면 보통 스프링(약 0.02초)으로 넘어간다. 뻗는 도중 끊기면(맞거나 막혀서)
      // 초속 5m로 나가던 손이 한 프레임에 되돌아와 0.2m씩 튀었다. 펀치가 끝난 손은 0.2초 동안 느린 스프링에서 보통 속도로 되돌린다
      // 손마다 따로 센다: 크로스를 거두는 중에 리드 훅으로 이어 치면 거두던 오른손이 보통 스프링으로 가드(0.6m 떨어진)로 끌려가 0.12 튀었다
      const hs = this.hsA || (this.hsA = [0, 0]), sI = this.strike && this.strike.d.limb === 'h' ? this.strike.li : -1;
      for (let i = 0; i < 2; i++) {
        hs[i] -= dt; if (i === sI) { hs[i] = .2; continue; }
        // 상대 글러브·몸에 막혀 목표까지 못 간 손: 펀치가 끝나면 막힘이 풀려 목표로 한 번에 튀었다(0.25). 스프링을 실제 손 자리에서 시작한다
        if (i === this.hsL && !this.gr && this.pose.h[i].distanceToSquared(this.J[HA_IDX[i]]) > .0009) this.pose.h[i].copy(this.J[HA_IDX[i]]);
        if (hs[i] > 0 && !this.gr) wl[i] = Math.min(wl[i], 2.15 * (10 + 14 * (1 - hs[i] / .2)));
      }
      this.hsL = sI; // 지난 프레임에 치던 손
      // 잡으려고 뻗은 팔(reach)이 끝날 때도 같은 일이 있었다(멈춰 있던 손이 두 프레임 만에 0.13m씩 움직여 팔꿈치가 0.17m 튐): 두 손 모두 0.2초 서서히
      this.hbT = (this.hbT || 0) - dt; if (this.pst === 'reach' && this.state !== 'reach') this.hbT = .2; this.pst = this.state;
      // 킥이 끝날 때도 균형을 잡으려 뻗었던 뒷팔이 가드로 바로 돌아가며 팔꿈치가 0.15m 튀었다
      { const kk = !!(this.strike && this.strike.d.limb === 'f'); if (this.pkk && !kk) this.hbT = .2; this.pkk = kk; }
      if (this.hbT > 0 && !this.gr) for (let i = 0; i < 2; i++) if (!(this.strike && this.strike.d.limb === 'h' && this.strike.li === i)) wl[i] = Math.min(wl[i], 2.15 * (10 + 14 * (1 - this.hbT / .2)));
      // 손 목표가 한 프레임에 크게 바뀌면(스프롤 시작에 0.8m 아래로) 스프링이 첫 순간에 가장 세게(w²·거리) 당겨 손이 0.12 튀었다.
      // 목표가 0.2m 넘게 뛴 손은 0.12초 동안 스프링 세기를 35%에서 100%로 올린다
      { const hp = this.hjP || (this.hjP = [this.tp.h[0].clone(), this.tp.h[1].clone()]), ht = this.hjT || (this.hjT = [0, 0]);
        for (let i = 0; i < 2; i++) { if (!this.gr && !this.strike && hp[i].distanceToSquared(this.tp.h[i]) > .04) ht[i] = .12; hp[i].copy(this.tp.h[i]); ht[i] -= dt;
          if (ht[i] > 0 && !this.strike && wl[i] !== Infinity) wl[i] *= .35 + .65 * (1 - ht[i] / .12); } }
      if (this.wasRag) { this.pv.zero(); this.wasRag = false; }
      this.kneeGive(dt);
      // 스피닝 백 피스트가 도는 중에 맞아 끊기면 뒤로 뻗은 손이 가드 자리로 곧장 오느라 어깨를 12cm로 스쳐 팔꿈치가 휙 넘어갔다: 0.36초 동안 가슴 앞쪽으로 25cm까지 둘러 오게 한다
      { const q = this.strike; if (q) this.pSb = q.d.s360 && q.d.limb === 'h' && !(q.ph === 2 && q.r > .6) ? q : null; else if (this.pSb) { this.sbC = { t: 0, i: this.pSb.li }; this.pSb = null; }
        const c = this.sbC; if (c) { c.t += dt; if (c.t >= .36 || q || this.state !== 'stand') this.sbC = null; else { const A = this.J, l = _kg1.subVectors(A[J.SHL], A[J.SHR]).setY(0).normalize(); this.tp.h[c.i].addScaledVector(_kg2.set(-l.z, 0, l.x), .25 * Math.sin(PI * c.t / .36) ** 2); } } }
      this.nkT = Math.max(0, (this.nkT || 0) - dt); springPose(this.pose, this.pv, this.tp, w, wl, dt, this.nkT > 0 ? w * 1.2 * lerp(1, 4, sstep(this.nkT / .2)) : 0);
      // 밀린 글러브가 자기 얼굴 속으로 들어가지 않게 한다(글러브는 손목에서 앞으로 10cm까지의 선, 머리 중심에서 11cm). 헤드킥을 막으면 5cm까지 볼에 묻혔다.
      // 0.06초에 걸쳐 건다: 막는 첫 프레임에 다 걸리면 앞손이 맞은 쪽과 반대로 3cm 튀어 나갔다가 돌아왔다
      if (this.gdk && this.state === 'stand' && this.gk > 0) for (let i = 0; i < 2; i++) {
        if (this.strike && this.strike.d.limb === 'h' && this.strike.li === i || this.gdk[i].p.lengthSq() < 1e-6) { this.gdk[i].w = 0; continue; }
        const B = this.J, h = this.pose.h[i], hd = _gk3.copy(B[J.HEAD]).multiplyScalar(2).sub(this.Jp[J.HEAD]), ax = _gk1.subVectors(B[HA_IDX[i]], B[EL_IDX[i]]).normalize(), v = _gk2.subVectors(h, hd); v.addScaledVector(ax, clamp(-v.dot(ax), -.01, .097));
        const l = v.length(), m = .11, k = .02, q = m - l, kw = (this.gdk[i].w = Math.min(1, (this.gdk[i].w || 0) + dt / .06)) * Math.min(1, this.gdk[i].p.length() / .02) * sstep(Math.min(1, this.gk)); if (q > 0 && l > .02) h.addScaledVector(v, (q - k * (1 - Math.exp(-q / k))) / l * kw);
      }
      // 태클이 막혀 꿇는 동안 발 목표는 엉덩이가 내려오는 만큼 앞으로 당겨지는데(무릎이 앞 바닥에 꿇을 자리), 느린 스프링으로 따라가는 발이
      // 0.25m 뒤처져 무릎이 앞으로 못 꿇고 옆으로 0.47m 벌어졌다가 0.5초 동안 바닥을 미끄러져 모였다. 스프링을 거친 발에도 같은 한계를 건다.
      // 엉덩이가 이미 낮을 때 막히면 한계가 처음부터 걸려 발이 한 프레임에 당겨지므로 막힌 뒤 0.16초에 걸쳐 건다
      // 한계는 지금 엉덩이 높이가 아니라 다 내려왔을 때 높이(목표 골반 높이)로 잡는다: 지금 높이로 잡으면 무릎이 엉덩이 밑 바닥에 먼저 닿은 뒤
      // 엉덩이가 내려오는 만큼 바닥을 0.3~0.5m 미끄러져 앞으로 나갔다. 처음부터 꿇을 자리로 발을 옮겨 무릎이 그 자리로 내려앉게 한다
      // 한 프레임에 당기는 양은 1.2cm(초속 0.72m)까지만: 태클 중에 이미 바닥에 꿇은 무릎이 엉덩이가 내려오는 만큼 한꺼번에 끌려와 초속 9m로 미끄러졌다
      this.skT = this.state === 'stuffed' ? (this.skT || 0) + (dt || 1 / 60) : 0;
      if (this.state === 'stuffed') for (let i = 0; i < 2; i++) {
        const H = this.J[HIP_IDX[i]], fw = fwdV(this.yaw, _f2), hy = Math.min(H.y, this.tp.pel.y + H.y - this.J[J.PEL].y), a = Math.sqrt(Math.max(0, DIM.th * DIM.th - Math.pow(Math.max(0, hy - .07), 2))), f = this.pose.f[i];
        const rel = (f.x - H.x) * fw.x + (f.z - H.z) * fw.z, mn = a - DIM.sh * .96; if (rel < mn) { f.addScaledVector(fw, Math.min((mn - rel) * sstep(this.skT / .16), .012)); const v = this.pv.f[i], vr = v.dot(fw); if (vr < 0) v.addScaledVector(fw, -vr); }
      }
      // 목표만 어깨 구 밖에 두면, 가드(어깨 위)에서 상대 가슴(어깨 앞 아래)으로 내려가는 손의 이동 경로가 어깨 17cm까지 붙어 팔꿈치가 뒤집혔다.
      // 스프링을 거친 손에도 같은 제한(예측 어깨에서 0.26m, 앞·아래 고정 방향으로 밀기)을 건다
      // 다른 상태(그라운드 하위에서 자기 어깨 쪽으로 손을 끌어당길 때 등)도 손이 어깨 7cm까지 붙어 팔꿈치가 뒤집혔다:
      // 0.18m 구 밖으로, 가슴 중심→어깨(바깥) 방향으로 민다. 이 방향은 누워 있어도 몸에 붙어 따라 돈다
      // 킥을 찰 때는 균형을 잡으려 휘두르는 뒷손이 어깨 앞을 지나며 팔이 다 접혀 팔꿈치가 튀었다(리어 킥): 0.25m로 넓힌다(펀치에 쓰면 크로스 회수가 나빠졌다)
      { const tk = !this.gr && (this.state === 'shoot' || this.state === 'stuffed' || this.state === 'sprawl'), R = tk ? lerp(this.state === 'sprawl' ? .22 : .18, .26, sstep(Math.min(1, (this.tkT = (this.tkT || 0) + (dt || 1 / 60)) / .12))) /* 처음부터 0.26이면 가드하던 손이 태클 첫 프레임에 10cm 밀려 나갔다 */ : (this.tkT = 0, this.state === 'stand' && this.strike && this.strike.d.limb === 'f' ? .25 : .18);
        const tkP = this.tkOn; this.tkOn = tk;
        for (let i = 0; i < 2; i++) {
          const shj = _f4.copy(this.J[SH_IDX[i]]).multiplyScalar(2).sub(this.Jp[SH_IDX[i]]), w = _f3.subVectors(this.pose.h[i], shj), c = w.lengthSq() - R * R;
          if (c < 0 && tk) { const u = fwdV(this.yaw, _f2).setY(-.6).normalize(), b = w.dot(u); this.pose.h[i].addScaledVector(u, -b + Math.sqrt(b * b - c));
            // 가드 자세로 어깨 위에 있던 손은 이 투영으로 구를 관통해 앞·아래로 한 프레임에 0.19m 넘어갔다(스프롤 팔꿈치 0.18): 어깨 기준 손 위치의 변화를 초속 5m로 묶는다
            const hp = this.tkH || (this.tkH = [new V3(), new V3()]), mx = 4 * Math.min(dt || 1 / 60, 1 / 30);
            if (tkP) { const dv = _f3.subVectors(this.pose.h[i], shj).sub(hp[i]), dl = dv.length(); if (dl > mx) this.pose.h[i].sub(dv.multiplyScalar(1 - mx / dl)); } }
          if (tk) _f5.subVectors(this.pose.h[i], shj), (this.tkH || (this.tkH = [new V3(), new V3()]))[i].copy(_f5);
          else if (c < 0) {
            // 딱딱한 투영은 구에 들어가는 순간 손 속도가 꺾여(크로스·클린치에서 0.3 튐) 쓰지 않는다. 경계에서 0, 기울기도 0인 양(R(1-L/R)²)만큼 더한다
            const u = _f2.subVectors(this.J[SH_IDX[i]], this.J[J.CHE]); if (u.lengthSq() < 1e-6) fwdV(this.yaw, u); u.normalize();
            // 미는 방향은 어깨→손(지름 방향)에 바깥 방향(u)을 조금 더한 것. u로만 밀면 손이 가슴 쪽에서 어깨로 다가올 때 어깨 바로 옆까지 끌려와
            // 팔이 다 접히고 팔꿈치가 한 프레임에 0.4m 뒤집혔다(하프 아래 손). 지름 방향이 정해지지 않는 어깨 바로 위에서만 u가 이긴다
            u.multiplyScalar(.05).add(w).normalize();
            const q = 1 - Math.sqrt(w.lengthSq()) / R; this.pose.h[i].addScaledVector(u, R * q * q);
          }
        } }
      // 백 스핀 킥: 몸이 프레임당 19°씩 도는데 손은 월드에서 스프링으로 따라와 자기 어깨 7~11cm 옆을 지나며 팔꿈치가 휙 돌았다(0.14~0.2m).
      // 도는 동안은 손·팔꿈치 방향을 가슴 기준 좌표로 기억해 몸과 함께 돌린다(목표도 가슴 기준으로 옮겨 천천히 따라간다)
      { const st = this.strike, on = this.state === 'stand' && st && st.d.path === 'back'; this.bhw = clamp((this.bhw || 0) + (on ? 1 : -1) * (dt || 1 / 60) / (on ? .08 : .2), 0, 1);
        const M = this.bhm || (this.bhm = [new V3(), new V3(), new V3(), new V3()]), q = _hkA.copy(this.pose.pq).multiply(this.pose.sp), t = _hkB.copy(this.tp.pq).multiply(this.tp.sp);
        if (this.bhw > 0 && this.state === 'stand') { const w = sstep(this.bhw), k = 1 - Math.exp(-(dt || 1 / 60) * 3), qi = _hkC.copy(q).conjugate(), ti = _hkD.copy(t).conjugate();
          for (let i = 0; i < 2; i++) {
            const sx = i ? -DIM.shX : DIM.shX, S = _f2.set(sx, DIM.spine + DIM.shY, -.02).applyQuaternion(q).add(this.pose.pel), T = _f3.set(sx, DIM.spine + DIM.shY, -.02).applyQuaternion(t).add(this.tp.pel);
            if (!this.bhOn) { M[i].subVectors(this.pose.h[i], S).applyQuaternion(qi); M[2 + i].copy(this.pose.ep[i]).applyQuaternion(qi); }
            else { M[i].lerp(_f4.subVectors(this.tp.h[i], T).applyQuaternion(ti), k); M[2 + i].lerp(_f4.copy(this.tp.ep[i]).applyQuaternion(ti), k); }
            this.pose.h[i].lerp(_f4.copy(M[i]).applyQuaternion(q).add(S), w); _f4.copy(M[2 + i]); if ((i ? -1 : 1) !== this.stance) _f4.x += (i ? -1 : 1) * BSKO; /* 뒷팔 팔꿈치는 바깥으로: 도는 동안 위팔이 몸통에 5cm 묻혔다 */ this.pose.ep[i].lerp(_f4.applyQuaternion(q).addScaledVector(UPV, -BSKE), w); }
          this.bhOn = true;
        } else this.bhOn = false; }
      // 팔이 닿지 않는 곳(잡기를 헛치면 어깨 앞 0.9m)에 남은 손은 팔 길이 근처로 당겨 둔다: 화면에서는 팔이 다 펴진 채 굳어 있다가 다음 동작에서 한 프레임에 접혔다(팔꿈치 0.19m)
      if (!this.gr && !(this.strike && this.strike.d.limb === 'h') && (this.state === 'stand' || this.state === 'hit')) for (let i = 0; i < 2; i++) {
        const w = _f3.subVectors(this.pose.h[i], this.J[SH_IDX[i]]), L = w.length(); if (L <= .6) continue; w.multiplyScalar(1 / L); this.pose.h[i].addScaledVector(w, .6 - L);
        const v = this.pv.h && this.pv.h[i], vr = v ? v.dot(w) : 0; if (vr > 0) v.addScaledVector(w, -vr); }
      // 거두는 발도 같다: 찰 때 다리 길이 너머로 나간 발 스프링이 돌아오는 3~4프레임 동안 다리가 다 펴진 채 걸려 있다가 한꺼번에 풀려 접혔다(리드 하이킥이 맞은 뒤 발 81mm)
      if (this.state === 'stand' && this.strike && this.strike.d.limb === 'f' && this.strike.ph === 2) { const i = this.strike.li, w = _f3.subVectors(this.pose.f[i], this.J[HIP_IDX[i]]), L = w.length();
        if (L > .91) { w.multiplyScalar(1 / L); this.pose.f[i].addScaledVector(w, (.91 - L) * kexp(42, dt)); const v = this.pv.f[i], vr = v.dot(w); if (vr > 0) v.addScaledVector(w, -vr); } }
      // 발도 같다: 그라운드 하위에서 스프링을 거친 발이 자기 엉덩이 0.1m까지 붙어 지나가자 다리가 다 접혀 무릎이 한 프레임에 0.45m 돌았다.
      // 예측 엉덩이에서 0.25m 구 밖으로, 엉덩이→발(지름) 방향에 골반→엉덩이(바깥) 방향을 조금 더해 민다
      if (this.state === 'grapple') for (let i = 0; i < 2; i++) {
        const R = .25, hj = _f4.copy(this.J[HIP_IDX[i]]).multiplyScalar(2).sub(this.Jp[HIP_IDX[i]]), w = _f3.subVectors(this.pose.f[i], hj);
        if (w.lengthSq() >= R * R) continue;
        const u = _f2.subVectors(this.J[HIP_IDX[i]], this.J[J.PEL]); if (u.lengthSq() < 1e-6) u.set(0, -1, 0); u.normalize().multiplyScalar(.05).add(w).normalize();
        const q = 1 - Math.sqrt(w.lengthSq()) / R; this.pose.f[i].addScaledVector(u, R * q * q);
      }
      // 그라운드·클린치에서는 발이 스프링 목표를 그대로 따라가 바닥을 미끄러졌다(포지션 전환이 끝난 뒤 남은 0.3m를 끌려가며 발 3m/s, 무릎 5m/s).
      // 바닥에 닿은 발은 그 자리에 둔다. 몸이 움직여 원래 가야 할 곳과 12cm 넘게 벌어지면(다른 발이 딛는 중이면 25cm) 0.2초에 걸쳐 들었다 내려 딛는다.
      // 스프링 상태는 건드리지 않고 자세를 풀 때만 바꿔 넣는다(덮어쓰면 스프링 속도가 쌓였다가 딛는 순간 튄다)
      const fp = this.state === 'grapple' && !this.jb ? this.footPlant(dt) : null;
      if (!fp && this.fpS) for (const st of this.fpS) { st.on = false; st.s = -1; } // 넘어지는 동안 묵은 디딘 자리가 남아 있으면 끝나는 순간 발이 넘어지기 전 자리로 1.4m 튀었다
      // 꿇은 무릎도 바닥을 쓸고 다녔다(전환 뒤 1.8초에 무릎마다 0.5m 남짓). 바닥에 닿은 무릎은 무릎이 꺾이는 방향을 디딘 자리 쪽으로 돌려
      // 뼈 길이 때문에 어쩔 수 없는 만큼만 움직이게 한다(엉덩이가 옆으로 움직이면 무릎을 축으로 돈다). 자세가 무릎을 크게 다른 쪽으로 보내려 하면 놓는다
      const kpk = this.state === 'grapple' && !this.jb ? this.kneePlant(dt) : null;
      if (!kpk && this.kpS) for (const st of this.kpS) st.on = false;
      // 돌려차기 디딤 무릎, 펀치에서 비트는 발의 무릎: 무릎이 꺾이는 방향의 기억(swm)은 월드 기준이라 발이 빨리 돌면 무릎이 뒤처졌다(차고 거둘 때 무릎이 발끝에서 41°까지 비틀렸다).
      //   발끝이 도는 만큼 기억도 같이 돌린다(→ 18°). 킥이 끝나면 0.15초에 걸쳐 푼다
      { const st = this.strike, m = this.sfy || (this.sfy = { i: 0, a: null, w: 0 });
        const pn = st && st.d.limb === 'h' && (st.d.chain || st.d.path === 'hook' || st.d.path === 'upp'); // 펀치는 치는 쪽 발이 돈다
        if (st && !st.d.s360 && (pn || st.d.path === 'kick')) { const n = pn ? st.li : 1 - st.li; if (m.i !== n) { m.i = n; m.a = null; } m.w = 1; } else m.w = Math.max(0, m.w - dt / .15);
        if (m.w > 0 && this.state === 'stand') { const td = this.pose.td[m.i], y = Math.atan2(td.x, td.z); if (m.a != null) this.swm.sw[2 + m.i].applyAxisAngle(UPV, Math.atan2(Math.sin(y - m.a), Math.cos(y - m.a)) * m.w); m.a = y; } else m.a = null; }
      // 도는 기술의 뒷다리도 같다: 몸째 도는 동안 무릎이 목표보다 60° 가까이 뒤처져 발이 안으로 35~39° 꺾인 채 끌려왔다. 앞다리는 지금도 발과 맞아 그대로 둔다(같이 돌리면 오히려 앞서 나갔다)
      { const st = this.strike; if (st && st.d.s360 && this.state === 'stand') { const n = this.stance > 0 ? 1 : 0, td = this.pose.td[n], y = Math.atan2(td.x, td.z); if (this.sfr != null) this.swm.sw[2 + n].applyAxisAngle(UPV, Math.atan2(Math.sin(y - this.sfr), Math.cos(y - this.sfr)) * (st.d.limb === 'h' ? 1 : .4)); this.sfr = y; } else this.sfr = null; }
      this.swm.gr = this.state === 'grapple'; if (this.swm.gr) this.swm.hf = null; solvePose(this.pose, this.J, this.swm);
      if (fp) for (let i = 0; i < 2; i++) this.pose.f[i].copy(fp[i]);
      if (kpk) this.kneePlantPost(kpk, dt);
      if (this.state === 'grapple') this.grappleHitSnap();
      if (this.jb) {
        const jb = this.jb; jb.t = jb.ext != null ? jb.dur : jb.t + dt; jb.lag = 0; const u = jb.t / jb.dur;
        if (jb.fall) {
          // 테이크다운: 선 자세 그대로 발목(축)을 중심으로 넘어지는 호를 그린 뒤, 후반에 누운 자세로 섞는다
          const fa = jb.fall, a = sstep(Math.min(1, u / .62)), w = sstep(clamp((u - .38) / .62, 0, 1));
          _fq.setFromAxisAngle(fa.axis, fa.ang * a);
          const F = fa.td ? this.tdFrom(fa, u) : jb.from;
          // 들어오던 속도를 바로 끊지 않는다: 거는 쪽은 0.06초 시간상수로 감속하며 밀고 들어가고, 당하는 쪽은 그만큼 밀려난다
          const dr = _fdr.set(0, 0, 0);
          if (fa.td && fa.td.v0) {
            const tau = .06, v = fa.td.v0;
            if (fa.td.att) dr.copy(v).multiplyScalar(tau * (1 - Math.exp(-jb.t / tau)));
            else dr.copy(v).multiplyScalar(tau * .6 * sstep(Math.min(1, u / .35)));
          }
          for (let i = 0; i < NJ; i++) {
            _fv.copy(F[i]).sub(fa.piv).applyQuaternion(_fq).add(fa.piv).addScaledVector(fa.mv, a).add(dr);
            if (jb.v0) _fv.addScaledVector(jb.v0[i], JVT * (1 - Math.exp(-jb.t / JVT)) * (1 - sstep(jb.t / JVR)));
            if (_fv.y < .04) _fv.y = .04;
            _FT[i].copy(_fv);
          }
          if (fa.td) this.tdHands(fa, u);
          if (fa.td && fa.td.att) this.tdPush(fa.td.o, u);
          jbArmRel(this.J, _FT, 0);
          for (let i = 0; i < NJ; i++) this.J[i].lerpVectors(_FT[i], this.J[i], w);
          jbArmRel(this.J, _FT, 1, w);
        } else {
          const h = jb.hold, w = sstep(h ? (u - h) / (1 - h) : u);
          const rise = jb.rise;
          const pol = !rise && jb.pol; // 다운(래그돌)에서 덮쳐 들어가는 섞기: 다리는 엉덩이 기준 원기둥 좌표로 섞는다(아래). 선 자세에서 들어갈 때 쓰면 하프 아래 무릎이 0.10 → 0.19로 커졌다
          if (pol) for (const j of LEG_POL) _FTG[j].copy(this.J[j]);
          if (!rise) jbArmRel(this.J, jb.from, 0);
          // 발 디딤: 바닥에 있던 발이 바닥의 다른 곳으로 가야 하면 위치를 곧장 섞어서 발이 바닥을 미끄러졌다(바닥에서 일어설 때 1.1m를 0.5초에 4m/s로).
          // 멀리 가야 하는 발부터 한 발씩 들어 옮겨 딛는다(앞 발은 섞기 5~60%, 뒤 발은 40~95%에 걸쳐)
          const st = !rise ? (this.jbSt || (this.jbSt = [new V3(), new V3(), new V3(), new V3()])) : null;
          if (st) for (let i = 0; i < 2; i++) { st[i * 2].copy(this.J[FT_IDX[i]]); st[i * 2 + 1].copy(this.J[TOE_IDX[i]]); }
          if (jb.kn) this.kneelRise(jb, dt || 1 / 60);
          else if (rise) this.risePose(jb, clamp(u, 0, 1), dt || 1 / 60);
          else for (let i = 0; i < NJ; i++) this.J[i].lerpVectors(jb.from[i], this.J[i], w);
          if (st) {
            const ww = clamp(h ? (u - h) / (1 - h) : u, 0, 1);
            // 디딜 발과 순서는 섞기 첫 프레임에 정해 둔다(매 프레임 다시 재면 거리가 문턱을 오가며 발이 디딤과 섞기 사이를 건너뛰었다, 0.21m)
            if (!jb.stp) { const D = [0, 1].map(i => { const A = jb.from[FT_IDX[i]], B = st[i * 2]; return A.y < .12 && B.y < .12 ? Math.hypot(B.x - A.x, B.z - A.z) : 0; });
              jb.stp = D.map((d, i) => d < .15 ? -1 : d >= D[1 - i] ? .05 : .4); jb.stD = D; }
            for (let i = 0; i < 2; i++) {
              const s0 = jb.stp[i]; if (s0 < 0) continue;
              const ws = sstep((ww - s0) / .55), lift = Math.sin(PI * ws) * Math.min(.12, .05 + .06 * jb.stD[i]);
              for (let k = 0; k < 2; k++) { const j = k ? TOE_IDX[i] : FT_IDX[i]; this.J[j].lerpVectors(jb.from[j], st[i * 2 + k], ws); this.J[j].y += lift; }
            }
          }
          // 다운(래그돌)에서 덮쳐 그라운드로 들어갈 때 바닥에 뻗은 다리와 무릎 세운 그라운드 다리 사이를 위치로 곧장 섞으면 발이 엉덩이 0.2m 옆을 지나가
          //   다 접힌 무릎이 한 프레임에 0.2~0.5m 돌았다(사이드 아래 무릎 0.51). 무릎·발을 엉덩이 기준 원기둥 좌표(수직축 둘레 각도, 수평 거리, 높이)로 섞어 엉덩이 둘레를 돌게 한다.
          //   걸음으로 옮겨 딛는 발은 그 진행도와 들어 올림을 그대로 쓴다
          if (pol) { const ww = clamp(h ? (u - h) / (1 - h) : u, 0, 1);
            for (let i = 0; i < 2; i++) {
              const H = this.J[HIP_IDX[i]], fH = jb.from[HIP_IDX[i]], tH = _FTG[HIP_IDX[i]], s0 = st && jb.stp ? jb.stp[i] : -1;
              const p = s0 >= 0 ? sstep((ww - s0) / .55) : w, lift = s0 >= 0 ? Math.sin(PI * p) * Math.min(.12, .05 + .06 * jb.stD[i]) : 0;
              const F = this.J[FT_IDX[i]], K = this.J[KN_IDX[i]], T = this.J[TOE_IDX[i]];
              jbCyl(_fpa.subVectors(jb.from[KN_IDX[i]], fH), _fpb.subVectors(_FTG[KN_IDX[i]], tH), p, K, jb, i * 2).add(H);
              jbCyl(_fpa.subVectors(jb.from[FT_IDX[i]], fH), _fpb.subVectors(_FTG[FT_IDX[i]], tH), p, F, jb, i * 2 + 1).add(H); F.y = Math.max(.04, F.y + lift);
              T.copy(F).add(_fpa.subVectors(jb.from[TOE_IDX[i]], jb.from[FT_IDX[i]]).lerp(_fpb.subVectors(_FTG[TOE_IDX[i]], _FTG[FT_IDX[i]]), p)); if (T.y < .03) T.y = .03;
            } }
          if (!rise) jbArmRel(this.J, jb.from, 1, w);
          if (!rise && jb.v0) { const q = JVT * (1 - Math.exp(-jb.t / JVT)) * (1 - sstep(jb.t / JVR)); for (const i of LIMB_J) { if (pol && LEG_POL.includes(i)) continue; this.J[i].addScaledVector(jb.v0[i], q); if (this.J[i].y < .04) this.J[i].y = .04; } }
          // 붙잡고 있는 동안 손을 서서히 놓는다: 손이 가슴 쪽으로 20%까지(팔꿈치는 절반) 당겨진다
          // 붙잡기가 끝나는 순간 당김을 0으로 끊으면 손이 한 프레임에 20% 되돌아가 튀었다(서브미션 승리 0.5초 뒤 팔 0.16): 섞이는 만큼 서서히 줄인다
          if (h) { const r = u < h ? .2 * u / h : .2 * (1 - w); if (r > 0) { for (const j of [J.HAL, J.HAR]) this.J[j].lerp(jb.from[J.CHE], r); for (const j of [J.ELL, J.ELR]) this.J[j].lerp(jb.from[J.CHE], r * .5); } }
        }
        // 두 자세를 위치로 섞으면 팔다리 길이가 늘었다 줄었다 한다(최대 33cm): 섞은 뒤 뼈 길이와 관절 제한을 다시 맞춘다
        // 섞기가 끝나면(u=1) 이 보정이 없는 자세로 바로 넘어가므로, 끝 30% 동안 보정 전 관절 쪽으로 서서히 되돌려 끝 프레임에서 튀지 않게 한다
        const Jn = this.J, rb = jb.fall ? 0 : sstep(clamp((u - .7) / .3, 0, 1));
        if (rb > 0) for (const j of LIMB_J) _FT[j].copy(Jn[j]);
        const refit = () => { for (let i = 0; i < 2; i++) {
          // 무릎 꿇은 자세에서 넘어가면 무릎·발이 바닥 밑으로 돌아가 바닥 높이로 잘리며 다리가 바닥에 짓눌리고, 발이 엉덩이 5~20cm까지 붙었다.
          // 엉덩이→발 축이 너무 짧아 방향이 돌고, 다 접힌 무릎이 그 축을 따라 돌다 한 프레임에 0.42m 뒤집혔다(싱글렉 하프).
          // 넘어질 때는 엉덩이에서 0.25m 구 안의 발을, 처음 자세의 엉덩이→발 바닥 방향(섞는 동안 바뀌지 않음)으로 부드럽게(R·q²) 밀어낸다
          if (jb.fall) { const Fo = Jn[FT_IDX[i]], q = Math.max(0, 1 - Fo.distanceTo(Jn[HIP_IDX[i]]) / .25);
            if (q > 0) { const d = _fc3.subVectors(jb.from[FT_IDX[i]], jb.from[HIP_IDX[i]]).setY(0); if (d.lengthSq() < 1e-4) fwdV(this.yaw, d); d.normalize().multiplyScalar(.25 * q * q); Fo.add(d); Jn[TOE_IDX[i]].add(d); } }
          // 넘어지는 자세와 그라운드 자세가 발을 엉덩이 반대편에 두면, 섞는 발이 엉덩이를 관통해 지나가며 위의 밀기가 한 프레임에 0.25m 뒤집혔고
          // 무릎도 따라 반대편으로 0.45m 넘어갔다(싱글렉 후반). 엉덩이 기준 발 위치의 변화를 초속 6m로 묶는다(보통 넘어짐은 3m/s 안이다)
          // 일어설 때도 같다: 백에서 무릎 세우고 앉아 있다가 뒤로 돌아 일어나면 발이 엉덩이 옆을 지나며 0.34m 건너뛰었다(24m/s)
          if (jb.fall || jb.rise) { const H = Jn[HIP_IDX[i]], Hp = this.Jp[HIP_IDX[i]], Fo = Jn[FT_IDX[i]], Fp = this.Jp[FT_IDX[i]], mx = ((jb.rise ? 5 : 6) + (jb.v0 ? Math.max(0, jb.v0[FT_IDX[i]].length() - 6) * Math.exp(-jb.t / JVT) : 0)) * Math.min(dt || 1 / 60, 1 / 30);
            const dv = _fc3.subVectors(Fo, H).sub(_fc4.subVectors(Fp, Hp)), dl = dv.length();
            if (dl > mx && Fp.lengthSq() > 0) { dv.multiplyScalar(1 - mx / dl); if (jb.rise) jb.lag = Math.max(jb.lag || 0, dl - mx); Fo.sub(dv); Jn[TOE_IDX[i]].sub(dv); if (Fo.y < .04) { const e = .04 - Fo.y; Fo.y += e; Jn[TOE_IDX[i]].y += e; } } }
          refitLeg(Jn[HIP_IDX[i]], Jn[KN_IDX[i]], Jn[FT_IDX[i]], Jn[TOE_IDX[i]], jb.rise ? null : Jn, i ? -1 : 1); // 일어서기는 무릎 방향을 자세에서 직접 정하므로 고관절 제한으로 비틀지 않는다(제한에 걸려 무릎이 0.3m 돌았다)
          _fv.addVectors(Jn[SH_IDX[i]], Jn[HA_IDX[i]]).multiplyScalar(.5).negate().add(Jn[EL_IDX[i]]);
          if (_fv.lengthSq() < 1e-8) _fv.set(0, -1, 0);
          // 덮치기 섞기: 섞인 팔꿈치가 어깨 뒤(손 반대편)에 있으면 팔꿈치 방향(_fv)이 어깨-손 축과 거의 평행해 축 수직 성분이 작고(0.09m),
          //   한 프레임에 뒤집혀 팔꿈치가 0.26~0.34 튀었다. 수직 성분이 0.1m + 방향 길이의 절반보다 작은 만큼 직전 프레임(최종) 팔꿈치 방향을 쓴다
          if (jb.pol && this.Jp[EL_IDX[i]].lengthSq() > 0) {
            const ax = _fkp1.subVectors(Jn[HA_IDX[i]], Jn[SH_IDX[i]]), al = ax.length();
            if (al > 1e-4) { ax.multiplyScalar(1 / al); const pr = _fkp2.copy(_fv).addScaledVector(ax, -_fv.dot(ax)), L = pr.length(), R = .1 + .5 * _fv.length(), w = 1 - sstep(L / R);
              if (w > 0) { const pp = _fkp3.subVectors(this.Jp[EL_IDX[i]], _fc3.addVectors(this.Jp[SH_IDX[i]], this.Jp[HA_IDX[i]]).multiplyScalar(.5)); pp.addScaledVector(ax, -pp.dot(ax)); const pl = pp.length();
                if (pl > 1e-4) _fv.addScaledVector(pr, -w).addScaledVector(pp, w * Math.max(L, R) / pl); } } }
          _fc2.copy(Jn[HA_IDX[i]]);
          // 넘어지며 상대 어깨를 밀던 손이 그라운드 자세로 섞일 때 어깨 기준 초속 8m로 어깨 0.23m 옆을 지나가, 어깨-손 축이 한 프레임에 50° 돌며 팔꿈치가 0.23m 튀었다(가드 하위).
          // 발처럼 어깨 기준 손 위치의 변화를 초속 5m로 묶는다
          // 넉다운에서 일어설 때(rise)도 누운 팔에서 가드로 손이 어깨 앞을 휙 지나가 팔꿈치가 튀었다(Jolt 래그돌 가속 0.22~0.27): 같이 묶는다
          if ((jb.fall || jb.rise || jb.pol) && this.Jp[HA_IDX[i]].lengthSq() > 0) { /* 덮치기(pol)도 래그돌의 펼친 팔에서 섞는다(아래 선수 팔꿈치 0.32) */ const mx = (5 + (jb.ext || 0) * 30 /* 섞기가 끝난 뒤에도 손이 못 따라오면(넘어뜨리자마자 엘보) 점점 빨리 따라간다: 0.4초 뒤에 남은 0.45m를 한 프레임에 건너뛰었다 */ + (jb.v0 ? Math.max(0, jb.v0[HA_IDX[i]].length() - 5) * Math.exp(-jb.t / JVT) : 0)) * Math.min(dt || 1 / 60, 1 / 30), dv = _fc3.subVectors(_fc2, Jn[SH_IDX[i]]).sub(_fc4.subVectors(this.Jp[HA_IDX[i]], this.Jp[SH_IDX[i]])), dl = dv.length();
            if (dl > mx) { jb.lag = Math.max(jb.lag, dl - mx); _fc2.sub(dv.multiplyScalar(1 - mx / dl)); } }
          // 섞는 동안 손이 자기 어깨 바로 앞을 지나가면(백에서 일어설 때 3cm) 다 접힌 팔의 팔꿈치가 한 프레임에 뒤집혔다(가속 0.36).
          // 어깨 0.3m 안에서는 손을 아래팔 방향(섞인 팔꿈치→손, 매끄럽게 움직인다)으로 부드럽게 밀어낸다
          { const q = Math.max(0, 1 - _fc2.distanceTo(Jn[SH_IDX[i]]) / .3); if (q > 0) { const d = _fc3.subVectors(_fc2, Jn[EL_IDX[i]]); if (d.lengthSq() > 1e-6) _fc2.addScaledVector(d.normalize(), .3 * q * q * (jb.rise ? sstep(jb.t / .3) : jb.fall ? sstep(Math.min(1, jb.t / GIN)) : 1)); } } // 일어설 때는 서서히: 접힌 채 누워 있던 팔이 첫 프레임에 밀려 팔꿈치가 튀었다(다운 0.11m, 그라운드에서 일어날 때 0.1~0.2m)
          // 그라운드가 풀려 일어설 때 손이 위로 딸려 갔다가 매트를 짚으러 한 프레임에 방향을 꺾었다(사이드 아래 0.1m). 어깨 기준 손의 가속을 180m/s²로 묶고, 닿기 전에 미리 줄인다
          if (jb.rise && !jb.kd && this.Jp[HA_IDX[i]].lengthSq() > 0) {
            const d = Math.min(dt || 1 / 60, 1 / 30), S0 = Jn[SH_IDX[i]], H = jb.hs || (jb.hs = [null, null]), h = H[i] || (H[i] = { p: this.Jp[HA_IDX[i]].clone().sub(this.Jp[SH_IDX[i]]), v: new V3() });
            const q = _fc3.subVectors(_fc2, S0).sub(h.p), L = q.length(), vd = Math.min(6, L / d, Math.sqrt(360 * L) * .7);
            if (L > 1e-5) q.multiplyScalar(vd / L); q.sub(h.v); const l = q.length(), m = 180 * d; if (l > m) q.multiplyScalar(m / l);
            h.v.add(q); h.p.addScaledVector(h.v, d); _fc2.copy(S0).add(h.p); jb.lag = Math.max(jb.lag, Math.max(0, L - vd * d - .02));
          }
          twoBone(Jn[SH_IDX[i]], _fc2, DIM.up, DIM.fo, _fv, Jn[EL_IDX[i]], Jn[HA_IDX[i]], null, 0, 0, jb.rise ? .001 + .049 * sstep(jb.t / .3) : .05); // 부드러운 펴짐: 다 펴진 팔(0.626m)이 한 프레임에 0.556m로 굽으며 팔꿈치가 0.14m 튀어나왔다(테이크다운 거는 쪽)
        } };
        refit();
        // 되돌린 위치를 목표·폴로 한 번 더 맞춰 뼈 길이를 지킨다(u=1이면 보정 전 자세 그대로가 된다)
        if (rb > 0) { for (const j of LIMB_J) Jn[j].lerp(_FT[j], rb); refit(); }
        // 테이크다운으로 넘어가는 동안 손이 어깨 가까이를 지나며 팔꿈치가 어깨-손 축 반대편으로 한 프레임에 0.4m 뒤집혔다(물러나는 상대에게 싱글렉).
        // 팔꿈치가 축 둘레에서 도는 각도를 스프링(고유진동수 16)으로 잇는다
        if (jb.fall) { const E = jb.el || (jb.el = [{ p: new V3(), v: 0, on: false }, { p: new V3(), v: 0, on: false }]), d = Math.min(dt || 1 / 60, 1 / 30);
          for (let i = 0; i < 2; i++) { const e = E[i], sh = Jn[SH_IDX[i]], ha = Jn[HA_IDX[i]], el = Jn[EL_IDX[i]], ax = _fc3.subVectors(ha, sh), al = ax.length(); if (al < 1e-4) continue; ax.multiplyScalar(1 / al);
            const t = _fc4.subVectors(el, sh);
            // 손은 어깨에서 0.24m 안으로 들이지 않고, 어깨에서 본 손 방향은 초당 9rad까지만 돌린다(어깨를 뚫고 지나가는 대신 둘레로 돌아간다)
            const pd = _fc5.subVectors(this.Jp[HA_IDX[i]], this.Jp[SH_IDX[i]]); let L = Math.max(al, .24 + .5 * Math.max(0, al - .12)); if (L > al && al > .36) L = al; if (L > al) L = lerp(al, L, sstep(Math.min(1, jb.t / GIN)));
            if (pd.lengthSq() > 1e-6) { pd.normalize(); const an = Math.acos(clamp(pd.dot(ax), -1, 1)), mx = 9 * d;
              if (an > mx) { const cr = _fc2.crossVectors(pd, ax); if (cr.lengthSq() < 1e-6) cr.crossVectors(pd, UPV); if (cr.lengthSq() < 1e-6) cr.set(1, 0, 0); ax.copy(pd).applyAxisAngle(cr.normalize(), mx); jb.lag = Math.max(jb.lag || 0, (an - mx) * .2); } }
            if (L < .6) ha.copy(sh).addScaledVector(ax, L);
            t.addScaledVector(ax, -t.dot(ax)); const m = L / 2, r = L < .6 ? Math.sqrt(Math.max(0, DIM.up * DIM.up - m * m)) : t.length();
            if (t.lengthSq() < 1e-6) t.copy(e.p); 
            if (!e.on) { e.on = true; e.p.addVectors(this.Jp[SH_IDX[i]], this.Jp[HA_IDX[i]]).multiplyScalar(.5).negate().add(this.Jp[EL_IDX[i]]); }
            e.p.addScaledVector(ax, -e.p.dot(ax)); if (e.p.lengthSq() < 1e-6) e.p.copy(t); if (e.p.lengthSq() < 1e-6) continue; e.p.normalize();
            let an = Math.atan2(_fc5.crossVectors(e.p, t).dot(ax), e.p.dot(t)); if (Math.abs(an) > 2.4 && e.v * an < 0) an -= Math.sign(an) * TAU;
            const W = 16; e.v = (e.v + W * W * an * d) / (1 + 2 * W * d); e.p.applyAxisAngle(ax, e.v * d);
            el.copy(sh).addScaledVector(ax, m).addScaledVector(e.p, r); const left = Math.abs(an - e.v * d) * r; if (left > .03) jb.lag = Math.max(jb.lag || 0, left); } }
        // 다리를 다시 맞추면 발목 각도·바닥 제한 때문에 발끝 방향이 한 프레임에 뒤집힐 수 있다(쓰러졌다 일어서는 첫 프레임 발끝 0.21).
        // 쓰러진 동안처럼 지난 프레임 발끝 방향에서 초당 12rad까지만 돌린다
        for (let i = 0; i < 2; i++) {
          const Fo = Jn[FT_IDX[i]], To = Jn[TOE_IDX[i]], p = _f1.subVectors(this.Jp[TOE_IDX[i]], this.Jp[FT_IDX[i]]), c = _f2.subVectors(To, Fo), lp = p.length(), lc = c.length();
          if (lp < 1e-5 || lc < 1e-5) continue; p.multiplyScalar(1 / lp); c.multiplyScalar(1 / lc);
          const ang = Math.acos(clamp(p.dot(c), -1, 1)), mx = 12 * Math.min(dt || 1 / 60, 1 / 30);
          if (ang <= mx) continue;
          const ax = _f3.crossVectors(p, c); if (ax.lengthSq() < 1e-8) ax.crossVectors(p, _f4.subVectors(Fo, Jn[KN_IDX[i]])); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0);
          p.applyQuaternion(_fq.setFromAxisAngle(ax.normalize(), mx)); To.copy(Fo).addScaledVector(p, DIM.toe); if (To.y < .01) To.y = .01;
        }
        // 넘어질 때·일어설 때 손은 어깨 기준 초속 5m로 묶여 목표보다 뒤처질 수 있다. 그대로 섞기를 끝내면 남은 거리를 한 프레임에 따라잡아
        // 손이 0.39m 튀었다(테이크다운으로 사이드 위에 자리 잡는 순간, 섞기 98%에서 손이 목표 0.48m 뒤). 손이 따라잡을 때까지 마지막 자세로 최대 0.4초 더 섞는다
        if (jb.t >= jb.dur) { if ((jb.fall || jb.rise) && jb.lag > .02 && (jb.ext = (jb.ext || 0) + dt) < .4) {} else this.jb = null; }
      }
    }
    // 무릎이 엉덩이-발목 축을 중심으로 초당 900°보다 빨리 돌지 않게 한다(폴 뒤집힘으로 무릎이 반대편으로 튀는 것 방지). 순간이동(리셋) 뒤엔 새로 잡는다
    // 팔꿈치도 어깨-손 축 둘레로 같은 제한을 둔다(그라운드 자세 섞기가 끝나는 순간 팔꿈치가 반대편으로 뒤집히던 것)
    if (!this.swv) this.swv = [new V3(), new V3(), new V3(), new V3()], this.swh = [false, false, false, false];
    if (this.J[J.PEL].distanceTo(this.Jp[J.PEL]) > .3) this.swh.fill(false);
    // 그라운드에서는 다리가 많이 접혀(엉덩이-발목 0.2m대) 무릎이 축에서 멀다: 같은 각속도라도 무릎이 크게 휘둘리므로 더 느리게 돌린다
    const mA = (this.state === 'grapple' ? 9 : 15.7) * Math.min(dt || 1 / 60, 1 / 30);
    // 쓰러져 누운 뒤(1초~)에는 30%로 돌린다: 바닥에 막혀 물리 래그돌과 어긋나 있던 무릎이 풀리며 가만히 누운 다리가 한 프레임에 7~10cm 돌았다
    const mL = this.state === 'down' ? 1 - .7 * sstep(clamp((this.downT - .7) / .4, 0, 1)) : 1;
    { // 골반 축(X=왼쪽 엉덩이 쪽, Y=위, Z=앞): refitLeg와 같은 방식
      const Jn = this.J, X = _f1.subVectors(Jn[J.HIPL], Jn[J.HIPR]).normalize(), Y = _f2.addVectors(Jn[J.HIPL], Jn[J.HIPR]).multiplyScalar(-.5).add(Jn[J.PEL]);
      Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = _f3.crossVectors(X, Y), AX = [X, Y, Z];
      // 쓰러진 상태의 발끝은 위에서 따로 회전 속도를 묶었다: 무릎 돌림 제한이 발끝까지 같이 돌리면 그 제한이 깨져 발끝이 한 프레임에 150° 돌았다
      const rg = this.state === 'down' || this.state === 'ko';
      // 다운에서 일어설 때도 40%로 돌린다: 접은 다리의 무릎이 한 번에 돌아 7cm 튀었다
      // 앞차기와 백 스핀 킥(맞은 뒤)의 차는 무릎은 제한 속도의 40%로 돌린다: 다리가 접힌 채 무릎 방향이 프레임당 15°로 돌다 딱 멈춰 0.11~0.2m 튀었다
      for (let i = 0; i < 2; i++) this.swh[i] = limitSwivel(Jn[HIP_IDX[i]], Jn[KN_IDX[i]], Jn[FT_IDX[i]], rg ? null : Jn[TOE_IDX[i]], this.swv[i], this.swh[i], this.state === 'stand' && this.strike && this.strike.li === i && (this.strike.d.path === 'back' && this.strike.ph > 0 || this.strike.d.path === 'front') ? mA * .4 : this.jb && this.jb.rise && this.jb.kd ? mA * .4 : mA * mL, AX, i ? -1 : 1);
    }
    // 무릎 돌림 제한이 무릎만 돌려, 뜬 발이 무릎이 굽는 면에서 40° 가까이 옆으로 꺾였다(발목 제한은 그 앞에서 맞춘 값이다): 발목이 뜬 만큼 발을 다시 맞춘다
    if (this.state === 'stand') for (let i = 0; i < 2; i++) {
      const H = this.J[HIP_IDX[i]], K = this.J[KN_IDX[i]], F = this.J[FT_IDX[i]], To = this.J[TOE_IDX[i]], u = sstep((F.y - .1) / .08); if (u <= 0) continue;
      _f1.copy(To); fixToe(H, K, F, To, 32); if (u < 1) To.lerpVectors(_f1, To, u).sub(F).setLength(DIM.toe).add(F); floorToe(F, To, K, H);
    }
    for (let i = 0; i < 2; i++) this.swh[2 + i] = limitSwivel(this.J[SH_IDX[i]], this.J[EL_IDX[i]], this.J[HA_IDX[i]], null, this.swv[2 + i], this.swh[2 + i], mA * (this.jb && this.jb.rise && this.jb.kd ? .6 : mL)); // 다운에서 일어설 때는 60%: 손이 어깨 옆 10cm를 스치면 팔꿈치가 한 프레임에 17cm 넘어갔다
    this.legStop(Math.min(dt || 1 / 60, 1 / 30)); this.legPush(Math.min(dt || 1 / 60, 1 / 30)); this.legLift(Math.min(dt || 1 / 60, 1 / 30));
    // 다운에서 일어설 때 아래팔이 얼굴을 뚫고 지나가지 않게 팔을 얼굴 앞으로 비킨다(머리 옆에 놓인 손이 몸 앞으로 오며 머리 중심 1~5cm까지 지나갔다)
    { const on = this.jb ? this.jb.rise && this.jb.kd : this.state === 'down' && this.downT > .3; if (on && this.jb && this.hcJ !== this.jb) { this.hcJ = this.jb; this.hcO = null; } /* 누워 있을 때 비킨 양은 일어서기 시작 자세에 이미 들어 있다 */ if (on || this.hcO) { const O = this.hcO || (this.hcO = [new V3(), new V3()]), N = this.hcN || (this.hcN = [new V3(), new V3()]), C = this.J[J.HEAD], R = .18, d = Math.min(dt || 1 / 60, 1 / 30); let z = 0;
      for (let i = 0; i < 2; i++) { const h = this.J[SH_IDX[i]], a = this.J[EL_IDX[i]], w = this.J[HA_IDX[i]], n = N[i], o = O[i], t = _hcv1.set(0, 0, 0);
        if (on) { const c = segClosest(C, a, w, _hcv2).sub(C), l = c.length(); if (l < R) {
          _hcv3.subVectors(w, a).normalize(); const f = _hcv4.subVectors(this.J[J.NOSE], C).normalize().multiplyScalar(.1).add(c); f.addScaledVector(_hcv3, -f.dot(_hcv3)); if (f.lengthSq() > 1e-6) f.normalize();
          if (n.lengthSq() < .5) n.copy(f); else n.lerp(f, 1 - Math.exp(-d * 6)).normalize(); // 미는 방향은 천천히 바꾼다
          const b = c.dot(n), q = l * l - b * b, x = Math.sqrt(Math.max(0, R * R - q)) - b; t.copy(n).multiplyScalar(x * sstep(clamp((R - l) / .03, 0, 1))); const r = _hcv2.subVectors(w, h), rl = r.length(), ti = t.dot(r) / Math.max(rl, .05); if (ti < 0) t.addScaledVector(r, -ti / Math.max(rl, .05) * (1 - sstep(clamp((rl - .25) / .2, 0, 1)))); } else n.set(0, 0, 0); }
        o.lerp(t, 1 - Math.exp(-d * 14)); if (o.lengthSq() < 1e-7) { if (!on) o.set(0, 0, 0); } else z = 1;
        if (o.lengthSq() > 1e-7) { a.add(o).sub(h).setLength(DIM.up).add(h); w.add(o); if (a.y < .05) { /* 민 팔꿈치가 바닥 밑으로 들어가지 않게: 바닥 높이에서 위팔 길이에 맞춰 옆으로 편다 */ const ax = a.x - h.x, az = a.z - h.z, al = Math.hypot(ax, az), dy = Math.min(h.y - .05, DIM.up * .99), k = al > 1e-4 ? Math.sqrt(DIM.up * DIM.up - dy * dy) / al : 1; a.set(h.x + ax * k, .05, h.z + az * k); } if (w.y < .06) w.y = .06; w.sub(a).setLength(DIM.fo).add(a); } }
      if (!on && !z) this.hcO = this.hcN = null; } }
    // 다운에서 일어설 때: 누운 팔이 거의 다 펴져 있으면 손이 몇 mm만 당겨져도 팔꿈치가 옆으로 5cm 넘게 튀어나온다.
    //   팔꿈치가 지난 속도에서 프레임당 2cm 넘게 벗어나면 벗어난 만큼을 남겨 두었다가 0.1초 시간상수로 풀고, 위팔·아래팔 길이에 맞춰 손을 조금 옮긴다
    if (this.jb && this.jb.rise && this.jb.kd) this.rqT = .4; else if (this.state !== 'stand' || this.strike) this.rqT = 0;
    if (this.J[J.PEL].distanceTo(this.Jp[J.PEL]) > .3) this.rqT = 0;
    if (!(this.rqT > 0)) this.rq = null;
    else { const d = dt || 1 / 60, lm = .02 * clamp(d * 60, .2, 2), Q = this.rq || (this.rq = [0, 1].map(() => ({ o: new V3(), v: new V3() })));
      if (!this.jb) this.rqT -= d;
      for (let i = 0; i < 2; i++) { const q = Q[i], h = this.J[SH_IDX[i]], a = this.J[EL_IDX[i]], w = this.J[HA_IDX[i]], b = this.Jp[EL_IDX[i]]; a.add(q.o.multiplyScalar(Math.exp(-d / .1)));
        const e = _fc3.copy(a).sub(b).addScaledVector(q.v, -d), l = e.length();
        if (l > lm) { _fc4.copy(q.o); q.o.addScaledVector(e, lm / l - 1).clampLength(0, .12); a.add(q.o).sub(_fc4); }
        if (q.o.lengthSq() > 1e-6) { a.sub(h).setLength(DIM.up).add(h); w.sub(a).setLength(DIM.fo).add(a); }
        // 손이 어깨 10cm 옆을 지나면 어깨-손 축이 홱 돌아 팔꿈치가 한 프레임에 20~40cm 넘어갔다(300번에 한 번꼴): 어깨 기준으로 프레임당 10cm까지만 움직인다
        { const EC = .1 * d * 60, p = _fc4.subVectors(b, this.Jp[SH_IDX[i]]), m = _fc3.subVectors(a, h).sub(p), ml = m.length(); if (ml > EC) { a.copy(p).addScaledVector(m, EC / ml).setLength(DIM.up).add(h); if (a.y < .05) a.y = .05; w.sub(a).setLength(DIM.fo).add(a); } }
        q.v.copy(a).sub(b).multiplyScalar(1 / d); } }
    // 발끝 방향 돌림 속도 제한(초당 25rad): 발목 제한이 '정강이 뒤를 보는 발끝'을 한 번에 앞으로 뒤집어, 스프롤에서 일어설 때 발끝이 2프레임에 180° 돌았다.
    // 쓰러진 상태는 위에서 따로 부드럽게 한다
    if (!this.tdv) this.tdv = [new V3(), new V3()], this.tdw = [new V3(), new V3()], this.tdh = [false, false];
    if (this.state === 'down' || this.state === 'ko' || this.J[J.PEL].distanceTo(this.Jp[J.PEL]) > .3) this.tdh[0] = this.tdh[1] = false;
    // 다운된 동안에는 발끝 방향만 기억해 둔다: 비워 두면 일어서는 첫 프레임에 제한이 없어 발끝이 9~18cm 돌았다
    if (this.state === 'down') for (let i = 0; i < 2; i++) { const d = this.tdv[i].subVectors(this.J[TOE_IDX[i]], this.J[FT_IDX[i]]); this.tdw[i].set(0, 0, 0); this.tdh[i] = d.lengthSq() > 1e-6; d.normalize(); }
    else if (this.state !== 'ko') for (let i = 0; i < 2; i++) {
      const Fo = this.J[FT_IDX[i]], To = this.J[TOE_IDX[i]], d = _f4.subVectors(To, Fo), dl = d.length(); if (dl < 1e-5) continue; d.multiplyScalar(1 / dl);
      const pv = this.tdv[i];
      // 속도만 묶으면 앞차기를 시작하는 첫 프레임에 멈춰 있던 발이 바로 상한으로 돌고(발목 15mm, 발끝 42mm), 목표에 닿으면 한 번에 멈췄다.
      // 돌림 속도(벡터 tdw)가 초당 TDA씩만 바뀌게 하고, 남은 각에 맞춰 미리 줄인다
      const wv = this.tdw[i]; if (this.tdh[i]) {
        const dd = clamp(dt || 1 / 60, 1 / 240, 1 / 30), ang = Math.acos(clamp(pv.dot(d), -1, 1)), ax = _f5.crossVectors(pv, d); if (ax.lengthSq() < 1e-8 && ang > .1) ax.crossVectors(pv, _fv.subVectors(Fo, this.J[KN_IDX[i]])); if (ax.lengthSq() < 1e-8 && ang > .1) ax.set(0, 1, 0);
        if (ax.lengthSq() > 0) ax.normalize();
        const dw = ax.multiplyScalar(Math.min(15, ang / dd, Math.sqrt(2 * TDA * ang) * .9 + 1)).sub(wv), dl0 = dw.length(), mw = TDA * dd;
        if (dl0 > mw || ang > 15 * dd) {
          if (dl0 > mw) dw.multiplyScalar(mw / dl0); wv.add(dw); const wl0 = wv.length();
          d.copy(pv); if (wl0 > 1e-6) d.applyQuaternion(_fq.setFromAxisAngle(_fv.copy(wv).multiplyScalar(1 / wl0), wl0 * dd)).normalize();
          To.copy(Fo).addScaledVector(d, dl); if (To.y < .01) To.y = .01;
        } else wv.add(dw);
      } else wv.set(0, 0, 0);
      pv.copy(d); this.tdh[i] = true;
    }
    // 관성 보간: 타격이 중간에 끊기면(맞음·태클 전환 등) 자세 목표가 한 프레임에 바뀌어 팔꿈치가 0.17m 튀었다.
    // 끊긴 다음 프레임에 '지난 두 프레임 속도로 이어 간 위치'와 새 자세의 차이 x0, 그때의 속도 v0를 구해 두고,
    // 임계 감쇠 곡선 (x0 + (v0 + ωx0)t)e^(-ωt)로 줄이며 더한다(위치·속도가 이어진다). 무릎·발은 걸음·공중 스텝이 따로 잇는다.
    // 더한 뒤 팔다리 뼈 길이를 다시 맞춘다
    if (this.inNew || this.inE < this.inD) {
      const Jn = this.J, st = this.state, X = this.inX || (this.inX = mkJ()), Vv = this.inV || (this.inV = mkJ());
      if (st !== 'stand' && st !== 'idle' && st !== 'shoot' && st !== 'stuffed' && st !== 'sprawl' && st !== 'reach') { this.inNew = false; this.inE = this.inD = 0; }
      else {
        const ddt = dt || 1 / 60, om = this.inArm < 0 ? 28 : 22;
        // 어깨 기준 상대 위치로 다룬다(몸통 관절에 따로 더하면 척추·어깨 폭이 18cm까지 늘었다)
        const N1 = this.inN || (this.inN = mkJ()), R = (A, k) => _f1.subVectors(A[IN_J[k]], A[IN_S[k]]);
        if (this.inNew) {
          // 첫 프레임: 지난 속도 그대로 이어 간 위치에 둔다. 새 자세의 속도는 다음 프레임에야 알 수 있다
          this.inNew = false; this.inE = -1;
          for (let k = 0; k < 4; k++) if (this.inArm < 0 || (k >> 1) === this.inArm) { N1[k].copy(R(Jn, k)); _fv.copy(R(this.Jp, k)).multiplyScalar(1 + fr).addScaledVector(R(this.Jpp, k), -fr); if (_fv.distanceTo(N1[k]) < .3) Jn[IN_J[k]].copy(Jn[IN_S[k]]).add(_fv); }
        } else {
          if (this.inE < 0) {
            // 둘째 프레임: 위치 차이 x0 = (첫 프레임 위치 + 그 속도) - 새 자세, 속도 차이 v0 = 지난 속도 - 새 자세 속도
            this.inE = 0;
            for (let k = 0; k < 4; k++) if (this.inArm < 0 || (k >> 1) === this.inArm) { const vo = _fv.copy(R(this.Jp, k)).sub(R(this.Jpp, k)).multiplyScalar(fr), p1 = _fc2.copy(R(this.Jp, k)), nw = R(Jn, k);
              X[k].copy(p1).add(vo).sub(nw); Vv[k].copy(vo).sub(nw).add(N1[k]).multiplyScalar(1 / ddt);
              if (X[k].lengthSq() > .09) X[k].setLength(.3); if (Vv[k].lengthSq() > 64) Vv[k].setLength(8); }
            // 맞아서 끊긴 팔은 빠를수록 천천히 푼다(28 → 10까지): 초속 5m로 나가던 손을 같은 세기로 당기면 한 프레임에 멈춘다
            const O = this.inO || (this.inO = [0, 0]); for (let i = 0; i < 2; i++) O[i] = this.inArm < 0 && !(this.strike && this.strike.d.limb === 'h' && this.strike.li === i) ? clamp(50 / Math.max(.1, Vv[i * 2 + 1].length(), Vv[i * 2].length()), 10, om) : om; if (this.inArm < 0) this.inD = Math.max(this.inD, 6.5 / Math.min(O[0], O[1]));
          }
          const t = this.inE;
          for (let k = 0; k < 4; k++) if (this.inArm < 0 || (k >> 1) === this.inArm) { const w = this.inO[k >> 1], ex = Math.exp(-w * t); Jn[IN_J[k]].addScaledVector(X[k], (1 + w * t) * ex).addScaledVector(Vv[k], t * ex); }
          this.inE += ddt;
        }
        // 빠르게 거두던 팔은 관성으로 손이 어깨 5cm 앞까지 밀려 들어가 팔이 다 접히고 팔꿈치가 뒤집혔다(크로스 → 크로스 0.22).
        // 손이 어깨에 ARM_MIN보다 가까워지면, 관성을 더하기 전 자세 쪽으로 되돌려 거리를 지킨다
        for (let i = 0; i < 2; i++) if (this.inArm < 0 || this.inArm === i) {
          const v = _f1.subVectors(Jn[HA_IDX[i]], Jn[SH_IDX[i]]), L = v.length(); if (L < ARM_MIN) { const w = _fv.subVectors(this.pose.h[i], Jn[SH_IDX[i]]); v.normalize().lerp(w.normalize(), 1 - L / ARM_MIN).normalize(); Jn[HA_IDX[i]].copy(Jn[SH_IDX[i]]).addScaledVector(v, lerp(ARM_MIN, L, L / ARM_MIN)); }
          // 관성이 손을 팔 길이(0.626m) 끝까지 밀면 팔이 완전히 펴져 잠겼다가 풀리는 프레임에 팔꿈치가 0.13m 튀어나왔다: 원래 자세보다 더 펴지는 몫만 0.61m에 다가갈수록 눌러 둔다
          //   끝 3cm에서만 누르면, 발차기 중에 뿌리치던 손(초속 6m)이 맞고 나서 세 번째 프레임에 벽에 부딪힌 듯 섰다
          else { const R1 = Math.max(.3, Math.min(L, this.pose.h[i].distanceTo(Jn[SH_IDX[i]]))), sf = Math.max(.02, .61 - R1); if (L > R1) Jn[HA_IDX[i]].copy(Jn[SH_IDX[i]]).addScaledVector(v, (R1 + sf * (1 - Math.exp((R1 - L) / sf))) / L);
            // 치지 않는 팔은 0.60m까지만 편다(0.08초에 걸쳐 줄인다): 헤드킥이 끊기면 팔이 끝까지 펴져 다섯 프레임 잠겼다가 풀리며 팔꿈치가 튀었다
            const L2 = Jn[HA_IDX[i]].distanceTo(Jn[SH_IDX[i]]), xm = .626 - .026 * clamp(this.inE / .08, 0, 1) - .05; if (L2 > xm && !(this.strike && this.strike.d.limb === 'h' && this.strike.li === i)) Jn[HA_IDX[i]].sub(Jn[SH_IDX[i]]).multiplyScalar((xm + .05 * (1 - Math.exp((xm - L2) / .05))) / L2).add(Jn[SH_IDX[i]]); }
        }
        for (let i = 0; i < 2; i++) {
          // 관성 보간은 팔만 건드리므로 다리는 다시 맞추지 않는다(전에는 여기서 고관절 범위를 다시 걸어, 무릎 돌림 속도 제한이 붙잡아 둔 무릎을
          // 한 프레임에 반대편으로 옮겼다: 태클이 막혀 무릎을 꿇을 때 0.5m, 초속 33m)
          _fv.addVectors(Jn[SH_IDX[i]], Jn[HA_IDX[i]]).multiplyScalar(.5).negate().add(Jn[EL_IDX[i]]); if (_fv.lengthSq() < 1e-8) _fv.set(0, -1, 0);
          _fc2.copy(Jn[HA_IDX[i]]); twoBone(Jn[SH_IDX[i]], _fc2, DIM.up, DIM.fo, _fv, Jn[EL_IDX[i]], Jn[HA_IDX[i]]);
        }
      }
    }
    this.armArc(dt || 1 / 60);
    this.headPush(dt || 1 / 60);
    // 관성 보간은 팔꿈치 돌림 제한 뒤에 걸려, 몸 안쪽에 있던 팔로 훅을 치면 팔꿈치가 어깨-손 축을 가로질러 한 프레임에 0.2~0.35m 넘어갔다.
    // 서 있을 때는 보이는 팔꿈치에도 한 번 더 건다(초당 10rad). 몸째 도는 기술은 팔도 그만큼 빨리 돌아야 해 뺀다
    { const V = this.swa || (this.swa = [new V3(), new V3()]), O = this.swo || (this.swo = [false, false]); if (this.J[J.PEL].distanceTo(this.Jp[J.PEL]) > .3) O.fill(false);
      const ok = this.state === 'stand' && !(this.strike && (this.strike.d.s360 || this.strike.d.path === 'back')), m = 10 * Math.min(dt || 1 / 60, 1 / 30);
      for (let i = 0; i < 2; i++) O[i] = limitSwivel(this.J[SH_IDX[i]], this.J[EL_IDX[i]], this.J[HA_IDX[i]], null, V[i], ok && O[i], m); }
    this.elbRoll(dt || 1 / 60);
    // 보이는 무릎의 프레임 사이 이동 변화(가속)를 묶는다(60fps에서 0.07m). 엉덩이·발목 사이 원 위로 다시 올려 뼈 길이를 지킨다.
    // 쓰러진 상태: 래그돌 다리를 다시 맞출 때 굽는 방향을 새로 골라 무릎이 0.15~0.25m 넘어갔다.
    // 그라운드 자세 섞기(jb): 끝 무렵 보정 전 자세로 되돌리며 무릎 돌림 방향이 바뀌어 하프 아래 무릎이 0.17m 튀었다.
    // 서서 차는 킥은 무릎이 실제로 이보다 빨리 가속하므로 건드리지 않는다. 끊긴 킥 다리가 공중 스텝으로 내려오는 동안과 디딘 뒤 0.2초는 그 다리에도 건다:
    // 관성 보간 뒤 다리를 다시 맞출 때 고관절 범위가 무릎을 아래로 돌려 두다가 풀리는 프레임에 무릎이 0.7m 뒤집혔다. 그래서 관성 보간 다음에 둔다
    { const kd = this.kdp || (this.kdp = [new V3(), new V3()]), on = this.kdOk && (this.jb || this.state === 'grapple' || this.state === 'down' || this.state === 'ko');
      // 백 스핀 킥(과 끝난 뒤 0.3초)은 도는 중에 고관절 범위와 무릎 돌림 제한이 번갈아 걸려 찬 무릎이 7cm씩 튀었다: 더 낮은 한도로 묶는다
      const bk = this.strike && this.strike.d.path === 'back' ? this.strike.li : -1, bt = this.bkT || (this.bkT = [0, 0]);
      for (let i = 0; i < 2; i++) {
        bt[i] = i === bk ? .3 : this.state === 'stand' ? Math.max(0, bt[i] - (dt || 1 / 60)) : 0;
        const bo = bt[i] > 0 && this.kdOk && !this.jb, am = (bo ? 120 : 250) * (dt || 1 / 60) * (dt || 1 / 60);
        const K = this.J[KN_IDX[i]], Kp = this.Jp[KN_IDX[i]], H = this.J[HIP_IDX[i]], Fo = this.J[FT_IDX[i]];
        const ka = this.kaT || (this.kaT = [0, 0]); ka[i] = this.ft[i].air && !this.strike ? .2 : Math.max(0, ka[i] - (dt || 1 / 60));
        if (on || bo || (ka[i] > 0 && !this.strike)) {
          kd[i].multiplyScalar(fr); const e = _f1.subVectors(K, Kp).sub(kd[i]), el = e.length();
          if (el > am) {
            const want = _f2.copy(Kp).add(kd[i]).addScaledVector(e, am / el), u = _f3.subVectors(Fo, H), d = u.length();
            if (d > 1e-4 && d < 2 * DIM.th) {
              u.multiplyScalar(1 / d); const x = d / 2, r = Math.sqrt(Math.max(0, DIM.th * DIM.th - x * x)), c = _f4.copy(H).addScaledVector(u, x);
              want.sub(c); want.addScaledVector(u, -want.dot(u));
              if (want.lengthSq() > 1e-8) { want.setLength(r).add(c); if (want.y >= KNEE_FLOOR - .01) K.copy(want); }
            }
          }
        }
        kd[i].subVectors(K, Kp);
      }
      this.kdOk = this.J[J.PEL].distanceTo(this.Jp[J.PEL]) < .3;
    }
    this.headUp(dt || 1 / 60); if (!Rep.on) this.mq.update(this.J, this.hup); this.mq.setDamage(this.hp.head); this.mq.setInjury(this.inj);
  }
  // 머리 위쪽 방향(월드). 관절 두 점(머리·코)에는 고개의 옆 기울기가 남지 않아 훅에 꺾이는 고개·슬립·킥할 때 고개 세우기가 새 몸에서 전부 사라졌다.
  //   자세에서 구한 방향을 따라가되, 쓰러진 동안은 가슴 기준으로 되돌리고, 상태가 바뀔 때 튀지 않게 코 방향 둘레로 초당 HUW까지만 돌린다
  headUp(dt, u) {
    const Jn = this.J, z = _hu1.subVectors(Jn[J.NOSE], Jn[J.HEAD]).normalize(), up = this.hup || (this.hup = new V3()), t = _hu2, rg = this.state === 'down' || this.state === 'ko' || !!this.jb /* 일어서기·넘어지기는 자세(pose)가 이미 끝 자세라 고개가 최대 100° 넘게 비틀렸다 */; if (!(z.lengthSq() > .5)) return;
    if (u) t.copy(u);
    else if (!rg) t.set(0, 1, 0).applyQuaternion(this.pose.nk).applyQuaternion(this.pose.sp).applyQuaternion(this.pose.pq);
    else { _hu3.subVectors(Jn[J.SHL], Jn[J.SHR]).normalize(); if (Math.abs(_hu3.dot(z)) > .94 && up.lengthSq() > .5) t.copy(up); else t.crossVectors(z, _hu3); }
    t.addScaledVector(z, -t.dot(z)); if (t.lengthSq() < 1e-4) return; t.normalize();
    up.addScaledVector(z, -up.dot(z)); if (up.lengthSq() < 1e-4 || Jn[J.PEL].distanceTo(this.Jp[J.PEL]) > .3) { up.copy(t); return; } up.normalize();
    const a = Math.atan2(_hu3.crossVectors(up, t).dot(z), up.dot(t)), m = (rg ? 7 : HUW) * dt; if (Math.abs(a) <= m) up.copy(t); else up.applyAxisAngle(z, Math.sign(a) * m);
  }
  // 기술이 맞아 끊긴 뒤 손이 가드로 돌아오는 동안, 보이는 팔꿈치가 어깨-손 축 둘레로 도는 속도를 조금씩만 바꾼다(손이 15cm 팔꿈치 원을 그릴 때 프레임당 0.15rad).
  //   내려가 있던 손이 어깨 앞을 지나 올라오면 팔꿈치가 반대쪽으로 넘어가야 하는데, 위의 속도 제한만으로는 멈췄다가 한 프레임에 다 돌아 8cm씩 튀었다.
  //   이어서 주먹을 내면 두 배로 풀어 준다(한 번에 풀면 그 프레임에 튄다). 다 따라잡으면 꺼진다
  elbRoll(dt) {
    const Jn = this.J, R = this.elR || (this.elR = [0, 1].map(() => ({ a: new V3(), n: new V3(), av: 0, ok: false, on: false }))), k = dt * 60, act = this.state === 'stand' && (this.inNew || this.inE < this.inD) && this.inArm < 0;
    for (let i = 0; i < 2; i++) {
      const r = R[i], S = Jn[SH_IDX[i]], E = Jn[EL_IDX[i]], hit = this.strike && this.strike.d.limb === 'h' && this.strike.li === i, a = _f1.subVectors(Jn[HA_IDX[i]], S).normalize(), n = _f2.subVectors(E, S), h = n.dot(a), l = n.addScaledVector(a, -h).length();
      if (this.state !== 'stand' || hit && !r.on || l < .01 || !(k > 0)) { r.ok = r.on = false; r.av = 0; continue; }
      n.multiplyScalar(1 / l);
      if (r.ok) {
        const p = _f3.copy(r.n).applyQuaternion(_fq.setFromUnitVectors(r.a, a)), g = Math.atan2(_f4.crossVectors(p, n).dot(a), p.dot(n));
        if (act && !hit) r.on = true;
        if (r.on) {
          const A = (hit ? .3 : .15) * k / Math.max(.5, l / .15), v = clamp(Math.sign(g) * Math.min(Math.abs(g), Math.sqrt(2 * A * Math.abs(g)) * .8 + A * .5), r.av * k - A, r.av * k + A);
          r.av = v / k; if (Math.abs(g - v) > 1e-3) { n.copy(p).applyAxisAngle(a, v); E.copy(S).addScaledVector(a, h).addScaledVector(n, l); } else if (!act) r.on = false;
        } else r.av = g / k;
      } else r.av = 0;
      r.ok = true; r.a.copy(a); r.n.copy(n);
    }
  }
  // 킥이 맞아 끊긴 뒤 내려가 있던 손이 가드로 올라올 때, 손이 어깨 바로 옆(18cm)을 질러가면 팔 전체가 한 프레임에 30°씩 돌았다.
  //   손을 어깨에서 30cm쯤 떨어뜨려 돌아가게 하고, 팔이 도는 빠르기를 초속 14rad로 막는다. 다 와서는 남은 각의 40%씩만 좁혀 부드럽게 멈춘다
  //   (감속은 0.25초에 걸쳐 들어온다: 바로 걸면 움직이던 손이 끊긴 다음 프레임에 멈칫했다). 주먹을 내는 팔은 0.1초에 놓아준다.
  //   새 기술을 내거나 0.35초가 지나면 0.3초에 걸쳐 풀어 준다(킥을 이어 차면 크게 휘두르는 팔이 계속 뒤처지다가, 꺼지는 프레임에 0.15~0.3m 따라붙었다)
  armArc(dt) {
    const q = this.arcQ; if (!q) return; if (this.state !== 'stand') { this.arcQ = null; return; }
    const Jn = this.J; q.t += dt; const u = sstep(clamp(q.t / .35, 0, 1)); let live = false;
    for (let i = 0; i < 2; i++) {
      const S = Jn[SH_IDX[i]], H = Jn[HA_IDX[i]], E = Jn[EL_IDX[i]], hit = this.strike && this.strike.d.limb === 'h' && this.strike.li === i, off = q.t > .35 || hit; if (off) q.w[i] = Math.max(0, q.w[i] - dt / .1);
      const v = _f1.subVectors(H, S), L = v.length(), D = q.d[i]; if (L < .03) continue; v.multiplyScalar(1 / L); let ch = false;
      const m = Math.min(lerp(q.r[i], clamp(this.tp.h[i].distanceTo(S), .17, .5), u), .3), d = q.w[i] > 0 ? .03 * Math.log(1 + Math.exp((m - L) / .03)) * sstep(q.w[i]) * sstep(clamp(q.t / .05, 0, 1)) : 0;
      if (!q.e[i]) {
        if (q.t > .35 || this.strike) q.o[i] += dt; const an = D.angleTo(v), R = sstep(clamp(q.o[i] / .3, 0, 1)), mx = Math.min(14 * dt * (1 + 3 * R), an < .03 ? 9 : an * (1 - Math.pow(1 - lerp(lerp(.99, .4, sstep(clamp(q.t / .25, 0, 1))), .99, R), dt * 60)));
        if (an > mx) { _f2.crossVectors(D, v); if (_f2.lengthSq() > 1e-8) { v.copy(D).applyAxisAngle(_f2.normalize(), mx); ch = true; } } else if (off) q.e[i] = true;
        if (q.o[i] > .3) q.e[i] = true;
      }
      D.copy(v); if (!q.e[i] || q.w[i] > 0) live = true; if (d < 1e-4 && !ch) continue;
      _fv.addVectors(S, H).multiplyScalar(.5).negate().add(E); if (_fv.lengthSq() < 1e-8) _fv.set(0, -1, 0); _fc2.copy(S).addScaledVector(v, L + d); twoBone(S, _fc2, DIM.up, DIM.fo, _fv, E, H);
    }
    if (!live) this.arcQ = null;
  }
  // 하이킥·스피닝 백 피스트에 맞은 머리를 정강이(팔뚝) 바깥으로 바로 밀어낸다. 반동(flk)만으로는 맞고 한두 프레임 동안 머리가 3~8cm만 움직여
  //   정강이가 머리 속을 지나갔다. 가슴을 축으로 고개를 돌려 목 길이를 지키고, 한 프레임에 4cm까지만 밀며 천천히 되돌린다
  headPush(dt) {
    const o = this.opp, st = o && o.strike, D = this.hpD || (this.hpD = new V3()), Jn = this.J, h = Jn[J.HEAD], k = dt * 60, w = _f1.set(0, 0, 0);
    if (this.state !== 'stand') { D.set(0, 0, 0); return; }
    if (st && st.hit && st.tgt === 'head' && (st.d.s360 || st.d.limb === 'f' && st.d.path !== 'knee')) {
      const arm = st.d.limb === 'h', a = o.J[(arm ? EL_IDX : KN_IDX)[st.li]], b = o.J[(arm ? HA_IDX : FT_IDX)[st.li]], v = _f2.addVectors(h, D).sub(segClosest(_f2, a, b, _f3)), l = v.length(), R = .15;
      if (l < R && l > .01) w.copy(D).addScaledVector(v, (R - l) / l); else if (l < R + .02) w.copy(D);
    }
    const g = w.lengthSq() > D.lengthSq() * .98 ? .6 : .12, e = _f4.subVectors(w, D).multiplyScalar(1 - Math.pow(1 - g, k)), el = e.length(), m = .04 * k; if (el > m) e.multiplyScalar(m / el); D.add(e);
    { const l = D.length(); if (l > .16) D.multiplyScalar(.16 / l); if (l < .002) return; }
    const C = Jn[J.CHE], v0 = _f2.subVectors(h, C), L = v0.length(), v1 = _f3.copy(v0).add(D).setLength(L), qd = _fq.setFromUnitVectors(v0.divideScalar(L), _f4.copy(v1).divideScalar(L));
    const n = _f5.subVectors(Jn[J.NOSE], h).applyQuaternion(qd); h.copy(C).add(v1); Jn[J.NOSE].copy(h).add(n);
  }
  // 그라운드·클린치에서 맞은 반동. 이 상태의 자세 보간은 느려서(초당 약 19rad) 0.1초짜리 반동을 지워 버리므로 관절에 직접 얹는다.
  // 몸통: 골반을 축으로 상체가 앞으로 접힌다(누워 있으면 웅크리듯 말린다). 머리: 가슴을 축으로 고개가 젖혀지고 돌아간다
  grappleHitSnap() {
    const fk = this.flk, Jn = this.J;
    if (Math.abs(fk.sp) > 2e-3) {
      const Pp = Jn[J.PEL]; _f1.subVectors(Jn[J.SHL], Jn[J.SHR]).normalize(); _fq.setFromAxisAngle(_f1, fk.sp * 1.5);
      for (const j of UPPER_J) Jn[j].sub(Pp).applyQuaternion(_fq).add(Pp);
    }
    if (Math.abs(fk.hp) + Math.abs(fk.hy) < 2e-3) return;
    const C = Jn[J.CHE];
    _f1.subVectors(Jn[J.SHL], Jn[J.SHR]).normalize(); _f2.subVectors(Jn[J.HEAD], C).normalize();
    _fq.setFromAxisAngle(_f1, fk.hp * 1.6).multiply(_fq2.setFromAxisAngle(_f2, fk.hy * 1.4));
    for (const j of [J.HEAD, J.NOSE]) Jn[j].sub(C).applyQuaternion(_fq).add(C);
    const lo = .11 - Jn[J.HEAD].y; if (lo > 0) { Jn[J.HEAD].y += lo; Jn[J.NOSE].y += lo; } // 매트를 뚫지 않게
  }
  // hold: 처음 이 비율만큼은 원래 자세를 붙잡고 있다가(기술을 풀기 전 잠깐 버팀) 남은 시간에 일어선다
  // 스프롤·스터프에서 설 때: 디딤점을 지금 발이 실제로 있는 곳(바닥)으로 옮긴다. 옛 디딤점에 두면 자세 스프링이 발을 그쪽으로 바닥 위로 끌고 가
  // 발이 4m/s로 미끄러졌다. 실제 발에서 시작하면 제자리가 먼 발은 걸음(updateFeet)으로 들어 옮겨 딛는다
  ftFromPose() { for (let i = 0; i < 2; i++) { const F = this.J[FT_IDX[i]], f = this.ft[i]; if (F.y > .15) continue; f.p.set(F.x, .07, F.z); f.t = 1; f.air = false; } }
  startJB(dur, fall, hold) { this.jb = { from: this.J.map(v => v.clone()), t: 0, dur, fall, hold: hold || 0 }; }
  // 섞기를 시작하기 직전 팔다리 속도(골반 기준)를 이어받는다: 펀치·태클 도중에 클린치나 그라운드로 들어가면 움직이던 손발이 첫 프레임에 멈춰 7~14cm 튀었다
  carryLimbs() {
    if (this.Jp[J.HAL].lengthSq() === 0) return; const k = 1 / Math.max(this.fdt || 1 / 60, 1 / 480), P = this.J[J.PEL], Q = this.Jp[J.PEL];
    this.jb.v0 = this.J.map((v, i) => { const u = new V3(); return LIMB_J.includes(i) ? u.subVectors(v, this.Jp[i]).sub(P).add(Q).multiplyScalar(k).clampLength(0, 10) : u; });
  }
  // 넘어지는 방향 dir(수평 단위 벡터)으로 ang만큼 기울며 mv만큼 밀린다
  // hip: 골반을 축으로 돌며 엉덩이가 바닥으로 떨어진다(다리가 들리는 더블렉). 아니면 발을 축으로 앞으로 덮친다
  // td: { o: 상대, att: 거는 쪽인지, kind: 'double'|'single'|'body' }
  startFall(dur, dir, ang, mv, hip, td) {
    const piv = hip ? this.J[J.PEL].clone() : new V3().addVectors(this.J[J.FTL], this.J[J.FTR]).multiplyScalar(.5);
    if (!hip) piv.y = 0;
    const axis = new V3().crossVectors(UPV, dir).normalize();
    const m = dir.clone().multiplyScalar(mv); if (hip) m.y = -(piv.y - .2);
    if (td) {
      td.dir = dir.clone(); td.side = new V3(-dir.z, 0, dir.x);
      // 싱글렉: 거는 쪽 골반에 더 가까운 상대 무릎을 잡는다
      const o = td.o, me = td.att ? this : o, P = me.J[J.PEL];
      if (td.leg == null) td.leg = (td.att ? o : this).J[J.KNL].distanceToSquared(P) < (td.att ? o : this).J[J.KNR].distanceToSquared(P) ? 0 : 1;
    }
    this.startJB(dur, { piv, axis, ang, mv: m, td });
    // 킥·회전 기술 도중에 태클에 걸리면 초속 14m로 돌던 발·손이 넘어지는 첫 프레임에 멈춰 0.25m 튀었다: 그 속도를 이어받아 JVT초 시간상수로 줄이고, 밀려난 만큼은 JVR초에 걸쳐 되돌린다
    { const k = 1 / Math.max(this.fdt || 1 / 60, 1 / 480), P = this.J[J.PEL], Q = this.Jp[J.PEL];
      this.jb.v0 = this.J.map((v, i) => { const u = new V3(); if (!LIMB_J.includes(i)) return u; u.subVectors(v, this.Jp[i]).sub(P).add(Q).multiplyScalar(k); const l = u.length(); return l > 16 ? u.multiplyScalar(16 / l) : u; }); }
  }
  // 당하는 쪽(더블렉): 넘어지기 전 선 자세에서 두 발을 골반 아래로 모으고 거는 쪽으로 살짝 끌려가게 한다(다리를 감겨 들리는 느낌)
  tdFrom(fa, u) {
    const td = fa.td, F = this.jb.from;
    for (let i = 0; i < NJ; i++) _FF[i].copy(F[i]);
    if (td.att || td.kind === 'body') return _FF;
    const m = sstep(Math.min(1, u / .3)), P = F[J.PEL];
    for (let k = 0; k < 2; k++) {
      if (td.kind === 'single' && k !== td.leg) continue;
      const ft = FT_IDX[k], sd = td.side.dot(_fc2.subVectors(F[HIP_IDX[k]], P)) > 0 ? 1 : -1;
      _fv.set(P.x, F[ft].y, P.z).addScaledVector(td.side, sd * .1).addScaledVector(td.dir, td.kind === 'single' ? -.3 : -.1);
      // 잡힌 다리는 거는 쪽 허리 높이로 끌려 들린다(싱글렉). 0.25m만 들면 더블렉과 구별되지 않았다
      // 웅크린 자세(엉덩이 0.3m)에서 잡히면 0.42m 든 발이 엉덩이보다 높아 다리가 다 접히고, 무릎이 접힌 다리 축을 따라 한 프레임에 0.37m 뒤집혔다(하프 가드에서 바로 싱글렉).
      // 드는 높이를 엉덩이 높이에 맞춰 줄이고(선 자세 0.8m 이상이면 그대로), 엉덩이에서 0.55m 안으로 들어온 목표는 수평으로 밀어낸다
      if (td.kind === 'single') { const H = F[HIP_IDX[k]]; _fv.y += .42 * sstep((H.y - .4) / .4);
        const hx = _fv.x - H.x, hz = _fv.z - H.z, hy = _fv.y - H.y, hl = Math.hypot(hx, hz), Lm = .55;
        if (hx * hx + hy * hy + hz * hz < Lm * Lm) { const need = Math.sqrt(Math.max(0, Lm * Lm - hy * hy)); if (hl > 1e-3) { _fv.x = H.x + hx * need / hl; _fv.z = H.z + hz * need / hl; } else _fv.addScaledVector(td.dir, -need); } }
      _fv.lerpVectors(F[ft], _fv, m);
      const dT = _fc2.subVectors(_fv, F[ft]);
      _FF[TOE_IDX[k]].add(dT);
      // 무릎은 거는 쪽(앞)으로 굽힌다
      // IK 결과를 m만큼만 섞는다(시작 프레임에 무릎 방향이 바뀌며 튀지 않게)
      twoBone(_FF[HIP_IDX[k]], _fv, DIM.th, DIM.sh, _fc3.copy(td.dir).negate().addScaledVector(UPV, .3), _fc4, _fc5);
      _FF[KN_IDX[k]].lerp(_fc4, m); _FF[ft].lerp(_fc5, m);
    }
    // 무릎이 꺾이며 엉덩이가 뒤로 빠진다: 선 자세 그대로 발목을 축으로 넘어가면 판자처럼 뻣뻣해 보였다.
    // 상체·골반을 최대 0.2m 내리고 0.08m 뒤로 뺀 뒤, 두 다리를 거는 쪽으로 굽혀 다시 맞춘다(잡힌 다리는 위에서 이미 맞춤)
    const c = sstep(Math.min(1, u / .45)) * (td.kind === 'single' ? .6 : 1); // 싱글렉은 한 발로 버티므로 덜 주저앉는다
    if (c > 0) {
      for (const j of TD_UP_J) { _FF[j].y -= .2 * c; _FF[j].addScaledVector(td.dir, .08 * c); }
      for (let k = 0; k < 2; k++) {
        // IK 결과는 c만큼만 섞는다(시작 프레임에 무릎 방향이 바뀌며 튀지 않게). 뼈 길이는 섞기 뒤 refit이 다시 맞춘다
        const ft = FT_IDX[k];
        twoBone(_FF[HIP_IDX[k]], _fc5.copy(_FF[ft]), DIM.th, DIM.sh, _fc3.copy(td.dir).negate().addScaledVector(UPV, .3), _fc4, _fc5);
        _FF[KN_IDX[k]].lerp(_fc4, c); _fc2.subVectors(_fc5, _FF[ft]).multiplyScalar(c); _FF[ft].add(_fc2); _FF[TOE_IDX[k]].add(_fc2);
      }
    }
    return _FF;
  }
  // 태클로 넘어뜨리는 동안 거는 쪽은 선 자세를 그대로 돌려 밀고 들어가서, 머리와 가슴이 상대 몸통 한가운데로 0.3초쯤 파묻혔다(몸통 축까지 0.07m).
  // 몸통(골반-가슴 선, 반지름 0.15)과 머리(0.12)가 상대 몸통·머리에 파고든 만큼 거는 쪽 윗몸(손·팔꿈치 빼고)을 밀어낸다.
  // 닿는 순간 밀기가 갑자기 시작되지 않도록 파고든 깊이 x를 x²/(2s) (x<s), x − s/2 로 부드럽게 바꾼다. 다리·팔 길이는 섞은 뒤 다시 맞춘다
  kneePlant(dt) {
    const S = this.kpS || (this.kpS = [0, 1].map(() => ({ on: false, p: new V3(), off: 0, lw: 0 }))), keep = this.kpK || (this.kpK = [new V3(), new V3()]);
    for (let i = 0; i < 2; i++) {
      const st = S[i], o = this.pose.kp[i]; keep[i].copy(o);
      // 발을 옮겨 딛는 동안에는 무릎도 바닥에서 든다(꿇은 채 발만 옮기면 무릎이 바닥에 눌린 채 0.5m를 쓸고 갔다)
      // 발이 끌려가는 동안(딛기를 마친 뒤 목표를 쫓아가는 중도)에도 계속 들고, 들기 세기는 0.07초 시간상수로 바뀐다(딛기 끝에 무릎이 한 프레임에 9cm 떨어졌다)
      const fs = this.fpS && this.fpS[i], mv = fs && (fs.s >= 0 || (!fs.on && fs.vh > .4)) && this.J[KN_IDX[i]].y < .25;
      st.lw += ((mv ? 1 : 0) - st.lw) * (1 - Math.exp(-dt / .07));
      if (mv) { st.on = false; st.off = .1; continue; }
      if (!st.on) continue;
      const d = _f5.subVectors(st.p, this.J[HIP_IDX[i]]), L = d.length(), ol = o.length();
      if (L < 1e-4 || ol < 1e-4) continue; d.multiplyScalar(1 / L);
      if (o.dot(d) < ol * .5) { st.on = false; st.off = .3; continue; } // 자세가 무릎을 60° 넘게 다른 쪽으로 보내면 놓아 준다(옮겨 딛기)
      o.copy(d);
    }
    return keep;
  }
  // 선 채로 가까이 붙으면 앞다리끼리 무릎이 서로 뚫고 지나갔다(허벅지끼리 15cm까지): 두 선수가 무릎을 옆으로 조금씩 벌려 비킨다.
  //   차는 다리는 빼 둔다(맞아야 한다). 비키는 양(a)은 겹침이 있는 동안 늘고 없으면 줄어, 살짝 스치는 정도에서 멈춘다
  // 로킥·카프킥이 닿은 뒤: 실제로 그려질 다리끼리 겹치면 다리 전체를 엉덩이 수직축으로 돌려 뗀다. 차는 다리는 온 쪽으로 되돌리고(mg만큼은 살이 눌린다), 체크하려고 든 다리는 킥이 쓸고 가는 쪽으로 밀린다.
  //   legContact는 발 목표만 밀어서, 스프링으로 늦게 오는 발과 체크하며 올라오는 무릎이 서로 10~15cm 파고들었다. 차는 다리를 한 번에 많이 밀면 발이 튕겨 보여(튐 3배) 프레임당 0.02rad씩 빨라져 0.07rad까지만 민다
  // 로킥 정강이가 상대 다리에 닿는 첫 프레임. 맞았는지는 그림을 그린 다음에 정해져, 그 한두 프레임 동안 정강이가 허벅지에 10cm 파고들었다.
  //   맞았는지와 상관없이 살이 4.5cm 눌린 자리에서 다리를 온 쪽으로 돌려 세우고, 거두는 60%에 걸쳐 푼다. 돌려도 덜 겹치지 않거나 상대가 차고 있는 다리면 그대로 둔다.
  //   한 번에 다 세우면 이어 찬 로킥의 발이 18cm까지 튀었다: 발 속도가 프레임마다 9cm 넘게 바뀌지 않는 만큼만 돌린다
  legStop(dt) {
    const o = this.opp, me = this.strike, A = this.J, ks = this.lks || (this.lks = { id: 0, a: 0, m: 0, i: 0, z: 1 }); if (this.state !== 'stand' || this.jb) { ks.a = 0; return; }
    const ok = o && o.state === 'stand' && !o.jb && me && me.d.limb === 'f' && me.d.path === 'kick' && me.tgt === 'leg', mine = ok && ks.id === me.id; if (!ok && !(ks.a > 0)) return;
    const i = ks.a > 0 && !mine ? ks.i : me.li, B = o && o.J, H = A[HIP_IDX[i]], K = A[KN_IDX[i]], F = A[FT_IDX[i]], To = A[TOE_IDX[i]], rot = a => { const c = Math.cos(a), n = Math.sin(a); for (const q of [K, F, To]) { const X = q.x - H.x, Z = q.z - H.z; q.x = H.x + X * c + Z * n; q.z = H.z - X * n + Z * c; } };
    if (ks.a > 0 && !mine) { ks.a = Math.max(ks.a * Math.exp(-dt * 16), ks.a - 2.4 * dt); if (ks.a < .003) ks.a = 0; else rot(ks.z * ks.a * sstep(clamp((F.y - .08) / .14, 0, 1))); return; } // 킥이 끊기거나 이어질 때 한 번에 풀면 튄다
    ks.id = me.id; ks.i = i; if (!(ks.a > 0)) { const s = leftV(this.yaw, _kg1).multiplyScalar(i ? 1 : -1); ks.z = s.x * (F.z + K.z - 2 * H.z) - s.z * (F.x + K.x - 2 * H.x) > 0 ? -1 : 1; } const z = ks.z; // 온 쪽으로 되돌리는 회전 방향: 거두는 중에 바뀌지 않게 잡아 둔다
    const pen = () => { let x = -.1, lv = .3; for (let k = 0; k < 2; k++) for (let m = 0; m < 2; m++) { if (o.strike && o.strike.d.limb === 'f' && o.strike.li === k) continue; const r = m ? B[KN_IDX[k]] : _kg3.lerpVectors(B[HIP_IDX[k]], B[KN_IDX[k]], .3), e = m ? B[FT_IDX[k]] : B[KN_IDX[k]], y = .05 + (m ? .05 : .075) - .045 - segDist(K, F, r, e); if (y > x) { x = y; lv = Math.max(.2, Math.hypot(_sd.c1.x - H.x, _sd.c1.z - H.z)); } } return x > 0 ? x / lv : 0; };
    const on = me.ph === 1 || me.ph === 0 && me.t > me.st * .6;
    if (on) ks.m = ks.a; else if (ks.a > 0) { ks.a = ks.m * (1 - sstep(clamp(me.r / .6, 0, 1))); if (ks.a < .003) ks.a = 0; }
    if (ks.a > 0) rot(z * ks.a);
    { const n0 = ks.n || (ks.n = { p: new V3(), v: new V3(), P: new V3(), V: new V3(), id: -1 }), G = .09 * dt * 60, ac = (q, p, v) => { const x = q.x - p.x - v.x, y = q.y - p.y - v.y, w = q.z - p.z - v.z; return Math.sqrt(x * x + y * y + w * w); }, acc = () => Math.max(ac(F, n0.p, n0.v), ac(To, n0.P, n0.V));
      if (on) { const a0 = pen(); let a = Math.min(a0, .5 - ks.a); if (a > .001) { const c0 = n0.id === me.id ? Math.max(G, acc()) : 9; let t = 0, ok = 0; for (const f of [1, .8, .6, .4, .2]) { rot(z * (a * f - t)); t = a * f; if (acc() <= c0) { ok = 1; break; } } if (!ok || pen() > a0 - t * .4) { rot(-z * t); t = 0; } ks.a += t; ks.m = ks.a; } }
      if (n0.id === me.id) { n0.v.subVectors(F, n0.p); n0.V.subVectors(To, n0.P); } n0.p.copy(F); n0.P.copy(To); n0.id = me.id; }
  }
  legPush(dt) {
    const o = this.opp, G = this.lpS || (this.lpS = [0, 1].map(() => ({ a: 0, s: 1 }))), A = this.J, ok = this.state === 'stand' && !this.jb && o && o.state === 'stand' && !o.jb, me = this.strike, t = ok && o.strike;
    const low = q => q && q.d.limb === 'f' && q.d.path === 'kick' && q.hit && (q.tgt === 'leg' || q.tgt === 'calf');
    for (let i = 0; i < 2; i++) { const g = G[i], ck = low(t) && this.chkT > 0 && this.chkLi === i, kk = ok && low(me) && me.li === i; if (!ck && !kk && !(g.a > 0)) continue;
      const H = A[HIP_IDX[i]], K = A[KN_IDX[i]], F = A[FT_IDX[i]], To = A[TOE_IDX[i]], w = sstep(clamp((F.y - .08) / .14, 0, 1)), rot = a => { const c = Math.cos(a), n = Math.sin(a); for (const q of [K, F, To]) { const X = q.x - H.x, Z = q.z - H.z; q.x = H.x + X * c + Z * n; q.z = H.z - X * n + Z * c; } };
      if (ck || kk) { const B = kk ? this : o, q = B.strike.li ? 1 : -1; leftV(B.yaw, _kg1).multiplyScalar(kk ? -q : q); const z = _kg1.x * (F.z + K.z - 2 * H.z) - _kg1.z * (F.x + K.x - 2 * H.x) > 0 ? 1 : -1; if (!(g.a > .01)) g.s = z; }
      if (g.a > 0) rot(g.s * g.a * w);
      let x = -.1, lv = .3; const mg = kk ? .035 : .015;
      if (ck || kk) { const B = o.J; for (let k = 0; k < 2; k++) { if (ck && k !== o.strike.li) continue; for (let m = 0; m < 4; m++) { const a = m & 1, b = m >> 1, p = a ? K : _kg2.lerpVectors(H, K, .3), q = a ? F : K, r = b ? B[KN_IDX[k]] : _kg3.lerpVectors(B[HIP_IDX[k]], B[KN_IDX[k]], .3), e = b ? B[FT_IDX[k]] : B[KN_IDX[k]];
        const y = (a ? .05 : .075) + (b ? .05 : .075) - mg - segDist(p, q, r, e); if (y > x) { x = y; lv = Math.max(.2, Math.hypot(_sd.c1.x - H.x, _sd.c1.z - H.z)); } } } }
      const a0 = g.a, a1 = x > 0 ? Math.min(.7, a0 + (g.v = Math.max(kk ? 0 : (g.v || 0) * CKP[2], Math.min(kk ? .07 : CKP[1], x / lv, (g.v || 0) + (kk ? .02 : CKP[0])))) * dt * 60) : ck && (g.v = (g.v || 0) * CKP[2]) > .02 && this.chkT > .12 ? Math.min(.7, a0 + g.v * dt * 60) : x > -.015 && (kk || ck && this.chkT > .12) ? a0 : g.c || ck ? a0 - Math.min(a0 * (1 - Math.exp(-dt * 9)), g.w = (g.w || 0) + CKP[3] * dt * 60) : a0 * Math.exp(-dt * 9); if (ck) g.c = true; else if (kk || !(a1 > .003)) g.c = false; if (!(a1 < a0)) g.w = 0; g.a = a1 < .003 ? 0 : a1; if (!(x > 0) && !ck) g.v = 0;
      if (a1 > a0) rot(g.s * (a1 - a0) * w); }
  }
  // 미들킥·헤드킥을 거두는 다리가 상대 허벅지 위로 내려앉거나 걸리면, 닿은 방향 그대로(위에서 닿으면 위로) 다리 전체를 엉덩이 둘레로 비킨다.
  //   legPush는 옆으로만 돌려, 허벅지 위에 가로로 얹힌 정강이를 못 뗐다. 한 프레임에 5cm까지, 1.5cm씩만 빨라진다. 이미 넘어간 뒤에는 처음 닿은 쪽(g.n)으로 되돌린다
  //   로킥은 정강이를 legStop·legPush가 맡으므로 허벅지끼리만 본다(상대가 걸어 들어오면 허벅지가 15cm 겹쳤다)
  //   비킨 양은 각도로 쌓는다. 닿은 점이 밀린 거리로 쌓았더니 점이 엉덩이 가까이로 옮겨 갈 때 같은 거리가 큰 각도가 되어 거두는 발이 19cm 튀었다
  legLift(dt) {
    const o = this.opp, G = this.llS || (this.llS = [0, 1].map(() => ({ p: new V3(), q: new V3(), n: new V3(), v: 0, on: false }))), A = this.J, B = o && o.J, me = this.strike, ok = this.state === 'stand' && !this.jb && o && o.state === 'stand' && !o.jb;
    for (let i = 0; i < 2; i++) { const g = G[i], kk = ok && me && me.li === i && me.d.limb === 'f' && me.d.path === 'kick' && me.hit && (me.tgt === 'body' || me.tgt === 'head' || me.tgt === 'leg') && (me.ph === 2 || me.ph === 1 && me.tgt === 'leg'); if (!kk && !(g.p.lengthSq() > 1e-6)) { g.on = false; g.v = 0; continue; }
      const H = A[HIP_IDX[i]], K = A[KN_IDX[i]], F = A[FT_IDX[i]], To = A[TOE_IDX[i]], w = sstep(clamp((F.y - .08) / .14, 0, 1));
      const rot = (v, m) => { const a = v.length() * m; if (a < 1e-4) return; _fq.setFromAxisAngle(_f1.copy(v).normalize(), a); for (const z of [K, F, To]) z.sub(H).applyQuaternion(_fq).add(H); };
      if (g.p.lengthSq() > 1e-6) rot(g.p, w);
      let x = -.1; const c = _kg1;
      if (kk) for (let k = 0; k < 2; k++) for (let m = 0; m < (me.tgt === 'leg' ? 1 : 4); m++) { const a = m & 1, b = m >> 1, p = a ? K : _kg2.lerpVectors(H, K, .3), q = a ? F : K, r = b ? B[KN_IDX[k]] : _kg3.lerpVectors(B[HIP_IDX[k]], B[KN_IDX[k]], .3), e = b ? B[FT_IDX[k]] : B[KN_IDX[k]];
        const ds = segDist(p, q, r, e), rs = (a ? .05 : .075) + (b ? .05 : .075) - .02; _f3.subVectors(_sd.c1, _sd.c2); const fl = g.on && _f3.dot(g.n) < 0, y = fl ? rs + ds : rs - ds; if (y > x) { x = y; g.q.subVectors(_sd.c1, H); c.copy(_f3).multiplyScalar(fl ? -1 : 1); } }
      if (x > 0) { if (c.lengthSq() > 1e-4) { c.normalize(); if (g.on) c.lerp(g.n, .5).normalize(); g.n.copy(c); g.on = true; } else if (!g.on) continue; const ql = Math.max(.2, g.q.length()); g.v = Math.max(Math.min(.05, x / ql, g.v + .015), g.v - .015); const d = _f3.crossVectors(g.q, g.n); if (d.lengthSq() < 1e-5) continue; d.normalize().multiplyScalar(g.v * dt * 60); g.p.add(d); const mx = .7 * (1 - sstep(clamp((me.r - .45) / .4, 0, 1))); /* 다 거둘 때쯤에는 풀려 있어야 한다: 얽힌 채 끝까지 밀다가 한 번에 풀려 발이 20cm 튀었다 */ if (g.p.length() > mx) g.p.setLength(mx); else rot(d, w); }
      else { g.v = 0; if (x < -.015) g.p.multiplyScalar(Math.exp(-dt * 9)); if (x < -.06) g.on = false; }
    }
  }
  kneeGive(dt) {
    const G = this.kgv || (this.kgv = [0, 1].map(() => ({ a: 0, v: 0, s: 1 }))), o = this.opp, on = this.state === 'stand' && !this.gr && !this.jb && o && o.state === 'stand' && !o.jb && this.pos.distanceToSquared(o.pos) < 2.25, lf = leftV(this.yaw, _kg1), d = Math.min(dt, 1 / 30);
    for (let i = 0; i < 2; i++) {
      const e = G[i]; let x = -.1, sd = 0;
      if (on && !(this.strike && this.strike.d.limb === 'f' && this.strike.li === i)) for (let j = 0; j < 2; j++) {
        if (o.strike && o.strike.d.limb === 'f' && o.strike.li === j) continue;
        for (let m = 0; m < 4; m++) { const a = m & 1, b = m >> 1, A = this.J, B = o.J;
          const p = a ? A[KN_IDX[i]] : _kg2.lerpVectors(A[HIP_IDX[i]], A[KN_IDX[i]], .3), q = a ? A[FT_IDX[i]] : A[KN_IDX[i]], r = b ? B[KN_IDX[j]] : _kg3.lerpVectors(B[HIP_IDX[j]], B[KN_IDX[j]], .3), t = b ? B[FT_IDX[j]] : B[KN_IDX[j]];
          const y = (a ? .05 : .075) + (b ? .05 : .075) + .04 - segDist(p, q, r, t); if (y > x && _sd.c1.y > .22 /* 발목 쪽끼리 닿는 것은 무릎을 돌려도 안 풀린다 */) { x = y; sd = _sd.c1.x * lf.x + _sd.c1.z * lf.z - _sd.c2.x * lf.x - _sd.c2.z * lf.z; } }
      }
      if (e.a < .03 && x > 0) e.s = Math.abs(sd) < .01 ? (i ? -1 : 1) : Math.sign(sd); // 비키는 쪽은 시작할 때 정한다
      e.v += (clamp(x / .05, -1, 1) * 8 - e.v) * kexp(15, d); e.a += e.v * d; if (e.a < 0) { e.a = 0; e.v = Math.max(0, e.v); } if (e.a > .7) { e.a = .7; e.v = Math.min(0, e.v); }
      if (e.a > 0) this.tp.kp[i].normalize().addScaledVector(lf, e.s * e.a);
    }
  }
  kneePlantPost(keep, dt) {
    for (let i = 0; i < 2; i++) {
      const st = this.kpS[i], K = this.J[KN_IDX[i]]; this.pose.kp[i].copy(keep[i]); st.off -= dt;
      if (st.lw > .02) liftKnee(this.J[HIP_IDX[i]], K, this.J[FT_IDX[i]], null, KNEE_FLOOR + .09 * st.lw); // 엉덩이-발목 축으로 무릎을 돌려 바닥에서 최대 9cm 든다
      if (K.y < .09 && st.off <= 0) { st.on = true; st.p.copy(K); } else st.on = false;
    }
  }
  footPlant(dt) {
    const S = this.fpS || (this.fpS = [0, 1].map(() => ({ on: false, p: new V3(), a: new V3(), L: new V3(), q: new V3(), lift: false, s: -1 }))), keep = this.fpK || (this.fpK = [new V3(), new V3()]);
    for (let i = 0; i < 2; i++) {
      const F = this.pose.f[i], st = S[i]; keep[i].copy(F);
      const v = _tdp5.subVectors(F, st.q).multiplyScalar(1 / Math.max(dt, 1e-3)); st.q.copy(F); st.vh = Math.hypot(v.x, v.z);
      if (this.gs && this.gs.leg && this.gs.li === i) { st.on = false; st.s = -1; continue; }
      if (!st.on) { if (F.y <= .09 && Math.hypot(v.x, v.z) < .4) { st.on = true; st.s = -1; st.p.copy(F); } continue; } // 움직이는 발을 바로 세우면 한 프레임에 멈춰 튄다: 목표가 느려졌을 때 디딘다
      if (st.s < 0) {
        // 디딘 발을 자세가 들어 올리면(0.09m 위로) 곧장 놓지 않고 딛기처럼 옮겨 간다(바로 놓으면 한 프레임에 0.2m 튀었다)
        // 붙잡아 둔 발 위로 엉덩이가 지나가면(엉덩이-발 0.3m 안) 다리가 다 접혀 무릎이 뒤집혔다(0.41): 그때도 목표를 쫓아가 놓는다
        const d = Math.hypot(F.x - st.p.x, F.z - st.p.z), busy = S[1 - i].s >= 0 && S[1 - i].s < .6, nh = this.J[HIP_IDX[i]].distanceTo(_tdp4.set(st.p.x, F.y, st.p.z)) < .3 || Math.hypot(v.x, v.z) > 1.2; // 목표 발이 빨리(1.2m/s 넘게) 움직이면 자세가 일부러 다리를 옮기는 중이다
        if (F.y > .09 || nh || d > (busy ? .25 : .12)) {
          st.s = 0; st.a.copy(st.p); st.lift = F.y > .09 || nh || d > .35; // 자세 자체가 다리를 크게 옮기면(0.35m 넘게, 마운트로 넘어가며 3m/s) 딛기로는 못 따라가 0.8m를 한 번에 딛다가 엉덩이 밑을 지나며 무릎이 뒤집혔다: 목표를 쫓아가 놓는다
          // 내려 딛는 발은 디딜 자리를 처음에 정한다(목표를 계속 쫓으면 내려앉는 순간 그 속도가 한 프레임에 0이 되어 0.1 튀었다): 지금 목표 + 0.15초 앞
          if (!st.lift) { v.y = 0; if (v.lengthSq() > 1.78) v.setLength(1.333); st.L.copy(F).addScaledVector(v, .15); }
        } else { F.x = st.p.x; F.z = st.p.z; continue; }
      }
      st.s += dt / .2; const k = sstep(Math.min(1, st.s));
      if (st.lift) F.lerpVectors(st.a, keep[i], k);
      else { F.x = st.a.x + (st.L.x - st.a.x) * k; F.z = st.a.z + (st.L.z - st.a.z) * k; }
      F.y += Math.sin(PI * k) * .05;
      if (st.s >= 1) { st.s = -1; if (st.lift) st.on = false; else st.p.set(st.L.x, 0, st.L.z); }
    }
    return keep;
  }
  tdPush(o, u) {
    const T = _FT, oJ = o.J, P = _tdp1.set(0, 0, 0), s = .06;
    for (let k = 0; k < 2; k++) for (const [j1, j2, r] of [[J.PEL, J.CHE, .15], [J.HEAD, J.HEAD, .12]]) for (const [A, B, R] of [[oJ[J.PEL], oJ[J.CHE], .15], [oJ[J.HEAD], oJ[J.HEAD], .12]]) {
      const dl = segDist(_tdp2.addVectors(T[j1], P), _tdp3.addVectors(T[j2], P), A, B), x = r + R - dl;
      if (x <= 0 || dl < 1e-4) continue;
      const m = (x < s ? x * x / (2 * s) : x - s / 2) * .5; // 두 번 돌며 반씩 민다
      P.addScaledVector(_tdp4.subVectors(_sd.c1, _sd.c2), m / dl);
    }
    if (P.y < 0) P.y = 0; // 아래로는 밀지 않는다(골반이 바닥으로 눌려 발이 엉덩이 밑에 깔리며 무릎이 뒤집혔다, 0.32)
    if (P.lengthSq() > .0625) P.setLength(.25);
    P.multiplyScalar(sstep(Math.min(1, u / .25)));
    // 상대 관절이 튀거나 미는 방향이 바뀌면 밀기도 한 프레임에 0.13m 튀었다: 프레임당 1.5cm까지만 바꾼다
    const Q = this.tdPv || (this.tdPv = new V3()); if (u < .05) Q.set(0, 0, 0);
    const dq = _tdp2.subVectors(P, Q), ml = .015 * (this.k60 || 1); if (dq.lengthSq() > ml * ml) dq.setLength(ml); P.copy(Q.add(dq)); // 태클 자세에서 이미 겹쳐 있으면 첫 프레임에 한꺼번에 밀려 엉덩이가 튀었다(0.17): 넘어지기 시작하며 서서히 민다
    for (const j of TD_UP_J) if (j !== J.HAL && j !== J.HAR && j !== J.ELL && j !== J.ELR) T[j].add(P);
  }
  // 거는 쪽 손은 상대 무릎 뒤를 감고, 당하는 쪽 손은 거는 쪽 어깨를 누른다. 끝으로 갈수록 그래플 자세(w)가 덮는다
  tdHands(fa, u) {
    const td = fa.td, o = td.o, T = _FT;
    const rp = td.kind === 'body' ? .4 : td.att ? .22 : .25; // 당하는 쪽도 높은 가드에서 상대 어깨까지 팔꿈치가 0.5m 돌아 내려가므로 0.15면 7프레임 만에 휙 돌았다(팔꿈치 0.16 튐) // 클린치는 손이 목에서 허리까지 멀리 옮겨 가므로 천천히
    const g = sstep(Math.min(1, u / rp)) * (1 - sstep(clamp((u - (td.att ? .5 : .4)) / .35, 0, 1)));
    if (g <= 0) return;
    for (let i = 0; i < 2; i++) {
      const sh = i === 0 ? J.SHL : J.SHR, el = i === 0 ? J.ELL : J.ELR, ha = i === 0 ? J.HAL : J.HAR;
      // 어느 쪽 무릎·어깨를 잡을지는 처음 한 번만 정한다(넘어지며 몸이 돌아도 손이 반대쪽으로 튀지 않게)
      if (!td.pk) {
        const sdA = [J.SHL, J.SHR].map(j => td.side.dot(_fc2.subVectors(T[j], T[J.PEL])) > 0 ? 1 : -1);
        const oL = td.side.dot(_fc2.subVectors(o.J[td.att ? J.KNL : J.SHL], o.J[J.PEL])) > 0 ? 1 : -1;
        td.pk = sdA.map(sd => ({ sd, j: td.att ? (sd === oL ? J.KNL : J.KNR) : (sd === oL ? J.SHL : J.SHR) }));
      }
      const sd = td.pk[i].sd;
      if (td.att) {
        if (td.kind === 'body') _fv.copy(o.J[J.PEL]).addScaledVector(td.side, sd * .13).addScaledVector(td.dir, .1);
        else {
          // 무릎 뒤: 같은 쪽 무릎(싱글렉은 잡은 무릎 하나를 두 손으로)
          const kn = td.kind === 'single' ? KN_IDX[td.leg] : td.pk[i].j;
          _fv.copy(o.J[kn]).addScaledVector(td.dir, .09).addScaledVector(td.side, td.kind === 'single' ? sd * .05 : 0);
        }
      } else _fv.copy(o.J[td.pk[i].j]).addScaledVector(UPV, .07);
      // 몸이 겹치며 넘어가면 잡을 곳이 자기 어깨 5cm 안까지 들어와 접힌 팔의 팔꿈치 방향이 정해지지 않고 위아래로 뒤집혔다(0.18 튐).
      // 어깨에서 0.3m 안으로 들어오면 넘어가는 방향(td.dir)으로 부드럽게 밀어낸다. 미는 쪽은 처음 0.3m 안에 들어온 프레임에 정해 두어 어깨를 지나쳐도 뒤집히지 않는다
      { const q = Math.max(0, 1 - _fv.distanceTo(T[sh]) / .3), pk = td.pk[i];
        if (q > 0) { if (pk.ps === undefined) pk.ps = _fc2.subVectors(_fv, T[sh]).dot(td.dir) >= 0 ? 1 : -1; _fv.addScaledVector(td.dir, pk.ps * .3 * q * q); } }
      _fc3.copy(T[el]); const hx = _fc4.copy(T[ha]);
      // 잡을 곳이 어깨 가까이(0.1m) 있으면 팔이 다 접혀, 고정 폴(옆·아래)과 어깨→손 방향이 엇갈리는 순간 팔꿈치가 한 프레임에 0.5m 뒤집혔다
      //   (싱글렉으로 하프 위에 넘어지며 상대 무릎을 잡을 때 27m/s). 지난 프레임 팔꿈치 방향(어깨 기준)을 폴로 써서 팔꿈치가 이어지게 한다
      const pk = td.pk[i], pole = pk.ep ? _fc2.copy(pk.ep) : _fc2.copy(td.side).multiplyScalar(sd).addScaledVector(UPV, -.4);
      twoBone(T[sh], _fv, DIM.up, DIM.fo, pole, _fc5, _fc6);
      (pk.ep || (pk.ep = new V3())).subVectors(_fc5, T[sh]);
      T[el].lerpVectors(_fc3, _fc5, g); T[ha].lerpVectors(hx, _fc6, g);
    }
  }
  zones() {
    const Jn = this.J;
    return [
      ['head', _z1.copy(Jn[J.HEAD]).setY(Jn[J.HEAD].y - .05), _z2.copy(Jn[J.HEAD]).setY(Jn[J.HEAD].y + .05), .12],
      ['body', _z3.lerpVectors(Jn[J.PEL], Jn[J.CHE], .1), _z4.lerpVectors(Jn[J.PEL], Jn[J.CHE], .95), .16],
      ['legs', Jn[J.HIPL], Jn[J.KNL], .085], ['legs', Jn[J.HIPR], Jn[J.KNR], .085],
      ['legs', Jn[J.KNL], Jn[J.FTL], .06], ['legs', Jn[J.KNR], Jn[J.FTR], .06]
    ];
  }
}
const _z1 = new V3(), _z2 = new V3(), _z3 = new V3(), _z4 = new V3(), _f5 = new V3(), _fb = new V3();
const IR_SIGN = -1; // 옆으로 가속하면 그쪽으로 기운다(측정으로 부호 확인)
