'use strict';
/* Shared maths, springs, drawing helpers and the cartoon effects used by every toy.
   Everything hangs off one global object so that the page also runs from a plain
   folder (file://), where ES modules are blocked. */
const CT = { toys: [], art: {}, /* the mark that build.mjs has put behind the address of this script; the pictures get the same */ mark: (document.currentScript.src.match(/\?.*/) || [''])[0] };
{
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const inv = (a, b, v) => clamp((v - a) / (b - a));
  const smooth = (a, b, v) => { const t = inv(a, b, v); return t * t * (3 - 2 * t); };
  /* Frame-rate independent approach: the same feel at 60 Hz and 120 Hz. */
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
  const wrapAngle = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
  const dampAngle = (a, b, rate, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-rate * dt));
  const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const pick = list => list[(Math.random() * list.length) | 0];
  const chance = p => Math.random() < p;
  const seeded = seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* Gradient noise, roughly -1..1. */
  const perm = new Uint8Array(512);
  { const r = seeded(20261225), p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
  const grad = (h, x, y) => ((h & 1) ? -x : x) + ((h & 2) ? -y : y);
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const noise = (x, y = 0) => {
    const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fade(fx), v = fade(fy);
    const a = perm[X & 255] + (Y & 255), b = perm[(X + 1) & 255] + (Y & 255);
    return lerp(
      lerp(grad(perm[a & 511], fx, fy), grad(perm[b & 511], fx - 1, fy), u),
      lerp(grad(perm[(a + 1) & 511], fx, fy - 1), grad(perm[(b + 1) & 511], fx - 1, fy - 1), u), v);
  };

  const ease = {
    out: t => 1 - (1 - t) ** 3,
    outQuint: t => 1 - (1 - t) ** 5,
    in: t => t * t * t,
    inOut: t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    outBack: (t, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
  };

  /* Damped spring. Fixed sub-steps keep stiff springs stable after a long frame. */
  class Spring {
    constructor(x = 0, k = 180, c = 14) { this.x = x; this.to = x; this.v = 0; this.k = k; this.c = c; }
    step(dt) {
      let n = Math.max(1, Math.ceil(dt * 240));
      const h = dt / n;
      while (n--) {
        this.v += ((this.to - this.x) * this.k - this.v * this.c) * h;
        this.x += this.v * h;
      }
      return this.x;
    }
    set(x) { this.x = this.to = x; this.v = 0; }
    kick(v) { this.v += v; }
  }

  /* A way from where something is to where it is wanted, as living things go it: it begins softly, is quickest half-way and
     comes to rest softly. If the aim changes meanwhile, it goes on from the place and the speed it has. `round`: angles, the
     short way round. */
  class Course {
    constructor(x = 0, round = false) { this.round = round; this.set(x); }
    set(x) { this.x = this.to = x; this.v = this.a = this.left = 0; this.began = 0; return x; }
    /* secs(d): how long a way of the length d takes; least: how far behind an aim it follows that moves on all the time. `began`: how long the way is that begins at this moment */
    step(to, dt, secs, least = .25, jump = .12) {
      if (!(dt > 0)) return this.x; const w = this.round ? wrapAngle : v => v, way = w(to - this.x), other = Math.abs(w(to - this.to)) > jump; this.to = to; this.began = other ? Math.abs(way) : 0;
      const T = this.left = Math.max(least, this.left - dt, other ? secs(Math.abs(way)) : 0); if (dt >= T) return this.set(to);
      const { v, a } = this, D = way - v * T - a * T * T / 2, V = -v - a * T, A = -a, p = (10 * D - 4 * V * T + A * T * T / 2) / T ** 3, q = (-15 * D + 7 * V * T - A * T * T) / T ** 4, r = (6 * D - 3 * V * T + A * T * T / 2) / T ** 5;
      this.x = w(this.x + dt * (v + dt * (a / 2 + dt * (p + dt * (q + dt * r))))); this.v = v + dt * (a + dt * (3 * p + dt * (4 * q + dt * 5 * r))); this.a = a + dt * (6 * p + dt * (12 * q + dt * 20 * r)); return this.x;
    }
  }

  /* A number that is followed exactly as long as it changes evenly. When it leaps, to another place or to another speed, the leap is not followed: it is made good softly afterwards. most: how much its speed may change within a second before that counts as a leap; rate: how quickly the rest melts away; round: angles, the short way round. */
  class Steady {
    constructor() { this.on = false; this.x = this.e = this.v = this.g = this.d = 0; }
    set(x) { this.on = true; this.x = x; this.e = this.v = this.g = this.d = 0; return x; }
    step(x, dt, most, rate, round) {
      if (!this.on) return this.set(x); if (!(dt > 0)) return this.x + this.e; const w = round ? wrapAngle : q => q, d = w(x - this.x) / dt, a = d - this.g;
      if (Math.abs(a) > most * dt) { if (Math.abs(d - this.d) <= most * dt) { this.v -= a; this.g = d; } else this.e = w(this.e - a * dt); } else this.g = d;
      this.d = d; this.x = x; const c = this.v + rate * this.e, E = Math.exp(-rate * dt); this.e = (this.e + c * dt) * E; this.v = (this.v - rate * c * dt) * E; return x + this.e;
    }
  }

  /* ---------- colour ---------- */
  const rgbCache = new Map();
  const rgb = hex => {
    let c = rgbCache.get(hex);
    if (!c) {
      const n = parseInt(hex.slice(1), 16);
      c = [n >> 16, (n >> 8) & 255, n & 255];
      rgbCache.set(hex, c);
    }
    return c;
  };
  const mix = (a, b, t) => {
    const p = rgb(a), q = rgb(b);
    return '#' + [0, 1, 2].map(i => Math.round(lerp(p[i], q[i], t)).toString(16).padStart(2, '0')).join('');
  };
  const alpha = (hex, a) => { const c = rgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

  /* ---------- paths ---------- */
  /* Smooth curve through points [x, y, x, y, ...] (Catmull-Rom turned into Béziers). */
  const spline = (ctx, p, closed = false, tension = 1) => {
    const n = p.length / 2, k = tension / 6;
    const at = closed ? i => ((i + n) % n) * 2 : i => clamp(i, 0, n - 1) * 2;
    ctx.moveTo(p[0], p[1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      ctx.bezierCurveTo(
        p[b] + (p[c] - p[a]) * k, p[b + 1] + (p[c + 1] - p[a + 1]) * k,
        p[c] - (p[d] - p[b]) * k, p[c + 1] - (p[d + 1] - p[b + 1]) * k,
        p[c], p[c + 1]);
    }
    if (closed) ctx.closePath();
  };
  const blob = (ctx, p, fill) => { ctx.beginPath(); spline(ctx, p, true); ctx.fillStyle = fill; ctx.fill(); };
  const oval = (ctx, x, y, rx, ry = rx, rot = 0, fill) => {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  };
  const line = (ctx, x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };

  const starPath = new Path2D();
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10 - TAU / 4, r = i % 2 ? .5 : 1;
    starPath[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  starPath.closePath();

  const pawPath = new Path2D();
  { const add = (x, y, rx, ry, r) => { const q = new Path2D(); q.ellipse(x, y, rx, ry, r, 0, TAU); pawPath.addPath(q); };
    add(-.66, -.18, .2, .28, -.45); add(-.25, -.62, .21, .3, -.12); add(.25, -.62, .21, .3, .12); add(.66, -.18, .2, .28, .45);
    const pad = new Path2D();
    pad.moveTo(0, -.2);
    pad.bezierCurveTo(.3, -.2, .36, .08, .52, .26); pad.bezierCurveTo(.7, .5, .5, .78, .24, .7);
    pad.bezierCurveTo(.1, .66, -.1, .66, -.24, .7); pad.bezierCurveTo(-.5, .78, -.7, .5, -.52, .26);
    pad.bezierCurveTo(-.36, .08, -.3, -.2, 0, -.2);
    pawPath.addPath(pad); }

  /* ---------- effects ---------- */
  const FONT = '"Chiron GoRound TC","Yuanti SC","Hiragino Maru Gothic ProN","PingFang SC",sans-serif';

  let mist = null;
  /* One pool of short-lived marks: sparks, dust, droplets, rings, paw prints, sound words. */
  class FX {
    constructor() { this.list = []; this.later = []; }
    clear() { this.list.length = 0; this.later.length = 0; }
    /* Something to do in a moment, counted in the toy's own time, so it never fires after the toy has gone. */
    after(delay, fn) { this.later.push({ t: delay, fn }); }
    add(o) {
      if (this.list.length > 420) this.list.splice(0, 60);
      this.list.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, t: 0, life: 1, size: 8, rot: 0, vr: 0, color: '#fff', kind: 'dot', delay: 0 }, o));
    }
    /* Manga-style impact: tapered strokes flying out, plus a few stars. */
    burst(x, y, o = {}) {
      const { u = 1, r = 60, n = 9, stars = 4, color = '#fffdf6', star = '#ffd84a' } = o, off = rand(TAU);
      for (let i = 0; i < n; i++) {
        const a = off + i * TAU / n + rand(-.12, .12);
        this.add({ kind: 'ray', x, y, rot: a, r0: r * .55 * u, len: r * rand(.55, .95) * u, size: rand(6, 9) * u, life: rand(.3, .42), color });
      }
      for (let i = 0; i < stars; i++) {
        const a = off + (i + .5) * TAU / stars + rand(-.3, .3), v = rand(240, 420) * u;
        this.add({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80 * u, g: 900 * u, drag: 1.6, size: rand(9, 15) * u, rot: rand(TAU), vr: rand(-8, 8), life: rand(.55, .85), color: star });
      }
    }
    dust(x, y, o = {}) {
      const { u = 1, n = 7, spread = 46, color = '#fff', lift = 40, size = 20 } = o;
      for (let i = 0; i < n; i++) {
        const a = rand(TAU);
        this.add({ kind: 'puff', x: x + Math.cos(a) * spread * .4 * u, y: y + Math.sin(a) * spread * .16 * u, vx: Math.cos(a) * spread * 2.6 * u, vy: Math.sin(a) * spread * .8 * u - lift * u, drag: 4.5, size: rand(.55, 1) * size * u, life: rand(.4, .75), color });
      }
    }
    drops(x, y, o = {}) {
      const { u = 1, n = 10, power = 1, color = '#fff', g = 1500, onLand } = o;
      for (let i = 0; i < n; i++) {
        const a = rand(TAU), v = rand(.35, 1) * 230 * power * u;
        this.add({ kind: 'drop', x, y, z: 0, vz: rand(.55, 1) * 560 * power * u, gz: g * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .75, size: rand(3.5, 8.5) * u * Math.min(1.2, .7 + power * .4), life: 3, color, onLand });
      }
    }
    ring(x, y, o = {}) {
      this.add(Object.assign({ kind: 'ring', x, y, r0: 6, r1: 90, flat: 1, width: 5, life: .7, under: true }, o));
    }
    paw(x, y, o = {}) {
      this.add(Object.assign({ kind: 'paw', x, y, size: 34, rot: rand(-.35, .35), life: 1.5, under: true, alpha: .5 }, o));
    }
    /* A sound written as a word, the way manga does it. */
    word(x, y, text, o = {}) {
      this.add(Object.assign({ kind: 'word', x, y, text, size: 54, rot: rand(-.22, .22), vy: -46, drag: 2.4, life: .85, color: '#fffdf6', ink: '#26324a' }, o));
    }
    update(dt) {
      if (this.later.length) { const due = []; this.later = this.later.filter(q => (q.t -= dt) > 0 || (due.push(q.fn), false)); for (const fn of due) fn(); }
      const L = this.list;
      let k = 0;
      for (let i = 0; i < L.length; i++) {
        const p = L[i];
        if (p.delay > 0) { p.delay -= dt; L[k++] = p; continue; }
        p.t += dt;
        if (p.t >= p.life) continue;
        const d = p.drag ? Math.exp(-p.drag * dt) : 1;
        p.vx *= d; p.vy = p.vy * d + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.gz) {
          p.vz -= p.gz * dt; p.z += p.vz * dt;
          if (p.z < 0) { if (p.onLand) p.onLand(p.x, p.y, p.size); continue; }
        }
        L[k++] = p;
      }
      L.length = k;
    }
    draw(ctx, under) {
      for (const p of this.list) {
        if (p.delay > 0 || !!p.under !== !!under) continue;
        const t = p.t / p.life;
        ctx.globalAlpha = 1;
        switch (p.kind) {
          case 'ray': {
            const e = ease.outQuint(t), a = p.r0 + p.len * e, b = a - p.len * .7 * (1 - t) - 1, w = p.size * (1 - t) * .5;
            const c = Math.cos(p.rot), s = Math.sin(p.rot);
            ctx.fillStyle = p.color; ctx.beginPath();
            ctx.moveTo(p.x + c * b, p.y + s * b);
            ctx.lineTo(p.x + c * a - s * w, p.y + s * a + c * w);
            ctx.arc(p.x + c * a, p.y + s * a, w, p.rot + TAU / 4, p.rot - TAU / 4, true);
            ctx.closePath(); ctx.fill();
            break;
          }
          case 'star': {
            const s = p.size * (t < .15 ? t / .15 : 1 - smooth(.6, 1, t));
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(s, s);
            ctx.fillStyle = ctx.strokeStyle = p.color; ctx.lineJoin = 'round'; ctx.lineWidth = .35;
            ctx.stroke(starPath); ctx.fill(starPath); ctx.restore();
            break;
          }
          case 'puff': {
            const s = p.size * Math.sin(Math.PI * Math.min(1, .25 + t * .75));
            oval(ctx, p.x, p.y, s, s, 0, p.color);
            break;
          }
          case 'drop': {
            const y = p.y - p.z, v = Math.hypot(p.vx, p.vz - p.vy) || 1, st = clamp(v / (520 * (p.size / 5)), 0, .9);
            if (p.shade !== 0) oval(ctx, p.x, p.y, p.size * .8, p.size * .45, 0, 'rgba(10,40,70,.16)');
            oval(ctx, p.x, y, p.size * (1 - st * .3), p.size * (1 + st * .7), Math.atan2(p.vx, p.vz - p.vy), p.color);
            break;
          }
          case 'ring': {
            const e = ease.out(t), r = lerp(p.r0, p.r1, e);
            ctx.globalAlpha = (p.alpha ?? 1) * (1 - t * t);
            ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(.4, p.width * (1 - t));
            oval(ctx, p.x, p.y, r, r * p.flat); ctx.stroke();
            break;
          }
          case 'paw': {
            const s = p.size * (t < .08 ? ease.out(t / .08) : 1);
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(s, s * (p.flat || 1));
            ctx.globalAlpha = p.alpha * (1 - smooth(.35, 1, t)); ctx.fillStyle = p.color; ctx.fill(pawPath); ctx.restore();
            break;
          }
          case 'word': {
            const s = t < .22 ? lerp(.3, 1, ease.outBack(t / .22, 2.4)) : 1 + (t - .22) * .06;
            ctx.save(); ctx.font = `800 ${p.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            /* the whole word stays on the screen, however near the edge it was said */
            const half = p.half || (p.half = ctx.measureText(p.text).width / 2), d = ctx.getTransform().a || 1, mx = half * 1.05 + p.size * .22, my = p.size * .78 + half * Math.abs(Math.sin(p.rot));
            ctx.translate(clamp(p.x, mx, Math.max(mx, ctx.canvas.width / d - mx)), clamp(p.y, my, ctx.canvas.height / d - my)); ctx.rotate(p.rot); ctx.scale(s, s);
            ctx.globalAlpha = 1 - smooth(.72, 1, t);
            ctx.lineJoin = 'round'; ctx.lineWidth = p.size * .2; ctx.strokeStyle = p.ink; ctx.strokeText(p.text, 0, 0);
            ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0); ctx.restore();
            break;
          }
          case 'fluff': {
            const s = p.size * (1 - smooth(.7, 1, t));
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.strokeStyle = p.color; ctx.lineWidth = s * .16; ctx.lineCap = 'round';
            ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(0, 0); ctx.lineTo(Math.sin(i * .5) * s, -Math.cos(i * .5) * s); }
            ctx.moveTo(0, 0); ctx.lineTo(0, s * .7); ctx.stroke(); ctx.restore();
            break;
          }
          case 'leaf': {
            const s = p.size * (1 - smooth(.8, 1, t));
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, .35 + .65 * Math.abs(Math.cos(p.t * 5 + p.vr)));
            ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * .75, s, 0); ctx.quadraticCurveTo(0, s * .75, -s, 0); ctx.fill(); ctx.restore();
            break;
          }
          case 'note': {
            const s = p.size, f = 1 - smooth(.55, 1, t);
            ctx.save(); ctx.translate(p.x + Math.sin(p.t * 7) * s * .3, p.y); ctx.globalAlpha = f; ctx.rotate(-.12);
            oval(ctx, 0, 0, s * .42, s * .32, -.4, p.color); ctx.strokeStyle = p.color; ctx.lineWidth = s * .13; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(s * .36, -s * .1); ctx.lineTo(s * .36, -s * 1.25); ctx.quadraticCurveTo(s * .5, -s * .85, s * .92, -s * .8); ctx.stroke(); ctx.restore();
            break;
          }
          case 'mist': {
            const s = p.size * (.45 + .75 * ease.out(t)); if (!mist) { mist = document.createElement('canvas'); mist.width = mist.height = 64; const x = mist.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
            ctx.globalAlpha = (p.alpha ?? 1) * (1 - t) ** 1.4; ctx.drawImage(mist, p.x - s, p.y - s, s * 2, s * 2);
            break;
          }
          case 'heart': {
            const s = p.size * (t < .2 ? ease.outBack(t / .2) : 1);
            ctx.save(); ctx.translate(p.x + Math.sin(p.t * 5 + p.rot * 9) * s * .4, p.y); ctx.rotate(p.rot); ctx.scale(s, s); ctx.globalAlpha = 1 - smooth(.6, 1, t); ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.moveTo(0, .9); ctx.bezierCurveTo(-1.5, -.1, -1, -1.1, -.45, -1); ctx.quadraticCurveTo(-.1, -.95, 0, -.5); ctx.quadraticCurveTo(.1, -.95, .45, -1); ctx.bezierCurveTo(1, -1.1, 1.5, -.1, 0, .9); ctx.fill(); ctx.restore();
            break;
          }
          case 'zed': {
            const s = p.size * (.5 + .5 * Math.min(1, t * 2.4)), a = s * .5;
            ctx.save(); ctx.translate(p.x + Math.sin(p.t * 2.2) * s * .3, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.min(1, t * 6) * (1 - smooth(.55, 1, t)); ctx.lineJoin = ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-a * .8, -a); ctx.lineTo(a * .8, -a); ctx.lineTo(-a * .8, a); ctx.lineTo(a * .8, a); ctx.strokeStyle = 'rgba(70,84,118,.75)'; ctx.lineWidth = s * .46; ctx.stroke(); ctx.strokeStyle = p.color; ctx.lineWidth = s * .22; ctx.stroke(); ctx.restore();
            break;
          }
          default: oval(ctx, p.x, p.y, p.size * (1 - t), p.size * (1 - t), 0, p.color);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  /* The invisible hand that plays with a toy when no person is driving it. It lures
     (drifts, trembles, waits), darts off, and drifts back to where the cat last struck. */
  class Hand {
    constructor() { this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.mode = 'drift'; this.t = 0; this.len = 1; this.seed = rand(100); this.tx = 0; this.ty = 0; this.interest = null; }
    area(x0, y0, x1, y1) { this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; }
    place(x, y) { this.x = this.tx = x; this.y = this.ty = y; this.vx = this.vy = 0; }
    go(mode, len) { this.mode = mode; this.len = len; this.t = 0; }
    aim(near) {
      const w = this.x1 - this.x0, h = this.y1 - this.y0;
      let x = this.x0 + rand(w), y = this.y0 + rand(h);
      if (near && this.interest) {
        const a = rand(TAU), d = rand(.18, .34) * Math.min(w, h);
        x = this.interest.x + Math.cos(a) * d; y = this.interest.y + Math.sin(a) * d;
      }
      this.tx = clamp(x, this.x0, this.x1); this.ty = clamp(y, this.y0, this.y1);
    }
    flee(x, y, d) {
      const a = Math.atan2(this.y - y, this.x - x) + rand(-.6, .6);
      this.tx = clamp(this.x + Math.cos(a) * d, this.x0, this.x1); this.ty = clamp(this.y + Math.sin(a) * d, this.y0, this.y1);
      if (Math.hypot(this.tx - this.x, this.ty - this.y) < d * .5) this.aim(false);
      this.interest = { x, y }; this.go('dash', rand(.45, .7));
    }
    update(dt, u) {
      this.t += dt; this.seed += dt;
      if (this.t > this.len) {
        const r = Math.random();
        if (this.mode === 'dash') this.go(r < .6 ? 'tremble' : 'wait', rand(.5, 1.3));
        else if (r < .3) { this.aim(chance(.6)); this.go('dash', rand(.5, .9)); }
        else if (r < .72) { this.aim(chance(.5)); this.go('drift', rand(1.6, 3.4)); }
        else if (r < .9) this.go('tremble', rand(.6, 1.2));
        else this.go('wait', rand(.4, .9));
      }
      let k = 0, c = 6, jx = 0, jy = 0;
      if (this.mode === 'drift') { k = 5; c = 4.2; jx = noise(this.seed * 1.3, 7) * 620 * u; jy = noise(this.seed * 1.3, 31) * 460 * u; }
      if (this.mode === 'dash') { k = 46; c = 11; }
      if (this.mode === 'tremble') { k = 30; c = 9; jx = Math.sin(this.seed * 46) * 2600 * u; jy = noise(this.seed * 6, 3) * 1200 * u; }
      if (this.mode === 'wait') { k = 14; c = 8; jy = Math.sin(this.seed * 3) * 90 * u; }
      this.vx += ((this.tx - this.x) * k - this.vx * c + jx) * dt; this.vy += ((this.ty - this.y) * k - this.vy * c + jy) * dt;
      this.x += this.vx * dt; this.y += this.vy * dt;
    }
  }

  Object.assign(CT, { TAU, clamp, lerp, inv, smooth, damp, wrapAngle, dampAngle, rand, pick, chance, seeded, noise, ease, Spring, Course, Steady, rgb, mix, alpha, spline, blob, oval, line, starPath, pawPath, FONT, FX, Hand });
}
