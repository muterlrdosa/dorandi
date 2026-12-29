// 도성 지키기 - 숫자와 이름. 밸런스는 이 파일만 고치면 된다. '시험값'은 확정이 아니다.
const DATA = {
  cols: 5, rows: 5,  // 확정: 한 칸에 병사 1명
  coin0: 400,        // 시험값: 시작 엽전
  cost: 50,          // 시험값: 첫 뽑기 값
  costUp: 1,         // 시험값: 한 번 뽑을 때마다 오르는 값. 처음에 많이 뽑고 뒤로 갈수록 아낀다
  sell: [15, 40, 100, 250], // 시험값: 등급별로 팔 때 받는 엽전. 뽑아서 바로 팔면 손해다. 신장은 못 판다
  // 시험값: 윷 던지기. 배가 나올 확률 flat, 던질 때마다 up씩 비싸진다. to는 배가 나온 수(0~4)마다 받는 등급. 윷과 모는 한 번 더
  yut: { cost: 200, up: 10, flat: 0.55, name: ['모', '도', '개', '걸', '윷'], to: [3, 0, 1, 2, 2] },
  rounds: 40,        // 시험값: 라운드 수
  roundTime: 20,     // 시험값: 다음 라운드까지 초
  early: [11, 12, 13, 14, 15, 16, 18], // 시험값: 처음 몇 라운드는 짧게 해서 구경만 하는 시간을 줄인다
  earlyCoin: [6, 40], // 시험값: 이 라운드까지는 라운드마다 엽전을 더 준다
  luck: 0.5,         // 시험값: 목표가 있을 때 졸병과 정예를 합치면 모자란 재료가 나올 확률. 군관 둘은 언제나 모자란 군관이 된다
  lastTime: 60,      // 시험값: 마지막 우두머리를 잡아야 하는 초
  coinUp: 0.08,      // 시험값: 라운드마다 요괴가 주는 엽전이 느는 비율. 뽑기와 강화 값이 오르는 만큼 후반에도 살 수 있게 한다
  roundCoin: 50,     // 시험값: 라운드마다 받는 엽전
  limit: 60,         // 시험값: 길에 이만큼 쌓이면 진다
  bossWeight: 10,    // 우두머리 하나를 몇 마리로 셀지
  hpAt: [0.48, 0.53, 0.62, 0.79, 1.03, 1.45, 2.09, 3.05, 4.32, 6.02, 8.29, 10.95, 13.93, 17.2, 20.76, 24.23, 28.53, 33.76, 40.1, 47.11, 55.82, 65.92, 76.69, 88.07, 101.18, 115.38, 131.47, 149.62, 170.3, 193.43, 200.54, 203.83, 220.1, 240.05, 260.94, 284.2, 306.03, 326.52, 343.47, 357.15], // 시험값: 라운드별 체력 배율. tools/fit.js로 맞춘다
  bossHp: [1.5, 0.9, 0.55, 0.55], // 시험값: 우두머리 넷의 체력 배율
  spawnTime: 17,     // 한 라운드의 요괴가 이 시간 동안 나눠 나온다
  ad: { coin: 300, every: 5, clear: 0.7, time: 30 }, // 광고 보상: 엽전, 몇 라운드마다, 이어 할 때 사라지는 요괴 비율, 마지막 라운드에 더 주는 초
  // 시험값: 판 안에서 엽전으로 올리는 강화. cost는 첫 값, more는 한 단계마다 더 드는 값. 훈련은 끝이 없어 남는 엽전을 늘 쓸 곳이 된다
  ups: [
    { name: '병사 훈련', text: '졸병, 정예, 군관의 공격력', max: 199, cost: 25, more: 8, by: 0.1 },
    { name: '장수 훈련', text: '장수와 신장의 공격력', max: 199, cost: 50, more: 13, by: 0.1 },
    { name: '모집 확률', text: '정예와 군관이 뽑힐 확률', max: 5, cost: 100, more: 100, rare: [0.05, 0.03] },
  ],
  worn: [0.05, 1.5, 2, 1.2],  // 시험값: 받는 피해 배율. 들어올 때, 한 바퀴 돌았을 때, 그 뒤 한 바퀴마다 더해지는 값, 휘는 정도
  slow: 0.75,        // 느려졌을 때 빠르기 배율
  gap: 80,           // 요괴 사이 간격
  stunRest: 5,       // 멈춘 뒤 다시 안 멈추는 초
  pushRest: 3,       // 밀린 뒤 다시 안 밀리는 초
  moreFoes: 0.004,       // 시험값: 라운드마다 늘어나는 수의 비율
  // 시험값: 등급 확률. 장수와 신장은 뽑히지 않고 조합표로만 만든다.
  grades: [
    { name: '졸병', rate: 0.65, power: 1, color: '#d8cfbd' },
    { name: '정예', rate: 0.25, power: 2.2, color: '#7fb8f0' },
    { name: '군관', rate: 0.10, power: 5, color: '#ffd45e' },
    { name: '장수', color: '#ff8a5a' },
    { name: '신장', color: '#5fe0c8' },
  ],
  units: {
    arc: { dmg: 11, every: 0.6, range: 523, name: '궁수', text: '빠르게 멀리 쏩니다.' },
    spr: { dmg: 14, every: 0.85, range: 371, hits: 2, name: '창병', text: '가까운 적 여럿을 한 번에 찌릅니다.' },
    can: { dmg: 20, every: 1.7, range: 512, splash: 95, name: '화포병', text: '느리지만 터지며 여럿을 맞힙니다.' },
    hun: { dmg: 42, every: 1.6, range: 567, boss: 1.5, name: '착호갑사', text: '한 놈에게 큰 피해를 줍니다.' },
    mon: { dmg: 11, every: 0.9, range: 371, push: 60, name: '승병', text: '적을 밀쳐 냅니다.' },
    sha: { dmg: 11, every: 1, range: 512, slow: 1.5, name: '무당', text: '적을 느리게 합니다.' },
  },
  // def 방어력, spd 1초에 가는 거리
  foes: {
    dok: { name: '도깨비', hp: 120, spd: 218, def: 0, coin: 12.5 },
    bul: { name: '도깨비불', hp: 80, spd: 316, def: 0, coin: 12.5 },
    mul: { name: '물귀신', hp: 156, spd: 190, def: 10, coin: 12.5 },
    won: { name: '원귀', hp: 132, spd: 239, def: 20, coin: 12.5 },
    duo: { name: '두억시니', hp: 380, spd: 147, def: 60, coin: 30 },
    san: { name: '산군', hp: 2860, spd: 130, def: 40, coin: 300, boss: 1 },
    gang: { name: '강철이', hp: 3740, spd: 113, def: 70, coin: 300, boss: 1 },
    jang: { name: '장산범', hp: 3000, spd: 150, def: 30, coin: 0, boss: 1 },
    gumi: { name: '구미호', hp: 2700, spd: 175, def: 40, coin: 0, boss: 1 },
    imu: { name: '이무기', hp: 3600, spd: 125, def: 60, coin: 0, boss: 1 },
  },
  // 시험값: 직접 부르는 두목. from 라운드부터, 잡고 나서 rest 라운드 뒤 다음 단계. 체력은 단계로만 정해져 늦게 부를수록 쉽다. to 라운드 뒤로는 못 부른다
  // hp는 셋의 체력 배율. coin은 엽전 보상, pick은 고르는 횟수. 고를 때 엽전은 coin, 무료 강화는 free번
  call: { from: 6, to: 35, rest: 3, hp: 0.8, first: 6, step: 4, coin: 400, free: 3, list: [{ k: 'jang', hp: 0.6, coin: 250 }, { k: 'gumi', hp: 1, pick: 1 }, { k: 'imu', hp: 1.8, pick: 2 }] },
  // 열 라운드가 한 묶음, 네 묶음이 모두 다르다. [요괴, 수, 특징]. 열 번째마다 우두머리가 온다.
  waves: [
    [[['dok', 14]], [['dok', 18]], [['bul', 19]], [['dok', 11], ['mul', 8]], [['mul', 19]], [['won', 19]], [['bul', 13], ['won', 10]], [['duo', 7], ['dok', 6]], [['mul', 11], ['won', 11]], [['BOSS', 1], ['dok', 10]]],
    [[['dok', 18, 'fast']], [['mul', 19]], [['bul', 24, 'swarm']], [['dok', 9], ['won', 10]], [['duo', 8], ['dok', 6]], [['mul', 19, 'hard']], [['won', 20]], [['bul', 12, 'fast'], ['duo', 4]], [['won', 10], ['mul', 12]], [['BOSS', 1], ['won', 10]]],
    [[['won', 20, 'fast']], [['duo', 11]], [['dok', 27, 'swarm']], [['mul', 20, 'heal']], [['bul', 20, 'firm']], [['won', 12, 'hard'], ['dok', 8]], [['duo', 8, 'fast'], ['bul', 8]], [['mul', 21]], [['won', 21, 'firm']], [['BOSS', 1], ['mul', 10]]],
    [[['duo', 11, 'hard']], [['bul', 28, 'swarm']], [['won', 20, 'heal']], [['dok', 20, 'fast']], [['mul', 12, 'firm'], ['duo', 5]], [['won', 26, 'swarm']], [['duo', 11, 'heal']], [['bul', 21, 'fast']], [['mul', 11, 'hard'], ['won', 11, 'firm']], [['BOSS', 1], ['duo', 5]]],
  ],
  // 시험값: 무리의 특징. spd 빠르기, hp 체력, coin 엽전 배율, def 더해지는 방어력, heal 1초에 아무는 비율, firm이면 안 멈추고 안 느려지고 안 밀린다
  traits: {
    fast: { name: '발 빠른 무리', spd: 1.3, hp: 0.8, color: '#ffd52e' }, hard: { name: '단단한 무리', def: 70, hp: 0.9, color: '#9fb4d8' }, swarm: { name: '떼거리', hp: 0.7, coin: 0.75, color: '#ff8a5a' },
    heal: { name: '상처가 아무는 무리', heal: 0.02, hp: 0.9, color: '#6fe08a' }, firm: { name: '겁 없는 무리', firm: 1, hp: 0.92, color: '#d08bff' },
  },
  // 시험값: 난이도. 쉬움과 보통은 처음부터, 어려움은 보통을, 지옥은 어려움을 이기면 열린다. hp는 요괴 체력 배율, map은 풍경
  // last는 마지막 우두머리의 체력에만 곱한다
  modes: [{ name: '쉬움', hp: 1.1, last: 0.58, map: 'ground' }, { name: '보통', hp: 1.4, map: 'ground_dusk' }, { name: '어려움', hp: 1.72, map: 'ground_snow' }, { name: '지옥', hp: 1.98, map: 'ground_blood' }],
  // 같은 장수를 또 만들면 새로 서지 않고 한 단계 오른다. power는 한 단계마다 더해지는 공격력, aura는 곁의 병사를 돕는 힘. 신장은 재료 장수가 쌓은 단계를 이어받는다
  star: { max: 5, power: 0.6, aura: 0.2, god: 0.15 },
  bosses: ['san', 'gang', 'san', 'gang'],
  heroPower: [0, 0, 0, 9, 26], // 시험값: 장수, 신장 평타 배율
  godMax: 2,                    // 한 판에 세울 수 있는 신장. 같은 신장은 하나만
  cool: 16,                     // 시험값: 신장 기술이 다시 차는 초
  godRaw: 20,                   // 신장 기술의 바탕 피해. 여기에 heroPower와 아래 skills 배율을 곱한다
  skills: { yss: 3.8, ggt: 3.1, ejm: 5.9, gwn: 2.6, kys: 14.5, ymc: 38 }, // 시험값: 신장 기술 배율
  aura: [0, 0, 0, 1, 1.5],    // 시험값: 장수, 신장 둘레 여덟 칸의 병사가 더 세지는 비율. aid 병과는 두 배
  reach: [1, 1, 1.05, 1.2, 1.35],  // 시험값: 등급별 사거리 배율
  charge: 9,                    // 시험값: 평타 이만큼이면 스킬이 나간다
  // 재료는 [이름, 등급]. 등급 0 졸병, 1 정예, 2 군관, 3 장수, 4 신장. look은 평타가 닮은 병과, aid는 곁에 두면 두 배로 세지는 병과.
  // 장수는 저마다 신장 둘에 쓰인다. 신장은 한 판에 둘뿐이라 누구로 갈지 골라야 한다.
  heroes: {
    lsg: { name: '이성계', grade: 3, look: 'arc', aid: 'arc', need: [['arc', 2], ['spr', 2], ['can', 1]], skill: '일시오중', text: '화살 하나가 길 한 줄을 꿰뚫습니다.', story: '1380년 황산에서 왜구를 크게 무찔렀습니다. 활을 잘 쏘기로 이름났고, 1392년 조선을 세웠습니다.' },
    cms: { name: '최무선', grade: 3, look: 'can', aid: 'can', need: [['can', 2], ['hun', 2], ['mon', 1]], skill: '화통 일제사격', text: '포탄 다섯 발이 연달아 터집니다.', story: '화약 만드는 법을 알아내 화포를 만들었습니다. 1380년 진포에서 왜선 500척을 불태웠다고 전합니다.' },
    ggc: { name: '강감찬', grade: 3, look: 'hun', aid: 'hun', need: [['arc', 2], ['hun', 2], ['sha', 1]], skill: '범 쫓는 부적', text: '보스와 약해진 적에게 큰 피해를 줍니다.', story: '1019년 귀주에서 거란군을 크게 이겼습니다. 그때 일흔이 넘은 나이였습니다. 부적으로 호랑이를 쫓았다는 이야기도 남아 있습니다.' },
    gju: { name: '곽재우', grade: 3, look: 'spr', aid: 'spr', need: [['spr', 2], ['mon', 2], ['hun', 1]], skill: '홍의 돌격', text: '길을 달리며 적의 방어력을 깎습니다.', story: '임진왜란이 터지자 의령에서 의병을 일으켰습니다. 붉은 옷을 입고 싸워 홍의장군이라 불렸습니다.' },
    smd: { name: '사명대사', grade: 3, look: 'mon', aid: 'mon', need: [['mon', 2], ['sha', 2], ['arc', 1]], skill: '범종', text: '길 위의 적을 모두 멈춥니다.', story: '임진왜란 때 승병을 이끌고 싸웠습니다. 전쟁 뒤 일본에 건너가 끌려간 백성들을 데리고 돌아왔습니다.' },
    juc: { name: '전우치', grade: 3, look: 'sha', aid: 'sha', need: [['can', 2], ['sha', 2], ['spr', 1]], skill: '흰나비 환술', text: '적이 느려지고 더 아프게 맞습니다.', story: '도술을 부렸다고 전하는 조선의 기인입니다. 입에 문 밥알을 뿜자 흰나비가 되어 날아갔다고 합니다.' },
    yss: { name: '이순신', grade: 4, look: 'spr', aid: 'can', need: [['cms', 3], ['gju', 3], ['can', 2]], skill: '학익진', text: '거북선이 왼쪽과 오른쪽 길을 함께 쏩니다. 맞은 적은 방어력이 깎입니다.', story: '한산도에서 학익진으로 이겼고, 명량에서는 열세 척으로 백 척이 넘는 왜선을 막았습니다. 1598년 노량에서 전사했습니다.' },
    ggt: { name: '광개토대왕', grade: 4, look: 'hun', aid: 'spr', need: [['lsg', 3], ['ggc', 3], ['spr', 2]], skill: '정복', text: '철기병이 길 전체를 짓밟습니다.', story: '열여덟에 왕이 되어 고구려 땅을 크게 넓혔습니다. 아들 장수왕이 세운 비석이 지금도 서 있습니다.' },
    ejm: { name: '을지문덕', grade: 4, look: 'mon', aid: 'sha', need: [['smd', 3], ['juc', 3], ['sha', 2]], skill: '살수', text: '큰물이 모두를 멈추고 뒤로 밀어냅니다. 한동안 더 아프게 맞습니다.', story: '612년 살수에서 수나라 군대를 무찔렀습니다. 삼십만 명 가운데 이천칠백 명만 살아 돌아갔다고 합니다.' },
    gwn: { name: '권율', grade: 4, look: 'can', aid: 'mon', need: [['cms', 3], ['smd', 3], ['mon', 2]], skill: '화차 일제사격', text: '신기전 열두 발이 몰린 곳마다 떨어져 터집니다.', story: '1593년 행주산성에서 적은 군사로 왜군을 막아 냈습니다. 이 싸움에 화차와 신기전이 쓰였다고 합니다.' },
    kys: { name: '김유신', grade: 4, look: 'hun', aid: 'hun', need: [['lsg', 3], ['gju', 3], ['hun', 2]], skill: '삼한일통', text: '기병이 가장 붐비는 길 한 줄을 쓸고 멈춰 세웁니다.', story: '열다섯에 화랑이 되었습니다. 태종 무열왕, 문무왕을 도와 삼국 통일에 앞장섰습니다.' },
    ymc: { name: '양만춘', grade: 4, look: 'arc', aid: 'arc', need: [['ggc', 3], ['juc', 3], ['arc', 2]], skill: '안시성의 화살', text: '가장 튼튼한 적 셋을 꿰뚫습니다. 우두머리에게 두 배입니다.', story: '645년 당 태종의 대군에 맞서 안시성을 지켜 낸 성주입니다. 양만춘이라는 이름은 훨씬 뒤의 책에 나옵니다.' },
  },
  // 미션. 판마다 한 번씩. kinds [등급, 종류 수], kills 처치 수, edge [쌓인 수, 줄인 수], hunt 두목 종류, heroes 서로 다른 장수 수, set 함께 세울 사람(배열이면 그중 하나)
  // 보상: coin 엽전, free 무료 강화, pick 군관 고르기. hint가 있으면 숨은 미션이고 찾기 전에는 이것만 보인다
  missions: [
    { id: 'all0', name: '골고루', text: '졸병 여섯 종류를 함께 세우기', kinds: [0, 6], coin: 200 },
    { id: 'all1', name: '정예 여섯', text: '정예 여섯 종류를 함께 세우기', kinds: [1, 6], coin: 400 },
    { id: 'all2', name: '군관 잔치', text: '군관 여섯 종류를 함께 세우기', kinds: [2, 6], coin: 500, free: 4 },
    { id: 'kill1', name: '요괴 사냥꾼', text: '요괴 200마리 물리치기', kills: 200, coin: 200 },
    { id: 'kill2', name: '요괴의 원수', text: '요괴 500마리 물리치기', kills: 500, coin: 400 },
    { id: 'edge', name: '벼랑 끝', text: '요괴가 50마리 넘게 쌓였다가 25마리 아래로 줄이기', edge: [50, 25], coin: 600 },
    { id: 'hunt', name: '두목 셋', text: '장산범, 구미호, 이무기를 모두 잡기', hunt: 3, coin: 500 },
    { id: 'five', name: '한자리에', text: '서로 다른 장수 다섯을 함께 세우기', heroes: 5, coin: 300, free: 2 },
    { id: 'imjin', name: '임진왜란', text: '곽재우, 사명대사와 함께 이순신이나 권율을 세우기', hint: '1592년, 바다와 산에서 함께 일어난 사람들', set: ['gju', 'smd', ['yss', 'gwn']], pick: 1, coin: 300 },
    { id: 'y1380', name: '1380년', text: '최무선과 이성계를 함께 세우기', hint: '같은 해 진포와 황산에서 왜구를 물리친 두 사람', set: ['cms', 'lsg'], coin: 300 },
    { id: 'goguryeo', name: '고구려의 벽', text: '광개토대왕, 을지문덕, 양만춘 가운데 둘을 함께 세우기', hint: '북쪽 나라의 이름난 두 장군', set2: ['ggt', 'ejm', 'ymc'], pick: 1, coin: 300 },
    { id: 'hwarang', name: '화랑도', text: '김유신 곁에 졸병 다섯을 거느리기', hint: '신라의 젊은 장군은 낭도를 거느렸다', lead: ['kys', 0, 5], pick: 1, coin: 300 },
  ],
};
if (typeof module !== 'undefined') module.exports = DATA;
