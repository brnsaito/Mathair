// Gera MD.HP_TABLE: 0.5 x média geométrica da capacidade do bot com cada classe de herói
const { execSync } = require('child_process');
const caps = ['mage', 'warrior', 'archer', 'rogue'].map((c) => JSON.parse(execSync('node ' + __dirname + '/capacity.js', { env: Object.assign({}, process.env, { HEROCLS: c }) }).toString().trim().split('\n').pop()));
const table = caps[0].map((_, s) => +(0.5 * Math.pow(caps.reduce((p, c) => p * c[s], 1), 1 / caps.length)).toFixed(2));
console.log(JSON.stringify(table));
