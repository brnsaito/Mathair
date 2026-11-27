// Gera MD.HP_TABLE: 0.5 x média geométrica da capacidade do bot
// para cada combinação (classe do Comandante x classe do herói).
const { execFile } = require('child_process');
const run = (env) => new Promise((res, rej) => execFile('node', [__dirname + '/capacity.js'], { env: Object.assign({}, process.env, env) }, (e, out) => (e ? rej(e) : res(JSON.parse(out.trim().split('\n').pop())))));
(async () => {
  const jobs = [];
  for (const c of ['guerreiro', 'paladino', 'clerigo', 'bardo', 'mago', 'ladino']) for (const h of ['mage', 'warrior', 'archer', 'rogue']) jobs.push({ CMDCLS: c, HEROCLS: h });
  const caps = [];
  for (let i = 0; i < jobs.length; i += 6) caps.push(...(await Promise.all(jobs.slice(i, i + 6).map(run))));
  const table = caps[0].map((_, s) => +(0.5 * Math.pow(caps.reduce((p, c) => p * c[s], 1), 1 / caps.length)).toFixed(2));
  console.log(JSON.stringify(table));
})();
