/* Small birds. By day a few sparrows sit on the roofs, on the gate, on the hedge and on the arm of the scarecrow, and a pair of
   white-eyes lives in the persimmon tree. They come down to peck where it is quiet, and are off as soon as a cat, somebody in a
   hurry or a finger comes near. No cat ever gets one. All of this belongs to the yard (yard.js). */
{
  const { TAU, clamp, lerp, smooth, damp, rand, pick, chance, wrapAngle } = CT, V = CT.yardView, S = CT.yardSet, MAP = CT.yardMap, P = CT.poses, sfx = CT.sfx, [NX, NY, NZ] = V.near, HOUR = 60;
  /* where one can sit, as places on the painting: the first list is high up, where nobody comes near; the second is within reach of a cat's eye */
  const HIGH = [[505, -676], [535, -654], [564, -632], [593, -610], [-333, -1010], [-300, -1022], [-268, -1036], [-187, -1068], [-160, -1078], [487, -874], [520, -886], [553, -897], [1010, -898], [1040, -909], [1143, -946], [1118, -915], [1345, 458], [1412, 446], [1325, 47]], LOW = [[776.5, 180.3], [800.8, 170.7], [825.1, 161.1], [849.4, 151.5], [873.6, 141.9], [894.7, 133.6], [-195.7, 664.5], [-123.7, 636], [15.5, 580.9], [85.1, 553.4], [155.4, 525.5], [225, 498], [295.4, 470.2], [67, 204], [193, -26], [-613, 760], [-590, 618]], TREE = [[-457, 299], [-394, 309], [-338, 313], [-301, 361], [-502, 361], [-316, 413], [396, 239], [456, 265], [337, 302], [-977, 488], [-813, 525]];
  /* and where they look for something to eat: open ground, in centimetres along the veranda and away from it */
  const FIELD = [[-390, 265], [-947, 160], [-980, 765], [-1700, 300], [-700, 695], [300, 790], [130, 330], [-120, 290], [-1930, 110]];

  const BIRDS = {
    birds: null, /* every place where one can sit */ roosts: [...HIGH, ...LOW, ...TREE.map(q => [...q, true])],
    /* five sparrows and two white-eyes (`tree`); whether they are here says the hour and the weather */
    hatch() { this.birds = [0, 1, 2, 3, 4, 5, 6].map(i => ({ i, tree: i > 4, bird: true, x: 0, y: 700, z: 0, near: 0, face: 1, turn: 0, on: 'away', t: rand(3), wait: rand(1, 6), beat: rand(9), alpha: 1, size: i > 4 ? 1 : rand(.95, 1.07), lv: 0 })); this.flock = { at: null, t: rand(2, 6) }; this.couple = { at: null, t: rand(3, 8) }; if (this.fowl() && MAP.ready) for (const b of this.birds) { const p = this.perch(b, chance(.6)); if (p) { this.seat(b, p); b.on = 'up'; } } },
    /* how many sparrows want to be out: from first light until the sun is low, fewer in rain and snow */
    fowl() { const { rain, fall, wind, dark = 0, minute: m } = this.sky, { rise, set } = CT.yardLight.today; return m < (rise - .25) * HOUR || m > (set - .4) * HOUR || rain > .55 || dark > .8 ? 0 : rain > .1 || fall > .4 ? 3 : wind > .85 ? 3 : 5; },
    /* a place of the painting as a place in the yard: a little in front of whatever is painted there and just below */
    spotAt([a, b]) { const near = (u, v) => { const h = MAP.hit(u, v); return h ? NX * h.x + NY * h.y + NZ * h.z : 0; }, [x, z] = V.floor(a, b, 0), t = Math.max(near(a, b + 2), near(a - 6, b + 7), near(a + 6, b + 7), near(a, b + 14), near(a, b - 9)) + 5, t0 = NX * x + NZ * z; return { x: x + NX * (t - t0), y: NY * (t - t0), z: z + NZ * (t - t0) }; },
    perch(b, low) { const L = b.tree ? TREE : low ? LOW : HIGH, taken = q => this.birds.some(o => o !== b && o.goal === q), free = L.filter(q => !taken(q)); if (!free.length) return null; /* a flock sits together */ const o = this.birds.find(q => q !== b && q.tree === b.tree && q.goal && L.includes(q.goal)); return o && chance(.75) ? free.reduce((p, q) => (Math.hypot(p[0] - o.goal[0], p[1] - o.goal[1]) < Math.hypot(q[0] - o.goal[0], q[1] - o.goal[1]) ? p : q)) : pick(free); },
    seat(b, goal) { b.goal = goal; Object.assign(b, this.spotAt(goal)); b.face = chance(.5) ? 1 : -1; },
    /* is it quiet round a place on the ground? */
    calm(x, z, r) { return !this.cats.some(c => !c.lv && Math.hypot(c.x - x, c.z - z) < r) && !this.people.some(p => !p.gone && !p.lv && Math.hypot(p.x - x, p.z - z) < r * .8); },
    fly(b, to, goal, late = 0) { Object.assign(b, { goal, from: null, to, on: 'wait', wait: late, then: goal ? 'up' : to ? 'down' : 'away' }); if (!to) { const a = b.x * V.right[0] + b.z * V.right[2], d = (a < 100 ? -1 : 1) * rand(1100, 1700); b.to = { x: b.x + V.right[0] * d, y: b.y + rand(500, 900), z: b.z + V.right[2] * d }; } },
    /* up and away, those nearest to the fright first */
    scatter(x, z, r = 170, far = chance(.4)) {
      let n = 0; for (const b of this.birds) { if (b.on !== 'down' && !(b.on === 'fly' && b.then === 'down')) continue; const d = Math.hypot(b.x - x, b.z - z); if (d > r * 2.4) continue; const goal = far && !b.tree ? null : this.perch(b, false); this.fly(b, goal && this.spotAt(goal), goal, d < r ? rand(.07) : rand(.1, .4)); b.fast = true; n++; }
      if (n) { this.flock.at = null; this.flock.t = rand(9, 18); this.couple.t = rand(8, 16); const o = { x, y: 0, z, lv: 0 }; this.sound('wing', o, { v: .7 + .15 * n }); this.tweet(o, 3, false, .08); } return n;
    },
    /* a finger on a bird: those on the ground scatter, and those above move on together */
    startle(x, y, r) {
      const q = (this.birds || []).find(b => { if (b.on !== 'up' && b.on !== 'down') return false; const [a, e] = this.at(b.x, b.y + 5, b.z); return Math.hypot(a - x, e - y) < 7 * this.k + r; }); if (!q) return false; if (q.on === 'down') { this.scatter(q.x, q.z); return true; }
      let n = 0; for (const b of this.birds) if (b.on === 'up' && b.tree === q.tree && Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z) < 170) { const goal = this.perch(b, chance(.4)); if (!goal) continue; this.fly(b, this.spotAt(goal), goal, b === q ? 0 : rand(.05, .35)); b.fast = true; n++; } this.sound('wing', q, { v: .7 + .15 * n }); this.tweet(q, 2, q.tree, .06); return true;
    },
    /* the nearest bird on the ground for a cat that stands at `c` */
    prey(c, far) { let best = null; for (const b of this.birds || []) if (b.on === 'down' && (c.lv < 2) && (!best || c.far(b) < c.far(best)) && c.far(b) < far) best = b; return best; },

    flutterBy(dt) {
      if (!this.birds) this.hatch(); const n = this.fowl(), { flock: F, couple: C } = this;
      /* the flock agrees where to go: down to a quiet place when there is one, and up again */
      for (const [G, tree] of [[F, false], [C, true]]) { if ((G.t -= dt) > 0) continue; G.t = tree ? rand(9, 22) : rand(11, 24); const L = this.birds.filter(b => b.tree === tree && b.on === 'up' && (tree ? n > 2 : b.i < n)); if (!L.length) continue; const cold = this.sky.cover > .3; if (!G.at && chance(cold ? .35 : .8)) { const q = pick(FIELD.filter(([x, z]) => this.calm(x, z, 230) && MAP.free(x, z, 0) > 14)); if (!q) continue; G.at = q; L.forEach((b, i) => { if (tree && i) return; for (let k = 0; k < 12; k++) { const x = q[0] + rand(-46, 46), z = q[1] + rand(-40, 40); if (MAP.free(x, z, 0) > 5 && !this.birds.some(o => o !== b && o.to && Math.hypot(o.to.x - x, o.to.z - z) < 13)) { this.fly(b, { x, y: 0, z }, null, i * rand(.1, .5)); return; } } }); } else { G.at = null; L.forEach((b, i) => { if (chance(.45)) { const goal = this.perch(b, chance(.6)); if (goal) this.fly(b, this.spotAt(goal), goal, i * rand(.1, .5)); } }); } }
      for (const b of this.birds) this.bird(b, dt, b.tree ? n > 2 : b.i < n);
      /* whoever comes too near */
      if ((this.fear = (this.fear || 0) - dt) < 0) { this.fear = .12; for (const b of this.birds) { if (b.on !== 'down') continue; const c = this.cats.find(o => !o.lv && Math.hypot(o.x - b.x, o.z - b.z) < (o.air ? 130 : o.speed > 60 ? 120 : o.speed > 12 ? 62 : 44)) || this.people.find(o => !o.gone && !o.lv && Math.hypot(o.x - b.x, o.z - b.z) < (o.speed > 80 ? 165 : 95)) || this.balls.find(o => o.on && !o.lv && Math.hypot(o.vx, o.vz) > 20 && Math.hypot(o.x - b.x, o.z - b.z) < 70); if (c) { this.scatter(c.x, c.z); break; } } }
    },
    bird(b, dt, out) {
      b.t += dt; b.wait -= dt; const quiet = b.on === 'up' || b.on === 'down';
      if (b.on === 'away') { if (out && b.wait < 0) { const goal = this.perch(b, chance(.5)); b.wait = rand(2, 9); if (!goal) return; const to = this.spotAt(goal), side = chance(.5) ? -1 : 1, d = rand(900, 1300) * side; Object.assign(b, { x: to.x + V.right[0] * d, y: to.y + rand(260, 520), z: to.z + V.right[2] * d }); this.fly(b, to, goal, 0); } return; }
      if (quiet && !out) { this.fly(b, null, null, rand(0, 4)); return; }
      if (b.on === 'wait') { if (b.wait > 0) return; const d = Math.hypot(b.to.x - b.x, b.to.y - b.y, b.to.z - b.z), dx = (b.to.x - b.x) * V.right[0] + (b.to.z - b.z) * V.right[2]; b.from = { x: b.x, y: b.y, z: b.z }; b.on = 'fly'; b.u = 0; b.len = .28 + d / (b.fast ? 460 : 350); b.high = Math.min(110, 16 + d * .13); if (Math.abs(dx) > 4) b.face = dx < 0 ? 1 : -1; b.fast = false; return; }
      if (b.on === 'fly') {
        const o = { x: b.x, y: b.y, z: b.z }, u = b.u = Math.min(1, b.u + dt / b.len), e = lerp(u, u * u * (3 - 2 * u), .55); b.x = lerp(b.from.x, b.to.x, e); b.z = lerp(b.from.z, b.to.z, e); b.y = lerp(b.from.y, b.to.y, e) + b.high * 4 * e * (1 - e); b.beat += dt * (u > .9 || u < .2 ? 13 : 9.5);
        /* a few beats, then a moment with closed wings */ const g = Math.sin(u * b.len * 5.4 + b.i); b.glide = u > .16 && u < .86 && g > .55; const [a0, b0] = V.flat(o.x, o.y, o.z), [a1, b1] = V.flat(b.x, b.y, b.z), l = Math.hypot(a1 - a0, b1 - b0); if (l > .05) b.turn = damp(b.turn, clamp(Math.atan2(b0 - b1, Math.abs(a1 - a0) + 2), -.7, .8) * (1 - smooth(.8, 1, u)), 9, dt);
        if (u >= 1) { b.turn = 0; if (b.then === 'away') { b.on = 'away'; b.wait = rand(6, 30); b.goal = null; return; } b.on = b.then; b.wait = rand(.3, 1); b.act = null; b.home = { x: b.x, y: b.y, z: b.z }; if (b.on === 'down' && this.sky.cover > .5 && chance(.5)) this.puff(b.x, b.z, 0, .4); } return;
      }
      /* on the ground: a few pecks, a look round, a hop or two; above: a look round, and a word */
      if (b.hop) { const h = b.hop; h.t = Math.min(1, h.t + dt / .15); b.x = lerp(h.x, h.X, h.t); b.z = lerp(h.z, h.Z, h.t); b.lift = Math.sin(h.t * Math.PI) * 3.2; if (h.t >= 1) { b.hop = null; b.lift = 0; b.wait = Math.min(b.wait, rand(.04, .3)); } return; }
      if (b.wait > 0) return; const cold = this.sky.cover > .3 || this.sky.fall > .3, r = Math.random();
      if (b.on === 'down') { if (b.pecks > 0) { b.act = b.act === 'peck' ? null : 'peck'; b.wait = b.act ? rand(.09, .16) : rand(.08, .22); if (!b.act) b.pecks--; return; } b.act = null; if (r < .45) { b.pecks = 2 + rand(4) | 0; b.wait = .05; } else if (r < .8) { let a = rand(TAU); const F = this.flock.at || [b.x, b.z]; if (Math.hypot(b.x - F[0], b.z - F[1]) > 60) a = Math.atan2(F[1] - b.z, F[0] - b.x) + rand(-.5, .5); const X = b.x + Math.cos(a) * rand(6, 11), Z = b.z + Math.sin(a) * rand(6, 11); if (MAP.free(X, Z, 0) > 4 && !this.birds.some(o => o !== b && o.on === 'down' && Math.hypot(o.x - X, o.z - Z) < 11)) { const dx = (X - b.x) * V.right[0] + (Z - b.z) * V.right[2]; if (Math.abs(dx) > 1.5) b.face = dx < 0 ? 1 : -1; b.hop = { t: 0, x: b.x, z: b.z, X, Z }; b.wait = rand(.1, .5); } } else { b.act = b.tree ? null : 'look'; b.wait = rand(.4, 1.3); } }
      else { b.act = cold && !b.tree && r < .7 ? 'puff' : r < .35 && !b.tree ? 'look' : null; if (r > .72) b.face = -b.face; b.wait = b.act === 'puff' ? rand(2, 6) : rand(.5, 2.6); }
      if (chance(b.on === 'up' ? .16 : .05)) this.tweet(b, 1 + rand(3) | 0, b.tree);
    },
    /* paper birds, among everything else that is alive */
    plumage(O, list, meets) {
      const pen = CT.dollPen, T = CT.yardThings, BEAT = ['up', 'half', 'down', 'half']; for (const b of this.birds || []) {
        if (b.on === 'away') continue; const fly = b.on === 'fly', y = b.y + (b.lift || 0), [a, e] = V.flat(b.x, y, b.z); if (!meets([a - 16, e - 20, a + 16, e + 14])) continue; const k = b.tree ? 'eye' : 'tit', id = fly ? k + (b.glide ? 'half' : BEAT[Math.floor(b.beat % 4)]) : b.tree ? 'eye0' : b.hop ? 'tithop' : 'tit' + (b.act || '0'), q = T[id]; if (!q) continue;
        if (!b.light || this.t > (b.lit || 0)) { b.lit = this.t + .25; const low = b.on === 'down' || fly && b.y < 40; b.light = this.lightAt(low ? b : { x: 90, y: 0, z: 330 }, 0); b.tint = b.light.tint; }
        const m = O.m, c = Math.cos(b.turn), s = -Math.sin(b.turn), f = b.face, z = b.size, /* whoever flies is in front of the house */ t = NX * b.x + NY * y + NZ * b.z + (fly ? 420 * Math.sin(Math.PI * clamp(b.u)) : 0) + 4; pen.begin(O, 0, 0, 1, 0, 1, 1); pen.flat(q, (u, v) => [a + f * (c * u - s * v) * z, -e + (s * u + c * v) * z, t + Math.max(0, v) * z / V.up[1] * NY]); list.push({ m: b, part: [m, O.m - m], near: t });
      }
    },
  };
  for (const k of Object.keys(BIRDS)) CT.Yard.prototype[k] = BIRDS[k];

  /* A cat has seen them: down on its belly, nearer and nearer, a leap, and the ground is empty. */
  CT.YardCat.prototype.hunt = function* () {
    const Y = this.yard, gone = () => !(b && b.on === 'down'); let b = Y.prey(this, 520); if (!b) return; this.look = b;
    if (this.lv) { /* from the veranda one looks, and tells them so */ yield* this.face(Math.atan2(b.z - this.z, b.x - this.x), .3); yield* this.be(P.crouch, .5); for (let i = 0; i < 3 && !gone(); i++) { this.wig = i % 2; Y.say(this, 'chatter'); yield* this.wait(rand(.9, 1.8)); } this.wig = 0; if (gone() || chance(.4)) { yield* this.be(P.sit, .4); yield* this.watch(3); return; } }
    { const d = this.far(b); if (d > 190 || this.lv) { const [x, z] = Y.around(b, 170, this); yield* this.travel(x, z, d > 330 ? 'trot' : 'walk', 9, 0); } } b = Y.prey(this, 420); if (gone()) { yield* this.be(P.sit, .4); yield* this.watch(3); return; }
    this.look = b; this.g = CT.yardGait.creep; yield* this.be(P.crouch, .3); for (let i = 0; i < 3 && !gone() && this.far(b) > 104; i++) { yield* this.face(Math.atan2(b.z - this.z, b.x - this.x), .2); this.g = CT.yardGait.creep; for (let t = 0, T = rand(.9, 1.7); t < T && !gone() && this.far(b) > 100; t += this.dt) { this.want = this.g.v; this.aim = Math.atan2(b.z - this.z, b.x - this.x); yield; } this.want = 0; yield* this.be(P.crouch, .2); yield* this.wait(rand(.4, 1.1)); }
    if (!gone()) { yield* this.face(Math.atan2(b.z - this.z, b.x - this.x), .15); yield* this.be(P.crouch, .2); this.wig = 1; yield* this.wait(rand(.7, 1.3)); this.wig = 0; const h = Math.atan2(b.z - this.z, b.x - this.x), d = clamp(this.far(b) - 6, 30, 98), x = this.x + Math.cos(h) * d, z = this.z + Math.sin(h) * d; if (Y.clear(x, z, 0, [this]) > -4) { yield* this.leap(x, z, { high: 15, set: .04, quick: true, land: P.pin, soft: .05 }); Y.puff(x, z, 0, .8); } }
    /* and looks after them */ this.look = b; yield* this.wait(.7); yield* this.be(P.sit, .4); yield* this.wait(rand(.8, 1.8)); this.look = null; if (chance(.6)) yield* this.wash(1); else yield* this.watch(3);
  };
}
