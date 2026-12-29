// 소리. 파일 없이 그때그때 만들어 낸다. 처음 화면을 누른 뒤부터 난다
const Sound = (() => {
  let ctx, out, hiss, on = true; const last = {}; try { on = localStorage.getItem('dosung-sound') !== 'off'; } catch {}
  function open(c) { // 소리가 겹쳐도 찢어지지 않게 끝에서 눌러 준다
    ctx = c; const z = c.createDynamicsCompressor(); z.threshold.value = -16; z.ratio.value = 8; out = c.createGain(); out.gain.value = 1.9; out.connect(z); const last = c.createGain(); last.gain.value = .7; z.connect(last); last.connect(c.destination);
    hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const env = (v, at, d) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + d); g.connect(out); return g; };
  // 음 하나. f에서 h로 미끄러진다
  function tone(f, h, d, v, wait = 0, type = 'triangle') { const at = ctx.currentTime + wait, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(h, at + d); o.connect(env(v, at, d)); o.start(at); o.stop(at + d + .02); }
  // 바람, 쇳소리, 폭발처럼 음이 없는 소리
  function rush(f, h, d, v, wait = 0, type = 'bandpass', q = 1) { const at = ctx.currentTime + wait, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = hiss; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(h, at + d); s.connect(b); b.connect(env(v, at, d)); s.start(at, Math.random() * .5); s.stop(at + d + .02); }
  const drum = (v, wait = 0) => { tone(150, 55, .28, v, wait, 'sine'); rush(900, 300, .05, v * .4, wait, 'lowpass'); }; // 북
  const wood = (v, wait = 0, f = 900) => { tone(f, f * .8, .06, v, wait); rush(f * 2, f * 1.5, .03, v * .5, wait); };       // 나무
  const bell = (f, d, v, wait = 0) => { tone(f, f * .995, d, v, wait, 'sine'); tone(f * 2.76, f * 2.75, d * .5, v * .35, wait, 'sine'); }; // 종
  const tune = (l, gap, d, v) => l.forEach((f, i) => tone(f, f, d, v, i * gap));
  const S = {
    arc: () => rush(3200, 1400, .09, .3), spr: () => rush(2200, 3600, .08, .3), can: () => { tone(130, 50, .16, .2, 0, 'sine'); rush(700, 200, .1, .12, 0, 'lowpass'); }, hun: () => rush(4200, 1800, .11, .35, 0, 'bandpass', 3), mon: () => bell(1250, .14, .05), sha: () => tone(620, 980, .11, .05, 0, 'sine'),
    draw: () => { wood(.2, 0, 700); tone(520, 780, .1, .14, .03); }, up1: () => tune([523, 784], .06, .13, .17), up2: () => { tune([523, 659, 988], .07, .2, .18); }, up3: () => { drum(.5); tune([392, 523, 659, 784], .08, .32, .2); }, up4: () => { drum(.6); drum(.6, .16); bell(196, 1.4, .25, .3); tune([392, 523, 659, 784, 1047], .1, .5, .2); },
    skill: () => { rush(500, 2600, .22, .16); drum(.25, .1); }, god: () => { drum(.6); rush(300, 3200, .4, .26); bell(147, 1, .22); }, boom: () => { tone(110, 38, .35, .3, 0, 'sine'); rush(1200, 150, .3, .22, 0, 'lowpass'); }, die: () => tone(300, 130, .09, .08), fall: () => { drum(.7); drum(.6, .14); rush(1500, 90, .7, .35, 0, 'lowpass'); },
    warn: () => { drum(.6); drum(.6, .22); drum(.7, .44); tone(98, 92, .8, .16, .44, 'sawtooth'); }, coin: () => { bell(1568, .18, .11); bell(2093, .3, .11, .07); }, mission: () => { tune([587, 784, 988, 1175], .09, .28, .17); bell(1568, .6, .08, .36); }, upgrade: () => { bell(880, .14, .12); bell(1175, .22, .12, .06); },
    toss: () => { rush(600, 1800, .3, .1); [.3, .42, .5, .62, .7].forEach((t, i) => wood(.28, t, 760 + i * 90)); }, tick: () => wood(.12, 0, 600), no: () => tone(190, 150, .12, .12), win: () => { drum(.6); tune([392, 523, 659, 784, 659, 784, 1047], .15, .5, .2); bell(262, 2, .2, .9); }, lose: () => { bell(110, 2.4, .35); tune([330, 294, 247, 196], .26, .5, .15); },
  }, REST = { arc: .09, spr: .11, can: .14, hun: .11, mon: .16, sha: .16, die: .07, boom: .09, skill: .3 }; // 같은 소리가 이보다 잦으면 거른다
  const unlock = () => { if (!on) return; if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; open(new A()); } if (ctx.state === 'suspended') ctx.resume(); };
  addEventListener('pointerdown', unlock, true); addEventListener('pointerup', unlock, true);
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume(); });
  return {
    get on() { return on; }, names: Object.keys(S), open, play(n) { if (!on || !ctx || ctx.state === 'suspended' || !S[n]) return; const t = ctx.currentTime; if (t - (last[n] ?? -9) < (REST[n] || .03)) return; last[n] = t; S[n](); },
    raw: n => S[n](), set(v) { on = v; try { localStorage.setItem('dosung-sound', v ? 'on' : 'off'); } catch {} if (v) unlock(); else ctx?.suspend(); }, hush(v) { if (ctx) v ? ctx.suspend() : on && ctx.resume(); },
  };
})();
