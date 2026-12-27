/* Map engine: camera, gestures, layered canvas painting with level of detail.
   Everything is vector, so the map stays sharp from the whole world down to one alley. */
(function () {
  'use strict';
  const { INK, SALT, mix, curve, rng } = Art;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  class NovelMap {
    constructor(host, world) {
      this.host = host; this.w = world; this.cv = host.querySelector('canvas'); this.c = this.cv.getContext('2d', { alpha: false });
      this.cam = { x: world.size[0] / 2, y: world.size[1] / 2, k: 0.3 }; this.kMax = 60;
      this.sprites = new Map(); this.listeners = []; this.pad = { l: 0, r: 0, t: 0, b: 0 }; this.edge = { ...this.pad, home: 0 }; this.route = null; this.progress = 0;
      this.build(); this.gestures();
      new ResizeObserver(() => this.resize()).observe(host); this.resize();
    }
    on(f) { this.listeners.push(f); }

    /* ---------- geometry prepared once ---------- */
    build() {
      const w = this.w, P = (pts, closed) => { const p = new Path2D(); curve(p, pts, closed); return p; };
      this.landPath = new Path2D(); for (const l of w.land) this.landPath.addPath(P(l, true));
      this.lakes = (w.lakes || []).map(l => P(l, true));
      this.rivers = (w.rivers || []).map(r => {
        const n = r.pts.length, z = r.pts[n - 1], y = r.pts[n - 2], q = Math.hypot(z[0] - y[0], z[1] - y[1]), sea = r.mouth ? [z[0] + (z[0] - y[0]) / q * r.mouth, z[1] + (z[1] - y[1]) / q * r.mouth, z[2] * 1.5] : null;
        const s = sample(sea ? [...r.pts, sea] : r.pts, r.step || 10), L = [], R = [], mid = [];
        s.forEach((p, i) => {
          const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
          const h = p[2] / 2; L.push([p[0] - dy / d * h, p[1] + dx / d * h]); R.push([p[0] + dy / d * h, p[1] - dx / d * h]); mid.push(p);
        });
        const flow = [-0.55, -0.2, 0.15, 0.5].map(o => {
          const q = new Path2D();
          mid.forEach((p, i) => { const l = L[i], t = o + Math.sin(i * 0.55 + o * 9) * 0.13, x = p[0] + (l[0] - p[0]) * t, y = p[1] + (l[1] - p[1]) * t; i ? q.lineTo(x, y) : q.moveTo(x, y); });
          return q;
        });
        const body = new Path2D(); curve(body, L.concat(R.reverse()), true);
        return { body, flow, sea: sea && [z, sea], line: P(r.pts.map(p => [p[0], p[1]])), w: r.pts.reduce((m, p) => Math.max(m, p[2]), 0), min: r.min || 0 };
      });
      this.roads = (w.roads || []).map(r => ({ ...r, path: P(r.pts) }));
      this.borders = (w.borders || []).map(b => ({ ...b, path: P(b.pts, b.closed) }));
      this.areas = (w.areas || []).map(a => ({ ...a, path: a.straight ? poly(a.pts) : P(a.pts, true), bb: bbox(a.pts) }));
      this.ground = this.paintGround();
      this.symbols = w.symbols.map(s => {
        const d = Art.symbols[s.n]; return { ...s, hw: d[0] * s.s, h: d[1] * s.s, v: s.v === undefined ? 0 : s.v % d[3], min: s.min || 0, max: s.max || 1e9 };
      }).sort((a, b) => (a.z || 0) - (b.z || 0) || a.y - b.y);
      this.wave = [0, 1].map(i => this.wavePattern(i)); this.grain = this.grainPattern();
    }
    /* soft ground colour, blended from region tints on a small bitmap and scaled up */
    paintGround() {
      const [X0, Y0, X1, Y1] = this.w.extent, q = 8, c = document.createElement('canvas'); c.width = (X1 - X0) / q; c.height = (Y1 - Y0) / q;
      const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), T = this.w.tints.map(t => ({ ...t, c: hex(t.c) })), base = hex(this.w.ground), n = noise(7);
      for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
        const wx = X0 + x * q + (n(x / 26, y / 26) - 0.5) * 260, wy = Y0 + y * q + (n(x / 26 + 40, y / 26 + 9) - 0.5) * 260;
        let r = base[0], gg = base[1], b = base[2];
        for (const t of T) {
          const d = Math.hypot((wx - t.x) / t.rx, (wy - t.y) / t.ry); if (d >= 1) continue;
          const a = (1 - d * d) ** 1.4 * (t.a || 1); r += (t.c[0] - r) * a; gg += (t.c[1] - gg) * a; b += (t.c[2] - b) * a;
        }
        const s = (n(x / 7, y / 7) - 0.5) * 15 + (n(x / 60, y / 60) - 0.5) * 16; im.data[i] = r + s; im.data[i + 1] = gg + s; im.data[i + 2] = b + s * 0.8; im.data[i + 3] = 255;
      }
      g.putImageData(im, 0, 0); return c;
    }
    wavePattern() {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.lineWidth = 1.5; g.lineCap = 'round';
      const r = rng(5);
      for (let y = 0; y < 16; y++) {
        g.strokeStyle = y % 2 ? 'rgba(214,232,236,.36)' : 'rgba(120,170,196,.34)'; g.beginPath();
        for (let x = 0; x <= 256; x += 4) { const Y = y * 16 + 8 + Math.sin(x / 256 * Math.PI * 16 + (y % 4) * 1.6) * 3.2; x ? g.lineTo(x, Y) : g.moveTo(x, Y); }
        g.setLineDash([26 + r() * 40, 8 + r() * 14]); g.stroke();
      }
      return c;
    }
    grainPattern() {
      const c = document.createElement('canvas'); c.width = c.height = 220; const g = c.getContext('2d'), r = rng(11);
      for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? `rgba(80,50,40,${r() * 0.07})` : `rgba(255,255,255,${r() * 0.12})`; g.fillRect(r() * 220, r() * 220, 1 + r() * 1.6, 1 + r()); }
      g.lineWidth = 0.5; for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(90,60,45,${0.03 + r() * 0.05})`; g.beginPath(); const x = r() * 220, y = r() * 220; g.moveTo(x, y); g.quadraticCurveTo(x + r() * 20 - 10, y + r() * 20 - 10, x + r() * 40 - 20, y + r() * 30 - 15); g.stroke(); }
      return c;
    }
    sprite(n, v, res) { /* res = device px per symbol unit, power of two */
      const key = n + '|' + v + '|' + res; let s = this.sprites.get(key); if (s) return s;
      const [hw, h, f] = Art.symbols[n], c = document.createElement('canvas'), under = 6; c.width = Math.ceil(hw * 2 * res) + 2; c.height = Math.ceil((h + under) * res) + 2;
      const g = c.getContext('2d'); g.translate(c.width / 2, (h) * res + 1); g.scale(res, res); f(g, rng(v * 13 + 3)); s = { c, res, hw, h }; this.sprites.set(key, s); return s;
    }

    /* ---------- painting ---------- */
    resize() {
      const r = this.host.getBoundingClientRect(); this.W = r.width; this.H = r.height; this.dpr = Math.min(2, devicePixelRatio || 1);
      this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr);
      this.limits(); this.clamp(); this.draw();
    }
    limits() { const [w, h] = this.w.size, m = this.w.margin; this.kMin = Math.max((this.W - this.edge.home) / w, this.H / (h + m[0] + m[1])); }
    clamp() {
      const c = this.cam, [w, h] = this.w.size; c.k = Math.max(this.kMin, Math.min(this.kMax, c.k));
      const hw = this.W / 2 / c.k, hh = this.H / 2 / c.k, p = this.edge, s = 1 / c.k;
      c.x = Math.max(hw - p.l * s, Math.min(w - hw + p.r * s, c.x)); const m = this.w.margin; c.y = Math.max(hh - m[0] - p.t * s, Math.min(h + m[1] - hh + p.b * s, c.y));
    }
    toScreen(x, y) { return [(x - this.cam.x) * this.cam.k + this.W / 2, (y - this.cam.y) * this.cam.k + this.H / 2]; }
    toWorld(x, y) { return [(x - this.W / 2) / this.cam.k + this.cam.x, (y - this.H / 2) / this.cam.k + this.cam.y]; }
    draw() { if (!this.raf) this.raf = requestAnimationFrame(t => { this.raf = 0; this.paint(t); }); }

    paint(t) {
      const c = this.c, { x, y, k } = this.cam, d = this.dpr, K = k * d, px = 1 / k;
      const view = [x - this.W / 2 / k, y - this.H / 2 / k, x + this.W / 2 / k, y + this.H / 2 / k];
      const world = () => c.setTransform(K, 0, 0, K, (this.W / 2 - x * k) * d, (this.H / 2 - y * k) * d);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#2b5779'; c.fillRect(0, 0, this.cv.width, this.cv.height);
      world(); this.water(k, () => c.fillRect(view[0], view[1], view[2] - view[0], view[3] - view[1]));
      /* shore lines */
      c.lineJoin = 'round';
      for (const [w, col] of [[46, 'rgba(150,196,206,.16)'], [31, 'rgba(160,205,211,.2)'], [18, 'rgba(186,220,220,.3)'], [8, 'rgba(228,238,230,.6)']]) { c.lineWidth = Math.min(w, w * 1.1 * px); c.strokeStyle = col; c.stroke(this.landPath); }
      c.save(); c.clip(this.landPath); c.imageSmoothingEnabled = true; const x0 = this.w.extent; c.fillStyle = this.w.ground; c.fillRect(view[0], view[1], view[2] - view[0], view[3] - view[1]); c.drawImage(this.ground, x0[0], x0[1], x0[2] - x0[0], x0[3] - x0[1]);
      c.restore();
      c.lineWidth = Math.min(2.4, 1.6 * px); c.strokeStyle = INK; c.stroke(this.landPath);

      for (const a of this.areas) if (!a.over) this.area(a, k, view);
      for (const l of this.lakes) { c.fillStyle = '#2b5779'; c.fill(l); this.water(k, () => c.fill(l)); c.lineWidth = Math.min(2, 1.4 * px); c.strokeStyle = INK; c.stroke(l); }
      const riv = this.rivers.map(r => [r, fade(k, r.min), r.w * k < 3]).filter(r => r[1]);
      const tone = (r, col) => { if (!r.sea) return col; const [p, q] = r.sea, g = c.createLinearGradient(p[0], p[1], q[0], q[1]), n = col.slice(0, col.lastIndexOf(',')); g.addColorStop(0, col); g.addColorStop(1, n + ',0)'); return g; };
      for (const [r, a, thin] of riv) {
        c.globalAlpha = a; c.lineCap = 'round';
        if (thin) { c.strokeStyle = INK; c.lineWidth = 3.4 * px; c.stroke(r.line); }
        else { c.lineWidth = Math.min(r.w * 0.5, 6 * px); c.strokeStyle = tone(r, 'rgba(240,240,220,.55)'); c.stroke(r.body); c.lineWidth = Math.min(r.w * 0.14, 2.4 * px); c.strokeStyle = tone(r, 'rgba(58,42,54,1)'); c.stroke(r.body); }
      }
      for (const [r, a, thin] of riv) {
        c.globalAlpha = a;
        if (thin) { c.strokeStyle = '#3b7391'; c.lineWidth = 2.1 * px; c.stroke(r.line); continue; }
        c.fillStyle = tone(r, 'rgba(53,105,138,1)'); c.fill(r.body);
        c.lineWidth = Math.min(r.w * 0.05, 1.3 * px); r.flow.forEach((f, i) => { c.strokeStyle = tone(r, i % 2 ? 'rgba(222,238,238,.62)' : 'rgba(126,178,200,.7)'); c.stroke(f); });
      }
      c.globalAlpha = 1;
      for (const b of this.borders) { const a = fade(k, b.min || 0, b.max); if (!a) continue; c.globalAlpha = a * 0.85; c.lineCap = 'round'; c.strokeStyle = b.c || '#a63d33'; c.lineWidth = (b.w || 2.2) * px; c.setLineDash([0.1 * px, 6 * px]); c.stroke(b.path); c.setLineDash([]); }
      for (const r of this.roads) {
        const a = fade(k, r.min || 0, r.max); if (!a) continue; c.globalAlpha = a; c.lineCap = 'round';
        if (r.street) { c.strokeStyle = r.c || '#d9c194'; c.lineWidth = r.w; c.stroke(r.path); }
        else { c.strokeStyle = 'rgba(250,240,214,.75)'; c.lineWidth = 3.6 * px; c.stroke(r.path); c.strokeStyle = '#7b4a35'; c.lineWidth = 1.5 * px; c.setLineDash([7 * px, 5 * px]); c.stroke(r.path); c.setLineDash([]); }
      }
      c.globalAlpha = 1; c.lineCap = 'butt';
      for (const a of this.areas) if (a.over) this.area(a, k, view);

      for (const s of this.symbols) {
        if (s.gate > this.progress) continue;
        if (s.x + s.hw < view[0] || s.x - s.hw > view[2] || s.y < view[1] || s.y - s.h > view[3]) continue;
        const a = fade(k, s.min, s.max); if (!a || s.h * k < 1.6) continue;
        const u = s.s * K; let res = 2 ** Math.ceil(Math.log2(u)); c.globalAlpha = a;
        if (res > 8 || Art.symbols[s.n][4]) { c.save(); c.translate(s.x, s.y); c.scale(s.f ? -s.s : s.s, s.s); Art.symbols[s.n][2](c, rng(s.v * 13 + 3)); c.restore(); continue; }
        if (res < 0.125) res = 0.125;
        const p = this.sprite(s.n, s.v, res), q = s.s / p.res;
        if (s.f) { c.save(); c.translate(s.x, 0); c.scale(-1, 1); c.drawImage(p.c, -p.c.width * q / 2, s.y - (p.h * p.res + 1) * q, p.c.width * q, p.c.height * q); c.restore(); }
        else c.drawImage(p.c, s.x - p.c.width * q / 2, s.y - (p.h * p.res + 1) * q, p.c.width * q, p.c.height * q);
      }
      c.globalAlpha = 1;
      if (this.route) this.paintRoute(t, px);
      c.setTransform(d, 0, 0, d, 0, 0); c.globalCompositeOperation = 'multiply';
      const gp = c.createPattern(this.grain, 'repeat'); gp.setTransform(new DOMMatrix().translate((-x * k) % 220, (-y * k) % 220)); c.fillStyle = gp; c.fillRect(0, 0, this.W, this.H);
      c.globalCompositeOperation = 'source-over';
      for (const f of this.listeners) f(this);
    }
    water(k, fill) { /* waves keep a constant size on screen by cross-fading two octaves */
      const c = this.c, l = Math.log2(k), b = Math.floor(l), f = l - b;
      for (const [o, a] of [[b, 1 - f], [b + 1, f]]) {
        const p = c.createPattern(this.wave[0], 'repeat'), s = 0.62 / 2 ** o; p.setTransform(new DOMMatrix().scale(s, s)); c.globalAlpha = a; c.fillStyle = p; fill();
      }
      c.globalAlpha = 1;
    }
    area(a, k, v) {
      const f = fade(k, a.min || 0, a.max); if (!f || a.bb[0] > v[2] || a.bb[2] < v[0] || a.bb[1] > v[3] || a.bb[3] < v[1]) return;
      const c = this.c; c.globalAlpha = f * (a.a || 1); if (a.fill) { c.fillStyle = a.fill; c.fill(a.path); }
      if (a.stroke) { c.lineJoin = 'round'; c.strokeStyle = a.stroke; c.lineWidth = a.lw || 1; if (a.dash) c.setLineDash(a.dash); c.stroke(a.path); c.setLineDash([]); }
      c.globalAlpha = 1;
    }
    paintRoute(t, px) {
      const c = this.c, r = this.route; if (!r.t0) r.t0 = t; const p = reduce ? 1 : Math.min(1, (t - r.t0) / r.ms), e = p * r.len;
      c.lineCap = c.lineJoin = 'round'; c.setLineDash([e, r.len + 10]);
      c.strokeStyle = SALT; c.lineWidth = 7 * px; c.stroke(r.path); c.strokeStyle = r.c || '#a63d33'; c.lineWidth = 3.4 * px; c.stroke(r.path); c.setLineDash([]);
      if (p < 1) { const q = along(r.pts, e); c.fillStyle = r.c || '#a63d33'; c.beginPath(); c.arc(q[0], q[1], 6 * px, 0, 7); c.fill(); c.strokeStyle = SALT; c.lineWidth = 2 * px; c.stroke(); this.draw(); }
      c.lineCap = 'butt';
    }
    setRoute(pts, color) {
      if (!pts) { this.route = null; return this.draw(); }
      const s = sample(pts.map(p => [p[0], p[1], 0]), 4), path = new Path2D(); let len = 0; s.forEach((p, i) => { if (i) { path.lineTo(p[0], p[1]); len += Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]); } else path.moveTo(p[0], p[1]); });
      this.route = { path, pts: s, len, ms: 2600, c: color }; const b = bbox(pts), m = 1.35; this.fit([b[0], b[1], b[2], b[3]], m);
    }

    /* ---------- camera ---------- */
    fit(b, m = 1.2) { const w = (b[2] - b[0]) * m || 1, h = (b[3] - b[1]) * m || 1, W = this.W - this.pad.l - this.pad.r, H = this.H - this.pad.t - this.pad.b; this.fly((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.min(W / w, H / h)); }
    fly(x, y, k) { /* van Wijk & Nuij smooth zoom */
      k = Math.max(this.kMin, Math.min(this.kMax, k));
      x -= (this.pad.l - this.pad.r) / 2 / k; y -= (this.pad.t - this.pad.b) / 2 / k;
      const a = { ...this.cam }, w0 = this.W / a.k, w1 = this.W / k, dx = x - a.x, dy = y - a.y, u1 = Math.hypot(dx, dy), rho = 1.3; this.stop();
      if (reduce) { Object.assign(this.cam, { x, y, k }); this.clamp(); return this.draw(); }
      let S, at;
      if (u1 < 1e-3) { S = Math.abs(Math.log(w1 / w0)) / rho; const s = w1 < w0 ? -1 : 1; at = q => [0, w0 * Math.exp(s * rho * q)]; }
      else {
        const b = i => { const w = i ? w1 : w0; return (w1 * w1 - w0 * w0 + (i ? -1 : 1) * rho ** 4 * u1 * u1) / (2 * w * rho * rho * u1); }, r = i => Math.log(Math.sqrt(b(i) ** 2 + 1) - b(i));
        const r0 = r(0), r1 = r(1); S = (r1 - r0) / rho; at = q => [w0 / (rho * rho * u1) * (Math.cosh(r0) * Math.tanh(rho * q + r0) - Math.sinh(r0)), w0 * Math.cosh(r0) / Math.cosh(rho * q + r0)];
      }
      const ms = Math.max(350, Math.min(2200, S * 520)), t0 = performance.now(), run = ++this.anim;
      const step = () => {
        if (run !== this.anim) return; const p = Math.min(1, (performance.now() - t0) / ms), e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2, [u, w] = at(e * S), f = u1 < 1e-3 ? e : u / u1;
        this.cam = { x: a.x + dx * f, y: a.y + dy * f, k: this.W / w }; if (p >= 1) this.cam = { x, y, k }; this.clamp(); this.draw(); if (p < 1) requestAnimationFrame(step);
      }; step();
    }
    stop() { this.anim = (this.anim || 0) + 1; }
    zoomAt(sx, sy, f) { const [wx, wy] = this.toWorld(sx, sy), c = this.cam; c.k = Math.max(this.kMin, Math.min(this.kMax, c.k * f)); c.x = wx - (sx - this.W / 2) / c.k; c.y = wy - (sy - this.H / 2) / c.k; this.clamp(); this.draw(); }
    zoomBy(f) { const c = this.cam, ox = (this.pad.l - this.pad.r) / 2 / c.k, oy = (this.pad.t - this.pad.b) / 2 / c.k; this.fly(c.x + ox, c.y + oy, c.k * f); }
    gestures() {
      const el = this.host, pts = new Map(); let v = [0, 0], last = 0;
      const pos = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      el.addEventListener('pointerdown', e => { if (e.button) return; pts.set(e.pointerId, pos(e)); this.stop(); v = [0, 0]; this.moved = 0; });
      addEventListener('pointermove', e => {
        const o = pts.get(e.pointerId); if (!o) return; const n = pos(e); let gap;
        if (pts.size === 2) { const other = [...pts].find(p => p[0] !== e.pointerId)[1]; gap = Math.hypot(n[0] - other[0], n[1] - other[1]) / (Math.hypot(o[0] - other[0], o[1] - other[1]) || 1); this.zoomAt((n[0] + other[0]) / 2, (n[1] + other[1]) / 2, gap); }
        const s = pts.size === 2 ? 0.5 : 1, dx = (n[0] - o[0]) * s, dy = (n[1] - o[1]) * s; this.moved += Math.abs(dx) + Math.abs(dy); pts.set(e.pointerId, n);
        if (this.moved > 4) el.classList.add('dragging'); this.cam.x -= dx / this.cam.k; this.cam.y -= dy / this.cam.k; const now = performance.now(), dt = Math.max(1, now - last); last = now; v = [dx / dt * 0.6 + v[0] * 0.4, dy / dt * 0.6 + v[1] * 0.4]; this.clamp(); this.draw();
      });
      const up = e => {
        if (!pts.delete(e.pointerId)) return; el.classList.remove('dragging'); if (pts.size || reduce || performance.now() - last > 60 || Math.hypot(...v) < 0.08) return;
        const run = ++this.anim; let t = performance.now(); const go = () => { if (run !== this.anim) return; const n = performance.now(), dt = n - t; t = n; this.cam.x -= v[0] * dt / this.cam.k; this.cam.y -= v[1] * dt / this.cam.k; const f = Math.exp(-dt / 230); v = [v[0] * f, v[1] * f]; this.clamp(); this.draw(); if (Math.hypot(...v) > 0.02) requestAnimationFrame(go); }; requestAnimationFrame(go);
      };
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
      el.addEventListener('wheel', e => { e.preventDefault(); this.stop(); const m = e.deltaMode === 1 ? 18 : 1; this.zoomAt(...pos(e), Math.exp(-Math.max(-160, Math.min(160, e.deltaY * m)) * (e.ctrlKey ? 0.011 : 0.0022))); }, { passive: false });
      el.addEventListener('dblclick', e => { if (e.target.closest('button')) return; const [wx, wy] = this.toWorld(...pos(e)); const p = this.pad; this.pad = { l: 0, r: 0, t: 0, b: 0 }; this.fly(wx, wy, this.cam.k * 2.4); this.pad = p; });
      el.addEventListener('keydown', e => {
        const s = 90 / this.cam.k, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
        if (m) { e.preventDefault(); this.stop(); this.cam.x += m[0]; this.cam.y += m[1]; this.clamp(); this.draw(); } else if (e.key === '+' || e.key === '=') this.zoomBy(1.6); else if (e.key === '-') this.zoomBy(1 / 1.6);
      });
    }
  }

  /* ---------- helpers ---------- */
  const fade = (k, lo, hi = 1e9) => { let a = 1; if (lo) a = (k - lo) / (lo * 0.3); if (hi < 1e8) a = Math.min(a, (hi - k) / (hi * 0.25)); return a <= 0 ? 0 : a >= 1 ? 1 : a; };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const bbox = p => p.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]);
  const poly = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
  function sample(pts, step) { /* Catmull-Rom resampled; third value (width) interpolated */
    const o = [], n = pts.length, at = i => pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), m = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let j = 0; j < m; j++) { const t = j / m, f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); o.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]); }
    }
    o.push(pts[n - 1]); return o;
  }
  function along(p, e) { for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (e <= d) { const t = e / (d || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; } e -= d; } return p[p.length - 1]; }
  function noise(seed) { const r = rng(seed), g = Array.from({ length: 4096 }, r), f = t => t * t * (3 - 2 * t), v = (x, y) => g[((x & 63) + (y & 63) * 64) & 4095]; return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = f(x - X), b = f(y - Y); return (v(X, Y) * (1 - a) + v(X + 1, Y) * a) * (1 - b) + (v(X, Y + 1) * (1 - a) + v(X + 1, Y + 1) * a) * b; }; }
  window.NovelMap = NovelMap; NovelMap.sample = sample; NovelMap.noise = noise; NovelMap.bbox = bbox;
})();
