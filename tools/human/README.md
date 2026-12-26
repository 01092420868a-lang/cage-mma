# 선수 메쉬 만들기 (src/human.js)

원본은 [MakeHuman](https://github.com/makehumancommunity/makehuman)의 기본 인체 메쉬와 모프 타깃이다(커밋 a8bc2d54). 코드는 AGPL이지만 메쉬·타깃·가중치 데이터는 CC0라 결과물을 이 저장소에 그대로 둘 수 있다(원본 LICENSE.md의 C절). 피부 그림, 반바지, 글러브는 여기 스크립트가 새로 만든다.

준비: `git clone --depth 1 https://github.com/makehumancommunity/makehuman`, `pip install numpy scipy scikit-image trimesh embreex pillow`

```
export MHDATA=.../makehuman/makehuman/data
python3 build.py    # 체형 두 개 섞기, 뼈 33개로 가중치 묶기, 주먹 쥐기, 게임 뼈 길이로 변형
python3 bake.py     # 음영과 피부 그림 (skin0.png, skin1.png)
python3 export.py   # 반바지·글러브까지 만들어 human.js로 내보내기
cp human.js ../../src/human.js
```

중간 파일은 작업 폴더에 생기며 커밋하지 않는다.
