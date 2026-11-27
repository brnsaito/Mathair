// ============================================================
// Inicialização, loop, entrada de toque e fluxo da batalha
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});
  const G = MD.G;
  const UI = MD.UI;

  const app = document.getElementById('app');
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  MD.save = MD.loadSave();

  const view = {
    scale: 1,
    dpr: 1,
    speed: 1,
    paused: false,
    drag: null,
    selected: null,
    banner: null,
    pressed: null,
    heroesAvail: 0,
    shakeOn: true,
  };
  let mode = 'menu';
  let battle = null;
  let ended = false;

  // ---------- layout responsivo ----------
  function fit() {
    const W = window.innerWidth, H = window.innerHeight;
    const s = Math.min(W / G.W, H / G.H);
    view.scale = s;
    view.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    app.style.transform = 'translate(' + -(G.W * s) / 2 + 'px,' + -(G.H * s) / 2 + 'px) scale(' + s + ')';
    canvas.width = Math.round(G.W * s * view.dpr);
    canvas.height = Math.round(G.H * s * view.dpr);
  }
  window.addEventListener('resize', fit);
  fit();

  MD.setMode = function (m) {
    mode = m;
    if (m !== 'battle') {
      battle = null;
      view.drag = null;
      view.selected = null;
    }
  };

  // ---------- fundo animado dos menus ----------
  function drawMenuBg(t) {
    ctx.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, 0, 0);
    ctx.fillStyle = '#170f2c';
    ctx.fillRect(0, 0, G.W, G.H);
  }

  // ---------- batalha ----------
  MD.startBattle = function (n) {
    UI.clear();
    mode = 'battle';
    ended = false;
    view.speed = 1;
    view.paused = false;
    view.drag = null;
    view.selected = null;
    view.shakeOn = MD.save.settings.shake;
    battle = new MD.Battle(n, MD.save);
    battle.on(onBattleEvent);
    view.banner = { text: 'Fase ' + battle.stage.label, sub: battle.stage.regionDef.name, t: 0, life: 2.2 };
    updateHeroAvail();
    if (!MD.save.flags.tut1) {
      MD.save.flags.tut1 = 1;
      MD.persist();
      setTimeout(() => battle && UI.toast('Toque em INVOCAR para chamar heróis!'), 2300);
    }
  };

  function updateHeroAvail() {
    if (!battle) return;
    view.heroesAvail = MD.save.heroes.filter((h) => battle.deployedHeroes.indexOf(h.id) < 0).length;
  }

  function onBattleEvent(type, data) {
    switch (type) {
      case 'toast':
        UI.toast(data);
        break;
      case 'summon':
        MD.sfx('summon');
        break;
      case 'merge':
        MD.sfx('merge');
        if (view.selected != null) refreshPop();
        if (!MD.save.flags.tutMerge) {
          MD.save.flags.tutMerge = 1;
          MD.persist();
        }
        break;
      case 'emblem':
        MD.sfx('emblem');
        view.banner = { text: 'EMBLEMA DE HERÓI!', sub: MD.CLASSES[data].name + ' nível 5: crie uma ficha na Guilda', t: 0, life: 2.4, color: '#ffd23f' };
        break;
      case 'hit':
      case 'shoot':
        MD.sfx(data);
        break;
      case 'kill':
        MD.sfx('kill');
        break;
      case 'leak':
        MD.sfx('leak');
        if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {}
        break;
      case 'ko':
        MD.sfx('ko');
        break;
      case 'wave':
        MD.sfx(data.boss ? 'boss' : 'wave');
        view.banner = data.boss ? { text: 'CHEFE!', sub: 'Onda final', t: 0, life: 2, color: '#ff4f5e' } : { text: 'Onda ' + data.n, sub: data.n === data.total ? 'Última onda!' : null, t: 0, life: 1.5 };
        if (!MD.save.flags.tutMergeHint && data.n === 2) {
          MD.save.flags.tutMergeHint = 1;
          MD.persist();
          UI.toast('Arraste 1 herói sobre outro igual (precisa de 3)');
        }
        break;
      case 'boss':
        MD.sfx('boss');
        break;
      case 'ability':
        MD.sfx('ability');
        break;
      case 'won':
        MD.sfx('win');
        setTimeout(() => finish(true), 900);
        break;
      case 'lost':
        MD.sfx('lose');
        setTimeout(() => finish(false), 900);
        break;
    }
  }

  function finish(won) {
    if (ended || !battle) return;
    ended = true;
    UI.closePop();
    const b = battle;
    const s = MD.save;
    const n = b.stage.num;
    const res = { won, stage: n, gold: 0, heroes: [], emblems: b.emblems, first: false, stars: 0, slotUp: false };
    const slotsBefore = MD.heroSlotsFor(s.cleared);
    res.cmd = MD.giveCommanderXp(won ? 60 + 15 * n : 25 + 5 * n);
    if (won) {
      res.stars = b.stars();
      res.first = n > s.cleared;
      res.gold = (25 + 10 * n) * (res.first ? 2 : 1) + res.stars * 5;
      s.stars[n] = Math.max(s.stars[n] || 0, res.stars);
      if (n > s.cleared) s.cleared = n;
    } else {
      res.gold = 8 + 3 * n + Math.floor(b.wave * 2);
    }
    res.slotUp = MD.heroSlotsFor(s.cleared) > slotsBefore;
    s.gold += res.gold;
    for (const c in b.emblems) s.emblems[c] = (s.emblems[c] || 0) + b.emblems[c];
    for (const k in b.seen) s.seen[k] = true;
    s.stats.kills += b.kills;
    s.stats.battles++;
    // XP dos heróis
    for (const id of b.deployedHeroes) {
      const hr = s.heroes.find((x) => x.id === id);
      if (!hr) continue;
      const gain = won ? 50 + 12 * n : 20 + 4 * n;
      let up = false;
      if (hr.lvl < MD.HERO_MAX_LVL) {
        hr.xp += gain;
        while (hr.lvl < MD.HERO_MAX_LVL && hr.xp >= MD.heroXpNext(hr.lvl)) {
          hr.xp -= MD.heroXpNext(hr.lvl);
          hr.lvl++;
          up = true;
        }
        if (hr.lvl >= MD.HERO_MAX_LVL) hr.xp = 0;
      }
      res.heroes.push({ name: hr.name, cls: hr.cls, race: hr.race, gain, up, lvl: hr.lvl });
    }
    MD.persist();
    UI.result(res, {
      next: () => MD.startBattle(n + 1),
      again: () => MD.startBattle(n),
      map: () => UI.map(),
      guild: () => UI.guild(),
    });
  }

  // ---------- ações do popup ----------
  const popActions = {
    close: () => {
      view.selected = null;
      UI.closePop();
    },
    sell: (idx) => {
      battle.sell(idx);
      MD.sfx('coin');
      popActions.close();
    },
    merge: (idx) => {
      battle.autoMerge(idx);
      refreshPop();
    },
    ability: (idx) => {
      battle.useAbility(idx);
      popActions.close();
    },
  };
  function refreshPop() {
    if (view.selected == null || !battle) return;
    if (!battle.grid[view.selected]) return popActions.close();
    UI.unitPop(battle, view.selected, popActions);
  }

  // ---------- entrada ----------
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * G.W, y: ((e.clientY - r.top) / r.height) * G.H };
  }
  function cellAt(x, y) {
    for (let i = 0; i < 15; i++) {
      if (Math.abs(x - G.cellX(i)) <= 52 && Math.abs(y - G.cellY(i)) <= 50) return i;
    }
    return -1;
  }
  function inBtn(p, b) {
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h + 6;
  }
  let down = null;

  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'battle' || !battle || ended) return;
    MD.unlockAudio();
    const p = toLogical(e);
    for (const k in MD.BTN) {
      if (inBtn(p, MD.BTN[k])) {
        view.pressed = k;
        down = { btn: k };
        return;
      }
    }
    if (view.paused) return;
    if (battle.power && Math.abs(p.x - MD.CMD_POS.x) < 40 && p.y > MD.CMD_POS.y - 110 && p.y < MD.CMD_POS.y + 8) {
      down = { cmd: true };
      return;
    }
    const c = cellAt(p.x, p.y);
    if (c >= 0 && battle.grid[c]) {
      down = { cell: c, x: p.x, y: p.y, moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    } else {
      down = { empty: true };
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!down || !battle) return;
    const p = toLogical(e);
    if (down.cell != null) {
      if (!down.moved && Math.hypot(p.x - down.x, p.y - down.y) > 12) {
        down.moved = true;
        const u = battle.grid[down.cell];
        if (!u) return;
        view.drag = { from: down.cell, unit: u, x: p.x, y: p.y, over: -1 };
        popActions.close();
      }
      if (view.drag) {
        view.drag.x = p.x;
        view.drag.y = p.y;
        const o = cellAt(p.x, p.y);
        view.drag.over = o;
        const a = battle.grid[view.drag.from];
        const b = o >= 0 ? battle.grid[o] : null;
        view.drag.valid = b && a && !a.hero && !b.hero && a.cls === b.cls && a.lvl === b.lvl && battle.findThird(view.drag.from, o) >= 0 && a.lvl < MD.MAX_TIER ? 'merge' : 'move';
      }
    }
  });
  function endPointer(e) {
    if (!down || !battle) {
      down = null;
      return;
    }
    const p = toLogical(e);
    if (down.btn) {
      const k = down.btn;
      view.pressed = null;
      if (inBtn(p, MD.BTN[k])) pressButton(k);
    } else if (down.cell != null) {
      if (view.drag) {
        const to = cellAt(p.x, p.y);
        if (to >= 0 && to !== view.drag.from) {
          const r = battle.drop(view.drag.from, to);
          if (r === 'move' || r === 'swap') MD.sfx('tap');
        }
        view.drag = null;
      } else {
        tapCell(down.cell);
      }
    } else if (down.cmd) {
      if (battle.power.t > 0) UI.toast(MD.CMD_CLASSES[MD.save.commander.cls].power.name + ': ' + Math.ceil(battle.power.t) + 's');
      else battle.useCommanderPower();
    } else if (down.empty) {
      popActions.close();
    }
    down = null;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', () => {
    down = null;
    view.drag = null;
    view.pressed = null;
  });

  function tapCell(idx) {
    const u = battle.grid[idx];
    if (!u) return;
    if (u.hero && u.abilityT <= 0 && u.down <= 0 && battle.alive().length) {
      battle.useAbility(idx);
      popActions.close();
      return;
    }
    MD.sfx('tap');
    if (view.selected === idx) return popActions.close();
    view.selected = idx;
    UI.unitPop(battle, idx, popActions);
  }

  function pressButton(k) {
    if (k === 'pause') {
      MD.sfx('tap');
      view.paused = true;
      popActions.close();
      UI.pause({
        resume: () => (view.paused = false),
        restart: () => MD.startBattle(battle.stage.num),
        quit: () => UI.map(),
      });
    } else if (view.paused) {
      return;
    } else if (k === 'speed') {
      MD.sfx('tap');
      view.speed = view.speed === 1 ? 2 : view.speed === 2 ? 3 : 1;
    } else if (k === 'summon') {
      battle.summon();
    } else if (k === 'hero') {
      MD.sfx('tap');
      if (battle.deployedHeroes.length >= battle.heroSlots) return UI.toast('Sem vagas de herói nesta batalha');
      if (!battle.emptyCells().length) return UI.toast('Tabuleiro cheio!');
      view.paused = true;
      const m = UI.heroPicker(battle, (hero) => {
        view.paused = false;
        if (!hero) return;
        const empty = battle.emptyCells();
        const pref = [2, 7, 1, 3, 6, 8, 12, 0, 4];
        let idx = pref.find((p) => empty.indexOf(p) >= 0);
        if (idx == null) idx = empty[0];
        battle.deployHero(hero, idx);
        updateHeroAvail();
        MD.sfx('emblem');
      });
      if (!m) view.paused = false;
    }
  }

  // ---------- loop ----------
  let lastT = performance.now();
  function frame(now) {
    let dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (mode === 'battle' && battle) {
      if (!view.paused) {
        for (let i = 0; i < view.speed; i++) battle.update(dt);
        if (view.banner) view.banner.t += dt;
        if (view.selected != null && battle.grid[view.selected] && battle.grid[view.selected].hero) {
          // atualiza o texto de recarga do herói selecionado
          if (Math.floor(battle.t * 2) !== view._popTick) {
            view._popTick = Math.floor(battle.t * 2);
            refreshPop();
          }
        }
      }
      MD.renderBattle(ctx, battle, view);
    } else {
      drawMenuBg(now / 1000);
    }
    requestAnimationFrame(frame);
  }

  // botão "voltar" do Android (Capacitor dispara 'backbutton' via plugin; navegador usa history)
  document.addEventListener('backbutton', () => {
    if (mode === 'battle' && battle && !ended) pressButton('pause');
  });

  UI.title();
  requestAnimationFrame(frame);

  // PWA offline
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0 && !window.Capacitor) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // depuração/testes
  MD._dbg = { view, getBattle: () => battle };
})();
