/* The family in the house of the cats: grandparents of both sides, the parents and a little girl of five. Here is how they get
   about, how they sit down and what their hands do; what each of them does at which hour stands in yard-days.js. Like the cats
   they follow stories that are told step by step (generators). */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, wrapAngle } = CT, S = CT.yardSet, V = CT.yardView, MAP = CT.yardMap, LEVEL = S.LEVEL, P = CT.dollPoses, [CS, , SN] = V.right, CF = V.up[1], SF = Math.sin(33 * Math.PI / 180), [NX, NY, NZ] = V.near, RAD = Math.PI / 180, F = LEVEL[1], U = LEVEL[2];
  const PEOPLE = CT.yardFamily = { grandpa: { name: '爷爷' }, grandma: { name: '奶奶' }, pop: { name: '外公' }, nana: { name: '外婆' }, dad: { name: '爸爸' }, mum: { name: '妈妈' }, girl: { name: '小女孩', small: true } };
  /* v: centimetres a second; f: how many times a second the same foot comes down; duty: the part of a step it stays there; lift: how high it is raised */
  const GAIT = { walk: { v: 66, f: 1, duty: .6, lift: 5 }, hurry: { v: 100, f: 1.36, duty: .55, lift: 6 }, run: { v: 160, f: 1.75, duty: .42, lift: 9 }, slow: { v: 40, f: .8, duty: .64, lift: 4 } }, SMALL = { walk: { v: 54, f: 1.55, duty: .58, lift: 4 }, hurry: { v: 92, f: 2.1, duty: .5, lift: 5 }, run: { v: 152, f: 2.7, duty: .4, lift: 7 }, slow: { v: 34, f: 1.2, duty: .62, lift: 3 } };
  /* the stairs, for those who take one step after the other */
  const T = S.STAIRS, WIDE = (T.x1 - T.x0) / T.n, HIGH = (U - F) / T.n, tread = x => F + clamp(Math.floor((x - T.x0) / WIDE) + 1, 0, T.n) * HIGH, stone = (x, z) => S.BLOCKS.some(([a, b, c, d]) => x > a - 1 && x < b + 1 && z > c - 1 && z < d + 1);
  /* Cushions and the round bed of the cats: one walks round them if there is room, and otherwise steps onto them. x, z, how wide and how high, the floor */
  const MATS = [...S.SEATS.map(([x, z]) => [x, z, 25, 7, 1]), ...S.PADS.map(([lv, x, z, h]) => [x, z, 24, h, lv]), [-356, -52, 28, 11, 1, true]], mat = (x, z, lv) => { if (lv) for (const [a, b, r, h, on, round] of MATS) if (on === lv && (round ? Math.hypot(x - a, z - b) < r : Math.abs(x - a) < r && Math.abs(z - b) < r)) return h; return 0; }, ROUND = MATS.map(([x, z, r, , lv]) => [x, z, r - 6, lv]);

  const SINK = { n: 0, m: 0, knot() { this.n++; }, net() {} };
  class Person {
    constructor(yard, id) {
      const def = PEOPLE[id]; Object.assign(this, { yard, id, def, s: 1, x: 0, y: F, z: 0, lv: 1, floor: F, h: Math.PI, aim: Math.PI, alpha: 0, gone: true, t: rand(60), dt: 1 / 60, speed: 0, want: 0, afoot: true, g: null, phase: rand(1), hold: {}, reach: [null, null], hands: [0, 1].map(() => ({ x: 0, y: 0, z: 0, k: 0, to: null, v: 10, on: 7 })), step_: { up: 0, roll: 0, nod: 0, arm: [[0, 0, 0], [0, 0, 0]], foot: [[0, 0, 0, 0], [0, 0, 0, 0]] }, tilt: 0, bow: 0, stoop: 0, gape: 0, shut: 0, swing: 0, talk: 0, hello: 0, sole: [true, true], seat: null, rail: null, goal: null, doing: null, story: null, light: null, tint: [1, 1, 1] }); this.gaits = def.small ? SMALL : GAIT; this.g = this.gaits.walk; this.doll = new CT.Doll(this);
    }
    get shoes() { return !this.lv && !this.seat; }
    far(o) { return Math.hypot(o.x - this.x, o.z - this.z); }
    get eye() { return (this.eye_ ||= { get x() { return this.p.x; }, get y() { return this.p.y + (this.p.seat ? 70 : 115) * this.p.doll.q; }, get z() { return this.p.z; }, p: this }); }

    /* ---------- one moment ---------- */
    update(dt) {
      this.dt = dt; this.t += dt; this.alpha = damp(this.alpha, this.gone ? 0 : 1, 7, dt); if (this.gone && this.alpha < .02) { this.alpha = 0; if (this.next) this.begin(); } if (this.story) { const g = this.story; if (g.next().done && this.story === g) this.story = null; }
      this.walk(dt); this.handle(dt); const { doll } = this;
      /* talking: the mouth goes, and the head a little with it */
      if (this.talk > 0) { this.talk -= dt; const q = Math.sin(this.t * 17) * Math.sin(this.t * 5.3 + 1); this.gape_ = q > .1 ? 1 : 0; this.nodding = Math.sin(this.t * 4.1) * 2.2; } else { this.gape_ = this.gape; this.nodding = 0; }
      const g = this.gape, b = this.bow; this.gape = this.gape_; this.bow = b + this.nodding; doll.update(dt); this.gape = g; this.bow = b;
    }
    /* Whoever walks puts one foot before the other. A foot that is down stays where it is while the body goes on, the other is carried forward; arms go against the legs. */
    walk(dt) {
      const G = this.g, on = this.afoot, W = this.step_, { doll } = this, d = wrapAngle(this.aim - this.h); this.h = wrapAngle(this.h + clamp(d * 8, -8, 8) * dt); if (!on && !this.rail) { this.speed = 0; } else if (!this.rail) this.speed = damp(this.speed, this.want, 9, dt);
      const way = this.drift ?? this.h, c = Math.cos(way), s = Math.sin(way), v = this.speed, pace = clamp(v / G.v, .7, 1.15), f = G.f * pace; const at = this.rail ? this.rail.at : on ? (x, z) => LEVEL[this.lv] + mat(x, z, this.lv) : null; if (on && !this.rail) { this.x += c * v * dt; this.z += s * v * dt; this.floor = this.y = damp(this.y, (at(this.x + c * 9, this.z + s * 9) + at(this.x - c * 9, this.z - s * 9)) / 2, 10, dt); }
      if (!(this.rail && this.rail.phase)) this.phase = (this.phase + (v > 2 ? f * dt : 0)) % 1; const L = v * G.duty / f, small = Math.min(1, L / (this.def.small ? 13 : 30)), m = doll.m, away = doll.back ? -1 : 1, leg = doll.high; let stand = 0;
      for (let i = 0; i < 2; i++) {
        const a = (this.phase + i * .5) % 1, Q = W.foot[i], down = a < G.duty; let e, up = 0, rot = 0; /* it touches the ground, and is heard */ if (down !== this.sole[i]) { this.sole[i] = down; if (down && v > 9 && !this.gone) this.yard.tread(this, v); } if (down) { e = L * (.5 - a / G.duty); stand = Math.max(stand, Math.abs(e)); if (at) up = at(this.x + c * e, this.z + s * e) - this.y; rot = small * .3 * smooth(.75, 1, a / G.duty); } else { const u = (a - G.duty) / (1 - G.duty); e = L * (smooth(0, 1, u) - .5); up = Math.sin(Math.PI * u) * G.lift * small; if (at) { const b = L / 2 + (1 - u) * v * (1 - G.duty) / f, o = b - v / f, y0 = at(this.x + c * o, this.z + s * o), y1 = at(this.x + c * b, this.z + s * b); up += lerp(y0, y1, smooth(.15, .7, u)) - this.y + (this.rail || y0 !== y1 ? 5 * Math.sin(Math.PI * u) : 0); } rot = small * (.42 * (1 - smooth(0, .45, u)) - .16 * smooth(.55, .95, u)); }
        const wx = c * e, wz = s * e; Q[0] = m * (wx * CS + wz * SN); Q[1] = -((wz * CS - wx * SN) * SF) + up * CF; Q[2] = NX * wx + NY * up + NZ * wz; Q[3] = rot * away;
        /* the hand on the other side */ const A = W.arm[1 - i], k = -e * .62, ax = c * k, az = s * k; A[0] = m * (ax * CS + az * SN); A[1] = -((az * CS - ax * SN) * SF) + Math.abs(k) * .16; A[2] = NX * ax + NZ * az;
      }
      W.up = this.rail ? 0 : -(leg - Math.sqrt(Math.max(0, leg * leg - stand * stand))) * CF * .8 + (G.duty < .5 ? Math.abs(Math.sin(this.phase * TAU)) * 3 * small : 0); W.roll = Math.sin(this.phase * TAU) * 1.5 * small; W.nod = 0;
    }
    /* hands move softly to where they are wanted; `to` is a place, or a function that tells the place at this moment */
    handle(dt) {
      for (const k in this.hold) { const q = this.hold[k]; if (q && q.to !== undefined) q.rot = damp(q.rot || 0, q.to, 9, dt); }
      if (this.hello > 0) { this.hello -= dt; const i = this.hold[0] || this.hold.both ? 1 : 0; if (!this.hold[1] || !i) { const H = this.hands[i]; if (!H.kept) { H.kept = { to: H.to, v: H.v }; H.v = 11; H.to = () => this.doll.front(10, 13 + Math.abs(Math.sin(this.t * 7)) * 3, (i ? -1 : 1) * (25 + Math.sin(this.t * 11) * 7)); } } if (this.hello <= 0) for (const H of this.hands) if (H.kept) { H.to = H.kept.to; H.v = H.kept.v; H.kept = null; } }
      for (let i = 0; i < 2; i++) { const H = this.hands[i], q = typeof H.to === 'function' ? H.to(this.t) : H.to; if (q) { if (H.k < .02) { H.x = q[0]; H.y = q[1]; H.z = q[2]; } else { H.x = damp(H.x, q[0], H.v, dt); H.y = damp(H.y, q[1], H.v, dt); H.z = damp(H.z, q[2], H.v, dt); } } H.k = damp(H.k, q ? 1 : 0, H.on, dt); if (H.k < .01) this.reach[i] = null; else { const r = this.reach[i] ||= [0, 0, 0, 0]; r[0] = H.x; r[1] = H.y; r[2] = H.z; r[3] = H.k; } }
    }
    hand(i, to = null, v = 10) { const H = this.hands[i]; if (H.kept) { H.kept.to = to; H.kept.v = v; } else { H.to = to; H.v = v; } }
    /* both hands at once */
    both(a, b, v) { this.hand(0, a, v); this.hand(1, b, v); }

    /* ---------- small things to do ---------- */
    tell(story) { this.still(); this.story = story; return this; }
    /* the next occupation, right in the middle of it, as if it had been going on for a while */
    begin() { const make = this.next; this.next = null; this.tell(null); this.seat = this.rail = null; this.gone = false; this.now = this.yard.mute = true; this.tell(make()); if (this.story.next().done) this.story = null; this.now = this.yard.mute = false; this.settle(); }
    /* everything at once where it is meant to be, without a movement: posture first, then the hands */
    settle() { const { doll } = this; doll.fresh = true; doll.update(0); for (const q of [doll.sway, doll.head, doll.nod, doll.stoop]) { q.x = q.to; q.v = 0; } doll.draw(SINK); for (const H of this.hands) { const q = typeof H.to === 'function' ? H.to(this.t) : H.to; H.k = q ? 1 : 0; if (q) [H.x, H.y, H.z] = q; } }
    still() { this.want = 0; this.drift = undefined; this.both(null, null); this.hold = {}; this.tilt = this.bow = this.stoop = this.gape = this.talk = this.swing = this.shut = 0; this.goal = null; if (this.done) { const f = this.done; this.done = null; f(); } }
    *wait(s) { for (let t = 0; t < s; t += this.dt) yield; }
    /* something that goes on for a while: `f` is asked at every moment, with the time since it began */
    *go_on(s, f) { for (let t = 0; t < s; t += this.dt) { if (f(t, this.dt) === false) return; yield; } }
    /* until the plan of the day says that it is time for something else */
    *keep(f) { for (;;) yield* f(); }
    pose(p, dur = .45) { this.doll.take(p, dur); return p; }
    *face(deg, near = .1) { this.aim = deg * RAD; if (this.now) { this.h = this.aim; return; } for (let i = 0; i < 120 && Math.abs(wrapAngle(this.aim - this.h)) > near; i++) yield; }
    *lookAt(o) { yield* this.face(Math.atan2(o.z - this.z, o.x - this.x) / RAD, .3); }
    *slide(x, z, y, time, deg) { const x0 = this.x, z0 = this.z, y0 = this.y; if (deg !== undefined) this.aim = deg * RAD; for (let t = 0; t < time;) { t += this.dt; const u = Math.min(1, t / time), e = u * u * (3 - 2 * u); this.x = lerp(x0, x, e); this.z = lerp(z0, z, e); this.y = lerp(y0, y, e); yield; } }
    /* Along a line of places. Tells whether it got there. */
    *along(pts, end = true) {
      const last = pts.length - 1; for (let i = 0; i <= last; i++) { const [px, pz] = pts[i], stop = end && i === last; let best = 1e9, held = 0; for (let n = 0; n < 2400; n++) {
        const dx = px - this.x, dz = pz - this.z, d = Math.hypot(dx, dz); if (d < (i === last ? 3 : 12)) break; if (d < best - 2) { best = d; held = 0; } else if ((held += this.dt) > 1) { this.want = 0; return false; } this.aim = Math.atan2(dz, dx); const off = Math.abs(wrapAngle(this.aim - this.h)), G = this.g; this.want = G.v * (stop ? clamp(d / (G.v * .35) + .2) : 1) * (off > 1.2 ? .12 : off > .6 ? .55 : 1); yield;
      } } if (end) this.want = 0; return true;
    }
    /* anywhere in house and garden */
    *go(x, z, lv = this.lv, { gait, deg } = {}) {
      if (this.now) { this.seat = null; this.rail = null; this.afoot = true; this.speed = 0; Object.assign(this, { x, z, lv, y: LEVEL[lv], floor: LEVEL[lv] }); this.doll.take(P.stand, 0); if (deg !== undefined) this.h = this.aim = deg * RAD; return true; }
      yield* this.up(); this.pose(P.stand, .4); this.g = this.gaits[gait || 'walk']; this.goal = { x, z, lv };
      /* somebody who changes their mind on the stairs or on the stone still has to get off them */
      if (this.onStairs) yield* this.stairs(lv === 2); else if (this.rail) { this.rail = null; this.lv = this.y > 22 ? 1 : 0; } let ok = this.lv === lv && this.far({ x, z }) < 4;
      /* a step or two to the side, without turning away from what one is doing */
      if (!ok && this.lv === lv && deg !== undefined && this.far({ x, z }) < 62 && MAP.sight(this.x, this.z, x, z, lv, 6, true)) { yield* this.face(deg, .3); this.g = this.gaits.slow; for (let n = 0; n < 300 && this.far({ x, z }) > 2; n++) { this.drift = Math.atan2(z - this.z, x - this.x); this.want = Math.min(this.g.v * .8, this.far({ x, z }) * 3 + 7); yield; } this.want = 0; this.drift = undefined; ok = true; }
      for (let tries = 0; tries < 4 && !ok; tries++) {
        const legs = MAP.path(this.x, this.z, this.lv, x, z, lv, { r: 13, want: 26, tall: true, soft: [...ROUND, ...this.yard.lying(this)], dry: this.yard.env.wet || this.yard.env.dark || this.yard.env.snow }); if (!legs) break; /* a long way is walked at a quicker pace */ if (!gait) { const far = legs.reduce((q, l) => q + (l.pts ? l.pts.reduce((a, p, i, k) => a + (i ? Math.hypot(p[0] - k[i - 1][0], p[1] - k[i - 1][1]) : 0), 0) : 200), 0); this.g = this.gaits[far > 420 ? 'hurry' : 'walk']; }
        ok = true; for (let i = 0; i < legs.length && ok; i++) { const l = legs[i]; if (l.pts) ok = yield* this.along(l.pts, i === legs.length - 1); else yield* this.cross(l.link, l.back); }
      }
      /* the last steps, to the place itself */ if (ok || this.lv === lv && this.far({ x, z }) < 60) { for (let n = 0; n < 200 && this.far({ x, z }) > 2.5; n++) { const d = this.far({ x, z }); this.aim = Math.atan2(z - this.z, x - this.x); this.want = Math.min(50, d * 3 + 8); if (Math.abs(wrapAngle(this.aim - this.h)) > .9) this.want = 4; yield; } this.want = 0; ok = true; } else yield* this.vanish(x, z, lv);
      this.goal = null; if (deg !== undefined) yield* this.face(deg); return ok;
    }
    /* there is no way: out of the picture here and into it again over there */
    *vanish(x, z, lv) { this.gone = true; yield* this.wait(.5); Object.assign(this, { x, z, lv, y: LEVEL[lv], floor: LEVEL[lv], rail: null, seat: null, afoot: true, speed: 0 }); this.pose(P.stand, 0); this.gone = false; yield* this.wait(.3); }
    *cross(link, back) {
      const a = back ? link.b : link.a, b = back ? link.a : link.b; yield* this.along([[a[0], a[1]]]); if (link.kind === 'stairs') return yield* this.stairs(b[2] === 2);
      /* by way of the block of stone: a step of twenty centimetres, and another */ const high = (x, z) => (stone(x, z) ? 20 : MAP.kind(x, z, 1) ? F : 0); this.rail = { at: high }; this.g = this.gaits.slow; const pts = [link.over, b]; for (const [x, z] of pts) { const d = Math.hypot(x - this.x, z - this.z), n = d / this.g.v, x0 = this.x, z0 = this.z; this.aim = Math.atan2(z - z0, x - x0); this.speed = this.g.v; for (let t = 0; t < n; t += this.dt) { const u = Math.min(1, t / n); this.x = lerp(x0, x, u); this.z = lerp(z0, z, u); this.y = damp(this.y, high(this.x, this.z), 9, this.dt); this.floor = high(this.x, this.z); if (this.lv !== b[2] && (b[2] ? this.y > 30 : this.y < 24)) this.lv = b[2]; yield; } } this.lv = b[2]; this.rail = null; this.g = this.gaits.walk;
    }
    /* one step after the other, a foot on each */
    *stairs(up) {
      const link = MAP.links.find(l => l.kind === 'stairs'), dir = up ? 1 : -1, [x1, z1, lv] = up ? link.b : link.a, G = this.g = { ...this.gaits.walk, v: this.def.small ? 36 : 43 }; this.want = 0; yield* this.face(up ? 0 : 180, .2); G.f = G.v / (2 * WIDE); this.rail = { at: x => tread(x), phase: true };
      while ((x1 - this.x) * dir > .5) { this.speed = G.v; this.x += dir * G.v * this.dt; this.z = damp(this.z, T.z, 5, this.dt); const c = (this.x - T.x0) / WIDE - .5; this.phase = ((dir * c / 2 + G.duty / 2) % 1 + 1) % 1; this.y = F + clamp(c + 1, 0, T.n) * HIGH; this.floor = tread(this.x); this.onStairs = true; yield; } this.onStairs = false; this.rail = null; this.lv = lv; this.speed = G.v; this.g = this.gaits.walk;
    }
    /* Sitting down: at a place beside the seat one turns round, and then lets oneself down. seat: x, z, lv, deg; y: how high the cushion is; from: where one gets up from */
    *sit(o, pose = o.pose || P.kneel) {
      if (this.seat === o) { this.pose(pose); return; } const y = o.y ?? LEVEL[o.lv], from = o.from || MAP.nearest(o.x, o.z, o.lv, 14, true, 170) || [o.x, o.z], now = this.now; yield* this.go(from[0], from[1], o.lv, now ? {} : { deg: o.deg }); this.yard.shoo(o, this); this.afoot = false; this.seat = o; this.from = from; this.floor = o.ground ?? LEVEL[o.lv];
      if (now) { Object.assign(this, { x: o.x, z: o.z, y }); this.h = this.aim = o.deg * RAD; this.pose(pose, 0); return; } this.pose(pose, .75); yield* this.slide(o.x, o.z, y, .7, o.deg);
    }
    *up() { const o = this.seat; if (!o) return; this.both(null, null); this.pose(P.stand, .7); yield* this.slide(this.from[0], this.from[1], LEVEL[o.lv], .65); this.seat = null; this.afoot = true; }
    /* some words over the head */
    say(text, secs = 1.4) { this.talk = Math.max(this.talk, secs); this.yard.word(this, text); }
  }
  CT.YardPerson = Person;
}
