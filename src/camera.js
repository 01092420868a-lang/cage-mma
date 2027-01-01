'use strict';
// ---------- 카메라: 어깨 너머 3인칭 / 1인칭 / 중계 시점 ----------
const _c1 = new V3(), _c2 = new V3(), _c3 = new V3(), _c4 = new V3();
class CamRig {
  constructor(fov) {
    this.cam = new THREE.PerspectiveCamera(fov, 1, .04, 200);
    this.pos = new V3(0, 2.2, 6); this.look = new V3(0, 1, 0); this.side = 1; this.init = false;
    this.vp = new V3(); this.vl = new V3();
  }
  // 임계 감쇠 스프링(정확해, 어떤 dt에도 안정): 목표가 한 번에 바뀌어도 속도는 이어진다.
  // 예전 1차 지연(lerp)은 목표가 바뀌는 순간 카메라가 그 쪽으로 '툭' 출발했다(스탠딩↔그라운드 전환 때 위치 2차 차분 0.24m)
  static spr(x, v, t, w, dt) {
    const e = Math.exp(-w * dt);
    for (const c of ['x', 'y', 'z']) { const y = x[c] - t[c], q = v[c] + w * y; x[c] = t[c] + (y + q * dt) * e; v[c] = (v[c] - w * q * dt) * e; }
  }
  // 두 가슴 사이 방향. 가슴이 겹치거나 엇갈리면 방향이 순간 뒤집혀 화면이 휙 돌아가므로,
  // 가까울수록 천천히 따라가는 평활 방향을 쓴다
  sdir(x, z, dt, r = 8, slow) {
    const l = Math.hypot(x, z), d = this.sd || (this.sd = { x: 0, z: 1, ok: false });
    if (l > 1e-4) {
      x /= l; z /= l;
      if (!d.ok || (!slow && l > .5 && d.x * x + d.z * z < -.3)) { d.x = x; d.z = z; d.ok = true; } // 처음이거나 시점 전환으로 기준이 뒤바뀐 경우
      else { const k = kexp(r * clamp((l - .1) / .4, 0, 1), dt); d.x += (x - d.x) * k; d.z += (z - d.z) * k; const m = Math.hypot(d.x, d.z) || 1; d.x /= m; d.z /= m; }
    }
    return [d.x, d.z];
  }
  update(dt, mode, f, o, g) {
    const tp = _c1, tl = _c2; let k = 6;
    // 라운드 시작처럼 선수가 한 프레임에 0.8m 넘게 옮겨지면(순간이동) 카메라도 바로 붙인다. 전에는 스프링이 경기장을 가로질러 0.5초 동안 날아갔다
    { const lp = this.lastP || (this.lastP = [new V3(), new V3()]); let jump = false;
      g.F.forEach((F, i) => { const c = F.J[J.CHE]; if (this.init && lp[i].distanceToSquared(c) > .64) jump = true; lp[i].copy(c); });
      if (jump) this.init = false; }
    const gr = g.gr;
    // 온라인 참가자의 g.result는 결과 표가 뜰 때(4초) 채워지므로 방장이 보낸 결과를 바로 본다
    const rs = Net.snap && Net.snap.res, wr = g.netMode === 'guest' ? rs && g.F[rs.w] : g.result && g.result.w;
    const win = f && !gr && g.phase === 'over' && g.phaseT > 1 && wr === f && f.state === 'idle'; if (!win) this.wn = null; else if (mode === 'fp' && !this.wn) this.init = false; // 1인칭은 머리에서 빠져나오며 화면이 휙 돌지 않게 장면을 바로 바꾼다
    if (mode === 'fp' && f && (win || f.state === 'ko' || f.state === 'down' || f.state === 'tapped')) mode = 'shoulder';
    if (mode === 'broadcast' || !f) {
      const a = g.F[0].J[J.CHE], b = g.F[1].J[J.CHE];
      const m = _c3.addVectors(a, b).multiplyScalar(.5);
      const sep = Math.hypot(b.x - a.x, b.z - a.z), [dx, dz] = this.sdir(b.x - a.x, b.z - a.z, dt);
      let nx = -dz, nz = dx;
      if ((this.pos.x - m.x) * nx + (this.pos.z - m.z) * nz < 0) { nx = -nx; nz = -nz; }
      const low = gr && gr.pos !== 'CLINCH';
      const dist = 2.9 + sep * 1.0 + (low ? .4 : 0);
      tp.set(m.x + nx * dist, low ? 2.1 : 1.65, m.z + nz * dist);
      tl.set(m.x, low ? .45 : 1.05, m.z); k = 3.5;
    } else if (mode === 'fp') {
      const h = f.J[J.HEAD], n = f.J[J.NOSE];
      const fwd = _c3.subVectors(n, h).normalize(); if (f.hsm) fwd.y += f.hsm.a; // 턱을 당기고 끄덕이는 몫(headSoft)은 화면에 넣지 않는다
      tp.copy(h).addScaledVector(fwd, .09); tp.y += .03;
      tl.copy(h).addScaledVector(fwd, 2);
      // 서 있을 때: 상대를 보는 방향에 내 얼굴 방향을 최대 45%까지 섞는다. 얼굴이 상대에게서 돌아갈수록 덜 섞는다.
      //   전에는 '얼굴 앞 2m'와 상대 머리를 점끼리 섞어서, 도는 기술로 얼굴이 뒤를 보면 보는 점이 눈을 지나가며 화면이 한 프레임에 30도씩 뒤집혔다
      if (o && !gr) {
        const od = _c4.subVectors(o.J[J.HEAD], h), ol = od.length() || 1; od.multiplyScalar(1 / ol);
        const w = .45 * sstep((fwd.dot(od) - .1) / .8), oy = od.y;
        tl.copy(h).addScaledVector(od.multiplyScalar(1 - w).addScaledVector(fwd, w).normalize(), 2);
        // 시선을 10도쯤 내린다: 상대 머리를 똑바로 보면 화면 위쪽 절반이 어두운 관중석이고 상대는 가슴 아래가 잘렸다. 발차기를 하는 동안에는 더 내려다봐서 내 다리가 보인다
        const sk = f.strike; this.fkp = (this.fkp || 0) + ((sk && sk.d.limb === 'f' && sk.ph < 2 ? 1 : 0) - (this.fkp || 0)) * kexp(7, dt);
        tl.y = Math.max(tl.y - .36 - .4 * this.fkp, h.y + 2 * (oy - .4)); // 상대 머리가 화면 위로 잘리지 않는 데까지만
      } else if (o) tl.lerp(o.J[J.HEAD], .45);
      k = 22;
    } else { // shoulder
      // 누가 쓰러졌을 때는 방향을 천천히 따라간다: 쓰러진 상대가 내 선수 너머(카메라 쪽)로 넘어가면 방향이 뒤집혀 카메라가 0.4초 만에 반대편으로 날아갔다
      const fc = f.J[J.CHE], oc = o.J[J.CHE], dn = !gr && [f, o].some(q => q.state === 'down' || q.state === 'ko');
      const [dx, dz] = this.sdir(oc.x - fc.x, oc.z - fc.z, dt, gr ? 8 : dn ? 2.5 : 14, dn);
      const rx = -dz, rz = dx; // 오른쪽
      if (gr && gr.pos !== 'CLINCH') {
        // 그라운드: 깔린 선수 몸이 놓인 축(A.yaw)의 옆에서 비스듬히 내려다본다(중계 화면처럼). 전에는 내 선수 등 뒤 2m 높이라
        // 마운트·가드 위에서 내 몸이 상대를 거의 다 가렸다. 지금 카메라가 있는 쪽을 유지하고, 내 쪽(등 뒤)으로 조금 치우친다
        // 사이드 컨트롤은 위 선수가 깔린 선수와 직각으로 엎드려 옆에서 보면 위 선수 엉덩이가 다 가린다: 축을 45° 돌린 대각선에서 본다
        const ay = gr.A.yaw + (gr.pos === 'SIDE' ? PI / 4 : 0), ax = gr.A.x, az = gr.A.z, sx = Math.sin(ay), sz = Math.cos(ay);
        let nx = -sz, nz = sx; if ((this.pos.x - ax) * nx + (this.pos.z - az) * nz < 0) { nx = -nx; nz = -nz; }
        // 사이드 컨트롤에서 위 선수 엉덩이 쪽 대각선에 서면 엉덩이·다리가 화면 앞을 다 막는다(머리가 가린 시간 50%): 엉덩이가 카메라 쪽으로 0.1m 넘게 나와 있으면 반대쪽으로 옮긴다
        if (gr.pos === 'SIDE' && gr.top) { const P = gr.top.J[J.PEL]; if ((P.x - ax) * nx + (P.z - az) * nz > .1) { nx = -nx; nz = -nz; } }
        tp.set(ax + nx * 2.2 - dx * .9, 2.25, az + nz * 2.2 - dz * .9);
        tl.set(ax, .35, az); k = 3.5;
      } else {
        // 내 선수 오른쪽 1.5m·뒤 1.9m·높이 2.2m(머리 위)에서 본다. 옆 1.3m·뒤 2.7m에서는 킥복싱 거리(1m 안팎)에서 상대가 내 등 뒤에 겹쳐,
        // 상대 가슴이 14~17%, 공격해 오는 오른손이 45%의 시간 동안 안 보였고 폰에서는 선수가 작았다(화면 높이의 33%). 지금은 가슴 5%, 키 37%
        tp.set(fc.x - dx * 1.9 + rx * 1.5, 2.2, fc.z - dz * 1.9 + rz * 1.5);
        // 서 있을 때는 더 바짝 따라간다(5 → 7): 상대 오른쪽으로 돌면 카메라가 뒤처져 내 선수가 상대를 0.3초 넘게 통째로 가렸다
        // 보는 점은 두 선수 사이 75%, 내 선수에서 1.4m까지만: 3m 넘게 떨어지면 내 선수가 왼쪽 아래로 밀려 조이스틱과 겹치고 발이 화면 밖으로 나갔다
        const lq = Math.min(.75, 1.4 / (Math.hypot(oc.x - fc.x, oc.z - fc.z) || 1));
        tl.set(lerp(fc.x, oc.x, lq), .9, lerp(fc.z, oc.z, lq)); k = gr || f.state !== 'stand' || o.state !== 'stand' ? 5 : 7;
        // 이긴 내 선수가 세리머니를 할 때: 3.6초에 걸쳐 선수 둘레를 돌아 비스듬한 앞쪽으로 간다(가까운 쪽으로 돈다). 전에는 결과 화면 내내 등만 보였다
        if (win) {
          const W = this.wn || (this.wn = { a: Math.atan2(tp.x - fc.x, tp.z - fc.z), d: 0, t: 0 }); W.t += dt; // KO 다시 보기가 도는 동안에는 여기로 오지 않아 시계도 멈춘다
          // 상대가 쓰러져 있으면 앞이 아니라 옆쪽으로 돌고, 두 선수 사이를 본다: 이긴 선수는 쓰러진 상대를 보고 서서, 정면으로 가면 쓰러진 선수가 화면 아래로 잘렸다(가로 화면에서 몸의 17%만 보임)
          // 세로 화면은 옆이 좁아서 앞쪽에 두되 높이서 내려다본다
          if (!W.d) { W.ko = o.state === 'ko' || o.state === 'down'; W.V = W.ko ? (this.cam.aspect < 1 ? [.5, 3.3, 1.9, .35] : [1.1, 3.1, 1.55, .4]) : [.5, 2.9, 1.55, 0]; const u = wrapA(f.yaw + W.V[0] - W.a), v = wrapA(f.yaw - W.V[0] - W.a); W.d = Math.abs(u) < Math.abs(v) ? u : v; }
          const e = sstep(clamp(W.t / 3.6, 0, 1)), A = W.a + W.d * e, R = lerp(2.42, W.V[1], e), q = W.V[3] * Math.min(1, 1.6 / (Math.hypot(oc.x - fc.x, oc.z - fc.z) || 1)), wx = (oc.x - fc.x) * q * e, wz = (oc.z - fc.z) * q * e;
          tp.set(fc.x + wx + Math.sin(A) * R, lerp(2.2, W.V[2], e), fc.z + wz + Math.cos(A) * R);
          tl.x = lerp(tl.x, fc.x + wx, e); tl.z = lerp(tl.z, fc.z + wz, e); tl.y = lerp(.9, 1.1, e);
        }
      }
    }
    const bpx = tp.x, bpz = tp.z;
    _c4.set(tp.x, 0, tp.z); arenaClamp(_c4, -1.2); tp.x = _c4.x; tp.z = _c4.z;
    // 중계 시점: 선수들이 카메라 쪽 철장 가까이 있으면 카메라가 철장 밖 한계에 막혀 1.8m까지 다가와 발이 화면 아래로 잘렸다.
    // 막혀 줄어든 비율만큼 카메라를 올리고 보는 점을 낮춰 내려다보게 한다(3.9m → 1.8m면 높이 1.65 → 2.5m)
    if (mode === 'broadcast' || !f) { const d0 = Math.hypot(bpx - tl.x, bpz - tl.z), d1 = Math.hypot(tp.x - tl.x, tp.z - tl.z);
      if (d0 > .5 && d1 < d0) { const q = 1 - d1 / d0; tp.y += q * 1.6; if (tl.y > .6) tl.y -= q * .5; } }
    // 어깨 시점: 내 선수가 로프·철장을 등지면 카메라가 바로 뒤 1.5m까지 붙어 내 등이 상대를 가렸다. 줄어든 만큼 카메라를 올려 머리 너머로 내려다본다
    else if (mode === 'shoulder' && f && !g.gr) { const d0 = Math.hypot(bpx - f.pos.x, bpz - f.pos.z), d1 = Math.hypot(tp.x - f.pos.x, tp.z - f.pos.z); if (d1 < d0) { const q = 1 - d1 / d0; tp.y += q * 1.3; tl.y -= q * .15; } }
    if (!this.init) { this.pos.copy(tp); this.look.copy(tl); this.vp.set(0, 0, 0); this.vl.set(0, 0, 0); this.init = true; this.fpt = 1; (this.tpf || (this.tpf = new V3())).copy(tp); (this.tlf || (this.tlf = new V3())).copy(tl); }
    // 목표가 한 번에 바뀌면(가드→사이드에서 내려다보는 축이 45° 돎) 스프링이 첫 프레임에 바로 큰 가속으로 출발해 화면이 툭 움직였다.
    // 목표를 짧게(시간상수 1/(4k)) 한 번 더 걸러 가속이 0에서부터 붙게 한다
    if (mode !== 'fp') { const a = kexp(4 * k, dt); tp.copy(this.tpf.lerp(tp, a)); tl.copy(this.tlf.lerp(tl, a)); } else { this.tpf.copy(tp); this.tlf.copy(tl); }
    // 1인칭은 머리에 붙어 있어야 해서 그대로 바짝 따라간다. 나머지는 스프링(고유진동수 2k: 일정 속도로 따라갈 때 지연이 예전 lerp와 같다)
    // 다운에서 일어나 1인칭으로 돌아올 때(또는 시점을 바꿀 때)는 0.6초에 걸쳐 머리로 들어간다. 전에는 두세 프레임에 3m를 건너뛰었다
    this.fpt = mode !== 'fp' ? 0 : Math.min(1, (this.fpt || 0) + dt / .6);
    if (mode === 'fp') { const a = kexp(k * this.fpt * this.fpt, dt); this.pos.lerp(tp, a); this.look.lerp(tl, a); this.vp.set(0, 0, 0); this.vl.set(0, 0, 0); }
    else { CamRig.spr(this.pos, this.vp, tp, 2 * k, dt); CamRig.spr(this.look, this.vl, tl, 2 * k, dt); }
    // 흔들림 세기도 스프링으로 따라간다(0.1초쯤 뒤에 가장 세다). 전에는 맞는 프레임에 바로 최대가 돼 화면이 한 프레임에 5~6% 확 당겨졌다
    const sa = this.shs || (this.shs = [0, 0]);
    { const w = 40, e = Math.exp(-w * dt), y = sa[0] - g.shake, q = sa[1] + w * y; sa[0] = g.shake + (y + q * dt) * e; sa[1] = (sa[1] - w * q * dt) * e; }
    const sh = (sa[0] > .004 ? sa[0] : 0) * (mode === 'fp' ? .6 : 1); // 1인칭은 상대가 가까워 같은 흔들림도 크게 보인다
    this.cam.position.copy(this.pos);
    // 타격 흔들림: 매 프레임 무작위로 옮기면(60Hz 잡음) 화면이 지글거렸다. 축마다 다른 주파수의 사인(6~9Hz)으로 부드럽게 떤다
    this.sclk = (this.sclk || 0) + dt; // 히트스톱 동안 게임 시간은 느려지므로 화면 시간으로 흔든다
    if (sh > 0) { const t = this.sclk * 2 * PI, ph = this.shp || (this.shp = [rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3)]);
      this.cam.position.add(_c3.set(Math.sin(t * 7.5 + ph[0]), Math.sin(t * 9 + ph[1]), Math.sin(t * 6 + ph[2])).multiplyScalar(sh * .04));
      this.cam.position.lerp(this.look, Math.min(.06, sh * .05)); } // 맞는 순간 카메라가 살짝 당겨 들어갔다 돌아온다
    // 카운터·휘청임: 0.12초쯤에 걸쳐 보는 점 쪽으로 최대 7% 들어갔다가 0.4초 안에 돌아온다. 흔들림처럼 스프링으로 따라가 툭 끊기지 않는다. 1인칭은 뺀다
    { const Z = this.zin || (this.zin = [0, 0]), w = 13, e = Math.exp(-w * dt), y = Z[0] - (g.zmp || 0), q = Z[1] + w * y; Z[0] = (g.zmp || 0) + (y + q * dt) * e; Z[1] = (Z[1] - w * q * dt) * e;
      if (mode !== 'fp' && Z[0] > .002) this.cam.position.lerp(this.look, Math.min(.07, Z[0] * .12)); }
    this.cam.lookAt(this.look);
    this.cam.layers.enableAll();
    if (mode === 'fp' && f) this.cam.layers.disable(1 + f.idx);
  }
}
