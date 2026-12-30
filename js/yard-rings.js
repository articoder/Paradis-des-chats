/* Round things — a head, a body, a foot — are painted from several sides, from the front to the back, all of them turned to the
   left. Between two neighbouring pictures lies a net: every knot has its place in the one and in the other. While something
   turns, the knots go from the one place to the other and carry both pictures with them, and the one goes over into the
   other. So every direction has a picture of its own, and there is no moment at which one takes the place of the next.
   Turned to the right it is the same, turned over. Exactly from the front and from behind the picture turned over is not quite
   the same as the picture itself; there the net is laid so that both are equally wide everywhere, and only the paint changes,
   softly. The nets are in art/rings.json for the people, and in art/cat-rings.json for the cats. */
{
  const { clamp, lerp, smooth, damp, wrapAngle } = CT, RAD = Math.PI / 180;
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  /* The file → { who: { piece: { at: [angles], pairs: [{ n, a, b, tri, c, s, S, o, O }] } } }. c: where between the two the one picture goes over into the other: there where both together are stretched least. a, b: x, y in the one and in the other picture, in centimetres; s, S: where a knot is drawn at the front end and at the far end; o, O: the place that lies at the mirrored spot there */
  const read = J => {
    const I = new Int16Array(bytes(J.int).buffer), T = bytes(J.tri), out = {}; let i = 0, t = 0;
    const take = (n, from) => { const p = new Float32Array(2 * n); for (let c = 0; c < 2; c++) { let sum = 0; for (let k = 0; k < n; k++) { const v = I[i++]; p[2 * k + c] = from ? from[2 * k + c] + v / 100 : (sum += v) / 100; } } return p; };
    for (const who in J.who) { out[who] = {}; for (const piece in J.who[who]) { const [at, sizes, over] = J.who[who][piece], pairs = sizes.map(([n, m], k) => { const a = take(n), b = take(n, a), P = { n, a, b, tri: T.subarray(t, t += 3 * m), c: over ? over[k] : .5 }; if (!k) { P.s = take(n, a); P.o = take(n, a); } if (k === sizes.length - 1) { P.S = take(n, b); P.O = take(n, b); } return P; }); out[who][piece] = { at, pairs }; } }
    /* nets of the same kind between two postures that are seen from the same side; A, B: where a knot is drawn there, when both halves are made alike */ if (J.melt) out.melt = J.melt.map(([from, to, view, n, m, ends]) => { const a = take(n), b = take(n, a), p = { from, to, view, n, a, b, tri: T.subarray(t, t += 3 * m) }; if (ends) { p.A = take(n, a); p.B = take(n, b); } return p; });
    return out;
  };
  const Q = [0, 0, 0]; /* where a point goes: x, y on the picture, and how near it is */
  /* where on the sheet a place is painted. rec: a piece (left, top, width, height there, then its upper left corner and its size in centimetres), f: -1 if this one is painted turned to the right */
  const uvs = (p, [ax, ay, w, h, ox, oy, cw, ch], f, W, H, hem) => { const o = new Float32Array(p.length); for (let k = 0; k < p.length; k += 2) { let u = (f * p[k] - ox) / cw * (w - 1), v = (oy - p[k + 1]) / ch * (h - 1); { /* a net is a little larger than its picture; the clear rim of the picture goes on there, not the next picture on the sheet */ const e = hem ? 1 : 0; u = clamp(u, e, w - 1 - e); v = clamp(v, e, h - 1 - e); } o[k] = (ax + .5 + u) / W; o[k + 1] = (ay + .5 + v) / H; } return o; };
  /* what a figure has of such a piece: the net and where all its pictures lie on the sheet; `over`: what may be laid over it, such as closed eyes, also from every side; `mirror`: its pictures when it is turned to the right, if they are not the same turned over; `margin`: how wide the clear rim of what is laid over it is */
  class Round {
    constructor({ at, pairs }, recs, [W, H], over = {}, { mirror = recs, margin: M = 13 } = {}) {
      const map = (p, k, hem, l = recs) => l[k] && uvs(p, l[k].at, l[k].f || 1, W, H, hem); this.at = at; this.last = pairs.length - 1;
      this.pairs = pairs.map((P, k) => { const { n, a, b, tri, c = .5, s, S, o, O } = P; return { n, tri, c, A: s || a, B: S || b, a: map(a, k), b: map(b, k + 1), o: o && map(o, k, false, mirror), O: O && map(O, k + 1, false, mirror) }; });
      this.over = Object.fromEntries(Object.entries(over).map(([name, l]) => [name, pairs.map((P, k) => {
        if (!l[k] && !l[k + 1]) return null;
        /* a triangle belongs to it if one of its corners, or its middle, lies on what is painted */ const has = (p, rec, i) => { if (!rec) return false; const [, , w, h, ox, oy, cw, ch] = rec.at, x0 = ox + M / (w - 1) * cw, x1 = ox + cw - M / (w - 1) * cw, y1 = oy - M / (h - 1) * ch, y0 = oy - ch + M / (h - 1) * ch; let l_ = 1e9, r = -1e9, d = 1e9, u = -1e9; for (let c = 0; c < 3; c++) { const j = P.tri[i + c]; l_ = Math.min(l_, p[2 * j]); r = Math.max(r, p[2 * j]); d = Math.min(d, p[2 * j + 1]); u = Math.max(u, p[2 * j + 1]); } return l_ < x1 && r > x0 && d < y1 && u > y0; };
        const ids = [], place = new Map(), tri = []; for (let i = 0; i < P.tri.length; i += 3) if (has(P.a, l[k], i) || has(P.b, l[k + 1], i)) for (let c = 0; c < 3; c++) { const j = P.tri[i + c]; if (!place.has(j)) { place.set(j, ids.length); ids.push(j); } tri.push(place.get(j)); }
        const none = r => { const [ax, ay] = r.at, o = new Float32Array(2 * P.n); for (let j = 0; j < P.n; j++) { o[2 * j] = (ax + 1.5) / W; o[2 * j + 1] = (ay + 1.5) / H; } return o; }; return { ids, tri: Uint8Array.from(tri), a: l[k] ? map(P.a, k, true, l) : none(l[k + 1]), b: l[k + 1] ? map(P.b, k + 1, true, l) : none(l[k]), o: P.o && map(P.o, k, true, l) };
      })]));
    }
  }
  /* one of them as it is seen now */
  class Turn {
    constructor(shape) { this.shape = shape; this.deg = this.v = this.t = this.w = this.i = 0; this.m = this.want = this.hand = 1; this.side = this.off = 0; this.spot = new Float32Array(3 * 256); this.other = false; }
    /* deg: -180 to 180, 0 looking at us, more than 0 to the left of the picture */
    turn(deg, dt, now) {
      /* as long as the nets are on their way nothing is seen */ if (!this.shape) { this.deg = deg; return; }
      const { at, last } = this.shape, m = deg < 0 ? -1 : 1, a = Math.min(180, Math.abs(deg)); let i = 0; while (i < last && a > at[i + 1]) i++;
      const span = at[i + 1] - at[i], t = clamp((a - at[i]) / span), rate = now || !(dt > 0) ? 0 : Math.abs(wrapAngle((deg - this.deg) * RAD)) / RAD / dt; this.v = now ? 0 : damp(this.v, Math.min(rate, 400), 14, dt); this.deg = deg; this.i = i; this.t = t; this.m = m;
      /* near the ends: whose paint is seen, that of the left or that of the right */ const end = Math.min(a, 180 - a), room = Math.min(5, (a < 90 ? at[1] : 180 - at[last]) * .5); if (now || end > Math.min(2, room * .4)) this.want = m; this.hand = now ? this.want : clamp(this.hand + clamp(this.want - this.hand, -dt / .05, dt / .05), -1, 1); let other = (1 - m * this.hand) / 2; const most = 1 - smooth(Math.min(2, room * .4), room, end); if (other > most) { other = most; this.hand = m * (1 - 2 * other); }
      /* The one picture goes over into the other in a short stretch; the quicker something turns, the longer that stretch is */
      const e = lerp(.1, .34, smooth(15, 150, this.v)), lo = i ? 0 : room / span, hi = i === last ? 1 - room / span : 1, c = clamp(this.shape.pairs?.[i].c ?? .5, lo + .12, hi - .12), h = Math.min(e, c - lo, hi - c), w = smooth(c - h, c + h, t);
      /* and what comes to rest in this very stretch goes on to the nearer of the two, so that nobody stands there with both faces at once */
      if (now || w > .6) this.side = w > .5 ? 1 : 0; else if (w < .4) this.side = 0; const still = (1 - smooth(4, 14, this.v)) * (this.side - w); this.off = now ? still : damp(this.off, still, 7, dt); this.w = clamp(w + this.off * smooth(0, .12, Math.min(t - lo, hi - t))); this.other = end < room && (i === 0 || i === last) && other > 0; if (this.other) this.w = other;
    }
    /* Lays it down. put(x, y): writes into Q where a point goes; x counts from the axis, to the right of the picture */
    draw(pen, put) {
      if (!this.shape) return;
      const { shape, i, t, m, w, spot, other } = this, P = shape.pairs[i], { n, A, B, tri } = P, O = pen.O, from = O.n; let u = P.a, U = P.b; if (other) { if (i) { u = P.b; U = P.O; } else U = P.o; }
      for (let k = 0, j = 0; k < n; k++, j += 2) { put(m * (A[j] + (B[j] - A[j]) * t), A[j + 1] + (B[j + 1] - A[j + 1]) * t); const q = 3 * k; spot[q] = Q[0]; spot[q + 1] = Q[1]; spot[q + 2] = Q[2]; pen.pair(Q[0], Q[1], Q[2], u[j], u[j + 1], U[j], U[j + 1], w); }
      O.web(from, tri);
    }
    /* and over it, on the same net, what belongs to it */
    /* fold: [x, y of the lips, the way down from there, how far it is open, how wide]: what lies below the lips is drawn up to them */
    lay(pen, name, a, fold = null) {
      if (!this.shape) return;
      const { shape, i, w, spot, other } = this, P = shape.over[name][i]; if (!P || a <= 0 || other && i) return; const { ids, tri, o } = P, O = pen.O, from = O.n, all = pen.a, u = P.a, U = other ? o : P.b; pen.a *= a;
      for (const j of ids) { const q = 3 * j, e = 2 * j; let X = spot[q], Y = spot[q + 1]; if (fold) { const [x, y, ux, uy, g, h] = fold, dx = X - x, dy = Y - y, d = dx * ux + dy * uy; if (d > 0) { const s = (dy * ux - dx * uy) * h; X = x + d * g * ux - s * uy; Y = y + d * g * uy + s * ux; } } pen.pair(X, Y, spot[q + 2], u[e], u[e + 1], U[e], U[e + 1], w); } O.web(from, tri); pen.a = all;
    }
  }
  CT.rings = { read, Round, Turn, Q, uvs };
}
