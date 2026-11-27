// ============================================================
// Crônicas de Mathair — dados do jogo
// Conteúdo de regras inspirado no SRD 5.1 (CC-BY 4.0).
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});

  // ---------- Geometria lógica (tela 540x960) ----------
  MD.G = {
    W: 540,
    H: 960,
    COLS: 5,
    ROWS: 3,
    SPAWN_Y: 86,
    GATE_Y: 520,
    BOARD_Y: 566,
    CELL: 96,
    laneX: (i) => 62 + 104 * i,
    cellX: (idx) => 62 + 104 * (idx % 5),
    cellY: (idx) => 566 + 50 + 100 * Math.floor(idx / 5),
  };

  // ---------- Níveis de evolução ----------
  MD.TIERS = [
    null,
    { name: 'Recruta', color: '#c98a4b', glow: null },
    { name: 'Soldado', color: '#cfd8e6', glow: null },
    { name: 'Veterano', color: '#ffd23f', glow: null },
    { name: 'Elite', color: '#4fe3a1', glow: 'rgba(79,227,161,0.35)' },
    { name: 'Campeão', color: '#ff4f7a', glow: 'rgba(255,79,122,0.4)' },
    { name: 'Mestre', color: '#b47bff', glow: 'rgba(180,123,255,0.45)' },
    { name: 'Lendário', color: '#7af0ff', glow: 'rgba(122,240,255,0.55)' },
  ];
  MD.MAX_TIER = 7;
  // multiplicador de dano dos heróis por classe (equilíbrio)
  MD.HERO_DMG = { warrior: 2.5, mage: 0.8, archer: 0.45, rogue: 0.55 };
  MD.HERO_TIER = 5; // ao chegar no nível 5, ganha um Emblema de Herói
  // posição do Comandante na muralha (entre as pistas 2 e 3)
  MD.CMD_POS = { x: 322, y: 556 };

  // ---------- Classes ----------
  MD.CLASSES = {
    warrior: {
      key: 'warrior',
      name: 'Guerreiro',
      role: 'Tanque · bloqueia a pista',
      desc: 'Segura os inimigos no portão da sua coluna e golpeia quem chega perto. A partir do nível 3 acerta as pistas vizinhas.',
      dmg: 12,
      rate: 1.0,
      hp: 160,
      dtype: 'phys',
      primary: 'FOR',
      color: '#e8524a',
    },
    mage: {
      key: 'mage',
      name: 'Mago',
      role: 'Dano mágico em área',
      desc: 'Lança orbes arcanos que explodem em área e ignoram armadura. A partir do nível 4 os orbes congelam (lentidão).',
      dmg: 13,
      rate: 0.75,
      splash: 46,
      dtype: 'magic',
      primary: 'INT',
      color: '#7b5cff',
    },
    archer: {
      key: 'archer',
      name: 'Arqueiro',
      role: 'Disparo rápido à distância',
      desc: 'Ataca muito rápido o inimigo mais avançado. Causa +60% contra voadores. Nível 3: 2 flechas, nível 5: 3 flechas.',
      dmg: 7,
      rate: 1.8,
      dtype: 'phys',
      primary: 'DES',
      color: '#3fb950',
    },
    rogue: {
      key: 'rogue',
      name: 'Ladino',
      role: 'Assassino da linha de fundo',
      desc: 'Some nas sombras e golpeia o inimigo mais ao fundo. Crítico alto, ignora metade da armadura e causa +50% em conjuradores.',
      dmg: 20,
      rate: 0.62,
      crit: 0.25,
      critMult: 2.2,
      dtype: 'phys',
      primary: 'DES',
      color: '#5a6b8c',
    },
  };
  MD.CLASS_KEYS = ['warrior', 'mage', 'archer', 'rogue'];

  // ---------- Subclasses (para fichas de herói) ----------
  MD.SUBCLASSES = {
    warrior: [
      { key: 'champion', name: 'Campeão', ability: 'Golpe Giratório', adesc: 'Atinge todos os inimigos perto do portão com 4x de dano e atordoa por 2s.' },
      { key: 'paladin', name: 'Paladino', ability: 'Cura Divina', adesc: 'Restaura 4 PV do castelo, cura todos os guerreiros e castiga o inimigo mais forte (6x dano radiante).' },
    ],
    mage: [
      { key: 'evoker', name: 'Evocador', ability: 'Bola de Fogo', adesc: 'Explosão gigante no maior grupo de inimigos: 6x de dano em área.' },
      { key: 'cryo', name: 'Criomante', ability: 'Cone de Frio', adesc: 'Todos os inimigos levam 2x de dano e ficam congelados por 3s.' },
    ],
    archer: [
      { key: 'hunter', name: 'Caçador', ability: 'Chuva de Flechas', adesc: '16 flechas caem sobre os inimigos, cada uma com 2x de dano.' },
      { key: 'sniper', name: 'Atirador', ability: 'Tiro Perfurante', adesc: 'Atravessa a pista mais cheia acertando todos com 5x de dano.' },
    ],
    rogue: [
      { key: 'assassin', name: 'Assassino', ability: 'Golpe Mortal', adesc: 'Elimina o inimigo mais forte (chefes levam 10x de dano).' },
      { key: 'shadow', name: 'Sombra', ability: 'Dança das Sombras', adesc: 'Golpeia os 6 inimigos mais ao fundo com 4x de dano cada.' },
    ],
  };

  // ---------- Raças (SRD) ----------
  MD.RACES = {
    human: { name: 'Humano', bonus: { FOR: 1, DES: 1, CON: 1, INT: 1, SAB: 1, CAR: 1 }, skin: '#ffd9b8', hair: '#5b3a29', desc: 'Versáteis e ambiciosos.' },
    elf: { name: 'Elfo', bonus: { DES: 2, INT: 1 }, skin: '#ffe6cf', hair: '#f3f0d6', desc: 'Graciosos, de sentidos aguçados.' },
    dwarf: { name: 'Anão', bonus: { CON: 2, FOR: 1 }, skin: '#f2c19b', hair: '#b5532b', desc: 'Robustos como a rocha.' },
    halfling: { name: 'Halfling', bonus: { DES: 2, CAR: 1 }, skin: '#ffd6b0', hair: '#8a5a2b', desc: 'Pequenos, sortudos e corajosos.' },
    halforc: { name: 'Meio-Orc', bonus: { FOR: 2, CON: 1 }, skin: '#9fcf7a', hair: '#2a2a33', desc: 'Força feroz e resistência.' },
    dragonborn: { name: 'Draconato', bonus: { FOR: 2, CAR: 1 }, skin: '#d9a441', hair: '#a23b2c', desc: 'Sangue de dragão nas veias.' },
    tiefling: { name: 'Tiferino', bonus: { CAR: 2, INT: 1 }, skin: '#d9667a', hair: '#2b1d3d', desc: 'Herança infernal e carisma.' },
    gnome: { name: 'Gnomo', bonus: { INT: 2, CON: 1 }, skin: '#ffd9c2', hair: '#ff8fb1', desc: 'Inventivos e curiosos.' },
  };
  MD.RACE_KEYS = Object.keys(MD.RACES);
  MD.ATTRS = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
  MD.ATTR_NAMES = { FOR: 'Força', DES: 'Destreza', CON: 'Constituição', INT: 'Inteligência', SAB: 'Sabedoria', CAR: 'Carisma' };
  MD.ATTR_EFFECT = {
    FOR: 'Dano (Guerreiro)',
    DES: 'Vel. de ataque (+4%/mod) · Dano (Arqueiro/Ladino)',
    CON: 'Vida do herói (+10%/mod)',
    INT: 'Dano (Mago) · Crítico (+2%/mod)',
    SAB: 'Recarga da habilidade (-5%/mod)',
    CAR: 'Ouro por abate (+6%/mod)',
  };

  MD.NAMES = {
    first: ['Aria', 'Kael', 'Lyra', 'Thorne', 'Mira', 'Darian', 'Sora', 'Ren', 'Elora', 'Bram', 'Yuki', 'Finn', 'Isolde', 'Kaito', 'Nyx', 'Orin', 'Seren', 'Tamsin', 'Vex', 'Zara', 'Hana', 'Rurik', 'Lio', 'Maeve', 'Asha', 'Corvin', 'Ilya', 'Juno', 'Rhea', 'Taro'],
    last: ['Lâmina-Rubra', 'da Aurora', 'Pé-Ligeiro', 'Coração-de-Ferro', 'Sombraluz', 'Flecha-Prata', 'do Vale', 'Martelo-Velho', 'Brisa-Fria', 'Olho-de-Falcão', 'Chama-Azul', 'Punho-Firme', 'das Brumas', 'Estrela-Cadente'],
  };

  // ---------- Monstros (SRD 5.1) ----------
  // hp/speed/atk em valores base; o estágio multiplica o hp.
  MD.MONSTERS = {
    goblin: { name: 'Goblin', hp: 40, speed: 40, atk: 6, dmg: 1, gold: 3, desc: 'Pequeno, covarde e sempre em bando.' },
    kobold: { name: 'Kobold', hp: 26, speed: 54, atk: 4, dmg: 1, gold: 2, desc: 'Reptiliano ágil que venera dragões.' },
    wolf: { name: 'Lobo', hp: 34, speed: 74, atk: 7, dmg: 1, gold: 3, tags: ['fast', 'beast'], desc: 'Caça em matilha. Muito rápido.' },
    hobgoblin: { name: 'Senhor Hobgoblin', hp: 1100, speed: 20, atk: 30, dmg: 8, gold: 60, armor: 0.3, boss: true, summon: 'goblin', desc: 'Senhor da guerra disciplinado. Convoca goblins.' },

    zombie: { name: 'Zumbi', hp: 85, speed: 25, atk: 10, dmg: 1, gold: 4, tags: ['undead'], desc: 'Lento, mas difícil de derrubar.' },
    spider: { name: 'Aranha Gigante', hp: 52, speed: 58, atk: 8, dmg: 1, gold: 3, tags: ['fast', 'beast'], desc: 'Oito patas e veneno.' },
    harpy: { name: 'Harpia', hp: 46, speed: 46, atk: 6, dmg: 1, gold: 4, flying: true, desc: 'Voa sobre os guerreiros. Arqueiros são ótimos contra ela.' },
    greenhag: { name: 'Bruxa Verde', hp: 1900, speed: 18, atk: 30, dmg: 10, gold: 90, mres: 0.25, boss: true, summon: 'spider', heal: true, tags: ['caster'], desc: 'Bruxa do pântano. Cura seus aliados e invoca aranhas.' },

    skeleton: { name: 'Esqueleto', hp: 58, speed: 36, atk: 8, dmg: 1, gold: 3, armor: 0.2, tags: ['undead'], desc: 'Ossos animados por magia sombria.' },
    bat: { name: 'Morcego Gigante', hp: 34, speed: 72, atk: 4, dmg: 1, gold: 3, flying: true, tags: ['fast', 'beast'], desc: 'Voa rápido por cima das defesas.' },
    ghoul: { name: 'Carniçal', hp: 75, speed: 58, atk: 12, dmg: 1, gold: 4, tags: ['fast', 'undead'], desc: 'Morto-vivo faminto e veloz.' },
    skelknight: { name: 'Cavaleiro Esqueleto', hp: 130, speed: 26, atk: 14, dmg: 2, gold: 6, armor: 0.55, tags: ['undead'], desc: 'Armadura pesada: use magia!' },
    lich: { name: 'Lich', hp: 3200, speed: 16, atk: 40, dmg: 12, gold: 130, mres: 0.35, boss: true, summon: 'skeleton', tags: ['caster', 'undead'], desc: 'Arquimago morto-vivo. Ergue esqueletos sem parar.' },

    orc: { name: 'Orc', hp: 115, speed: 34, atk: 14, dmg: 1, gold: 4, desc: 'Guerreiro brutal das montanhas.' },
    orcshaman: { name: 'Xamã Orc', hp: 80, speed: 30, atk: 6, dmg: 1, gold: 6, heal: true, tags: ['caster'], desc: 'Cura os aliados. Mande o ladino!' },
    griffon: { name: 'Grifo', hp: 150, speed: 56, atk: 10, dmg: 2, gold: 6, flying: true, tags: ['beast'], desc: 'Fera alada majestosa.' },
    ogre: { name: 'Ogro', hp: 330, speed: 21, atk: 26, dmg: 3, gold: 10, desc: 'Montanha de músculos.' },
    hillgiant: { name: 'Gigante da Colina', hp: 6200, speed: 15, atk: 70, dmg: 15, gold: 200, armor: 0.25, boss: true, summon: 'orc', desc: 'Arremessa pedras e esmaga muralhas.' },

    cultist: { name: 'Cultista', hp: 90, speed: 32, atk: 6, dmg: 1, gold: 5, heal: true, tags: ['caster'], desc: 'Devoto do dragão. Cura aliados.' },
    troll: { name: 'Troll', hp: 420, speed: 24, atk: 28, dmg: 3, gold: 12, regen: 0.025, desc: 'Regenera sem parar. Fogo e foco!' },
    wyrmling: { name: 'Filhote de Dragão', hp: 260, speed: 48, atk: 14, dmg: 2, gold: 10, flying: true, desc: 'Pequeno, mas já cospe fogo.' },
    reddragon: { name: 'Dragão Vermelho Ancião', hp: 15000, speed: 13, atk: 120, dmg: 20, gold: 400, armor: 0.3, mres: 0.3, boss: true, summon: 'kobold', desc: 'O terror final de Mathair.' },
  };

  // ---------- Regiões e estágios ----------
  MD.REGIONS = [
    { key: 'forest', name: 'Floresta Sussurrante', pool: ['goblin', 'kobold', 'wolf'], boss: 'hobgoblin', pal: { g1: '#7cc26b', g2: '#5aa35a', path: '#c9b07a', deco: 'tree', wall: '#9aa0ae', sky: '#a8e0ff' } },
    { key: 'swamp', name: 'Pântano das Brumas', pool: ['zombie', 'spider', 'goblin', 'harpy'], boss: 'greenhag', pal: { g1: '#7f9a5e', g2: '#5e7a4a', path: '#8a7a55', deco: 'reed', wall: '#8c8f86', sky: '#b9c9a8' } },
    { key: 'crypt', name: 'Cripta Esquecida', pool: ['skeleton', 'bat', 'ghoul', 'skelknight'], boss: 'lich', pal: { g1: '#6d6a86', g2: '#55526e', path: '#8e8aa6', deco: 'grave', wall: '#7a7890', sky: '#4b4466' } },
    { key: 'mountain', name: 'Montes de Ferro', pool: ['orc', 'orcshaman', 'griffon', 'ogre'], boss: 'hillgiant', pal: { g1: '#b8a588', g2: '#9a876c', path: '#d8c8a8', deco: 'rock', wall: '#8f8f98', sky: '#d9e6f2' } },
    { key: 'lair', name: 'Covil Escarlate', pool: ['kobold', 'cultist', 'wyrmling', 'troll'], boss: 'reddragon', pal: { g1: '#7a4a48', g2: '#5c3534', path: '#a86b4a', deco: 'lava', wall: '#6e6470', sky: '#ff9a6b' } },
  ];
  MD.STAGES_PER_REGION = 6;
  MD.TOTAL_STAGES = MD.REGIONS.length * MD.STAGES_PER_REGION;

  // Multiplicador de vida dos inimigos por estágio.
  // Gerado por tools/table.js: 50% do limite que um bot "perfeito" vence com 1 herói + Comandante.
  MD.HP_TABLE = [5.24, 4.56, 4.19, 4.32, 4.75, 2.47, 5.93, 7.65, 6.81, 7.04, 9.73, 4.1, 10.16, 13.54, 10.64, 12.03, 13.96, 10.13, 25.61, 9.39, 17.17, 17.98, 18.3, 8.41, 79.85, 22, 21.63, 22.5, 25.51, 4.56];
  MD.TUTORIAL_EASE = [0.45, 0.7, 0.85];
  MD.stageHpMul = (s) => MD.HP_TABLE[s - 1] * (MD.TUTORIAL_EASE[s - 1] || 1);

  MD.buildStage = function (s) {
    const r = Math.floor((s - 1) / MD.STAGES_PER_REGION);
    const i = (s - 1) % MD.STAGES_PER_REGION;
    const region = MD.REGIONS[r];
    const isBoss = i === MD.STAGES_PER_REGION - 1;
    const nWaves = Math.min(8, 4 + Math.floor(i / 2) + Math.floor(r / 2));
    const avail = region.pool.slice(0, Math.min(region.pool.length, 2 + i));
    const waves = [];
    for (let w = 0; w < nWaves; w++) {
      const count = 6 + w * 2 + Math.floor(s / 3);
      const list = [];
      for (let k = 0; k < count; k++) {
        // inimigos mais fortes ficam mais frequentes no final
        let pick;
        const roll = Math.random();
        if (roll < 0.45) pick = avail[0];
        else pick = avail[1 + Math.floor(Math.random() * (avail.length - 1))] || avail[0];
        list.push({ type: pick, gap: 0.55 + Math.random() * 0.55 });
      }
      waves.push(list);
    }
    if (isBoss) {
      waves.push([
        { type: avail[0], gap: 0.6 },
        { type: avail[0], gap: 0.6 },
        { type: region.boss, gap: 1.5 },
        { type: avail[1] || avail[0], gap: 0.8 },
        { type: avail[1] || avail[0], gap: 0.8 },
      ]);
    }
    return {
      num: s,
      region: r,
      regionDef: region,
      idx: i,
      isBoss,
      waves,
      hpMul: MD.stageHpMul(s),
      label: r + 1 + '-' + (i + 1),
    };
  };

  // ---------- Progressão do jogador ----------
  MD.forgeMul = (lvl) => 1 + 0.15 * lvl;
  MD.forgeCost = (lvl) => Math.floor(40 * Math.pow(1.45, lvl));
  MD.FORGE_MAX = 20;
  MD.heroXpNext = (lvl) => 80 + 60 * lvl;
  MD.HERO_MAX_LVL = 20;
  MD.heroSlotsFor = (cleared) => 1 + (cleared >= 10 ? 1 : 0) + (cleared >= 20 ? 1 : 0);
  MD.mod = (v) => Math.floor((v - 10) / 2);
})();
