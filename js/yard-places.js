/* Where a cat likes to be: beds, places to sit and look from, bowls, and the box. For each: lv, the floor it belongs to; x, z;
   y, how high it is when that is not the floor itself; jump: one gets there with a leap, from a place beside it (`from`, or any
   that is free) and by way of `climb`; deg: which way one looks, 90 is towards the viewer; soft: it is kneaded first; nest: one
   lies in it, not on it; rest: how one lies there; love: who likes it best; warm: as long as the stove burns; summer, winter: only then. */
{
  const S = CT.yardSet, M = CT.yardMap, F = S.LEVEL[1], U = S.LEVEL[2], { rand } = CT, T = S.STAIRS, step = i => [T.x0 + (i + .5) * (T.x1 - T.x0) / T.n, T.z, F + (i + 1) * (U - F) / T.n];

  const beds = [
    /* the old room and the veranda in front of it */
    { id: 'cushion', lv: 1, x: 58, z: -50, y: F + 5.5, soft: true, round: true, rest: ['curl', 'curl', 'loaf', 'side'], love: { meibao: 5, white: 1.4 } },
    { id: 'pot', lv: 1, x: S.POT.x, z: S.POT.z, y: F + 1.6, jump: true, high: 9, round: true, nest: true, from: [[92, 66], [158, 64]], rest: ['curl'], love: { orange: 6, white: 1.5 } },
    { id: 'mat', lv: 1, x: -98, z: -14, rest: ['curl'], curl: [170, 200] }, { id: 'lamp', lv: 1, x: 66, z: -112, rest: ['loaf', 'curl'] },
    { id: 'sun', lv: 1, x: 40, z: 28, rest: ['side', 'back', 'loaf', 'curl'], love: { white: 2.5 } }, { id: 'step', lv: 1, x: -62, z: 58, rest: ['loaf', 'side', 'curl'] }, { id: 'corner', lv: 1, x: 170, z: 40, rest: ['loaf', 'curl'] },
    { id: 'west', lv: 1, x: -560, z: 46, rest: ['side', 'loaf', 'back'] }, { id: 'far', lv: 1, x: -800, z: 44, rest: ['side', 'curl'] }, { id: 'end', lv: 1, x: -1010, z: 44, rest: ['side', 'loaf', 'back'] }, { id: 'deck', lv: 1, x: -1334.6, z: -209.9, rest: ['loaf', 'side'] }, { id: 'bridge', lv: 1, x: 434, z: 250, rest: ['side', 'loaf', 'curl'] },
    /* the hall */
    { id: 'basket', lv: 1, x: -356, z: -52, y: F + 8, jump: true, high: 4, soft: true, round: true, rest: ['curl', 'curl', 'loaf'], love: { calico: 4, tuxedo: 1.6 } },
    { id: 'stove', lv: 1, x: -272, z: -136, warm: true, rest: ['curl', 'loaf'], love: { black: 1.6, white: 1.6, orange: 1.3 } },
    { id: 'tree', lv: 1, x: -1243.6, z: -69.9, y: F + 147, jump: true, high: 7, round: true, nest: true, climb: [[-1250.6, -59.9, F + 51], [-1248.6, -60.9, F + 97]], rest: ['curl', 'loaf'], love: { point: 5, tuxedo: 1.6 } },
    { id: 'rug', lv: 1, x: -620, z: -34, rest: ['side', 'loaf', 'back'] },
    /* the living room: the long sofa, the armchair, before the television, and the sunny rug */
    { id: 'couch', lv: 1, x: -1223, z: -472, y: F + 41, jump: true, soft: true, rest: ['curl', 'loaf', 'side'], side: [172, 184], love: { meibao: 2, point: 1.6 } }, { id: 'couch2', lv: 1, x: -1101, z: -470, y: F + 41, jump: true, soft: true, rest: ['side', 'curl', 'loaf'], side: [172, 184], love: { orange: 1.8 } },
    { id: 'arm', lv: 1, x: -983, z: -474, y: F + 40, jump: true, soft: true, round: true, rest: ['curl', 'curl', 'loaf'], love: { tuxedo: 2.4, black: 1.6 } }, { id: 'screen', lv: 1, x: -1026, z: -330, rest: ['loaf', 'side'], loaf: [-36, -24, -46] }, { id: 'carpet', lv: 1, x: -1226, z: -316, rest: ['side', 'back', 'loaf'] },
    /* the wing */
    { id: 'round', lv: 1, x: 512, z: 168, rest: ['curl', 'side', 'loaf'] }, { id: 'piano', lv: 1, x: 754, z: 156, y: F + 42, jump: true, rest: ['loaf', 'curl'], love: { white: 1.8 } }, { id: 'hamper', lv: 1, x: 506, z: 446, y: F + 31, jump: true, high: 10, round: true, nest: true, soft: true, rest: ['curl'], love: { calico: 1.6, orange: 1.5 } },
    { id: 'washer', lv: 1, x: 516, z: 344, y: F + 88, jump: true, high: 8, rest: ['loaf', 'curl'], love: { black: 2.4 } },
    /* upstairs */
    { id: 'sofa', lv: 2, x: -77.9, z: -462.4, y: U + 30, jump: true, soft: true, rest: ['side', 'curl', 'loaf'], side: [172, 184], love: { meibao: 2.4, white: 2 } }, { id: 'sofa2', lv: 2, x: -19.9, z: -459.4, y: U + 30, jump: true, rest: ['curl', 'loaf'] },
    { id: 'loft', lv: 2, x: 59.1, z: -471.4, y: U + 122, jump: true, high: 7, round: true, climb: [[52.1, -461.4, U + 53]], rest: ['curl', 'loaf'], love: { black: 4, tuxedo: 2 } },
    { id: 'quilt1', lv: 2, x: -1226.4, z: -748.4, y: U + 17, soft: true, jump: true, high: 4, bed: 'grandpa', rest: ['curl', 'side', 'loaf'], love: { orange: 1.6 } }, { id: 'quilt2', lv: 2, x: -1149.4, z: -754.4, y: U + 17, soft: true, jump: true, high: 4, bed: 'grandma', rest: ['curl', 'loaf'], love: { white: 1.7 } },
    { id: 'quilt3', lv: 2, x: -760.5, z: -745.6, y: U + 17, soft: true, jump: true, high: 4, bed: 'nana', rest: ['curl', 'side'], love: { calico: 1.8 } }, { id: 'quilt4', lv: 2, x: -687.5, z: -754.6, y: U + 17, soft: true, jump: true, high: 4, bed: 'pop', rest: ['curl', 'loaf'] },
    { id: 'big', lv: 2, x: -280.8, z: -758.4, y: U + 28, soft: true, jump: true, high: 6, bed: 'dad', rest: ['side', 'curl', 'back'], love: { meibao: 2 } }, { id: 'small', lv: 2, x: 44.1, z: -786.5, y: U + 24, soft: true, jump: true, high: 5, bed: 'girl', rest: ['curl', 'curl', 'side'], love: { meibao: 4 } },
    { id: 'tea', lv: 2, x: -989, z: -548.6, y: U + 6, soft: true, round: true, rest: ['curl', 'loaf'], love: { point: 1.8 } }, { id: 'chair', lv: 2, x: -443.9, z: -594.7, y: U + 30, jump: true, round: true, rest: ['curl', 'loaf'], love: { tuxedo: 1.8 } },
    { id: 'cane', lv: 2, x: -1146, z: -620, y: U + 37, jump: true, round: true, soft: true, rest: ['curl', 'loaf'], love: { white: 1.6 } }, { id: 'mats', lv: 2, x: -1010, z: -760, rest: ['side', 'back', 'curl'] },
    { id: 'den', lv: 2, x: -260, z: -566, nest: true, rest: ['curl', 'loaf'], loaf: [80, 95], love: { meibao: 2, calico: 1.6 } }, { id: 'yellow', lv: 2, x: -128, z: -640, rest: ['curl', 'side'] }, { id: 'round2', lv: 2, x: -12, z: -326, rest: ['curl', 'loaf', 'side'] },
    /* outside */
    { id: 'garden', lv: 0, x: -1226, z: 398, y: 43, jump: true, rest: ['loaf', 'side'], side: [172, 184], love: { orange: 1.5 } }, { id: 'barrow', lv: 0, x: -998, z: 144, y: 42, jump: true, rest: ['loaf', 'curl'], love: { orange: 1.6 } }, { id: 'shade', lv: 0, x: -688, z: 378, summer: true, rest: ['side', 'back', 'loaf'] }, { id: 'block', lv: 0, x: 374, z: 350, y: 20, jump: true, high: 5, from: [[322, 350]], rest: ['loaf'] },
  ];
  const RAIL = -458.4, seats = [
    [1, -26, 70, 95], [1, 26, 72, 70], [1, 92, 70, 110], [1, -108, 68, 60], [1, 34, -24, 80], [1, -134, -26, 62], [1, 34, -186, 80],
    [1, -330, 66, 90], [1, -470, 70, 60], [1, -690, 66, 100], [1, -880, 66, 75], [1, -1340, -60, 60], [1, -1340, -330, 40], [1, -1290, 60, 75], [1, -1090, 66, 95], [1, -1008, -262, 20], [1, 300, 66, 110], [1, 430, 130, 130], [1, 428, 440, 120], [1, -700, 10, 75], [1, -590, -250, 80], [1, -960, -100, 60], [1, 600, 430, 90],
    [0, -14, 208, 90], [0, 122, 244, 130], [0, -108, 200, 40], [0, 34, 228, 100], [0, 150, 262, 150], [0, 40, 332, 75], [0, -40, 470, 20], [0, 150, 480, 150], [0, 300, 250, 120], [0, -400, 440, 60], [0, -540, 420, 40], [0, -320, 210, 100], [0, -1450, -20, 50], [0, -1450, -260, 40], [0, -1080, 260, 80], [0, 340, 160, 120],
    [2, -1118, RAIL, 85], [2, -920, RAIL, 95], [2, -724, RAIL, 85], [2, -594, RAIL, 100], [2, -398, RAIL, 75], [2, -268, RAIL, 95], [2, -128, -276, 80], [2, 3, -276, 100], [2, -520, -740, 70], [2, -90, -740, 80], [2, -1080, -700, 60],
  ].map(([lv, x, z, sit]) => ({ lv, x, z, sit, /* behind the railing, between two of its posts */ rail: lv === 2 && (z === RAIL || z === -276) }));
  seats.push({ lv: 0, x: 19, z: 111, y: 20, jump: true, high: 5, from: [[24, 160], [-20, 160]], sit: 85 }, { lv: 0, x: -1405.5, z: -154, y: 20, jump: true, high: 5, from: [[-1456.5, -154]], sit: 60 }, { lv: 0, x: -1150, z: 111, y: 20, jump: true, high: 5, from: [[-1136, 160], [-1160, 160]], sit: 85 }, { lv: 1, x: -1250.6, z: -60, y: F + 51, jump: true, sit: 70 }, { lv: 1, x: -1160, z: -474, y: F + 41, jump: true, sit: 75 }, { lv: 2, x: -1248, z: -620, y: U + 37, jump: true, sit: 70 },
    /* on the stairs, and on the stool in front of the desk */ ...[[3, [1]], [5, [1, 3]]].map(([i, l]) => { const [x, z, y] = step(i); return { lv: 1, x, z, y, jump: true, high: 4, from: [[-458, T.z]], climb: l.map(step), sit: 75, stairs: true }; }), { lv: 1, x: 600, z: 112, y: F + 43, jump: true, sit: 100 }, { lv: 2, x: -398, z: -533, sit: 110, wool: true });
  /* on either side of the aquarium */ seats.push({ lv: 1, x: -770, z: -107, sit: 178, fish: -794 }, { lv: 1, x: -924, z: -128, sit: -8, fish: -872 });
  S.WAGASA.slice(0, 1).forEach(W => seats.push({ lv: 0, x: W.x - 6, z: W.z + 9, sit: 92, rain: true }));

  /* a place beside something, from where one can leap up, or where one lands: the best of those round about by what `score` says */
  const landings = p => p.from ? p.from : (p.from = Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).flatMap(a => [34, 46, 60, 76].map(r => [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r])).filter(([x, z]) => M.free(x, z, p.lv) > 10 && M.seen(x, z, p.lv) > .3).filter((q, i, l) => l.findIndex(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 12) === i));

  CT.yardPlaces = {
    beds: () => beds.map(p => ({ ...p })), seats: () => seats.map(p => ({ ...p })), landings, step,
    /* half under the quilt of the low table, with the head outside */
    tuck: () => ({ lv: 1, x: -23, z: -38, deg: 66, tuck: true }), box: () => ({ lv: 0, x: -79, z: 147, y: 1.5, jump: true, box: true, high: 12, from: [[-74, 200], [-29, 156]] }),
    /* Bowls that stand together make a table: food for one at a time, and water for another. dish: their number in yard-food.js. */
    tables: () => [[{ dish: 0, deg: 0 }, { dish: 1, deg: 180 }, { dish: 2, deg: 180, water: true }], [{ dish: 3, deg: 0 }, { dish: 4, deg: 180, water: true }], [{ dish: 5, deg: 0 }, { dish: 6, deg: 180, water: true }]],
    /* somewhere to go to for no reason: by lot, but rather where `like` says */
    stroll: (like, lv = [0, 1, 2], n = 40) => M.lot(n, (x, z, l) => { const f = M.free(x, z, l); return f < 15 || M.seen(x, z, l) < .7 || !M.kind(x, z, l) ? null : like(x, z, l) + rand(); }, undefined, lv),
  };
}
