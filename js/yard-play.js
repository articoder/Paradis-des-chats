/* What the cats of the back yard get up to, one story for each thing. A story is a generator that runs
   a little further every frame; two cats that play together share one, told by the first of them. */
{
  const { clamp, lerp, rand, pick, chance, wrapAngle } = CT, P = CT.poses, S = CT.yardSet, { Bones } = CT.catBones, GAIT = CT.yardGait, seen = CT.yardSeen, sfx = CT.sfx, RAD = 180 / Math.PI;
  /* several stories at the same time, until the last of them is over */
  const both = function* (...g) { while (g.length) { g = g.filter(q => !q.next().done); if (g.length) yield; } };
  /* how far the middle of a lying cat is from the place where it stands */
  const middle = {}; for (const k of ['curl', 'side', 'back']) { const b = new Bones().solve(P[k], 0), q = [...b.J, b.head, b.head, ...b.tail.slice(0, 3)]; middle[k] = [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[2], 0) / q.length]; }
  const way = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);

  const PLAY = {
    /* ---------- places ---------- */
    *leave() { const p = this.spot; if (!p) return; if (p.jump) { yield* this.be(P.crouch, .3); const [x, z] = p.from.reduce((a, b) => (this.yard.clear(...a, [this]) + rand(9) > this.yard.clear(...b, [this]) + rand(9) ? a : b)); yield* this.leap(x, z, { high: 7 }); this.take(P.stand, .2); this.afoot = true; } this.spot = null; if (p.by === this) p.by = null; },
    *reach(p, gait = 'walk') { if (this.spot === p) return; yield* this.leave(); if (p.by && p.by !== this) return; p.by = this; this.claim = p; if (p.jump) { const [x, z] = p.from.reduce((a, b) => (Math.hypot(a[0] - this.x, a[1] - this.z) < Math.hypot(b[0] - this.x, b[1] - this.z) ? a : b)); yield* this.travel(x, z, gait); yield* this.leap(p.x, p.z, { y: p.y, high: p.high || 7, set: .4 }); } else yield* this.travel(p.x, p.z, gait, 3); this.spot = p; this.claim = null; },
    *turnTo(deg, near = .12) { this.aim = this.h; if (!this.afoot) yield* this.rise(); yield* this.face(seen(deg), near); this.want = 0; },

    /* ---------- rest ---------- */
    *nap(p, kind = pick(p.rest), time = rand(30, 70)) {
      yield* this.reach(p); if (this.spot !== p) return; const deg = pick(p[kind] || { curl: [170, 200, 225, -10], side: [175, 150, 20], back: [160, 25], loaf: [60, 85, 110, 130] }[kind]) + rand(-9, 9); yield* this.turnTo(deg + 150, .9); yield* this.turnTo(deg);
      if (p.soft && chance(.75)) { yield* this.be(P.crouch, .4); this.knead = 1; sfx.purr(this.yard.pan(this)); yield* this.wait(rand(2.4, 4)); this.knead = 0; } yield* this.be(P.loaf, .8, rand(.4, 1.6)); yield* this.slumber(kind, time); yield* this.awake();
    },
    *slumber(kind, time, now) {
      const m = middle[kind], h = this.h, x0 = this.x, z0 = this.z, c = Math.cos(h), q = Math.sin(h), to = this.spot && this.spot.round ? 1 : .55; this.look = null; if (!now) { yield* this.be(P.doze, .7, rand(.5, 1.8)); this.take(P[kind === 'loaf' ? 'doze' : kind], 1.2); } if (m) for (let t = now ? 1.2 : 0; t < 1.21; t += this.dt) { const u = clamp(t / 1.2), e = u * u * (3 - 2 * u) * to; this.x = x0 - (c * m[0] - q * m[1]) * this.s * e; this.z = z0 - (q * m[0] + c * m[1]) * this.s * e; yield; }
      const end = this.t + time; while (this.t < end) { yield* this.wait(rand(4, 9)); const r = Math.random(); if (r < .5) pick(this.ears).kick(rand(6, 11)); else if (r < .68 && kind !== 'loaf') { this.kick = .16; yield* this.wait(rand(.4, .9)); this.kick = 0; } }
    },
    *awake() { this.take(P.wake, .8); yield* this.wait(1.1); yield* this.be(P.loaf, .6, rand(.3, 1.2)); if (this.spot && this.spot.jump) { yield* this.be(P.sit, .6); yield* this.watch(rand(2, 5)); return; } yield* this.rise(); if (chance(.75)) { sfx.mew(this.yard.pan(this), this.def.voice, 'yawn'); yield* this.yawns(); } },
    *lounge(p, time = rand(9, 22)) { yield* this.reach(p); if (this.spot !== p) return; yield* this.turnTo(pick([55, 80, 105, 125]) + rand(-8, 8)); yield* this.be(P.loaf, .8); yield* this.watch(time); },
    /* out of the rain at a run; then the wet is shaken off and licked away */
    *comeIn(p) { const Y = this.yard; if (p) yield* this.reach(p, 'run'); if (!p || this.spot !== p) yield* this.travel(clamp(this.x, -96, 156), rand(38, 66), 'run', 8); yield* this.be(P.stand, .16); this.look = null; this.wig = 1; sfx.rustle(Y.pan(this), .5); Y.spray(this); yield* this.wait(.75); this.wig = 0; yield* this.turnTo((p && p.sit || pick([60, 85, 110])) + rand(-10, 10)); yield* this.be(P.sit, .4); yield* this.wash(2); yield* this.watch(rand(3, 7)); },
    *guard(p, time = rand(6, 14)) { yield* this.reach(p); if (this.spot !== p) return; yield* this.turnTo((p.sit || pick([50, 75, 100, 125])) + rand(-10, 10)); yield* this.be(P.sit, .5); yield* this.watch(time); if (chance(.5)) yield* this.wash(2); },
    *supper(p) { if (!p.by && p.bowl) CT.yardTable(p, this.s); yield* this.reach(p); if (this.spot !== p) return; yield* this.turnTo(p.deg, .08); this.look = null; this.take(P.eat, .5); yield* this.slide(...CT.yardDish(p, this.s), seen(p.deg), .5); for (let i = 0; i < 5; i++) { this.lick = .55; for (let k = 0; k < 4; k++) { sfx.nibble(this.yard.pan(this), p.water); if (p.water && k % 2 === 0) this.yard.ripple(this); yield* this.wait(.26); } this.lick = 0; yield* this.wait(rand(.2, .7)); } yield* this.be(P.sit, .5); yield* this.wash(1); },
    /* under the quilt of the table, only the head and two paws are out in the cold */
    *tuck(p, time = rand(30, 60)) { yield* this.travel(p.x, p.z + 46, 'walk', 6); if (p.by) return; p.by = this; this.claim = p; /* right under the table, round in there where nobody sees it, and out again as far as the shoulders */ this.look = null; const T = S.KOT; yield* this.go(T.x + 9, T.z - 4, 'creep', 5); this.spot = p; this.claim = null; yield* this.face(0, .4); yield* this.face(Math.atan2(p.z - this.z, p.x - this.x), .12); yield* this.go(p.x, p.z, 'creep', 3); yield* this.turnTo(p.deg, .1); yield* this.be(P.tuck, .7); yield* this.watch(rand(6, 14)); this.look = null; yield* this.be(P.tuckdoze, 1.1); yield* this.wait(time); yield* this.be(P.tuck, .7); yield* this.watch(4); },
    *box(p, time = rand(16, 34)) { yield* this.reach(p, 'trot'); if (this.spot !== p) return; sfx.rustle(this.yard.pan(this), .8); yield* this.turnTo(pick([70, 95, 120]), .2); yield* this.peek(time); },
    *peek(time) { const end = this.t + time; while (this.t < end) { yield* this.be(P.sit, .3); yield* this.watch(rand(1.6, 4.2)); this.take(P.duck, .22); sfx.rustle(this.yard.pan(this), .3); yield* this.wait(rand(.9, 2.4)); this.wig = 1; yield* this.wait(.35); this.wig = 0; } },

    /* ---------- alone, but busy ---------- */
    *flake(n = 2 + rand(3) | 0) {
      const Y = this.yard; for (let i = 0; i < n; i++) { let x, z, tries = 0; do { const a = this.h + rand(-1, 1) * (1 + tries * .3), far = rand(28, 44); x = this.x + Math.cos(a) * far; z = this.z + Math.sin(a) * far; } while (++tries < 14 && (Y.clear(x, z, [this]) < 2 || z < S.EDGE !== this.z < S.EDGE)); if (tries > 13) break; const f = this.look = { x, z, y: 74 }; yield* this.be(P.crouch, .28); for (let t = 0, T = rand(.7, 1.3); t < T; t += this.dt) { f.y = lerp(74, 44, t / T); this.wig = t > T * .4 ? 1 : 0; Y.flakeAt(f); yield; } this.wig = 0; yield* this.leap(x, z, { high: 19, set: .04, land: P.pin, quick: true }); Y.puff(x, z, .7); this.look = { x: x + Math.cos(this.h) * 12, z: z + Math.sin(this.h) * 12, y: 0 }; yield* this.wait(rand(.5, 1.1)); } yield* this.be(P.sit, .4); yield* this.watch(2);
    },
    *tailspin() { yield* this.rise(); this.g = GAIT.trot; const d = chance(.5) ? 1 : -1; this.look = null; for (let t = 0, T = rand(1.8, 2.8); t < T; t += this.dt) { this.aim = this.h + d * 1.2; this.want = 24; yield; } this.want = 0; yield* this.be(P.sit, .4); for (let t = 0; t < 1.1; t += this.dt) { this.look = { x: this.x + Math.cos(this.h + Math.sin(t * 9) * .5) * 60, z: this.z + Math.sin(this.h + Math.sin(t * 9) * .5) * 60, y: 20 }; yield; } },
    /* run towards something that may move. This always takes at least one frame, even when it is close already: a story may ask for it again and again, and would otherwise never come to an end */
    *near(o, gait, close, time) { if (!this.afoot) yield* this.rise(); /* not against the paper doors: round through the opening */ if (this.yard.walled(this, o)) { yield* this.go(o.x, o.z, gait, Math.min(close, 30)); this.look = o; yield; return; } this.g = GAIT[gait]; this.look = o; let t = 0; do { const a = Math.abs(wrapAngle((this.aim = way(this, o)) - this.h)); this.want = this.g.v * (a > 1.2 ? .15 : a > .6 ? .55 : 1); yield; t += this.dt; } while (t < time && this.far(o) >= close); this.want = 0; },
    *play(ball, time = rand(9, 16)) {
      const Y = this.yard, end = this.t + time; this.look = ball; yield* this.leave(); while (this.t < end && ball.on) {
        if (ball.fly) { if (!this.afoot) yield* this.rise(); yield; continue; }
        /* somebody else has it: wait at a polite distance, ready to jump */
        if (ball.held && ball.held !== this) { if (this.far(ball) < 58 || this.far(ball) > 120 || this.z < S.EDGE !== ball.z < S.EDGE) yield* this.travel(...Y.around(ball, 78, this), 'trot', 8); this.look = ball; yield* this.face(way(this, ball), .3); yield* this.be(P.crouch, .3); while (ball.held && ball.held !== this && ball.on) yield; this.wig = 1; yield* this.wait(rand(.1, .4)); this.wig = 0; this.take(P.stand, .16); this.afoot = true; continue; }
        const d = this.far(ball), slow = Math.hypot(ball.vx, ball.vz) < 46 && ball.h < 3; if (this.z < S.EDGE !== ball.z < S.EDGE) { yield* this.travel(ball.x, ball.z, 'run', 44); this.look = ball; continue; }
        if (d > 78 || d > 34 && !slow || Y.walled(this, ball)) { yield* this.near(ball, d > 110 || !slow ? 'run' : 'trot', 40, .7); continue; }
        if (d > 25 * this.s) { yield* this.face(way(this, ball), .25); this.look = ball; yield* this.be(P.crouch, .18); this.wig = 1; yield* this.wait(rand(.25, .8)); this.wig = 0; if (this.far(ball) > 84) continue; const h = way(this, ball); yield* this.leap(ball.x - Math.cos(h) * 13 * this.s, ball.z - Math.sin(h) * 13 * this.s, { high: 6, set: 0, quick: true, land: P.pin, soft: .05 }); if (this.far(ball) < 27 * this.s) { Y.hold(ball, this); yield* this.wait(rand(.2, .7)); if (chance(.3)) { yield* this.be(P.under, .3); this.kick = 1; for (let t = 0, T = rand(1.2, 2.2); t < T; t += this.dt) { Y.hold(ball, this, true); if (chance(.12)) sfx.paper(Y.pan(this), .5); yield; } this.kick = 0; yield* this.be(P.crouch, .3); } Y.swat(ball, this.h + rand(-.7, .7), rand(120, 210)); } this.take(P.stand, .2); this.afoot = true; continue; }
        yield* this.face(way(this, ball), .4); this.want = 0; this.take(P.swat, .16); yield* this.wait(.12); this.punch = { leg: chance(.5) ? 'fl' : 'fr', t: 0 }; yield* this.wait(.1); Y.swat(ball, this.h + rand(-.9, .9), rand(80, 230)); yield* this.wait(.22); this.take(P.stand, .16); this.afoot = true;
      } yield* this.be(P.sit, .4); yield* this.watch(1.5); if (chance(.6)) yield* this.wash(1);
    },
    /* the feather that hangs from the hand of whoever moves the mouse */
    *tease(o) {
      const Y = this.yard; yield* this.leave(); while (o.on) { const d = this.far(o); this.look = o; if (this.z < S.EDGE !== o.z < S.EDGE) { yield* this.be(P.sit, .3); yield* this.wait(rand(.5, 1.4)); if (o.on && this.z < S.EDGE !== o.z < S.EDGE) yield* this.travel(o.x, o.z, 'trot', 70); continue; }
        if (d > 100) { yield* this.near(o, d > 150 ? 'run' : 'trot', 74, 1); continue; }
        if (d > 32 * this.s) { yield* this.face(way(this, o), .3); this.look = o; yield* this.be(P.crouch, .22); this.wig = 1; yield* this.wait(rand(.3, 1)); this.wig = 0; const D = this.far(o); if (D > 96 || !o.on) continue; const h = way(this, o), r = Math.max(8, D - 15 * this.s); yield* this.leap(this.x + Math.cos(h) * r, this.z + Math.sin(h) * r, { high: 12, set: 0, quick: true, land: P.pin, soft: .05 }); if (this.far(o) < 30 * this.s) Y.touched(this); yield* this.wait(.12); continue; }
        yield* this.face(way(this, o), .5); this.want = 0; this.take(chance(.45) ? P.rear : P.bat, .22); yield* this.wait(.2); for (let i = 0; i < 2 + rand(3); i++) { this.punch = { leg: this.to === P.bat ? 'fr' : i % 2 ? 'fl' : 'fr', t: 0 }; yield* this.wait(.12); if (this.far(o) < 34 * this.s) Y.touched(this); yield* this.wait(.14); } this.take(P.crouch, .2); yield* this.wait(.2); }
      yield* this.be(P.sit, .4); yield* this.watch(2);
    },

    /* ---------- in twos ---------- */
    /* `this` tells the story, `b` lends itself to it */
    with(b, story, mode) { const a = this; this.tell((function* () { yield* story; if (a.mate === b) yield* a.over(); })(), mode); b.tell((function* () { for (;;) yield; })(), mode); this.mate = b; b.mate = this; return this; },
    *over() { const b = this.mate; this.still(); if (b) { b.still(); this.mate = b.mate = null; b.story = null; } },
    *slide(x, z, h, time, hop = 0) { const x0 = this.x, z0 = this.z, h0 = this.h, dh = wrapAngle(h - h0); this.held_ = true; for (let t = 0; t < time;) { t += this.dt; const u = Math.min(1, t / time), e = u * u * (3 - 2 * u); this.x = lerp(x0, x, e); this.z = lerp(z0, z, e); this.h = this.aim = h0 + dh * e; this.lift = hop * 4 * u * (1 - u); yield; } this.lift = 0; this.held_ = false; },
    *stalk(b, fast) {
      const a = this; /* out of the box with a leap, not through its side */ if (a.spot?.jump && (a.far(b) > 74 || a.far(b) < 34 || a.z < S.EDGE !== b.z < S.EDGE)) yield* a.leave(); const far = a.far(b); if (a.z < S.EDGE !== b.z < S.EDGE || far > 105 || far < 34) yield* a.travel(...a.yard.around(b, 80, a), fast ? 'run' : 'trot', 9); a.look = b.eye; yield* a.face(way(a, b), .15); if (a.far(b) > 74 && !fast) { a.g = GAIT.creep; for (let t = 0; t < 1.6 && a.far(b) > 70; t += a.dt) { a.want = a.g.v; a.aim = way(a, b); yield; } a.want = 0; } yield* a.be(P.crouch, .22); a.wig = 1; b.look = a.eye; yield* a.wait(fast ? rand(.35, .6) : rand(.6, 1.2)); a.wig = 0; const h = way(a, b); a.yard.say(a, 'play'); yield* a.leap(b.x - Math.cos(h) * 24 * a.s, b.z - Math.sin(h) * 24 * a.s, { y: b.y, high: 9, set: 0, quick: true, land: P.over, soft: .02 });
    },
    /* rolling about: one on its back with all paws up, the other bent over it; then the other way round */
    *tussle(rounds = 2 + rand(3) | 0, quick, fast) {
      const a = this, b = this.mate, Y = this.yard; let top = a, low = b, side = chance(.5) ? 0 : 180; if (!quick) yield* a.stalk(b, fast); const C = { x: b.x, z: b.z < S.EDGE ? /* room for the one behind, in front of the paper doors */ clamp(b.z, b.z >= 0 && CT.yardDoors(b.x) ? 40 : S.WALL, 62) : Math.max(b.z, 124) };
      for (let r = 0; r < rounds; r++) {
        /* the one on top always stands behind, so that both can be seen */
        const s = (top.s + low.s) / 2, spot = (d, w) => { const g = seen(90 + w); return [C.x - Math.cos(g) * d * s, C.z - Math.sin(g) * d * s]; }, w0 = rand(-14, 14), lean = side ? 1 : -1; low.take(P.under, .26); top.take(P.over, .3); low.look = top.look = null; { const [x, z] = spot(20, w0); yield* both(low.slide(C.x, C.z, seen(side + w0), .3, r ? 5 : 2), top.slide(x + Math.cos(seen(side)) * 9 * s, z + Math.sin(seen(side)) * 9 * s, seen(90 + w0 + lean * 14), .32, r ? 9 : 4)); } Y.puff(C.x, C.z, 1.3); Y.say(chance(.5) ? low : top, 'play'); low.kick = top.bite = 1; let next = .3;
        for (let t = 0, T = rand(1.5, 3); t < T; t += a.dt) { const w = w0 + Math.sin(t * 1.7) * 13; low.h = low.aim = seen(side + w + Math.sin(t * 5) * 4); const [x, z] = spot(20 + Math.sin(t * 6) * 2.2, w); top.x = x + Math.cos(seen(side + w)) * 9 * s; top.z = z + Math.sin(seen(side + w)) * 9 * s; top.h = top.aim = seen(90 + w + lean * 14); next -= a.dt; if (next < 0) { next = rand(.25, .7); Y.puff(C.x + rand(-14, 14), C.z + rand(-10, 10), rand(.4, .9)); } yield; } low.kick = top.bite = 0;
        if (r === rounds - 1) break; [top, low] = [low, top]; if (chance(.6)) yield* a.spar(C); side = 180 - side;
      } low.kick = top.bite = 0;
    },
    /* up on the hind legs, boxing */
    *spar(C) {
      const b = this.mate, [l, r] = this.x * Math.cos(seen(0)) + this.z * Math.sin(seen(0)) < b.x * Math.cos(seen(0)) + b.z * Math.sin(seen(0)) ? [this, b] : [b, this], s = (l.s + r.s) / 2, g = seen(rand(-8, 8)), d = 17 * s; for (const c of [l, r]) c.take(P.crouch, .22); yield* both(l.slide(C.x - Math.cos(g) * d * 1.25, C.z - Math.sin(g) * d * 1.25, g, .3, 4), r.slide(C.x + Math.cos(g) * d * 1.25, C.z + Math.sin(g) * d * 1.25, g + Math.PI, .3, 4)); l.look = r.eye; r.look = l.eye; yield* this.wait(rand(.1, .5)); for (const c of [l, r]) c.take(P.rear, .26); yield* both(l.slide(C.x - Math.cos(g) * d, C.z - Math.sin(g) * d, g, .26, 2), r.slide(C.x + Math.cos(g) * d, C.z + Math.sin(g) * d, g + Math.PI, .26, 2)); let i = 0; for (let t = 0, T = rand(1.3, 2.4), n = 0; t < T; t += this.dt) { n -= this.dt; if (n < 0) { n = rand(.13, .24); const c = i++ % 2 ? l : r; if (!c.punch) c.punch = { leg: pick(['fl', 'fr']), t: 0 }; if (i % 3 === 0) sfx.soft(this.yard.pan(this), .3); } yield; } this.yard.say(pick([l, r]), 'play');
    },
    *run(path, wait) { if (wait) yield* this.wait(wait); for (const [x, z] of path) yield* this.travel(x, z, 'run', 14); },
    *race(first = this) {
      const second = first === this ? this.mate : this, Y = this.yard, path = Y.circuit(first); first.look = second.look = null; second.look = first.eye; for (const c of [first, second]) if (!c.afoot) yield* c.be(P.stand, .16); first.afoot = second.afoot = true; yield* both(first.run(path), second.run(path.map(([x, z], i) => (i === path.length - 1 ? [x - 40, z - 8] : [x + rand(-7, 7), z + rand(-7, 7)])), .42)); first.look = second.eye; second.look = first.eye; yield* first.face(way(first, second), .3);
    },
    *romp(kind, fast) { const b = this.mate; b.look = this.eye; if (kind === 'race') { if (!fast || this.far(b) < 95 && Math.abs(this.y - b.y) < 9) yield* this.stalk(b, fast); yield* this.race(fast || chance(.5) ? b : this); if (chance(.5) && Math.abs(this.y - b.y) < 9 && this.yard.clear(b.x, b.z, [this, b], .1) > 12) yield* this.tussle(1 + rand(2) | 0, this.far(b) < 60); } else { yield* this.tussle(undefined, false, fast); if (chance(.55)) yield* this.race(b); } yield* both(this.after_(), b.after_()); yield* this.over(); },
    /* afterwards they look as if nothing had happened */
    *after_() { this.still(); const Y = this.yard; if (this.far(this.mate) < 30 || Y.clear(this.x, this.z, [this, this.mate]) < 0) { /* away from the other, but not into a sleeper or a basket */ const h = way(this.mate, this); let best = null; for (const a of [0, .7, -.7, 1.4, -1.4, 2.2, -2.2]) { const x = this.x + Math.cos(h + a) * 18, z = this.z + Math.sin(h + a) * 18, s = Math.min(14, Y.clear(x, z, [this, this.mate])) - Math.abs(a) * 3; if (!best || s > best[0]) best = [s, x, z]; } yield* this.go(best[1], best[2], 'walk', 4); } this.look = null; yield* this.be(P.sit, .45); if (chance(.6)) yield* this.wash(1); else yield* this.watch(rand(1.5, 3)); },
    *greet() {
      const b = this.mate, h = way(b, this); yield* b.face(h, .25); b.look = this.eye; const near = this.s + b.s; yield* this.travel(b.x + Math.cos(h) * 28 * near, b.z + Math.sin(h) * 28 * near, 'walk', 4); this.look = b.eye; yield* this.face(way(this, b), .06); for (let t = 0; t < 1; t += this.dt) { this.want = this.far(b) > 25.1 * near ? 10 : 0; yield; } this.want = 0; this.yard.say(this, 'soft'); for (const c of [this, b]) c.ears[0].kick(5); yield* this.wait(1.1); yield* this.over();
    },
    /* one washes the head of the other */
    *care() {
      const b = this.mate, g = seen(rand(70, 110)); yield* b.face(g, .2); yield* b.be(P.loaf, .7); b.look = null; const side = chance(.5) ? 1 : -1, x = b.x + Math.cos(g + side * 1.35) * 25 * b.s, z = b.z + Math.sin(g + side * 1.35) * 25 * b.s; yield* this.travel(x, z, 'walk', 3); yield* this.face(g - side * .7, .1); yield* this.be(P.sit, .5); this.take(P.kiss(side), .5); b.take(P.bliss, .8); sfx.purr(this.yard.pan(this)); for (let i = 0; i < 4; i++) { this.lick = .8; yield* this.wait(rand(1, 1.7)); this.lick = 0; yield* this.wait(rand(.3, .6)); } this.yard.heart(b); yield* this.be(P.sit, .5); yield* b.be(P.loaf, .5); yield* this.over();
    },

    /* ---------- people ---------- */
    /* something small in between; afterwards the old story goes on where it stopped */
    aside(make) { const old = this.story, was = this.to, me = this; if (this.air || this.mate || this.aside_) return false; this.aside_ = true; this.story = (function* () { yield* make.call(me); if (was !== P.stand && was !== me.to) yield* me.be(was, .7); me.aside_ = false; me.story = old; })(); return true; },
    *petted() { const n = this.yard.viewer(this); this.want = 0; if (this.lying && this.asleep) { yield* this.be(P.wake, .6); this.look = n; this.yard.say(this, 'soft'); yield* this.wait(1.5); this.blinkSlow(); yield* this.wait(1.3); } else { if (this.afoot) yield* this.be(P.sit, .4); this.look = n; this.yard.say(this, 'mew'); yield* this.wait(.9); this.blinkSlow(); yield* this.wait(1.4); } this.look = null; },
    blinkSlow() { this.blink0 = this.t; this.blinkFor = 1.1; this.blinkAt = this.t + 3; },
    *come(x, z) { yield* this.travel(x, z, 'trot', 4); yield* this.turnTo(90); yield* this.be(P.sit, .45); this.look = this.yard.viewer(this); this.yard.say(this, 'mew'); this.yard.tag(this); yield* this.wait(1.2); this.blinkSlow(); this.yard.heart(this); sfx.purr(this.yard.pan(this)); yield* this.wait(3.4); this.look = null; yield* this.watch(3); },
  };
  for (const k in PLAY) CT.YardCat.prototype[k] = PLAY[k]; CT.both = both;
  /* the eyes of a cat as a place to look at, wherever it goes */
  Object.defineProperty(CT.YardCat.prototype, 'eye', { get() { const c = this; return (this.eye_ ||= { get x() { return c.x + c.rig.head[0] * c.s; }, get y() { return c.y + c.lift + c.rig.head[1] * c.s; }, get z() { return c.z + c.rig.head[2] * c.s; } }); } });
}
