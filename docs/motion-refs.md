# 동작별 참고 자료와 고친 내용

동작을 하나씩 실제 기술 자료와 비교해 고친 기록이다. 개발 환경에서 논문·블로그 원문이 열리지 않아, **아래 내용은 검색 결과에 나온 발췌만 보고 적었다.** 자료에 숫자가 없는 값은 "추정"이라고 표시한다.

| 동작 | 상태 |
|---|---|
| 돌려차기 디딤발(로킥·미들킥·헤드킥·리드 하이킥·스위치 킥·카프킥) | v0.12.335에서 고침 |
| 카프킥 전체 동작 | v0.12.336에서 고침 |
| 팁 킥·뒷발 팁킥·오블리크 킥 | v0.12.338에서 비교하고 디딤다리를 고침 |
| 니킥·플라잉 니 | v0.12.339에서 고침 |
| 점프 앞차기·백 스핀 킥·스피닝 백 피스트 | v0.12.342에서 점프 높이 곡선을 고침, 회전 기술은 자료와 맞아 그대로 |
| 훅·어퍼·오버핸드 | v0.12.341에서 훅·어퍼를 고침, 오버핸드는 자료와 맞아 그대로 |
| 잽·크로스·슈퍼맨 펀치 | 잽 준비 시간(v0.12.337), 크로스 거두기(v0.12.339), 슈퍼맨 펀치(v0.12.343)를 고침 |
| 기본 자세(서 있는 각도) | v0.12.337에서 고침 |
| 맞는 반응·막는 반응 | v0.12.344에서 막는 반응, .353에서 훅 맞는 반응의 방향을 고침 |
| 스텝 | 자료와 맞아 그대로 (v0.12.342에서 확인) |
| 걸으며 치는 펀치 | v0.12.354에서 발이 딛는 때를 맞춤 |
| 회피·가드 | v0.12.345에서 옆으로 피하기(슬립)와 숙일 때 손 높이를 고침, 숙이기·젖히기는 자료와 맞아 그대로 |
| 손 자리·하이 가드·걸을 때 골반 | v0.12.350에서 고침 |
| 막은 팔이 밀리는 동작·옆걸음 골반 | v0.12.351에서 고침 |
| 연속 공격 이음새·킥을 막을 때 상체 | v0.12.352에서 고침. 훅에서 뒷발 킥으로 넘어갈 때 체중이 뒤로 가는 것은 자료와 맞아 그대로(.356에서 확인) |
| 로킥이 맞은 뒤 | v0.12.356, .358에서 고침 |
| 로킥 발 궤적 | v0.12.360에서 고침 |
| 카프킥 각도 | v0.12.361, .362에서 고침 |
| 팁킥 발 길 | v0.12.358에서 고침 |
| 붙어서 차는 뒷발 팁킥 | v0.12.359에서 고침 |
| 하이 가드 웅크림·팔꿈치 높이 | v0.12.357에서 고침 |
| 다운·일어서기(킥복싱, .349부터 바디·다리 다운은 MMA도) | v0.12.346에서 바디 다운과 일어서기, .347에서 다리 다운을 고침, 머리 다운은 .349에서 무릎 튐만 줄임 |
| 클린치 자세·니킥·엘보 | v0.12.347에서 고침 |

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
- v0.12.392: 차고 거둘 때 디딤 무릎이 발끝보다 늦게 돌아 41°(헤드킥·미들킥)까지 비틀렸다. 발끝이 도는 만큼 무릎도 같이 돌려 18°로 줄였다. 몇 도까지 괜찮은지 적은 자료는 찾아보지 않았고, 무릎은 거의 비틀리지 않는 관절이라는 상식에 맞춘 추정이다.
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

## 서 있는 자세(스탠스)

자료에 나온 것
- 킥복싱은 몸을 45°쯤 비스듬히 선다. 무에타이는 더 정면으로 선다는 설명이 많다. ([Grounded MMA](https://groundedmma.com/muay-thai-vs-kickboxing/), [muaythai-ai.com](https://www.muaythai-ai.com/learn/technique/stance-footwork.html))
- 골반과 어깨가 뒷발과 같은 45°를 따라간다는 체육관 자료도 있다. ([Kwest Kickboxing](https://kwestkickboxing.com/a-good-foundation/), [Way of the Fighter](https://wayofthefighter.com/muay-thai-stance/))
- 자료끼리 무에타이의 골반 각도가 엇갈린다.

고친 내용(정면에서 튼 각도, 골반 / 어깨, 설정값)

| 스탠스 | 전 | 뒤 |
|---|---|---|
| 기본 | 23° / 10° | 41° / 29° |
| 복싱 | 32° / 19° | 45° / 32° |
| 킥복싱 | 19° / 8° | 32° / 21° |
| MMA | 36° / 22° | 44° / 31° |

- 어깨를 골반보다 덜 튼 것은 추정이다. 45°까지 틀면 앞손 쪽 어깨가 상대에게 너무 가까워질 것으로 봤다.
- 갖고 있는 모캡에서 뒷손 펀치는 어깨를 42~50° 튼 자세에서 출발한다.

무릎 굽힘(v0.12.480)
- 서 있는 가드 자세의 무릎 각도를 잰 연구는 찾지 못했다. 검색 발췌에는 무릎을 살짝 굽히고, 킥복싱은 킥 때문에 복싱보다 덜 낮춘다고만 나온다(어느 글인지는 발췌에 나오지 않는다).
- 대신 갖고 있는 모캡의 중앙값을 쟀다. 복싱 클립 41~55°, 킥 클립(Kicking 1~3) 33~42°, Roundhouse_Kick 45~46°.
- 게임은 기본 39/46°, 복싱 54/58°, 킥복싱 47/53°(앞/뒤)였다. 킥복싱만 모캡보다 10°쯤 더 앉아 있어 골반을 2.5cm 올렸다(같은 시험에서 43/49° → 35/42°).
- 걸을 때 골반을 낮추는 한도 .96 → .98m는 추정이다.

## 잽

- 아마추어 선수의 잽 전달 시간이 0.405초로 가장 짧았다는 연구가 있다. 어디서부터 잰 시간인지는 발췌에 나오지 않는다. ([core.ac.uk](https://core.ac.uk/download/189160975.pdf))
- 뒷손 스트레이트의 최고 주먹 속도는 한 연구에서 6.97m/s였다. ([Frontiers in Physiology 2025](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2025.1607933/pdf))
- 게임의 잽은 0.083초 만에 닿고 최고 9m/s였다. 0.117초, 7m/s로 바꿨다. 자료보다는 아직 훨씬 빠르다: 사용자가 빠른 타격을 원해서 조금만 늦췄다.

## 팁 킥(앞발·뒷발), 오블리크 킥, 킥 전체의 디딤다리 무릎

자료에 나온 것
- 팁 킥: 무릎을 먼저 높이 들고, 골반을 앞으로 밀며 어깨는 뒤로 기울여 균형을 잡는다. 디딤발은 조금만 돌린다. ([Fairtex](https://www.fairtex.com/blogs/news/muay-thai-teep-mastery-timing-power-and-control), [Evolve MMA](https://evolve-mma.com/blog/mastering-the-teep-how-to-use-muay-thais-push-kick-to-control-distance/), [Warrior Collective](https://warriorcollective.co.uk/blogs/wcarticles/muay-thai-teep))
- 흔한 실수: 무릎을 들기 전에 뒤로 눕기, 허리 접기, 발바닥 전체로 차기, 뒷손 내리기.
- 오블리크 킥: 상대 무릎이나 그 바로 위를 노리는 옆차기·밀어차기. 보통 발을 옆으로 돌려 닿는 면을 넓힌다. ([lowkickmma.com](https://lowkickmma.com/oblique-kick)) 디딤발이나 상체 각도에 대한 설명은 찾지 못했다.

비교
- 팁 킥은 무릎 먼저 들기, 상체 기울기(앞발 15°, 뒷발 26°), 뒷손 가드가 자료와 맞아 그대로 두었다. 차는 쪽 손은 허리까지 내려가는데 모캡 배우도 똑같이 내린다.
- 디딤다리 무릎: 갖고 있는 모캡은 맞는 순간 19~45°까지 편다(앞발 팁 킥 클립만 61°). 게임은 39~61° 굽힌 채였다.

고친 내용(맞는 순간 디딤 무릎 굽힘, 가만히 선 상대)

| 킥 | 전 | 뒤 |
|---|---|---|
| 로킥 | 39° | 23° |
| 미들킥 | 48° | 29° |
| 헤드킥 | 53° | 35° |
| 리드 하이킥 | 58° | 46° |
| 스위치 킥 | 60° | 46° |
| 앞발 팁 킥 | 62° | 47° |
| 뒷발 팁킥 | 47° | 27° |
| 카프킥 | 52° | 39° |
| 니킥 | 31° | 24° |

- 앞발 팁 킥의 디딤발 회전 82 → 68°. "조금만"이 몇 도인지는 자료에 없어 추정이다.

## 니킥, 플라잉 니

자료에 나온 것
- 곧은 니킥은 뒷다리로 차고, 골반을 앞으로 곧게 밀어 넣는다. 골반을 끝까지 펴지 않는 것과 한 발 들어가지 않고 차는 것이 흔한 실수다. ([Evolve MMA: Spear Knee](https://evolve-mma.com/blog/the-ultimate-guide-to-the-muay-thai-spear-knee/), [flashmavi](https://www.flashmavi.com/learn/muay-thai-straight-muay-thai-knee-strike))
- 반대 손은 관자놀이에 두고 턱을 당긴다. 앞팔을 뻗어 상대 목이나 머리를 당기라는 설명도 있다.
- 플라잉 니는 뒷발로 바닥을 밀어 뛴다. 먼저 한쪽 무릎을 올렸다가 다른 무릎으로 바꿔 차는 방식도 있다. ([Muay Thai Guy](https://www.muay-thai-guy.com/blog/flying-knee), [lowkickmma.com](https://www.lowkickmma.com/muay-thai-flying-strikes/))
- 상체를 몇 도 젖히는지, 차는 쪽 팔을 어떻게 쓰는지는 찾지 못했다. 아래 값은 추정이다.

고친 내용
- 차는 쪽 팔: 접힌 팔의 팔꿈치가 날개처럼 옆으로 들려 있었다. 손을 엉덩이 뒤까지 내려 뻗게 했다(니킥 어깨 아래 33 → 39~41cm, 플라잉 니 41 → 49cm).
- 상체를 뒤로 더 젖혀 골반이 앞으로 나가게 했다(설정값 .12 → .35rad, 플라잉 니 .1 → .26rad). 니킥은 디딤발 앞꿈치로 더 올라선다.
- 한 발 들어가며 차기, 뒷손 가드는 이미 자료와 맞아 그대로 두었다. 킥복싱에는 잡기가 없어 앞팔로 당기는 동작은 MMA에서만 한다.

## 크로스 거두기

- 친 손이 0.176초 만에 돌아오느라 가드 앞에서 10m/s가 됐다가 한 프레임에 멈췄다. 0.208초로 늘렸다. 거두는 시간에 대한 자료는 찾지 못했다(추정).

## 훅, 어퍼, 오버핸드

아래는 모두 검색 결과의 발췌만 읽은 것이다(원문은 열지 못했다).

자료에 나온 것
- 샌드백 훅 연구에서 팔꿈치 각은 약 98~103°였다(발췌로는 정확히 어느 순간인지, 어느 논문인지 확인하지 못했다). 아마추어 선수 연구에서는 앞손 훅의 주먹이 11.95 ± 1.84m/s로 가장 빨랐다. ([PMC9798280](https://pmc.ncbi.nlm.nih.gov/articles/PMC9798280/) 등 검색에 함께 나온 논문)
- 훅은 앞발을 축으로 골반을 돌리고, 팔꿈치와 주먹을 바닥과 나란히 두고 팔꿈치가 주먹 바로 뒤에 온다. 주먹이나 팔꿈치를 떨어뜨리는 것, 크게 휘두르는 것이 흔한 실수다. ([FightCamp](https://blog.joinfightcamp.com/training/how-to-throw-a-boxing-lead-hook-rear-hook/), [Peloton](https://www.onepeloton.com/blog/hook-punch), [Evolve MMA](https://evolve-mma.com/blog/5-common-mistakes-to-avoid-when-throwing-hooks-in-boxing/))
- 어퍼는 팔꿈치를 90°쯤으로 주먹 아래에 두고, 손을 내려서 감지 않는다. 무릎은 조금만 굽힌다(굽히지 말라는 코치도 있다). ([FightCamp](https://blog.joinfightcamp.com/training/how-to-throw-boxing-rear-lead-uppercut-punches/), [ExpertBoxing](https://expertboxing.com/how-to-throw-an-uppercut))
- 오버핸드는 머리를 중심선 밖으로 빼며 위에서 내려오는 궤적이고, 앞발을 주먹 방향으로 내딛는다. 몸을 낮추며 시작하기도 한다. ([Bleacher Report](https://bleacherreport.com/articles/2578948-mma-in-10-moves-a-technical...), [Evolve MMA](https://evolve-mma.com/blog/how-to-set-up-and-land-an-overhand-right-in-boxing/))

게임과 비교
- 훅: 팔꿈치 각(92~98°)과 높이는 맞았다. 주먹이 앞으로 찌르다 끝에 가서야 옆으로 돌아, 바깥으로 더 돌아 들어가게 했다.
- 어퍼: 손을 어깨 아래 17cm까지 떨어뜨렸고 1m 거리에서 팔꿈치가 132~140°까지 펴졌다. 덜 떨어뜨리고(11~13cm), 팔을 굽힌 채 몸이 더 들어가게 했다(113~122°).
- 오버핸드: 머리가 옆으로 13cm 빠지고 몸이 7cm 낮아져 자료와 맞는다.
- 앞손 훅의 최고 속도는 아직 6m/s 안팎으로 자료의 절반이다.

## 스텝

아래도 검색 결과의 발췌만 읽은 것이다.

자료에 나온 것
- 앞으로 갈 때는 앞발이 먼저, 뒤로 갈 때는 뒷발이 먼저 나가고 다른 발이 따라붙는다. 옆으로 갈 때는 가는 쪽 발이 먼저다. 발은 엇갈리지 않고 스탠스 폭을 지킨다. ([Art of Manliness](https://www.artofmanliness.com/health-fitness/fitness/boxing-basics-part-ii-stance-footwork/), [ExpertBoxing](https://expertboxing.com/basic-boxing-footwork-drills), [FightCamp](https://blog.joinfightcamp.com/training/beginner-footwork-basics-tutorial-for-boxing-kickboxing/))
- 무에타이는 통통 뛰는 것보다 바닥을 딛고 걷는 것을 좋아한다. 두 발로 함께 뛰지 말고 한 발씩 거의 동시에 옮긴다. ([flashmavi](https://www.flashmavi.com/learn/skipping-forward-muay-thai-footwork))

게임과 비교(스탠스 3가지, 방향 6가지)
- 먼저 나가는 발은 모두 맞고, 발이 엇갈리지 않으며, 디딘 발은 한 프레임에 1mm도 미끄러지지 않는다.
- 스틱을 끝까지 밀면 한 걸음이 50cm쯤으로 자료의 '작은 걸음'보다 크다. 이동 속도(2.2m/s)를 맞추려면 필요해서 두었다.
- 통통 튀는 것은 사용자 요청이라 그대로 둔다.

## 점프·회전 기술

자료에 나온 것
- 백 스핀 킥은 머리가 몸보다 먼저 돌아 상대를 본 뒤에 찬다. 머리를 늦게 돌리는 것이 가장 흔한 실수다. 차면서 상체를 상대 반대쪽으로 기울이기도 한다. ([Black Belt](https://www.blackbeltmag.com/post/7-reasons-your-spinning-back-kick-isn-t-working), [Evolve MMA](https://evolve-mma.com/blog/how-to-set-up-and-throw-a-spinning-back-kick/), [Dynamic Striking](https://dynamicstriking.com/blogs/news/powerful-spinning-attacks-with-raymond-daniels))
- 점프 앞차기는 한쪽 무릎을 먼저 끌어 올려 높이를 얻고, 다른 다리로 찬다. ([Wikipedia: Flying kick](https://www.wikipedia.com/wiki/Jumpkick))
- 스피닝 백 피스트의 발과 머리 순서는 자세히 나온 자료를 찾지 못했다.

게임과 비교
- 백 스핀 킥: 맞기 0.15초쯤 전에 고개가 300° 돌아 상대를 본다(그때 가슴은 190°). 맞을 때 상체는 34° 기운다. 자료와 맞는다.
- 점프 앞차기: 앞무릎을 먼저 올리고 공중에서 다리를 바꿔 찬다. 자료와 맞는다. 다만 모캡 동작을 1.5배로 빨리 돌려 휙 떴다 떨어졌다. (v0.12.387에서 새로 만들었다. 아래 '태권도 킥' 참고)
- 플라잉 니: 골반이 45cm 올라갔다가 중력의 3.4배로 꺾여 떨어졌다. 뛰는 높이를 줄이고 포물선에 가깝게 바꿨다(2.3배). 중력 계산은 자료가 아니라 물리로 한 것이다.

## 태권도 킥 (v0.12.387)

자료에 나온 것 (검색 발췌만 읽었다)
- 뛰어 앞차기는 공중에서 앞차기를 하고 두 발로 안전하게 내려선다. ([Taekwondo Preschool](https://taekwondopreschool.com/jumping_front_kick.html))
- 점프 앞차기는 굽힌 무릎을 아래·앞으로 밀며 다리를 가위처럼 바꾸고 앞꿈치로 찬다. ([selfdefensekarate.org](https://selfdefensekarate.org/index.php/Jump_front_kick), 가라테 [akban](https://akban.org/wiki/Mae_tobi_geri_-_Front_scissor_kick_with_ball_of_foot))
- 뛰는 킥은 뛰고, 접고, 난 다음에 찬다. ([tkdtutor](https://tkdtutor.blogspot.com/p/techniques-flying-jump-kicks.html))
- 뒤차기는 발끝을 당겨 뒤꿈치로 맞히고, 어깨 너머로 상대를 본다. ([Taekwondo Preschool](https://taekwondopreschool.com/backkick.html))
- 돌려차기는 뒷무릎을 들고 골반을 돌리며 디딤발을 튼 다음 발등으로 끊어 찬다. 무릎 높이가 차는 높이를 정한다. (검색 요약이라 어느 쪽에 나온 말인지는 확인하지 못했다)
- 뛰기 전에 무릎을 얼마나 굽히는지, 공중의 관절 각과 시간은 찾지 못했다.

게임과 비교
- 점프 앞차기: 굽히는 준비가 없고, 안 차는 다리가 늘어지고, 찬 발을 다시 접지 않았다. 굽히기 → 앞무릎 → 도약 → 접었다 뻗기 → 다시 접기 → 앞발부터 착지로 새로 만들었다. 뜨는 높이 .32m와 단계별 시간·발 자리는 추정이다. 두 발로 함께 내려서지는 않는다. 앞발이 먼저 닿고 0.1초쯤 뒤에 찬 발이 닿는데, 스탠스로 바로 돌아가려고 그렇게 했다.
- 뒤차기(백 스핀 킥): 등을 보인 채 무릎을 126°까지 접었다 뒤꿈치로 곧게 뻗고, 고개는 어깨 너머로 상대를 본다. 자료와 맞아 그대로 둔다.
- 돌려차기(v0.12.388): 연구는 발을 떼고 무릎이 가장 굽을 때까지와, 거기서 맞을 때까지로 나눈다(검색 요약, 어느 논문인지는 확인하지 못했다). 잘 차는 사람은 골반이 빨리 돌고 무릎이 빨리 펴진다. ([무에타이·가라테·태권도 비교 연구](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5571909/))
  - 미들킥·헤드킥·리드 하이킥·스위치 킥은 81~106°까지 접었다 뻗는다. 맞는다.
  - 로킥·카프킥은 접지 않고 펴지기만 했다. 로킥 80°, 카프킥 67°까지 접게 했다. 낮은 킥이 몇 도까지 접는지 나온 자료는 못 찾아 추정이다.
- 플라잉 니(v0.12.389): 굽히는 준비 없이 떠올랐다. 점프 앞차기처럼 굽히기 → 밀어 뛰기 → 포물선 → 착지로 바꿨다. 높이 .18m와 시간은 추정이다.
- 앞발·뒷발 팁킥: 무릎을 115~126°까지 올려 접고 발로 민다. 가까우면 굽은 채 닿아 펴면서 밀어낸다. 그대로 둔다.

## 잽·앞손 훅·슈퍼맨 펀치 (v0.12.343)

자료에 나온 것
- 훅에서 가장 큰 실수는 치는 도중 손이 아래로 처지는 것이다. 팔꿈치는 들어 주먹과 한 줄에 둔다. ([FightCamp](https://blog.joinfightcamp.com/training/how-to-throw-a-boxing-lead-hook-rear-hook/), [Evolve MMA](https://evolve-mma.com/blog/5-common-mistakes-to-avoid-when-throwing-hooks-in-boxing/))
- 슈퍼맨 펀치는 뒷다리를 차는 척 앞으로 가져왔다가 뒤로 뻗으면서 크로스를 친다. 앞발로 뛰어 나간다. ([Wikipedia](https://en.wikipedia.org/wiki/Superman_punch), [ubudmuaythai](https://ubudmuaythai.com/blog/muay-thai-superman-punch))
- 잽은 앞팔을 다 펴서 치고 곧게 거둔다. 앞손을 내리거나 턱을 드는 것이 흔한 실수다. ([FightCamp](https://blog.joinfightcamp.com/training/the-jab-5-common-mistakes-how-to-fix-them), [ExpertBoxing](https://expertboxing.com/how-to-throw-a-jab))

게임과 비교
- 훅: 치기 전에 앞손이 13cm, 뒷손이 11cm 내려갔다가 올라왔다. 모캡 비중을 줄이고 궤적을 높여, 앞손은 처지지 않고 뒷손은 2cm만 내려간다.
- 슈퍼맨 펀치: 뒷다리가 바로 뒤로 뻗기만 했다. 차는 척 드는 동작을 넣었다. 드는 높이와 시간은 추정이다.
- v0.12.514: 몸이 너무 파고들어 팔꿈치가 약 100°로 접힌 채 맞던 것을 고쳤다(기준 거리 0.95 → 1.03m, 추정). CPU는 1.1m 안에서는 쓰지 않는다(추정).
- 잽: 주먹이 내려가지 않고 곧게 나갔다 돌아온다. 고치지 않았다.

## 맞는 반응·막는 반응 (v0.12.344)

자료에 나온 것
- 올림픽 복싱 선수의 얼굴 펀치는 주먹 속도 9.14m/s, 힘 3,427N, 머리 가속도 58g이었다(인형으로 잰 값). 머리가 몇 cm, 몇 초 동안 밀리는지는 찾지 못했다. ([Walilko 2005](https://pubmed.ncbi.nlm.nih.gov/16183766/))
- 간을 맞으면 저절로 몸이 접힌다. 늦게 주저앉기도 한다. ([Wikipedia: Liver shot](https://en.wikipedia.org/wiki/Liver_shot))
- 헤드킥은 팔을 조금 올리고 힘을 주어 막는다. 막아도 균형을 잃고 밀리면 무에타이에서는 상대 점수가 된다. 곧 막아도 몸이 밀릴 수 있다. ([Dynamic Striking](https://dynamicstriking.com/blogs/news/blocking-high-kicks-with-jean-charles-skarbowsky))

게임과 비교
- 맞는 반응: 크로스를 맞으면 머리가 0.15초 동안 23cm쯤 밀리고 골반이 뒤따른다. 미들킥과 니킥은 허리가 접힌다. 모캡 동작이라 그대로 두었다.
- 막는 반응: 헤드킥을 막으면 머리가 2~3cm밖에 움직이지 않았다. 옆으로 11cm, 뒤로 10cm 밀렸다가 돌아오게 했다. 밀리는 크기는 추정이다.

## 회피·가드 (v0.12.345)

자료에 나온 것
- 슬립: 무릎을 조금 굽히고 피하는 쪽으로 몸을 돌린다. 옆으로는 조금만 기울이고, 머리는 주먹이 오는 선에서 살짝만 벗어나면 된다. 크게 피하지 말고 바로 자세로 돌아온다. ([FightCamp](https://blog.joinfightcamp.com/training/how-to-slip-punches-in-boxing-boxing-training/), [Wikipedia: Slipping](https://en.wikipedia.org/wiki/Slipping), [ExpertBoxing](https://expertboxing.com/how-to-slip-punches-in-boxing))
- 숙이기: 허리가 아니라 무릎을 굽혀 내려간다. 몸은 살짝 앞으로 기울고 눈은 상대를 본다. ([Wikipedia: Bob and weave](https://en.wikipedia.org/wiki/Bob_and_weave), [Evolve MMA](https://evolve-mma.com/blog/how-to-bob-and-weave-in-boxing-step-by-step-guide/))

게임과 비교

| 슬립(오른쪽 스틱을 끝까지 밀었을 때) | 전 | 뒤 |
|---|---|---|
| 머리가 옆으로 간 거리 | 28cm | 28cm |
| 허리 옆 꺾임(왼쪽 / 오른쪽) | 18° / 24° | 16° / 21° |
| 어깨 돌림(왼쪽 / 오른쪽) | 1° / 2° | 29° / 22° |
| 앞무릎 굽힘(왼쪽 / 오른쪽) | 50° / 32° | 62° / 51° |

- 각도는 자료에 숫자가 없어 추정으로 정했다. 28cm는 '살짝'보다 크지만, 회피 판정이 달라질 수 있어 거리는 전과 같게 두었다.
- 숙이기: 머리가 30cm 내려가고 무릎이 85°까지 굽는다. 처지던 손만 8cm 올렸다.
- 뒤로 젖히기: 머리가 27cm 뒤로 간다. 고치지 않았다.

## 다운·일어서기 (v0.12.346)

자료에 나온 것
- 간을 맞으면 다리가 풀리고 숨이 막힌다. 곧바로가 아니라 조금 뒤에 주저앉거나 몸을 만다. 저본타 데이비스에게 맞은 라이언 가르시아도 맞고 조금 있다가 한쪽 무릎을 꿇었다. ([Wikipedia: Liver shot](https://en.wikipedia.org/wiki/Liver_shot), [Boxing247](https://boxing247.com/weblog/archives/121373), [Sportskeeda](https://sportskeeda.com/mma/news-how-painful-liver-shot-doctor-explains-ryan-garcia-recover-gervonta-davis-punch))
- 다운되면 8을 셀 때까지 무릎을 꿇고 쉬었다가 일어난다. ([FightCamp](https://blog.joinfightcamp.com/training/how-to-recover-from-a-knockdown-in-a-boxing-match/), [ExpertBoxing](https://expertboxing.com/recovering-from-a-knockout-loss-or-knockdown))
- 누웠다가 일어설 때는 한 손을 뒤에 짚고 반대쪽 발을 디뎌 엉덩이를 든다. ([Breaking Muscle](https://breakingmuscle.com/brazilian-jiu-jitsu-how-why-to-do-a-technical-stand-up/), [Grapplearts](https://www.grapplearts.com/the-four-variations-of-the-bjj-technical-standup/))

게임과 비교
- 손을 짚고 엉덩이를 드는 순서는 이미 있었다. 그 뒤에 한쪽 무릎을 꿇고 쉬는 동작을 넣었다.
- 바디 다운은 맞고 0.2초쯤 몸을 접은 채 버티다가 0.6초쯤에 두 무릎이 바닥에 닿는다. 이 시간과 손 위치는 추정이다. 실제로는 1초 넘게 늦기도 하지만, 게임에서는 카운트가 바로 시작돼 짧게 잡았다.

## 다리 다운 (v0.12.347)

- 자료(검색 발췌): 로킥이 쌓이면 다리가 굳고 부어 체중을 못 싣는다. 두 번째 로킥에 다리가 꺾여 바닥에 누웠다는 경기, 끝내 일어서지 못했다는 경기가 있다.
- 바꾼 것: 맞은 다리가 꺾이며 엉덩방아를 찧고 허벅지를 잡는다.
- 추정: 앉는 방향, 뒤로 짚는 손, 걸리는 시간(약 0.7초).
- 출처: [Bleacher Report](https://bleacherreport.com/articles/2591810-ufc-fight-night-78-scott-jorgensen-dropped-by-harsh-leg-kicks-sets-off-trend), [Business Insider](https://businessinsider.in/sports/news/a-muay-thai-fighter-was-knocked-out-after-a-brutal-kick-to-the-leg-and-it-highlights-how-painful-the-move-can-be/amp_articleshow/81174396.cms), [LowKickMMA](https://www.lowkickmma.com/the-perineal-nerve-how-one-strike-can-change/), [expert-zoom](https://expert-zoom.com/au/news/mandel-nallo-leg-kick-injuries-ufc-2026)

## 클린치 (v0.12.347)

- 자료(검색 발췌): 두 손으로 상대 뒷머리를 감아 아래로 당긴다. 팔꿈치는 안으로 모아 쇄골 쪽을 누른다. 니킥 전에 당겨서 균형을 깬다. 무릎은 수평에 가깝게 몸통으로 밀어 넣는다.
- 바꾼 것: 팔꿈치 간격 66 → 36cm, 잡힌 쪽 머리를 24cm 낮춤, 니킥이 앞으로 나가는 거리 30 → 36cm.
- 추정: 니킥 때 상체를 젖히는 정도, 잡힌 쪽이 엘보를 칠 때 몸을 세우는 동작(머리에 닿게 하려고 넣은 것).
- 출처: [Wikipedia Knee strike](https://en.wikipedia.org/wiki/Knee_(strike)), [LowKickMMA clinch](https://lowkickmma.com/muay-thai-clinch), [Evolve clinch guide](https://evolve-mma.com/blog/the-ultimate-guide-to-the-muay-thai-clinch/), [officer.com](https://www.officer.com/home/article/10249096/the-thai-clinch)

## 손 자리·하이 가드·걸을 때 골반 (v0.12.350)

자료에 나온 것
- 하이 가드는 두 글러브를 관자놀이나 이마 가까이 들고 팔꿈치를 갈비뼈에 붙인다. ([Evolve MMA](https://evolve-mma.com/blog/smart-ways-to-break-down-the-high-guard-in-boxing/), [Evolve Boxing Guards 101](https://evolve-mma.com/blog/boxing-guards-101/))
- 팔뚝은 세우고 턱은 가슴 쪽으로 당긴다. ([CUNY 교재](https://pressbooks.cuny.edu/homefitness/chapter/basic-boxing-stance-and-guard/))
- 어깨와 팔은 힘을 빼고, 무릎은 풀어 둔다. 뻣뻣하면 거리와 움직임이 줄어든다. ([ExpertBoxing](https://expertboxing.com/the-perfect-boxing-stance))
- 걸을 때는 골반이 먼저 돌고 허리와 가슴이 따라 돈다. ([PMC2843703](https://pmc.ncbi.nlm.nih.gov/articles/PMC2843703)을 비롯한 검색 결과 발췌) 드는 다리 쪽 골반이 처지는 정도는 3~6°다.

게임과 비교
- 모캡 복싱 클립의 준비 자세는 위팔이 수평에서 40~70° 내려가 있고 팔꿈치가 어깨보다 3~13cm 바깥에 있다. 게임 가드는 위팔 26°, 두 팔꿈치 모두 7cm 안쪽이었다. 지금은 앞팔이 12cm 바깥, 뒷팔이 10cm 안쪽(가슴이 틀어져 있어 정면에서는 어깨 아래)이다. 위팔은 23~31°로 아직 모캡보다 들려 있다. 글러브로 얼굴을 가리려고 손을 더 높이 두었기 때문이다.
- 추정: 글러브의 정확한 자리, 발 간격 0.1m에 골반 3.4°, 어깨가 반대로 감기는 정도.

## 막은 팔·옆걸음 (v0.12.351)

자료에 나온 것
- 펀치를 막을 때는 글러브가 얼굴로 밀려오지 않을 만큼만 힘을 준다. ([FightCamp](https://blog.joinfightcamp.com/training/boxing-defense-101-blocking-and-catching/), [Evolve MMA](https://evolve-mma.com/blog/boxing-defense-101-how-to-block-punches-in-boxing/))
- 옆으로 갈 때는 반대쪽 발로 밀고, 디딘 발로 체중이 옮겨 간다. 어깨는 힘을 뺀다. ([ExpertBoxing](https://www.expertboxing.com/10-boxing-footwork-tips), [FightCamp](https://blog.joinfightcamp.com/training/beginner-footwork-basics-tutorial-for-boxing-kickboxing/), [Human Kinetics](https://us.humankinetics.com/blogs/excerpt/integrating-footwork-skills-into-your-stance-and-guard))

게임과 비교
- 막은 팔이 거의 안 밀렸고(헤드킥 4cm), 주먹이 글러브를 지나 얼굴에 닿았다. 지금은 글러브에서 멈추고 막은 팔이 킥에 13cm쯤 밀린다. 글러브와 머리는 닿지 않는다.
- 옆걸음 때 골반이 3~5° → 7~9° 돈다.
- 추정: 팔이 밀리는 거리와 돌아오는 빠르기, 골반이 열리는 각도.

## 연속 공격 이음새 (v0.12.352)

자료에 나온 것
- 앞 펀치의 회전이 다음 펀치로 이어진다. 크로스로 돈 몸이 돌아오는 힘으로 앞손 훅을 친다. ([CUNY 교재](https://pressbooks.cuny.edu/homefitness/chapter/shadowboxing-combinations-for-beginners/))
- 어네스토 후스트의 왼손 훅과 뒷발 로킥은 같은 자세, 앞쪽 골반에 체중이 실린 자세에서 나온다는 팬 분석이 있다. ([Sherdog 포럼](https://forums.sherdog.com/threads/ernesto-hoost-the-perfect-low-kick.2624487/post-89814621))
- 훅 뒤의 로킥은 체중을 상대 쪽으로 밀고 들어가며 찬다. ([Evolve MMA](https://evolve-mma.com/blog/5-effective-low-kicks-combinations-in-muay-thai/))

게임과 비교
- 크로스에서 훅으로 갈 때 몸이 도는 방향은 자료와 같았다. 체중은 펀치마다 뒤로 빠지고 있어서 앞에 남게 했다.
- 잽-크로스 간격 283ms는 모캡 클립의 234ms와 비슷하다. 펀치 사이의 정확한 시간을 잰 자료는 찾지 못했다.
- 추정: 체중이 남는 정도, 킥을 막을 때 상체가 기우는 각도(7~8°).

## 훅 맞는 반응 (v0.12.353)

- 자료(검색 발췌): 펀치를 흘릴 때는 머리와 몸을 주먹이 가는 방향으로 같이 움직인다. 그러면 충격이 덜하다. ([Dynamic Striking](https://dynamicstriking.com/blogs/news/why-it-is-advantageous-to-roll-with-the-punches), [Kickboxing Curriculum](https://kickboxingcurriculum.blogspot.com/2025/11/miscellaneous-defense.html)) 올림픽 선수들의 펀치는 평균 초속 9.1m, 3427N이었다. ([Walilko 2005](https://pubmed.ncbi.nlm.nih.gov/16183766/))
- 바꾼 것: 상체와 머리가 주먹 쪽으로 기울던 것을 주먹이 가는 쪽으로 밀리게 했다.
- 추정: 기우는 각도(11~20°)와 머리가 밀리는 거리(15~17cm). 맞은 사람의 상체 각도를 잰 자료는 찾지 못했다.

## 걸으며 치는 펀치 (v0.12.354)

- 자료(검색 발췌): 앞발을 5cm쯤 내딛고 뒷발이 바로 따라가며, 발이 바닥에 닿을 때 잽이 상대에게 닿는다. ([FightCamp](https://blog.joinfightcamp.com/training/beginner-drills-for-enhancing-your-boxing-footwork/)) 물러나는 잽은 뒷발을 뒤로 디디면서 치고, 손을 거두며 앞발을 거둔다. ([ExpertBoxing](https://expertboxing.com/5-types-of-jabs))
- 딛고 나서 뒷발로 미는 것이 먼저라는 의견도 있다(복싱 포럼 글). 여기서는 코치 글을 따랐다.
- 바꾼 것: 가는 쪽 발이 딛는 때를 주먹이 맞는 때에 맞췄다.
- 추정: 앞발이 골반보다 앞에 놓이는 거리(크로스 22cm, 잽 34cm)와 크로스·훅의 시점. 잽 말고는 시점을 적은 자료를 찾지 못했다.

## 훅에서 로킥으로, 로킥이 맞은 뒤 (v0.12.356)

- 자료(검색 발췌): 훅의 회전이 뒷다리를 장전해 예고 없이 로킥을 찰 수 있다. ([Dynamic Striking, 바스 루텐](https://dynamicstriking.com/blogs/news/brutally-destroy-the-leg-with-bas-rutten)) 리드 훅의 힘은 체중이 뒷발로 옮겨 가는 데서 나온다. ([Breaking Muscle](https://breakingmuscle.com/step-on-the-gas-how-to-throw-a-killer-left-hook/)) 리드 훅에서 체중을 앞다리에 싣는다는 설명도 있어 자료가 갈린다. ([Peloton](https://www.onepeloton.com/blog/hook-punch))
- 로킥은 다리를 살짝 굽힌 채 골반이 먼저 돌고, 발이 무지개 모양으로 올라갔다가 정강이로 허벅지를 내려찍는다. ([Muay Thai Guy](https://www.muay-thai-guy.com/blog/how-to-muay-thai-low-kick), [Evolve MMA](https://evolve-mma.com/blog/how-to-develop-powerful-crushing-low-kicks-in-muay-thai/))
- 바꾼 것: 맞은 뒤 발만 뒤로 밀리지 않고 다리 전체가 엉덩이 축으로 되돌아온다.
- 추정: 맞은 뒤의 굽힘(53~57°)과 정강이 기울기(64~68°). 각도를 적은 자료는 찾지 못했다.

## 하이 가드 웅크림 (v0.12.357)

- 자료(검색 발췌): 두 글러브를 관자놀이 가까이 들고 팔꿈치를 붙여 갈비뼈와 몸통을 지킨다. 글러브는 이마에 댄다. ([Evolve MMA](https://evolve-mma.com/blog/smart-ways-to-break-down-the-high-guard-in-boxing/), [Brainbound](https://www.brainbound.blog/high-guard-defense-guide)를 비롯한 검색 결과. 문장별 출처는 검색에 나오지 않았다)
- 모캡 복싱 클립: 위팔이 수평에서 40~70° 내려가 있다. 게임 가드의 앞팔은 23° → 41°.
- 추정: 웅크리는 각도(11°), 골반을 빼는 거리(10cm), 턱을 당기는 각도, 0.18초.

## 팁킥 발 길 (v0.12.358)

- 자료(검색 발췌): 무릎을 높이 접고 다리를 앞으로 곧게 뻗어 앞꿈치로 목표를 뚫듯이 민 뒤 빨리 거둔다. 튕겨 차기보다 피스톤에 가깝다. 발바닥 전체로 닿는 것과 밀기만 하는 것은 흔한 실수다. ([Warrior Collective](https://warriorcollective.co.uk/blogs/wcarticles/muay-thai-teep), [Evolve MMA](https://evolve-mma.com/blog/the-complete-guide-to-the-muay-thai-push-kick/)를 비롯한 검색 결과. 문장별 출처는 검색에 나오지 않았다)
- 바꾼 것: 접을 때 발을 30cm 더 올리고, 노리는 높이를 골반에서 가슴까지의 60% → 35% 지점(배)으로 내렸다.
- 추정: 위의 두 값. 발이 상대 몸을 타고 올라가는 것을 직접 다룬 자료는 찾지 못했다.

## 붙어서 차는 뒷발 팁킥 (v0.12.359)

- 자료(검색 발췌): 팁킥은 거리를 재고 들어오는 상대를 멈추고 공간을 만드는 긴 거리 기술이다. ([Evolve MMA](https://evolve-mma.com/blog/mastering-the-teep-how-to-use-muay-thais-push-kick-to-control-distance/)) 거리를 맞출 수 있게 발을 가볍게 둔다. ([Muay Thai Guy](https://www.muay-thai-guy.com/blog/distance-management-muay-thai-fight)) 문장별 출처는 검색에 나오지 않아 추정이 섞여 있다.
- 추정: 붙었을 때 앞발을 끌어 딛으며 차는 것과 그 거리(1.25m, 최대 0.3m). 이 상황을 직접 다룬 자료는 찾지 못했다. 게임의 라운드 킥이 쓰는 방법을 따랐다.

## 로킥 발 궤적 (v0.12.360)

- 자료(검색 발췌): 발이 무지개 모양으로 올라갔다가 정강이로 허벅지를 내려찍는다. 다리는 살짝 굽힌 채 골반이 먼저 돈다. ([Muay Thai Guy](https://www.muay-thai-guy.com/blog/how-to-muay-thai-low-kick), [Evolve MMA](https://evolve-mma.com/blog/how-to-develop-powerful-crushing-low-kicks-in-muay-thai/))
- 게임: 맞기 직전 발의 방향이 +14~18° → −2~+6°(거리 0.85m에서만 아직 조금 올라간다).
- 추정: 내려오는 각도와 끝 높이(노리는 곳보다 22cm 아래). 각도를 적은 자료는 찾지 못했다.

## 카프킥이 종아리에서 멈춤 (v0.12.467)

- 전에는 발이 상대 종아리를 지나갔다. 로킥과 같은 계산으로 정강이와 발을 상대 다리 겉에서 막는다. 눌리는 깊이(1.5~3cm)와 한 프레임 한도(13cm)는 로킥 값을 그대로 썼다(추정).

## 카프킥이 닿는 각도 (v0.12.361)

- 자료(검색 발췌): 정면에서는 정강이가 종아리에 닿지 않으니 45°쯤 비켜 디디며 찬다. 골반을 돌려 힘을 싣고, 크게 휘두르지 않고 짧게 찬다. ([Evolve MMA](https://evolve-mma.com/blog/the-rise-of-the-calf-kick-in-mma/), [LowKickMMA](https://www.lowkickmma.com/how-to-defend-against-calf-kicks-according-to-mma-muay-thai-and-kickboxing-pros/))
- 게임: 맞기 직전 발의 방향 +8~18° → 0~14°.
- 추정: 거의 수평으로 들어가게 한 것. 발의 위아래 각도를 적은 자료는 찾지 못했다. 비켜 딛기는 v0.12.362에서 넣었다: 디딤발을 25cm 비켜 디뎌 맞을 때 각도 5~6° → 11~15°(자료의 45°에는 못 미친다).

## 가드에 막힌 펀치 (v0.12.364)

- 자료(검색 발췌): 하이 가드는 두 글러브를 관자놀이나 이마 높이에 두고 팔꿈치를 갈비뼈에 붙여 머리로 오는 주먹을 받아 낸다. 막을 때마다 체력이 깎인다. ([FightCamp](https://blog.joinfightcamp.com/training/boxing-defense-101-blocking-and-catching/), [Evolve MMA](https://evolve-mma.com/blog/boxing-defense-101-how-to-block-punches-in-boxing/))
- 게임: 글러브 위치와 팔꿈치는 자료와 맞고, 막으면 체력이 준다. 막은 손은 0.1~0.15초에 가장 많이 밀렸다가 0.4초쯤 지나 돌아온다.
- 추정: 막힌 쪽의 몸이 얼마나 덜 들어가는지(최대 15cm)와 막은 손이 돌아오는 시간. 숫자를 적은 자료는 찾지 못했다.

## 로킥 체크 뒤 받아치기 (v0.12.366)

- 자료(검색 발췌): 킥을 정강이로 막고, 상대가 자세를 되찾기 전에 로킥으로 돌려준다. ([Rajadamnern](https://rajadamnern.com/blog/low-kick-boxing-techniques/))
- 로킥을 체크하고 곧바로 로킥으로 갚은 경기 분석이 있다. ([Muay Thai Guy](https://www.muay-thai-guy.com/blog/fight-breakdown-kick-counters-hand-trapping-low-kicks-round-2))
- 어느 다리로 받아치는지는 자료마다 분명하지 않았다. 게임은 뒷발 로킥, 크로스, 팁킥, 스위치 킥을 섞는다(추정).
- 받아치기까지의 시간(약 0.35~0.55초)과 확률은 자료에 숫자가 없어 추정으로 정했다.

## 돌려차기의 차는 쪽 팔 (v0.12.367)

- 자료(검색 발췌): 전통 무에타이는 차는 쪽 팔을 엉덩이를 지나 아래로 던져 힘을 더한다. 디딤발 쪽 손은 가드에 남긴다. (Fairtex. 검색 결과에 [훈련 팁](https://eu.fairtex.com/pages/training-tips)과 [무에타이 소개](https://www.fairtex.com/blogs/news/what-is-muay-thai) 두 쪽이 나와 어느 쪽 내용인지는 확인하지 못했다)
- 팔 휘두르기는 균형, 속도, 회전력, 제자리로 돌아오는 데 영향을 준다. 가드가 내려가 위험하다는 의견도 있다. ([8limbsus](https://8limbsus.com/?p=10350))
- 로킥은 균형을 잡기 위해 뒷팔을 뒤로 휘두른다. ([Rajadamnern](https://rajadamnern.com/blog/low-kick-boxing-techniques/))
- 게임: 팔꿈치가 어깨 높이에 들려 있던 것을 11~16cm 아래로 내렸다(리드 하이킥은 8cm).
- 추정: 내리는 거리 27cm와 내리는 빠르기.

## 니킥의 차는 쪽 팔 (v0.12.368)

- 잡지 않고 차는 니킥에서 차는 쪽 팔을 어떻게 쓰는지는 이번 검색에서도 찾지 못했다. 자료는 거의 머리를 잡아당기는 니킥을 다룬다. 잡지 않는 니킥도 있다는 설명만 있다. ([Evolve MMA](https://evolve-mma.com/blog/the-ultimate-guide-to-the-muay-thai-spear-knee/))
- 추정: 돌려차기처럼 팔을 엉덩이 아래로 내려 펴게 했다(굽힘 79 → 62°, 플라잉 니 70 → 50°).

## 훅을 거둘 때 (v0.12.369)

- 자료(검색 발췌): 훅은 맞은 뒤 바로 관자놀이나 가드로 손을 되돌린다. 치는 동안에는 팔꿈치와 손을 바닥과 나란히 두고 팔꿈치가 주먹 뒤에 온다. ([Peloton](https://www.onepeloton.com/blog/hook-punch), [FightCamp](https://blog.joinfightcamp.com/training/how-to-throw-a-boxing-lead-hook-rear-hook/), [Evolve MMA](https://evolve-mma.com/blog/how-to-master-the-lead-hook/))
- 거둘 때 팔꿈치를 언제 내리는지 적은 자료는 찾지 못했다. 가드에서는 팔꿈치가 갈비뼈 쪽에 있으므로 손과 같이 내려오게 했다(추정).

## 팁 킥을 맞는 쪽 (v0.12.370)

- 자료(검색 발췌): 명치에 깨끗이 들어간 팁 킥은 잠깐 숨을 막고 앞으로 나오던 기세를 끊는다. 몸통에 제대로 들어가면 호흡과 자세를 무너뜨리고, 뒷발 팁 킥은 중심을 크게 흔든다. 발췌만 봐서 문장마다 어느 글에서 나왔는지는 확인하지 못했다. (검색 결과에 나온 글: [Evolve MMA](https://evolve-mma.com/blog/the-complete-guide-to-the-muay-thai-push-kick/), [Fairtex](https://www.fairtex.com/blogs/news/muay-thai-teep-mastery-timing-power-and-control), [Warrior Collective](https://warriorcollective.co.uk/blogs/wcarticles/muay-thai-teep))
- 몸이 몇 도 접히는지 적은 자료는 찾지 못했다. 게임의 미들킥 반응(40°)과 비슷하게 37~45°로 정했다(추정).

## 헤드킥을 막는 쪽 (v0.12.371)

- 자료(검색 발췌): 차는 쪽 팔에 힘을 주어 충격을 버티고, 팔은 살짝 굽혀 둔다. 두 팔뚝을 이마 높이로 올리고 턱을 당긴다. 발췌만 봐서 문장마다 어느 글에서 나왔는지는 확인하지 못했다. (검색 결과에 나온 글: [Muay Thai Guy](https://www.muay-thai-guy.com/blog/improve-muay-thai-defense), [Dynamic Striking](https://dynamicstriking.com/blogs/news/blocking-high-kicks-with-jean-charles-skarbowsky), [Evolve MMA](https://evolve-mma.com/blog/10-essential-muay-thai-defense-techniques-to-master/))
- 막은 팔을 언제 내리는지 적은 자료는 찾지 못했다. 다리가 거의 빠질 때까지(회수 70%) 버티게 했다(추정).

## 카운터 크로스·어퍼컷 (v0.12.373)

- 검색 발췌: 힘을 실으려고 장전하면 카운터가 늦어지고 맞기 쉬워진다, 너무 뒤로 빼지 말라, 뒷손을 준비 자리에 두고 바로 맞받아치라는 조언이 있었다(expertboxing.com 등의 글, 발췌만 봐서 문장마다 어느 글인지는 확인하지 못했다).
- "손을 내리지 말라"를 카운터 크로스에 대해 직접 말한 자료는 찾지 못했다. 준비 동작 20%와 준비 시간 0.9배는 급변을 재서 고른 값이다(추정).

## 킥·도는 기술 연타 (v0.12.374)

- 검색 발췌: 더블 킥을 처음 배우는 사람은 균형이 무너지는 느낌을 가장 많이 말하고, 원인은 대개 스탠스나 킥 자세의 문제라고 한다. 같은 다리보다 좌우를 번갈아 내는 쪽이 체중을 옮기기 쉽다고 한다(evolve 계열 글로 보이나 발췌만 확인).
- 스피닝 백 킥을 연달아 낼 때 어떻게 딛고 다시 서는지 말한 자료는 찾지 못했다.
- 디딤발 8cm, 최소 0.15초, 최대 0.4초는 시험해서 고른 값이다(추정).

## 펀치에서 도는 발과 무릎 (v0.12.393)

자료(검색 결과를 요약한 글로만 확인했고 원문은 못 읽었다)
- 크로스: 뒷발 앞꿈치를 축으로 돌고 뒤꿈치를 들어 바깥으로 돌린다. 발끝은 오른손잡이 기준 1시쯤을 본다. 뒷발을 돌려야 뒷무릎에 무리한 회전이 덜 걸린다는 설명도 있다(Peloton 강사).
- 앞손 훅: 앞발을 돌려 무릎을 돌리고 골반을 넘긴다. 앞발·무릎·골반을 한 동작으로 같이 돌린다. 발이 묶인 채 무릎만 비트는 것은 피하라고 한다.
- 검색에 나온 글: [Evolve MMA 크로스](https://evolve-mma.com/blog/mastering-the-cross-small-adjustments-that-make-a-huge-impact/), [Peloton 크로스](https://www.onepeloton.com/blog/cross-boxing), [Evolve MMA 리드 훅](https://evolve-mma.com/blog/how-to-master-the-lead-hook/), [Peloton 훅](https://www.onepeloton.com/blog/hook-punch). 어느 문장이 어느 글에 있는지는 확인하지 못했다.

고친 내용(무릎이 발끝에서 벗어난 각, +는 바깥)
- 뒷손(크로스·오버핸드·뒷손 훅·뒷손 어퍼): 발끝만 돌고 무릎은 그대로라 +23~33°까지 바깥으로 틀어졌다. 무릎도 발끝의 70%만큼 돌려 -5~-7°.
- 앞손 훅·앞손 어퍼: +37~38° → +18°(서 있을 때 16°).
- 70%라는 비율은 자료에 없어 시험해서 고른 추정이다.

## 앞차기 계열의 발목 (v0.12.394)

- 차는 발이 바닥에서 떨어지는 순간이나 접는 동안의 발 방향을 다룬 자료는 검색에서 찾지 못했다. 여러 무술의 돌려차기를 비교한 발표 초록에는 네 무술 모두 맞는 순간 발목을 폈다(발등을 폈다)는 내용만 있었다.
- 그래서 관절 한계로만 맞췄다: 발은 무릎이 굽는 면에서 옆으로 크게 못 벗어난다. 한계 32°는 추정이다(발목이 안팎으로 기우는 범위에 정강이 회전을 더한 값으로 잡았다).
- 옆 꺾임: 앞발 팁킥 59~64° → 18°(서 있을 때 17°), 뒷발 팁킥 41~43° → 33°, 점프 앞차기 도약 44~47° → 31°, 오블리크 킥 38~40° → 32°.

## 도는 기술의 뒷다리 (v0.12.395)

- 스피닝 백 피스트의 발 순서를 자세히 적은 글은 검색에서 찾지 못했다. 발에서 주먹까지 이어지는 힘과 발놀림이 기본이고, 뛰는 것보다 도는 동작으로 생각하라는 정도의 설명만 나왔다(검색 요약으로만 확인).
- 그래서 관절 기준으로 맞췄다: 도는 동안 무릎이 발끝과 같은 쪽을 봐야 한다.
- 뒷무릎이 발끝에서 벗어난 각: 스피닝 백 피스트 39° → 21°(서 있을 때 20°), 백 스핀 킥 38° → 23°. 비율(손 기술 100%, 킥 40%)은 시험해서 고른 추정이다.

## 헤드킥에 맞은 쪽의 반응 (v0.12.406)
- 검색 발췌: 태권도 돌려차기가 머리에 주는 선형 가속도는 평균 약 130g, 훅은 약 71g(Fife, O'Sullivan, Pieter 2013, Biology of Sport).
- 게임: 머리가 밀리는 거리를 뒷발 헤드킥 41cm, 앞발 하이킥 34cm, 스피닝 백 피스트 38cm로 키웠다(오버핸드 30cm). 맞은 뒤 휘청이는 거리를 잰 자료는 못 찾아 **추정**이다.

## 헤드킥 균형 (v0.12.407)
- 검색 발췌: 디딤 다리의 안정이 킥의 균형과 수행에 중요하고, 디딤 다리가 체중을 받치면서 골반을 돌린다. 숙련자와 초보자를 비교한 연구에서는 초보자의 무게중심 궤적이 덜 매끄러웠다.
- 헤드킥에서 무게중심이 디딤발에서 몇 cm 떨어지는지를 잰 값은 찾지 못했다. "한 발로 서면 무게중심이 그 발 위 가까이에 있어야 한다"는 역학을 기준으로 맞췄고, 옮기는 양은 **추정**이다.

## 스텝 중 상체 흔들림 (v0.12.414)
- 참고: 검색 자료 없음. 도립진자 계산으로 정했다(추정): 디딤발이 몸 가운데에서 15cm 옆, 무게중심 높이 0.95m, 한 주기 0.34초면 몸이 디딤발 쪽으로 흔들리는 폭은 1cm 안팎이다.
- 바뀐 값: 초속 1.4m 이상에서 걸음마다 디딤발 쪽으로 옮기는 체중을 25%로 줄였다(`BWS`). 느린 걸음(초속 0.6m 아래)은 그대로다.

## 서 있을 때의 고개 (v0.12.416)
- 검색 발췌: 걷는 속도가 초속 1.2m 아래에서는 몸통이 기우는 몫을 머리가 거의 상쇄하고, 그 위에서는 머리가 오르내리는 것에 맞춰 고개가 반대로 기운다(Hirasaki 등, 1999). 복싱 자료들은 머리를 가만히 두지 말고 상체와 함께 리듬 있게 움직이라고 한다.
- 게임: 몸통 흔들림의 35%를 고개가 따라가고(`HSG`), 머리가 오르내리는 만큼 반대로 끄덕이고(`HSV`), 1~2° 천천히 흔든다(`HSN`). 비율은 **추정**이다.
- 턱을 8° 더 당긴다(`HST`). 턱을 당기는 것은 복싱 기본 자세로 알려져 있지만 각도를 잰 자료는 찾지 못해 **추정**이다.

## 팁킥을 거둘 때의 팔 (v0.12.417)
- 새 자료를 찾지 않고 게임 안의 팔·몸통 겹침을 재서 고쳤다. 팔꿈치를 뒤·아래로 먼저 돌리는 방향 값은 **추정**이다.

### 백 스핀 킥 준비 무릎 (v0.12.420)
- 검색 발췌: 차는 다리의 무릎을 디딤다리 무릎 가까이 붙이라고 가르치는 지도자가 있다. 다만 뻗기 직전까지 붙이고 있으면 상대가 막기 쉽다는 의견도 함께 나온다. 무릎을 낮게 두고 휘두르지 말고 곧게 밀라는 설명도 있다. (검색 결과에 Black Belt Magazine 등 여러 글이 섞여 있어 어느 글의 문장인지는 확인하지 못했다)
- 적용: 무릎이 디딤다리 바로 옆으로 지나가게 했다. 15~20cm라는 값은 추정.

### 막힌 펀치가 멈추는 자리 (v0.12.428)
- 외부 자료가 아니라 게임 안 글러브 모양을 재서 맞췄다: 권투 글러브는 반지름 6.5cm, 손목에서 앞으로 16cm, MMA 글러브는 반지름 4cm, 앞으로 11.6cm.
- 잽은 막 닿고 크로스는 3cm, 오버핸드는 4cm쯤 눌리게 했다. 눌리는 깊이는 **추정**이다(실제 글러브 속의 폼이 눌리는 만큼으로 봤다).

### 막은 글러브와 얼굴, 백 스핀 킥 뒷팔 (v0.12.429)
- 외부 자료 없이 캐릭터 메시로 재서 맞췄다. 막은 글러브가 볼에 눌리는 깊이는 3~4cm까지로 두었다(**추정**: 글러브 폼과 볼살이 눌리는 만큼).
- 백 스핀 킥은 도는 동안 뒷팔 팔꿈치를 바깥으로 조금 벌린다. 벌리는 양은 몸통과 겹치지 않는 가장 작은 값이다(**추정**).

### 상체 기울여 피하기의 시작과 끝 (v0.12.471)

- 새로 찾은 자료는 없다. 시작을 둥글게 하는 세기(40)와 돌아오는 빠르기(14)는 추정이다.

### 체크한 다리와 로킥이 부딪힐 때 (v0.12.469)

- 체크한 다리가 킥에 밀리고 차는 다리는 거기서 멈춘다. 눌리는 깊이(차는 쪽 3.5cm, 막는 쪽 1.5cm)와 밀리는 속도는 추정이다.

### 로킥 체크 자세 (v0.12.430)
- 체크할 때 뒤로 젖히는 것은 흔한 실수이고, 막은 뒤에는 발을 바로 스탠스로 되돌린다. 엉덩이를 바깥으로 열어 정강이 각도를 만든다. ([Evolve MMA](https://evolve-mma.com/blog/how-to-check-kicks-in-muay-thai/))
- 디딤발은 바닥에 붙이고 깡충 뛰거나 뒤로 너무 기대지 않는다. ([Grapplers Graveyard](https://grapplersgraveyard.com/?p=24864))
- 다리를 앞으로 내밀며 몸을 숙이는 것, 뒷발 까치발로 서는 것은 틀린 자세로 든다. ([Grounded MMA](https://groundedmma.com/?p=4394))
- 위 내용은 검색 결과에 나온 발췌로 확인했고, 원문 전체를 읽은 것은 아니다.
- 골반 높이 1.01m, 발을 드는 높이 36cm, 체크 중 이동 속도 0.3배, 디딤발을 옮기기 시작하는 거리 40cm는 **추정**이다.

### 막은 킥에 몸이 밀리는 것 (v0.12.431)
- 위에 적은 대로 헤드킥은 막아도 균형을 잃고 밀릴 수 있다. 전에는 머리만 옆으로 흔들리고 발은 제자리였다. 피해량 5를 넘는 킥은 막아도 세기에 비례해 밀리게 했다. 헤드킥 21cm, 미들킥 21cm, 리드 하이킥 15cm는 **추정**이다.

### 킥에서 펀치로 잇기 (v0.12.432)
- 킥을 거둔 뒤 펀치로 이을 때는 차던 발이 그대로 내려 딛고, 그 발로 바닥을 밀며 친다. 발이 닿는 때를 펀치가 닿는 때와 비슷하게 맞춘 것은 **추정**이다(따로 찾아본 자료 없음).

### 다운에서 일어서기: 앉은 채 무릎부터 (v0.12.433, 킥복싱)
- 순서: 누움 → 한 손을 짚고 앉음 → 뒷다리를 옆으로 접어 무릎을 댐 → 앞발을 딛고 몸을 세워 한쪽 무릎 꿇기. 이 순서와 시간(1.4초)은 따로 찾아본 자료 없이 정한 **추정**이다.
- v0.12.458: 무릎 꿇기까지 1.4 → 1.8초, 카운트 간격 .55 → .6초. 뒤로 누웠다 일어날 때 남는 손은 배·허벅지 쪽에 둔다. 다시 찾아봤지만 "8까지 무릎을 꿇고 기다렸다가 일어난다"는 조언만 나왔고 바닥에서 몸을 세우는 순서와 속도를 다룬 자료는 없었다. 시간과 손 자리는 모두 **추정**이다.

### 누워 있는 동안 (v0.12.468)

- 쓰러져 1초 뒤부터 가쁜 숨으로 가슴이 1.4cm 오르내리고(1.5초에 한 번), 고개를 3.5cm 들며 얼굴을 위로 17°까지 돌린다. 자료를 찾지 않고 정한 값이라 모두 추정이다.

### 엎드린 다운에서 일어서기 (v0.12.459, 킥복싱)
- 순서: 엎드림 → 두 손을 어깨 밑에 짚고 밀기 → 무릎을 당겨 네발로 엎드림 → 한 발을 앞에 딛고 한쪽 무릎 꿇기. 머리가 상대 쪽이 아니면 네발로 엎드린 뒤 무릎으로 돌면서 일어난다(v0.12.460부터 모든 방향). 따로 찾아본 자료 없이 정한 **추정**이다.

### 라운드가 끝난 뒤 (v0.12.435)
- 공이 울리면 가드를 내리고 2.3m까지 떨어져 선다. 판정을 기다릴 때도 같다. 거리와 손 높이는 **추정**이다(따로 찾아본 자료 없음). 코너로 돌아가 앉는 동작은 아직 없다.

### 쓰러질 때 팔 (v0.12.437)
- 정신을 잃고 쓰러지면 팔에 힘이 빠져 몸 쪽으로 내려온다고 보고, 가슴보다 5cm 넘게 높이 있는 손·팔꿈치를 아래로 더 당긴다. 당기는 세기(50m/s²)는 연속 사진을 보고 고른 **추정**이다.

### 돌려차기의 디딤발 쪽 손 (v0.12.438)
- 위 v0.12.367 자료의 "디딤발 쪽 손은 가드에 남긴다"를 헤드킥·미들킥·스위치 킥에 더 맞췄다. 헤드킥 모캡 클립은 이 손을 허리까지 떨어뜨려, 클립을 따르는 비율을 줄였다.
- 비율(헤드킥 .25, 미들킥·스위치 킥 .35)은 연속 사진을 보고 고른 **추정**이다.

### 돌려차기의 차는 쪽 팔, 아래·뒤로 (v0.12.439)
- 위 v0.12.367 자료의 "차는 쪽 팔을 엉덩이를 지나 아래로 던진다"에 더 맞췄다. 전에는 맞는 순간 팔이 옆으로 44cm, 수평에서 아래로 37~40°였다. 지금은 옆으로 30~34cm, 아래로 49~60°다(로킥·미들킥·스위치 킥·카프킥).
- 헤드킥과 리드 하이킥은 팔이 이미 뒤로 가 있어 그대로 두었다.
- 내리고 뒤로 보내는 양은 연속 사진을 보고 고른 **추정**이다.

### 잽을 칠 때 뒷손 (v0.12.440)
- 잽과 바디 잽의 모캡 클립은 배우가 뒷손을 가슴까지 내린다. 그대로 따라가면 뒷손이 코 아래 28~32cm로 떨어져 얼굴이 비었다. 반대 손이 클립을 따르는 비율을 .2로 줄여 13~20cm로 올렸다.
- 이 비율은 재 보고 고른 **추정**이고, 새로 찾은 자료는 없다.

### 라운드 사이 코너로 걸어가기 (v0.12.441)
- 새로 찾은 자료는 없다. 걸음 값은 모두 연속 사진을 보고 고른 **추정**이다: 속도 1.35m/s(코너가 멀면 1.75까지), 한 걸음 0.3초, 두 발을 딛는 시간 0.05초, 몸은 정면, 두 발은 나란히, 팔은 반대쪽 발과 같이 흔들린다.

### 코너에서 쉬기 (v0.12.442)
- 킥복싱은 두 팔을 맨 위 로프(높이 1.42m)에 걸치고 6°쯤 뒤로 기대며, MMA는 철망 앞에서 두 손을 허리에 얹는다. 숨은 2초에 한 번 상체가 1.4°씩 오르내린다. 새로 찾은 자료는 없고 값은 모두 **추정**이다.
- 이긴 뒤 팔 들기: 1.1초에 걸쳐 손을 바깥으로 25cm 돌려 올린다(**추정**).

### 다운에서 일어날 때 팔꿈치·무릎 (v0.12.443)
- 팔꿈치가 갑자기 벗어난 만큼을 0.1초 시간상수로 풀고, 무릎이 도는 속도 한도를 40%로 낮췄다. 튐을 재서 고른 값이고 참고한 자료는 없다(**추정**).

### 마운트 위 선수 다리 (v0.12.444)
- 두 무릎을 상대 몸통 바깥 바닥에 대고 올라탄다. v0.12.397부터 오른 무릎이 몸 안쪽으로 들어가 있던 버그를 고쳤고, 자세 값은 바꾸지 않았다.

### 차다가 디딤다리를 맞을 때 (v0.12.445)
- 상대가 차는 동안 디딤다리를 낮게 차서 쓸어 넘어뜨리는 기술이 있다. (무에타이 스윕을 다룬 여러 글의 검색 발췌에서 봤다. 원문을 열지 못해 어느 글의 문장인지는 확인하지 못했다)
- 게임: 디딤발이 바닥에서 밀리며 골반이 10~14cm 내려갔다 돌아오고, 차던 발을 30% 빨리 내린다(**추정**).

## 뒷발 팁킥의 뒷손 (v0.12.451)

- 뒷손을 내리는 구간을 준비의 40% → 85%로 늘렸다. 무릎을 드는 동안 손이 같이 내려간다. 85%는 손 튐을 재며 고른 값이고 실제 영상에서 잰 것은 아니다(추정).

## 코너로 걷기 (v0.12.453)

검색 발췌로만 확인했다. 원문은 열어 보지 못했고, 어느 페이지의 값인지 모르는 것은 검색어만 적는다.

- 보통 걸음(검색 "normal adult gait parameters cadence step length foot progression angle"): 초속 1.32m에서 분당 118걸음, 보폭 약 0.67m. 초속 1.87m에서 분당 141걸음. 발끝 벌림은 남자 약 7°, 여자 약 6°(Murray 자료로 소개됨).
- 무릎(검색 "elbow flexion angle during normal walking … knee flexion stance phase"): 발을 디딘 직후 굽힘은 자료마다 5~10°, 10~15°, 20°까지로 다르다. 드는 다리는 최대 60~65°.
- 게임 값: 초속 1.35~1.75m에서 분당 133걸음, 보폭 약 0.65m, 발끝 7°.
- 팔꿈치 굽힘(약 41°)과 뒤꿈치를 드는 높이(7cm)는 자료를 못 찾아 추정으로 정했다.

## 서서 멀리 치는 잽·크로스, 뒷발 팁킥 디딤발 (v0.12.455)

- 자료(검색 발췌, 원문은 열어 보지 못했다): 머리와 가슴이 발 밖으로 나가게 뻗는 것이 흔한 실수이고, 거리를 줄이거나 짧게 내딛으라고 한다. ([CUNY](https://pressbooks.cuny.edu/homefitness/chapter/basic-boxing-punches-for-beginners/)) 머리가 앞발 끝을 많이 지나가면 잽을 "미는" 것이 된다. ([FightCamp](https://blog.joinfightcamp.com/training/the-jab-5-common-mistakes-how-to-fix-them)) 앞발을 2인치쯤 내딛고, 발이 닿을 때 잽이 맞는 연습이 있다. ([FightCamp](https://blog.joinfightcamp.com/training/beginner-drills-for-enhancing-your-boxing-footwork/))
- 두 발을 붙이고 치는 잽이 더 세고, 내딛는 것은 상대가 한 걸음쯤 떨어져 있을 때라는 의견도 있다. ([BoxingScene 포럼](https://www.boxingscene.com/forums/boxing-forums/training-nutrition/548870-question-about-jab?p=16969132)) 그래서 가까우면 내딛지 않는다.
- 추정: 내딛는 거리 12cm(자료의 2인치보다 길다. 머리가 발끝을 넘지 않는 값으로 골랐다), 크로스에도 똑같이 적용한 것.
- 뒷발 팁킥의 디딤 발끝 바깥 20°도 추정이다. "디딤발은 조금만 돌린다"는 앞의 자료에 맞췄다.

## 펀치 거두기 (v0.12.456)

- 자료를 새로 찾지 않았다. 게임 안에서 잰 어깨-손 거리가 고르게 줄도록 맞춘 것이라 거두는 곡선의 모양은 **추정**이다.

### 가까이 붙었을 때 무릎 비키기 (v0.12.463)
- 두 선수의 다리가 4cm 안으로 가까워지면 무릎을 옆으로 최대 35° 벌려 비킨다. 출처 없이 겹침이 줄고 자세가 무너지지 않는 값으로 정했다(추정).

### 로킥이 맞을 때 멈추는 깊이 (v0.12.464)
- 정강이가 상대 허벅지에 걸쳐 멈추게 막는 양을 늘렸다. 자료 없이 겹침과 튐을 재서 정한 값이다(추정).

### 누웠다 일어날 때 팔과 얼굴 (v0.12.465)
- 아래팔이 머리 중심에서 18cm 안으로 들어오면 얼굴 앞쪽으로 비킨다. 자료 없이 정한 값이다(추정).

## 헤드킥을 막는 팔 (v0.12.493)

- 자료(검색 요약만 봤고 원문은 못 읽었다): 손을 낮게 두면 빠른 킥에 늦는다. 킥이 오는 쪽 팔에 힘을 주고 팔을 평소보다 조금 더 올려 막는다. 두 팔뚝을 이마 높이까지 올리고 턱을 당긴다는 글도 있었다. (검색에 나온 글: [Dynamic Striking](https://dynamicstriking.com/blogs/news/blocking-high-kicks-with-jean-charles-skarbowsky), [Muay Thai Guy](https://www.muay-thai-guy.com/blog/improve-muay-thai-defense), [Evolve MMA](https://evolve-mma.com/blog/10-essential-muay-thai-defense-techniques-to-master/). Skarbowsky 이름이 붙은 내용 말고는 어느 문장이 어느 글인지 확인하지 못했다.)
- 글러브를 귀 옆에 두는지, 반대쪽 손으로 받치는지는 검색 결과에 없었다. 글러브를 얼굴 앞에서 관자놀이 옆으로 옮기는 자리, 준비 시간 35%에서 올리기 시작하는 시점, 회수 40%에서 내리는 시점은 **추정**이고 사진을 보고 골랐다.
- 리드 하이킥은 뺐다. 게임에서는 발이 가운데로 올라와 팔을 벌리면 글러브 사이로 얼굴에 닿았다.

## 스텝 밟을 때 두 발 간격 (v0.12.494)

- 자료(검색 요약만 봤고 원문은 못 읽었다): 어느 쪽으로 움직이든 두 발을 엇갈리거나 모으지 않는다. 발 간격은 어깨너비 안팎을 유지한다. 가는 쪽 발이 먼저 나가고 다른 발이 미끄러지듯 따라가 간격을 다시 맞춘다. (검색에 나온 글: [Title Boxing](https://www.titleboxing.com/blogs/news/fundamentals-of-footwork), [Art of Manliness](https://www.artofmanliness.com/health-fitness/fitness/boxing-basics-part-ii-stance-footwork/), [ExpertBoxing](https://expertboxing.com/perfect-boxing-stance-width). 어느 문장이 어느 글인지는 확인하지 못했다.)
- 디딜 자리의 최소 간격 0.28m는 **추정**이다. 0.33m로 하면 방향을 급히 바꿀 때 발이 더 뒤처져서 줄였다.
- v0.12.495: 뒤에 남은 다리가 다 펴지면(0.90m부터) 앞 발이 20% 갔을 때부터 뒷발을 뗀다. "다른 발이 바로 따라가 간격을 맞춘다"는 위 설명에 맞춘 것이고, 0.90m와 20%는 시험으로 고른 값이다(**추정**).

## 페인트 (v0.12.496)

- 자료(검색 요약만 봤고 원문은 못 읽었다): 팔은 두고 어깨만 잽을 치듯 내미는 어깨 페인트, 앞손을 살짝 뻗기, 짧은 스텝, 엉덩이와 어깨를 낮추기를 쓴다. 상대가 일찍 반응하게 만든 뒤 열린 곳을 친다. 같은 페인트를 두 번 넘게 이어 쓰지 않는다. 얼마나 자주 하는지 수치는 못 찾았다. (검색에 나온 글: [Evolve MMA](https://evolve-mma.com/blog/10-essential-boxing-feints-and-how-to-use-them/), [ExpertBoxing](https://expertboxing.com/5-feints-for-boxing-tricks), [Warrior Punch](https://warriorpunch.com/how-to-feint-in-boxing/), [The Arena Gym](https://thearenagym.com/using-feints-and-level-changes-to-land-punches-in-kickboxing/). 어느 문장이 어느 글인지는 확인하지 못했다.)
- 앞손 15cm·어깨 11°·0.3초, 낮추기 7.5cm·0.36초, 한 선수가 분당 12~13번은 모두 **추정**이다.

## 크로스 출발 (v0.12.497)

- 자료(검색 요약만 봤고 원문은 못 읽었다): 뒷손 스트레이트의 주먹 최고 속도는 연구에 따라 초속 6.97m, 9.81m로 나온다. 힘은 다리 → 골반 → 몸통 → 주먹 순서로 전해지고 골반이 몸통보다 먼저 돈다. (검색에 나온 글: [core.ac.uk 아마추어 복서 펀치 분석](https://core.ac.uk/download/189160975.pdf), [Sport TK](https://revistas.um.es/sportk/article/download/517831/356541/2253341), [Frontiers 2025](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2025.1607933/epub). 어느 수치가 어느 글인지는 확인하지 못했다.)
- 게임의 크로스는 최고 초속 8.6m로 이 범위 안이라 속도는 그대로 두고 출발만 고쳤다. 둥글리는 폭 0.12m는 시험으로 고른 값이다(**추정**).

## 체크한 다리가 로킥에 밀리는 속도 (v0.12.498)

- 이번에는 자료를 찾지 않았다. 밀리기 시작하는 가속(프레임마다 0.04rad), 최대 속도(프레임당 0.14rad), 떨어진 뒤 감속(프레임마다 70%)과 되돌아오는 속도는 모두 시험으로 고른 값이다(**추정**).

## 차다 끊긴 다리의 고관절 (v0.12.499)

- 이번에는 자료를 찾지 않았다. 고관절 안쪽 한계 35°는 전부터 쓰던 값이고, 한계를 넘었을 때 무릎을 되돌리는 가속(프레임마다 0.07rad)은 시험으로 고른 값이다(**추정**).

## 태클 시작·넘어질 때의 팔 (v0.12.500)

- 이번에는 자료를 찾지 않았다. 손을 어깨에서 떼어 놓는 거리의 시작값(태클 0.18m, 막기 0.22m)과 늘리는 시간(0.12초, 넘어질 때 0.2초)은 시험으로 고른 값이다(**추정**).

## 클린치를 잡으러 손을 뻗을 때 (v0.12.502)

- 이번에는 자료를 찾지 않았다. 두 손을 어깨에서 0.56m까지(팔꿈치 약 130°) 뻗게 한 것은 시험과 사진으로 고른 값이다(**추정**).

## 파운딩의 준비 동작 (v0.12.503)

- 이번에는 자료를 찾지 않았다. 손을 당기는 시간(시동의 40 → 50%), 펀치를 당기는 크기(75 → 65%), 당기는 동안 치기를 시작하는 시점(펀치 25%, 엘보 10%)은 시험과 사진으로 고른 값이다(**추정**).

## 몸통·다리를 맞은 직후 (v0.12.504)

- 자료(검색 발췌): 몸통 팁 킥은 연속 공격 도중인 상대를 끊고 리듬을 깨뜨린다. 명치에 깨끗이 들어가면 잠깐 숨이 막히고 앞으로 나오던 기세가 꺾인다. 발췌만 봐서 문장마다 어느 글인지는 확인하지 못했다. (검색 결과에 나온 글: [Evolve MMA](https://evolve-mma.com/blog/the-complete-guide-to-the-muay-thai-push-kick/), [Fairtex](https://www.fairtex.com/blogs/news/muay-thai-teep-mastery-timing-power-and-control))
- 맞고 나서 몇 초 뒤에 다시 칠 수 있는지 적은 자료는 찾지 못했다. 몸통 킥 0.2초, 몸통 펀치 0.08초, 다리 킥 0.1초는 **추정**이다.

## 그라운드가 풀려 일어서기 (v0.12.505)

- 이번에는 새 자료를 찾지 않았다. 아래 선수 0.7초, 위 선수 0.6초, 손 가속 한계 180m/s²는 모두 **추정**이다. 동작 순서(앉아서 한 손을 뒤에 짚고, 발을 딛고, 가드를 올린다)는 전과 같다.

## 팁킥이 닿는 깊이 (v0.12.506)

- 이번에는 새 자료를 찾지 않았다. 발바닥으로 배를 미는 기술이라 발목이 몸 앞에 남아 있어야 한다고 보고, 발을 멈추는 거리를 몸통 축 앞 0.25m에서 0.29m로 옮겼다(**추정**).

## 팁킥을 거두는 길 (v0.12.507)

- 이번에는 새 자료를 찾지 않았다. 붙은 상대 앞에서는 발을 자기 쪽으로 먼저 당긴 다음 내린다고 보고 만들었다. 허벅지에서 0.3m, 정강이에서 0.27m부터 미는 값은 **추정**이다.

## 백 스핀 킥·스위치 킥이 맞은 뒤 멈추는 자리 (v0.12.508)

- 이번에는 새 자료를 찾지 않았다. 백 스핀 킥은 맞은 뒤 상대 몸통 축 0.24m 앞에서 멈추고, 스위치 킥은 정강이가 0.28m 안에 들면 몸 옆면을 따라 돌기 시작한다. 두 값 모두 **추정**이다.

## 클린치·그라운드로 들어갈 때와 스프롤 (v0.12.509)

- 이번에는 새 자료를 찾지 않았다. 움직이던 손발은 0.05초 시간상수로 느려지게 했고(넘어질 때 쓰던 값 그대로), 스프롤은 처음 0.1초 동안 몸 스프링을 절반 세기에서 시작한다. 절반과 0.1초는 **추정**이다.

## 미들킥 정강이가 걸치는 자리 (v0.12.510)

- 이번에는 새 자료를 찾지 않았다. 정강이가 상대 몸통 축 0.3m 안에 들면 몸 옆면을 따라 돌기 시작한다(전에는 0.2m). 이 값은 **추정**이다.

## 그라운드 엘보를 거두는 손 (v0.12.511)

- 이번에는 새 자료를 찾지 않았다. 엘보를 거둘 때 손을 가슴 안쪽으로 15cm까지 붙여 거둔다. 이 값은 시험으로 맞춘 **추정**이다.

## 미들킥 거두는 길과 그라운드 펀치 당기기 (v0.12.512)

- 이번에는 새 자료를 찾지 않았다. 두 값 모두 시험으로 맞춘 **추정**이다.
- 미들킥: 거둘 때 발이 지나는 중간점을 옆으로 0.26 → 0.45m(차고 들어온 바깥 길에 더 가깝게).
- 그라운드 펀치: 쉬는 손이 팔 길이(0.62m)보다 먼 곳을 짚고 있으면 뒤로 당기는 양을 절반까지 줄인다.

## 카프킥을 모션캡처로 (v0.12.515)

- 자료: ACCAD Open Motion Project `Male2_G16_DoubleKick`(CC BY 3.0, https://accad.osu.edu/research/motion-lab/system-data). 원본 파일을 직접 받아 쟀다.
- 첫 킥에서 잰 값: 뒷발을 0.2초쯤 끌어 앞발 옆에 딛고, 그 뒤 0.2초 안에 찬다. 발 속도는 최고 9.2m/s, 다리를 다 펴는 순간 무릎 굽힘은 10° 아래, 골반은 차는 쪽으로 38~42° 기운다.
- 게임에 넣은 값은 다리 올림각 ×0.55, 골반 기울기 ×0.65다. 이 비율은 발이 종아리 높이(0.32m)에 오도록 맞춘 추정이다.
- 카프킥 자체의 공개 기록은 못 찾았다. 이번에 확인한 Mixamo 18개와 CMU·ACCAD 발차기 클립은 낮은 킥이 없거나 허벅지보다 높다.

## 뒷발 카프킥과 디딤발 (v0.12.516)

- 자료: ACCAD Open Motion Project `Male2_G15_RoundhouseBodyRight`(CC BY 3.0, 위와 같은 곳). 오른발을 뒤에 두고 몸통을 돌려 차는 동작이다. 낮은 킥 기록이 없어 다리 올림각 ×0.42, 골반 기울기 ×0.5로 낮췄다. 이 비율은 발이 종아리 높이에 오도록 맞춘 **추정**이다.
- 이 기록에서 본 것: 디딤발은 차는 동안과 거두는 동안 거의 제자리에 있고, 찬 발이 몸 가까이 접혀 내려올 때쯤 골반이 되돌아온다.
- 게임의 디딤발: 거두는 동안 몸 기준점을 디딤발 위로 최대 0.3m 되돌린다. 카프킥 디딤발의 회전은 거두기 시작해 0.04초부터 0.46초까지 되돌린다. 두 값은 **추정**이다.

## 로킥·미들킥과 실제 기록 비교 (v0.12.517)

- 자료: ACCAD `Male2_G15_RoundhouseBodyRight`(CC BY 3.0). 이 기록에서 골반은 준비부터 맞을 때까지 약 100° 돌고, 거둘 때 무릎이 다시 107°까지 접힌다.
- 게임의 로킥과 미들킥에 입혀 봤지만 지금 동작과 거의 같아 바꾸지 않았다.
- 상대를 막기 시작하는 때(준비 동작의 30~70%)는 시험으로 맞춘 **추정**이다.

## 격투 스텝 (v0.12.518)

- 자료: ACCAD Open Motion Project `Male2_E3_Advance`, `E4_QuickAdvance`, `E5_Retreat`, `E6_QuickRetreat`, `E8_Bounce`, `E9_SideStepLeft`, `E10_SideStepRight`(CC BY 3.0, https://accad.osu.edu/research/motion-lab/system-data). 원본을 받아 숫자만 쟀고 동작 데이터는 게임에 넣지 않았다.
- 빠른 전진: 두 발이 짝을 지어 0.4초마다 나가고, 한 발이 0.23~0.30초 떠 있다. 몸 속도는 1.3~2.6m/s를 오가며, 앞서 가는 발이 떠날 때 가장 빠르고 디딜 때 가장 느리다.
- 보통 전진: 한 발씩 0.3초쯤, 몸 속도 0.3~1.5m/s. 바운스: 0.43초마다 한 번, 골반이 6~10cm 오르내린다.
- 게임에 넣은 값: 몸 속도 출렁임 ±40%, 걸음 시간 기준 0.20 → 0.23초. 실제 값과 경기 속도 사이에서 시험으로 맞춘 **추정**이다.

## 제자리 바운스 (v0.12.519)

- 자료: ACCAD `Male2_E8_Bounce`(CC BY 3.0, 위와 같은 곳). 숫자만 쟀다.
- 0.4초마다 한 번 뛰고 골반이 6~10cm 오르내린다. 두 번 뛰는 동안 골반이 두 발 사이에서 앞뒤로 ±4cm쯤 한 번 오간다. 발목 높이는 5~13cm, 무릎 굽힘은 30~55°다.
- 게임에 넣은 값: 무게 옮기기 ±3.5cm, 뒤꿈치 들림 추가 1.6cm, 골반 높낮이 추가 1.2cm. 크기는 경기 중에 과하지 않게 줄인 **추정**이다.

## 팁킥 회수 (v0.12.520)

- 자료: ACCAD `Male2_G2_FrontKick`, `G17_PushKickLeft`, `G18_PushKickRight`(CC BY 3.0, 위와 같은 곳). 숫자만 쟀다.
- G2: 다 뻗었을 때 무릎 굽힘 23°, 0.13초 뒤 101°. 그동안 발은 1.16m에서 0.57m로 내려오고 무릎은 1.0m 넘게 떠 있다. G18은 밀어 찬 다리를 편 채 앞에 내려놓아 게임(제자리로 거두는 킥)에는 맞지 않는다.
- 게임에 넣은 값: 회수 길의 중간점을 골반 앞 5cm·높이 1m, 그다음 골반 앞 10cm·높이 0.45m로 뒀다. 위치는 겹침과 튐을 보고 고른 **추정**이다.

## 출발과 멈춤 (v0.12.521)

- 자료: ACCAD `Male2_E3_Advance`, `E5_Retreat`, `E9`·`E10_SideStep`(CC BY 3.0, 위와 같은 곳). 숫자만 쟀다.
- 출발: 골반이 0.1 → 0.2 → 0.5 → 0.7 → 1.2m/s로 0.4~0.5초에 걸쳐 빨라진다. 멈춤: 1.3 → 0.8 → 0.5 → 0.3 → 0.2m/s.
- 게임에 넣은 값: 멈출 때 감속 계수 11 → 7, 골반 관성 0.4(고유 진동수 8rad/s, 감쇠비 0.6). 출발은 조작이 둔해지지 않게 실제보다 빠르게 뒀다. 값은 골반 속도 모양을 맞춰 고른 **추정**이다.

## 펀치 비교와 어퍼 (v0.12.522)

- 자료: ACCAD `Male2_E1_JabLeft`, `E4_CrossRight`, `E5_HookLeft`, `E8_UppercutRight`(CC BY 3.0, 위와 같은 곳). 숫자만 쟀다.
- 잽: 어깨 24°, 골반 22° 돌고 팔꿈치 굽힘이 24°까지 펴진다. 크로스: 어깨 89~100°, 골반 49~72°. 훅: 어깨 85~124°, 골반 59~86°, 팔꿈치 81°로 굽힌 채 친다.
- 어퍼: 골반 1.00 → 0.91 → 1.05m, 주먹 0.87 → 1.67m(가장 빠를 때), 팔꿈치 100° 안팎.
- 게임에 넣은 값: 내려가기 10cm, 솟기 7cm(스프링을 거쳐 실제로는 4~5cm), 주먹이 지나는 높이 1.0m. 크기는 튐을 보고 고른 **추정**이다.

## 피하기 (v0.12.523)

- 자료: ACCAD `Male2_E19_DodgeLeft`, `E21_DuckLeft`(CC BY 3.0, 위와 같은 곳). 숫자만 쟀다.
- 옆 피하기: 0.5초에 걸쳐 머리가 옆 38·앞 17·아래 26cm 움직인다. 골반은 옆 0~1·뒤 3·아래 7cm, 피하는 쪽 무릎 굽힘 38 → 63°, 반대쪽은 21 → 25°.
- 숙이기: 머리 아래 44·앞 27~36cm, 골반 아래 22cm, 무릎 99°/77°.
- 게임에 넣은 값: 골반 낮추기 11cm, 앞으로 숙이기 0.36rad, 옆 기울기 0.34rad, 골반 옆 이동 4cm, 장갑 10cm 올리기. 크기는 머리 위치를 보고 고른 **추정**이다.

## 대시 (v0.12.524)

- 자료: ACCAD `Male2_E4_QuickAdvance`, `E6_QuickRetreat`(CC BY 3.0, 위와 같은 곳). 숫자만 쟀다.
- 앞으로: 골반 속도 0.3 → 0.5 → 0.7 → 1.3 → 1.8m/s(0.1초마다), 이어지는 걸음에서 최고 2.6m/s. 골반 0.99 → 0.92m, 나중에는 0.89m.
- 게임에 넣은 값: 힘 주는 시간 0.1초, 골반 낮추기 5cm, 앞으로 기울이기 0.12rad, 0.45초 동안. 실제보다 빠르게 둔 것은 조작 반응 때문이고 값은 **추정**이다.

## 스피닝 백 피스트 팔 (v0.12.526)
- 참고: Evolve MMA "How To Use Spinning Techniques For MMA Effectively" (검색 발췌): 스피닝 엘보와 같은 몸 쓰기에 팔을 편 기술, 반 바퀴나 한 바퀴를 돈다.
- 바꾼 것: 어깨-손 거리 제한 .66~.8 → .82~.98(팔 길이 대비), 팔을 펴는 때를 끝쪽으로. 정확한 팔꿈치 각도(맞을 때 약 40~50°)는 추정.
- 못 찾은 것: 골반과 어깨가 도는 시간 차이. 게임은 둘이 같이 돈다.

## 미들킥 회수 (v0.12.527)
- 팁킥 회수(ACCAD G2 기록: 무릎을 먼저 접고 발을 내린다)와 같은 순서로 바꿨다. 미들킥 기록으로 잰 값이 아니고 경로 숫자(높이 1m → .6m, 바깥 .55 → .4m)는 겹침 시험으로 고른 추정이다.

## 옆 피하기 골반 (v0.12.528)
- 자료: ACCAD `Male2_E19_DodgeLeft`, `E20_DodgeRight`(CC BY 3.0). 숫자만 쟀다. 게임에 기록 데이터는 넣지 않았다.
- E19: 피하는 쪽 무릎 38 → 63°, 반대쪽 21 → 25°, 왼손 -16·오른손 -22cm(머리 -26cm). E20: 머리 옆 18·앞 30·아래 11cm, 무릎 28 → 51°/21 → 49°, 왼손 +1·오른손 -12cm.
- 게임에 넣은 값: 골반 옆 기울기 .34rad(허리는 0), 골반 낮추기 8cm, 글러브 15cm(피하는 쪽 앞손 8cm 더). 크기는 **추정**이다.

## 숙이기 비교, 맞은 고개의 속도 (v0.12.530)
- 숙이기: ACCAD E21·E22(CC BY 3.0, 숫자만 쟀다)는 머리 앞 12~44·아래 34~44cm, 골반 -21~22cm, 무릎 77~99°. 게임은 앞 26·아래 32cm, -23cm, 95°라 바꾸지 않았다.
- 자료(검색 발췌): 마우스가드 센서 검증 연구(Sensors 2023, 23(16), 7068)의 머리 모형 낙하 시험이 11.3~41.5rad/s, 6~18ms였다. 럭비·복싱 충격을 나타낸다고 적혀 있다.
- 펀치 종류별 고개 회전 속도는 찾지 못했다. 게임 값(목 스프링 4배, 돌아갈 때 1.4배·돌아올 때 0.9배)은 **추정**이다.

## 앞손 훅과 가드 손 비교 (v0.12.531, 숫자만 잼)
- 앞손 훅: ACCAD `Male2_E5_HookLeft`(CC BY 3.0)는 손이 가장 빠를 때 팔꿈치 81~85°. 게임은 맞을 때 75~90°라 바꾸지 않았다.
- 가드 손이 1초 동안 퍼지는 정도: ACCAD 바운스·전진·후진은 앞손 3~9cm, 뒷손 3~6cm. 게임은 앞손 3~6cm, 뒷손 2~4cm.
- 두 손 사이: Mixamo 복싱 준비 자세 10~18cm, ACCAD 52~61cm(무술 자세). 게임 복싱 스탠스는 18~20cm, 기본 스탠스는 22~23cm.
- 자료(검색 발췌): 앞손은 얼굴에서 30cm쯤 앞 또는 앞쪽 뺨에서 10~15cm, 뒷손은 뺨이나 턱에 둔다고 한다. 글러브를 붙이면 안 된다는 자료는 찾지 못했다.

## 공방과 탐색의 리듬 (v0.12.532)
- 자료(검색 발췌): Ouergui 외 2014, 남자 세계선수권 2개 대회 45경기. 센 활동 평균 2.2초, 약한 활동 2.3초, 멈춤 5.4초, 싸움 대 비싸움 1:1. 아마추어는 1:2 안팎이라고 한다.
- 게임: 공방 평균 1.5~2.2초, 사이 2.2~2.9초. 몰아치는 시간(1.6초)과 배율(3배·2배), 떨어지는 거리(25cm)는 **추정**이다.
