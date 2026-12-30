/* The lock that keeps paws in the toy (妹宝锁), for screens that are touched. Whoever wants to leave rests a finger on the red paw; after
   half a second a small wooden board unfolds under it, and the paw is now a knob that has to be drawn along a crooked groove to a little
   door. A person needs two or three seconds for it. A paw that pats, rests, strokes or scratches does not get there: the knob goes along
   the groove and nowhere else, not faster than a hand, and it slips back when the finger leaves the groove or a second one comes near it.
   The board shows one of six ways, never the same twice running. It is still and nearly silent: there is nothing to hunt.
   Groove: the ways, and how a point lies to them. Latch: the rules alone, so that a program can try them a million times (without a page).
   Lock: the board on the screen, and the history of the browser, so that a stroke from the edge does not leave the page either. */
{
  const { clamp, lerp } = CT, hyp = Math.hypot;
  /* A board in pixels: the grid on which the ways run (four columns, three rows), the rim round it, and how round the turns are. The painted boards (art/lock.webp) have the same measures. */
  const STEP = 84, EDGE = 36, ROUND = 22, WIDE = 3 * STEP + 2 * EDGE, HIGH = 2 * STEP + 2 * EDGE;
  /* from the upper right corner to the lower left one: left, right, down, up. Each of them goes back once, so that no stroke across the board comes near it. */
  const WAYS = ['LLDRDLL', 'LLLDRDL', 'DDLULDL', 'DLULLDD', 'LDDLULD', 'LDRDLLL'];

  /* `turn`: from the other end; `flip`: seen in a mirror. So a way can begin in every corner. */
  class Groove {
    constructor(k, turn = 0, flip = 0) {
      let x = 3, y = 0; const grid = [[x, y]]; for (const m of WAYS[k]) { x += m === 'L' ? -1 : m === 'R' ? 1 : 0; y += m === 'D' ? 1 : m === 'U' ? -1 : 0; grid.push([x, y]); }
      let c = grid.filter((p, i) => !i || i === grid.length - 1 || (grid[i - 1][0] === p[0]) !== (grid[i + 1][0] === p[0])).map(([a, b]) => [EDGE + STEP * (flip ? 3 - a : a), EDGE + STEP * b]); if (turn) c = c.reverse();
      /* the turns are quarters of a circle */ const p = this.p = [c[0]]; this.turns = []; for (let i = 1; i < c.length - 1; i++) { const o = c[i], u = [Math.sign(c[i - 1][0] - o[0]), Math.sign(c[i - 1][1] - o[1])], v = [Math.sign(c[i + 1][0] - o[0]), Math.sign(c[i + 1][1] - o[1])]; for (let j = 0; j <= 8; j++) { const a = j / 8 * Math.PI / 2, s = 1 - Math.sin(a), t = 1 - Math.cos(a); p.push([o[0] + (u[0] * s + v[0] * t) * ROUND, o[1] + (u[1] * s + v[1] * t) * ROUND]); } this.turns.push(p.length - 5); } p.push(c[c.length - 1]);
      const s = this.s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.long = s[s.length - 1]; this.turns = this.turns.map(i => s[i]);
    }
    at(d) { const { p, s } = this; let i = 1; while (i < s.length - 1 && s[i] < d) i++; const t = clamp((d - s[i - 1]) / (s[i] - s[i - 1])); return [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)]; }
    /* the nearest place of the groove between two lengths, and how far it is from there */
    near(x, y, from, to) { const { p, s } = this; let best = { s: from, d: Infinity }; for (let i = 1; i < p.length; i++) { const a = s[i - 1], b = s[i]; if (b < from || a > to) continue; const [px, py] = p[i - 1], ex = (p[i][0] - px) / (b - a), ey = (p[i][1] - py) / (b - a), l = clamp((x - px) * ex + (y - py) * ey, Math.max(0, from - a), Math.min(b, to) - a), d = hyp(px + ex * l - x, py + ey * l - y); if (d < best.d) best = { s: a + l, d }; } return best; }
  }

  /* The rules. Seconds and pixels; `z` is the scale of the board.
     hold: so long a finger rests before the board comes, and it may stir by `still` meanwhile. near: as far from the middle of the groove the finger still moves the knob; lost: from there on the knob has slipped away from it. ahead: so far in front of the knob the finger may be, along the groove; the knob comes after it. quick: so fast the knob goes at most, after a start of `leap` pixels.
     home: so near the end it is at the door; end: so long it stays there. wait: so long the board stays when nobody holds the knob. beside: another finger closer than this belongs to the same paw. idle: a paw that only lies there. */
  const RULES = { hold: .55, still: 14, near: 34, lost: 64, ahead: 105, quick: 1800, leap: 90, home: 20, end: .2, wait: 3, beside: 170, idle: 6, grip: 42 };
  class Latch {
    constructor(tell = () => {}) { this.tell = tell; this.state = 'shut'; this.id = null; this.dead = new Set(); }
    get open() { return this.state === 'open'; }
    /* somebody rests a finger where the way out begins; `since`: it has been lying there already */
    press(id, x, y, t, since = 0) { if (this.state !== 'shut') return false; Object.assign(this, { state: 'press', id, x, y, x0: x, y0: y, t0: t - since, t }); return true; }
    /* the board has been laid at (ox, oy); the finger holds the knob if it lies under it */
    lay(groove, ox, oy, z, t) { const [a, b] = groove.p[0], here = hyp(ox + a * z - this.x, oy + b * z - this.y) < RULES.grip; Object.assign(this, { state: 'open', groove, ox, oy, z, s: 0, far: 0, may: RULES.leap, t, moved: t, there: null, passed: 0 }); if (!here) this.drop(t); }
    /* nobody holds the knob: it goes back to its place and waits a little */
    drop(t) { if (this.id !== null) this.dead.add(this.id); this.id = null; this.s = 0; this.far = 0; this.passed = 0; this.there = null; this.until = t + RULES.wait; }
    slip(t) { this.was = this.s; this.drop(t); this.tell('slip'); }
    shut(why) { if (this.state === 'shut') return; const from = this.state; this.state = 'shut'; if (this.id !== null) this.dead.add(this.id); this.id = null; this.tell('shut', why, from); }
    onBoard(x, y) { const a = (x - this.ox) / this.z, b = (y - this.oy) / this.z; return a > 0 && a < WIDE && b > 0 && b < HIGH; }
    /* another finger comes down. True: it is meant for the board */
    touch(id, x, y, t) {
      if (this.state === 'press') { if (hyp(x - this.x, y - this.y) < RULES.beside) this.shut('two'); return false; } if (this.state !== 'open') return false; const on = this.onBoard(x, y);
      if (this.id !== null) { if (hyp(x - this.x, y - this.y) < RULES.beside) this.slip(t); return on; }
      const [a, b] = this.groove.p[0]; if (!this.dead.size && hyp(this.ox + a * this.z - x, this.oy + b * this.z - y) < RULES.grip) { Object.assign(this, { id, x, y, t, moved: t, may: RULES.leap }); return true; }
      if (on && !this.dead.size) this.shut('beside'); return on;
    }
    move(id, x, y, t) {
      if (id !== this.id) return; if (this.state === 'press') { if (hyp(x - this.x0, y - this.y0) > RULES.still) this.shut('moved'); return; } if (this.state !== 'open') return;
      /* in small steps: a page that is late reports a long way at once */ const { x: a, y: b, t: t0 } = this, n = Math.max(1, Math.ceil(hyp(x - a, y - b) / 7)), dt = Math.max(0, t - t0) / n; for (let i = 1; i <= n && this.id !== null; i++) this.slide(lerp(a, x, i / n), lerp(b, y, i / n), t0 + dt * i, dt); if (this.id !== null) { this.x = x; this.y = y; this.t = t; }
    }
    slide(x, y, t, dt) {
      const { groove: g, z } = this, a = (x - this.ox) / z, b = (y - this.oy) / z, q = g.near(a, b, this.s - 26, this.s + RULES.ahead); this.may = Math.min(RULES.leap, this.may + RULES.quick * dt); if (q.d > RULES.lost) return this.slip(t); if (q.d > RULES.near) return;
      const go = Math.min(q.s - this.s, this.may); if (Math.abs(go) < .01) return; if (go > 0) this.may -= go; this.s += go; if (Math.abs(this.s - this.far) > 6) { this.far = this.s; this.moved = t; } const n = g.turns.filter(d => d < this.s).length; if (n > this.passed) { this.passed = n; this.tell('turn', n); } if (this.s < g.long - RULES.home) this.there = null; else this.there ??= t;
    }
    lift(id, t) { this.dead.delete(id); if (id !== this.id) return; if (this.state === 'press') { this.id = null; this.state = 'shut'; this.tell('short'); } else if (this.state === 'open') { this.drop(t); this.dead.delete(id); } }
    step(t) {
      if (this.state === 'press') { if (t - this.t0 >= RULES.hold) this.tell('open'); return; } if (this.state !== 'open') return;
      if (this.id === null) { if (t > this.until) this.shut('waited'); return; } if (this.there !== null) { if (t - this.there >= RULES.end) { this.state = 'done'; this.dead.add(this.id); this.id = null; this.tell('done'); } } else if (t - this.moved > RULES.idle) this.shut('idle');
    }
  }
  /* Where the board goes: its groove begins under the finger, and it lies wholly on the screen. Which corner the groove begins in follows from that; between equals, and for the way itself, chance decides. */
  let last = -1;
  const layBoard = (x, y, W, H, z = 1, luck = Math.random, rim = 7) => {
    const all = []; let k = luck() * (WAYS.length - (last < 0 ? 0 : 1)) | 0; if (last >= 0 && k >= last) k++; last = k;
    for (const flip of [0, 1]) for (const turn of [0, 1]) { const g = new Groove(k, turn, flip), [a, b] = g.p[0], ox = x - a * z, oy = y - b * z, X = clamp(ox, rim, Math.max(rim, W - rim - WIDE * z)), Y = clamp(oy, rim, Math.max(rim, H - rim - HIGH * z)); all.push({ k, flip, turn, groove: g, ox: X, oy: Y, z, off: Math.round(hyp(X - ox, Y - oy) / 8) }); }
    const least = Math.min(...all.map(o => o.off)), best = all.filter(o => o.off === least); return best[luck() * best.length | 0];
  };

  /* ---- the lock on the page ---- */
  const HOW = '按住右上角猫爪，沿木槽拉到小门', /* on the painted sheet, in css pixels: a board with a rim of four, and the whole sheet */ CELL = [332, 248], SIZE = [996, 562];
  const STOCK = 8, now = () => performance.now() / 1000, spot = (x, y) => `${-x}px ${-y}px`;
  class Lock {
    constructor(app, store) {
      this.app = app; this.store = store; this.set = store.get('lock', '1') === '1'; this.latch = new Latch((what, a, b) => this.told(what, a, b)); this.said = {}; this.shown = 0; this.up = false; this.under = ''; this.stock = history.state?.paws || 0; /* a page of its own, opened from the home screen, has no tabs, no address, and nothing before it to which one could go back */ this.alone = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
      const box = this.box = document.createElement('div'); box.id = 'latch'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<svg class="rest" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="run" cx="60" cy="60" r="52" pathLength="100"/></svg><div class="board"><i class="wood"></i><svg class="way"><path class="cut"/><path class="lit wide"/><path class="lit"/></svg><i class="door"></i><i class="knob"></i></div>'; document.getElementById('bar').after(box);
      const at = q => box.querySelector(q); Object.assign(this, { ring: at('.rest'), board: at('.board'), wood: at('.wood'), cut: at('.cut'), lit: [...box.querySelectorAll('.lit')], door: at('.door'), knob: at('.knob') }); this.listen();
    }
    /* it is there for paws only: whoever uses a mouse clicks as before */
    get on() { return this.set && this.app.mode === 'touch'; }
    turn(on) { this.set = on; this.store.set('lock', on ? '1' : '0'); this.latch.shut('off'); on ? this.fetch() : this.free(); }
    /* the painted boards are fetched as soon as somebody touches the page. Until they are here a plain board does as well */
    fetch() { if (this.sheet || !this.set) return; const im = this.sheet = new Image(); im.onload = () => { const u = `url(${im.src})`; for (const e of [this.wood, this.door, this.knob]) { e.style.backgroundImage = u; e.style.backgroundSize = `${SIZE[0]}px ${SIZE[1]}px`; } this.box.classList.add('painted'); }; im.onerror = () => { this.sheet = null; }; im.src = 'art/lock.webp' + CT.mark; CT.audio.shelf.want(['snap', 'slide']); }
    /* the same words not again and again, however often a paw pats */
    hint(text = HOW, ms = 2800, gap = 6) { const t = now(); if (t - (this.said[text] ?? -99) < gap) return; this.said[text] = t; this.app.say(text, ms); }

    listen() {
      const { latch } = this, finger = e => e.pointerType !== 'mouse', time = e => (e.timeStamp || performance.now()) / 1000, mine = e => { e.stopPropagation(); this.app.tapped = performance.now(); }, seal = document.getElementById('seal');
      addEventListener('pointerdown', e => {
        if (!finger(e)) return; this.fetch(); const { app } = this, x = e.clientX, y = e.clientY, t = time(e); if (latch.touch(e.pointerId, x, y, t)) { mine(e); return; }
        /* no pat turns it off either: its own switch on the home screen lies behind the groove as well */
        if (this.on && app.room && !app.busy && app.bLock.contains(e.target)) { mine(e); const b = app.bLock.getBoundingClientRect(); this.press(e.pointerId, x, y, { t, at: [b.left + b.width / 2, b.top + b.height / 2], home: true, done: () => app.flipLock() }); return; }
        if (!this.set || app.room || app.busy || !seal.contains(e.target) || document.getElementById('tray').classList.contains('open')) return; mine(e); app.setMode('touch'); const b = seal.getBoundingClientRect(); this.press(e.pointerId, x, y, { t, at: [b.left + b.width / 2, b.top + b.height / 2], seal, done: () => app.openTray(true) });
      }, true);
      addEventListener('pointermove', e => { if (!finger(e)) return; const own = latch.dead.has(e.pointerId) || latch.id === e.pointerId && (latch.open || this.way?.seal); latch.move(e.pointerId, e.clientX, e.clientY, time(e)); if (own) mine(e); }, true);
      for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!finger(e)) return; const own = latch.dead.has(e.pointerId) || latch.id === e.pointerId && (latch.open || this.way?.seal); latch.lift(e.pointerId, time(e)); if (own) { mine(e); if (this.app.touches.delete(e.pointerId)) this.app.toy?.pawUp(e.pointerId); } }, true);
      addEventListener('touchend', () => this.guard(), { passive: true, capture: true }); addEventListener('resize', () => latch.shut('turned')); document.addEventListener('visibilitychange', () => { latch.shut('away'); latch.dead.clear(); }); addEventListener('popstate', e => this.back(e));
    }
    /* A finger rests where the way out begins. at: where the groove is to begin (or else under the finger); since: how long it has been resting; take: the board has come and the finger belongs to it now; done: it has reached the door */
    press(id, x, y, o) {
      if (!this.latch.press(id, x, y, o.t ?? now(), o.since || 0)) return; this.latch.dead.clear(); this.way = o; this.slips = 0; const { ring } = this, left = Math.max(.1, RULES.hold - (o.since || 0)), [a, b] = o.at || [x, y]; o.seal?.classList.add('held'); ring.style.transform = `translate3d(${a - 60}px, ${b - 60}px, 0)`; ring.style.setProperty('--long', left - .08 + 's'); ring.classList.add('on');
    }
    told(what, a, b) {
      const { way, box, ring } = this; if (what === 'turn') { CT.audio.play('snap', this.pan(), { v: .3, rate: 1.35 + .05 * a, wet: .12 }); return; }
      if (what === 'open') { ring.classList.remove('on'); this.unfold(); return; } if (what === 'slip') { this.door.classList.remove('ajar'); CT.audio.play('slide', this.pan(), { v: .22, rate: 1.5 }); if (++this.slips === 2) this.hint('慢一点，手指别离开木槽', 2400, 0); return; }
      ring.classList.remove('on'); way?.seal?.classList.remove('held', 'away'); if (what === 'short') { if (way?.seal) this.hint(); return; }
      if (what === 'done') { this.shown = this.goal(); this.latch.state = 'shut'; box.classList.add('in'); CT.audio.play('snap', this.pan(), { v: .5, rate: 1.05 }); this.under = ''; this.app.hush(); way.done(); } if (what === 'shut' && b !== 'open') return; this.up = false; this.under = ''; this.board.classList.remove('up'); clearTimeout(this.wipe); this.wipe = setTimeout(() => box.classList.remove('in'), 260);
    }
    pan() { return clamp((this.lies ? this.lies.ox + WIDE / 2 : 0) / (this.app.w || 1)); }
    /* the board comes: one of the ways, beginning under the finger */
    unfold() {
      const { app, latch, way, board, box } = this, { w, h } = app, z = Math.min(1, (w - 14) / WIDE, (h - 14) / HIGH), [x, y] = way.at || [latch.x, latch.y], o = this.lies = layBoard(x, y, w, h, z), g = o.groove, [a, b] = g.p[0], [c, d] = g.p[g.p.length - 1], path = 'M' + g.p.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
      way.take?.(); latch.lay(g, o.ox, o.oy, z, now()); this.up = true; this.shown = 0; { /* what it says stands below the board where it would lie on it */ const low = o.oy + HIGH * z + 14; this.under = o.oy < 130 && Math.abs(o.ox + (WIDE * z - w) / 2) < WIDE * z / 2 + 150 && low + 44 < h ? low + 'px' : ''; } box.classList.remove('in'); way.seal?.classList.add('away'); /* it grows out of the place under the finger */ board.style.left = o.ox + a * (z - 1) + 'px'; board.style.top = o.oy + b * (z - 1) + 'px'; board.style.setProperty('--z', z); board.style.transformOrigin = `${a}px ${b}px`; this.wood.style.backgroundPosition = spot(CELL[0] * (o.k % 3), CELL[1] * (o.k / 3 | 0)); this.wood.style.transform = o.flip ? 'scaleX(-1)' : '';
      for (const p of [this.cut, ...this.lit]) { p.setAttribute('d', path); if (p !== this.cut) p.style.strokeDasharray = g.long.toFixed(1); } this.door.style.left = c - 31 + 'px'; this.door.style.top = d - 34 + 'px'; this.door.classList.remove('ajar'); this.draw(); board.classList.add('up'); CT.audio.play('slide', this.pan(), { v: .3, rate: 1.25 }); this.hint('沿着木槽，把猫爪拉到小门', 3400, 0);
    }
    goal() { const { latch } = this, g = latch.groove; return latch.there !== null ? g.long : latch.s; }
    draw() { const g = this.lies.groove, [x, y] = g.at(this.shown), { latch } = this; this.knob.style.transform = `translate3d(${(x - 32).toFixed(2)}px, ${(y - 32).toFixed(2)}px, 0) scale(${latch.id !== null ? 1.06 : 1})`; for (const p of this.lit) p.style.strokeDashoffset = (g.long - this.shown).toFixed(1); this.door.classList.toggle('ajar', this.shown > g.long - 70); }
    step(dt) { const { latch, app } = this; if (latch.state !== 'shut' && (app.busy || app.room !== !!this.way.home)) latch.shut('gone'); latch.step(now()); if (!this.up) return; const to = this.goal(), was = this.shown; this.shown = Math.abs(to - was) < .2 ? to : CT.damp(was, to, to >= was ? 42 : 9, dt); if (this.shown !== was || latch.id !== this.holds) { this.holds = latch.id; this.draw(); } }

    /* ---- the way back in the history ----
       In a tab of Safari a stroke from the left edge leads to the page before this one, whenever this page is too busy to say no in time. So some entries of its own lie in front of it (STOCK): such a stroke, or a paw on the button for going back, takes one of them away and nothing else happens. They tell their own number, which outlasts a reload. Whoever goes home by the right way takes them along. */
    guard() { const { app } = this; if (!this.on || this.alone || app.room || !app.toy) return; let n = history.state?.paws || 0; if (n >= STOCK) return; try { while (n < STOCK) history.pushState({ paws: ++n }, '', location.href); this.stock = n; } catch { /* a page inside another one */ } }
    free() { const n = history.state?.paws || 0; if (!n) return; this.going = true; try { history.go(-n); } catch { this.going = false; } }
    back(e) {
      const { app, stock, going } = this; this.stock = e.state?.paws || 0; this.going = false; /* somebody has written another toy into the address */ if (!going && (!this.on || app.room || !app.toy || !e.state && stock !== 1)) return;
      /* the entry may still name the toy before this one */ app.hash(app.room || !app.toy ? '' : '#' + CT.toys[app.index].id); if (!going) this.hint('锁着呢。要出来：' + HOW, 3600, 3);
    }
  }
  Object.assign(CT, { Groove, Latch, Lock, layBoard, lockHow: HOW, lockRules: RULES, lockBoard: { WIDE, HIGH, EDGE, STEP, WAYS } });
}
