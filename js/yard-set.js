/* The back yard: a tatami room, a veranda that runs across the picture, and a garden, now and then under snow. The place itself is
   painted; here is only what everybody in it has to know: how one looks at it, where things stand, and who lives there.
   x runs along the veranda, y up and z out into the garden, all in centimetres. */
{
  /* The yard is seen from the front left and from above, without perspective. */
  const PSI = 36 * Math.PI / 180, PHI = 33 * Math.PI / 180, cs = Math.cos(PSI), sn = Math.sin(PSI), cf = Math.cos(PHI), sf = Math.sin(PHI);
  CT.yardView = { PSI, right: [cs, 0, sn], up: [sn * sf, cf, -cs * sf], near: [-sn * cf, sf, cs * cf], flat: (x, y, z) => [x * cs + z * sn, (z * cs - x * sn) * sf - y * cf], /* the place on a floor of height y under a point of the picture */ floor: (sx, sy, y) => { const d = (sy + y * cf) / sf; return [sx * cs - d * sn, sx * sn + d * cs]; } };

  /* FLOOR: how high room and veranda are; EDGE: the outer edge of the veranda; WALL: the back of the room; OPEN: the opening between the paper doors */
  const FLOOR = 40;
  CT.yardSet = {
    FLOOR, EDGE: 90, WALL: -250, OPEN: [-190, 90],
    KOT: { x: -44, z: -92, r: 59, t: 41, y: FLOOR + 35 }, POST: { x: 186, z: 82, r: 5.5 }, POT: { x: 126, z: 40, r: 24, h: 13 }, STONE: { x0: -40, x1: 32, z0: 95, z1: 128, h: 20 }, LANTERN: { x: 120, z: 150 }, CARTON: { x0: -102, x1: -56, z0: 128, z1: 164, h: 25 },
    /* paper umbrellas for rainy days. x, z: where each stands on the ground; the ground below it is in shade round x, z + dz as far as r; rim: the round of the paper in the picture, its middle, half its width and half its height, from the place where it stands */
    WAGASA: [{ x: 6, z: 192, dz: 4, r: 46, rim: [0, -47, 49, 47] }, { x: -76, z: 124, dz: 22, r: 40, rim: [0, -42, 41, 42] }],
    /* what else stands in the garden and catches the rain: lantern, box, stone cat, nandina, two bushes. x, z, the round it fills in the picture like `rim` above, and how far it reaches to the front */
    STAND: [[120, 150, 0, -21, 29, 36, 14], [-79, 146, 0, -14, 40, 35, 22], [60, 270, 0, -22, 21, 30, 10], [-172, 143, 0, -28, 38, 30, 6], [-246, 161, 0, -24, 46, 37, 22], [227, 131, 0, -32, 46, 42, 22]],
    /* stepping stones: x, z and how wide */
    STEPS: [[50, 150, 15], [82, 176, 16], [118, 200, 15], [150, 226, 17], [184, 248, 15], [218, 276, 17]],
  };

  /* size: how large it is; voice: how high it mews */
  CT.yardCats = {
    meibao: { name: '妹宝', size: 1.0, voice: 1.22 }, orange: { name: '橘子', size: 1.16, voice: .86 }, calico: { name: '花花', size: 1.08, voice: 1.06 }, black: { name: '煤球', size: 1.1, voice: .98 },
    white: { name: '年糕', size: 1.12, voice: .92 }, point: { name: '可可', size: 1.08, voice: 1.14 }, tuxedo: { name: '饭团', size: 1.12, voice: .9 },
  };
}
