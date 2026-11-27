// ============================================================
// Salvamento local (localStorage)
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});
  const KEY = 'mathair_save_v1';

  function fresh() {
    return {
      v: 1,
      gold: 0,
      cleared: 0,
      stars: {},
      forge: { warrior: 0, mage: 0, archer: 0, rogue: 0 },
      emblems: { any: 1, warrior: 0, mage: 0, archer: 0, rogue: 0 },
      heroes: [],
      commander: null,
      seen: {},
      settings: { sound: true, shake: true },
      flags: {},
      stats: { kills: 0, battles: 0 },
    };
  }

  MD.loadSave = function () {
    let s = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) s = JSON.parse(raw);
    } catch (e) {
      s = null;
    }
    const base = fresh();
    if (!s || typeof s !== 'object') return base;
    // mescla com valores padrão para saves antigos
    for (const k in base) if (s[k] == null) s[k] = base[k];
    for (const k in base.forge) if (s.forge[k] == null) s.forge[k] = 0;
    for (const k in base.emblems) if (s.emblems[k] == null) s.emblems[k] = 0;
    for (const k in base.settings) if (s.settings[k] == null) s.settings[k] = base.settings[k];
    return s;
  };

  MD.persist = function () {
    try {
      localStorage.setItem(KEY, JSON.stringify(MD.save));
    } catch (e) {}
  };

  MD.resetSave = function () {
    MD.save = fresh();
    MD.persist();
  };

  MD.totalEmblems = function () {
    const e = MD.save.emblems;
    return (e.any || 0) + (e.warrior || 0) + (e.mage || 0) + (e.archer || 0) + (e.rogue || 0);
  };
})();
