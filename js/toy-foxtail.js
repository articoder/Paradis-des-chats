/* Foxtail grass (nekojarashi, "cat teaser" in Japanese). One large stem is waved about;
   a field of smaller ones bends in the wind and parts when it is struck. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, seeded, noise, Spring, alpha, mix, spline, oval, line, FX, Hand } = CT;
  const C = { sky: '#8fc8e0', skyLo: '#e6f1e2', sun: '#fff6d6', hill1: '#a9d3dc', hill2: '#8cc0bd', field: '#c3cf7a', blade1: '#8fae4e', blade2: '#6d9440', blade3: '#4f7c3c', stem: '#6f9a3f', stemLo: '#527a33', core: '#9db544', coreLo: '#7c9634', hair: '#f6eeb4', hairLo: '#d3cb73', ink: '#26324a' };
  const M = 13;

  /* Random but fixed hairs: place along the spike, side, angle, length. */
  const hairs = Array.from({ length: 460 }, (_, i) => ({ s: (i + rand()) / 460, side: i & 1 ? 1 : -1, a: rand(.2, .78), l: rand(.62, 1.14), o: rand(-1, 1), k: (i * 7) % 5 }));
  const seeds = Array.from({ length: 110 }, (_, i) => ({ s: (i + .5) / 110, o: ((i * .618) % 1) * 1.7 - .85, k: i % 3 }));
  const girth = s => Math.min(1, .5 + s * 3.4) * Math.sqrt(clamp(1 - ((s - .3) / .72) ** 4 * (s > .3 ? 1 : 0)));

  /* A spike along a point list (base first). k scales widths; lx, ly bend the hairs. */
  CT.art.spike = (ctx, p, k, o = {}) => {
    const { lx = 0, ly = 0, puff = 0, kind = 'fox', fine = 1 } = o, n = p.length / 2 - 1;
    const at = s => { const f = clamp(s) * n, i = Math.min(n - 1, f | 0), t = f - i, a = i * 2; const dx = p[a + 2] - p[a], dy = p[a + 3] - p[a + 1], d = Math.hypot(dx, dy) || 1; return [p[a] + dx * t, p[a + 1] + dy * t, dx / d, dy / d]; };
    ctx.lineCap = 'round';
    if (kind === 'susuki') {
      ctx.lineWidth = 1.9 * k;
      for (const [color, off] of [['#d8c48c', 1], ['#efe2b8', 2], ['#fdf8e6', 0]]) { ctx.strokeStyle = color; ctx.beginPath(); for (let i = off; i < 330; i += 3) { const h = hairs[(i * 37) % 460], [x, y, tx, ty] = at(h.s * .8), l = 92 * k * h.l * (1 - h.s * .35), a = h.side * (h.a + .12) * .62 * (1 + puff), dx = tx * Math.cos(a) - ty * Math.sin(a), dy = tx * Math.sin(a) + ty * Math.cos(a); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dx * l * .6, y + dy * l * .6, x + dx * l - lx * 1.7, y + dy * l - ly * 1.7 + 12 * k * h.l); } ctx.stroke(); }
      return;
    }
    /* a tapered tube of a given radius along the spine */
    const tube = (r, color) => {
      const L = [], R = []; for (let i = 0; i <= 14; i++) { const s = i / 14, [x, y, tx, ty] = at(s), w = r * k * girth(s) * (1 + puff * .16); L.push(x - ty * w, y + tx * w); R.unshift(y - tx * w); R.unshift(x + ty * w); }
      const [ex, ey, tx, ty] = at(1); ctx.fillStyle = color; ctx.beginPath(); spline(ctx, [...L, ex + tx * r * k * .5, ey + ty * r * k * .5, ...R], true); ctx.fill();
    };
    const comb = (from, to, color, w, len, spread) => {
      ctx.strokeStyle = color; ctx.lineWidth = w * k; ctx.beginPath();
      for (const h of hairs) {
        if (h.k < from || h.k > to) continue; const [x, y, tx, ty] = at(h.s), e = girth(h.s), a = h.side * h.a * spread * (1 + puff * .8), c = Math.cos(a), q = Math.sin(a), l = len * k * h.l * (.7 + .3 * e) * (1 + puff * .25);
        const dx = tx * c - ty * q, dy = tx * q + ty * c, b = (h.side * .45 + h.o * .5) * 17 * k * e, bx = x - ty * b, by = y + tx * b;
        ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + dx * l * .55, by + dy * l * .55, bx + dx * l - lx * h.l, by + dy * l - ly * h.l);
      }
      ctx.stroke();
    };
    comb(0, 1, C.hairLo, 1.9 / fine, 50, 1.2); tube(29, 'rgba(226,226,146,.45)'); tube(21, C.coreLo); tube(18, C.core);
    for (let j = 0; j < 3; j++) { ctx.fillStyle = ['#b5c85d', '#8aa33c', '#c6d472'][j]; ctx.beginPath(); for (const q of seeds) { if (q.k !== j) continue; const [x, y, tx, ty] = at(q.s), e = girth(q.s) * 16.5 * k, bx = x - ty * q.o * e, by = y + tx * q.o * e, a = Math.atan2(ty, tx) + q.o * .4; ctx.moveTo(bx + Math.cos(a) * 6.4 * k, by + Math.sin(a) * 6.4 * k); ctx.ellipse(bx, by, 6.4 * k, 3.7 * k, a, 0, TAU); } ctx.fill(); }
    comb(2, 4, C.hair, 1.6 / fine, 46, 1.05);
  };
  /* Dandelion clock: the seeds leave when it is struck and grow back. */
  const clock = Array.from({ length: 62 }, (_, i) => { const y = 1 - (i + .5) / 31, a = i * 2.39996; return { x: Math.cos(a) * Math.sqrt(1 - y * y), y, z: Math.sin(a) * Math.sqrt(1 - y * y) }; });
  CT.art.dandelion = (ctx, x, y, r, full, lx = 0, ly = 0) => {
    ctx.lineCap = 'round'; const n = Math.round(clock.length * full);
    if (full > .1) oval(ctx, x, y, r * .98 * Math.min(1, full * 1.2), r * .98 * Math.min(1, full * 1.2), 0, 'rgba(255,253,246,.34)');
    for (const back of [true, false]) {
      ctx.strokeStyle = back ? 'rgba(255,255,255,.55)' : '#fffdf6'; ctx.lineWidth = r * .02; ctx.beginPath();
      for (let i = 0; i < n; i++) { const c = clock[i]; if ((c.z < 0) !== back) continue; const ex = x + c.x * r - lx * .8, ey = y + c.y * r - ly * .8; ctx.moveTo(x + c.x * r * .16, y + c.y * r * .16); ctx.lineTo(ex, ey); for (let j = 0; j < 7; j++) { const a = j * TAU / 7 + i; ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(a) * r * .17, ey + Math.sin(a) * r * .17); } } ctx.stroke();
    }
    oval(ctx, x, y, r * .17, r * .17, 0, '#b98d4c'); oval(ctx, x - r * .04, y - r * .05, r * .09, r * .08, 0, '#d9b06a');
  };

  CT.toys.push({
    id: 'foxtail', name: '狐尾草', ground: C.sky, ink: '#1f3a4d',
    keys: { catch: '被扑到', call: '起风沙沙', wiggle: '抖一抖', dash: '大幅甩', hide: '躲进草丛', swap: '换一种草' },
    tip: '鼠标就是草穗，轻轻晃动最诱猫',
    make: app => new FoxtailToy(app),
  });
  const KINDS = ['fox', 'susuki', 'dandelion'];

  class FoxtailToy {
    constructor(app) { this.app = app; this.fx = new FX(); this.hand = new Hand(); this.kind = 'fox'; this.t = 0; this.puff = new Spring(0, 260, 11); this.n = new Float32Array(M * 2); this.A = new Float32Array(M).fill(-Math.PI / 2); this.W = new Float32Array(M); this.side = 1; this.sideTo = 1; this.full = 1; this.gust = -9; this.fly = { x: 0, y: 0, vx: 0, vy: 0, a: 0, t: 0, len: 2, perch: false }; }
    resize(w, h, u) {
      const first = !this.w; this.w = w; this.h = h; this.u = u; this.S = 1.3 * u; this.seg = 31 * this.S; this.len = (M - 1) * this.seg; { const top = this.len * .97 - 90 * this.S; this.hand.area(w * .14, Math.min(top, h * .5), w * .86, h * .68); } this.grow(); if (first) this.enter();
    }
    grow() {
      const { w, h, u } = this, r = seeded(12); this.layers = [];
      for (const [depth, n, base, tall, color] of [[0, 34, .84, .15, C.blade1], [1, 30, .95, .2, C.blade2], [2, 24, 1.05, .24, C.blade3]]) {
        const list = [], count = Math.round(n * clamp(w / (1366 * u), .6, 2));
        for (let i = 0; i < count; i++) list.push({ x: w * (i + r()) / count, y: h * (base + r() * .05), l: h * tall * (.7 + r() * .75), lean: (r() - .5) * .5, w: (5 + r() * 5) * u * (.7 + depth * .3), b: 0, v: 0, head: r() < .42, size: (.3 + depth * .12) * (.85 + r() * .4), seed: r() * 50 });
        this.layers.push({ list, color, depth });
      }
      /* one small spike, painted once and reused for the whole field */
      this.sprites = [.72, .86, 1].map((shade, i) => { const c = document.createElement('canvas'), q = this.app.dpr * u * 1.3 * .56; c.width = 150 * q; c.height = 330 * q; const g = c.getContext('2d'); g.scale(q, q); const p = []; for (let j = 0; j < 10; j++) p.push(75 + Math.sin(j * .16) * j * 1.8, 292 - j * 27); CT.art.spike(g, p, .98, { fine: .6 }); g.globalCompositeOperation = 'source-atop'; g.fillStyle = ['rgba(190,214,176,.45)', 'rgba(150,180,110,.22)', 'rgba(60,100,50,.16)'][i]; g.fillRect(0, 0, 150, 330); return c; });
    }
    paint(ctx) {
      const { w, h, u } = this, g = ctx.createLinearGradient(0, 0, 0, h * .8); g.addColorStop(0, C.sky); g.addColorStop(1, C.skyLo); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const sx = w * .76, sy = h * .27, R = h * .13; oval(ctx, sx, sy, R, R, 0, C.sun);
      /* flat-bottomed picture-scroll clouds */
      ctx.fillStyle = 'rgba(255,255,255,.74)'; const bar = (x, y, l, t) => ctx.roundRect(x - l / 2, y - t / 2, l, t, t / 2);
      for (const [x, y, k] of [[.2, .2, 1], [.86, .36, .8], [.52, .1, .6]]) { const s = k * h * .3; ctx.beginPath(); bar(w * x, h * y, s * 1.25, s * .11); bar(w * x - s * .24, h * y - s * .1, s * .8, s * .11); bar(w * x + s * .3, h * y + s * .1, s * .9, s * .11); ctx.fill(); }
      const hill = (y, a, f, p, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w + 30; x += 30) ctx.lineTo(x, h * y - (Math.sin(x / (f * h) + p) * .5 + Math.sin(x / (f * h) * 2.3 + p) * .22) * a * h); ctx.lineTo(w + 30, h); ctx.fill(); };
      hill(.72, .13, .42, 1.2, C.hill1); hill(.79, .08, .3, 3.4, C.hill2);
      const f = ctx.createLinearGradient(0, h * .8, 0, h); f.addColorStop(0, C.field); f.addColorStop(1, C.blade1); ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w + 30; x += 30) ctx.lineTo(x, h * .835 - Math.sin(x / (h * .6)) * h * .012); ctx.lineTo(w + 30, h); ctx.fill();
    }
    enter() {
      const { w, h, u } = this; this.fx.clear(); this.x = w * .5; this.y = h * 1.25; this.vx = this.vy = 0; this.bx = w * .5; this.away = 0; this.flick = 0; this.shiver = 0; this.held = null; this.lx = this.ly = 0;
      for (let i = 0; i < M; i++) { this.n[i * 2] = this.x; this.n[i * 2 + 1] = this.y - i * this.seg; } this.A.fill(-Math.PI / 2); this.W.fill(0); this.hand.place(w * .5, h * .5); this.hand.go('wait', .8); Object.assign(this.fly, { x: w * .8, y: h * .2, perch: false, t: 0 });
    }
    mid() { const i = (M >> 1) * 2; return { x: this.n[i], y: this.n[i + 1] }; }
    near(x, y) { let d = 1e9; for (let i = 0; i < M; i++) d = Math.min(d, Math.hypot(this.n[i * 2] - x, this.n[i * 2 + 1] - y)); return d; }
    pop(word = true, x, y) {
      const { u } = this, m = this.mid(); this.puff.kick(8); CT.sfx.rustle(m.x / this.w, 1); CT.sfx.soft(m.x / this.w, .8);
      const n = this.kind === 'dandelion' ? 34 : 16; for (let i = 0; i < n; i++) { const a = rand(TAU), v = rand(80, 330) * u; this.fx.add({ kind: 'fluff', x: m.x + rand(-40, 40) * u, y: m.y + rand(-60, 60) * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * u, g: 50 * u, drag: 1.5, size: rand(11, 19) * u, rot: rand(TAU), vr: rand(-2, 2), life: rand(1.1, 2.3), color: this.kind === 'fox' ? C.hair : '#fffdf6' }); }
      if (this.kind === 'dandelion') this.full = .06;
      this.fx.burst(m.x, m.y, { u: u * 1.2, r: 110, n: 10, stars: 3 }); if (word) this.fx.word(m.x + rand(-110, 110) * u, m.y - 170 * u, pick(['沙沙！', '扑到啦', '喵！']), { size: 58 * u });
    }
    paw(p) {
      const { u, S } = this; this.fx.paw(p.x, p.y, { size: 42 * u, color: '#fffdf6', alpha: .6 }); this.part(p.x, p.y, 1);
      if (Math.hypot(this.fly.x - p.x, this.fly.y - p.y) < 90 * u + p.r) { this.scare(p.x, p.y); }
      if (this.near(p.x, p.y) - p.r < 74 * S) { this.held = { id: p.id, t: 0, x: p.x, y: p.y, dx: this.x - p.x, dy: this.y - p.y }; this.pop(); return; }
      if (p.y > this.h * .72) CT.sfx.rustle(p.x / this.w, .7); else { CT.sfx.whoosh(p.x / this.w, .35); this.fx.ring(p.x, p.y, { r0: 14 * u, r1: 80 * u, width: 5 * u, color: '#fffdf6', life: .55 }); }
      if (!this.app.human) this.hand.interest = { x: p.x, y: Math.min(p.y, this.h * .6) };
    }
    pawMove(p) { this.part(p.x, p.y, .35); if (this.held && this.held.id === p.id) { this.held.x = p.x; this.held.y = p.y; } }
    pawUp(id) { if (this.held && this.held.id === id) this.held.up = true; }
    part(x, y, k) { for (const L of this.layers) for (const g of L.list) { const d = x - g.x, tip = g.y - g.l; if (Math.abs(d) < 150 * this.u && y > tip - 50 * this.u) g.v -= Math.sign(d || 1) * (1 - Math.abs(d) / (150 * this.u)) * 9 * k; } }
    scare(x, y) { const f = this.fly, a = Math.atan2(f.y - y, f.x - x); f.perch = false; f.vx = Math.cos(a) * 900 * this.u; f.vy = Math.sin(a) * 900 * this.u - 200 * this.u; f.t = 0; f.len = rand(3, 6); CT.sfx.buzz(f.x / this.w, .35); }
    release() { const { u } = this, m = this.mid(); this.held = null; this.vy -= 700 * u; this.vx += (this.x < this.w / 2 ? 1 : -1) * rand(500, 1100) * u; CT.sfx.whoosh(m.x / this.w, .8); CT.sfx.rustle(m.x / this.w, .6); this.puff.kick(4); if (!this.app.human) this.hand.flee(m.x, m.y, 430 * u); }
    act(name) {
      const { u, w } = this, m = this.mid();
      if (name === 'catch') { this.pop(); this.held = { id: 'key', t: 0, x: this.x, y: this.y + 60 * u, dx: 0, dy: 0, max: .55 }; }
      if (name === 'call') { this.gust = this.t; CT.sfx.wind(1); CT.sfx.rustle(.3, .8); CT.sfx.rustle(.7, .8, .35); this.fx.word(w * .5, this.h * .74, '沙——沙——', { size: 62 * u, life: 1.4, rot: 0 }); for (let i = 0; i < 18; i++) this.fx.add({ kind: i % 3 ? 'fluff' : 'leaf', x: -40 * u - rand(300) * u, y: rand(.2, .85) * this.h, vx: rand(900, 1500) * u, vy: rand(-60, 60) * u, size: rand(9, 16) * u, rot: rand(TAU), vr: rand(-5, 5), life: 2.4, delay: rand(.5), color: i % 3 ? '#fffdf6' : pick([C.blade1, '#d9c45a', C.blade2]) }); }
      if (name === 'wiggle') { this.shiver = 1.3; CT.sfx.rustle(m.x / w, .8); CT.sfx.rustle(m.x / w, .7, .3); }
      if (name === 'dash') { this.flick = 1; this.dir = this.x < w / 2 ? 1 : -1; CT.sfx.whoosh(m.x / w, 1); }
      if (name === 'hide') { this.away = 1.5; CT.sfx.rustle(m.x / w, 1); this.part(this.bx, this.h * .9, 1.4); }
      if (name === 'swap') { this.kind = KINDS[(KINDS.indexOf(this.kind) + 1) % KINDS.length]; this.full = .2; this.puff.kick(8); CT.sfx.pop(m.x / w, 1.2); this.fx.dust(m.x, m.y, { u, n: 9, color: '#fffdf6', size: 26, spread: 80 }); }
    }
    update(dt) {
      this.t += dt; const { u, w, h, app, S } = this, human = app.human; let tx, ty;
      if (human) { tx = app.mouse.x; ty = Math.max(app.mouse.y + 130 * S, this.len * .7); this.hand.place(app.mouse.x, app.mouse.y); } else { this.hand.update(dt, u); tx = this.hand.x; ty = this.hand.y + 90 * S; }
      if (this.away > 0) { this.away -= dt; ty = h + (this.away > .55 ? 240 : 20) * u; }
      if (this.flick > 0) { this.flick -= dt * 1.1; const k = 1 - this.flick; tx = clamp(tx + Math.sin(k * TAU * 1.5) * this.dir * w * .32 * (1 - k * .4), 0, w); ty += Math.abs(Math.sin(k * TAU * 1.5)) * 60 * u; }
      if (this.shiver > 0) { this.shiver -= dt; tx += Math.sin(this.t * 52) * 34 * u; ty += Math.sin(this.t * 41) * 12 * u; }
      const held = this.held; if (held) { held.t += dt; if ((held.up && held.t > .16) || held.t > (held.max || 1.5)) this.release(); }
      const n = Math.max(1, Math.ceil(dt * 180)), H = dt / n;
      for (let s = 0; s < n; s++) {
        let k = 82, c = 11.5; if (this.held) { tx = held.x + held.dx * .5 + Math.sin(this.t * 60) * 4 * u; ty = held.y + held.dy * .5; k = 700; c = 42; }
        const ax = (tx - this.x) * k - this.vx * c, ay = (ty - this.y) * k - this.vy * c; this.vx += ax * H; this.vy += ay * H; this.x += this.vx * H; this.y += this.vy * H; this.bend(H, clamp(ax, -30000 * u, 30000 * u), clamp(ay, -30000 * u, 30000 * u));
      }
      if (Math.abs(this.x - w / 2) > w * .07) this.sideTo = this.x < w / 2 ? 1 : -1; this.side = damp(this.side, this.sideTo, 2.6, dt); this.bx = damp(this.bx, clamp(lerp(w * .5, this.x, 1.32), -w * .06, w * 1.06), 3.2, dt); this.lx = damp(this.lx, clamp(this.vx * .016, -22 * u, 22 * u), 14, dt); this.ly = damp(this.ly, clamp(this.vy * .016, -22 * u, 22 * u), 14, dt);
      this.puff.step(dt); this.full = Math.min(1, this.full + dt * .34); this.breeze(dt); this.dragonfly(dt); this.fx.update(dt);
      const sp = Math.hypot(this.vx, this.vy); if (sp > 1500 * u && this.t - (this.swish || 0) > .3) { this.swish = this.t; CT.sfx.rustle(this.x / w, clamp(sp / (4200 * u), .15, .5)); }
    }
    /* The spike is a chain of angles: each joint springs towards its parent's direction plus a
       little droop, and lags behind when the stem jerks. Angles cannot fold up the way points can. */
    bend(H, ax, ay) {
      const { n, u, seg, A, W } = this, cx = lerp(this.bx, this.x, .25), cy = lerp(this.h + 90 * u, this.y, .55);
      let a = Math.atan2(this.y - cy, this.x - cx), x = this.x, y = this.y; n[0] = x; n[1] = y;
      for (let i = 1; i < M; i++) {
        const f = i / M, k = lerp(620, 210, f), c = lerp(17, 8, f), droop = this.side * lerp(.03, .135, f);
        const pull = (ax * Math.sin(A[i]) - ay * Math.cos(A[i])) / u * .02;
        W[i] += (CT.wrapAngle(a + droop - A[i]) * k - W[i] * c + pull) * H; A[i] += W[i] * H;
        const d = clamp(CT.wrapAngle(A[i] - a), -.62, .62); A[i] = a + d; a = A[i]; x += Math.cos(a) * seg; y += Math.sin(a) * seg; n[i * 2] = x; n[i * 2 + 1] = y;
      }
    }
    breeze(dt) {
      const front = (this.t - this.gust) * 1.15;
      for (const L of this.layers) for (const g of L.list) {
        const p = g.x / this.w, wind = noise(p * 2.6 - this.t * .5, g.seed * .02 + L.depth) * .34 + .1, gu = front < 3 ? Math.exp(-(((p + .25 - front) * 3.4) ** 2)) * 1.25 : 0;
        g.v += ((wind + gu - g.b) * 34 - g.v * 4.6) * dt; g.b += g.v * dt;
      }
      if (front < 2.4 && !this.held) { const k = Math.exp(-(((this.x / this.w + .25 - front) * 3) ** 2)); this.vx += k * 3400 * this.u * dt; }
    }
    dragonfly(dt) {
      const f = this.fly, { u, w, h } = this, tip = { x: this.n[M * 2 - 2], y: this.n[M * 2 - 1] }; f.t += dt;
      if (f.perch) { f.x = tip.x; f.y = tip.y - 6 * u; f.a = damp(f.a, 0, 6, dt); if (f.t > f.len || Math.hypot(this.vx, this.vy) > 520 * u) { f.perch = false; f.t = 0; f.len = rand(3, 7); f.vy = -420 * u; } return; }
      if (!f.goal || Math.hypot(f.goal.x - f.x, f.goal.y - f.y) < 30 * u || chance(dt * .5)) f.goal = { x: rand(.08, .92) * w, y: rand(.08, .5) * h };
      const calm = Math.hypot(this.vx, this.vy) < 150 * u && f.t > f.len, gx = calm ? tip.x : f.goal.x, gy = calm ? tip.y - 6 * u : f.goal.y, dx = gx - f.x, dy = gy - f.y;
      f.vx += (dx * 9 - f.vx * 4.4) * dt; f.vy += (dy * 9 - f.vy * 4.4 + Math.sin(this.t * 7) * 200 * u) * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a = damp(f.a, clamp(f.vx / (900 * u), -.6, .6), 8, dt); if (calm && Math.hypot(dx, dy) < 12 * u) { f.perch = true; f.t = 0; f.len = rand(2.5, 6); }
    }
    draw(ctx) {
      const { u, h, S, n } = this; this.drawLayer(ctx, 0); this.fx.draw(ctx, true); this.drawLayer(ctx, 1);
      /* the big stem */
      const by = h + 90 * u, cx = lerp(this.bx, this.x, .25), cy = lerp(by, this.y, .55); ctx.lineCap = 'round'; ctx.strokeStyle = C.stemLo; ctx.lineWidth = 13 * u; ctx.beginPath(); ctx.moveTo(this.bx, by); ctx.quadraticCurveTo(cx, cy, this.x, this.y); ctx.stroke();
      ctx.strokeStyle = C.stem; ctx.lineWidth = 7.5 * u; ctx.beginPath(); ctx.moveTo(this.bx - 2 * u, by); ctx.quadraticCurveTo(cx - 2 * u, cy, this.x - 1 * u, this.y); ctx.stroke();
      const mx = lerp(lerp(this.bx, cx, .5), lerp(cx, this.x, .5), .5), my = lerp(lerp(by, cy, .5), lerp(cy, this.y, .5), .5), sw = this.lx * 2.4;
      for (const s of [-1, 1]) { ctx.fillStyle = s < 0 ? C.stem : C.stemLo; ctx.beginPath(); ctx.moveTo(mx, my + 34 * u); ctx.bezierCurveTo(mx + s * 40 * u, my - 60 * u, mx + s * 130 * u - sw, my - 90 * u, mx + s * 190 * u - sw * 2, my - 24 * u); ctx.bezierCurveTo(mx + s * 120 * u - sw, my - 60 * u, mx + s * 50 * u, my - 16 * u, mx, my + 34 * u); ctx.fill(); }
      const p = Array.from(n);
      if (this.kind === 'dandelion') { ctx.strokeStyle = C.stem; ctx.lineWidth = 10 * u; ctx.beginPath(); spline(ctx, p.slice(0, 10)); ctx.stroke(); CT.art.dandelion(ctx, p[8], p[9], 118 * S * (1 + this.puff.x * .06), this.full, this.lx, this.ly); }
      else CT.art.spike(ctx, p, S * (this.kind === 'susuki' ? 1.15 : 1.12), { lx: this.lx, ly: this.ly, puff: Math.max(-.4, this.puff.x), kind: this.kind });
      this.drawFly(ctx); this.drawLayer(ctx, 2); this.fx.draw(ctx);
    }
    drawLayer(ctx, i) {
      const L = this.layers[i], { u } = this, img = this.sprites[i]; ctx.fillStyle = L.color; ctx.beginPath(); const heads = [];
      for (const g of L.list) {
        const a = g.lean + g.b, tx = g.x + Math.sin(a) * g.l, ty = g.y - Math.cos(a) * g.l, cx = g.x + Math.sin(g.lean * .3) * g.l * .5, cy = g.y - g.l * .55, w = g.head ? g.w * .42 : g.w;
        ctx.moveTo(g.x - w, g.y + 30 * u); ctx.quadraticCurveTo(cx - w * .7, cy, tx, ty); ctx.quadraticCurveTo(cx + w * .7, cy, g.x + w, g.y + 30 * u); if (g.head) heads.push(tx, ty, Math.atan2(tx - cx, cy - ty) * 1.1 + g.b * .5, g.size);
      }
      ctx.fill();
      for (let k = 0; k < heads.length; k += 4) { const s = heads[k + 3] * u * 1.35; ctx.save(); ctx.translate(heads[k], heads[k + 1]); ctx.rotate(heads[k + 2]); ctx.drawImage(img, -75 * s, -288 * s, 150 * s, 330 * s); ctx.restore(); }
    }
    drawFly(ctx) {
      const f = this.fly, s = this.u * 1.1, b = f.perch ? Math.sin(this.t * 2) * .05 : Math.sin(this.t * 70) * .32; ctx.save(); ctx.translate(f.x, f.y); ctx.scale(s, s); ctx.rotate(f.a + .25);
      ctx.fillStyle = 'rgba(255,255,255,.74)'; for (const q of [-1, 1]) { ctx.beginPath(); ctx.ellipse(q * 33, -9, 35, 8, q * (-.14 + b), 0, TAU); ctx.ellipse(q * 30, 6, 31, 8, q * (.24 - b), 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#c9402f'; ctx.lineCap = 'round'; ctx.lineWidth = 7; line(ctx, 0, 8, 3, 62); oval(ctx, 0, 0, 7.5, 13, 0, '#a83226'); oval(ctx, 0, -14, 9, 7, 0, '#7c2219'); ctx.restore();
    }
  }
}
