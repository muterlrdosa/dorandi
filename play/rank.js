// 순위표. 기록은 사람마다 가장 잘한 한 판만 남긴다.
// 저장하는 곳: 시험판은 이 페이지의 저장소(claude db), 앱은 Firebase(account.js). 둘 다 없으면 내 기록만 보인다.
const Rank = (() => {
  const KEY = 'dosung-rank', okName = v => /^[가-힣A-Za-z0-9_][가-힣A-Za-z0-9 _]{0,7}$/.test(v);
  const fresh = () => ({ n: '수문장' + (1000 + Math.random() * 9000 | 0), best: null }); let me = fresh();
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && okName(o.n)) me = o; } catch {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch {} };
  const wait = (p, ms = 10000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('time')), ms))]);
  // 남이 올린 값이므로 모양이 맞는 것만 쓴다
  const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
  const clean = (id, d) => d && okName(d.n) && Number.isInteger(d.s) && d.s > 0 ? { id, n: d.n, s: d.s, d: int(d.d, 3), r: int(d.r, DATA.rounds), w: int(d.w, 1), t: int(d.t, 9999), k: int(d.k, 99999), b: int(d.b, 1), h: String(d.h || '').split('.').filter(h => Object.hasOwn(DATA.heroes, h)).slice(0, 3) } : null;

  async function page() { // 시험판: 이 페이지의 저장소
    const c = window.claude; if (!c?.use) return null; const [db, user] = await wait(Promise.all([c.use('db'), c.use('user')])); const id = db && user && await user.id(); if (!id) return null;
    return { id, put: d => db.doc('rank/' + id).set(d), top: async () => (await db.collection('rank').orderBy('s', 'desc').limit(50).get()).docs.map(q => clean(q.id, q.data())) };
  }
  async function fire() { // 앱: 게스트나 구글 계정으로 Firebase에 올린다
    const u = await Account.open(); return { id: u.id, put: d => Account.db.put('rank/' + u.id, d), top: async () => (await Account.db.list('rank', 's', 50)).map(([id, d]) => clean(id, d)) };
  }
  let line = null;
  const net = () => Account.app ? fire() : line ??= page().catch(e => { line = null; throw e; });
  const send = async () => { const l = await net(); if (l && me.best) await wait(l.put({ n: me.n, ...me.best })); };
  return {
    okName, get name() { return me.n; }, get best() { return me.best; },
    // 한 판이 끝날 때. 내 최고 기록이면 true
    done(b) { if (me.best && me.best.s >= b.s) return false; me.best = b; keep(); send().catch(() => {}); Account.later(); return true; },
    async rename(n) { me.n = n; keep(); Account.later(); await send(); }, push: send,
    // 서버에 있던 이름과 기록을 받아들인다. 손대지 않은 처음 이름이면 서버 이름을 쓴다
    merge(n, b) { if (okName(n) && /^수문장\d{4}$/.test(me.n)) me.n = n; const c = b && clean('', { n: me.n, ...b }); if (c && (!me.best || c.s > me.best.s)) me.best = { d: c.d, s: c.s, r: c.r, w: c.w, t: c.t, k: c.k, b: c.b, h: c.h.join('.') }; keep(); }, clear() { me = fresh(); keep(); },
    // 순위 목록. 저장소가 없으면 null, 연결이 안 되면 던진다
    async top() { const l = await net(); if (!l) return null; if (me.best) await send().catch(() => {}); return { id: l.id, list: (await wait(l.top())).filter(Boolean) }; },
    mine: () => me.best && clean('', { n: me.n, ...me.best }),
  };
})();
