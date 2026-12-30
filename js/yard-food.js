/* What is in the bowls. Bowls stand on the veranda, in the kitchen and upstairs; each is a small picture of its own, drawn
   afresh whenever something is taken from it or put into it: an empty bowl, and in it every piece of food by itself.
   A cat takes one piece with every bite, the top ones first, until the bottom shows. Water sinks as it is drunk. */
{
  const { TAU, clamp, lerp } = CT, V = CT.yardView, S = CT.yardSet, FULL = 30, DEEP = 19.7, FLAT = .5, UP = .8387, HALF = 8, PIECE = 48, FINE = 5.612;
  /* the sheet: bowls 216 by 176 points, the middle of the rim at 108, 66, below them their fronts, then the pieces of food. Here each bowl gets a cell of three quarters of that size. */
  const SW = 216, SH = 176, Q = .75, W = SW * Q, H = SH * Q, MANY = 8, RISE = 5, SIZE = [-108 / (2 * FINE), -66 / (2 * FINE) - RISE, SW / (2 * FINE), SH / (2 * FINE)];
  /* the inner edge of each rim, in points of which 5.612 make a centimetre: 0 water, 1 the blue bowl, 2 the red one */
  const RIM = [[36.4, 17.5], [37.8, 19.1], [38.7, 19.1]];
  /* where they stand: floor, x, z */
  const PLACES = [[1, 1, -122, 29.3], [2, 1, -104, 26.3], [0, 1, -84, 30.3], [2, 1, -604.5, -617.3], [0, 1, -582.5, -613.3], [1, 2, 18, -311], [0, 2, 40, -307]];
  /* A bowl is filled by dropping one piece after another to the lowest place that is still free; a cat takes them out in the opposite order. */
  const heap = (seed, r1) => {
    const rnd = CT.seeded(seed), r0 = r1 - 6.5, list = []; for (let i = 0; i < FULL; i++) {
      let best = null; for (let n = 0; n < 90; n++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * (r1 - HALF * .7), x = Math.cos(a) * d, z = Math.sin(a) * d; let h = HALF * .55; for (const p of list) { const q = Math.hypot(p.x - x, p.z - z), t = HALF * 1.72; if (q < t) h = Math.max(h, p.h + Math.sqrt(t * t - q * q) * .82); } const room = lerp(r0, r1, clamp(h / DEEP)) - HALF * .62 - Math.max(0, h - DEEP) * 2.2; if (d > room) continue; const s = h + d * .02; if (!best || s < best.s) best = { s, x, z, h }; } if (!best) break; list.push({ ...best, kind: rnd() * 12 | 0, turn: (rnd() - .5) * .9 });
    } return list;
  };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };

  CT.YardFood = class {
    constructor() {
      this.dishes = PLACES.map(([kind, lv, x, z], id) => ({ id, kind, lv, x, y: S.LEVEL[lv], z, at: V.flat(x, S.LEVEL[lv], z), heap: kind ? heap(31 + id * 7, RIM[kind][0]) : null, left: 0 }));
      for (const d of this.dishes) d.left = d.kind ? Math.max(0, d.heap.length - 4 - d.id * 2) : 1; this.size = SIZE; this.stale = new Set(this.dishes.map(d => d.id)); this.tex = null;
    }
    full(i) { const d = this.dishes[i]; return d.heap ? d.heap.length : 1; }
    get(i) { return this.dishes[i].left; }
    /* is there anything to eat or to drink? */
    any(i) { const d = this.dishes[i]; return d.heap ? d.left > 0 : d.left > .06; }
    /* one bite, or one lap of the tongue; tells whether there was something */
    bite(i) { if (!this.any(i)) return false; const d = this.dishes[i]; d.left = d.heap ? d.left - 1 : Math.max(0, d.left - .012); this.stale.add(i); return true; }
    /* one piece more, or a little water */
    add(i) { const d = this.dishes[i], full = this.full(i); if (d.left >= full) return false; d.left = Math.min(full, d.left + (d.heap ? 1 : .04)); this.stale.add(i); return true; }
    /* the middle of the rim, and where the topmost piece lies, in centimetres of the picture */
    rim(i) { const { at } = this.dishes[i]; return [at[0], at[1] - RISE]; }
    top(i) { const d = this.dishes[i], p = d.heap?.[Math.max(0, Math.ceil(d.left) - 1)], [x, y] = this.rim(i); return p ? this.place(d, p) : [x, y + 5 / FINE]; }
    place(d, p) { return [d.at[0] + p.x / FINE, d.at[1] - RISE + (DEEP * UP + p.z * FLAT - p.h * UP) / FINE]; }
    /* where the n-th piece of a bowl will lie, for one that is still falling */
    spot(i, n) { const d = this.dishes[i], p = d.heap[n]; return { at: this.place(d, p), kind: p.kind, turn: p.turn, group: d.kind }; }

    /* ---- the pictures ---- */
    sheets(im) { this.sheet = im; this.stale = new Set(this.dishes.map(d => d.id)); }
    get fresh() { return this.stale.size > 0; }
    /* the graphics card starts anew: it has to be given all the bowls again */
    forget() { this.gl = this.tex = null; for (const d of this.dishes) this.stale.add(d.id); }
    /* where a bowl, or only its front, lies in the picture of all of them */
    cut(d, front) { return [d.id / MANY, front ? .5 : 0, 1 / MANY, .5]; }
    piece(c, kind, group, x, y, size, turn = 0) { const n = kind + (group - 1) * 12; c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(this.sheet, n % 6 * PIECE, SH * 2 + (n / 6 | 0) * PIECE, PIECE, PIECE, -size / 2, -size / 2, size, size); c.restore(); }
    /* the pieces in the light of the moment, for as long as they are in the air */
    tint([r, g, b]) { if (!this.sheet) return; const w = PIECE * 6, h = PIECE * 4, c = this.lit ||= canvas(w, h); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.drawImage(this.sheet, 0, SH * 2, w, h, 0, 0, w, h); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(${[r, g, b].map(v => Math.round(clamp(v) * 60))},${clamp(1 - (r + g + b) / 3) * .9})`; c.fillRect(0, 0, w, h); }
    fall(c, q, x, y, size) { if (!this.lit) return; const n = q.kind + (q.group - 1) * 12; c.save(); c.translate(x, y); c.rotate(q.turn); c.drawImage(this.lit.canvas, n % 6 * PIECE, (n / 6 | 0) * PIECE, PIECE, PIECE, -size / 2, -size / 2, size, size); c.restore(); }
    /* one bowl with what is in it now */
    paint(c, d) {
      const [a, b] = RIM[d.kind], s = 2 * Q; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; c.drawImage(this.sheet, d.kind * SW, 0, SW, SH, 0, 0, W, H); c.setTransform(s, 0, 0, s, 108 * Q, 66 * Q);
      if (!d.heap) { /* water: a round surface that gets smaller as it sinks */ const w = d.left; if (w < .02) return; const u = .12 + .72 * w, r = lerp(a - 7.4, a - .4, u), q = r * b / a, m = (1 - u) * DEEP * UP; c.save(); c.beginPath(); c.ellipse(0, 0, a, b, 0, 0, TAU); c.clip(); c.globalCompositeOperation = 'multiply'; c.beginPath(); c.ellipse(0, m, r, q, 0, 0, TAU); c.fillStyle = '#a3dafd'; c.fill(); c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(74,128,156,.62)'; c.lineWidth = .8; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath(); c.ellipse(0, m, r * .72, q * .66, 0, Math.PI * 1.08, Math.PI * 1.42); c.stroke(); c.restore(); return; }
      /* food: hidden by the rim in front, but a heap may rise above the one behind */
      c.save(); c.beginPath(); c.ellipse(0, 0, a + .4, b + .4, 0, 0, Math.PI); c.lineTo(-a - .4, -b - 16); c.lineTo(a + .4, -b - 16); c.closePath(); c.clip(); const list = d.heap.slice(0, d.left).sort((p, q) => p.z + p.h * .8 - q.z - q.h * .8);
      for (const p of list) this.piece(c, p.kind, d.kind, p.x, DEEP * UP + p.z * FLAT - p.h * UP, HALF * 2.42, p.turn); c.restore();
    }
    /* brings the picture of all the bowls up to date on the graphics card */
    lay(gl) {
      if (!this.sheet) return; const c = this.cell ||= canvas(W, H), f = this.front ||= canvas(W, H); if (this.gl !== gl) { this.gl = gl; this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, W * MANY, H * 2); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); for (const d of this.dishes) this.stale.add(d.id); }
      gl.bindTexture(gl.TEXTURE_2D, this.tex); for (const id of this.stale) { const d = this.dishes[id]; this.paint(c, d); gl.texSubImage2D(gl.TEXTURE_2D, 0, id * W, 0, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, W, H); f.imageSmoothingQuality = 'high'; f.drawImage(this.sheet, d.kind * SW, SH, SW, SH, 0, 0, W, H); gl.texSubImage2D(gl.TEXTURE_2D, 0, id * W, H, gl.RGBA, gl.UNSIGNED_BYTE, f.canvas); } gl.generateMipmap(gl.TEXTURE_2D); this.stale.clear();
    }
  };
}
