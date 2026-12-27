/* How the cats of the back yard move and what they do all day. A cat always takes one posture, or is on
   its way to another; walking plants the paws one by one on the floor. What it does is written as a
   story told step by step (a generator), so that "go there, turn round, lie down" reads like that. */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, noise, ease, Spring, wrapAngle } = CT, { IX, LEG, Bones } = CT.catBones, P = CT.poses, S = CT.yardSet, MAP = CT.yardMap;
  /* in the yard everybody is a little larger than life */
  const BIG = 1.24, RAD = 180 / Math.PI, LEVEL = S.LEVEL, seen = deg => (deg + 36) / RAD;
  /* v: centimetres a second; f: steps a second; duty: the part of a step a paw stays down; off: when each paw begins (hind left, hind right, fore left, fore right) */
  const GAIT = { walk: { v: 42, f: 2.2, duty: .62, off: [0, .5, .25, .75], lift: 2.6, turn: 2.6 }, trot: { v: 96, f: 3.3, duty: .47, off: [0, .5, .5, 0], lift: 3.6, turn: 4 }, run: { v: 205, f: 3.8, duty: .3, off: [0, .1, .5, .6], lift: 5, turn: 6 }, creep: { v: 20, f: 1.4, duty: .7, off: [0, .5, .25, .75], lift: 1.8, turn: 2 } };
  /* postures in which the face is raised a little, towards whoever looks down into the yard */
  const UP = new Set([P.stand, P.sit, P.loaf, P.crouch, P.duck, P.tuck, P.wake]);
  class Cat {
    constructor(yard, id) {
      const def = CT.yardCats[id]; Object.assign(this, { yard, id, def, s: def.size * BIG, x: 0, y: LEVEL[1], z: 0, /* the floor it is on: 0 garden, 1 below, 2 upstairs */ lv: 1, h: 0, lift: 0, t: rand(60), dt: 1 / 60, v0: Float64Array.from(P.stand), v: Float64Array.from(P.stand), from: P.stand, to: P.stand, k: 1, dur: .4, rig: new Bones(), speed: 0, want: 0, aim: 0, turn: 0, g: GAIT.walk, phase: 0, afoot: false, grip: 0, tilt: 0, shut: 0, sleep: 0, yawn: 0, gaze: [0, 0], breath: 0, look: null, ly: new Spring(0, 130, 19), lp: new Spring(0, 130, 19), ears: [new Spring(0, 420, 13), new Spring(0, 420, 13)], ear: [0, 0], bow: 0, trail: 0, twitch: rand(1, 5), blinkAt: rand(1, 5), slow: 0, mood: .25, lick: 0, dip: 0, chew: 0, gape: 0, hunger: rand(.3, 1), wig: 0, kick: 0, bite: 0, mode: 'idle', warm: 1, flight: null });
      this.paws = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, y: 0, swing: false, fx: 0, fz: 0 }));
    }
    /* put down somewhere, already in a posture */
    set(x, z, deg, posture, y, lv = 1) { Object.assign(this, { x, z, lv, y: y ?? LEVEL[lv], h: seen(deg), aim: seen(deg), lift: 0, speed: 0, want: 0, afoot: false, grip: 0, k: 1, to: posture, from: posture }); this.v0.set(posture); this.v.set(posture); this.plant(); return this; }
    take(posture, dur = .45) { this.from = Float64Array.from(this.v0); this.to = posture; this.k = 0; this.dur = dur; if (posture !== P.stand) this.afoot = false; }
    home(i, out) { const k = LEG[i], c = Math.cos(this.h), s = Math.sin(this.h), x = P.stand[k] * this.s, z = P.stand[k + 2] * (i % 2 ? 1 : -1) * this.s; out[0] = this.x + c * x - s * z; out[1] = this.z + s * x + c * z; return out; }
    plant() { const o = []; this.paws.forEach((p, i) => { this.home(i, o); p.x = o[0]; p.z = o[1]; p.y = 0; p.swing = false; }); }
    vacate() { const p = this.spot; if (p && p.by === this) p.by = null; this.spot = null; }
    get asleep() { return this.v0[IX.shut] > .7 && this.v0[IX.sleep] > .4; }
    get lying() { return Math.abs(this.v0[IX.roll]) > 25 || this.v0[IX.hip] < 10.4; }
    far(o) { return Math.hypot(o.x - this.x, o.z - this.z); }

    /* ---------- one moment ---------- */
    update(dt) {
      this.dt = dt; this.t += dt; const { v0, v, t, s } = this; if (this.flight && this.flight.next().done) this.flight = null; if (this.later && !this.air) { const [g, m] = this.later; this.later = null; this.tell(g, m); } if (this.story) { const g = this.story; if (g.next().done && this.story === g) this.story = null; } if (!this.air && this.lift > 0 && !this.held_) this.lift = Math.max(0, this.lift - 90 * dt);
      this.k = Math.min(1, this.k + dt / this.dur); const e = ease.inOut(this.k); for (let i = 0; i < v0.length; i++) v[i] = v0[i] = this.from[i] + (this.to[i] - this.from[i]) * e;
      this.walk(dt);
      const add = (k, x) => { v[IX[k]] += x; }, awake = 1 - clamp(v0[IX.shut] * v0[IX.sleep] * 1.6), G = this.g;
      if (this.grip > .01 && this.speed > 2) { const w = this.grip * clamp(this.speed / G.v), a = this.phase * TAU; if (G === GAIT.run) { /* the back is round when the paws come together and straight when they reach out; the head stays level */ const bend = 13 + 30 * Math.sin(a + 2.5), lean = 7 * Math.cos(a - .6); add('flex', bend * w); add('pitch', lean * w); add('up', (1.7 * Math.cos(a * 2 - 4.4) + .4) * w); add('nk', (bend / 2 - lean - 42) * w); add('tp', -10 * w); add('tc', -34 * w); } else { const q = G === GAIT.trot ? 1.1 : .5; add('up', -Math.cos(a * 2) * q * w); add('pitch', Math.sin(a * 2) * 1.2 * w); add('roll', Math.sin(a) * 2.4 * w); add('nk', (G === GAIT.creep ? -44 : -10) * w); add('hip', (G === GAIT.creep ? -4.5 : 0) * w); add('tp', (G === GAIT.creep ? -34 : 24) * w); add('tc', (G === GAIT.creep ? -44 : 0) * w); } add('side', clamp(this.turn * 13, -34, 34) * w); }
      if (this.tilt) add('pitch', this.tilt);
      /* under the table there is no room for a raised head */
      { const T = S.KOT, c = Math.cos(this.h) * s, q = Math.sin(this.h) * s, in_ = (d, m) => Math.abs(this.x + c * d - T.x) < m && Math.abs(this.z + q * d - T.z) < m, on_ = this.to === P.stand && this.z < 24 && this.lv === 1, low = on_ && (in_(0, 56) || in_(32, 56));
        this.bow = damp(this.bow, low ? 1 : 0, 11, dt); this.trail = damp(this.trail, low || on_ && in_(-32, 50) ? 1 : 0, 11, dt); const creep = G === GAIT.creep && this.speed > 2 ? this.grip * clamp(this.speed / G.v) : 0;
        if (this.bow > .01) { const b = this.bow, k = b * (1 - creep); add('hip', -5.2 * b - 4.5 * k); add('pitch', -9 * b); add('nk', -24 * b - 44 * k); add('flat', .9 * b); } if (this.trail > .01) { const b = this.trail; add('tp', -34 * b * (2 - creep)); add('tc', -40 * b * (2 - creep)); } }
      /* breath, tail, ears and eyelids go on by themselves */
      const deep = lerp(1, 1.7, 1 - awake); this.breath = Math.sin(t * lerp(3.1, 1.9, 1 - awake)) * .24 * deep; const m = this.mood * awake; add('ts', Math.sin(t * (1.1 + m * 2.4)) * (7 + 26 * m) + noise(t * .6, 3) * 22 * m); add('ty', Math.sin(t * (1.1 + m * 2.4) - .9) * (4 + 14 * m));
      if (this.wig) { add('oz', Math.sin(t * 21) * 1.5 * this.wig); add('roll', Math.sin(t * 21) * 4 * this.wig); add('side', Math.sin(t * 21 + 1) * 9 * this.wig); }
      if (this.knead) for (const [l, q] of [['fl', 0], ['fr', Math.PI]]) add(l + 'y', Math.max(0, Math.sin(t * 5.4 + q)) * 2.6 * this.knead);
      if (this.lick) { const a = Math.sin(t * 13); add('hp', a * 7 * this.lick); add('nk', a * 3 * this.lick); }
      if (this.kick) { const a = Math.sin(t * 27), b = Math.sin(t * 27 + 2.4); for (const [l, q] of [['hl', a], ['hr_', b]]) { add(l + 'b', -2.6 * this.kick + q * 3.4 * this.kick); add(l + 'a', q * 2.6 * this.kick); } for (const [l, q] of [['fl', Math.sin(t * 15)], ['fr', Math.sin(t * 15 + 2)]]) { add(l + 'a', q * 2.4 * this.kick); add(l + 'b', q * 1.6 * this.kick); } add('hy', Math.sin(t * 11) * 9 * this.kick); if (this.kick > .5) { add('roll', Math.sin(t * 5.3) * 10); add('flex', Math.sin(t * 7.1) * 13); add('hr', Math.sin(t * 6.1) * 12); add('side', Math.sin(t * 3.7) * 12); } }
      if (this.bite) { add('hy', Math.sin(t * 17) * 12 * this.bite); add('hr', Math.sin(t * 13) * 14 * this.bite); add('nk', (Math.sin(t * 5.2) * 11 - 5) * this.bite); add('roll', Math.sin(t * 6.4) * 7 * this.bite); add('up', Math.abs(Math.sin(t * 5.2)) * 1.6 * this.bite); add('pitch', Math.sin(t * 5.2) * 5 * this.bite); add('fla', Math.sin(t * 9) * 2.4 * this.bite); add('fra', Math.sin(t * 9 + 2) * 2.4 * this.bite); }
      if (this.punch) { const q = Math.max(0, Math.sin(this.punch.t * TAU)), l = this.punch.leg; this.punch.t += dt * 4.2; v[IX[l + 'f']] = Math.max(v[IX[l + 'f']], q); add(l + 'a', q * 5); add(l + 'b', q * 3); if (this.punch.t > 1) this.punch = null; }
      /* the eyes go first and the head follows in short quick turns */
      let yaw = 0, rise = UP.has(this.to) ? .17 * awake : 0; if (this.look && awake > .5 && v0[IX.level] > .5) { const c = this.rig.head, X = this.x + c[0] * s, Y = this.y + this.lift + c[1] * s, Z = this.z + c[2] * s, l = this.look.eye || this.look, dx = l.x - X, dz = l.z - Z, dy = (l.y ?? 0) - Y; yaw = clamp(wrapAngle(Math.atan2(dz, dx) - this.h), -1.35, 1.35); rise = clamp(Math.atan2(dy, Math.hypot(dx, dz)) + rise * .7, this.to === P.sit ? -.22 : -.5, .7); }
      this.ly.to = yaw; this.lp.to = rise; const Y = this.ly.step(dt), R = this.lp.step(dt); add('hy', Y * RAD); add('ny', Y * RAD * .45); add('hp', R * RAD * .8); add('nk', R * RAD * .3); this.gaze[0] = clamp((yaw - Y) * 2.4, -1, 1); this.gaze[1] = clamp((R - rise) * 2, -1, 1);
      this.twitch -= dt; if (this.twitch < 0) { this.twitch = rand(1.6, 6); pick(this.ears).kick(rand(4, 9)); } this.ear[0] = this.ears[0].step(dt); this.ear[1] = this.ears[1].step(dt);
      if (t > this.blinkAt) { this.blinkAt = t + rand(2.2, 6); this.blink0 = t; this.blinkFor = chance(.25) ? .7 : .17; } const b = clamp((t - (this.blink0 ?? -9)) / (this.blinkFor || .17)); this.shut = clamp(Math.max(v[IX.shut], smooth(0, .3, b) * (1 - smooth(.65, 1, b)))); this.sleep = clamp(v[IX.sleep]); this.yawn = clamp(v[IX.yawn]);
      this.warm = damp(this.warm, MAP.indoors(this.x, this.z, this.lv), 3, dt);
      this.rig.solve(v, this.h);
    }
    /* paws that stand stay where they are; the others swing to where the body will be when they come down */
    walk(dt) {
      const G = this.g, on_ = this.afoot && !this.air; const diff = wrapAngle(this.aim - this.h); this.turn = damp(this.turn, on_ ? clamp(diff * 7, -G.turn, G.turn) : 0, 14, dt); this.h += this.turn * dt; this.speed = damp(this.speed, on_ ? this.want : 0, G === GAIT.run ? 7 : 9, dt); const vx = Math.cos(this.h) * this.speed, vz = Math.sin(this.h) * this.speed; if (on_) { this.x += vx * dt; this.z += vz * dt; }
      if (!on_) { this.grip = damp(this.grip, 0, this.air ? 30 : 9, dt); if (this.grip < .01) this.grip = 0; return; } if (this.grip === 0) this.plant(); this.grip = damp(this.grip, 1, 16, dt); this.y = damp(this.y, this.spot && this.spot.jump ? this.spot.y : this.yard.height(this.x, this.z, this.lv), 16, dt);
      const o = []; let loose = 0; this.paws.forEach((p, i) => { this.home(i, o); loose = Math.max(loose, Math.hypot(p.x - o[0], p.z - o[1])); }); const going = this.speed > 3 || loose > 3.4 * this.s || Math.abs(this.turn) > .3; if (going) this.phase = (this.phase + dt * G.f * clamp(this.speed / G.v, .75, 1.15)) % 1;
      this.paws.forEach((p, i) => {
        const a = (this.phase + G.off[i]) % 1; if (!going) { p.y = damp(p.y, 0, 18, dt); if (p.swing) { this.home(i, o); p.x = damp(p.x, o[0], 14, dt); p.z = damp(p.z, o[1], 14, dt); if (p.y < .2) p.swing = false; } return; }
        if (a < G.duty) { if (p.swing) { p.swing = false; this.yard.step(this, p, i); } p.y = damp(p.y, 0, 40, dt); return; } if (!p.swing) { p.swing = true; p.fx = p.x; p.fz = p.z; }
        const u = (a - G.duty) / (1 - G.duty), lead = (G.duty * .5 + (1 - u) * (1 - G.duty)) / G.f, e = u * u * (3 - 2 * u); this.home(i, o); p.x = lerp(p.fx, o[0] + vx * lead, e); p.z = lerp(p.fz, o[1] + vz * lead, e); p.y = Math.sin(Math.PI * u) * G.lift * this.s;
      });
    }

    /* ---------- small things to do ---------- */
    /* a new story starts at once, or after the landing when the cat is in the air; a partner is let go, and if it is in the air it still comes down */
    tell(story, mode) { if (this.air) { this.later = [story, mode]; return this; } const m = this.mate; if (m) { this.mate = m.mate = null; m.still(); m.story = null; } this.still(); if (this.claim && this.claim !== this.spot && this.claim.by === this) this.claim.by = null; this.claim = this.goal = null; this.aside_ = false; if (mode) this.mode = mode; this.story = story; return this; }
    still() { this.dip = this.chew = this.gape = this.lick = this.wig = this.kick = this.bite = this.knead = 0; this.tilt = 0; this.want = 0; this.punch = null; this.held_ = false; }
    *wait(s) { for (let t = 0; t < s; t += this.dt) yield; }
    *be(posture, dur = .45, hold = 0) { this.take(posture, dur); yield* this.wait(dur + hold); }
    /* up on its feet, from whatever it was doing */
    *rise() { if (this.v0[IX.level] < .5 || Math.abs(this.v0[IX.roll]) > 25) { yield* this.be(P.loaf, .5); } if (this.to !== P.stand || this.k < 1) yield* this.be(P.stand, this.lying ? .5 : .28); this.afoot = true; }
    *face(h, near = .08) { if (!this.afoot) yield* this.rise(); this.aim = h; for (let i = 0; i < 160 && Math.abs(wrapAngle(h - this.h)) > near; i++) yield; }
    /* Along a line of places. Tells whether it got there; whoever is held up for a while gives up, so that another way can be looked for. */
    *along(pts, gait = 'walk', near = 5, end = true) {
      if (!this.afoot) yield* this.rise(); this.g = GAIT[gait]; const last = pts.length - 1; for (let i = 0; i <= last; i++) {
        const [px, pz] = pts[i], stop = end && i === last; let best = 1e9, wait = 0; for (let n = 0; n < 1400; n++) {
          const dx = px - this.x, dz = pz - this.z, d = Math.hypot(dx, dz); if (d < (i === last ? near : 15)) break; if (d < best - 2.5) { best = d; wait = 0; } else if ((wait += this.dt) > .9) { this.want = 0; return false; }
          this.aim = Math.atan2(dz, dx); const off = Math.abs(wrapAngle(this.aim - this.h)), G = this.g; if (gait === 'run' && this.speed > 110 && off < .5) { const o = this.over_(); if (o) { yield* this.leap(...o, { high: 14, set: 0, quick: true, land: P.land, soft: .01 }); this.take(P.stand, .12); this.afoot = true; this.speed = G.v * .8; continue; } }
          this.want = G.v * (stop ? clamp(d / (G.v * .3) + .16, 0, 1) : 1) * (off > 1.3 ? .1 : off > .6 ? .5 : 1); if (stop && d < 14 && off > 1.4) break; yield;
        }
      } if (end) this.want = 0; return true;
    }
    /* straight ahead, whatever may be in the way: under the table, for example */
    *go(x, z, gait = 'walk', near = 5) { yield* this.along([[x, z]], gait, near); }
    /* somebody lies in the way of a running cat: where to land after a jump over them */
    over_() { const c = Math.cos(this.h), q = Math.sin(this.h); for (const o of this.yard.cats) { if (o === this || o === this.mate || !o.lying || o.afoot || o.air || o.lv !== this.lv || Math.abs(o.y - this.y) > 9) continue; const dx = o.x - this.x, dz = o.z - this.z, d = dx * c + dz * q, w = Math.abs(dx * q - dz * c); if (d > 24 && d < 54 && w < 23) { const x = this.x + c * (d + 44), z = this.z + q * (d + 44); if (this.yard.clear(x, z, this.lv, [this, o]) > -8) return [x, z]; } } return null; }
    /* a jump: gather, fly, land on soft paws */
    *leap(x, z, o = {}) {
      const { set = .2, soft = .1 } = o, a = Math.atan2(z - this.z, x - this.x); if (Math.abs(wrapAngle(a - this.h)) > .3 && !o.quick) yield* this.face(a, .2); this.want = 0; if (set) yield* this.be(P.crouch, set); this.vacate(); this.air = true; this.afoot = false; this.flight = this.fly(x, z, o); while (this.air) yield; for (let t = 0; t < soft; t += this.dt) { this.tilt = damp(this.tilt, 0, 20, this.dt); yield; } this.tilt = 0;
    }
    /* The flight belongs to the cat and not to the story that asked for it: a cat comes down again even when the story is broken off halfway. */
    *fly(x, z, o) {
      const { lv = this.lv, y = LEVEL[lv], high = 9, land = P.crouch } = o, was = this.lv, hi = Math.max(was, lv), x0 = this.x, z0 = this.z, y0 = this.y + this.lift, d = Math.hypot(x - x0, z - z0), a = Math.atan2(z - z0, x - x0), top = Math.max(y0, y) + high * 1.7 + Math.abs(y - y0) * .3, T = o.time || .24 + d / 400 + Math.abs(y - y0) / 260, floor = () => (was === lv ? LEVEL[lv] : MAP.kind(this.x, this.z, hi) ? LEVEL[hi] : LEVEL[Math.min(was, lv)]);
      this.h = this.aim = d > 6 ? this.h + wrapAngle(a - this.h) : this.h; this.take(P.leap, .13); this.yard.hop(this); let down = false; for (let t = 0; ;) { t += this.dt; const u = Math.min(1, t / T); this.x = lerp(x0, x, u); this.z = lerp(z0, z, u); if (u > .5) this.lv = lv; const Y = (1 - u) ** 2 * y0 + 2 * u * (1 - u) * top + u * u * y, vy = 2 * ((1 - u) * (top - y0) + u * (y - top)) / T, g = Math.min(Y, o.y !== undefined && u > .6 ? y : u < .15 ? y0 : floor()); this.y = g; this.lift = Y - g; this.tilt = clamp(Math.atan2(vy, d / T) * RAD * .62, -38, 42); if (u > .6 && !down) { down = true; this.take(P.land, .15); } if (u >= 1) break; yield; }
      this.x = x; this.z = z; this.y = y; this.lv = lv; this.lift = 0; this.air = false; this.plant(); this.yard.thud(this); this.take(land, .09);
    }
    /* from one floor to another: over the edge of the veranda, by way of a block of stone, or up and down the stairs, two steps at a time */
    *cross({ kind, a, b, over }, back, gait) {
      const run = gait === 'run', to = back ? a : b, up = to[2] > this.lv; if (kind === 'edge') yield* this.leap(to[0] + rand(-5, 5), to[1], { lv: to[2], high: up ? 8 : 5, set: run ? .07 : up ? .26 : .18, quick: run });
      else if (kind === 'stone') { yield* this.leap(over[0] + rand(-6, 6), over[1], { y: over[2], high: up ? 6 : 3, set: run ? .06 : .2, quick: run }); yield* this.leap(to[0] + rand(-5, 5), to[1], { lv: to[2], high: up ? 6 : 4, set: run ? .05 : .16, quick: run }); }
      else yield* this.stairs(up, run);
      this.take(P.stand, .2); this.afoot = true;
    }
    /* up or down the stairs, two steps at a time, from wherever on them the cat is */
    *stairs(up, run) {
      const { x0, x1, z, n } = S.STAIRS, link = MAP.links.find(l => l.kind === 'stairs'), on = this.onStairs, o = { high: 4, set: run ? .03 : .1, quick: true, soft: run ? .01 : .06 }; let i = on ? Math.floor((this.x - x0) / (x1 - x0) * n) : up ? -1 : n; for (i += up ? 2 : -2; i > 0 && i < n - 1; i += up ? 2 : -2) { const [x, q, y] = CT.yardPlaces.step(i); yield* this.leap(x, q + rand(-5, 5), { ...o, y, lv: up ? 1 : this.lv }); this.lv = 1; } const [x, q, lv] = up ? link.b : link.a; yield* this.leap(x, q, { ...o, lv }); this.take(P.stand, .2); this.afoot = true;
    }
    get onStairs() { const { x0, x1, z } = S.STAIRS; return this.lv === 1 && this.y > LEVEL[1] + 12 && this.x > x0 - 2 && this.x < x1 + 2 && Math.abs(this.z - z) < 34; }
    /* anywhere in house and garden, up and down on the way */
    *travel(x, z, gait = 'walk', near = 5, lv = this.lv) {
      yield* this.leave(); if (!this.afoot) yield* this.rise(); this.goal = { x, z, lv }; if (this.onStairs) yield* this.stairs(lv === 2, gait === 'run'); for (let tries = 0; tries < 6; tries++) {
        const legs = MAP.path(this.x, this.z, this.lv, x, z, lv, { r: 10, want: 20, soft: this.yard.blocks(this, gait === 'run'), dry: !!this.yard.raining }); if (!legs) break; /* nobody strolls across the whole house */ if (gait === 'walk' && legs.reduce((s, l) => s + (l.pts ? l.pts.reduce((a, p, i, q) => a + (i ? Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0), 0) : 150), 0) > 240) gait = 'trot'; let ok = true; for (let i = 0; i < legs.length && ok; i++) { const l = legs[i], end = i === legs.length - 1; if (l.pts) ok = yield* this.along(l.pts, gait, end ? near : 7, end || gait !== 'run'); else yield* this.cross(l.link, l.back, gait); } if (ok) break; yield;
      } this.want = 0; this.goal = null;
    }
    *watch(s) { const end = this.t + s; while (this.t < end) { this.look = this.yard.interest(this); yield* this.wait(rand(.9, 2.6)); } }
    *wash(rounds = 3) { yield* this.be(P.sit, .5); this.look = null; for (let i = 0; i < rounds; i++) { this.take(P.groom, .4); yield* this.wait(.4); this.lick = 1; yield* this.wait(rand(1.2, 2.1)); this.lick = 0; for (let j = 0; j < 2; j++) { yield* this.be(P.wipe, .28); yield* this.be(P.groom, .24); } } yield* this.be(P.sit, .4); }
    *yawns() { yield* this.be(P.stretch, .55, .75); yield* this.be(P.stand, .5); this.afoot = true; }
  }
  Object.assign(CT, { YardCat: Cat, yardGait: GAIT, yardSeen: seen });
}
