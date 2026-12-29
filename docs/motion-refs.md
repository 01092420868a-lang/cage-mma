# 동작별 참고 자료와 고친 내용

동작을 하나씩 실제 기술 자료와 비교해 고친 기록이다. 개발 환경에서 논문·블로그 원문이 열리지 않아, **아래 내용은 검색 결과에 나온 발췌만 보고 적었다.** 자료에 숫자가 없는 값은 "추정"이라고 표시한다.

| 동작 | 상태 |
|---|---|
| 돌려차기 디딤발(로킥·미들킥·헤드킥·리드 하이킥·스위치 킥·카프킥) | v0.12.335에서 고침 |
| 카프킥 전체 동작 | v0.12.336에서 고침 |
| 팁 킥·뒷발 팁킥·오블리크 킥 | 아직 |
| 니킥·플라잉 니 | 아직 |
| 점프 앞차기·백 스핀 킥·스피닝 백 피스트 | 아직 |
| 잽·크로스·훅·어퍼·오버핸드·슈퍼맨 펀치 | 아직 |
| 기본 자세·스텝 | 아직 |

## 돌려차기 디딤발

자료에 나온 것
- 앞꿈치를 축으로 돌고, 돌 때 뒤꿈치가 상대 쪽을 향한다. 발바닥을 다 붙이고 차면 힘과 매끄러움이 줄어든다. ([Breaking Muscle](https://breakingmuscle.com/swinging-the-bat-how-to-do-the-muay-thai-roundhouse-kick/), [Fairtex](https://fairtexstore.com/en-es/blogs/news/how-to-throw-a-thai-roundhouse-kick-breaking-down-the-technique))
- 도는 각도는 자료마다 다르다. 무에타이 코칭 글 두 곳은 45°쯤, 가라테는 90°, 태권도에는 180°까지 돌리는 방식도 있다. ([Muay Thai Guy](https://muay-thai-guy.com/muay-thai-roundhouse-kick.html), [TKDTutor](https://tkdtutor.blogspot.com/p/martial-arts-taekwondo-round-kicks.html))
- 뒤꿈치를 축으로 돌면 몸이 목표에서 멀어져 힘이 준다. ([TKDTutor](https://tkdtutor.blogspot.com/p/martial-arts-taekwondo-round-kicks.html))
- 숙련자의 돌려차기는 골반 회전 속도가 빠르다. ([PLoS ONE 2017, 무에타이·가라테·태권도 비교](https://pmc.ncbi.nlm.nih.gov/articles/PMC5571909))
- 무에타이 선수를 잰 연구 하나는 골반을 ±80°쯤 돌릴 때 힘이 잘 전달된다고 했다. ([Jambura Journal of Sports Coaching](https://ejurnal.ung.ac.id/index.php/jjsc/article/download/34718/12319))

게임에서 잰 값(맞는 순간, 상대 쪽을 0°로 본 디딤발 발끝 / 골반)

| 킥 | 전 | 뒤 |
|---|---|---|
| 카프킥 | 34° / 29° | 58° / 35° |
| 로킥 | 7° / 31° | 61° / 48° |
| 미들킥 | -8°(반대로 돎) / 14° | 91° / 46° |
| 헤드킥 | 52° / 55° | 99° / 55° |
| 리드 하이킥 | 102° / 58° | 104° / 58° |
| 스위치 킥 | -11°(반대로 돎) / 18° | 100° / 66° |

- 낮은 킥일수록 적게, 높은 킥일수록 많이 돌게 한 것과 정확한 각도는 위 범위 안에서 고른 추정이다.
- 앞꿈치를 제자리에 두고 뒤꿈치가 돌게 했다. 앞꿈치가 바닥에서 끌리는 거리: 헤드킥 28 → 8cm, 리드 하이킥 25 → 6cm, 스위치 킥 16 → 7cm.
- 원인: 모션캡처 클립 배우가 디딤발을 거의 돌리지 않는데, 그 방향이 기술에 정해 둔 회전을 덮어쓰고 있었다.
- 참고만 한 자료: 무에타이 초보자의 디딤다리를 잰 연구가 있지만 각도 값은 발췌에 없어 쓰지 못했다. ([JSST 2019](https://he01.tci-thaijo.org/index.php/JSST/article/view/215734))

## 카프킥

자료에 나온 것
- 로킥과 같은 방식으로 차되, 허벅지가 아니라 종아리 바깥쪽(무릎 아래)을 노린다. ([ONE Championship](https://www.onefc.com/mma/martial-arts-kicks/), [Sherdog](https://sherdog.com/news/articles/Dossier-Anatomy-of-the-Calf-Kick-178014))
- 딛는 각도, 무릎을 얼마나 펴는지 같은 자세한 숫자는 찾지 못했다. 아래 값은 로킥 자료에서 가져온 추정이다.

고친 내용(맞는 순간)

| | 전 | 뒤 |
|---|---|---|
| 차는 무릎 굽힘(자동 경기 중앙값) | 49~51° | 21° |
| 골반 회전 | 35° | 68° |
| 디딤발 회전 | 58° | 94° |

- 전에는 골반과 상체를 거의 쓰지 않고 발끝을 앞으로 갖다 대는 모양이었다. 이제 옆에서 골반을 돌려 다리를 편 채 후려친다.
- 한계: 이 게임의 카프킥은 앞발로 찬다. 같은 스탠스끼리면 앞발은 상대 종아리의 안쪽에 닿는다. 자료의 카프킥(바깥쪽)은 뒷발로 차는 경우가 많을 것으로 보인다(추정).
