'use strict';
// ---------- 공용 수학/유틸 ----------
const V3 = THREE.Vector3, QT = THREE.Quaternion;
const UPV = new V3(0, 1, 0), ZV = new V3(0, 0, 1), XV = new V3(1, 0, 0);
const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeIn = t => { t = clamp(t, 0, 1); return t * t; };
const easeOut = t => { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); };
const kexp = (k, dt) => 1 - Math.exp(-k * dt);
const wrapA = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const rnd = (a, b) => a + Math.random() * (b - a);
const chance = p => Math.random() < p;
const pick = a => a[(Math.random() * a.length) | 0];
const _eul = new THREE.Euler();
const qYaw = (y, o = new QT()) => o.setFromAxisAngle(UPV, y);
const qEul = (x, y, z, o = new QT()) => o.setFromEuler(_eul.set(x, y, z, 'YXZ'));
const qAx = (ax, a, o = new QT()) => o.setFromAxisAngle(ax, a);
// 좌표계: 파이터 로컬 +x = 왼쪽, +y = 위, +z = 앞. yaw=0이면 앞이 월드 +z.
function fwdV(y, o = new V3()) { return o.set(Math.sin(y), 0, Math.cos(y)); }
function leftV(y, o = new V3()) { return o.set(Math.cos(y), 0, -Math.sin(y)); }
// (ox,oz) 원점, yaw 회전 프레임의 로컬 좌표 → 월드
function fl(ox, oz, yaw, lx, ly, lz, o = new V3()) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return o.set(ox + lx * c + lz * s, ly, oz - lx * s + lz * c);
}
function flDir(yaw, lx, ly, lz, o = new V3()) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return o.set(lx * c + lz * s, ly, -lx * s + lz * c);
}
function bez(a, c, b, t, o) {
  const u = 1 - t;
  return o.set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z);
}
function bez3(a, b, c, d, t, o) {
  const u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t;
  return o.set(A * a.x + B * b.x + C * c.x + D * d.x, A * a.y + B * b.y + C * c.y + D * d.y, A * a.z + B * b.z + C * c.z + D * d.z);
}
// 선분-선분 최단거리 (Ericson). 접점 중앙은 segDist.pt
const _sd = { d1: new V3(), d2: new V3(), r: new V3(), c1: new V3(), c2: new V3() };
function segDist(p1, q1, p2, q2) {
  const { d1, d2, r, c1, c2 } = _sd;
  d1.subVectors(q1, p1); d2.subVectors(q2, p2); r.subVectors(p1, p2);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r); let s, t;
  if (a <= 1e-9 && e <= 1e-9) { s = t = 0; }
  else if (a <= 1e-9) { s = 0; t = clamp(f / e, 0, 1); }
  else {
    const c = d1.dot(r);
    if (e <= 1e-9) { t = 0; s = clamp(-c / a, 0, 1); }
    else {
      const b = d1.dot(d2), den = a * e - b * b;
      s = den !== 0 ? clamp((b * f - c * e) / den, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  c1.copy(p1).addScaledVector(d1, s); c2.copy(p2).addScaledVector(d2, t);
  segDist.pt.addVectors(c1, c2).multiplyScalar(.5);
  return c1.distanceTo(c2);
}
segDist.pt = new V3();

// ---------- 경기장 (옥타곤 경계: 디자인은 나중에) ----------
const ARENA_APO = 4.4; // 중심~철장 면 거리
const OCT = [];
for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; OCT.push({ nx: Math.cos(a), nz: Math.sin(a) }); }
// 킥복싱 링: 네모, 로프 안쪽까지 3.6m(로프 안 7.2m 네모, K-1·글로리 링 크기쯤). 면 방향은 x·z축
const RING_APO = 3.6, RING_N = [{ nx: 1, nz: 0 }, { nx: -1, nz: 0 }, { nx: 0, nz: 1 }, { nx: 0, nz: -1 }];
let ARENA_N = OCT, ARENA_A = ARENA_APO; // 지금 경기장의 벽 방향·거리(setArena로 바꾼다)
// 링 로프 반동: 로프 쪽으로 밀고 들어가던 속도를 안쪽으로 되튕긴다(벽처럼 딱 멈추지 않고 로프에 튕겨 나온다). 부딪힌 면 번호와 속도를 돌려준다
function ropeBounce(p, v, m) {
  let hit = null;
  for (let i = 0; i < 4; i++) { const e = RING_N[i], d = p.x * e.nx + p.z * e.nz - (RING_APO + .15 - m), vn = v.x * e.nx + v.z * e.nz;
    if (d > -.03 && vn > .5) { v.x -= e.nx * vn * 1.5; v.z -= e.nz * vn * 1.5; hit = { i, v: vn }; } }
  return hit;
}
// 링은 로프가 몸에 닿도록 중심점 한계를 0.15m 더 바깥에 둔다(로프는 얇아, 그대로면 몸이 로프 20cm 앞에서 보이지 않는 벽에 멈췄다)
function setArena(ring) { ARENA_N = ring ? RING_N : OCT; ARENA_A = ring ? RING_APO + .15 : ARENA_APO; }
// 부드러운 한계: 한계보다 k(m) 안쪽부터 서서히 눌러 한계에 닿는다. 휘두르던 손이 철망에 걸리는 순간 한 프레임에 8cm씩 밀려났다(스피닝 백 피스트)
function arenaSoft(p, m, k) {
  for (const e of ARENA_N) {
    const d = p.x * e.nx + p.z * e.nz - (ARENA_A - m - k);
    if (d > 0) { const q = d - k * Math.tanh(d / k); p.x -= e.nx * q; p.z -= e.nz * q; }
  }
}
function arenaClamp(p, m) {
  for (const e of ARENA_N) {
    const d = p.x * e.nx + p.z * e.nz - (ARENA_A - m);
    if (d > 0) { p.x -= e.nx * d; p.z -= e.nz * d; }
  }
}
