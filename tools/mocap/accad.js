// ACCAD Open Motion Project의 BVH → 카프킥 클립(src/mocap.js의 Calf_Kick, Rear_Calf_Kick 줄)
//   자료: Open Motion Project, ACCAD / The Ohio State University, CC BY 3.0 (https://accad.osu.edu/research/motion-lab/system-data, Male2_bvh.zip)
//   쓰는 법: node accad.js <bvh 폴더> out.txt [다리 올림각 비율 .55] [골반 기울기 비율 .65]
//   Male2_G16_DoubleKick의 12~31프레임(뒷발을 끌어 딛고 앞발로 차는 첫 킥)에 51~76프레임(둘째 킥의 착지)을 3프레임에 걸쳐 잇는다.
//   원본 첫 킥은 허벅지 높이라 다리 올림각과 골반 기울기를 줄여 발이 맞는 순간 종아리 높이(0.32m)에 오게 했다: 이 부분은 실제 기록이 아니라 고친 것이다
//   뒷발 카프킥: node accad.js <bvh 폴더> out.txt .42 .5 rear → Male2_G15_RoundhouseBodyRight(뒷발 몸통 돌려차기)의 5~48프레임을 그대로 쓰고 올림각과 기울기만 줄인다
const fs = require('fs'), BV = {}, REAR = process.argv[6] === 'rear';
BV.load = (file, hz = 120) => { const T = fs.readFileSync(file, 'utf8'), [h, m] = T.split('MOTION'); const nodes = [], st = []; let cur = null; for (const l of h.split('\n')) { const t = l.trim().split(/\s+/); if (t[0] === 'ROOT' || t[0] === 'JOINT' || t[0] === 'End') { cur = { n: t[0] === 'End' ? cur.n + '_End' : t[1], p: st[st.length - 1] || null, o: [0, 0, 0], c: [] }; nodes.push(cur); } else if (t[0] === '{') st.push(cur); else if (t[0] === '}') { st.pop(); } else if (t[0] === 'OFFSET') cur.o = t.slice(1).map(Number); else if (t[0] === 'CHANNELS') cur.c = t.slice(2); }
 const L = m.trim().split('\n'), dt = +L[1].split(':')[1], F = L.slice(2).map(l => l.trim().split(/\s+/).map(Number)); const step = Math.max(1, Math.round(1 / dt / hz));
 const mul = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; }, rot = (ax, d) => { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return ax === 'X' ? [1, 0, 0, 0, c, -s, 0, s, c] : ax === 'Y' ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]; }, app = (a, v) => [0, 1, 2].map(i => a[i * 3] * v[0] + a[i * 3 + 1] * v[1] + a[i * 3 + 2] * v[2]);
 const pose = f => { const W = {}; let k = 0; for (const n of nodes) { let R = n.p ? W[n.p.n].R : [1, 0, 0, 0, 1, 0, 0, 0, 1], pp = n.p ? W[n.p.n].P : [0, 0, 0], o = n.p ? n.o : [0, 0, 0], tr = [0, 0, 0], q = [1, 0, 0, 0, 1, 0, 0, 0, 1]; for (const c of n.c) { const v = f[k++]; if (c.endsWith('position')) tr['XYZ'.indexOf(c[0])] = v; else q = mul(q, rot(c[0], v)); } const P = app(R, [o[0] + tr[0], o[1] + tr[1], o[2] + tr[2]]).map((x, i) => x + pp[i]); W[n.n] = { P, R: mul(R, q) }; } return W; };
 const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t); let sc = 0; const out = [];
 for (let i = BV.skip ?? 1; i < F.length; i += step) { const W = pose(F[i]), g = n => W[n].P; if (BV.onPose) BV.onPose(W); if (!sc) sc = .91 / (d(g('LeftUpLeg'), g('LeftLeg')) + d(g('LeftLeg'), g('LeftFoot'))); const hd = mix(g('Head'), W.Head_End ? g('Head_End') : g('Head'), .45), hr = W.Head.R, ns = app(hr, (BV.noseL || [0, 0, 1]).map(x => x * .12 / sc)).map((x, k) => x + hd[k]); const hip = mix(g('LeftUpLeg'), g('RightUpLeg'), .5), sh = mix(g('LeftArm'), g('RightArm'), .5); const up = mix(hip, sh, .17);
  out.push([up, mix(hip, sh, 1.05), hd, ns, g('LeftArm'), g('LeftForeArm'), mix(g('LeftHand'), W.LeftHandIndex1 ? g('LeftHandIndex1') : g('LeftHand_End'), .5), g('RightArm'), g('RightForeArm'), mix(g('RightHand'), W.RightHandIndex1 ? g('RightHandIndex1') : g('RightHand_End'), .5), g('LeftUpLeg'), g('LeftLeg'), g('LeftFoot'), g('LeftToeBase'), g('RightUpLeg'), g('RightLeg'), g('RightFoot'), g('RightToeBase')].map(p => p.map(x => x * sc))); }
 const ys = out.flatMap(P => [P[12][1], P[16][1]]).sort((a, b) => a - b), mn = ys[ys.length * .05 | 0]; for (const P of out) for (const p of P) p[1] += .045 - mn; return { fps: 1 / dt / step, F: out, names: nodes.map(n => n.n) }; };

BV.accad = dir => { BV.skip = 0; let W0; BV.onPose = W => { W0 = W0 || W; }; BV.load(dir + '/Male2_A1_Stand.bvh'); BV.onPose = null; const a = W0.LeftUpLeg.P, b = W0.RightUpLeg.P, l = [a[0] - b[0], 0, a[2] - b[2]], m = Math.hypot(...l), fw = [-l[2] / m, 0, l[0] / m], R = W0.Head.R; BV.noseL = [0, 1, 2].map(j => R[j] * fw[0] + R[3 + j] * fw[1] + R[6 + j] * fw[2]); return exports; };

const DIR=process.argv[2];BV.accad(DIR);const F=BV.load(DIR+(REAR?'/Male2_G15_RoundhouseBodyRight.bvh':'/Male2_G16_DoubleKick.bvh')).F;
const KL=+(process.argv[4]??.55),KP=+(process.argv[5]??.65),D=57.2958;
const ss=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},mix=(a,b,t)=>a.map((p,j)=>p.map((x,i)=>x+(b[j][i]-x)*t));
// 상대가 있는 방향 = 서 있을 때 코 방향 평균
let yx=0,yz=0;for(let f=0;f<20;f++){const h=F[f][2],n=F[f][3],m=Math.hypot(n[0]-h[0],n[2]-h[2]);yx+=(n[0]-h[0])/m;yz+=(n[2]-h[2])/m}const yaw=Math.atan2(yx,yz);console.error('코 방향',(yaw*D).toFixed(1));
const c=Math.cos(yaw),s=Math.sin(yaw);let G=F.map(P=>P.map(p=>[p[0]*c-p[2]*s,p[1],p[0]*s+p[2]*c]));
const O=[];if(REAR)for(let f=5;f<=48;f++)O.push(G[f]);else{for(let f=12;f<=31;f++)O.push(G[f]);for(let i=1;i<=3;i++)O.push(mix(G[31+i],G[51+i],ss(i/4)));for(let f=55;f<=76;f++)O.push(G[f])}
const out=O.map(P0=>{const P=P0.map(p=>p.slice());const h=P[14],hl=P[10];// 골반 기울기 줄이기
 const m=[0,1,2].map(i=>(h[i]+hl[i])/2);for(const q of [10,14]){const dy=P[q][1]-m[1];const r=Math.hypot(P[q][0]-m[0],P[q][2]-m[2]),L=Math.hypot(r,dy),a=Math.asin(dy/L)*KP,k=Math.cos(a)*L/r;const o=P[q].slice();P[q]=[m[0]+(o[0]-m[0])*k,m[1]+Math.sin(a)*L,m[2]+(o[2]-m[2])*k];const d=P[q].map((x,i)=>x-o[i]);if(q===14)for(const z of[15,16,17])P[z]=P[z].map((x,i)=>x+d[i])}
 // 차는 다리 올림각 줄이기: 엉덩이를 지나는 수평축으로 다리 전체를 돌린다
 const H=P[14],v=P[16].map((x,i)=>x-H[i]),r=Math.hypot(v[0],v[2]),e=Math.atan2(v[1],r),e1=-Math.PI/2+(e+Math.PI/2)*KL,dl=e1-e,ux=v[0]/r,uz=v[2]/r,C=Math.cos(dl),S=Math.sin(dl);
 for(const z of[15,16,17]){const w=P[z].map((x,i)=>x-H[i]),a=w[0]*ux+w[2]*uz,b=w[1],sx=w[0]-a*ux,sz=w[2]-a*uz,a1=a*C-b*S,b1=a*S+b*C;P[z]=[H[0]+sx+a1*ux,H[1]+b1,H[2]+sz+a1*uz]}
 return P});
const p0=out[0][0];fs.writeFileSync(process.argv[3],(REAR?'  Rear_Calf_Kick':'  Calf_Kick')+': { n: '+out.length+', J: ['+out.flatMap(P=>P.flatMap(p=>[p[0]-p0[0],p[1],p[2]-p0[2]].map(x=>+x.toFixed(3)))).join(',')+'] },\n');
