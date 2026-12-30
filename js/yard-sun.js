/* Where the sun and the moon get to. The page knows the house, the garden and all that stands in them as boxes, tubes, flat
   faces and round bunches of leaves (art/model.json), and which surface one sees at every point of the picture
   (art/faces.webp). From these it works out light and shadow by itself, for the very place in the sky where the sun is now:
   it looks at the model from there, notes what comes first, and asks for every point of the picture whether the sun sees it.
   The sun is not a point, so it is looked at from sixteen places of its disc, one after the other; that makes the edges soft,
   the softer the farther away the thing that throws the shadow. When sixteen looks are done, a new picture of the light is
   ready, and while the next one is being made the painter passes from the last but one to the last. So shadows wander. The
   work is cut into small pieces, about one for every picture on the screen, so that nothing ever has to wait for it. */
{
  const { clamp } = CT, S = CT.yardSet, V = CT.yardView, [BX, BY, BW, BH] = S.BOX, W = 5472, H = 2736, LOOKS = 16, BANDS = 4, PARTS = LOOKS * (BANDS + 1), DW = 2560, DH = 2048, NARROW = 205, SMALL = NARROW * 4, LOW = 410, WAIT = 'wait';
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(e => e / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], f = n => n.toFixed(6), v3 = a => `vec3(${a.map(f).join(', ')})`;
  /* what can throw a shadow that is seen lies between these corners */
  const ROOM = [-2380, 1900, 0, 790, -1480, 1560], DOWN = V.up.map(e => -e);

  /* ---------- the programs ---------- */
  /* `see`: two ways across the light, and the way to it; `fit`: middle and half width of what it looks at, on each of them */
  const LOOK = 'uniform mat3 see; uniform vec3 mid, half_; vec3 seen(vec3 p) { return (p * see - mid) / half_; } ';
  const SOLID = [LOOK + 'in vec3 q; void main() { vec3 a = seen(q); gl_Position = vec4(a.xy, -a.z, 1.); }', 'void main() {}'];
  const LEAF = [LOOK + 'in vec4 q; out vec2 d; void main() { d = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 a = seen(q.xyz); a.xy += d * q.w / half_.xy; gl_Position = vec4(a.xy, -a.z, 1.); }', 'in vec2 d; void main() { if (dot(d, d) > 1.) discard; }'];
  const ALL = 'const vec2 Q[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.)); void main() { gl_Position = vec4(Q[gl_VertexID], 0., 1.); }';
  /* one look: 1 / LOOKS where the light gets to (`nudge` makes up for what is lost by rounding to whole steps). A surface that it only grazes has less of it; round things have it on their near side. The roof of the wing is not painted: it shades only the rooms below it */
  const LIT = [ALL, LOOK + `uniform sampler2D faces, planes; uniform highp sampler2D first; uniform float nudge; out vec4 o;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); vec2 c = texelFetch(faces, at, 0).rg * 255.; int i = (int(c.r + .5) + 256 * int(c.g + .5)) * 2; vec4 a = texelFetch(planes, ivec2(i & 127, i >> 7), 0), b = texelFetch(planes, ivec2((i & 127) + 1, i >> 7), 0);
  vec2 q = vec2(${f(BX)}, ${f(BY)}) + (vec2(at) + .5) * ${f(BW / W)}; const vec3 R = ${v3(V.right)}, D = ${v3(DOWN)}, N = ${v3(V.near)}; vec3 p = q.x * R + q.y * D, n = a.xyz; p += N * (a.w - dot(n, p)) / dot(n, N);
  vec3 u = see[2]; bool round_ = abs(b.z) > .01; float off = b.z < 0. ? 34. : 0.;
  if (round_) { vec2 e = clamp((q - b.xy) / vec2(abs(b.z), max(b.w, 1.)), -1., 1.); if (b.w > 0.) n = R * e.x + D * e.y + N * sqrt(max(0., 1. - dot(e, e))); else n = R * e.x + ${v3(unit([V.near[0], 0, V.near[2]]))} * sqrt(max(0., 1. - e.x * e.x)); n /= max(length(n), .2); }
  float k = round_ || off > 0. ? smoothstep(-.25, .55, dot(n, u)) : smoothstep(0., .15, dot(n, u)); if (k <= 0.) { o = vec4(0.); return; }
  p += n * 1.6; if (p.x > 440. && p.x < 1072. && p.z > 17. && p.z < 828. && p.y > 38. && p.y < (p.z > 30. && p.z < 38. ? 248. : 257.)) { vec2 h = p.xz + u.xz * (262. - p.y) / max(u.y, .02); if (h.x > 440. && h.x < 1072. && h.y > 14. && h.y < 833.) k = 0.; }
  vec3 l = seen(p + u * (off + 1.2)); vec3 s = vec3(l.xy, -l.z) * .5 + .5; float free_ = 1.; if (all(lessThan(abs(l.xy), vec2(.999)))) { vec2 g = s.xy * vec2(${DW}., ${DH}.) - .5, h = fract(g); ivec2 w = ivec2(floor(g)); vec4 d = step(vec4(s.z), vec4(texelFetch(first, w, 0).r, texelFetch(first, w + ivec2(1, 0), 0).r, texelFetch(first, w + ivec2(0, 1), 0).r, texelFetch(first, w + 1, 0).r)); free_ = mix(mix(d.x, d.y, h.x), mix(d.z, d.w, h.x), h.y); } o = vec4(k * free_ * ${f(1 / LOOKS)} + nudge); }`];
  /* a small copy for those who walk about: four points of it side by side in one */
  const COPY = [ALL, `uniform sampler2D lit; out vec4 o; void main() { vec2 d = vec2(${f(1 / SMALL)}, ${f(1 / LOW)}), a = vec2(floor(gl_FragCoord.x) * 4. + .5, gl_FragCoord.y) * d; vec4 r; for (int i = 0; i < 4; i++) { vec2 b = a + vec2(float(i) * d.x, 0.); r[i] = .25 * (texture(lit, b + d * vec2(-.25, -.25)).r + texture(lit, b + d * vec2(.25, -.25)).r + texture(lit, b + d * vec2(-.25, .25)).r + texture(lit, b + d * vec2(.25, .25)).r); } o = r; }`];

  /* ---------- the model, as triangles ---------- */
  const solid = M => {
    const out = [], tri = (...p) => { for (const e of p) out.push(...e); }, fan = l => { for (let i = 1; i < l.length - 1; i++) tri(l[0], l[i], l[i + 1]); };
    for (const [x0, x1, y0, y1, z0, z1] of M.boxes) { const c = i => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; for (const s of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) fan(s.map(c)); }
    for (const [x, z, r, s, y0, y1] of M.tubes) { const n = 12, at = (i, q, y) => [x + q * Math.cos(i / n * CT.TAU), y, z + q * Math.sin(i / n * CT.TAU)], a = [], b = []; for (let i = 0; i < n; i++) { a.push(at(i, r, y0)); b.push(at(i, s, y1)); fan([at(i, r, y0), at(i + 1, r, y0), at(i + 1, s, y1), at(i, s, y1)]); } fan(a); fan(b); }
    for (const l of [...M.faces, ...M.ghosts]) fan(Array.from({ length: l.length / 3 }, (_, i) => l.slice(i * 3, i * 3 + 3))); return new Float32Array(out.map(e => e / 10));
  };

  CT.YardSun = class {
    static needs = ['faces', 'model.json'];
    /* `scene` lends its way of making programs and textures */
    constructor(scene) { this.scene = scene; this.gl = scene.gl; this.k = 1; this.n = 0; this.due = 0; this.soon = 0; this.dir = null; this.maps = [null, null]; this.asked = []; this.fast = 0; this.lag = 1 / 60; this.from = [null, null, null]; }
    *load(picture, drop) {
      const { gl, scene } = this, P = this.p = {}; for (const [k, src] of Object.entries({ solid: SOLID, leaf: LEAF, lit: LIT, copy: COPY })) { P[k] = scene.program(src); yield; } for (const q of Object.values(P)) if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) console.error(q.why, gl.getProgramInfoLog(q.p)); yield;
      let q; while (!(q = picture('model.json')).im) yield WAIT; const M = q.im; drop('model.json'); const verts = solid(M); this.count = verts.length / 3; this.leaves = M.leaves.length; const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }, vao = (d, n, div) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); buf(d); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, div); return v; };
      this.vSolid = vao(verts, 3, 0); this.vLeaf = vao(new Float32Array(M.leaves.flat().map(e => e / 10)), 4, 1); this.vNone = gl.createVertexArray(); gl.bindVertexArray(null); yield;
      { const n = Math.ceil(M.planes.length / 64), d = new Float32Array(128 * n * 4); M.planes.forEach((p, i) => { d.set([p[0] / 1e4, p[1] / 1e4, p[2] / 1e4, p[3] / 10], i * 8); if (p.length > 4) { const w = Math.max(p[6] / 10, .001); d.set([p[4] / 10, p[5] / 10, p[8] ? -w : w, p[7] / 10], i * 8 + 4); } }); const t = this.planes = scene.make(128, n, gl.RGBA32F, 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, n, gl.RGBA, gl.FLOAT, d); } yield;
      while (!(q = picture('faces')).im) yield WAIT; this.faces = scene.make(W, H, gl.RG8, 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RG, gl.UNSIGNED_BYTE, q.im.data || q.im); drop('faces'); yield;
      const into = (t, at) => { const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, at, gl.TEXTURE_2D, t, 0); return b; };
      this.first = scene.make(DW, DH, gl.DEPTH_COMPONENT24, 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); this.bFirst = into(this.first, gl.DEPTH_ATTACHMENT); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      /* the last but one, the last, and the one that is being made */
      this.lit = [0, 1, 2].map(() => { const t = scene.make(W, H, gl.R8, 1), b = into(t, gl.COLOR_ATTACHMENT0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, b }; }); { const t = scene.make(NARROW, LOW, gl.RGBA8, 1); this.small = { t, b: into(t, gl.COLOR_ATTACHMENT0) }; } gl.bindFramebuffer(gl.FRAMEBUFFER, null); yield;
    }
    /* the light that `mix` says lies between the two */
    get pair() { return [this.lit[0].t, this.lit[1].t]; }
    /* One look begins: from the place `j` of the disc, whose middle lies in the direction `dir`; `soft` is half its width in degrees. What comes first, seen from there? */
    aim(dir, soft, j) {
      const { gl, p: P } = this, a0 = unit(cross([0, 1, 0], dir)), b0 = cross(dir, a0), r = soft * Math.PI / 180 * Math.sqrt((j + .5) / LOOKS), t = j * 2.39996, u = unit(dir.map((e, i) => e + a0[i] * r * Math.cos(t) + b0[i] * r * Math.sin(t))), a = unit(cross([0, 1, 0], u)), b = cross(u, a);
      const span = e => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 8; i++) { const d = dot(e, [ROOM[i & 1], ROOM[2 + (i >> 1 & 1)], ROOM[4 + (i >> 2)]]); lo = Math.min(lo, d); hi = Math.max(hi, d); } return [(lo + hi) / 2, (hi - lo) / 2 + 4]; }, s = [a, b, u].map(span), /* whatever stands farther up towards the light counts as well */ deep = s[2][1] + 2500, see = new Float32Array([a[0], b[0], u[0], a[1], b[1], u[1], a[2], b[2], u[2]]);
      this.set = q => { gl.useProgram(q.p); gl.uniformMatrix3fv(q.u.see, true, see); gl.uniform3f(q.u.mid, s[0][0], s[1][0], s[2][0]); gl.uniform3f(q.u.half_, s[0][1], s[1][1], deep); }; this.nudge = ((j + .5) / LOOKS - .5) / 255;
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.bFirst); gl.viewport(0, 0, DW, DH); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.1, 2); this.set(P.solid); gl.bindVertexArray(this.vSolid); gl.drawArrays(gl.TRIANGLES, 0, this.count); this.set(P.leaf); gl.bindVertexArray(this.vLeaf); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.leaves); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST);
      if (!j) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.lit[2].b); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    }
    /* and it goes on: which points of the picture can be seen from there? `i`: which band of the picture, of `n` */
    ask(i, n) {
      const { gl, p: P } = this, y = Math.round(H * i / n), z = Math.round(H * (i + 1) / n); gl.bindFramebuffer(gl.FRAMEBUFFER, this.lit[2].b); gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, W, z - y); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this.set(P.lit); gl.uniform1f(P.lit.u.nudge, this.nudge); [[this.faces, 'faces'], [this.planes, 'planes'], [this.first, 'first']].forEach(([t, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.lit.u[k], i); }); gl.bindVertexArray(this.vNone); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    }
    /* a small copy of the last picture comes back from the graphics card, without anybody having to wait for it unless `now` */
    fetch(now) {
      const { gl, p: P } = this, n = NARROW * LOW * 4; gl.bindFramebuffer(gl.FRAMEBUFFER, this.small.b); gl.viewport(0, 0, NARROW, LOW); gl.useProgram(P.copy.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.lit[1].t); gl.uniform1i(P.copy.u.lit, 0); gl.bindVertexArray(this.vNone); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (now) { const m = new Uint8Array(n); gl.readPixels(0, 0, NARROW, LOW, gl.RGBA, gl.UNSIGNED_BYTE, m); this.maps[1] = m; this.maps[0] ||= m; for (const { b, s } of this.asked) { gl.deleteSync(s); gl.deleteBuffer(b); } this.asked = []; return; } const b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, n, gl.STREAM_READ); gl.readPixels(0, 0, NARROW, LOW, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.asked.push({ b, s: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) }); gl.flush();
    }
    fetched() { const { gl } = this; while (this.asked.length) { const { b, s } = this.asked[0], q = gl.clientWaitSync(s, 0, 0); if (q === gl.TIMEOUT_EXPIRED) return; this.asked.shift(); gl.deleteSync(s); if (q !== gl.WAIT_FAILED) { const m = new Uint8Array(NARROW * LOW * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, m); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.maps[1] = m; } gl.deleteBuffer(b); } }
    /* the picture that has been made becomes the last one */
    turn() { const [a, b, c] = this.lit, [, e, g] = this.from; this.lit = [b, c, a]; this.from = [e || g, g, g]; this.n = 0; this.maps = [this.maps[1], this.maps[1]]; }
    /* the way to the sun as one sees it now on the set, which is always a little late: whoever moves about in it throws the same shadow */
    get ray() { const [a, b] = this.from; return b ? [...unit(a.map((e, i) => e + (b[i] - e) * this.k)), 0] : null; }
    /* the first picture, a few looks at a time */
    *begin(dir, soft) { const { gl } = this, rest = () => gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (let j = 0; j < LOOKS; j++) { this.aim(dir, soft, j); this.ask(0, 1); if (j % 3 === 2) { rest(); yield; } } this.from = [dir, dir, dir]; this.turn(); this.fetch(true); Object.assign(this, { dir, k: 1, due: 0, soon: 0, fast: 0 }); rest(); yield; }
    /* On by so many seconds. `dir`: where sun or moon stands; `soft`: half its width in degrees; `there`: whether any of its light gets through at all. `busy`: whether the picture itself has to be painted now as well. */
    step({ dir, soft, there }, dt, busy) {
      if (!this.dir || !(dt > 0)) return; this.fetched(); if (!there) { this.soon = 2; return; } const far = Math.acos(clamp(dot(this.dir, dir), -1, 1)) * 180 / Math.PI; if (far > 5) this.soon = 2; this.dir = dir; this.fast += (far / dt - this.fast) * Math.min(1, dt / .15);
      /* The light wanders no farther between two pictures than a good part of the width of the sun, and every second and a half there is a new one in any case. When somebody has turned the clock, or the sun comes out, two are made as fast as can be. */
      const T = clamp(.6 / Math.max(this.fast, 1e-3), .15, 1.6); /* where pictures come slowly already, less is done for each */ this.lag += (dt - this.lag) * .05; const slow = this.lag > .021, most = this.soon || T < 1 ? (slow ? 4 : 7) : slow || busy ? 1 : 2; this.due = Math.min(this.due + (this.soon ? most : PARTS * dt / T), 8);
      for (let i = 0; i < most && this.due >= 1; i++) { const j = this.n / (BANDS + 1) | 0, q = this.n % (BANDS + 1); if (q) this.ask(q - 1, BANDS); else { this.aim(dir, soft, j); if (j === LOOKS / 2) this.from[2] = dir; } this.due--; if (++this.n >= PARTS) { this.turn(); this.fetch(); if (this.soon) this.soon--; } }
      this.k = Math.min(1, (this.n + this.due) / PARTS); this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    }
    /* how much of the light gets to a point of the picture, between 0 and 1 */
    reach(X, Y) { const [a, b] = this.maps; if (!b) return 0; const u = clamp((X - BX) / BW * SMALL - .5, 0, SMALL - 1.001), v = clamp((Y - BY) / BH * LOW - .5, 0, LOW - 1.001), i = u | 0, j = v | 0, x = u - i, y = v - j, o = j * SMALL + i, at = m => (m[o] * (1 - x) + m[o + 1] * x) * (1 - y) + (m[o + SMALL] * (1 - x) + m[o + SMALL + 1] * x) * y; return (at(a) * (1 - this.k) + at(b) * this.k) / 255; }
  };
}
