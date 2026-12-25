/* Whack-a-mole. Moles travel under the soil as a moving mound, then pop up at a hole.
   Cat: strike a mole or its mound. Mouse: the lead mole tunnels after the pointer and
   rises out of the nearest hole as the pointer comes closer. */
{
  const { TAU, clamp, lerp, inv, smooth, damp, rand, pick, chance, seeded, noise, Spring, mix, alpha, spline, oval, line, FX } = CT;
  const C = {
    ground: '#e9b63f', groundLo: '#dfa632', groundHi: '#f1c658', soil: '#b9793a', soilHi: '#cf9450', soilLo: '#9a6030', hole: '#3a2518', holeHi: '#6a432a',
    fur: '#35415f', furLo: '#28324b', furHi: '#46547a', cream: '#f3dfc4', nose: '#f0808a', ink: '#26324a', leaf: '#7f9440', leafLo: '#66792f',
  };

  const EDGE = [-59, 70, -62, 10, -56, -56, -36, -106, 0, -124, 36, -106, 56, -56, 62, 10, 59, 70];
  const SIDE = [59, 70, 62, 10, 56, -56, 36, -106, 8, -123, 30, -92, 41, -50, 44, 4, 42, 70];

  /* Origin is the centre of the hole; the body reaches about 124 units up. */
  CT.art.mole = (ctx, o = {}) => {
    const { lx = 0, ly = 0, eye = 'open', blink = 1, hat = 'none', mouth = 'smile', t = 0 } = o;
    ctx.beginPath(); spline(ctx, EDGE, true); ctx.fillStyle = C.fur; ctx.fill();
    ctx.beginPath(); spline(ctx, SIDE, true, .9); ctx.fillStyle = C.furLo; ctx.fill();
    const fx = lx * 7, fy = ly * 5;
    if (hat === 'towel') towel(ctx, fx, fy);
    /* cheeks, muzzle, whiskers */
    oval(ctx, -36 + fx * .8, -60 + fy, 10, 6.5, -.1, alpha('#ef8f86', .75)); oval(ctx, 36 + fx * .8, -60 + fy, 10, 6.5, .1, alpha('#ef8f86', .75));
    ctx.strokeStyle = alpha(C.cream, .85); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const y = -56 + i * 7 + fy, w = Math.sin(t * 9 + i) * 1.5;
      line(ctx, s * 27 + fx, y, s * (52 - i * 2) + fx, y - 6 + i * 6 + w);
    }
    oval(ctx, fx, -53 + fy, 29, 22, 0, C.cream);
    /* mouth */
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    if (mouth === 'open') { oval(ctx, fx, -42 + fy, 9, 9.5, 0, '#8c3440'); oval(ctx, fx, -37 + fy, 6, 4, 0, '#ee8d8d'); }
    else {
      ctx.beginPath(); ctx.moveTo(fx - 10, -47 + fy); ctx.quadraticCurveTo(fx - 5, -40 + fy, fx, -47 + fy); ctx.quadraticCurveTo(fx + 5, -40 + fy, fx + 10, -47 + fy); ctx.stroke();
      ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.roundRect(fx - 5.5, -44 + fy, 5, 8, 1.6); ctx.roundRect(fx + .8, -44 + fy, 5, 8, 1.6); ctx.fill();
    }
    /* nose */
    oval(ctx, fx * 1.35, -65 + fy * 1.2, 13.5, 10.5, 0, C.nose); oval(ctx, fx * 1.35 - 4, -68.5 + fy * 1.2, 4, 2.6, -.4, '#fbd3d2');
    /* eyes */
    for (const s of [-1, 1]) {
      const x = s * 23 + fx * 1.1, y = -86 + fy;
      if (eye === 'hit') {
        ctx.strokeStyle = C.cream; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.moveTo(x - s * 7, y - 7); ctx.lineTo(x + s * -(-5), y); ctx.lineTo(x - s * 7, y + 7); ctx.stroke();
      } else if (eye === 'happy') {
        ctx.strokeStyle = C.cream; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.arc(x, y + 3, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      } else {
        oval(ctx, x, y, 8.6, Math.max(1, 10.4 * blink), 0, '#fffdf6');
        if (blink > .3) { oval(ctx, x + lx * 3, y + ly * 3.2, 5.4, 6.2 * blink, 0, '#161d2c'); oval(ctx, x + lx * 3 - 1.9, y + ly * 3.2 - 2.4, 1.9, 1.9, 0, '#fffdf6'); }
      }
    }
    if (hat === 'helmet') helmet(ctx, fx); if (hat === 'leaf') leafHat(ctx, fx, t); if (hat === 'straw') straw(ctx, fx); if (hat === 'bump') bump(ctx);
  };
  const towel = (ctx, fx, fy) => {
    /* The burglar's tenugui: over the head, knotted under the chin. */
    ctx.fillStyle = '#fbf8ef'; ctx.beginPath(); spline(ctx, [-62, -38, -61, -72, -42, -114, 0, -131, 42, -114, 61, -72, 62, -38, 34, -24, -34, -24], true);
    ctx.fill();
    ctx.fillStyle = '#3f6ea5';
    for (const [x, y] of [[-47, -60], [-52, -44], [-42, -86], [-26, -110], [-4, -121], [20, -114], [39, -96], [48, -72], [53, -50], [-36, -101], [8, -110], [-13, -108], [30, -104], [47, -58], [-47, -73]]) { ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(fx * .5, -68 + fy, 42, 37, 0, 0, TAU); ctx.fillStyle = C.fur; ctx.fill();
    ctx.fillStyle = '#fbf8ef'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -27); ctx.quadraticCurveTo(s * 14, -40, s * 25, -30); ctx.quadraticCurveTo(s * 24, -16, 0, -25); ctx.fill(); }
    oval(ctx, 0, -27, 6, 5, 0, '#e8e4d8');
  };
  const helmet = (ctx, fx) => {
    ctx.save(); ctx.translate(0, -11); ctx.fillStyle = '#f7d24a'; ctx.beginPath(); ctx.moveTo(-49, -98); ctx.bezierCurveTo(-48, -152, 48, -152, 49, -98); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e3b62e'; ctx.beginPath(); ctx.moveTo(18, -135); ctx.bezierCurveTo(42, -130, 49, -116, 49, -98); ctx.lineTo(33, -98); ctx.bezierCurveTo(33, -114, 28, -126, 18, -135); ctx.fill();
    ctx.fillStyle = '#f7d24a'; ctx.beginPath(); ctx.roundRect(-57 + fx * .4, -102, 114, 10, 5); ctx.fill();
    ctx.fillStyle = '#3e8e62'; ctx.beginPath(); ctx.roundRect(-4 + fx, -130, 8, 24, 2); ctx.roundRect(-12 + fx, -122, 24, 8, 2); ctx.fill(); ctx.restore();
  };
  const leafHat = (ctx, fx, t) => {
    ctx.save(); ctx.translate(fx * .6, -120); ctx.rotate(-.18 + Math.sin(t * 3) * .05);
    ctx.fillStyle = '#7fa83f'; ctx.beginPath(); ctx.moveTo(-40, 2); ctx.bezierCurveTo(-24, -32, 22, -30, 44, -6); ctx.bezierCurveTo(18, 12, -18, 14, -40, 2); ctx.fill();
    ctx.strokeStyle = '#5d8130'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-44, 5); ctx.quadraticCurveTo(0, -10, 32, -7); ctx.stroke(); ctx.restore();
  };
  const straw = (ctx, fx) => {
    ctx.save(); ctx.translate(0, -10);
    oval(ctx, fx * .4, -103, 72, 15, 0, '#f3d27a'); oval(ctx, fx * .4 + 6, -100, 60, 9, 0, '#e2ba5c');
    ctx.fillStyle = '#f3d27a'; ctx.beginPath(); ctx.moveTo(-37, -105); ctx.bezierCurveTo(-36, -148, 36, -148, 37, -105); ctx.quadraticCurveTo(0, -96, -37, -105); ctx.fill();
    ctx.fillStyle = '#d2503f'; ctx.beginPath(); ctx.moveTo(-37.5, -105); ctx.lineTo(-36, -116); ctx.quadraticCurveTo(0, -107, 36, -116); ctx.lineTo(37.5, -105); ctx.quadraticCurveTo(0, -95, -37.5, -105); ctx.fill(); ctx.restore();
  };
  const bump = ctx => {
    oval(ctx, 14, -124, 15, 13, .2, '#f0a29a'); oval(ctx, 11, -129, 5, 3.4, -.3, '#fbd0c8');
    ctx.save(); ctx.translate(16, -121); ctx.rotate(.5); ctx.fillStyle = '#fbf3df'; ctx.beginPath(); ctx.roundRect(-14, -4, 28, 8, 4); ctx.roundRect(-4, -14, 8, 28, 4); ctx.fill(); ctx.restore();
  };

  CT.art.moleHole = ctx => {
    ctx.beginPath(); spline(ctx, [-100, 6, -88, -20, -52, -35, 0, -39, 54, -35, 90, -19, 101, 7, 84, 31, 40, 44, -8, 47, -58, 42, -89, 28], true); ctx.fillStyle = C.soil; ctx.fill();
    ctx.beginPath(); spline(ctx, [-88, -4, -76, -21, -46, -32, 0, -35, 48, -31, 78, -19, 88, -3, 60, -17, 0, -25, -60, -17], true); ctx.fillStyle = C.soilHi; ctx.fill();
    oval(ctx, 0, 0, 68, 26, 0, C.holeHi); oval(ctx, 0, 5, 65, 21.5, 0, C.hole);
    ctx.fillStyle = C.soilLo; for (const [x, y, r] of [[-78, 14, 5], [-50, 34, 4], [22, 38, 6], [70, 25, 4.5], [84, 2, 3.5]]) oval(ctx, x, y, r, r * .7, 0, C.soilLo);
  };
  const paws = (ctx, k) => {
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 45, 15 - k * 3); ctx.rotate(s * -.12);
      ctx.fillStyle = '#f4bda8'; ctx.beginPath(); ctx.roundRect(-17, -11, 34, 23, 11); ctx.fill();
      ctx.fillStyle = '#fff6e6'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 10 - 4, 8); ctx.quadraticCurveTo(i * 10, 22, i * 10 + 4, 8); ctx.fill(); }
      ctx.restore();
    }
  };

  const HATS = ['none', 'towel', 'helmet', 'leaf', 'straw'];

  class Mole {
    constructor(i) {
      this.i = i; this.rise = new Spring(0, 260, 17); this.sq = new Spring(0, 420, 15); this.tilt = new Spring(0, 160, 9);
      this.state = 'rest'; this.t = 0; this.len = rand(.3, 1.2) + i * .5; this.hat = pick(HATS); this.blink = 1; this.nextBlink = rand(1, 3);
      this.lx = this.ly = 0; this.x = this.y = 0; this.vx = this.vy = 0; this.seed = rand(99); this.crumb = 0; this.hurt = 0;
    }
    go(state, len = 9) { this.state = state; this.t = 0; this.len = len; }
  }

  CT.toys.push({
    id: 'mole', name: '打地鼠', ground: C.ground, ink: '#26324a',
    keys: { catch: '打中了', call: '吱吱叫', wiggle: '摇头晃脑', dash: '换个洞', hide: '缩回去', swap: '换顶帽子' },
    tip: '鼠标带着地鼠在土里钻，靠近洞口它就冒头',
    make: app => new MoleToy(app),
  });

  class MoleToy {
    constructor(app) { this.app = app; this.fx = new FX(); this.moles = []; this.holes = []; this.t = 0; this.ridges = []; }
    resize(w, h, u) {
      this.w = w; this.h = h; this.u = u; this.S = 1.34 * u;
      const cols = clamp(Math.round(w / (410 * u)), 2, 5), rows = clamp(Math.round(h / (330 * u)), 3, 4), r = seeded(7);
      const old = this.holes; this.holes = [];
      for (let j = 0; j < rows; j++) {
        const n = j % 2 ? cols - 1 : cols, k = rows === 1 ? 1 : j / (rows - 1);
        for (let i = 0; i < n; i++) this.holes.push({
          x: w * (i + .5 + (j % 2 ? .5 : 0)) / cols + (r() - .5) * 60 * u,
          y: lerp(h * .27, h * .865, k) + (r() - .5) * 34 * u, s: lerp(.84, 1.12, k),
        });
      }
      const count = clamp(Math.round(this.holes.length / 3.4), 2, 4);
      while (this.moles.length < count) this.moles.push(new Mole(this.moles.length));
      this.moles.length = count;
      this.moles.forEach((m, i) => {
        if (old.length !== this.holes.length || !m.hole) { m.hole = this.holes[(i * 5 + 2) % this.holes.length]; m.go('rest', .4 + i * .7); m.rise.set(0); }
        else m.hole = this.holes[old.indexOf(m.hole)] || this.holes[0];
        m.x = m.hole.x; m.y = m.hole.y;
      });
    }
    paint(ctx) {
      const { w, h, u } = this, r = seeded(41);
      ctx.fillStyle = C.ground; ctx.fillRect(0, 0, w, h);
      /* ploughed ridges, wider towards the viewer */
      for (let i = 0; i < 9; i++) {
        const k = i / 8, y = lerp(-.04, 1.02, k ** 1.25) * h, th = lerp(26, 92, k) * u, amp = lerp(8, 20, k) * u, ph = r() * 9;
        ctx.fillStyle = alpha(i % 2 ? C.groundHi : C.groundLo, i % 2 ? .5 : .55); ctx.beginPath(); const far = Math.ceil(w / 40) * 40 + 40;
        for (let x = -40; x <= far; x += 40) ctx.lineTo(x, y + Math.sin(x / (240 * u) + ph) * amp);
        for (let x = far; x >= -40; x -= 40) ctx.lineTo(x, y + th + Math.sin(x / (300 * u) + ph + .7) * amp * .8);
        ctx.fill();
      }
      /* tufts, seedlings and pebbles, kept clear of the holes */
      const free = (x, y, d) => this.holes.every(q => Math.hypot(q.x - x, (q.y - y) * 1.7) > d * u);
      for (let i = 0; i < 70; i++) {
        const x = r() * w, y = r() * h, s = lerp(.7, 1.25, y / h) * u, kind = r();
        if (!free(x, y, 215)) continue;
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        if (kind < .34) {
          ctx.strokeStyle = kind < .17 ? C.leaf : C.leafLo; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
          for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(j * 3, 0); ctx.quadraticCurveTo(j * 6, -14, j * 11, -24 + Math.abs(j) * 5); ctx.stroke(); }
        } else if (kind < .62) {
          ctx.strokeStyle = C.leafLo; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -12); ctx.stroke();
          oval(ctx, -9, -17, 11, 6, .5, C.leaf); oval(ctx, 9, -17, 11, 6, -.5, '#90a64a');
        } else { oval(ctx, 0, 3, 11, 6, 0, alpha('#7d5520', .25)); oval(ctx, 0, 0, 10, 7, 0, '#d8c08a'); oval(ctx, -3, -2, 4, 2.4, 0, '#ecdcb0'); }
        ctx.restore();
      }
      for (const q of this.holes) { ctx.save(); ctx.translate(q.x, q.y); ctx.scale(this.S * q.s, this.S * q.s); CT.art.moleHole(ctx); ctx.restore(); }
    }
    enter() { this.t = 0; this.fx.clear(); this.moles.forEach((m, i) => { m.go('rest', .35 + i * .8); m.rise.set(0); }); }
    lead() { return this.moles[0]; }
    nearest(x, y, not) {
      let best = null, bd = 1e9;
      for (const q of this.holes) { if (q === not) continue; const d = Math.hypot(q.x - x, q.y - 40 * this.u - y); if (d < bd) { bd = d; best = q; } }
      return [best, bd];
    }
    freeHole(m, near) {
      const taken = this.moles.filter(o => o !== m).map(o => o.dest || o.hole);
      let pool = this.holes.filter(q => q !== m.hole && !taken.includes(q));
      if (near) { pool.sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y)); pool = pool.slice(1, 4); }
      return pick(pool) || this.holes[0];
    }
    clods(x, y, n, p = 1) { this.fx.drops(x, y, { u: this.u, n, power: .62 * p, color: chance(.5) ? C.soil : C.soilLo, g: 1700 }); }

    /* ---- reactions ---- */
    hit(m, word = true) {
      const { u, S } = this, q = m.hole, up = m.rise.x, X = m.x, Y = m.state === 'tunnel' ? m.y - 14 * u : q.y - (up * 105) * S * q.s;
      this.fx.burst(X, Y, { u: u * 1.15, r: 74, n: 10, stars: 5 });
      if (word) this.fx.word(X + rand(-60, 60) * u, Y - 96 * u, pick(['咚！', '啪！', '哎呀', '砰！']), { size: 66 * u, vy: -40 * u });
      CT.sfx.bonk(X / this.w); CT.sfx.squeak({ at: X / this.w, f: rand(900, 1200), delay: .05 });
      for (const k of [-1, 1]) this.clods(X + k * 70 * S, m.state === 'tunnel' ? m.y : q.y + 8 * u, 4); this.app.shake(5);
      m.sq.x = .36; m.sq.v = -1; m.tilt.kick(rand(-6, 6)); m.hurt = 1;
      if (m.state === 'tunnel') { m.vx *= -.4; m.vy *= -.4; m.flat = 1; if (!this.app.human) m.dest = this.freeHole(m); }
      else m.go('hit', .95);
    }
    paw(p) {
      const { u, S } = this; let best = null, bd = 1e9;
      for (const m of this.moles) {
        const q = m.hole, under = m.state === 'tunnel', x = m.x, y = under ? m.y : q.y - m.rise.x * 66 * S * q.s;
        if (!under && m.rise.x < .16) continue;
        const d = Math.hypot(p.x - x, (p.y - y) * .85) - p.r;
        if (d < (under ? 74 : 92) * S && d < bd && m.state !== 'hit') { bd = d; best = m; }
      }
      this.fx.paw(p.x, p.y, { size: 40 * u, color: C.soilLo, alpha: .45 });
      if (best) return this.hit(best);
      CT.sfx.dust(p.x / this.w); this.fx.dust(p.x, p.y, { u, color: C.groundHi, n: 6, size: 17 });
      /* a near miss startles a mole that is showing */
      for (const m of this.moles) if (m.state === 'up' && Math.hypot(m.x - p.x, m.y - p.y) < 300 * u && chance(.5)) { m.sq.kick(-3); m.go('duck', .3); }
    }
    pawMove() {}
    pawUp() {}
    act(name) {
      const m = this.lead(), { u } = this, at = m.x / this.w;
      if (name === 'catch') { if (m.state !== 'tunnel' && m.rise.x < .5) { m.rise.set(.9); } this.hit(m); }
      if (name === 'call') { CT.sfx.squeak({ at, f: 1150 }); CT.sfx.squeak({ at, f: 1350, delay: .16 }); m.shout = .5; m.sq.kick(4); this.fx.word(m.x + 90 * u, m.y - 190 * u, '吱！', { size: 52 * u, vy: -30 * u }); if (m.rise.x < .3 && m.state !== 'tunnel') m.go('up', 1.6); }
      if (name === 'wiggle') { m.dance = 1.5; CT.sfx.pop(at, 1.3); if (m.state !== 'tunnel') m.go('up', 1.9); }
      if (name === 'dash') { m.dest = this.freeHole(m); m.boost = 1.4; m.forced = 2.2; if (m.state === 'tunnel') return; m.go('duck', .16); CT.sfx.whoosh(at, .7); }
      if (name === 'hide') { m.forced = 1.4; m.go('duck', 1.5); CT.sfx.pop(at, .6); }
      if (name === 'swap') { m.hat = HATS[(HATS.indexOf(m.hat) + 1) % HATS.length]; m.sq.kick(5); CT.sfx.pop(at, 1.6); this.fx.dust(m.x, m.y - 130 * this.S, { u, n: 6, color: '#fff7dc', size: 15 }); if (m.state !== 'tunnel') m.go('up', 1.8); }
    }

    /* ---- behaviour ---- */
    update(dt) {
      this.t += dt; const { u, app } = this, human = app.human;
      this.moles.forEach((m, i) => { m.t += dt; if (human && i === 0) this.drive(m, dt); else this.roam(m, dt, human); this.pose(m, dt); });
      for (const r of this.ridges) r.t += dt; this.ridges = this.ridges.filter(r => r.t < 1.5);
      this.fx.update(dt);
    }
    tunnel(m, tx, ty, dt, speed) {
      const { u } = this, dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1, sway = noise(this.t * 1.7, m.seed) * .7;
      const a = Math.atan2(dy, dx) + sway * smooth(60 * u, 260 * u, d), v = Math.min(speed * u, d * 9);
      m.vx = damp(m.vx, Math.cos(a) * v, 9, dt); m.vy = damp(m.vy, Math.sin(a) * v * .9, 9, dt); m.x += m.vx * dt; m.y += m.vy * dt;
      const sp = Math.hypot(m.vx, m.vy) * dt; m.crumb += sp;
      if (m.crumb > 26 * u) { m.crumb = 0; this.ridges.push({ x: m.x, y: m.y, t: 0, s: rand(.7, 1.1), k: rand(9) }); if (chance(.3)) this.clods(m.x, m.y, 1, .7); if (chance(.55)) CT.sfx.scratch(m.x / this.w, .5); }
      return d;
    }
    surface(m, q) { m.hole = q; m.x = q.x; m.y = q.y; m.dest = null; m.boost = 1; }
    roam(m, dt, human) {
      const q = m.hole;
      if (m.state === 'rest') {
        m.rise.to = 0; if (human) { m.len = m.t + rand(.4, 1.4); return; }
        if (m.t > m.len) { if (chance(.45)) { m.dest = this.freeHole(m, chance(.5) && this.last); m.go('tunnel'); } else m.go('peek', rand(.5, 1.1)); }
      } else if (m.state === 'peek') {
        m.rise.to = .4; if (m.t < dt * 1.5) { CT.sfx.pop(q.x / this.w, .8); this.clods(q.x, q.y - 6, 3, .6); }
        if (m.t > m.len) m.go(chance(.85) ? 'up' : 'duck', rand(1.3, 2.9));
      } else if (m.state === 'up') {
        if (m.rise.to < 1) { m.rise.to = 1; m.rise.kick(5); m.sq.kick(-3); CT.sfx.pop(q.x / this.w, 1); this.clods(q.x, q.y - 6, 6); }
        if (m.t > m.len) m.go('duck', .3);
      } else if (m.state === 'duck') {
        m.rise.to = 0; if (m.t > m.len) { if (m.dest || (chance(.65) && !human)) { m.dest = m.dest || this.freeHole(m); m.go('tunnel'); } else m.go('rest', rand(.3, 1)); }
      } else if (m.state === 'hit') {
        m.rise.to = m.t < .55 ? .95 : 0; if (m.t > m.len) { m.dest = this.freeHole(m); m.boost = 1.5; if (chance(.6)) m.hat = 'bump'; else m.hat = pick(HATS); m.go('tunnel'); }
      } else if (m.state === 'tunnel') {
        m.rise.to = 0; if (!m.dest) m.dest = this.freeHole(m);
        if (this.tunnel(m, m.dest.x, m.dest.y, dt, 620 * (m.boost || 1)) < 16 * this.u) { this.surface(m, m.dest); if (m.hat === 'bump' && chance(.5)) m.hat = pick(HATS); m.go('peek', rand(.25, .8)); }
      }
      if (m.state !== 'tunnel') { m.x = m.hole.x; m.y = m.hole.y; }
    }
    /* The pointer leads: far from a hole the mole tunnels, near one it rises with the pointer. */
    drive(m, dt) {
      const { u, app } = this, { x, y } = app.mouse;
      m.forced = Math.max(0, (m.forced || 0) - dt);
      if (m.state === 'hit') { m.rise.to = m.t < .5 ? .7 : 0; if (m.t > m.len) m.go('up', 0); return; }
      if (m.forced && m.dest) {
        m.rise.to = 0;
        if (m.state === 'duck' && m.t < m.len) return;
        m.state = 'tunnel'; if (this.tunnel(m, m.dest.x, m.dest.y, dt, 1100) < 18 * u) { this.surface(m, m.dest); m.forced = .8; m.go('up', 1); CT.sfx.pop(m.x / this.w, 1); this.clods(m.x, m.y, 6); m.rise.to = 1; m.rise.kick(6); }
        return;
      }
      if (m.forced) { if (m.state === 'duck') m.rise.to = m.t < .9 ? 0 : .3; return; }
      const [q, d] = this.nearest(x, y);
      if (m.state !== 'tunnel') {
        if (q === m.hole && d < 190 * u) {
          const want = smooth(190 * u, 70 * u, d); if (want > .5 && m.rise.to < .3) { CT.sfx.pop(m.x / this.w, 1); this.clods(m.x, m.y - 6, 6); m.sq.kick(-3); }
          m.rise.to = want; m.state = 'up';
        } else { m.rise.to = 0; if (m.rise.x < .12) { m.go('tunnel'); m.vx = m.vy = 0; } }
        m.x = m.hole.x; m.y = m.hole.y;
      } else {
        const near = d < 150 * u, tx = near ? q.x : x, ty = near ? q.y : y;
        if (this.tunnel(m, tx, ty, dt, 1500) < 16 * u && near) { this.surface(m, q); m.go('up', 1); m.rise.to = .05; }
      }
    }
    pose(m, dt) {
      const { u, app } = this;
      m.rise.k = m.rise.to < m.rise.x ? 340 : 230; m.rise.c = m.rise.to < m.rise.x ? 30 : 15; m.rise.step(dt); m.sq.step(dt);
      m.dance = Math.max(0, (m.dance || 0) - dt); m.shout = Math.max(0, (m.shout || 0) - dt); m.flat = damp(m.flat || 0, 0, 5, dt);
      m.tilt.to = m.dance ? Math.sin(this.t * 17) * .24 : noise(this.t * .8, m.seed) * .1; m.tilt.step(dt);
      m.nextBlink -= dt; if (m.nextBlink < 0) m.nextBlink = rand(1.4, 4); m.blink = m.nextBlink < .13 ? Math.abs(m.nextBlink / .065 - 1) : 1;
      let tx, ty;
      if (app.human) { tx = clamp((app.mouse.x - m.x) / (260 * u), -1, 1); ty = clamp((app.mouse.y - (m.y - 100 * u)) / (260 * u), -1, 1); }
      else if (this.last && this.t - this.last.t < 2.5) { tx = clamp((this.last.x - m.x) / (260 * u), -1, 1); ty = clamp((this.last.y - m.y) / (260 * u), -1, 1); }
      else { tx = clamp(noise(this.t * .9, m.seed + 5) * 2.6, -1, 1); ty = noise(this.t * .7, m.seed + 9) * .8; }
      m.lx = damp(m.lx, tx, 10, dt); m.ly = damp(m.ly, ty, 10, dt);
    }
    draw(ctx) {
      const { u, S } = this;
      for (const r of this.ridges) {
        const k = 1 - smooth(.5, 1.5, r.t), s = r.s * S * k * lerp(.84, 1.1, r.y / this.h);
        oval(ctx, r.x, r.y + 5 * s, 27 * s, 13 * s, 0, C.soilLo); oval(ctx, r.x, r.y, 26 * s, 12 * s, 0, C.soil); oval(ctx, r.x - 4 * s, r.y - 4 * s, 13 * s, 5 * s, r.k, C.soilHi);
      }
      this.fx.draw(ctx, true);
      const order = this.moles.slice().sort((a, b) => a.y - b.y);
      for (const m of order) m.state === 'tunnel' ? this.drawMound(ctx, m) : this.drawMole(ctx, m);
      this.fx.draw(ctx);
    }
    drawMound(ctx, m) {
      const s = this.S * lerp(.84, 1.12, m.y / this.h), sp = clamp(Math.hypot(m.vx, m.vy) / (700 * this.u), 0, 1), a = Math.atan2(m.vy, m.vx), up = (1 + Math.sin(this.t * 24) * .07 * sp) * (1 - m.flat * .55);
      ctx.save(); ctx.translate(m.x, m.y); ctx.scale(s, s);
      oval(ctx, 6, 10, 64, 27, 0, alpha('#8a5a1e', .3));
      ctx.beginPath(); spline(ctx, [-62, 10, -50, -14 * up, -22, -36 * up, 14, -39 * up, 44, -22 * up, 62, 8, 34, 24, -30, 25], true); ctx.fillStyle = C.soil; ctx.fill();
      ctx.beginPath(); spline(ctx, [-44, -10 * up, -20, -31 * up, 12, -34 * up, 36, -21 * up, 10, -20 * up, -18, -14 * up], true); ctx.fillStyle = C.soilHi; ctx.fill();
      ctx.strokeStyle = C.soilLo; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; const c = Math.cos(a) * 9 * sp, d = Math.sin(a) * 5 * sp;
      ctx.beginPath(); ctx.moveTo(2 + c, -30 * up + d); ctx.lineTo(-5 + c, -18 * up + d); ctx.lineTo(6 + c, -8 * up + d); ctx.lineTo(-2 + c, 6 + d); ctx.moveTo(-5 + c, -18 * up + d); ctx.lineTo(-22 + c, -9 * up + d); ctx.moveTo(6 + c, -8 * up + d); ctx.lineTo(25 + c, -3 * up + d); ctx.stroke();
      ctx.restore();
    }
    drawMole(ctx, m) {
      const q = m.hole, s = this.S * q.s, r = m.rise.x, sq = clamp(m.sq.x, -.35, .5); if (r < .015) return;
      ctx.save(); ctx.translate(q.x, q.y); ctx.scale(s, s);
      if (r > .3) { ctx.save(); ctx.beginPath(); ctx.rect(-150, 22, 400, 60); ctx.restore(); }
      ctx.save(); ctx.beginPath(); ctx.moveTo(-190, -330); ctx.lineTo(190, -330); ctx.lineTo(190, 5); ctx.lineTo(65, 5); ctx.ellipse(0, 5, 65, 21.5, 0, 0, Math.PI); ctx.lineTo(-190, 5); ctx.closePath(); ctx.clip();
      ctx.translate(0, 26 + (1 - r) * 142); ctx.rotate(m.tilt.x); ctx.scale(1 + sq * .55, 1 - sq);
      const stretch = clamp(m.rise.v * .012, -.12, .16); ctx.scale(1 - stretch * .6, 1 + stretch);
      const hurt = m.state === 'hit';
      CT.art.mole(ctx, { lx: m.lx, ly: m.ly, blink: m.blink, hat: m.hat, t: this.t + m.seed, eye: hurt ? 'hit' : m.dance ? 'happy' : 'open', mouth: hurt || m.shout || m.dance ? 'open' : 'smile' });
      ctx.restore();
      if (r > .55 && !hurt) { ctx.globalAlpha = smooth(.55, .8, r); paws(ctx, clamp(r, 0, 1.1)); ctx.globalAlpha = 1; }
      if (hurt) this.dizzy(ctx, m, r);
      ctx.restore();
    }
    dizzy(ctx, m, r) {
      const y = -118 * r * (1 - clamp(m.sq.x, -.3, .5)) - 8 + (1 - r) * 60, k = smooth(0, .15, m.t) * (1 - smooth(.7, .95, m.t));
      for (let i = 0; i < 4; i++) {
        const a = m.t * 7 + i * TAU / 4, z = Math.sin(a), s = (9 + z * 2.6) * k;
        ctx.save(); ctx.translate(Math.cos(a) * 52, y + z * 13); ctx.rotate(a); ctx.scale(s, s); ctx.fillStyle = i % 2 ? '#fffdf6' : '#ffd84a'; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = .35; ctx.lineJoin = 'round'; ctx.stroke(CT.starPath); ctx.fill(CT.starPath); ctx.restore();
      }
    }
  }
  CT.MoleToy = MoleToy;
}
