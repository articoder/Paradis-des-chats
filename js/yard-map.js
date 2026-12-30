/* The plan of house and garden: where one can walk, how much room there is, what stands before what in the picture, and
   how to get from one place to another, over the edge of the veranda and up the stairs. It is read once from two small
   pictures: walk (three floors side by side, ten centimetres for a point; below it how much of a cat or of a person can
   be seen from there) and hide (for every point of the painting the plane of the wall, floor or thing that is seen there).
   Floors are numbered: 0 garden, 1 ground floor and veranda, 2 upstairs. */
{
  const { clamp, lerp, rand } = CT, S = CT.yardSet, V = CT.yardView, [BX, BY, BW, BH] = S.BOX, W = 342, H = 242, X0 = -2010, Z0 = -1230, C = 10, N = W * H, HW = 2736, HH = 1368, LW = 936, LH = 468;
  const cat = new Uint8Array(3 * N), man = new Uint8Array(3 * N), kind = new Uint8Array(3 * N), catSeen = new Uint8Array(3 * N), manSeen = new Uint8Array(3 * N); let hide = null, land = null, zone = null;
  /* the planes of the picture `hide`: level, turned to the garden, turned to the left, round things (by their place on the ground), the slopes of the roofs: the low one in front, the high one, that of the wing, and behind the ridge the other half of both */
  const n_ = V.near, g_ = Math.hypot(n_[0], n_[2]), slope = (a, b, c) => { const l = Math.hypot(a, b, c); return [a / l, b / l, c / l]; }, PLANES = [[0, 1, 0], [0, 0, 1], [-1, 0, 0], [n_[0] / g_, 0, n_[2] / g_], slope(0, 368, 123), slope(0, 283, 164), slope(-128, 272, 0), slope(0, 283, -164), slope(128, 272, 0)];
  /* a picture at another size, as numbers. Which sizes are wanted of which picture stands in `CT.copies`, for a helper may have made them already (yard.js) */
  const pixels = CT.copy = (im, w, h, soft) => { const had = im.small && im.small[w + 'x' + h]; if (had) return had; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); x.imageSmoothingEnabled = !!soft; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  CT.copies = { walk: [[W * 3, H * 2, false]], hide: [[HW, HH, false]], land: [[LW, LH, true]], zones: [[LW, LH, true]] };
  const cell = (x, z, lv) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : lv * N + j * W + i; }, mid = c => { const q = c % N; return [X0 + (q % W + .5) * C, Z0 + ((q / W | 0) + .5) * C]; };

  /* ---------- ways from one floor to another ---------- */
  /* a, b: where they begin and end; over: a block of stone on the way; people take only the stones and the stairs */
  const LINKS = []; let links = new Map();
  const tie = () => {
    LINKS.length = 0; links = new Map(); const ok = (x, z, lv) => cat[cell(x, z, lv)] >= 12, edge = (a, b) => { if (ok(...a) && ok(...b)) LINKS.push({ kind: 'edge', a, b, cost: 95 }); }, away = (x, z) => S.BLOCKS.every(([x0, x1, z0, z1]) => x < x0 - 14 || x > x1 + 14 || z < z0 - 60 || z > z1 + 60);
    for (let x = -1780; x <= 370; x += 20) if (away(x, 113)) edge([x, 87, 1], [x, 131, 0]); for (let z = -700; z <= 80; z += 20) if (away(-1814.5, z)) edge([-1778.5, z, 1], [-1826.5, z, 0]); for (let z = 150; z <= 800; z += 20) if (away(366, z)) edge([405, z, 1], [358, z, 0]);
    LINKS.push({ kind: 'stone', a: [-4, 85, 1], b: [-4, 171, 0], over: [-4, 124, 20], cost: 70, people: true }, { kind: 'stone', a: [-1391.9, 85, 1], b: [-1391.9, 170, 0], over: [-1391.9, 123, 20], cost: 70, people: true }, { kind: 'stone', a: [-1776.6, -175, 1], b: [-1870.6, -175, 0], over: [-1819.6, -175, 20], cost: 70, people: true }, { kind: 'stone', a: [408, 390, 1], b: [308, 390, 0], over: [359.5, 390, 20], cost: 70, people: true }, { kind: 'stairs', a: [-487.6, S.STAIRS.z, 1], b: [-193.6, S.STAIRS.z, 2], cost: 460, people: true });
    for (const l of LINKS) for (const [p, back] of [[l.a, false], [l.b, true]]) { const c = cell(...p); if (!links.has(c)) links.set(c, []); links.get(c).push({ link: l, back, to: cell(...(back ? l.a : l.b)) }); }
  };

  /* Corners that no way leads out of, such as the strip behind the bath tub, are closed for cats: whoever was pushed in there would never come back. */
  const close = () => { const on = new Uint8Array(3 * N), l = [cell(-790, 290, 0)]; on[l[0]] = 1; while (l.length) { const c = l.pop(), lv = c / N | 0, q = c % N, i = q % W, j = q / W | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + dx, z = j + dz, n = lv * N + z * W + x; if (x >= 0 && z >= 0 && x < W && z < H && !on[n] && cat[n] >= 10) { on[n] = 1; l.push(n); } } if (links.has(c)) for (const k of links.get(c)) if (!on[k.to]) { on[k.to] = 1; l.push(k.to); } } for (let c = 0; c < 3 * N; c++) if (cat[c] >= 10 && !on[c]) cat[c] = 0; };

  /* ---------- the shortest way ---------- */
  const cost = new Float32Array(3 * N), stamp = new Uint32Array(3 * N), shut = new Uint32Array(3 * N), from = new Int32Array(3 * N), via = new Array(3 * N), busy = new Uint8Array(3 * N), hk = new Float64Array(1 << 17), hv = new Int32Array(1 << 17); let turn = 0, hn = 0;
  const push = (k, v) => { if (hn >= hk.length) return; let i = hn++; while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
  const pop = () => { const v = hv[0], k = hk[--hn], w = hv[hn]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = w; return v; };
  const STEP = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  /* those who lie or sit in the way make a round that is better avoided */
  const crowd = (list, on) => { for (const [x, z, r, lv, much = 5] of list) for (let dz = -r; dz <= r; dz += C) for (let dx = -r; dx <= r; dx += C) if (dx * dx + dz * dz <= r * r) { const c = cell(x + dx, z + dz, lv); if (c >= 0) busy[c] = on && Math.max(busy[c], much); } };

  const M = CT.yardMap = {
    ready: false, planes: PLANES, links: LINKS,
    /* once, when the pictures are here */
    take(walkIm, hideIm, landIm, zoneIm) {
      const p = pixels(walkIm, W * 3, H * 2); for (let lv = 0; lv < 3; lv++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = lv * N + j * W + i, a = (j * W * 3 + lv * W + i) * 4, b = ((j + H) * W * 3 + lv * W + i) * 4; cat[o] = p[a]; man[o] = p[a + 1]; kind[o] = Math.round(p[a + 2] / 40); catSeen[o] = p[b]; manSeen[o] = p[b + 1]; }
      const h = pixels(hideIm, HW, HH); hide = new Uint32Array(HW * HH); for (let i = 0; i < hide.length; i++) hide[i] = (h[i * 4] & 7 | (h[i * 4] & 16) >> 1) << 16 | h[i * 4 + 1] << 8 | h[i * 4 + 2]; land = pixels(landIm, LW, LH, true); zone = pixels(zoneIm, LW, LH, true); /* cats go round the big table: it is too low for them, and half a face at its edge is no pretty sight */ { const { x0, x1, z0, z1 } = S.TABLE; for (let c = N; c < 2 * N; c++) { const [a, b] = mid(c), d = Math.hypot(Math.max(x0 - 10 - a, 0, a - x1 - 10), Math.max(z0 - 10 - b, 0, b - z1 - 10)); if (cat[c] > d) cat[c] = d; } } /* nobody walks through the blocks of stone before the veranda, only over them */ for (const [x0, x1, z0, z1] of S.BLOCKS) for (let c = 0; c < N; c++) { const [a, b] = mid(c), d = Math.hypot(Math.max(x0 - a, 0, a - x1), Math.max(z0 - b, 0, b - z1)); if (cat[c] > d + 4) cat[c] = d + 4; if (man[c] > d) man[c] = d; } tie(); close(); /* people do not walk through the sandpit */ { const [x0, x1, z0, z1] = S.SAND; for (let c = 0; c < N; c++) { const [a, b] = mid(c), d = Math.hypot(Math.max(x0 - a, 0, a - x1), Math.max(z0 - b, 0, b - z1)); if (man[c] > d) man[c] = d; } } M.ready = true;
    },
    height: lv => S.LEVEL[lv],
    /* something stands there now, so wide: there is less room round about */
    stand(x, z, lv, r) { for (let dz = -140; dz <= 140; dz += C) for (let dx = -140; dx <= 140; dx += C) { const c = cell(x + dx, z + dz, lv); if (c < 0) continue; const [a, b] = mid(c), d = Math.max(0, Math.hypot(a - x, b - z) - r); if (cat[c] > d) cat[c] = d; if (man[c] > d) man[c] = d; } },
    /* how many centimetres are free round a place, for a cat or for a person */
    free(x, z, lv, tall) { const u = (x - X0) / C - .5, v = (z - Z0) / C - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return 0; const a = tall ? man : cat, o = lv * N + j * W + i, s = u - i, t = v - j; return lerp(lerp(a[o], a[o + 1], s), lerp(a[o + W], a[o + W + 1], s), t); },
    /* 0 nothing, 1 garden, 2 stone, 3 veranda, 4 room, 5 upstairs */
    kind(x, z, lv) { const c = cell(x, z, lv); return c < 0 ? 0 : kind[c]; },
    /* how much of somebody who stands there can be seen, 0 to 1 */
    seen(x, z, lv, tall) { const c = cell(x, z, lv); return c < 0 ? 0 : (tall ? manSeen : catSeen)[c] / 255; },
    /* 1 in a room, a little less than half on the veranda, 0 outside */
    indoors(x, z, lv) { const k = M.kind(x, z, lv); return lv === 2 || k === 4 ? 1 : k === 3 ? .45 : lv ? .6 : 0; },
    /* the way in which there is more room */
    away(x, z, lv, tall, out) { const f = (a, b) => M.free(a, b, lv, tall); out[0] = f(x + 7, z) - f(x - 7, z); out[1] = f(x, z + 7) - f(x, z - 7); const l = Math.hypot(out[0], out[1]) || 1; out[0] /= l; out[1] /= l; return out; },
    /* the nearest place on that floor with so much room */
    nearest(x, z, lv, r = 10, tall = false, far = 420) {
      if (M.free(x, z, lv, tall) >= r) return [x, z]; const a = tall ? man : cat, i0 = Math.floor((x - X0) / C), j0 = Math.floor((z - Z0) / C), R = far / C | 0; let best = null, d0 = 1e9;
      for (let q = 0; q <= R; q++) { if (best && q * C > d0 + C) break; for (let j = j0 - q; j <= j0 + q; j++) for (let i = i0 - q; i <= i0 + q; i += Math.abs(j - j0) === q ? 1 : Math.max(1, 2 * q)) { if (i < 0 || j < 0 || i >= W || j >= H || a[lv * N + j * W + i] < r) continue; const px = X0 + (i + .5) * C, pz = Z0 + (j + .5) * C, d = Math.hypot(px - x, pz - z); if (d < d0) { d0 = d; best = [px, pz]; } } } return best;
    },
    /* can one go straight from one place to the other? */
    sight(ax, az, bx, bz, lv, r, tall, round) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 6); for (let i = 0; i <= n; i++) { const u = n ? i / n : 0, x = lerp(ax, bx, u), z = lerp(az, bz, u); if (M.free(x, z, lv, tall) < r) return false; if (round) { const c = cell(x, z, lv); if (c >= 0 && busy[c]) return false; } } return true; },
    /* The way from one place to another as a list of legs: { lv, pts } to walk along, { link, back } to get to another floor. `soft`: [x, z, r, floor] of those who are in the way, and how many times as long a way round them may be (5); `dry`: from one room to another one does not go through the garden. */
    path(ax, az, al, bx, bz, bl, { r = 10, want = 20, tall = false, soft = [], stay = false, dry = false } = {}) {
      const room = tall ? man : cat, A = M.nearest(ax, az, al, Math.min(r, 9), tall), B = M.nearest(bx, bz, bl, r, tall); if (!A || !B) return null; const a = cell(A[0], A[1], al), b = cell(B[0], B[1], bl), [gx, gz] = B, h = c => { const q = c % N, dx = Math.abs(X0 + (q % W + .5) * C - gx), dz = Math.abs(Z0 + ((q / W | 0) + .5) * C - gz); return (Math.max(dx, dz) + .414 * Math.min(dx, dz)) * 1.12 + ((c / N | 0) !== bl ? 60 : 0); };
      crowd(soft, 1); turn++; hn = 0; cost[a] = 0; stamp[a] = turn; from[a] = -1; via[a] = null; push(h(a), a); let found = false, seen = 0;
      while (hn) {
        const c = pop(); if (shut[c] === turn) continue; shut[c] = turn; if (c === b) { found = true; break; } if (++seen > 90000) break; const g = cost[c], lv = c / N | 0, q = c % N, i = q % W, j = q / W | 0;
        for (const [dx, dz, l] of STEP) { const x = i + dx, z = j + dz; if (x < 0 || z < 0 || x >= W || z >= H) continue; const n = lv * N + z * W + x, f = room[n]; if (f < r && n !== b || shut[n] === turn) continue; if (l > 1 && (room[lv * N + j * W + x] < r || room[lv * N + z * W + i] < r)) continue; const e = g + C * l * (1 + 1.6 * Math.max(0, 1 - f / want) + busy[n]); if (stamp[n] === turn && cost[n] <= e) continue; stamp[n] = turn; cost[n] = e; from[n] = c; via[n] = null; push(e + h(n), n); }
        if (!stay && links.has(c)) for (const k of links.get(c)) { if (tall && !k.link.people || shut[k.to] === turn || dry && al && bl && k.to < N) continue; const e = g + k.link.cost + (busy[k.to] ? 200 : 0); if (stamp[k.to] === turn && cost[k.to] <= e) continue; stamp[k.to] = turn; cost[k.to] = e; from[k.to] = c; via[k.to] = k; push(e + h(k.to), k.to); }
      }
      if (!found) { crowd(soft, 0); return null; } const cells = []; for (let c = b; c >= 0; c = from[c]) cells.push(c); cells.reverse(); const legs = []; let run = null;
      for (const c of cells) { if (via[c]) { legs.push({ link: via[c].link, back: via[c].back }); run = null; } if (!run) legs.push(run = { lv: c / N | 0, pts: [] }); run.pts.push(mid(c)); }
      legs[0].pts[0] = A; if (Math.hypot(A[0] - ax, A[1] - az) > 4) legs[0].pts.unshift([ax, az]); { const l = legs.at(-1).pts; l[l.length - 1] = B; }
      /* corners are cut where there is room for it */
      for (const l of legs) if (l.pts && l.pts.length > 2) { const p = l.pts, o = [p[0]]; let i = 0; while (i < p.length - 1) { let k = i + 1; while (k + 1 < p.length && M.sight(...p[i], ...p[k + 1], l.lv, r + 2, tall, true)) k++; o.push(p[k]); i = k; } l.pts = o; }
      crowd(soft, 0); return legs;
    },
    /* Along a line of places as somebody goes who looks where they are going: the eyes are a little ahead of the feet. So a corner becomes a curve, and nobody goes round and round a place that they have just missed. `ahead` tells the place to head for, `left` how long the rest of the way is, `past` that one has gone by the end of it. */
    way(ax, az, pts) {
      const end = pts[pts.length - 1], q = [[ax, az]]; for (const p of pts) { const o = q[q.length - 1]; if (p === end || Math.hypot(p[0] - o[0], p[1] - o[1]) > 4) q.push(p); }
      const n = q.length - 2, len = q.slice(1).map((p, k) => Math.hypot(p[0] - q[k][0], p[1] - q[k][1]) || 1e-6), rest = len.map((_, k) => len.slice(k + 1).reduce((a, b) => a + b, 0)); let i = 0;
      const on = (k, x, z) => { const a = q[k], b = q[k + 1], l = len[k], c = (b[0] - a[0]) / l, s = (b[1] - a[1]) / l, u = (x - a[0]) * c + (z - a[1]) * s, v = clamp(u, 0, l); return [u, v, Math.hypot(x - a[0] - c * v, z - a[1] - s * v)]; };
      return { x: end[0], z: end[1], left: 0, past: false, ahead(x, z, far) {
        let o = on(i, x, z); while (i < n) { const p = on(i + 1, x, z); if (p[2] > o[2] && o[0] < len[i]) break; i++; o = p; }
        this.past = i === n && o[0] > len[i] - .5; this.left = len[i] - o[1] + rest[i]; let k = i, w = o[1] + far; while (k < n && w > len[k]) w -= len[k++]; const u = Math.min(1, w / len[k]); this.x = lerp(q[k][0], q[k + 1][0], u); this.z = lerp(q[k][1], q[k + 1][1], u); return this;
      } };
    },
    /* Nobody walks through anybody. Who heads for W.x, W.z and finds somebody on the way goes round them on the side where there is room; keeps behind those who go the same way; and lets pass who crosses. Two who come towards each other both step aside, each to their own side; who has a wall there keeps to it, and the other one makes all the room.
       `who`: [body, how wide it is, whether it goes first]. Answers what is left of the pace, 0 to 1. */
    heed(me, W, who, wide, tall) {
      const X = W.x - me.x, Z = W.z - me.z, l = Math.hypot(X, Z); if (l < 1) return 1; const c = X / l, s = Z / l, go = Math.max(20, me.g.v), /* room between walls, and nobody else sitting or standing there */ room = (x, z, r, but) => M.free(x, z, me.lv, tall) >= r && !who.some(([q, w]) => q !== but && q.speed < 10 && Math.hypot(q.x - x, q.z - z) < (wide + w) * .8), need = tall ? 8 : 5; let pace = 1, near = 1e9, way = null;
      for (const [o, r, first] of who) {
        const ox = o.x - me.x, oz = o.z - me.z, f = ox * c + oz * s, q = oz * c - ox * s, R = wide + r; if (f < -5 || f > 280 || Math.abs(q) > R + 40) continue; const goes = o.speed > 10 && !o.seat, u = goes ? Math.cos(o.h) * c + Math.sin(o.h) * s : 0, meet = u < -.72;
        /* side by side in a narrow place one of them stays behind */ if (u > .5) { if (Math.abs(q) < R && f < 140 && (f > 2 || f > -2 && first)) pace = Math.min(pace, clamp((o.speed * u + (f - R - 4) * 2) / go)); continue; }
        if (goes && !meet) { /* two ways that cross: who gets there later lets the other one go by */ const co = Math.cos(o.h), so = Math.sin(o.h), D = c * so - s * co, a = (ox * so - oz * co) / D, b = (ox * s - oz * c) / D, t1 = a / Math.max(25, me.speed), t2 = b / Math.max(25, o.speed); if (a > 0 && a < 190 && b > -R * .8 && Math.abs(t1 - t2) < .75 && (t1 > t2 + .08 || t1 > t2 - .08 && first)) pace = Math.min(pace, clamp((a - R * 1.05) / ((Math.max(0, t2) + R / Math.max(25, o.speed)) * go), .05, 1)); continue; }
        const far = R + 30 + me.speed * .45 + (meet ? (me.speed + o.speed) * .7 : 0); if (f > far || Math.abs(q) >= R || f >= near) continue; near = f; way = null; const shy = o.tight !== undefined && o.t - o.tight < .4;
        const beside = k => (meet ? room(me.x + c * f * .5 - s * k * R * .6, me.z + s * f * .5 + c * k * R * .6, need, o) : room(o.x - s * k * R * .9, o.z + c * k * R * .9, need, o)); let k = me.pass && me.pass.o === o && me.t - me.pass.t < .5 ? me.pass.k : /* who has decided first has decided for both */ meet && o.pass && o.pass.o === me && o.t - o.pass.t < .3 ? o.pass.k : 0; if (k && !beside(k)) k = 0;
        if (!k) { const a = meet && Math.abs(q) < 7 ? 1 : q > 0 ? -1 : 1; k = beside(a) ? a : (!meet || shy && !first) && beside(-a) ? -a : 0; } if (!k) { if (meet) me.tight = me.t; pace = Math.min(pace, f < R + 30 ? .4 : .75); continue; } me.pass = { o, k, t: me.t };
        const w = clamp((far - f) / Math.max(10, (far - R) * .5)), g = clamp(f * .8, 14, 45); let d = (k * q > 0 ? R + Math.abs(q) : R - Math.abs(q)) * (meet && !shy ? .7 : 1) * w; for (let i = 0; i < 3; i++, d *= .6) { const x = me.x + c * g - s * k * d, z = me.z + s * g + c * k * d; if (room(x, z, need, o) && room((x + me.x) / 2, (z + me.z) / 2, need - 2, o)) { way = [x, z]; break; } }
      }
      if (way) { W.x = way[0]; W.z = way[1]; } return pace;
    },
    /* what is seen at a point of the picture: its place, and the kind of plane it belongs to */
    hit(X, Y) { if (!hide) return null; const i = clamp(Math.floor((X - BX) / BW * HW), 0, HW - 1), j = clamp(Math.floor((Y - BY) / BH * HH), 0, HH - 1), v = hide[j * HW + i], k = v >> 16, c = (v & 65535) / 16 - 2048, n = PLANES[k], [x, z] = V.floor(X, Y, 0), t = (c - n[0] * x - n[2] * z) / (n[0] * n_[0] + n[1] * n_[1] + n[2] * n_[2]); return { x: x + t * n_[0], y: t * n_[1], z: z + t * n_[2], kind: k }; },
    /* the floor to which a point belongs that lies at that height */
    levelAt: y => (y > 200 ? 2 : y > 30 ? 1 : 0),
    /* the open air at a point of the picture: how much sky there is, how far the leaves sway, whether the ground is bare; and how much of a room it is */
    air(X, Y) { const i = clamp(Math.floor((X - BX) / BW * LW), 0, LW - 1), j = clamp(Math.floor((Y - BY) / BH * LH), 0, LH - 1), o = (j * LW + i) * 4; return land ? [(land[o] / 255) ** 2, land[o + 1] / 255, land[o + 2] / 255, zone[o] / 255] : [1, 0, 1, 0]; },
    outdoors(X, Y) { const [sky, , , in_] = M.air(X, Y); return in_ < .15 && sky > .4; },
    /* a place chosen by lot: the best of n tries, by what `score` says of it (null: not at all) */
    lot(n, score, box = [X0, X0 + W * C, Z0, Z0 + H * C], floors = [0, 1, 2]) { let best = null; for (let i = 0; i < n; i++) { const lv = floors[rand(floors.length) | 0], x = rand(box[0], box[1]), z = rand(box[2], box[3]), s = score(x, z, lv); if (s !== null && (!best || s > best.s)) best = { s, x, z, lv }; } return best; },
  };
}
