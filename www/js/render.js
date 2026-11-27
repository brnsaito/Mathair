// ============================================================
// Renderização da batalha (Canvas 2D)
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});
  const G = MD.G;
  const { cel, S, line, glow, star, shade, OL } = MD.art;

  // Botões da barra inferior (coordenadas lógicas)
  MD.BTN = {
    pause: { x: 10, y: 884, w: 62, h: 64 },
    speed: { x: 80, y: 884, w: 62, h: 64 },
    summon: { x: 152, y: 878, w: 230, h: 74 },
    hero: { x: 392, y: 878, w: 138, h: 74 },
  };

  // ---------- RNG com semente (cenário estável) ----------
  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // ---------- cenário ----------
  const bgCache = {};
  function decoTree(c, x, y, s, pal) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.beginPath();
    S.ellipse(c, 0, 4, 18, 6);
    c.fillStyle = 'rgba(20,10,40,0.25)';
    c.fill();
    cel(c, (p) => S.rrect(p, -4, -16, 8, 20, 3), '#7a4e2d', { lw: 2 });
    cel(c, (p) => {
      S.circle(p, 0, -30, 18);
    }, shade(pal.g2, -0.1), { hi: true, lw: 2.4 });
    cel(c, (p) => S.circle(p, -10, -22, 11), shade(pal.g2, -0.05), { lw: 2.2 });
    cel(c, (p) => S.circle(p, 10, -22, 11), shade(pal.g2, -0.05), { lw: 2.2 });
    c.restore();
  }
  function decoPine(c, x, y, s, col) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    cel(c, (p) => S.rrect(p, -3, -8, 6, 12, 2), '#6b4429', { lw: 2 });
    for (let k = 0; k < 3; k++) cel(c, (p) => S.poly(p, [-16 + k * 3, -6 - k * 12, 16 - k * 3, -6 - k * 12, 0, -26 - k * 12]), col, { lw: 2.2 });
    c.restore();
  }
  function decoRock(c, x, y, s, col) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    cel(c, (p) => S.poly(p, [-16, 2, -12, -12, -2, -18, 10, -14, 16, 2]), col, { hi: true, lw: 2.2 });
    c.restore();
  }
  function decoGrave(c, x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    cel(c, (p) => {
      p.moveTo(-10, 2);
      p.lineTo(-10, -14);
      p.arc(0, -14, 10, Math.PI, 0);
      p.lineTo(10, 2);
      p.closePath();
    }, '#a8a4bc', { hi: true, lw: 2.2 });
    line(c, [0, -18, 0, -8], 2);
    line(c, [-4, -14, 4, -14], 2);
    c.restore();
  }
  function decoReed(c, x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    for (let k = -2; k <= 2; k++) {
      line(c, [k * 4, 2, k * 6, -22 - Math.abs(k) * -3], 3.5, OL);
      line(c, [k * 4, 2, k * 6, -22 - Math.abs(k) * -3], 2, '#6f8f4a');
    }
    cel(c, (p) => S.ellipse(p, 0, -22, 3, 7), '#6b4429', { lw: 1.6 });
    c.restore();
  }
  function decoLava(c, x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    glow(c, 0, 0, 30, 'rgba(255,120,40,0.45)');
    line(c, [-20, 0, -6, -4, 4, 4, 20, -2], 6, '#3a1a1a');
    line(c, [-20, 0, -6, -4, 4, 4, 20, -2], 3, '#ffb03a');
    c.restore();
  }

  function buildBg(regionIdx, dpr, scale) {
    const key = regionIdx + '_' + dpr + '_' + scale;
    if (bgCache[key]) return bgCache[key];
    const R = MD.REGIONS[regionIdx];
    const pal = R.pal;
    const cv = document.createElement('canvas');
    cv.width = G.W * scale * dpr;
    cv.height = G.H * scale * dpr;
    const c = cv.getContext('2d');
    c.scale(scale * dpr, scale * dpr);
    const rnd = seeded(regionIdx * 999 + 7);

    // chão do campo
    const gr = c.createLinearGradient(0, 0, 0, G.GATE_Y);
    gr.addColorStop(0, shade(pal.g2, -0.25));
    gr.addColorStop(0.25, pal.g1);
    gr.addColorStop(1, shade(pal.g1, 0.08));
    c.fillStyle = gr;
    c.fillRect(0, 0, G.W, G.GATE_Y + 10);
    // manchas
    for (let i = 0; i < 40; i++) {
      c.beginPath();
      S.ellipse(c, rnd() * G.W, 60 + rnd() * (G.GATE_Y - 60), 20 + rnd() * 40, 8 + rnd() * 12);
      c.fillStyle = shade(pal.g2, 0.05);
      c.globalAlpha = 0.45;
      c.fill();
      c.globalAlpha = 1;
    }
    // trilhas por pista
    for (let l = 0; l < 5; l++) {
      const x = G.laneX(l);
      c.beginPath();
      c.moveTo(x - 30, 40);
      for (let y = 40; y <= G.GATE_Y; y += 40) c.lineTo(x - 30 + Math.sin(y * 0.03 + l) * 4, y);
      for (let y = G.GATE_Y; y >= 40; y -= 40) c.lineTo(x + 30 + Math.sin(y * 0.03 + l + 1) * 4, y);
      c.closePath();
      c.fillStyle = pal.path;
      c.globalAlpha = 0.55;
      c.fill();
      c.globalAlpha = 1;
      c.lineWidth = 2;
      c.strokeStyle = shade(pal.path, -0.3);
      c.globalAlpha = 0.35;
      c.stroke();
      c.globalAlpha = 1;
      // pedrinhas
      for (let k = 0; k < 6; k++) {
        c.beginPath();
        S.ellipse(c, x + (rnd() - 0.5) * 44, 80 + rnd() * (G.GATE_Y - 120), 3 + rnd() * 3, 2 + rnd() * 2);
        c.fillStyle = shade(pal.path, -0.2);
        c.fill();
      }
    }
    // decoração entre pistas
    const decos = [];
    for (let i = 0; i < 26; i++) {
      const gap = Math.floor(rnd() * 6); // 0..5 => entre pistas e bordas
      const x = gap === 0 ? 8 + rnd() * 16 : gap === 5 ? G.W - 8 - rnd() * 16 : G.laneX(gap - 1) + 52 + (rnd() - 0.5) * 8;
      decos.push({ x, y: 90 + rnd() * (G.GATE_Y - 150), s: 0.6 + rnd() * 0.5 });
    }
    decos.sort((a, b) => a.y - b.y);
    for (const d of decos) {
      if (pal.deco === 'tree') rnd() < 0.5 ? decoTree(c, d.x, d.y, d.s * 0.8, pal) : decoPine(c, d.x, d.y, d.s, shade(pal.g2, -0.2));
      else if (pal.deco === 'reed') rnd() < 0.6 ? decoReed(c, d.x, d.y, d.s) : decoTree(c, d.x, d.y, d.s * 0.7, { g2: '#5e6e4a' });
      else if (pal.deco === 'grave') rnd() < 0.6 ? decoGrave(c, d.x, d.y, d.s) : decoPine(c, d.x, d.y, d.s, '#3d3a52');
      else if (pal.deco === 'rock') rnd() < 0.6 ? decoRock(c, d.x, d.y, d.s, '#9a9aa8') : decoPine(c, d.x, d.y, d.s, '#4a6a5a');
      else if (pal.deco === 'lava') rnd() < 0.5 ? decoLava(c, d.x, d.y, d.s) : decoRock(c, d.x, d.y, d.s, '#5a4448');
    }
    // névoa no topo (de onde vêm os inimigos)
    const fog = c.createLinearGradient(0, 0, 0, 150);
    fog.addColorStop(0, 'rgba(20,10,40,0.85)');
    fog.addColorStop(1, 'rgba(20,10,40,0)');
    c.fillStyle = fog;
    c.fillRect(0, 0, G.W, 150);

    // muralha
    const wy = G.GATE_Y;
    cel(c, (p) => S.rrect(p, -10, wy, G.W + 20, 40, 2), pal.wall, { hi: true, dx: 0, dy: -4 });
    for (let x = -4; x < G.W; x += 36) cel(c, (p) => S.rrect(p, x, wy - 12, 22, 16, 3), shade(pal.wall, 0.05), { lw: 2.2, dx: 0, dy: -3 });
    for (let x = 10; x < G.W; x += 44) line(c, [x, wy + 14, x + 20, wy + 14], 1.6, shade(pal.wall, -0.35));
    for (let x = 30; x < G.W; x += 44) line(c, [x, wy + 26, x + 20, wy + 26], 1.6, shade(pal.wall, -0.35));
    // portões
    for (let l = 0; l < 5; l++) {
      const x = G.laneX(l);
      cel(c, (p) => {
        p.moveTo(x - 16, wy + 40);
        p.lineTo(x - 16, wy + 14);
        p.arc(x, wy + 14, 16, Math.PI, 0);
        p.lineTo(x + 16, wy + 40);
        p.closePath();
      }, '#6b4429', { lw: 2.4 });
      line(c, [x, wy, x, wy + 40], 1.6, '#3a2414');
      line(c, [x - 16, wy + 24, x + 16, wy + 24], 1.6, '#3a2414');
    }
    // pátio / tabuleiro
    const by = wy + 40;
    const pg = c.createLinearGradient(0, by, 0, 870);
    pg.addColorStop(0, '#4a3f66');
    pg.addColorStop(1, '#2f2746');
    c.fillStyle = pg;
    c.fillRect(0, by, G.W, 870 - by);
    for (let i = 0; i < 15; i++) {
      const x = G.cellX(i), y = G.cellY(i);
      c.beginPath();
      S.rrect(c, x - 48, y - 46, 96, 94, 16);
      c.fillStyle = '#5b4f80';
      c.fill();
      c.beginPath();
      S.rrect(c, x - 48, y - 46, 96, 88, 16);
      c.fillStyle = '#6a5d93';
      c.fill();
      c.lineWidth = 2.4;
      c.strokeStyle = OL;
      c.beginPath();
      S.rrect(c, x - 48, y - 46, 96, 94, 16);
      c.stroke();
      // runas
      c.globalAlpha = 0.18;
      star(c, x, y + 4, 22, '#c9b6ff');
      c.globalAlpha = 1;
    }
    // barra inferior
    const bg2 = c.createLinearGradient(0, 870, 0, 960);
    bg2.addColorStop(0, '#2a1f45');
    bg2.addColorStop(1, '#170f2c');
    c.fillStyle = bg2;
    c.fillRect(0, 870, G.W, 90);
    line(c, [0, 871, G.W, 871], 3, '#7b5cff');

    bgCache[key] = cv;
    return cv;
  }

  // ---------- helpers de desenho ----------
  function outlinedText(c, str, x, y, size, fill, align, stroke) {
    c.font = '900 ' + size + 'px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = Math.max(3, size * 0.22);
    c.strokeStyle = stroke || OL;
    c.strokeText(str, x, y);
    c.fillStyle = fill || '#fff';
    c.fillText(str, x, y);
  }
  MD.outlinedText = outlinedText;

  function coin(c, x, y, r) {
    cel(c, (p) => S.circle(p, x, y, r), '#ffd23f', { lw: 2, dx: -1.5, dy: -1.5, hi: true });
    c.font = '900 ' + r * 1.1 + 'px sans-serif';
    c.fillStyle = '#b8860b';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('$', x, y + 0.5);
  }
  function heart(c, x, y, s, col) {
    cel(c, (p) => {
      p.moveTo(x, y + s * 0.9);
      p.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
      p.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
    }, col || '#ff4f6a', { lw: 2, dx: -1, dy: -1.5, hi: true });
  }
  MD.coin = coin;

  function bar(c, x, y, w, h, frac, col, bg) {
    c.beginPath();
    S.rrect(c, x, y, w, h, h / 2);
    c.fillStyle = bg || 'rgba(20,10,40,0.75)';
    c.fill();
    if (frac > 0) {
      c.beginPath();
      S.rrect(c, x + 1.5, y + 1.5, Math.max(h - 3, (w - 3) * Math.min(1, frac)), h - 3, (h - 3) / 2);
      c.fillStyle = col;
      c.fill();
    }
    c.beginPath();
    S.rrect(c, x, y, w, h, h / 2);
    c.lineWidth = 1.6;
    c.strokeStyle = OL;
    c.stroke();
  }

  function button(c, b, label, sub, col, enabled, pressed) {
    const y = b.y + (pressed ? 3 : 0);
    c.beginPath();
    S.rrect(c, b.x, b.y + 5, b.w, b.h, 16);
    c.fillStyle = OL;
    c.fill();
    cel(c, (p) => S.rrect(p, b.x, y, b.w, b.h - 2, 16), enabled ? col : '#5a5570', { dx: 0, dy: -5, lw: 2.6 });
    c.beginPath();
    S.rrect(c, b.x + 8, y + 6, b.w - 16, 8, 4);
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.fill();
    if (sub) {
      outlinedText(c, label, b.x + b.w / 2, y + b.h * 0.38, b.h > 70 ? 24 : 18, '#fff');
      sub(c, b.x + b.w / 2, y + b.h * 0.72);
    } else outlinedText(c, label, b.x + b.w / 2, y + b.h / 2 - 1, 22, '#fff');
  }

  // ---------- render principal ----------
  MD.renderBattle = function (c, b, view) {
    const dpr = view.dpr, scale = view.scale;
    const t = b.t;
    c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    let sx = 0, sy = 0;
    if (b.shake > 0 && view.shakeOn) {
      sx = (Math.random() - 0.5) * 10 * b.shake;
      sy = (Math.random() - 0.5) * 10 * b.shake;
    }
    c.save();
    c.translate(sx, sy);
    c.drawImage(buildBg(b.stage.region, dpr, scale), 0, 0, G.W, G.H);

    // ---------- tabuleiro ----------
    const drag = view.drag;
    for (let i = 0; i < 15; i++) {
      const u = b.grid[i];
      const x = G.cellX(i), y = G.cellY(i);
      if (drag && drag.over === i && drag.from !== i) {
        c.beginPath();
        S.rrect(c, x - 48, y - 46, 96, 94, 16);
        c.lineWidth = 4;
        c.strokeStyle = drag.valid === 'merge' ? '#4fe3a1' : '#ffffff';
        c.stroke();
      }
      if (!u) continue;
      const mergeable = b.canMerge(u);
      if (u.hero || u.lvl >= 4) {
        glow(c, x, y + 10, 46, u.hero ? 'rgba(255,210,63,0.35)' : MD.TIERS[u.lvl].glow);
      }
      if (mergeable && !(drag && drag.from === i)) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 6);
        c.beginPath();
        S.rrect(c, x - 46, y - 44, 92, 90, 14);
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(79,227,161,' + (0.4 + pulse * 0.6) + ')';
        c.stroke();
      }
      if (drag && drag.from === i) continue;
      drawUnit(c, b, u, x, y, t, mergeable, view);
    }
    if (view.selected != null && b.grid[view.selected]) {
      const x = G.cellX(view.selected), y = G.cellY(view.selected);
      c.beginPath();
      S.rrect(c, x - 48, y - 46, 96, 94, 16);
      c.lineWidth = 4;
      c.strokeStyle = '#ffd23f';
      c.stroke();
    }

    // ---------- inimigos ----------
    const list = b.enemies.slice().sort((a, b2) => a.y - b2.y);
    for (const e of list) drawEnemy(c, e, t);

    // ---------- Comandante na muralha ----------
    if (b.save.commander) drawCommander(c, b, t);

    // ---------- projéteis ----------
    for (const p of b.projs) {
      if (p.delay > 0) continue;
      if (p.kind === 'arrow') {
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.ang || -Math.PI / 2);
        line(c, [-16, 0, 6, 0], 4, OL);
        line(c, [-16, 0, 6, 0], 2, p.lvl >= 5 ? '#7af0ff' : '#f2ead5');
        c.beginPath();
        S.poly(c, [12, 0, 4, -4, 4, 4]);
        c.fillStyle = '#dfe6f0';
        c.fill();
        c.lineWidth = 1.5;
        c.strokeStyle = OL;
        c.stroke();
        c.restore();
      } else if (p.kind === 'orb') {
        const col = p.frost ? 'rgba(122,220,255,0.9)' : 'rgba(190,140,255,0.9)';
        glow(c, p.x, p.y, 18 + p.lvl, col);
        c.beginPath();
        S.circle(c, p.x, p.y, 6);
        c.fillStyle = '#fff';
        c.fill();
      }
    }

    // ---------- efeitos ----------
    for (const f of b.fx) drawFx(c, f);

    // ---------- arrasto ----------
    if (drag && drag.unit) {
      const u = drag.unit;
      const spr = MD.heroSprite(u.cls, u.lvl, u.hero && u.hero.race, !!u.hero);
      MD.drawSprite(c, spr, drag.x, drag.y + 34, 0.85, 0.92);
    }

    // ---------- textos ----------
    for (const tx of b.texts) {
      const a = 1 - tx.t / tx.life;
      c.globalAlpha = Math.min(1, a * 2);
      const sc = tx.t < 0.12 ? 1 + (0.12 - tx.t) * 4 : 1;
      outlinedText(c, tx.str, tx.x, tx.y, tx.size * sc, tx.color);
      c.globalAlpha = 1;
    }
    c.restore();

    drawHud(c, b, view);
  };

  function drawUnit(c, b, u, x, y, t, mergeable, view) {
    const spr = MD.heroSprite(u.cls, u.lvl, u.hero && u.hero.race, !!u.hero);
    let sc = 0.74;
    if (u.pop > 0) sc *= 1 + Math.sin((u.pop / 0.6) * Math.PI) * 0.25;
    let oy = Math.sin(t * 3 + u.id) * 1.5;
    if (u.atkAnim > 0) oy -= 6 * (u.atkAnim / 0.25);
    const down = u.down > 0;
    MD.drawSprite(c, spr, x, y + 40 + oy, sc, down ? 0.35 : 1);
    if (u.hit > 0 && !down) MD.drawSprite(c, MD.flashSprite(spr), x, y + 40 + oy, sc, 0.5);
    if (down) outlinedText(c, 'zZ', x + 18, y - 26, 18, '#c9b6ff');
    // nível
    const T = MD.TIERS[u.lvl];
    c.beginPath();
    S.rrect(c, x - 22, y + 32, 44, 16, 8);
    c.fillStyle = u.hero ? '#ffd23f' : T.color;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = OL;
    c.stroke();
    outlinedText(c, u.hero ? 'HERÓI' : 'Nv ' + u.lvl, x, y + 40.5, 11, '#fff');
    // barra de vida (guerreiros)
    if (u.cls === 'warrior' && (u.hp < u.maxHp || down)) {
      bar(c, x - 26, y - 50, 52, 8, down ? 1 - u.down / 6 : u.hp / u.maxHp, down ? '#8a7aa8' : '#4fe36a');
    }
    // habilidade do herói
    if (u.hero) {
      const frac = 1 - u.abilityT / u.abilityCd;
      c.beginPath();
      c.arc(x + 32, y - 32, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      c.lineTo(x + 32, y - 32);
      c.closePath();
      c.fillStyle = frac >= 1 ? '#ffd23f' : 'rgba(255,210,63,0.55)';
      c.fill();
      c.beginPath();
      S.circle(c, x + 32, y - 32, 13);
      c.lineWidth = 2.2;
      c.strokeStyle = OL;
      c.stroke();
      if (frac >= 1) {
        const p = 1 + Math.sin(t * 8) * 0.12;
        outlinedText(c, '!', x + 32, y - 32, 18 * p, '#fff');
      }
    } else if (mergeable) {
      const bob = Math.sin(t * 6) * 2;
      c.beginPath();
      S.poly(c, [x + 30, y - 44 + bob, x + 40, y - 32 + bob, x + 34, y - 32 + bob, x + 34, y - 24 + bob, x + 26, y - 24 + bob, x + 26, y - 32 + bob, x + 20, y - 32 + bob]);
      c.fillStyle = '#4fe3a1';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = OL;
      c.stroke();
    }
  }

  function drawCommander(c, b, t) {
    const cmd = b.save.commander;
    const P = MD.CMD_POS;
    const spr = MD.commanderSprite(cmd);
    const P2 = b.power;
    const ready = P2 && P2.t <= 0;
    if (ready) glow(c, P.x, P.y - 40, 58 + Math.sin(t * 5) * 6, 'rgba(255,210,63,0.5)');
    if (b.buffs.t > 0) glow(c, P.x, P.y - 40, 70, 'rgba(255,122,217,0.45)');
    MD.drawSprite(c, spr, P.x, P.y + Math.sin(t * 2.4) * 1.5, 0.62);
    if (!P2) return;
    // anel de recarga do Poder de Comando
    const rx = P.x + 34, ry = P.y - 78;
    const frac = 1 - P2.t / P2.cd;
    c.beginPath();
    S.circle(c, rx, ry, 15);
    c.fillStyle = 'rgba(23,15,44,0.85)';
    c.fill();
    c.beginPath();
    c.moveTo(rx, ry);
    c.arc(rx, ry, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    c.closePath();
    c.fillStyle = ready ? '#ffd23f' : 'rgba(255,210,63,0.6)';
    c.fill();
    c.beginPath();
    S.circle(c, rx, ry, 15);
    c.lineWidth = 2.4;
    c.strokeStyle = OL;
    c.stroke();
    if (ready) outlinedText(c, '!', rx, ry, 20 * (1 + Math.sin(t * 8) * 0.12), '#fff');
    else outlinedText(c, String(Math.ceil(P2.t)), rx, ry + 1, 13, '#fff');
  }

  function drawEnemy(c, e, t) {
    const sc = (MD.MONSTER_SCALE[e.type] || 1) * 0.62;
    const flyer = MD.FLYERS[e.type];
    const frame = flyer ? (Math.sin(e.phase) > 0 ? 1 : 0) : 0;
    const spr = MD.monsterSprite(e.type, frame);
    let oy = flyer ? Math.sin(e.phase * 0.5) * 3 : -Math.abs(Math.sin(e.phase)) * 3;
    if (e.stun > 0) oy = 0;
    c.save();
    c.translate(e.x, e.y + oy);
    if (!flyer && e.stun <= 0) c.rotate(Math.sin(e.phase) * 0.05);
    if (e.atkAnim > 0) c.translate(0, 6 * (e.atkAnim / 0.25));
    MD.drawSprite(c, spr, 0, 0, sc);
    if (e.flash > 0) MD.drawSprite(c, MD.flashSprite(spr), 0, 0, sc, e.flash / 0.12);
    c.restore();
    const top = e.y - spr.oy * sc + 18 * sc;
    if (e.slow > 0) {
      c.beginPath();
      S.ellipse(c, e.x, e.y, 22 * sc * 1.4, 7);
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(122,220,255,0.85)';
      c.stroke();
    }
    if (e.stun > 0) {
      for (let k = 0; k < 3; k++) {
        const a = t * 5 + (k * Math.PI * 2) / 3;
        star(c, e.x + Math.cos(a) * 16, top - 4 + Math.sin(a) * 4, 5, '#ffe680');
      }
    }
    if (e.markT > 0) {
      c.save();
      c.translate(e.x, top - 18);
      c.rotate(t * 3);
      c.beginPath();
      S.circle(c, 0, 0, 10);
      c.lineWidth = 3;
      c.strokeStyle = '#ff4f5e';
      c.stroke();
      line(c, [-14, 0, 14, 0], 2, '#ff4f5e');
      line(c, [0, -14, 0, 14], 2, '#ff4f5e');
      c.restore();
    }
    if (!e.boss && e.hp < e.maxHp) bar(c, e.x - 20, top - 6, 40, 7, e.hp / e.maxHp, e.heal ? '#6cff9a' : '#ff4f5e');
  }

  function drawFx(c, f) {
    const k = f.t / f.life;
    const a = 1 - k;
    c.save();
    switch (f.kind) {
      case 'slash': {
        c.translate(f.x, f.y);
        if (f.flip) c.scale(-1, 1);
        c.globalAlpha = a;
        c.beginPath();
        c.arc(0, 0, 26, -2.4 + k * 1.2, -0.6 + k * 1.2);
        c.lineWidth = 7 * a + 1;
        c.strokeStyle = '#fff';
        c.stroke();
        c.lineWidth = 3;
        c.strokeStyle = f.color || '#ffd23f';
        c.stroke();
        break;
      }
      case 'spark':
        c.globalAlpha = a;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          line(c, [f.x + Math.cos(ang) * 4, f.y + Math.sin(ang) * 4, f.x + Math.cos(ang) * (8 + k * 14), f.y + Math.sin(ang) * (8 + k * 14)], 2.5, '#fff6c9');
        }
        break;
      case 'boom': {
        const r = f.r * (0.4 + k * 0.7);
        c.globalAlpha = a;
        glow(c, f.x, f.y, r * 1.3, f.frost ? 'rgba(122,220,255,0.8)' : f.big ? 'rgba(255,140,40,0.9)' : 'rgba(190,140,255,0.8)');
        c.beginPath();
        S.circle(c, f.x, f.y, r);
        c.lineWidth = 4 * a + 1;
        c.strokeStyle = f.frost ? '#e0f7ff' : '#fff';
        c.stroke();
        break;
      }
      case 'poof':
        c.globalAlpha = a;
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2 + 0.5;
          const d = (f.big ? 40 : 16) * k + 6;
          c.beginPath();
          S.circle(c, f.x + Math.cos(ang) * d, f.y - 16 + Math.sin(ang) * d * 0.6, (f.big ? 16 : 8) * (1 - k * 0.5));
          c.fillStyle = '#f2ecff';
          c.fill();
          c.lineWidth = 2;
          c.strokeStyle = OL;
          c.stroke();
        }
        break;
      case 'summon':
      case 'merge': {
        c.globalAlpha = a;
        const gr = c.createLinearGradient(f.x, f.y - 90, f.x, f.y + 40);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(1, f.color ? f.color : 'rgba(200,180,255,0.9)');
        c.fillStyle = gr;
        c.fillRect(f.x - 30 * (1 - k * 0.5), f.y - 90, 60 * (1 - k * 0.5), 130);
        if (f.kind === 'merge') {
          for (const src of [f.fromA, f.fromB]) {
            const px = src[0] + (f.x - src[0]) * Math.min(1, k * 2.5);
            const py = src[1] + (f.y - src[1]) * Math.min(1, k * 2.5);
            if (k < 0.4) star(c, px, py, 9, f.color || '#fff');
          }
          c.beginPath();
          S.circle(c, f.x, f.y, 20 + k * 50);
          c.lineWidth = 5 * a;
          c.strokeStyle = f.color || '#fff';
          c.stroke();
        }
        break;
      }
      case 'heal':
        c.globalAlpha = a;
        outlinedText(c, '+', f.x, f.y - 30 - k * 20, 22, '#6cff9a');
        break;
      case 'ring':
        c.globalAlpha = a * 0.9;
        c.beginPath();
        S.circle(c, f.x, f.y, f.r * (0.3 + k * 0.7));
        c.lineWidth = 6 * a + 1;
        c.strokeStyle = f.color;
        c.stroke();
        break;
      case 'leak':
        c.globalAlpha = a;
        glow(c, f.x, f.y, 50, 'rgba(255,60,80,0.8)');
        break;
      case 'ko':
        c.globalAlpha = a;
        outlinedText(c, 'K.O.', f.x, f.y - 30 - k * 20, 22, '#ff4f5e');
        break;
      case 'shadow': {
        c.globalAlpha = a;
        line(c, [f.sx, f.sy - 20, f.x, f.y], 10 * a, 'rgba(60,30,100,0.55)');
        c.translate(f.x, f.y);
        line(c, [-14, -14, 14, 14], 5, '#2a1a48');
        line(c, [-14, -14, 14, 14], 2.5, '#d7b6ff');
        line(c, [14, -14, -14, 14], 5, '#2a1a48');
        line(c, [14, -14, -14, 14], 2.5, '#d7b6ff');
        break;
      }
      case 'pillar': {
        c.globalAlpha = a;
        const gr = c.createLinearGradient(f.x, 0, f.x, f.y);
        gr.addColorStop(0, 'rgba(255,243,161,0)');
        gr.addColorStop(1, 'rgba(255,243,161,0.95)');
        c.fillStyle = gr;
        c.fillRect(f.x - 26, 0, 52, f.y + 10);
        break;
      }
      case 'notes':
        c.globalAlpha = a;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const d = 30 + k * 160;
          outlinedText(c, i % 2 ? '♪' : '♫', f.x + Math.cos(ang) * d, f.y - 40 + Math.sin(ang) * d * 0.7, 26, '#ff7ad9');
        }
        break;
      case 'frostall':
        c.globalAlpha = a * 0.5;
        c.fillStyle = f.color || '#9fe6ff';
        c.fillRect(0, 0, G.W, G.GATE_Y);
        break;
      case 'beam': {
        c.globalAlpha = a;
        c.fillStyle = 'rgba(255,255,220,0.9)';
        c.fillRect(f.x - 10 * a, 0, 20 * a, f.y);
        line(c, [f.x, 0, f.x, f.y], 3, '#fff');
        break;
      }
      case 'x':
        c.globalAlpha = a;
        c.translate(f.x, f.y - 20);
        c.scale(1 + k, 1 + k);
        line(c, [-22, -22, 22, 22], 9, OL);
        line(c, [-22, -22, 22, 22], 5, '#ff4f5e');
        line(c, [22, -22, -22, 22], 9, OL);
        line(c, [22, -22, -22, 22], 5, '#ff4f5e');
        break;
    }
    c.restore();
  }

  // ---------- HUD ----------
  function drawHud(c, b, view) {
    // faixa superior
    const gr = c.createLinearGradient(0, 0, 0, 70);
    gr.addColorStop(0, 'rgba(23,15,44,0.95)');
    gr.addColorStop(1, 'rgba(23,15,44,0.55)');
    c.fillStyle = gr;
    c.fillRect(0, 0, G.W, 66);
    // vida do castelo
    heart(c, 26, 32, 13);
    bar(c, 44, 22, 120, 20, b.castleHp / b.castleMax, b.castleHp / b.castleMax > 0.4 ? '#ff4f6a' : '#ff9a3d');
    outlinedText(c, Math.max(0, Math.ceil(b.castleHp)) + '/' + b.castleMax, 104, 32.5, 14, '#fff');
    // fase / onda
    outlinedText(c, 'Fase ' + b.stage.label, 270, 20, 15, '#c9b6ff');
    const wtot = b.stage.waves.length;
    const wn = Math.max(1, b.wave + 1);
    outlinedText(c, b.state === 'break' && b.wave < 0 ? 'Prepare-se!' : 'Onda ' + Math.min(wn, wtot) + '/' + wtot, 270, 44, 20, '#fff');
    // ouro
    coin(c, 404, 32, 13);
    outlinedText(c, String(b.gold), 424, 33, 24, '#ffd23f', 'left');

    // bônus ativo do Poder de Comando
    if (b.buffs.t > 0 && b.save.commander) {
      const nm = MD.CMD_CLASSES[b.save.commander.cls].power.name;
      outlinedText(c, nm + ' ' + Math.ceil(b.buffs.t) + 's', 270, G.GATE_Y - 16, 16, '#ff9ad9');
    }
    // chefe
    const boss = b.enemies.find((e) => e.boss && !e.dead);
    if (boss) {
      outlinedText(c, MD.MONSTERS[boss.type].name, 270, 84, 17, '#ff9a3d');
      bar(c, 60, 96, 420, 14, boss.hp / boss.maxHp, '#ff4f5e');
    }

    // contagem entre ondas
    const bannerOn = view.banner && view.banner.t < view.banner.life;
    if (b.state === 'break' && b.breakT > 0 && !bannerOn) {
      const txt = b.wave < 0 ? 'Invoque heróis!' : 'Próxima onda';
      outlinedText(c, txt, 270, 250, 28, '#fff');
      outlinedText(c, String(Math.ceil(b.breakT)), 270, 300, 52, '#ffd23f');
    }
    if (view.banner && view.banner.t < view.banner.life) {
      const bn = view.banner;
      const k = bn.t / bn.life;
      const sc = k < 0.15 ? 0.6 + k * 2.7 : 1;
      c.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1;
      c.fillStyle = 'rgba(23,15,44,0.7)';
      c.fillRect(0, 200, G.W, 90);
      outlinedText(c, bn.text, 270, 236, 40 * sc, bn.color || '#fff');
      if (bn.sub) outlinedText(c, bn.sub, 270, 272, 18, '#c9b6ff');
      c.globalAlpha = 1;
    }

    // botões
    const B = MD.BTN;
    const pr = view.pressed;
    button(c, B.pause, 'II', null, '#5a4f80', true, pr === 'pause');
    button(c, B.speed, view.speed + 'x', null, view.speed > 1 ? '#ff8a3d' : '#5a4f80', true, pr === 'speed');
    const can = b.gold >= b.cost() && b.emptyCells().length > 0;
    button(c, B.summon, 'INVOCAR', (c2, x, y) => {
      coin(c2, x - 22, y, 10);
      outlinedText(c2, String(b.cost()), x - 8, y + 1, 20, '#ffd23f', 'left');
    }, '#7b5cff', can, pr === 'summon');
    const slots = b.heroSlots - b.deployedHeroes.length;
    const avail = view.heroesAvail;
    button(c, B.hero, 'HERÓI', (c2, x, y) => {
      outlinedText(c2, slots > 0 ? (avail ? 'vagas: ' + slots : 'sem fichas') : 'em campo', x, y, 14, '#fff3c9');
    }, '#e0a400', slots > 0 && avail > 0, pr === 'hero');
  }
})();
