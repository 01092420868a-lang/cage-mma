'use strict';
// ---------- Jolt Physics(JoltPhysics.js, MIT): 넉다운·KO 래그돌 ----------
// 몸을 캡슐 13개(골반·몸통·머리·위팔·아래팔·넓적다리·정강이·발)로 만들고 관절은 스윙-트위스트(어깨·고관절·목·허리·발목)와
// 경첩(팔꿈치·무릎: 펴진 상태에서 굽는 쪽으로만)으로 잇는다. 바닥과 철망 8면은 고정 상자.
// Jolt는 3MB라 게임이 뜬 뒤 따로 불러오고, 오기 전이나 실패하면 예전 점-막대 래그돌(body.js Ragdoll)을 쓴다. 주소에 ?nojolt가 있으면 부르지 않는다.
// 래그돌 출력은 예전과 같은 18관절 위치(p[])라 나머지 코드는 그대로다.
const PH_PARTS = [
  // [관절 a, 관절 b, 반지름, 질량, 부모, 연결 관절 위치(a→b 비율 또는 관절), 종류, 원뿔 반각°, 비틀림°]
  { a: J.HIPL, b: J.HIPR, r: .12, m: 11, par: -1 },                                   // 0 골반
  { a: J.PEL, b: J.CHE, r: .15, m: 28, par: 0, k: 'st', at: [J.PEL, J.CHE, .2], cone: 30, tw: 25, s0: .35 }, // 1 몸통
  { a: J.HEAD, b: J.HEAD, r: .11, m: 5, par: 1, k: 'st', at: [J.CHE, J.HEAD, .45], cone: 40, tw: 45 },      // 2 머리
  { a: J.SHL, b: J.ELL, r: .05, m: 2.3, par: 1, k: 'st', at: J.SHL, cone: 100, tw: 40 },  // 3 위팔 L
  { a: J.SHR, b: J.ELR, r: .05, m: 2.3, par: 1, k: 'st', at: J.SHR, cone: 100, tw: 40 },  // 4 위팔 R
  { a: J.ELL, b: J.HAL, r: .046, m: 1.8, par: 3, k: 'el', at: J.ELL },                    // 5 아래팔 L
  { a: J.ELR, b: J.HAR, r: .046, m: 1.8, par: 4, k: 'el', at: J.ELR },                    // 6 아래팔 R
  { a: J.HIPL, b: J.KNL, r: .075, m: 9, par: 0, k: 'st', at: J.HIPL, cone: 65, tw: 30 },   // 7 넓적다리 L
  { a: J.HIPR, b: J.KNR, r: .075, m: 9, par: 0, k: 'st', at: J.HIPR, cone: 65, tw: 30 },   // 8 넓적다리 R
  { a: J.KNL, b: J.FTL, r: .055, m: 4, par: 7, k: 'kn', at: J.KNL },                       // 9 정강이 L
  { a: J.KNR, b: J.FTR, r: .055, m: 4, par: 8, k: 'kn', at: J.KNR },                       // 10 정강이 R
  { a: J.FTL, b: J.TOEL, r: .04, m: 1.1, par: 9, k: 'st', at: J.FTL, cone: 30, tw: 10 },   // 11 발 L
  { a: J.FTR, b: J.TOER, r: .04, m: 1.1, par: 10, k: 'st', at: J.FTR, cone: 30, tw: 10 }   // 12 발 R
];
// 각 관절이 따라가는 몸 조각
const PH_OWN = []; PH_OWN[J.PEL] = 0; PH_OWN[J.HIPL] = 0; PH_OWN[J.HIPR] = 0; PH_OWN[J.CHE] = 1; PH_OWN[J.SHL] = 1; PH_OWN[J.SHR] = 1;
PH_OWN[J.HEAD] = 2; PH_OWN[J.NOSE] = 2; PH_OWN[J.ELL] = 3; PH_OWN[J.ELR] = 4; PH_OWN[J.HAL] = 5; PH_OWN[J.HAR] = 6;
PH_OWN[J.KNL] = 7; PH_OWN[J.KNR] = 8; PH_OWN[J.FTL] = 9; PH_OWN[J.FTR] = 10; PH_OWN[J.TOEL] = 11; PH_OWN[J.TOER] = 12;
const _ph1 = new V3(), _ph2 = new V3(), _ph3 = new V3(), _ph4 = new V3(), _ph5 = new V3(), _phq = new QT(), _phq2 = new QT();

const Phys = {
  J: null, ready: false, t: -1, live: [],
  load() {
    if (this._ld || typeof document === 'undefined' || /[?&]nojolt/.test(location.search)) return; this._ld = true;
    const s = document.createElement('script'); s.src = 'src/vendor/jolt-physics.js'; s.async = true;
    s.onload = () => { try { Jolt().then(m => this.init(m)).catch(e => console.log('Jolt 초기화 실패', e && e.message)); } catch (e) { console.log('Jolt 초기화 실패', e && e.message); } };
    s.onerror = () => console.log('Jolt를 불러오지 못해 기본 래그돌을 씁니다');
    document.head.appendChild(s);
  },
  init(Jo) {
    const st = new Jo.JoltSettings();
    const ol = new Jo.ObjectLayerPairFilterTable(2); ol.EnableCollision(0, 1); ol.EnableCollision(1, 1);
    const bp = new Jo.BroadPhaseLayerInterfaceTable(2, 2); bp.MapObjectToBroadPhaseLayer(0, new Jo.BroadPhaseLayer(0)); bp.MapObjectToBroadPhaseLayer(1, new Jo.BroadPhaseLayer(1));
    st.mObjectLayerPairFilter = ol; st.mBroadPhaseLayerInterface = bp;
    st.mObjectVsBroadPhaseLayerFilter = new Jo.ObjectVsBroadPhaseLayerFilterTable(bp, 2, ol, 2);
    this.ji = new Jo.JoltInterface(st); Jo.destroy(st);
    this.sys = this.ji.GetPhysicsSystem(); this.bi = this.sys.GetBodyInterface();
    this.J = Jo; this.v = new Jo.Vec3(0, 0, 0); this.rv = new Jo.RVec3(0, 0, 0); this.q = new Jo.Quat(0, 0, 0, 1);
    this.sys.SetGravity(this.vec(0, -9.81, 0));
    // 바닥(윗면 y=0)과 철망(안쪽 면이 ARENA_APO). 철망 면 방향은 util.js OCT와 같다
    this.fixed(new Jo.BoxShape(this.vec(20, .5, 20), .05), 0, -.5, 0, 0);
    const side = 2 * ARENA_APO * Math.tan(PI / 8) + .3; this.wO = []; this.wR = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; this.wO.push(this.fixed(new Jo.BoxShape(this.vec(.1, 1.2, side / 2), .05), Math.cos(a) * (ARENA_APO + .1), 1.1, Math.sin(a) * (ARENA_APO + .1), -a)); }
    for (const e of RING_N) { const b = this.fixed(new Jo.BoxShape(this.vec(.1, 1.2, RING_APO + .5), .05), e.nx * (RING_APO + .1), 1.1, e.nz * (RING_APO + .1), -Math.atan2(e.nz, e.nx)); this.bi.RemoveBody(b.GetID()); this.wR.push(b); }
    this.ring = false;
    // 한 선수 안에서 이웃 조각끼리는 부딪히지 않는다(관절에서 겹친다). 골반-몸통-머리, 몸통-위팔, 골반-넓적다리 등
    this.gf = new Jo.GroupFilterTable(PH_PARTS.length); this.gf.AddRef(); // 참조 수를 하나 쥐고 있어야 래그돌 몸이 다 치워져도 필터가 풀리지 않는다(풀리면 다음 래그돌에서 wasm이 죽었다)
    PH_PARTS.forEach((p, i) => { if (p.par >= 0) this.gf.DisableCollision(i, p.par); });
    for (const [a, b] of [[0, 2], [3, 2], [4, 2], [7, 8], [7, 1], [8, 1], [3, 4]]) this.gf.DisableCollision(a, b);
    this.ready = true; if (ARENA_N === RING_N) this.setWalls(true); // 물리가 늦게 준비되면 그 사이 고른 경기장을 따른다
  },
  vec(x, y, z) { this.v.Set(x, y, z); return this.v; },
  rvec(x, y, z) { this.rv.Set(x, y, z); return this.rv; },
  quat(q) { this.q.Set(q.x, q.y, q.z, q.w); return this.q; },
  fixed(shape, x, y, z, yaw) {
    const Jo = this.J; _phq.setFromAxisAngle(UPV, yaw);
    const s = new Jo.BodyCreationSettings(shape, new Jo.RVec3(x, y, z), new Jo.Quat(_phq.x, _phq.y, _phq.z, _phq.w), Jo.EMotionType_Static, 0);
    s.mFriction = .9; const b = this.bi.CreateBody(s); Jo.destroy(s); this.bi.AddBody(b.GetID(), Jo.EActivation_DontActivate); return b;
  },
  // 경기장 벽 바꾸기: 옥타곤 철망 8면 / 킥복싱 링 로프 4면. 안 쓰는 쪽은 세상에서 뺀다(로프는 래그돌이 걸려 넘어가지 않게 높이 1.6m 벽으로)
  setWalls(ring) {
    if (!this.ready || this.ring === !!ring) return; this.ring = !!ring; const Jo = this.J;
    for (const b of ring ? this.wO : this.wR) this.bi.RemoveBody(b.GetID());
    for (const b of ring ? this.wR : this.wO) this.bi.AddBody(b.GetID(), Jo.EActivation_DontActivate);
  },
  // 같은 게임 시각(key)에 여러 래그돌이 불러도 세상은 한 번만 돌린다. 0.1초 넘게 안 불린 래그돌(일어났거나 새 경기)은 치운다
  step(dt, key) {
    if (key === this.t) return; this.t = key;
    for (const r of this.live.slice()) if (key - r.key > .1 || key < r.key) r.remove();
    if (this.live.length) this.ji.Step(clamp(dt, 1 / 240, 1 / 30), dt > 1 / 50 ? 4 : 2); // 한 프레임에 두 번: 한 번이면 접힌 무릎이 바닥에 눌렸다가 20cm씩 튀었다
  }
};

class JoltRagdoll {
  constructor(idx) {
    this.idx = idx; this.p = []; for (let i = 0; i < NJ; i++) this.p.push(new V3());
    this.loc = []; for (let i = 0; i < NJ; i++) this.loc.push(new V3());
    this.bodies = null; this.cons = []; this.t = 0; this.key = 0;
  }
  remove() {
    const P = Phys, Jo = P.J; if (!this.bodies) return;
    for (const c of this.cons) P.sys.RemoveConstraint(c); this.cons = [];
    for (const b of this.bodies) { P.bi.RemoveBody(b.GetID()); P.bi.DestroyBody(b.GetID()); }
    this.bodies = null; const k = P.live.indexOf(this); if (k >= 0) P.live.splice(k, 1);
  }
  start(Jc, Jp, dt, imp, key) {
    const P = Phys, Jo = P.J; this.remove(); this.t = 0; this.key = key || 0;
    const ih = 1 / Math.max(dt || 1 / 60, 1 / 120), V = Jc.map((c, i) => { const v = new V3().subVectors(c, Jp[i]).multiplyScalar(ih); if (v.length() > 5) v.setLength(5); return v; });
    if (imp) for (let i = 0; i < NJ; i++) V[i].addScaledVector(imp.vec, Math.exp(-Jc[i].distanceTo(imp.pos) * 3.5));
    const pel = _ph5.copy(Jc[J.PEL]).sub(_ph4.addVectors(Jc[J.HIPL], Jc[J.HIPR]).multiplyScalar(.5)); // 골반 캡슐을 PEL 가운데로
    this.bodies = PH_PARTS.map((d, i) => {
      const A = _ph1.copy(Jc[d.a]), B = _ph2.copy(Jc[d.b]);
      if (i === 0) { A.add(pel); B.add(pel); }
      if (d.s0) A.lerp(Jc[d.b], d.s0);
      const ax = _ph3.subVectors(B, A), L = ax.length();
      const shape = L < 1e-3 ? new Jo.SphereShape(d.r) : new Jo.CapsuleShape(Math.max(.01, L / 2 - d.r * .5), d.r);
      if (L > 1e-3) _phq.setFromUnitVectors(UPV, ax.multiplyScalar(1 / L)); else _phq.identity();
      const c = A.add(B).multiplyScalar(.5);
      const s = new Jo.BodyCreationSettings(shape, new Jo.RVec3(c.x, c.y, c.z), new Jo.Quat(_phq.x, _phq.y, _phq.z, _phq.w), Jo.EMotionType_Dynamic, 1);
      s.mOverrideMassProperties = Jo.EOverrideMassProperties_CalculateInertia; s.mMassPropertiesOverride.mMass = d.m;
      s.mFriction = .8; s.mRestitution = 0; s.mLinearDamping = .08; s.mAngularDamping = .6;
      s.mCollisionGroup.SetGroupFilter(P.gf); s.mCollisionGroup.SetGroupID(this.idx + 1); s.mCollisionGroup.SetSubGroupID(i);
      // 속도: 조각 양 끝 관절 속도의 평균, 회전은 두 끝 속도 차이에서
      const va = V[d.a], vb = V[d.b], lv = _ph4.addVectors(va, vb).multiplyScalar(.5);
      s.mLinearVelocity = new Jo.Vec3(lv.x, lv.y, lv.z);
      if (L > 1e-3) { const r = _ph1.subVectors(Jc[d.b], Jc[d.a]), w = _ph2.crossVectors(r, _ph4.subVectors(vb, va)).multiplyScalar(1 / r.lengthSq()); if (w.length() > 12) w.setLength(12); s.mAngularVelocity = new Jo.Vec3(w.x, w.y, w.z); }
      const b = P.bi.CreateBody(s); Jo.destroy(s); P.bi.AddBody(b.GetID(), Jo.EActivation_Activate);
      return b;
    });
    // 관절이 따라갈 조각 안의 위치
    for (let i = 0; i < NJ; i++) { const b = this.bodies[PH_OWN[i]], bp = b.GetPosition(), br = b.GetRotation(); _phq.set(br.GetX(), br.GetY(), br.GetZ(), br.GetW()).invert(); this.loc[i].set(Jc[i].x - bp.GetX(), Jc[i].y - bp.GetY(), Jc[i].z - bp.GetZ()).applyQuaternion(_phq); }
    // 관절
    const fwd = _ph5.subVectors(Jc[J.NOSE], Jc[J.HEAD]); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, 1); fwd.normalize();
    PH_PARTS.forEach((d, i) => {
      if (d.par < 0) return;
      const at = Array.isArray(d.at) ? _ph1.lerpVectors(Jc[d.at[0]], Jc[d.at[1]], d.at[2]) : _ph1.copy(Jc[d.at]);
      let c;
      if (d.k === 'st') {
        const tw = _ph2.subVectors(Jc[d.b], Jc[d.a]); if (tw.lengthSq() < 1e-6) tw.subVectors(Jc[J.HEAD], Jc[J.CHE]); tw.normalize();
        const pl = _ph3.crossVectors(tw, fwd); if (pl.lengthSq() < 1e-4) pl.crossVectors(tw, XV); pl.normalize();
        const s = new Jo.SwingTwistConstraintSettings(); s.mSpace = Jo.EConstraintSpace_WorldSpace;
        s.mPosition1 = s.mPosition2 = new Jo.RVec3(at.x, at.y, at.z);
        s.mTwistAxis1 = s.mTwistAxis2 = new Jo.Vec3(tw.x, tw.y, tw.z); s.mPlaneAxis1 = s.mPlaneAxis2 = new Jo.Vec3(pl.x, pl.y, pl.z);
        s.mNormalHalfConeAngle = s.mPlaneHalfConeAngle = d.cone * D2R; s.mTwistMinAngle = -d.tw * D2R; s.mTwistMaxAngle = d.tw * D2R;
        s.mMaxFrictionTorque = d.m * (this.out && i === 1 ? .48 : 1.2); // 힘 빠진 근육 정도의 저항: 팔다리가 바람개비처럼 돌지 않게
        c = s.Create(this.bodies[d.par], this.bodies[i]); Jo.destroy(s);
      } else {
        // 경첩: 펴진 상태(0)에서 굽는 쪽으로 150°까지. 축은 지금 굽은 방향(거의 펴졌으면 무릎은 발끝, 팔꿈치는 얼굴 방향으로 굽는다고 본다)
        const pj = d.k === 'kn' ? (i === 9 ? J.HIPL : J.HIPR) : (i === 5 ? J.SHL : J.SHR), u = _ph2.subVectors(Jc[d.a], Jc[pj]).normalize(), l = _ph3.subVectors(Jc[d.b], Jc[d.a]).normalize();
        const h = _ph4.crossVectors(u, l);
        if (d.k === 'kn') { const f = _ph1.subVectors(Jc[d.b === J.FTL ? J.TOEL : J.TOER], Jc[d.b]).normalize(); h.crossVectors(f, u); if (h.lengthSq() < 1e-3) h.subVectors(Jc[J.HIPR], Jc[J.HIPL]).multiplyScalar(i === 9 ? 1 : 1); }
        else if (h.length() < .25) h.crossVectors(u, fwd);
        if (h.lengthSq() < 1e-6) h.subVectors(Jc[J.SHR], Jc[J.SHL]);
        h.normalize();
        const th0 = Math.atan2(_ph1.crossVectors(u, l).dot(h), u.dot(l));
        const at2 = _ph1.copy(Jc[d.at]), n = _ph5.copy(u).addScaledVector(h, -u.dot(h)).normalize();
        const s = new Jo.HingeConstraintSettings(); s.mSpace = Jo.EConstraintSpace_WorldSpace;
        s.mPoint1 = s.mPoint2 = new Jo.RVec3(at2.x, at2.y, at2.z);
        s.mHingeAxis1 = s.mHingeAxis2 = new Jo.Vec3(h.x, h.y, h.z); s.mNormalAxis1 = s.mNormalAxis2 = new Jo.Vec3(n.x, n.y, n.z);
        // 무릎은 126°까지: 150°까지 접히면 발꿈치가 엉덩이에 끼여 눌린 힘이 한 번에 풀리며 무릎이 튀었다
        s.mLimitsMin = Math.min(-.03 - th0, 0); s.mLimitsMax = Math.max((d.k === 'kn' ? 2.2 : 2.6) - th0, 0); s.mMaxFrictionTorque = d.m * .8;
        c = s.Create(this.bodies[d.par], this.bodies[i]); Jo.destroy(s);
        fwd.subVectors(Jc[J.NOSE], Jc[J.HEAD]); fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, 1); fwd.normalize();
      }
      P.sys.AddConstraint(c); this.cons.push(c);
    });
    P.live.push(this); this.read();
  }
  step(dt, key) {
    if (!this.bodies) return; this.t += dt; if (key !== undefined) this.key = key;
    if (this.out) this.slump();
    this.limp();
    Phys.step(dt, this.key); this.read();
  }
  // 정신을 잃은 몸(out)은 균형을 잡지 못한다: 골반이 내려앉았는데 상체가 서 있으면 기운 쪽으로 서서히 무너뜨린다. 허리 저항만으로 꼿꼿이 앉은 채 멈추곤 했다(백 스핀 킥·앞차기 KO 180번 중 13~16번 → 4~7번)
  // 가슴 위로 뜬 팔을 내린다(body.js limpArm). 팔꿈치 아래는 손 7: 팔꿈치 3 높이로 본다
  limp() {
    const c = this.bodies[1].GetLinearVelocity().GetY(), C = this.p[J.CHE].y;
    for (const [i, a, b, m] of [[3, J.SHL, J.ELL, 2.3], [4, J.SHR, J.ELR, 2.3], [5, J.ELL, J.HAL, 1.8], [6, J.ELR, J.HAR, 1.8]]) { const f = m * limpArm(i > 4 ? this.p[b].y * .7 + this.p[a].y * .3 : this.p[b].y, this.bodies[i].GetLinearVelocity().GetY(), C, c); if (f > .05) Phys.bi.AddForce(this.bodies[i].GetID(), Phys.vec(0, -f, 0), Phys.J.EActivation_Activate); }
  }
  slump() {
    const C = this.p[J.CHE], P = this.p[J.PEL], T = 60 * sstep(clamp((this.t - .3) / .5, 0, 1)) * (1 - sstep(clamp((P.y - .35) / .2, 0, 1))) * sstep(clamp((C.y - P.y - .08) / .15, 0, 1)) * (1 - sstep(clamp((this.t - 4) / .5, 0, 1))); if (T < .6) return;
    const x = C.x - P.x, z = C.z - P.z, l = Math.max(.05, Math.hypot(x, z));
    Phys.bi.AddTorque(this.bodies[1].GetID(), Phys.vec(z / l * T, 0, -x / l * T), Phys.J.EActivation_Activate);
  }
  read() {
    for (let i = 0; i < NJ; i++) {
      const b = this.bodies[PH_OWN[i]], bp = b.GetPosition(), br = b.GetRotation();
      _phq.set(br.GetX(), br.GetY(), br.GetZ(), br.GetW());
      this.p[i].copy(this.loc[i]).applyQuaternion(_phq).add(_ph1.set(bp.GetX(), bp.GetY(), bp.GetZ()));
      if (this.p[i].y < .02) this.p[i].y = .02;
    }
  }
}
