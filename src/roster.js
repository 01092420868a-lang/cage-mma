'use strict';
// ---------- CPU 선수 명단, 경기 전 VS 카드, 라운드 사이 코너 카드 ----------
// 이름·별명은 모두 지어낸 것이다. sty: 킥복싱 바탕 스타일(ai.js KB_STY), o: 그 위에 덮어쓰는 값(주 콤보 main, 특수기 sp, 나머지는 KB_STY 설명과 같다), ms: MMA 성향,
// hp·fp: 손·발 데미지 배율(보통 난이도 CPU끼리 붙였을 때 승률이 절반 안팎이 되게 맞춘 값), look: 트렁크·글러브 색 col, 이름 색 css, 피부에 곱하는 색 skin, 머리 색 hair(없으면 민머리), bd: 몸통·다리 굵기 [몸통, 다리]
const ROSTER = [
  { id: 'kang', n: '강태산', nick: '불도저', wpn: '훅과 바디 훅', sty: 'press', ms: 'striker', hp: 1.14, fp: 1, look: { col: 0x17181c, css: '#d9b45a', skin: 0xf0d9c4, hair: 0x15110f, bd: [1.07, 1.05] },
    o: { def: [1.8, 1.8, .4], main: [['jab', 'cross', 'blhook'], ['blhook', 'lhook', 'cross'], ['jab', 'cross', 'blhook', 'rkick'], ['jab', 'blhook'], ['cross', 'lhook', 'rkick'], ['cross', 'lhook', 'rkick'], ['jab', 'cross', 'lhook']], sp: [['ovh', 'lhook'], ['jab', 'ovh']], mix: [.7, .08] } },
  { id: 'narong', n: '나롱 시리팟', nick: '강철 정강이', wpn: '미들킥과 니킥', sty: 'kick', ms: 'striker', hp: .87, fp: .88, look: { col: 0xc98a12, css: '#f0a92c', skin: 0xc79a78, hair: 0x120f0d, bd: [.97, 1.02] },
    o: { main: [['rbody'], ['rbody'], ['teep', 'rbody'], ['jab', 'rbody'], ['jab', 'rknee'], ['cross', 'rknee'], ['rkick'], ['teep'], ['rhead']], sp: [['swk'], ['jab', 'cross', 'swk'], ['rteep']], mix: [.74, .14] } },
  { id: 'jan', n: '얀 호프만스', nick: '로테르담 콤비네이션', wpn: '펀치 뒤에 나오는 로킥', sty: 'press', ms: 'striker', hp: 1.03, fp: 1, look: { col: 0xe06a14, css: '#ff8a3c', hair: 0xa98348, bd: [1.02, 1.02] },
    o: { n: '더치 콤비', main: [['jab', 'cross', 'rkick'], ['cross', 'lhook', 'rkick'], ['jab', 'cross', 'lkick'], ['blhook', 'cross'], ['cross', 'lhook', 'rbody'], ['jab', 'cross', 'lhook']], mix: [.74, .1] } },
  { id: 'yoon', n: '윤서진', nick: '회전문', wpn: '백 스핀 킥과 점프 앞차기', sty: 'count', ms: 'striker', hp: .93, fp: 1.05, look: { col: 0xe9e6df, css: '#f2f0ec', skin: 0xf3dfcd, hair: 0x1a1512, bd: [.95, .97] },
    o: { n: '태권도', main: [['lhead'], ['jab', 'rhead'], ['rbody'], ['teep'], ['jab', 'cross'], ['lkick']], sp: [['bsk'], ['fkick'], ['jab', 'bsk'], ['swk'], ['sbf']], ret: ['bsk', 'teep', 'rbody', 'cross'], mix: [.46, .4], gst: 'kick' } },
  { id: 'marco', n: '마르코 페란디', nick: '철벽', wpn: '받아치는 크로스', sty: 'count', ms: 'balanced', hp: 1.04, fp: .96, look: { col: 0x1f7a4a, css: '#4fcf8a', skin: 0xe6c3a4, hair: 0x2a1c14, bd: [1.01, .99] },
    o: { main: [['jab'], ['jab', 'cross'], ['cross'], ['jab', 'lhook'], ['jab', 'cross', 'lkick'], ['jab', 'bcross']], def: [1.35, 1.6, 1.3], ctr: 2.1, ret: ['cross', 'cross', 'lhook', 'rupp'], mix: [.76, .06], gst: 'boxing' } },
  { id: 'igor', n: '이고르 벨로프', nick: '망치', wpn: '오버핸드 한 방', sty: 'press', ms: 'grappler', hp: 1.1, fp: .97, look: { col: 0x8e1f1f, css: '#ff6a5c', bd: [1.08, 1.06] },
    o: { n: '하드 펀처', out: .3, dec: 1.18, main: [['cross'], ['jab', 'cross'], ['cross', 'lhook'], ['rupp', 'lhook'], ['rkick'], ['jab', 'rhook'], ['cross', 'blhook']], sp: [['ovh', 'lhook'], ['jab', 'ovh'], ['ovh', 'lhook'], ['sman']], mix: [.56, .32] } },
  { id: 'theo', n: '테오 카발로', nick: '야생마', wpn: '슈퍼맨 펀치와 플라잉 니', sty: 'count', ms: 'balanced', hp: 1, fp: 1, look: { col: 0x6a2fb8, css: '#b98cff', skin: 0x9a6a4a, hair: 0x15100d, bd: [.98, 1] },
    o: { n: '변칙형', cir: 1.6, rl: [-.1, 0, .2, .4, .5], main: [['jab', 'cross'], ['rkick'], ['jab', 'rhook'], ['lhead'], ['blhook', 'cross'], ['obliq'], ['lupp', 'cross']], sp: [['sman'], ['fknee'], ['sbf'], ['jab', 'ovh'], ['fkick'], ['lkick', 'sbf']], mix: [.42, .44], gst: 'mma' } },
  { id: 'jung', n: '정무혁', nick: '챔피언', wpn: '빈틈없는 콤비네이션', sty: 'press', ms: 'balanced', hp: 1.05, fp: 1.05, boss: 1, look: { col: 0xb8902a, css: '#f3c34a', skin: 0xecd2bb, hair: 0x100d0c, bd: [1.04, 1.03] },
    o: { n: '올라운더', rg: 0, rl: [-.08, 0, .1, .25], out: .4, def: [1.4, 1.4, .8], ctr: 1.8, ret: ['cross', 'lhook', 'rkick', 'rbody', 'teep'], main: [['jab', 'cross', 'rkick'], ['jab', 'cross', 'rbody'], ['cross', 'lhook', 'rkick'], ['jab', 'rhead'], ['blhook', 'lhook', 'cross'], ['teep', 'cross'], ['jab', 'cross', 'lhook'], ['rbody']], sp: [['swk'], ['jab', 'ovh'], ['bsk'], ['fknee']], mix: [.72, .16] } },
];
// 내 선수 색: [이름, 트렁크·글러브 색, 이름·막대 색]. 고르지 않으면 코너 색(레드 코너 레드, 블루 코너 블루)
const KIT = { red: ['레드', 0xd23a2e, '#e5483b'], blue: ['블루', 0x2e6bd2, '#4a86ea'], gold: ['골드', 0xc9952a, '#f3c34a'], black: ['블랙', 0x1b1c21, '#c3c8d2'], white: ['화이트', 0xe9e6df, '#f7f5f0'] }, KIT_K = ['', ...Object.keys(KIT)];
const KIT_X = { gold: ['narong', 'jung'], black: ['kang'], white: ['yoon'], red: ['igor'], blue: [] }; // 내 색과 헷갈리는 CPU 선수
const Roster = {
  kit: (() => { try { const v = localStorage.getItem('cage-mma-kit') || ''; return KIT_K.includes(v) ? v : ''; } catch (e) { return ''; } })(),
  setKit(v) { this.kit = v; try { localStorage.setItem('cage-mma-kit', v); } catch (e) {} },
  // 두 선수의 색을 입힌다(온라인은 방장이 정해 참가자에게도 보낸다). 둘이 같은 색이면 블루 코너가 다른 색으로 바꾼다
  dress(g, a, b) { a = KIT[a] ? a : 'red'; b = KIT[b] ? b : 'blue'; if (a === b) b = a === 'blue' ? 'red' : 'blue'; g.kt = [a, b]; g.F.forEach((f, i) => { const K = KIT[g.kt[i]]; this.look(f, { col: K[1], css: K[2], kit: 1 }); }); },
  get(id) { return ROSTER.find(r => r.id === id) || null; },
  // 연승 도전의 상대: 3·6단계는 보스, 10단계는 챔피언. 그 뒤로도 끝자리가 3·6·0이면 보스전이다. 나머지는 명단을 차례로 돈다
  boss(n) { const d = n % 10; return d === 0 ? 2 : d === 3 || d === 6 ? 1 : 0; },
  stage(n) { const b = this.boss(n); if (b === 2) return this.get('jung'); if (b) return this.get(n % 10 === 3 ? 'igor' : 'marco'); const L = ['kang', 'narong', 'jan', 'yoon', 'theo'], q = n - 1 - [...Array(n).keys()].filter(k => k && this.boss(k)).length; return this.get(L[q % L.length]); },
  // 경기를 만들 때 CPU 선수에게 이름·성향·겉모습을 입힌다. cfg.foe: 고른 상대(없으면 매번 무작위)
  apply(g) {
    const c = g.cfg, f = g.F[1]; let R = null; g.boss = 0;
    if (c.mode === 'cpu' && !c.train && f.ai) R = c.streak ? this.stage(c.streak) : this.get(c.foe) || pick(ROSTER.filter(r => !r.boss));
    const me = c.mode === '2p' ? '' : this.kit; // 메뉴 뒤 화면의 레드 코너도 내 색을 입는다
    this.dress(g, me, c.mode === 'online' ? Net.inp && Net.inp.kt : '');
    if (R) this.look(f, KIT_X[g.kt[0]].includes(R.id) ? { ...R.look, col: KIT.blue[1], css: KIT.blue[2] } : R.look); // 내 색과 비슷한 상대는 파란 트렁크를 입는다
    f.pw = R ? [R.hp, R.fp] : null; g.foe = R; if (!R) return;
    f.name = R.n; if (!c.streak) c.foe = R.id; /* 재대결은 같은 상대와 한다 */ f.ai.sty = { ...KB_STY[R.sty], ...R.o }; f.ai.style = R.ms; if (c.kb) { f.gst = f.ai.sty.gst; if (f.gst === 'base') f.gst = null; }
    if (c.streak && (g.boss = this.boss(c.streak))) { f.ai.p = stageAIP(c.streak + 1.5); f.pw = f.pw.map(v => v * 1.04); } // 보스는 한 단계 반 앞의 실력으로 싸운다
  },
  // 온라인 참가자로 들어갈 때: 앞 경기 CPU의 옷과 카드를 지운다
  clear(g) { g.foe = null; g.boss = 0; g.F.forEach(f => { f.pw = null; }); this.dress(g, '', this.kit); this.hideVs(); Corner.hide(); },
  look(f, L) { f.css = L.css; f.mq.setLook(L); document.documentElement.style.setProperty(f.idx ? '--c1' : '--c0', f.css); },
  // VS 카드: 1라운드 시작 전에 상대의 이름·별명·스타일·주무기를 보여 준다
  vs(g) {
    const [a, b] = g.F, R = g.foe, el = $('vs'), n = g.cfg.streak, tag = g.boss === 2 ? '챔피언 매치' : g.boss ? '보스전' : n ? `연승 도전 ${n}단계` : g.cfg.kb ? '킥복싱' : 'MMA';
    el.className = g.boss ? 'on boss' : 'on'; el.innerHTML = `<div class="l"><b style="color:${a.css}">${esc(a.name)}</b><span>${GST_N[a.gst || 'base']} 스탠스</span></div><div class="m"><i>${tag}</i>VS</div><div class="r"><b style="color:${b.css}">${esc(R.n)}</b><span>‘${R.nick}’ · ${g.cfg.kb ? b.ai.sty.n : { striker: '타격가', grappler: '그래플러', balanced: '올라운더' }[R.ms]}</span><span>주무기: ${R.wpn}</span></div>`;
  },
  hideVs() { $('vs').className = ''; }
};
// 라운드 사이 코너 카드. 온라인에서는 방장이 숫자만 보내고 조언은 각자 자기 선수 기준으로 만든다
const Corner = {
  data(g) { const s = g.rounds[g.round - 1].s; return [g.round, s[0].land, s[1].land, s[0].thr, s[1].thr, s[0].kd || 0, s[1].kd || 0, s[0].blk || 0, s[1].blk || 0]; },
  // i: 조언을 들을 선수
  tip(g, d, i) {
    const f = g.F[i], o = g.F[1 - i], P = v => Math.max(0, Math.round(v)), my = d[1 + i], op = d[2 - i], thr = d[3 + i], L = [];
    if (d[6 - i] > d[5 + i]) L.push('다운을 내줬다. 이번 라운드는 꼭 가져와야 한다');
    if (f.hp.head < 40) L.push(`머리 체력이 ${P(f.hp.head)}%다. 가드를 올리고 거리를 벌려라`);
    if (o.hp.head < 40) L.push(`상대 머리 체력 ${P(o.hp.head)}%. 하이킥이나 훅으로 끝낼 기회다`);
    if (o.hp.legs < 60) L.push(`상대 다리 체력 ${P(o.hp.legs)}%. 로킥과 카프킥을 더 차라`);
    if (f.hp.legs < 50) L.push(`다리 체력이 ${P(f.hp.legs)}%다. 로킥이 올 때 가드를 눌러 체크해라`);
    if (o.hp.body < 60) L.push(`상대 몸통 체력 ${P(o.hp.body)}%. 바디 훅과 미들킥으로 더 눌러라`);
    if (d[8 - i] >= 6 && d[8 - i] > my * .6) L.push(`상대가 ${d[8 - i]}번 막았다. 몸통과 다리를 쳐서 가드를 내려라`);
    if (thr >= 12 && my / thr < .28) L.push(`${thr}번 쳐서 ${my}번 맞혔다. 한 발 더 들어가서 쳐라`);
    if (op > my + 5) L.push('유효타에서 밀렸다. 상대가 치고 거둘 때 받아쳐라');
    return L[0] || (my > op ? '잘하고 있다. 잽으로 거리를 재며 계속 눌러라' : '비슷한 라운드다. 먼저 치고 먼저 빠져라');
  },
  show(g, d) {
    const me = g.F.filter(f => !f.ai && !f.remote), row = (n, x, y) => `<tr><td>${x}</td><th>${n}</th><td>${y}</td></tr>`, [a, b] = g.F; this.on = true;
    $('cor').innerHTML = `<div><h3>${d[0]}라운드</h3><table><tr><td style="color:${a.css}">${esc(a.name)}</td><th></th><td style="color:${b.css}">${esc(b.name)}</td></tr>` + row('유효타', d[1], d[2]) + row('시도', d[3], d[4]) + row('막음', d[7], d[8]) + row('다운시킴', d[5], d[6]) + '</table>' +
      me.map(f => `<p>${me.length > 1 ? `<b style="color:${f.css}">${esc(f.name)}</b> ` : '<b>코너</b> '}${this.tip(g, d, f.idx)}</p>`).join('') + (g.netMode ? '' : '<small>버튼이나 화면을 누르면 다음 라운드</small>') + '</div>';
    $('cor').onclick = () => { this.skip = true; }; $('cor').className = g.camMode === 'shoulder' || g.camMode === 'fp' ? 'on side' : 'on'; this.skip = false;
  },
  hide() { if (this.on) { this.on = false; $('cor').className = ''; } },
  // 라운드가 끝나고 0.9초 뒤에 띄운다. 다음 라운드가 없으면(판정으로 감) 띄우지 않는다
  tick(g) {
    if (g.phaseT < .9 || g.round >= g.cfg.rounds || g.cfg.mode === 'attract') return;
    if (!this.on) { const d = this.data(g); Net.rec('rc', d.join()); this.show(g, d); }
    else if (!g.netMode && g.phaseT > 1.5 && (this.skip || g.F.some(f => !f.ai && [BTN.A, BTN.START].some(b => f.pad.pressed(b))))) g.phaseT = 99;
  }
};
