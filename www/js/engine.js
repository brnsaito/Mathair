// ============================================================
// Motor de batalha — lógica pura (sem DOM), roda também no Node.
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});
  const G = MD.G;
  let uid = 1;

  function rnd(a, b) {
    return a + Math.random() * (b - a);
  }

  // ---------- Estatísticas ----------
  MD.heroAttrTotal = function (hero) {
    const race = MD.RACES[hero.race];
    const out = {};
    for (const a of MD.ATTRS) out[a] = hero.attrs[a] + ((race && race.bonus[a]) || 0);
    return out;
  };

  MD.unitStats = function (u, forge, hero, mods) {
    mods = mods || {};
    const C = MD.CLASSES[u.cls];
    const f = MD.forgeMul((forge && forge[u.cls]) || 0);
    let lvl = u.lvl;
    let dmg = C.dmg * Math.pow(2.45, lvl - 1) * f;
    let rate = C.rate * (1 + 0.07 * (lvl - 1));
    let hp = (C.hp || 0) * Math.pow(2.3, lvl - 1) * (1 + 0.1 * ((forge && forge[u.cls]) || 0));
    let crit = C.crit || 0.05;
    let abilityCd = 0;
    if (hero) {
      const at = MD.heroAttrTotal(hero);
      const ex = 1.8 + 0.12 * (hero.lvl - 1); // nível 1 ≈ tier 2.8, nível 20 ≈ tier 5.1
      const pm = MD.mod(at[C.primary]);
      dmg = C.dmg * Math.pow(2.45, ex) * f * (1 + 0.12 * pm) * MD.HERO_DMG[u.cls];
      rate = C.rate * 1.32 * (1 + 0.04 * MD.mod(at.DES));
      hp = (C.hp || 120) * Math.pow(2.3, ex) * (1 + 0.1 * MD.mod(at.CON));
      crit += 0.02 * Math.max(0, MD.mod(at.INT));
      abilityCd = Math.max(8, 22 * (1 - 0.05 * MD.mod(at.SAB)));
    }
    // bônus do Comandante (perícias, talentos e características de classe)
    dmg *= 1 + (mods.dmg_all || 0) + (mods['dmg_' + u.cls] || 0);
    rate *= 1 + (mods.rate_all || 0) + (mods['rate_' + u.cls] || 0);
    if (u.cls === 'warrior') hp *= 1 + (mods.hp_warrior || 0);
    crit += (mods.crit_all || 0) + (mods['crit_' + u.cls] || 0);
    abilityCd *= 1 - (mods.hero_cd || 0);
    return { dmg, rate, hp, crit, abilityCd };
  };

  // ---------- Batalha ----------
  class Battle {
    constructor(stageNum, save, opts) {
      opts = opts || {};
      this.save = save;
      this.stage = MD.buildStage(stageNum);
      this.forge = save.forge;
      const M = (this.mods = MD.commanderMods(save.commander));
      this.gold = 70 + (M.gold_start || 0);
      this.summonCost = 20;
      this.castleMax = 20 + Math.floor(M.castle_hp || 0);
      this.castleHp = this.castleMax;
      this.lucky = M.lucky || 0;
      this.divine = M.divine || 0;
      this.buffs = { dmg: 0, rate: 0, t: 0 };
      this.power = save.commander ? { cd: 30 * (1 - (M.power_cd || 0)), t: 0 } : null;
      if (this.power && !M.power_ready) this.power.t = this.power.cd * 0.5;
      this.grid = new Array(15).fill(null);
      this.enemies = [];
      this.projs = [];
      this.fx = [];
      this.texts = [];
      this.wave = -1;
      this.spawnQ = [];
      this.spawnT = 0;
      this.breakT = 4;
      this.state = 'break';
      this.t = 0;
      this.shake = 0;
      this.listeners = [];
      this.heroSlots = MD.heroSlotsFor(save.cleared || 0);
      this.deployedHeroes = [];
      this.emblems = {};
      this.kills = 0;
      this.seen = {};
      this.headless = !!opts.headless;
      this.goldMul = 1 + (M.gold_kill || 0);
    }

    on(fn) {
      this.listeners.push(fn);
    }
    emit(type, data) {
      for (const l of this.listeners) l(type, data);
    }

    // ----- texto flutuante / efeitos -----
    text(x, y, str, color, size) {
      if (this.headless) return;
      this.texts.push({ x, y, str, color: color || '#fff', size: size || 22, t: 0, life: 0.9 });
    }
    effect(o) {
      if (this.headless) return;
      o.t = 0;
      this.fx.push(o);
    }

    // ----- unidades -----
    makeUnit(cls, lvl, hero) {
      const u = { id: uid++, cls, lvl, cd: rnd(0, 0.5), down: 0, hero: hero || null, pop: 0.35 };
      this.refreshUnit(u);
      u.hp = u.maxHp;
      if (hero) u.abilityT = u.abilityCd * 0.5;
      return u;
    }
    refreshUnit(u) {
      const s = MD.unitStats(u, this.forge, u.hero, this.mods);
      u.dmg = s.dmg;
      u.rate = s.rate;
      u.maxHp = s.hp;
      u.crit = s.crit;
      u.abilityCd = s.abilityCd;
    }

    emptyCells() {
      const out = [];
      for (let i = 0; i < 15; i++) if (!this.grid[i]) out.push(i);
      return out;
    }

    cost() {
      return Math.max(5, Math.round(this.summonCost * (1 - (this.mods.summon_discount || 0))));
    }

    summon() {
      if (this.state === 'won' || this.state === 'lost') return false;
      const empty = this.emptyCells();
      if (!empty.length) {
        this.emit('toast', 'Tabuleiro cheio! Funda 3 iguais.');
        return false;
      }
      if (this.gold < this.cost()) {
        this.emit('toast', 'Ouro insuficiente');
        return false;
      }
      this.gold -= this.cost();
      this.summonCost += 5;
      const idx = empty[Math.floor(Math.random() * empty.length)];
      const cls = MD.CLASS_KEYS[Math.floor(Math.random() * 4)];
      const lucky = (this.save.cleared || 0) >= 8 && Math.random() < 0.08;
      this.grid[idx] = this.makeUnit(cls, lucky ? 2 : 1);
      this.effect({ kind: 'summon', x: G.cellX(idx), y: G.cellY(idx), life: 0.5 });
      this.emit('summon', idx);
      return true;
    }

    // Procura 3 iguais envolvendo a e b; retorna o índice do terceiro
    findThird(a, b) {
      const ua = this.grid[a];
      for (let i = 0; i < 15; i++) {
        if (i === a || i === b) continue;
        const u = this.grid[i];
        if (u && !u.hero && u.cls === ua.cls && u.lvl === ua.lvl) return i;
      }
      return -1;
    }

    canMerge(u) {
      if (!u || u.hero || u.lvl >= MD.MAX_TIER) return false;
      let n = 0;
      for (const o of this.grid) if (o && !o.hero && o.cls === u.cls && o.lvl === u.lvl) n++;
      return n >= 3;
    }

    // Arrastar de "from" para "to"
    drop(from, to) {
      if (from === to) return 'none';
      const a = this.grid[from];
      const b = this.grid[to];
      if (!a) return 'none';
      if (!b) {
        this.grid[to] = a;
        this.grid[from] = null;
        return 'move';
      }
      if (!a.hero && !b.hero && a.cls === b.cls && a.lvl === b.lvl) {
        if (a.lvl >= MD.MAX_TIER) {
          this.emit('toast', 'Nível máximo!');
          return 'none';
        }
        const k = this.findThird(from, to);
        if (k < 0) {
          this.emit('toast', 'Precisa de 3 iguais para evoluir');
          return 'none';
        }
        this.mergeAt(from, to, k);
        return 'merge';
      }
      this.grid[to] = a;
      this.grid[from] = b;
      return 'swap';
    }

    mergeAt(from, to, k) {
      const b = this.grid[to];
      const nl = b.lvl + 1;
      const fx = G.cellX(from), fy = G.cellY(from), kx = G.cellX(k), ky = G.cellY(k);
      this.grid[from] = null;
      this.grid[k] = null;
      const nu = this.makeUnit(b.cls, nl);
      nu.pop = 0.6;
      this.grid[to] = nu;
      this.effect({ kind: 'merge', x: G.cellX(to), y: G.cellY(to), fromA: [fx, fy], fromB: [kx, ky], life: 0.7, color: MD.TIERS[nl].color });
      this.emit('merge', { idx: to, lvl: nl });
      if (nl === MD.HERO_TIER) {
        this.emblems[b.cls] = (this.emblems[b.cls] || 0) + 1;
        this.emit('emblem', b.cls);
        this.text(G.cellX(to), G.cellY(to) - 40, 'EMBLEMA DE HERÓI!', '#ffd23f', 24);
      }
    }

    // Evolui automaticamente (botão "evoluir" ao tocar numa unidade)
    autoMerge(idx) {
      const u = this.grid[idx];
      if (!this.canMerge(u)) return false;
      const others = [];
      for (let i = 0; i < 15; i++) {
        const o = this.grid[i];
        if (i !== idx && o && !o.hero && o.cls === u.cls && o.lvl === u.lvl) others.push(i);
      }
      this.mergeAt(others[0], idx, others[1]);
      return true;
    }

    sellValue(u) {
      return Math.floor(8 * Math.pow(3, u.lvl - 1));
    }
    sell(idx) {
      const u = this.grid[idx];
      if (!u || u.hero) return;
      const v = this.sellValue(u);
      this.gold += v;
      this.grid[idx] = null;
      this.text(G.cellX(idx), G.cellY(idx) - 20, '+' + v, '#ffd23f');
      this.emit('sell');
    }

    deployHero(hero, idx) {
      if (this.grid[idx]) return false;
      if (this.deployedHeroes.length >= this.heroSlots) return false;
      if (this.deployedHeroes.indexOf(hero.id) >= 0) return false;
      const u = this.makeUnit(hero.cls, MD.HERO_TIER, hero);
      u.pop = 0.8;
      this.grid[idx] = u;
      this.deployedHeroes.push(hero.id);
      const at = MD.heroAttrTotal(hero);
      this.goldMul += 0.06 * Math.max(0, MD.mod(at.CAR));
      this.effect({ kind: 'merge', x: G.cellX(idx), y: G.cellY(idx), fromA: [G.cellX(idx), 960], fromB: [G.cellX(idx), 960], life: 0.8, color: '#ffd23f' });
      this.emit('hero', hero);
      return true;
    }

    // ----- inimigos -----
    spawnEnemy(type, lane, y, extra) {
      const M = MD.MONSTERS[type];
      const mul = this.stage.hpMul * (1 + 0.12 * Math.max(0, this.wave)) * (extra && extra.minion ? 0.6 : 1);
      const hp = M.hp * mul;
      if (lane == null) lane = Math.floor(Math.random() * 5);
      const e = {
        id: uid++,
        type,
        lane,
        x: G.laneX(lane) + (M.boss ? 0 : rnd(-20, 20)),
        y: y != null ? y : G.SPAWN_Y + rnd(-8, 8),
        hp,
        maxHp: hp,
        speed: M.speed * rnd(0.92, 1.08),
        atk: M.atk * Math.sqrt(mul),
        dmg: M.dmg,
        gold: M.gold,
        armor: M.armor || 0,
        mres: M.mres || 0,
        flying: !!M.flying,
        boss: !!M.boss,
        tags: M.tags || [],
        heal: !!M.heal,
        regen: M.regen || 0,
        summon: M.summon,
        slow: 0,
        stun: 0,
        flash: 0,
        healT: rnd(1.5, 3),
        sumT: 5,
        phase: Math.random() * 6.28,
        blocked: false,
        atkAnim: 0,
      };
      this.enemies.push(e);
      if (!this.seen[type]) this.seen[type] = true;
      if (e.boss) {
        this.emit('boss', type);
        this.shake = 0.6;
      }
      return e;
    }

    damage(e, amount, dtype, opts) {
      if (e.hp <= 0) return 0;
      opts = opts || {};
      let d = amount;
      const M = this.mods;
      if (dtype === 'phys') d *= 1 - e.armor * (opts.pen != null ? 1 - opts.pen : 1) * (1 - (M.armor_pen || 0));
      else if (dtype === 'magic' && !M.ignore_mres) d *= 1 - e.mres;
      if (M.vs_undead && e.tags.indexOf('undead') >= 0) d *= 1 + M.vs_undead;
      if (M.vs_beast && e.tags.indexOf('beast') >= 0) d *= 1 + M.vs_beast;
      if (M.vs_flying && e.flying) d *= 1 + M.vs_flying;
      if (e.markT > 0) d *= 1 + e.mark;
      d = Math.max(1, d);
      e.hp -= d;
      e.flash = 0.12;
      if (!this.headless) {
        const big = opts.crit || d > e.maxHp * 0.25;
        this.text(e.x + rnd(-10, 10), e.y - 30, Math.round(d) + (opts.crit ? '!' : ''), opts.crit ? '#ffd23f' : dtype === 'magic' ? '#c9b6ff' : '#ffffff', big ? 26 : 19);
      }
      if (e.hp <= 0) this.kill(e);
      return d;
    }

    kill(e) {
      e.hp = 0;
      e.dead = true;
      const g = Math.max(1, Math.round(e.gold * this.goldMul));
      this.gold += g;
      this.kills++;
      this.effect({ kind: 'poof', x: e.x, y: e.y, life: 0.45, big: e.boss });
      this.text(e.x, e.y - 12, '+' + g, '#ffd23f', 18);
      this.emit('kill', e);
      if (e.boss) this.shake = 0.8;
    }

    // inimigos vivos ordenados
    alive() {
      return this.enemies.filter((e) => !e.dead);
    }

    blockerFor(lane) {
      for (let row = 0; row < 3; row++) {
        const u = this.grid[row * 5 + lane];
        if (u && u.cls === 'warrior' && u.down <= 0) return { u, idx: row * 5 + lane };
      }
      // herói guerreiro: Muralha de Escudos protege as pistas vizinhas
      for (let i = 0; i < 15; i++) {
        const u = this.grid[i];
        if (u && u.hero && u.cls === 'warrior' && u.down <= 0 && Math.abs((i % 5) - lane) === 1) return { u, idx: i };
      }
      return null;
    }

    // ----- loop -----
    update(dt) {
      if (this.state === 'won' || this.state === 'lost') {
        this.updateVisual(dt);
        return;
      }
      this.t += dt;
      this.shake = Math.max(0, this.shake - dt);
      if (this.buffs.t > 0) this.buffs.t -= dt;
      if (this.power && this.power.t > 0) this.power.t = Math.max(0, this.power.t - dt);

      // ondas
      if (this.state === 'break') {
        this.breakT -= dt;
        if (this.breakT <= 0) this.startWave();
      } else if (this.state === 'wave') {
        this.spawnT -= dt;
        while (this.spawnQ.length && this.spawnT <= 0) {
          const s = this.spawnQ.shift();
          this.spawnEnemy(s.type);
          this.spawnT += s.gap;
        }
        if (!this.spawnQ.length && !this.enemies.some((e) => !e.dead)) this.endWave();
      }

      this.updateEnemies(dt);
      this.updateUnits(dt);
      this.updateProjs(dt);
      this.enemies = this.enemies.filter((e) => !e.dead);
      this.updateVisual(dt);

      if (this.castleHp <= 0 && this.divine > 0) {
        this.divine--;
        this.castleHp = Math.min(this.castleMax, 10);
        this.effect({ kind: 'ring', x: 270, y: G.GATE_Y, r: 320, color: '#fff3a1', life: 1 });
        this.text(270, G.GATE_Y - 80, 'INTERVENÇÃO DIVINA!', '#fff3a1', 28);
        this.emit('ability', 'divine');
      }
      if (this.castleHp <= 0 && this.state !== 'lost') {
        this.castleHp = 0;
        this.state = 'lost';
        this.emit('lost');
      }
    }

    startWave() {
      this.wave++;
      this.state = 'wave';
      this.spawnQ = this.stage.waves[this.wave].slice();
      this.spawnT = 0;
      const last = this.wave === this.stage.waves.length - 1;
      this.emit('wave', { n: this.wave + 1, total: this.stage.waves.length, boss: last && this.stage.isBoss });
    }

    endWave() {
      const bonus = Math.round((12 + this.wave * 4) * (1 + (this.mods.gold_wave || 0)));
      this.gold += bonus;
      if (this.mods.castle_regen_wave && this.castleHp < this.castleMax) {
        this.castleHp = Math.min(this.castleMax, this.castleHp + this.mods.castle_regen_wave);
        this.text(270, G.GATE_Y - 30, '+' + this.mods.castle_regen_wave + ' PV', '#6cff9a', 24);
      }
      this.emit('waveClear', bonus);
      if (this.wave >= this.stage.waves.length - 1) {
        this.state = 'won';
        this.emit('won');
      } else {
        this.state = 'break';
        this.breakT = 3.5;
      }
    }

    updateEnemies(dt) {
      const G_ = G;
      const queue = [0, 0, 0, 0, 0];
      const blockers = [0, 1, 2, 3, 4].map((l) => this.blockerFor(l));
      this.enemies.sort((a, b) => b.y - a.y);
      for (const e of this.enemies) {
        if (e.dead) continue;
        e.flash = Math.max(0, e.flash - dt);
        e.atkAnim = Math.max(0, e.atkAnim - dt);
        e.phase += dt * (e.flying ? 8 : 6);
        if (e.regen) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.regen * dt);
        if (e.heal) {
          e.healT -= dt;
          if (e.healT <= 0) {
            e.healT = e.boss ? 4 : 3.2;
            let healed = false;
            for (const o of this.enemies) {
              if (o.dead || o === e) continue;
              if (Math.hypot(o.x - e.x, o.y - e.y) < 110 && o.hp < o.maxHp) {
                o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.12 * (1 - (this.mods.enemy_heal_red || 0)));
                healed = true;
                this.effect({ kind: 'heal', x: o.x, y: o.y, life: 0.6 });
              }
            }
            if (healed) this.effect({ kind: 'ring', x: e.x, y: e.y, r: 110, color: '#6cff9a', life: 0.5 });
          }
        }
        if (e.summon) {
          e.sumT -= dt;
          if (e.sumT <= 0) {
            e.sumT = 6;
            for (let k = 0; k < 2; k++) {
              const lane = Math.max(0, Math.min(4, e.lane + (k ? 1 : -1)));
              this.spawnEnemy(e.summon, lane, e.y - 10, { minion: true });
            }
            this.effect({ kind: 'ring', x: e.x, y: e.y, r: 90, color: '#b47bff', life: 0.5 });
          }
        }
        if (e.stun > 0) {
          e.stun -= dt;
          continue;
        }
        e.slow = Math.max(0, e.slow - dt);
        const spd = e.speed * (e.slow > 0 ? 0.5 : 1) * (1 - (this.mods.enemy_slow || 0));
        if (e.markT > 0) e.markT -= dt;
        const q = queue[e.lane];
        const stopY = G_.GATE_Y - (e.boss ? 40 : 26) - Math.min(q, 6) * 18;
        e.blocked = false;
        if (!e.flying) {
          const b = blockers[e.lane];
          if (b && e.y >= stopY - 2) {
            e.y = stopY;
            e.blocked = true;
            queue[e.lane]++;
            if (q >= 3) continue; // esperando na fila
            b.u.hp -= e.atk * dt * (1 - (this.mods.enemy_dmg_red || 0));
            b.u.hit = 0.1;
            if (Math.random() < dt * 1.4) e.atkAnim = 0.25;
            if (b.u.hp <= 0) {
              b.u.hp = 0;
              b.u.down = 6 * (1 - (this.mods.ko_time || 0));
              this.effect({ kind: 'ko', x: G_.cellX(b.idx), y: G_.cellY(b.idx), life: 0.8 });
              this.emit('ko');
              blockers[e.lane] = this.blockerFor(e.lane);
            }
            continue;
          }
        }
        e.y += spd * dt;
        if (e.flying) e.x = G_.laneX(e.lane) + Math.sin(e.phase * 0.4) * 22;
        if (e.y >= G_.GATE_Y) {
          e.dead = true;
          let ld = Math.max(1, e.dmg - (this.mods.leak_red || 0));
          if (this.lucky > 0) {
            this.lucky--;
            ld = 0;
            this.text(e.x, G_.GATE_Y - 50, 'SORTE!', '#7af0ff', 24);
          }
          this.castleHp -= ld;
          this.shake = Math.max(this.shake, e.boss ? 0.8 : 0.25);
          this.effect({ kind: 'leak', x: e.x, y: G_.GATE_Y, life: 0.5 });
          if (ld) this.text(e.x, G_.GATE_Y - 20, '-' + ld, '#ff4f5e', 26);
          this.emit('leak', e);
        }
      }
    }

    frontMost(list, exclude) {
      let best = null;
      for (const e of list) if (!e.dead && e !== exclude && (!best || e.y > best.y)) best = e;
      return best;
    }

    updateUnits(dt) {
      const live = this.enemies.filter((e) => !e.dead && e.y > G.SPAWN_Y - 30);
      for (let i = 0; i < 15; i++) {
        const u = this.grid[i];
        if (!u) continue;
        u.pop = Math.max(0, (u.pop || 0) - dt);
        u.hit = Math.max(0, (u.hit || 0) - dt);
        u.atkAnim = Math.max(0, (u.atkAnim || 0) - dt);
        if (u.hero) u.abilityT = Math.max(0, u.abilityT - dt);
        if (u.down > 0) {
          u.down -= dt;
          if (u.down <= 0) {
            u.hp = u.maxHp;
            this.effect({ kind: 'summon', x: G.cellX(i), y: G.cellY(i), life: 0.4 });
          }
          continue;
        }
        if (u.cls === 'warrior') {
          // regenera quando não está sob ataque
          if (!u.hit) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.04 * (1 + (this.mods.warrior_regen || 0)) * dt);
        }
        u.cd -= dt;
        if (u.cd > 0 || !live.length) continue;
        const bd = 1 + (this.buffs.t > 0 ? this.buffs.dmg : 0);
        const brate = 1 + (this.buffs.t > 0 ? this.buffs.rate : 0);
        const UD = u.dmg * bd;
        const ux = G.cellX(i), uy = G.cellY(i);
        const col = i % 5;
        if (u.cls === 'warrior') {
          const reach = Math.min(2, (u.lvl >= 3 || u.hero ? 1 : 0) + (this.mods.warrior_reach || 0));
          const targets = live.filter((e) => !e.flying && Math.abs(e.lane - col) <= reach && e.y >= G.GATE_Y - 90);
          if (!targets.length) continue;
          targets.sort((a, b) => b.y - a.y);
          const n = (u.hero ? 4 : u.lvl >= 5 ? 3 : u.lvl >= 3 ? 2 : 1) + (this.mods.warrior_targets || 0);
          for (let k = 0; k < Math.min(n, targets.length); k++) {
            const e = targets[k];
            const crit = Math.random() < u.crit;
            this.damage(e, UD * (crit ? 2 : 1), 'phys', { crit });
            this.effect({ kind: 'slash', x: e.x, y: e.y - 10, life: 0.25, color: MD.TIERS[u.lvl].color, flip: k % 2 });
          }
          u.cd = 1 / (u.rate * brate);
          u.atkAnim = 0.2;
          this.emit('hit', 'warrior');
        } else if (u.cls === 'archer') {
          const n = u.hero ? 3 : u.lvl >= 5 ? 3 : u.lvl >= 3 ? 2 : 1;
          const sorted = live.slice().sort((a, b) => b.y - a.y);
          for (let k = 0; k < n; k++) {
            const e = sorted[k % sorted.length];
            this.projs.push({ kind: 'arrow', x: ux, y: uy - 20, tgt: e, speed: 950, dmg: UD * (e.flying ? 1.6 : 1), dtype: 'phys', crit: u.crit, lvl: u.lvl, delay: k * 0.06 });
          }
          u.cd = 1 / (u.rate * brate);
          u.atkAnim = 0.15;
          this.emit('shoot', 'archer');
        } else if (u.cls === 'mage') {
          const e = this.frontMost(live);
          if (!e) continue;
          const splash = (MD.CLASSES.mage.splash + 5 * u.lvl) * (1 + (this.mods.mage_splash || 0));
          this.projs.push({ kind: 'orb', x: ux, y: uy - 24, tgt: e, speed: 560, dmg: UD, dtype: 'magic', splash, frost: u.lvl >= 4 || (u.hero && u.hero.sub === 'cryo'), lvl: u.lvl, crit: u.crit });
          u.cd = 1 / (u.rate * brate);
          u.atkAnim = 0.2;
          this.emit('shoot', 'mage');
        } else if (u.cls === 'rogue') {
          const sorted = live.slice().sort((a, b) => a.y - b.y);
          const n = (u.hero ? 3 : u.lvl >= 5 ? 3 : u.lvl >= 3 ? 2 : 1) + (this.mods.rogue_targets || 0);
          for (let k = 0; k < Math.min(n, sorted.length); k++) {
            const e = sorted[k];
            const crit = Math.random() < u.crit;
            let d = UD * (crit ? MD.CLASSES.rogue.critMult : 1);
            if (e.tags.indexOf('caster') >= 0 || e.heal) d *= 1.5;
            this.effect({ kind: 'shadow', x: e.x, y: e.y - 10, sx: ux, sy: uy, life: 0.35 });
            this.damage(e, d, 'phys', { crit, pen: 0.5 });
          }
          u.cd = 1 / (u.rate * brate);
          u.atkAnim = 0.25;
          this.emit('hit', 'rogue');
        }
      }
    }

    updateProjs(dt) {
      for (const p of this.projs) {
        if (p.delay > 0) {
          p.delay -= dt;
          continue;
        }
        let tgt = p.tgt;
        if (tgt.dead) {
          // procura novo alvo
          tgt = p.tgt = this.frontMost(this.enemies);
          if (!tgt) {
            p.done = true;
            continue;
          }
        }
        const dx = tgt.x - p.x, dy = tgt.y - 12 - p.y;
        const dist = Math.hypot(dx, dy);
        const step = p.speed * dt;
        p.ang = Math.atan2(dy, dx);
        if (dist <= step) {
          p.done = true;
          const crit = Math.random() < (p.crit || 0);
          if (p.splash) {
            for (const e of this.enemies) {
              if (e.dead) continue;
              if (Math.hypot(e.x - tgt.x, e.y - tgt.y) <= p.splash) {
                this.damage(e, p.dmg * (crit ? 2 : 1), p.dtype, { crit });
                if (p.frost) e.slow = 1.6;
              }
            }
            this.effect({ kind: 'boom', x: tgt.x, y: tgt.y - 8, r: p.splash, life: 0.35, frost: p.frost });
          } else {
            this.damage(tgt, p.dmg * (crit ? 2 : 1), p.dtype, { crit });
            if (p.stun) tgt.stun = Math.max(tgt.stun, p.stun);
            this.effect({ kind: 'spark', x: tgt.x, y: tgt.y - 12, life: 0.2 });
          }
        } else {
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
        }
      }
      this.projs = this.projs.filter((p) => !p.done);
    }

    updateVisual(dt) {
      for (const f of this.fx) f.t += dt;
      this.fx = this.fx.filter((f) => f.t < f.life);
      for (const t of this.texts) {
        t.t += dt;
        t.y -= 40 * dt;
      }
      this.texts = this.texts.filter((t) => t.t < t.life);
    }

    // ----- habilidades de herói -----
    useAbility(idx) {
      const u = this.grid[idx];
      if (!u || !u.hero || u.abilityT > 0 || u.down > 0) return false;
      const live = this.alive();
      if (!live.length) {
        this.emit('toast', 'Nenhum inimigo à vista');
        return false;
      }
      const sub = u.hero.sub;
      const D = u.dmg;
      const ux = G.cellX(idx), uy = G.cellY(idx);
      const strongest = live.slice().sort((a, b) => b.hp - a.hp)[0];
      if (sub === 'champion') {
        for (const e of live) if (!e.flying && e.y > G.GATE_Y - 160) {
          this.damage(e, D * 4, 'phys', { crit: true });
          e.stun = 2;
        }
        this.effect({ kind: 'ring', x: 270, y: G.GATE_Y - 40, r: 300, color: '#ff8a3d', life: 0.6 });
      } else if (sub === 'paladin') {
        this.castleHp = Math.min(this.castleMax, this.castleHp + 4);
        for (const o of this.grid) if (o && o.cls === 'warrior') {
          o.hp = o.maxHp;
          o.down = 0;
        }
        this.damage(strongest, D * 6, 'magic', { crit: true });
        this.effect({ kind: 'pillar', x: strongest.x, y: strongest.y, life: 0.7, color: '#fff3a1' });
        this.effect({ kind: 'ring', x: 270, y: G.GATE_Y + 30, r: 280, color: '#fff3a1', life: 0.6 });
      } else if (sub === 'evoker') {
        let best = live[0], bc = 0;
        for (const e of live) {
          let c = 0;
          for (const o of live) if (Math.hypot(o.x - e.x, o.y - e.y) < 130) c++;
          if (c > bc) {
            bc = c;
            best = e;
          }
        }
        const bx = best.x, by = best.y;
        for (const e of live) if (Math.hypot(e.x - bx, e.y - by) < 130) this.damage(e, D * 6, 'magic', { crit: true });
        this.effect({ kind: 'boom', x: bx, y: by, r: 130, life: 0.7, big: true });
        this.shake = 0.5;
      } else if (sub === 'cryo') {
        for (const e of live) {
          this.damage(e, D * 2, 'magic');
          e.stun = 3;
          e.slow = 5;
        }
        this.effect({ kind: 'frostall', x: 270, y: 300, life: 0.9 });
      } else if (sub === 'hunter') {
        for (let k = 0; k < 16; k++) {
          const e = live[Math.floor(Math.random() * live.length)];
          this.projs.push({ kind: 'arrow', x: rnd(20, 520), y: -20, tgt: e, speed: 1100, dmg: D * 2, dtype: 'phys', crit: 0.2, lvl: 7, delay: k * 0.05 });
        }
      } else if (sub === 'sniper') {
        const counts = [0, 0, 0, 0, 0];
        for (const e of live) counts[e.lane]++;
        const lane = counts.indexOf(Math.max.apply(null, counts));
        for (const e of live) if (e.lane === lane || Math.abs(e.x - G.laneX(lane)) < 40) this.damage(e, D * 5, 'phys', { crit: true });
        this.effect({ kind: 'beam', x: G.laneX(lane), y: uy, life: 0.5 });
      } else if (sub === 'assassin') {
        const nonBoss = live.filter((e) => !e.boss).sort((a, b) => b.hp - a.hp)[0];
        const boss = live.find((e) => e.boss);
        if (boss) this.damage(boss, D * 10, 'phys', { crit: true, pen: 1 });
        if (nonBoss) this.damage(nonBoss, nonBoss.hp + 1, 'true', { crit: true });
        const t = boss || nonBoss;
        this.effect({ kind: 'x', x: t.x, y: t.y, life: 0.6 });
      } else if (sub === 'shadow') {
        const sorted = live.slice().sort((a, b) => a.y - b.y).slice(0, 6);
        sorted.forEach((e, k) => {
          this.damage(e, D * 4, 'phys', { crit: true, pen: 0.5 });
          this.effect({ kind: 'shadow', x: e.x, y: e.y - 10, sx: ux, sy: uy, life: 0.4 + k * 0.05 });
        });
      }
      u.abilityT = u.abilityCd;
      this.emit('ability', sub);
      this.text(ux, uy - 56, MD.SUBCLASSES[u.cls].find((s) => s.key === sub).ability + '!', '#ffd23f', 24);
      return true;
    }

    // ----- Poder de Comando -----
    strongestSoldierDmg() {
      let m = 10;
      for (const u of this.grid) if (u) m = Math.max(m, u.dmg);
      return m;
    }
    useCommanderPower() {
      const P = this.power;
      if (!P || P.t > 0 || this.state === 'won' || this.state === 'lost') return false;
      const M = this.mods;
      const tier = M.tier || 1;
      const live = this.alive();
      const cls = M.cls;
      const CX = MD.CMD_POS.x, CY = MD.CMD_POS.y;
      const needEnemies = cls === 'mago' || cls === 'ladino' || cls === 'clerigo';
      if (needEnemies && !live.length) {
        this.emit('toast', 'Nenhum inimigo à vista');
        return false;
      }
      if (cls === 'guerreiro') {
        this.buffs = { rate: 0.4 + 0.1 * tier, dmg: tier >= 3 ? 0.1 + 0.1 * tier : 0, t: 5 + tier };
        this.effect({ kind: 'ring', x: CX, y: CY, r: 320, color: '#ff8a3d', life: 0.8 });
      } else if (cls === 'bardo') {
        this.buffs = { dmg: 0.3 + 0.1 * tier, rate: tier >= 3 ? 0.1 * (tier - 1) : 0, t: tier >= 4 ? 12 : 7 + tier };
        this.effect({ kind: 'notes', x: CX, y: CY, life: 1.2 });
        this.effect({ kind: 'ring', x: CX, y: CY, r: 320, color: '#ff7ad9', life: 0.8 });
      } else if (cls === 'paladino') {
        this.castleHp = Math.min(this.castleMax, this.castleHp + 2 + tier);
        for (const o of this.grid) if (o && o.cls === 'warrior') {
          o.hp = o.maxHp;
          o.down = 0;
        }
        if (tier >= 3) {
          const D = this.strongestSoldierDmg() * (tier >= 4 ? 4 : 2);
          for (const e of live) this.damage(e, D, 'magic', { crit: tier >= 4 });
          this.effect({ kind: 'frostall', x: 270, y: 300, life: 0.7, color: '#fff3a1' });
        }
        this.effect({ kind: 'ring', x: 270, y: G.GATE_Y + 30, r: 300, color: '#fff3a1', life: 0.8 });
      } else if (cls === 'clerigo') {
        const D = this.strongestSoldierDmg();
        for (const e of live) {
          const und = e.tags.indexOf('undead') >= 0;
          if (und) {
            e.stun = tier >= 3 ? 5 : 3;
            if (tier >= 2 && !e.boss && e.hp < e.maxHp * (0.25 + 0.1 * tier)) this.damage(e, e.hp + 1, 'true', { crit: true });
          } else e.slow = 4;
          if (tier >= 3 && !e.dead) this.damage(e, D * (tier >= 4 ? 4 : 2) * (und ? 2 : 1), 'magic');
        }
        this.castleHp = Math.min(this.castleMax, this.castleHp + (tier >= 4 ? 3 : 1));
        this.effect({ kind: 'frostall', x: 270, y: 300, life: 0.8, color: '#fff3a1' });
      } else if (cls === 'mago') {
        const n = [3, 5, 7, 9][tier - 1];
        const D = this.strongestSoldierDmg() * 3;
        const casts = tier >= 4 ? 2 : 1;
        const sorted = live.slice().sort((a, b) => b.hp - a.hp);
        for (let c = 0; c < casts; c++)
          for (let k = 0; k < n; k++) {
            const e = sorted[k % sorted.length];
            this.projs.push({ kind: 'orb', x: CX, y: CY - 40, tgt: e, speed: 700, dmg: D, dtype: 'magic', lvl: 7, delay: c * 0.6 + k * 0.07, stun: tier >= 3 ? 1 : 0 });
          }
      } else if (cls === 'ladino') {
        const n = [1, 1, 3, 5][tier - 1];
        const amt = [0.5, 0.65, 0.8, 1][tier - 1];
        const sorted = live.slice().sort((a, b) => (b.boss ? 1e9 : 0) + b.hp - ((a.boss ? 1e9 : 0) + a.hp));
        for (const e of sorted.slice(0, n)) {
          e.mark = amt;
          e.markT = 10;
          if (tier >= 4) e.slow = 10;
          this.effect({ kind: 'x', x: e.x, y: e.y, life: 0.6 });
        }
      }
      P.t = P.cd;
      this.emit('ability', 'cmd');
      const C = MD.CMD_CLASSES[cls];
      this.text(CX, CY - 80, C.power.name + '!', '#ffd23f', 26);
      return true;
    }

    stars() {
      const r = this.castleHp / this.castleMax;
      return r >= 0.8 ? 3 : r >= 0.4 ? 2 : 1;
    }
  }

  MD.Battle = Battle;
})();
