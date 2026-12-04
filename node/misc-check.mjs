// node/misc-check.mjs (2026-12-02; Matthew: "Let's try to convert that code to Hazel, after we categorize it more"): the small game helpers.
// The page's own caveLifeJS, holdRiverJS, dropStonesJS, lerpOnJS, lerpOffJS, tailToggleJS, skyLightningJS and skyCloudsJS (world/app.js, run
// here as they are, with their dispatchers) against the part "misc" (world/step/Misc.hz, world/draw/Misc.hz), on a small world made up here:
// caverns' bats and fish, rivers held at their levels, stones dropped, the frame between two steps for many fractions and jumps, the cat tail
// toggled in every case, a storm's lightning over many frames (Math.random seeded the same both ways), the sky's clouds for three seeds.
// Every answer, every call of the page and the world after each the same both ways.
//   node --stack-size=984 node/misc-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
let CLK = 1000; globalThis.performance = { now: () => CLK };
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const SRC = [grab(/  const caveHash = [^\n]*\n/), grab(/  const seededR = [^\n]*\n/), ...["caveLifeJS", "holdRiverJS", "dropStonesJS", "lerpOnJS", "lerpOffJS", "tailToggleJS", "skyLightningJS", "skyCloudsJS"].map(fn),
  grab(/  const MSH = [\s\S]*?\n  function skyClouds\(\) [^\n]*\n/)].join("");
const BODY = `const camTop = () => 0, log = W0.log, WW = 24, WH = 16, NN = WW * WH, S = W0.S, BOT = W0.BOT, LERP = W0.LERP, SKYC = W0.SKYC, mat = W0.mat, bg = W0.bg, wat = W0.wat;
  const AIR = 0, SOIL = 1, GRANITE = 7, B_NONE = 0, B_CAVE = 5, QEPS = 1e-4, VW = 10, VH = 6, modeOf = () => "js", partsBuild = () => null;
  const surf0 = new Int32Array(24), greatBox = () => ({}), sway = () => 0, ladderTree = () => null, tallBox = () => ({});   // (batch 2's, not used here)
  const CLOUD_DEPTHS = [{ par: 0.3, n: 19, w: 3.2, a: 0.7 }, { par: 0.5, n: 34, w: 5, a: 0.86 }, { par: 0.72, n: 37, w: 7.5, a: 1 }];
  const at = (c, r) => r * WW + c, rockAt = i => i >= 0 && i < NN && mat[i] >= SOIL && mat[i] <= GRANITE;
  const wakeNear = (c, r) => log.push(["wake", c, r]);
  const stonesIn = v => Array.from({ length: 1 + (v % 3) }, (_, k) => ({ dx: 0.2 + 0.3 * k, dy: 0.1 * v % 1, rad: 0.13 + 0.01 * k, v: v * 7 + k }));
  const ctx = { calls: [], set strokeStyle(v) { log.push(["strokeStyle", v]); }, set lineWidth(v) { log.push(["lineWidth", v]); }, set lineJoin(v) { log.push(["lineJoin", v]); },
    beginPath() { log.push(["beginPath"]); }, moveTo(x, y) { log.push(["moveTo", x, y]); }, lineTo(x, y) { log.push(["lineTo", x, y]); }, stroke() { log.push(["stroke"]); } };
  const HN = W0.HN; ${SRC}
  MSH.fn = HN; MSH.mode = HN ? "act" : "js";
  return { caveLife, holdRiver, dropStones, lerpOn, lerpOff, tailToggle, skyLightning, skyClouds };`;
const PROGS = [["step", "Misc", "(hash = Misc.hash, caveLife = Misc.caveLife, holdRiver = Misc.holdRiver, dropStones = Misc.dropStones, lerpOn = Misc.lerpOn, lerpOff = Misc.lerpOff, tailToggle = Misc.tailToggle, perchAt = Misc.perchAt, perchIndex = Misc.perchIndex, treeFields = Misc.treeFields, dropChunk = Misc.dropChunk, dirtyRootsX = Misc.dirtyRootsX, dirtyRootsAt = Misc.dirtyRootsAt, worksGridFrom = Misc.worksGridFrom, workSet = Misc.workSet, hasFinder = Misc.hasFinder)"],
  ["draw", "Misc", "(lightning = Misc.lightning, clouds = Misc.clouds, tailWag = Misc.tailWag, storminess = Misc.storminess, treePush = Misc.treePush, ladderPush = Misc.ladderPush, insideHouse = Misc.insideHouse, treeReach = Misc.treeReach, tileFor = Misc.tileFor)"]];
const t0 = Date.now(); const HZ = {};
for (const [dir, name, tail] of PROGS) { const pre = fs.readFileSync(new URL(dir + "/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL(dir + "/" + name + ".hz", ROOT), "utf8");
  const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name, text: mod }], tail });
  if (!J || !J.ok || !J.compiled) { console.log(dir, name, "not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); } Object.assign(HZ, J.value); }
console.log("compiled both programs in", Date.now() - t0, "ms");
// (0.0.381) the world's chance in Hazel (Misc.hz hash, no longer the page's caveHash called back), against the page's: 50,000 tiles and numbers, to the bit
{ const caveHash = new Function(grab(/  const caveHash = [^\n]*\n/) + "return caveHash;")(); let q = 5, bad = 0, first = null;
  for (let n = 0; n < 50000; n++) { q = (q * 16807) % 2147483647; const i = n < 200 ? n : q % (896 * 208 + 31 * 6), k = n % 60; const a = caveHash(i, k), b = HZ.hash({}, i, k); if (a !== b) { bad++; if (!first) first = [i, k, a, b]; } }
  console.log("hash: 50000 tiles and numbers,", bad ? bad + " DIFFER, first " + JSON.stringify(first) : "all the same"); if (bad) process.exitCode = 1; }
const J = x => JSON.stringify(x, (k, v) => ArrayBuffer.isView(v) ? Array.from(v).join(",") : v);
const run = HN => {
  CLK = 1000; const out = [], log = []; let seed = 7; const keepRandom = Math.random; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    const W = { log, HN, mat: new Uint8Array(384).map((_, i) => (i < 96 ? 0 : (i * 7) % 9)), bg: new Uint8Array(384).map((_, i) => (i % 5 === 0 ? 5 : i % 11 === 0 ? 0 : 2)), wat: new Float32Array(384).map((_, i) => (i % 3) * 0.4),
      S: { seed: 7, g: { x: 5000, y: 6000, face: 1 }, cam: { x: 3, y: 2 }, pebbles: [], tail: null, banner: null }, BOT: { on: false }, LERP: { on: true, g: { x: 4800, y: 6100 }, cx: 3.5, cy: 2.2, last: null },
      SKYC: { list: null, storm: null, seed: -1, drift: 0, at: 0, art: new Map(), flock: null, flockAt: 0, bolt: null } };
    for (let i = 0; i < 384; i += 13) W.mat[i] = 0;
    const P = new Function("W0", BODY)(W);
    // a cavern's life
    for (let id = 0; id < 6; id++) { const C = { id, cells: Array.from({ length: 40 + id * 9 }, (_, k) => 96 + ((k * 37 + id * 11) % 288)) }; const L1 = P.caveLife(C), L2 = P.caveLife(C); out.push("life " + id + " " + J(L1) + (L1 === L2)); }
    // rivers held
    for (const R of [{ x: 2, w: 3, level: 6, natural: 7, bed: [9, 10, 8] }, { x: 10, w: 4, level: 9, natural: 6, bed: [12, 11, 13, 12] }, { x: 20, w: 2, level: 2, natural: 3, bed: [5, 4] }]) { P.holdRiver(R); out.push("river " + J(W.wat)); }
    // stones dropped
    for (const [c, r, v] of [[3, 7, 11], [9, 12, 250], [0, 0, 1]]) { P.dropStones(c, r, v); out.push("pebbles " + J(W.S.pebbles)); }
    // the frame between two steps
    for (const [a, gx, cx, on] of [[0.5, 5000, 3, true], [0, 5000, 3, true], [0.999, 5100, 3.4, true], [1, 5000, 3, true], [NaN, 5000, 3, true], [0.3, 9000, 3, true], [0.3, 5000, 9, true], [0.4, 5000, 3, false], [0.25, 4900, 2.9, true]]) {
      W.S.g = { x: gx, y: 6000, face: 1, extra: "e" }; W.S.cam = { x: cx, y: 2 }; W.LERP.on = on; CLK += 7;
      const k = P.lerpOn(a); out.push("lerpOn " + a + " " + J(k) + " " + J(W.S));
      P.lerpOff(k, a); out.push("lerpOff " + J(W.LERP.last) + " " + J(W.S)); }
    W.S.camFix = true; out.push("camFix " + J(P.lerpOn(0.5))); delete W.S.camFix;
    // the cat tail
    for (const [tail, on, faint] of [[null, false, 0], [{ have: false, on: false }, false, 0], [{ have: true, on: false, meter: 3, fly: 1, lift: 2, flut: 1, rep: 4, x: 1 }, false, 0], [{ have: true, on: true, meter: 3 }, false, 0], [{ have: true, on: false }, true, 0], [{ have: true, on: false }, false, 5]]) {
      W.S.tail = tail; W.BOT.on = on; W.S.faintAt = faint; CLK += 3; P.tailToggle(); out.push("tail " + J(W.S.tail) + " " + J(W.S.banner)); }
    // the storm's lightning, over many frames
    for (let f = 0; f < 3000; f++) { CLK += 16; const st = f < 1500 ? 0.9 : f < 2500 ? 0.5 : 1; P.skyLightning(CLK, 32 + (f % 7), 960, 540, st); if (W.SKYC.bolt && f % 50 === 0) out.push("bolt " + f + " " + J(W.SKYC.bolt)); }
    // the sky's clouds
    for (const sd of [7, 7, 1234, 99]) { W.S.seed = sd; const K = P.skyClouds(); out.push("clouds " + sd + " " + (K === W.SKYC) + " " + J(W.SKYC.list) + J(W.SKYC.storm) + W.SKYC.seed); }
  } finally { Math.random = keepRandom; }
  return { log: J(log), out: out.join("\n"), n: log.length, k: out.length };
};
// (batch 2) the tail's wag, the storm's strength, a great tree's lean and the ladder's with it, a house's door, a tree's reach, the tile size, a
// bird's perch and its index: the page's twins (and their dispatchers) against Misc's, on made-up trees, houses, tails, perches and screens
const line = n => grab(new RegExp("  (const|function) " + n + "\\b[^\\n]*\\n"));
const SRC2 = ["tailWag", "tailWagJS"].map(line).join("") + app.slice(app.indexOf("  const tailWagJS = ") + line("tailWagJS").length).split("\n")[0] + "\n"
  + ["storminess", "storminessJS", "treePush", "treePushJS", "ladderPush", "ladderPushJS", "insideHouse", "insideHouseJS", "treeReach", "treeReachJS", "tileFor", "tileForJS", "perchAt", "perchIndex", "perchIndexJS"].map(line).join("") + fn("perchAtJS");
const BODY2 = `const log = W0.log, S = W0.S, WW = 30, surf0 = Int32Array.from({ length: 30 }, (_, c) => 12 + (c % 5)), MSH = { fn: W0.HN, mode: W0.HN ? "act" : "js" }, miscHz = () => !!MSH.fn;
  const greatBox = G => (log.push(["greatBox", G.x]), { oy: G.foot - 1, h: G.h + 3 }), sway = (sd, k) => Math.sin(sd * 1.7 + W0.t) * k, ladderTree = (c, r) => (log.push(["ladderTree", c, r]), W0.greats.find(G => Math.abs(G.x - c) < 2 && r < G.foot));   // (undefined when none, as the page's)
  const tallBox = t => ({ ox: t.h * 0.3 + 1 }); let perchIxOf = null, perchIx = null;
  const miscOf = () => ({ world: S, greatBox, sway, ladderTree: (c, r) => ladderTree(c, r) || null, tallBox, surf0, out: null });   // (as the page's table)
  ${SRC2}
  return { tailWag, storminess, treePush, ladderPush, insideHouse, treeReach, tileFor, perchAt, perchIndex };`;
const run2 = HN => { const log = [], out = []; const W0 = { log, HN, t: 0, S: { tail: null, rain: 0, g: null, perches: [] },
    greats: [{ x: 5, foot: 14, h: 9, v: 3 }, { x: 20, foot: 15, h: 12, v: 7 }] }; const P = new Function("W0", BODY2)(W0);
  for (const [tail, now] of [[null, 5], [{ wagAt: 100, fly: 0, meter: 0 }, 200], [{ wagAt: 0, fly: 2, meter: 0 }, 900], [{ fly: 0, meter: 60 }, 1234], [{ fly: 0, meter: 10 }, 77777], [{ wagAt: 50, fly: 1, meter: 99 }, 400]]) { W0.S.tail = tail; out.push("wag " + P.tailWag(now)); }
  for (const r of [0, 10, 45, 90, 400, 800, 839, 900]) { W0.S.rain = r; out.push("storm " + P.storminess()); }
  for (const G of W0.greats) for (const hy of [0, 3.5, 8, 12]) { W0.t += 0.3; out.push("push " + P.treePush(G, hy)); }
  for (const [gx, gy, cl] of [[5.2, 10, true], [5.2, 10, false], [20.7, 9.5, 1], [12, 8, true], [21.1, 14.6, true]]) out.push("ladder " + P.ladderPush(gx, gy, cl));
  for (const [g, H0] of [[null, { x: 3, row: 9 }], [{ x: 3500, y: 9100 }, { x: 3, row: 9 }], [{ x: 3500, y: 9100 }, { x: 3, row: 9, small: true }], [{ x: 6000, y: 9000 }, { x: 3, row: 9 }], [{ x: 4900, y: 9340 }, { x: 3, row: 9 }]]) { W0.S.g = g; out.push("inside " + P.insideHouse(H0)); }
  for (const t of [{ tall: true, h: 9, kind: 2 }, { h: 7, kind: 1 }, { h: 7, kind: 3 }, { tall: false, h: 4.5, kind: 1 }]) out.push("reach " + P.treeReach(t));
  for (const [w, h] of [[1920, 1080], [390, 844], [1280, 720], [2560, 1440], [700, 700]]) out.push("tile " + P.tileFor(w, h));
  const H = { graph: { pts: [[3, 10], [3.4, 9.2], [4.1, 8.5]] }, spOy: 6, oy: 12, spH: 7, lean: () => 0.07 };
  const perches = [{ H, i: 0, px: 3 }, { H, i: 2, px: 4 }, { tree: { x: 8, h: 10, kind: 1, grow: 1, seed: 3, alive: true }, fx: 0.1, fy: 0.8, px: 8 }, { tree: { x: 9, h: 6, kind: 2, grow: 0.7, seed: 5, alive: false }, px: 9 }, { tree: { x: 11, h: 6, kind: 2, grow: 0.5, seed: 1, alive: true }, px: 11 }];
  W0.S.perches = perches; for (const pr of perches) { W0.t += 0.2; out.push("perch " + JSON.stringify(P.perchAt(pr)) + " " + P.perchIndex(pr)); } out.push("perch none " + P.perchIndex(null) + " " + P.perchIndex({ other: 1 }));
  return { log: JSON.stringify(log), out: out.join("\n") }; };
const A2 = run2(null), B2 = run2(HZ); let bad2 = 0;
for (const k of ["log", "out"]) if (A2[k] !== B2[k]) { bad2++; let i = 0; while (A2[k][i] === B2[k][i]) i++; console.log("batch 2:", k, "differs at", i, "\n JS " + A2[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B2[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("batch 2:", A2.out.split("\n").length, "answers:", bad2 ? "differ" : "all the same");
// (batch 5, ^ticket(936)) a tree's fields filled in, a patch of roots letting its pictures go, the roots' patches marked to paint again over
// some columns or at a tile, the works' grid from the world's works and a work set, whether the gem finder is had: the page's twins (and
// their dispatchers) against Misc's, on made-up works, items, trees and patches; every answer, every picture let go, the same both ways
const SRC5 = ["workSet", "workSetJS", "worksGridFrom", "worksGridFromJS", "hasFinder", "hasFinderJS", "treeFields", "treeFieldsJS", "dirtyRootsAt", "dirtyRootsAtJS", "dirtyRootsX", "dirtyRootsXJS", "dropChunk", "dropChunkJS"].map(line).join("");
const BODY5 = `const log = W0.log, S = W0.S, WK = W0.WK, RCH = 12, rootChunks = W0.rootChunks, MSH = { fn: W0.HN, mode: W0.HN ? "act" : "js" }, miscHz = () => !!MSH.fn;
  const dropCanvas = cv => log.push(["drop", cv ? cv.id : null]);
  const miscOf = () => ({ world: S, get rootChunks() { return rootChunks; }, get rch() { return RCH; }, get wk() { return WK; }, dropCanvas: cv => dropCanvas(cv), out: null });   // (as the page's table)
  ${SRC5}
  return { workSet, worksGridFrom, hasFinder, treeFields, dirtyRootsAt, dirtyRootsX, dropChunk };`;
const run5 = HN => { const log = [], out = [];
  const patch = k => ({ k, dirty: false, ground: { id: "g" + k }, back: k === "1,0" ? null : { id: "b" + k }, front: { id: "f" + k } });
  const W0 = { log, HN, S: { works: new Map(), items: [] }, WK: new Uint8Array(64), rootChunks: new Map(["0,0", "1,0", "2,1", "-1,0", "3,3"].map(k => [k, patch(k)])) };
  const P = new Function("W0", BODY5)(W0), dirt = () => Array.from(W0.rootChunks.values()).map(ch => ch.dirty ? 1 : 0).join(""), undirty = () => { for (const ch of W0.rootChunks.values()) ch.dirty = false; };
  for (const [i, k] of [[3, "ladder"], [10, "stair"], [3, "stair"], [63, "ladder"], [0, "platform"]]) { P.workSet(i, k); out.push("set " + J(Array.from(W0.S.works)) + " " + W0.WK.join("")); }
  W0.S.works = new Map([[5, "ladder"], [7, "platform"], [40, "ladder"]]); W0.WK.fill(9); P.worksGridFrom(); out.push("grid " + W0.WK.join(""));
  W0.S.works = new Map(); P.worksGridFrom(); out.push("grid none " + W0.WK.join(""));
  for (const items of [[], [{ kind: "finder" }], [{ kind: "finder", taken: true }], [{ kind: "gem", taken: true }, { kind: "finder", taken: 1 }], [{ kind: "finder", taken: 0 }, { kind: "gem" }], [{ taken: true }]]) { W0.S.items = items; out.push("finder " + P.hasFinder()); }
  for (const t of [{}, { keep: 1, fallDir: -1, logs: 3, logsMax: 5, pileSeed: 7, cut: 2, pieces: 4, x: 5 }, { keep: false, fallDir: NaN, logs: undefined, cut: "", pieces: null, alive: true }, { keep: "yes", fallDir: 1, logs: 0.5 }]) { const r = P.treeFields(t); out.push("tree " + J(t) + " " + (r === t)); }
  for (const [c, r] of [[5, 5], [13, 2], [30, 14], [-3, 4], [100, 100], [36, 36], [11.9, 0]]) { undirty(); P.dirtyRootsAt(c, r); out.push("at " + c + "," + r + " " + dirt()); }
  for (const [x0, x1] of [[0, 5], [13, 30], [-20, -1], [40, 50], [-100, 100], [12, 12], [11, 11.5]]) { undirty(); P.dirtyRootsX(x0, x1); out.push("x " + x0 + ".." + x1 + " " + dirt()); }
  for (const k of ["0,0", "1,0"]) { const ch = W0.rootChunks.get(k); P.dropChunk(ch); out.push("drop " + J(ch)); } P.dropChunk(null); P.dropChunk(undefined); out.push("drop none");
  return { log: JSON.stringify(log), out: out.join("\n") }; };
const A5 = run5(null), B5 = run5(HZ); let bad5 = 0;
for (const k of ["log", "out"]) if (A5[k] !== B5[k]) { bad5++; let i = 0; while (A5[k][i] === B5[k][i]) i++; console.log("batch 5:", k, "differs at", i, "\n JS " + A5[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B5[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("batch 5:", A5.out.split("\n").length, "answers:", bad5 ? "differ" : "all the same");
const A = run(null), B = run(HZ); let bad = bad2 + bad5;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 400), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 400), i + 300)); }
console.log(A.k, "answers and", A.n, "calls of the page and the canvas:", bad ? bad + " differ" : "all the same");
process.exit(bad || process.exitCode ? 1 : 0);
