/* Where a cat likes to be: beds, places to sit and look from, bowls, and the box. For each: lv, the floor it belongs to; x, z;
   y, how high it is when that is not the floor itself; jump: one gets there with a leap, from a place beside it (`from`, or any
   that is free) and by way of `climb`; deg: which way one looks, 90 is towards the viewer; soft: it is kneaded first; nest: one
   lies in it, not on it; rest: how one lies there; love: who likes it best; warm: as long as the stove burns; summer, winter: only then. */
{
  const S = CT.yardSet, M = CT.yardMap, F = S.LEVEL[1], U = S.LEVEL[2], { rand } = CT, T = S.STAIRS, step = i => [T.x0 + (i + .5) * (T.x1 - T.x0) / T.n, T.z, F + (i + 1) * (U - F) / T.n];

  const beds = [
    /* the old room and the veranda in front of it */
    { id: 'cushion', lv: 1, x: 58, z: -50, y: F + 5.5, soft: true, round: true, rest: ['curl', 'curl', 'loaf', 'side'], love: { meibao: 5, white: 1.4 } },
    { id: 'pot', lv: 1, x: S.POT.x, z: S.POT.z, y: F + 1.6, jump: true, high: 9, rim: [F + 16, 24], round: true, nest: true, from: [[92.2, 75.3], [158.2, 73.3]], rest: ['curl'], love: { orange: 6, white: 1.5 } },
    /* before the small heater */
    { id: 'heat', lv: 1, x: 46, z: -192, winter: true, soft: true, rest: ['curl', 'loaf', 'side'], love: { meibao: 2.4, white: 2, calico: 1.5 } }, { id: 'heat2', lv: 1, x: -12, z: -196, winter: true, rest: ['loaf', 'curl', 'side'], love: { orange: 1.8, point: 1.8 } },
    { id: 'mat', lv: 1, x: -98, z: -14, rest: ['curl'], curl: [170, 200] }, { id: 'lamp', lv: 1, x: 66, z: -112, rest: ['loaf', 'curl'] },
    { id: 'sun', lv: 1, x: 40, z: 34, rest: ['side', 'back', 'loaf', 'curl'], love: { white: 2.5 } }, { id: 'step', lv: 1, x: -61.8, z: 67.3, rest: ['loaf', 'side', 'curl'] }, { id: 'corner', lv: 1, x: 170.2, z: 49.3, rest: ['loaf', 'curl'] },
    { id: 'west', lv: 1, x: -618.1, z: 52.6, rest: ['side', 'loaf', 'back'] }, { id: 'far', lv: 1, x: -960, z: 50.3, rest: ['side', 'curl'] }, { id: 'end', lv: 1, x: -1500, z: 50.3, rest: ['side', 'loaf', 'back'] }, { id: 'deck', lv: 1, x: -1742, z: -300, rest: ['loaf', 'side'] }, { id: 'bridge', lv: 1, x: 434, z: 403, rest: ['side', 'loaf', 'curl'] },
    /* the hall */
    { id: 'basket', lv: 1, x: -385.8, z: -51.8, y: F + 8, jump: true, high: 4, soft: true, round: true, rest: ['curl', 'curl', 'loaf'], love: { calico: 4, tuxedo: 1.6 } },
    { id: 'stove', lv: 1, x: -301.8, z: -135.8, warm: true, rest: ['curl', 'loaf'], love: { black: 1.6, white: 1.6, orange: 1.3 } },
    { id: 'tree', lv: 1, x: -1636.9, z: -70, y: F + 147, jump: true, high: 7, round: true, nest: true, climb: [[-1643.9, -60, F + 51], [-1641.9, -61, F + 97]], rest: ['curl', 'loaf'], love: { point: 5, tuxedo: 1.6 } },
    { id: 'rug', lv: 1, x: -669.7, z: -33.7, rest: ['side', 'loaf', 'back'] },
    /* the living room: the long sofa, the armchair, before the television, and the sunny rug */
    { id: 'couch', lv: 1, x: -1544.1, z: -656.1, y: F + 41, jump: true, soft: true, rest: ['curl', 'loaf', 'side'], side: [172, 184], love: { meibao: 2, point: 1.6 } }, { id: 'couch2', lv: 1, x: -1422.1, z: -654.1, y: F + 41, jump: true, soft: true, rest: ['side', 'curl', 'loaf'], side: [172, 184], love: { orange: 1.8 } }, /* and the second one, before the television */ { id: 'long', lv: 1, x: -1622, z: -538, y: F + 41, jump: true, soft: true, rest: ['curl', 'side', 'loaf'], love: { meibao: 1.8, calico: 1.5 } }, { id: 'long2', lv: 1, x: -1622, z: -404, y: F + 41, jump: true, soft: true, rest: ['loaf', 'curl', 'side'], love: { point: 1.8, white: 1.4 } },
    { id: 'arm', lv: 1, x: -1304.1, z: -658.1, y: F + 40, jump: true, soft: true, round: true, rest: ['curl', 'curl', 'loaf'], love: { tuxedo: 2.4, black: 1.6 } }, { id: 'screen', lv: 1, x: -1347.1, z: -514.1, rest: ['loaf', 'side'], loaf: [-36, -24, -46] }, { id: 'carpet', lv: 1, x: -1547.1, z: -500.1, rest: ['side', 'back', 'loaf'] },
    /* the wing */
    { id: 'round', lv: 1, x: 512.2, z: 302.8, rest: ['curl', 'side', 'loaf'] }, { id: 'piano', lv: 1, x: 954, z: 310.4, y: F + 42, jump: true, rest: ['loaf', 'curl'], love: { white: 1.8 } }, { id: 'hamper', lv: 1, x: 506.4, z: 666.4, y: F + 31, jump: true, high: 10, round: true, nest: true, soft: true, rest: ['curl'], love: { calico: 1.6, orange: 1.5 } },
    { id: 'washer', lv: 1, x: 516.2, z: 538.8, y: F + 88, jump: true, high: 8, rest: ['loaf', 'curl'], love: { black: 2.4 } },
    /* upstairs */
    { id: 'sofa', lv: 2, x: -77.2, z: -653, y: U + 30, jump: true, soft: true, rest: ['side', 'curl', 'loaf'], side: [172, 184], love: { meibao: 2.4, white: 2 } }, { id: 'sofa2', lv: 2, x: -19.2, z: -652, y: U + 30, jump: true, rest: ['curl', 'loaf'] },
    { id: 'loft', lv: 2, x: 59.8, z: -656.5, y: U + 122, jump: true, high: 7, round: true, climb: [[52.8, -646.5, U + 53]], rest: ['curl', 'loaf'], love: { black: 4, tuxedo: 2 } },
    { id: 'quilt1', lv: 2, x: -1619.1, z: -1048.3, y: U + 17, soft: true, jump: true, high: 4, bed: 'grandpa', rest: ['curl', 'side', 'loaf'], love: { orange: 1.6 } }, { id: 'quilt2', lv: 2, x: -1542.1, z: -1054.3, y: U + 17, soft: true, jump: true, high: 4, bed: 'grandma', rest: ['curl', 'loaf'], love: { white: 1.7 } },
    { id: 'quilt3', lv: 2, x: -1021.3, z: -1044.2, y: U + 17, soft: true, jump: true, high: 4, bed: 'nana', rest: ['curl', 'side'], love: { calico: 1.8 } }, { id: 'quilt4', lv: 2, x: -948.3, z: -1053.2, y: U + 17, soft: true, jump: true, high: 4, bed: 'pop', rest: ['curl', 'loaf'] },
    { id: 'big', lv: 2, x: -411.6, z: -1057.2, y: U + 28, soft: true, jump: true, high: 6, bed: 'dad', rest: ['side', 'curl', 'back'], love: { meibao: 2 } }, { id: 'small', lv: 2, x: 44.9, z: -1086.3, y: U + 24, soft: true, jump: true, high: 5, bed: 'girl', rest: ['curl', 'curl', 'side'], love: { meibao: 4 } },
    { id: 'tea', lv: 2, x: -1333.4, z: -771.6, y: U + 6, soft: true, round: true, rest: ['curl', 'loaf'], love: { point: 1.8 } }, { id: 'chair', lv: 2, x: -583.3, z: -783.4, y: U + 30, jump: true, round: true, rest: ['curl', 'loaf'], love: { tuxedo: 1.8 } },
    { id: 'cane', lv: 2, x: -1541.1, z: -808.8, y: U + 37, jump: true, round: true, soft: true, rest: ['curl', 'loaf'], love: { white: 1.6 } }, { id: 'mats', lv: 2, x: -1356, z: -1018, rest: ['side', 'back', 'curl'] },
    { id: 'den', lv: 2, x: -383.4, z: -719, rest: ['curl', 'loaf'], loaf: [80, 95], love: { meibao: 2, calico: 1.6 } }, { id: 'yellow', lv: 2, x: -178.3, z: -831.2, rest: ['curl', 'side'] }, { id: 'round2', lv: 2, x: -23.9, z: -420.1, rest: ['curl', 'loaf', 'side'] },
    /* outside */
    { id: 'garden', lv: 0, x: -1284.2, z: 736, y: 43, jump: true, rest: ['loaf', 'side'], side: [172, 184], love: { orange: 1.5 } }, { id: 'barrow', lv: 0, x: -1256, z: 193, y: 42.3, jump: true, rest: ['loaf', 'curl'], love: { orange: 1.6 } }, { id: 'shade', lv: 0, x: -927.9, z: 502.1, summer: true, rest: ['side', 'back', 'loaf'] }, { id: 'block', lv: 0, x: 359.5, z: 390.4, y: 20, jump: true, high: 5, from: [[307.5, 390.4]], rest: ['loaf'] },
  ];
  const RAIL = -641.7, REAR = -295, seats = [
    [1, -26, 80, 95], [1, 26, 82, 70], [1, 92, 80, 110], [1, -108, 79, 60], [1, 34, -24, 80], [1, -134, -26, 62], [1, 34, -186, 80],
    [1, -345, 76, 90], [1, -520, 80, 60], [1, -755, 76, 100], [1, -965, 76, 75], [1, -1190, 78, 85], [1, -1475, 76, 95], [1, -1690, 70, 75], [1, -1747, -60, 60], [1, -1747, -368, 40], [1, -1370, -300, 20], [1, 300, 76, 110], [1, 430, 150, 130], [1, 428, 700, 120], [1, -765, 14, 75], [1, -640, -330, 80], [1, -1190, -90, 60], [1, 640, 620, 90], [1, -1050, -440, 60], [1, -700, -440, 70],
    [0, -14, 221, 90], [0, 122, 252, 130], [0, -108, 216, 40], [0, 34, 240, 100], [0, 146, 278, 150], [0, -40, 407, 75], [0, -196, 605, 20], [0, 132, 663, 150], [0, 298, 300, 120], [0, -890, 172, 60], [0, -600, 290, 40], [0, -400, 250, 100], [0, -1863, -18, 50], [0, -1863, -281, 40], [0, -1310, 260, 80], [0, 330, 172, 120], [0, 31.7, 481.3, 80], [0, 27.7, 665.3, 150], [0, -1010, 760, 60], [0, -500, 830, 120], [0, -1362, 425, 60], [0, -1375, 900, 40], [0, -1735, 640, 80],
    [2, -1575.3, RAIL, 80], [2, -1443, RAIL, 90], [2, -1244.7, RAIL, 85], [2, -1046.4, RAIL, 95], [2, -848, RAIL, 85], [2, -715.9, RAIL, 100], [2, -451.4, RAIL, 75], [2, -319.2, RAIL, 95], [2, -104, REAR, 80], [2, 48, REAR, 100], [2, -650, -900, 70], [2, -110, -1000, 80], [2, -1440, -930, 60],
  ].map(([lv, x, z, sit]) => ({ lv, x, z, sit, /* behind the railing, between two of its posts */ rail: lv === 2 && (z === RAIL || z === REAR) }));
  seats.push({ lv: 0, x: 18.8, z: 123.6, y: 20, jump: true, high: 5, from: [[23.8, 172.6], [-20.2, 172.6]], sit: 85 }, { lv: 0, x: -1819.6, z: -174.9, y: 20, jump: true, high: 5, from: [[-1870.6, -174.9]], sit: 60 }, { lv: 0, x: -1405.9, z: 123.2, y: 20, jump: true, high: 5, from: [[-1391.9, 172.2], [-1415.9, 172.2]], sit: 85 }, { lv: 1, x: -1643.9, z: -60.1, y: F + 51, jump: true, sit: 70 }, { lv: 1, x: -1481.1, z: -658.1, y: F + 41, jump: true, sit: 75 }, { lv: 2, x: -1643.1, z: -808.8, y: U + 37, jump: true, sit: 70 },
    /* on the stairs, and on the stool in front of the desk */ ...[[3, [1]], [5, [1, 3]]].map(([i, l]) => { const [x, z, y] = step(i); /* at the side, where nobody treads on a tail */ return { lv: 1, x, z: z + 19, y, jump: true, high: 4, from: [[-487.6, T.z]], climb: l.map(step), sit: 75, stairs: true }; }), { lv: 1, x: 618, z: 138, y: F + 45, jump: true, sit: 100 }, { lv: 2, x: -537.4, z: -721.7, sit: 110, wool: true });
  /* on either side of the aquarium */ seats.push({ lv: 1, x: -1009.8, z: -168.4, sit: 178, fish: -943.4 }, { lv: 1, x: -1163.8, z: -189.4, sit: -8, fish: -1021.4 });
  S.WAGASA.slice(0, 1).forEach(W => seats.push({ lv: 0, x: W.x - 6, z: W.z + 9, sit: 92, rain: true }));

  /* a place beside something, from where one can leap up, or where one lands: the best of those round about by what `score` says */
  const landings = p => p.from ? p.from : (p.from = Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).flatMap(a => [34, 46, 60, 76].map(r => [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r])).filter(([x, z]) => M.free(x, z, p.lv) > 10 && M.seen(x, z, p.lv) > .3).filter((q, i, l) => l.findIndex(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < 12) === i)
    /* where there is room to turn round, if there is such a place */.filter((q, i, l) => M.free(...q, p.lv) > 24 || !l.some(o => M.free(...o, p.lv) > 24)));

  CT.yardPlaces = {
    beds: () => beds.map(p => ({ ...p })), seats: () => seats.map(p => ({ ...p })), landings, step,
    /* half under the quilt of the low table, with the head outside */
    tuck: () => ({ lv: 1, x: -23, z: -38, deg: 66, tuck: true }), box: () => ({ lv: 0, x: -79.2, z: 159.6, y: 1.5, jump: true, box: true, high: 12, rim: [28, 21], from: [[-74.2, 212.6], [-29.2, 168.6]] }),
    /* Bowls that stand together make a table: food for one at a time, and water for another. dish: their number in yard-food.js. */
    tables: () => [[{ dish: 0, deg: 0 }, { dish: 1, deg: 180 }, { dish: 2, deg: 180, water: true }], [{ dish: 3, deg: 0 }, { dish: 4, deg: 180, water: true }], [{ dish: 5, deg: 0 }, { dish: 6, deg: 180, water: true }]],
    /* somewhere to go to for no reason: by lot, but rather where `like` says */
    stroll: (like, lv = [0, 1, 2], n = 40) => M.lot(n, (x, z, l) => { const f = M.free(x, z, l); return f < 15 || M.seen(x, z, l) < .7 || !M.kind(x, z, l) ? null : like(x, z, l) + rand(); }, undefined, lv),
  };
}
