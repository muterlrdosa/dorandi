// 처음 하는 사람에게 할 때가 된 것만 하나씩 짚어 준다. 한 번 본 것은 다시 안 나온다
const Coach = (() => {
  const KEY = 'dosung-coach', el = document.getElementById('coach'), ring = document.getElementById('ring'); let done; try { done = JSON.parse(localStorage.getItem(KEY)) || []; } catch { done = []; }
  // [이름, 언제, 어디를(선택자 또는 칸 번호), 말, 언제까지(없으면 초)]
  const C = Core, D = DATA, n = S => S.cells.filter(Boolean).length; let base = 0, now = null, t = 0, rest = 0;
  const LIST = [
    ['draw', S => n(S) < 5, '#draw', '병사를 뽑으세요. 같은 병사 둘은 저절로 합쳐집니다.', S => n(S) >= 5 || S.coin < C.cost(S)],
    ['rule', S => S.round >= 1 && n(S) >= 4 && S.round < 5, '#pile', `요괴가 ${D.limit}마리 쌓이면 집니다. ${D.rounds}라운드 ${D.foes[D.bosses.at(-1)].name}를 잡으면 이깁니다.`, 6],
    ['move', S => S.round >= 1 && S.round < 30 && n(S) >= 5, S => S.cells.findIndex(c => c && c.g < 3), '병사를 끌어 보세요. 별이 뜨는 칸이 길에 가장 잘 닿습니다.', 9],
    ['goal', S => S.round >= 2 && !S.goal.length, '#soon button:nth-child(2)', '원하는 장수 카드를 누르고 목표로 정하세요. 합칠 때 그 재료가 잘 나옵니다.', S => S.goal.length > 0 || S.round > 4],
    ['card', S => S.round >= 1 && document.querySelector('#soon .ok'), '#soon .ok', '재료 셋이 모였습니다. 초록 카드를 누르면 장수가 나옵니다.', S => S.cells.some(c => c && c.g > 2)],
    ['aid', S => S.cells.some(c => c && c.g === 3), S => S.cells.findIndex(c => c && c.g === 3), '장수 둘레 여덟 칸에 선 병사는 훨씬 세집니다.', 6],
    ['ups', S => S.round >= 3 && S.up[0] + S.up[1] + S.up[2] === 0 && S.coin >= 25, '#up', '엽전이 남으면 강화하세요. 공격력이 오릅니다.', 6],
    ['pile', S => C.pile(S) >= 35, '#pile', `요괴가 ${D.limit}마리 쌓이면 집니다.`, 5],
    ['yut', S => S.round >= 5 && !S.yn && S.coin >= C.yutCost(S) && n(S) < C.N, '#yut', '도는 졸병, 개는 정예, 걸과 윷은 군관, 모는 장수입니다. 윷과 모는 한 번 더 던집니다.', 7],
    ['full', S => n(S) === C.N && C.net(S) >= 0, '#draw', '칸이 꽉 찼습니다. 가장 약한 병사를 팔고 그 자리에 새로 뽑습니다.', 6],
    ['call', S => S.round >= 7 && !C.callIn(S) && C.pile(S) < 20, '#call', '여유가 있으면 두목을 부르세요. 잡으면 보상을 받습니다.', 6],
    ['god', S => S.cells.some(c => c && c.g === 4 && c.m >= D.cool) && !S.godAuto && S.foes.length > 3, S => S.cells.findIndex(c => c && c.g === 4 && c.m >= D.cool), '번개가 뜬 신장을 누르면 기술을 씁니다.', 7],
  ];
  const hide = () => { el.classList.remove('on'); ring.classList.remove('on'); };
  return {
    // box: 고른 곳의 화면 자리를 돌려주는 함수. 화면이 멈춰 있으면 부르지 않는다
    tick(S, dt, box) {
      if (S.round >= D.rounds) return hide(); // 마지막 싸움은 가리지 않는다
      if (now) { t += dt; const end = now[4]; if (typeof end === 'function' ? end(S) || t > 25 : t > end) { done.push(now[0]); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch {} now = null; rest = 1.5; return hide(); } }
      else { if ((rest -= dt) > 0) return; now = LIST.find(l => !done.includes(l[0]) && l[1](S)) || null; if (!now) { rest = .5; return; } t = 0; el.textContent = now[3]; }
      const r = box(typeof now[2] === 'function' ? now[2](S) : now[2]); if (!r) return hide(); const W = el.parentNode.clientWidth, w = el.offsetWidth, h = el.offsetHeight, up = r.y > h + 60; base = document.getElementById('bottom').offsetTop + 8;
      ring.style.cssText = `left:${r.x - 4}px;top:${r.y - 4}px;width:${r.w + 8}px;height:${r.h + 8}px`; const x = Math.max(8, Math.min(W - w - 8, r.x + r.w / 2 - w / 2)); el.style.left = x + 'px'; el.style.top = (up ? Math.min(r.y, base) - h - 16 : r.y + r.h + 16) + 'px'; el.classList.toggle('far', up && r.y > base + 20); el.style.setProperty('--ax', Math.max(18, Math.min(w - 18, r.x + r.w / 2 - x)) + 'px'); el.classList.toggle('low', !up); el.classList.add('on'); ring.classList.add('on');
    }, hide, moved() { if (now && now[0] === 'move') t = 99; },
  };
})();
