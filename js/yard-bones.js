/* What carries the cats of the back yard: a spine, a neck, a tail and a head. A pose is a list of numbers (how high the hips
   are, how far the back is bent, where each paw goes ...), so any pose can melt into any other. The bones tell where the head
   and the middle of a cat are; what one sees of it is a drawing (js/yard-puppet.js).
   Units are centimetres. The body looks along +x, y is up, z is the cat's right-hand side. */
{
  const { lerp } = CT, DEG = Math.PI / 180;

  /* ---------- small vectors, and turns written as nine numbers in rows ---------- */
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = a => { const m = Math.hypot(...a) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
  const on = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const times = (a, b) => [a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8], a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8], a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
  /* leaning over to the right, turning to the right, nose up: all in radians */
  const leanBy = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, turnBy = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, riseBy = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const quat = m => { const t = m[0] + m[4] + m[8]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; } else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; } else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; } else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; } return q; };
  const fromQuat = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  const between = (a, b, t) => { const p = quat(a), q = quat(b), s = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1, r = p.map((v, i) => lerp(v * s, q[i], t)), m = Math.hypot(...r) || 1; return fromQuat(r.map(v => v / m)); };

  /* ---------- the skeleton, standing ---------- */
  const SPINE = [[-13, 18.4, 0], [-8.6, 18.9, 0], [-4.3, 18.9, 0], [0, 18.8, 0], [4.7, 19.1, 0], [9.4, 20, 0], [13.2, 22.9, 0], [16.2, 26.3, 0]], ROOT = [-15.6, 19, 0], LINK = 3.6, LINKS = 7, SKULL = [3.1, 2.3, 0];

  /* ---------- how a pose is written down ---------- */
  /* Heights and lengths in centimetres, angles in degrees. Each paw has a place on the ground (forward, up, outward, seen
     from under the middle of the back) and a place in the air (seen from its own hip or shoulder); `f` chooses between them. */
  const BASE = {
    hip: 18.4, pitch: 0, roll: 0, flex: 0, side: 0, twist: 0, ox: 0, oz: 0, up: 0, nk: 0, ny: 0, hp: -4, hy: 0, hr: 0, level: 1, tp: 25, ty: 0, tc: 70, ts: 0, shut: 0, sleep: 0, flat: 0, prick: 0, yawn: 0, wide: 0,
    ...Object.fromEntries([['hl', -11.1, 4.8], ['hr_', -11.1, 4.8], ['fl', 8, 4.1], ['fr', 8, 4.1]].flatMap(([k, x, z], i) => [[k + 'x', x], [k + 'y', 0], [k + 'z', z], [k + 'f', 0], [k + 'a', i < 2 ? 2 : 1], [k + 'b', i < 2 ? -9 : -10], [k + 'c', 1], [k + 'h', i < 2 ? 74 : 0]])),
  };
  const NAMES = Object.keys(BASE), IX = Object.fromEntries(NAMES.map((k, i) => [k, i])), LEG = ['hl', 'hr_', 'fl', 'fr'].map(k => IX[k + 'x']);
  /* `h` and `f` stand for both hind or both fore legs: { h: { x: 3 } } moves the two hind paws */
  const pose = (o, from) => { const v = Float64Array.from(from || NAMES.map(k => BASE[k])); for (const [k, e] of Object.entries(o)) { if (typeof e === 'number') v[IX[k]] = e; else for (const [q, x] of Object.entries(e)) for (const l of k === 'h' ? ['hl', 'hr_'] : k === 'f' ? ['fl', 'fr'] : [k]) v[IX[l + q]] = x; } return v; };

  /* ---------- from a pose to the bones ---------- */
  class Bones {
    constructor() { this.J = []; this.tail = []; this.head = [0, 0, 0]; }
    /* v: the pose; h: which way the cat faces */
    solve(v, h) {
      const g = k => v[IX[k]], a = k => v[IX[k]] * DEG, face = turnBy(h), R = [], J = this.J = [[0, 0, 0]], flex = a('flex'), side = a('side'), twist = a('twist');
      R[0] = times(times(face, leanBy(a('roll') - twist / 2)), times(riseBy(a('pitch') + flex / 2), turnBy(-side / 2))); for (let i = 1; i < 5; i++) R[i] = times(R[i - 1], times(leanBy(twist / 4), times(turnBy(side / 4), riseBy(-flex / 4)))); for (let i = 5; i < 7; i++) R[i] = times(R[i - 1], times(turnBy(a('ny') / 2), riseBy(a('nk') / 2)));
      for (let i = 0; i < 7; i++) J[i + 1] = add(J[i], on(R[i], sub(SPINE[i + 1], SPINE[i]))); const o = add(on(face, [g('ox'), 0, g('oz')]), [J[3][0], 0, J[3][2]], -1); o[1] = g('hip') + g('up'); for (const p of J) { p[0] += o[0]; p[1] += o[1]; p[2] += o[2]; }
      /* the tail bends link by link and lies on the ground where it meets it */
      let t = times(R[0], times(turnBy(a('ty')), riseBy(-a('tp')))), p = add(J[0], on(R[0], sub(ROOT, SPINE[0]))); const tc = a('tc') / 6, ts = a('ts') / 6; this.tail.length = 0; this.tail.push(p);
      for (let i = 0; i < LINKS; i++) { if (i) t = times(t, times(turnBy(-ts), riseBy(-tc))); let q = add(p, [t[0], t[3], t[6]], -LINK); if (q[1] < 2.1) { q[1] = 2.1; q = add(p, unit(sub(q, p)), LINK); } p = q; this.tail.push(p); }
      /* the head keeps its own balance, or lies the way the neck lies */
      const own = times(R[6], times(turnBy(a('hy')), times(riseBy(a('hp')), leanBy(a('hr'))))), free = times(turnBy(h + a('hy')), times(riseBy(a('hp')), leanBy(a('hr')))), c = this.head = add(J[7], on(between(own, free, g('level')), SKULL)); if (c[1] < 5) c[1] = 5;
      return this;
    }
  }
  CT.catBones = { pose, NAMES, IX, LEG, Bones };
}
