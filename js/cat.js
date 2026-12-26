/* 妹宝 on the home screen. She is the same paper cat that lives in the back yard (js/yard-puppet.js), sitting down, with
   her pieces painted larger. The home screen tells her where to look; she turns her head there, blinks, twitches her
   ears, sways her tail and breathes. When she is stroked, or trusts whoever looks at her, she closes her eyes and smiles.
   Units: 0,0 is on the floor under the body, y down as on the screen; CT.cat.tall is her height. */
{
  const { TAU, clamp } = CT, { VS, FS, EYES, U, AW, AH, Q, shift, uv } = CT.puppetGL, P = CT.poses, PSI = CT.yardView.PSI;
  /* The picture holds the lower part of the sheet of pieces: `top` is where it begins there. */
  const PIC = 'art/cover.webp', top = 303 / AH, SIZE = .43, sheet = new CT.Paper();
  /* the wash of shade on the floor: its place there, and in the picture */
  const SHADE = [-220, -15, 117, 30], CUT = [512, 594, 760, 654];
  const cat = { to: P.sit, from: P.sit, k: 1, dur: 1, x: 0, y: 0, z: 0, h: PSI, s: U * SIZE, t: 0, speed: 0, grip: 0, phase: 0, g: { v: 1, off: [0, 0, 0, 0] }, paws: [], mood: .2, shut: 0, breath: 0, blinkFor: 0, ear: [0, 0], gaze: [0, 0], ly: { x: 0 }, lp: { x: 0 } }, pup = new CT.Puppet(cat), lid = [0, 0, 0];
  let picture = null, here = 0;
  const load = () => (picture ||= Promise.all([PIC, 'art/paper.webp'].map(f => fetch(f + CT.mark).then(r => (r.ok ? r.blob() : Promise.reject(r.status))).then(b => new Promise((ok, no) => { const im = new Image(); im.onload = () => { URL.revokeObjectURL(im.src); ok(im); }; im.onerror = no; im.src = URL.createObjectURL(b); })))).then(l => { CT.cat.art = l; return l; }).catch(() => { setTimeout(() => { picture = null; load(); }, 4000); }));
  /* s: { yaw −.7 … .7 to the right, pitch −.3 … .42 upwards, roll, gaze, ear, blink, slow: how long a blink takes, wag } */
  const live = (s, dt) => {
    cat.t += dt; cat.ly.x = Math.PI / 2 - s.yaw * 1.6; cat.lp.x = s.pitch; cat.lean = -s.roll * 57.3; cat.gaze[0] = -s.gaze[0]; cat.gaze[1] = s.gaze[1]; cat.ear = s.ear; cat.shut = s.blink; cat.blinkFor = s.slow; cat.mood = clamp(s.wag * .55); cat.breath = Math.sin(cat.t * 1.9) * .3; pup.update(dt); if (CT.cat.art) here = Math.min(1, here + dt / .5);
  };
  /* on a WebGL canvas: `use` makes the program ready, `at` tells where 0,0 is on the screen and how large she is */
  const net = () => { sheet.n = sheet.m = 0; for (let i = 0; i < 4; i++) sheet.knot(SHADE[i % 2 * 2], SHADE[i > 1 ? 3 : 1], CUT[i % 2 * 2] / AW, CUT[i > 1 ? 3 : 1] / AH, .96, 0); sheet.net(0, 1, 1); pup.draw(sheet); };
  const program = (G, light, glow) => G.program(VS, FS({ more: `${light}\nuniform float dpr, here;`, light: glow('vec2(gl_FragCoord.x / dpr, size.y - gl_FragCoord.y / dpr)'), veil: 'here', rough: [.2, .05] }));
  const paint = (G, C, { x, y, s, w, h, dpr }) => {
    const { gl } = G, u = C.u, f = shift[pup.face], bare = .5 * here; if (!CT.cat.art) return; C.tex ||= CT.cat.art.map((im, i) => G.image(im, { repeat: i === 1 })); net(); const d = sheet.data; for (let i = 3; i < sheet.n * 6; i += 6) d[i] = (d[i] - top) / (1 - top);
    G.bind(3, C.tex[1], u.grain); G.bind(0, C.tex[0], u.tex); gl.uniform4f(u.cam, w / 2 / s - x / s, y / s - h / 2 / s, 2 * s / w, 2 * s / h); gl.uniform3f(u.sheet, 0, 0, s / 512 * 2.1); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.here, here); gl.uniform1f(u.pale, 0);
    gl.uniform2f(u.push, 0, 0); gl.uniform4f(u.edge, 0, 0, 0, 1e-6); G.mesh(C, d.subarray(0, sheet.n * 6), [['at', 4], ['ak', 2]], sheet.index.subarray(0, sheet.m)); const lay = () => gl.drawElements(gl.TRIANGLES, sheet.m, gl.UNSIGNED_SHORT, 0);
    /* a thin edge of bare paper all round her */
    gl.uniform4f(u.edge, .992 * bare, .976 * bare, .957 * bare, bare); for (let i = 0; i < 8; i++) { gl.uniform2f(u.push, Math.cos(i / 8 * TAU) * 1.1, Math.sin(i / 8 * TAU) * 1.1); lay(); }
    gl.uniform4f(u.edge, 0, 0, 0, 0); gl.uniform2f(u.push, 0, 0); gl.uniform4fv(u['eyes[0]'], new Float32Array(EYES.flatMap(([a, b, p, q]) => { const e = uv('open', a, b); return [e[0] + f[0], (e[1] + f[1] - top) / (1 - top), p * Q / AW, q * Q / AH / (1 - top)]; }))); gl.uniform4f(u.gaze, cat.gaze[0] * pup.hside * .16, cat.gaze[1] * .14, cat.shut, pup.lids(lid)[2]); gl.uniform2f(u.lid, lid[0], lid[1] / (1 - top)); lay();
  };
  /* without WebGL: the same net, one triangle after the other */
  const flat = c => {
    if (!CT.cat.art) return; net(); const [im] = CT.cat.art, { data: d, index: q } = sheet, w = im.width, h = im.height / (1 - top); c.save(); c.globalAlpha = here;
    for (let i = 0; i < sheet.m; i += 3) {
      const [a, b, e] = [q[i] * 6, q[i + 1] * 6, q[i + 2] * 6], u0 = d[a + 2] * w, v0 = (d[a + 3] - top) * h, u1 = d[b + 2] * w - u0, v1 = (d[b + 3] - top) * h - v0, u2 = d[e + 2] * w - u0, v2 = (d[e + 3] - top) * h - v0, D = u1 * v2 - u2 * v1; if (!D) continue; const x0 = d[a], y0 = d[a + 1], x1 = d[b] - x0, y1 = d[b + 1] - y0, x2 = d[e] - x0, y2 = d[e + 1] - y0, A = (x1 * v2 - x2 * v1) / D, B = (y1 * v2 - y2 * v1) / D, C = (x2 * u1 - x1 * u2) / D, E = (y2 * u1 - y1 * u2) / D, mx = x0 + (x1 + x2) / 3, my = y0 + (y1 + y2) / 3, o = (x, y) => { const l = Math.hypot(x - mx, y - my) || 1, g = 1 + .5 / l; return [mx + (x - mx) * g, my + (y - my) * g]; };
      c.save(); c.beginPath(); c.moveTo(...o(x0, y0)); c.lineTo(...o(x0 + x1, y0 + y1)); c.lineTo(...o(x0 + x2, y0 + y2)); c.clip(); c.transform(A, B, C, E, x0 - A * u0 - C * v0, y0 - B * u0 - E * v0); c.drawImage(im, 0, 0); c.restore();
    }
    c.restore();
  };
  CT.cat = { tall: 253, head: [8, 164], load, live, program, paint, flat, hit: (x, y) => pup.reach(x, y) < 0, pup, art: null };
}
