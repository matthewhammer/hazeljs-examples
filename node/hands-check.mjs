// node/hands-check.mjs (2026-12-02; Matthew: "world build next"): the making's hand-overs. The page's own makeLandJS, makeUnderJS,
// makeRiversJS, makeGemsJS, makeBouldersJS and makeWetJS (world/app.js, run here as they are) against world/make/Hands.hz: Hazel's making
// here writing down every array it is handed (each element) and answering from them (the rivers' beds and banks, the boulders laid, the
// random numbers on), plans of many sizes: every hand-over, every answer unpacked and the page's random numbers the same both ways.
//   node --stack-size=984 node/hands-check.mjs <hazel-lib.js>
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
const HANDS_SRC = ["makeLand", "makeUnder", "makeRivers", "makeGems", "makeBoulders", "makeWet"].map(n => grab(new RegExp("  function " + n + "\\([^)]*\\) [^\\n]*\\n")) + fn(n + "JS")).join("");
const ONE = n => grab(new RegExp("  function " + n + "\\(\\) [^\\n]*\\n")) + grab(new RegExp("  function " + n + "JS\\(\\) [^\\n]*\\n"));
const HANDS2 = ONE("makeFinder") + ONE("makeDry") + grab(/  function makeCaverns\(\) [^\n]*\n/) + fn("makeCavernsJS") + grab(/  function makePonds\(\) [^\n]*\n/) + fn("makePondsJS");
const BODY = `const log = W0.log, S = W0.S, WW = 40, WH = 30, mat = "mat", bg = "bg", wat = "wat", gem = "gem", surf0 = "surf0", PORES = "pores";
  const root = "root", stone = "stone", shape = "shape", fix = "fix", top = "top", topOf = c => c, H = () => null, rootSet = () => 0;   // (the making's last hand-overs' fields, not used here)
  const show = v => ArrayBuffer.isView(v) ? v.constructor.name + "[" + Array.from(v).join(",") + "]" : v;
  const rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a.map(show))]); return f(...a); };
  const MKH = { fn: { land: rec("land", () => 0), under: rec("under", (o, R, a, b, c, d, s) => (s * 3 + R.length) % 9973),
    rivers: rec("rivers", (ww, wh, n, rows, m, b, g, s0, beds, banks) => { for (let i = 0; i < beds.length; i++) beds[i] = 10 + (i * 7) % 5; for (let k = 0; k < n; k++) banks[k] = rows[k * 4] + 1; }),
    gems: rec("gems", (ww, wh, n, R, sr) => (sr * 5 + n) % 9973), boulders: rec("boulders", (ww, wh, n, R, a, b, c, d, out) => { let m = 0; for (let j = 0; j < n; j++) if (j % 2 === 0) out[++m] = j; return m; }),
    wet: rec("wet", () => 0),
    caverns: rec("caverns", (ww, wh, seed, busy, m, b, cv, s0, caves, cells, st) => { const n = seed % 4; let off = 0; for (let k = 0; k < n; k++) { const c = 2 + k; caves.set([3 + k * 5, 12 + k, 4, 3, c, k % 2], k * 6); for (let j = 0; j < c; j++) cells[off++] = 100 * k + j; } st[0] = n; }),
    ponds: rec("ponds", (ww, n, caves, cells, w, out) => { for (let k = 0; k < n; k++) { out[k * 2] = caves[k * 6 + 1] + 3; out[k * 2 + 1] = caves[k * 6 + 5] ? caves[k * 6 + 1] + 1 : -1; } }),
    finderSpot: rec("finderSpot", (ww, wh, m, g, s0, b, st) => { if (W0.find) { b[0] = 5.5; b[1] = 13; st[4] = 1; } }), dryTiles: rec("dryTiles", (nn, m, b, out) => { for (let i = 0; i < 4; i++) out[i] = i * 33 + W0.k; return 4; }) } };
  const caveBusy = x => (log.push(["caveBusy", x]), x % 7 === 0), CAVE = "cave", NN = 40 * 30;
  let seedRand = 17; const riverName = q => ["a creek", "the stream", "the river"][q.kind - 10] || "water";
  const HNH = { fn: HN, mode: HN ? "act" : "js" }; const handsHz = () => !!HNH.fn; let HANDS = null;
  ${grab(/  const handsOf = [^\n]*\n/)}
  ${HANDS_SRC}${HANDS2}
  return { makeLand, makeUnder, makeRivers, makeGems, makeBoulders, makeWet, makeCaverns, makePonds, makeFinder, makeDry, seed: () => seedRand };`;
const page = (HN, W0) => new Function("HN", "W0", BODY)(HN, W0);
const pre = fs.readFileSync(new URL("make/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("make/Hands.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Hands", text: mod }], tail: "(land = Hands.land, under = Hands.under, rivers = Hands.rivers, gems = Hands.gems, boulders = Hands.boulders, wet = Hands.wet, caverns = Hands.caverns, ponds = Hands.ponds, finder = Hands.finder, dry = Hands.dry, hand = Hands.hand, surface = Hands.surface, river = Hands.river, level = Hands.level, away = Hands.away, roots = Hands.roots)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const run = HN => {
  const log = [], out = []; const S = { rivers: [], seed: 0, caves: [] }; const W = { log, S, find: false, k: 0 }; const P = page(HN, W);
  for (let n = 0; n < 7; n++) {
    const qs = Array.from({ length: n }, (_, i) => ({ kind: 10 + (i % 4), x: 2 + i * 5, y: 9 + i, w: 1 + (i % 3), h: 2 + (i % 2), v: i * 1.5 }));
    const p = { layers: Array.from({ length: n + 1 }, (_, k) => ({ kind: k % 7, thick: Array.from({ length: 1 + (k % 3) }, (_, j) => j * 0.75 + k) })), surface: Array.from({ length: 3 + n }, (_, i) => 8 + i * 0.5), table: Array.from({ length: 2 + n }, (_, i) => 15 - i) };
    P.makeLand(p); P.makeUnder(qs, n % 2 === 0); const rv = P.makeRivers(qs); S.rivers = rv; P.makeGems(qs); const bs = P.makeBoulders(qs); P.makeWet(p, n % 3 ? 14 : -1);
    S.seed = n * 3 + 1; W.find = n % 2 === 1; W.k = n; const cv = P.makeCaverns(); S.caves = cv; P.makePonds(); const fd = P.makeFinder(), dr = P.makeDry();
    out.push(JSON.stringify([rv, bs, P.seed(), cv, fd, dr]));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: log.length };
};
// (2026-12-02; Matthew: "and making the world") the making's last: a level made by hand (makeHandJS), the land's slopes (shapeSurfaceAllJS),
// the river at a column (riverAtJS), a river's level (setLevelJS), a villager away in the water (villagerAwayJS), the roots grown as the gnome
// goes (ensureRootsJS), the page's own against Hazel's, on worlds made up here
const two = (a, b) => grab(new RegExp("  " + a + "[^\\n]*\\n")) + (b.startsWith("function") && !b.endsWith("(") ? fn(b.slice(9)) : grab(new RegExp("  " + b + "[^\\n]*\\n")));
const LAST = two("function makeHand\\(LV\\)", "function makeHandJS") + two("function shapeSurface\\(\\)", "function shapeSurfaceAllJS") + two("const riverAt = ", "const riverAtJS = ") +
  two("function setLevel\\(", "function setLevelJS\\(") + two("const villagerAway = ", "const villagerAwayJS = ") + two("function ensureRoots\\(", "function ensureRootsJS");
const BODY2 = `const log = W0.log, S = W0.S, WW = 24, WH = 16, NN = WW * WH, mat = "mat", bg = "bg", gem = "gem", root = "root", stone = "stone", fix = "fix", CAVE = "cave", surf0 = "surf0", PORES = "pores";
  const shape = new Uint8Array(NN).fill(3), top = new Int16Array(WW), wat = new Float32Array(NN); for (let i = 0; i < NN; i++) wat[i] = (i * 7 % 10) / 10;
  const show = v => ArrayBuffer.isView(v) ? v.constructor.name + "[" + Array.from(v).join(",") + "]" : v;
  const rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a.map(show))]); return f(...a); };
  const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, makeHz = () => true;
  const topOf = c => (log.push(["topOf", c]), c % 5 + 1);
  const MKH = { fn: { hand: rec("hand", (ww, wh, m, b, w, g, rt, st, sh, fx, cv, s0, kc, nk, sr, ns, pr, np, out, cells, stt) => { let off = 0;
      for (let k = 0; k < nk; k++) { const n = (kc[k * 5 + 1] * kc[k * 5 + 2]) % 5; out.set([kc[k * 5 + 3] + 2, n, 7 + k, kc[k * 5 + 4] ? 7 + k : 8 + k, 6 + k], k * 5); for (let j = 0; j < n; j++) cells[off++] = k * 100 + j; } }),
    shapeSurface: rec("shapeSurface", (ww, wh, busy, m, fx, b, g, st, rt, sh, s0, out) => { let n = 0; for (let c = 0; c < ww; c++) if (!busy[c] && c % 3 === 0) out[++n] = c; out[0] = n; }) } };
  let HR = null; const H = () => HR, rootSet = rec("rootSet", (h, t, g) => 0), caveBusy = x => false, riverName = q => "water";
  let seedRand = 5; const HNH = { fn: HN, mode: HN ? "act" : "js" }; const handsHz = () => !!HNH.fn; let HANDS = null;
  ${grab(/  const handsOf = [^\n]*\n/)}
  ${LAST}
  return { makeHand, shapeSurface, riverAt, setLevel, villagerAway, ensureRoots, setH: h => { HR = h; }, shape, top };`;
const page2 = (HN, W0) => new Function("HN", "W0", BODY2)(HN, W0);
const run2 = HN => {
  const log = [], out = []; const S = { caves: [], rivers: [] }; const P = page2(HN, { log, S });
  // a level made by hand: none, caves alone, caves with shafts and passages, shafts alone
  const K = [{ x: 2, w: 5, h: 3, deep: 4 }, { x: 9, w: 4, h: 4, deep: 6, pond: true }, { x: 15, w: 6, h: 2, deep: 3 }];
  for (const LV of [{}, { caves: K.slice(0, 1) }, { caves: K, tunnels: { shafts: [{ x: 3, to: 0 }, { x: 11, to: 1 }], passages: [{ from: 0, to: 2 }] } }, { caves: K.slice(1), tunnels: { shafts: [{ x: 1, to: 1 }] } }]) {
    S.caves = [{ x: 0, old: true }]; const r = P.makeHand(LV); out.push(JSON.stringify([r, S.caves]));
  }
  // the land's slopes, round the things kept level
  for (let n = 0; n < 4; n++) {
    Object.assign(S, { trees: Array.from({ length: n + 2 }, (_, i) => ({ x: 1.5 + i * 5.3, tall: i % 2 ? true : undefined })), greats: n ? [{ x: 12.2, half: n }] : [], villages: [{ x0: 3 + n }], lodges: [{ x: 18, w: 3 + n }],
      items: Array.from({ length: n }, (_, i) => ({ x: 4.7 + i * 6 })), start: { x: 20000 + n * 900 }, dams: n % 2 ? [{ at: 7 }] : [] });
    P.top.fill(0); P.shape.fill(3); P.shapeSurface(); out.push(Array.from(P.top).join(",") + "|" + P.shape.reduce((a, b) => a + b, 0));
  }
  // the river at a column; a river's level
  S.rivers = [{ x: 3, w: 2, natural: 9, bank: 4 }, { x: 8, w: 5, natural: 11.5, bank: 6 }, { x: 8.5, w: 1, natural: 3, bank: 1 }];
  S.rivers[1].dam = { logs: 3, river: S.rivers[1] };
  for (let x = -2; x <= 24 + 2; x += 0.25) out.push(x + ":" + S.rivers.indexOf(P.riverAt(x)) + ":" + P.riverAt(x));
  const h = { water_row: (...a) => { log.push(["water_row", JSON.stringify(a)]); return a[0] * 2 + a[1] - a[2] / 4; } };
  for (const R of S.rivers) { P.setLevel(h, R); out.push("level " + R.level); }
  // a villager away in the water
  for (let k = 0; k < 60; k++) { const v = { x: -1.5 + k * 0.45, y: -0.7 + (k * 0.37) % 18, name: "v" + k }; out.push("away " + P.villagerAway(v)); }
  // the roots grown as the gnome goes
  S.rootPlan = Array.from({ length: 14 }, (_, i) => ({ x: i * 1.7, k: i, done: i % 5 === 0 }));
  for (const [hr, built] of [[null, { compiled: true }], [{}, { compiled: true }], [{ roots: () => 0 }, null], [{ roots: () => 0 }, { compiled: false }], [{ roots: () => 0 }, { compiled: true }]]) {
    P.setH(hr); S.built = built; for (const [x0, x1] of [[0, 6], [3, 30], [-5, 2], [0, 30]]) { P.ensureRoots(x0, x1); out.push("roots " + S.rootPlan.map(t => t.done ? 1 : 0).join("")); } }
  return { log: JSON.stringify(log), out: out.join("\n"), n: log.length };
};
const A = run(null), B = run(J.value); let bad = 0;
{ const A2 = run2(null), B2 = run2(J.value);
  for (const k of ["log", "out"]) if (A2[k] !== B2[k]) { bad++; let i = 0; while (A2[k][i] === B2[k][i]) i++; console.log("last:", k, "differs at", i, "\n JS " + A2[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B2[k].slice(Math.max(0, i - 300), i + 300)); }
  console.log("the making's last:", A2.n, "hand-overs,", A2.out.split("\n").length, "answers:", A2.log === B2.log && A2.out === B2.out ? "all the same" : "differ"); }
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("7 plans,", A.n, "hand-overs:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
