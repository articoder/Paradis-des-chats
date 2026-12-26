/* The yard in front of the painted set: paper cats, balls, umbrellas, shadows and paw prints, laid down from the back to
   the front on a canvas of their own. The set itself is painted on the canvas below (yard-scene.js). Where a thing of the
   set stands before a cat, the cat is rubbed out again along the painted outline, and so it disappears behind it. */
{
  const { TAU, clamp, lerp, smooth, alpha } = CT, V = CT.yardView, S = CT.yardSet, P = CT.poses, MASKS = CT.yardMasks, { VS, FS, EYES, shift, uv, AW, AH, Q, MAX } = CT.puppetGL, F = S.FLOOR, PRINTS = 260, FRAMES = 16, RODS = 220;
  const v3 = v => `vec3(${v.map(e => e.toFixed(5)).join(',')})`, PUT = `uniform vec4 cam; vec4 put(vec2 p) { return vec4((p - cam.xy) * cam.zw, 0., 1.); } vec4 lay(vec3 w) { return put(vec2(dot(w, ${v3(V.right)}), dot(w, ${v3(V.up)}))); }\n`;

  /* ---------- the things that can hide a cat ---------- */
  /* Each belongs to one floor: 0 the room, 1 the veranda, 2 the garden. It has a footprint, square or round, and the
     painted outline that rubs out. A cat can also be inside: then only the front of the thing covers it, `sink` is how far it
     sits below the rim, and `size` how small it makes itself. */
  const box = (x0, x1, z0, z1) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, x0, x1, z0, z1 }), round = (x, z) => ({ x, z }), { KOT, POT, POST, LANTERN, CARTON } = S;
  /* a cat that jumped into something is inside until it jumps out again */
  const nested = c => c.spot?.jump || c.air && c.claim?.jump;
  const THINGS = [
    { id: 'kot', floor: 0, ...box(KOT.x - KOT.r, KOT.x + KOT.r, KOT.z - KOT.r, KOT.z + KOT.r), front: 'kot', hole: [-55.2, -63, -23.5, -35], inside(c) { const deep = Math.min(c.x - this.x0, this.x1 - c.x, c.z - this.z0, this.z1 - c.z); return deep > 6 || c.x > -56 && c.x < 14 ? smooth(-9, 2, deep) : 0; } },
    { id: 'lamp', floor: 0, ...box(62, 86, -158, -134) },
    { id: 'pot', floor: 1, ...round(POT.x, POT.z), front: 'potfront', sink: 7.5, size: .8, inside(c) { return nested(c) ? smooth(22, 14, Math.hypot(c.x - this.x, c.z - this.z)) : 0; } },
    { id: 'rabbit', floor: 1, ...round(77, 82) },
    /* a cat that eats has its mouth in the bowl, its chin behind the rim */
    ...[[-122, 20], [-104, 17], [-84, 21]].map(([x, z], i) => ({ id: 'dish' + i, floor: 1, ...round(x, z), front: `dish${i}front`, dish: true, inside(c) { return c.to === P.eat && c.spot?.bowl && Math.abs(c.spot.bowl[0] - x) < 5 ? 1 : 0; } })),
    { id: 'post', floor: 1, ...box(POST.x - 7, POST.x + 7, POST.z - 7, POST.z + 7), plain: [190.1, -900, 206.3, -58] },
    { id: 'lantern', floor: 2, ...round(LANTERN.x, LANTERN.z) },
    { id: 'box', floor: 2, ...box(CARTON.x0, CARTON.x1, CARTON.z0, CARTON.z1), front: 'boxfront', sink: 1.5, size: 1, inside(c) { return nested(c) ? smooth(-6, 3, Math.min(c.x - this.x0, this.x1 - c.x, c.z - this.z0, this.z1 - c.z)) : 0; } },
    { id: 'snowcat', floor: 2, ...round(62, 268) }, { id: 'nandina', floor: 2, ...round(-174, 148) }, { id: 'bushL', floor: 2, ...round(-250, 168) }, { id: 'bushR', floor: 2, ...round(226, 132) },
  ];
  const depth = (x, y, z) => x * V.near[0] + y * V.near[1] + z * V.near[2]; for (const o of THINGS) { const c = MASKS.cut[o.id]; o.box = c.box; if (o.plain) o.box = [c.box[0], o.plain[1], c.box[2], c.box[3]]; o.near = depth(o.x, o.floor < 2 ? F : 0, o.z); }
  /* does somebody at x, z stand before the thing (above 0) or behind it? */
  const before = (o, x, z) => { if (o.x0 === undefined) return (x - o.x) * V.near[0] + (z - o.z) * V.near[2]; const dx = x < o.x0 ? x - o.x0 : x > o.x1 ? x - o.x1 : 0, dz = z < o.z0 ? z - o.z0 : z > o.z1 ? z - o.z1 : 0; return dx || dz ? dx * V.near[0] + dz * V.near[2] : (x - o.x) * V.near[0] + (z - o.z) * V.near[2]; };
  const floorOf = o => (o.z < 0 ? 0 : o.z < S.EDGE ? 1 : 2), meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  /* what a cat is inside of, and how far it has got */
  CT.yardInside = c => { for (const o of THINGS) if (o.inside && o.floor === floorOf(c)) { const w = o.inside(c); if (w > 0) return [o, w]; } return null; };

  /* a ball of crumpled paper: a bumpy outline, folds in two washes that turn away from the light, notches that run in from the edge; all of it turns, only the light stays */
  const BUMPS = [[.02, 1], [.5, .9], [.93, 1.03], [1.5, .93], [1.86, 1], [2.42, .88], [2.8, 1.01], [3.36, .92], [3.8, 1.04], [4.36, .9], [4.78, .98], [5.3, .9], [5.72, 1.02]], NOTCH = [[.5, .52, .75], [1.5, .6, 1.22], [2.42, .46, 2.75], [3.36, .56, 3.1], [4.36, .5, 4.7], [5.3, .58, 5]], FOLD = [[[-.34, -.3], [-.06, -.12], [.26, -.3]], [[-.06, -.12], [-.1, .24]], [[-.1, .24], [-.42, .36]], [[-.1, .24], [.24, .4]], [[.26, -.3], [.44, .02]]];
  const FACETS = [[.5, [[-.9, -.2], [-.34, -.3], [-.06, -.12], [-.42, .1]]], [.1, [[-.34, -.3], [-.1, -.98], [.26, -.3], [-.06, -.12]]], [.45, [[.26, -.3], [.7, -.66], [1, .05], [.44, .02]]], [.2, [[-.06, -.12], [.26, -.3], [.44, .02], [.24, .4], [-.1, .24]]], [.6, [[.44, .02], [1, .05], [.72, .7], [.24, .4]]], [.4, [[-.1, .24], [.24, .4], [.05, 1], [-.5, .84], [-.42, .36]]], [.15, [[-.42, .1], [-.06, -.12], [-.1, .24], [-.42, .36], [-.95, .3]]]], BALLS = [['#fffdf9', '#dde2f1', '#b9b4c9'], ['#f9cfc3', '#eaa99c', '#c98375']], INK = '#7c5b49';
  const crumpled = (c, kind, turn) => {
    const [paper, shade, crease] = BALLS[kind], P = BUMPS.map(([a, r]) => [Math.cos(a + turn) * r, Math.sin(a + turn) * r]), rim = () => { c.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) { const l = P.at(-1); c.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); } c.quadraticCurveTo(p[0] * 1.05, p[1] * 1.05, ...m); }); c.closePath(); }, ct = Math.cos(turn), st = Math.sin(turn), R = ([x, y]) => [x * ct - y * st, x * st + y * ct];
    c.lineJoin = c.lineCap = 'round'; rim(); c.fillStyle = paper; c.fill(); c.save(); rim(); c.clip(); c.fillStyle = shade; c.beginPath(); c.arc(0, 0, 1.4, 0, TAU); c.arc(-.26, -.32, 1.06, 0, TAU, true); c.fill(); for (const [t, pts] of FACETS) { const q = pts.map(R), m = q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]), lit = (m[0] + m[1]) * .5; c.globalAlpha = clamp(t + lit * .5, 0, .85); c.fillStyle = lit > .28 ? crease : shade; c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.fill(); }
    c.globalAlpha = .55; c.strokeStyle = crease; c.lineWidth = .05; c.beginPath(); for (const [a, r, e] of NOTCH) { c.moveTo(Math.cos(a + turn) * .9, Math.sin(a + turn) * .9); c.quadraticCurveTo(Math.cos(a + turn) * .74, Math.sin(a + turn) * .74, Math.cos(e + turn) * r, Math.sin(e + turn) * r); } for (const f of FOLD) { c.moveTo(...R(f[0])); if (f.length > 2) c.quadraticCurveTo(...R(f[1]), ...R(f[2])); else c.lineTo(...R(f[1])); } c.stroke(); c.restore(); rim(); c.strokeStyle = INK; c.lineWidth = .09; c.stroke();
  };
  /* a paw print in the snow, about eight centimetres wide */
  const soft = (c, x, y, rx, ry, col, a) => { c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [o, k] of [[0, 1], [.3, .9], [.55, .6], [.78, .22], [1, 0]]) g.addColorStop(o, alpha(col, a * k)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
  CT.yardMark = (c, k = 1) => { soft(c, 0, 0, 3.9, 3.3, '#7f9ac2', .5 * k); soft(c, -.6, 0, 1.9, 1.7, '#6684b2', .55 * k); for (const [u, v] of [[1.4, -1.5], [2.1, -.5], [2.1, .6], [1.4, 1.6]]) soft(c, u, v, .8, .7, '#6684b2', .6 * k); };

  CT.YardPaper = class {
    constructor(gl) {
      this.gl = gl; const make = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float; precision highp int;\n' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); const u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) }); return { p, u, a: k => gl.getAttribLocation(p, k) }; };
      this.make = make; this.O = new CT.Paper(); this.rods = new Float32Array(RODS * 10); this.spots = new Float32Array(PRINTS * 4); this.tex = {}; this.coat = {};
      this.eyes = Object.fromEntries(['open', 'mew'].map(k => [k, new Float32Array(EYES.flatMap(([x, y, a, b]) => { const e = uv('open', x, y); return [e[0] + shift[k][0], e[1] + shift[k][1], a * Q / AW, b * Q / AH]; }))]));
    }
    /* Programs and pictures, a piece at a time so that the page never stands still. While a picture is still on its way the answer is 'wait'. */
    *load(cast, picture, drop) {
      const { gl, make } = this; gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      this.cat = make(VS, FS()); yield; this.rub = make(PUT + 'uniform vec4 box, at; in vec2 q; out vec2 uv; void main() { uv = mix(at.xy, at.zw, q); vec2 p = mix(box.xy, box.zw, q); gl_Position = put(vec2(p.x, -p.y)); }', 'uniform sampler2D tex; uniform vec2 k; in vec2 uv; out vec4 o; void main() { o = vec4(0., 0., 0., k.x * (k.y > .5 ? 1. : texture(tex, uv).a)); }');
      this.fall = make(PUT + 'in vec2 q; in vec4 ab, rh; in vec2 lim; out vec2 p; flat out vec4 s, t; flat out vec2 k; void main() { vec2 d = ab.zw - ab.xy; float l = length(d), g = rh.x + rh.y; vec2 u = l > .01 ? d / l : vec2(1., 0.); p = mix(ab.xy, ab.zw, q.x) + u * (q.x * 2. - 1.) * g + vec2(-u.y, u.x) * (q.y * 2. - 1.) * g; s = ab; t = rh; k = lim; gl_Position = lay(vec3(p.x, rh.w, p.y)); }', 'in vec2 p; flat in vec4 s, t; flat in vec2 k; uniform vec4 shade; out vec4 o; void main() { if (p.y > k.x || p.y < k.y || k.y > -350. && p.y < 0. && (p.x < -188. || p.x > 88.)) discard; vec2 d = s.zw - s.xy, e = p - s.xy; float f = clamp(dot(e, d) / max(dot(d, d), .001), 0., 1.), a = t.z * smoothstep(t.x + t.y, t.x - t.y, length(e - d * f)) * shade.a; o = vec4(shade.rgb * a, a); }'); yield;
      this.print = make(PUT + 'in vec2 q; in vec4 spot; out vec2 uv; out float a; void main() { float c = cos(spot.z), s = sin(spot.z); vec2 p = spot.xy + mat2(c, s, -s, c) * (q * 2. - 1.) * 5.; uv = q; a = spot.w; gl_Position = lay(vec3(p.x, 0., p.y)); }', 'uniform sampler2D tex; uniform vec3 light; in vec2 uv; in float a; out vec4 o; void main() { o = texture(tex, uv) * a * vec4(light, 1.); }');
      this.ball = make(PUT + 'in vec2 q; uniform vec4 spot, cut; out vec2 uv; void main() { uv = cut.xy + q * cut.zw; vec2 d = (q * 2. - 1.) * spot.z; gl_Position = put(vec2(spot.x + d.x, -spot.y - d.y)); }', 'uniform sampler2D tex; uniform vec3 light; in vec2 uv; out vec4 o; void main() { vec4 t = texture(tex, uv); o = vec4(t.rgb * light, t.a); }');
      this.prop = make(PUT + 'in vec2 q; uniform vec4 foot, size, cut; out vec2 uv; void main() { uv = cut.xy + q * cut.zw; float c = cos(foot.w), s = sin(foot.w); vec2 d = mat2(c, s, -s, c) * (size.xy + q * size.zw) * foot.z; gl_Position = put(vec2(foot.x + d.x, -foot.y - d.y)); }', 'uniform sampler2D tex; uniform vec4 light; in vec2 uv; out vec4 o; void main() { vec4 t = texture(tex, uv); o = vec4(t.rgb * light.rgb, t.a) * light.a; }'); yield;
      const buffer = (target, data, use) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, use); return b; }, attr = (P, k, n, stride, off, each = 0) => { const l = P.a(k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(l, each); }, vao = fill => { const v = gl.createVertexArray(); gl.bindVertexArray(v); fill(); return v; };
      this.catV = vao(() => { this.catB = buffer(gl.ARRAY_BUFFER, MAX * 24, gl.DYNAMIC_DRAW); attr(this.cat, 'at', 4, 24, 0); attr(this.cat, 'ak', 2, 24, 16); this.catI = buffer(gl.ELEMENT_ARRAY_BUFFER, MAX * 12, gl.DYNAMIC_DRAW); }); gl.bindVertexArray(null);
      const quad = buffer(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW), flat = P => vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(P, 'q', 2, 0, 0); }); this.rubV = flat(this.rub); this.ballV = flat(this.ball); this.propV = flat(this.prop);
      this.fallV = flat(this.fall); this.fallB = buffer(gl.ARRAY_BUFFER, this.rods.byteLength, gl.DYNAMIC_DRAW); attr(this.fall, 'ab', 4, 40, 0, 1); attr(this.fall, 'rh', 4, 40, 16, 1); attr(this.fall, 'lim', 2, 40, 32, 1); this.printV = flat(this.print); this.printB = buffer(gl.ARRAY_BUFFER, this.spots.byteLength, gl.DYNAMIC_DRAW); attr(this.print, 'spot', 4, 0, 0, 1); gl.bindVertexArray(null); yield;
      { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 32); x.scale(6.4, 6.4); CT.yardMark(x); this.tex.print = this.image(c); }
      /* balls of paper: one full turn in sixteen pictures, white paper and red */
      { const n = 96, c = document.createElement('canvas'); c.width = n * FRAMES; c.height = n * 2; const x = c.getContext('2d'); for (let kind = 0; kind < 2; kind++) { for (let f = 0; f < FRAMES; f++) { x.save(); x.translate(n * (f + .5), n * (kind + .5)); x.scale(n * .4, n * .4); crumpled(x, kind, f / FRAMES * TAU); x.restore(); } yield; } this.tex.ball = this.image(c); } yield;
      for (const id of ['masks', 'paper']) { let p; while (!(p = picture(id)).im) yield 'wait'; this.tex[id] = this.image(p.im, id === 'paper'); drop(id); yield; }
      for (const id of cast) { const name = 'cat-' + id; let p; while (!(p = picture(name)).im) yield 'wait'; this.coat[id] = this.image(p.im); drop(name); yield; }
    }
    /* what only some days need */
    *more(picture, drop) { let p; while (!(p = picture('wagasa')).im) yield 'wait'; this.tex.wagasa = this.image(p.im); drop('wagasa'); }
    image(src, again) { const { gl } = this, wrap = again ? gl.REPEAT : gl.CLAMP_TO_EDGE, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }

    /* One moment. `cam`: the middle of the picture and its scale, y upwards. */
    draw(yard, cam) {
      const { gl, O } = this, { tone } = yard; this.camera = cam; this.pale = tone.cats.pale; O.n = O.m = 0; const floors = [[], [], []];
      for (const c of yard.cats) {
        const at = CT.yardInside(c), m = O.m; c.pup.draw(O); const it = { c, near: depth(c.x, c.y + (c.lift || 0), c.z), x: c.x, z: c.z, box: c.pup.bounds(), part: [m, O.m - m], at: at && at[0], w: at ? at[1] : 0 }; if (at && at[0].id === 'kot') { it.w = c.pup.cover(at[1]); if (c.pup.peeping()) { const n = O.m; c.pup.over(O); it.over = [n, O.m - n]; } else if (it.w > .98) it.only = at[0].hole; } floors[floorOf(c)].push(it);
      }
      for (const b of yard.balls) { b.light = CT.yardLight.feel(tone, b.x, b.z, [1, .45, 0][floorOf(b)]); const [x, y] = b.flat || V.flat(b.x, b.y + b.r * .92, b.z), r = b.r * 1.2; floors[floorOf(b)].push({ b, near: depth(b.x, b.y, b.z) + (b.held ? 14 : 0), x: b.x, z: b.z, box: [x - r, y - r, x + r, y + r], p: [x, y], r }); }
      if (this.tex.wagasa) yard.brolly.forEach((s, i) => { if (s.x < .03) return; const U = S.WAGASA[i], f = V.flat(U.x, 0, U.z), b = CT.yardWagasa.box[i]; floors[2].push({ u: i, s: s.x, f, near: depth(U.x, 0, U.z), x: U.x, z: U.z, box: [f[0] + b[0], f[1] + b[1], f[0] + b[2], f[1] + b[3]] }); });
      gl.bindVertexArray(this.catV); gl.bindBuffer(gl.ARRAY_BUFFER, this.catB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, O.data, 0, O.n * 6); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, O.index, 0, O.m); gl.activeTexture(gl.TEXTURE0);
      for (const n of [0, 1, 2]) {
        if (n === 2) this.prints(yard, tone); this.shadows(floors[n], n, tone); const list = [...floors[n], ...THINGS.filter(o => o.floor === n)].sort((a, b) => a.near - b.near);
        /* from the back to the front; whoever stands behind a thing comes before it, whoever stands in front of it after it */
        const first = (a, b) => { const t = a.id ? a : b.id ? b : null, m = t === a ? b : a; if (!t || m.id || !meet(t.box, m.box)) return false; return m.at === t ? t === a : before(t, m.x, m.z) > 0 === (t === a); };
        while (list.length) { let i = list.findIndex(a => !list.some(b => b !== a && first(b, a))); if (i < 0) i = 0; const [o] = list.splice(i, 1); if (o.id) { this.wipe(o, 1); continue; } if (o.b) { this.paper(o); continue; } if (o.f) { this.umbrella(o, yard, tone); continue; } if (o.only) this.window(o.only); this.body(o.c, o.part); if (o.only) gl.disable(gl.SCISSOR_TEST); if (o.at && o.w > .01) this.wipe(o.at, o.w, o.at.front); if (o.over) this.body(o.c, o.over); }
        if (n === 0) for (const x of [[-2000, -145.3], [62.5, 2000]]) this.wipe({ solid: [x[0], -2000, x[1], 2000] }, 1);
      }
      gl.bindVertexArray(null);
    }
    /* draw only in this part of the picture */
    window([x0, y0, x1, y1]) { const { gl, camera: [cx, cy, kx, ky] } = this, w = gl.canvas.width, h = gl.canvas.height, X = x => ((x - cx) * kx + 1) / 2 * w, Y = y => ((-y - cy) * ky + 1) / 2 * h, a = Math.round(Math.min(X(x0), X(x1))), b = Math.round(Math.min(Y(y0), Y(y1))); gl.enable(gl.SCISSOR_TEST); gl.scissor(a, b, Math.max(0, Math.round(Math.abs(X(x1) - X(x0)))), Math.max(0, Math.round(Math.abs(Y(y1) - Y(y0))))); }
    use(P, v) { const { gl } = this; gl.useProgram(P.p); gl.uniform4fv(P.u.cam, this.camera); gl.uniform1i(P.u.tex, 0); gl.bindVertexArray(v); }
    body(c, [from, n]) {
      const { gl, cat: P } = this, p = c.pup; if (!n) return; this.use(P, this.catV); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex.paper); gl.uniform1i(P.u.grain, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.coat[c.id]); gl.uniform3f(P.u.sheet, -290, -289, 5.612 / 512);
      /* a thin edge of bare paper keeps cats apart that stand before one another */
      const e = c.tint.map((v, i) => clamp(lerp(v, 1, .25)) * [.992, .976, .957][i] * BARE); gl.uniform4f(P.u.edge, e[0], e[1], e[2], BARE); for (let i = 0; i < 8; i++) { gl.uniform2f(P.u.push, Math.cos(i / 8 * TAU) * .3, Math.sin(i / 8 * TAU) * .3); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2); }
      gl.uniform4f(P.u.edge, 0, 0, 0, 0); gl.uniform2f(P.u.push, 0, 0); gl.uniform3fv(P.u.tint, c.tint); gl.uniform1f(P.u.pale, this.pale * (1 - .7 * c.light.warm)); gl.uniform4fv(P.u['eyes[0]'], this.eyes[p.face === 'mew' ? 'mew' : 'open']); gl.uniform4f(P.u.gaze, c.gaze[0] * p.hside * .16, c.gaze[1] * .14, c.shut, p.lids(LID)[2]); gl.uniform2f(P.u.lid, LID[0], LID[1]); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, from * 2);
    }
    paper({ b, p, r }) { const { gl, ball: P } = this; this.use(P, this.ballV); gl.bindTexture(gl.TEXTURE_2D, this.tex.ball); gl.uniform4f(P.u.spot, p[0], p[1], r, 0); gl.uniform4f(P.u.cut, Math.floor((b.turn % 1) * FRAMES) / FRAMES, b.kind / 2, 1 / FRAMES, .5); gl.uniform3fv(P.u.light, b.light.tint); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    /* An umbrella: it unfolds from the place where it stands, and rocks a little in the wind. */
    umbrella({ u, s, f }, yard, tone) { const { gl, prop: P } = this, { size: [w, h], cut, box } = CT.yardWagasa, [a, b, c, d] = cut[u], [x0, y0, x1, y1] = box[u], { sky, t } = yard, L = tone.cats.shade[2].map((e, i) => lerp(e, tone.cats.lit[2][i], .5) * [1.06, 1.05, 1.04][i]); this.use(P, this.propV); gl.bindTexture(gl.TEXTURE_2D, this.tex.wagasa); gl.uniform4f(P.u.foot, f[0], f[1], s, (1 - s) * (u ? -.5 : .5) + Math.sin(t * 2.3 + u * 2) * .013 * sky.wind * (.4 + sky.gust)); gl.uniform4f(P.u.size, x0, y0, x1 - x0, y1 - y0); gl.uniform4f(P.u.cut, a / w, b / h, c / w, d / h); gl.uniform4f(P.u.light, ...L, smooth(.03, .3, s)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    /* rub out along a painted outline */
    wipe(o, k, part = o.id) {
      const { gl, rub: P } = this, [w, h] = MASKS.size, go = (box, at) => { gl.uniform4fv(P.u.box, box); gl.uniform4fv(P.u.at, at); gl.uniform2f(P.u.k, k, at === NONE ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }; this.use(P, this.rubV); gl.bindTexture(gl.TEXTURE_2D, this.tex.masks); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      if (o.solid) go(o.solid, NONE); else { const c = MASKS.cut[part], [x, y, a, b] = c.at; go(c.box, [x / w, y / h, (x + a) / w, (y + b) / h]); if (o.plain) go(o.plain, NONE); } gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    prints(yard, tone) {
      const { gl, print: P, spots } = this; let n = 0; for (const [x, z, a, t] of yard.prints) { const q = .85 * tone.track * (1 - smooth(22, 44, yard.t - t)); if (q > 0 && n < PRINTS) spots.set([x, z, a, q], n++ * 4); } if (!n) return; this.use(P, this.printV); gl.bindTexture(gl.TEXTURE_2D, this.tex.print); gl.uniform3fv(P.u.light, tone.print); gl.bindBuffer(gl.ARRAY_BUFFER, this.printB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, spots, 0, n * 4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    /* flat shadows with a crisp edge, as in a drawing. Each end of a bar has a height of its own, and moves so far from its place as the light says. */
    shadows(list, floor, tone) {
      const { gl, fall: P, rods: A } = this, lim = [[S.EDGE, -400], [S.EDGE, -300], [900, S.EDGE]][floor]; let n = 0;
      const add = (p, q, r, dark, y, h0, h1, { dx, dz }, tall) => { if (n >= RODS || dark < .02) return; const h = (h0 + h1) / 2, u = tall ? h0 : 1.8 + h0 * .5, v = tall ? h1 : 1.8 + h1 * .5; A.set([p[0] + dx * u, p[1] + dz * u, q[0] + dx * v, q[1] + dz * v, r, tall ? .8 + h * .035 : .9 + h * .16, tall ? dark : dark / (1 + h * .045), y, ...lim], n++ * 10); };
      for (const o of list) { if (o.f) { const U = S.WAGASA[o.u], r = U.r * o.s; add([U.x - r * .55, U.z + U.dz], [U.x + r * .55, U.z + U.dz], r * .5, 1, 0, 26, 26, STILL); } else if (o.b) { const { b } = o, g = CT.yardLevel(b.z), p = [b.x, b.z], h = Math.max(0, b.y - g); add(p, p, b.r * .82, 1, g, h, h, b.light); add(p, p, b.r * .8, b.light.hard, g, h + b.r * .5, h + b.r * 1.3, b.light, true); } else if (o.w < .99 || o.at.dish) o.c.pup.fall(add, o.at?.dish ? 1 : 1 - o.w); }
      if (!n) return; this.use(P, this.fallV); gl.uniform4fv(P.u.shade, tone.fall[floor < 2 ? 0 : 1]); gl.bindBuffer(gl.ARRAY_BUFFER, this.fallB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, A, 0, n * 10); gl.blendEquation(gl.MAX); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendEquation(gl.FUNC_ADD);
    }
  };
  const NONE = new Float32Array(4), LID = [0, 0, 0], BARE = .48, STILL = { dx: 0, dz: 0 };
}
