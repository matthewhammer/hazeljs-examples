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
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Hands", text: mod }], tail: "(land = Hands.land, under = Hands.under, rivers = Hands.rivers, gems = Hands.gems, boulders = Hands.boulders, wet = Hands.wet, caverns = Hands.caverns, ponds = Hands.ponds, finder = Hands.finder, dry = Hands.dry)" });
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
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("7 plans,", A.n, "hand-overs:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
