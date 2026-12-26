const D = require(process.argv[2]), out = process.argv[3];
const order = ['Fighting_Idle', 'Idle', 'Boxing', 'Boxing_1', 'Boxing_2', 'Boxing_3', 'Boxing_4', 'Boxing_5', 'Boxing_6', 'Punching', 'Kicking', 'Kicking_1', 'Kicking_2', 'Kicking_3', 'Roundhouse_Kick', 'Hit_Reaction', 'Receive_Uppercut_To_The_Face', 'Receive_Stomach_Uppercut'];
let s = `// Mixamo 모션캡처 동작 18개(사용자가 받아 준 FBX)를 이 게임의 18관절 위치로 바꾼 데이터다. 원본 FBX는 저장소에 넣지 않는다(Adobe 약관상 원본 파일 재배포 금지).
// 변환: 뼈대 월드 위치를 30fps로 뽑아 허벅지+정강이 길이를 우리 다리(0.91m)에 맞춰 줄이고, 첫 프레임 골반 x·z를 원점, 발목 최저 높이를 0.045m로 놓았다.
//   좌표는 앞 +z, 왼쪽 +x, 위 +y(미터). 원본 캐릭터는 오소독스(왼발 앞)다. 관절 순서는 body.js의 J와 같다
//   (PEL=Hips, CHE=Neck, HEAD=머리 가운데, NOSE=머리 앞 0.12m, 어깨·팔꿈치=Arm·ForeArm, 손=손목과 가운뎃손가락 뿌리 사이, 엉덩이·무릎·발목·앞꿈치=UpLeg·Leg·Foot·ToeBase)
// 클립: n 프레임, J = 프레임마다 18관절 × xyz 를 한 줄로 이은 배열
const MOCAP = {\n`;
for (const k of order) { const c = D[k]; s += `  ${k}: { n: ${c.n}, J: [${c.J.join(',')}] },\n`; }
s += '};\n';
require('fs').writeFileSync(out, s);
console.log(s.length);
