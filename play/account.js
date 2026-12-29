// 계정. 앱을 켜면 게스트로 시작하고, 구글로 로그인하면 기록이 서버에 남는다. 로그인 자체는 앱(app/src/account.js)이 맡는다
const Account = (() => {
  const app = window.NativeAccount, ROOT = 'projects/dosung-47fe1/databases/(default)/documents', API = 'https://firestore.googleapis.com/v1/', wait = (p, ms = 10000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('time')), ms))]);
  let me = null, opening = null, line = null; // me: { id, google, mail }
  const open = () => me ? Promise.resolve(me) : opening ??= wait(app.open(), 15000).then(u => me = u).finally(() => { opening = null; });
  const head = async t => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + (t || await app.token()) });
  const ask = async (method, path, body, t) => { const r = await wait(fetch(API + path, { method, headers: await head(t), body: body && JSON.stringify(body) })); if (r.status === 404) return null; if (!r.ok) throw Error(r.status); return r.json(); };
  const box = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }]));
  const unbox = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.integerValue !== undefined ? +v.integerValue : v.stringValue]));
  const db = {
    put: (path, d) => ask('POST', ROOT + ':commit', { writes: [{ update: { name: ROOT + '/' + path, fields: box(d) }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }] }),
    get: async path => { const r = await ask('GET', ROOT + '/' + path); return r && unbox(r.fields); }, del: (path, t) => ask('DELETE', ROOT + '/' + path, null, t),
    list: async (name, by, n) => (await ask('POST', ROOT + ':runQuery', { structuredQuery: { from: [{ collectionId: name }], orderBy: [{ field: { fieldPath: by }, direction: 'DESCENDING' }], limit: n } })).filter(q => q.document).map(q => [q.document.name.split('/').pop(), unbox(q.document.fields)]),
  };
  // 서버 것과 휴대폰 것을 합쳐 양쪽에 남긴다. 최고 기록은 높은 쪽, 도감과 미션은 모두 모은다
  async function sync() {
    if (!app) return; const u = await open(); if (!u.google) return;
    const far = await db.get('users/' + u.id); if (far) try { Book.merge(JSON.parse(far.data)); } catch {}
    const now = JSON.stringify(Book.data()); if (!far || far.data !== now) await db.put('users/' + u.id, { data: now }); if (Rank.best) await Rank.push().catch(() => {});
  }
  let timer; return {
    app: !!app, open, db, get me() { return me; }, sync: () => line = (line || Promise.resolve()).catch(() => {}).then(sync),
    later() { if (!app) return; clearTimeout(timer); timer = setTimeout(() => this.sync().catch(() => {}), 1500); },
    // 게스트 기록을 구글 계정에 붙인다. 이미 쓰던 구글 계정이면 그 계정으로 옮겨 가 기록을 합친다
    async google() {
      const old = await open().catch(() => null), t = old && await app.token().catch(() => null), u = await app.google(); if (!u) return false; me = u;
      if (old && old.id !== u.id && !old.google && t) { await db.del('rank/' + old.id, t).catch(() => {}); app.drop(t).catch(() => {}); }
      await this.sync(); return true;
    },
    async out() { await this.sync(); await app.out(); me = null; Book.clear(); await open().catch(() => {}); },
    async remove() { const u = await open(); await db.del('rank/' + u.id); await db.del('users/' + u.id); await app.remove(); me = null; Book.clear(); await open().catch(() => {}); },
  };
})();
