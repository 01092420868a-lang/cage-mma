# Mixamo 동작 → src/mocap.js

원본 FBX(Mixamo, FBX Binary, Without Skin, 30fps)는 저장소에 넣지 않는다. Adobe 약관이 원본 동작 파일 자체의 재배포를 막기 때문이다. 게임에는 아래 도구로 바꾼 관절 위치만 들어간다.

```
npm i three@0.128.0 fflate@0.6
node convert.js <fbx 폴더> mocap.json     # 클립마다 18관절 위치(30fps, 우리 다리 길이로 스케일)
node gen.js mocap.json mocap_data.js       # const MOCAP = {...} 로 만든다
```

`src/mocap.js` = `mocap_data.js` + 그 아래의 스탠스 계산(`mocapStance`, `GSTANCE`, `gstOverlay`)이다. 데이터를 새로 만들면 파일 위쪽의 `const MOCAP = {...};` 부분만 바꾼다.
