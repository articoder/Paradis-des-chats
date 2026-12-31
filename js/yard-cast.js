/* The shadows of those who move: cats, people, birds and balls. The set works out its own light and shade (yard-sun.js). Whoever
   goes about in it is made of rounded rods here, in the house and not in the picture, and for every point of the picture round
   about the question is whether one of the rods stands between it and the sun, the moon or a lamp. So such a shadow falls the way
   all the others do and is as long as they are, bends at steps and walls, gets softer the farther it is from what throws it, has
   the colour the shade has in that place, and is not there where the light does not get to anyway. When a lamp goes on while the
   last light of the day comes in there are two of them, and one grows as the other fades. */
{
  const V = CT.yardView, S = CT.yardSet, [BX, BY, BW, BH] = S.BOX, OWN = 64, CORNERS = 6000, LAMPS = Object.keys(S.LAMPS), f = n => n.toFixed(5), v3 = a => `vec3(${a.map(f).join(', ')})`;
  /* the light of each lamp, as in yard-scene.js */
  const WARM = [1.03, .905, .665], KIND = { stove: [1.04, .74, .44], street: [1.02, .83, .54], garden: [1.02, .83, .54], tv: [.80, .93, 1.12], aqua: [.78, 1.03, 1.02] };
  /* `rod` has one entry for everybody and every light. First six numbers of four:
     O: the place of the lamp, and how far away it holds the picture it has of the figure (0: the sun or the moon); W: the way its light goes, and how far on that way it meets the figure;
     B: the middle and half the size of the figure in that picture; K: which picture says where the light gets to (0: the sun), how bright it is, how much other lamps give there, how much of the shadow is there;
     E, F: the picture lies along these two (the first of them is level: in the place of its height stands how far the lamp reaches, squared); the first and the last of the rods. Then the rods, as the light sees them: the foot (across, up, how far on the way), how thick; the way to the other end, and
     how thick it is there with a hundred times the hundredths of it that are there. `at`: a corner of the piece of our picture on which the shadow can lie, and where the entry begins. */
  const RODS = room => `layout(std140) uniform Rods { vec4 rod[${room}]; };`, VS = room => `${RODS(room)} uniform vec4 cam; in vec3 at; flat out vec4 O, W, B, K, E, F; out vec2 P; void main() { int i = int(at.z + .5); O = rod[i]; W = rod[i + 1]; B = rod[i + 2]; K = rod[i + 3]; E = rod[i + 4]; F = rod[i + 5]; P = at.xy; gl_Position = vec4((vec2(P.x, -P.y) - cam.xy) * cam.zw, 0., 1.); }`;
  /* What is taken away is laid over the set as paint: the strongest part of it as darkness, the rest as a little colour, by the colour the painting has there. */
  const FS = room => `${RODS(room)} uniform sampler2D hide, paint; uniform highp sampler2DArray glow; uniform vec3 lit[5], shade[5], plane[${CT.yardMap.planes.length}], lamps[${LAMPS.length}]; uniform vec4 day; uniform vec3 which; in vec2 P; flat in vec4 O, W, B, K, E, F; out vec4 o;
/* day: share of the newer picture of the sun, how much of it the clouds let through, snow, how red the edges of shadows are; which: where those two pictures lie, and how large a point of ours is */
vec3 texel(ivec2 q) { vec3 t = floor(texelFetch(hide, clamp(q, ivec2(0), textureSize(hide, 0) - 1), 0).rgb * 255. + .5); int r = int(t.r); t.r = float(r & 7 | (r & 16) >> 1); return t; }
vec3 sunny(vec3 a, vec3 b, float s) { return mix(a, b, s) * (1. - s * (1. - s) * min(1., (b.r - a.r) * 4.) * mix(vec3(.22), vec3(.05, .24, .36), day.w)); }
void main() {
  vec2 uv = (P - vec2(${f(BX)}, ${f(BY)})) / vec2(${f(BW)}, ${f(BH)}), t = uv * vec2(textureSize(hide, 0)) - .5, h = fract(t); ivec2 i = ivec2(floor(t)); if (min(uv.x, uv.y) < 0. || max(uv.x, uv.y) > 1.) discard;
  /* the surface seen here, and where two of them meet the other one as well, each by its share */
  const vec3 N = ${v3(V.near)}; vec3 q = P.x * ${v3(V.right)} - P.y * ${v3(V.up)}, own = texel(i + ivec2(step(.5, h))), a_ = texel(i), b_ = texel(i + ivec2(1, 0)), c_ = texel(i + ivec2(0, 1)), d_ = texel(i + 1); bool lamp = K.x > .5;
  vec4 part = vec4((1. - h.x) * (1. - h.y), h.x * (1. - h.y), (1. - h.x) * h.y, h.x * h.y) * vec4(a_ != own, b_ != own, c_ != own, d_ != own); float rest = dot(part, vec4(1.)), top = max(max(part.x, part.y), max(part.z, part.w)), m = 0.; vec3 other = part.x == top ? a_ : part.y == top ? b_ : part.z == top ? c_ : d_;
  /* where none of the light gets to nothing can be taken away */ float s = mix(textureLod(glow, vec3(uv, which.x), 0.).r, textureLod(glow, vec3(uv, which.y), 0.).r, day.x) * day.y, l = 0.; if (lamp) { l = textureLod(glow, vec3(uv, K.x + 1.), 0.).r; l *= l * K.y; } if ((lamp ? l : s) < .02) discard;
  for (int j = 0; j < 2; j++) {
    float share = j == 0 ? 1. - rest : rest; if (share < .01) break; vec3 c = j == 0 ? own : other, n = plane[int(c.r)], v = q + N * (((c.g * 256. + c.b) / 16. - 2048. - dot(n, q)) / dot(n, N)) - O.xyz; float z = dot(v, W.xyz), back = z - W.w, k = 0.;
    /* it looks away from the light, or lies before the figure and not behind it */ if (back <= 0. || dot(n, lamp ? v : W.xyz) >= 0.) continue;
    /* where the light sees it: beside the figure, or behind it */ vec2 e = vec2(dot(v.xz, E.xz), dot(v, F.xyz)) * (lamp ? O.w / z : 1.), out_ = abs(e - B.xy) - B.zw; if (max(out_.x, out_.y) > max(lamp ? .5 + 5. * back / max(W.w, 20.) : .4 + back * .0185, which.z)) continue;
    for (int g = int(E.w), end = int(F.w); g < end && k < .99; g += 2) { vec4 a = rod[g], b = rod[g + 1]; vec2 r = e - a.xy; float u = clamp(dot(r, b.xy) / max(dot(b.xy, b.xy), .001), 0., 1.), there = floor(b.w * .01), y = a.z + b.z * u, far = z - y, w = max(lamp ? .5 + 5. * max(far, 0.) / max(y, 20.) : .4 + max(far, 0.) * .0185, which.z), d = length(r - b.xy * u) - mix(a.w, b.w - there * 100., u) + max(-far, 0.); if (d < w) k = max(k, (1. - smoothstep(-w, w, d)) * there * .01 * (1. - smoothstep(lamp ? 220. : 1200., lamp ? 340. : 1700., far))); }
    /* a lamp gives no more than this so far away: the rest there comes from others that burn with it, and they shine on */ m += share * k * (lamp ? min(1., K.y * 1.3 * E.y / ((dot(v, v) + .35 * E.y) * l)) : 1.);
  }
  m *= K.w; if (m < .008) discard;
  vec4 T = textureLod(paint, uv, 0.); float room = clamp((T.a - .45) / .55, 0., 1.), porch = clamp(T.a / .45, 0., 1.) - room, garden = clamp(1. - room - porch, 0., 1.); T.rgb = mix(T.rgb, vec3(.96, .97, .98), day.z * garden);
  vec3 S_ = shade[0] * room + shade[1] * porch + mix(shade[4], shade[2], day.z) * garden, L_ = lit[0] * room + lit[1] * porch + mix(lit[4], lit[2], day.z) * garden, G, D, C = lamp ? lamps[int(K.x + .5) - 1] : ${v3(WARM)};
  if (lamp) { vec3 g = sunny(S_, L_, s); C = max(C, g * .9); G = mix(g, C, clamp(K.z + l, 0., 1.)); D = G - mix(g, C, clamp(K.z + l * (1. - m), 0., 1.)); } else { float w = clamp(K.z, 0., 1.); G = mix(sunny(S_, L_, s), C, w); D = G - mix(sunny(S_, L_, s * (1. - m)), C, w); }
  D = max(D, 0.); vec3 q_ = D / max(G, .02); float dark = max(q_.r, max(q_.g, q_.b)); o = vec4(T.rgb * max(dark * G - D, 0.), dark); }`;

  CT.YardCast = class {
    /* `make` puts programs together, as in yard-paper.js; the picture `hide` lies at 2 already */
    constructor(gl, make) {
      this.gl = gl; const room = this.room = Math.min(2048, gl.getParameter(gl.MAX_UNIFORM_BLOCK_SIZE) >> 4), P = this.p = make(VS(room), FS(room)); this.rods = new Float32Array(room * 4); this.own = new Float32Array(OWN * 9); this.at = new Float32Array(CORNERS * 3); this.have = []; this.areas = []; this.k = this.n = this.m = 0; const { W, H } = CT.yardLight.small;
      this.v = gl.createVertexArray(); gl.bindVertexArray(this.v); this.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.at.byteLength, gl.DYNAMIC_DRAW); { const l = P.a('at'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(null);
      const how = t => { for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(t, k, v); };
      gl.activeTexture(gl.TEXTURE4); this.glow = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.glow); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, W, H, 2 + LAMPS.length); how(gl.TEXTURE_2D_ARRAY);
      gl.activeTexture(gl.TEXTURE5); this.paint = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.paint); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); how(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
      this.list = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.list); gl.bufferData(gl.UNIFORM_BUFFER, this.rods.byteLength, gl.DYNAMIC_DRAW); gl.uniformBlockBinding(P.p, gl.getUniformBlockIndex(P.p, 'Rods'), 0); gl.bindBuffer(gl.UNIFORM_BUFFER, null);
      gl.useProgram(P.p); ['hide', 'glow', 'paint'].forEach((k, i) => gl.uniform1i(P.u[k], [2, 4, 5][i])); gl.uniform3fv(P.u['plane[0]'], CT.yardMap.planes.flat()); gl.uniform3fv(P.u['lamps[0]'], LAMPS.flatMap(k => KIND[k] || WARM));
    }
    /* the small pictures that say where the light gets to, and what is painted there, as far as they have changed */
    fetch() {
      const { gl, have } = this, { W, H, glows, paint, sun } = CT.yardLight.small; let open = false; const ready = () => { if (!open) { open = true; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } }, lay = (i, m) => { ready(); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RED, gl.UNSIGNED_BYTE, m); have[i] = m; };
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.paint); if (this.drawn !== paint) { ready(); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, paint); this.drawn = paint; }
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.glow); glows.forEach((m, i) => { if (m && have[i + 2] !== m) { lay(i + 2, m); this.areas[i + 1] = area(m, W, H); } }); let a = 0, b = 0; if (sun && sun.maps[1]) { const [x, y] = sun.maps, at = m => (have[0] === m ? 0 : have[1] === m ? 1 : -1); a = at(x); b = at(y); if (b < 0) { b = a === 0 ? 1 : 0; lay(b, y); } if (a < 0) { a = 1 - b; lay(a, x); } }
      if (open) gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.activeTexture(gl.TEXTURE0); return [a, b];
    }
    /* A picture begins. `cam`: which part of the yard it shows, `tone`: its light. k: how much of the list is full, n: corners so far, m: the rods of the figure that is being put together */
    begin(cam, tone) { this.k = this.n = this.m = 0; this.tone = tone; this.see = [cam[0] - 1 / cam[2], -cam[1] - 1 / cam[3], cam[0] + 1 / cam[2], -cam[1] + 1 / cam[3]]; this.cam = cam; }
    /* a rod from a to b, both [x, y, z], r and s thick; `k`: how much of it is there */
    rod(a, b, r, s = r, k = 1) { if (this.m >= OWN || k < .02) return; const i = this.m++ * 9, d = this.own; d[i] = a[0]; d[i + 1] = a[1]; d[i + 2] = a[2]; d[i + 3] = r; d[i + 4] = b[0]; d[i + 5] = b[1]; d[i + 6] = b[2]; d[i + 7] = s; d[i + 8] = 100 * Math.round(Math.min(k, 1) * 100); }
    /* The rods since the last time are one figure. `rays`: the lights that reach it (yard-light.js); `floor`: how high the floor is on which it stands */
    figure(rays, k, floor = 0) {
      const { m, own: d, rods, at } = this; this.m = 0; if (!m) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, lo = 1e9, hi = -1e9, R = 0; for (let i = 0; i < m; i++) for (let j = i * 9; j < i * 9 + 8; j += 4) { x0 = Math.min(x0, d[j]); x1 = Math.max(x1, d[j]); z0 = Math.min(z0, d[j + 2]); z1 = Math.max(z1, d[j + 2]); } const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      for (let i = 0; i < m; i++) for (let j = i * 9; j < i * 9 + 8; j += 4) { const y = d[j + 1], r = d[j + 3]; R = Math.max(R, Math.hypot(d[j] - x, d[j + 2] - z) + r); lo = Math.min(lo, y - r); hi = Math.max(hi, y + r); } /* an upright post with round ends that has all of them in it */ const y = (lo + hi) / 2, h = Math.max(0, (hi - lo) / 2 - R * .55); R += 3;
      for (const { to, layer, on, rest, w } of rays) {
        if (w * k < .02) continue; const lamp = to[3] > .5, low = layer ? Math.max(0, floor - 41) : 0, edge = outline([[x, y - h, z], [x, y + h, z]], R, to, low, layer ? meet(this.see, this.areas[layer]) : this.see), n = edge.length; if (n < 3) continue;
        /* The list has an end, and a large family with four lamps to everybody gets there. Then what is in it is drawn, and it begins anew. Where shadows lie on one another only the darkest counts, so the picture is the same as from one long list. */ if (this.k + 6 + m * 2 > this.room || this.n + (n - 2) * 3 > CORNERS) this.draw(); const start = this.k;
        for (let i = 1; i < n - 1; i++) for (const p of [edge[0], edge[i], edge[i + 1]]) at.set([p[0], p[1], start], this.n++ * 3);
        const [ox, oy, oz] = lamp ? to : [0, 0, 0], [a, b, c, F] = lamp ? unit(x - ox, y - oy, z - oz) : [-to[0], -to[1], -to[2], 0];
        /* the picture the light has of the figure: across, and upright in it; seen from right above any two will do */ const [e, , g] = Math.hypot(a, c) > .05 ? unit(-c, 0, a) : [1, 0, 0], u = [b * g, c * e - a * g, -b * e]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, near = 1e9, q = (start + 6) * 4;
        for (let i = 0; i < m; i++, q += 8) { const o = i * 9; for (let j = 0; j < 8; j += 4) { const X = d[o + j] - ox, Y = d[o + j + 1] - oy, Z = d[o + j + 2] - oz, way = X * a + Y * b + Z * c, far = lamp ? Math.max(way, 8) : way, s = lamp ? F / far : 1, r = Math.min(d[o + j + 3] * s, 99), p = (X * e + Z * g) * s, v = (X * u[0] + Y * u[1] + Z * u[2]) * s; rods[q + j] = p; rods[q + j + 1] = v; rods[q + j + 2] = far; rods[q + j + 3] = r; x0 = Math.min(x0, p - r); x1 = Math.max(x1, p + r); y0 = Math.min(y0, v - r); y1 = Math.max(y1, v + r); near = Math.min(near, far - d[o + j + 3]); } rods[q + 4] -= rods[q]; rods[q + 5] -= rods[q + 1]; rods[q + 6] -= rods[q + 2]; rods[q + 7] += d[o + 8]; }
        this.k = start + 6 + m * 2; rods.set([ox, oy, oz, F, a, b, c, lamp ? Math.max(near, 4) : near, (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, layer, on, rest, w * k, e, lamp ? to[4] : 0, g, start + 6, ...u, this.k], start * 4);
      }
    }
    draw() {
      const { gl, p: P, cam, tone, k, n } = this; this.k = this.n = 0; if (!CT.yardLight.small.paint) return; const which = this.fetch(); if (!n) return; gl.useProgram(P.p); gl.uniform4fv(P.u.cam, cam); gl.uniform3fv(P.u['lit[0]'], tone.lit.flat()); gl.uniform3fv(P.u['shade[0]'], tone.shade.flat()); gl.uniform4f(P.u.day, CT.yardLight.small.sun?.k ?? 1, 1 - tone.cloud, tone.cover, tone.ember); gl.uniform3f(P.u.which, ...which, 1.4 / (cam[2] * gl.canvas.width));
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.list); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.rods, 0, k * 4); gl.bindVertexArray(this.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.at, 0, n * 3); gl.blendEquation(gl.MAX); gl.drawArrays(gl.TRIANGLES, 0, n); gl.blendEquation(gl.FUNC_ADD); gl.bindVertexArray(null);
    }
    /* how far such a shadow can reach on the picture, for every centimetre of height: whoever stands beside the window can still throw one into it */
    static reach({ there, dir }) { if (!there) return [0, 0]; const [x, y] = V.flat(...dir), t = Math.min(1 / dir[1], 10); return [-x * t, -y * t]; }
  };
  const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l, l]; }, meet = (a, b) => b ? [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])] : a;
  /* the part of the picture in which a lamp gives any light worth speaking of */
  const area = (m, W, H) => { let x0 = W, x1 = -1, y0 = H, y1 = -1; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (m[i] > 34) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } return [BX + (x0 - 1) / W * BW, BY + (y0 - 1) / H * BH, BX + (x1 + 2) / W * BW, BY + (y1 + 2) / H * BH]; };
  /* Where on the picture a post can throw its shadow: the post itself, and where the light that passes its two ends comes down to the floor, or fades; drawn round with a line, and cut to the rectangle `box`. */
  const EIGHT = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * 1.083, Math.sin(i * Math.PI / 4) * 1.083]);
  function outline(ends, R, to, low, box) {
    const lamp = to[3] > .5, dots = []; for (const [x, y, z] of ends) {
      const [a, b, c, l] = lamp ? unit(x - to[0], y - to[1], z - to[2]) : [-to[0], -to[1], -to[2], 1], t = Math.min(lamp ? 380 : 1700, Math.max(0, (y - low + R * (lamp ? 1.5 : 1)) / Math.max(-b, .001))), r = 2 + (lamp ? (R * (l + t) + t * 5) / Math.max(l, 1) : R + t * .024);
      for (const [p, r_] of [[V.flat(x, y, z), R], [V.flat(x + a * t, y + b * t, z + c * t), r]]) for (const [s, u] of EIGHT) dots.push([p[0] + s * r_, p[1] + u * r_]);
    }
    dots.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = list => { const h = []; for (const p of list) { while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; h.pop(); } h.push(p); } h.pop(); return h; }; let edge = [...half(dots), ...half(dots.reverse())];
    for (const [i, at, s] of [[0, box[0], 1], [0, box[2], -1], [1, box[1], 1], [1, box[3], -1]]) { const out = [], n = edge.length; for (let j = 0; j < n; j++) { const p = edge[j], q = edge[(j + 1) % n], a = (p[i] - at) * s, b = (q[i] - at) * s; if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) { const u = a / (a - b); out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); } } edge = out; if (!edge.length) break; }
    return edge;
  }
}
