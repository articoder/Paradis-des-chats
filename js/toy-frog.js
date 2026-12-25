/* A pond at night. Frogs leap between lily pads, croak, snap at fireflies and dive.
   With a mouse, the pointer is the brightest firefly and the lead frog follows it. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, seeded, noise, Spring, alpha, mix, spline, oval, line, FX, ease } = CT;
  const C = { sky0: '#152750', sky1: '#40639b', hill1: '#24406f', hill2: '#1b3260', water0: '#3a5e95', water1: '#1d3b6f', water2: '#132c57', moon: '#fbeebd', pad: '#4a9a72', padLo: '#2f7359', padHi: '#6cb88b', rim: '#8fcf9f', ring: '#a9c6e8', reed: '#0f2546', ink: '#fdf6dc', glow: '#f7f29a' };
  const FLAT = .46;
  const SKINS = [
    { body: '#b4da55', lo: '#8cb93c', belly: '#fbf4d2', sac: '#fdf3b4', cheek: '#f29a7a' },
    { body: '#f6cd4e', lo: '#dca72f', belly: '#fff6da', sac: '#fff0b8', cheek: '#ef8a63', spot: '#c98a22' },
    { body: '#7fd0dc', lo: '#53aebf', belly: '#fff3cf', sac: '#fdeeb0', cheek: '#f29a8a', spot: '#2f7f96' },
    { body: '#c9b06a', lo: '#a68c48', belly: '#f8ecc8', sac: '#f6e7b2', cheek: '#e08a68', spot: '#7f6630' },
  ];
  /* Two bones of a leg: where the knee goes when hip and foot are fixed. */
  const knee = (x0, y0, x1, y1, a, b, side) => { const dx = x1 - x0, dy = y1 - y0, d = clamp(Math.hypot(dx, dy), 1, a + b - .5), c = (a * a + d * d - b * b) / (2 * d), h = Math.sqrt(Math.max(0, a * a - c * c)), ux = dx / d, uy = dy / d; return [x0 + ux * c + uy * h * side, y0 + uy * c - ux * h * side]; };

  /* Origin: where the frog sits. air 0..1 opens the legs; vx, vy point along the flight. */
  CT.art.frog = (ctx, o = {}) => {
    const { skin = SKINS[0], air = 0, lx = 0, ly = 0, blink = 1, sac = 0, vx = 0, vy = -1, mouth = 0, breath = 0, happy = 0 } = o, tx = lx * 6, ty = ly * 4, up = air * 16;
    ctx.lineCap = ctx.lineJoin = 'round';
    const foot = (x, y, a, r, color) => { ctx.strokeStyle = color; ctx.lineWidth = r * .62; ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a + i * .52) * r * 1.7, y + Math.sin(a + i * .52) * r * 1.7); } ctx.stroke(); for (let i = -1; i <= 1; i++) oval(ctx, x + Math.cos(a + i * .52) * r * 1.75, y + Math.sin(a + i * .52) * r * 1.75, r * .42, r * .42, 0, color); };
    for (const s of [-1, 1]) {
      const hx = s * 34, hy = -20 - up, fx = lerp(s * 56, s * 26 - vx * 58, air), fy = lerp(1, 44 - vy * 14, air), [kx, ky] = knee(hx, hy, fx, fy, 42, 40, s);
      ctx.strokeStyle = skin.lo; ctx.lineWidth = 25; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.stroke(); ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke(); foot(fx, fy, lerp(s > 0 ? .25 : Math.PI - .25, Math.PI / 2 - s * .3, air), 9, skin.lo);
    }
    /* body and head in one soft pear */
    const b = 1 + breath * .018; ctx.beginPath(); spline(ctx, [-46 * b, -10, -50 * b, -38, -48, -66 - up * .4, -30, -88 - up, 0, -92 - up, 30, -88 - up, 48, -66 - up * .4, 50 * b, -38, 46 * b, -10, 24, 3, -24, 3], true); ctx.fillStyle = skin.body; ctx.fill();
    ctx.beginPath(); spline(ctx, [20, 3, 46 * b, -10, 50 * b, -38, 48, -66 - up * .4, 30, -88 - up, 38, -60, 37, -34, 30, -12], true); ctx.fillStyle = skin.lo; ctx.fill();
    if (skin.spot) for (const [x, y, r] of [[-36, -44, 5], [-41, -30, 3.6], [38, -48, 5], [42, -33, 3.6], [-12, -87, 4], [9, -88, 5]]) oval(ctx, x, y - up * .6, r, r * .8, 0, skin.spot);
    ctx.beginPath(); spline(ctx, [-30, -34, -17, -52, 0, -56, 17, -52, 30, -34, 27, -10, 12, 0, -12, 0, -27, -10], true); ctx.fillStyle = skin.belly; ctx.fill();
    /* eyes */
    for (const s of [-1, 1]) { const x = s * 27 + tx * .6, y = -91 - up + ty * .5; oval(ctx, x, y, 19, 18.5, 0, s > 0 ? skin.lo : skin.body); oval(ctx, x, y, 17, 17, 0, skin.body);
      if (happy) { ctx.strokeStyle = '#1c2a45'; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.arc(x, y + 5, 9, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); }
      else { oval(ctx, x + tx * .25, y, 13, Math.max(1, 13 * blink), 0, '#fffdf2'); if (blink > .25) { oval(ctx, x + lx * 4.6, y + ly * 4.4, 8.2, 8.8 * blink, 0, '#1c2a45'); oval(ctx, x + lx * 4.6 - 2.8, y + ly * 4.4 - 3.4, 2.8, 2.8, 0, '#fffdf2'); } } }
    /* throat, mouth, cheeks */
    if (sac > .02) { const r = 8 + sac * 25; oval(ctx, tx * .8, -47 - up + r * .62, r * 1.16, r, 0, skin.sac); oval(ctx, tx * .8 - r * .4, -47 - up + r * .3, r * .3, r * .22, -.5, 'rgba(255,255,255,.75)'); }
    const my = -61 - up + ty; oval(ctx, -36 + tx, my + 2, 8, 5, 0, alpha(skin.cheek, .7)); oval(ctx, 36 + tx, my + 2, 8, 5, 0, alpha(skin.cheek, .7));
    if (mouth > .05) { ctx.fillStyle = '#a63f48'; ctx.beginPath(); ctx.ellipse(tx, my + 1, 22, 5 + 13 * mouth, 0, 0, TAU); ctx.fill(); oval(ctx, tx, my + 7 + 5 * mouth, 13, 5 * mouth, 0, '#ee8d8d'); } else { ctx.strokeStyle = '#4c6b2c'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-27 + tx, my - 3); ctx.quadraticCurveTo(tx, my + 9, 27 + tx, my - 3); ctx.stroke(); }
    oval(ctx, -5 + tx * 1.2, my - 11, 1.8, 1.8, 0, '#4c6b2c'); oval(ctx, 5 + tx * 1.2, my - 11, 1.8, 1.8, 0, '#4c6b2c');
    /* arms */
    for (const s of [-1, 1]) { const x0 = s * 31, y0 = -34 - up, x1 = lerp(s * 25, s * 60 + vx * 14, air), y1 = lerp(1, -66 + vy * 10, air); ctx.strokeStyle = s > 0 ? skin.lo : skin.body; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(lerp(s * 40, s * 48, air), lerp(-16, -40, air), x1, y1); ctx.stroke(); foot(x1, y1, lerp(Math.PI / 2 - s * .3, -Math.PI / 2 + s * .7, air), 6.4, s > 0 ? skin.lo : skin.body); }
  };
  CT.art.pad = (ctx, r, a, o = {}) => {
    const g = .27, n = 40, edge = k => { ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .14, Math.sin(a) * r * .14 * FLAT); for (let i = 0; i <= n; i++) { const t = a + g + (TAU - g * 2) * i / n, w = 1 + Math.sin(t * 5 + a) * .018; ctx.lineTo(Math.cos(t) * r * k * w, Math.sin(t) * r * k * w * FLAT); } ctx.closePath(); };
    ctx.save(); ctx.translate(0, 7 * r / 120); edge(1); ctx.fillStyle = o.lo || C.padLo; ctx.fill(); ctx.restore(); edge(1); ctx.fillStyle = o.rim || C.rim; ctx.fill(); edge(.965); ctx.fillStyle = o.fill || C.pad; ctx.fill(); ctx.save(); ctx.clip(); oval(ctx, -r * .25, -r * .2 * FLAT, r * .78, r * .72 * FLAT, 0, alpha(o.hi || C.padHi, .42)); ctx.restore();
    ctx.strokeStyle = alpha(o.rim || C.rim, .7); ctx.lineWidth = r * .017; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 1; i < 9; i++) { const t = a + g + (TAU - g * 2) * i / 9; ctx.moveTo(Math.cos(t) * r * .1, Math.sin(t) * r * .1 * FLAT); ctx.lineTo(Math.cos(t) * r * .84, Math.sin(t) * r * .84 * FLAT); } ctx.stroke();
  };
  const lotus = (ctx, s, open = 1) => { ctx.save(); ctx.scale(s, s); const P = (a, l, w, c) => { ctx.save(); ctx.rotate(a * open); ctx.beginPath(); ctx.moveTo(0, 4); ctx.bezierCurveTo(-w, -l * .3, -w * .7, -l * .8, 0, -l); ctx.bezierCurveTo(w * .7, -l * .8, w, -l * .3, 0, 4); ctx.fillStyle = c; ctx.fill(); ctx.restore(); }; for (const a of [-1.12, 1.12]) P(a, 46, 15, '#e89aa8'); for (const a of [-.74, .74]) P(a, 54, 17, '#f3b6bf'); for (const a of [-.37, .37]) P(a, 60, 18, '#f9d0d3'); P(0, 62, 18, '#fde9e6'); ctx.restore(); };

  CT.toys.push({
    id: 'frog', name: '小青蛙', ground: '#1f3f76', ink: '#fdf6dc',
    keys: { catch: '被吓一跳', call: '呱呱叫', wiggle: '吐舌头', dash: '大跳', hide: '扑通潜水', swap: '换只青蛙' },
    tip: '鼠标是最亮的萤火虫，点哪里青蛙就跳到哪里',
    make: app => new FrogToy(app),
  });

  class Frog {
    constructor(i) { this.i = i; this.skin = i % SKINS.length; this.size = [1, .72, .8, .66][i]; this.x = this.y = this.z = 0; this.sq = new Spring(0, 420, 15); this.air = 0; this.state = 'sit'; this.t = 0; this.len = 1 + i; this.sac = 0; this.croak = 0; this.lx = this.ly = 0; this.blink = 1; this.nb = rand(1, 3); this.seed = rand(99); this.mouth = 0; this.dir = 0; this.tongue = null; this.wait = 0; }
    go(s, len = 1) { this.state = s; this.t = 0; this.len = len; }
  }

  class FrogToy {
    constructor(app) { this.app = app; this.fx = new FX(); this.frogs = [0, 1, 2, 3].map(i => new Frog(i)); this.pads = []; this.flies = []; this.t = 0; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, 'rgba(255,252,210,1)'); r.addColorStop(.13, 'rgba(250,246,160,.95)'); r.addColorStop(.2, 'rgba(240,238,130,.42)'); r.addColorStop(1, 'rgba(230,236,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 96, 96); this.glow = c; }
    resize(w, h, u) {
      const first = !this.w; this.w = w; this.h = h; this.u = u; this.S = 1.22 * u; this.hz = h * .2; const r = seeded(17), n = clamp(Math.round(w * h / (118000 * u * u)), 5, 13), pads = [];
      for (let i = 0; i < n; i++) { let best = null, bd = -1; for (let k = 0; k < 60; k++) { const x = lerp(.09, .91, r()) * w, y = lerp(.36, .9, r()) * h; let d = 1e9; for (const p of pads) d = Math.min(d, Math.hypot(p.bx - x, (p.by - y) * 1.75)); if (!i) d = -Math.hypot(x - w * .5, y - h * .62); if (best === null || d > bd) { bd = d; best = { bx: x, by: y }; } } const s = lerp(.74, 1.1, (best.by / h - .36) / .54); pads.push(Object.assign(best, { x: best.bx, y: best.by, s, r: lerp(108, 148, r()) * u * s, a: r() * TAU, dip: new Spring(0, 130, 6.5), tilt: new Spring(0, 90, 5), flower: i % 4 === 2 ? r() * .5 + .7 : 0, seed: r() * 50 })); }
      this.pads = pads.sort((a, b) => a.by - b.by); this.count = clamp(Math.round(n / 3.2), 2, 4); this.list = this.frogs.slice(0, this.count); const spots = this.pads.slice().sort((a, b) => Math.hypot(a.x - w / 2, a.y - h * .62) - Math.hypot(b.x - w / 2, b.y - h * .62)); this.list.forEach((f, i) => { f.pad = spots[i * 2 % spots.length]; if (f.state !== 'sit') f.go('sit', 1); f.z = 0; }); while (this.flies.length < 11) this.flies.push({ x: rand(w), y: rand(h * .1, h * .8), vx: 0, vy: 0, seed: rand(99), off: 0 }); if (first) this.enter();
    }
    enter() { this.fx.clear(); this.list.forEach((f, i) => { f.go('sit', 1.2 + i * .7); f.z = 0; f.air = 0; }); }
    paint(ctx) {
      const { w, h, u, hz } = this; let g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, C.sky0); g.addColorStop(1, C.sky1); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hz + 2); const mx = w * .74, my = h * .105, R = h * .062; this.moon = { x: mx, y: my, R }; const halo = ctx.createRadialGradient(mx, my, R * .9, mx, my, R * 3.2); halo.addColorStop(0, 'rgba(251,238,189,.26)'); halo.addColorStop(1, 'rgba(251,238,189,0)'); ctx.fillStyle = halo; ctx.fillRect(mx - R * 4, 0, R * 8, hz); oval(ctx, mx, my, R, R, 0, C.moon); const r = seeded(3); for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * hz * .8, s = (r() * 1.3 + .7) * u; if (Math.hypot(x - mx, y - my) > R * 1.7) oval(ctx, x, y, s, s, 0, 'rgba(253,246,220,.75)'); }
      const hill = (y, a, f, p, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, hz + 1); for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, hz * y - (Math.sin(x / (f * h) + p) * .5 + Math.sin(x / (f * h) * 2.7 + p * 2) * .22 + .5) * a * hz); ctx.lineTo(w + 24, hz + 1); ctx.fill(); }; hill(1, .42, .36, 2.1, C.hill1); hill(1.02, .22, .24, .4, C.hill2);
      g = ctx.createLinearGradient(0, hz, 0, h); g.addColorStop(0, C.water0); g.addColorStop(.22, '#2a4c84'); g.addColorStop(.6, C.water1); g.addColorStop(1, C.water2); ctx.fillStyle = g; ctx.fillRect(0, hz, w, h - hz);
      ctx.fillStyle = 'rgba(169,198,232,.16)'; for (let i = 0; i < 60; i++) { const k = r() ** 1.5, y = lerp(hz + 8 * u, h, k), l = lerp(30, 170, k) * u; ctx.beginPath(); ctx.roundRect(r() * w, y, l, lerp(1.6, 4.4, k) * u, 3 * u); ctx.fill(); }
    }
    ripple(x, y, k = 1, delay = 0) { const { u } = this, s = lerp(.7, 1.1, clamp(y / this.h)); for (let i = 0; i < 3; i++) this.fx.add({ kind: 'ring', x, y, r0: 12 * u * s, r1: (92 + i * 34) * u * s * k, flat: FLAT, width: (6 - i) * u * s, life: 1.15 + i * .25, delay: delay + i * .15, color: C.ring, alpha: .85, under: true }); }
    splash(x, y, k = 1) { this.ripple(x, y, k); this.fx.drops(x, y, { u: this.u, n: Math.round(12 * k), power: .8 * k, color: '#d8e8fb', onLand: (a, b) => { if (chance(.3)) this.fx.add({ kind: 'ring', x: a, y: b, r0: 3, r1: 22 * this.u, flat: FLAT, width: 3 * this.u, life: .5, color: C.ring, under: true }); } }); CT.sfx.splash({ at: x / this.w, v: k }); }
    padAt(x, y, k = 1) { let b = null, bd = 1e9; for (const p of this.pads) { const d = Math.hypot(p.x - x, (p.y - y) / FLAT) / p.r; if (d < k && d < bd) { bd = d; b = p; } } return b; }
    taken(p, f) { return this.list.some(o => o !== f && (o.dest === p || (o.pad === p && o.state !== 'swim'))); }
    nextPad(f, how, x, y) { let pool = this.pads.filter(p => p !== f.pad && !this.taken(p, f)); const d = (p, a, b) => Math.hypot(p.x - a, (p.y - b) * 1.5); if (how === 'near') pool.sort((a, b) => d(a, x, y) - d(b, x, y)); else if (how === 'far') pool.sort((a, b) => d(b, f.x, f.y) - d(a, f.x, f.y)); else if (how === 'away') { pool = pool.filter(p => d(p, x, y) > 260 * this.u); pool.sort((a, b) => d(a, f.x, f.y) - d(b, f.x, f.y)); pool = pool.slice(0, 3); return pick(pool) || this.pads[0]; } else { pool.sort((a, b) => d(a, f.x, f.y) - d(b, f.x, f.y)); return pick(pool.slice(0, 3)); } return pool[0]; }
    jump(f, x, y, pad = null, k = 1) {
      if (f.state === 'leap') return; const { u } = this, d = Math.hypot(x - f.x, y - f.y); f.x0 = f.x; f.y0 = f.y; f.x1 = x; f.y1 = y; f.dest = pad; if (f.pad && f.state === 'sit') { f.pad.dip.kick(230 * f.size); f.pad.tilt.kick(clamp((f.x1 - f.x0) / (400 * u), -1, 1) * 2.4); this.ripple(f.pad.x, f.pad.y, .9); } else this.splash(f.x, f.y, .5);
      f.high = (120 + d / u * .27) * u * k; f.go('leap', .4 + d / (2900 * u) * (k > 1 ? 1.1 : 1)); f.pad = null; CT.sfx.boing({ at: f.x / this.w, k: 1 / f.size }); f.sq.set(0); f.sq.kick(-5);
    }
    say(f, words, o) { this.fx.word(f.x + rand(-46, 46) * this.u, f.y - f.z - 175 * this.S * f.size, pick(words), Object.assign({ size: 58 * this.u, vy: -34 * this.u, ink: '#101f3f' }, o)); }
    sing(f, n = 2) { f.croak = n * .34; f.croakN = n; for (let i = 0; i < n; i++) CT.sfx.croak({ at: f.x / this.w, k: 1 / f.size, delay: i * .34 }); }
    startle(f, x, y, word = true) {
      const { u } = this; this.fx.burst(f.x, f.y - f.z - 60 * this.S * f.size, { u: u * 1.15, r: 88, n: 10, stars: 5 }); if (word) this.say(f, ['呱！', '哇呀', '扑通！']); CT.sfx.croak({ at: f.x / this.w, k: 1.35 / f.size, short: true }); f.mouth = 1; this.app.shake(3);
      if (f.state === 'leap') { f.x1 = lerp(f.x, f.x1, .4) + rand(-80, 80) * u; f.y1 = clamp(f.y1 + 60 * u, this.h * .34, this.h * .94); f.dest = null; return; } if (f.state === 'swim' || f.state === 'under') { this.dive(f, .7); return; } const p = this.nextPad(f, 'away', x, y); this.jump(f, p.x, p.y, p, 1.35);
    }
    dive(f, len) { f.go('under', len); f.z = 0; f.air = 0; this.splash(f.x, f.y, .6); f.pad = null; }
    paw(p) {
      const { u, S } = this; let best = null, bd = 1e9; for (const f of this.list) { if (f.state === 'under') continue; const d = Math.hypot(f.x - p.x, f.y - f.z - 52 * S * f.size - p.y) - p.r; if (d < 82 * S * f.size && d < bd) { bd = d; best = f; } } const pad = this.padAt(p.x, p.y);
      if (pad) { pad.dip.kick(260); pad.tilt.kick(clamp((p.x - pad.x) / pad.r, -1, 1) * 4); this.fx.paw(p.x, p.y, { size: 38 * u, color: '#d8f0cf', alpha: .55, flat: .7 }); this.ripple(pad.x, pad.y, 1.2); CT.sfx.drop({ at: p.x / this.w, f: 330, v: .5 }); } else if (p.y > this.hz) { this.splash(p.x, p.y, .85); CT.sfx.drop({ at: p.x / this.w, f: rand(420, 760), v: .7 }); } else { CT.sfx.twinkle(p.x / this.w); this.fx.burst(p.x, p.y, { u: u * .7, n: 6, stars: 3, star: C.moon }); }
      for (const q of this.flies) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 190 * u) { q.vx += dx / d * 620 * u; q.vy += dy / d * 620 * u; if (d < 60 * u) CT.sfx.twinkle(p.x / this.w); } }
      if (best) return this.startle(best, p.x, p.y); const f = this.list[0]; if (p.kind === 'mouse') { if (f.state === 'sit' || f.state === 'swim') { const to = this.padAt(p.x, p.y, 1.15); if (p.y > this.hz + 60 * u) this.jump(f, to && !this.taken(to, f) ? to.x : p.x, to && !this.taken(to, f) ? to.y : p.y, to && !this.taken(to, f) ? to : null); } }
      else for (const o of this.list) if (o.state === 'sit' && Math.hypot(o.x - p.x, o.y - p.y) < 300 * u && chance(.75)) { const q = this.nextPad(o, 'away', p.x, p.y); this.jump(o, q.x, q.y, q); }
    }
    pawMove(p) { if (p.y > this.hz && this.t - (this.drag || 0) > .09 && !this.padAt(p.x, p.y)) { this.drag = this.t; this.ripple(p.x, p.y, .5); } }
    pawUp() {}
    act(name) {
      const f = this.list[0], { u } = this;
      if (name === 'catch') this.startle(f, f.x, f.y);
      if (name === 'call') { this.sing(f, 3); this.say(f, ['呱、呱、呱']); this.list.slice(1).forEach((o, i) => this.fx.after(.7 + i * .34, () => this.sing(o, 2))); }
      if (name === 'wiggle') this.lick(f);
      if (name === 'dash') this.bolt(f);
      if (name === 'hide' && f.state === 'leap') { this.say(f, ['扑通！']); f.plunge = 1.7; f.again = false; if (f.dest) { const p = f.dest; f.x1 = p.x + (p.x > this.w / 2 ? -1 : 1) * p.r * 1.12; f.y1 = p.y + 26 * u; f.dest = null; } }
      else if (name === 'hide' && f.state !== 'under') { this.say(f, ['扑通！']); CT.sfx.drop({ at: f.x / this.w, f: 210, v: 1 }); const off = f.pad ? f.pad.r * 1.1 : 60 * u; if (f.state === 'sit') { f.plunge = 1.7; this.jump(f, f.x + (f.x > this.w / 2 ? -1 : 1) * off, f.y + 26 * u, null, .8); } else this.dive(f, 1.7); }
      if (name === 'swap') { f.skin = (f.skin + 1) % SKINS.length; f.sq.kick(6); this.fx.dust(f.x, f.y - 60 * this.S, { u, n: 10, color: '#fff7d2', size: 26, spread: 76 }); CT.sfx.pop(f.x / this.w, 1.2); }
    }
    /* The long jump. In the air already? Then it goes again the moment it lands. */
    bolt(f) { if (f.state === 'leap') { f.again = true; return; } if (f.state === 'under') f.go('swim', 5); const p = this.nextPad(f, 'far'); if (p) { this.jump(f, p.x, p.y, p, 1.5); this.say(f, ['跳——']); } }
    /* The tongue goes for the nearest firefly, or for the pointer when a person is driving. */
    lick(f) { if (f.tongue || (f.state !== 'sit' && f.state !== 'leap')) return; const mx = f.x, my = f.y - f.z - 62 * this.S * f.size; let q = null, bd = 470 * this.u; for (const o of this.flies) { if (o.off > 0) continue; const d = Math.hypot(o.x - mx, o.y - my); if (d < bd) { bd = d; q = o; } } const m = this.app.mouse, near = this.app.human && Math.hypot(m.x - mx, m.y - my) < 520 * this.u; f.tongue = { t: 0, fly: near ? null : q, x: near ? m.x : q ? q.x : mx + rand(-160, 160) * this.u, y: near ? m.y : q ? q.y : my - rand(120, 240) * this.u }; CT.sfx.tongue(f.x / this.w); }

    update(dt) {
      this.t += dt; const { u, w, h, app } = this, human = app.human;
      for (const p of this.pads) { p.dip.step(dt); p.tilt.step(dt); p.x = p.bx + noise(this.t * .12, p.seed) * 15 * u; p.y = p.by + noise(this.t * .1, p.seed + 9) * 8 * u; } for (const f of this.list) this.live(f, dt, human && f.i === 0);
      this.flies.forEach((q, i) => { q.off = Math.max(0, q.off - dt); const lead = human && i === 0; q.vx += (noise(this.t * .5, q.seed) * 330 * u - q.vx * 1.3 + (q.x < 60 ? 200 : q.x > w - 60 ? -200 : 0)) * dt; q.vy += (noise(this.t * .5, q.seed + 7) * 260 * u - q.vy * 1.3 + (q.y < h * .08 ? 160 : q.y > h * .82 ? -160 : 0)) * dt; if (lead) { q.x = damp(q.x, app.mouse.x, 16, dt); q.y = damp(q.y, app.mouse.y, 16, dt); q.off = 0; } else { q.x += q.vx * dt; q.y += q.vy * dt; } q.b = lead ? 1 : smooth(-.25, .5, Math.sin(this.t * .9 + q.seed * 7) + noise(this.t * .7, q.seed) * .5); });
      this.fx.update(dt);
    }
    live(f, dt, lead) {
      const { u, w, h, app, S } = this; f.t += dt; f.sq.step(dt); f.wait = Math.max(0, f.wait - dt); f.croak = Math.max(0, f.croak - dt); f.mouth = Math.max(0, f.mouth - dt * 2.4);
      const beat = f.croak > 0 ? Math.sin(((f.croakN * .34 - f.croak) % .34) / .34 * Math.PI) : 0; f.sac = damp(f.sac, beat, 26, dt); f.nb -= dt; if (f.nb < 0) f.nb = rand(1.6, 4.6); f.blink = f.nb < .14 ? Math.abs(f.nb / .07 - 1) : 1;
      let gx, gy; if (app.human) { gx = app.mouse.x; gy = app.mouse.y; } else if (this.last && this.t - this.last.t < 2) { gx = this.last.x; gy = this.last.y; } else { const q = this.flies[(f.i * 3 + (this.t / 4 | 0)) % this.flies.length]; gx = q.x; gy = q.y; } f.lx = damp(f.lx, clamp((gx - f.x) / (300 * u), -1, 1), 7, dt); f.ly = damp(f.ly, clamp((gy - f.y + 90 * S) / (300 * u), -1, 1), 7, dt);
      if (f.tongue) { f.tongue.t += dt; const k = f.tongue; if (k.t > .11 && k.fly && !k.got) { k.got = true; k.fly.off = 1.5; k.fly.x = rand(w); k.fly.y = -40; this.fx.burst(k.x, k.y, { u: u * .6, r: 50, n: 7, stars: 4, star: C.glow }); CT.sfx.twinkle(k.x / w); } if (k.t > .3) f.tongue = null; }
      if (f.state === 'leap') { const k = clamp(f.t / f.len); f.x = lerp(f.x0, f.dest ? f.dest.x : f.x1, k); f.y = lerp(f.y0, f.dest ? f.dest.y : f.y1, k); f.z = Math.sin(k * Math.PI) * f.high; f.air = smooth(0, .16, k) * (1 - smooth(.8, 1, k)); f.vx = clamp((f.x1 - f.x0) / (420 * u), -1, 1); f.vy = lerp(-1, 1, k); if (k >= 1) this.land(f); return; }
      f.air = damp(f.air, 0, 20, dt);
      if (f.state === 'under') { if (chance(dt * 9)) this.fx.add({ kind: 'ring', x: f.x + rand(-24, 24) * u, y: f.y + rand(-10, 10) * u, r0: 2, r1: rand(9, 20) * u, flat: FLAT + .2, width: 3 * u, life: .5, color: C.ring }); if (f.t > f.len) { f.go('swim', 5); this.ripple(f.x, f.y, .7); } return; }
      if (f.state === 'swim') { const p = f.goal && !this.taken(f.goal, f) ? f.goal : (f.goal = this.nextPad(f, 'near', lead ? app.mouse.x : f.x, lead ? app.mouse.y : f.y)); const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1, v = 190 * u * (.7 + .5 * Math.sin(f.t * 7)); f.x += dx / d * v * dt; f.y += dy / d * v * dt; if (this.t - (f.wk || 0) > .26) { f.wk = this.t; this.ripple(f.x, f.y, .42); } if (d < p.r * 1.35) { f.goal = null; this.jump(f, p.x, p.y, p, .7); } return; }
      f.x = f.pad.x; f.y = f.pad.y; f.z = 0; if (f.pad) f.y += f.pad.dip.x * u;
      if (lead) { if (f.wait || f.t < .22) return; const m = app.mouse, far = Math.hypot(m.x - f.x, (m.y - f.y + 60 * u) * 1.2); if (far > 210 * u) { const p = this.nextPad(f, 'near', m.x, m.y + 50 * u), now = Math.hypot(f.pad.x - m.x, (f.pad.y - m.y - 50 * u) * 1.5), then = p ? Math.hypot(p.x - m.x, (p.y - m.y - 50 * u) * 1.5) : 1e9; if (then < now - 40 * u) { this.jump(f, p.x, p.y, p); f.wait = .1; } } else if (chance(dt * .35)) this.lick(f); return; }
      if (f.t > f.len) { const r = Math.random(); f.t = 0; f.len = rand(.9, 3.2) * (app.human ? 2.4 : 1); if (r < .52 && !app.human) { const last = this.last && this.t - this.last.t < 10 ? this.last : null, p = last && chance(.45) ? this.nextPad(f, 'near', last.x + rand(-300, 300) * u, last.y + rand(-200, 200) * u) : this.nextPad(f, 'any'); if (p) this.jump(f, p.x, p.y, p); } else if (r < .74) this.sing(f, pick([1, 2, 2, 3])); else this.lick(f); }
    }
    land(f) {
      const { u } = this; f.z = 0; f.sq.set(0); f.sq.kick(8.5); if (f.dest) { const p = f.dest; f.pad = p; f.dest = null; f.x = p.x; f.y = p.y; f.go('sit', rand(.5, 2.4)); p.dip.kick(430 * f.size); p.tilt.kick(f.vx * 5); this.ripple(p.x, p.y, 1.35); this.fx.drops(p.x, p.y + p.r * .3, { u, n: 5, power: .5, color: '#d8e8fb' }); CT.sfx.pat(f.x / this.w); if (f.again) { f.again = false; this.bolt(f); } } else { f.again = false; this.splash(f.x, f.y, 1.25); CT.sfx.drop({ at: f.x / this.w, f: 180, v: 1 }); f.go('under', f.plunge || .7); f.plunge = 0; }
    }
    draw(ctx) {
      const { u, w, h, S, moon, hz } = this;
      /* the moon, broken up by the water */
      ctx.fillStyle = C.moon; for (let i = 0; i < 13; i++) { const k = i / 12, y = hz + (14 + i * 15 + i * i * 1.5) * u, l = moon.R * (1.75 - k * .9) * (.72 + .28 * Math.sin(this.t * 1.7 + i * 1.9)), x = moon.x + Math.sin(this.t * 1.1 + i * 1.3) * (4 + i * 1.6) * u; ctx.globalAlpha = .62 * (1 - k * .82); ctx.beginPath(); ctx.roundRect(x - l / 2, y, l, (5 + k * 4) * u, 5 * u); ctx.fill(); } ctx.globalAlpha = 1;
      this.fx.draw(ctx, true); const items = this.pads.map(p => ({ y: p.y - 20 * u, p })); for (const f of this.list) items.push({ y: f.y + (f.state === 'leap' ? 60 * u : 0), f }); items.sort((a, b) => a.y - b.y); for (const p of this.pads) this.drawPad(ctx, p); for (const { p, f } of items) { if (f) this.drawFrog(ctx, f); else if (p.flower) { ctx.save(); ctx.translate(p.x + Math.cos(p.a + 2.6) * p.r * .62, p.y + Math.sin(p.a + 2.6) * p.r * .3 + p.dip.x * u); ctx.rotate(p.tilt.x * .05 + Math.sin(this.t * .8 + p.seed) * .03); lotus(ctx, p.s * p.flower * 1.25 * u); ctx.restore(); } }
      for (const q of this.flies) { if (q.off > 0) continue; const s = (q === this.flies[0] && this.app.human ? 118 : 66) * u * (.75 + q.b * .35); ctx.globalAlpha = .16 + q.b * .84; ctx.drawImage(this.glow, q.x - s / 2, q.y - s / 2, s, s); } ctx.globalAlpha = 1; this.reeds(ctx); this.fx.draw(ctx);
    }
    drawPad(ctx, p) { const { u } = this; oval(ctx, p.x + 8 * u, p.y + 15 * u, p.r * 1.03, p.r * FLAT * 1.03, 0, 'rgba(7,20,46,.38)'); ctx.save(); ctx.translate(p.x, p.y + p.dip.x * u); ctx.rotate(p.tilt.x * .045); ctx.scale(1, 1 + clamp(p.dip.x * .003, -.1, .1)); CT.art.pad(ctx, p.r, p.a); ctx.restore(); }
    drawFrog(ctx, f) {
      const { u, S } = this, s = S * f.size * lerp(.84, 1.1, clamp((f.y / this.h - .3) / .6)), skin = SKINS[f.skin]; if (f.state === 'under') return;
      if (f.state === 'swim') { ctx.save(); ctx.translate(f.x, f.y + Math.sin(f.t * 7) * 3 * u); ctx.scale(s, s); ctx.beginPath(); ctx.rect(-90, -160, 180, 160); ctx.clip(); ctx.translate(0, 62); CT.art.frog(ctx, { skin, lx: f.lx, ly: f.ly, blink: f.blink }); ctx.restore(); ctx.strokeStyle = C.ring; ctx.lineWidth = 3.4 * u; oval(ctx, f.x, f.y, 56 * s, 13 * s); ctx.stroke(); return; }
      const k = 1 - clamp(f.z / (420 * u), 0, .6); oval(ctx, f.x + 5 * u, f.y + 3 * u, 60 * s * k, 17 * s * k, 0, `rgba(8,30,40,${.3 * k})`); const q = clamp(f.sq.x, -.32, .38), t = f.tongue;
      ctx.save(); ctx.translate(f.x, f.y - f.z); ctx.rotate((f.vx || 0) * f.air * .24 + (f.pad ? f.pad.tilt.x * .03 : 0)); ctx.scale(s * (1 + q * .6), s * (1 - q)); CT.art.frog(ctx, { skin, air: f.air, vx: f.vx || 0, vy: f.vy || -1, lx: f.lx, ly: f.ly, blink: f.blink, sac: f.sac, mouth: Math.max(f.mouth, t ? .7 : 0), breath: Math.sin(this.t * 3.4 + f.seed) }); ctx.restore();
      if (t) { const e = Math.sin(clamp(t.t / .3) * Math.PI), x0 = f.x + f.lx * 6 * s, y0 = f.y - f.z - 58 * s, x = lerp(x0, t.x, e), y = lerp(y0, t.y, e); ctx.strokeStyle = '#ee7f86'; ctx.lineCap = 'round'; ctx.lineWidth = 11 * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(lerp(x0, x, .5) + (y - y0) * .08, lerp(y0, y, .5) - (x - x0) * .08, x, y); ctx.stroke(); oval(ctx, x, y, 11 * s, 10 * s, 0, '#f39aa0'); }
    }
    reeds(ctx) {
      const { u, w, h } = this; for (const [side, n, seed] of [[0, 7, 4], [1, 6, 9]]) { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = side ? w - (r() * 150 - 24) * u : (r() * 170 - 24) * u, l = (170 + r() * 250) * u, b = noise(this.t * .35, i * 3 + seed) * .1 + (side ? -.09 : .09) * (r() + .3), tx = x + Math.sin(b) * l, ty = h + 20 * u - Math.cos(b) * l, cat = r() < .45; ctx.strokeStyle = ctx.fillStyle = C.reed; ctx.lineCap = 'round'; if (cat) { ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.moveTo(x, h + 20 * u); ctx.quadraticCurveTo(x, h - l * .5, tx, ty); ctx.stroke(); ctx.save(); ctx.translate(tx, ty); ctx.rotate(b * 1.6); ctx.beginPath(); ctx.roundRect(-9 * u, 4 * u, 18 * u, 78 * u, 9 * u); ctx.fill(); ctx.restore(); } else { ctx.beginPath(); ctx.moveTo(x - 11 * u, h + 20 * u); ctx.quadraticCurveTo(x - 9 * u, h - l * .5, tx, ty); ctx.quadraticCurveTo(x + 9 * u, h - l * .45, x + 11 * u, h + 20 * u); ctx.fill(); } } }
    }
  }
}
