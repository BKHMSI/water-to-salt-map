/* Drawing library: every tree, rock and building on the map, drawn in the manner
   of Persian/Ottoman miniature maps. Each symbol draws itself in a box whose origin
   is the bottom centre; sizes are in symbol units (roughly 100 = one large hill). */
(function () {
  'use strict';
  const INK = '#33262b';
  const LAPIS = '#21406b', TURQ = '#3c8f98', GOLD = '#c8973a', BRICK = '#c98d62', SALT = '#f7f2e6';

  function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const mix = (a, b, t) => {
    const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const x = p(a), y = p(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  /* smooth curve through points (Catmull-Rom) */
  function curve(c, pts, closed) {
    const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    if (closed) c.closePath();
  }
  function shape(c, fill, stroke, lw, path) {
    c.beginPath(); path(c);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  const rect = (c, x, y, w, h, f, s = INK, lw = 0.9) => shape(c, f, s, lw, k => k.rect(x, y, w, h));
  function arch(c, x, y, w, h, f, s = INK, lw = 0.8) { /* pointed arch, base centre at x,y */
    shape(c, f, s, lw, k => {
      k.moveTo(x - w / 2, y); k.lineTo(x - w / 2, y - h * 0.55);
      k.quadraticCurveTo(x - w / 2, y - h * 0.85, x, y - h);
      k.quadraticCurveTo(x + w / 2, y - h * 0.85, x + w / 2, y - h * 0.55);
      k.lineTo(x + w / 2, y); k.closePath();
    });
  }
  function dome(c, x, y, w, h, f, finial = true) {
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, mix(f, '#ffffff', 0.38)); g.addColorStop(0.45, f); g.addColorStop(1, mix(f, '#101828', 0.35));
    shape(c, g, INK, 0.9, k => {
      k.moveTo(x - w * 0.44, y);
      k.bezierCurveTo(x - w * 0.62, y - h * 0.45, x - w * 0.3, y - h * 0.82, x, y - h);
      k.bezierCurveTo(x + w * 0.3, y - h * 0.82, x + w * 0.62, y - h * 0.45, x + w * 0.44, y); k.closePath();
    });
    c.strokeStyle = mix(f, '#ffffff', 0.45); c.lineWidth = 0.5;
    for (const t of [-0.26, 0, 0.24]) {
      c.beginPath(); c.moveTo(x + w * t, y - 0.6); c.quadraticCurveTo(x + w * t * 1.35, y - h * 0.5, x + w * t * 0.18, y - h * 0.9); c.stroke();
    }
    if (finial) {
      shape(c, null, GOLD, 1.1, k => { k.moveTo(x, y - h); k.lineTo(x, y - h - w * 0.22); });
      shape(c, GOLD, INK, 0.35, k => k.arc(x, y - h - w * 0.1, w * 0.045 + 0.5, 0, 7));
    }
  }
  function merlons(c, x, y, w, step, f) { /* stepped crenellation */
    const n = Math.max(2, Math.round(w / step)), s = w / n;
    shape(c, f, INK, 0.7, k => {
      k.moveTo(x, y);
      for (let i = 0; i < n; i++) {
        const a = x + i * s;
        k.lineTo(a + s * 0.12, y); k.lineTo(a + s * 0.12, y - s * 0.4); k.lineTo(a + s * 0.32, y - s * 0.4); k.lineTo(a + s * 0.32, y - s * 0.75);
        k.lineTo(a + s * 0.68, y - s * 0.75); k.lineTo(a + s * 0.68, y - s * 0.4); k.lineTo(a + s * 0.88, y - s * 0.4); k.lineTo(a + s * 0.88, y);
      }
      k.closePath();
    });
  }
  function bricks(c, x, y, w, h, r, col) {
    c.strokeStyle = col; c.lineWidth = 0.35; c.beginPath();
    for (let j = 2.5; j < h; j += 3.2) for (let i = 0; i < w / 9; i++) if (r() < 0.45) {
      const a = x + r() * (w - 5) + 1; c.moveTo(a, y - j); c.lineTo(a + 3 + r() * 2, y - j);
    }
    c.stroke();
  }
  function tileband(c, x, y, w, h, a = LAPIS, b = TURQ) {
    rect(c, x, y, w, h, a, INK, 0.5);
    c.fillStyle = b; const n = Math.max(2, Math.floor(w / (h * 1.3)));
    for (let i = 0; i < n; i++) {
      const cx = x + (i + 0.5) * w / n; c.beginPath();
      c.moveTo(cx, y + h * 0.15); c.lineTo(cx + h * 0.34, y + h / 2); c.lineTo(cx, y + h * 0.85); c.lineTo(cx - h * 0.34, y + h / 2); c.fill();
    }
  }

  /* ---------- rock & relief ---------- */
  const ROCK = {
    mauve: ['#d9bfd0', '#9a7796'], teal: ['#c3d9cf', '#5d918e'], rose: ['#efcdb9', '#bd7f72'],
    ochre: ['#efd9a6', '#b98b4e'], slate: ['#c9cfda', '#66748f'], salt: ['#fbf8f0', '#b9bfc6'], ash: ['#b9aeac', '#5e5357'],
  };
  function lobe(c, r, x, y, w, h, pal, lean) {
    const [lt, dk] = ROCK[pal], j = () => (r() - 0.5) * w * 0.12;
    const pts = [[x - w * 0.52, y + 3], [x - w * 0.47 + j(), y - h * 0.38], [x - w * 0.3 + lean * 0.5 + j(), y - h * 0.78],
      [x - w * 0.05 + lean + j(), y - h], [x + w * 0.24 + lean * 0.8 + j(), y - h * 0.84], [x + w * 0.42 + j(), y - h * 0.42], [x + w * 0.52, y + 3]];
    const g = c.createLinearGradient(x - w * 0.3, y - h, x + w * 0.35, y);
    g.addColorStop(0, lt); g.addColorStop(0.45, mix(lt, dk, 0.42)); g.addColorStop(1, dk);
    shape(c, g, INK, 0.95, k => { curve(k, pts); k.closePath(); });
    c.save(); c.beginPath(); curve(c, pts); c.closePath(); c.clip();
    c.lineWidth = 0.7; c.strokeStyle = mix(dk, INK, 0.45);
    for (let i = 1; i <= 3; i++) {
      const t = i / 4; c.globalAlpha = 0.6 - i * 0.12; c.beginPath();
      curve(c, pts.slice(3).map((p, q) => [p[0] - w * 0.13 * i + j() * 0.5, p[1] + h * 0.07 * i + q * 0.5])); c.stroke();
      c.strokeStyle = t > 0.4 ? '#ffffff' : mix(dk, INK, 0.45);
    }
    c.restore();
  }
  function rock(pal, big) {
    return function (c, r) {
      const rows = big ? 4 : 3, H = big ? 96 : 40, W = big ? 116 : 86;
      for (let q = 0; q < rows; q++) {
        const n = (big ? 3 : 2) + q, base = -H * 0.17 * (rows - 1 - q);
        const o = []; for (let i = 0; i < n; i++) o.push(i); o.sort(() => r() - 0.5);
        for (const i of o) {
          const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, x = t * W * (0.2 + q * 0.075) + (r() - 0.5) * 8;
          const f = 1 - Math.abs(t) * 0.42, w = W * (0.36 - q * 0.028) * (0.85 + r() * 0.3);
          const h = H * (0.84 - q * (big ? 0.19 : 0.17)) * f * (0.85 + r() * 0.3);
          lobe(c, r, x, base, w, h, pal, (r() - 0.5) * w * 0.35);
        }
      }
      for (let i = 0; i < (big ? 5 : 3); i++) tuft(c, r, (r() - 0.5) * W * 0.8, -r() * H * 0.12, 3.5);
    };
  }
  function tuft(c, r, x, y, s) {
    c.strokeStyle = '#4c7048'; c.lineWidth = s * 0.17; c.beginPath();
    for (let i = -2; i <= 2; i++) { c.moveTo(x, y); c.quadraticCurveTo(x + i * s * 0.18, y - s * 0.6, x + i * s * 0.36, y - s * (1 - Math.abs(i) * 0.16)); }
    c.stroke();
  }
  function dune(c, r) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 22 + r() * 6, y = -8 + i * 4, w = 44 + r() * 14, h = 8 + r() * 6;
      shape(c, '#ecd5a8', '#a8794f', 0.8, k => { k.moveTo(x - w / 2, y); k.quadraticCurveTo(x - w * 0.1, y - h * 1.6, x + w * 0.08, y - h); k.quadraticCurveTo(x + w * 0.2, y - h * 0.2, x + w / 2, y); });
      c.strokeStyle = '#c99e6c'; c.lineWidth = 0.6;
      for (let j = 1; j < 4; j++) { c.beginPath(); c.moveTo(x + w * 0.06 - j * 5, y - h * 0.95 + j * 1.5); c.quadraticCurveTo(x - j * 2, y - h * 0.3, x + w * 0.16 - j * 5, y); c.stroke(); }
    }
  }

  /* ---------- plants ---------- */
  function cypress(c, r) {
    rect(c, -1.4, -7, 2.8, 7, '#7a5136', INK, 0.5);
    const h = 44 + r() * 12, w = 12 + r() * 3, g = c.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, '#5d9170'); g.addColorStop(0.5, '#2f6350'); g.addColorStop(1, '#1d4340');
    shape(c, g, INK, 0.8, k => { k.moveTo(0, -4); k.bezierCurveTo(-w * 0.85, -6, -w * 0.6, -h * 0.62, (r() - 0.5) * 3, -h); k.bezierCurveTo(w * 0.6, -h * 0.62, w * 0.85, -6, 0, -4); });
    c.strokeStyle = '#86b38b'; c.lineWidth = 0.55; c.beginPath();
    for (let i = 0; i < 9; i++) { const y = -9 - i * h * 0.085, q = w * 0.26 * (1 - i / 11); c.moveTo(-q, y); c.quadraticCurveTo(-q * 0.4, y - 3, 0, y - 5.5); }
    c.stroke();
  }
  function round(cols, dots) {
    return function (c, r) {
      c.strokeStyle = '#6e4a34'; c.lineCap = 'round'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(1.5, -8, 0, -18); c.stroke();
      c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, -10); c.lineTo(-7, -20); c.moveTo(0, -12); c.lineTo(7, -21); c.stroke(); c.lineCap = 'butt';
      const n = 7; const b = [];
      for (let i = 0; i < n; i++) { const a = i / n * 6.283; b.push([Math.cos(a) * 10, -25 + Math.sin(a) * 7.5, 6.4 + r() * 2]); }
      b.push([0, -27, 9]); b.sort((p, q) => p[1] - q[1]);
      for (const [x, y, q] of b) {
        const g = c.createRadialGradient(x - q * 0.4, y - q * 0.4, 0, x, y, q); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
        shape(c, g, INK, 0.65, k => k.arc(x, y, q, 0, 7));
      }
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()), x = Math.cos(a) * d * 15, y = -26 + Math.sin(a) * d * 12;
        shape(c, i % 3 ? cols[2] : (dots || cols[0]), null, 0, k => k.ellipse(x, y, 1.5, 0.8, a, 0, 7));
      }
    };
  }
  function palm(c, r) {
    const h = 34 + r() * 10, l = (r() - 0.5) * 9;
    c.strokeStyle = INK; c.lineWidth = 3.6; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.2, -h * 0.5, l, -h); c.stroke();
    c.strokeStyle = '#a5754c'; c.lineWidth = 2.3; c.stroke();
    c.strokeStyle = '#6e4a34'; c.lineWidth = 0.6;
    for (let i = 1; i < 10; i++) { const t = i / 10, x = l * t * t, y = -h * t; c.beginPath(); c.moveTo(x - 1.5, y); c.lineTo(x, y + 1.2); c.lineTo(x + 1.5, y); c.stroke(); }
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (i + 0.2) / 8.4 + 0.12, d = 14 + r() * 4, x = l + Math.cos(a) * d, y = -h + Math.sin(a) * d * 0.72 + 5;
      shape(c, i % 2 ? '#4f8560' : '#336a54', INK, 0.5, k => { k.moveTo(l, -h); k.quadraticCurveTo(l + Math.cos(a) * d * 0.55, -h + Math.sin(a) * d * 1.05 - 2, x, y); k.quadraticCurveTo(l + Math.cos(a) * d * 0.45, -h + Math.sin(a) * d * 0.5, l, -h); });
    }
    for (const q of [-2, 0.6, 2.8]) shape(c, '#b7562f', INK, 0.3, k => k.arc(l + q, -h + 3, 1.5, 0, 7));
  }
  function reeds(c, r) {
    for (let i = 0; i < 15; i++) {
      const x = (r() - 0.5) * 30, h = 13 + r() * 15, l = (r() - 0.4) * 7;
      c.strokeStyle = ['#567a4a', '#7c9654', '#3f6a55'][i % 3]; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x, -h * 0.6, x + l, -h); c.stroke();
      if (i % 3 === 0) shape(c, '#8a5a35', INK, 0.3, k => k.ellipse(x + l, -h - 1.5, 1, 3, l * 0.05, 0, 7));
    }
  }
  function deadtree(c, r) {
    c.strokeStyle = '#4f4243'; c.lineCap = 'round';
    (function b(x, y, a, l, w) {
      if (w < 0.4) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l;
      c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + X) / 2 + (r() - 0.5) * 4, (y + Y) / 2, X, Y); c.stroke();
      b(X, Y, a - 0.35 - r() * 0.4, l * 0.72, w * 0.62); b(X, Y, a + 0.3 + r() * 0.4, l * 0.7, w * 0.6);
    })(0, 0, -Math.PI / 2 + (r() - 0.5) * 0.2, 13, 3.2);
    c.lineCap = 'butt';
  }
  function flowers(c, r) {
    const p = ['#c8574a', '#e3b04b', '#7d6aa8', '#ffffff', '#d98ba0'][Math.floor(r() * 5)];
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 4 + r() * 2, h = 6 + r() * 4;
      c.strokeStyle = '#5d8152'; c.lineWidth = 0.7; c.beginPath(); c.moveTo((i - 1) * 1.2, 0); c.quadraticCurveTo(x, -h * 0.4, x, -h); c.stroke();
      for (let q = 0; q < 5; q++) shape(c, p, null, 0, k => k.arc(x + Math.cos(q * 1.257) * 1.2, -h + Math.sin(q * 1.257) * 1.2, 0.95, 0, 7));
      shape(c, '#8a5a35', null, 0, k => k.arc(x, -h, 0.6, 0, 7));
    }
    tuft(c, r, 0, 0, 5);
  }
  const grass = (c, r) => { for (let i = 0; i < 3; i++) tuft(c, r, (i - 1) * 6 + r() * 3, -r() * 3, 4 + r() * 2.5); };

  /* ---------- buildings ---------- */
  const WALLS = ['#eedcb8', '#e6c79c', '#e9d3c0', '#dfc6a4', '#efe5d0'];
  function house(kind) {
    return function (c, r) {
      const w = 20 + r() * 8, h = 13 + r() * 8, f = WALLS[Math.floor(r() * WALLS.length)];
      const sw = w * 0.36;
      shape(c, mix(f, '#6b4a42', 0.34), INK, 0.8, k => { k.moveTo(w / 2, 0); k.lineTo(w / 2 + sw, -3.4); k.lineTo(w / 2 + sw, -h - 3.4); k.lineTo(w / 2, -h); k.closePath(); });
      rect(c, -w / 2, -h, w, h, f, INK, 0.9);
      shape(c, mix(f, '#ffffff', 0.4), INK, 0.8, k => { k.moveTo(-w / 2, -h); k.lineTo(-w / 2 + sw, -h - 3.4); k.lineTo(w / 2 + sw, -h - 3.4); k.lineTo(w / 2, -h); k.closePath(); });
      bricks(c, -w / 2, 0, w, h, r, mix(f, '#7b4a35', 0.45));
      if (kind === 'dome') dome(c, sw / 2, -h - 1.4, w * 0.72, w * 0.55, r() < 0.5 ? TURQ : LAPIS);
      else if (r() < 0.45) { const u = w * 0.42; rect(c, -w / 2 + sw * 0.4, -h - 9, u, 8, mix(f, '#ffffff', 0.16), INK, 0.7); arch(c, -w / 2 + sw * 0.4 + u / 2, -h - 1, 3, 5, '#5a3a33'); }
      arch(c, -w * 0.18, 0, 5.5, 9, r() < 0.5 ? '#7a4632' : LAPIS);
      for (const x of [0.12, 0.32]) arch(c, w * x, -h * 0.48, 2.9, 4.4, '#4a3436', INK, 0.5);
    };
  }
  function tent(c, r) {
    const a = r() < 0.5 ? '#b9493a' : '#2f5e86';
    shape(c, SALT, INK, 0.9, k => { k.moveTo(-14, 0); k.lineTo(-10, -9); k.quadraticCurveTo(-3, -14, 0, -23); k.quadraticCurveTo(3, -14, 10, -9); k.lineTo(14, 0); k.closePath(); });
    for (const x of [-7, 0, 7]) shape(c, a, null, 0, k => { k.moveTo(x - 1.8, 0); k.lineTo(x * 0.72 - 1.2, -9.5); k.lineTo(0, -22); k.lineTo(x * 0.72 + 1.2, -9.5); k.lineTo(x + 1.8, 0); });
    shape(c, null, INK, 0.7, k => { k.moveTo(-10, -9); k.quadraticCurveTo(0, -6, 10, -9); });
    shape(c, '#4a3436', INK, 0.5, k => { k.moveTo(-2.6, 0); k.lineTo(0, -8.5); k.lineTo(2.6, 0); });
    shape(c, null, INK, 0.7, k => { k.moveTo(0, -23); k.lineTo(0, -30); }); shape(c, a, INK, 0.5, k => { k.moveTo(0, -30); k.lineTo(7, -28); k.lineTo(0, -26); });
  }
  function tower(c, r, o = {}) {
    const w = o.w || 13, h = o.h || 40, f = o.f || BRICK;
    const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, mix(f, '#ffffff', 0.35)); g.addColorStop(1, mix(f, '#5a3338', 0.35));
    shape(c, g, INK, 0.9, k => { k.moveTo(-w * 0.56, 0); k.lineTo(-w * 0.46, -h); k.lineTo(w * 0.46, -h); k.lineTo(w * 0.56, 0); k.closePath(); });
    bricks(c, -w * 0.45, 0, w * 0.9, h, r, mix(f, '#5a3338', 0.5));
    tileband(c, -w * 0.5, -h * 0.72, w, 3.2);
    rect(c, -w * 0.58, -h - 3, w * 1.16, 3.4, mix(f, '#ffffff', 0.3)); merlons(c, -w * 0.58, -h - 3, w * 1.16, 4.6, mix(f, '#ffffff', 0.25));
    arch(c, 0, -h * 0.42, w * 0.24, h * 0.13, '#4a3436'); if (o.dome) dome(c, 0, -h - 4, w * 0.95, w * 0.85, o.dome);
  }

  window.Art = {
    rng, mix, curve, shape, rect, arch, dome, merlons, bricks, tileband, tower, tuft, lobe, INK, LAPIS, TURQ, GOLD, BRICK, SALT, ROCK, WALLS,
    /* name: [halfWidth, height, draw, variants] */
    symbols: {
      dune: [48, 34, dune, 4], cypress: [11, 60, cypress, 4], tree: [22, 46, round(['#a9c58a', '#5c8a5a', '#3f6e4c']), 6],
      oak: [22, 46, round(['#7fa67c', '#33604f', '#234a42']), 6], blossom: [22, 46, round(['#fbe6e4', '#dba1a8', '#f8f0ee'], '#c25f73'), 4],
      autumn: [22, 46, round(['#ecc27a', '#b9713f', '#8e4b33'], '#d8923f'), 4], palm: [26, 66, palm, 6], reeds: [22, 36, reeds, 6],
      deadtree: [30, 52, deadtree, 5], flowers: [10, 16, flowers, 8], grass: [16, 12, grass, 5],
      house: [28, 38, house(), 14], domed: [28, 48, house('dome'), 8], tent: [18, 34, tent, 4], tower: [12, 56, tower, 3],
    },
  };
  for (const p in ROCK) { Art.symbols['hill_' + p] = [64, 58, rock(p, false), 6]; Art.symbols['peak_' + p] = [92, 112, rock(p, true), 6]; }
})();
