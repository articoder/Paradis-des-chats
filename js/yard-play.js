/* What the cats of the back yard get up to, one story for each thing. A story is a generator that runs
   a little further every frame; two cats that play together share one, told by the first of them. */
{
  const { clamp, lerp, rand, pick, chance, wrapAngle, smooth } = CT, P = CT.poses, S = CT.yardSet, MAP = CT.yardMap, PLACES = CT.yardPlaces, GAIT = CT.yardGait, seen = CT.yardSeen, sfx = CT.sfx, RAD = 180 / Math.PI;
  /* several stories at the same time, until the last of them is over */
  const both = function* (...g) { while (g.length) { g = g.filter(q => !q.next().done); if (g.length) yield; } };
  /* The drawing of a lying cat touches the floor with its lower edge at the place where the cat is. On something small it lies in the middle: how far in front of the middle that place then is, in centimetres of the picture for a cat of size 1. */
  const front = { curl: 6.6, loaf: 3.7, side: 4.3, back: 5 }, { right: [CS, , SN] } = CT.yardView, SF = Math.sin(33 * Math.PI / 180);
  const way = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);

  const PLAY = {
    /* ---------- places ---------- */
    *leave() { const p = this.spot; if (!p) return; if (p.jump) { yield* this.be(P.crouch, .3); for (const [x, z, y] of [...p.climb || []].reverse()) yield* this.leap(x, z, { y, high: 4, set: .18 }); const l = PLACES.landings(p); if (l.length) { const [x, z] = l.map(q => [q, this.yard.clear(...q, p.lv, [this]) + rand(9)]).reduce((a, b) => (a[1] > b[1] ? a : b))[0]; yield* this.leap(x, z, { high: 7, rim: p.rim }); } this.take(P.stand, .2); this.afoot = true; } this.spot = null; if (p.by === this) p.by = null; },
    *reach(p, gait = 'walk') {
      if (this.spot === p) return; yield* this.leave(); if (p.by && p.by !== this) return; p.by = this; this.claim = p; const lost = () => { p.by = null; this.claim = null; };
      if (!p.jump) { yield* this.travel(p.x, p.z, gait, 3, p.lv); if (this.lv !== p.lv || this.far(p) > 22) return lost(); } else {
        const l = PLACES.landings(p); if (!l.length) return lost(); const [x, z] = l.reduce((a, b) => (this.far({ x: a[0], z: a[1] }) - this.yard.clear(...a, p.lv, [this]) < this.far({ x: b[0], z: b[1] }) - this.yard.clear(...b, p.lv, [this]) ? a : b)); yield* this.travel(x, z, gait, 5, p.lv); if (this.lv !== p.lv || this.far({ x, z }) > 24) return lost();
        for (const [a, b, y] of p.climb || []) yield* this.leap(a, b, { y, high: 5, set: .34 }); yield* this.leap(p.x, p.z, { y: p.y, high: p.high || 7, set: .4, rim: p.rim && [...p.rim, true] }); }
      this.spot = p; this.claim = null;
    },
    *turnTo(deg, near = .12) { this.aim = this.h; if (!this.afoot) yield* this.rise(); yield* this.face(seen(deg), near); this.want = 0; },

    /* ---------- rest ---------- */
    *nap(p, kind = pick(p.rest), time = rand(30, 70)) {
      yield* this.reach(p); if (this.spot !== p) return; const deg = pick(p[kind] || { curl: [170, 200, 225, -10], side: [175, 150, 20], back: [160, 25], loaf: [60, 85, 110, 130] }[kind]) + rand(-9, 9); yield* this.turnTo(deg + 150, .9); yield* this.turnTo(deg);
      if (p.soft && chance(.75)) { yield* this.be(P.crouch, .4); this.knead = 1; this.yard.sound('purr', this, { wet: 0 }); yield* this.wait(rand(2.4, 4)); this.knead = 0; } yield* this.be(P.loaf, .8, rand(.4, 1.6)); yield* this.slumber(kind, time); yield* this.awake();
    },
    /* Asleep. A cat first lies down and looks about; its eyes grow heavy, the head sinks and comes up once more, and only then it sleeps. In its sleep the ears twitch and the paws run; now and then it blinks into the light for a moment, or turns over. */
    *slumber(kind, time, now) {
      const C = this, x0 = C.x, z0 = C.z, round = C.spot && C.spot.round && !C.spot.nest, off = k => (round ? front[k] * C.s / SF : 0), lies = k => (k === 'curl' ? 'curl' : 'side'), UP = { curl: P.snug, side: P.recline }, NOD = { curl: P.nodcurl, side: P.nodside }; let at = 0;
      /* it moves a little with every posture, so that it stays in the middle of its cushion */
      const into = function* (pose, k, dur) { C.take(pose, dur); const a = at, b = off(k), T = C.dur; at = b; for (let t = 0; t < T; t += C.dt) { if (a !== b) { const u = clamp((t + C.dt) / T), d = lerp(a, b, u * u * (3 - 2 * u)); C.x = x0 - SN * d; C.z = z0 + CS * d; } yield; } };
      const off_ = function* (k) { const l = lies(k); C.look = null; if (chance(.5)) { yield* into(NOD[l], l, .9); yield* C.wait(rand(.2, .7)); /* no, not yet */ yield* into(UP[l], l, .3); yield* C.wait(rand(.5, 1.6)); } yield* into(NOD[l], l, 1.1); yield* C.wait(rand(.3, 1)); yield* into(P[l], l, 1.3); if (k === 'back') { yield* C.wait(rand(1.6, 4)); yield* into(P.back, 'back', 1.1); } };
      if (kind === 'loaf') { C.look = null; if (now) C.set(C.x, C.z, C.h, P.doze, C.y, C.lv); else yield* C.be(P.doze, .7, rand(.5, 1.8)); }
      else if (now) { at = off(kind); C.x = x0 - SN * at; C.z = z0 + CS * at; }
      else { const l = lies(kind); yield* into(UP[l], l, 1.1); C.look = chance(.7) ? C.yard.interest(C) : null; yield* C.wait(rand(.8, 2.6)); if (chance(.6)) { C.blinkSlow(); yield* C.wait(1.1); } yield* off_(kind); }
      const end = C.t + time; let since = C.t; while (C.t < end) {
        yield* C.wait(rand(3, 7)); const r = Math.random(), l = lies(kind);
        if (r < .42) pick(C.ears).kick(rand(6, 11)); else if (kind === 'loaf') continue;
        else if (r < .62) { C.kick = .16; yield* C.wait(rand(.5, 1.3)); C.kick = 0; }
        else if (r < .74 && kind !== 'back') { /* a look out of narrow eyes */ yield* into(NOD[l], l, .7); yield* C.wait(rand(.7, 1.8)); if (chance(.4)) pick(C.ears).kick(7); yield* into(P[l], l, 1.2); }
        else if (r < .9 && C.t - since > 14 && end - C.t > 12) { /* it turns over */ since = C.t; const k = kind === 'curl' ? 'side' : kind === 'back' ? 'side' : !C.spot || C.spot.nest || chance(.5) ? 'curl' : 'back'; if (C.spot && C.spot.rest && !C.spot.rest.includes(k)) continue; if (lies(k) !== l) { yield* into(NOD[l], l, .8); yield* C.wait(rand(.1, .5)); yield* into(NOD[lies(k)], k, 1.2); yield* C.wait(rand(.2, .6)); } kind = k; yield* into(P[k], k, 1.3); }
      }
    },
    *awake() { this.take(P.wake, .8); yield* this.wait(1.1); yield* this.be(P.loaf, .6, rand(.3, 1.2)); if (this.spot && this.spot.jump) { yield* this.be(P.sit, .6); yield* this.watch(rand(2, 5)); return; } yield* this.rise(); if (chance(.75)) { this.yard.sound('yawn', this, { rate: this.def.voice }); yield* this.yawns(); } },
    *lounge(p, time = rand(9, 22)) { yield* this.reach(p); if (this.spot !== p) return; const side = !p.round && chance(.4); yield* this.turnTo((side ? pick([165, 150, 15, 28]) : pick([55, 80, 105, 125])) + rand(-8, 8)); yield* this.be(P.loaf, .8); if (side) yield* this.be(P.recline, 1, .4); yield* this.watch(time); },
    /* out of the rain at a run; then the wet is shaken off and licked away */
    *comeIn(p) { const Y = this.yard; if (p) yield* this.reach(p, 'run'); if (!p || this.spot !== p) { const q = MAP.nearest(this.x, this.z, 1, 14, false, 900) || [40, 46]; yield* this.travel(...q, 'run', 8, 1); } yield* this.be(P.stand, .16); this.look = null; this.wig = 1; Y.sound('rustle', this, { v: .7, rate: 1.2 }); Y.sound('wing', this, { v: 2.6, rate: .8 }); Y.spray(this); yield* this.wait(.75); this.wig = 0; yield* this.turnTo((p && p.sit || pick([60, 85, 110])) + rand(-10, 10)); yield* this.be(P.sit, .4); yield* this.wash(2); yield* this.watch(rand(3, 7)); },
    /* Before the aquarium: the eyes go after one fish, then after another. Now and then a paw is laid on the glass; the fish dart away and are soon back, for they are just as curious. */
    *fishing(p, time = rand(16, 30)) {
      const Y = this.yard, { tank } = Y, end = this.t + time; yield* this.turnTo(p.sit + rand(-8, 8)); yield* this.be(P.sit, .5);
      while (this.t < end && this.spot === p) {
        this.look = pick(tank.fish); yield* this.wait(rand(1.8, 4.2)); if (chance(.3)) { this.wig = 1; this.ears[chance(.5) ? 0 : 1].kick(6); } if (chance(.25)) tank.look = { x: p.fish + rand(-7, 7), y: rand(96, 108), until: tank.t + 6 };
        if (chance(.3)) { yield* this.wait(.4); this.take(P.rear, .44); yield* this.wait(.42); for (let i = 1 + rand(2) | 0; i > 0; i--) { this.punch = { leg: chance(.5) ? 'fl' : 'fr', t: 0 }; yield* this.wait(.12); tank.knock({ x: p.fish, y: 98 }); Y.sound('pat', this, { v: .4, rate: 1.6 }); yield* this.wait(.3); } yield* this.be(P.sit, .56); }
      } this.look = null; if (chance(.4)) yield* this.wash(1);
    },
    *guard(p, time = rand(6, 14)) { yield* this.reach(p); if (this.spot !== p) return; if (p.fish) { yield* this.fishing(p); return; } yield* this.turnTo((p.sit || pick([50, 75, 100, 125])) + rand(-10, 10)); yield* this.be(P.sit, .5); yield* this.watch(time); if (chance(.5)) yield* this.wash(2); },
    /* At the bowls. With every bite there is one piece less, and in between the cat comes up and chews; when nothing is left it asks for more. */
    *supper(p) {
      const Y = this.yard, { food } = Y; if (!p.by) Y.table(p, this.s); yield* this.reach(p); if (this.spot !== p) return; yield* this.turnTo(p.deg, .08); this.look = null; this.take(P.eat, .5); yield* this.slide(...CT.yardDish(p, this.s, food), seen(p.deg), .5);
      if (!food.any(p.dish)) { this.dip = .7; Y.sound('snuffle', this); yield* this.wait(.9); this.dip = 0; yield* this.be(P.sit, .45); return yield* this.beg(p); }
      for (let i = 0, most = p.water ? 4 : 5; i < most && food.any(p.dish) && (p.water || this.hunger > .03); i++) {
        if (p.water) { this.lick = .55; for (let k = 0; k < 6 && food.bite(p.dish); k++) { Y.sound('lap', this); if (k % 2 === 0) Y.ripple(p.dish, this); yield* this.wait(.26); } this.lick = 0; }
        else for (let k = 0, n = 3 + rand(3) | 0; k < n && food.any(p.dish); k++) yield* this.munch(p);
        /* up for a moment: a breath, a look at whoever is there */
        this.dip = -1.5; this.look = chance(.5) ? Y.viewer(this) : Y.interest(this); yield* this.wait(rand(.35, 1)); this.look = null; this.dip = 0; yield* this.wait(.14);
      }
      this.dip = 0; const empty = !food.any(p.dish) && this.hunger > .35; yield* this.be(P.sit, .5); if (empty) yield* this.beg(p); else { this.mood = .8; yield* this.wash(1); }
    },
    *munch(p) {
      const Y = this.yard, { food } = Y, slow = rand(.9, 1.15) * lerp(1.25, .85, this.hunger), move = function* (c, to, time) { const from = c.dip; for (let t = 0; t < time; t += c.dt) { c.dip = lerp(from, to, smooth(0, 1, t / time)); yield; } c.dip = to; };
      this.gape = 1; yield* move(this, 1, .2 * slow); if (food.bite(p.dish)) { this.hunger = Math.max(0, this.hunger - .1); Y.sound('nibble', this); Y.sound('kibble', this, { v: .4, rate: .9, delay: .03 }); Y.crumb(p.dish); } yield* this.wait(.05); this.gape = 0; yield* move(this, -1.7, .26 * slow);
      this.chew = 1; for (let i = 0, n = 2 + rand(3) | 0; i < n; i++) { yield* this.wait(.15 * slow); Y.sound('nibble', this, { v: rand(.6, .9) }); } this.chew = 0;
    },
    /* an empty bowl: it looks at whoever is there until somebody understands, and then at what is falling into the bowl */
    *beg(p) {
      const Y = this.yard, { food } = Y, came = () => food.any(p.dish), till = function* (c, secs) { for (let t = 0; t < secs && !came(); t += c.dt) yield; }; this.look = Y.viewer(this);
      for (let i = 0; i < 2 && !came(); i++) { Y.say(this, 'hungry'); yield* till(this, 1.5); if (came()) break; this.blinkSlow(); yield* till(this, rand(1.6, 2.8)); }
      if (came() && this.spot === p) { this.mood = .8; this.look = { x: p.bowl[0], y: this.y, z: p.bowl[1] }; yield* this.wait(rand(.5, .8)); while (Y.pours[p.dish]) yield; this.look = null; return yield* this.supper(p); } this.look = null;
    },
    /* under the quilt of the table, only the head and two paws are out in the cold */
    *tuck(p, time = rand(30, 60)) { yield* this.travel(p.x, p.z + 46, 'walk', 6, 1); if (p.by || this.lv !== 1 || this.far({ x: p.x, z: p.z + 46 }) > 20) return; p.by = this; this.claim = p; /* right under the table, round in there where nobody sees it, and out again as far as the shoulders */ this.look = null; const T = S.KOT; yield* this.go(T.x + 9, T.z - 4, 'creep', 5); this.spot = p; this.claim = null; yield* this.face(0, .4); yield* this.face(Math.atan2(p.z - this.z, p.x - this.x), .12); yield* this.go(p.x, p.z, 'creep', 3); yield* this.turnTo(p.deg, .1); yield* this.be(P.tuck, .7); yield* this.watch(rand(6, 14)); this.look = null; yield* this.be(P.tuckdoze, 1.1); yield* this.wait(time); yield* this.be(P.tuck, .7); yield* this.watch(4); },
    *box(p, time = rand(16, 34)) { yield* this.reach(p, 'trot'); if (this.spot !== p) return; this.yard.sound('scratch', this, { v: 1.4, rate: .7 }); this.yard.sound('thud', this, { v: .3, rate: 1.3 }); yield* this.turnTo(pick([70, 95, 120]), .2); yield* this.peek(time); },
    *peek(time) { const end = this.t + time; while (this.t < end) { yield* this.be(P.sit, .3); yield* this.watch(rand(1.6, 4.2)); this.take(P.duck, .22); this.yard.sound('scratch', this, { v: .8, rate: .75 }); yield* this.wait(rand(.9, 2.4)); this.wig = 1; yield* this.wait(.35); this.wig = 0; } },

    /* ---------- alone, but busy ---------- */
    *flake(n = 2 + rand(3) | 0) {
      const Y = this.yard; for (let i = 0; i < n; i++) { let x, z, tries = 0; do { const a = this.h + rand(-1, 1) * (1 + tries * .3), far = rand(28, 44); x = this.x + Math.cos(a) * far; z = this.z + Math.sin(a) * far; } while (++tries < 14 && Y.clear(x, z, this.lv, [this]) < 2); if (tries > 13) break; const g = this.y, f = this.look = { x, z, y: g + 74 }; yield* this.be(P.crouch, .28); for (let t = 0, T = rand(.7, 1.3); t < T; t += this.dt) { f.y = g + lerp(74, 44, t / T); this.wig = t > T * .4 ? 1 : 0; Y.flakeAt(f); yield; } this.wig = 0; yield* this.leap(x, z, { high: 19, set: .04, land: P.pin, quick: true }); Y.puff(x, z, this.lv, .7); this.look = { x: x + Math.cos(this.h) * 12, z: z + Math.sin(this.h) * 12, y: g }; yield* this.wait(rand(.5, 1.1)); } yield* this.be(P.sit, .4); yield* this.watch(2);
    },
    *tailspin() { yield* this.rise(); this.g = GAIT.trot; const d = chance(.5) ? 1 : -1; this.look = null; for (let t = 0, T = rand(1.8, 2.8); t < T; t += this.dt) { this.aim = this.h + d * 1.2; this.want = 24; yield; } this.want = 0; yield* this.be(P.sit, .4); for (let t = 0; t < 1.1; t += this.dt) { this.look = { x: this.x + Math.cos(this.h + Math.sin(t * 9) * .5) * 60, z: this.z + Math.sin(this.h + Math.sin(t * 9) * .5) * 60, y: this.y + 20 }; yield; } },
    /* run towards something that may move. This always takes at least one frame, even when it is close already: a story may ask for it again and again, and would otherwise never come to an end */
    *near(o, gait, close, time) { if (!this.afoot) yield* this.rise(); /* not against a wall or a table: round it */ if (this.yard.walled(this, o)) { yield* this.travel(o.x, o.z, gait, Math.min(close, 30), o.lv ?? this.lv); this.look = o; yield; return; } this.g = GAIT[gait]; this.look = o; let t = 0; do { const a = Math.abs(wrapAngle((this.aim = way(this, o)) - this.h)); this.want = this.g.v * (a > 1.2 ? .15 : a > .6 ? .55 : 1); yield; t += this.dt; } while (t < time && this.far(o) >= close); this.want = 0; },
    *play(ball, time = rand(9, 16)) {
      const Y = this.yard, end = this.t + time; this.look = ball; yield* this.leave(); while (this.t < end && ball.on) {
        if (ball.fly) { if (!this.afoot) yield* this.rise(); yield; continue; }
        /* somebody else has it: wait at a polite distance, ready to jump */
        if (ball.held && ball.held !== this) { if (this.far(ball) < 58 || this.far(ball) > 120 || this.lv !== ball.lv) yield* this.travel(...Y.around(ball, 78, this), 'trot', 8, ball.lv); this.look = ball; yield* this.face(way(this, ball), .3); yield* this.be(P.crouch, .3); while (ball.held && ball.held !== this && ball.on) yield; this.wig = 1; yield* this.wait(rand(.1, .4)); this.wig = 0; this.take(P.stand, .16); this.afoot = true; continue; }
        const d = this.far(ball), slow = Math.hypot(ball.vx, ball.vz) < 46 && ball.h < 3; if (this.lv !== ball.lv) { yield* this.travel(ball.x, ball.z, 'run', 44, ball.lv); this.look = ball; if (this.lv !== ball.lv) break; continue; }
        if (d > 78 || d > 34 && !slow || Y.walled(this, ball)) { yield* this.near(ball, d > 110 || !slow ? 'run' : 'trot', 40, .7); continue; }
        if (d > 25 * this.s) { yield* this.face(way(this, ball), .25); this.look = ball; yield* this.be(P.crouch, .18); this.wig = 1; yield* this.wait(rand(.25, .8)); this.wig = 0; if (this.far(ball) > 84) continue; const h = way(this, ball); yield* this.leap(ball.x - Math.cos(h) * 13 * this.s, ball.z - Math.sin(h) * 13 * this.s, { high: 6, set: 0, quick: true, land: P.pin, soft: .05 }); if (this.far(ball) < 27 * this.s) { Y.hold(ball, this); yield* this.wait(rand(.2, .7)); if (chance(.3)) yield* this.juggle(ball, rand(1.2, 2.2)); Y.swat(ball, this.h + rand(-.7, .7), rand(120, 210)); } this.take(P.stand, .2); this.afoot = true; continue; }
        yield* this.face(way(this, ball), .4); this.want = 0; this.take(P.swat, .16); yield* this.wait(.12); this.punch = { leg: chance(.5) ? 'fl' : 'fr', t: 0 }; yield* this.wait(.1); Y.swat(ball, this.h + rand(-.9, .9), rand(80, 230)); yield* this.wait(.22); this.take(P.stand, .16); this.afoot = true;
      } yield* this.be(P.sit, .4); yield* this.watch(1.5); if (chance(.6)) yield* this.wash(1);
    },
    /* over on its back with the ball, the hind paws kick at it, and back on its feet */
    *juggle(ball, time) { const Y = this.yard, back = () => (this.pup ? this.pup.of('play') : this.to === P.under ? this.k : 1 - this.k); this.take(P.under, .56); for (let t = 0; (this.k < 1 || back() < .95) && t < 1.8; t += this.dt) { Y.hold(ball, this, 1); yield; } this.kick = 1; for (let t = 0; t < time; t += this.dt) { Y.hold(ball, this, 1); if (chance(.12)) Y.sound('crisp', this, { v: .9 }); yield; } this.kick = 0; this.take(P.crouch, .56); for (let t = 0; (this.k < 1 || back() > .05) && t < 1.8; t += this.dt) { Y.hold(ball, this, 1); yield; } Y.hold(ball, this); },
    /* the feather that hangs from the hand of whoever moves the mouse */
    *tease(o) {
      const Y = this.yard; yield* this.leave(); while (o.on) { const d = this.far(o); this.look = o; if (this.lv !== o.lv) { yield* this.be(P.sit, .3); yield* this.wait(rand(.5, 1.4)); if (o.on && this.lv !== o.lv) { yield* this.travel(o.x, o.z, 'trot', 70, o.lv); if (this.lv !== o.lv) return; } continue; }
        if (d > 100) { yield* this.near(o, d > 150 ? 'run' : 'trot', 74, 1); continue; }
        if (d > 32 * this.s) { yield* this.face(way(this, o), .3); this.look = o; yield* this.be(P.crouch, .22); this.wig = 1; yield* this.wait(rand(.3, 1)); this.wig = 0; const D = this.far(o); if (D > 96 || !o.on) continue; const h = way(this, o), r = Math.max(8, D - 15 * this.s); yield* this.leap(this.x + Math.cos(h) * r, this.z + Math.sin(h) * r, { high: 12, set: 0, quick: true, land: P.pin, soft: .05 }); if (this.far(o) < 30 * this.s) Y.touched(this, o); yield* this.wait(.12); continue; }
        yield* this.face(way(this, o), .5); this.want = 0; const tall = chance(.45); this.take(tall ? P.rear : P.bat, tall ? .36 : .24); yield* this.wait(tall ? .32 : .22); for (let i = 0; i < 2 + rand(3); i++) { this.punch = { leg: this.to === P.bat ? 'fr' : i % 2 ? 'fl' : 'fr', t: 0 }; yield* this.wait(.12); if (this.far(o) < 34 * this.s) Y.touched(this, o); yield* this.wait(.14); } /* down on all fours again, which takes a moment from up there */ this.take(P.crouch, tall ? .42 : .26); yield* this.wait(tall ? .38 : .24); }
      yield* this.be(P.sit, .4); yield* this.watch(2);
    },

    /* ---------- in twos ---------- */
    /* `this` tells the story, `b` lends itself to it */
    with(b, story, mode) { const a = this; this.tell((function* () { yield* story; if (a.mate === b) yield* a.over(); })(), mode); b.tell((function* () { for (;;) yield; })(), mode); this.mate = b; b.mate = this; return this; },
    *over() { const b = this.mate; this.still(); if (b) { b.still(); this.mate = b.mate = null; b.story = null; } },
    *slide(x, z, h, time, hop = 0) { const x0 = this.x, z0 = this.z, h0 = this.h, dh = wrapAngle(h - h0); this.held_ = true; for (let t = 0; t < time;) { t += this.dt; const u = Math.min(1, t / time), e = u * u * (3 - 2 * u); this.x = lerp(x0, x, e); this.z = lerp(z0, z, e); this.h = this.aim = h0 + dh * e; this.lift = hop * 4 * u * (1 - u); yield; } this.lift = 0; this.held_ = false; },
    *stalk(b, fast) {
      const a = this; /* out of the box with a leap, not through its side */ if (a.spot?.jump && (a.far(b) > 74 || a.far(b) < 34 || a.lv !== b.lv)) yield* a.leave(); const far = a.far(b); if (a.lv !== b.lv || far > 105 || far < 34) yield* a.travel(...a.yard.around(b, 80, a), fast ? 'run' : 'trot', 9, b.lv); if (a.lv !== b.lv || a.far(b) > 170) return; a.look = b.eye; yield* a.face(way(a, b), .15); if (a.far(b) > 74 && !fast) { a.g = GAIT.creep; for (let t = 0; t < 1.6 && a.far(b) > 70; t += a.dt) { a.want = a.g.v; a.aim = way(a, b); yield; } a.want = 0; } yield* a.be(P.crouch, .22); a.wig = 1; b.look = a.eye; yield* a.wait(fast ? rand(.35, .6) : rand(.6, 1.2)); a.wig = 0; const h = way(a, b); a.yard.say(a, 'play'); yield* a.leap(b.x - Math.cos(h) * 24 * a.s, b.z - Math.sin(h) * 24 * a.s, { y: b.y, lv: b.lv, high: 9, set: 0, quick: true, land: P.over, soft: .02 });
    },
    /* rolling about: one on its back with all paws up, the other bent over it; then the other way round */
    *tussle(rounds = 2 + rand(3) | 0, quick, fast) {
      const a = this, b = this.mate, Y = this.yard; let top = a, low = b, side = chance(.5) ? 0 : 180; if (!quick) { yield* a.stalk(b, fast); if (a.lv !== b.lv || a.far(b) > 60) return; } /* where there is room for the one behind, too */ const near = MAP.nearest(b.x, b.z, b.lv, 26, false, 46) || [b.x, b.z], C = { x: near[0], z: near[1], lv: b.lv }; /* not half on a cushion */ if (!Y.even(C.x, C.z, C.lv)) { let best = 1e9; for (let i = 0; i < 48; i++) { const q = 14 + 14 * (i >> 4), g = i * Math.PI / 8, x = near[0] + Math.cos(g) * q, z = near[1] + Math.sin(g) * q, d = Math.hypot(x - a.x, z - a.z) + Math.hypot(x - b.x, z - b.z); if (d < best && Y.even(x, z, b.lv) && MAP.free(x, z, b.lv) > 18 && MAP.sight(near[0], near[1], x, z, b.lv, 8)) { best = d; C.x = x; C.z = z; } } }
      for (let r = 0; r < rounds; r++) {
        /* the one on top always stands behind, so that both can be seen */
        const s = (top.s + low.s) / 2, spot = (d, w) => { const g = seen(90 + w); return [C.x - Math.cos(g) * d * s, C.z - Math.sin(g) * d * s]; }, w0 = rand(-14, 14), lean = side ? 1 : -1; low.take(P.under, r ? .62 : .54); top.take(P.over, .4); low.look = top.look = null; { const [x, z] = spot(21, w0); yield* both(low.slide(C.x, C.z, seen(side + w0), .5, r ? 5 : 2), top.slide(x - Math.cos(seen(side)) * 8 * s, z - Math.sin(seen(side)) * 8 * s, seen(90 + w0 - lean * 12), .4, r ? 9 : 4)); } Y.puff(C.x, C.z, C.lv, 1.3); Y.say(chance(.5) ? low : top, 'play'); low.kick = top.bite = 1; let next = .3;
        for (let t = 0, T = rand(1.5, 3); t < T; t += a.dt) { const w = w0 + Math.sin(t * 1.7) * 13; low.h = low.aim = seen(side + w + Math.sin(t * 5) * 4); const [x, z] = spot(21 + Math.sin(t * 6) * 2.2, w); top.x = x - Math.cos(seen(side + w)) * 8 * s; top.z = z - Math.sin(seen(side + w)) * 8 * s; top.h = top.aim = seen(90 + w - lean * 12); next -= a.dt; if (next < 0) { next = rand(.25, .7); Y.puff(C.x + rand(-14, 14), C.z + rand(-10, 10), C.lv, rand(.4, .9)); } yield; } low.kick = top.bite = 0;
        if (r === rounds - 1) break; [top, low] = [low, top]; if (chance(.6)) yield* a.spar(C, side ? [low, top] : [top, low]); side = 180 - side;
      } low.kick = top.bite = 0;
    },
    /* up on the hind legs, boxing */
    /* Boxing. They stand up before each other; one leans in and strikes, two, three times, and the other leans back from it; then they weave and look each other in the eye, until one of them has another go. */
    /* pair: who stands at the left and who at the right. The one that lay there gets up the way it was looking, so that it need not turn round first. */
    *spar(C, pair) {
      const Y = this.yard, b = this.mate, [l, r] = pair || (this.x * Math.cos(seen(0)) + this.z * Math.sin(seen(0)) < b.x * Math.cos(seen(0)) + b.z * Math.sin(seen(0)) ? [this, b] : [b, this]), s = (l.s + r.s) / 2, g = seen(rand(-8, 8)), d = 13 * s, put_ = (k, T, near) => both(l.slide(C.x - Math.cos(g) * d * k, C.z - Math.sin(g) * d * k, g, T, near), r.slide(C.x + Math.cos(g) * d * k, C.z + Math.sin(g) * d * k, g + Math.PI, T, near));
      for (const c of [l, r]) c.take(P.crouch, .22); yield* put_(1.6, .3, 4); l.look = r.eye; r.look = l.eye; for (const c of [l, r]) c.wig = 1; yield* this.wait(rand(.3, .8)); for (const c of [l, r]) c.wig = 0; for (const c of [l, r]) c.take(P.rear, .3); yield* put_(1, .3, 2); yield* this.wait(rand(.1, .35));
      let a = chance(.5) ? l : r; for (let n = 2 + rand(3) | 0; n > 0; n--) { const o = a === l ? r : l; a.take(P.jab, .17); o.take(P.dodge, .24);
        for (let i = 1 + rand(3) | 0; i >= 0; i--) { a.punch ||= { leg: i % 2 ? 'fl' : 'fr', t: 0 }; Y.sound('paw_mat', a, { v: rand(.6, 1.2), rate: rand(1, 1.3) }); if (chance(.3)) Y.sound('thud', a, { v: .22, rate: 1.3 }); yield* this.wait(.09); if (chance(.5)) pick(o.ears).kick(rand(5, 9)); if (chance(.35)) o.punch ||= { leg: pick(['fl', 'fr']), t: 0 }; yield* this.wait(rand(.13, .2)); }
        for (const c of [l, r]) c.take(P.rear, rand(.24, .34)); yield* this.wait(rand(.3, .85)); if (chance(.75)) a = o; }
      Y.say(pick([l, r]), 'play');
    },
    *run(path, wait) { if (wait) yield* this.wait(wait); for (const [x, z, lv] of path) yield* this.travel(x, z, 'run', 14, lv); },
    *race(first = this) {
      const second = first === this ? this.mate : this, Y = this.yard, path = Y.circuit(first); first.look = second.look = null; second.look = first.eye; for (const c of [first, second]) if (!c.afoot) yield* c.be(P.stand, .16); first.afoot = second.afoot = true; yield* both(first.run(path), second.run(path.map(([x, z, lv], i) => (i === path.length - 1 ? [...Y.beside(x, z, lv), lv] : [x + rand(-7, 7), z + rand(-7, 7), lv])), .42)); first.look = second.eye; second.look = first.eye; yield* first.face(way(first, second), .3);
    },
    *romp(kind, fast) { const b = this.mate; b.look = this.eye; if (kind === 'race') { if (!fast || this.far(b) < 95 && this.lv === b.lv) yield* this.stalk(b, fast); yield* this.race(fast || chance(.5) ? b : this); if (chance(.5) && this.lv === b.lv && this.yard.clear(b.x, b.z, b.lv, [this, b]) > 12) yield* this.tussle(1 + rand(2) | 0, this.far(b) < 60); } else { yield* this.tussle(undefined, false, fast); if (chance(.55)) yield* this.race(b); } yield* both(this.after_(), b.after_()); yield* this.over(); },
    /* afterwards they look as if nothing had happened */
    *after_() { this.still(); const Y = this.yard; if (this.far(this.mate) < 30 || Y.clear(this.x, this.z, this.lv, [this, this.mate]) < 0) { /* away from the other, but not into a sleeper or a basket */ const h = way(this.mate, this); let best = null; for (const a of [0, .7, -.7, 1.4, -1.4, 2.2, -2.2]) { const x = this.x + Math.cos(h + a) * 18, z = this.z + Math.sin(h + a) * 18, s = Math.min(14, Y.clear(x, z, this.lv, [this, this.mate])) - Math.abs(a) * 3; if (!best || s > best[0]) best = [s, x, z]; } yield* this.go(best[1], best[2], 'walk', 4); } this.look = null; yield* this.be(P.sit, .45); if (chance(.6)) yield* this.wash(1); else yield* this.watch(rand(1.5, 3)); },
    *greet() {
      const b = this.mate, h = way(b, this); yield* b.face(h, .25); b.look = this.eye; const near = this.s + b.s; yield* this.travel(b.x + Math.cos(h) * 27 * near, b.z + Math.sin(h) * 27 * near, 'walk', 4, b.lv); if (this.lv !== b.lv || this.far(b) > 100) return yield* this.over(); this.look = b.eye; yield* this.face(way(this, b), .06); /* nose to nose */ for (let t = 0; t < 2.2 && this.far(b) > 18.2 * near; t += this.dt) { this.want = clamp((this.far(b) - 17 * near) * 2.4, 5, 22); yield; } this.want = 0; this.yard.say(this, 'soft'); for (const c of [this, b]) c.ears[0].kick(5); yield* this.wait(1.1); yield* this.over();
    },
    /* one washes the head of the other */
    *care() {
      const b = this.mate, g = seen(rand(70, 110)); yield* b.face(g, .2); yield* b.be(P.loaf, .7); b.look = null; const side = chance(.5) ? 1 : -1, x = b.x + Math.cos(g + side * 1.35) * 24 * b.s, z = b.z + Math.sin(g + side * 1.35) * 24 * b.s; yield* this.travel(x, z, 'walk', 3, b.lv); if (this.lv !== b.lv || this.far(b) > 60) return yield* this.over(); yield* this.face(g - side * .7, .1); yield* this.be(P.sit, .5); this.take(P.kiss(side), .5); b.take(P.bliss, .8); this.yard.sound('purr', b, { wet: 0 }); for (let i = 0; i < 4; i++) { this.lick = .8; yield* this.wait(rand(1, 1.7)); this.lick = 0; yield* this.wait(rand(.3, .6)); } this.yard.heart(b); yield* this.be(P.sit, .5); yield* b.be(P.loaf, .5); yield* this.over();
    },

    /* ---------- people ---------- */
    /* something small in between; afterwards the old story goes on where it stopped */
    aside(make) { const old = this.story, was = this.to, me = this; if (this.air || this.mate || this.aside_) return false; this.aside_ = true; this.story = (function* () { yield* make.call(me); if (was !== P.stand && was !== me.to) yield* me.be(was, .7); me.aside_ = false; me.story = old; })(); return true; },
    *petted() { const n = this.yard.viewer(this); this.want = 0; if (this.lying && this.asleep) { yield* this.be(P.wake, .6); this.look = n; this.yard.say(this, 'soft'); yield* this.wait(1.5); this.blinkSlow(); yield* this.wait(1.3); } else { if (this.afoot) yield* this.be(P.sit, .4); this.look = n; this.yard.say(this, 'mew'); yield* this.wait(.9); this.blinkSlow(); yield* this.wait(1.4); } this.look = null; },
    blinkSlow() { this.blink0 = this.t; this.blinkFor = 1.1; this.blinkAt = this.t + 3; },
    *come(x, z, lv) { yield* this.travel(x, z, 'trot', 4, lv); yield* this.turnTo(90); yield* this.be(P.sit, .45); this.look = this.yard.viewer(this); this.yard.say(this, 'mew'); this.yard.tag(this); yield* this.wait(1.2); this.blinkSlow(); this.yard.heart(this); this.yard.sound('purr', this, { wet: 0 }); yield* this.wait(3.4); this.look = null; yield* this.watch(3); },
  };
  for (const k in PLAY) CT.YardCat.prototype[k] = PLAY[k]; CT.both = both;
  /* the eyes of a cat as a place to look at, wherever it goes */
  Object.defineProperty(CT.YardCat.prototype, 'eye', { get() { const c = this; return (this.eye_ ||= { get x() { return c.x + c.rig.head[0] * c.s; }, get y() { return c.y + c.lift + c.rig.head[1] * c.s; }, get z() { return c.z + c.rig.head[2] * c.s; } }); } });
}
