/* Hand-composed landmarks. Same convention as art.js: origin at bottom centre, y up is negative. */
(function () {
  'use strict';
  const A = Art, { INK, LAPIS, TURQ, GOLD, BRICK, SALT, mix, shape, rect, arch, dome, merlons, bricks, tileband, tower, tuft, lobe, curve } = A, S = A.symbols;
  const at = (c, x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s, s); f(); c.restore(); };
  const sym = (c, r, n, x, y, s) => at(c, x, y, s, () => S[n][2](c, r));
  const line = (c, pts, col, w) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  function flag(c, x, y, h, col, w = 9) { line(c, [[x, y], [x, y - h]], INK, 0.9); shape(c, col, INK, 0.5, k => { k.moveTo(x, y - h); k.quadraticCurveTo(x + w * 0.5, y - h - 2, x + w, y - h + 1.5); k.lineTo(x + w * 0.7, y - h + 3.2); k.lineTo(x + w, y - h + 5.4); k.quadraticCurveTo(x + w * 0.5, y - h + 3, x, y - h + 5.5); }); }
  function block(c, r, x, w, h, f, o = {}) { /* a facade standing on y=o.y */
    const y = o.y || 0; rect(c, x - w / 2, y - h, w, h, f); at(c, x - w / 2, y, 1, () => bricks(c, 0, 0, w, h, r, mix(f, '#7b4a35', 0.4)));
    if (o.band) tileband(c, x - w / 2, y - h, w, Math.min(4, h * 0.18), o.band[0], o.band[1]);
    if (o.merlon) merlons(c, x - w / 2, y - h, w, o.merlon, mix(f, '#ffffff', 0.2));
    const n = o.win || 0; for (let i = 0; i < n; i++) arch(c, x - w / 2 + (i + 0.5) * w / n, y - h * 0.42, Math.min(3.4, w / n * 0.5), Math.min(6, h * 0.32), '#4a3436', INK, 0.5);
    if (o.door) arch(c, x, y, o.door, o.door * 1.6, o.doorc || LAPIS);
    if (o.dome) dome(c, x, y - h - (o.merlon ? 0 : 0.5), o.dome, o.dome * 0.85, o.domec || TURQ);
  }
  function iwan(c, r, x, y, w, h, f) { /* tall framed portal */
    rect(c, x - w / 2, y - h, w, h, f); tileband(c, x - w / 2, y - h, w, h * 0.12); rect(c, x - w / 2, y - h * 0.88, w * 0.13, h * 0.88, TURQ, INK, 0.4); rect(c, x + w * 0.37, y - h * 0.88, w * 0.13, h * 0.88, TURQ, INK, 0.4);
    arch(c, x, y, w * 0.62, h * 0.76, mix(f, '#ffffff', 0.45)); arch(c, x, y, w * 0.34, h * 0.46, '#4a3436'); merlons(c, x - w / 2, y - h, w, w / 6, mix(f, '#ffffff', 0.3));
  }
  function frontwall(c, r, w, h, f, n, y = 0) {
    rect(c, -w / 2, y - h, w, h, f); at(c, -w / 2, y, 1, () => bricks(c, 0, 0, w, h, r, mix(f, '#5a3338', 0.45))); merlons(c, -w / 2, y - h, w, h * 0.42, mix(f, '#ffffff', 0.2));
    for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; if (Math.abs(x) < w * 0.09) continue; at(c, x, y + 1.5, 1, () => tower(c, r, { w: h * 0.62, h: h * 1.35, f })); }
    iwan(c, r, 0, y + 1, h * 1.05, h * 1.7, f);
  }
  function city(o) {
    return (c, r) => {
      if (o.rock) for (let i = 0; i < 9; i++) lobe(c, r, (i - 4) * o.w * 0.12, 8, 26 + r() * 8, 20 + r() * 8 - Math.abs(i - 4) * 2, o.rock, 0);
      const base = o.rock ? -8 : 0, W = o.w;
      for (const [x, y, w, h, kind, col] of o.rows) {
        const yy = base - o.wall - y;
        if (kind === 'd') block(c, r, x, w, h, o.f2, { y: yy, dome: w * 0.95, domec: col, win: 2, band: [LAPIS, TURQ] });
        else if (kind === 't') { at(c, x, yy, 1, () => tower(c, r, { w, h, f: o.f2, dome: col })); }
        else if (kind === 'c') { at(c, x, yy, 1, () => { tower(c, r, { w, h, f: o.f2 }); shape(c, col, INK, 0.8, k => { k.moveTo(-w * 0.68, -h - 3); k.lineTo(0, -h - w * 1.9); k.lineTo(w * 0.68, -h - 3); k.closePath(); }); }); }
        else if (kind === 'h') block(c, r, x, w, h, A.WALLS[(Math.abs(x) | 0) % 5], { y: yy, win: 2, merlon: 0 });
        else if (kind === 'y') sym(c, r, 'cypress', x, yy, 0.42);
      }
      at(c, 0, base, 1, () => frontwall(c, r, W, o.wall, o.f, o.n || 6)); if (o.flag) { flag(c, -W * 0.33, base - o.wall * 1.5, 13, o.flag); flag(c, W * 0.33, base - o.wall * 1.5, 13, o.flag); }
    };
  }
  const add = (n, hw, h, f, v = 1) => { S[n] = [hw, h, f, v, hw > 0 && h > 90 ? 0 : 0]; };

  add('city_rayy', 104, 104, (c, r) => {
    for (let i = 0; i < 6; i++) lobe(c, r, 44 + i * 6, -16, 18, 22 + r() * 10 - Math.abs(i - 2.5) * 3, 'mauve', 0);
    at(c, 58, -34, 0.5, () => S.palace_core[2](c, r)); line(c, [[34, -24], [20, -20]], INK, 3.4); line(c, [[34, -24], [20, -20]], '#e6c79c', 2.2);
    city({ w: 172, wall: 15, f: '#e3c37f', f2: '#efdcb4', n: 8, flag: '#a63d33', rows: [[-70, 5, 13, 13, 'h'], [-54, 8, 14, 15, 'h'], [-36, 9, 13, 17, 'd', TURQ], [-20, 12, 7, 32, 't', LAPIS], [0, 9, 32, 21, 'd', TURQ], [20, 12, 7, 32, 't', LAPIS], [-62, 0, 13, 10, 'h'], [-44, 0, 14, 11, 'h'], [-28, 0, 12, 10, 'd', LAPIS], [30, 0, 13, 11, 'h'], [46, 0, 12, 9, 'd', TURQ], [62, 0, 14, 12, 'h'], [-78, 0, 5, 5, 'y'], [74, 0, 5, 5, 'y'], [14, 0, 5, 5, 'y'], [-12, 0, 5, 5, 'y']] })(c, r);
  });
  add('city_east', 100, 118, city({ w: 160, wall: 16, rock: 'rose', f: '#e8b98a', f2: '#f4e2c0', n: 6, flag: '#2f6350', rows: [[-34, 14, 9, 36, 't', GOLD], [34, 14, 9, 36, 't', GOLD], [0, 14, 42, 26, 'd', GOLD], [-60, 4, 16, 16, 'h'], [60, 4, 16, 16, 'h'], [-46, 0, 16, 13, 'd', TURQ], [46, 0, 16, 13, 'd', TURQ], [-22, 0, 16, 12, 'h'], [22, 0, 16, 12, 'h'], [-70, 0, 5, 5, 'y'], [70, 0, 5, 5, 'y']] }));
  add('city_west', 92, 112, city({ w: 150, wall: 18, rock: 'slate', f: '#a9b0c0', f2: '#c8ccd6', n: 6, flag: '#7d2f3a', rows: [[-20, 10, 13, 42, 'c', '#5b3148'], [20, 10, 13, 42, 'c', '#5b3148'], [0, 12, 16, 54, 'c', '#7d2f3a'], [-50, 2, 12, 26, 'c', '#4a5d80'], [50, 2, 12, 26, 'c', '#4a5d80'], [-36, 0, 14, 13, 'h'], [36, 0, 14, 13, 'h'], [-62, 0, 12, 10, 'h'], [62, 0, 12, 10, 'h']] }));
  add('city_exile', 84, 92, city({ w: 138, wall: 14, f: '#d9a98a', f2: '#eed3b8', n: 6, rows: [[-44, 4, 14, 14, 'h'], [44, 4, 14, 14, 'h'], [0, 8, 11, 40, 't', LAPIS], [-22, 4, 20, 16, 'd', LAPIS], [24, 4, 18, 14, 'd', '#8a6aa0'], [-56, 0, 12, 10, 'h'], [56, 0, 12, 10, 'h'], [-34, 0, 5, 5, 'y'], [38, 0, 5, 5, 'y']] }));
  add('town', 46, 46, city({ w: 72, wall: 9, f: '#dfc08f', f2: '#eedcb8', n: 4, rows: [[-20, 0, 12, 10, 'h'], [0, 3, 14, 11, 'd', TURQ], [20, 0, 12, 10, 'h'], [-9, 0, 8, 7, 'h'], [10, 0, 8, 7, 'h']] }));
  add('village', 40, 34, (c, r) => { for (const [x, y, s] of [[-20, -9, 0.6], [6, -12, 0.62], [24, -6, 0.6], [-10, 0, 0.72], [15, 1, 0.7]]) sym(c, r, x === 6 ? 'domed' : 'house', x, y, s); sym(c, r, 'tree', -30, 0, 0.5); sym(c, r, 'palm', 34, 1, 0.38); });

  add('palace_core', 74, 108, (c, r) => {
    const f = '#f3e3bd'; for (const x of [-52, 52]) at(c, x, 0, 1, () => tower(c, r, { w: 15, h: 56, f, dome: TURQ }));
    block(c, r, -30, 34, 30, f, { win: 5, band: [LAPIS, TURQ], merlon: 5 }); block(c, r, 30, 34, 30, f, { win: 5, band: [LAPIS, TURQ], merlon: 5 });
    for (const x of [-30, 30]) dome(c, x, -33, 24, 20, LAPIS); block(c, r, 0, 38, 46, '#f8ecd0', { band: [LAPIS, GOLD] }); dome(c, 0, -46, 38, 34, GOLD);
    iwan(c, r, 0, 0, 30, 42, '#f8ecd0'); for (const x of [-14, 14]) at(c, x * 1.55, 0, 1, () => tower(c, r, { w: 7, h: 46, f }));
  });
  add('palace', 84, 150, (c, r) => {
    const n = 11; for (const [q, h] of [[0, 46], [1, 34], [2, 20]]) for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1; lobe(c, r, t * (62 + q * 5), q * 3 - 4, 21 + r() * 5, h * (1 - t * t * 0.42) * (0.9 + r() * 0.2), 'mauve', (r() - 0.5) * 6); }
    at(c, 0, -38, 0.92, () => S.palace_core[2](c, r)); for (const x of [-70, 70]) sym(c, r, 'cypress', x, -22, 0.5);
  });
  add('temple', 92, 104, (c, r) => {
    const f = '#f6efdf'; sym(c, r, 'oak', -58, -14, 1.35); sym(c, r, 'oak', 58, -14, 1.35);
    for (const x of [-38, 38]) block(c, r, x, 26, 27, f, { win: 3, band: [TURQ, SALT], dome: 22, domec: TURQ }); block(c, r, 0, 52, 36, f, { band: [LAPIS, TURQ], win: 0 });
    dome(c, 0, -36, 48, 42, TURQ); for (const x of [-30, 30]) at(c, x, 0, 1, () => tower(c, r, { w: 9, h: 58, f, dome: GOLD }));
    for (let i = -2; i <= 2; i++) if (i) { rect(c, i * 9.5 - 1.6, -25, 3.2, 25, '#fff', INK, 0.6); rect(c, i * 9.5 - 2.6, -27, 5.2, 2.6, GOLD, INK, 0.5); }
    arch(c, 0, 0, 13, 25, LAPIS); for (let i = 0; i < 8; i++) { const t = i * 0.7854; shape(c, i % 2 ? '#a63d33' : GOLD, INK, 0.3, k => k.ellipse(Math.cos(t) * 2.3, -30.5 + Math.sin(t) * 2.3, 1.7, 0.9, t, 0, 7)); } shape(c, SALT, INK, 0.3, k => k.arc(0, -30.5, 1.1, 0, 7));
    rect(c, -80, -9, 62, 9, '#ecdcc0'); rect(c, 18, -9, 62, 9, '#ecdcc0'); merlons(c, -80, -9, 62, 4.5, '#f7edd8'); merlons(c, 18, -9, 62, 4.5, '#f7edd8');
  });
  add('jazia', 52, 66, (c, r) => { for (const [q, h] of [[0, 32], [1, 22], [2, 12]]) for (let i = 0; i < 8; i++) { const t = i / 7 * 2 - 1; lobe(c, r, t * 38, q * 2 - 2, 15, h * (1 - t * t * 0.5), 'ochre', 0); } block(c, r, 0, 44, 18, '#ecd0a0', { y: -20, win: 5, band: [LAPIS, GOLD], merlon: 4 }); block(c, r, 0, 20, 27, '#f3e0b8', { y: -20, door: 7, dome: 18, domec: LAPIS }); });
  add('elia', 50, 62, (c, r) => {
    sym(c, r, 'cypress', 24, -9, 0.86); sym(c, r, 'palm', -32, -8, 0.7); block(c, r, -10, 34, 17, '#eedcb8', { y: -7, win: 2 }); block(c, r, 9, 17, 12, '#e6c79c', { y: -7, win: 1 });
    rect(c, -38, -6, 30, 7, '#d8b88c'); rect(c, 5, -6, 33, 7, '#d8b88c'); shape(c, '#c98d62', INK, 0.7, k => { k.ellipse(18, -1.5, 3.4, 4, 0, 0, 7); }); shape(c, '#a8603c', INK, 0.7, k => { k.ellipse(26, -1, 2.6, 3.2, 0, 0, 7); }); arch(c, -14, -7, 6, 10, '#7a4632'); shape(c, '#cfe0e0', INK, 0.6, k => k.ellipse(-2, 1, 4.5, 1.7, 0, 0, 7));
  });
  add('damzan', 82, 92, (c, r) => {
    const f = '#dfe6d2'; block(c, r, 0, 118, 24, f, { win: 0, band: ['#2f6350', GOLD], merlon: 6 }); for (let i = -4; i <= 4; i++) { arch(c, i * 12.4, 0, 9, 17, '#476b63'); shape(c, '#8a5a9c', INK, 0.3, k => { for (const q of [-3, 0, 3]) k.arc(i * 12.4 + q, -16 + Math.abs(q), 1.8, 0, 7); }); }
    for (const [x, w, h] of [[-38, 26, 18], [38, 26, 18], [0, 34, 26]]) block(c, r, x, w, h, '#eef0e0', { y: -24, win: 3, dome: w * 0.86, domec: '#2f7a62', band: ['#2f6350', GOLD] }); for (const x of [-60, 60]) at(c, x, 0, 1, () => tower(c, r, { w: 11, h: 44, f, dome: '#2f7a62' }));
    c.strokeStyle = '#6e4a34'; c.lineWidth = 4; c.beginPath(); c.moveTo(72, 2); c.quadraticCurveTo(76, -20, 70, -34); c.stroke(); for (let i = 0; i < 22; i++) { const x = 54 + i * 1.6, y = -40 + Math.abs(i - 10) * 1; c.strokeStyle = i % 2 ? '#7fa67c' : '#4f8560'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(70, -40); c.quadraticCurveTo(x, y - 8, x, y + 14 + r() * 12); c.stroke(); }
  });
  add('school', 62, 56, (c, r) => { sym(c, r, 'rock_small', 34, -2, 1); block(c, r, -34, 20, 18, '#d9826b', { win: 2, door: 5 }); block(c, r, 0, 26, 20, '#8fb6a6', { win: 3, dome: 20, domec: LAPIS, y: -9 }); block(c, r, 30, 20, 17, '#e3b04b', { win: 2, y: -8 }); block(c, r, -14, 18, 13, '#a99ac4', { win: 2, door: 5 }); block(c, r, 14, 20, 12, '#eedcb8', { win: 2, door: 5 }); sym(c, r, 'palm', 46, 0, 0.6); sym(c, r, 'palm', -50, 0, 0.55); });
  S.rock_small = [30, 20, (c, r) => { for (let i = 0; i < 5; i++) lobe(c, r, (i - 2) * 9, 0, 13, 14 + r() * 8, 'slate', 0); }, 2];
  add('camp', 58, 48, (c, r) => { rect(c, -46, -20, 92, 6, '#8f7a72'); for (const x of [-22, 0, 22]) sym(c, r, 'tent', x, -7, 0.62); at(c, 0, 0, 1, () => { rect(c, -48, -12, 96, 12, '#a08a80'); bricks(c, -48, 0, 96, 12, r, '#5e4a48'); merlons(c, -48, -12, 96, 5, '#b5a197'); }); for (const x of [-48, 48]) at(c, x, 1, 1, () => tower(c, r, { w: 9, h: 24, f: '#a08a80' })); arch(c, 0, 0, 10, 15, '#33262b'); flag(c, -48, -26, 13, '#a63d33'); flag(c, 48, -26, 13, '#a63d33'); });
  add('fort', 40, 58, (c, r) => { for (let i = 0; i < 6; i++) lobe(c, r, (i - 2.5) * 12, 3, 17, 15 + r() * 6, 'ash', 0); at(c, 0, -9, 1, () => { rect(c, -22, -15, 44, 15, '#cbb9a4'); bricks(c, -22, 0, 44, 15, r, '#6e5a50'); merlons(c, -22, -15, 30, 5, '#d8c9b6'); for (const [x, h] of [[-22, 28], [22, 21]]) at(c, x, 0, 1, () => tower(c, r, { w: 11, h, f: '#cbb9a4' })); arch(c, 0, 0, 8, 11, '#33262b'); flag(c, -22, -31, 13, '#7d2f3a'); }); });
  add('hanging', 62, 104, (c, r) => {
    for (const [q, h] of [[0, 92], [1, 66], [2, 42], [3, 20]]) for (let i = 0; i < 6 + q; i++) { const t = i / (5 + q) * 2 - 1; lobe(c, r, t * (26 + q * 7), q * 2 - 2, 22, h * (1 - t * t * 0.45) * (0.9 + r() * 0.2), 'teal', 0); if (q && i % 2 === 0 && q < 3) { const x = t * (24 + q * 7) + 5, y = -h * (1 - t * t * 0.45) * 0.92; at(c, x, y, 0.42, () => S.house[2](c, r)); } }
    for (const [x, y, s] of [[-24, -34, 0.44], [-6, -46, 0.46], [14, -36, 0.44], [30, -26, 0.4], [-12, -24, 0.44], [8, -17, 0.44], [-34, -17, 0.38]]) sym(c, r, x === -6 ? 'domed' : 'house', x, y, s);
    c.setLineDash([2, 2]); c.strokeStyle = SALT; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-10, 0); c.bezierCurveTo(30, -8, -30, -18, 4, -30); c.stroke(); c.setLineDash([]);
  });
  add('cow', 78, 134, (c, r) => {
    S.peak_ochre[2](c, r); for (const [q, h] of [[0, 116], [1, 88], [2, 58], [3, 28]]) for (let i = 0; i < 5 + q; i++) { const t = i / (4 + q) * 2 - 1; lobe(c, r, t * (22 + q * 13), q * 3 - 3, 27, h * (1 - Math.abs(t) * 0.5) * (0.92 + r() * 0.16), 'ochre', 0); }
    at(c, 0, -84, 1, () => { shape(c, '#f6e2b4', INK, 1, k => k.ellipse(0, 0, 15, 11, 0, 0, 7)); shape(c, '#7a3f26', null, 0, k => { k.ellipse(1, 1, 7, 3.6, 0, 0, 7); k.moveTo(-6, -1); k.ellipse(-8, -2.2, 2.6, 2, -0.3, 0, 7); }); c.strokeStyle = '#7a3f26'; c.lineWidth = 1.3; c.beginPath(); for (const x of [-4, -1.6, 4.4, 6.6]) { c.moveTo(x, 3); c.lineTo(x, 7.4); } c.moveTo(7.6, 0); c.quadraticCurveTo(10.5, 2, 9.4, 5.4); c.moveTo(-9, -3.6); c.quadraticCurveTo(-13, -6, -10.6, -8.6); c.moveTo(-7.6, -3.8); c.quadraticCurveTo(-5.6, -7, -8, -8.6); c.stroke(); });
  });
  add('shrine', 24, 36, (c, r) => { block(c, r, 0, 22, 13, SALT, { door: 6, dome: 19, domec: '#f2efe6' }); shape(c, '#6fa7b5', INK, 0.6, k => k.ellipse(-15, 1, 6, 2, 0, 0, 7)); for (const x of [9, 13, 17]) flag(c, x, 0, 9 + x % 4, x === 13 ? '#a63d33' : TURQ, 4); });
  add('walnut', 48, 60, (c, r) => { sym(c, r, 'oak', -24, -6, 1.15); sym(c, r, 'oak', 25, -6, 1.2); sym(c, r, 'shrine', 0, 0, 0.95); });
  add('mill', 28, 42, (c, r) => { shape(c, '#cbb39a', INK, 0.9, k => { k.moveTo(-13, 0); k.lineTo(-10, -22); k.lineTo(-4, -26); k.lineTo(0, -21); k.lineTo(5, -28); k.lineTo(10, -20); k.lineTo(13, 0); k.closePath(); }); bricks(c, -11, 0, 22, 20, r, '#6e5a50'); arch(c, 0, 0, 7, 11, '#33262b'); shape(c, '#b9a58f', INK, 0.8, k => k.arc(18, -5, 5.5, 0, 7)); shape(c, '#6e5a50', null, 0, k => k.arc(18, -5, 1.4, 0, 7)); sym(c, r, 'deadtree', -20, 0, 0.55); });
  add('hut', 28, 30, (c, r) => { sym(c, r, 'oak', -16, -3, 0.62); rect(c, -9, -10, 19, 10, '#d8b88c'); shape(c, '#a87b45', INK, 0.9, k => { k.moveTo(-13, -9); k.quadraticCurveTo(0, -24, 14, -9); k.closePath(); }); for (let i = -4; i < 5; i++) line(c, [[i * 2.6, -10], [i * 0.9, -16]], '#6e4a34', 0.5); arch(c, 0, 0, 5, 7, '#4a3436'); });
  add('cave', 28, 32, (c, r) => { for (let i = 0; i < 5; i++) lobe(c, r, (i - 2) * 10, 0, 17, 26 - Math.abs(i - 2) * 5, 'slate', 0); shape(c, '#221a22', INK, 1, k => { k.moveTo(-7, 2); k.quadraticCurveTo(-8, -13, 0, -15); k.quadraticCurveTo(8, -13, 7, 2); k.closePath(); }); });
  add('devils', 66, 74, (c, r) => {
    for (const [q, h] of [[0, 34], [1, 20]]) for (let i = 0; i < 7; i++) lobe(c, r, (i - 3) * 15, q * 4 - 4, 22, h * (1 - Math.abs(i - 3) * 0.14), 'ash', 0);
    for (const [x, y, s] of [[-26, -6, 0.8], [0, -10, 1.5], [22, -4, 1], [40, 0, 0.7], [-44, 0, 0.6]]) at(c, x, y, s, () => { for (const [col, k0] of [['#a63d33', 1], ['#e0852f', 0.7], ['#f7d774', 0.4]]) shape(c, col, k0 === 1 ? INK : null, 0.7, k => { const w = 9 * k0, h = 26 * k0; k.moveTo(-w, 0); k.bezierCurveTo(-w * 1.5, -h * 0.5, -w * 0.1, -h * 0.5, -w * 0.5, -h); k.bezierCurveTo(w * 0.5, -h * 0.75, w * 0.1, -h * 0.55, w * 0.55, -h * 0.68); k.bezierCurveTo(w * 1.5, -h * 0.35, w * 1.1, -h * 0.1, w, 0); k.closePath(); }); });
    for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(70,58,62,.5)'; c.lineWidth = 1.6; c.beginPath(); const x = -30 + i * 12; c.moveTo(x, -34 - i % 3 * 4); c.bezierCurveTo(x + 8, -44, x - 8, -52, x + 6, -64); c.stroke(); }
  });
  add('battle', 60, 46, (c, r) => { sym(c, r, 'tent', -36, -8, 0.8); sym(c, r, 'tent', 34, -8, 0.8); sym(c, r, 'tent', -18, 0, 0.9); sym(c, r, 'tent', 16, 0, 0.9); for (const [x, col] of [[-48, '#2f6350'], [-4, '#2f6350'], [6, '#7d2f3a'], [48, '#7d2f3a']]) flag(c, x, 0, 34, col, 12); });
  function bigtree(c, r, o) {
    c.lineCap = 'round'; for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2; c.strokeStyle = INK; c.lineWidth = 4.4; c.beginPath(); c.moveTo(a * 3, -12); c.quadraticCurveTo(a * 10, -6, a * 26, 1 + Math.abs(a) * -2); c.stroke(); c.strokeStyle = o.bark; c.lineWidth = 3; c.stroke(); }
    shape(c, o.bark, INK, 1, k => { k.moveTo(-8, -4); k.quadraticCurveTo(-3, -22, -7, -40); k.lineTo(7, -40); k.quadraticCurveTo(3, -22, 8, -4); k.closePath(); });
    for (let i = 0; i < 24; i++) { const a = -Math.PI * (i + 0.5) / 24, d = 32 + r() * 9, x = Math.cos(a) * d, y = -42 + Math.sin(a) * d * 0.72; c.strokeStyle = o.bark; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -38); c.quadraticCurveTo(x * 0.5, y - 6, x, y); c.stroke(); shape(c, o.leaf[i % 3], INK, 0.5, k => k.ellipse(x, y, 7.5, 4.6, a, 0, 7)); shape(c, o.leaf[(i + 1) % 3], INK, 0.4, k => k.ellipse(x * 0.62, -42 + (y + 42) * 0.62, 7, 4.4, a + 0.5, 0, 7)); }
    c.lineCap = 'butt';
  }
  add('vanishing', 46, 84, (c, r) => bigtree(c, r, { bark: '#6b5a72', leaf: ['#4a6a7c', '#6f93a0', '#2f4a63'] })); add('sidr', 46, 84, (c, r) => bigtree(c, r, { bark: '#7a5136', leaf: ['#6f9a5c', '#9cba74', '#4f7f52'] })); add('fond', 46, 84, (c, r) => bigtree(c, r, { bark: '#5f4a3a', leaf: ['#3f6e4c', '#5c8a5a', '#234a42'] }));
  add('gate', 12, 26, (c, r) => { for (const x of [-8, 8]) at(c, x, 0, 1, () => tower(c, r, { w: 6, h: 17, f: '#e3c37f' })); iwan(c, r, 0, 0, 11, 17, '#e9d09a'); });
  add('stall', 13, 16, (c, r) => { const col = ['#a63d33', '#2f5f8a', '#c8973a', '#3f6b4f', '#8a5a9c'][Math.floor(r() * 5)]; for (const x of [-9, 9]) line(c, [[x, 0], [x, -10]], INK, 0.9); rect(c, -9, -5, 18, 4.6, '#c9a06c', INK, 0.6); for (let i = 0; i < 5; i++) shape(c, ['#c8574a', '#e3b04b', '#7fa67c'][i % 3], INK, 0.3, k => k.arc(-6.5 + i * 3.2, -5.6, 1.4, 0, 7)); for (let i = 0; i < 6; i++) shape(c, i % 2 ? SALT : col, INK, 0.4, k => { const x = -11 + i * 3.7; k.moveTo(x, -9.5); k.lineTo(x + 1.6, -14.5); k.lineTo(x + 4.4, -14.5); k.lineTo(x + 3.7, -9.5); k.quadraticCurveTo(x + 1.85, -7.4, x, -9.5); }); }, 10);
  add('prison', 34, 34, (c, r) => { rect(c, -26, -20, 52, 20, '#9a8a86'); bricks(c, -26, 0, 52, 20, r, '#5e4a48'); merlons(c, -26, -20, 52, 5.5, '#a99a95'); for (let i = 0; i < 5; i++) { rect(c, -20 + i * 9.2, -13, 3.2, 4, '#221a22', INK, 0.5); } arch(c, 0, 0, 8, 11, '#33262b'); for (let i = -1; i < 2; i++) line(c, [[i * 2, 0], [i * 2, -8]], '#9a8a86', 0.6); rect(c, 25, -15, 7, 15, '#86766f'); });
  add('police', 32, 40, (c, r) => { block(c, r, 0, 44, 17, '#c9b2a0', { win: 5, merlon: 4 }); at(c, 0, 0, 1, () => tower(c, r, { w: 11, h: 29, f: '#c9b2a0' })); arch(c, 0, 0, 6, 10, '#33262b'); flag(c, 0, -33, 8, '#33262b', 6); });
  add('theatre', 34, 30, (c, r) => { for (let i = 3; i >= 0; i--) shape(c, i % 2 ? '#e6c79c' : '#f3e3bd', INK, 0.8, k => { k.ellipse(0, -5 - i * 2.6, 11 + i * 5.2, 5 + i * 2.6, 0, Math.PI, 0); k.lineTo(11 + i * 5.2, 0); k.lineTo(-11 - i * 5.2, 0); k.closePath(); }); shape(c, '#a63d33', INK, 0.8, k => k.ellipse(0, -1, 10, 3.6, 0, 0, 7)); });
  add('masarra', 42, 50, (c, r) => { sym(c, r, 'blossom', -28, -8, 0.85); sym(c, r, 'blossom', 28, -8, 0.85); block(c, r, 0, 44, 20, '#e6cf94', { y: -5, win: 5, band: ['#a63d33', GOLD], dome: 20, domec: '#b0567a' }); rect(c, -32, -7, 64, 8, '#d8b88c'); arch(c, 0, 1, 7, 10, '#7a2f3a'); sym(c, r, 'tree', -34, 1, 0.55); sym(c, r, 'tree', 34, 1, 0.55); });
  add('salah', 42, 44, (c, r) => { sym(c, r, 'tree', -26, -7, 0.95); sym(c, r, 'oak', 28, -7, 0.95); block(c, r, 0, 38, 16, SALT, { win: 4, door: 0 }); block(c, r, 0, 15, 22, '#fbf8f0', { door: 7, doorc: GOLD }); for (let i = 0; i < 12; i++) shape(c, '#5c8a5a', null, 0, k => k.arc(-17 + r() * 9, -r() * 15, 1.5, 0, 7)); });
  add('well', 12, 18, (c) => { rect(c, -7, -5, 14, 5, '#cbb39a'); shape(c, '#2b5779', INK, 0.6, k => k.ellipse(0, -5, 7, 2.2, 0, 0, 7)); for (const x of [-6, 6]) line(c, [[x, -5], [x, -14]], INK, 1.1); shape(c, '#a87b45', INK, 0.7, k => { k.moveTo(-9, -13); k.lineTo(0, -17.5); k.lineTo(9, -13); k.closePath(); }); });
  add('tombs', 28, 14, (c, r) => { for (let i = 0; i < 9; i++) { const x = (i % 5 - 2) * 10 + (i > 4 ? 5 : 0), y = i > 4 ? 0 : -6; shape(c, '#ddd2c2', INK, 0.7, k => { k.moveTo(x - 2.6, y); k.lineTo(x - 2.6, y - 5); k.quadraticCurveTo(x, y - 9, x + 2.6, y - 5); k.lineTo(x + 2.6, y); k.closePath(); }); } });
  add('observatory', 14, 48, (c, r) => { at(c, 0, 0, 1, () => tower(c, r, { w: 13, h: 32, f: '#e9d3c0' })); line(c, [[-4, -37], [7, -46]], INK, 2.2); line(c, [[-4, -37], [7, -46]], GOLD, 1.2); });
  add('boat', 16, 26, (c) => { shape(c, SALT, INK, 0.7, k => { k.moveTo(1, -5); k.quadraticCurveTo(13, -13, 2, -24); k.closePath(); }); line(c, [[0, -4], [1.5, -25]], INK, 0.9); shape(c, '#a5673f', INK, 0.8, k => { k.moveTo(-13, -5); k.quadraticCurveTo(0, 5, 13, -5); k.quadraticCurveTo(0, -1.6, -13, -5); }); });
  add('ship', 44, 66, (c) => { shape(c, '#8f5a38', INK, 1, k => { k.moveTo(-34, -15); k.quadraticCurveTo(-24, 5, 4, 4); k.quadraticCurveTo(28, 4, 36, -20); k.quadraticCurveTo(12, -8, -34, -15); }); line(c, [[-28, -9], [30, -9]], GOLD, 1.4); for (const [x, h, w] of [[-12, 46, 22], [13, 54, 24]]) { line(c, [[x, -10], [x, -h - 6]], INK, 1.4); shape(c, SALT, INK, 0.9, k => { k.moveTo(x - w * 0.62, -h + 6); k.lineTo(x + w * 0.5, -h - 4); k.quadraticCurveTo(x + w * 0.78, -28, x + w * 0.42, -14); k.quadraticCurveTo(x - 4, -20, x - w * 0.62, -h + 6); }); line(c, [[x - w * 0.36, -h + 16], [x + w * 0.52, -h + 9]], '#a63d33', 2); } flag(c, 13, -58, 8, '#a63d33', 8); });
  add('fish', 26, 24, (c) => { shape(c, '#d99a3e', INK, 0.9, k => { k.moveTo(-20, -9); k.quadraticCurveTo(-4, -24, 12, -10); k.lineTo(22, -18); k.quadraticCurveTo(18, -9, 23, -2); k.lineTo(12, -8); k.quadraticCurveTo(-4, 4, -20, -9); }); c.strokeStyle = '#8a4b2c'; c.lineWidth = 0.7; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-6 + i * 5, -9.5, 4.6, -1.1, 1.1); c.stroke(); } shape(c, INK, null, 0, k => k.arc(-14, -11, 1.1, 0, 7)); });
  add('bridge', 26, 16, (c) => { shape(c, '#e6c79c', INK, 0.9, k => { k.moveTo(-24, 0); k.quadraticCurveTo(0, -17, 24, 0); k.lineTo(18, 0); k.quadraticCurveTo(12, -8, 7, 0); k.lineTo(4, 0); k.quadraticCurveTo(-1, -9, -6, 0); k.lineTo(-9, 0); k.quadraticCurveTo(-13, -7, -18, 0); k.closePath(); }); });
  add('isles', 70, 46, (c, r) => { c.globalAlpha *= 0.92; for (const [x, y, s] of [[-34, -10, 0.55], [22, -14, 0.7], [0, 0, 0.6]]) { at(c, x, y, s, () => { shape(c, '#f3e2a8', GOLD, 1.4, k => k.ellipse(0, 0, 34, 9, 0, 0, 7)); S.palm[2](c, r); at(c, 14, -1, 0.8, () => S.blossom[2](c, r)); at(c, -14, -1, 0.7, () => S.shrine[2](c, r)); }); } });
  add('heavens', 90, 118, (c, r) => {
    const col = ['#e9d9a8', '#cfdcec', '#dfe6c8', '#e6cfe0', '#f7e7b4']; for (let i = 0; i < 5; i++) { const y = -4 - i * 21, w = 78 - i * 9; if (!i) for (let q = -3; q <= 3; q++) rect(c, q * 20 - 1.6, -2, 3.2, 6, GOLD, INK, 0.4); shape(c, col[i], INK, 0.8, k => { k.moveTo(-w, y); for (let j = 0; j < 9; j++) { const a = -w + (j + 0.5) * w * 2 / 9; k.quadraticCurveTo(a - w / 9, y - 10, a, y - 8); k.quadraticCurveTo(a + w / 9, y - 11, a + w / 9, y); } k.quadraticCurveTo(0, y + 7, -w, y); }); }
    shape(c, SALT, GOLD, 1, k => k.arc(-36, -36, 6, 0, 7)); shape(c, col[1], null, 0, k => k.arc(-33.5, -37, 5, 0, 7)); at(c, 20, -53, 0.32, () => S.flowers[2](c, r)); shape(c, '#6fa7b5', INK, 0.6, k => k.ellipse(4, -93, 14, 3, 0, 0, 7)); at(c, -8, -94, 0.42, () => S.tree[2](c, r));
  });
  /* oblique labyrinth, generated once so that every wall really belongs to one maze */
  add('maze', 66, 92, (c, r) => {
    const N = 23, M = 15, q = 5.2, H = 7, g = Array.from({ length: M }, () => Array(N).fill(1)), st = [[1, 1]]; g[1][1] = 0;
    while (st.length) { const [y, x] = st[st.length - 1], o = [[0, 2], [2, 0], [0, -2], [-2, 0]].filter(([a, b]) => y + a > 0 && y + a < M - 1 && x + b > 0 && x + b < N - 1 && g[y + a][x + b]); if (!o.length) { st.pop(); continue; } const [a, b] = o[Math.floor(r() * o.length)]; g[y + a / 2][x + b / 2] = 0; g[y + a][x + b] = 0; st.push([y + a, x + b]); }
    const X = (x, y) => (x - N / 2) * q + (y - M / 2) * -0.6, Y = y => -(M - y) * q * 1.02; shape(c, '#cfd6ba', null, 0, k => { k.moveTo(X(0, 0), Y(0)); k.lineTo(X(N, 0), Y(0)); k.lineTo(X(N, M), Y(M)); k.lineTo(X(0, M), Y(M)); k.closePath(); });
    for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) if (!g[y][x]) { if (r() < 0.14) shape(c, '#6fa7b5', null, 0, k => k.ellipse(X(x, y) + q / 2, Y(y) + q * 0.7, q * 0.42, q * 0.22, 0, 0, 7)); else if (r() < 0.12) tuft(c, r, X(x, y) + q / 2, Y(y) + q * 0.9, 3); }
    for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) if (g[y][x]) { const a = X(x, y), b = Y(y); if (y === M - 1 || !g[y + 1][x]) { rect(c, a, b + q - H, q + 0.15, H, (x * 7 + y) % 3 ? '#8d86a0' : '#827a96', null); line(c, [[a, b + q], [a + q, b + q]], INK, 0.5); } rect(c, a, b - H, q + 0.15, q + 0.15, '#e6e0ee', null); }
    c.strokeStyle = INK; c.lineWidth = 0.55; c.beginPath(); for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) if (g[y][x]) { const a = X(x, y), b = Y(y) - H; if (!y || !g[y - 1][x]) { c.moveTo(a, b); c.lineTo(a + q, b); } if (y === M - 1 || !g[y + 1][x]) { c.moveTo(a, b + q); c.lineTo(a + q, b + q); } if (!x || !g[y][x - 1]) { c.moveTo(a, b); c.lineTo(a, b + q); } if (x === N - 1 || !g[y][x + 1]) { c.moveTo(a + q, b); c.lineTo(a + q, b + q); } } c.stroke();
  });
  add('compass', 92, 184, c => {
    c.translate(0, -92); const star = (n, R, q, a, b, rot = 0) => { for (let i = 0; i < n; i++) { const t = i / n * 6.2832 + rot, u = Math.PI / n, S1 = Math.sin(t), C1 = -Math.cos(t); for (const d of [-1, 1]) shape(c, d < 0 ? a : b, INK, 0.6, k => { k.moveTo(0, 0); k.lineTo(S1 * R, C1 * R); k.lineTo(Math.sin(t + d * u) * q, -Math.cos(t + d * u) * q); k.closePath(); }); } };
    for (const [R, col, w] of [[70, GOLD, 2.4], [65, SALT, 0.8], [40, GOLD, 1]]) { c.beginPath(); c.arc(0, 0, R, 0, 7); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    for (let i = 0; i < 72; i++) { const t = i / 72 * 6.2832, q = i % 6 ? 62 : 59; line(c, [[Math.sin(t) * q, Math.cos(t) * q], [Math.sin(t) * 65, Math.cos(t) * 65]], 'rgba(246,240,226,.7)', 0.7); }
    star(8, 56, 16, '#9cc3cb', '#3b7391', 0.3927); star(4, 62, 17, SALT, '#a63d33', 0.7854); star(4, 80, 19, '#f3dfa6', GOLD);
    shape(c, LAPIS, GOLD, 1.4, k => k.arc(0, 0, 9, 0, 7)); star(8, 7.5, 3, GOLD, SALT); shape(c, GOLD, INK, 0.7, k => { k.moveTo(0, -92); k.quadraticCurveTo(7, -84, 0, -77); k.quadraticCurveTo(-7, -84, 0, -92); });
  });
  A.flag = flag; A.line = line;
})();
