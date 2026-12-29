// 인터넷 확인. 앱에서만 켠다. 광고로 버는 게임이라 연결이 없으면 새 판을 막고, 하던 판은 30초까지 봐준 뒤 멈춘다
const Net = (() => {
  const on = !!window.NativeAds, box = document.getElementById('net'), GRACE = 30, URLS = ['https://www.gstatic.com/generate_204', 'https://firestore.googleapis.com/'];
  let lost = 0, okAt = -1e9, triedAt = -1e9, down = false, asking = null, hook = {}; const now = () => performance.now();
  const ping = u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 5000); return fetch(u, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: c.signal }).finally(() => clearTimeout(t)); };
  // 한 곳이라도 답하면 연결된 것이다. 와이파이만 잡히고 인터넷이 안 되는 경우도 걸러진다
  const reach = () => navigator.onLine === false ? Promise.resolve(false) : Promise.any(URLS.map(ping)).then(() => true, () => false);
  function check() {
    return asking ??= reach().then(ok => {
      asking = null; triedAt = now();
      if (ok) { lost = 0; okAt = now(); if (down) open(); return true; }
      if (!lost) { lost = now(); if (hook.playing()) hook.warn(); }
      if (!down && hook.playing() && now() - lost > GRACE * 1000) block(true);
      return false;
    });
  }
  function block(mid) { down = true; box.querySelector('p').textContent = mid ? '연결이 끊겨 멈췄습니다. 하던 판은 저장했습니다. 연결되면 이어서 합니다.' : '와이파이나 데이터를 켜고 다시 시도해 주세요.'; box.classList.add('on'); if (mid) hook.block(); }
  function open() { down = false; box.classList.remove('on'); hook.open(); }
  box.querySelector('button').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = '확인하는 중'; await check(); b.disabled = false; b.textContent = '다시 시도'; };
  return {
    get down() { return down; },
    // playing: 지금 싸우는 중인지, warn: 막 끊겼을 때, block: 멈출 때, open: 다시 이어질 때
    async start(h) {
      hook = h; if (!on) return hook.open();
      addEventListener('offline', check); addEventListener('online', check); document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (!down) lost = 0; check(); } });
      setInterval(() => { if (!document.hidden && (down || hook.playing()) && now() - triedAt > (down || lost ? 3000 : 15000)) check(); }, 1000);
      if (await check()) hook.open(); else block(false);
    },
    // 판을 시작하기 전에 묻는다. 방금 확인했으면 기다리지 않는다
    async need() { if (!on || (!lost && now() - okAt < 15000)) return true; const ok = await check(); if (!ok) block(false); return ok; },
  };
})();
