// ============================================================
// O COMANDANTE — personagem principal, líder do exército.
// Ficha adaptada da 5ª edição (SRD 5.1): classes com tabela de
// progressão 1–20, bônus de proficiência, perícias, especialização,
// antecedentes e talentos. Tudo se converte em bônus para os soldados.
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});

  MD.CMD_MAX_LVL = 20;
  MD.cmdXpNext = (l) => 80 + 40 * l;
  MD.profBonus = (l) => 2 + Math.floor((l - 1) / 4);
  MD.ASI_LEVELS = [4, 8, 12, 16, 19];
  MD.powerTier = (l) => (l >= 17 ? 4 : l >= 11 ? 3 : l >= 5 ? 2 : 1);

  // ---------- Perícias ----------
  // eff: [chave de modificador, valor por ponto de bônus da perícia]
  MD.SKILLS = {
    atletismo: { name: 'Atletismo', attr: 'FOR', eff: [['hp_warrior', 0.04], ['dmg_warrior', 0.02]], txt: 'Guerreiros: +{0}% vida e +{1}% dano' },
    acrobacia: { name: 'Acrobacia', attr: 'DES', eff: [['rate_archer', 0.02], ['dmg_archer', 0.02]], txt: 'Arqueiros: +{0}% vel. de ataque e +{1}% dano' },
    furtividade: { name: 'Furtividade', attr: 'DES', eff: [['crit_rogue', 0.015], ['dmg_rogue', 0.02]], txt: 'Ladinos: +{0}% crítico e +{1}% dano' },
    prestidigitacao: { name: 'Prestidigitação', attr: 'DES', eff: [['summon_discount', 0.008]], txt: 'Invocar custa {0}% menos' },
    arcanismo: { name: 'Arcanismo', attr: 'INT', eff: [['dmg_mage', 0.04]], txt: 'Magos: +{0}% dano' },
    historia: { name: 'História', attr: 'INT', eff: [['gold_wave', 0.06]], txt: '+{0}% de ouro ao vencer uma onda' },
    investigacao: { name: 'Investigação', attr: 'INT', eff: [['armor_pen', 0.015]], txt: 'Ignora {0}% da armadura inimiga' },
    natureza: { name: 'Natureza', attr: 'INT', eff: [['vs_beast', 0.05]], txt: '+{0}% dano contra feras' },
    religiao: { name: 'Religião', attr: 'INT', eff: [['vs_undead', 0.05]], txt: '+{0}% dano contra mortos-vivos' },
    percepcao: { name: 'Percepção', attr: 'SAB', eff: [['vs_flying', 0.05]], txt: '+{0}% dano contra voadores' },
    intuicao: { name: 'Intuição', attr: 'SAB', eff: [['hero_cd', 0.02]], txt: 'Habilidades dos heróis recarregam {0}% mais rápido' },
    medicina: { name: 'Medicina', attr: 'SAB', eff: [['warrior_regen', 0.1]], txt: 'Guerreiros regeneram +{0}%' },
    sobrevivencia: { name: 'Sobrevivência', attr: 'SAB', eff: [['castle_hp', 0.5]], txt: '+{0} PV no castelo', flat: true },
    intimidacao: { name: 'Intimidação', attr: 'CAR', eff: [['enemy_slow', 0.012]], txt: 'Inimigos {0}% mais lentos' },
    persuasao: { name: 'Persuasão', attr: 'CAR', eff: [['gold_kill', 0.03]], txt: '+{0}% de ouro por abate' },
    atuacao: { name: 'Atuação', attr: 'CAR', eff: [['rate_all', 0.01]], txt: 'Todos os soldados: +{0}% vel. de ataque' },
  };
  MD.SKILL_KEYS = Object.keys(MD.SKILLS);

  // ---------- Antecedentes ----------
  MD.BACKGROUNDS = {
    soldado: { name: 'Soldado', skills: ['atletismo', 'intimidacao'], desc: 'Veterano de guerras antigas.' },
    sabio: { name: 'Sábio', skills: ['arcanismo', 'historia'], desc: 'Anos em bibliotecas arcanas.' },
    acolito: { name: 'Acólito', skills: ['intuicao', 'religiao'], desc: 'Criado em um templo.' },
    criminoso: { name: 'Criminoso', skills: ['furtividade', 'prestidigitacao'], desc: 'Contatos no submundo.' },
    artista: { name: 'Artista', skills: ['acrobacia', 'atuacao'], desc: 'Encanta multidões.' },
    forasteiro: { name: 'Forasteiro', skills: ['atletismo', 'sobrevivencia'], desc: 'Cresceu nas terras selvagens.' },
    nobre: { name: 'Nobre', skills: ['historia', 'persuasao'], desc: 'Nascido para liderar.' },
    eremita: { name: 'Eremita', skills: ['medicina', 'natureza'], desc: 'Viveu isolado com a natureza.' },
  };
  MD.RACE_SKILL = { elf: 'percepcao', halforc: 'intimidacao' };

  // ---------- Talentos ----------
  MD.FEATS = {
    lider: { name: 'Líder Inspirador', desc: 'Todos os soldados: +8% dano e +4% vel. de ataque.', mods: { dmg_all: 0.08, rate_all: 0.04 } },
    atirador: { name: 'Atirador de Elite', desc: 'Arqueiros: +25% dano e +10% crítico.', mods: { dmg_archer: 0.25, crit_archer: 0.1 } },
    armasGrandes: { name: 'Mestre de Armas Grandes', desc: 'Guerreiros: +30% dano e +10% crítico.', mods: { dmg_warrior: 0.3, crit_warrior: 0.1 } },
    sentinela: { name: 'Sentinela', desc: 'Guerreiros alcançam pistas vizinhas desde o nível 1 e inimigos bloqueados causam -15% dano.', mods: { warrior_reach: 1, enemy_dmg_red: 0.15 } },
    escudos: { name: 'Mestre de Escudos', desc: 'Guerreiros: +35% vida e voltam do nocaute 30% mais rápido.', mods: { hp_warrior: 0.35, ko_time: 0.3 } },
    conjurador: { name: 'Conjurador de Guerra', desc: 'Magos: +25% área e +12% dano.', mods: { mage_splash: 0.25, dmg_mage: 0.12 } },
    elemental: { name: 'Adepto Elemental', desc: 'Dano mágico ignora resistência mágica. Magos +8% dano.', mods: { ignore_mres: 1, dmg_mage: 0.08 } },
    espreitador: { name: 'Espreitador', desc: 'Ladinos golpeiam +1 alvo e causam +10% dano.', mods: { rogue_targets: 1, dmg_rogue: 0.1 } },
    sortudo: { name: 'Sortudo', desc: '3 vezes por batalha, um inimigo que passar pela muralha não causa dano.', mods: { lucky: 3 } },
    alerta: { name: 'Alerta', desc: '+40 de ouro inicial e Poder de Comando recarrega 10% mais rápido.', mods: { gold_start: 40, power_cd: 0.1 } },
    robusto: { name: 'Robusto', desc: '+5 PV no castelo.', mods: { castle_hp: 5 } },
    curandeiro: { name: 'Curandeiro', desc: 'Guerreiros regeneram +50% e o castelo recupera 1 PV a cada onda.', mods: { warrior_regen: 0.5, castle_regen_wave: 1 } },
    habilidoso: { name: 'Habilidoso', desc: 'Ganhe proficiência em 3 perícias à sua escolha.', mods: {}, skills: 3 },
  };
  MD.FEAT_KEYS = Object.keys(MD.FEATS);

  // ---------- Classes de Comandante ----------
  // features: tabela de progressão. mods pode ser objeto ou função (cmd, ctx) => objeto
  MD.CMD_CLASSES = {
    guerreiro: {
      name: 'Guerreiro',
      sub: 'Mestre de Batalha',
      sprite: 'warrior',
      primary: 'FOR',
      skillChoices: 2,
      skills: ['acrobacia', 'atletismo', 'historia', 'intuicao', 'intimidacao', 'percepcao', 'sobrevivencia'],
      desc: 'Comandante de linha de frente. Fortalece os guerreiros e acelera o exército inteiro.',
      power: { name: 'Grito de Comando', tiers: ['Todos os soldados atacam 50% mais rápido por 6s.', '+60% vel. de ataque por 7s.', '+70% vel. de ataque e +30% dano por 8s.', '+80% vel. de ataque e +40% dano por 9s.'] },
      features: [
        { lvl: 1, name: 'Estilo de Combate: Defesa', desc: 'Guerreiros +15% vida.', mods: { hp_warrior: 0.15 } },
        { lvl: 2, name: 'Surto de Ação', desc: 'Poder de Comando recarrega 20% mais rápido.', mods: { power_cd: 0.2 } },
        { lvl: 3, name: 'Superioridade em Combate', desc: 'Guerreiros golpeiam +1 alvo.', mods: { warrior_targets: 1 } },
        { lvl: 5, name: 'Ataque Extra', desc: 'Guerreiros +20% dano.', mods: { dmg_warrior: 0.2 } },
        { lvl: 6, name: 'Disciplina Marcial', desc: 'Todos os soldados +5% dano.', mods: { dmg_all: 0.05 } },
        { lvl: 7, name: 'Atleta Notável', desc: 'Guerreiros regeneram o dobro.', mods: { warrior_regen: 1 } },
        { lvl: 9, name: 'Indomável', desc: 'Castelo +3 PV.', mods: { castle_hp: 3 } },
        { lvl: 10, name: 'Estilo de Combate: Proteção', desc: 'Inimigos bloqueados causam -20% dano.', mods: { enemy_dmg_red: 0.2 } },
        { lvl: 11, name: 'Ataque Extra (2)', desc: 'Guerreiros +25% dano.', mods: { dmg_warrior: 0.25 } },
        { lvl: 13, name: 'Indomável (2)', desc: 'Castelo +3 PV.', mods: { castle_hp: 3 } },
        { lvl: 14, name: 'Comandante Tático', desc: 'Todos os soldados +6% vel. de ataque.', mods: { rate_all: 0.06 } },
        { lvl: 15, name: 'Superioridade Aprimorada', desc: 'Guerreiros golpeiam +1 alvo.', mods: { warrior_targets: 1 } },
        { lvl: 17, name: 'Surto de Ação (2)', desc: 'Poder recarrega mais 20% rápido.', mods: { power_cd: 0.2 } },
        { lvl: 18, name: 'Sobrevivente', desc: 'Guerreiros voltam do nocaute na metade do tempo.', mods: { ko_time: 0.5 } },
        { lvl: 20, name: 'Ataque Extra (3)', desc: 'Todos os soldados +15% dano.', mods: { dmg_all: 0.15 } },
      ],
    },
    paladino: {
      name: 'Paladino',
      sub: 'Juramento de Devoção',
      sprite: 'warrior',
      look: { main: '#f3e7c0', sec: '#3b6fd8', hair: '#ffe27a' },
      primary: 'CAR',
      skillChoices: 2,
      skills: ['atletismo', 'intuicao', 'intimidacao', 'medicina', 'persuasao', 'religiao'],
      desc: 'Guardião sagrado. Protege o castelo, cura os guerreiros e destrói mortos-vivos.',
      power: { name: 'Cura pelas Mãos', tiers: ['Castelo +3 PV e todos os guerreiros curados e de pé.', 'Castelo +4 PV e cura total.', 'Castelo +5 PV, cura total e luz que fere todos os inimigos.', 'Castelo +6 PV e Avatar Sagrado: luz devastadora em todos os inimigos.'] },
      features: [
        { lvl: 1, name: 'Sentido Divino', desc: '+15% dano contra mortos-vivos.', mods: { vs_undead: 0.15 } },
        { lvl: 2, name: 'Destruição Divina', desc: 'Guerreiros +15% dano.', mods: { dmg_warrior: 0.15 } },
        { lvl: 3, name: 'Saúde Divina', desc: 'Castelo +2 PV.', mods: { castle_hp: 2 } },
        { lvl: 5, name: 'Ataque Extra', desc: 'Guerreiros +20% dano.', mods: { dmg_warrior: 0.2 } },
        { lvl: 6, name: 'Aura de Proteção', desc: 'Guerreiros recebem 5% menos dano por modificador de Carisma (mín. 5%).', mods: (c, x) => ({ enemy_dmg_red: 0.05 * Math.max(1, x.mod.CAR) }) },
        { lvl: 7, name: 'Aura de Devoção', desc: 'Curandeiros inimigos curam 50% menos.', mods: { enemy_heal_red: 0.5 } },
        { lvl: 9, name: 'Bênção do Juramento', desc: 'Todos os soldados +6% dano.', mods: { dmg_all: 0.06 } },
        { lvl: 10, name: 'Aura de Coragem', desc: 'Todos os soldados +10% vel. de ataque.', mods: { rate_all: 0.1 } },
        { lvl: 11, name: 'Destruição Divina Aprimorada', desc: 'Todos +10% dano e +20% contra mortos-vivos.', mods: { dmg_all: 0.1, vs_undead: 0.2 } },
        { lvl: 14, name: 'Toque Purificador', desc: 'Poder recarrega 25% mais rápido.', mods: { power_cd: 0.25 } },
        { lvl: 15, name: 'Pureza de Espírito', desc: 'Castelo +3 PV.', mods: { castle_hp: 3 } },
        { lvl: 18, name: 'Auras Ampliadas', desc: 'Inimigos 10% mais lentos e todos +5% vel. de ataque.', mods: { enemy_slow: 0.1, rate_all: 0.05 } },
        { lvl: 20, name: 'Avatar Sagrado', desc: 'Todos os soldados +15% dano.', mods: { dmg_all: 0.15 } },
      ],
    },
    clerigo: {
      name: 'Clérigo',
      sub: 'Domínio da Vida',
      sprite: 'mage',
      look: { main: '#f4f1ff', sec: '#ffd23f', hair: '#7a4a2a' },
      headgear: 'circlet',
      weapon: 'mace',
      primary: 'SAB',
      skillChoices: 2,
      skills: ['historia', 'intuicao', 'medicina', 'persuasao', 'religiao'],
      desc: 'Sustenta o exército: regeneração, castelo resistente e poder contra mortos-vivos.',
      power: { name: 'Canalizar Divindade', tiers: ['Expulsar Mortos-Vivos: mortos-vivos atordoados 3s, demais inimigos lentos. Castelo +1 PV.', 'Destruir Mortos-Vivos: mortos-vivos fracos são destruídos.', 'Luz que fere todos os inimigos e atordoa mortos-vivos 5s.', 'Intervenção maior: dano sagrado massivo e castelo +3 PV.'] },
      features: [
        { lvl: 1, name: 'Discípulo da Vida', desc: 'Guerreiros regeneram +50%.', mods: { warrior_regen: 0.5 } },
        { lvl: 2, name: 'Canalizar Divindade', desc: 'Poder recarrega 10% mais rápido.', mods: { power_cd: 0.1 } },
        { lvl: 3, name: 'Arma Espiritual', desc: 'Todos os soldados +5% dano.', mods: { dmg_all: 0.05 } },
        { lvl: 5, name: 'Destruir Mortos-Vivos', desc: '+20% dano contra mortos-vivos.', mods: { vs_undead: 0.2 } },
        { lvl: 6, name: 'Curandeiro Abençoado', desc: 'Castelo recupera 1 PV a cada onda.', mods: { castle_regen_wave: 1 } },
        { lvl: 7, name: 'Escudo da Fé', desc: 'Guerreiros +20% vida.', mods: { hp_warrior: 0.2 } },
        { lvl: 8, name: 'Golpe Divino', desc: 'Todos os soldados +10% dano.', mods: { dmg_all: 0.1 } },
        { lvl: 10, name: 'Intervenção Divina', desc: '1 vez por batalha, se o castelo cair, ele volta com 10 PV.', mods: { divine: 1 } },
        { lvl: 11, name: 'Benção', desc: 'Todos os soldados +6% vel. de ataque.', mods: { rate_all: 0.06 } },
        { lvl: 14, name: 'Golpe Divino Aprimorado', desc: 'Todos os soldados +10% dano.', mods: { dmg_all: 0.1 } },
        { lvl: 17, name: 'Cura Suprema', desc: 'Castelo recupera +1 PV a cada onda.', mods: { castle_regen_wave: 1 } },
        { lvl: 18, name: 'Canalizar Divindade (3)', desc: 'Poder recarrega 20% mais rápido.', mods: { power_cd: 0.2 } },
        { lvl: 20, name: 'Intervenção Aprimorada', desc: 'Todos +10% dano. Castelo +5 PV.', mods: { dmg_all: 0.1, castle_hp: 5 } },
      ],
    },
    bardo: {
      name: 'Bardo',
      sub: 'Colégio do Conhecimento',
      sprite: 'archer',
      look: { main: '#d8427a', sec: '#ffd23f', hair: '#ff9a3d' },
      headgear: 'circlet',
      weapon: 'lute',
      primary: 'CAR',
      skillChoices: 3,
      skills: 'all',
      expertise: [3, 10],
      desc: 'Inspira o exército: o melhor comandante de suporte, com muitas perícias.',
      power: { name: 'Inspiração de Bardo', tiers: ['Todos os soldados +40% dano por 8s.', '+50% dano por 9s.', '+60% dano e +20% vel. de ataque por 10s.', '+70% dano e +30% vel. de ataque por 12s.'] },
      features: [
        { lvl: 1, name: 'Inspiração de Bardo', desc: 'Todos os soldados +4% dano.', mods: { dmg_all: 0.04 } },
        { lvl: 2, name: 'Versatilidade', desc: 'Soma metade da proficiência nas perícias não treinadas.', mods: { jack: 1 } },
        { lvl: 3, name: 'Especialização', desc: 'Escolha 2 perícias para dobrar a proficiência.', mods: {} },
        { lvl: 3, name: 'Palavras Cortantes', desc: 'Inimigos 8% mais lentos.', mods: { enemy_slow: 0.08 } },
        { lvl: 5, name: 'Fonte de Inspiração', desc: 'Poder recarrega 25% mais rápido.', mods: { power_cd: 0.25 } },
        { lvl: 6, name: 'Contra-encanto', desc: 'Curandeiros inimigos curam 50% menos.', mods: { enemy_heal_red: 0.5 } },
        { lvl: 6, name: 'Segredos Mágicos', desc: 'Magos +15% dano.', mods: { dmg_mage: 0.15 } },
        { lvl: 10, name: 'Especialização (2)', desc: 'Mais 2 perícias especializadas.', mods: {} },
        { lvl: 10, name: 'Canção de Descanso', desc: 'Castelo recupera 1 PV a cada onda.', mods: { castle_regen_wave: 1 } },
        { lvl: 14, name: 'Perícia Inigualável', desc: 'Todos os soldados +8% vel. de ataque.', mods: { rate_all: 0.08 } },
        { lvl: 18, name: 'Grande Maestro', desc: 'Todos os soldados +10% dano.', mods: { dmg_all: 0.1 } },
        { lvl: 20, name: 'Inspiração Superior', desc: 'O Poder começa a batalha pronto. Todos +8% dano.', mods: { power_ready: 1, dmg_all: 0.08 } },
      ],
    },
    mago: {
      name: 'Mago',
      sub: 'Escola de Evocação',
      sprite: 'mage',
      look: { main: '#2b5fd8', sec: '#7af0ff' },
      primary: 'INT',
      skillChoices: 2,
      skills: ['arcanismo', 'historia', 'intuicao', 'investigacao', 'medicina', 'religiao'],
      desc: 'Mestre arcano. Amplifica os magos e dispara Mísseis Mágicos devastadores.',
      power: { name: 'Mísseis Mágicos', tiers: ['3 mísseis nos inimigos mais fortes (cada um = 3x o maior dano do seu exército).', '5 mísseis.', '7 mísseis, que também atordoam 1s.', '9 mísseis lançados duas vezes.'] },
      features: [
        { lvl: 1, name: 'Recuperação Arcana', desc: 'Habilidades dos heróis recarregam 10% mais rápido.', mods: { hero_cd: 0.1 } },
        { lvl: 2, name: 'Esculpir Magias', desc: 'Magos +15% área.', mods: { mage_splash: 0.15 } },
        { lvl: 3, name: 'Magia Arcana', desc: 'Magos +10% dano.', mods: { dmg_mage: 0.1 } },
        { lvl: 5, name: 'Bola de Fogo', desc: 'Todos os soldados +5% dano.', mods: { dmg_all: 0.05 } },
        { lvl: 6, name: 'Truque Potente', desc: 'Magos +20% dano.', mods: { dmg_mage: 0.2 } },
        { lvl: 7, name: 'Pele de Pedra', desc: 'Guerreiros +20% vida.', mods: { hp_warrior: 0.2 } },
        { lvl: 9, name: 'Muralha de Força', desc: 'Castelo +3 PV.', mods: { castle_hp: 3 } },
        { lvl: 10, name: 'Evocação Fortalecida', desc: 'Magos +5% dano por modificador de Inteligência.', mods: (c, x) => ({ dmg_mage: 0.05 * Math.max(1, x.mod.INT) }) },
        { lvl: 11, name: 'Velocidade', desc: 'Todos os soldados +8% vel. de ataque.', mods: { rate_all: 0.08 } },
        { lvl: 14, name: 'Sobrecarga', desc: 'Poder recarrega 30% mais rápido.', mods: { power_cd: 0.3 } },
        { lvl: 17, name: 'Desejo', desc: 'Todos os soldados +10% dano.', mods: { dmg_all: 0.1 } },
        { lvl: 18, name: 'Domínio de Magia', desc: 'Magos +25% dano.', mods: { dmg_mage: 0.25 } },
        { lvl: 20, name: 'Magia Assinatura', desc: 'Dano mágico ignora resistência mágica. Magos +15% área.', mods: { ignore_mres: 1, mage_splash: 0.15 } },
      ],
    },
    ladino: {
      name: 'Ladino',
      sub: 'Assassino',
      sprite: 'rogue',
      look: { main: '#2a2f44', sec: '#7b5cff', hair: '#e8e8f0' },
      primary: 'DES',
      skillChoices: 4,
      skills: ['acrobacia', 'atletismo', 'intuicao', 'intimidacao', 'investigacao', 'percepcao', 'atuacao', 'persuasao', 'prestidigitacao', 'furtividade'],
      expertise: [1, 6],
      desc: 'Estrategista das sombras. Marca alvos, fortalece ladinos e economiza ouro.',
      power: { name: 'Marcar Alvo', tiers: ['O inimigo mais forte recebe +50% de dano de todos por 10s.', '+65% de dano recebido.', 'Marca os 3 inimigos mais fortes (+80%).', 'Marca 5 inimigos (+100%) e eles ficam lentos.'] },
      features: [
        { lvl: 1, name: 'Ataque Furtivo', desc: 'Ladinos +8% dano a cada 2 níveis (escala como o dado de ataque furtivo).', mods: (c) => ({ dmg_rogue: 0.08 * Math.ceil(c.lvl / 2) }) },
        { lvl: 1, name: 'Especialização', desc: 'Escolha 2 perícias para dobrar a proficiência.', mods: {} },
        { lvl: 2, name: 'Ação Ardilosa', desc: 'Invocar custa 10% menos.', mods: { summon_discount: 0.1 } },
        { lvl: 3, name: 'Assassinar', desc: 'Ladinos +15% crítico.', mods: { crit_rogue: 0.15 } },
        { lvl: 5, name: 'Esquiva Sobrenatural', desc: 'Inimigos que passam pela muralha causam -1 de dano (mín. 1).', mods: { leak_red: 1 } },
        { lvl: 6, name: 'Especialização (2)', desc: 'Mais 2 perícias especializadas.', mods: {} },
        { lvl: 7, name: 'Evasão', desc: 'Ladinos golpeiam +1 alvo.', mods: { rogue_targets: 1 } },
        { lvl: 9, name: 'Infiltração', desc: '+30 de ouro inicial.', mods: { gold_start: 30 } },
        { lvl: 11, name: 'Talento Confiável', desc: 'Arqueiros e ladinos +10% crítico.', mods: { crit_archer: 0.1, crit_rogue: 0.1 } },
        { lvl: 13, name: 'Impostor', desc: '+20% de ouro por abate.', mods: { gold_kill: 0.2 } },
        { lvl: 14, name: 'Sentido Cego', desc: '+20% dano contra voadores.', mods: { vs_flying: 0.2 } },
        { lvl: 17, name: 'Golpe Letal', desc: 'Ladinos +30% dano.', mods: { dmg_rogue: 0.3 } },
        { lvl: 18, name: 'Elusivo', desc: 'Todos os soldados +8% vel. de ataque.', mods: { rate_all: 0.08 } },
        { lvl: 20, name: 'Golpe de Sorte', desc: 'Todos os soldados +10% crítico.', mods: { crit_all: 0.1 } },
      ],
    },
  };
  MD.CMD_CLASS_KEYS = Object.keys(MD.CMD_CLASSES);

  // ---------- funções da ficha ----------
  MD.cmdAttrs = function (cmd) {
    const race = MD.RACES[cmd.race];
    const out = {};
    for (const a of MD.ATTRS) out[a] = Math.min(20, cmd.attrs[a] + ((race && race.bonus[a]) || 0) + ((cmd.asi && cmd.asi[a]) || 0));
    return out;
  };
  MD.cmdProficient = function (cmd) {
    const set = {};
    const bg = MD.BACKGROUNDS[cmd.bg];
    if (bg) bg.skills.forEach((s) => (set[s] = 1));
    if (MD.RACE_SKILL[cmd.race]) set[MD.RACE_SKILL[cmd.race]] = 1;
    (cmd.skills || []).forEach((s) => (set[s] = 1));
    (cmd.feats || []).forEach((f) => (f.skills || []).forEach((s) => (set[s] = 1)));
    return set;
  };
  // número de especializações liberadas até o nível atual
  MD.cmdExpertiseSlots = function (cmd) {
    const C = MD.CMD_CLASSES[cmd.cls];
    return (C.expertise || []).filter((l) => l <= cmd.lvl).length * 2;
  };
  MD.cmdFeatSlots = function (cmd) {
    return MD.ASI_LEVELS.filter((l) => l <= cmd.lvl).length;
  };
  MD.cmdPending = function (cmd) {
    if (!cmd) return null;
    if ((cmd.feats || []).length < MD.cmdFeatSlots(cmd)) return 'feat';
    if ((cmd.expertise || []).length < MD.cmdExpertiseSlots(cmd)) return 'expertise';
    return null;
  };
  MD.cmdFeatures = function (cmd) {
    return MD.CMD_CLASSES[cmd.cls].features.filter((f) => f.lvl <= cmd.lvl);
  };
  // bônus total de uma perícia
  MD.cmdSkillBonus = function (cmd, key, ctx) {
    ctx = ctx || MD.cmdCtx(cmd);
    const S = MD.SKILLS[key];
    let b = ctx.mod[S.attr];
    if (ctx.prof[key]) b += ctx.pb;
    else if (ctx.jack) b += Math.floor(ctx.pb / 2);
    if ((cmd.expertise || []).indexOf(key) >= 0) b += ctx.pb;
    return b;
  };
  MD.cmdCtx = function (cmd) {
    const at = MD.cmdAttrs(cmd);
    const mod = {};
    for (const a of MD.ATTRS) mod[a] = MD.mod(at[a]);
    const jack = MD.CMD_CLASSES[cmd.cls].features.some((f) => f.lvl <= cmd.lvl && f.mods && f.mods.jack);
    return { at, mod, pb: MD.profBonus(cmd.lvl), prof: MD.cmdProficient(cmd), jack };
  };
  MD.skillEffectValues = function (key, b) {
    const S = MD.SKILLS[key];
    return S.eff.map(([k, per]) => (S.flat ? Math.floor(Math.max(0, b) * per) : Math.round(Math.max(0, b) * per * 100)));
  };
  MD.skillEffectText = function (key, b) {
    const vals = MD.skillEffectValues(key, b);
    return MD.SKILLS[key].txt.replace(/\{(\d)\}/g, (_, i) => vals[+i]);
  };

  // Soma todos os modificadores do comandante → usados pelo motor
  const CAPS = { summon_discount: 0.4, enemy_slow: 0.45, hero_cd: 0.5, power_cd: 0.6, armor_pen: 0.8, enemy_dmg_red: 0.6, ko_time: 0.7, enemy_heal_red: 0.9 };
  MD.commanderMods = function (cmd) {
    const m = {};
    const add = (k, v) => (m[k] = (m[k] || 0) + v);
    if (!cmd) return m;
    const ctx = MD.cmdCtx(cmd);
    // Bônus de proficiência = liderança: todos os soldados +PB×2% dano
    add('dmg_all', ctx.pb * 0.02);
    for (const f of MD.cmdFeatures(cmd)) {
      const fm = typeof f.mods === 'function' ? f.mods(cmd, ctx) : f.mods || {};
      for (const k in fm) add(k, fm[k]);
    }
    for (const f of cmd.feats || []) {
      if (f.key === 'asi') continue;
      const fm = MD.FEATS[f.key].mods;
      for (const k in fm) add(k, fm[k]);
    }
    for (const k of MD.SKILL_KEYS) {
      const b = MD.cmdSkillBonus(cmd, k, ctx);
      if (b <= 0) continue;
      const S = MD.SKILLS[k];
      for (const [mk, per] of S.eff) add(mk, S.flat ? Math.floor(b * per) : b * per);
    }
    for (const k in CAPS) if (m[k] > CAPS[k]) m[k] = CAPS[k];
    m.tier = MD.powerTier(cmd.lvl);
    m.cls = cmd.cls;
    m.lvl = cmd.lvl;
    return m;
  };

  // Comandante automático (usado no simulador de balanceamento)
  MD.autoCommander = function (cls, lvl) {
    const C = MD.CMD_CLASSES[cls];
    const pool = C.skills === 'all' ? MD.SKILL_KEYS : C.skills;
    const prim = C.primary;
    const attrs = { FOR: 10, DES: 12, CON: 12, INT: 10, SAB: 11, CAR: 10 };
    attrs[prim] = 15;
    const cmd = { name: 'Bot', race: 'human', cls, bg: 'nobre', attrs, asi: {}, lvl, xp: 0, skills: pool.filter((s) => s !== 'historia' && s !== 'persuasao').slice(0, C.skillChoices), feats: [], expertise: [] };
    const order = ['lider', 'robusto', 'atirador', 'armasGrandes', 'conjurador'];
    for (let i = 0; i < MD.cmdFeatSlots(cmd); i++) cmd.feats.push({ key: order[i], lvl: MD.ASI_LEVELS[i] });
    const prof = Object.keys(MD.cmdProficient(cmd));
    cmd.expertise = prof.slice(0, MD.cmdExpertiseSlots(cmd));
    return cmd;
  };
})();
