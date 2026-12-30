/* 妹宝 on the home screen. She is the same paper cat that lives in the back yard (js/yard-puppet.js), sitting down, with
   her pieces painted larger. The home screen tells her where to look; she turns her head there, blinks, twitches her
   ears, sways her tail and breathes. When she is stroked, or trusts whoever looks at her, she closes her eyes and smiles.
   Units: 0,0 is on the floor under the body, y down as on the screen; CT.cat.tall is her height. */
{
  const { TAU, clamp } = CT, { VS, FS, STEP, U } = CT.puppetGL, P = CT.poses, PSI = CT.yardView.PSI, { size: [W, H], at } = CT.yardAtlas.cover, SIZE = .43, sheet = new CT.Paper();
  /* the wash of shade on the floor: its place there; what she looks like: the eyes, gaze and lids, the way to the closed eyes */
  const SHADE = [-220, -15, 117, 30], LOOKS = [new Float32Array(16), new Float32Array(4), new Float32Array(4)], RING = new Float32Array(16);
  const cat = { id: 'cover', to: P.sit, from: P.sit, k: 1, dur: 1, x: 0, y: 0, z: 0, h: PSI, s: U * SIZE, t: 0, speed: 0, grip: 0, phase: 0, g: { v: 1, off: [0, 0, 0, 0] }, paws: [], mood: .2, shut: 0, breath: 0, blinkFor: 0, ear: [0, 0], gaze: [0, 0], ly: { x: 0 }, lp: { x: 0 } }, pup = new CT.Puppet(cat); /* here she turns her head exactly to where she looks */ pup.shy = 0;
  let picture = null, here = 0;
  const get = (f, as) => fetch(f + CT.mark).then(r => (r.ok ? r[as]() : Promise.reject(r.status))), image = f => get(f, 'blob').then(b => new Promise((ok, no) => { const im = new Image(); im.onload = () => { URL.revokeObjectURL(im.src); ok(im); }; im.onerror = no; im.src = URL.createObjectURL(b); }));
  const load = () => (picture ||= Promise.all([image('art/cover.webp'), image('art/paper.webp'), CT.catRings.done || get('art/cat-rings.json', 'json').then(J => CT.catRings.done || CT.catRings(J))]).then(l => { CT.cat.art = l.slice(0, 2); return CT.cat.art; }).catch(() => { setTimeout(() => { picture = null; load(); }, 4000); }));
  /* s: { yaw −.7 … .7 to the right, pitch −.3 … .42 upwards, roll, gaze, ear, blink, slow: how long a blink takes, wag } */
  const live = (s, dt) => {
    cat.t += dt; cat.ly.x = Math.PI / 2 - s.yaw * 1.05; cat.lp.x = s.pitch; cat.lean = -s.roll * 57.3; cat.gaze[0] = -s.gaze[0]; cat.gaze[1] = s.gaze[1]; cat.ear = s.ear; cat.shut = s.blink; cat.blinkFor = s.slow; cat.mood = clamp(s.wag * .55); cat.breath = Math.sin(cat.t * 1.9) * .3; pup.update(dt); if (CT.cat.art) here = Math.min(1, here + dt / .5);
  };
  /* on a WebGL canvas: `use` makes the program ready, `at` tells where 0,0 is on the screen and how large she is */
  const net = () => { const [x, y, w, h] = at.shade; sheet.n = sheet.m = 0; for (let i = 0; i < 4; i++) sheet.knot(SHADE[i % 2 * 2], SHADE[i > 1 ? 3 : 1], (x + (i % 2 ? w - .5 : .5)) / W, (y + (i > 1 ? h - .5 : .5)) / H, .96, 0); sheet.net(0, 1, 1); pup.draw(sheet); pup.eyes(...LOOKS); };
  const program = (G, light, glow) => G.program(VS, FS({ more: `${light}\nuniform float dpr, here;`, light: glow('vec2(gl_FragCoord.x / dpr, size.y - gl_FragCoord.y / dpr)'), veil: 'here', rough: [.2, .05] }));
  const paint = (G, C, { x, y, s, w, h, dpr, veil = 1 }) => {
    const { gl } = G, u = C.u, seen = here * veil, bare = .5 * seen; if (!CT.cat.art) return; C.tex ||= CT.cat.art.map((im, i) => G.image(im, { repeat: i === 1 })); net(); const d = sheet.data;
    G.bind(3, C.tex[1], u.grain); G.bind(0, C.tex[0], u.tex); gl.uniform4f(u.cam, w / 2 / s - x / s, y / s - h / 2 / s, 2 * s / w, 2 * s / h); gl.uniform3f(u.sheet, 0, 0, s / 512 * 2.1); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.here, seen); gl.uniform1f(u.pale, 0);
    /* a thin edge of bare paper all round her */
    for (let i = 0; i < 8; i++) { RING[i * 2] = Math.cos(i / 8 * TAU) * 1.1 * s * dpr; RING[i * 2 + 1] = Math.sin(i / 8 * TAU) * 1.1 * s * dpr; } gl.uniform2fv(u['ring[0]'], RING); gl.uniform1i(u.rings, 8); gl.uniform4f(u.edge, .992 * bare, .976 * bare, .957 * bare, Math.max(bare, 1e-6)); G.mesh(C, d.subarray(0, sheet.n * STEP), [['at', 4], ['ak', 2], ['am', 3]], sheet.index.subarray(0, sheet.m));
    gl.uniform4f(u.edge, 0, 0, 0, 0); gl.uniform4fv(u['eyes[0]'], LOOKS[0]); gl.uniform4fv(u.gaze, LOOKS[1]); gl.uniform4fv(u.lid, LOOKS[2]); gl.drawElements(gl.TRIANGLES, sheet.m, gl.UNSIGNED_SHORT, 0);
  };
  /* without WebGL: the same net, one triangle after the other, each with that one of its two pictures of which there is more */
  const flat = c => {
    if (!CT.cat.art) return; net(); const [im] = CT.cat.art, { data: d, index: q } = sheet, w = im.width, h = im.height, [E, G, L] = LOOKS, shut = G[2] > .5; c.save();
    for (let i = 0; i < sheet.m; i += 3) {
      const [a, b, e] = [q[i] * STEP, q[i + 1] * STEP, q[i + 2] * STEP], alpha = Math.min(d[a + 4], d[b + 4], d[e + 4]); if (alpha < .02) continue; const two = d[a + 8] > .5 ? 1 : 0, o_ = two ? 6 : 2; let lx = 0, ly = 0; if (shut && d[a + 5] > .5) { const mu = (d[a + o_] + d[b + o_] + d[e + o_]) / 3, mv = (d[a + o_ + 1] + d[b + o_ + 1] + d[e + o_ + 1]) / 3; for (let j = 8 * two; j < 8 * two + 8; j += 4) if (E[j + 3] && Math.hypot((mu - E[j]) / E[j + 2], (mv - E[j + 1]) / E[j + 3]) < 1.1) { lx = L[2 * two]; ly = L[2 * two + 1]; } }
      const u0 = (d[a + o_] + lx) * w, v0 = (d[a + o_ + 1] + ly) * h, u1 = (d[b + o_] + lx) * w - u0, v1 = (d[b + o_ + 1] + ly) * h - v0, u2 = (d[e + o_] + lx) * w - u0, v2 = (d[e + o_ + 1] + ly) * h - v0, D = u1 * v2 - u2 * v1; if (!D) continue; const x0 = d[a], y0 = d[a + 1], x1 = d[b] - x0, y1 = d[b + 1] - y0, x2 = d[e] - x0, y2 = d[e + 1] - y0, A = (x1 * v2 - x2 * v1) / D, B = (y1 * v2 - y2 * v1) / D, C = (x2 * u1 - x1 * u2) / D, F = (y2 * u1 - y1 * u2) / D, mx = x0 + (x1 + x2) / 3, my = y0 + (y1 + y2) / 3, o = (x, y) => { const l = Math.hypot(x - mx, y - my) || 1, g = 1 + .5 / l; return [mx + (x - mx) * g, my + (y - my) * g]; };
      c.save(); c.globalAlpha = here * alpha; c.beginPath(); c.moveTo(...o(x0, y0)); c.lineTo(...o(x0 + x1, y0 + y1)); c.lineTo(...o(x0 + x2, y0 + y2)); c.clip(); c.transform(A, B, C, F, x0 - A * u0 - C * v0, y0 - B * u0 - F * v0); c.drawImage(im, 0, 0); c.restore();
    }
    c.restore();
  };
  CT.cat = { tall: 253, head: [8, 164], load, live, program, paint, flat, hit: (x, y) => pup.reach(x, y) < 0, pup, art: null };
}
