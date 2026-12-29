// 휴대폰에 남는 내 자료: 도감(만든 횟수), 찾은 숨은 미션. 이름과 최고 기록은 rank.js가 갖고 있다
const Book = (() => {
  const read = (k, or) => { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let made = {}, found = [], won = -1; const wins = v => { if (Number.isInteger(v) && v > won && v < DATA.modes.length) won = v; }; const tidy = (m, f) => { for (const h in DATA.heroes) if (m && Number.isInteger(m[h]) && m[h] > 0) made[h] = Math.max(made[h] || 0, Math.min(99999, m[h])); for (const m of DATA.missions) if (Array.isArray(f) && m.hint && f.includes(m.id) && !found.includes(m.id)) found.push(m.id); };
  tidy(read('dosung-made', {}), read('dosung-found', [])); wins(read('dosung-won', -1)); const keep = () => { write('dosung-made', made); write('dosung-found', found); write('dosung-won', won); };
  return {
    made: h => made[h] || 0, has: id => found.includes(id),
    add(h) { made[h] = (made[h] || 0) + 1; keep(); Account.later(); return made[h] === 1; }, find(id) { if (found.includes(id)) return false; found.push(id); keep(); Account.later(); return true; },
    get won() { return won; }, open: d => d < 2 || won >= d - 1, win(d) { const first = d > won; wins(d); keep(); Account.later(); return first; },
    data: () => ({ won, n: Rank.name, best: Rank.best, made, found }), merge(o) { if (!o || typeof o !== 'object') return; tidy(o.made, o.found); wins(o.won); keep(); Rank.merge(o.n, o.best); }, clear() { made = {}; found = []; won = -1; keep(); Rank.clear(); },
  };
})();
