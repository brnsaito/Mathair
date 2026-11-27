// ============================================================
// Arte procedural — chibi estilo anime com cel shading
// Tudo é desenhado com Canvas 2D e guardado em cache.
// ============================================================
(function () {
  const MD = (globalThis.MD = globalThis.MD || {});
  const OL = '#1d1230'; // cor do contorno
  const RES = 2; // resolução dos sprites

  // ---------- utilidades de cor ----------
  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(r, g, b) {
    return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  // amt < 0 escurece (com leve tom roxo, típico de anime), amt > 0 clareia
  function shade(h, amt) {
    const [r, g, b] = hex2rgb(h);
    if (amt < 0) {
      const k = 1 + amt;
      return rgb2hex(r * k + 18 * -amt, g * k, b * k + 40 * -amt);
    }
    return rgb2hex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  }
  MD.shade = shade;

  // ---------- formas ----------
  const S = {
    ellipse(c, x, y, rx, ry, rot) {
      c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2);
    },
    circle(c, x, y, r) {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, Math.PI * 2);
    },
    rrect(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    },
    poly(c, pts) {
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.closePath();
    },
  };

  // Preenche com cel shading: sombra dura deslocada + contorno grosso
  function cel(c, fn, base, opts) {
    opts = opts || {};
    const sh = opts.shade || shade(base, -0.28);
    const dx = opts.dx != null ? opts.dx : -3;
    const dy = opts.dy != null ? opts.dy : -3;
    c.save();
    c.beginPath();
    fn(c);
    c.fillStyle = sh;
    c.fill();
    c.clip();
    c.beginPath();
    c.save();
    c.translate(dx, dy);
    fn(c);
    c.restore();
    c.fillStyle = base;
    c.fill();
    if (opts.hi) {
      c.beginPath();
      c.save();
      c.translate(dx * 2.2, dy * 2.2);
      fn(c);
      c.restore();
      c.globalAlpha = 0.35;
      c.fillStyle = shade(base, 0.55);
      c.fill();
      c.globalAlpha = 1;
    }
    c.restore();
    if (opts.lw !== 0) {
      c.beginPath();
      fn(c);
      c.lineWidth = opts.lw || 2.6;
      c.strokeStyle = opts.ol || OL;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.stroke();
    }
  }
  function line(c, pts, w, col) {
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.lineWidth = w;
    c.strokeStyle = col || OL;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
  }
  function glow(c, x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    S.circle(c, x, y, r);
    c.fill();
  }
  function shadowEllipse(c, rx, ry) {
    c.beginPath();
    S.ellipse(c, 0, 0, rx, ry || rx * 0.28);
    c.fillStyle = 'rgba(20,10,40,0.28)';
    c.fill();
  }
  function star(c, x, y, r, col) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = OL;
    c.stroke();
  }
  MD.drawStar = star;

  // ---------- olhos estilo anime ----------
  // mood: 'happy' | 'angry' | 'calm' | 'dead' | 'glow'
  function eyes(c, x, y, opts) {
    const gap = opts.gap || 9;
    const rx = opts.rx || 4.2;
    const ry = opts.ry || 6;
    const iris = opts.iris || '#3d7bff';
    for (const s of [-1, 1]) {
      const ex = x + s * gap;
      if (opts.mood === 'glow') {
        glow(c, ex, y, rx * 2.4, opts.glowCol || 'rgba(120,255,200,0.9)');
        c.beginPath();
        S.ellipse(c, ex, y, rx * 0.8, ry * 0.6);
        c.fillStyle = '#fff';
        c.fill();
        continue;
      }
      if (opts.mood === 'dead') {
        line(c, [ex - 3, y - 3, ex + 3, y + 3], 2);
        line(c, [ex + 3, y - 3, ex - 3, y + 3], 2);
        continue;
      }
      // branco
      c.beginPath();
      S.ellipse(c, ex, y, rx + 1, ry + 0.5);
      c.fillStyle = '#fff';
      c.fill();
      // íris
      c.beginPath();
      S.ellipse(c, ex, y + 0.8, rx, ry - 0.5);
      c.fillStyle = OL;
      c.fill();
      c.beginPath();
      S.ellipse(c, ex, y + 2, rx - 1.2, ry - 2.6);
      c.fillStyle = iris;
      c.fill();
      // reflexos
      c.beginPath();
      S.circle(c, ex - 1.4 * s, y - 2.2, 1.7);
      c.fillStyle = '#fff';
      c.fill();
      c.beginPath();
      S.circle(c, ex + 1.5 * s, y + 2.6, 0.9);
      c.fill();
      // pálpebra superior
      line(c, [ex - rx - 1.5, y - ry + 1.2 + (opts.mood === 'angry' ? (s < 0 ? -1 : 2) : 0), ex + rx + 1.5, y - ry + 1.2 + (opts.mood === 'angry' ? (s < 0 ? 2 : -1) : 0)], 2.4);
      if (opts.mood === 'angry') {
        line(c, [ex - 6 * s, y - ry - 5, ex + 4 * s, y - ry - 1], 2.6);
      }
    }
  }

  // ---------- cores padrão por classe ----------
  const CLS_LOOK = {
    warrior: { skin: '#ffd9b8', hair: '#e2483f', main: '#cfd8e6', sec: '#c23b3b' },
    mage: { skin: '#ffe3cc', hair: '#9db4ff', main: '#6a4bd8', sec: '#ffd23f' },
    archer: { skin: '#ffd9b8', hair: '#ffcf5a', main: '#3d9a4a', sec: '#8a5a2b' },
    rogue: { skin: '#f6cfae', hair: '#3a2d5c', main: '#3b4258', sec: '#c2304a' },
  };

  // ============================================================
  // HERÓIS / UNIDADES
  // ============================================================
  function drawHero(c, o) {
    const cls = o.cls;
    const tier = o.tier || 1;
    const T = MD.TIERS[Math.min(tier, 7)];
    const look = Object.assign({}, CLS_LOOK[cls]);
    const race = o.race ? MD.RACES[o.race] : null;
    if (o.look) Object.assign(look, o.look);
    if (race) {
      look.skin = race.skin;
      if (!(o.look && o.look.hair && !o.commander)) look.hair = race.hair;
    }
    const trim = T.color;
    const rk = o.race;

    shadowEllipse(c, 24, 7);

    // ---- estandarte do Comandante ----
    if (o.commander) {
      line(c, [-34, 2, -34, -132], 6, OL);
      line(c, [-34, 2, -34, -132], 3.2, '#8a5a2b');
      cel(c, (p) => S.circle(p, -34, -134, 5), '#ffd23f', { lw: 2 });
      cel(c, (p) => {
        p.moveTo(-32, -126);
        p.lineTo(4, -122);
        p.quadraticCurveTo(-2, -108, 6, -94);
        p.lineTo(-32, -90);
        p.closePath();
      }, look.sec, { dx: 2, dy: -2 });
      star(c, -14, -108, 7, '#ffd23f');
    }

    // ---- camada de trás ----
    if (tier >= 3 || o.hero) {
      // capa
      cel(c, (p) => {
        p.moveTo(-13, -40);
        p.lineTo(13, -40);
        p.quadraticCurveTo(26, -18, 22, -4);
        p.lineTo(12, -8);
        p.lineTo(0, -3);
        p.lineTo(-12, -8);
        p.lineTo(-22, -4);
        p.quadraticCurveTo(-26, -18, -13, -40);
      }, o.commander ? look.sec : o.hero ? '#ffd23f' : trim, { dx: 3, dy: -2 });
    }
    if (rk === 'tiefling') {
      line(c, [10, -14, 24, -10, 28, -22], 3.5, OL);
      line(c, [10, -14, 24, -10, 28, -22], 1.8, look.skin);
    }
    if (cls === 'archer' && !o.weapon) {
      // aljava
      cel(c, (p) => S.rrect(p, 8, -56, 10, 30, 4), '#8a5a2b');
      line(c, [11, -56, 9, -64], 2.5, OL);
      line(c, [15, -56, 16, -65], 2.5, OL);
      c.fillStyle = '#fff';
      c.beginPath();
      S.poly(c, [6, -64, 12, -66, 9, -60]);
      c.fill();
    }

    // ---- pernas ----
    const boot = cls === 'mage' ? '#4a3a7a' : cls === 'rogue' ? '#262a3a' : '#6b4429';
    cel(c, (p) => S.rrect(p, -12, -15, 10, 15, 4), boot);
    cel(c, (p) => S.rrect(p, 2, -15, 10, 15, 4), boot);

    // ---- corpo ----
    if (cls === 'mage') {
      cel(c, (p) => {
        p.moveTo(-12, -42);
        p.lineTo(12, -42);
        p.lineTo(19, -6);
        p.quadraticCurveTo(0, -1, -19, -6);
        p.closePath();
      }, look.main, { hi: true });
      line(c, [-17, -9, 17, -9], 3, trim);
      line(c, [0, -40, 0, -6], 2.5, trim);
    } else {
      const body = cls === 'warrior' ? look.main : look.main;
      cel(c, (p) => S.rrect(p, -15, -43, 30, 31, 9), body, { hi: cls === 'warrior' });
      if (cls === 'warrior') {
        line(c, [-8, -36, 0, -30, 8, -36], 2.4, shade(body, -0.35));
        // ombreiras
        cel(c, (p) => S.circle(p, -16, -38, 7), trim);
        cel(c, (p) => S.circle(p, 16, -38, 7), trim);
      }
      if (cls === 'archer') {
        line(c, [-12, -40, 12, -16], 3.4, OL);
        line(c, [-12, -40, 12, -16], 2, look.sec);
      }
      if (cls === 'rogue') {
        // lenço
        cel(c, (p) => S.rrect(p, -14, -45, 28, 9, 4), look.sec);
        line(c, [8, -38, 14, -26], 3, look.sec);
      }
      // cinto
      cel(c, (p) => S.rrect(p, -15, -19, 30, 6, 2), cls === 'warrior' ? '#5a3a24' : '#4a3020', { lw: 2 });
      cel(c, (p) => S.rrect(p, -4, -20, 8, 8, 2), trim, { lw: 1.8 });
    }

    // ---- cabeça ----
    const hy = -64;
    const hr = rk === 'halfling' || rk === 'gnome' ? 23 : 22;
    // cabelo de trás
    if (cls !== 'warrior' || tier < 2) {
      cel(c, (p) => {
        p.moveTo(-hr - 2, hy);
        p.quadraticCurveTo(-hr - 6, hy + 22, -hr + 4, hy + 24);
        p.lineTo(hr - 4, hy + 24);
        p.quadraticCurveTo(hr + 6, hy + 22, hr + 2, hy);
        p.arc(0, hy, hr + 2, 0, Math.PI, true);
      }, look.hair, { dx: 3 });
    }
    // orelhas
    if (rk === 'elf' || rk === 'tiefling' || rk === 'gnome') {
      for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 18, hy - 2, s * 34, hy - 12, s * 20, hy + 8]), look.skin);
    } else if (rk !== 'dragonborn') {
      for (const s of [-1, 1]) cel(c, (p) => S.ellipse(p, s * 21, hy + 2, 5, 6), look.skin);
    }
    // rosto
    cel(c, (p) => S.circle(p, 0, hy, hr), look.skin, { dx: 3, dy: -3 });
    if (rk === 'dragonborn') {
      // focinho e escamas
      cel(c, (p) => S.ellipse(p, 0, hy + 12, 11, 7), shade(look.skin, 0.15), { lw: 2 });
      c.fillStyle = OL;
      c.beginPath();
      S.circle(c, -3, hy + 10, 1.2);
      S.circle(c, 3, hy + 10, 1.2);
      c.fill();
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        c.beginPath();
        S.circle(c, s * (14 + k * 2), hy + 2 + k * 5, 1.6);
        c.fillStyle = shade(look.skin, -0.3);
        c.fill();
      }
    }
    // bochechas
    c.fillStyle = 'rgba(255,110,140,0.35)';
    c.beginPath();
    S.ellipse(c, -13, hy + 9, 4.5, 2.5);
    S.ellipse(c, 13, hy + 9, 4.5, 2.5);
    c.fill();
    // olhos
    const irisCol = { warrior: '#ff7a3d', mage: '#9b6bff', archer: '#3bb36b', rogue: '#c2304a' }[cls];
    eyes(c, 0, hy + 2, { iris: rk === 'tiefling' ? '#ffcc33' : irisCol, mood: o.mood || 'calm', gap: 9.5 });
    // boca
    if (cls !== 'rogue') {
      c.beginPath();
      c.arc(0, hy + 12, 3, 0.15 * Math.PI, 0.85 * Math.PI);
      c.lineWidth = 1.8;
      c.strokeStyle = OL;
      c.stroke();
    }
    if (rk === 'halforc') {
      for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 4, hy + 15, s * 7, hy + 7, s * 9, hy + 15]), '#fffbe8', { lw: 1.5 });
    }
    if (rk === 'dwarf') {
      cel(c, (p) => {
        p.moveTo(-18, hy + 4);
        p.quadraticCurveTo(-20, hy + 30, 0, hy + 34);
        p.quadraticCurveTo(20, hy + 30, 18, hy + 4);
        p.quadraticCurveTo(0, hy + 14, -18, hy + 4);
      }, look.hair);
    }
    if (rk === 'gnome') {
      cel(c, (p) => S.circle(p, 0, hy + 8, 4), shade(look.skin, -0.05), { lw: 1.8 });
    }

    // ---- capacete / chapéu / capuz ----
    if (o.headgear === 'circlet') {
      cel(c, (p) => S.poly(p, [-hr - 2, hy + 6, -18, hy - 14, -8, hy - 6, 0, hy - 16, 8, hy - 6, 18, hy - 14, hr + 2, hy + 6, hr + 3, hy - 14, -hr - 3, hy - 14]), look.hair, { dx: 3 });
      cel(c, (p) => S.rrect(p, -hr, hy - 12, hr * 2, 5, 2), '#ffd23f', { lw: 1.8 });
      star(c, 0, hy - 10, 4.5, look.sec);
      if (rk === 'dragonborn' || rk === 'tiefling') hornPair(c, hy, rk);
    } else if (cls === 'warrior') {
      if (tier >= 2 || o.hero) {
        cel(c, (p) => {
          p.arc(0, hy - 2, hr + 3, Math.PI, 0);
          p.lineTo(hr + 3, hy + 2);
          p.lineTo(-hr - 3, hy + 2);
          p.closePath();
        }, '#d5dcea', { hi: true });
        cel(c, (p) => S.rrect(p, -hr - 4, hy - 6, (hr + 4) * 2, 8, 3), trim, { lw: 2 });
        // franja
        cel(c, (p) => S.poly(p, [-14, hy + 2, -6, hy - 2, -2, hy + 6, 4, hy - 2, 12, hy + 4, 14, hy - 2, -14, hy - 2]), look.hair, { lw: 2 });
        if (tier >= 4 || o.hero) {
          cel(c, (p) => {
            p.moveTo(-3, hy - 25);
            p.quadraticCurveTo(-6, hy - 46, 14, hy - 48);
            p.quadraticCurveTo(4, hy - 38, 4, hy - 25);
            p.closePath();
          }, o.hero ? '#ffd23f' : trim);
        }
        if (rk === 'dragonborn' || rk === 'tiefling') hornPair(c, hy, rk);
      } else {
        // cabelo espetado + faixa
        cel(c, (p) => S.poly(p, [-hr - 2, hy, -18, hy - 22, -8, hy - 16, -2, hy - 28, 6, hy - 16, 16, hy - 24, hr + 2, hy, 10, hy - 6, 0, hy - 2, -10, hy - 6]), look.hair, { dx: 3 });
        cel(c, (p) => S.rrect(p, -hr, hy - 8, hr * 2, 5, 2), trim, { lw: 1.8 });
      }
    } else if (cls === 'mage') {
      // franja
      cel(c, (p) => S.poly(p, [-hr - 1, hy + 4, -16, hy - 12, -6, hy - 4, 0, hy - 12, 8, hy - 4, 16, hy - 12, hr + 1, hy + 4, hr + 2, hy - 14, -hr - 2, hy - 14]), look.hair, { dx: 3 });
      if (rk === 'dragonborn' || rk === 'tiefling') hornPair(c, hy, rk);
      // chapéu
      const hatCol = tier >= 5 || o.hero ? '#2b2160' : look.main;
      cel(c, (p) => S.ellipse(p, 0, hy - 16, 33, 8), hatCol, { dy: -2 });
      cel(c, (p) => {
        p.moveTo(-18, hy - 18);
        p.quadraticCurveTo(-6, hy - 50, 10, hy - 66);
        p.quadraticCurveTo(14, hy - 60, 24, hy - 62);
        p.quadraticCurveTo(10, hy - 46, 18, hy - 18);
        p.closePath();
      }, hatCol, { hi: true });
      cel(c, (p) => S.rrect(p, -17, hy - 26, 35, 7, 3), trim, { lw: 2 });
      star(c, 2, hy - 40, 5, '#ffe680');
    } else if (cls === 'archer') {
      // capuz
      cel(c, (p) => {
        p.arc(0, hy - 2, hr + 5, Math.PI * 0.95, Math.PI * 0.05);
        p.quadraticCurveTo(hr + 8, hy - 26, 4, hy - 34);
        p.quadraticCurveTo(-hr - 4, hy - 30, -hr - 5, hy);
      }, look.main, { dx: 3 });
      cel(c, (p) => S.poly(p, [-hr + 1, hy - 2, -14, hy - 16, -4, hy - 8, 2, hy - 18, 10, hy - 8, 18, hy - 14, hr - 1, hy - 2, hr, hy - 18, -hr, hy - 18]), look.hair, { lw: 2 });
      // pena
      cel(c, (p) => S.ellipse(p, 20, hy - 24, 4, 10, 0.6), tier >= 3 ? trim : '#ff5d5d', { lw: 2 });
      if (rk === 'dragonborn' || rk === 'tiefling') hornPair(c, hy, rk);
    } else if (cls === 'rogue') {
      cel(c, (p) => {
        p.arc(0, hy - 1, hr + 5, Math.PI * 0.92, Math.PI * 0.08);
        p.quadraticCurveTo(hr + 4, hy - 30, -2, hy - 32);
        p.quadraticCurveTo(-hr - 6, hy - 26, -hr - 5, hy + 2);
      }, '#2a2f44', { dx: 3 });
      cel(c, (p) => S.poly(p, [-hr + 1, hy - 1, -12, hy - 14, -4, hy - 6, 4, hy - 16, 10, hy - 6, hr - 1, hy - 1, hr, hy - 16, -hr, hy - 16]), look.hair, { lw: 2 });
      // máscara
      cel(c, (p) => {
        p.moveTo(-hr + 1, hy + 6);
        p.quadraticCurveTo(0, hy + 2, hr - 1, hy + 6);
        p.quadraticCurveTo(hr - 4, hy + 20, 0, hy + 21);
        p.quadraticCurveTo(-hr + 4, hy + 20, -hr + 1, hy + 6);
      }, look.sec);
      if (rk === 'dragonborn' || rk === 'tiefling') hornPair(c, hy, rk);
    }

    // ---- braços e armas ----
    const hand = (x, y) => cel(c, (p) => S.circle(p, x, y, 5), look.skin, { lw: 2.2 });
    if (o.weapon === 'mace') {
      line(c, [22, -18, 24, -66], 6, OL);
      line(c, [22, -18, 24, -66], 3.4, '#8a5a2b');
      glow(c, 24, -72, 20, 'rgba(255,240,170,0.6)');
      cel(c, (p) => S.poly(p, [24, -84, 32, -76, 32, -66, 24, -60, 16, -66, 16, -76]), '#ffd23f', { hi: true, lw: 2 });
      hand(22, -26);
      cel(c, (p) => S.circle(p, -20, -30, 9), '#ffd23f', { lw: 2 });
      star(c, -20, -30, 5, '#fff');
      hand(-18, -22);
    } else if (o.weapon === 'lute') {
      cel(c, (p) => S.rrect(p, 6, -62, 6, 34, 3), '#6b4429', { lw: 2 });
      cel(c, (p) => {
        S.ellipse(p, 0, -24, 15, 12, -0.5);
      }, '#d99a4a', { hi: true });
      cel(c, (p) => S.circle(p, 2, -25, 4), '#3a2414', { lw: 1.5 });
      line(c, [-6, -18, 10, -58], 1, '#fff');
      hand(-12, -22);
      hand(10, -40);
    } else if (cls === 'warrior') {
      // espada
      const blade = tier >= 5 || o.hero ? '#eaf6ff' : '#d0d8e6';
      if (tier >= 5 || o.hero) glow(c, 26, -54, 22, 'rgba(255,240,170,0.55)');
      cel(c, (p) => S.poly(p, [21, -26, 27, -26, 29, -78, 24, -86, 19, -78]), blade, { hi: true, dx: 2 });
      cel(c, (p) => S.rrect(p, 14, -30, 20, 6, 3), trim, { lw: 2 });
      hand(24, -22);
      // escudo
      cel(c, (p) => {
        p.moveTo(-34, -42);
        p.lineTo(-10, -42);
        p.lineTo(-10, -24);
        p.quadraticCurveTo(-12, -8, -22, -4);
        p.quadraticCurveTo(-32, -8, -34, -24);
        p.closePath();
      }, look.sec, { hi: true });
      cel(c, (p) => S.poly(p, [-22, -38, -16, -26, -22, -12, -28, -26]), trim, { lw: 2 });
    } else if (cls === 'mage') {
      line(c, [22, -2, 24, -80], 6, OL);
      line(c, [22, -2, 24, -80], 3.4, '#8a5a2b');
      const orb = tier >= 5 || o.hero ? '#7af0ff' : tier >= 3 ? '#ff7ad9' : '#b9a3ff';
      glow(c, 24, -86, 18 + tier * 2, 'rgba(180,150,255,0.6)');
      cel(c, (p) => S.circle(p, 24, -86, 8), orb, { hi: true, dx: 2 });
      cel(c, (p) => S.poly(p, [17, -80, 24, -76, 31, -80, 28, -74, 20, -74]), trim, { lw: 1.6 });
      hand(22, -26);
      hand(-17, -24);
    } else if (cls === 'archer') {
      // arco
      c.beginPath();
      c.moveTo(-26, -70);
      c.quadraticCurveTo(-44, -38, -26, -6);
      c.lineWidth = 6;
      c.strokeStyle = OL;
      c.stroke();
      c.lineWidth = 3.2;
      c.strokeStyle = tier >= 4 ? trim : '#a8713a';
      c.stroke();
      line(c, [-26, -70, -26, -6], 1.2, '#fff');
      line(c, [-30, -38, 4, -38], 2.4, OL);
      cel(c, (p) => S.poly(p, [-34, -38, -28, -42, -28, -34]), '#dfe6f0', { lw: 1.6 });
      hand(-30, -38);
      hand(16, -26);
    } else if (cls === 'rogue') {
      for (const s of [-1, 1]) {
        const x = s * 20;
        const col = tier >= 5 || o.hero ? '#d7b6ff' : '#dfe6f0';
        cel(c, (p) => S.poly(p, [x - 2, -26, x + 2, -26, x + s * 8, -48, x + s * 5, -50]), col, { lw: 2, dx: 2 });
        cel(c, (p) => S.rrect(p, x - 5, -28, 10, 4, 2), trim, { lw: 1.6 });
        hand(x, -22);
      }
    }

    // ---- extras de evolução ----
    if (tier >= 7) {
      c.beginPath();
      S.ellipse(c, 0, hy - 34, 16, 4.5);
      c.lineWidth = 3.5;
      c.strokeStyle = '#ffe680';
      c.stroke();
    }
    if (o.hero && o.headgear !== 'circlet') {
      // coroa de herói
      cel(c, (p) => S.poly(p, [-10, hy - hr - 2, -12, hy - hr - 14, -5, hy - hr - 8, 0, hy - hr - 17, 5, hy - hr - 8, 12, hy - hr - 14, 10, hy - hr - 2]), '#ffd23f', { lw: 2, hi: true });
    }
  }
  function hornPair(c, hy, rk) {
    const col = rk === 'dragonborn' ? '#fff1c9' : '#3b2a4a';
    for (const s of [-1, 1]) {
      cel(c, (p) => {
        p.moveTo(s * 10, hy - 18);
        p.quadraticCurveTo(s * 22, hy - 30, s * 26, hy - 40);
        p.quadraticCurveTo(s * 14, hy - 30, s * 16, hy - 14);
        p.closePath();
      }, col, { lw: 2 });
    }
  }

  // ============================================================
  // MONSTROS
  // ============================================================
  // humanoide genérico (cabeção chibi)
  function humanoid(c, o) {
    const skin = o.skin;
    const hy = o.hy || -60;
    const hr = o.hr || 21;
    shadowEllipse(c, o.shadow || 22, 7);
    if (o.back) o.back(c);
    // pernas
    const legCol = o.legs || shade(skin, -0.15);
    cel(c, (p) => S.rrect(p, -12, -14, 10, 14, 4), legCol);
    cel(c, (p) => S.rrect(p, 2, -14, 10, 14, 4), legCol);
    // corpo
    if (o.robe) {
      cel(c, (p) => {
        p.moveTo(-12, -40);
        p.lineTo(12, -40);
        p.lineTo(19, -4);
        p.quadraticCurveTo(0, 0, -19, -4);
        p.closePath();
      }, o.robe, { hi: true });
    } else {
      cel(c, (p) => S.rrect(p, -15, -42, 30, 30, 9), o.body || skin, { hi: true });
    }
    if (o.torso) o.torso(c);
    // orelhas
    if (o.ears === 'goblin') for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 16, hy - 4, s * 40, hy - 12, s * 18, hy + 8]), skin);
    if (o.ears === 'round') for (const s of [-1, 1]) cel(c, (p) => S.ellipse(p, s * hr, hy, 5, 6), skin);
    if (o.behindHead) o.behindHead(c, hy, hr);
    // cabeça
    cel(c, (p) => (o.headPath ? o.headPath(p, hy, hr) : S.circle(p, 0, hy, hr)), o.face || skin, { dx: 3 });
    eyes(c, 0, hy + 2 + (o.eyeY || 0), { iris: o.iris || '#ff3b3b', mood: o.mood || 'angry', gap: o.gap || 8.5, rx: o.erx || 3.8, ry: o.ery || 5, glowCol: o.glowCol });
    if (o.face2) o.face2(c, hy, hr);
    if (o.head) o.head(c, hy, hr);
    if (o.front) o.front(c);
  }
  function fangMouth(c, x, y, w) {
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x, y + 5, x + w, y);
    c.lineWidth = 2;
    c.strokeStyle = OL;
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    S.poly(c, [x - w + 2, y + 0.5, x - w + 4, y + 4.5, x - w + 6, y + 1.5]);
    S.poly(c, [x + w - 2, y + 0.5, x + w - 4, y + 4.5, x + w - 6, y + 1.5]);
    c.fill();
  }
  function weapon(c, kind, x, y, col) {
    if (kind === 'dagger') {
      cel(c, (p) => S.poly(p, [x - 2, y, x + 2, y, x + 4, y - 20, x, y - 26, x - 4, y - 20]), col || '#c9c2b0', { lw: 2 });
      cel(c, (p) => S.rrect(p, x - 6, y - 2, 12, 4, 2), '#6b4429', { lw: 1.6 });
    } else if (kind === 'spear') {
      line(c, [x, y + 12, x + 4, y - 56], 5, OL);
      line(c, [x, y + 12, x + 4, y - 56], 2.6, '#8a5a2b');
      cel(c, (p) => S.poly(p, [x + 1, y - 54, x + 9, y - 56, x + 6, y - 70]), '#cfd8e6', { lw: 1.8 });
    } else if (kind === 'club') {
      cel(c, (p) => {
        p.moveTo(x - 3, y + 4);
        p.lineTo(x + 3, y + 4);
        p.lineTo(x + 12, y - 40);
        p.quadraticCurveTo(x + 6, y - 52, x - 6, y - 42);
        p.closePath();
      }, '#9a6a3a', { hi: true });
    } else if (kind === 'sword') {
      cel(c, (p) => S.poly(p, [x - 3, y, x + 3, y, x + 4, y - 44, x, y - 52, x - 4, y - 44]), col || '#cfd8e6', { lw: 2, dx: 2 });
      cel(c, (p) => S.rrect(p, x - 8, y - 3, 16, 5, 2), '#5a3a24', { lw: 1.8 });
    } else if (kind === 'axe') {
      line(c, [x, y + 8, x + 2, y - 46], 5, OL);
      line(c, [x, y + 8, x + 2, y - 46], 2.6, '#8a5a2b');
      cel(c, (p) => {
        p.moveTo(x + 2, y - 44);
        p.quadraticCurveTo(x + 22, y - 50, x + 20, y - 30);
        p.quadraticCurveTo(x + 10, y - 34, x + 2, y - 30);
        p.closePath();
      }, '#cfd8e6', { lw: 2, hi: true });
    } else if (kind === 'staff') {
      line(c, [x, y + 10, x + 2, y - 60], 5, OL);
      line(c, [x, y + 10, x + 2, y - 60], 2.6, '#6b4429');
    }
  }
  function hand(c, x, y, col) {
    cel(c, (p) => S.circle(p, x, y, 5), col, { lw: 2 });
  }
  function wings(c, frame, col, span, y, kind) {
    const up = frame ? 1 : 0;
    for (const s of [-1, 1]) {
      cel(c, (p) => {
        p.moveTo(s * 8, y);
        if (kind === 'feather') {
          p.quadraticCurveTo(s * span * 0.6, y - 30 - up * 14, s * span, y - 22 - up * 22);
          p.lineTo(s * span * 0.92, y - 8 - up * 10);
          p.lineTo(s * span * 0.8, y - 2 - up * 4);
          p.lineTo(s * span * 0.66, y + 4);
          p.lineTo(s * span * 0.5, y + 6);
        } else {
          p.quadraticCurveTo(s * span * 0.5, y - 26 - up * 14, s * span, y - 18 - up * 22);
          p.quadraticCurveTo(s * span * 0.85, y - 4 - up * 8, s * span * 0.72, y + 6 - up * 4);
          p.quadraticCurveTo(s * span * 0.6, y - 2, s * span * 0.45, y + 8);
          p.quadraticCurveTo(s * span * 0.32, y, s * 12, y + 10);
        }
        p.closePath();
      }, col, { dx: s * 2, dy: -2 });
      if (kind !== 'feather') {
        line(c, [s * 10, y + 2, s * span, y - 18 - up * 22], 1.6, shade(col, -0.45));
        line(c, [s * span * 0.5, y - 12 - up * 8, s * span * 0.6, y + 2], 1.4, shade(col, -0.45));
      }
    }
  }

  const MONSTER_ART = {
    goblin(c) {
      humanoid(c, {
        skin: '#7bc043', body: '#8a6a45', ears: 'goblin', iris: '#ffdd33', hy: -54, hr: 19,
        face2: (c, hy) => fangMouth(c, 0, hy + 11, 6),
        head: (c, hy) => cel(c, (p) => S.ellipse(p, 0, hy - 16, 12, 5), '#a33b2c', { lw: 2 }),
        front: (c) => {
          weapon(c, 'dagger', 20, -20);
          hand(c, 20, -20, '#7bc043');
          hand(c, -18, -22, '#7bc043');
        },
      });
    },
    kobold(c) {
      humanoid(c, {
        skin: '#e07a3a', body: '#6b4429', iris: '#ffe14d', hy: -54, hr: 19,
        back: (c) => line(c, [6, -10, 26, -4, 32, -14], 7, OL) || line(c, [6, -10, 26, -4, 32, -14], 4.4, '#e07a3a'),
        face2: (c, hy) => {
          cel(c, (p) => S.ellipse(p, 0, hy + 11, 10, 6), '#f0995a', { lw: 2 });
          c.fillStyle = OL;
          c.beginPath();
          S.circle(c, -3, hy + 9, 1.2);
          S.circle(c, 3, hy + 9, 1.2);
          c.fill();
        },
        head: (c, hy) => {
          for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 8, hy - 16, s * 16, hy - 30, s * 14, hy - 14]), '#fff1c9', { lw: 1.8 });
        },
        front: (c) => {
          weapon(c, 'spear', 20, -18);
          hand(c, 20, -22, '#e07a3a');
        },
      });
    },
    wolf(c) {
      shadowEllipse(c, 26, 7);
      const fur = '#8d96a8';
      cel(c, (p) => S.ellipse(p, 0, -22, 24, 18), fur, { hi: true });
      line(c, [18, -28, 34, -44, 30, -30], 8, OL);
      line(c, [18, -28, 34, -44, 30, -30], 5, fur);
      for (const x of [-12, 4]) cel(c, (p) => S.rrect(p, x, -14, 9, 14, 4), shade(fur, -0.1));
      for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 6, -62, s * 20, -80, s * 22, -56]), fur);
      cel(c, (p) => S.circle(p, 0, -50, 19), fur, { dx: 3 });
      cel(c, (p) => S.ellipse(p, 0, -40, 11, 8), '#e9edf5', { lw: 2 });
      c.fillStyle = OL;
      c.beginPath();
      S.ellipse(c, 0, -45, 4, 3);
      c.fill();
      fangMouth(c, 0, -37, 6);
      eyes(c, 0, -54, { iris: '#ffd23f', mood: 'angry', gap: 8, rx: 3.6, ry: 4.5 });
    },
    hobgoblin(c) {
      humanoid(c, {
        skin: '#d9653b', body: '#3d3f52', iris: '#ffdd33', hy: -60, hr: 21, ears: 'goblin',
        back: (c) => cel(c, (p) => S.poly(p, [-14, -40, 14, -40, 24, -2, -24, -2]), '#a32035'),
        torso: (c) => {
          cel(c, (p) => S.circle(p, -16, -38, 8), '#6e7088');
          cel(c, (p) => S.circle(p, 16, -38, 8), '#6e7088');
        },
        face2: (c, hy) => fangMouth(c, 0, hy + 11, 7),
        head: (c, hy, hr) => {
          cel(c, (p) => {
            p.arc(0, hy - 3, hr + 2, Math.PI, 0);
            p.closePath();
          }, '#4a4c60', { hi: true });
          for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 12, hy - 18, s * 30, hy - 40, s * 20, hy - 14]), '#fff1c9', { lw: 2 });
        },
        front: (c) => {
          weapon(c, 'sword', 24, -20, '#b8c0cc');
          hand(c, 24, -22, '#d9653b');
          hand(c, -20, -22, '#d9653b');
        },
      });
    },
    zombie(c) {
      humanoid(c, {
        skin: '#9db08a', body: '#4f6a8a', iris: '#e8ffd0', hy: -56, hr: 20, mood: 'calm',
        face2: (c, hy) => {
          line(c, [-6, hy + 12, 6, hy + 11], 2);
          line(c, [10, hy - 12, 16, hy - 4], 1.6, '#5a2a3a');
          line(c, [11, hy - 6, 15, hy - 9], 1.4, '#5a2a3a');
        },
        head: (c, hy) => cel(c, (p) => S.poly(p, [-20, hy - 4, -16, hy - 18, -8, hy - 12, 0, hy - 22, 8, hy - 14, 18, hy - 16, 20, hy - 4, 10, hy - 10, -6, hy - 8]), '#3a3a3a', { lw: 2 }),
        front: (c) => {
          cel(c, (p) => S.rrect(p, -24, -40, 10, 22, 5), '#4f6a8a');
          cel(c, (p) => S.rrect(p, 14, -40, 10, 22, 5), '#4f6a8a');
          hand(c, -19, -16, '#9db08a');
          hand(c, 19, -16, '#9db08a');
        },
      });
    },
    spider(c) {
      shadowEllipse(c, 30, 8);
      const col = '#4a3560';
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
        const y = -30 + k * 7;
        line(c, [s * 12, y, s * (28 + k * 2), y - 16 + k * 3, s * (34 + k), 0 - k * 2], 5.5, OL);
        line(c, [s * 12, y, s * (28 + k * 2), y - 16 + k * 3, s * (34 + k), 0 - k * 2], 3, shade(col, 0.1));
      }
      cel(c, (p) => S.ellipse(p, 0, -34, 20, 18), col, { hi: true });
      cel(c, (p) => S.ellipse(p, 0, -24, 15, 12), shade(col, 0.15), { dx: 2 });
      c.fillStyle = '#ff3355';
      for (const [x, y, r] of [[-6, -27, 3.5], [6, -27, 3.5], [-11, -31, 2.2], [11, -31, 2.2], [-3, -33, 1.6], [3, -33, 1.6]]) {
        c.beginPath();
        S.circle(c, x, y, r);
        c.fill();
      }
      c.fillStyle = '#fff';
      c.beginPath();
      S.circle(c, -7, -28, 1.1);
      S.circle(c, 5, -28, 1.1);
      c.fill();
      for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 3, -18, s * 7, -18, s * 4, -10]), '#fff1c9', { lw: 1.6 });
      // marca
      star(c, 0, -44, 4, '#ff7ad9');
    },
    harpy(c, frame) {
      shadowEllipse(c, 20, 6);
      c.translate(0, -18);
      wings(c, frame, '#8a5bb8', 46, -36, 'feather');
      humanoid(c, {
        skin: '#ffd9c9', body: '#8a5bb8', iris: '#ffcc33', hy: -56, hr: 19, shadow: 0.01, legs: '#e8b04a',
        behindHead: (c, hy) => cel(c, (p) => S.poly(p, [-24, hy, -30, hy + 20, -16, hy + 14, -12, hy + 24, 12, hy + 24, 16, hy + 14, 30, hy + 20, 24, hy, 0, hy - 26]), '#5b2d7a', { dx: 3 }),
        head: (c, hy) => cel(c, (p) => S.poly(p, [-20, hy - 2, -14, hy - 18, -4, hy - 10, 2, hy - 22, 8, hy - 10, 18, hy - 16, 20, hy - 2, 0, hy - 14]), '#5b2d7a', { lw: 2 }),
        face2: (c, hy) => fangMouth(c, 0, hy + 11, 4),
      });
    },
    greenhag(c) {
      humanoid(c, {
        skin: '#8fc46a', robe: '#3b4a2e', iris: '#ffe14d', hy: -60, hr: 21,
        behindHead: (c, hy) => cel(c, (p) => S.poly(p, [-26, hy - 6, -34, hy + 30, -18, hy + 22, -10, hy + 34, 10, hy + 34, 18, hy + 22, 34, hy + 30, 26, hy - 6, 0, hy - 30]), '#2d2238', { dx: 3 }),
        face2: (c, hy) => {
          cel(c, (p) => S.poly(p, [-3, hy + 2, 3, hy + 2, 0, hy + 16]), '#7ab055', { lw: 1.8 });
          fangMouth(c, 0, hy + 15, 6);
        },
        head: (c, hy) => {
          cel(c, (p) => S.poly(p, [-22, hy - 2, -14, hy - 20, 0, hy - 14, 14, hy - 22, 22, hy - 2, 4, hy - 8]), '#2d2238', { lw: 2 });
        },
        front: (c) => {
          weapon(c, 'staff', -22, -18);
          cel(c, (p) => S.circle(p, -20, -80, 8), '#f2ead5');
          eyes(c, -20, -81, { mood: 'glow', rx: 1.5, ry: 2, gap: 3, glowCol: 'rgba(120,255,120,0.9)' });
          hand(c, -22, -24, '#8fc46a');
          hand(c, 18, -24, '#8fc46a');
        },
      });
    },
    skeleton(c) {
      const bone = '#f2ead5';
      shadowEllipse(c, 20, 6);
      for (const x of [-8, 6]) line(c, [x, -16, x, 0], 5, OL), line(c, [x, -16, x, 0], 2.6, bone);
      // costelas
      cel(c, (p) => S.rrect(p, -12, -40, 24, 24, 8), bone, { hi: true });
      for (const y of [-34, -28, -22]) line(c, [-9, y, 9, y], 1.6, OL);
      line(c, [0, -40, 0, -16], 1.6, OL);
      line(c, [-14, -36, -22, -20], 5, OL), line(c, [-14, -36, -22, -20], 2.6, bone);
      line(c, [14, -36, 22, -22], 5, OL), line(c, [14, -36, 22, -22], 2.6, bone);
      weapon(c, 'sword', 22, -20, '#a89f8c');
      cel(c, (p) => S.circle(p, 0, -58, 20), bone, { dx: 3 });
      cel(c, (p) => S.rrect(p, -10, -46, 20, 8, 3), bone, { lw: 2 });
      for (let x = -6; x <= 6; x += 4) line(c, [x, -46, x, -40], 1.2, OL);
      c.fillStyle = OL;
      c.beginPath();
      S.ellipse(c, -8, -58, 5.5, 6.5);
      S.ellipse(c, 8, -58, 5.5, 6.5);
      c.fill();
      eyes(c, 0, -58, { mood: 'glow', rx: 1.6, ry: 2, gap: 8, glowCol: 'rgba(90,200,255,0.9)' });
    },
    bat(c, frame) {
      shadowEllipse(c, 16, 5);
      c.translate(0, -30);
      wings(c, frame, '#4b3a5e', 44, -26);
      for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 6, -36, s * 16, -56, s * 18, -30]), '#5a4670');
      cel(c, (p) => S.circle(p, 0, -26, 16), '#5a4670', { dx: 3 });
      cel(c, (p) => S.ellipse(p, 0, -18, 7, 5), '#8f7aa8', { lw: 1.8 });
      eyes(c, 0, -28, { iris: '#ff3355', mood: 'angry', gap: 6.5, rx: 3.2, ry: 4 });
      fangMouth(c, 0, -15, 5);
    },
    ghoul(c) {
      humanoid(c, {
        skin: '#a898b8', body: '#4a3a52', iris: '#ffffff', hy: -52, hr: 19, mood: 'angry',
        face2: (c, hy) => {
          fangMouth(c, 0, hy + 11, 7);
          cel(c, (p) => S.ellipse(p, 2, hy + 17, 3, 4), '#ff6b8a', { lw: 1.4 });
        },
        head: (c, hy) => cel(c, (p) => S.poly(p, [-18, hy - 6, -10, hy - 20, 0, hy - 14, 10, hy - 20, 18, hy - 6, 8, hy - 12, -8, hy - 12]), '#d8d0e0', { lw: 2 }),
        front: (c) => {
          for (const s of [-1, 1]) {
            hand(c, s * 22, -16, '#a898b8');
            for (let k = -1; k <= 1; k++) line(c, [s * 22 + k * 3, -12, s * 24 + k * 4, -4], 1.8, '#f2ead5');
          }
        },
      });
    },
    skelknight(c) {
      const bone = '#f2ead5';
      humanoid(c, {
        skin: bone, body: '#3a3f55', legs: '#3a3f55', iris: '#fff', hy: -60, hr: 20, mood: 'glow', glowCol: 'rgba(255,80,80,0.95)', erx: 1.6, ery: 2,
        torso: (c) => {
          cel(c, (p) => S.circle(p, -16, -38, 8), '#555b75');
          cel(c, (p) => S.circle(p, 16, -38, 8), '#555b75');
          star(c, 0, -28, 5, '#c23b3b');
        },
        headPath: (p, hy, hr) => S.circle(p, 0, hy, hr),
        face2: (c, hy) => {
          c.fillStyle = OL;
          c.beginPath();
          S.ellipse(c, -8, hy + 2, 5, 6);
          S.ellipse(c, 8, hy + 2, 5, 6);
          c.fill();
          eyes(c, 0, hy + 2, { mood: 'glow', rx: 1.6, ry: 2, gap: 8, glowCol: 'rgba(255,80,80,0.95)' });
        },
        head: (c, hy, hr) => {
          cel(c, (p) => {
            p.arc(0, hy - 2, hr + 3, Math.PI, 0);
            p.lineTo(hr + 3, hy - 6);
            p.lineTo(-hr - 3, hy - 6);
            p.closePath();
          }, '#4a4f68', { hi: true });
          cel(c, (p) => {
            p.moveTo(-2, hy - 22);
            p.quadraticCurveTo(-10, hy - 44, 12, hy - 46);
            p.quadraticCurveTo(2, hy - 36, 4, hy - 22);
          }, '#c23b3b');
        },
        front: (c) => {
          weapon(c, 'sword', 24, -20, '#9aa3b5');
          hand(c, 24, -22, bone);
          cel(c, (p) => {
            p.moveTo(-34, -44);
            p.lineTo(-10, -44);
            p.lineTo(-10, -24);
            p.quadraticCurveTo(-12, -8, -22, -4);
            p.quadraticCurveTo(-32, -8, -34, -24);
            p.closePath();
          }, '#4a4f68', { hi: true });
          cel(c, (p) => S.circle(p, -22, -28, 5), bone, { lw: 1.8 });
        },
      });
    },
    lich(c) {
      shadowEllipse(c, 26, 7);
      glow(c, 0, -50, 60, 'rgba(120,255,170,0.25)');
      cel(c, (p) => {
        p.moveTo(-14, -44);
        p.lineTo(14, -44);
        p.lineTo(24, -2);
        p.lineTo(12, -8);
        p.lineTo(0, 0);
        p.lineTo(-12, -8);
        p.lineTo(-24, -2);
        p.closePath();
      }, '#3a2660', { hi: true });
      line(c, [0, -42, 0, -6], 3, '#ffd23f');
      cel(c, (p) => {
        p.arc(0, -62, 27, Math.PI * 0.9, Math.PI * 0.1);
        p.lineTo(18, -36);
        p.lineTo(-18, -36);
        p.closePath();
      }, '#2a1a48', { dx: 3 });
      cel(c, (p) => S.circle(p, 0, -60, 18), '#f2ead5', { dx: 3 });
      c.fillStyle = OL;
      c.beginPath();
      S.ellipse(c, -7, -60, 5, 6);
      S.ellipse(c, 7, -60, 5, 6);
      c.fill();
      eyes(c, 0, -60, { mood: 'glow', rx: 1.6, ry: 2, gap: 7, glowCol: 'rgba(120,255,170,1)' });
      for (let x = -6; x <= 6; x += 4) line(c, [x, -48, x, -44], 1.2, OL);
      // coroa
      cel(c, (p) => S.poly(p, [-14, -74, -16, -90, -8, -82, 0, -94, 8, -82, 16, -90, 14, -74]), '#ffd23f', { hi: true, lw: 2 });
      // cajado
      weapon(c, 'staff', 28, -16);
      glow(c, 30, -82, 22, 'rgba(120,255,170,0.8)');
      cel(c, (p) => S.poly(p, [30, -94, 36, -82, 30, -72, 24, -82]), '#7affb8', { lw: 2 });
      hand(c, 28, -26, '#f2ead5');
      hand(c, -22, -26, '#f2ead5');
    },
    orc(c) {
      humanoid(c, {
        skin: '#6f9a4f', body: '#6b4429', iris: '#ff3b3b', hy: -58, hr: 21, ears: 'round',
        torso: (c) => {
          line(c, [-14, -40, 14, -16], 4, '#3a2a1a');
          for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 10, -42, s * 22, -44, s * 18, -34]), '#cfd8e6', { lw: 1.8 });
        },
        face2: (c, hy) => {
          line(c, [-6, hy + 12, 6, hy + 12], 2);
          for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 4, hy + 13, s * 7, hy + 4, s * 10, hy + 13]), '#fffbe8', { lw: 1.5 });
        },
        head: (c, hy) => {
          cel(c, (p) => S.ellipse(p, 0, hy - 22, 7, 9), '#1f1f28', { lw: 2 });
          cel(c, (p) => S.rrect(p, -4, hy - 16, 8, 5, 2), '#c23b3b', { lw: 1.5 });
        },
        front: (c) => {
          weapon(c, 'axe', 22, -18);
          hand(c, 22, -22, '#6f9a4f');
          hand(c, -20, -22, '#6f9a4f');
        },
      });
    },
    orcshaman(c) {
      humanoid(c, {
        skin: '#6f9a4f', robe: '#5a3a5a', iris: '#7affb8', hy: -58, hr: 21, ears: 'round', mood: 'glow', glowCol: 'rgba(120,255,170,0.95)', erx: 2.4, ery: 3,
        torso: (c) => {
          for (let k = -2; k <= 2; k++) cel(c, (p) => S.ellipse(p, k * 6, -38 + Math.abs(k) * -1, 2.5, 3.5), '#f2ead5', { lw: 1.4 });
        },
        face2: (c, hy) => {
          line(c, [-12, hy - 6, -4, hy - 2], 2.4, '#ffd23f');
          line(c, [12, hy - 6, 4, hy - 2], 2.4, '#ffd23f');
          for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 4, hy + 13, s * 7, hy + 5, s * 10, hy + 13]), '#fffbe8', { lw: 1.5 });
        },
        head: (c, hy) => {
          for (let k = -2; k <= 2; k++) cel(c, (p) => S.ellipse(p, k * 8, hy - 26 - (2 - Math.abs(k)) * 4, 3.5, 10, k * 0.25), ['#ff5d5d', '#ffd23f', '#5dd2ff'][(k + 3) % 3], { lw: 1.6 });
        },
        front: (c) => {
          weapon(c, 'staff', 24, -16);
          cel(c, (p) => S.circle(p, 26, -80, 7), '#f2ead5', { lw: 2 });
          glow(c, 26, -80, 20, 'rgba(120,255,170,0.6)');
          hand(c, 24, -24, '#6f9a4f');
        },
      });
    },
    griffon(c, frame) {
      shadowEllipse(c, 26, 7);
      c.translate(0, -18);
      wings(c, frame, '#c9a77a', 50, -40, 'feather');
      cel(c, (p) => S.ellipse(p, 0, -22, 22, 18), '#d9b67f', { hi: true });
      for (const x of [-12, 4]) cel(c, (p) => S.rrect(p, x, -12, 9, 14, 4), '#e8b04a');
      cel(c, (p) => S.circle(p, 0, -52, 20), '#fbf6ea', { dx: 3 });
      for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 8, -68, s * 22, -80, s * 18, -62]), '#fbf6ea', { lw: 2 });
      cel(c, (p) => S.poly(p, [-8, -46, 8, -46, 0, -30]), '#ffc23a', { lw: 2 });
      eyes(c, 0, -54, { iris: '#ff8a3d', mood: 'angry', gap: 9, rx: 3.8, ry: 4.6 });
    },
    ogre(c) {
      humanoid(c, {
        skin: '#c9a77a', body: '#c9a77a', iris: '#ff3b3b', hy: -66, hr: 17, ears: 'round', gap: 6,
        torso: (c) => {
          cel(c, (p) => S.ellipse(p, 0, -24, 22, 18), '#d8b88a', { hi: true });
          cel(c, (p) => S.rrect(p, -22, -16, 44, 10, 4), '#6b4429');
        },
        face2: (c, hy) => {
          line(c, [-6, hy + 10, 6, hy + 10], 2);
          cel(c, (p) => S.poly(p, [2, hy + 10, 5, hy + 4, 8, hy + 10]), '#fffbe8', { lw: 1.5 });
        },
        head: (c, hy) => cel(c, (p) => S.ellipse(p, 0, hy - 14, 8, 4), '#3a2a1a', { lw: 2 }),
        front: (c) => {
          weapon(c, 'club', 26, -16);
          hand(c, 26, -18, '#c9a77a');
          hand(c, -26, -18, '#c9a77a');
        },
      });
    },
    hillgiant(c) {
      humanoid(c, {
        skin: '#d9a77a', body: '#7a5a3a', iris: '#4ab3ff', hy: -64, hr: 21, ears: 'round', mood: 'angry',
        torso: (c) => {
          cel(c, (p) => S.ellipse(p, 0, -24, 20, 16), '#e6b88a', { hi: true });
          cel(c, (p) => S.poly(p, [-18, -20, 18, -20, 20, -6, 10, -10, 0, -4, -10, -10, -20, -6]), '#8a6a45');
        },
        face2: (c, hy) => {
          cel(c, (p) => {
            p.moveTo(-16, hy + 4);
            p.quadraticCurveTo(-18, hy + 30, 0, hy + 32);
            p.quadraticCurveTo(18, hy + 30, 16, hy + 4);
            p.quadraticCurveTo(0, hy + 14, -16, hy + 4);
          }, '#7a4a2a');
        },
        head: (c, hy) => cel(c, (p) => S.poly(p, [-22, hy, -20, hy - 18, -8, hy - 24, 8, hy - 24, 20, hy - 18, 22, hy, 10, hy - 12, -10, hy - 12]), '#7a4a2a', { lw: 2 }),
        front: (c) => {
          cel(c, (p) => S.circle(p, 26, -40, 14), '#9a9aa8', { hi: true });
          hand(c, 22, -30, '#d9a77a');
          hand(c, -22, -20, '#d9a77a');
        },
      });
    },
    cultist(c) {
      humanoid(c, {
        skin: '#f0c8a8', robe: '#a3203a', iris: '#ffcc33', hy: -58, hr: 20, mood: 'glow', glowCol: 'rgba(255,170,60,0.95)', erx: 2, ery: 2.6, face: '#2a1a2a',
        behindHead: (c, hy, hr) =>
          cel(c, (p) => {
            p.arc(0, hy - 1, hr + 6, Math.PI * 0.85, Math.PI * 0.15);
            p.lineTo(hr + 2, hy + 22);
            p.lineTo(-hr - 2, hy + 22);
            p.closePath();
          }, '#8a1830', { dx: 3 }),
        head: (c, hy, hr) =>
          cel(c, (p) => {
            p.arc(0, hy - 2, hr + 5, Math.PI * 1.05, Math.PI * 1.95);
            p.quadraticCurveTo(hr - 2, hy - 10, 0, hy - 14);
            p.quadraticCurveTo(-hr + 2, hy - 10, -hr - 4, hy - 6);
          }, '#a3203a'),
        torso: (c) => star(c, 0, -26, 6, '#ffd23f'),
        front: (c) => {
          weapon(c, 'dagger', 20, -20, '#ffd23f');
          hand(c, 20, -20, '#f0c8a8');
        },
      });
    },
    troll(c) {
      humanoid(c, {
        skin: '#5b8f7a', body: '#5b8f7a', iris: '#ffe14d', hy: -70, hr: 18, ears: 'goblin', gap: 7,
        torso: (c) => cel(c, (p) => S.poly(p, [-15, -18, 15, -18, 14, -6, -14, -6]), '#6b4429'),
        face2: (c, hy) => {
          cel(c, (p) => S.poly(p, [-3, hy, 3, hy, 4, hy + 16, -4, hy + 12]), '#4f7f6a', { lw: 1.8 });
          fangMouth(c, 0, hy + 14, 6);
        },
        head: (c, hy) => cel(c, (p) => S.poly(p, [-18, hy - 4, -22, hy - 20, -10, hy - 16, -4, hy - 28, 4, hy - 16, 14, hy - 26, 18, hy - 6, 6, hy - 12, -6, hy - 10]), '#3f7a4a', { lw: 2 }),
        front: (c) => {
          for (const s of [-1, 1]) {
            line(c, [s * 15, -38, s * 26, -14, s * 26, -2], 9, OL);
            line(c, [s * 15, -38, s * 26, -14, s * 26, -2], 6, '#5b8f7a');
            for (let k = -1; k <= 1; k++) line(c, [s * 26 + k * 3, 0, s * 26 + k * 4, 6], 1.8, '#f2ead5');
          }
        },
      });
    },
    wyrmling(c, frame) {
      shadowEllipse(c, 22, 6);
      c.translate(0, -22);
      wings(c, frame, '#d23a2a', 46, -34);
      line(c, [8, -10, 30, -4, 36, -16], 8, OL);
      line(c, [8, -10, 30, -4, 36, -16], 5, '#e2483f');
      cel(c, (p) => S.ellipse(p, 0, -20, 18, 16), '#e2483f', { hi: true });
      cel(c, (p) => S.ellipse(p, 0, -16, 10, 11), '#ffd27a', { lw: 2 });
      for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 8, -62, s * 20, -78, s * 18, -58]), '#fff1c9', { lw: 2 });
      cel(c, (p) => S.circle(p, 0, -50, 19), '#e2483f', { dx: 3 });
      cel(c, (p) => S.ellipse(p, 0, -40, 12, 8), '#ef6a50', { lw: 2 });
      c.fillStyle = OL;
      c.beginPath();
      S.circle(c, -4, -42, 1.4);
      S.circle(c, 4, -42, 1.4);
      c.fill();
      eyes(c, 0, -54, { iris: '#ffd23f', mood: 'angry', gap: 8.5, rx: 3.8, ry: 5 });
    },
    reddragon(c, frame) {
      shadowEllipse(c, 40, 10);
      wings(c, frame, '#a3202a', 70, -60);
      line(c, [10, -14, 44, -8, 56, -26], 12, OL);
      line(c, [10, -14, 44, -8, 56, -26], 8, '#c8302a');
      for (const x of [-22, 10]) cel(c, (p) => S.rrect(p, x, -18, 13, 18, 5), '#a3202a');
      cel(c, (p) => S.ellipse(p, 0, -34, 30, 26), '#c8302a', { hi: true });
      cel(c, (p) => S.ellipse(p, 0, -28, 17, 20), '#ffcf6a', { lw: 2 });
      for (let y = -42; y <= -14; y += 7) line(c, [-13, y, 13, y], 1.4, shade('#ffcf6a', -0.4));
      // cabeça
      for (const s of [-1, 1]) {
        cel(c, (p) => {
          p.moveTo(s * 10, -84);
          p.quadraticCurveTo(s * 28, -100, s * 34, -116);
          p.quadraticCurveTo(s * 20, -102, s * 18, -80);
          p.closePath();
        }, '#fff1c9', { lw: 2 });
      }
      cel(c, (p) => S.circle(p, 0, -78, 24), '#c8302a', { dx: 3 });
      for (const s of [-1, 1]) cel(c, (p) => S.poly(p, [s * 20, -86, s * 34, -84, s * 22, -74]), '#a3202a', { lw: 2 });
      cel(c, (p) => S.ellipse(p, 0, -64, 15, 10), '#d8402f', { lw: 2 });
      glow(c, 0, -58, 18, 'rgba(255,180,60,0.85)');
      c.fillStyle = '#ffdf6a';
      c.beginPath();
      S.ellipse(c, 0, -60, 8, 4);
      c.fill();
      fangMouth(c, 0, -62, 9);
      c.fillStyle = OL;
      c.beginPath();
      S.circle(c, -5, -68, 1.8);
      S.circle(c, 5, -68, 1.8);
      c.fill();
      eyes(c, 0, -82, { iris: '#ffd23f', mood: 'angry', gap: 10, rx: 4.4, ry: 5.2 });
    },
  };

  // escala de desenho por monstro (bosses maiores)
  MD.MONSTER_SCALE = { hobgoblin: 1.45, greenhag: 1.45, lich: 1.55, hillgiant: 1.75, reddragon: 1.7, ogre: 1.25, troll: 1.2, griffon: 1.05, wolf: 0.9, kobold: 0.85, goblin: 0.9, bat: 0.85 };
  MD.FLYERS = { harpy: 1, bat: 1, griffon: 1, wyrmling: 1, reddragon: 1 };

  // ============================================================
  // CACHE DE SPRITES
  // ============================================================
  const cache = {};
  function makeSprite(key, w, h, ox, oy, drawFn) {
    if (cache[key]) return cache[key];
    const cv = createCanvas(w * RES, h * RES);
    const c = cv.getContext('2d');
    c.scale(RES, RES);
    c.translate(ox, oy);
    drawFn(c);
    const spr = { cv, w, h, ox, oy };
    cache[key] = spr;
    return spr;
  }
  function createCanvas(w, h) {
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      return cv;
    }
    return null;
  }

  MD.heroSprite = function (cls, tier, race, isHero) {
    const key = 'h_' + cls + '_' + tier + '_' + (race || '') + (isHero ? '_H' : '');
    return makeSprite(key, 110, 140, 55, 126, (c) => drawHero(c, { cls, tier, race, hero: isHero }));
  };
  MD.monsterSprite = function (type, frame) {
    const key = 'm_' + type + '_' + (frame || 0);
    const big = type === 'reddragon' ? 1.7 : 1;
    return makeSprite(key, 150 * big, 160 * big, 75 * big, 140 * big, (c) => MONSTER_ART[type](c, frame || 0));
  };
  MD.commanderSprite = function (cmd) {
    const C = MD.CMD_CLASSES[cmd.cls];
    const key = 'c_' + cmd.cls + '_' + cmd.race;
    return makeSprite(key, 130, 175, 72, 158, (c) => drawHero(c, { cls: C.sprite, tier: 6, race: cmd.race, hero: true, commander: true, look: C.look, headgear: C.headgear, weapon: C.weapon }));
  };

  // versão branca para "flash" de dano
  MD.flashSprite = function (spr) {
    if (spr.flash) return spr.flash;
    const cv = createCanvas(spr.cv.width, spr.cv.height);
    const c = cv.getContext('2d');
    c.drawImage(spr.cv, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fillRect(0, 0, cv.width, cv.height);
    spr.flash = { cv, w: spr.w, h: spr.h, ox: spr.ox, oy: spr.oy };
    return spr.flash;
  };
  MD.drawSprite = function (ctx, spr, x, y, scale, alpha) {
    scale = scale || 1;
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(spr.cv, x - spr.ox * scale, y - spr.oy * scale, spr.w * scale, spr.h * scale);
    if (alpha != null) ctx.globalAlpha = 1;
  };

  // Retrato como dataURL (para telas DOM)
  MD.portrait = function (kind, a, b, c2, size) {
    size = size || 96;
    const spr = kind === 'cmd' ? MD.commanderSprite({ cls: a, race: b }) : kind === 'hero' ? MD.heroSprite(a, b, c2, true) : kind === 'unit' ? MD.heroSprite(a, b, c2, false) : MD.monsterSprite(a, 0);
    const cv = createCanvas(size * 2, size * 2);
    const c = cv.getContext('2d');
    const sc = (size * 2) / Math.max(spr.w, spr.h);
    const w = spr.w * sc, h = spr.h * sc;
    c.drawImage(spr.cv, (size * 2 - w) / 2, size * 2 - h, w, h);
    return cv.toDataURL();
  };

  MD.art = { cel, S, line, glow, star, eyes, shade, OL };
})();
