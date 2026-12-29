// 도성 지키기 - 화면과 조작. 좌표는 모두 바닥 그림(1080×1700) 기준이고 화면 아래쪽에 맞춘다.
{
  const D = DATA, C = Core, $ = id => document.getElementById(id), W = 1080, H = 1700, LOW = 1665, ROAD = [455, 1665], KEY = 'dosung-test-12', FONT = '"Jua", "Apple SD Gothic Neo", sans-serif', YARD = SHEET.yard;
  const cv = $('cv'), g = cv.getContext('2d'), pics = {}, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = new Map();
  let S, sel = -1, drag = null, k = 1, ox = 0, oy = 0, dpr = 1, clock = 0, last = 0, fx = [], flash = 0, toastEnd = 0, paused = true, speed = 1, acc = 0, shake = 0, ending = 0, savedAt = 0, todo = [], lid = 0, sure = null, toss = null, robbed = '';
  // SIZE는 원본 512 칸 하나를 화면에 몇 단위로 그릴지다
  const act = [], born = [], SIZE = { dok: 145, bul: 132, mul: 150, won: 152, duo: 196, san: 325, gang: 350, jang: 342, gumi: 334, imu: 350 }, MAN = [178, 184, 192, 218, 242]; // 병사는 한 칸 안에, 장수는 머리만 윗칸에 걸치는 크기
  const cw = YARD[2] / D.cols, ch = YARD[3] / D.rows, cell = i => [YARD[0] + i % D.cols * cw, YARD[1] + (i / D.cols | 0) * ch];
  const cellAt = (x, y) => { const a = Math.floor((x - YARD[0]) / cw), b = Math.floor((y - YARD[1]) / ch); return a >= 0 && b >= 0 && a < D.cols && b < D.rows ? b * D.cols + a : -1; };
  const title = c => `${D.grades[c.g].name} ${C.info(c).name}${c.g > 2 && C.lv(c) > 1 ? ' +' + (C.lv(c) - 1) : ''}`;
  const text = () => JSON.stringify({ ...S, ev: [] }), save = () => { savedAt = clock; try { if (S.phase === 'play') localStorage.setItem(KEY, text()); else localStorage.removeItem(KEY); } catch {} };
  function toast(t, ms = 1300, big = false) { $('toast').textContent = t; $('toast').classList.toggle('big', big); $('toast').classList.toggle('up', $('news').classList.contains('on')); $('toast').classList.add('on'); toastEnd = performance.now() + ms; }
  // 받침에 맞는 조사를 붙인다
  const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0 ? a : b), pct = n => Math.round(n * 100) + '%';
  const memo = {}, html = (id, v) => { if (memo[id] !== v) { memo[id] = v; $(id).innerHTML = v; } }, off = (id, v) => { if (memo['o' + id] !== v) { memo['o' + id] = v; $(id).classList.toggle('off', v); } };

  // 화면에 나올 크기로 한 번만 줄여 두고 다시 쓴다
  function scaled(file, r, z, flip, white) {
    const id = file + r.join() + z.toFixed(4) + flip + (white || ''); let o = small.get(id); if (o) return o;
    o = document.createElement('canvas'); o.width = Math.max(1, Math.round(r[2] * z)); o.height = Math.max(1, Math.round(r[3] * z));
    const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; if (flip) { q.translate(o.width, 0); q.scale(-1, 1); } q.drawImage(pics[file], r[0], r[1], r[2], r[3], 0, 0, o.width, o.height); if (white) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#fff3c890'; q.fillRect(0, 0, o.width, o.height); } small.set(id, o); return o;
  }
  // 발끝을 (x, y)에 맞춰 그린다. sx·sy는 늘이고 누르는 정도, lean은 기울기
  function put(file, r, x, y, size, flip, white, sx = 1, sy = 1, lean = 0) {
    const z = k * dpr, s = size / SHEET.cell * z, o = scaled(file, r, s, flip, white), fx = (flip ? r[2] - r[4] : r[4]) * s;
    if (sx === 1 && sy === 1 && !lean) g.drawImage(o, Math.round(x * z - fx), Math.round(y * z - o.height));
    else { g.save(); g.translate(x * z, y * z); if (lean) g.rotate(lean); g.scale(sx, sy); g.drawImage(o, -fx, -o.height); g.restore(); }
    return r[3] * size / SHEET.cell * sy;
  }
  function soldier(c, frame, x, y, size, flip, sx, sy, lean) { const hero = c.g > 2; return put(hero ? 'heroes' : 'units', hero ? SHEET.heroes[c.u][frame] : SHEET.units[c.u][c.g][frame], x, y, size, flip, false, sx, sy, lean); }
  // 카드 초상: 머리와 어깨가 크게 보이게 위쪽을 잘라 쓴다
  function portrait(el, c) {
    const q = el.getContext('2d'), hero = c.g > 2, r = hero ? SHEET.heroes[c.u][0] : SHEET.units[c.u][c.g][0], N = 144; el.width = N; el.height = N;
    const w = Math.min(r[2], r[3] * .74), s = N / w, x = Math.max(0, Math.min(r[2] - w, r[4] - w / 2)); q.imageSmoothingQuality = 'high'; const y = r[3] * ({ ggt: .2, kys: .2, ymc: .13 }[c.u] || 0); q.drawImage(pics[hero ? 'heroes' : 'units'], r[0] + x, r[1] + y, w, Math.min(r[3] - y, w), 0, Math.max(0, N - Math.min(r[3], w) * s), N, Math.min(r[3], w) * s);
  }

  // 요괴 하나. white는 맞아서 번쩍이는 순간, dx·dy는 밀린 거리
  // 걷는 그림은 12장: 옆 4, 앞 4, 뒤 4. 걸은 거리만큼 발을 바꾸므로 느려지면 발도 느려진다
  const face = new Map(), STRIDE = { dok: 40, bul: 53, mul: 30, won: 53, duo: 39, san: 65, gang: 46, jang: 62, gumi: 63, imu: 53 };
  function foe(f, white, dx = 0, dy = 0, gone = 0) {
    const z = k * dpr, d = D.foes[f.k], hx = f.p[3] ?? 1, hy = f.p[4] ?? 0, size = SIZE[f.k], x = f.p[0] + dx, y = f.p[1] + 40 + dy, ghost = f.k === 'bul' || f.k === 'won', stop = f.stun > 0 || calm, l = SHEET.foes[f.k];
    const row = Math.abs(hy) > Math.abs(hx) ? (hy > 0 ? 1 : 2) : 0, flip = row === 0 && hx < 0, key = row + (flip ? 3 : 0); let w = face.get(f.id); if (!w) face.set(f.id, w = { key, t: -9 }); if (w.key !== key) { w.key = key; w.t = clock; }
    const step = f.s / STRIDE[f.k] + f.id * 1.3, n = stop ? 1 : (step | 0) % 4, up = Math.abs(Math.sin(step * Math.PI / 2)), wave = Math.sin(clock * 3.2 + f.id * 1.7);
    // 발 그림에 맞춰 몸이 오르내리고, 떠다니는 요괴는 제 박자로 흔들린다. 방향을 바꿀 때는 잠깐 홀쭉해진다
    const hop = stop ? 0 : ghost ? 14 + wave * 9 : up * (d.boss ? 5 : f.k === 'dok' ? 13 : 6), sq = stop || ghost ? 0 : (up - .5) * .05, lean = stop ? 0 : ghost ? wave * .07 : Math.sin(step * Math.PI / 4) * (d.boss ? .012 : .035), turn = 1 - .3 * Math.max(0, 1 - (clock - w.t) / .14);
    const tr = D.traits[f.f]; const ga = g.globalAlpha; g.globalAlpha = ga * (tr ? .55 : .3); g.fillStyle = tr ? tr.color : '#140c14'; g.beginPath(); g.ellipse(x * z, (y - 2) * z, size * (.25 - hop * .002) * z, size * .07 * z, 0, 0, 7); g.fill(); g.globalAlpha = ga;
    return y - hop - put('foes', l[l.length === 12 ? row * 4 + n : n & 1], x, y - hop, size, l.length === 12 ? flip : hx < 0 || hy < 0, white, turn * (1 - sq) * (1 + gone * .5), (1 + sq) * (1 - gone * .6), lean + (dx * hx < 0 ? -.05 : 0));
  }
  // 효과 그림 한 장. 0~5 날아가는 것, 6~11 맞는 것, 12~20 장수 스킬, 21 연기, 22 큰 폭발, 23 별빛, 24~26 새 신장 기술
  function strike(n, x, y, w, turn = 0, a = 1, flip = false) { const z = k * dpr; g.save(); g.globalAlpha = Math.max(0, a); g.translate(x * z, y * z); if (flip) g.scale(-1, 1); if (turn) g.rotate(turn); g.drawImage(pics.attack, n % 6 * 256, (n / 6 | 0) * 256, 256, 256, -w / 2 * z, -w / 2 * z, w * z, w * z); g.restore(); }
  const pop = t => t < .35 ? .45 + .65 * Math.sin(t / .35 * Math.PI / 2) : 1.1 + (t - .35) * .15, fade = t => t < .55 ? 1 : (1 - t) / .45;
  function bar(x, y, w, h, c) { const z = k * dpr; g.fillStyle = c; g.beginPath(); g.roundRect(x * z, y * z, w * z, h * z, h / 2 * z); g.fill(); }
  const fmt = n => n >= 1e5 ? Math.round(n / 1e4) + '만' : n >= 1e4 ? (n / 1e4).toFixed(1) + '만' : String(Math.max(1, Math.round(n)));

  // 이 사람이 서면 가장 좋은 칸 셋. 길에 닿는 만큼에 장수 곁의 도움을 곱한다
  const road = []; for (let s = 1100; s < 5040; s += 60) road.push(C.pos({ s, off: 0 })); const cover = {};
  const hold = (i, r) => cover[i + '_' + r] ??= road.filter(p => Math.hypot(p[0] - C.center(i)[0], p[1] - C.center(i)[1]) <= r).length / road.length;
  function best(c, from) { const l = [...Array(C.N).keys()].filter(i => i === from || !S.cells[i] || S.cells[i].g < 3).map(i => [hold(i, C.reach(c)) * (1 + (c.g < 3 ? C.aidAt(S, c.u, i) : 0)), i]).sort((a, b) => b[0] - a[0]); return l.slice(0, 3).filter(x => x[0] >= l[0][0] * .85).map(x => x[1]); }

  const godTop = (c, y) => y - SHEET.heroes[c.u][0][3] * MAN[4] / SHEET.cell;

  function paint() {
    const z = k * dpr, held = drag && drag.on ? S.cells[drag.from] : null, over = held ? cellAt(drag.x, drag.y) : -1, me = held || S.cells[sel];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.fillStyle = oy > 0 ? ['#8fd0ee', '#d3a0b8', '#0f2f73', '#45000f'][S.d] : '#5b4436'; g.fillRect(0, 0, cv.width, cv.height); g.translate(ox, oy); if (shake > 0 && !calm) g.translate((Math.random() - .5) * shake * dpr, (Math.random() - .5) * shake * dpr);
    const bg = pics[D.modes[S.d].map]; g.drawImage(bg, 0, 0, W * z, H * z);
    if (ox > 0) { const b = bg, w = Math.ceil(ox) + 1; g.drawImage(b, 2, 0, 4, b.height, -w, 0, w + 1, H * z); g.drawImage(b, b.width - 6, 0, 4, b.height, W * z - 1, 0, w + 1, H * z); } // 옆이 남는 화면은 그림 가장자리 빛깔을 옆으로 잇는다
    const show = [], good = me && me.g < 5 ? best(me, held ? drag.from : sel) : [];
    for (let i = 0; i < C.N; i++) {
      const [x, y] = cell(i), c = S.cells[i], on = i === sel || i === over, twin = me && c && c !== me && c.u === me.u && c.g === me.g && c.g < 3;
      // 장수를 고르면 도움이 닿는 여덟 칸이, 병사를 고르면 도움받는 자리가 빛난다
      if (me && !on) { const from = held ? over : sel, v = me.g > 2 ? from >= 0 && C.NEAR[from].includes(i) ? 1 : 0 : me.g < 3 && (!c || c.g < 3) ? C.aidAt(S, me.u, i) / 2 : 0; if (v > 0) { g.globalAlpha = Math.min(.75, .25 + v * .3); g.drawImage(pics.slot_on, x * z, y * z, cw * z, ch * z); g.globalAlpha = 1; } }
      if (on) g.drawImage(pics.slot_on, x * z, y * z, cw * z, ch * z); if (twin) { g.globalAlpha = calm ? .8 : .55 + Math.sin(clock * 6) * .45; g.drawImage(pics.slot_on, x * z, y * z, cw * z, ch * z); g.globalAlpha = 1; }
      if (c && c !== held) g.drawImage(pics['ring_' + c.g], (x + cw / 2 - 58) * z, (y + ch * .85 - 24) * z, 116 * z, 48 * z);
      if (c && c !== held && !(toss && c === toss.me && clock < toss.t + .95)) show.push([c, i, x + cw / 2, y + ch * .88]);
    }
    for (const i of good) { const [x, y] = cell(i); strike(23, x + cw - 30, y + 30, 50 + (calm ? 0 : Math.sin(clock * 5 + i) * 6)); }
    if (me) { // 고른 병사가 닿는 거리
      const [x, y] = held ? over >= 0 ? cell(over) : [drag.x - cw / 2, drag.y - ch / 2] : cell(sel); g.beginPath(); g.arc((x + cw / 2) * z, (y + ch / 2) * z, C.reach(me) * z, 0, 7); g.globalAlpha = .16; g.fillStyle = '#fff'; g.fill(); g.globalAlpha = .85; g.lineWidth = 5 * z; g.strokeStyle = '#fff'; g.setLineDash([18 * z, 12 * z]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    // 아래쪽에 있는 것이 앞으로 오게 그린다. 병사는 숨 쉬고, 칠 때 움츠렸다가 적 쪽으로 튀어 나간다.
    const list = show.map(([c, i, x, y]) => [y, () => { const a = act[i], t = a ? (clock - a.t) / (c.g > 2 && a.big ? .55 : .34) : 9, flip = t < 4 ? a.flip : x > 760; let f = 0, sx = 1, sy = 1, lean = 0, go = 0;
      if (t < .22) { const q = Math.sin(t / .22 * Math.PI / 2); sy = 1 - .13 * q; sx = 1 + .1 * q; lean = -.09 * q; go = -7 * q; } else if (t < 1) { const q = 1 - (t - .22) / .78; f = 1; sx = 1 + .12 * q * q; sy = 1 - .05 * q * q; lean = .05 * q; go = (c.g > 2 ? 24 : 15) * q; }
      else if (!calm) { const q = Math.sin(clock * 3.1 + i * 1.7); sy = 1 + q * .022; sx = 1 - q * .014; }
      const b = born[i]; if (b && b.c === c) { const q = (clock - b.t) / .32; if (q < 1) { const v = Math.sin(q * Math.PI) * .28 * (1 - q); sy *= .55 + .45 * Math.min(1, q * 2) + v; sx *= 1.3 - .3 * Math.min(1, q * 2) - v * .5; } } else born[i] = { c, t: clock };
      soldier(c, f, x + (a ? a.x * go : 0), y + (a ? a.y * go : 0), MAN[c.g], flip, sx, sy, flip ? -lean : lean); }]);
    for (const f of S.foes) if (f.p) list.push([f.p[1] + 40, () => {
      const d = D.foes[f.k], b = blow.get(f.id), t = b ? clock - b.t : 9, q = t < .16 ? Math.sin(t / .16 * Math.PI) * (d.boss ? 5 : 12) : 0, top = foe(f, b && clock - b.w < .07, b ? b.x * q : 0, b ? b.y * q : 0);
      if (f.hp < f.max && (d.boss || t < .7)) { const w = d.boss ? 190 : 74, h = d.boss ? 20 : 12, v = Math.max(0, f.hp / f.max), x = f.p[0] - w / 2, y = top - h - 8; bar(x - 4, y - 4, w + 8, h + 8, '#221a2c'); if (v > .03) bar(x, y, Math.max(h, w * v), h, f.curse > 0 ? '#c06bf0' : d.boss ? '#ffb52e' : '#f0483c'); }
      if (f.stun > 0) for (let q = 0; q < (d.boss ? 3 : 1); q++) { const a = clock * 5 + q * 2.1; strike(23, f.p[0] + Math.cos(a) * 32, top - 14 + Math.sin(a) * 9, 34); }
      else if (f.slow > 0) { g.globalAlpha = .4; g.fillStyle = '#4fb8ff'; g.beginPath(); g.ellipse(f.p[0] * z, (f.p[1] + 38) * z, 46 * z, 15 * z, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    }]);
    // 쓰러지는 요괴는 공격이 닿을 때까지 서 있다가 밀려나며 사라진다
    for (const e of fx) if (e.k === 'ghost') list.push([e.f.p[1] + 40, () => { const q = Math.max(0, e.t - e.wait) / (e.d - e.wait); g.globalAlpha = 1 - q * .7; foe(e.f, q > 0 && q < .5, e.vx * q * 40, e.vy * q * 40, q); g.globalAlpha = 1; }]);
    list.sort((a, b) => a[0] - b[0]); for (const o of list) o[1]();
    for (const e of fx) {
      if (e.t < 0) continue; const t = Math.min(1, e.t / e.d);
      if (e.k === 'up') { const [x, y] = cell(e.cell), n = e.g > 2 ? 9 : 6; for (let q = 0; q < n; q++) { const a = q / n * 6.283 + e.g, r = (40 + e.g * 26) * Math.sin(t * Math.PI / 2); strike(23, x + cw / 2 + Math.cos(a) * r, y + ch * .4 + Math.sin(a) * r * .8, (34 + e.g * 9) * (1 - t * .6), a + t * 3, 1.4 - t * 1.4); } }
      else if (e.k === 'fly') { const up = e.row === 2 ? Math.sin(t * Math.PI) * 90 : 0, dx = e.a - e.x, dy = e.b - e.y - (e.row === 2 ? Math.cos(t * Math.PI) * 280 : 0); strike(e.row, e.x + (e.a - e.x) * t, e.y + (e.b - e.y) * t - up, e.w, e.row > 3 ? t * 9 : Math.atan2(dy, dx)); }
      else if (e.k === 'hit') strike(e.n, e.a, e.b, e.w * (e.back ? 1.1 - t * .5 : pop(t)), e.turn || 0, fade(t));
      else if (e.k === 'skill') strike(e.n, e.a, e.b - (e.row === 1 || e.row === 6 ? 0 : Math.sin(Math.min(1, t * 2) * Math.PI / 2) * 16), e.w * pop(t), 0, fade(t), e.flip);
      else if (e.k === 'bolt') strike(e.n, e.x + (e.a - e.x) * t, e.y + (e.b - e.y) * t, e.w, Math.atan2(e.b - e.y, e.a - e.x));
      else if (e.k === 'fall') strike(e.n, e.a - 170 * (1 - t), e.b - 300 * (1 - t), e.w, .15);
      else if (e.k === 'rush') { const turn = Math.atan2(e.b - e.y, e.a - e.x); strike(e.n, e.x + (e.a - e.x) * t, e.y + (e.b - e.y) * t, e.w, Math.abs(turn) > 3 ? 0 : turn, 1, Math.abs(turn) > 3); }
    }
    // 제 짝 장수 곁에 선 병사의 화살표, 신장의 기술 게이지와 말풍선
    const mine = S.goal.length ? C.kept(S) : new Set();
    for (const [c, i, x, y] of show) {
      if (c.g < 3) { if (mine.has(i)) { bar(x - 44, y - 6, 88, 44, '#d8391f'); g.textAlign = 'center'; g.font = `400 ${Math.round(36 * z)}px ${FONT}`; g.fillStyle = '#fff'; g.fillText('재료', x * z, (y + 29) * z); } if (C.NEAR[i].some(j => S.cells[j] && S.cells[j].g > 2 && D.heroes[S.cells[j].u].aid === c.u)) g.drawImage(pics.buff, (x + 32) * z, (y - 32 - (calm ? 0 : Math.sin(clock * 4 + i) * 3)) * z, 34 * z, 34 * z); continue; }
      if (c.g !== 4) continue; const top = godTop(c, y), v = c.m / D.cool;
      if (v < 1) { bar(x - 46, top - 20, 92, 15, '#221a2c'); if (v > .08) bar(x - 43, top - 17, 86 * v, 9, '#ffd52e'); }
      else { const w = 100 + (calm ? 0 : Math.sin(clock * 6) * 7); g.drawImage(pics.bubble, (x - w / 2) * z, (top - w + 8) * z, w * z, w * z); }
    }
    // 글자: 고른 장수 이름, 스킬 이름, 피해 숫자
    g.textAlign = 'center'; g.lineJoin = 'round'; const say = (t, x, y, size, color, a = 1) => { g.globalAlpha = a; g.font = `400 ${Math.round(size * z)}px ${FONT}`; g.lineWidth = Math.max(2, size * .26 * z); g.strokeStyle = '#221a2c'; const p = Math.round(x * z), q = Math.round(y * z); g.strokeText(t, p, q); g.fillStyle = color; g.fillText(t, p, q); g.globalAlpha = 1; };
    for (const [c, i, x, y] of show) if (c.g > 2 && C.lv(c) > 1 && i !== sel) say('+' + (C.lv(c) - 1), x + 48, y + 14, 32, c.g > 3 ? '#8ff5e2' : '#ffe07a');
    for (const [c, i, x, y] of show) if (c.g > 2 && i === sel) say(C.info(c).name, x, y + 16, 32, '#fff');
    for (const e of fx) if (e.t >= 0) { const t = e.t / e.d; if (e.k === 'num') say(fmt(e.n), Math.max(80, Math.min(1000, e.a)), Math.max(lid, e.b - 58 - Math.min(1, t * 3) * 30), (e.big ? 50 : 34) * (t < .18 ? 1.5 - t * 2.7 : 1), e.big ? '#ffd52e' : '#fff', t > .7 ? (1 - t) / .3 : 1); else if (e.k === 'name') { const [x, y] = cell(e.cell); say(e.text, x + cw / 2, y + 10 - t * 20, 38, e.g > 3 ? '#8ff5e2' : '#ffe07a', t > .75 ? (1 - t) * 4 : 1); } }
    if (held) { g.globalAlpha = .95; soldier(held, 0, drag.x, drag.y + 40, MAN[held.g] * 1.1, false, 1, 1, calm ? 0 : Math.sin(clock * 9) * .06); g.globalAlpha = 1; }
    if (toss) { // 네 가락이 돌며 떨어져 배나 등을 보인다
      const t = clock - toss.t; if (t > 2) toss = null; else toss.r.sticks.forEach((flat, i) => {
        const q = Math.min(1, t / (.42 + i * .1)), up = calm ? 0 : Math.sin(q * Math.PI) * 330 + (1 - q) * 120, turn = calm ? 0 : (1 - q) * Math.PI * 2 * toss.spin[i], c = Math.cos(turn), face = c >= 0 ? flat : 1 - flat, x = 540 + (i - 1.5) * 116, y = 1010 - up, s = 300, p = pics.stick, h = p.height;
        g.save(); g.globalAlpha = t > 1.7 ? (2 - t) / .3 : 1; g.translate(x * z, y * z); g.rotate((i - 1.5) * .07 + (1 - q) * toss.spin[i] * 1.6); g.scale(Math.max(.14, Math.abs(c)), 1); g.drawImage(p, face ? h : 0, 0, h, h, -s / 2 * z, -s / 2 * z, s * z, s * z); g.restore(); });
    }
    if (flash > 0) { g.globalAlpha = Math.min(.6, flash * .4); g.fillStyle = '#fff2c4'; g.fillRect(-ox, -oy, cv.width, cv.height); g.globalAlpha = 1; }
  }
  function calls(n, late) { const t = late ? '끝' : S.pick ? '보상' : n < 0 ? '싸움 중' : n ? n + '라운드 뒤' : '두목'; if (memo.call !== t) { memo.call = t; $('call').firstChild.textContent = t; $('call').classList.toggle('off', late || n !== 0 && !S.pick); $('call').classList.toggle('go', !late && !n || !!S.pick); } }
  function words() {
    html('coin', Math.floor(S.coin).toLocaleString()); const tn = S.round ? C.trait(S.round) : null, end = S.round >= D.rounds, sec = Math.ceil(S.rt); html('round', end ? `<b>${sec}초</b><small>${D.foes[D.bosses.at(-1)].name} 잡기</small>` : `${Math.max(1, S.round)}/${D.rounds}<small>${tn ? `<em style="background:${D.traits[tn].color}"></em>` : ''}다음 ${sec}초</small>`); const ks = end ? C.king(S) : null; html('king', end && S.phase === 'play' ? `<i style="width:${Math.max(0, ks ? ks.hp / ks.max * 100 : 100).toFixed(1)}%"></i><span>${D.foes[D.bosses.at(-1)].name} ${Math.ceil(ks ? ks.hp / ks.max * 100 : 100)}%</span>` : ''); if (memo.end !== end + (sec <= 10)) { memo.end = end + (sec <= 10); $('round').classList.toggle('last', end); $('round').classList.toggle('hurry', end && sec <= 10); } html('fast', speed + '배');
    const heap = C.pile(S); if (memo.heap !== heap) { memo.heap = heap; const v = heap / D.limit, el = $('pile').children; el[0].style.clipPath = `inset(0 ${100 - (32.4 + 61.6 * Math.min(1, v))}% 0 0)`; el[0].style.backgroundColor = v < .5 ? '#3fae4a' : v < .8 ? '#f08a1c' : '#e0281e'; el[1].textContent = `요괴 ${Math.min(heap, D.limit)}/${D.limit}`; }
    const c = S.cells[sel], n = S.cells.filter(Boolean).length;
    if (sure !== c) sure = null; html('info', c ? (c.g < 3 && C.partner(S, sel) >= 0 ? '<button class="sell mix">합치기<small>이 병사끼리</small></button>' : '') + (D.sell[c.g] ? `<button class="sell${sure ? ' sure' : ''}">${sure ? '정말 팔기' : '팔기'}<small>엽전 +${D.sell[c.g] * (c.g === 3 ? C.lv(c) : 1)}</small></button>` : '') + tell(c) : ''); if (memo.tip !== !!c) { memo.tip = !!c; $('info').classList.toggle('on', !!c); }
    html('count', `${n}/${C.N}`);
    const wait = C.giftIn(S); html('gift', wait ? `<span>엽전 +${D.ad.coin}</span><small>${wait}라운드 뒤</small>` : `<span>엽전 +${D.ad.coin}</span><small>광고 보기</small>`); off('gift', wait > 0);
    const can = D.ups.some((u, i) => { const c = C.upCost(S, i); return c && (S.free > 0 || S.coin >= c); }); if (memo.can !== can) { memo.can = can; $('up').classList.toggle('can', can); } ups();
    calls(C.callIn(S), S.round > D.call.to);
    const pay = C.net(S), full = n === C.N; html('dn', full ? '팔고 뽑기' : '병사 뽑기'); html('cost', pay < 0 ? '' : pay); off('draw', pay < 0 || S.coin < pay); off('merge', !C.pair(S)); soon(); const yc = C.yutCost(S); html('yc', yc ? '엽전 ' + yc : '한 번 더'); off('yut', S.coin < yc || n === C.N); if (memo.yf !== !yc) { memo.yf = !yc; $('yut').classList.toggle('free', !yc); }
  }
  // 고른 사람 설명: 무엇을 하는지, 곁의 도움, 어디에 재료로 쓰이는지
  function tell(c) {
    const o = C.info(c), use = C.usedBy(c.u, c.g).filter(h => C.room(S, h)).map(h => D.heroes[h].name).join(', '), v = c.g < 3 ? C.aid(S, sel) : 0;
    if (c.g === 4) return `<b>${title(c)}</b> ${o.skill}. ${o.text}<br>곁의 병사 공격력 +${pct(D.aura[4])}, ${D.units[o.aid].name}은 +${pct(D.aura[4] * 2)}.<br>${S.godAuto ? '기술은 저절로 씁니다.' : c.m >= D.cool ? '눌러서 기술을 쓰세요.' : `${Math.ceil(D.cool - c.m)}초 뒤에 기술을 쓸 수 있습니다.`}`.replace(/(사|수)은 \+/, '$1는 +');
    if (c.g === 3) return `<b>${title(c)}</b> ${o.skill}. ${o.text}<br>곁의 병사 공격력 +${pct(D.aura[3])}, ${josa(D.units[o.aid].name, '은', '는')} +${pct(D.aura[3] * 2)}.${use ? `<br>${use}의 재료입니다.` : ''}`;
    return `<b>${title(c)}</b> ${o.text}${v ? ` 곁의 장수 덕에 공격력 +${pct(v)}.` : ''}<br>${use ? use + '의 재료입니다.' : '끌거나 빈칸을 누르면 옮깁니다.'}`;
  }
  // 곧 만들 장수 넷: 다 모인 것, 목표로 정한 신장, 그 재료가 되는 장수, 재료가 많이 모인 순서. 다 모인 카드를 누르면 바로 만든다
  const wanted = () => new Set(S.goal.filter(h => C.room(S, h)).flatMap(h => D.heroes[h].need).filter(([u, g]) => g === 3 && !C.has(S, u)).map(n => n[0]));
  function soon() {
    const want = wanted(), l = Object.keys(D.heroes).filter(h => C.room(S, h)).map((h, i) => ({ h, i, n: C.find(S, D.heroes[h].need).filter(q => q >= 0).length, w: S.goal.includes(h) ? 2 : want.has(h) ? 1 : 0 })).sort((a, b) => (b.w === 2) - (a.w === 2) || (b.n === 3) - (a.n === 3) || b.w - a.w || C.has(S, a.h) - C.has(S, b.h) || b.n - a.n || a.i - b.i).slice(0, 4), key = robbed + l.map(x => x.h + x.n + x.w + C.has(S, x.h)).join();
    if (memo.soon === key) return; memo.soon = key;
    $('soon').innerHTML = l.map(x => `<button data-s="${x.h}" class="${x.n === 3 ? 'ok' : ''}${x.w === 2 ? ' aim' : ''}"><canvas></canvas><span class="nm">${x.n === 3 ? robbed === x.h ? '한 번 더' : C.has(S, x.h) ? '올리기' : '만들기' : D.heroes[x.h].name}</span><b>${x.n}/3</b></button>`).join('');
    [...$('soon').children].forEach((b, i) => portrait(b.firstChild, { u: l[i].h, g: D.heroes[l[i].h].grade }));
  }
  // 큰 창: 조합표와 미션은 위쪽 탭으로 오가고, 순위표도 같은 창을 쓴다
  function open(t) { ranks.turn = null; $('paper').dataset.t = t; for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.t === t); if (t === 'book') book(); else if (t === 'dex') return dex(); else quests(); $('sheet').classList.add('on'); $('list').scrollTop = 0; }
  const press = t => { for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.t === t); };
  $('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) open(b.dataset.t); };
  function book() {
    const n = C.gods(S), row = h => { const o = D.heroes[h], at = C.find(S, o.need), have = at.filter(i => i >= 0).length, ok = C.room(S, h), god = o.grade === 4;
      return `<article id="r-${h}"${ok ? '' : ' class="shut"'}><span class="who"><canvas data-u="${h}" data-g="${o.grade}"></canvas><b>${o.name}</b>${ok ? `<button class="aim" data-aim="${h}" aria-pressed="${S.goal.includes(h)}">목표</button>` : ''}</span>${!ok ? `<span class="cnt">${god ? C.has(S, h) ? '세움' : '자리 없음' : '끝까지 올림'}</span>` : have === 3 ? `<button class="make" data-h="${h}">${C.has(S, h) ? '올리기' : '만들기'}</button>` : `<span class="cnt">${have}/3</span>`}<p>${o.skill}. ${o.text} 곁의 ${josa(D.units[o.aid].name, '이', '가')} 가장 세집니다.</p><div class="mats">${o.need.map(([u, gr], i) => `<span class="mat${at[i] >= 0 ? ' ok' : ''}"><canvas data-u="${u}" data-g="${gr}"></canvas><span>${D.grades[gr].name}<br>${C.info({ u }).name}</span></span>`).join('')}</div></article>`; };
    const part = gr => Object.keys(D.heroes).filter(h => D.heroes[h].grade === gr).map(row).join('');
    $('list').innerHTML = `<p class="goal">${S.goal.length ? `목표: <b>${S.goal.map(h => D.heroes[h].name).join(', ')}</b>. 이 재료는 저절로 합쳐지지 않고, 병사를 합치면 모자란 재료가 잘 나옵니다.` : '만들고 싶은 장수의 <b>목표</b>를 누르세요. 재료를 지켜 주고, 병사를 합치면 그 재료가 잘 나옵니다. 둘까지 정합니다.'}</p><p class="rank5">${D.grades.map((q, i) => `<b style="background:${q.color}">${q.name}</b>`).join('<i>›</i>')}<br>같은 병사 둘을 합치면 한 등급 오릅니다. 장수와 신장은 아래 재료 셋으로 만듭니다.</p><h3>장수 <small>또 만들면 그 장수가 세집니다</small></h3>${part(3)}<h3>신장 <small>한 판에 둘까지, 지금 ${n}명</small></h3>${part(4)}`; for (const c of $('list').querySelectorAll('canvas')) portrait(c, { u: c.dataset.u, g: +c.dataset.g });
  }
  // 미션. 숨은 미션은 한 번이라도 깨면 다음 판부터 내용이 보인다
  const pay = m => [m.coin && '엽전 ' + m.coin, m.free && `강화 ${m.free}회`, m.pick && '군관 1명'].filter(Boolean).join(', '), known = m => !m.hint || S.done[m.id] || Book.has(m.id);
  function quests() {
    const row = m => { const [a, b] = C.progress(S, m), did = S.done[m.id], see = known(m); return `<article class="qs${did ? ' did' : ''}"><span class="nm"><b>${see ? m.name : '???'}</b><small>${see ? m.text : m.hint}</small></span><span class="rw">${did ? '깼습니다' : see ? (m.edge ? '' : `${Math.min(a, b)}/${b}`) : ''}<small>${pay(m)}</small></span></article>`; }, l = [...D.missions].sort((a, b) => !!S.done[a.id] - !!S.done[b.id]), hid = l.filter(m => m.hint);
    $('list').innerHTML = `<h3>미션 <small>깨면 바로 받습니다. 판마다 새로 시작합니다.</small></h3>${l.filter(m => !m.hint).map(row).join('')}<h3>숨은 미션 <small>${hid.length}개 가운데 ${hid.filter(known).length}개 찾음</small></h3>${hid.map(row).join('')}`;
  }
  // 미션을 깬 소식은 위에서 차례로 내려온다
  const cheer = []; function hail() { const m = cheer[0]; if (!m) return; $('news').innerHTML = `<b>${m.hint ? '숨은 미션' : '미션'}: ${m.name}</b><span>${pay(m)}</span>`; $('news').classList.add('on'); $('toast').classList.add('up'); setTimeout(() => { $('news').classList.remove('on'); setTimeout(() => { cheer.shift(); hail(); }, 250); }, 2300); }
  // 강화. 장수 카드 자리에서 바뀌어 나온다. 싸움을 가리지도 멈추지도 않는다
  $('ups').innerHTML = D.ups.map((u, i) => `<button data-up="${i}" aria-label="${u.name}. ${u.text}"><img src="u_up_${i}.webp" alt=""><span class="ut"><b>${u.name}</b><small id="un${i}"></small></span><em id="uc${i}"></em></button>`).join('');
  function ups() {
    const p = n => Math.round(n * 100) + '%';
    D.ups.forEach((u, i) => { const c = C.upCost(S, i); html('un' + i, i < 2 ? `공격 +${p(u.by * S.up[i])}` : `군관 ${p(C.odds(S)[2])}`); html('uc' + i, c ? S.free ? `무료 ${S.free}번` : '엽전 ' + c : '끝까지 올림'); const b = $('ups').children[i], ok = !!c && (S.free > 0 || S.coin >= c); if (memo['ub' + i] !== ok) { memo['ub' + i] = ok; b.classList.toggle('off', !ok); } });
  }
  // 아래 칸은 장수 카드, 강화, 미션, 두목 부르기, 보상이 번갈아 쓴다. 보상은 고를 때까지 남는다
  function mode(m) { if (S.pick && m !== 'ups') m = 'prize'; if (m) $('bottom').dataset.m = m; else delete $('bottom').dataset.m; $('up').setAttribute('aria-pressed', m === 'ups'); }
  const now = () => $('bottom').dataset.m || '';
  $('up').onclick = () => mode(now() === 'ups' ? '' : 'ups');
  $('call').onclick = () => {
    if (now() === 'ask') return mode(''); if (S.pick) return mode('prize'); const n = C.callIn(S);
    if (S.round > D.call.to) return toast(`두목은 ${D.call.to}라운드까지만 부를 수 있습니다.`, 1800); if (n < 0) return toast('두목과 싸우는 중입니다.'); if (n) return toast(`${n}라운드 뒤에 부를 수 있습니다.`);
    const l = D.call.list.map((_, i) => C.callInfo(S, i));
    $('ask').innerHTML = l.map((o, i) => `<button data-n="${i}"><canvas></canvas><b>${D.foes[o.k].name}</b><small>${['약함', '보통', '강함'][i]}<br>체력 ${fmt(o.hp)}</small><em>${o.coin ? '엽전 ' + o.coin : `보상 ${o.pick}번 고르기`}</em></button>`).join('');
    [...$('ask').querySelectorAll('canvas')].forEach((q, i) => { const r = SHEET.foes[l[i].k][4] || SHEET.foes[l[i].k][0], c = q.getContext('2d'), z = Math.min(200 / r[2], 200 / r[3]); q.width = q.height = 200; c.drawImage(pics.foes, r[0], r[1], r[2], r[3], (200 - r[2] * z) / 2, 200 - r[3] * z, r[2] * z, r[3] * z); }); mode('ask'); if (S.lv < 3) toast(`두목은 살아 있는 동안 요괴 ${D.bossWeight}마리로 셉니다.`, 2400);
  };
  $('ask').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; mode(''); const r = C.call(S, +b.dataset.n); if (r.err) return toast(r.err === 'many' ? '요괴가 많아 지금 부르면 집니다.' : '지금은 부를 수 없습니다.', 2000); toast(`${josa(D.foes[r.k].name, '이', '가')} 나타났습니다!`, 1800); shake = 6; Sound.play('warn'); save(); };
  // 두목 보상. 만들 수 있는 장수에 하나 모자란 군관에는 표시를 단다
  function prize() {
    const miss = {}, want = wanted(); for (const h in D.heroes) { if (!C.room(S, h)) continue; const n = D.heroes[h].need, at = C.find(S, n), lack = n.filter((_, i) => at[i] < 0); if (lack.length === 1 || want.has(h) || S.goal.includes(h)) for (const [u, g] of lack) if (g === 2) miss[u] = 1; }
    $('prize').innerHTML = `<p>보상을 하나 고르세요.${S.more ? ` 다음에 ${S.more}번 더 고릅니다.` : ''}</p>` + S.pick.map((u, i) => `<button data-p="${i}"><canvas></canvas><span>${D.units[u].name}</span>${miss[u] ? '<i>재료</i>' : ''}</button>`).join('') + `<button data-p="3"><img src="u_purse.webp" alt=""><span>엽전 ${D.call.coin}</span></button><button data-p="4"><img src="u_up_0.webp" alt=""><span>강화 ${D.call.free}회</span></button>`;
    [...$('prize').querySelectorAll('canvas')].forEach((c, i) => portrait(c, { u: S.pick[i], g: 2 })); mode('prize');
  }
  $('prize').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const r = C.claim(S, +b.dataset.p); if (r.err) return toast(r.err === 'full' ? '칸이 꽉 찼습니다. 병사를 합치세요.' : '이미 받았습니다.'); if (r.free) toast(`강화를 ${S.free}번 그냥 올릴 수 있습니다.`, 1800); else if (r.g) shine(r); else toast(`엽전 ${r.coin}을 받았습니다!`, 1400); if (S.pick) prize(); else mode(r.free ? 'ups' : ''); save(); };
  $('ups').onclick = e => { const b = e.target.closest('[data-up]'); if (!b) return; const r = C.upgrade(S, +b.dataset.up); if (r.err) return toast(r.err === 'coin' ? '엽전이 모자랍니다.' : '끝까지 올렸습니다.'); Sound.play('upgrade'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); save(); };
  // 순위표. 조합표와 같은 창을 쓴다
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const place = (o, i, me) => `${i && (i === 1 || place.d !== o.d) ? `<h3>${D.modes[o.d].name}</h3>` : ''}${(i && (place.d = o.d), '')}<article class="rk${me ? ' me' : ''}"><i class="no n${i}">${i || '-'}</i><span class="nm"><b>${esc(o.n)}</b><small>${o.w ? `도성을 지킴, ${(o.t / 10).toFixed(1)}초 남김` : `${o.r}라운드, 요괴 ${o.k}마리`}${o.b ? ', 이어 하기 씀' : ''}</small></span><span class="hs">${o.h.map(h => `<canvas data-u="${h}" data-g="${D.heroes[h].grade}"></canvas>`).join('')}</span></article>`;
  async function ranks() {
    const list = $('list'), my = Rank.mine(), put = h => { list.innerHTML = `<form id="who"><label>내 이름 <input id="nick" maxlength="8" autocomplete="off" value="${esc(Rank.name)}"></label><button>바꾸기</button></form>` + h; for (const c of list.querySelectorAll('canvas')) portrait(c, { u: c.dataset.u, g: +c.dataset.g }); }, mine = my ? '<h3>내 최고 기록</h3>' + place(my, 0, true) : '<p class="say">아직 기록이 없습니다. 한 판을 끝까지 하면 여기에 남습니다.</p>';
    $('paper').dataset.t = 'rank'; $('title').textContent = '순위표'; $('sheet').classList.add('on'); list.scrollTop = 0; const turn = ranks.turn = {}; put(mine + '<p class="say">순위를 불러오는 중입니다.</p>');
    let r, bad = false; try { r = await Rank.top(); } catch { bad = true; } if (ranks.turn !== turn || !$('sheet').classList.contains('on') || $('nick') === document.activeElement) return;
    if (bad || !r) return put(mine + `<p class="say">${bad ? '순위를 불러오지 못했습니다. 인터넷을 확인하고 다시 열어 주세요.' : '다른 사람의 순위는 아직 볼 수 없습니다.'}</p>`);
    const at = r.list.findIndex(o => o.id === r.id); put((at < 0 ? mine : '') + (r.list.length ? `<h3>전체 순위</h3>` + r.list.map((o, i) => place(o, i + 1, i === at)).join('') : '') + (at < 0 && my && r.list.length >= 50 ? '<p class="say">내 기록은 50위 밖입니다.</p>' : ''));
  }
  $('list').onsubmit = async e => { e.preventDefault(); const v = $('nick').value.trim(); if (!Rank.okName(v)) return toast('이름은 한글, 영문, 숫자로 8자까지 쓸 수 있습니다.', 2200); $('nick').blur(); try { await Rank.rename(v); toast('이름을 바꿨습니다.'); } catch { toast('이름은 바꿨지만 순위표에는 아직 올리지 못했습니다.', 2200); } if ($('nick')) ranks(); };
  const shine = r => { if (r.g > 2) { Book.add(r.u); delete born[r.cell]; } Sound.play(r.g ? 'up' + r.g : 'draw'); if (r.g) fx.push({ k: 'up', cell: r.cell, g: r.g, t: 0, d: [0, .45, .7, 1, 1.3][r.g] }); if (r.g >= 2 && !calm) flash = r.g > 2 ? 1.4 : .8; if (r.g > 2) toast(`${title(r)}!`, 1800); if (r.g === 4 && !S.godAuto) later(2.3, () => toast('번개가 뜨면 신장을 눌러 기술을 쓰세요.', 2600)); };

  $('draw').onclick = () => { const r = C.trade(S); if (r.err) return toast(r.err === 'coin' ? '엽전이 모자랍니다.' : '팔 만한 약한 병사가 없습니다. 병사를 합치세요.'); shine(r); save(); };
  // 광고는 무엇을 받는지 먼저 알리고, 보겠다고 눌렀을 때만 튼다
  async function watch(give) { toast('광고를 불러오는 중입니다.', 13000); Sound.hush(true); const ok = await Ads.reward(); Sound.hush(false); if (ok === undefined) return; if (ok) give(); else toast(ok === null ? '지금은 광고를 불러올 수 없습니다.' : '광고를 끝까지 봐야 받을 수 있습니다.', 2000); return ok; }
  $('gift').onclick = () => { const w = C.giftIn(S); if (w) return toast(`${w}라운드 뒤에 다시 받을 수 있습니다.`); card(`<h2>엽전 ${D.ad.coin} 받기</h2><p>광고를 끝까지 보면 엽전 <b>${D.ad.coin}</b>을 받습니다. 게임은 멈춰 있습니다.</p><button data-a="gift">광고 보기</button><button data-a="go">그냥 하기</button>`); };
  $('merge').onclick = () => { const r = C.mergeNext(S); if (r.err) return toast('같은 등급의 같은 병사가 둘 있어야 합니다.'); sel = -1; shine(r); save(); };
  // 장수는 한 번 더 눌러야 팔린다
  $('info').onclick = e => { if (!e.target.closest('.sell')) return; if (e.target.closest('.mix')) { const r = C.merge(S, C.partner(S, sel), sel); if (!r.err) { shine(r); if (r.g === 2) toast(`${title(r)}!`, 1000); save(); } return; } const c = S.cells[sel]; if (!c) return; if (c.g > 2 && sure !== c) { sure = c; return; } const r = C.sell(S, sel); if (r.err) return; sel = -1; sure = null; Sound.play('coin'); toast(`${title(c)} 팔고 엽전 ${r.coin}`, 900); save(); };
  // 윷 던지기. 결과는 바로 정해지고, 떨어지는 동안만 나온 사람을 숨겨 둔다
  $('yut').onclick = () => {
    if (toss && clock < toss.t + 1.1) return; const r = C.yut(S); if (r.err) { Sound.play('no'); return toast(r.err === 'coin' ? '엽전이 모자랍니다.' : '빈칸이 없습니다.'); }
    toss = { t: clock, r, me: S.cells[r.cell], spin: r.sticks.map((_, i) => 2 + (i * 7 + S.yn) % 3) }; Sound.play('toss'); save();
    later(.95, () => { if (S.phase !== 'play') return; shine(r); toast(`${D.yut.name[r.n]}! ${title(r)}${r.again ? ', 한 번 더!' : ''}`, 1700); });
  };
  // 3배속은 광고를 보면 그 판이 끝날 때까지 열린다
  $('fast').onclick = () => { if (speed === 2 && !S.fast) return card('<h2>3배속 열기</h2><p>광고를 끝까지 보면 <b>이번 판이 끝날 때까지</b> 3배속을 쓸 수 있습니다. 2배속까지는 그냥 쓸 수 있습니다.</p><button data-a="fast">광고 보기</button><button data-a="go">2배속으로 계속</button><button data-a="slow">1배속으로 하기</button>'); speed = speed % 3 + 1; };
  $('pause').onclick = () => { if (S.phase === 'play') card(`<h2>잠시 멈춤</h2>${HOW}<label class="opt"><input type="checkbox" id="gauto"${S.godAuto ? ' checked' : ''}>신장 기술 자동으로 쓰기</label><label class="opt"><input type="checkbox" id="mauto"${S.auto ? ' checked' : ''}>같은 병사 자동으로 합치기</label><label class="opt"><input type="checkbox" id="snd"${Sound.on ? ' checked' : ''}>소리</label><button data-a="go">계속하기</button><div class="subs"><button data-a="rank">순위표</button><button data-a="set">설정</button><button data-a="home">그만하기</button></div>`); };
  const HOW = `<p>병사를 뽑고 합쳐 <b>장수</b>를 만듭니다. 같은 장수를 또 만들면 그 장수가 세집니다.</p><p>장수 <b>곁의 병사</b>는 훨씬 세지니 끌어서 자리를 잡으세요.</p><p><b>신장</b>은 한 판에 둘까지입니다. 번개가 뜨면 눌러 기술을 씁니다.</p><p>요괴가 <b>${D.limit}마리</b> 쌓이면 집니다. ${D.rounds}라운드에 나오는 <b>${D.foes[D.bosses.at(-1)].name}</b>를 ${D.lastTime}초 안에 잡으면 이깁니다.</p>`;
  $('card').onchange = e => { if (e.target.id === 'gauto') { S.godAuto = e.target.checked; save(); } if (e.target.id === 'mauto') { S.auto = e.target.checked; save(); } if (e.target.id === 'snd') Sound.set(e.target.checked); };
  function card(h) { $('toast').classList.remove('on'); $('card').innerHTML = h; $('veil').classList.add('on'); paused = true; $('card').querySelector('button').focus({ preventScroll: true, focusVisible: false }); }
  // 결과를 보고 다음으로 넘어갈 때 한 번. 별점 창을 부른 판에는 광고를 붙이지 않는다
  let after = false, going = false; async function leave() {
    if (going) return false; if (!after) return true; going = true; after = false; Ads.ended(); Sound.hush(true);
    try { if (!await Ads.review(S.round)) await Ads.between(); } finally { Sound.hush(false); going = false; } return true;
  }
  function result(win) {
    $('bottom').inert = false;
    Ads.prep(); after = true;
    let save1 = false; if (Account.app && !Account.me?.google) try { save1 = !localStorage.getItem('dosung-ask'); localStorage.setItem('dosung-ask', '1'); } catch {} // 로그인은 첫 판이 끝났을 때 한 번만 권한다
    const team = Object.keys(D.heroes).filter(h => S.cells.some(c => c && c.u === h)), top = Rank.done(C.record(S)), next = win && Book.win(S.d) && S.d > 0 ? D.modes[S.d + 1] : null, time = S.why === 'time', boss = D.foes[D.bosses.at(-1)].name;
    card(`<h2>${D.modes[S.d].name}: ${win ? '도성을 지켰습니다' : `${S.round}라운드에서 졌습니다`}</h2><p>${win ? `${josa(boss, '을', '를')} 잡고 ${Math.ceil(S.rt)}초를 남겼습니다.` : time ? `${josa(boss, '을', '를')} ${D.lastTime}초 안에 잡지 못했습니다. 체력이 ${Math.ceil((C.king(S)?.hp || 0) / (C.king(S)?.max || 1) * 100)}% 남았습니다.` : `요괴가 ${D.limit}마리 쌓였습니다.`}${top ? ' <b>내 최고 기록!</b>' : ''}</p>${win ? '' : `<p class="tip">${advice(time)}</p>`}${team.length ? `<div class="who3">${team.map(h => `<canvas data-u="${h}" data-g="${D.heroes[h].grade}"></canvas>`).join('')}</div>` : ''}${next ? `<p><b>${next.name}</b> 난이도가 열렸습니다!</p><button data-d="${S.d + 1}">${next.name} 하기</button>` : ''}${!win && !S.back ? `<button data-a="back">광고 보고 이어 하기</button><p class="num">${time ? `${D.ad.time}초를 더 받습니다.` : `요괴를 ${D.ad.clear * 100}% 몰아냅니다.`} 한 판에 한 번입니다.</p>` : ''}${save1 ? '<button class="gg" data-a="google">구글로 로그인해서 기록 저장하기</button>' : ''}<button data-a="new">다시 하기</button><div class="subs"><button data-a="rank">순위표</button><button data-a="home">시작 화면으로</button></div>`);
    for (const c of $('card').querySelectorAll('.who3 canvas')) portrait(c, { u: c.dataset.u, g: +c.dataset.g });
  }
  // 이번 판에서 가장 모자랐던 것 한 가지
  function advice(time) {
    const c = S.cells, hero = c.filter(x => x && x.g > 2).length, men = c.map((x, i) => x && x.g < 3 ? i : -1).filter(i => i >= 0), lone = men.filter(i => !C.NEAR[i].some(j => c[j] && c[j].g > 2)).length, ups = S.up[0] + S.up[1];
    if (!hero) return '장수가 없었습니다. 조합표에서 재료를 보고 하나라도 먼저 만들어 보세요.';
    if (ups < S.round * .5) return `공격력 강화를 ${ups ? ups + '번만' : '한 번도 안'} 했습니다. 라운드마다 한 번은 올려야 버팁니다.`;
    if (lone > men.length * .4) return `장수에게서 떨어진 병사가 ${lone}명이었습니다. 장수 둘레 여덟 칸에 붙이면 훨씬 세집니다.`;
    if (S.coin > C.cost(S) * 4) return `엽전이 ${Math.floor(S.coin).toLocaleString()} 남았습니다. 아끼지 말고 강화에 쓰세요.`;
    if (C.gods(S) < 2) return '신장은 한 판에 둘까지 세울 수 있습니다. 조합표에서 목표로 정해 두면 재료가 표시됩니다.';
    return time ? '착호갑사와 양만춘은 우두머리에게 특히 강합니다.' : '두목을 부르면 군관이나 엽전을 받아 빨리 세질 수 있습니다.';
  }
  function fresh(d = S.d) { const { auto, godAuto } = S; S = C.create((Math.random() * 1e9) | 0, d); S.auto = auto; S.godAuto = godAuto; speed = Math.min(2, speed); mode(''); sel = -1; toss = null; robbed = ''; $('toast').textContent = ''; $('toast').classList.remove('on'); fx = []; todo = []; blow.clear(); ending = 0; act.length = 0; born.length = 0; save(); }
  let dropAt = -1e9; const fromStart = () => $('start').classList.contains('on');
  $('veil').onclick = async e => {
    const m = e.target.closest('[data-d]'); if (m) { if (fromStart() && old() && dropAt < performance.now() - 4000) { dropAt = performance.now(); return toast('하던 판이 사라집니다. 한 번 더 누르면 새로 시작합니다.', 3400); } if (!await online()) return; if (!await leave()) return; return begin(+m.dataset.d); } const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'ads') return Ads.choose();
    if (b.dataset.a === 'rank') return ranks(); if (b.dataset.a === 'set') return options();
    if (b.dataset.a === 'google') { await account('google'); if (Account.me?.google) b.remove(); return; }
    if (b.dataset.a === 'cont') { if (!await online()) return; $('start').classList.remove('on'); Sound.play('up1'); }
    if (b.dataset.a === 'fast') { await watch(() => { S.fast = 1; speed = 3; toast('3배속을 열었습니다!', 1600); }); save(); }
    if (b.dataset.a === 'gift') { await watch(() => { C.gift(S); toast(`엽전 ${D.ad.coin}을 받았습니다!`, 1600); }); save(); }
    if (b.dataset.a === 'back') { const ok = await watch(() => { C.revive(S); ending = 0; flash = 1; after = false; toast('요괴를 몰아냈습니다!', 1800); }); if (!ok) return; save(); }
    if (b.dataset.a === 'slow') speed = 1;
    if (b.dataset.a === 'home') { save(); if (!await leave()) return; return home(); }
    if (b.dataset.a === 'new') { if (!await online()) return; if (!await leave()) return; fresh(); } $('veil').classList.remove('on'); paused = false;
  };
  // 목표로 모으던 재료를 쓰게 되면 한 번 더 눌러야 만든다
  addEventListener('pointerdown', e => { const b = e.target.closest?.('[data-s],[data-h]'); if (robbed && (b?.dataset.s || b?.dataset.h) !== robbed) robbed = ''; }, true); function rob(h) { if (!C.ready(S).includes(h)) return false; const l = C.robs(S, h); if (!l.length || robbed === h) { robbed = ''; return false; } robbed = h; const who = title(S.cells[l[0]]) + (l.length > 1 ? ` 등 ${l.length}명` : ''); toast(`목표 재료인 ${josa(who, '을', '를')} 씁니다. 한 번 더 누르면 만듭니다.`, 3600); return true; }
  $('soon').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; if (rob(b.dataset.s)) return; const r = C.craft(S, b.dataset.s); if (!r.err) { sel = -1; shine(r); return save(); } $('book').onclick(); $('r-' + b.dataset.s).scrollIntoView({ block: 'start' }); };
  $('book').onclick = () => open('book');
  $('shut').onclick = () => { $('sheet').classList.remove('on'); if ($('paper').dataset.t === 'set' && $('veil').classList.contains('on')) { if (fromStart()) pickMode(); else if (S.phase === 'play') $('pause').onclick(); } };
  $('sheet').onclick = e => { if (e.target === $('sheet')) return $('shut').onclick(); const ub = e.target.closest('[data-u]'); if (ub && ub.tagName === 'BUTTON') return account(ub.dataset.u); const t = e.target.closest('[data-aim]'); if (t) { C.aim(S, t.dataset.aim); const y = $('list').scrollTop; book(); $('list').scrollTop = y; return save(); } const b = e.target.closest('[data-h]'); if (!b || rob(b.dataset.h)) return; const r = C.craft(S, b.dataset.h); if (r.err) return; $('shut').onclick(); sel = -1; shine(r); save(); };
  const where = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - ox / dpr) / k, (e.clientY - r.top - oy / dpr) / k]; };
  cv.onpointerdown = e => { const [x, y] = where(e), i = cellAt(x, y); cv.setPointerCapture(e.pointerId); drag = { from: i, x, y, x0: x, y0: y, on: false }; };
  cv.onpointermove = e => { if (!drag) return; [drag.x, drag.y] = where(e); if (S.cells[drag.from] && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) * k > 6) { drag.on = true; sel = -1; } };
  cv.onpointercancel = () => { drag = null; };
  cv.onpointerup = e => {
    if (!drag) return; const d = drag; drag = null; const [x, y] = where(e), to = cellAt(x, y);
    if (!d.on) {
      const god = S.cells.findIndex((c, i) => { if (!c || c.g !== 4 || c.m < D.cool) return false; const [a, b] = cell(i), top = godTop(c, b + ch * .88); return i === to || (Math.abs(x - a - cw / 2) < 62 && y > top - 100 && y < top + 30); });
      if (god >= 0) { const r = C.cast(S, god); if (r.err === 'calm') toast('요괴가 나오면 쓸 수 있습니다.'); sel = -1; return save(); }
      if (sel >= 0 && S.cells[sel] && to >= 0 && !S.cells[to]) { C.move(S, sel, to); Coach.moved(); sel = -1; return save(); } sel = to === sel || to < 0 || !S.cells[to] ? -1 : to; return; }
    if (to < 0 || to === d.from) return; const r = C.merge(S, d.from, to); if (r.err) C.move(S, d.from, to); else shine(r); Coach.moved(); save();
  };
  // 규칙에서 온 소식을 효과로 바꾼다. 피해는 공격 그림이 닿는 순간에 보여 준다.
  const ROWS = ['arc', 'spr', 'can', 'hun', 'mon', 'sha'], HERO = Object.keys(D.heroes), blow = new Map();
  const later = (t, fn) => todo.push({ t: clock + t, fn }), room = () => fx.length < 170;
  function land(list, wait, from, big, row, w) {
    list.forEach(([a, b, id, n], i) => later(wait, () => {
      const f = S.foes.find(f => f.id === id), x = f ? f.p[0] : a, y = f ? f.p[1] : b, m = Math.hypot(a - from[0], b - from[1]) || 1; const was = blow.get(id); blow.set(id, { t: clock, w: was && clock - was.w < .35 ? was.w : clock, x: (a - from[0]) / m, y: (b - from[1]) / m });
      if (row >= 0 && (i < 2 || big) && room()) fx.push({ k: 'hit', n: 6 + row, a: x, b: y - 26, w, turn: (id % 7 - 3) * .2, t: 0, d: .28 });
      const old = fx.find(e => e.k === 'num' && e.id === id && e.t < .22); if (old) { old.n += n; old.big = old.big || big; } else if ((big || i < 1) && fx.filter(e => e.k === 'num').length < (big ? 6 : 4) && fx.every(e => e.k !== 'num' || Math.abs(e.a - x) > 170 || Math.abs(e.b - y) > 110)) fx.push({ k: 'num', id, n, big, a: Math.max(70, Math.min(1010, x)), b: y, t: 0, d: .6 });
    }));
  }
  // 맞은 요괴 가운데 서로 떨어진 몇 곳만 골라 크게 터뜨린다
  function spots(to, max, gap) { const o = []; for (const q of to) if (o.length < max && o.every(p => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap)) o.push(q); return o; }
  const SIDE = [[[0, 555], [1080, 555]], [[1010, 500], [1010, 1640]], [[1080, 1585], [0, 1585]], [[70, 1640], [70, 500]]];
  // 규칙 소식마다 어울리는 소리
  function hear(e) {
    if (e.e === 'shot') Sound.play(e.u); else if (e.e === 'boom') Sound.play('boom'); else if (e.e === 'skill') Sound.play(D.heroes[e.u].grade > 3 ? 'god' : 'skill'); else if (e.e === 'die') Sound.play(D.foes[e.k].boss ? 'fall' : 'die');
    else if (e.e === 'purse' || (e.e === 'prize' && e.k)) Sound.play('coin'); else if (e.e === 'mission') Sound.play('mission'); else if (e.e === 'round' && e.boss) Sound.play('warn'); else if (e.e === 'merge' && e.g === 1) Sound.play('up1'); else if (e.e === 'win') Sound.play('win'); else if (e.e === 'over') Sound.play('lose');
  }
  function news() {
    for (const q of todo) if (q.t <= clock) q.fn(); todo = todo.filter(q => q.t > clock);
    for (const e of S.ev) {
      hear(e);
      if (e.e === 'shot') {
        const at = C.center(e.cell), dx = e.aim[0] - at[0], dy = e.aim[1] - at[1], m = Math.hypot(dx, dy) || 1, row = ROWS.indexOf(e.u); act[e.cell] = { t: clock, flip: Math.abs(dx) > 30 ? dx < 0 : e.cell % D.cols > 2, x: dx / m, y: dy / m };
        const d = Math.min(.3, .08 + m / 2600) + (row === 2 ? .08 : 0), w = [78, 84, 90, 104, 116][e.g];
        for (const q of e.one ? [e.aim] : e.to) if (room()) fx.push({ k: 'fly', row, x: at[0] + dx / m * 40, y: at[1] - 10 + dy / m * 40, a: q[0], b: q[1] - 14, w, t: -.07, d });
        if (e.one && room()) fx.push({ k: 'hit', n: 6 + row, a: e.aim[0], b: e.aim[1] - 20, w: w * 1.8, t: -d - .07, d: .34 }); land(e.to, d + .07, at, false, e.one ? -1 : row, w * 1.1);
      } else if (e.e === 'in') { if (room()) fx.push({ k: 'hit', n: 21, back: 1, a: e.at[0], b: e.at[1], w: e.boss ? 340 : 130, t: 0, d: .4 }); }
      else if (e.e === 'die') {
        const boss = D.foes[e.k].boss, wait = .25, b = blow.get(e.f.id) || { x: 0, y: 0 }; blow.delete(e.f.id); fx.push({ k: 'ghost', f: e.f, wait, vx: b.x, vy: b.y, t: 0, d: wait + .2 }); fx.push({ k: 'hit', n: boss ? 22 : 21, a: e.at[0], b: e.at[1] - 10, w: boss ? 500 : 126, t: -wait - .06, d: boss ? .8 : .42 });
        if (boss) { shake = 12; if (!calm) flash = 1; if (!e.f.call) toast(`${josa(D.foes[e.k].name, '을', '를')} 물리쳤습니다!`, 1600); }
      } else if (e.e === 'boom') { const w = e.u ? .13 : 0; if (e.u && room()) fx.push({ k: 'fall', n: 24, a: e.at[0], b: e.at[1] - 40, w: 300, t: 0, d: w }); fx.push({ k: 'hit', n: 22, a: e.at[0], b: e.at[1] - 20, w: e.u ? 230 : 260, t: -w, d: .5 }); land(e.to, w + .08, e.at, true, -1, 0); shake = Math.max(shake, 5); }
      else if (e.e === 'merge') { if (e.g === 1) fx.push({ k: 'up', cell: e.cell, g: 1, t: 0, d: .4 }); else shine(e); }
      else if (e.e === 'prize') { if (S.pick) prize(); if (e.k) toast(`${josa(D.foes[e.k].name, '을', '를')} 잡았습니다!`, 1800); flash = 1; save(); }
      else if (e.e === 'purse') { toast(`${josa(D.foes[e.k].name, '을', '를')} 잡았습니다! 엽전 ${e.coin}`, 1800); save(); }
      else if (e.e === 'mission') { const m = D.missions.find(m => m.id === e.id); if (m.hint) Book.find(m.id); cheer.push(m); if (cheer.length === 1) hail(); if (!calm) flash = Math.max(flash, m.hint ? 1.2 : .5); save(); }
      else if (e.e === 'round') { if (e.n === D.rounds - 1) toast(`곧 ${josa(D.foes[D.bosses.at(-1)].name, '이', '가')} 옵니다. 신장 기술을 아껴 두세요`, 4000, true); else if (e.f) toast(`${e.n}라운드, ${D.traits[e.f].name}`, 1700); if (e.boss) { if (e.n === D.rounds) toast(`마지막 우두머리 ${D.foes[e.boss].name}! ${D.lastTime}초 안에 잡으면 이깁니다`, 4500, true); else toast(`${e.n}라운드, 우두머리 ${D.foes[e.boss].name}!`, 2200); shake = 6; } savedAt = -9; }
      else if (e.e === 'skill') {
        const h = D.heroes[e.u], q9 = HERO.indexOf(e.u), pic = q9 < 9 ? 12 + q9 : 15 + q9, row = q9, at = C.center(e.cell), aim = e.to[0] || [540, 555]; act[e.cell] = { t: clock, big: 1, flip: aim[0] < at[0], x: aim[0] < at[0] ? -1 : 1, y: 0 }; const top = h.grade === 4; if (fx.every(q => q.k !== 'name' || q.text !== h.skill)) fx.push({ k: 'name', cell: e.cell, text: h.skill, g: h.grade, t: 0, d: .9 }); if (top) { shake = Math.max(shake, 7); if (!calm) flash = Math.max(flash, .5); }
        const each = (max, gap, w, step = .05) => spots(e.to, max, gap).forEach(([a, b], i) => fx.push({ k: 'skill', n: pic, row, a, b: b - 10, w, flip: b > 1400 || a < 300, t: -step * i, d: .6 }));
        if (e.edge >= 0 && e.edge < 4) { const [p, q] = SIDE[e.edge], d = .42; fx.push({ k: 'rush', n: pic, x: p[0], y: p[1], a: q[0], b: q[1], w: 400, t: 0, d }); for (const t of e.to) land([t], d * Math.min(1, Math.hypot(t[0] - p[0], t[1] - p[1]) / 1080), p, true, e.u === 'lsg' ? 0 : 1, 120); }
        else {
          if (e.u === 'ggc') each(1, 0, 460); if (e.u === 'smd') { fx.push({ k: 'skill', n: pic, row, a: at[0], b: at[1], w: 380, t: 0, d: .7 }); for (const [a, b] of spots(e.to, 14, 60)) fx.push({ k: 'hit', n: 10, a, b, w: 170, t: -.12, d: .4 }); }
          if (e.u === 'juc') each(8, 170, 230); if (e.u === 'yss') each(5, 240, 320); if (e.u === 'ggt') each(6, 230, 300); if (e.u === 'ejm') each(5, 260, 320);
          if (e.u === 'ymc') for (const [a, b] of e.to) { fx.push({ k: 'bolt', n: pic, x: at[0], y: at[1] - 60, a, b: b - 30, w: 340, t: 0, d: .2 }); fx.push({ k: 'hit', n: 22, a, b: b - 30, w: 300, t: -.18, d: .5 }); }
          land(e.to, .16, at, true, -1, 0);
        }
      } else if (e.e === 'over' || e.e === 'win') { delete $('bottom').dataset.m; $('up').setAttribute('aria-pressed', false); $('bottom').inert = true; sel = -1; ending = performance.now() + 1000; shake = 10; save(); }
    }
    S.ev.length = 0; if (blow.size > 300) blow.clear(); if (face.size > 300) face.clear();
  }

  // 길과 칸이 위쪽 판 아래로 꼭 다 보이게 맞춘다. 남는 위쪽은 담장과 하늘이 채운다
  function fit() { const r = $('stage').getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); k = Math.min(r.width / W, (r.height - $('hud').offsetHeight - 14) / (ROAD[1] - ROAD[0])); small.clear(); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; ox = (r.width / 2 - W / 2 * k) * dpr; oy = (r.height - LOW * k) * dpr; lid = ($('hud').offsetHeight - oy / dpr) / k + 44; $('stage').style.setProperty('--wall', (oy / dpr + 1462 * k) + 'px'); } // --wall: 알림이 뜨는 아래쪽 돌담. lid: 위쪽 줄 바로 아래. 피해 숫자는 여기까지만 올라간다
  // 짚어 줄 곳의 자리. 칸 번호면 그 칸, 글자면 그 단추
  function spot(q) { const a = $('app').getBoundingClientRect(); if (typeof q === 'number') { if (q < 0) return null; const [x, y] = cell(q), r = cv.getBoundingClientRect(); return { x: r.left - a.left + ox / dpr + x * k, y: r.top - a.top + oy / dpr + y * k, w: cw * k, h: ch * k }; } const e = document.querySelector(q); if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const stop = paused || Net.down || $('sheet').classList.contains('on');
    if (!stop) {
      clock += dt; flash = Math.max(0, flash - dt * 3.5); shake = Math.max(0, shake - dt * 18);
      acc += dt * speed; while (acc >= 1 / 40) { C.step(S, 1 / 40); acc -= 1 / 40; }
      for (const e of fx) e.t += dt * (speed > 1 ? 1.35 : 1); news(); fx = fx.filter(e => e.t < e.d); if (S.phase === 'play' && clock - savedAt > 5) save();
    }
    paint(); words(); if (stop) Coach.hide(); else Coach.tick(S, dt, spot); if (toastEnd && now > toastEnd) { toastEnd = 0; $('toast').classList.remove('on'); }
    if (ending && now > ending) { ending = 0; result(S.phase === 'win'); }
    requestAnimationFrame(loop);
  }
  // 도감과 설정도 같은 창을 쓴다
  const show = (t, name, h) => { ranks.turn = null; $('paper').dataset.t = t; $('title').textContent = name; $('list').innerHTML = h; for (const c of $('list').querySelectorAll('canvas')) portrait(c, { u: c.dataset.u, g: +c.dataset.g }); $('sheet').classList.add('on'); press(t); };
  function dex() {
    const l = Object.keys(D.heroes), hid = D.missions.filter(m => m.hint), row = h => { const o = D.heroes[h], n = Book.made(h); return `<article class="dx${n ? '' : ' no'}"><span class="who"><canvas data-u="${h}" data-g="${o.grade}"></canvas><b>${o.name}</b></span><span class="cnt">${n ? n + '번' : '아직'}</span><p>${n ? o.story : '한 번 만들면 이야기가 열립니다.'}</p></article>`; }, part = g => l.filter(h => D.heroes[h].grade === g).map(row).join('');
    show('dex', '', `<h3>장수와 신장 <small>${l.filter(h => Book.made(h)).length}/${l.length}</small></h3>${part(4)}${part(3)}<h3>숨은 미션 <small>${hid.filter(m => Book.has(m.id)).length}/${hid.length}</small></h3>` + hid.map(m => `<article class="qs"><span class="nm"><b>${Book.has(m.id) ? m.name : '???'}</b><small>${Book.has(m.id) ? m.text : m.hint}</small></span></article>`).join('')); $('list').scrollTop = 0;
  }
  function options() {
    const u = Account.me, sw = (k, on, t) => `<label class="opt"><input type="checkbox" data-k="${k}"${on ? ' checked' : ''}>${t}</label>`;
    show('set', '설정', `${sw('snd', Sound.on, '소리')}${sw('mauto', S.auto, '같은 병사 자동으로 합치기')}${sw('gauto', S.godAuto, '신장 기술 자동으로 쓰기')}<h3>계정</h3><p class="ac">${esc(Rank.name)}<br><small>${!Account.app ? '구글 로그인은 앱에서 됩니다.' : u?.google ? esc(u.mail || '구글 계정') + '에 저장 중' : '게스트입니다. 앱을 지우면 기록도 사라집니다.'}</small></p>${Account.app ? `<div class="acts">${u?.google ? '<button data-u="out">로그아웃</button>' : '<button data-u="google">구글로 로그인</button>'}<button data-u="del">계정과 기록 지우기</button></div>` : ''}${Ads.store ? '<div class="acts"><button data-u="star">별점 남기기</button></div>' : ''}<h3>하는 법</h3><div class="how">${HOW}</div><p class="links">${Ads.links()}</p>`);
  }
  let sureDel = 0, working = false;
  async function account(k) {
    if (k === 'star') return Ads.store();
    if (working) return; if (k === 'del' && Date.now() - sureDel > 5000) { sureDel = Date.now(); return toast('되돌릴 수 없습니다. 지우려면 한 번 더 누르세요.', 3000); }
    working = true; toast({ google: '구글에 연결하는 중입니다.', out: '저장하고 로그아웃합니다.', del: '지우는 중입니다.' }[k], 20000);
    try { if (k === 'google') toast(await Account.google() ? '로그인했습니다. 기록을 저장합니다.' : '로그인을 그만뒀습니다.', 2000); if (k === 'out') { await Account.out(); toast('로그아웃했습니다.'); } if (k === 'del') { await Account.remove(); toast('모두 지웠습니다.'); } } catch { toast('연결이 안 됩니다. 잠시 뒤에 다시 해 보세요.', 2400); }
    working = false; if ($('sheet').classList.contains('on') && $('paper').dataset.t === 'set') options();
  }
  $('list').onchange = e => { const k = e.target.dataset.k; if (k === 'snd') Sound.set(e.target.checked); if (k === 'mauto') { S.auto = e.target.checked; save(); } if (k === 'gauto') { S.godAuto = e.target.checked; save(); } };
  // 시작 화면. 하던 판이 있으면 이어 하기가 먼저 나온다
  function home() {
    paused = true; $('veil').classList.remove('on'); $('start').querySelector('.menu').innerHTML = '<button data-g="play">시작하기</button>'; $('start').classList.add('on');
  }
  $('start').onclick = e => { if (e.target.closest('[data-g]')) pickMode(); };
  // 시작하기를 누르면 나오는 창. 하던 판이 있으면 이어 하기가 맨 위에 온다
  const old = () => S.phase === 'play' && S.round > 0;
  function pickMode() { card(`${old() ? `<h2>${D.modes[S.d].name} ${S.round}라운드</h2><button data-a="cont">이어 하기</button><h2 class="new">새로 하기</h2>` : '<h2>난이도</h2>'}<div class="modes">${D.modes.map((m, i) => { const o = Book.open(i); return `<button data-d="${i}"${o ? '' : ' disabled'} style="background-image:url(${m.map}.webp)"><b>${m.name}</b><small>${!o ? `${D.modes[i - 1].name} 이기면 열림` : Book.won >= i ? '이김' : ''}</small></button>`; }).join('')}</div><div class="subs"><button data-a="rank">순위표</button><button data-a="set">설정</button><button data-a="home">뒤로</button></div>`); }
  // 연결을 묻는 동안 두 번 눌려도 한 번만 시작한다
  let asking = false; async function online() { if (asking) return false; asking = true; try { return await Net.need(); } finally { asking = false; } }
  function begin(d) { fresh(d); $('start').classList.remove('on'); $('veil').classList.remove('on'); Sound.play('up1'); paused = false; }
  function boot(data) {
    let t = data && data.saved; if (!t) try { t = localStorage.getItem(KEY); } catch {}
    const old = t && C.restore(t); S = old || C.create((Math.random() * 1e9) | 0); if (S.pick) prize();
    if (data && data.saved && old) paused = false; else home();
    const login = () => { if (Account.app) Account.open().then(() => Account.sync()).catch(() => {}); };
    // 광고와 계정은 연결된 것을 확인한 뒤에 부르고, 끊겼다 이어지면 다시 부른다
    Net.start({ playing: () => S.phase === 'play' && !paused, warn: () => toast('인터넷이 끊겼습니다. 연결을 확인해 주세요.', 2600), block: save, open: () => { if (S.phase === 'play' && !paused && clock > 0) $('pause').onclick(); login(); Ads.start(); } }); document.addEventListener('visibilitychange', () => { if (document.hidden && S.phase === 'play') { save(); if (!paused) $('pause').onclick(); } });
    const ro = new ResizeObserver(fit); ro.observe($('stage')); fit(); requestAnimationFrame(loop);
  }
  const load = (n, src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { pics[n] = i; ok(); }; i.onerror = no; i.src = src; });
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ saved: S && S.phase === 'play' ? text() : null }));
  document.fonts?.load('20px Jua', '요괴 0123'); Promise.all([load('units', 'units.webp'), ...D.modes.map(m => load(m.map, m.map + '.webp')), load('attack', 'attack.webp'), ...['stick', 'buff', 'bubble', 'slot_on', 'ring_0', 'ring_1', 'ring_2', 'ring_3', 'ring_4'].map(n => load(n, 'u_' + n + '.webp')), load('foes', 'mobs.webp'), load('heroes', 'heroes.webp')]).then(() => { if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {}); }, () => toast('그림을 불러오지 못했습니다. 새로고침해 주세요.', 1e9));
  window.__game = { get S() { return S; }, get k() { return k; }, get off() { return [ox / dpr, oy / dpr]; }, set speed(v) { speed = v; }, cell, cw, ch }; // 자동 시험용
}
