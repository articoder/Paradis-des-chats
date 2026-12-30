/* The window through which one looks at the yard. It can come nearer and go farther away, and move across the picture; it
   never leaves the picture. x and y are the middle of the view in centimetres of the picture, k the pixels for a centimetre. */
{
  const { clamp, lerp, smooth } = CT, [BX, BY, BW, BH] = CT.yardSet.BOX, MOST = 4.2, WIDE = 960, MIDDLE = -20;
  CT.YardCamera = class {
    constructor() { this.x = -300; this.y = MIDDLE; this.k = 1; this.w = this.h = 0; this.goal = null; this.hold = null; this.slip = [0, 0]; this.moved = 0; this.still = true; }
    /* What is seen at first: on a small screen the middle of the house, large enough to play with; the larger the window, the more of the house, until both floors and the garden are there from end to end. */
    get near() { const high = lerp(700, 1060, clamp((this.h - 800) / 640)) + 110 * clamp((this.w / this.h - 1.9) / .4) * clamp((1200 - this.h) / 400); return Math.max(Math.min(this.h / high, this.w / WIDE), this.h / (high + 100), .95); }
    get least() { return Math.max(this.w / BW, this.h / BH); }
    get most() { return Math.max(MOST, this.near * 1.4); }
    /* The middle of the first view: the old room when the window is narrow; from the kitchen to the old room on a tablet; the garden with its pond as well on a wide screen, and on a very wide one everything from the television to the desk in the study. */
    home() { const k = clamp(this.near, this.least, this.most), W = this.w / k, x = W < 860 ? lerp(-20, -130, clamp((W - 260) / 600)) : lerp(-130, -350, smooth(900, 1800, W)); return { k, ...this.inside(x, MIDDLE - (this.h / k - 560) * .3, k) }; }
    inside(x, y, k) { const a = this.w / k / 2, b = this.h / k / 2; return { x: BW < 2 * a ? BX + BW / 2 : clamp(x, BX + a, BX + BW - a), y: BH < 2 * b ? BY + BH / 2 : clamp(y, BY + b, BY + BH - b) }; }
    resize(w, h) { const first = !this.w, rate = first ? 0 : this.k / this.near; this.w = w; this.h = h; if (first || !this.moved) Object.assign(this, this.home()); else { this.k = clamp(this.near * rate, this.least, this.most); Object.assign(this, this.inside(this.x, this.y, this.k)); } this.goal = this.hold = null; this.slip = [0, 0]; this.still = false; }
    /* from the window to the picture and back */
    flat(px, py) { return [(px - this.w / 2) / this.k + this.x, (py - this.h / 2) / this.k + this.y]; }
    screen(X, Y) { return [(X - this.x) * this.k + this.w / 2, (Y - this.y) * this.k + this.h / 2]; }
    /* come nearer or go away by a factor; what lies under px, py stays there */
    zoom(f, px = this.w / 2, py = this.h / 2, quick) { const g = this.goal && this.goal.at ? this.goal : null, at = g && Math.hypot(g.px - px, g.py - py) < 3 ? g.at : this.flat(px, py), k = clamp((g ? g.k : this.k) * f, this.least, this.most); this.slip = [0, 0]; this.moved = 1; if (quick) { this.k = k; Object.assign(this, this.inside(at[0] - (px - this.w / 2) / k, at[1] - (py - this.h / 2) / k, k)); this.goal = null; this.still = false; } else this.goal = { k, at, px, py }; }
    /* the picture follows a hand */
    drag(dx, dy) { this.goal = null; this.moved = 1; Object.assign(this, this.inside(this.x - dx / this.k, this.y - dy / this.k, this.k)); this.still = false; }
    /* let go: it glides on for a moment */
    release(vx, vy) { this.slip = [-vx / this.k, -vy / this.k]; }
    /* go and look at a place; without one, back to the first view */
    look(X, Y, k) { const g = X === undefined ? this.home() : { k: clamp(k || this.k, this.least, this.most) }; if (X !== undefined) Object.assign(g, this.inside(X, Y, g.k)); this.slip = [0, 0]; this.moved = X === undefined ? 0 : 1; this.goal = { ...g, slow: true }; }
    get away() { const h = this.home(); return Math.abs(Math.log(this.k / h.k)) > .04 || Math.hypot(this.x - h.x, this.y - h.y) > 12; }
    /* tells whether it moved */
    step(dt) {
      const { goal: g, slip } = this; if (g) {
        const e = 1 - Math.exp(-(g.slow ? 4.2 : 11) * dt), k = Math.exp(lerp(Math.log(this.k), Math.log(g.k), e)); if (g.at) { this.k = k; Object.assign(this, this.inside(g.at[0] - (g.px - this.w / 2) / k, g.at[1] - (g.py - this.h / 2) / k, k)); } else { this.k = k; Object.assign(this, this.inside(lerp(this.x, g.x, e), lerp(this.y, g.y, e), k)); }
        if (Math.abs(Math.log(this.k / g.k)) < .0015 && (g.at || Math.hypot(this.x - g.x, this.y - g.y) < .1)) this.goal = null; return true;
      }
      if (Math.abs(slip[0]) + Math.abs(slip[1]) > 2) { const q = Math.exp(-4.5 * dt); Object.assign(this, this.inside(this.x + slip[0] * dt, this.y + slip[1] * dt, this.k)); slip[0] *= q; slip[1] *= q; return true; }
      const was = this.still; this.still = true; return !was;
    }
  };
}
