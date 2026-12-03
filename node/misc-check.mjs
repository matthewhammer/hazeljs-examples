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
const BODY = `const log = W0.log, WW = 24, WH = 16, NN = WW * WH, S = W0.S, BOT = W0.BOT, LERP = W0.LERP, SKYC = W0.SKYC, mat = W0.mat, bg = W0.bg, wat = W0.wat;
  const AIR = 0, SOIL = 1, GRANITE = 7, B_NONE = 0, B_CAVE = 5, QEPS = 1e-4, VW = 10, VH = 6, modeOf = () => "js", partsBuild = () => null;
  const CLOUD_DEPTHS = [{ par: 0.3, n: 19, w: 3.2, a: 0.7 }, { par: 0.5, n: 34, w: 5, a: 0.86 }, { par: 0.72, n: 37, w: 7.5, a: 1 }];
  const at = (c, r) => r * WW + c, rockAt = i => i >= 0 && i < NN && mat[i] >= SOIL && mat[i] <= GRANITE;
  const wakeNear = (c, r) => log.push(["wake", c, r]);
  const stonesIn = v => Array.from({ length: 1 + (v % 3) }, (_, k) => ({ dx: 0.2 + 0.3 * k, dy: 0.1 * v % 1, rad: 0.13 + 0.01 * k, v: v * 7 + k }));
  const ctx = { calls: [], set strokeStyle(v) { log.push(["strokeStyle", v]); }, set lineWidth(v) { log.push(["lineWidth", v]); }, set lineJoin(v) { log.push(["lineJoin", v]); },
    beginPath() { log.push(["beginPath"]); }, moveTo(x, y) { log.push(["moveTo", x, y]); }, lineTo(x, y) { log.push(["lineTo", x, y]); }, stroke() { log.push(["stroke"]); } };
  const HN = W0.HN; ${SRC}
  MSH.fn = HN; MSH.mode = HN ? "act" : "js";
  return { caveLife, holdRiver, dropStones, lerpOn, lerpOff, tailToggle, skyLightning, skyClouds };`;
const PROGS = [["step", "Misc", "(caveLife = Misc.caveLife, holdRiver = Misc.holdRiver, dropStones = Misc.dropStones, lerpOn = Misc.lerpOn, lerpOff = Misc.lerpOff, tailToggle = Misc.tailToggle)"],
  ["draw", "Misc", "(lightning = Misc.lightning, clouds = Misc.clouds)"]];
const t0 = Date.now(); const HZ = {};
for (const [dir, name, tail] of PROGS) { const pre = fs.readFileSync(new URL(dir + "/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL(dir + "/" + name + ".hz", ROOT), "utf8");
  const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name, text: mod }], tail });
  if (!J || !J.ok || !J.compiled) { console.log(dir, name, "not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); } Object.assign(HZ, J.value); }
console.log("compiled both programs in", Date.now() - t0, "ms");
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
const A = run(null), B = run(HZ); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 400), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 400), i + 300)); }
console.log(A.k, "answers and", A.n, "calls of the page and the canvas:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
