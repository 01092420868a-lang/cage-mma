'use strict';
// ---------- 옥타곤: 매트·철망·기둥·패딩·조명 ----------
// 무늬는 시작할 때 캔버스로 그린다(외부 이미지 없음). 로고·글자는 게임 자체 표기만 쓴다.
// 카메라가 철망 밖에 서면(선수가 철망 가까이 있을 때 어깨 시점) 카메라 쪽 철망 면·기둥·패딩을 흐리게 해 시야를 가리지 않는다.
const OCT_H = 1.78, OCT_POST_R = .085;
const _ropeGeo = new THREE.CylinderGeometry(.022, .022, 1, 8), _rp0 = new V3(), _rp1 = new V3(), _rp2 = new V3(), _rp3 = new V3();
const _pv = new V3();
const SWT_N = 160, _dr1 = new V3(), _dr2 = new V3(), _dr3 = new V3(), _dry = new V3(0, 1, 0), _drq = new THREE.Quaternion(), _drm = new THREE.Matrix4();
class Octagon {
  constructor(scene) {
    this.R = ARENA_APO / Math.cos(PI / 8); // 꼭짓점(기둥) 반지름
    this.panels = []; this.posts = [];
    const s = scene, og = this.og = new THREE.Group(); s.add(og); // og: 옥타곤만의 부품(킥복싱 링으로 바꾸면 숨긴다)
    // 경기장 바닥(어두운 객석 바닥)
    // 그림자 받는 큰 면이 겹치면 태블릿 GPU에서 픽셀마다 그림자 계산이 겹친다: 바깥 바닥·단은 그림자를 받지 않는 싼 재질
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x0a0b0d).convertSRGBToLinear() }));
    floor.rotation.x = -PI / 2; floor.position.y = -.02; s.add(floor);
    // 단(플랫폼): 매트보다 0.9m 넓은 팔각 기둥, 옆면은 검정
    const RP = this.R + .9;
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(RP, RP, .02, 8, 1), new THREE.MeshLambertMaterial({ color: 0x0c0d10 }));
    plat.rotation.y = PI / 8; plat.position.y = -.009; og.add(plat);
    // 매트
    const mt = this.matTex(), matM = new THREE.MeshStandardMaterial({ map: mt, roughness: .82, metalness: 0 });
    const mat = new THREE.Mesh(new THREE.CircleGeometry(this.R + .55, 8), matM);
    mat.rotation.x = -PI / 2; mat.position.y = .002; mat.receiveShadow = true; og.add(mat);
    this.matR = this.R + .55;
    // 철망·패딩·기둥
    const wire = this.wireTex(), padM = new THREE.MeshLambertMaterial({ color: 0x15161a });
    const side = 2 * this.R * Math.sin(PI / 8);
    for (let i = 0; i < 8; i++) {
      const a0 = (i + .5) / 8 * TAU - PI / 8, a1 = a0 + TAU / 8; // 기둥 각도(면 가운데가 축 방향에 오도록 22.5° 돌림)
      const am = (a0 + a1) / 2, nx = Math.cos(am), nz = -Math.sin(am);
      const g = new THREE.Group(); g.position.set(nx * ARENA_APO, 0, nz * ARENA_APO); g.rotation.y = am + PI / 2; og.add(g);
      const wm = new THREE.MeshBasicMaterial({ map: wire, transparent: true, alphaTest: .04, depthWrite: false, side: THREE.DoubleSide, color: 0x6c7078 }); // 조명 계산 없는 재질(철망은 화면을 넓게 덮어 픽셀 비용이 크다)
      const tx = wire.clone(); tx.needsUpdate = true; tx.repeat.set(side / .055, (OCT_H - .3) / .055); wm.map = tx;
      const net = new THREE.Mesh(new THREE.PlaneGeometry(side, OCT_H - .3), wm); net.position.y = .3 + (OCT_H - .3) / 2; g.add(net);
      const pm = padM.clone(); pm.transparent = true;
      const top = new THREE.Mesh(new THREE.BoxGeometry(side, .11, .13), pm); top.position.y = OCT_H; top.castShadow = true; g.add(top);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(side, .3, .07), pm); bot.position.set(0, .15, .02); g.add(bot);
      this.panels.push({ g, nx, nz, mats: [wm, pm], o: 1, base: [1, 1] });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) / 8 * TAU - PI / 8 + TAU / 8, x = Math.cos(a) * this.R, z = -Math.sin(a) * this.R;
      const m = padM.clone(); m.transparent = true;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(OCT_POST_R, OCT_POST_R * 1.08, OCT_H + .1, 14), m); p.position.set(x, (OCT_H + .1) / 2, z); p.castShadow = true; og.add(p);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(OCT_POST_R * 1.1, 14, 8, 0, TAU, 0, PI / 2), m); cap.position.set(x, OCT_H + .1, z); p.add(cap); cap.position.set(0, (OCT_H + .1) / 2, 0);
      this.posts.push({ m, p, a: [i, (i + 1) % 8], o: 1 });
    }
    // 위쪽 조명틀: 어두운 팔각 트러스와 밝은 조명판(빛 자체는 장면 조명이 낸다)
    const trM = new THREE.MeshLambertMaterial({ color: 0x1b1c20 }), lightM = new THREE.MeshBasicMaterial({ color: 0xfff6e6 });
    const RT = this.R + .3, tr = new THREE.Mesh(new THREE.TorusGeometry(RT, .06, 6, 8), trM); tr.rotation.x = PI / 2; tr.rotation.z = PI / 8; tr.position.y = 6.2; og.add(tr);
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) / 8 * TAU, L = new THREE.Mesh(new THREE.BoxGeometry(.7, .08, .35), lightM);
      L.position.set(Math.cos(a) * RT, 6.12, -Math.sin(a) * RT); L.rotation.y = a; L.lookAt(0, 0, 0); og.add(L);
    }
    // 객석: 단 바깥 어둠 속에 낮은 계단식 줄(조명을 받지 않는 실루엣)
    this.crowd(s);
    this.oS = { panels: this.panels, posts: this.posts };
    this.ring(s); this.beams(s);
    { const g = new THREE.CircleGeometry(1, 12); g.rotateX(-PI / 2); const M = this.sw = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0x39414e).convertSRGBToLinear(), transparent: true, opacity: .17, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), SWT_N); M.frustumCulled = false; s.add(M); this.mop(); }
  }
  // ---------- 킥복싱 링: 네모 캔버스, 로프 4줄, 코너 기둥과 턴버클 패드(레드·블루·흰 코너) ----------
  // 로프 안쪽 면이 RING_APO(util.js). 링 바닥은 선수 발 높이(y=0)이고, 바깥으로 0.6m 앞치마와 검은 옆면이 바닥까지 내려간다
  ring(s) {
    const rg = this.rgp = new THREE.Group(); rg.visible = false; s.add(rg);
    const A = RING_APO, PA = A + .14; // 기둥 중심(로프 바깥쪽)
    const apron = new THREE.Mesh(new THREE.BoxGeometry(2 * (A + .75), .5, 2 * (A + .75)), new THREE.MeshLambertMaterial({ color: 0x0c0d10 }));
    apron.position.y = -.252; rg.add(apron);
    const cv = new THREE.Mesh(new THREE.PlaneGeometry(2 * (A + .7), 2 * (A + .7)), new THREE.MeshStandardMaterial({ map: this.ringTex(A + .7), roughness: .85, metalness: 0 }));
    cv.rotation.x = -PI / 2; cv.position.y = .002; cv.receiveShadow = true; rg.add(cv);
    const panels = [], posts = [];
    const ropeH = [.42, .76, 1.1, 1.42], ropeC = [0xe9e6df, 0xc8202a, 0xe9e6df, 0x1d4fb8];
    RING_N.forEach((e, i) => {
      const g = new THREE.Group(); g.position.set(e.nx * (A + .05), 0, e.nz * (A + .05)); g.rotation.y = Math.atan2(e.nx, e.nz); rg.add(g); // 로컬 x축이 면을 따라 눕는다
      const mats = [];
      // 로프 한 줄 = 기둥~닿은 점~기둥 두 토막(닿은 점에서 바깥으로 휘게). 길이 1 원기둥을 늘려 쓴다
      const ropes = [];
      ropeH.forEach((h, k) => { const m = new THREE.MeshLambertMaterial({ color: ropeC[k], transparent: true }); mats.push(m);
        const seg = [0, 1].map(() => { const r = new THREE.Mesh(_ropeGeo, m); r.castShadow = k === 3; g.add(r); return r; }); ropes.push({ h, seg }); });
      // 로프를 세로로 묶는 끈 두 개(실제 링처럼 로프가 벌어지지 않게)
      const tm = new THREE.MeshLambertMaterial({ color: 0xe9e6df, transparent: true }); mats.push(tm);
      const ties = [-A / 2.2, A / 2.2].map(x => { const t = new THREE.Mesh(new THREE.BoxGeometry(.03, ropeH[3] - ropeH[0], .03), tm); t.position.set(x, (ropeH[0] + ropeH[3]) / 2, 0); g.add(t); return t; });
      const P = { g, nx: e.nx, nz: e.nz, mats, o: 1, apo: A, ropes, ties, L: PA, mx: 0, sx: 0, sv: 0 }; panels.push(P); this.ropeSet(P);
    });
    // 코너: 레드(-x,-z) · 블루(+x,+z) · 나머지 흰 코너. 기둥은 검정, 패드는 코너 색
    const CR = [[-1, -1, 0xb8141e], [1, 1, 0x1645a8], [1, -1, 0xe8e6e0], [-1, 1, 0xe8e6e0]];
    const side = (x, z) => [x > 0 ? 0 : 1, z > 0 ? 2 : 3]; // 기둥이 붙은 두 면(RING_N 순서)
    for (const [sx, sz, col] of CR) {
      const m = new THREE.MeshLambertMaterial({ color: 0x15161a, transparent: true }), pm = new THREE.MeshLambertMaterial({ color: col, transparent: true });
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, 1.62, 12), m); p.position.set(sx * PA, .81, sz * PA); p.castShadow = true; rg.add(p);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(.2, 1.2, .2), pm); pad.position.set(-sx * .06, -.06, -sz * .06); pad.rotation.y = PI / 4; p.add(pad);
      posts.push({ m, p, a: side(sx, sz), o: 1, extra: pm });
    }
    // 위쪽 네모 조명틀
    const trM = new THREE.MeshLambertMaterial({ color: 0x1b1c20 }), lightM = new THREE.MeshBasicMaterial({ color: 0xfff6e6 });
    for (const e of RING_N) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, 2 * (A + .4)), trM); b.position.set(e.nx * (A + .4), 6.2, e.nz * (A + .4)); b.rotation.y = Math.atan2(e.nz, e.nx) * 0 + (e.nx ? 0 : PI / 2); rg.add(b);
      for (const t of [-.5, .5]) { const L = new THREE.Mesh(new THREE.BoxGeometry(.7, .08, .35), lightM); L.position.set(e.nx * (A + .4) + e.nz * t * A, 6.12, e.nz * (A + .4) + e.nx * t * A); L.lookAt(0, 0, 0); rg.add(L); }
    }
    this.rS = { panels, posts };
  }
  // 로프 휨: P.sx(바깥으로 휜 양, m)와 P.mx(닿은 점의 면 방향 위치)로 로프 토막과 묶음 끈을 놓는다. 가운데가 휠수록 조금 처진다
  ropeSet(P) {
    const L = P.L, mx = clamp(P.mx, -L + .4, L - .4), R4 = P.ropes; let av = 0;
    for (const r of P.ropes) { const s = r.sx || 0; av += s / P.ropes.length;
      _rp0.set(-L, r.h, 0); _rp1.set(mx, r.h - Math.abs(s) * .25, s); _rp2.set(L, r.h, 0);
      for (let i = 0; i < 2; i++) { const a = i ? _rp1 : _rp0, b = i ? _rp2 : _rp1, m = r.seg[i];
        _rp3.subVectors(b, a); const len = _rp3.length(); m.position.addVectors(a, b).multiplyScalar(.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UPV, _rp3.divideScalar(len)); }
    }
    for (const t of P.ties) { const x = t.position.x; const k = x < mx ? (x + L) / (mx + L) : (L - x) / (L - mx); t.position.z = av * k; t.position.y = (R4[0].h + R4[R4.length - 1].h) / 2 - Math.abs(av) * .25 * k; } // 끈도 로프와 함께 처진다
  }
  // 링 로프 움직임: 선수 관절이 로프 면 밖으로 나간 만큼 로프가 밀려 휘고(기대기), rope()로 받은 충격은 스프링처럼 출렁이다 가라앉는다
  ropeTick(dt, F) {
    if (!this.rgp.visible) return;
    for (const P of this.rS.panels) {
      let px = 0, w = 0; for (const r of P.ropes) r.pn = 0;
      for (const f of F) for (const j of f.J) { if (j.y < .25 || j.y > 1.6) continue; const d = j.x * P.nx + j.z * P.nz - (RING_APO - .04); // 관절 중심이 로프 4cm 앞이면 살(두께)이 로프에 닿는다
        if (d > 0) { for (const r of P.ropes) r.pn = Math.max(r.pn, d * clamp(1.25 - Math.abs(j.y - r.h) / .4, 0, 1)); /* 닿은 높이의 로프가 가장 많이 휘고 위아래 로프는 덜 휜다 */ px += (j.x * P.nz - j.z * P.nx) * d; w += d; } }
      if (w > 0) P.mx += (px / w - P.mx) * Math.min(1, dt * 12);
      for (const r of P.ropes) { r.sx = r.sx || 0; r.sv = r.sv || 0;
        r.sv += (140 * (Math.min(.26, r.pn) - r.sx) - 5 * r.sv) * dt; r.sx += r.sv * dt; if (r.sx < -.06) { r.sx = -.06; r.sv = Math.max(0, r.sv); } }
      this.ropeSet(P);
    }
  }
  // 로프에 부딪힘: 면 번호 i, 바깥으로 들어온 속도 v(m/s), 닿은 점 세계 좌표 x,z
  rope(i, v, x, z) { const P = this.rS && this.rS.panels[i]; if (!P) return; SFX.rope(v); P.mx = x * P.nz - z * P.nx; for (const r of P.ropes) r.sv = (r.sv || 0) + Math.min(2.5, .6 + v * 1.5) * clamp(1.2 - Math.abs(r.h - 1.05) / .7, .15, 1); } // 등이 닿는 가운데·위 로프가 크게 출렁인다
  // 링 캔버스 무늬: 밝은 회청색 캔버스, 가운데 게임 로고, 가장자리 짙은 띠
  ringTex(H) {
    const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), px = N / (2 * H);
    x.fillStyle = '#c9ced6'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '40,50,70'},${.03 + Math.random() * .04})`; x.fillRect(Math.random() * N, Math.random() * N, 2, 2); }
    const e = (H - RING_APO + .05) * px; x.fillStyle = '#1b2433'; x.fillRect(0, 0, N, e); x.fillRect(0, N - e, N, e); x.fillRect(0, 0, e, N); x.fillRect(N - e, 0, e, N);
    x.save(); x.translate(N / 2, N / 2); x.strokeStyle = 'rgba(200,32,42,.55)'; x.lineWidth = 10; x.beginPath(); x.arc(0, 0, 1.3 * px, 0, TAU); x.stroke();
    x.fillStyle = 'rgba(200,32,42,.6)'; x.font = `900 ${.62 * px | 0}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CAGE', 0, -.18 * px);
    x.font = `800 ${.24 * px | 0}px sans-serif`; x.fillText('K I C K B O X I N G', 0, .38 * px); x.restore();
    x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `800 ${.2 * px | 0}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 0; k < 4; k++) { x.save(); x.translate(N / 2, N / 2); x.rotate(k * PI / 2); x.fillText('CAGE KICKBOXING', 0, N / 2 - e / 2); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  // 경기장 바꾸기(true = 킥복싱 링)
  setKind(ring) {
    ring = !!ring; this.og.visible = !ring; this.rgp.visible = ring;
    const S = ring ? this.rS : this.oS; this.panels = S.panels; this.posts = S.posts;
  }
  // 매트 무늬: 미색 캔버스에 고운 결, 가운데 원형 로고, 가장자리 짙은 띠와 반복 글자
  matTex() {
    const N = 2048, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), h = N / 2;
    const Rm = this.R + .55, px = h / Rm; // 1m당 픽셀
    x.fillStyle = '#0d0e11'; x.fillRect(0, 0, N, N);
    const oct = (r, rot = PI / 8) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * TAU / 8; x[i ? 'lineTo' : 'moveTo'](h + Math.cos(a) * r, h + Math.sin(a) * r); } x.closePath(); };
    // CircleGeometry(…, 8)의 꼭짓점은 0°부터 45° 간격이므로 캔버스도 같은 각도로 그린다(UV는 x→u, z→-v)
    oct(h, 0); x.fillStyle = '#d8d5ce'; x.fill();
    // 고운 결(작은 점 무늬)
    const img = x.getImageData(0, 0, N, N), d = img.data; let sd = 12345; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < d.length; i += 4) { if (d[i] < 100) continue; const n = (rnd() - .5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(img, 0, 0);
    // 조명이 가운데로 모이는 느낌: 가장자리로 갈수록 조금 어둡게(가운데 2m까지는 그대로)
    { const gr = x.createRadialGradient(h, h, 2 * px, h, h, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,8,6,.2)'); x.fillStyle = gr; oct(h, 0); x.fill(); }
    // 철망 안쪽 짙은 띠(철망 면에서 0.55m 바깥까지 + 안쪽 0.35m)
    const rf = ARENA_APO / Math.cos(PI / 8) * px;
    oct(h, 0); x.save(); x.clip(); x.lineWidth = .9 * px; x.strokeStyle = '#17181c'; oct(rf + .1 * px, 0); x.stroke(); x.restore();
    // 띠 위의 반복 글자
    x.save(); x.fillStyle = 'rgba(235,232,225,.55)'; x.font = `800 ${Math.round(.2 * px)}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) * TAU / 8, r = (ARENA_APO - .2) * px;
      x.save(); x.translate(h + Math.cos(a) * r, h + Math.sin(a) * r); x.rotate(a + PI / 2);
      x.fillText(i % 2 ? 'CHAMPIONSHIP FIGHTING' : 'CAGE MMA', 0, 0); x.restore();
    }
    x.restore();
    // 안쪽 얇은 선(옥타곤 경계 느낌)
    x.lineWidth = .025 * px; x.strokeStyle = 'rgba(40,40,46,.35)'; oct(rf - .5 * px, 0); x.stroke();
    // 가운데 로고: 원 두 개와 글자
    x.save(); x.translate(h, h); x.rotate(PI / 2);
    x.lineWidth = .05 * px; x.strokeStyle = 'rgba(150,28,24,.55)'; x.beginPath(); x.arc(0, 0, 1.05 * px, 0, TAU); x.stroke();
    x.lineWidth = .02 * px; x.beginPath(); x.arc(0, 0, .92 * px, 0, TAU); x.stroke();
    x.fillStyle = 'rgba(150,28,24,.6)'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 italic ${Math.round(.5 * px)}px system-ui, sans-serif`; x.fillText('CAGE', 0, -.18 * px);
    x.font = `800 ${Math.round(.26 * px)}px system-ui, sans-serif`; x.fillText('M  M  A', 0, .3 * px);
    x.restore();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  // 철망: 검은 비닐을 입힌 마름모 철사(가운데 투명)
  wireTex() {
    const N = 64, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
    x.clearRect(0, 0, N, N); x.strokeStyle = '#26282d'; x.lineWidth = 5; x.lineCap = 'round';
    x.beginPath(); x.moveTo(0, N / 2); x.lineTo(N / 2, 0); x.lineTo(N, N / 2); x.lineTo(N / 2, N); x.closePath(); x.stroke();
    x.strokeStyle = 'rgba(120,124,132,.6)'; x.lineWidth = 1.4; x.stroke(); // 철사 위 반사
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  crowd(s) {
    // 관중: 몸통(원기둥)과 머리(구)를 한 지오메트리로 합친 인스턴스 하나(그리기 호출 1번). 조명 계산이 싼 Lambert 재질.
    // 옷 색은 어두운 범위에서 조금씩 다르고, 앉은키·몸 방향도 조금씩 흔든다
    const parts = [new THREE.CylinderGeometry(.17, .2, .5, 6).toNonIndexed(), new THREE.SphereGeometry(.105, 6, 4).toNonIndexed().translate(0, .36, 0)];
    const pos = [], nor = []; for (const g of parts) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    // 들썩임은 정점 셰이더에서: 자리마다 다른 위상·빠르기로 위아래로 뛴다(평소엔 작게, 넉다운·KO·서브미션 때 크게). 행렬을 매 프레임 고치지 않는다
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff }); this.cu = { t: { value: 0 }, a: { value: .15 } }; this.ex = 0; this.exT = 0;
    cm.onBeforeCompile = sh => {
      sh.uniforms.uT = this.cu.t; sh.uniforms.uA = this.cu.a;
      sh.vertexShader = 'uniform float uT;\nuniform float uA;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  float ph = instanceMatrix[3].x * 2.3 + instanceMatrix[3].z * 1.7;
  float jw = 0.5 + 0.5 * sin(uT * (5.0 + fract(ph) * 3.0) + ph * 6.0);
  transformed.y += uA * jw * jw * 0.16 * (0.6 + 0.4 * fract(ph * 7.0));
  transformed.x += uA * 0.03 * sin(uT * 2.1 + ph * 3.0);
#endif`);
    };
    const n = 900, im = new THREE.InstancedMesh(G, cm, n), o = new THREE.Object3D(), col = new THREE.Color(); let k = 0, sd = 7;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pal = [0x24262c, 0x2c2a28, 0x1d2430, 0x302424, 0x2a2e2a, 0x3a3a3e, 0x1a1a1d];
    for (let row = 0; row < 6 && k < n; row++) {
      const r = this.R + 3 + row * 1.1, cnt = Math.floor(TAU * r / .62);
      for (let i = 0; i < cnt && k < n; i++) {
        if (rnd() < .12) continue;
        const a = i / cnt * TAU + row * .3, sc = .9 + rnd() * .2;
        o.position.set(Math.cos(a) * r, .55 + row * .45 + .25 * sc, -Math.sin(a) * r); o.rotation.set(0, a + PI / 2 + (rnd() - .5) * .4, 0); o.scale.set(sc, sc, sc); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
        col.setHex(pal[Math.floor(rnd() * pal.length)]).convertSRGBToLinear().multiplyScalar(.16 + rnd() * .16); im.setColorAt(k, col); // r128은 hex를 선형 값으로 받는다: sRGB로 바꿔 넣어야 어두운 색이 어둡게 보인다
        k++;
      }
    }
    im.count = k; s.add(im);
    // 카메라 플래시: 객석에서 아주 짧게 번쩍이는 흰 점. 점 24개를 돌려 쓰고 그리기 호출은 1번, 켜진 점이 없으면 그리지 않는다
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.22, '#fff'); gr.addColorStop(.4, 'rgba(210,225,255,.35)'); gr.addColorStop(1, 'rgba(180,200,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const PG = new THREE.BufferGeometry(); PG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(72), 3)); PG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72), 3));
    const pt = this.ph = new THREE.Points(PG, new THREE.PointsMaterial({ size: .8, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    pt.frustumCulled = false; pt.visible = false; s.add(pt); this.phT = new Float32Array(24).fill(9); this.phI = 0;
    // 객석 계단
    if (true) return;
    for (let row = 0; row < 6; row++) {
      const r = this.R + 3 + row * 1.1, st = new THREE.Mesh(new THREE.CylinderGeometry(r + .55, r + .55, .45, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 1, side: THREE.BackSide }));
      st.position.y = .55 + row * .45 - .225 + .45; s.add(st);
    }
  }
  // 카메라가 어느 면 밖에 있으면 그 면(과 양 끝 기둥)을 흐리게 한다. 면 평면에서 0.1m 안쪽부터 0.5m 밖까지 부드럽게
  update(cam, dt) {
    const cx = cam.position.x, cz = cam.position.z, k = 1 - Math.exp(-(dt || 1 / 60) * 14);
    for (const p of this.panels) {
      const d = cx * p.nx + cz * p.nz - (p.apo || ARENA_APO); let want = 1 - sstep(clamp((d + .1) / .6, 0, 1)); // 링 로프는 0.15만 남겨도 카메라 바로 앞(0.6m) 로프 토막이 굵은 반투명 원통으로 보였다: 끝까지 지운다
      // 링 로프는 카메라와의 수평 거리로도 흐린다: 코너 옆에 선 카메라는 옆면 안쪽에 있어도 그 면 로프가 눈앞 0.6m를 지나 굵은 원통으로 보였다
      // 옥타곤 철망도 같다: 밖에 0.15를 남기고 거리로는 안 흐리게 했더니 그라운드 화면 앞에 철망·윗봉·기둥이 두 선수를 가렸다
      { const ap = p.apo || ARENA_APO, hl = p.apo ? p.L : ARENA_APO * .4142, tx = -p.nz, tz = p.nx, rx = cx - p.nx * ap, rz = cz - p.nz * ap, al = clamp(rx * tx + rz * tz, -hl, hl), dx = rx - tx * al, dz = rz - tz * al;
        want = Math.min(want, sstep(clamp((Math.hypot(dx, dz) - .5) / 1, 0, 1))); }
      p.o += (want - p.o) * k;
      for (let j = 0; j < p.mats.length; j++) { p.mats[j].opacity = p.o; if (j || p.apo) p.mats[j].depthWrite = p.o > .98; } // 옥타곤 철망(0번)은 늘 깊이를 쓰지 않는다
    }
    // 기둥은 카메라 가까이 오면 화면에 굵은 기둥이 남으므로 면보다 더 빨리(제곱) 사라지게 하고 거의 투명하면 아예 그리지 않는다
    // 링은 한 면만 흐려져도 기둥이 사라져, 남은 옆면 로프 네 줄이 허공에서 뚝 끊겼다: 두 면이 다 흐려졌거나, 기둥이 카메라에 가깝거나(1~2m), 카메라 앞 가운데(8~16°)를 가릴 때만 숨긴다
    const vd = cam.getWorldDirection(_pv), vl = Math.hypot(vd.x, vd.z) || 1; this.vwA = Math.atan2(vd.z, vd.x);
    for (const q of this.posts) { const p0 = this.panels[q.a[0]], p1 = this.panels[q.a[1]]; let o = Math.min(p0.o, p1.o); o *= o;
      if (p0.apo) { const dx = q.p.position.x - cx, dz = q.p.position.z - cz, D = Math.hypot(dx, dz) || 1, an = Math.acos(clamp((dx * vd.x + dz * vd.z) / (D * vl), -1, 1)) * 57.3, w = Math.max(p0.o, p1.o) * sstep(clamp(D - 1, 0, 1)) * lerp(sstep(clamp((an - 8) / 8, 0, 1)), 1, sstep(clamp(D - 4, 0, 1))); q.po = (q.po ?? w) + (w - (q.po ?? w)) * k; o = Math.max(o, q.po); }
      q.o = o; q.m.opacity = q.o; q.m.depthWrite = q.o > .98; if (q.extra) { q.extra.opacity = q.o; q.extra.depthWrite = q.o > .98; } q.p.visible = q.o > .04; }
  }
  // 링 위 빛기둥 넷: 위로 갈수록 밝고 가슴 높이쯤에서 사라지는 옅은 원뿔. 빛을 실제로 비추지는 않는다
  beams(s) {
    const g = new THREE.CylinderGeometry(.22, 1.5, 6, 32, 1, true); g.translate(0, -3, 0);
    // 원뿔 옆면이 시선과 나란해지는 가장자리로 갈수록 옅게 해 윤곽선이 보이지 않게 한다
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vH;varying vec3 vN,vV;void main(){vH=-position.y/6.;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying float vH;varying vec3 vN,vV;void main(){float e=abs(dot(normalize(vN),normalize(vV)));float h=1.-smoothstep(.0,.95,vH);gl_FragColor=vec4(vec3(1.,.95,.86)*(.3*h*e*e),1.);}' });
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, b = new THREE.Mesh(g, m); b.position.set(Math.cos(a) * 3.1, 6.1, Math.sin(a) * 3.1); b.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(-b.position.x * .75, -6.1, -b.position.z * .75).normalize()); s.add(b); }
  }
  // 매트의 땀 얼룩: 세게 맞을수록 많이, 맞은 선수 뒤쪽에 떨어진다. 오래된 것부터 새것으로 바뀐다
  drip(p, from, pw) {
    const M = this.sw, w = from ? _dr1.subVectors(p, from).setY(0).normalize() : _dr1.set(0, 0, 1);
    for (let i = Math.min(5, 1 + (pw / 5 | 0)); i--;) { const d = rnd(.1, .8), e = rnd(-.45, .45), r = rnd(.012, .032) * (Math.random() < .15 ? 3 : 1);
      _drq.setFromAxisAngle(_dry, rnd(0, TAU)); M.setMatrixAt(this.swI = (this.swI + 1) % SWT_N, _drm.compose(_dr2.set(p.x + w.x * d - w.z * e, .006, p.z + w.z * d + w.x * e), _drq, _dr3.set(r, 1, r * rnd(1, 1.7)))); M.count = Math.min(SWT_N, Math.max(M.count, this.swI + 1)); }
    M.instanceMatrix.needsUpdate = true;
  }
  mop() { this.swI = -1; this.sw.count = 0; }
  // 관중 환호: v(0~1)만큼 dur초 동안 크게 들썩이고, 그 뒤 1.5초에 걸쳐 가라앉는다
  cheer(v, dur) { if (v >= this.ex) { this.ex = v; this.exT = dur || 2; } else this.exT = Math.max(this.exT, (dur || 2) * .5); }
  // 카메라 플래시 n개를 dur초에 흩어 터뜨린다. 넷 중 셋은 지금 카메라가 보는 쪽 객석에서 고른다(나머지는 화면 밖일 수 있다)
  photo(n, dur) {
    if (this.noPh == null) this.noPh = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
    if (this.noPh) return; const p = this.ph.geometry.attributes.position;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(rnd(0, 6)), r = this.R + 2.68 + row * 1.1, a = this.vwA != null && i % 4 ? this.vwA + rnd(-.7, .7) : rnd(0, TAU), k = this.phI = (this.phI + 1) % 24;
      p.setXYZ(k, Math.cos(a) * r, 1.08 + row * .45 + rnd(-.05, .12), Math.sin(a) * r); this.phT[k] = -rnd(0, dur);
    }
    p.needsUpdate = true;
  }
  tick(dt) {
    { const C = this.ph.geometry.attributes.color; let on = false;
      for (let i = 0; i < 24; i++) { const t = this.phT[i] += dt, v = t < 0 || t > .16 ? 0 : t < .03 ? 1 : 1 - (t - .03) / .13; if (t < .2) on = true; C.setXYZ(i, v, v, v); }
      if (on) C.needsUpdate = true; this.ph.visible = on; }
    this.cu.t.value += dt; if (this.exT > 0) this.exT -= dt; else this.ex = Math.max(0, this.ex - dt / 1.5);
    this.cu.a.value += (.15 + this.ex - this.cu.a.value) * (1 - Math.exp(-dt * 6));
  }
  // 나눈 화면처럼 한 프레임에 카메라를 여러 대 쓰면 즉시 맞춘다
  snap(cam) { for (const p of this.panels) p.o = 1 - .85 * sstep(clamp((cam.position.x * p.nx + cam.position.z * p.nz - (p.apo || ARENA_APO) + .1) / .6, 0, 1)); this.update(cam, 1); }
}
