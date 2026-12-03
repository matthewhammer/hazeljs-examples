// node/placed-check.mjs (2026-12-02, making toward 100%): what a level places by hand. The page's own placeHandJS (world/app.js, run
// here as it is) against world/make/Placed.hz pushing new objects onto the page's lists (placeHand): made-up levels with coins in
// groups of every shape (arc, ring, column, wave, a row, one unknown), of none, one or many, some inside rock or under the land; cat
// head gems in caves (some caves missing) and in the sky; rainbow clouds with a width and without: the coins, the things, the rainbow
// clouds and the counts the same afterwards, field for field.
//   node --stack-size=984 node/placed-check.mjs <hazel-lib.js>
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
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const BODY = `const WW = 200, WH = 80; const { mat, surf0 } = W0; const S = { coins: [], items: [{ kind: "climb", x: 1, y: 2, taken: false }], rainbows: [], heartItems: [], villages: W0.villages || [], rooms: W0.rooms || [], houses: W0.houses || [], greats: W0.greats || [], trees: W0.trees || [], bushes: [], shrooms: [], flowers: [], rootPlan: [] };
  ${grab(/  const AIR = 0, [^\n]*\n/)}${grab(/  const inside = [^\n]*\n/)}
  const at = (c, r) => r * WW + c, ITEM = {}, words = [], ctx = null;
  const MKH = { fn: MH, mode: MH ? "act" : "js" }; const makeHz = () => !!MKH.fn;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("placeHandJS")}${fn("placeHand")}${fn("placeGearJS")}${grab(/  function placeGear\(hand\) [^\n]*\n/)}${fn("placeHeartsJS")}${grab(/  function placeHearts\(\) [^\n]*\n/)}${fn("placeGoodJS")}${grab(/  function placeGood\(hand\) [^\n]*\n/)}${fn("planSmallJS")}${grab(/  function planSmall\(p, hand\) [^\n]*\n/)}${fn("rootPlanJS")}${grab(/  function rootPlan\(\) [^\n]*\n/)}
  return { placeHand, placeGear, placeHearts, placeGood, planSmall, rootPlan, S };`;
const page = (MH, W0) => new Function("MH", "W0", BODY)(MH, W0);
const pre = fs.readFileSync(new URL("make/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("make/Placed.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Placed", text: mod }], tail: "(placed = Placed.placed, gear = Placed.gear, hearts = Placed.hearts, good = Placed.good, small = Placed.small, roots = Placed.roots)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, ri = n => Math.floor(rnd() * n);
const WW = 200, WH = 80, SHAPES = ["arc", "ring", "column", "wave", "row", "zigzag"];
let bad = 0, n = 0, coins = 0, cats = 0, clouds = 0;
for (let w = 0; w < 40; w++) {
  const mat = new Uint8Array(WW * WH), surf0 = new Int32Array(WW);
  for (let c = 0; c < WW; c++) { surf0[c] = 30 + Math.round(8 * Math.sin(c / 13 + w)); for (let r = surf0[c]; r < WH; r++) mat[r * WW + c] = 1; }
  for (let k = 0; k < 30; k++) { const c = ri(WW), r = ri(WH); mat[r * WW + c] = 1; }   // (rock in the sky: a coin there left out)
  const caves = Array.from({ length: ri(5) }, () => ({ x: ri(WW - 10), w: 3 + ri(12), low: 40 + ri(30), y: 0, h: 3 }));
  const LV = w % 7 === 3 ? {} : {
    coins: { groups: Array.from({ length: ri(6) }, (_, j) => ({ x: ri(WW), up: ri(12) - 2, n: [0, 1, 2, 5, 9, 12.7][ri(6)], shape: SHAPES[(j + w) % SHAPES.length] })) },
    catHeads: w % 5 === 1 ? undefined : { need: w % 2 ? 7 : undefined, at: Array.from({ length: ri(5) }, (_, j) => j % 2 ? { cave: ri(6) } : { x: ri(WW), up: 3 + ri(6) }) },
    rainbows: w % 4 === 2 ? undefined : { points: w % 3 ? 150 : undefined, at: Array.from({ length: ri(4) }, (_, j) => ({ x: ri(WW), up: 5 + ri(8), w: j % 2 ? 4 + ri(5) : undefined })) } };
  const A = page(null, { mat, surf0 }), B = page(J.value, { mat, surf0 });
  A.placeHand(LV, caves); B.placeHand(LV, caves); n++;
  const pick = P => JSON.stringify([P.S.coins, P.S.items, P.S.rainbows, P.S.coinTotal, P.S.catNeed, P.S.rainbowPts, P.S.rainbowBack]);
  coins += A.S.coins.length; cats += A.S.items.length - 1; clouds += A.S.rainbows.length;
  if (pick(A) !== pick(B)) { bad++; if (bad < 4) { const a = pick(A), b = pick(B); let i = 0; while (a[i] === b[i]) i++; console.log("level", w, "differs at", i, "\n JS", a.slice(Math.max(0, i - 200), i + 200), "\n HZ", b.slice(Math.max(0, i - 200), i + 200)); } }
}
let gearN = 0, heartN = 0, rootsN = 0;
for (let w = 0; w < 60; w++) {
  const villages = Array.from({ length: ri(4) }, (_, j) => { const x0 = 20 + j * 60 + ri(10) - (w % 5 === 0 ? j * 40 : 0); return { which: j % 2, x0, x1: x0 + 10 + ri(20) - (w % 7 === 0 ? 5 : 0), top: 0, bottom: 0 }; });
  const rooms = []; for (const v of villages) for (let k = ri(6); k > 0; k--) rooms.push({ kind: ri(9), x: v.x0 + ri(Math.max(1, v.x1 - v.x0)), y: 40 + ri(3) * 4, w: 6 + ri(3) * 2, h: 4, up: 0 });
  for (let k = ri(3); k > 0; k--) rooms.push({ kind: 1, x: ri(250), y: 44, w: 8, h: 4 });   // (rooms in no village)
  const houses = Array.from({ length: ri(7) }, () => ({ style: ri(16), x: 10 + ri(20) * 9, row: 10 + ri(4) * 3, side: ri(2) ? 1 : -1, small: ri(4) === 0 }));
  const items = [{ kind: "good", x: 0, y: 0, taken: false }]; for (const R of rooms) if (ri(3) === 0) items.push({ kind: "gear", x: R.x + 1.4 + ri(3) * 1.3, y: R.y + 3.35, taken: false });
  const places = Array.from({ length: 30 + ri(40) }, () => ({ kind: [50, 51, 53, 54, 30, 13][ri(6)], x: ri(WW), y: 0, w: 1, h: 1 + ri(9), v: ri(5) }));
  const surf0 = new Int32Array(WW); for (let c = 0; c < WW; c++) surf0[c] = 30 + (c * 7) % 11;
  const greats = Array.from({ length: ri(3) }, () => ({ x: ri(WW), foot: 35 + ri(5), v: ri(100), h: 30, kind: 30, half: 1, limbs: [] }));
  const trees = Array.from({ length: ri(12) }, (_, j) => { const t = { x: ri(WW), kind: ri(5), h: 3 + ri(12) + (j % 3) * 0.5, alive: true, seed: ri(999) }; if (j % 4 === 1) t.tall = true; if (j % 5 === 2) t.tall = false; return t; });
  const run = MH => { const P = page(MH, { mat: new Uint8Array(WW * WH), surf0, villages, rooms, houses, greats, trees }); P.S.items = items.map(it => ({ ...it })).filter((it, j) => j > 0 || w % 3 !== 0);
    P.placeGood(w % 6 === 5); P.planSmall({ places }, w % 6 === 5); P.placeGear(w % 6 === 5); P.placeHearts(); P.rootPlan(); return P.S; };
  const a = run(null), b = run(J.value); gearN += a.items.length - items.length; heartN += a.heartItems.length; rootsN += a.rootPlan.length;
  if (JSON.stringify([a.items, a.heartItems, a.bushes, a.shrooms, a.flowers, a.rootPlan]) !== JSON.stringify([b.items, b.heartItems, b.bushes, b.shrooms, b.flowers, b.rootPlan])) { bad++; if (bad < 4) console.log("towns", w, "\n JS", JSON.stringify([a.items.slice(items.length), a.heartItems]), "\n HZ", JSON.stringify([b.items.slice(items.length), b.heartItems])); }
}
console.log(60, "made-up towns:", gearN, "power ups placed,", heartN, "hearts,", rootsN, "roots planned;", bad ? bad + " differ so far" : "all the same so far");
// ---- (2026-12-02) a great tree's houses and bridges: greatTreeJS against greatTree (make/Greats.hz great2), the carving a recorder both ways
{ const modG = fs.readFileSync(new URL("make/Greats.hz", ROOT), "utf8");
  const JG = Hazel.jitProgram({ preamble: preambleFor(pre, modG), modules: [{ name: "Greats", text: modG }], tail: "(great2 = Greats.great2, villageA = Greats.villageA, villageB = Greats.villageB, pods = Greats.pods)" });
  if (!JG || !JG.ok || !JG.compiled) { console.log("Greats not compiled:", JSON.stringify(JG, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 2000)); process.exit(1); }
  const BODY3 = `const WW = 200, WH = 80, mat = new Uint8Array(1), fix = new Uint8Array(1); const surf0 = W0.surf0, log = W0.log;
    const S = { houses: W0.houses, bridges: [], trees: [], greats: [], items: [], heartItems: [], rootPlan: [], coins: [], rainbows: [], bushes: [], shrooms: [], flowers: [] };
    const riverAt = c => W0.rivers.some(([a, b]) => c >= a && c < b) ? { level: 1 } : undefined;
    const HOUSE_ROOM = Array.from({ length: 16 }, (_, i) => i % 5);
    ${grab(/  const treeFieldsJS = [^\n]*\n/)}    const treeFields = treeFieldsJS;   // (the page's JS twin, as above)

    const MKH = { fn: { great: (...a) => log.push({ op: "great", a: a.slice(4).map(x => ArrayBuffer.isView(x) ? Array.from(x) : x) }), great2: G2 } }; const makeHz = () => true;
    const greatFixJS = (...a) => log.push({ op: "greatFixJS" }); const ITEM = {}, words = [], ctx = null, AIR = 0;
    ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
    let GROOM = [];
    ${fn("greatTree")}${fn("greatTreeJS")}
    return { greatTree, S };`;
  const page3 = (G2, W0) => new Function("G2", "W0", BODY3)(G2, W0);
  let gt = 0, hs = 0, brs = 0;
  for (let w = 0; w < 50; w++) {
    const surf0 = new Int32Array(200).map((_, c) => 40 + (c * 3 + w) % 5);
    const h = { limbs: (kind, hh, v) => Array.from({ length: 2 + (v % 4) }, (_, j) => { const L = { y: 5 + j * 4 + (v % 3), side: (j + v) % 2 ? 1 : -1, len: 3 + (j * 5 + v) % 6 };
        if ((j + v) % 3 === 0) L.bridge = true; if ((j + w) % 4 === 1) L.house = (j * 7 + v) % 16; else if ((j + w) % 4 === 2) L.house = 100 + j; return L; }), furnish: (kind, n) => [{ kind, n }] };
    const rivers = w % 3 ? [[(w * 17) % 200, (w * 17) % 200 + 6]] : [];
    const qs = [{ kind: 30 + (w % 2), x: 20 + (w * 37) % 160, h: 30, v: w }, { kind: 30, x: w % 2 ? 2 : 196, h: 28, v: w + 5 }];
    const run = G2 => { const W0 = { surf0, log: [], houses: [{ style: 3, x: 5, row: 30, side: 1, small: false }], rivers }; const P = page3(G2, W0); for (const q of qs) P.greatTree(h, q);
      return JSON.stringify([P.S.houses, P.S.bridges, P.S.trees, P.S.greats, W0.log]); };
    const a2 = run(null), b2 = run(JG.value.great2); gt += qs.length;
    const parsed = JSON.parse(a2); hs += parsed[0].length; brs += parsed[1].length;
    if (a2 !== b2) { bad++; if (bad < 4) { let i = 0; while (a2[i] === b2[i]) i++; console.log("great trees", w, "differ at", i, "\n JS " + a2.slice(Math.max(0, i - 200), i + 200) + "\n HZ " + b2.slice(Math.max(0, i - 200), i + 200)); } } }
  console.log(gt, "great trees:", hs, "houses,", brs, "bridges;", bad ? "some differ" : "all the same so far");
  // villages: villageJS against village (Greats.hz villageA, villageB round the carving, a stand-in filling its floors and ducts' tops both ways)
  const BODY4 = `const WW = 200, WH = 80; const mat = 0, bg = 0, wat = 0, gem = 0, root = 0, stone = 0, shape = 0, fix = 0, surf0 = 0; const log = W0.log;
    const S = { lamps: [], rooms: [], ducts: [], villages: [], items: [], houses: [], bridges: [], trees: [], heartItems: [], rootPlan: [], coins: [], rainbows: [], bushes: [], shrooms: [], flowers: [] };
    const MKH = { fn: { village: (ww, wh, a, b, c, d, e, f, g, h2, i, rows, n, x0, strict, out) => { log.push({ op: "carve", rows: Array.from(rows), n, x0 }); out[0] = 60 + n; out[1] = 30 + x0 % 7; for (let k = 0; k < n; k++) out[2 + k] = 20 + k * 3; },
      villageA: VA, villageB: VB } }; const makeHz = () => true; const villageCarveJS = () => { throw new Error("not here"); };
    let GROOM = []; const ITEM = {}, words = [], ctx = null, AIR = 0, riverAt = () => undefined;
    ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
    let VROOMS = [];
    ${fn("village")}${fn("villageJS")}
    return { village, S };`;
  const page4 = (VA, VB, W0) => new Function("VA", "VB", "W0", BODY4)(VA, VB, W0);
  let vs = 0, ducts = 0;
  for (let w = 0; w < 60; w++) {
    const h = { village: (x, y, which, seed) => Array.from({ length: 2 + (seed + w) % 6 }, (_, k) => { const R = { kind: (k * 3 + w) % 9, x: x + k * 9, y: y + (k % 3) * 4, w: 6 + (k * 5 + w) % 7, h: 4 };
        if ((k + w) % 4) R.up = 1 + (k + w) % 3; return R; }),
      furnish: (kind, wd) => [{ kind: 1, at: 3, w: 9 }, ...(kind % 3 === 0 ? [{ kind: 4 + (kind % 2), at: 10 + kind * 3, w: 14 }] : [])] };
    const which = w % 2, bare = w % 5 === 4, q = { x: 20 + w * 2, y: 40 }, seed = w * 7;
    const run = (VA, VB) => { const W0 = { log: [] }; const P = page4(VA, VB, W0); P.village(h, q, which, seed, bare); return JSON.stringify([P.S.lamps, P.S.rooms, P.S.ducts, P.S.villages, P.S.items, W0.log]); };
    const a4 = run(null, null), b4 = run(JG.value.villageA, JG.value.villageB); vs++; ducts += JSON.parse(a4)[2].length;
    if (a4 !== b4) { bad++; if (bad < 4) { let i = 0; while (a4[i] === b4[i]) i++; console.log("village", w, "differs at", i, "\n JS " + a4.slice(Math.max(0, i - 200), i + 200) + "\n HZ " + b4.slice(Math.max(0, i - 200), i + 200)); } } }
  console.log(vs, "villages:", ducts, "ducts;", bad ? "some differ" : "all the same so far");
  // pods: podsJS against pods (Greats.hz pods), the carving a recorder both ways
  const BODY5 = BODY4.replace("fix = 0, surf0 = 0;", "fix = 0, surf0 = W0.surf0;").replace("let VROOMS = [];", "let VROOMS = [], PODH = null; const podJS = () => { throw new Error('not here'); };").replace(/\$\{fn\("village"\)\}\$\{fn\("villageJS"\)\}/, "").replace("return { village, S };", "return { pods, S };");
  const page5 = (PO, W0) => new Function("VA", "VB", "W0", "PO", BODY5.replace("villageA: VA, villageB: VB", "villageA: VA, villageB: VB, pods: PO").replace("return { pods, S };", fn("podsJS") + fn("pods") + "return { pods, S };"))(null, null, W0, PO);
  let pc = 0;
  for (let w = 0; w < 40; w++) {
    const LV = { pods: { at: Array.from({ length: w % 5 }, (_, k) => { const P = { x: 10 + k * 30 + w, deep: 3 + (k + w) % 4 }; if ((k + w) % 2) P.kind = (k * 3 + w) % 9; if ((k + w) % 3) P.w = 6 + k; if ((k + w) % 4 === 1) P.item = ["climber", "carpet", "jelly"][k % 3]; return P; }) } };
    const h = { furnish: (kind, wd) => [{ kind, wd }] };
    const run = PO => { const W0 = { log: [] }; W0.surf0 = new Int32Array(200).map((_, c) => 30 + (c * 7 + w) % 5); const P = page5(PO, W0); P.pods(LV, h); return JSON.stringify([P.S.lamps, P.S.rooms, P.S.items, W0.log]); };
    const a5 = run(null), b5 = run(JG.value.pods); pc += LV.pods.at.length;
    if (a5 !== b5) { bad++; if (bad < 4) { let i = 0; while (a5[i] === b5[i]) i++; console.log("pods", w, "differ at", i, "\n JS " + a5.slice(Math.max(0, i - 200), i + 200) + "\n HZ " + b5.slice(Math.max(0, i - 200), i + 200)); } } }
  console.log(pc, "pods:", bad ? "some differ" : "all the same so far"); }
console.log(n, "levels:", coins, "coins,", cats, "cat head gems,", clouds, "rainbow clouds;", bad ? bad + " differ" : "all the same");
process.exit(bad || !coins || !cats || !clouds || !gearN || !heartN ? 1 : 0);
