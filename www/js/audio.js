// ============================================================
// Efeitos sonoros sintetizados (WebAudio) — sem arquivos externos
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});
  let ctx = null;
  let master = null;
  const last = {};

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slide, delay) {
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
    g.gain.setValueAtTime(vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, hp, delay) {
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp || 800;
    const g = ctx.createGain();
    g.gain.value = vol || 0.3;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
  }

  const SFX = {
    tap: () => tone(660, 0.06, 'square', 0.12),
    summon: () => {
      tone(440, 0.08, 'triangle', 0.25);
      tone(660, 0.08, 'triangle', 0.25, null, 0.06);
      tone(880, 0.12, 'triangle', 0.25, null, 0.12);
    },
    merge: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'square', 0.16, null, i * 0.06));
    },
    emblem: () => {
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.25, 'triangle', 0.25, null, i * 0.09));
    },
    warrior: () => noise(0.08, 0.18, 1500),
    rogue: () => {
      noise(0.05, 0.12, 3000);
      tone(1200, 0.06, 'sawtooth', 0.06, 0.5);
    },
    archer: () => tone(900, 0.05, 'triangle', 0.08, 0.6),
    mage: () => tone(300, 0.15, 'sine', 0.14, 2.5),
    kill: () => tone(220, 0.1, 'square', 0.1, 0.5),
    leak: () => {
      tone(160, 0.25, 'sawtooth', 0.25, 0.5);
      noise(0.2, 0.2, 200);
    },
    wave: () => {
      tone(392, 0.15, 'square', 0.18);
      tone(523, 0.25, 'square', 0.18, null, 0.15);
    },
    boss: () => {
      tone(110, 0.6, 'sawtooth', 0.3, 0.7);
      tone(82, 0.8, 'square', 0.2, 0.8, 0.2);
    },
    ability: () => {
      noise(0.3, 0.25, 400);
      tone(200, 0.4, 'sawtooth', 0.2, 4);
    },
    win: () => {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.22, 'square', 0.18, null, i * 0.12));
    },
    lose: () => {
      [392, 349, 311, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.25, null, i * 0.2));
    },
    coin: () => {
      tone(988, 0.06, 'square', 0.12);
      tone(1319, 0.12, 'square', 0.12, null, 0.06);
    },
    dice: () => {
      for (let i = 0; i < 5; i++) noise(0.03, 0.15, 2500, i * 0.05);
    },
    ko: () => tone(300, 0.3, 'triangle', 0.2, 0.3),
  };

  MD.sfx = function (name) {
    if (!MD.save || !MD.save.settings.sound) return;
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    const now = performance.now();
    // evita poluição sonora quando muitos sons iguais disparam juntos
    const minGap = { warrior: 90, archer: 70, mage: 90, rogue: 90, kill: 60 }[name] || 30;
    if (last[name] && now - last[name] < minGap) return;
    last[name] = now;
    try {
      SFX[name] && SFX[name]();
    } catch (e) {}
  };
  MD.unlockAudio = function () {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
  };
})();
