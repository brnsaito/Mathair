// ============================================================
// Telas do Comandante: criação, ficha completa, escolhas de nível
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});
  const UI = MD.UI;
  const $ui = () => document.getElementById('ui');
  const img = (...a) => UI.img(...a);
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
  function roll4d6() {
    const d = [0, 0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6)).sort((a, b) => a - b);
    return d[1] + d[2] + d[3];
  }
  function randName() {
    const N = MD.NAMES;
    return N.first[Math.floor(Math.random() * N.first.length)] + ' ' + N.last[Math.floor(Math.random() * N.last.length)];
  }
  const sgn = (v) => (v >= 0 ? '+' : '') + v;
  UI.cmdTitle = (cmd) => {
    const C = MD.CMD_CLASSES[cmd.cls];
    return MD.RACES[cmd.race].name + ' · ' + C.name + ' (' + C.sub + ')';
  };

  // ============================================================
  // CRIAÇÃO DO COMANDANTE
  // ============================================================
  UI.createCommander = function () {
    MD.setMode('menu');
    const st = { name: randName(), race: 'human', cls: 'guerreiro', bg: 'soldado', skills: [], attrs: null, rerolls: 1, sel: null };
    function assign(rolls) {
      rolls.sort((a, b) => b - a);
      const prim = MD.CMD_CLASSES[st.cls].primary;
      const order = [prim, prim === 'CON' ? 'DES' : 'CON'];
      const rest = MD.ATTRS.filter((a) => order.indexOf(a) < 0).sort(() => Math.random() - 0.5);
      const out = {};
      order.concat(rest).forEach((a, i) => (out[a] = rolls[i]));
      return out;
    }
    st.attrs = assign(MD.ATTRS.map(roll4d6));

    const el = UI.show(
      h(`<div class="screen scroll bgfancy"><div class="topbar"><h2 class="ol-s">Seu Comandante</h2></div><div class="body" id="cb"></div></div>`)
    );
    const body = el.querySelector('#cb');

    function cmdObj() {
      return { name: st.name, race: st.race, cls: st.cls, bg: st.bg, skills: st.skills.slice(), attrs: st.attrs, asi: {}, lvl: 1, xp: 0, feats: [], expertise: [] };
    }
    function render() {
      const C = MD.CMD_CLASSES[st.cls];
      const cmd = cmdObj();
      const ctx = MD.cmdCtx(cmd);
      const granted = {};
      MD.BACKGROUNDS[st.bg].skills.forEach((s) => (granted[s] = 'antecedente'));
      if (MD.RACE_SKILL[st.race]) granted[MD.RACE_SKILL[st.race]] = 'raça';
      st.skills = st.skills.filter((s) => !granted[s]);
      const pool = C.skills === 'all' ? MD.SKILL_KEYS : C.skills;
      const clsOpts = MD.CMD_CLASS_KEYS.map(
        (k) => `<div class="opt ${st.cls === k ? 'on' : ''}" data-cls="${k}"><img src="${img('cmd', k, 'human', null, 64)}">${MD.CMD_CLASSES[k].name}</div>`
      ).join('');
      const raceOpts = MD.RACE_KEYS.map((r) => {
        const R = MD.RACES[r];
        const b = r === 'human' ? '+1 em tudo' : Object.keys(R.bonus).map((k) => '+' + R.bonus[k] + ' ' + k).join(' ');
        return `<div class="opt ${st.race === r ? 'on' : ''}" data-race="${r}"><img src="${img('cmd', st.cls, r, null, 64)}">${R.name}<small>${b}${MD.RACE_SKILL[r] ? '<br>' + MD.SKILLS[MD.RACE_SKILL[r]].name : ''}</small></div>`;
      }).join('');
      const bgOpts = Object.keys(MD.BACKGROUNDS)
        .map((k) => {
          const B = MD.BACKGROUNDS[k];
          return `<div class="opt ${st.bg === k ? 'on' : ''}" data-bg="${k}">${B.name}<small>${B.skills.map((s) => MD.SKILLS[s].name).join(', ')}</small></div>`;
        })
        .join('');
      const skillOpts = pool
        .map((k) => {
          const g = granted[k];
          const on_ = st.skills.indexOf(k) >= 0;
          return `<div class="opt ${on_ || g ? 'on' : ''} ${g ? 'off' : ''}" data-sk="${k}" style="${g ? 'opacity:.7' : ''}">${MD.SKILLS[k].name} <span style="color:var(--muted)">(${MD.SKILLS[k].attr})</span><small>${g ? 'já treinada (' + g + ')' : MD.skillEffectText(k, MD.cmdSkillBonus(Object.assign(cmdObj(), { skills: st.skills.concat(on_ ? [] : [k]) }), k))}</small></div>`;
        })
        .join('');
      const at = ctx.at;
      const attrHtml = MD.ATTRS.map((a) => {
        const bonus = at[a] - st.attrs[a];
        return `<div class="attr ${a === C.primary ? 'prim' : ''} ${st.sel === a ? 'sel' : ''}" data-attr="${a}"><div class="k">${a}</div><div class="v">${st.attrs[a]}${bonus ? '<span style="font-size:15px;color:#2fbf71">+' + bonus + '</span>' : ''}</div><div class="m">${sgn(MD.mod(at[a]))}</div></div>`;
      }).join('');
      const firstFeats = C.features.filter((f) => f.lvl <= 3).map((f) => `<b>Nv ${f.lvl}</b> ${f.name}: ${f.desc}`).join('<br>');
      body.innerHTML = `
        <div class="notice" style="font-size:14px">Você é o <b>Comandante</b> do exército de Mathair. Suas perícias, talentos e poderes fortalecem todos os soldados que você invocar.</div>
        <div class="preview"><img src="${img('cmd', st.cls, st.race)}"></div>
        <div class="step"><h4 class="ol-s">1. Classe</h4><div class="opts" style="grid-template-columns:repeat(3,1fr)">${clsOpts}</div>
          <div class="card" style="margin-top:8px;font-size:13.5px;line-height:1.35"><b style="color:var(--gold);font-size:16px">${C.name}: ${C.sub}</b><br>${C.desc}<br>
          <b style="color:var(--gold)">Poder de Comando: ${C.power.name}</b>: ${C.power.tiers[0]}<br><span style="color:var(--muted)">${firstFeats}</span></div></div>
        <div class="step"><h4 class="ol-s">2. Raça</h4><div class="opts c4">${raceOpts}</div></div>
        <div class="step"><h4 class="ol-s">3. Antecedente</h4><div class="opts c4">${bgOpts}</div></div>
        <div class="step"><h4 class="ol-s">4. Perícias da classe (${st.skills.length}/${C.skillChoices})</h4>
          <p style="margin:0 0 6px;font-size:13px;color:var(--muted)">Cada perícia treinada soma o bônus de proficiência (+2 no nível 1, até +6) e fortalece seus soldados.</p>
          <div class="opts c2">${skillOpts}</div></div>
        <div class="step"><h4 class="ol-s">5. Nome</h4><div class="row" style="flex-wrap:nowrap"><input class="name" maxlength="22" value="${esc(st.name)}"><button class="btn icon gray" data-rname>🎲</button></div></div>
        <div class="step"><h4 class="ol-s">6. Atributos (4d6)</h4>
          <p style="margin:0 0 4px;font-size:13px;color:var(--muted)">Toque em dois para trocar. Principal: <b style="color:#fff">${MD.ATTR_NAMES[C.primary]}</b>. Cada perícia usa o modificador do seu atributo.</p>
          <div class="attrs" id="attrs">${attrHtml}</div>
          <button class="btn small ${st.rerolls ? 'pink' : 'gray'}" data-roll ${st.rerolls ? '' : 'disabled'} style="width:100%">🎲 Rolar de novo (${st.rerolls})</button></div>
        <button class="btn big gold" data-ok style="width:100%" ${st.skills.length < C.skillChoices ? 'disabled' : ''}>${st.skills.length < C.skillChoices ? 'Escolha ' + (C.skillChoices - st.skills.length) + ' perícia(s)' : 'CRIAR COMANDANTE'}</button>
        <div style="height:30px"></div>`;
      const inp = body.querySelector('input.name');
      inp.addEventListener('input', () => (st.name = inp.value));
      on(body, '[data-cls]', (b) => {
        st.cls = b.dataset.cls;
        st.skills = [];
        st.attrs = assign(MD.ATTRS.map((a) => st.attrs[a]));
        render();
      });
      on(body, '[data-race]', (b) => {
        st.race = b.dataset.race;
        render();
      });
      on(body, '[data-bg]', (b) => {
        st.bg = b.dataset.bg;
        render();
      });
      on(body, '[data-sk]', (b) => {
        const k = b.dataset.sk;
        const i = st.skills.indexOf(k);
        if (i >= 0) st.skills.splice(i, 1);
        else if (st.skills.length < C.skillChoices) st.skills.push(k);
        else UI.toast('Máximo de ' + C.skillChoices + ' perícias');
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
        body.querySelectorAll('#attrs .v').forEach((v) => (v.innerHTML = '<span class="dice">🎲</span>'));
        MD.sfx('dice');
        setTimeout(() => {
          st.attrs = assign(MD.ATTRS.map(roll4d6));
          render();
        }, 600);
      });
      on(body, '[data-ok]', () => {
        const cmd = cmdObj();
        cmd.name = (st.name || '').trim() || randName();
        MD.save.commander = cmd;
        MD.persist();
        MD.sfx('emblem');
        const m = UI.modal(`<h2 class="ol">Às armas!</h2>
          <img src="${img('cmd', cmd.cls, cmd.race)}" style="width:170px;height:170px">
          <p><b style="font-size:22px">${esc(cmd.name)}</b><br>${UI.cmdTitle(cmd)}</p>
          <p style="font-size:14px">Na batalha você fica na <b>muralha</b>. Quando o <b>!</b> aparecer ao seu lado, toque em você para usar <b>${MD.CMD_CLASSES[cmd.cls].power.name}</b>. Você ganha XP em toda batalha, até o nível 20.</p>
          <button class="btn gold" data-go style="width:100%">Continuar</button>`);
        on(m, '[data-go]', () => {
          m.remove();
          if (MD.cmdPending(cmd)) UI.cmdChoice(() => UI.hub());
          else UI.hub();
        });
      });
    }
    render();
  };

  // ============================================================
  // FICHA COMPLETA
  // ============================================================
  UI.commanderSheet = function () {
    const cmd = MD.save.commander;
    const C = MD.CMD_CLASSES[cmd.cls];
    const ctx = MD.cmdCtx(cmd);
    const M = MD.commanderMods(cmd);
    const need = MD.cmdXpNext(cmd.lvl);
    const tier = MD.powerTier(cmd.lvl);
    const pend = MD.cmdPending(cmd);
    const attrs = MD.ATTRS.map((a) => `<div class="attr ${a === C.primary ? 'prim' : ''}"><div class="k">${a}</div><div class="v">${ctx.at[a]}</div><div class="m">${sgn(ctx.mod[a])}</div></div>`).join('');
    const skills = MD.SKILL_KEYS.map((k) => {
      const b = MD.cmdSkillBonus(cmd, k, ctx);
      const prof = ctx.prof[k];
      const exp = (cmd.expertise || []).indexOf(k) >= 0;
      const dot = exp ? '◆' : prof ? '●' : '○';
      return `<div class="skrow ${prof ? 'pr' : ''}"><span class="dot">${dot}</span><span class="sn">${MD.SKILLS[k].name} <i>${MD.SKILLS[k].attr}</i></span><span class="sb">${sgn(b)}</span><span class="se">${b > 0 ? MD.skillEffectText(k, b) : '—'}</span></div>`;
    }).join('');
    const powerTiers = C.power.tiers.map((t, i) => `<div style="opacity:${i + 1 <= tier ? 1 : 0.45}">${i + 1 === tier ? '▶ ' : ''}<b>Nv ${[1, 5, 11, 17][i]}:</b> ${t}</div>`).join('');
    let table = '';
    for (let l = 1; l <= 20; l++) {
      const fs = C.features.filter((f) => f.lvl === l).map((f) => `<b>${f.name}</b>: ${f.desc}`);
      if (MD.ASI_LEVELS.indexOf(l) >= 0) {
        const idx = MD.ASI_LEVELS.indexOf(l);
        const f = (cmd.feats || [])[idx];
        fs.push('<b style="color:#7af0ff">Talento / +2 atributo</b>' + (f ? ': ' + (f.key === 'asi' ? '+2 ' + f.attr : MD.FEATS[f.key].name) : ''));
      }
      if ([5, 11, 17].indexOf(l) >= 0) fs.push('<b style="color:var(--gold)">' + C.power.name + ' evolui</b>');
      table += `<tr class="${l <= cmd.lvl ? 'got' : ''}"><td>${l}</td><td>+${MD.profBonus(l)}</td><td>${fs.join('<br>') || '<span style="opacity:.5">Aumento de PV e proficiência</span>'}</td></tr>`;
    }
    const feats = (cmd.feats || []).length
      ? cmd.feats.map((f) => (f.key === 'asi' ? `<div><b>+2 ${MD.ATTR_NAMES[f.attr]}</b> (nv ${f.lvl})</div>` : `<div><b>${MD.FEATS[f.key].name}</b> (nv ${f.lvl}): ${MD.FEATS[f.key].desc}</div>`)).join('')
      : '<div style="opacity:.6">Nenhum ainda: o primeiro talento chega no nível 4.</div>';
    const summary = [];
    const pct = (v) => Math.round(v * 100) + '%';
    if (M.dmg_all) summary.push('Todos +' + pct(M.dmg_all) + ' dano');
    if (M.rate_all) summary.push('Todos +' + pct(M.rate_all) + ' vel.');
    for (const c of MD.CLASS_KEYS) {
      const parts = [];
      if (M['dmg_' + c]) parts.push('+' + pct(M['dmg_' + c]) + ' dano');
      if (M['rate_' + c]) parts.push('+' + pct(M['rate_' + c]) + ' vel.');
      if (c === 'warrior' && M.hp_warrior) parts.push('+' + pct(M.hp_warrior) + ' vida');
      if (M['crit_' + c]) parts.push('+' + pct(M['crit_' + c]) + ' crít.');
      if (parts.length) summary.push(MD.CLASSES[c].name + 's ' + parts.join(', '));
    }
    if (M.castle_hp) summary.push('Castelo +' + Math.floor(M.castle_hp) + ' PV');
    if (M.enemy_slow) summary.push('Inimigos -' + pct(M.enemy_slow) + ' velocidade');
    if (M.summon_discount) summary.push('Invocar -' + pct(M.summon_discount));

    const el = UI.show(
      h(`<div class="screen scroll bgfancy"><div class="topbar"><button class="btn icon gray" data-back>◀</button><h2 class="ol-s">Comandante</h2></div>
      <div class="body sheet">
        ${pend ? '<button class="btn gold tap" data-choice style="width:100%;margin-bottom:12px">✨ Escolha pendente: ' + (pend === 'feat' ? 'Talento' : 'Especialização') + '</button>' : ''}
        <div class="head">
          <img src="${img('cmd', cmd.cls, cmd.race)}">
          <div style="flex:1;min-width:0">
            <div class="nm ol-s">${esc(cmd.name)}</div>
            <div class="cl">${UI.cmdTitle(cmd)}<br>Antecedente: ${MD.BACKGROUNDS[cmd.bg].name}</div>
            <div style="font-weight:900">Nível ${cmd.lvl} · Proficiência +${ctx.pb}</div>
            <div class="xpbar"><div style="width:${cmd.lvl >= 20 ? 100 : Math.round((cmd.xp / need) * 100)}%"></div></div>
            <div style="font-size:12px;color:var(--muted)">${cmd.lvl >= 20 ? 'Nível máximo' : cmd.xp + ' / ' + need + ' XP'}</div>
          </div>
        </div>
        <div class="attrs">${attrs}</div>
        <div class="abil"><b>${C.power.name}</b> <span style="color:var(--muted)">(recarga ${Math.round(30 * (1 - (M.power_cd || 0)))}s)</span><br>${powerTiers}</div>
        <div class="card" style="margin-bottom:12px;font-size:14px;line-height:1.45"><b style="color:var(--gold)">Bônus atuais para o exército</b><br>${summary.join(' · ') || '—'}</div>
        <h3 class="ol-s sect">Perícias</h3>
        <p style="margin:0 0 6px;font-size:12px;color:var(--muted)">○ sem treino · ● treinada (+${ctx.pb}) · ◆ especialização (+${ctx.pb * 2})${ctx.jack ? ' · Versatilidade: +' + Math.floor(ctx.pb / 2) + ' nas não treinadas' : ''}</p>
        <div class="skills">${skills}</div>
        <h3 class="ol-s sect">Talentos</h3>
        <div class="card" style="font-size:14px;line-height:1.4">${feats}</div>
        <h3 class="ol-s sect">Tabela de progressão: ${C.name}</h3>
        <table class="prog"><tr><th>Nv</th><th>Prof.</th><th>Características</th></tr>${table}</table>
        <div style="height:24px"></div>
      </div></div>`)
    );
    on(el, '[data-back]', () => UI.hub());
    on(el, '[data-choice]', () => UI.cmdChoice(() => UI.commanderSheet()));
  };

  // ============================================================
  // ESCOLHAS DE NÍVEL: talento/atributo e especialização
  // ============================================================
  UI.cmdChoice = function (done) {
    const cmd = MD.save.commander;
    const pend = MD.cmdPending(cmd);
    if (!pend) return done && done();
    const finish = () => {
      MD.persist();
      MD.sfx('emblem');
      m.remove();
      if (MD.cmdPending(cmd)) UI.cmdChoice(done);
      else done && done();
    };
    let m;
    if (pend === 'feat') {
      const lvl = MD.ASI_LEVELS[cmd.feats.length];
      const taken = cmd.feats.map((f) => f.key);
      const at = MD.cmdAttrs(cmd);
      const asiBtns = MD.ATTRS.map((a) => `<button class="btn small ${at[a] >= 20 ? 'gray' : ''}" data-asi="${a}" ${at[a] >= 19 ? 'disabled' : ''}>${a} ${at[a]}→${Math.min(20, at[a] + 2)}</button>`).join('');
      const featCards = MD.FEAT_KEYS.filter((k) => taken.indexOf(k) < 0)
        .map((k) => `<div class="opt" data-feat="${k}" style="text-align:left;padding:8px 10px">${MD.FEATS[k].name}<small>${MD.FEATS[k].desc}</small></div>`)
        .join('');
      m = UI.modal(`<h2 class="ol">Nível ${lvl}!</h2>
        <p style="margin:0 0 8px">Escolha um <b>talento</b> ou <b>+2 em um atributo</b> (o atributo melhora as perícias ligadas a ele).</p>
        <div class="row" style="gap:6px;margin-bottom:12px">${asiBtns}</div>
        <div class="opts c2" style="text-align:left">${featCards}</div>`);
      on(m, '[data-asi]', (b) => {
        const a = b.dataset.asi;
        cmd.asi = cmd.asi || {};
        cmd.asi[a] = (cmd.asi[a] || 0) + 2;
        cmd.feats.push({ key: 'asi', attr: a, lvl });
        finish();
      });
      on(m, '[data-feat]', (b) => {
        const k = b.dataset.feat;
        if (MD.FEATS[k].skills) {
          m.remove();
          UI.pickSkills(cmd, MD.FEATS[k].skills, 'Habilidoso: escolha 3 perícias', (list) => {
            cmd.feats.push({ key: k, lvl, skills: list });
            m = { remove() {} };
            finish();
          });
          return;
        }
        cmd.feats.push({ key: k, lvl });
        finish();
      });
    } else {
      const prof = Object.keys(MD.cmdProficient(cmd)).filter((k) => cmd.expertise.indexOf(k) < 0);
      const need = MD.cmdExpertiseSlots(cmd) - cmd.expertise.length;
      const ctx = MD.cmdCtx(cmd);
      const sel = [];
      m = UI.modal(`<h2 class="ol">Especialização</h2>
        <p style="margin:0 0 8px">Escolha ${need} perícia(s) treinada(s) para <b>dobrar</b> a proficiência (+${ctx.pb} a mais).</p>
        <div class="opts c2" id="ex">${prof.map((k) => `<div class="opt" data-ex="${k}">${MD.SKILLS[k].name}<small>${MD.skillEffectText(k, MD.cmdSkillBonus(cmd, k, ctx) + ctx.pb)}</small></div>`).join('')}</div>
        <div style="height:12px"></div><button class="btn gold" data-ok style="width:100%" disabled>Confirmar</button>`);
      on(m, '[data-ex]', (b) => {
        const k = b.dataset.ex;
        const i = sel.indexOf(k);
        if (i >= 0) sel.splice(i, 1);
        else if (sel.length < need) sel.push(k);
        m.querySelectorAll('[data-ex]').forEach((x) => x.classList.toggle('on', sel.indexOf(x.dataset.ex) >= 0));
        m.querySelector('[data-ok]').disabled = sel.length < need;
      });
      on(m, '[data-ok]', () => {
        cmd.expertise.push(...sel);
        finish();
      });
    }
  };

  UI.pickSkills = function (cmd, n, title, cb) {
    const prof = MD.cmdProficient(cmd);
    const opts = MD.SKILL_KEYS.filter((k) => !prof[k]);
    n = Math.min(n, opts.length);
    const sel = [];
    const ctx = MD.cmdCtx(cmd);
    const m = UI.modal(`<h2 class="ol" style="font-size:26px">${title}</h2>
      <div class="opts c2">${opts.map((k) => `<div class="opt" data-pk="${k}">${MD.SKILLS[k].name}<small>${MD.skillEffectText(k, ctx.mod[MD.SKILLS[k].attr] + ctx.pb)}</small></div>`).join('')}</div>
      <div style="height:12px"></div><button class="btn gold" data-ok style="width:100%" disabled>Confirmar</button>`);
    on(m, '[data-pk]', (b) => {
      const k = b.dataset.pk;
      const i = sel.indexOf(k);
      if (i >= 0) sel.splice(i, 1);
      else if (sel.length < n) sel.push(k);
      m.querySelectorAll('[data-pk]').forEach((x) => x.classList.toggle('on', sel.indexOf(x.dataset.pk) >= 0));
      m.querySelector('[data-ok]').disabled = sel.length < n;
    });
    on(m, '[data-ok]', () => {
      m.remove();
      cb(sel);
    });
  };

  // Concede XP ao comandante; retorna resumo
  MD.giveCommanderXp = function (gain) {
    const cmd = MD.save.commander;
    if (!cmd) return null;
    const before = cmd.lvl;
    if (cmd.lvl < MD.CMD_MAX_LVL) {
      cmd.xp += gain;
      while (cmd.lvl < MD.CMD_MAX_LVL && cmd.xp >= MD.cmdXpNext(cmd.lvl)) {
        cmd.xp -= MD.cmdXpNext(cmd.lvl);
        cmd.lvl++;
      }
      if (cmd.lvl >= MD.CMD_MAX_LVL) cmd.xp = 0;
    }
    const C = MD.CMD_CLASSES[cmd.cls];
    const newFeats = C.features.filter((f) => f.lvl > before && f.lvl <= cmd.lvl).map((f) => f.name);
    if ([5, 11, 17].some((l) => l > before && l <= cmd.lvl)) newFeats.push(C.power.name + ' evoluiu');
    return { gain, up: cmd.lvl > before, lvl: cmd.lvl, newFeats, pending: MD.cmdPending(cmd) };
  };
})();
