// node/build-check.mjs (2026-12-02; Matthew: "world build next"): the world's making in its order. The page's own buildJS (world/app.js, run
// here as it is) against world/make/Build.hz build: every function it calls written down (each answering from what it is given), the
// rules' plan with places of every kind, worlds of the first level and hand-made ones (a house or none, a water table or none, lowered),
// the rules compiled or not: every call in its order, its arguments, and the world after (its state, the ground's tables, its tiles) the
// same both ways.
//   node --stack-size=984 node/build-check.mjs <hazel-lib.js>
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
let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock }, configurable: true, writable: true });
const NAMES = ["makeLand", "landJS", "makeUnder", "underJS", "makeRivers", "riversJS", "setLevel", "plantRiver", "village", "placeGood", "greatTree", "planSmall", "shapeSurface", "makeSquirrels", "buildTreeMask", "makeVillagers",
  "makeWild", "makeBunnies", "rootPlan", "makeCaverns", "cavernsJS", "makeGems", "gemsJS", "stonesJS", "makeBoulders", "bouldersJS", "makeWet", "wetJS", "makePonds", "pondsJS", "superSpotJS", "placeGear", "makeFinder", "finderJS",
  "handMade", "holdRiver", "wakeAll", "makeDry", "dryJS", "gemCountJS", "placeHearts", "hushTalk"];
const BODY = `const log = W0.log, S = W0.S, WW = 40, WH = 30, NN = WW * WH, AIR = 0, B_NONE = 0, LEVELS = W0.LEVELS;
  const mat = new Uint8Array(NN), wat = new Float32Array(NN), bg = new Uint8Array(NN), fix = new Uint8Array(NN), gem = new Uint8Array(NN), root = new Uint8Array(NN), stone = new Uint8Array(NN), shape = new Uint8Array(NN), CAVE = new Uint8Array(NN), WK = new Uint8Array(8);
  const surf0 = new Int32Array(WW).map((_, c) => 8 + (c % 6)), top = new Int16Array(WW);
  const PORES = new Float32Array(10), FLOW = new Float32Array(10), CLING = new Float32Array(10), DIG = new Uint8Array(10), COLOR = [], NAME = [], DIGT = new Uint8Array(4 * 10 * 3);
  mat.fill(3); wat.fill(0.5); root.fill(1); WK.fill(2);
  const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && r >= 0 && c < WW && r < WH;
  const rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a, (k, v) => ArrayBuffer.isView(v) ? "arr" : v)]); return f ? f(...a) : undefined; };
  const R = n => ({ x: 4 + n * 9, w: 3, name: "R" + n, level: 9 });
  ${NAMES.map(n => `const ${n} = rec("${n}"` + (({ makeRivers: ", qs => qs.map((q, i) => R(i))", riversJS: ", qs => qs.map((q, i) => R(i))", makeCaverns: ", () => [{ cv: 1 }]", cavernsJS: ", () => [{ cv: 2 }]", makeBoulders: ", q => q.map(x => ({ c: x.x }))", bouldersJS: ", q => q.map(x => ({ c: x.x }))", superSpotJS: ", () => 333", makeFinder: ", () => W0.noFinder ? null : { c: 3, r: 11 }", finderJS: ", () => W0.noFinder ? null : { c: 4, r: 12 }", makeDry: ", () => [5, 6]", dryJS: ", () => [7]", gemCountJS: ", () => 42", greatTree: ", (h, q) => S.greats.push({ x: q.x, h: q.h, kind: q.kind })", village: ", (h, q, w) => S.villages.push({ x0: q.x, x1: q.x + 5, which: w })", setLevel: ", (h, R) => { R.level += 1; }",
    makeLand: ", p => mat.fill(3, 15 * WW)", landJS: ", p => mat.fill(3, 15 * WW)",
    placeGood: ", hand => S.items.push({ kind: 'good', x: 3.5, y: 20.2, taken: false }, { kind: 'coin', x: 6.2, y: 4, taken: false }, { kind: 7, x: 9.9, y: 16.0 }, { kind: 'gem', x: 12, y: 15.5 }, { kind: 'heart', x: 39.9, y: 29.9 }, { kind: 'x', x: -1, y: 20 })" })[n] || "") + `);`).join(" ")}
  const MKH = { fn: { stones: rec("Hz.stones"), superSpot: rec("Hz.superSpot", () => 444), gemCount: rec("Hz.gemCount", () => 41) } }; const makeHz = () => W0.make;
  const levelOf = k => (log.push(["levelOf", k]), LEVELS[k] || null), _low = 0;
  ${grab(/  const lowered = [^\n]*\n/)}
  const riverAt = x => (log.push(["riverAt", x]), S.rivers.find(R => x >= R.x - 0.5 && x < R.x + R.w + 0.5) || null);
  const treeFields = t => { t.keep = false; t.fallDir = 0; return t; }, topOf = c => surf0[c] - (c % 3), vortexOf = (LV, js) => (log.push(["vortexOf", !!js]), LV.vortex ? (LV.vortex.to === "2" ? null : { to: LV.vortex.to, seed: LV.seed }) : { v: LV.name || "none" }), catTreeMask = () => log.push(["catTreeMask"]);
  const rootChunks = new Map([[1, 2]]); let seedRand = 0, sweep = -1, wetFrom = 9;
  const digOK = () => String(S.level || "1") === "1";   // (2026-12-05: the page's rule, digging in the first level only; buildJS leaves out what is buried where there is none)
  const BLD = { fn: BD, mode: BD ? "act" : "js" }; const buildHz = () => !!BLD.fn; let BUILDS = null;
  ${grab(/  const buildsOf = [^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}${fn("buriedOut")}${grab(/  function portalsOf[^\n]*\n/)}${grab(/  function build\(h, seed\) [^\n]*\n/)}${fn("buildJS")}
  return { build, state: () => JSON.stringify({ S, seedRand, sweep, wetFrom, PORES: [...PORES], FLOW: [...FLOW], CLING: [...CLING], DIG: [...DIG], COLOR, NAME, DIGT: [...DIGT], top: [...top], WK: [...WK], rc: rootChunks.size,
    tiles: [mat, wat, bg, fix, gem, stone, shape, CAVE].map(a => a.reduce((x, y) => x + y, 0)), root: [...root].join("") }) };`;
const page = (BD, W0) => new Function("BD", "W0", BODY)(BD, W0);
const pre = fs.readFileSync(new URL("make/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("make/Build.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Build", text: mod }], tail: "(build = Build.build)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const plan = seed => ({ seed, surface: [1], table: [2], places: [10, 11, 12, 13, 14, 14, 15, 15, 20, 21, 30, 31, 40, 41, 42, 43, 44, 45, 50, 50, 50, 99].map((kind, i) => ({ kind, x: 2 + i * 1.5 | 0, y: 12 + (i % 4), w: 2 + (i % 3), h: 6 + i, v: i % 5 })) });
const rules = (log, withDig) => ({ plan: s => (log.push(["h.plan", s]), plan(s)), ground: k => (log.push(["h.ground", k]), { pores: k * 7, flow: k * 11, cling: k * 3, dig: k % 4, color: 0x123456 * (k + 1) % 0xffffff, name: "kind" + k }),
  ...(withDig ? { dig_steps: (k, r, t) => (log.push(["h.dig", k, r, t]), (k + r + t) % 7) } : {}), styles: ["st"] });
const LEVELS = { "1": { name: "Home", v: 1 }, "2": { name: "Sky", lower: 2.6, house: { x: 7, deep: 3 }, table: 15 }, "3": { name: "Plain", natural: true, portals: [{ to: "1" }, { to: "2" }] }, "4": { name: "Low", lower: 0, table: 0 } };
const run = BD => { clock = 0;
  const out = [];
  for (const [lvl, make, withDig, compiled, noFinder] of [["1", true, true, false, false], ["1", false, false, true, true], ["2", true, true, true, false], ["3", false, true, false, false], ["4", true, false, false, true], ["9", true, true, false, false]]) {
    clock += 100; const log = []; const S = { level: lvl, seed: 5, frame: 77, cam: { set: true }, rivers: [], built: compiled ? { compiled: true } : null, items: [], greats: [], villages: [] };
    const W = { log, S, LEVELS, make, noFinder }, P = page(BD, W);
    P.build(rules(log, withDig), 5 + out.length);
    out.push(JSON.stringify(log), P.state());
  }
  return out;
};
const A = run(null), B = run(J.value); let bad = 0;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; let k = 0; while (A[i][k] === B[i][k]) k++; if (bad < 4) console.log("world", i >> 1, i % 2 ? "state" : "calls", "differs at", k, "\n JS " + A[i].slice(Math.max(0, k - 300), k + 300) + "\n HZ " + B[i].slice(Math.max(0, k - 300), k + 300)); }
console.log("6 worlds made,", A.filter((_, i) => i % 2 === 0).map(x => JSON.parse(x).length).join("+"), "calls; things left out as buried or diggers':", A.filter((_, i) => i % 2).map(x => JSON.parse(x).S.dropIdx.join(",") || "none").join(" / "), "; portals:", A.filter((_, i) => i % 2).map(x => (JSON.parse(x).S.portals || []).length).join("+"), ";", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
