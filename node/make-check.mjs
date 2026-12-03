// node/make-check.mjs (2026-12-01; Matthew: "I'd also like to handle 'making the world' at nearest to 100% as possible too"): the
// ground as the world is made, the page's own landJS, stonesJS and wetJS (world/app.js, run here as they are) against
// world/make/Ground.hz's land, stones and wet, on made-up plans (surfaces, layers, water tables, rivers, gems): every tile of every
// array the same afterwards. No browser: Node and Hazel's library.
//   node --stack-size=984 node/make-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const WW = 300, WH = 120, NN = WW * WH;
const PAGE = new Function("WW", "WH", "NN", `const AIR = 0, SOIL = 1, CLAY = 2, SAND = 3, LIME = 6, GRANITE = 7, B_CAVE = 5, B_NONE = 0; let CAVE; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  let mat, gem, stone, wat, surf0, PORES, bg, fix, root, shape, top, seedRand = 1; const B_NONE2 = 0; const SHALE = 5, B_DUG = 1, MASON = 8, TIMBER = 9, B_PLASTER = 2, B_WOOD = 3, B_STAIR = 4, F_DOOR = 6, F_HATCH = 5, F_LADDER = 1, F_STAIR = 3, F_PLAT = 2, F_BRIDGE = 4; const S = { rivers: [], villages: [], greats: [], caves: [], seed: 1, rooms: [], items: [], lodges: [], houses: [], villagers: [] }; let HZ = false; const makeHz = () => HZ, MKH = { fn: null };
  ${grab(/const rand = \(\) => [^\n]*\n/)}${grab(/const blobJS = [^\n]*\n[^\n]*\n[^\n]*\n/)}${fn("underJS")}${grab(/const riverName = [^\n]*\n/)}${fn("slopeBanks")}${fn("riversJS")}${grab(/  const diggable = [^\n]*\n/)}${fn("gemsJS")}${fn("bouldersJS")}${grab(/const topOf = [^\n]*\n/)}${fn("shapeSurfaceJS")}${grab(/const caveBusy = [^\n]*\n/)}${fn("cavernsJS")}${fn("pondsJS")}${fn("villageCarveJS")}${fn("greatFixJS")}${grab(/  const handCarve = [^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  const handAcross = [^\n]*\n/)}${fn("handCarveJS")}${fn("superSpotJS")}${fn("finderJS")}${fn("dryJS")}${fn("gemCountJS")}  const handsHz = () => false, HNH = {}, handsOf = () => null;
${grab(/  const riverAt = [^\n]*\n/)}${grab(/  const riverAtJS = [^\n]*\n/)}${grab(/  const RABBIT_FUR = [^\n]*\n/)}${fn("makeBunnies")}${fn("plantRiver")}${grab(/  const V_CAPS = [^\n]*\n[^\n]*\n[^\n]*\n/)}${("var oddsHz = () => false;\n" + grab(/  const landY = [^\n]*\n/) + grab(/  const landYJS = [^\n]*\n/))}${fn("makeVillagers")}
  ${grab(/const seededR = [^\n]*\n/)}${grab(/  const lilyPadsOf = [^\n]*\n/)}${grab(/  const NEW_JUMP = [^\n]*\n/)}${grab(/  const NEW_HOP = [^\n]*\n/)}${grab(/const planLerp = [^\n]*\n/)}${fn("landJS")}${fn("stonesJS")}${fn("wetJS")}
  return { set: w => { ({ mat, gem, stone, wat, surf0, PORES, bg, fix, root, shape, top, CAVE } = w); S.rivers = w.rivers; }, S, caveBusy: x => caveBusy(x), die: s => { if (s !== undefined) seedRand = s; return seedRand; }, landJS, stonesJS, wetJS, underJS, riversJS, gemsJS, bouldersJS, shapeSurfaceJS, cavernsJS, pondsJS, villageCarveJS, greatFixJS, handCarveJS, superSpotJS, finderJS, dryJS, gemCountJS, makeBunnies, plantRiver, makeVillagers, hz: (on, fn) => { HZ = on; MKH.fn = fn; }, topOf };`)(WW, WH, NN);
const pre = fs.readFileSync(new URL("make/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("make/Ground.hz", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k0, app.indexOf("\n  }\n", k0) + 4).trim())();
const mod2 = fs.readFileSync(new URL("make/Caverns.hz", ROOT), "utf8");
const J1 = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Ground", text: mod }], tail: "(land = Ground.land, stones = Ground.stones, wet = Ground.wet, under = Ground.under, rivers = Ground.rivers)" });
const J2 = Hazel.jitProgram({ preamble: preambleFor(pre, mod2), modules: [{ name: "Caverns", text: mod2 }], tail: "(gems = Caverns.gems, boulders = Caverns.boulders, shapeSurface = Caverns.shapeSurface, caverns = Caverns.caverns, ponds = Caverns.ponds)" });
for (const [nm, X] of [["Ground.hz", J1], ["Caverns.hz", J2]]) if (!(X && X.ok && X.compiled)) { console.log(nm + " did not build:", JSON.stringify({ ok: X && X.ok, compiled: X && X.compiled, reason: X && X.reason, errors: (X && X.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const J3 = Hazel.jitProgram({ preamble: preambleFor(pre, fs.readFileSync(new URL("make/Village.hz", ROOT), "utf8")), modules: [{ name: "Village", text: fs.readFileSync(new URL("make/Village.hz", ROOT), "utf8") }], tail: "(village = Village.village, great = Village.great, hand = Village.hand)" });
if (!(J3 && J3.ok && J3.compiled)) { console.log("Village.hz did not build:", JSON.stringify({ ok: J3 && J3.ok, compiled: J3 && J3.compiled, reason: J3 && J3.reason, errors: (J3 && J3.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const J4 = Hazel.jitProgram({ preamble: preambleFor(pre, fs.readFileSync(new URL("make/Finish.hz", ROOT), "utf8")), modules: [{ name: "Finish", text: fs.readFileSync(new URL("make/Finish.hz", ROOT), "utf8") }], tail: "(superSpot = Finish.superSpot, finderSpot = Finish.finderSpot, dryTiles = Finish.dryTiles, gemCount = Finish.gemCount, rabbits = Finish.rabbits)" });
if (!(J4 && J4.ok && J4.compiled)) { console.log("Finish.hz did not build:", JSON.stringify({ ok: J4 && J4.ok, errors: (J4 && J4.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const J5 = Hazel.jitProgram({ preamble: preambleFor(pre, fs.readFileSync(new URL("make/Plants.hz", ROOT), "utf8")), modules: [{ name: "Plants", text: fs.readFileSync(new URL("make/Plants.hz", ROOT), "utf8") }], tail: "(plants = Plants.plants, villagers = Plants.villagers)" });
if (!(J5 && J5.ok && J5.compiled)) { console.log("Plants.hz did not build:", JSON.stringify({ ok: J5 && J5.ok, errors: (J5 && J5.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const J6 = Hazel.jitProgram({ preamble: preambleFor(pre, fs.readFileSync(new URL("make/Wild.hz", ROOT), "utf8")), modules: [{ name: "Wild", text: fs.readFileSync(new URL("make/Wild.hz", ROOT), "utf8") }], tail: "(wild = Wild.wild)" });
if (!(J6 && J6.ok && J6.compiled)) { console.log("Wild.hz did not build:", JSON.stringify({ ok: J6 && J6.ok, errors: (J6 && J6.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const J = { value: { ...J1.value, ...J2.value, ...J3.value, ...J4.value, ...J5.value, ...J6.value } };
let seed = 1234; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const plan = () => { const sl = Math.ceil(WW / 8) + 1 + Math.floor(rnd() * 3), tl = Math.ceil(WW / 16) + 1;
  const surface = Array.from({ length: sl }, () => 30 + Math.floor(rnd() * 30)), table = Array.from({ length: tl }, () => 40 + rnd() * 50);
  const layers = Array.from({ length: 3 + Math.floor(rnd() * 3) }, (_, k) => ({ kind: [1, 2, 3, 4, 5, 6][Math.floor(rnd() * 6)], thick: Array.from({ length: tl - (k % 2) }, () => Math.floor(rnd() * 25)) }));
  return { surface, table, layers }; };
// places under the ground, in the page's order (41s, 42s, 43s, 40s), some reaching past the world's edges
const plc = () => { const one = kind => ({ kind, x: Math.floor(rnd() * WW) - 10, y: 40 + Math.floor(rnd() * 80), w: 8 + Math.floor(rnd() * 40), h: 4 + Math.floor(rnd() * 20), v: Math.floor(rnd() * 9) });
  return [41, 42, 43, 40].flatMap(k => Array.from({ length: 2 + Math.floor(rnd() * 4) }, () => one(k))); };
const world = () => ({ mat: new Uint8Array(NN), gem: new Uint8Array(NN), stone: new Uint8Array(NN), wat: new Float32Array(NN), surf0: new Int32Array(WW), PORES: Float32Array.from([0, 0.3, 0.1, 0.4, 0.2, 0.05, 0.15, 0, 0, 0]), bg: new Uint8Array(NN), fix: new Uint8Array(NN), root: new Uint8Array(NN), shape: new Uint8Array(NN), top: new Int16Array(WW), CAVE: new Uint8Array(NN), rivers: [] });
const same = (A, B) => ["mat", "bg", "gem", "stone", "wat", "surf0", "shape", "root", "top", "CAVE", "fix"].filter(k => !A[k].every((x, i) => Object.is(x, B[k][i])));
let bad = 0, n = 0, tiles = 0, stones = 0, wets = 0, rivs = 0, nbould = 0, nlev = 0, nslope = 0, ncave = 0, nvil = 0, nroom = 0, ngreat = 0, nhand = 0, nscan = 0, npocket = 0, nrab = 0, nplant = 0, nvill = 0;
for (let w = 0; w < (+process.env.WORLDS || 12); w++) {
  const p = plan(), A = world(), B = world();
  // (the same gems and open tiles in both, as build makes before these passes)
  const holes = Array.from({ length: 400 }, () => Math.floor(rnd() * NN)), gems = Array.from({ length: 300 }, () => Math.floor(rnd() * NN));
  const rivers = Array.from({ length: Math.floor(rnd() * 4) }, () => ({ x: Math.floor(rnd() * (WW - 20)), w: 4 + Math.floor(rnd() * 12), level: 30 + Math.floor(rnd() * 30) }));
  const table = w % 4 === 3 ? 55 : -1, s2 = rnd() * 1000;
  // JavaScript
  const s3 = Math.floor(rnd() * 100000), greats = Array.from({ length: 3 }, () => ({ x: Math.floor(rnd() * WW) })), vills = [{ x0: Math.floor(rnd() * 100), x1: 0 }].map(v => ({ ...v, x1: v.x0 + 20 })), die1 = 1 + Math.floor(rnd() * 2e9), veins = Array.from({ length: 6 }, () => ({ x: Math.floor(rnd() * WW) - 5, y: 30 + Math.floor(rnd() * 80), w: 5 + Math.floor(rnd() * 20), h: 3 + Math.floor(rnd() * 10), v: Math.floor(rnd() * 12) })),
    bq = Array.from({ length: 30 }, () => ({ x: Math.floor(rnd() * (WW + 4)) - 2, y: 30 + Math.floor(rnd() * 92) })), roots = Array.from({ length: 900 }, () => Math.floor(rnd() * NN)), fixes = Array.from({ length: 60 }, () => Math.floor(rnd() * NN)),
    busy = Uint8Array.from({ length: WW }, () => rnd() < 0.1 ? 1 : 0);
  const rq = Array.from({ length: 1 + Math.floor(rnd() * 3) }, (_, k) => ({ kind: 10 + (k % 3), x: (w === 7 && k === 0 ? 0 : 20) + Math.floor(rnd() * (WW - 60)), y: 25 + Math.floor(rnd() * 15), w: 3 + Math.floor(rnd() * 14), h: 2 + Math.floor(rnd() * 5) })), places = plc(), hand = w % 5 === 4, die0 = 1 + Math.floor(rnd() * 2e9);
  PAGE.set({ ...A, rivers }); PAGE.landJS(p); PAGE.die(die0); PAGE.underJS(places, hand); const dieA = PAGE.die(); const rA = PAGE.riversJS(rq); for (const i of holes) A.mat[i] = 0; for (const i of gems) A.gem[i] = 1; PAGE.stonesJS(s2 * 31 + 5); PAGE.wetJS(p, table);
  PAGE.die(die1); PAGE.gemsJS(veins); const dieA2 = PAGE.die(); const bA = PAGE.bouldersJS(bq); for (const i of roots) A.root[i] = 2; for (const i of fixes) A.fix[i] = 1; PAGE.shapeSurfaceJS(busy);
  PAGE.S.seed = s3; PAGE.S.greats = greats; PAGE.S.villages = vills; PAGE.S.rivers = rivers; const cA = PAGE.cavernsJS(); PAGE.S.caves = cA; PAGE.pondsJS();
  // Hazel
  const L = p.layers, kinds = Int32Array.from(L, l => l.kind), lens = Int32Array.from(L, l => l.thick.length), offs = new Int32Array(L.length); let m = 0;
  L.forEach((l, k) => { offs[k] = m; m += l.thick.length; }); const thick = new Float32Array(m); L.forEach((l, k) => thick.set(l.thick, offs[k]));
  J.value.land({ ww: WW, wh: WH, sl: p.surface.length, nl: L.length }, Float32Array.from(p.surface), kinds, offs, lens, thick, B.mat, B.surf0);
  const RW = new Float32Array(places.length * 6); places.forEach((q, k) => RW.set([q.kind, q.x, q.y, q.w, q.h, q.v], k * 6));
  const dieB = J.value.under({ ww: WW, wh: WH, hand, n: places.length }, RW, B.mat, B.bg, B.wat, B.surf0, die0); if (dieA !== dieB) { bad++; console.log("DIFFER die", w, dieA, dieB); }
  const rows4 = new Float32Array(rq.length * 4), beds = new Int32Array(rq.reduce((n, q) => n + q.w, 0)), banks = new Int32Array(rq.length); rq.forEach((q, k) => rows4.set([q.x, q.y, q.w, q.h], k * 4));
  J.value.rivers(WW, WH, rq.length, rows4, B.mat, B.bg, B.gem, B.surf0, beds, banks);
  { let off = 0; const rB = rq.map((q, k) => { const bed = Array.from(beds.subarray(off, off + q.w)); off += q.w; return { bed, bank: banks[k] }; });
    if (JSON.stringify(rA.map(R => ({ bed: R.bed, bank: R.bank }))) !== JSON.stringify(rB)) { bad++; console.log("DIFFER rivers", w, JSON.stringify(rA.map(R => [R.bed, R.bank])).slice(0, 300), JSON.stringify(rB).slice(0, 300)); } rivs += rq.length; }
  for (const i of holes) B.mat[i] = 0; for (const i of gems) B.gem[i] = 1;
  J.value.stones(WW, WH, s2 * 31 + 5, B.mat, B.gem, B.stone, B.surf0);
  const R = new Float32Array(rivers.length * 3); rivers.forEach((q, k) => R.set([q.x, q.w, q.level], k * 3));
  J.value.wet({ ww: WW, wh: WH, tl: p.table.length, table, nr: rivers.length }, Float32Array.from(p.table), R, B.PORES, B.mat, B.wat, B.surf0);
  { const V = new Float32Array(veins.length * 5); veins.forEach((q, k) => V.set([q.x, q.y, q.w, q.h, q.v], k * 5)); const dieB2 = J.value.gems(WW, WH, veins.length, V, die1, B.mat, B.gem, B.surf0); if (dieA2 !== dieB2) { bad++; console.log("DIFFER gems' die", w); }
    const BQ = new Float32Array(bq.length * 2), out = new Int32Array(bq.length + 1); bq.forEach((q, k) => BQ.set([q.x, q.y], k * 2)); const nb = J.value.boulders(WW, WH, bq.length, BQ, B.mat, B.bg, B.gem, B.surf0, out);
    const bB = Array.from(out.subarray(1, nb + 1), j => ({ c: bq[j].x, r: bq[j].y, oy: 0, wob: -1, falling: false })); if (JSON.stringify(bA) !== JSON.stringify(bB)) { bad++; console.log("DIFFER boulders", w); } nbould += bA.length;
    for (const i of roots) B.root[i] = 2; for (const i of fixes) B.fix[i] = 1; B.shape.fill(0);
    const so = new Int32Array(WW + 1); J.value.shapeSurface(WW, WH, busy, B.mat, B.fix, B.bg, B.gem, B.stone, B.root, B.shape, B.surf0, so); PAGE.set({ ...B, rivers }); for (let k = 1; k <= so[0]; k++) B.top[so[k]] = PAGE.topOf(so[k]); nlev += so[0]; nslope += B.shape.filter(x => x).length; }
  { PAGE.set({ ...B, rivers }); PAGE.S.greats = greats; PAGE.S.villages = vills; PAGE.S.rivers = rivers; const busyB = new Uint8Array(WW + 1); for (let x = 0; x <= WW; x++) busyB[x] = PAGE.caveBusy(x) ? 1 : 0;
    const caves = new Int32Array(16 * 6), cells = new Int32Array(16 * 1200), st = new Int32Array(3);
    J.value.caverns(WW, WH, s3 * 101 + 7, busyB, B.mat, B.bg, B.CAVE, B.surf0, caves, cells, st);
    let off = 0; const cB = Array.from({ length: st[0] }, (_, k) => { const [x, y, w, h, n, pond] = caves.subarray(k * 6, k * 6 + 6), C = { x, y, w, h, n, pond: pond === 1, id: k, cells: Array.from(cells.subarray(off, off + n)) }; off += n; return C; });
    const pc = new Int32Array(cB.length * 6), pcells = new Int32Array(cB.reduce((k, C) => k + C.cells.length, 0)), pout = new Int32Array(cB.length * 2); let o2 = 0;
    cB.forEach((C, k) => { pc.set([C.x, C.y, C.w, C.h, C.cells.length, C.pond ? 1 : 0], k * 6); pcells.set(C.cells, o2); o2 += C.cells.length; });
    J.value.ponds(WW, cB.length, pc, pcells, B.wat, pout); cB.forEach((C, k) => { C.low = pout[k * 2]; C.pondTop = pout[k * 2 + 1]; });
    if (JSON.stringify(cA) !== JSON.stringify(cB)) { bad++; console.log("DIFFER caverns", w, cA.length, cB.length, JSON.stringify(cA.map(C => [C.x, C.y, C.n, C.low])).slice(0, 200), JSON.stringify(cB.map(C => [C.x, C.y, C.n, C.low])).slice(0, 200)); } ncave += cA.length; }
  // (a village or two: floors of rooms side by side from the stair, each room's duct over it)
  for (let vk = 0; vk < 2; vk++) { const x0 = 20 + Math.floor(rnd() * (WW - 120)), rooms = [], cxs = [];
    for (let fl = 0; fl < 1 + Math.floor(rnd() * 3); fl++) { const y = 50 + fl * 6 + Math.floor(rnd() * 3) * 0; let x = x0 + 3;
      for (let k = 0; k < 1 + Math.floor(rnd() * 4); k++) { const w = 4 + Math.floor(rnd() * 5), up = Math.floor(rnd() * 4); rooms.push({ x, y, w, kind: Math.floor(rnd() * 13), up }); cxs.push(up ? x + Math.floor(rnd() * w) : -1); x += w + (rnd() < 0.8 ? 1 : 2); } }
    PAGE.set({ ...A, rivers }); const oA = PAGE.villageCarveJS(rooms, x0, cxs);
    const rows = new Float32Array(rooms.length * 6); rooms.forEach((R, k) => rows.set([R.x, R.y, R.w, R.kind, R.up, cxs[k]], k * 6)); const oB = new Int32Array(2 + rooms.length);
    J.value.village(WW, WH, B.mat, B.bg, B.wat, B.gem, B.root, B.stone, B.shape, B.fix, B.surf0, rows, rooms.length, x0, false, oB);
    if (JSON.stringify([...oA]) !== JSON.stringify([...oB])) { bad++; console.log("DIFFER village out", w, [...oA].slice(0, 8), [...oB].slice(0, 8)); } nvil++; nroom += rooms.length; }
  // (great trees: a trunk's ladder or stair, platforms along the limbs, bridges where there is room)
  for (let gk = 0; gk < 3; gk++) { const kind = rnd() < 0.5 ? 30 : 31, x = 30 + Math.floor(rnd() * (WW - 60)), foot = 45 + Math.floor(rnd() * 10), half = kind === 31 ? 2 : 1;
    const limbs = Array.from({ length: 2 + Math.floor(rnd() * 5) }, () => ({ y: 4 + Math.floor(rnd() * 25), side: rnd() < 0.5 ? -1 : 1, len: 2 + Math.floor(rnd() * 6) })), room = limbs.map(() => rnd() < 0.4 ? 1 : 0);
    PAGE.set({ ...A, rivers }); PAGE.greatFixJS({ x, kind }, foot, half, limbs, room);
    const rows = new Float32Array(limbs.length * 4); limbs.forEach((L, k) => rows.set([L.y, L.side, L.len, room[k]], k * 4)); J.value.great(WW, WH, B.mat, B.fix, x, kind, foot, half, rows, limbs.length); ngreat++; }
  // (a level placed by hand: caves where it says, shafts down to them, passages between them)
  { const K = Array.from({ length: 3 + Math.floor(rnd() * 3) }, (_, k) => ({ x: 10 + k * 50 + Math.floor(rnd() * 15), deep: 8 + Math.floor(rnd() * 10), w: 14 + Math.floor(rnd() * 14), h: 5 + Math.floor(rnd() * 4), pond: rnd() < 0.4 }));
    const LV = { caves: K, tunnels: { shafts: K.map((C, k) => ({ x: C.x - 6, to: k })).filter(() => rnd() < 0.7), passages: K.slice(1).map((C, k) => ({ from: k, to: k + 1 })).filter(() => rnd() < 0.6) } };
    PAGE.set({ ...A, rivers }); PAGE.S.caves = []; const hA = PAGE.handCarveJS(LV);
    const kc = new Float32Array(K.length * 5), sh = LV.tunnels.shafts, ps = LV.tunnels.passages, sr = new Float32Array(sh.length * 2), pr = new Float32Array(ps.length * 2), out = new Int32Array(K.length * 5), cells = new Int32Array(K.reduce((n, k) => n + k.w * k.h, 0) + 1), st = new Int32Array(3);
    K.forEach((k, j) => kc.set([k.x, k.w, k.h, k.deep, k.pond ? 1 : 0], j * 5)); sh.forEach((d, j) => sr.set([d.x, d.to], j * 2)); ps.forEach((d, j) => pr.set([d.from, d.to], j * 2));
    J.value.hand(WW, WH, B.mat, B.bg, B.wat, B.gem, B.root, B.stone, B.shape, B.fix, B.CAVE, B.surf0, kc, K.length, sr, sh.length, pr, ps.length, out, cells, st);
    let off = 0; const hB = K.map((k, id) => { const [y, n, low, pondTop, floor] = out.subarray(id * 5, id * 5 + 5), C = { x: k.x, y, w: k.w, h: k.h, n, pond: !!k.pond, id, cells: Array.from(cells.subarray(off, off + n)), low, pondTop, floor }; off += n; return C; });
    if (JSON.stringify(hA) !== JSON.stringify(hB)) { bad++; console.log("DIFFER hand caves", w); } nhand += K.length; }
  // (the scans at the end: the super digger's tile, or a pocket for it when no limestone cave is left; the finder; the dry tiles; the gems)
  { if (w % 3 === 0) for (const X of [A, B]) for (let i = 0; i < NN; i++) if (X.bg[i] === 5) X.bg[i] = 0;
    PAGE.set({ ...A, rivers }); const sA = PAGE.superSpotJS(), fA = PAGE.finderJS(), dA = PAGE.dryJS(), gA = PAGE.gemCountJS();
    const sB = J.value.superSpot(WW, WH, B.mat, B.bg, B.wat, B.gem, B.stone, B.root, B.shape, B.CAVE, new Int32Array(8));
    const fb = new Float32Array(3), fst = new Int32Array(8); J.value.finderSpot(WW, WH, B.mat, B.gem, B.surf0, fb, fst); const fB = fst[4] ? { c: fb[0], r: fb[1] } : null;
    const dout = new Int32Array(NN + 1), dn = J.value.dryTiles(NN, B.mat, B.bg, dout), dB = Array.from(dout.subarray(0, dn)), gB = J.value.gemCount(NN, B.gem, new Int32Array(8));
    if (sA !== sB || JSON.stringify(fA && { c: fA.c, r: fA.r }) !== JSON.stringify(fB) || JSON.stringify(dA) !== JSON.stringify(dB) || gA !== gB) { bad++; console.log("DIFFER scans", w, sA, sB, JSON.stringify(fA), JSON.stringify(fB), dA.length, dB.length, gA, gB); }
    nscan++; if (w % 3 === 0) npocket++; }
  // (the rabbits, Clover and her carrot, by the page's own makeBunnies, its JavaScript and Hazel's)
  { const R2 = rivers.map(R => ({ ...R })), G2 = greats.map(G => ({ ...G })), run = on => { PAGE.set({ ...B, rivers: R2 }); PAGE.S.rivers = R2; PAGE.S.greats = G2; PAGE.S.seed = s3 + 17; PAGE.S.items = []; PAGE.S.rooms = []; PAGE.hz(on, J.value); PAGE.makeBunnies(); PAGE.hz(false, null);
      return JSON.stringify([PAGE.S.bunnies, PAGE.S.mount, PAGE.S.items]); };
    const ra = run(false), rb = run(true); if (ra !== rb) { bad++; console.log("DIFFER rabbits", w, ra.slice(0, 300), "\n   vs ", rb.slice(0, 300)); } nrab += JSON.parse(ra)[0].length; }
  // (the rivers' plants, by the page's own plantRiver, both ways, some rivers with a lodge's dam across them)
  for (const q of rq) { const R = { kind: q.kind, x: q.x, w: q.w, level: q.y - 2 + Math.floor(rnd() * 4), bed: Array.from({ length: q.w }, () => q.y + Math.floor(rnd() * 7)) };
    PAGE.S.lodges = rnd() < 0.5 ? [{ river: R, x: q.x + Math.floor(q.w / 2), w: 3 }] : [];
    const R1 = { ...R }, R2 = { ...R }; PAGE.S.lodges.forEach(L => L.river = R1); PAGE.hz(false, null); PAGE.plantRiver(R1);
    PAGE.S.lodges.forEach(L => L.river = R2); PAGE.hz(true, J.value); PAGE.plantRiver(R2); PAGE.hz(false, null);
    if (JSON.stringify(R1.plants) !== JSON.stringify(R2.plants)) { bad++; console.log("DIFFER plants", w, JSON.stringify(R1.plants).slice(0, 300), "\n   vs ", JSON.stringify(R2.plants).slice(0, 300)); } nplant += R1.plants.length; }
  // (the villagers, by the page's own makeVillagers, both ways: in rooms, along the land, on the houses' platforms)
  { const rooms = Array.from({ length: 6 }, () => ({ x: Math.floor(rnd() * (WW - 20)), y: 50 + Math.floor(rnd() * 20), w: 3 + Math.floor(rnd() * 7) }));
    const houses = Array.from({ length: 5 }, () => ({ x: 10 + rnd() * (WW - 20), row: 20 + Math.floor(rnd() * 20), side: rnd() < 0.5 ? -1 : 1, small: rnd() < 0.3 }));
    for (const hs of houses) for (const d of [2.4, 1.8, 3.0]) if (rnd() < 0.5) { const c = Math.floor(hs.x + 0.5 - hs.side * d); if (c >= 0 && c < WW) A.fix[hs.row * WW + c] = B.fix[hs.row * WW + c] = 2; }
    const run = on => { PAGE.set({ ...B, rivers }); PAGE.S.rivers = rivers; PAGE.S.seed = s3 + 5; PAGE.S.rooms = rooms; PAGE.S.houses = houses; PAGE.hz(on, J.value); PAGE.makeVillagers(); PAGE.hz(false, null);
      return JSON.stringify(PAGE.S.villagers.map(v => ({ ...v, room: v.room ? rooms.indexOf(v.room) : undefined }))); };
    const va = run(false), vb = run(true); if (va !== vb) { bad++; let q = 0; while (va[q] === vb[q]) q++; console.log("DIFFER villagers", w, va.slice(Math.max(0, q - 150), q + 80), "\n   vs ", vb.slice(Math.max(0, q - 150), q + 80)); } nvill += JSON.parse(va).length; }
  n++; tiles += NN; stones += A.stone.filter(x => x).length; wets += A.wat.filter(x => x).length;
  const d = same(A, B); if (d.length) { bad++; if (bad <= 3) { const k = d[0], i = A[k].findIndex((x, j) => !Object.is(x, B[k][j])); console.log("DIFFER", w, k, "at", i, A[k][i], B[k][i]); } } }
console.log(`${n} worlds' ground made both ways (${tiles} tiles; ${rivs} rivers, ${stones} stones, ${wets} wet, ${nbould} boulders, ${nlev} bumps levelled, ${nslope} slopes, ${ncave} caverns, ${nvil} villages of ${nroom} rooms, ${ngreat} great trees, ${nhand} caves placed by hand, ${nscan} scans for the super digger and the finder, ${npocket} with a pocket made, ${nrab} rabbits, ${nplant} river plants, ${nvill} villagers), every array compared: ${bad ? bad + " DIFFER" : "all the same"}`);
console.log(bad ? `MAKE-CHECK: ${bad} DIFFER` : "MAKE-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
