# CAGE MMA

게임패드로 하는 3D 종합격투기 브라우저 게임 (three.js r128).

- 실행: `index.html`을 브라우저로 연다. 패드는 아무 버튼이나 한 번 눌러야 인식된다.
- 모드: CPU 대전(1P), 2P 로컬 대전, CPU 관전
- 조작: 게임 안의 "조작법" 메뉴 참고. 키보드로도 P1을 조작할 수 있다.
- 구조: `src/` 아래 util → input → audio → body(IK·마네킹·래그돌) → moves(기술 데이터) → fighter → grapple → ai → camera → game 순서로 로드된다.
- 개발 기록: `DEVLOG.md`
