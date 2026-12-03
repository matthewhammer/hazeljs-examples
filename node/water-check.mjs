// node/water-check.mjs (^ticket(908), 0.0.181): Gnome world's water in the open, the page's own code (world/app.js between "open
// water: begin" and "open water: end", run here as it is, with the ground's replayCalls), drawn two ways onto a canvas that writes
// down every call: waterLayerJS (the all-JavaScript app's water) and Hazel's command buffer (OpenWater.paint, an action on the
// world's arrays, replayed by replayCalls); every drawing call compared, with its colour, line width, path and clip, for a run of
// views (tile sizes, places, winds, clocks) over a made-up world with rivers, pools, slopes beside water, full and part-full tiles.
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/water-check.mjs <hazel-lib.js> [out.json]
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const LIB = process.argv[2], OUT = process.argv[3] || null;
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(LIB));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const a = app.indexOf("// ---- ground: begin"), b = app.indexOf("// ---- ground: end");
const wa = app.indexOf("// ---- open water: begin"), wb = app.indexOf("// ---- open water: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the water's region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");

// ---- a canvas that writes down what is drawn: each fill, fillRect and stroke, with its path, colour, opacity and line width
class Path2DRec { constructor() { this.ops = []; } rect(...args) { this.ops.push(["R", ...args]); } }
globalThis.Path2D = Path2DRec;
function recorder() {
  const log = []; let path = [];
  const g = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, plain: false,
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: this.fillStyle, alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: this.strokeStyle, width: this.lineWidth, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: this.fillStyle, alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- a made-up world: ground under a wavy land, with slopes, and water: a river's channel full, pools part full, the air over
// water dry, a slope beside water and under a full tile
const WW = 600, WH = 160, NN = WW * WH;
const mat = new Uint8Array(NN), shape = new Uint8Array(NN), wat = new Float32Array(NN), surf0 = new Int16Array(WW);
let seed = 4242; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let c = 0; c < WW; c++) surf0[c] = Math.round(60 + 18 * Math.sin(c / 23) + 9 * Math.sin(c / 7));
for (let c = 0; c < WW; c++) for (let r = 0; r < WH; r++) { const i = r * WW + c; mat[i] = r >= surf0[c] ? 1 + Math.floor(rnd() * 7) : 0; }
for (let c = 0; c < WW; c++) { const r = surf0[c], i = r * WW + c; if (r < WH && rnd() < 0.35) shape[i] = rnd() < 0.5 ? 1 : 2; }
// (rivers: channels cut 3 to 6 deep, filled to a level; pools in caves: part-full rows; scattered damp air tiles)
for (let k = 0; k < 14; k++) { const x = Math.floor(rnd() * (WW - 20)), w = 3 + Math.floor(rnd() * 12), d = 3 + Math.floor(rnd() * 4), lvl = rnd();
  for (let c = x; c < x + w; c++) { const s0 = surf0[c]; for (let r = s0; r < s0 + d && r < WH; r++) { const i = r * WW + c; mat[i] = 0; shape[i] = 0; wat[i] = r === s0 ? lvl : 1; } } }
for (let k = 0; k < 30; k++) { const x = Math.floor(rnd() * WW), y = 90 + Math.floor(rnd() * 60), w = 2 + Math.floor(rnd() * 8);
  for (let c = x; c < Math.min(WW, x + w); c++) { const i = y * WW + c; mat[i] = 0; shape[i] = 0; wat[i] = Math.fround(rnd()); if (y + 1 < WH) { mat[i + WW] = 0; wat[i + WW] = 1; } } }
for (let k = 0; k < 400; k++) { const i = Math.floor(rnd() * NN); if (mat[i] === 0) wat[i] = Math.fround(rnd() * 0.06); }

// ---- the page's water, run here: the regions' code with the page's names they read
const S = { windNow: 0 };
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "wat", "surf0", "at", "inside", "S",
  `let ctx = null; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { WAH, waterLayerJS, waterLayer, wetCall, wetView, replayCalls, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, wat, surf0, (c, r) => r * WW + c,
  (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, S);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/OpenWater.hz", ROOT), "utf8");
// (0.0.381) built as the page builds it: with only the preamble's types the module names (world/app.js preambleFor); the whole preamble had grown near a browser's stack
const k0p = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0p, app.indexOf("\n  }\n", k0p) + 5) + "\nreturn preambleFor;")();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "OpenWater", text: mod }], tail: "(paint = OpenWater.paint)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("OpenWater.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 5).map(e => e.message || String(e)) })); process.exit(1); }
P.WAH.fn = J.value;
console.log(`OpenWater.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, r0] of [[0, 40], [150, 50], [300, 85], [460, 100]]) for (const [wind, now] of [[0, 1000], [0.5, 123456.7], [-1.0, 98765.4], [1.3, 5555.5]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s);
  views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1), wind, now }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, wedges: 0, surfaces: 0, fulls: 0, caps: 0 };
for (const v of views) {
  S.windNow = v.wind;
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.waterLayer(v.s, v.c0, v.c1, v.r0, v.r1, v.now, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.WAH.at[0];
  tally.wedges += js.filter(c => c.op === "clip").length; tally.surfaces += js.filter(c => c.op === "stroke").length;
  tally.caps += js.filter(c => c.op === "stroke" && /255,255,255/.test(c.line)).length; tally.fulls += js.filter(c => c.op === "fillRect").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.WAH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} drawing calls in all (${tally.wedges} slopes' wedges, ${tally.surfaces} surfaces of which ${tally.caps} white-capped, ${tally.fulls} rectangles): the command buffer the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
const time = (f, n) => { for (let i = 0; i < 30; i++) f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); return (performance.now() - t) / n; };
{ const nul = recorder().g; const noop = () => {}; for (const k of Object.keys(nul)) if (typeof nul[k] === "function") nul[k] = noop;
  P.setCtx(nul); const v = { s: 32, c0: 150, c1: 150 + 41, r0: 50, r1: 50 + 24, now: 1000 }; S.windNow = 0.5;
  result.nodeMs = { js: time(() => P.waterLayerJS(v.s, v.c0, v.c1, v.r0, v.r1, v.now), 2000), act: time(() => P.wetCall(v.s, v.c0, v.c1, v.r0, v.r1, v.now), 2000) };
  console.log("rough times in Node, ms a frame of 42 by 25 tiles, the canvas a stub (js: the page's water; act: Hazel's part alone):", JSON.stringify(result.nodeMs, (kk, vv) => (typeof vv === "number" ? +vv.toFixed(4) : vv))); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `WATER-CHECK: ${bad} DIFFER` : "WATER-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
