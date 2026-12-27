/* The back yard: a large wooden house of two floors with its veranda, a wing, a garden, and the country round about. The place
   itself is painted; here is only what everybody in it has to know: how one looks at it, where things stand, and who lives there.
   x runs along the veranda, y up and z out into the garden, all in centimetres. */
{
  /* It is seen from the front left and from above, without perspective. */
  const PSI = 36 * Math.PI / 180, PHI = 33 * Math.PI / 180, cs = Math.cos(PSI), sn = Math.sin(PSI), cf = Math.cos(PHI), sf = Math.sin(PHI);
  CT.yardView = { PSI, right: [cs, 0, sn], up: [sn * sf, cf, -cs * sf], near: [-sn * cf, sf, cs * cf], flat: (x, y, z) => [x * cs + z * sn, (z * cs - x * sn) * sf - y * cf], /* the place on a floor of height y under a point of the picture */ floor: (sx, sy, y) => { const d = (sy + y * cf) / sf; return [sx * cs - d * sn, sx * sn + d * cs]; } };

  /* BOX: the whole picture, its left and upper edge, width and height; LEVEL: how high garden, ground floor and upper floor are */
  const LEVEL = [0, 40, 265];
  CT.yardSet = {
    BOX: [-1783.97445, -1011.10428, 3284.1547, 1642.07735], LEVEL, FLOOR: LEVEL[1],
    KOT: { x: -44, z: -92, r: 59, t: 41, y: LEVEL[1] + 35 }, POT: { x: 126, z: 40, r: 24, h: 13 }, LANTERN: { x: 120, z: 150 }, CARTON: { x0: -102, x1: -56, z0: 128, z1: 164, h: 25 },
    /* the seven places at the big table, and the table itself */
    TABLE: { x0: -600, x1: -350, z0: -180, z1: -74, h: 76 }, SEATS: [[-560, -212], [-475, -212], [-390, -212], [-520, -42], [-430, -42], [-636, -127], [-316, -127]],
    /* cushions on the floor, for those who sit before the television, at the low table upstairs or at the board for go: floor, x, z, how high */
    PADS: [[1, -1176, -264, 7], [1, -1090, -264, 7], [2, -989, -548.6, 6], [2, -662, -610, 6], [2, -538, -610, 6]],
    /* the stairs: where they begin and end, how deep and how high a step is */
    STAIRS: { x0: -432.9, x1: -189.9, z: -382.4, n: 9 }, POND: { x: 60, z: 402, rx: 122, rz: 53 }, SAND: [-280, -150, 300, 396],
    /* paper umbrellas for rainy days. x, z: where each stands on the ground; the ground below it is in shade round x, z + dz as far as r; rim: the round of the paper in the picture, its middle, half its width and half its height, from the place where it stands */
    WAGASA: [{ x: 6, z: 192, dz: 4, r: 46, rim: [0, -47, 49, 47] }, { x: -76, z: 124, dz: 22, r: 40, rim: [0, -42, 41, 42] }],
    /* flat stones, a little above the ground: x, z and how wide */
    STEPS: [[50, 150, 15], [82, 176, 16], [118, 200, 15], [150, 226, 17], [184, 248, 15], [218, 276, 17]],
    /* blocks to step up on: x0, x1, z0, z1; all are twenty high */
    BLOCKS: [[-40, 32, 95, 128], [-1426.6, -1384.6, -189.9, -117.9], [352, 396, 316, 384], [-1172, -1100, 95, 128]],
    /* the lamps, in the order of the pictures lamps-0 to lamps-4 (red, green, blue of each); the last two are the television and the aquarium */
    LAMPS: { hall: [-440, 226, -127], kitchen: [-744, 226, -454.4], stove: [-264, 66, -166], andon: [74, 66, -146], room1: [-1092.4, 286, -879.4], room2: [-399.9, 380, -650.7], room3: [-192.8, 326, -878.4], landing: [-60, 440, -370], work: [640, 214, 150], wash: [650, 216, 440], stone: [120, 36, 150], street: [1102, 256, 640], living: [-1035, 187, -506], tv: [-948, 129, -340], aqua: [-834, 110, -150] },
    /* the picture of the television, its lower corner on the left and its two sides; and the water of the aquarium: x0, x1, y0, y1, z0, z1 */
    SCREEN: { x: -940.6, y0: 94, y1: 164, z0: -400, z1: -280 }, TANK: [-882, -786, 88, 118, -168, -132],
  };

  /* the goldfish, the fish and birds on television and the train in art/things.webp: left, top, width and height, and how much wider than high; written by a program */
  CT.yardSet.THINGS = {"gold0": [0.00391, 0.00521, 0.32227, 0.28255, 1.5207], "gold1": [0.33203, 0.00521, 0.32227, 0.26562, 1.6176], "gold2": [0.66016, 0.00521, 0.32227, 0.19661, 2.1854], "reef0": [0.00391, 0.29557, 0.32227, 0.25911, 1.6583], "reef1": [0.33203, 0.29557, 0.32227, 0.23177, 1.8539], "reef2": [0.66016, 0.29557, 0.32227, 0.30208, 1.4224], "bird0": [0.00391, 0.60547, 0.24414, 0.23958, 1.3587], "bird1": [0.25391, 0.60547, 0.24414, 0.20443, 1.5924], "train": [0.50391, 0.60547, 0.45898, 0.21745, 2.8144]};
  /* who sleeps where: the place on the picture, the cut from art/beds.webp, and where the blanket rises with the breath; written by a program */
  CT.yardSet.SLEEPERS = {"grandpa": {"at": [-1551.45311, -249.38811, 166.50622, 104.76796], "cut": [0.28662, 0.41007, 0.3042, 0.32343], "heart": [0.42744, 0.54507, 0.08404, 0.07409]}, "grandma": {"at": [-1482.23143, -272.90744, 155.54834, 102.0953], "cut": [0.59473, 0.41007, 0.28418, 0.31518], "heart": [0.73471, 0.53365, 0.08404, 0.07409]}, "nana": {"at": [-1149.75142, -413.75573, 144.05594, 128.02003], "cut": [0.28516, 0.0033, 0.26318, 0.39521], "heart": [0.37467, 0.18882, 0.08404, 0.07409]}, "pop": {"at": [-1114.20515, -425.5154, 177.19682, 118.39848], "cut": [0.55225, 0.0033, 0.32373, 0.36551], "heart": [0.70245, 0.1411, 0.08404, 0.07409]}, "mum": {"at": [-773.42842, -564.76831, 153.67749, 117.32942], "cut": [0.00195, 0.41007, 0.28076, 0.36221], "heart": [0.0627, 0.58016, 0.08404, 0.07409]}, "dad": {"at": [-728.52787, -585.615, 93.54282, 70.55801], "cut": [0.00195, 0.77888, 0.1709, 0.21782], "heart": [0.08413, 0.94413, 0.08404, 0.07409]}, "girl": {"at": [-526.20513, -691.71864, 152.87569, 129.62362], "cut": [0.00195, 0.0033, 0.2793, 0.40017], "heart": [0.14931, 0.20504, 0.08404, 0.07409], "slow": 1.25}};
  /* size: how large it is; voice: how high it mews */
  CT.yardCats = {
    meibao: { name: '妹宝', size: 1.0, voice: 1.22 }, orange: { name: '橘子', size: 1.16, voice: .86 }, calico: { name: '花花', size: 1.08, voice: 1.06 }, black: { name: '煤球', size: 1.1, voice: .98 },
    white: { name: '年糕', size: 1.12, voice: .92 }, point: { name: '可可', size: 1.08, voice: 1.14 }, tuxedo: { name: '饭团', size: 1.12, voice: .9 },
  };
}
