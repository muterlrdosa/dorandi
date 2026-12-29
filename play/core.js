// 도성 지키기 - 규칙. 화면과 무관하다. 상태 S는 JSON으로 저장할 수 있는 값만 담는다.
// 칸 하나는 null 또는 { u: 이름, g: 등급 }이다.
const Core = ((D, R) => {
  const N = D.cols * D.rows, KINDS = Object.keys(D.units);
  // 길가부터 채운다. 네 변을 번갈아 채워서 한곳에만 몰리지 않게 하고, 가운데는 맨 나중이다.
  const ORDER = [...Array(N).keys()].sort((a, b) => ring(a) - ring(b) || turn(a) - turn(b));
  function ring(i) { return Math.min(i % D.cols, D.cols - 1 - i % D.cols, i / D.cols | 0, D.rows - 1 - (i / D.cols | 0)); }
  function turn(i) { const x = i % D.cols - 2, y = (i / D.cols | 0) - 2; return ((Math.atan2(y, x) + Math.PI * 1.75) % (Math.PI * 2) / (Math.PI * 2) * 16 | 0) * 5 % 16; }
  // 둘레 여덟 칸
  const NEAR = [...Array(N).keys()].map(i => [...Array(N).keys()].filter(j => j !== i && Math.abs(i % D.cols - j % D.cols) < 2 && Math.abs((i / D.cols | 0) - (j / D.cols | 0)) < 2));
  const create = (seed, d = 1) => ({ v: 12, rs: seed | 0, coin: D.coin0, cells: Array(N).fill(null), drawn: [0, 0, 0], auto: true, av: 1, phase: 'play', round: 0, rt: 6, foes: [], queue: [], later: [], nid: 1, kills: 0, am: 0, gift: 0, back: 0, fast: 0, up: [0, 0, 0], free: 0, lv: 1, next: D.call.from, pick: null, more: 0, hunt: {}, done: {}, was: 0, mt: 0, godAuto: false, goal: [], yn: 0, yf: 0, d, ev: [] });
  function rnd(S) {
    S.rs = (S.rs + 0x6D2B79F5) | 0; let t = Math.imul(S.rs ^ (S.rs >>> 15), 1 | S.rs);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const anyone = S => KINDS[Math.floor(rnd(S) * KINDS.length)];
  const info = c => D.units[c.u] || D.heroes[c.u];
  // 뽑기 확률. 모집 확률을 올리면 졸병이 줄고 정예와 군관이 는다
  const odds = S => { const [a, b] = D.ups[2].rare, n = S.up[2]; return [D.grades[0].rate - (a + b) * n, D.grades[1].rate + a * n, D.grades[2].rate + b * n]; };
  const upCost = (S, i) => S.up[i] >= D.ups[i].max ? 0 : D.ups[i].cost + D.ups[i].more * S.up[i];
  function upgrade(S, i) { const c = upCost(S, i); if (!c) return { err: 'max' }; if (S.free) S.free--; else if (S.coin < c) return { err: 'coin' }; else S.coin -= c; return { n: ++S.up[i] }; }
  const star = c => c.g < 3 ? 1 : 1 + ((c.l || 1) - 1) * (c.g === 4 ? D.star.god : D.star.power);
  const boost = (S, g) => 1 + (g > 2 ? D.ups[1].by * S.up[1] : D.ups[0].by * S.up[0]);
  const cost = S => D.cost + D.costUp * (S.drawn[0] + S.drawn[1] + S.drawn[2]); // 뽑을수록 비싸진다
  function draw(S) {
    const pay = cost(S); if (S.coin < pay) return { err: 'coin' };
    const cell = ORDER.find(i => !S.cells[i]); if (cell === undefined) return { err: 'full' };
    const p = odds(S); let r = rnd(S), g = 0; while (g < 2 && r >= p[g]) r -= p[g++];
    S.coin -= pay; S.drawn[g]++; S.cells[cell] = { u: anyone(S), g, cd: 0.3, m: 0 };
    return { cell, ...S.cells[cell] };
  }
  const same = (a, b) => a && b && a.u === b.u && a.g === b.g && a.g <= 2;
  function move(S, a, b) { if (a === b || !S.cells[a]) return {}; [S.cells[a], S.cells[b]] = [S.cells[b], S.cells[a]]; return { cell: b }; }
  // 윷 던지기. 등급은 윷이 정하고 누가 나올지는 운이다
  const yutCost = S => S.yf > 0 ? 0 : D.yut.cost + D.yut.up * S.yn;
  function yut(S) {
    const cell = ORDER.find(i => !S.cells[i]), pay = yutCost(S); if (cell === undefined) return { err: 'full' }; if (S.coin < pay) return { err: 'coin' };
    if (S.yf > 0) S.yf--; else { S.coin -= pay; S.yn++; } const sticks = [0, 0, 0, 0].map(() => rnd(S) < D.yut.flat ? 1 : 0), n = sticks.reduce((a, b) => a + b), g = D.yut.to[n], again = n === 0 || n === 4; if (again) S.yf++;
    const all = Object.keys(D.heroes).filter(h => D.heroes[h].grade === 3), l = all.filter(h => room(S, h)), u = g < 3 ? anyone(S) : (l.length ? l : all)[Math.floor(rnd(S) * (l.length || all.length))], old = g === 3 ? own(S, u) : -1;
    if (old >= 0) return { sticks, n, again, ...rise(S, old) }; S.cells[cell] = { u, g, cd: 1, m: 0 }; return { sticks, n, again, cell, ...S.cells[cell] };
  }
  function sell(S, i) { const c = S.cells[i], n = c && D.sell[c.g] * (c.g === 3 ? lv(c) : 1); if (!n) return { err: 'none' }; S.cells[i] = null; S.coin += n; return { coin: n }; }
  // 칸이 꽉 찼을 때 자리를 내줄 가장 약한 병사. 목표 재료와 군관은 남긴다
  function weakest(S) { const no = S.goal.length ? kept(S) : new Set(); let b = -1, v = 1e9; S.cells.forEach((c, i) => { if (!c || c.g > 1 || no.has(i)) return; const p = D.grades[c.g].power * (1 + aid(S, i)); if (p < v) { v = p; b = i; } }); return b; }
  // 약한 병사를 팔고 그 자리에 뽑는다. net은 실제로 드는 엽전
  function net(S) { if (S.cells.some(c => !c)) return cost(S); const i = weakest(S); return i < 0 ? -1 : cost(S) - D.sell[S.cells[i].g]; }
  function trade(S) { if (S.cells.some(c => !c)) return draw(S); const n = net(S); if (n < 0) return { err: 'full' }; if (S.coin < n) return { err: 'coin' }; sell(S, weakest(S)); return draw(S); }
  const king = S => S.foes.find(f => D.foes[f.k].boss && !f.call); // 라운드를 따라온 우두머리
  const partner = (S, i) => S.cells.findIndex((c, j) => j !== i && same(c, S.cells[i]));
  // 졸병과 정예는 윗등급 무작위. 군관 둘은 다른 군관 하나로 바뀐다(장수는 조합표로만 나오므로).
  function merge(S, from, to) {
    const a = S.cells[from], b = S.cells[to]; if (from === to || !same(a, b)) return { err: 'pair' };
    let u = anyone(S); if (a.g === 2) while (u === a.u) u = anyone(S);
    const g = Math.min(2, a.g + 1), l = lack(S, [from, to]).filter(n => n[1] === g && (a.g < 2 || n[0] !== a.u)); if (l.length && (a.g === 2 || rnd(S) < D.luck)) u = l[Math.floor(rnd(S) * l.length)][0];
    S.cells[from] = null; S.cells[to] = { u, g: Math.min(2, a.g + 1), cd: 0.3, m: 0 }; return { cell: to, ...S.cells[to] };
  }
  // 목표로 정한 장수의 재료. 신장이 목표면 아직 없는 재료 장수의 재료까지 펼친다
  const parts = S => S.goal.filter(h => room(S, h)).flatMap(h => D.heroes[h].need).flatMap(n => n[1] === 3 && !has(S, n[0]) ? D.heroes[n[0]].need : [n]);
  // 이미 가진 재료의 칸. 자동 합치기와 합치기 단추는 건드리지 않는다
  function kept(S, skip = []) { const at = new Set(); for (const [u, g] of parts(S)) { const i = S.cells.findIndex((c, j) => c && c.u === u && c.g === g && !at.has(j) && !skip.includes(j)); if (i >= 0) at.add(i); } return at; }
  const lack = (S, skip = []) => { const at = new Set(); return parts(S).filter(([u, g]) => { const i = S.cells.findIndex((c, j) => c && c.u === u && c.g === g && !at.has(j) && !skip.includes(j)); if (i >= 0) at.add(i); return i < 0; }); };
  function pair(S) { // 합치기 단추가 고를 짝: 낮은 등급부터
    const no = S.goal.length ? kept(S) : new Set(), ok = i => S.cells[i] && !no.has(i);
    for (let g = 0; g <= 2; g++) for (let i = 0; i < N; i++) if (ok(i) && S.cells[i].g === g) { const j = S.cells.findIndex((c, j) => j !== i && ok(j) && same(c, S.cells[i])); if (j >= 0) return [j, i]; } return null;
  }
  const mergeNext = S => { const p = pair(S); return p ? merge(S, p[0], p[1]) : { err: 'pair' }; };
  // 목표의 재료로 묶이지 않은 사람부터 쓴다
  const spare = (S, u, g) => { const l = S.cells.map((c, i) => c && c.u === u && c.g === g ? i : -1).filter(i => i >= 0); if (l.length < 2 || !S.goal.length) return l[0] ?? -1; const no = kept(S); return l.find(i => !no.has(i)) ?? l[0]; };
  // 이 장수를 만들면 다른 목표의 재료를 쓰게 되는지. 쓰면 그 칸들
  const robs = (S, h) => { if (S.goal.includes(h) || S.goal.some(q => D.heroes[q].need.some(n => n[0] === h))) return []; const no = kept(S); return find(S, D.heroes[h].need).filter(i => no.has(i)); };
  const find = (S, need) => need.map(([u, g]) => g === 3 ? own(S, u) : spare(S, u, g)); // 재료마다 칸 번호, 없으면 -1
  const gods = S => S.cells.filter(c => c && c.g === 4).length, has = (S, u) => S.cells.some(c => c && c.u === u);
  const lv = c => c.l || 1, own = (S, u) => S.cells.reduce((a, c, i) => c && c.u === u && (a < 0 || lv(c) > lv(S.cells[a])) ? i : a, -1); // 장수의 단계, 가진 칸 번호
  const room = (S, h) => D.heroes[h].grade < 4 ? !has(S, h) || lv(S.cells[own(S, h)]) < D.star.max : gods(S) < D.godMax && !has(S, h); // 신장은 둘까지, 같은 신장은 하나만
  const ready = S => Object.keys(D.heroes).filter(h => room(S, h) && find(S, D.heroes[h].need).every(i => i >= 0));
  const rise = (S, i) => { const c = S.cells[i]; c.l = Math.min(D.star.max, lv(c) + 1); return { cell: i, ...c, up: 1 }; };
  function craft(S, h) {
    if (!room(S, h)) return { err: D.heroes[h].grade < 4 ? 'max' : 'gods' }; const at = find(S, D.heroes[h].need); if (at.includes(-1)) return { err: 'need' }; const was = S.goal.indexOf(h); if (was >= 0) S.goal.splice(was, 1);
    const plus = at.reduce((a, i) => a + lv(S.cells[i]) - 1, 0), old = D.heroes[h].grade === 3 ? own(S, h) : -1; for (const i of at) S.cells[i] = null; if (old >= 0) return rise(S, old);
    S.cells[at[0]] = { u: h, g: D.heroes[h].grade, cd: 0.3, m: D.heroes[h].grade === 4 ? D.cool : 0, l: 1 + plus }; // 신장은 나오자마자 기술을 쓸 수 있다
    return { cell: at[0], ...S.cells[at[0]] };
  }
  // 자동 합치기는 졸병과 정예만 합친다. 군관은 조합 재료라 건드리지 않는다.
  function autoPair(S) { const p = pair(S); return p && S.cells[p[0]].g < 2 ? p : null; }

  // ---------- 길 ----------
  const P = R.path, IN = P[1][0] - P[0][0], TURN = 120, EDGE = [];
  for (let i = 1; i <= 4; i++) { const a = P[i], b = P[i % 4 + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); EDGE.push({ a, x: (b[0] - a[0]) / d, y: (b[1] - a[1]) / d, d, at: EDGE.length ? EDGE[EDGE.length - 1].at + EDGE[EDGE.length - 1].d : IN }); }
  const LOOP = EDGE.reduce((t, e) => t + e.d, 0);
  // s는 들머리부터 간 거리. 돌려주는 값은 [x, y, 변 번호]이고 변은 0 위, 1 오른쪽, 2 아래, 3 왼쪽이다.
  function pos(f) {
    if (f.s < IN) return [P[0][0] + f.s, P[0][1] + f.off, 0, 1, 0];
    const t = (f.s - IN) % LOOP + IN; let i = 3; while (EDGE[i].at > t) i--; const e = EDGE[i], q = t - e.at;
    // 모퉁이는 꺾지 않고 둥글게 돈다. 처음 들어올 때는 곧장 지나간다
    const into = q < TURN && f.s - IN > TURN, out = e.d - q < TURN;
    if (into || out) {
      const a = EDGE[into ? (i + 3) % 4 : i], b = EDGE[into ? i : (i + 1) % 4], u = (into ? q + TURN : TURN - (e.d - q)) / (2 * TURN), v = 1 - u, o = f.off, [kx, ky] = b.a;
      const at = (sx, sy, cx, cy, ex, ey) => [v * v * sx + 2 * u * v * cx + u * u * ex, v * v * sy + 2 * u * v * cy + u * u * ey], hx = v * a.x + u * b.x, hy = v * a.y + u * b.y, m = Math.hypot(hx, hy);
      return [...at(kx - a.x * TURN - a.y * o, ky - a.y * TURN + a.x * o, kx - (a.y + b.y) * o, ky + (a.x + b.x) * o, kx + b.x * TURN - b.y * o, ky + b.y * TURN + b.x * o), i, hx / m, hy / m];
    }
    return [e.a[0] + e.x * q - e.y * f.off, e.a[1] + e.y * q + e.x * f.off, i, e.x, e.y];
  }
  const center = i => [R.yard[0] + (i % D.cols + .5) * R.yard[2] / D.cols, R.yard[1] + ((i / D.cols | 0) + .5) * R.yard[3] / D.rows];

  // ---------- 전투 ----------
  const pile = S => S.foes.reduce((n, f) => n + (D.foes[f.k].boss ? D.bossWeight : 1), 0);
  const wave = r => D.waves[Math.min(3, (r - 1) / 10 | 0)][(r - 1) % 10], trait = r => r > D.rounds ? null : (wave(r).find(w => w[2]) || [])[2] || null; // 그 라운드의 무리 특징
  const tough = S => D.modes[S.d || 0].hp;
  function nextRound(S) {
    if (S.round) S.coin += D.roundCoin + (S.round <= D.earlyCoin[0] ? D.earlyCoin[1] : 0);
    S.round++; S.rt = S.round === D.rounds ? D.lastTime : D.early[S.round - 1] || D.roundTime; const span = Math.min(D.spawnTime, S.rt - 3), set = wave(S.round).map(([k, n, f]) => [k, k === 'BOSS' ? n : Math.round(n * (1 + D.moreFoes * ((S.round - 1) % 10))), f]); let t = 0;
    for (const [k, n, f] of set) for (let i = 0; i < n; i++) { const boss = k === 'BOSS'; S.queue.push({ t: boss ? 0.2 : t += span / set.reduce((a, x) => a + x[1], 0), k: boss ? D.bosses[S.round / 10 - 1] : k, f }); }
    S.ev.push({ e: 'round', n: S.round, f: trait(S.round), boss: set[0][0] === 'BOSS' ? D.bosses[S.round / 10 - 1] : null });
  }
  function spawn(S, k, f) { const d = D.foes[k], hp = d.hp * tough(S) * (f ? D.traits[f].hp : 1) * D.hpAt[S.round - 1] * (d.boss ? D.bossHp[S.round / 10 - 1] * (S.round === D.rounds ? D.modes[S.d || 0].last || 1 : 1) : 1); S.foes.push({ id: S.nid++, k, f, s: 0, s0: 0, off: d.boss ? 30 : (rnd(S) - .5) * 44, hp, max: hp, stun: 0, calm: 0, held: 0, slow: 0, soft: 0, curse: 0 }); }
  const three = S => { const l = KINDS.slice(); return [0, 0, 0].map(() => l.splice(Math.floor(rnd(S) * l.length), 1)[0]); };
  function prize(S, n, k = null) { if (S.pick) S.more += n; else { S.pick = three(S); S.more += n - 1; } S.ev.push({ e: 'prize', k }); }
  const taken = S => { S.pick = null; if (S.more > 0) { S.more--; S.pick = three(S); } }; // 남은 보상이 있으면 이어서 고른다
  // 직접 부르는 두목. 부를 수 있으면 0, 아니면 남은 라운드. 싸우는 중이거나 보상을 고르기 전이면 -1
  const callIn = S => S.foes.some(f => f.call) || S.pick ? -1 : Math.max(0, S.next - S.round);
  // 셋 가운데 골라 부른다. 잡을 때마다 단계가 올라 셋 다 튼튼해진다
  function callInfo(S, n) { const c = D.call, o = c.list[n], k = o.k, at = c.first + (S.lv - 1) * c.step, top = D.hpAt.length; return { k, lv: S.lv, coin: o.coin || 0, pick: o.pick || 0, hp: Math.round(D.foes[k].hp * tough(S) * c.hp * o.hp * D.hpAt[Math.min(top, at) - 1] * (1 + Math.max(0, at - top) * .03)) }; }
  function call(S, n) {
    if (!D.call.list[n] || S.phase !== 'play' || S.round > D.call.to || callIn(S)) return { err: 'wait' };
    if (pile(S) + D.bossWeight >= D.limit) return { err: 'many' }; // 부르자마자 지는 일은 막는다
    const { k, hp, lv } = callInfo(S, n); S.foes.push({ id: S.nid++, k, s: 0, s0: 0, off: 30, hp, max: hp, stun: 0, calm: 0, held: 0, slow: 0, soft: 0, curse: 0, call: lv, n, p: [P[0][0], P[0][1] + 30, 0, 1, 0] }); return { k, lv };
  }
  // 보상 고르기: 0~2 군관, 3 엽전, 4 무료 강화 몇 번
  function claim(S, i) {
    if (!S.pick) return { err: 'none' }; if (i === 3) { S.coin += D.call.coin; taken(S); return { coin: D.call.coin }; } if (i === 4) { S.free += D.call.free; taken(S); return { free: D.call.free }; }
    const cell = ORDER.find(n => !S.cells[n]); if (cell === undefined) return { err: 'full' }; S.cells[cell] = { u: S.pick[i], g: 2, cd: .3, m: 0 }; taken(S); return { cell, ...S.cells[cell] };
  }
  // 들어올 때는 단단하고 성을 돌수록 약해진다. 그래서 입구에서 다 잡히지 않고 길을 돈다.
  const worn = f => { const t = Math.max(0, f.s - IN) / LOOP; return D.foes[f.k].boss ? .5 + t : D.worn[0] + (D.worn[1] - D.worn[0]) * Math.min(1, t) ** D.worn[3] + Math.max(0, t - 1) * D.worn[2]; };
  function hurt(S, f, dmg, boss = 1) {
    if (f.hp <= 0) return 0; const d = D.foes[f.k], q = D.traits[f.f], def = (d.def + (q?.def || 0)) * (f.soft > 0 ? .3 : 1);
    const n = dmg * worn(f) * 100 / (100 + def) * (f.curse > 0 ? 1.4 : 1) * (d.boss ? boss : 1); f.hp -= n;
    if (f.hp <= 0 && f.call) { const o = D.call.list[f.n]; S.lv++; S.next = S.round + D.call.rest; S.hunt[f.k] = 1; if (o.coin) { S.coin += o.coin; S.ev.push({ e: 'purse', k: f.k, coin: o.coin }); } if (o.pick) prize(S, o.pick, f.k); }
    if (f.hp <= 0) { S.kills++; S.coin += d.coin * (q?.coin || 1) * (d.boss ? 1 : 1 + D.coinUp * Math.max(0, S.round - 1)); S.ev.push({ e: 'die', k: f.k, at: f.p, f }); }
    return n;
  }
  const mark = (f, n) => [f.p[0], f.p[1], f.id, n]; // 화면이 그릴 맞은 자리와 피해
  // 요괴가 가장 많은 변
  function crowd(S) { const n = [0, 0, 0, 0]; for (const f of S.foes) if (f.hp > 0) n[f.p[2]] += D.foes[f.k].boss ? 5 : 1; return n.indexOf(Math.max(...n)); }
  // 멈추기와 밀기가 이어서 걸리면 입구에 뭉친다. 한 번 걸리면 한동안 다시 걸리지 않는다.
  const stun = (f, t) => { if (D.traits[f.f]?.firm || f.calm > 0 || f.s < IN + 200) return; f.stun = t; f.calm = t + D.stunRest; };
  const back = (f, d) => { if (D.traits[f.f]?.firm || f.held > 0 || D.foes[f.k].boss || f.s < IN + LOOP * .3) return; f.s -= d; f.held = D.pushRest; };
  const alive = S => S.foes.filter(f => f.hp > 0 && f.s > IN - 40);
  function skill(S, c, i, dmg) {
    const all = alive(S), hit = (l, m, boss, fn) => { for (const f of l) { if (fn) fn(f); ev.to.push(mark(f, hurt(S, f, dmg * m, boss))); } }, ev = { e: 'skill', u: c.u, cell: i, edge: -1, to: [] };
    const side = e => all.filter(f => f.p[2] === e);
    if (c.u === 'lsg') { ev.edge = crowd(S); hit(side(ev.edge), 5, 1); }
    if (c.u === 'cms') for (let n = 0; n < 5; n++) S.later.push({ t: n * .18, dmg: dmg * 2.6 });
    if (c.u === 'ggc') { const f = all.sort((a, b) => b.hp - a.hp)[0]; hit([f], f.hp < f.max * .4 ? 36 : 18, 1.5); }
    if (c.u === 'gju') { ev.edge = crowd(S); hit(side(ev.edge), 2.5, 1, f => { f.soft = 6; }); }
    if (c.u === 'smd') hit(all, 1, 1, f => stun(f, D.foes[f.k].boss ? .6 : 1.2));
    if (c.u === 'juc') hit(all, .8, 1, f => { f.slow = 4; f.curse = 4; });
    const m = D.skills[c.u];
    if (c.u === 'yss') { ev.edge = 4; hit([...side(1), ...side(3)], m, 1, f => { f.soft = 6; }); }
    if (c.u === 'ggt') hit(all, m, 1.5);
    if (c.u === 'ejm') hit(all, m, 1, f => { stun(f, D.foes[f.k].boss ? 1 : 2); f.curse = 6; f.slow = 5; back(f, 260); });
    if (c.u === 'gwn') for (let n = 0; n < 12; n++) S.later.push({ t: .15 + n * .09, dmg: dmg * m, u: 'gwn' });
    if (c.u === 'kys') { ev.edge = crowd(S); hit(side(ev.edge), m, 1.5, f => stun(f, D.foes[f.k].boss ? .5 : 1)); }
    if (c.u === 'ymc') hit(all.sort((a, b) => b.hp - a.hp).slice(0, 3), m, 2);
    S.ev.push(ev);
  }
  // 신장 기술은 다 차면 직접 눌러 쓴다. godAuto면 요괴가 몰렸을 때 저절로 쓴다
  function cast(S, i) {
    const c = S.cells[i]; if (S.phase !== 'play' || !c || c.g !== 4) return { err: 'none' }; if (c.m < D.cool) return { err: 'wait', t: D.cool - c.m }; if (!alive(S).length) return { err: 'calm' };
    c.m = 0; skill(S, c, i, D.godRaw * D.heroPower[4] * boost(S, 4) * star(c)); return { u: c.u };
  }
  // 장수 둘레의 병사는 세진다
  function aidAt(S, u, i) { let n = 0; for (const j of NEAR[i]) { const h = S.cells[j]; if (h && h.g > 2) n += D.aura[h.g] * (1 + ((h.l || 1) - 1) * (h.g === 4 ? 0.05 : D.star.aura)) * (D.heroes[h.u].aid === u ? 2 : 1); } return n; } // u가 i칸에 서면 받을 도움
  const aid = (S, i) => { const c = S.cells[i]; return c && c.g < 3 ? aidAt(S, c.u, i) : 0; };
  // 이 사람을 재료로 쓰는 장수들
  const usedBy = (u, g) => Object.keys(D.heroes).filter(h => D.heroes[h].need.some(n => n[0] === u && n[1] === g));
  // 목표로 삼을 신장. 둘까지, 다시 누르면 푼다
  function aim(S, h) { const i = S.goal.indexOf(h); if (i >= 0) S.goal.splice(i, 1); else { S.goal.push(h); if (S.goal.length > D.godMax) S.goal.shift(); } }
  const reach = c => { const h = D.heroes[c.u]; return D.units[h ? h.look : c.u].range * D.reach[c.g]; };
  function attack(S, c, i) {
    const h = D.heroes[c.u], k = D.units[h ? h.look : c.u], [x, y] = center(i), dmg = k.dmg * (h ? D.heroPower[c.g] : D.grades[c.g].power) * boost(S, c.g) * star(c) * (1 + aid(S, i)), r2 = reach(c) ** 2;
    const near = []; for (const f of S.foes) if (f.hp > 0 && f.s > IN - 40) { const a = f.p[0] - x, b = f.p[1] - y; if (a * a + b * b <= r2) near.push(f); }
    if (!near.length) return false;
    // 가까운 요괴부터. 착호갑사는 가장 튼튼한 놈부터 노린다.
    near.sort(k.boss ? (a, b) => b.hp - a.hp : (a, b) => Math.hypot(a.p[0] - x, a.p[1] - y) - Math.hypot(b.p[0] - x, b.p[1] - y));
    let hit = near.slice(0, k.hits || 1); const t = near[0];
    if (k.splash) hit = S.foes.filter(f => f.hp > 0 && Math.hypot(f.p[0] - t.p[0], f.p[1] - t.p[1]) <= k.splash);
    const aim = [t.p[0], t.p[1]], to = [];
    for (const f of hit) { if (k.slow) f.slow = Math.max(f.slow, k.slow); if (k.push && f.s > IN) back(f, k.push); to.push(mark(f, hurt(S, f, dmg, k.boss || 1))); }
    S.ev.push({ e: 'shot', cell: i, u: h ? h.look : c.u, g: c.g, aim: aim, one: !!k.splash, to });
    if (h && h.grade === 3 && ++c.m >= D.charge) { c.m = 0; if (alive(S).length) skill(S, c, i, dmg); }
    return true;
  }
  function step(S, dt) {
    if (S.phase !== 'play') return;
    if (S.auto) { S.am -= dt; if (S.am <= 0) { S.am = .3; const p = autoPair(S); if (p) { const r = merge(S, p[0], p[1]); S.ev.push({ e: 'merge', ...r }); } } }
    for (const q of S.queue) q.t -= dt; while (S.queue.some(q => q.t <= 0)) { const i = S.queue.findIndex(q => q.t <= 0); spawn(S, S.queue[i].k, S.queue[i].f); S.queue.splice(i, 1); }
    // 앞 요괴와 너무 붙으면 천천히 걸어 한 줄로 간격을 둔다
    const line = S.foes.filter(f => !D.foes[f.k].boss).map(f => [f.s < IN ? f.s - IN : (f.s - IN) % LOOP, f]).sort((a, b) => a[0] - b[0]);
    line.forEach(([at, f], i) => { const n = line[(i + 1) % line.length]; const g = (n[0] - at + LOOP) % LOOP; f.near = line.length < 2 || f.s < IN || g > D.gap ? 1 : g > D.gap * .6 ? .5 : .12; });
    for (const f of S.foes) {
      if (f.f && D.traits[f.f].heal) f.hp = Math.min(f.max, f.hp + f.max * D.traits[f.f].heal * dt);
      f.calm = Math.max(0, f.calm - dt); f.held = Math.max(0, f.held - dt);
      f.slow = Math.max(0, f.slow - dt); f.soft = Math.max(0, f.soft - dt); f.curse = Math.max(0, f.curse - dt);
      if (f.stun > 0) f.stun -= dt; else f.s += D.foes[f.k].spd * (D.traits[f.f]?.spd || 1) * (f.slow > 0 && !D.traits[f.f]?.firm ? D.slow : 1) * (f.near || 1) * dt; f.p = pos(f);
    }
    for (let i = 0; i < N; i++) { const c = S.cells[i]; if (!c) continue; if (c.g === 4) { c.m = Math.min(D.cool, c.m + dt); if (S.godAuto && c.m >= D.cool) { const l = alive(S); if (l.length > 5 || l.some(f => D.foes[f.k].boss)) cast(S, i); } } c.cd -= dt; if (c.cd <= 0) { const h = D.heroes[c.u]; c.cd = attack(S, c, i) ? D.units[h ? h.look : c.u].every : .1; } }
    for (const q of S.later) q.t -= dt;
    for (const q of S.later) if (q.t <= 0) { const l = alive(S); if (l.length) { const t = l[Math.floor(rnd(S) * l.length)]; const at = t.p, to = []; for (const f of l) if (Math.hypot(f.p[0] - at[0], f.p[1] - at[1]) <= 130) to.push(mark(f, hurt(S, f, q.dmg))); S.ev.push({ e: 'boom', at, to, u: q.u }); } }
    S.later = S.later.filter(q => q.t > 0); S.foes = S.foes.filter(f => f.hp > 0);
    S.mt -= dt; if (S.mt <= 0) { S.mt = .25; missions(S); }
    if (pile(S) >= D.limit) { S.phase = 'over'; S.why = 'pile'; S.ev.push({ e: 'over' }); return; }
    S.rt -= dt; const clear = !S.foes.length && !S.queue.length;
    // 마지막 라운드는 우두머리를 잡으면 이긴다. 남은 졸개와 직접 부른 두목은 상관없다. 시간 안에 못 잡으면 진다
    if (S.round === D.rounds) { if (!S.foes.some(f => D.foes[f.k].boss && !f.call) && !S.queue.some(q => D.foes[q.k].boss)) { S.phase = 'win'; S.ev.push({ e: 'win' }); } else if (S.rt <= 0) { S.phase = 'over'; S.why = 'time'; S.ev.push({ e: 'over' }); } return; }
    if (clear && S.round) S.rt = Math.min(S.rt, 1); // 다 잡으면 다음 라운드를 앞당긴다
    if (S.rt <= 0) nextRound(S);
  }

  // ---------- 미션 ----------
  // [지금, 목표]
  function progress(S, m) {
    const kinds = g => new Set(S.cells.filter(c => c && c.g === g).map(c => c.u)).size, n = l => l.filter(u => Array.isArray(u) ? u.some(v => has(S, v)) : has(S, u)).length;
    if (m.kinds) return [kinds(m.kinds[0]), m.kinds[1]]; if (m.kills) return [S.kills, m.kills]; if (m.hunt) return [Object.keys(S.hunt).length, m.hunt]; if (m.heroes) return [kinds(3), m.heroes];
    if (m.edge) return [S.was ? pile(S) < m.edge[1] ? 2 : 1 : 0, 2]; if (m.set) return [n(m.set), m.set.length]; if (m.set2) return [n(m.set2), 2];
    if (m.lead) { const i = S.cells.findIndex(c => c && c.u === m.lead[0]); return [i < 0 ? 0 : NEAR[i].filter(j => S.cells[j] && S.cells[j].g === m.lead[1]).length, m.lead[2]]; } return [0, 1];
  }
  function missions(S) {
    for (const m of D.missions) {
      if (S.done[m.id]) continue; if (m.edge && pile(S) >= m.edge[0]) S.was = 1; const [a, b] = progress(S, m); if (a < b) continue;
      S.done[m.id] = S.round || 1; S.coin += m.coin || 0; S.free += m.free || 0; S.ev.push({ e: 'mission', id: m.id }); if (m.pick) prize(S, m.pick);
    }
  }

  // 광고 보상. 엽전은 정한 라운드마다 한 번, 이어 하기는 한 판에 한 번
  const giftIn = S => Math.max(0, S.gift - S.round);
  function gift(S) { if (S.phase !== 'play' || giftIn(S)) return { err: 'wait' }; S.coin += D.ad.coin; S.gift = S.round + D.ad.every; return { coin: D.ad.coin }; }
  function revive(S) {
    if (S.phase !== 'over' || S.back) return { err: 'used' };
    S.back = 1; S.phase = 'play'; const low = S.foes.filter(f => !D.foes[f.k].boss); const gone = new Set(low.sort((a, b) => b.s - a.s).slice(0, Math.ceil(low.length * D.ad.clear)).map(f => f.id));
    for (const f of S.foes) if (gone.has(f.id)) S.ev.push({ e: 'die', k: f.k, at: f.p || P[0], f }); S.foes = S.foes.filter(f => !gone.has(f.id));
    if (S.round === D.rounds) S.rt = Math.max(S.rt, D.ad.time); return {};
  }
  // 순위 기록. 라운드가 먼저, 같으면 지켜 낸 판, 이어 하기를 안 쓴 판, 끝 라운드를 빨리 끝낸 시간이나 물리친 수로 가른다
  function record(S) {
    const w = S.phase === 'win' ? 1 : 0, t = w ? Math.min(9999, Math.max(0, Math.round(S.rt * 10))) : 0;
    const h = Object.keys(D.heroes).filter(h => S.cells.some(c => c && c.u === h)).reverse().slice(0, 3).join('.');
    return { d: S.d || 0, s: (S.d || 0) * 100000000 + S.round * 1000000 + w * 500000 + (S.back ? 0 : 250000) + (w ? t : Math.min(99999, S.kills)), r: S.round, w, t, k: S.kills, b: S.back ? 1 : 0, h };
  }
  function restore(text) { try { const o = JSON.parse(text); if (o && o.v === 12 && o.phase === 'play' && o.cells.length === N && o.cells.every(c => !c || info(c))) { o.yn ??= 0; o.yf ??= 0; o.d ??= 1; if (!o.av) { o.av = 1; o.auto = true; } return o; } } catch {} return null; }
  return { N, create, trait, lv, own, draw, trade, net, king, move, sell, yut, yutCost, merge, mergeNext, pair, partner, find, ready, craft, info, restore, step, pile, pos, center, reach, gift, giftIn, revive, record, odds, upCost, upgrade, callIn, callInfo, call, claim, cost, gods, room, has, cast, aid, aidAt, kept, robs, usedBy, aim, progress, NEAR };
})(typeof DATA !== 'undefined' ? DATA : require('./data.js'), typeof SHEET !== 'undefined' ? SHEET : require('./sheet.js'));
if (typeof module !== 'undefined') module.exports = Core;
