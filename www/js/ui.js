// ============================================================
// Telas (DOM): título, hub, mapa, guilda, criação de ficha,
// forja, bestiário, modais de batalha.
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});
  const UI = (MD.UI = {});
  const $ui = () => document.getElementById('ui');
  const portraitCache = {};

  function img(kind, a, b, c, size) {
    const key = [kind, a, b, c, size].join('|');
    if (!portraitCache[key]) portraitCache[key] = MD.portrait(kind, a, b, c, size);
    return portraitCache[key];
  }
  UI.img = img;
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  function h(html) {
    const d = document.createElement('div');
    d.innerHTML = html.trim();
    return d.firstChild;
  }
  function on(root, sel, fn) {
    root.querySelectorAll(sel).forEach((el) =>
      el.addEventListener('click', (ev) => {
        MD.sfx('tap');
        fn(el, ev);
      })
    );
  }
  UI.clear = function () {
    $ui().innerHTML = '';
  };
  UI.show = function (el) {
    UI.clear();
    $ui().appendChild(el);
    return el;
  };
  UI.modal = function (inner, opts) {
    opts = opts || {};
    const bg = h('<div class="modal-bg"><div class="modal">' + inner + '</div></div>');
    const opened = performance.now();
    if (opts.dismiss)
      bg.addEventListener('click', (e) => {
        // ignora o "clique fantasma" do mesmo toque que abriu o modal
        if (e.target !== bg || performance.now() - opened < 400) return;
        bg.remove();
        if (opts.onDismiss) opts.onDismiss();
      });
    $ui().appendChild(bg);
    return bg;
  };
  let toastT = null;
  UI.toast = function (msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 1400);
  };
  function goldPill() {
    return '<span class="pill"><span class="coin"></span>' + MD.save.gold + '</span>';
  }
  function embPill() {
    return '<span class="pill"><span class="emb"></span>' + MD.totalEmblems() + '</span>';
  }
  function topbar(title, back) {
    return '<div class="topbar">' + (back ? '<button class="btn icon gray" data-back>◀</button>' : '') + '<h2 class="ol-s">' + title + '</h2>' + goldPill() + '</div>';
  }
  function starsStr(n) {
    let s = '';
    for (let i = 0; i < 3; i++) s += i < n ? '★' : '<i>★</i>';
    return s;
  }

  // ============================================================
  // TÍTULO
  // ============================================================
  UI.title = function () {
    MD.setMode('menu');
    const el = UI.show(
      h(`<div class="screen bgfancy title-wrap">
        <h1 class="logo">
          <span class="l1 ol-s">CRÔNICAS DE</span>
          <span class="l2 ol">MATHAIR</span>
          <span class="l3 ol-s">MERGE DEFENSE</span>
        </h1>
        <div class="lineup">
          <img src="${img('hero', 'archer', 5, 'elf')}">
          <img src="${img('hero', 'warrior', 5, 'dwarf')}">
          <img src="${img('hero', 'mage', 5, 'tiefling')}">
          <img src="${img('hero', 'rogue', 5, 'halfling')}">
        </div>
        <button class="btn big gold tap" data-play style="width:300px">JOGAR</button>
        <div style="height:14px"></div>
        <button class="btn small gray" data-help>Como jogar</button>
        <div class="credits">Regras e monstros inspirados no SRD 5.1 (CC-BY 4.0, Wizards of the Coast).<br>Personagens e mundo originais.</div>
      </div>`)
    );
    on(el, '[data-play]', () => {
      MD.unlockAudio();
      if (!MD.save.commander) UI.createCommander();
      else UI.hub();
    });
    on(el, '[data-help]', () => UI.help());
  };

  UI.help = function () {
    const m = UI.modal(
      `<h2 class="ol">Como jogar</h2>
      <div class="help">
        <p><b>Invocar:</b> gaste ouro para chamar um herói aleatório (Guerreiro, Mago, Arqueiro ou Ladino) para o tabuleiro.</p>
        <p><b>Evoluir:</b> junte <b>3 iguais</b> (mesma classe e nível): arraste um sobre o outro ou toque e use “Evoluir”. Eles viram 1 do nível seguinte.</p>
        <p><b>Guerreiro</b> bloqueia a pista da sua coluna e segura os inimigos no portão. <b>Arqueiro</b> e <b>Mago</b> atacam à distância (o mago causa dano mágico em área). <b>Ladino</b> golpeia a <b>linha de fundo</b>: os inimigos mais distantes, como curandeiros.</p>
        <p><b>Fichas de Herói:</b> a cada unidade que chega ao <b>nível 5</b> você ganha um <b>Emblema</b>. Na Guilda, use o emblema para criar a ficha de um herói (raça, subclasse e atributos rolados em 4d6). Heróis entram na batalha pelo botão HERÓI, sobem de nível entre fases e têm uma habilidade especial: toque neles quando o “!” aparecer.</p>
        <p><b>Comandante:</b> seu personagem principal fica na muralha. Suas <b>perícias</b>, <b>talentos</b> e características de classe (níveis 1 a 20) fortalecem todos os soldados. Toque nele quando o <b>!</b> aparecer para usar o Poder de Comando.</p>
        <p><b>Forja:</b> use o ouro das vitórias para fortalecer cada classe para sempre.</p>
      </div>
      <button class="btn gold" data-ok style="width:100%">Entendi!</button>`,
      { dismiss: true }
    );
    on(m, '[data-ok]', () => m.remove());
  };

  // ============================================================
  // HUB
  // ============================================================
  function cmdTile() {
    const c = MD.save.commander;
    if (!c) return '';
    const pend = MD.cmdPending(c);
    const need = MD.cmdXpNext(c.lvl);
    return `<div class="card tile wide cmdcard" data-go="cmd" style="margin-bottom:14px;min-height:150px;justify-content:flex-start">
      ${pend ? '<div class="badge">!</div>' : ''}
      <img src="${img('cmd', c.cls, c.race)}" style="width:130px;height:130px;margin:-10px 0">
      <div style="text-align:left;flex:1;min-width:0">
        <div class="s" style="text-align:left;color:var(--gold);font-weight:900">COMANDANTE</div>
        <div class="t ol-s" style="font-size:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</div>
        <div class="s" style="text-align:left">${MD.CMD_CLASSES[c.cls].name} · Nível ${c.lvl} · Prof. +${MD.profBonus(c.lvl)}</div>
        <div class="xpbar"><div style="width:${c.lvl >= 20 ? 100 : Math.round((c.xp / need) * 100)}%"></div></div>
        ${pend ? '<div class="s" style="text-align:left;color:var(--gold)">✨ Nova escolha disponível!</div>' : '<div class="s" style="text-align:left">Ficha, perícias e talentos ▶</div>'}
      </div></div>`;
  }

  UI.hub = function () {
    MD.setMode('menu');
    const s = MD.save;
    const next = Math.min(s.cleared + 1, MD.TOTAL_STAGES);
    const emb = MD.totalEmblems();
    let notice = '';
    if (!s.heroes.length && emb) notice = '<div class="notice">✨ Você tem um <b>Emblema de Herói</b>! Vá à <b>Guilda</b> e crie a ficha do seu primeiro herói antes de lutar.</div>';
    else if (emb) notice = '<div class="notice">✨ Você tem ' + emb + ' emblema(s) para criar novas fichas na Guilda!</div>';
    const el = UI.show(
      h(`<div class="screen scroll bgfancy">
        <div class="topbar"><h2 class="ol-s">Mathair</h2>${embPill()}${goldPill()}</div>
        <div class="body">
          ${notice}
          ${cmdTile()}
          <div class="hub-grid">
            <div class="card tile wide" data-go="map">
              <img src="${img('monster', 'goblin')}" style="width:96px;height:96px">
              <div style="text-align:left">
                <div class="t ol-s" style="font-size:28px">Campanha</div>
                <div class="s" style="text-align:left">Próxima: Fase ${MD.buildStage(next).label}<br>${MD.REGIONS[Math.floor((next - 1) / 6)].name}</div>
              </div>
            </div>
            <div class="card tile" data-go="guild">
              ${emb ? '<div class="badge">' + emb + '</div>' : ''}
              <img src="${img('hero', 'warrior', 5, 'human')}">
              <div class="t ol-s">Guilda</div><div class="s">Fichas de herói (${s.heroes.length})</div>
            </div>
            <div class="card tile" data-go="forge">
              <img src="${img('unit', 'mage', 6)}">
              <div class="t ol-s">Forja</div><div class="s">Fortaleça as classes</div>
            </div>
            <div class="card tile" data-go="best">
              <img src="${img('monster', 'wyrmling')}">
              <div class="t ol-s">Bestiário</div><div class="s">${Object.keys(s.seen).length}/${Object.keys(MD.MONSTERS).length} monstros</div>
            </div>
            <div class="card tile" data-go="opts">
              <img src="${img('unit', 'rogue', 3)}">
              <div class="t ol-s">Opções</div><div class="s">Som, ajuda, progresso</div>
            </div>
          </div>
        </div>
      </div>`)
    );
    on(el, '[data-go]', (b) => {
      const g = b.dataset.go;
      if (g === 'map') UI.map();
      else if (g === 'guild') UI.guild();
      else if (g === 'forge') UI.forge();
      else if (g === 'best') UI.bestiary();
      else if (g === 'opts') UI.options();
      else if (g === 'cmd') UI.commanderSheet();
    });
  };

  // ============================================================
  // MAPA
  // ============================================================
  UI.map = function () {
    const s = MD.save;
    let html = '';
    MD.REGIONS.forEach((R, r) => {
      let nodes = '';
      for (let i = 0; i < 6; i++) {
        const n = r * 6 + i + 1;
        const locked = n > s.cleared + 1;
        const st = s.stars[n] || 0;
        nodes += `<div class="node ${i === 5 ? 'boss' : ''} ${locked ? 'locked' : ''} ${n === s.cleared + 1 ? 'next' : ''}" data-st="${n}">
          <span class="ol-s">${locked ? '🔒' : i === 5 ? '☠' : i + 1}</span>
          ${!locked && n <= s.cleared ? '<span class="stars ol-s">' + starsStr(st) + '</span>' : ''}
        </div>`;
      }
      const g1 = R.pal.g1, g2 = R.pal.g2;
      html += `<div class="region" style="background:linear-gradient(135deg, ${g1}, ${g2})">
        <div style="display:flex;align-items:center;gap:8px">
          <div style="flex:1"><h3 class="ol-s">${r + 1}. ${R.name}</h3>
          <div class="sub ol-s" style="-webkit-text-stroke:2px var(--ol)">Chefe: ${MD.MONSTERS[R.boss].name}</div></div>
          <img src="${img('monster', R.boss)}" style="width:76px;height:76px;margin:-10px 0 -6px">
        </div>
        <div class="nodes">${nodes}</div>
        <div style="height:12px"></div>
      </div>`;
    });
    const el = UI.show(h(`<div class="screen scroll bgfancy">${topbar('Campanha', true)}<div class="body">${html}</div></div>`));
    on(el, '[data-back]', () => UI.hub());
    on(el, '[data-st]', (b) => {
      const n = +b.dataset.st;
      if (n > s.cleared + 1) return;
      UI.preBattle(n);
    });
    // rola até a fase atual
    const nx = el.querySelector('.node.next');
    if (nx) setTimeout(() => nx.scrollIntoView({ block: 'center' }), 30);
  };

  UI.preBattle = function (n) {
    const st = MD.buildStage(n);
    const types = {};
    st.waves.forEach((w) => w.forEach((e) => (types[e.type] = 1)));
    const ports = Object.keys(types)
      .map((t) => `<img src="${img('monster', t)}" style="width:64px;height:64px" title="${esc(MD.MONSTERS[t].name)}">`)
      .join('');
    const noHero = !MD.save.heroes.length;
    const m = UI.modal(
      `<h2 class="ol">Fase ${st.label}</h2>
      <p style="margin:0 0 6px">${st.regionDef.name}${st.isBoss ? ' · <b style="color:#ff9a3d">CHEFE</b>' : ''}</p>
      <p style="margin:0">${st.waves.length} ondas · Inimigos:</p>
      <div class="row" style="gap:2px;margin:6px 0 10px">${ports}</div>
      ${noHero && MD.totalEmblems() ? '<div class="notice" style="font-size:14px">Dica: crie um herói na Guilda antes. Ele faz muita diferença!</div>' : ''}
      <div class="row"><button class="btn gray" data-x>Voltar</button><button class="btn green" data-go>LUTAR!</button></div>`,
      { dismiss: true }
    );
    on(m, '[data-x]', () => m.remove());
    on(m, '[data-go]', () => {
      m.remove();
      MD.startBattle(n);
    });
  };

  // ============================================================
  // GUILDA — fichas de herói
  // ============================================================
  function clsName(h_) {
    const sub = MD.SUBCLASSES[h_.cls].find((x) => x.key === h_.sub);
    return MD.RACES[h_.race].name + ' · ' + MD.CLASSES[h_.cls].name + ' ' + (sub ? sub.name : '');
  }
  UI.guild = function () {
    const s = MD.save;
    const emb = MD.totalEmblems();
    let cards = s.heroes
      .map(
        (hr, i) => `<div class="card hcard" data-h="${i}">
        <span class="lv">Nv ${hr.lvl}</span>
        <img src="${img('hero', hr.cls, 5, hr.race)}">
        <div class="n ol-s">${esc(hr.name)}</div>
        <div class="c">${clsName(hr)}</div>
      </div>`
      )
      .join('');
    cards += `<div class="card hcard new" data-new>
      <div class="plus ol">+</div>
      <div class="n ol-s">Nova ficha</div>
      <div class="c">${emb ? 'Emblemas: ' + emb : 'Precisa de 1 emblema<br>(evolua uma unidade ao Nv 5)'}</div>
    </div>`;
    const el = UI.show(
      h(`<div class="screen scroll bgfancy">${topbar('Guilda dos Heróis', true)}
        <div class="body">
          <p style="margin:0 0 12px;color:var(--muted);font-size:14px">Vagas de herói por batalha: <b style="color:#fff">${MD.heroSlotsFor(s.cleared)}</b> (aumenta ao vencer as fases 10 e 20).</p>
          <div class="heroes">${cards}</div>
        </div></div>`)
    );
    on(el, '[data-back]', () => UI.hub());
    on(el, '[data-h]', (b) => UI.heroSheet(s.heroes[+b.dataset.h]));
    on(el, '[data-new]', () => {
      if (!emb) return UI.toast('Sem emblemas de herói');
      UI.create();
    });
  };

  UI.heroStatsHtml = function (hr) {
    const at = MD.heroAttrTotal(hr);
    const st = MD.unitStats({ cls: hr.cls, lvl: 5 }, MD.save.forge, hr);
    const C = MD.CLASSES[hr.cls];
    const sub = MD.SUBCLASSES[hr.cls].find((x) => x.key === hr.sub);
    const attrs = MD.ATTRS.map((a) => {
      const m = MD.mod(at[a]);
      return `<div class="attr ${a === C.primary ? 'prim' : ''}"><div class="k">${a}</div><div class="v">${at[a]}</div><div class="m">${m >= 0 ? '+' : ''}${m}</div></div>`;
    }).join('');
    return `<div class="attrs">${attrs}</div>
      <div class="stats">
        <div>Dano: <b>${Math.round(st.dmg)}</b></div>
        <div>Ataques/s: <b>${st.rate.toFixed(2)}</b></div>
        ${hr.cls === 'warrior' ? `<div>Vida: <b>${Math.round(st.hp)}</b></div>` : ''}
        <div>Crítico: <b>${Math.round(st.crit * 100)}%</b></div>
        <div>Recarga: <b>${st.abilityCd.toFixed(1)}s</b></div>
        ${MD.mod(at.CAR) > 0 ? `<div>Ouro: <b>+${6 * MD.mod(at.CAR)}%</b></div>` : ''}
      </div>
      <div class="abil"><b>${sub.ability}</b><br>${sub.adesc}${hr.cls === 'warrior' ? '<br><i>Passiva: Muralha de Escudos (bloqueia também as pistas vizinhas).</i>' : ''}</div>`;
  };

  UI.heroSheet = function (hr) {
    const need = MD.heroXpNext(hr.lvl);
    const m = UI.modal(
      `<div class="sheet">
        <div class="head">
          <img src="${img('hero', hr.cls, 5, hr.race)}">
          <div style="flex:1;min-width:0">
            <div class="nm ol-s">${esc(hr.name)}</div>
            <div class="cl">${clsName(hr)}</div>
            <div style="font-weight:900">Nível ${hr.lvl}${hr.lvl >= MD.HERO_MAX_LVL ? ' (máx.)' : ''}</div>
            <div class="xpbar"><div style="width:${hr.lvl >= MD.HERO_MAX_LVL ? 100 : Math.round((hr.xp / need) * 100)}%"></div></div>
            <div style="font-size:12px;color:var(--muted)">${hr.lvl >= MD.HERO_MAX_LVL ? '' : hr.xp + ' / ' + need + ' XP'}</div>
          </div>
        </div>
        ${UI.heroStatsHtml(hr)}
      </div>
      <div class="row"><button class="btn red small" data-del>Aposentar</button><button class="btn gold" data-ok>Fechar</button></div>`,
      { dismiss: true }
    );
    on(m, '[data-ok]', () => m.remove());
    on(m, '[data-del]', () => {
      const c = UI.modal(`<h2 class="ol">Aposentar?</h2><p>${esc(hr.name)} deixará a guilda para sempre. Você recebe 1 emblema de ${MD.CLASSES[hr.cls].name} de volta.</p>
        <div class="row"><button class="btn gray" data-n>Não</button><button class="btn red" data-y>Sim</button></div>`);
      on(c, '[data-n]', () => c.remove());
      on(c, '[data-y]', () => {
        MD.save.heroes = MD.save.heroes.filter((x) => x.id !== hr.id);
        MD.save.emblems[hr.cls] = (MD.save.emblems[hr.cls] || 0) + 1;
        MD.persist();
        c.remove();
        m.remove();
        UI.guild();
      });
    });
  };

  // ---------- criação de ficha ----------
  function roll4d6() {
    const d = [0, 0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6));
    d.sort((a, b) => a - b);
    return d[1] + d[2] + d[3];
  }
  function randName() {
    const N = MD.NAMES;
    return N.first[Math.floor(Math.random() * N.first.length)] + ' ' + N.last[Math.floor(Math.random() * N.last.length)];
  }
  UI.create = function () {
    const s = MD.save;
    const E = s.emblems;
    const canCls = (c) => (E[c] || 0) + (E.any || 0) > 0;
    const st = {
      cls: MD.CLASS_KEYS.find(canCls),
      sub: null,
      race: 'human',
      name: randName(),
      attrs: null,
      rerolls: 1,
      sel: null,
    };
    st.sub = MD.SUBCLASSES[st.cls][0].key;

    function assign(rolls) {
      // maior valor → atributo principal, segundo → CON, resto aleatório
      rolls.sort((a, b) => b - a);
      const prim = MD.CLASSES[st.cls].primary;
      const order = [prim, prim === 'CON' ? 'DES' : 'CON'];
      const rest = MD.ATTRS.filter((a) => order.indexOf(a) < 0).sort(() => Math.random() - 0.5);
      const out = {};
      order.concat(rest).forEach((a, i) => (out[a] = rolls[i]));
      return out;
    }
    st.attrs = assign([0, 0, 0, 0, 0, 0].map(roll4d6));

    const el = UI.show(h(`<div class="screen scroll bgfancy">${topbar('Nova Ficha', true)}<div class="body" id="cbody"></div></div>`));
    on(el, '[data-back]', () => UI.guild());
    const body = el.querySelector('#cbody');

    function render() {
      const prev = { cls: st.cls, race: st.race, sub: st.sub, attrs: st.attrs, lvl: 1, xp: 0, name: st.name };
      const clsOpts = MD.CLASS_KEYS.map((c) => {
        const cnt = (E[c] || 0) + (E.any || 0);
        return `<div class="opt ${st.cls === c ? 'on' : ''} ${cnt ? '' : 'off'}" data-cls="${c}">
          ${cnt ? '<span class="cnt">' + cnt + '</span>' : ''}
          <img src="${img('unit', c, 3)}">${MD.CLASSES[c].name}</div>`;
      }).join('');
      const subOpts = MD.SUBCLASSES[st.cls]
        .map((x) => `<div class="opt ${st.sub === x.key ? 'on' : ''}" data-sub="${x.key}">${x.name}<small><b>${x.ability}</b>: ${x.adesc}</small></div>`)
        .join('');
      const raceOpts = MD.RACE_KEYS.map((r) => {
        const R = MD.RACES[r];
        const b = Object.keys(R.bonus)
          .map((k) => '+' + R.bonus[k] + ' ' + k)
          .join(' ');
        return `<div class="opt ${st.race === r ? 'on' : ''}" data-race="${r}"><img src="${img('hero', st.cls, 5, r, 64)}">${R.name}<small>${r === 'human' ? '+1 em tudo' : b}</small></div>`;
      }).join('');
      const prim = MD.CLASSES[st.cls].primary;
      const at = MD.heroAttrTotal(prev);
      const attrHtml = MD.ATTRS.map((a) => {
        const v = st.attrs[a];
        const bonus = at[a] - v;
        return `<div class="attr ${a === prim ? 'prim' : ''} ${st.sel === a ? 'sel' : ''}" data-attr="${a}">
          <div class="k">${a}</div><div class="v">${v}${bonus ? '<span style="font-size:15px;color:#2fbf71">+' + bonus + '</span>' : ''}</div><div class="m">${MD.ATTR_NAMES[a]}</div></div>`;
      }).join('');
      body.innerHTML = `
        <div class="preview"><img src="${img('hero', st.cls, 5, st.race)}"></div>
        <div class="step"><h4 class="ol-s">1. Classe</h4><div class="opts c4">${clsOpts}</div></div>
        <div class="step"><h4 class="ol-s">2. Subclasse</h4><div class="opts c2">${subOpts}</div></div>
        <div class="step"><h4 class="ol-s">3. Raça</h4><div class="opts c4">${raceOpts}</div></div>
        <div class="step"><h4 class="ol-s">4. Nome</h4>
          <div class="row" style="flex-wrap:nowrap"><input class="name" maxlength="22" value="${esc(st.name)}"><button class="btn icon gray" data-rname>🎲</button></div></div>
        <div class="step"><h4 class="ol-s">5. Atributos (4d6, descarta o menor)</h4>
          <p style="margin:0 0 4px;font-size:13px;color:var(--muted)">Toque em dois atributos para trocar os valores. Principal de ${MD.CLASSES[st.cls].name}: <b style="color:#fff">${MD.ATTR_NAMES[prim]}</b>.</p>
          <div class="attrs" id="attrs">${attrHtml}</div>
          <button class="btn small ${st.rerolls ? 'pink' : 'gray'}" data-roll ${st.rerolls ? '' : 'disabled'} style="width:100%">🎲 Rolar de novo (${st.rerolls})</button>
        </div>
        <div class="step"><h4 class="ol-s">Prévia</h4>${UI.heroStatsHtml(prev).replace(/<div class="attrs">[\s\S]*?<\/div>\s*<div class="stats">/, '<div class="stats">')}</div>
        <button class="btn big gold" data-create style="width:100%">CRIAR HERÓI</button>
        <div style="height:30px"></div>`;
      const inp = body.querySelector('input.name');
      inp.addEventListener('input', () => (st.name = inp.value));
      inp.addEventListener('pointerdown', (e) => e.stopPropagation());
      on(body, '[data-cls]', (b) => {
        st.cls = b.dataset.cls;
        st.sub = MD.SUBCLASSES[st.cls][0].key;
        st.attrs = assign(MD.ATTRS.map((a) => st.attrs[a]));
        render();
      });
      on(body, '[data-sub]', (b) => {
        st.sub = b.dataset.sub;
        render();
      });
      on(body, '[data-race]', (b) => {
        st.race = b.dataset.race;
        render();
      });
      on(body, '[data-rname]', () => {
        st.name = randName();
        render();
      });
      on(body, '[data-attr]', (b) => {
        const a = b.dataset.attr;
        if (!st.sel) st.sel = a;
        else {
          const t = st.attrs[a];
          st.attrs[a] = st.attrs[st.sel];
          st.attrs[st.sel] = t;
          st.sel = null;
        }
        render();
      });
      on(body, '[data-roll]', () => {
        if (!st.rerolls) return;
        st.rerolls--;
        const box = body.querySelector('#attrs');
        box.querySelectorAll('.v').forEach((v) => (v.innerHTML = '<span class="dice">🎲</span>'));
        MD.sfx('dice');
        setTimeout(() => {
          st.attrs = assign([0, 0, 0, 0, 0, 0].map(roll4d6));
          render();
        }, 600);
      });
      on(body, '[data-create]', () => {
        const name = (st.name || '').trim() || randName();
        if ((E[st.cls] || 0) > 0) E[st.cls]--;
        else E.any--;
        const hero = { id: 'h' + Date.now().toString(36) + Math.floor(Math.random() * 1000), name, race: st.race, cls: st.cls, sub: st.sub, attrs: st.attrs, lvl: 1, xp: 0 };
        s.heroes.push(hero);
        MD.persist();
        MD.sfx('emblem');
        const m = UI.modal(`<h2 class="ol">Herói criado!</h2>
          <img src="${img('hero', hero.cls, 5, hero.race)}" style="width:160px;height:160px">
          <p><b style="font-size:22px">${esc(hero.name)}</b><br>${clsName(hero)}</p>
          <p style="font-size:14px">Na batalha, toque em <b>HERÓI</b> para colocá-lo em campo. Quando o <b>!</b> aparecer, toque nele para usar a habilidade.</p>
          <button class="btn gold" data-ok style="width:100%">Avante!</button>`);
        on(m, '[data-ok]', () => {
          m.remove();
          UI.guild();
        });
      });
    }
    render();
  };

  // ============================================================
  // FORJA
  // ============================================================
  UI.forge = function () {
    const s = MD.save;
    const rows = MD.CLASS_KEYS.map((c) => {
      const lv = s.forge[c];
      const cost = MD.forgeCost(lv);
      const max = lv >= MD.FORGE_MAX;
      let bar = '';
      for (let i = 0; i < MD.FORGE_MAX; i++) bar += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
      return `<div class="card frow">
        <img src="${img('unit', c, Math.min(7, 1 + Math.floor(lv / 3)))}">
        <div class="info"><div class="n ol-s">${MD.CLASSES[c].name} <span style="color:var(--gold)">+${lv}</span></div>
          <div class="d">${MD.CLASSES[c].role}<br>Dano +${Math.round(lv * 15)}%${c === 'warrior' ? ' · Vida +' + lv * 10 + '%' : ''}</div>
          <div class="lvbar">${bar}</div></div>
        <button class="btn small gold" data-up="${c}" ${max || s.gold < cost ? 'disabled' : ''}>${max ? 'MÁX' : '<span class="coin"></span>' + cost}</button>
      </div>`;
    }).join('');
    const el = UI.show(
      h(`<div class="screen scroll bgfancy">${topbar('Forja', true)}<div class="body">
        <p style="margin:0 0 12px;color:var(--muted);font-size:14px">Melhorias permanentes: valem para todas as unidades e heróis da classe.</p>
        ${rows}
        <div class="card" style="font-size:14px;line-height:1.4">
          <b style="color:var(--gold)">Classes</b><br>
          ${MD.CLASS_KEYS.map((c) => '<b>' + MD.CLASSES[c].name + ':</b> ' + MD.CLASSES[c].desc).join('<br>')}
        </div>
      </div></div>`)
    );
    on(el, '[data-back]', () => UI.hub());
    on(el, '[data-up]', (b) => {
      const c = b.dataset.up;
      const cost = MD.forgeCost(s.forge[c]);
      if (s.gold < cost) return;
      s.gold -= cost;
      s.forge[c]++;
      MD.persist();
      MD.sfx('coin');
      UI.forge();
    });
  };

  // ============================================================
  // BESTIÁRIO
  // ============================================================
  UI.bestiary = function () {
    const s = MD.save;
    const cards = Object.keys(MD.MONSTERS)
      .map((k) => {
        const seen = s.seen[k];
        return `<div class="card mcard ${seen ? '' : 'unk'}" data-m="${k}"><img src="${img('monster', k)}"><div class="n">${seen ? MD.MONSTERS[k].name : '???'}</div></div>`;
      })
      .join('');
    const el = UI.show(h(`<div class="screen scroll bgfancy">${topbar('Bestiário', true)}<div class="body"><div class="best">${cards}</div></div></div>`));
    on(el, '[data-back]', () => UI.hub());
    on(el, '[data-m]', (b) => {
      const k = b.dataset.m;
      if (!s.seen[k]) return UI.toast('Ainda não encontrado');
      const M = MD.MONSTERS[k];
      const tags = [];
      if (M.boss) tags.push('Chefe');
      if (M.flying) tags.push('Voador');
      if ((M.tags || []).indexOf('fast') >= 0) tags.push('Rápido');
      if (M.armor) tags.push('Armadura ' + Math.round(M.armor * 100) + '%');
      if (M.mres) tags.push('Resist. mágica ' + Math.round(M.mres * 100) + '%');
      if (M.heal) tags.push('Curandeiro');
      if (M.regen) tags.push('Regeneração');
      if (M.summon) tags.push('Invoca ' + MD.MONSTERS[M.summon].name);
      const m = UI.modal(
        `<h2 class="ol">${M.name}</h2><img src="${img('monster', k, null, null, 120)}" style="width:180px;height:180px">
        <div class="tags">${tags.map((t) => '<span class="tag">' + t + '</span>').join('')}</div>
        <p>${M.desc}</p><button class="btn gold" data-ok style="width:100%">Fechar</button>`,
        { dismiss: true }
      );
      on(m, '[data-ok]', () => m.remove());
    });
  };

  // ============================================================
  // OPÇÕES
  // ============================================================
  UI.options = function () {
    const s = MD.save;
    const el = UI.show(
      h(`<div class="screen scroll bgfancy">${topbar('Opções', true)}<div class="body col">
        <button class="btn ${s.settings.sound ? 'green' : 'gray'}" data-snd>Som: ${s.settings.sound ? 'LIGADO' : 'DESLIGADO'}</button>
        <button class="btn ${s.settings.shake ? 'green' : 'gray'}" data-shk>Tremor de tela: ${s.settings.shake ? 'LIGADO' : 'DESLIGADO'}</button>
        <button class="btn" data-help>Como jogar</button>
        <div class="card" style="font-size:14px;line-height:1.5">
          Fases vencidas: <b>${s.cleared}/${MD.TOTAL_STAGES}</b><br>
          Batalhas: <b>${s.stats.battles}</b> · Monstros derrotados: <b>${s.stats.kills}</b><br>
          Estrelas: <b>${Object.values(s.stars).reduce((a, b) => a + b, 0)}/${MD.TOTAL_STAGES * 3}</b>
        </div>
        <button class="btn red small" data-reset>Apagar progresso</button>
        <p style="font-size:12px;color:var(--muted);text-align:center">Crônicas de Mathair · v1.0<br>Conteúdo de regras do SRD 5.1 sob CC-BY 4.0.</p>
      </div></div>`)
    );
    on(el, '[data-back]', () => UI.hub());
    on(el, '[data-snd]', () => {
      s.settings.sound = !s.settings.sound;
      MD.persist();
      UI.options();
    });
    on(el, '[data-shk]', () => {
      s.settings.shake = !s.settings.shake;
      MD.persist();
      UI.options();
    });
    on(el, '[data-help]', () => UI.help());
    on(el, '[data-reset]', () => {
      const m = UI.modal(`<h2 class="ol">Apagar tudo?</h2><p>Todo o progresso, heróis e ouro serão perdidos.</p>
        <div class="row"><button class="btn gray" data-n>Cancelar</button><button class="btn red" data-y>Apagar</button></div>`);
      on(m, '[data-n]', () => m.remove());
      on(m, '[data-y]', () => {
        MD.resetSave();
        m.remove();
        UI.title();
      });
    });
  };

  // ============================================================
  // MODAIS DA BATALHA
  // ============================================================
  UI.closePop = function () {
    const p = $ui().querySelector('.unit-pop');
    if (p) p.remove();
  };
  UI.unitPop = function (b, idx, actions) {
    UI.closePop();
    const u = b.grid[idx];
    if (!u) return;
    const C = MD.CLASSES[u.cls];
    let html;
    if (u.hero) {
      const sub = MD.SUBCLASSES[u.cls].find((x) => x.key === u.hero.sub);
      html = `<div class="unit-pop"><img src="${img('hero', u.cls, 5, u.hero.race)}">
        <div class="info"><div class="name ol-s">${esc(u.hero.name)}</div>
        <div class="meta">${C.name} ${sub.name} · Nv ${u.hero.lvl}<br>Dano ${Math.round(u.dmg)} · ${u.rate.toFixed(2)}/s<br><b style="color:var(--gold)">${sub.ability}</b>: ${u.abilityT > 0 ? 'recarga ' + Math.ceil(u.abilityT) + 's' : 'PRONTA!'}</div></div>
        <div class="acts"><button class="btn small gold" data-ab ${u.abilityT > 0 ? 'disabled' : ''}>Usar</button><button class="btn small gray" data-x>✕</button></div></div>`;
    } else {
      const can = b.canMerge(u);
      html = `<div class="unit-pop"><img src="${img('unit', u.cls, u.lvl)}">
        <div class="info"><div class="name ol-s">${C.name} <span style="color:${MD.TIERS[u.lvl].color}">Nv ${u.lvl}</span></div>
        <div class="meta">${MD.TIERS[u.lvl].name} · ${C.role}<br>Dano ${Math.round(u.dmg)} · ${u.rate.toFixed(2)} ataques/s${u.cls === 'warrior' ? ' · Vida ' + Math.round(u.maxHp) : ''}<br>${u.lvl >= MD.MAX_TIER ? 'Nível máximo!' : can ? '<b style="color:var(--green)">3 iguais: pode evoluir!</b>' : 'Junte 3 iguais para evoluir'}</div></div>
        <div class="acts">
          ${can ? '<button class="btn small green" data-mg>Evoluir</button>' : ''}
          <button class="btn small red" data-sell><span class="coin"></span>+${b.sellValue(u)}</button>
          <button class="btn small gray" data-x>✕</button></div></div>`;
    }
    const el = h(html);
    $ui().appendChild(el);
    on(el, '[data-x]', () => actions.close());
    on(el, '[data-sell]', () => actions.sell(idx));
    on(el, '[data-mg]', () => actions.merge(idx));
    on(el, '[data-ab]', () => actions.ability(idx));
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
  };

  UI.heroPicker = function (b, onPick) {
    const s = MD.save;
    const list = s.heroes.filter((hr) => b.deployedHeroes.indexOf(hr.id) < 0);
    if (!list.length) {
      UI.toast(s.heroes.length ? 'Todos os heróis já estão em campo' : 'Crie um herói na Guilda!');
      return null;
    }
    const cards = list
      .map(
        (hr) => `<div class="card hcard" data-pick="${hr.id}" style="padding:6px">
        <span class="lv">Nv ${hr.lvl}</span><img src="${img('hero', hr.cls, 5, hr.race)}" style="width:96px;height:96px">
        <div class="n ol-s" style="font-size:15px">${esc(hr.name)}</div><div class="c" style="font-size:12px">${MD.CLASSES[hr.cls].name} ${MD.SUBCLASSES[hr.cls].find((x) => x.key === hr.sub).name}</div></div>`
      )
      .join('');
    const m = UI.modal(
      `<h2 class="ol">Convocar herói</h2>
      <p style="margin:0 0 10px;font-size:14px">Vagas: ${b.heroSlots - b.deployedHeroes.length}. Dica: o Guerreiro protege 3 pistas, deixe-o no centro!</p>
      <div class="heroes">${cards}</div>
      <div style="height:12px"></div><button class="btn gray" data-x style="width:100%">Cancelar</button>`,
      { dismiss: true, onDismiss: () => onPick(null) }
    );
    on(m, '[data-x]', () => {
      m.remove();
      onPick(null);
    });
    on(m, '[data-pick]', (el) => {
      m.remove();
      onPick(s.heroes.find((x) => x.id === el.dataset.pick));
    });
    return m;
  };

  UI.pause = function (actions) {
    const s = MD.save;
    const m = UI.modal(`<h2 class="ol">Pausa</h2>
      <div class="col">
        <button class="btn green" data-r>Continuar</button>
        <button class="btn" data-rs>Reiniciar fase</button>
        <button class="btn ${s.settings.sound ? 'gray' : 'gray'}" data-snd>Som: ${s.settings.sound ? 'ligado' : 'desligado'}</button>
        <button class="btn gray" data-help>Como jogar</button>
        <button class="btn red" data-q>Sair para o mapa</button>
      </div>`);
    on(m, '[data-r]', () => {
      m.remove();
      actions.resume();
    });
    on(m, '[data-rs]', () => {
      m.remove();
      actions.restart();
    });
    on(m, '[data-q]', () => {
      m.remove();
      actions.quit();
    });
    on(m, '[data-help]', () => UI.help());
    on(m, '[data-snd]', (el) => {
      s.settings.sound = !s.settings.sound;
      MD.persist();
      el.textContent = 'Som: ' + (s.settings.sound ? 'ligado' : 'desligado');
    });
    return m;
  };

  UI.result = function (res, actions) {
    const won = res.won;
    const stars = won ? '<div class="bigstars">' + [1, 2, 3].map((i) => '<span class="' + (i <= res.stars ? 'on' : '') + '">★</span>').join('') + '</div>' : '';
    let rw = `<div class="r"><span class="coin" style="width:34px;height:34px"></span><span>+${res.gold} de ouro${res.first ? ' <small style="color:var(--gold)">(1ª vitória x2)</small>' : ''}</span></div>`;
    for (const hx of res.heroes) {
      rw += `<div class="r"><img src="${img('hero', hx.cls, 5, hx.race, 48)}"><span>${esc(hx.name)}: +${hx.gain} XP${hx.up ? ' · <b style="color:var(--green)">SUBIU PARA NV ' + hx.lvl + '!</b>' : ''}</span></div>`;
    }
    for (const c in res.emblems) {
      rw += `<div class="r"><span class="emb" style="width:34px;height:36px"></span><span>+${res.emblems[c]} Emblema de ${MD.CLASSES[c].name}!</span></div>`;
    }
    if (res.cmd) {
      const c = MD.save.commander;
      rw += `<div class="r"><img src="${img('cmd', c.cls, c.race, null, 48)}"><span>${esc(c.name)}: +${res.cmd.gain} XP${res.cmd.up ? ' · <b style="color:var(--gold)">NÍVEL ' + res.cmd.lvl + '!</b>' : ''}${res.cmd.newFeats.length ? '<br><small style="color:#c9b6ff">Novo: ' + res.cmd.newFeats.join(', ') + '</small>' : ''}</span></div>`;
    }
    if (res.slotUp) rw += `<div class="r">⭐ Nova vaga de herói desbloqueada!</div>`;
    const hasNext = won && res.stage < MD.TOTAL_STAGES;
    const m = UI.modal(`<h2 class="ol" style="color:${won ? 'var(--gold)' : 'var(--red)'};font-size:44px">${won ? 'VITÓRIA!' : 'DERROTA'}</h2>
      ${stars}
      ${won && res.stage === MD.TOTAL_STAGES ? '<p><b>Você derrotou o Dragão Vermelho Ancião e salvou Mathair!</b> Continue jogando para conquistar todas as estrelas.</p>' : ''}
      ${!won ? '<p>A muralha caiu... Fortaleça suas classes na Forja, crie heróis e tente de novo!</p>' : ''}
      <div class="rewards">${rw}</div>
      <div class="col">
        ${hasNext ? '<button class="btn green" data-next>Próxima fase ▶</button>' : ''}
        <div class="row"><button class="btn gray" data-map>Mapa</button><button class="btn" data-again>${won ? 'Repetir' : 'Tentar de novo'}</button></div>
        ${res.cmd && res.cmd.pending ? '<button class="btn gold tap" data-cmdc>✨ Escolher ' + (res.cmd.pending === 'feat' ? 'talento' : 'especialização') + '</button>' : ''}
        ${Object.keys(res.emblems).length ? '<button class="btn gold" data-guild>Criar ficha na Guilda</button>' : ''}
      </div>`);
    on(m, '[data-next]', () => {
      m.remove();
      actions.next();
    });
    on(m, '[data-map]', () => {
      m.remove();
      actions.map();
    });
    on(m, '[data-again]', () => {
      m.remove();
      actions.again();
    });
    on(m, '[data-guild]', () => {
      m.remove();
      actions.guild();
    });
    on(m, '[data-cmdc]', (b) => {
      b.remove();
      UI.cmdChoice(() => {});
    });
  };
})();
