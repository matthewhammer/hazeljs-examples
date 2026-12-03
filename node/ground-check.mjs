// node/ground-check.mjs (^ticket(908), trial): Gnome world's ground, the page's own code (world/app.js between "ground: begin" and
// "ground: end", run here as it is, with the page's groundCol and slopeTri), drawn two ways onto a canvas that writes down every
// call: groundLayerJS (the all-JavaScript app's ground) and Hazel's command buffer (Ground.paint, an action on the world's arrays,
// replayed by replayCalls); every drawing call compared, with its colour, line width and path, for a run of views (tile sizes,
// columns, rows) over a made-up world with every kind of ground, slopes both ways and depths from above the land to past 255 rows
// under it. Also Hazel's table of colours (Ground.colours) against the page's groundCol, every kind at every depth.
// No browser: Node and Hazel's library (a hazel-lib.js built from Hazel's trial/915-cells-speed), so it can run on the laptop.
//   node --stack-size=8000 node/ground-check.mjs <hazel-lib.js> [out.json]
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
if (a < 0 || b < 0) throw new Error("the ground's region not found in world/app.js");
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
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: this.fillStyle, alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: this.strokeStyle, width: this.lineWidth, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: this.fillStyle, alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- a made-up world, the page's sizes: every kind of ground (and air, masonry, timber between), slopes both ways where the
// ground meets air above it, the land's surface as made anywhere from 60 rows above the world's top to 150 rows down it, so
// that a tile's depth runs from far above the land to past 255 rows under it
const WW = 896, WH = 208, NN = WW * WH;
const mat = new Uint8Array(NN), shape = new Uint8Array(NN), surf0 = new Int16Array(WW);
let seed = 12345; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let c = 0; c < WW; c++) surf0[c] = Math.round(45 + 40 * Math.sin(c / 37) + 30 * Math.sin(c / 11)) - (c > 600 && c < 700 ? 110 : 0);
for (let c = 0; c < WW; c++) { const top = Math.max(0, surf0[c] + Math.round(rnd() * 4 - 2));
  for (let r = 0; r < WH; r++) { const i = r * WW + c; if (r < top) { mat[i] = 0; continue; }
    const u = rnd(); mat[i] = u < 0.06 ? 0 : u < 0.08 ? 8 : u < 0.09 ? 9 : 1 + Math.floor(rnd() * 7); } }
for (let r = 1; r < WH; r++) for (let c = 0; c < WW; c++) { const i = r * WW + c; if (mat[i] >= 1 && mat[i] <= 7 && mat[i - WW] === 0 && rnd() < 0.5) shape[i] = rnd() < 0.5 ? 1 : 2; }
shape[5 * WW + 5] = 3;   // (a shape the page draws as its "else": 2's triangle)

// ---- the page's ground, run here: the region's code with the page's names it reads
const make = new Function("Q", "text", "TNOW", "WW", "mat", "shape", "surf0", "at",
  `let ctx = null; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js";   /* (0.0.180: the page's kept choices, here none) */ ${HELPERS}\n${app.slice(a, b)}\nreturn { GRH, groundLayerJS, groundLayer, groundCall, groundView, replayCalls, groundCol, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, mat, shape, surf0, (c, r) => r * WW + c);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Ground.hz", ROOT), "utf8");
// (0.0.381) built as the page builds it: with only the preamble's types the module names (world/app.js preambleFor); the whole preamble had grown near a browser's stack
const k0p = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0p, app.indexOf("\n  }\n", k0p) + 5) + "\nreturn preambleFor;")();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Ground", text: mod }], tail: "(colours = Ground.colours, paint = Ground.paint)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Ground.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 5).map(e => e.message || String(e)) })); process.exitCode = 1; throw new Error("Ground.hz did not build"); }
P.GRH.fn = J.value;
console.log(`Ground.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), colours: null, views: [] };
let bad = 0;
// ---- 1. the colours: Hazel's table against the page's groundCol, every kind at every depth
{ const t = performance.now(); J.value.colours(P.GRH.cols); const ms = performance.now() - t; let differ = 0, first = null;
  for (let m = 1; m <= 7; m++) for (let d = -3; d <= 300; d++) { const k = P.GRH.cols[m * 256 + Math.max(0, Math.min(255, d))], hz = `rgb(${k >> 16},${(k >> 8) & 255},${k & 255})`, js = P.groundCol(m, d);
    if (hz !== js) { differ++; first = first || { m, d, js, hazel: hz }; } }
  result.colours = { kinds: 7, depths: 304, ms: +ms.toFixed(2), differ, first };
  console.log(`the colours: 7 kinds at 304 depths (-3 to 300 rows), made in ${ms.toFixed(1)} ms; that differ from groundCol's: ${differ}${first ? " " + JSON.stringify(first) : ""}`);
  if (differ) bad++; }
// ---- 2. the ground drawn two ways, call by call
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332, 40.96]) for (const [c0, r0] of [[0, 0], [211, 40], [598, 0], [640, 120], [870, 180]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s);
  views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1) }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
// (as the canvas sees a number: Chrome takes a path's points, a rectangle and a line width as 32-bit floats)
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, tiles: 0, same: 0, sameF32: 0, numbers: 0 };
for (const v of views) {
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.groundLayer(v.s, v.c0, v.c1, v.r0, v.r1, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.GRH.at[0];
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  const rects = js.filter(c => c.op === "fillRect").length, slopes = js.filter(c => c.op === "stroke").length;
  result.views.push({ ...v, calls: js.length, rects, slopes, flecks: js.filter(c => c.op === "fill" && c.path.length && c.path[0][0] === "R").reduce((n, c) => n + c.path.length, 0), numbers: P.GRH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} drawing calls in all: the command buffer the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
// ---- 3. a rough time in Node (not the browser's: the runner's job measures those)
const time = (f, n) => { for (let i = 0; i < 30; i++) f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); return (performance.now() - t) / n; };
{ const nul = recorder().g; const noop = () => {}; for (const k of Object.keys(nul)) if (typeof nul[k] === "function") nul[k] = noop;
  class NullPath { rect() {} } globalThis.Path2D = NullPath;
  P.setCtx(nul); const v = { s: 32, c0: 211, c1: 211 + 26, r0: 40, r1: 40 + 15 };
  result.nodeMs = { js: time(() => P.groundLayerJS(v.s, v.c0, v.c1, v.r0, v.r1), 3000), act: time(() => P.groundCall(v.s, v.c0, v.c1, v.r0, v.r1), 3000),
    replay: (() => { const n = P.groundCall(v.s, v.c0, v.c1, v.r0, v.r1), buf = P.GRH.buf.slice(0, n); return time(() => P.replayCalls(buf, n), 3000); })() };
  console.log("rough times in Node, ms a frame of 27 by 16 tiles, the canvas a stub (js: the page's ground; act: Hazel's part alone; replay: the page's replay):", JSON.stringify(result.nodeMs, (kk, vv) => (typeof vv === "number" ? +vv.toFixed(4) : vv))); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `GROUND-CHECK: ${bad} DIFFER` : "GROUND-CHECK: all the same");
process.exitCode = bad ? 1 : 0;   // (not process.exit: into a pipe, it can cut what was written)
