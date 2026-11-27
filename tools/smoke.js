// Teste rápido do motor: cada classe de comandante x herói, com timeout
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.MD = {};
for (const f of ['data.js', 'commander.js', 'engine.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../www/js', f), 'utf8'));
for (const c of MD.CMD_CLASS_KEYS) for (const lvl of [1, 5, 11, 20]) {
  const save = { forge: { warrior: 0, mage: 0, archer: 0, rogue: 0 }, cleared: 0, commander: MD.autoCommander(c, lvl) };
  const b = new MD.Battle(1 + (lvl % 30), save, { headless: true });
  b.deployHero({ id: 'h', cls: 'warrior', sub: 'champion', race: 'human', lvl: 1, attrs: { FOR: 14, DES: 12, CON: 13, INT: 10, SAB: 10, CAR: 10 } }, 2);
  const t0 = Date.now(); let t = 0;
  while (b.state !== 'won' && b.state !== 'lost' && t < 600) {
    for (let i = 0; i < 15; i++) if (b.canMerge(b.grid[i])) { b.autoMerge(i); break; }
    while (b.gold >= b.cost() && b.emptyCells().length) b.summon();
    if (b.power.t <= 0) b.useCommanderPower();
    b.update(0.05); t += 0.05;
    if (Date.now() - t0 > 5000) { console.log('TRAVOU', c, lvl, t.toFixed(1)); process.exit(1); }
  }
  console.log(c, lvl, b.state, b.castleHp + '/' + b.castleMax, t.toFixed(0) + 's');
}
