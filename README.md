# CAGE MMA

게임패드로 하는 3D 종합격투기 브라우저 게임 (three.js r128).

- 실행: `index.html`을 브라우저로 연다. 패드는 아무 버튼이나 한 번 눌러야 인식된다.
- 모드: CPU 대전(1P), 2P 로컬 대전, CPU 관전
- 조작: 게임 안의 "조작법" 메뉴 참고. 키보드로도 P1을 조작할 수 있다.
- 구조: `src/` 아래 util → input → audio → body(IK·마네킹·래그돌) → moves(기술 데이터) → fighter → grapple → ai → camera → game 순서로 로드된다.
- 오프라인: GitHub Pages 판(https://01092420868a-lang.github.io/cage-mma/)을 인터넷이 될 때 한 번 열어 두면 `sw.js`가 게임 파일과 three.js를 기기에 저장해, 그 뒤로는 인터넷 없이도 CPU 대전이 된다. 크롬 메뉴의 '홈 화면에 추가'로 앱처럼 띄울 수 있다(`manifest.webmanifest`). 온라인 2인 대전은 인터넷이 필요하다.
- 개발 기록: `DEVLOG.md`

선수 메쉬는 [MakeHuman](https://github.com/makehumancommunity/makehuman) 기본 인체 메쉬(CC0)를 변형한 것이다. 만드는 방법은 `tools/human/README.md`에 있다.

카프킥 동작은 [Open Motion Project](https://accad.osu.edu/research/motion-lab/system-data)(ACCAD / The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))의 자료를 고쳐 만들었다. 바꾼 점은 `tools/mocap/README.md`에 있다.
