// Para cada estágio, acha o maior multiplicador de vida que o bot vence com >=12 PV
process.argv = ['', '', '1'];
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').replace(/let line = ''[\s\S]*$/, '');
eval(src);
const out = [];
for (let s = 1; s <= MD.TOTAL_STAGES; s++) {
  let lo = 0.2, hi = 400;
  for (let it = 0; it < 11; it++) {
    const m = Math.sqrt(lo * hi);
    MD.stageHpMul = () => m;
    let ok = 0; for (let r = 0; r < 3; r++) { const o = play(s); if (o.won && o.hp >= 12) ok++; }
    if (ok === 3) lo = m; else hi = m;
  }
  out.push(+lo.toFixed(2));
  console.log(s, lo.toFixed(2));
}
console.log(JSON.stringify(out));
