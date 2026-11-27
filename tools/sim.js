// Simulação headless para balancear as fases: node tools/sim.js [runs]
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.MD = {};
for (const f of ['data.js', 'commander.js', 'engine.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../www/js', f), 'utf8'));
const MD = globalThis.MD;
const runs = +process.argv[2] || 6;
if (process.env.CURVE) { const [b, g, k] = process.env.CURVE.split(',').map(Number); MD.stageHpMul = (s) => b * Math.pow(1 + g * (s - 1), k); }

function forgeFor(s) {
  // ouro acumulado estimado até o estágio s (vitória + bônus de 1ª vez)
  let gold = 0; for (let k = 1; k < s; k++) gold += 2 * (25 + 10 * k);
  const f = { warrior: 0, mage: 0, archer: 0, rogue: 0 };
  let i = 0;
  while (true) { const c = MD.CLASS_KEYS[i % 4]; const cost = MD.forgeCost(f[c]); if (cost > gold) break; gold -= cost; f[c]++; i++; }
  return f;
}
function cmdLvl(s) {
  // XP estimado do comandante até o estágio s (60+15k por vitória)
  let xp = 0, l = 1;
  for (let k = 1; k < s; k++) xp += 60 + 15 * k;
  while (l < 20 && xp >= MD.cmdXpNext(l)) { xp -= MD.cmdXpNext(l); l++; }
  return l;
}
function heroFor(s) {
  if (process.env.NOHERO) return [];
  const lvl = Math.min(20, 1 + Math.floor((s - 1) * 0.55));
  const H = {
    mage: { cls: 'mage', sub: 'evoker', race: 'gnome', attrs: { FOR: 10, DES: 13, CON: 12, INT: 15, SAB: 12, CAR: 10 } },
    warrior: { cls: 'warrior', sub: 'champion', race: 'halforc', attrs: { FOR: 15, DES: 12, CON: 14, INT: 10, SAB: 11, CAR: 9 } },
    archer: { cls: 'archer', sub: 'hunter', race: 'elf', attrs: { FOR: 10, DES: 15, CON: 12, INT: 12, SAB: 11, CAR: 10 } },
    rogue: { cls: 'rogue', sub: 'assassin', race: 'halfling', attrs: { FOR: 10, DES: 15, CON: 12, INT: 12, SAB: 11, CAR: 10 } },
  };
  const hs = [Object.assign({ id: 'h1', lvl }, H[process.env.HEROCLS || 'mage'])];
  if (s > 10) hs.push({ id: 'h2', cls: 'warrior', sub: 'champion', race: 'dwarf', lvl: lvl - 3, attrs: { FOR: 15, DES: 12, CON: 14, INT: 10, SAB: 11, CAR: 9 } });
  if (s > 20) hs.push({ id: 'h3', cls: 'rogue', sub: 'shadow', race: 'elf', lvl: lvl - 6, attrs: { FOR: 10, DES: 15, CON: 12, INT: 12, SAB: 11, CAR: 10 } });
  return hs;
}
function play(s) {
  const CMDCLS = process.env.CMDCLS || 'bardo';
  const save = { forge: forgeFor(s), cleared: s - 1, commander: process.env.NOCMD ? null : MD.autoCommander(CMDCLS, cmdLvl(s)) };
  const b = new MD.Battle(s, save, { headless: true });
  const heroes = heroFor(s);
  let t = 0;
  while (b.state !== 'won' && b.state !== 'lost' && t < 1500) {
    // bot
    for (const h of heroes) if (b.deployedHeroes.length < b.heroSlots && b.deployedHeroes.indexOf(h.id) < 0) {
      const e = b.emptyCells(); const pref = [2, 7, 1, 3, 12]; const c = pref.find((p) => e.indexOf(p) >= 0); if (e.length) b.deployHero(h, c != null ? c : e[0]);
    }
    let did = true;
    while (did) { did = false; for (let i = 0; i < 15; i++) if (b.canMerge(b.grid[i])) { b.autoMerge(i); did = true; break; } }
    while (b.gold >= b.cost() && b.emptyCells().length) b.summon();
    if (b.power && b.power.t <= 0 && b.alive().length > 3) b.useCommanderPower();
    if (!process.env.NOABIL) for (let i = 0; i < 15; i++) if (b.grid[i] && b.grid[i].hero) b.useAbility(i);
    b.update(0.05); t += 0.05;
  }
  return { won: b.state === 'won', hp: b.castleHp, t };
}
let line = '';
for (let s = 1; s <= MD.TOTAL_STAGES; s++) {
  let w = 0, hp = 0, tt = 0;
  for (let r = 0; r < runs; r++) { const o = play(s); if (o.won) w++; hp += o.hp; tt += o.t; }
  console.log(`stage ${String(s).padStart(2)}  win ${w}/${runs}  hp ${(hp / runs).toFixed(1)}  time ${(tt / runs).toFixed(0)}s  forge ${JSON.stringify(Object.values(forgeFor(s)))}`);
}
