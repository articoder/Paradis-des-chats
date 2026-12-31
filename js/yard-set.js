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
    BOX: [-2375.69959, -1214.76036, 4387.42541, 2193.71271], LEVEL, FLOOR: LEVEL[1],
    KOT: { x: -44, z: -92, r: 59, t: 41, y: LEVEL[1] + 35 }, POT: { x: 126.2, z: 49.3, r: 24, h: 13 }, LANTERN: { x: 119.8, z: 162.6 }, CARTON: { x0: -102.2, x1: -56.2, z0: 140.6, z1: 176.6, h: 25 },
    /* the seven places at the big table, and the table itself */
    TABLE: { x0: -649.7, x1: -399.7, z0: -179.7, z1: -73.7, h: 76 }, SEATS: [[-609.7, -211.7], [-524.7, -211.7], [-439.7, -211.7], [-569.7, -41.7], [-479.7, -41.7], [-685.7, -126.7], [-365.7, -126.7]],
    /* cushions on the floor, for those who sit before the television, at the low table upstairs or at the board for go: floor, x, z, how high */
    PADS: [[1, -1497.1, -448.1, 7], [1, -1411.1, -448.1, 7], [2, -1333.4, -771.6, 6], [2, -869.3, -828, 6], [2, -745.3, -828, 6]],
    /* the stairs: where they begin and end, how deep and how high a step is */
    STAIRS: { x0: -462, x1: -219, z: -567.3, n: 9 }, SAND: [-860, -730, 776.7, 872.7],
    /* the pond: a round that it lies in, and its shore; and the raked gravel, on which only cats set foot */
    POND: { x: 9.7, z: 574.3, rx: 212, rz: 160, shore: [[-172.3, 517.3], [-158.3, 473.3], [-124.3, 449.3], [-78.3, 437.3], [-24.3, 443.3], [21.7, 465.3], [67.7, 477.3], [117.7, 467.3], [165.7, 483.3], [191.7, 523.3], [185.7, 575.3], [151.7, 613.3], [103.7, 629.3], [63.7, 651.3], [21.7, 689.3], [-38.3, 711.3], [-98.3, 701.3], [-142.3, 665.3], [-158.3, 617.3], [-180.3, 569.3]] }, GRAVEL: [[-613.6, 425.8], [-567.6, 363.8], [-477.6, 337.8], [-385.6, 349.8], [-327.6, 393.8], [-311.6, 471.8], [-327.6, 549.8], [-375.6, 619.8], [-461.6, 659.8], [-555.6, 649.8], [-621.6, 591.8], [-637.6, 501.8]],
    /* what people sit on: x0, x1, z0, z1, and how high it is */
    SEATS: [[-1593.1, -1373.1, -710.2, -624.2, 81], [-1684, -1590, -624, -318, 81], [-1339.1, -1271.1, -708.2, -634.2, 79], [592, 644, 112, 162, 85], [936, 972, 282.4, 336.4, 82], [758, 795, 388, 426, 79, 1], [-579.6, -541.6, -1132.1, -1096.1, 308], [-1324.3, -1194.3, 594, 620, 43], [-1324.3, -1194.3, 724, 750, 43], [-127.2, 14.8, -685.5, -633.5, 295], [-1668.1, -1618.1, -835.8, -786.8, 301, 1], [-1566.1, -1516.1, -835.8, -786.8, 301, 1], [-607.3, -559.3, -813.3, -769.3, 295], [-316, -272, 660.2, 764.2, 35]],
    /* paper umbrellas for rainy days. x, z: where each stands on the ground; the ground below it is in shade round x, z + dz as far as r; rim: the round of the paper in the picture, its middle, half its width and half its height, from the place where it stands */
    WAGASA: [{ x: 5.8, z: 204.6, dz: 4, r: 46, rim: [0, -47, 49, 47] }, { x: -76.2, z: 136.6, dz: 22, r: 40, rim: [0, -42, 41, 42] }],
    /* flat stones, a little above the ground: x, z and how wide */
    STEPS: [[49.8, 162.6, 15], [81.8, 188.6, 16], [117.8, 212.6, 15], [149.8, 238.6, 17], [183.8, 260.6, 15], [217.8, 288.6, 17]],
    /* blocks to step up on: x0, x1, z0, z1; all are twenty high */
    BLOCKS: [[-40, 32, 107.6, 140.6], [-1840.7, -1798.7, -210.5, -138.5], [337.5, 381.5, 356.4, 424.4], [-1427.9, -1355.9, 107.5, 140.5]],
    /* The lamps, in the order of the pictures lamps-0 to lamps-5 (red, green, blue of each). A name stands for all that burn together: the lamps of a common room; the large ones of a bedroom (room1 to room3), and the small one beside its bed (bed1 to bed3); the
       television and the aquarium; and garden for all those outside that burn the whole night, from the stone lanterns to the pair at the gate and the small ones along the veranda. For each: x, y, z; how far it reaches; the glow round it: how far to both sides, up and
       down, and how strong (none where the lamp itself hangs too high to be seen) */
    LAMPS: {
      hall: [[-489.7, 226, -126.7, 178, 96, 84, .3], [-809, 128, -325, 110, 38, 34, .34], [-238, 186, -432, 126, 40, 40, .34]],
      kitchen: [[-932, 190, -566, 102, 36, 34, .32], [-824, 190, -566, 102, 36, 34, .32], [-870, 226, -640, 165, 0, 0, 0]],
      stove: [[-293.8, 66, -165.8, 76, 40, 32, .55]],
      andon: [[74, 66, -146, 72, 62, 54, .32], [-8, 53, -246, 62, 28, 26, .34]],
      room1: [[-1592, 390, -866, 160, 58, 50, .3], [-1172, 363, -1180, 98, 34, 30, .34]],
      room2: [[-539.3, 380, -839.4, 176, 66, 58, .28], [-540, 368, -1166, 66, 24, 18, .24]],
      room3: [[-323.6, 326, -1177.2, 160, 52, 44, .28], [-385, 300, -762, 72, 50, 56, .24]],
      landing: [[79, 412, -482, 122, 42, 42, .34], [-71.9, 440, -464, 168, 0, 0, 0]],
      work: [[770, 214, 250, 190, 70, 56, .16], [561, 156, 57, 78, 24, 18, .24], [960, 79, 90, 58, 22, 20, .32]],
      wash: [[1036, 163, 514, 122, 42, 40, .32], [740, 216, 665, 182, 0, 0, 0]],
      bed1: [[-1485.1, 286, -1179.3, 106, 44, 38, .32]],
      street: [[1252, 256, 987.4, 215, 86, 78, .42]],
      living: [[-1356.1, 187, -690.1, 144, 62, 54, .3], [-1612, 98, -288, 136, 42, 66, .32], [-1298, 93, -224, 76, 28, 24, .36]],
      tv: [[-1250, 152, -493.3, 150, 64, 54, .2]],
      aqua: [[-1073.8, 110, -211.4, 58, 50, 34, .26]],
      garden: [[-474, 80, 274, 118, 58, 50, .4], [-1208, 44, 850, 100, 58, 50, .4], [-279, 109, 800, 114, 58, 50, .4], [119.8, 36, 162.6, 62, 46, 38, .4], [-225.6, 30, 428.5, 58, 40, 32, .36], [250, 112, 983, 84, 44, 40, .38], [401, 112, 983, 84, 44, 40, .38], [-492, 52, 97, 58, 26, 22, .32], [-1520, 52, 97, 58, 26, 22, .32], [-1000, 52, 97, 58, 26, 22, .32], [330, 52, 97, 58, 26, 22, .32], [408, 52, 560, 58, 26, 22, .32], [-1784, 52, -330, 58, 26, 22, .32]],
      bed2: [[-878, 280, -1126, 106, 42, 38, .36]],
      bed3: [[-36, 306, -1172, 102, 38, 36, .36]]
    },
    /* the small heater of the cold months: its light is kept together with that of the stove; what lies farther to the right than `from` on the picture has it from the heater */
    HEATER: { at: [30, 66, -222], from: -179 },
    /* the picture of the television, its lower corner on the left and its two sides; and the water of the aquarium: x0, x1, y0, y1, z0, z1 */
    SCREEN: { x: -1240.4, y0: 91.4, y1: 213.1, z0: -602.6, z1: -384 }, TANK: [-1121.8, -1025.8, 88, 118, -229.4, -193.4],
  };

  /* the goldfish, the fish and birds on television and the train in art/things.webp: left, top, width and height, and how much wider than high; written by a program */
  CT.yardSet.THINGS = {"gold0": [0.00391, 0.00521, 0.32227, 0.28255, 1.5207], "gold1": [0.33203, 0.00521, 0.32227, 0.26562, 1.6176], "gold2": [0.66016, 0.00521, 0.32227, 0.19661, 2.1854], "reef0": [0.00391, 0.29557, 0.32227, 0.25911, 1.6583], "reef1": [0.33203, 0.29557, 0.32227, 0.23177, 1.8539], "reef2": [0.66016, 0.29557, 0.32227, 0.30208, 1.4224], "bird0": [0.00391, 0.60547, 0.24414, 0.23958, 1.3587], "bird1": [0.25391, 0.60547, 0.24414, 0.20443, 1.5924], "train": [0.50391, 0.60547, 0.45898, 0.21745, 2.8144]};
  /* who sleeps where: the place on the picture, the cut from art/beds.webp, and where the blanket rises with the breath; written by a program */
  CT.yardSet.SLEEPERS = {"grandpa": {"at": [-2045.33311, -255.81811, 166.50622, 104.76796], "cut": [0.28662, 0.41007, 0.3042, 0.32343], "heart": [0.42744, 0.54507, 0.08404, 0.07409]}, "grandma": {"at": [-1976.11143, -279.33744, 155.54834, 102.0953], "cut": [0.59473, 0.41007, 0.28418, 0.31518], "heart": [0.73471, 0.53365, 0.08404, 0.07409]}, "nana": {"at": [-1536.22142, -461.86573, 144.05594, 128.02003], "cut": [0.28516, 0.0033, 0.26318, 0.39521], "heart": [0.37467, 0.18882, 0.08404, 0.07409]}, "pop": {"at": [-1500.67515, -473.62540, 177.19682, 118.39848], "cut": [0.55225, 0.0033, 0.32373, 0.36551], "heart": [0.70245, 0.1411, 0.08404, 0.07409]}, "mum": {"at": [-1054.85842, -654.50831, 153.67749, 117.32942], "cut": [0.00195, 0.41007, 0.28076, 0.36221], "heart": [0.0627, 0.58016, 0.08404, 0.07409]}, "dad": {"at": [-1009.94787, -675.35500, 93.54282, 70.55801], "cut": [0.00195, 0.77888, 0.1709, 0.21782], "heart": [0.08413, 0.94413, 0.08404, 0.07409]}, "girl": {"at": [-701.83513, -824.01864, 152.87569, 129.62362], "cut": [0.00195, 0.0033, 0.2793, 0.40017], "heart": [0.14931, 0.20504, 0.08404, 0.07409], "slow": 1.25}};
  /* size: how large it is; voice: how high it mews */
  /* how far inside the shore of the pond a place lies, in centimetres; below zero it is on land */
  { const L = CT.yardSet.POND.shore; CT.yardSet.deep = (x, z) => { let d = 1e9, on = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [a, b] = L[i], [c, e] = L[j], u = c - a, w = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * w) / (u * u + w * w))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - w * t)); if ((b > z) !== (e > z) && x < a + (z - b) / w * u) on = !on; } return on ? d : -d; }; }

  CT.yardCats = {
    meibao: { name: '妹宝', size: 1.0, voice: 1.22 }, orange: { name: '橘子', size: 1.16, voice: .86 }, calico: { name: '花花', size: 1.08, voice: 1.06 }, black: { name: '煤球', size: 1.1, voice: .98 },
    white: { name: '年糕', size: 1.12, voice: .92 }, point: { name: '可可', size: 1.08, voice: 1.14 }, tuxedo: { name: '饭团', size: 1.12, voice: .9 },
  };
}
