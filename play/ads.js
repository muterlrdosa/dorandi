// 광고. 앱에서는 앱이 넣어 주는 window.NativeAds(app/src/native.js)를 쓰고, 웹 시험판에서는 자리만 보여 준다.
const Ads = (() => {
  const app = window.NativeAds, $ = id => document.getElementById(id), size = h => document.documentElement.style.setProperty('--ad', h + 'px');
  const GAP = 10 * 60000, get = k => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let busy = false;
  // 웹 시험판: 광고 대신 5초 기다리는 화면. 중간에 닫으면 보상이 없다
  function fake() {
    return new Promise(done => {
      const v = document.createElement('div'); let n = 5; v.id = 'fakead'; v.innerHTML = '<p>광고가 나오는 자리입니다<br><small>실제 앱에서는 최대 30초 광고가 나옵니다</small></p><b></b><button>닫기</button>'; document.body.append(v);
      const b = v.querySelector('b'), show = () => { b.textContent = n ? n + '초' : '보상을 받습니다'; }, t = setInterval(() => { n--; show(); if (n < 0) end(true); }, 1000), end = ok => { clearInterval(t); v.remove(); done(ok); };
      show(); v.querySelector('button').onclick = () => end(n <= 0);
    });
  }
  return {
    test: !app,
    // 일시정지 창에 붙는 개인정보 줄. 앱에서만 나온다
    links() { return app ? (app.privacyUrl ? `<a href="${app.privacyUrl}" target="_blank">개인정보처리방침</a>` : '') + (app.options ? '<a data-a="ads">광고 동의 다시 고르기</a>' : '') : ''; },
    choose() { app?.choose().catch(() => {}); },
    async start() { if (app) return app.start(size).catch(() => size(0)); size(50); $('banner').textContent = '광고 자리 (앱에서는 배너 광고)'; },
    // 판이 끝날 때마다 센다. 처음 한 판은 전면 광고가 없다
    ended() { set('dosung-played', get('dosung-played') + 1); }, prep() { app?.ready?.().catch(() => {}); },
    // 결과를 보고 넘어갈 때의 전면 광고. 앞의 광고에서 10분이 안 지났으면 건너뛴다
    async between() {
      const gone = Date.now() - get('dosung-ad'); if (!app || busy || get('dosung-played') < 2 || (gone >= 0 && gone < GAP)) return; busy = true;
      try { if (await app.between()) set('dosung-ad', Date.now()); } catch {} finally { busy = false; }
    },
    // 별점 창은 10라운드를 넘긴 첫 판 뒤에 한 번만 부르고 닫힐 때까지 기다린다. 불렀으면 true
    async review(round) { const s = window.NativeStore; if (!s || round < 10 || get('dosung-review')) return false; set('dosung-review', 1); await Promise.race([s.review().catch(() => {}), new Promise(r => setTimeout(r, 20000))]); return true; },
    store: window.NativeStore ? () => window.NativeStore.page() : null,
    // 끝까지 봤으면 true, 닫았으면 false, 광고를 못 불러왔으면 null, 이미 트는 중이면 undefined
    async reward() { if (busy) return; busy = true; try { const ok = app ? await app.reward() : await fake(); if (ok !== null) set('dosung-ad', Date.now()); return ok; } catch { return null; } finally { busy = false; } },
  };
})();
