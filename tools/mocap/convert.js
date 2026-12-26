// Mixamo FBX → 18관절 위치(로컬 프레임, 미터, 우리 몸 비율로 스케일)
global.THREE = require('three'); global.fflate = require('fflate'); global.window = global; global.self = global;
require('three/examples/js/curves/NURBSUtils.js'); require('three/examples/js/curves/NURBSCurve.js'); require('three/examples/js/loaders/FBXLoader.js');
const fs = require('fs'), path = require('path');
const dir = process.argv[2], out = process.argv[3], FPS = 30;
const MAP = ['Hips', 'Neck', '#HEAD', '#NOSE', 'LeftArm', 'LeftForeArm', '#HAL', 'RightArm', 'RightForeArm', '#HAR', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const R = {}, info = {};
for (const fn of fs.readdirSync(dir).filter(f => f.endsWith('.fbx')).sort()) {
  const b = fs.readFileSync(path.join(dir, fn)), o = new THREE.FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  const B = {}; o.traverse(n => { if (n.name.startsWith('mixamorig')) B[n.name.slice(9)] = n; });
  const clip = o.animations[0], mx = new THREE.AnimationMixer(o), act = mx.clipAction(clip); act.play();
  const n = Math.max(2, Math.round(clip.duration * FPS) + 1), fr = [], W = k => B[k].getWorldPosition(new THREE.Vector3());
  let sc = null;
  for (let f = 0; f < n; f++) {
    mx.setTime(Math.min(clip.duration, f / FPS)); o.updateMatrixWorld(true);
    if (!sc) { const L = W('LeftUpLeg').distanceTo(W('LeftLeg')) + W('LeftLeg').distanceTo(W('LeftFoot')); sc = .91 / L; }
    const hq = B.Head.getWorldQuaternion(new THREE.Quaternion());
    const P = MAP.map(k => {
      if (k === '#HEAD') return W('Head').lerp(W('HeadTop_End'), .45);
      if (k === '#NOSE') { const h = W('Head').lerp(W('HeadTop_End'), .45); const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(hq); return h.addScaledVector(fw, .12 / sc); }
      if (k === '#HAL') return W('LeftHand').lerp(W('LeftHandMiddle1'), .6);
      if (k === '#HAR') return W('RightHand').lerp(W('RightHandMiddle1'), .6);
      return W(k);
    }).map(v => v.multiplyScalar(sc));
    fr.push(P);
  }
  // 첫 프레임 골반 x,z를 원점으로, 바닥(가장 낮은 발목 높이 - 0.045)을 0으로
  const p0 = fr[0][0].clone(); let mn = 9; for (const P of fr) for (const j of [12, 16]) mn = Math.min(mn, P[j].y);
  const flat = []; for (const P of fr) for (const v of P) flat.push(+(v.x - p0.x).toFixed(3), +(v.y - mn + .045).toFixed(3), +(v.z - p0.z).toFixed(3));
  const key = fn.replace('.fbx', '').replace(/[^A-Za-z0-9]+/g, '_');
  R[key] = { fps: FPS, n, J: flat };
  const last = fr[n - 1][0], first = fr[0][0];
  info[key] = { n, dur: clip.duration.toFixed(2), sc: sc.toFixed(4), move: [(last.x - first.x).toFixed(2), (last.z - first.z).toFixed(2)], leadFoot: fr[0][12].z > fr[0][16].z ? 'L' : 'R', pelY: first.y.toFixed(2) };
}
fs.writeFileSync(out, JSON.stringify(R));
console.log(JSON.stringify(info, null, 0).replace(/},/g, '},\n'));
