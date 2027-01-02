# Mixamo 동작 → src/mocap.js

원본 FBX(Mixamo, FBX Binary, Without Skin, 30fps)는 저장소에 넣지 않는다. Adobe 약관이 원본 동작 파일 자체의 재배포를 막기 때문이다. 게임에는 아래 도구로 바꾼 관절 위치만 들어간다.

```
npm i three@0.128.0 fflate@0.6
node convert.js <fbx 폴더> mocap.json     # 클립마다 18관절 위치(30fps, 우리 다리 길이로 스케일)
node gen.js mocap.json mocap_data.js       # const MOCAP = {...} 로 만든다
```

`src/mocap.js` = `mocap_data.js` + 그 아래의 스탠스 계산(`mocapStance`, `GSTANCE`, `gstOverlay`)이다. 데이터를 새로 만들면 파일 위쪽의 `const MOCAP = {...};` 부분만 바꾼다.

## ACCAD 자료 (카프킥)

`Calf_Kick` 클립은 Open Motion Project(ACCAD / The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))의 `Male2_G16_DoubleKick`을 고쳐 만들었다. 자료는 https://accad.osu.edu/research/motion-lab/system-data 의 `Male2_bvh.zip`이다.

```
node accad.js <bvh 폴더> out.txt     # 나온 한 줄을 src/mocap.js의 const MOCAP 끝에 넣는다
```

바꾼 점: 좌표와 크기를 게임에 맞추고, 첫 킥과 둘째 킥의 착지를 잇고, 다리 올림각(×0.55)과 골반 기울기(×0.65)를 줄였다.

`Rear_Calf_Kick`(뒷발 카프킥)은 같은 자료의 `Male2_G15_RoundhouseBodyRight`를 고쳐 만들었다.

```
node accad.js <bvh 폴더> out.txt .42 .5 rear
```

바꾼 점: 좌표와 크기를 게임에 맞추고, 몸통 높이 킥의 다리 올림각(×0.42)과 골반 기울기(×0.5)를 줄였다. 5~48프레임을 썼다.
