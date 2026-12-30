/* The little machine that sweeps the floor. Twice a day it leaves its station beside the stairs, drives its round through the hall
   and along the veranda, goes round whoever lies in the way, and comes home again. A cat likes to sit on it, and another one
   gives it a box on the ear. */
{
  const { clamp, damp, rand, pick, chance, wrapAngle } = CT, S = CT.yardSet, MAP = CT.yardMap, P = CT.poses, Sky = CT.yardSky, sfx = CT.sfx, F = S.LEVEL[1], TAU = CT.TAU, HOUR = 60;
  const STATION = [-379.9, -707.7], HOME = [-379.9, -690.7], FRONT = [-383.9, -658.7], HOURS = [[9.3, 10.8], [14.95, 16.2]], SPEED = 31, R = 17.5, HIGH = 9.4;
  /* along the kitchen, through the hall and the living room, along the veranda and home */
  const WAY = [[-490, -640], [-610, -480], [-740, -440], [-1010, -440], [-1140, -420], [-1160, -290], [-1390, -285], [-1560, -270], [-1742, -230], [-1742, 38], [-1460, 32], [-1000, 34], [-300, 32], [-300, 62], [-990, 64], [-985, -60], [-985, -270], [-740, -390], [-600, -440], [-490, -640]];

  class Robot {
    constructor(yard) { Object.assign(this, { yard, x: HOME[0], z: HOME[1], y: F, lv: 1, h: Math.PI / 2, v: 0, t: 0, dt: 1 / 60, out: false, still: 0, story: null }); const b = this; this.eye = { get x() { return b.x; }, y: F + 6, get z() { return b.z; } }; /* a seat like any other, only that it drives away */ this.seat = { id: 'robot', lv: 1, y: F + HIGH, jump: true, high: 4, robot: true, by: null, get x() { return b.x; }, get z() { return b.z; }, get from() { const l = []; for (let i = 0; i < 12; i++) { const a = b.h + i * TAU / 12, x = b.x + Math.cos(a) * 44, z = b.z + Math.sin(a) * 44; if (MAP.free(x, z, 1) > 9) l.push([x, z]); } return l; } }; }
    get rider() { const c = this.seat.by; return c && c.spot === this.seat ? c : null; }
    *wait(s) { for (let t = 0; t < s; t += this.dt) yield; }
    beep(...notes) { const b = this; return (function* () { for (const n of notes) { b.yard.beep(b, n); yield* b.wait(.13); } })(); }
    says(text) { const Y = this.yard, c = this.rider, k = Y.big; if (Y.stage(this) < .55) return; const [x, y] = c ? Y.top(c) : CT.yardView.flat(this.x, F + 12, this.z); /* above the ears of whoever rides on it */ Y.marks.add({ kind: 'word', text, x, y: y - (c ? 4 : 8) * k, vy: -3.4 * k, drag: 1, size: 5 * k, life: 2.4 }); }
    /* who stands before it */
    ahead() { const c = Math.cos(this.h), s = Math.sin(this.h), Y = this.yard; for (const o of [...Y.cats, ...Y.people]) { if (o.gone || o.lv !== 1 || o === this.rider || o.spot && o.spot.jump || Math.abs(o.y - F) > 12) continue; const dx = o.x - this.x, dz = o.z - this.z, d = dx * c + dz * s, w = Math.abs(dx * s - dz * c); if (d > 0 && d < 46 && w < (o.doll ? 24 : 27)) return o; } return null; }
    *turn(h) { while (Math.abs(wrapAngle(h - this.h)) > .02) { const e = wrapAngle(h - this.h); this.h += clamp(e * 5, -2.1, 2.1) * this.dt; yield; } }
    /* straight on; tells whether it got there */
    *line(x, z) {
      yield* this.turn(Math.atan2(z - this.z, x - this.x)); for (let n = 0; n < 2400; n++) {
        const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); if (d < 2) break; const o = this.ahead(); if (o || this.still > 0) { this.v = damp(this.v, 0, 14, this.dt); this.held = (this.held || 0) + this.dt; if (o && this.held > 1.1) { this.held = 0; this.v = 0; this.bump(o); yield* this.beep(1); return false; } } else { this.held = 0; this.v = damp(this.v, SPEED * clamp(d / 16, .25, 1), 5, this.dt); this.h += clamp(wrapAngle(Math.atan2(dz, dx) - this.h) * 4, -1.5, 1.5) * this.dt; }
        const m = Math.min(this.v * this.dt, d); this.x += Math.cos(this.h) * m; this.z += Math.sin(this.h) * m; yield;
      } this.v = 0; return true;
    }
    *drive(x, z) { const Y = this.yard; for (let i = 0; i < 4; i++) { const soft = Y.lying(null).map(([a, b, r, lv]) => [a, b, r + 16, lv]).filter(([a, b, r]) => Math.hypot(a - this.x, b - this.z) > 24), legs = MAP.path(this.x, this.z, 1, x, z, 1, { r: R - .5, want: 27, soft, stay: true }); if (!legs) return; let ok = true; for (const [a, b] of legs[0].pts.slice(1)) if (!(ok = yield* this.line(a, b))) break; if (ok) return; yield* this.wait(.4); } }
    /* a cat in the way makes room, or strikes first */
    bump(c) { this.yard.sound('pat', this, { v: .35, rate: .8 }); if (c.doll || c.mate || c.air || c.aside_ || c.asleep || c.mode === 'sleep') return; c.tell(chance(.6) ? c.cuff(this) : c.budge(this), 'busy'); }
    /* before it sets out somebody may get on; whoever has touched it hears at once that it will */
    *round(asked) {
      const Y = this.yard, b = this, start = function* () { yield* b.beep(0, 2, 4); b.says('开始清扫'); }; this.out = true; if (asked) yield* start(); this.invite(); for (let t = 0; t < (asked ? 7 : 17) && this.guest && !this.rider; t += this.dt) { if (this.guest.mode !== 'ride') this.guest = null; yield; } yield* this.wait(.7); if (!asked) yield* start(); yield* this.wait(.4);
      yield* this.line(...FRONT); this.audience(); for (const [x, z] of WAY) { yield* this.drive(x, z); if (chance(.3)) this.audience(); if (Y.sky.minute > 17.4 * HOUR || Y.sky.minute < 8 * HOUR) break; }
      yield* this.drive(...FRONT); this.says('清扫完成，回去充电'); yield* this.beep(4, 2, 0); /* it backs into its station */ yield* this.turn(Math.PI / 2); while (this.z > HOME[1] + .3) { this.z = Math.max(HOME[1], this.z - 11 * this.dt); this.x += (HOME[0] - this.x) * Math.min(1, 3 * this.dt); yield; } this.v = 0; this.out = false; this.guest = null;
    }
    /* whoever is near and awake may come along */
    invite() { const c = this.yard.idle().filter(q => (q.lv === 1 || q === this.yard.me) && !q.hoping && !q.promised && q.far(this) < 760 && !(q.spot && q.spot.jump)).map(q => [q.far(this) * (q === this.yard.me ? .25 : rand(.6, 1.4)), q]).sort((a, b) => a[0] - b[0])[0]?.[1]; this.guest = c || null; if (c) c.tell(c.ride(this), 'ride'); }
    /* and others look on */
    audience() { const l = this.yard.idle().filter(q => q.lv === 1 && q.afoot === false && !q.hoping && q.far(this) < 330 && !(q.spot && q.spot.tuck)).slice(0, 2), b = this; for (const c of l) c.aside(function* () { const end = this.t + rand(4, 8); while (this.t < end && b.out) { this.look = b.eye; yield; } this.look = null; }); }
    step(dt) {
      this.dt = dt; this.t += dt; if (this.still > 0) this.still -= dt; const h = this.h; if (this.story && this.story.next().done) this.story = null; const c = this.rider; if (c && !c.air) { const d = this.h - h; c.x = this.x; c.z = this.z; c.y = F + HIGH; c.lift = 0; c.h += d; c.aim += d; }
    }
  }

  const CATS = {
    /* up onto the machine, and round the house with it */
    *ride(b) { yield* this.reach(b.seat, 'trot'); if (this.spot !== b.seat) return; yield* this.be(P.sit, .4); this.look = null; const front = this.h - b.h; for (let t = 0; t < 1; t += this.dt) { const e = wrapAngle(-front) * this.dt; this.h += e; this.aim += e; yield; } if (chance(.4)) yield* this.be(P.loaf, .7); while (b.out && this.spot === b.seat) { if (chance(.5)) this.blinkSlow(); this.look = chance(.6) ? null : this.yard.interest(this); yield* this.wait(rand(1.4, 3)); } this.look = null; yield* this.wait(rand(.5, 1.6)); yield* this.leave(); },
    /* a stroke with the paw at the thing that hums */
    *cuff(b) { this.look = b.eye; yield* this.face(Math.atan2(b.z - this.z, b.x - this.x), .3); this.want = 0; this.take(P.swat, .16); yield* this.wait(.14); for (let i = 0; i < 2; i++) { this.punch = { leg: i ? 'fl' : 'fr', t: 0 }; this.yard.sound('pat', this, { v: .8 }); yield* this.wait(.26); } this.take(P.stand, .16); this.afoot = true; yield* this.budge(b); },
    /* out of its way, and then a long look after it */
    *budge(b) { let to = null; for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = this.x + Math.cos(a) * 74, z = this.z + Math.sin(a) * 74, off = Math.abs((x - b.x) * Math.sin(b.h) - (z - b.z) * Math.cos(b.h)); if (MAP.free(x, z, 1) < 13 || !MAP.sight(this.x, this.z, x, z, 1, 6)) continue; const s = Math.min(off, 60) + this.yard.clear(x, z, 1, [this]) * .5; if (!to || s > to[0]) to = [s, x, z]; } if (to) yield* this.travel(to[1], to[2], 'trot', 6, 1); this.look = b.eye; yield* this.be(P.sit, .4); yield* this.wait(rand(2, 4)); this.look = null; },
  };
  for (const k of Object.keys(CATS)) CT.YardCat.prototype[k] = CATS[k];

  CT.Yard.prototype.cleaner = function (dt) {
    if (!CT.yardThings.robot) return; const b = this.robot ||= new Robot(this), m = this.sky.minute / HOUR, i = HOURS.findIndex(([a, e]) => m >= a && m < e); if (i < 0) b.done = -1; else if (b.done !== i && !b.story && !this.hush) { b.done = i; b.story = b.round(); }
    b.step(dt); if (!this.things.has('dock')) { MAP.stand(...HOME, 1, 18); this.put('dock', 'dock', STATION[0], F, STATION[1], { now: true }); this.put('robot', 'robot', b.x, F, b.z, { now: true }); } const t = this.things.get('robot'); t.x = b.x; t.z = b.z;
  };
  /* touched: it sets out, or waits for a moment */
  CT.Yard.prototype.press = function (x, y, slack) { const b = this.robot; if (!b) return false; const [a, e] = this.at(b.x, F + 6, b.z); if (Math.hypot(a - x, (e - y) * 1.5) > 19 * this.k + slack) return false; if (!b.story) b.story = b.round(true); else if (b.out) { b.still = b.still > 0 ? 0 : 3; b.says(b.still ? '已暂停' : '继续清扫'); this.beep(b, b.still ? 1 : 3); } return true; };
}
