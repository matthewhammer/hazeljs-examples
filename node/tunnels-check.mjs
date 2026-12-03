// node/tunnels-check.mjs (^ticket(908), 0.0.183): Gnome world's tunnels, the page's own code (world/app.js between "tunnels: begin"
// and "tunnels: end", run here as it is, with the ground's replayCalls), drawn two ways onto a canvas that writes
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
const wa = app.indexOf("// ---- tunnels: begin"), wb = app.indexOf("// ---- tunnels: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the tunnels' region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");
const BACK = [grab(/const backCol = d => [^\n]*\n/)].join("");

// ---- a canvas that writes down what is drawn: each fill, fillRect and stroke, with its path, colour, opacity and line width
class Path2DRec { constructor() { this.ops = []; } rect(...args) { this.ops.push(["R", ...args]); } }
globalThis.Path2D = Path2DRec;
function recorder() {
  const log = []; let path = [];
  const g = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, plain: false,
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); },
    drawImage(img, x, y) { log.push({ op: "drawImage", img: img && img.key, x, y, alpha: this.globalAlpha }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: this.fillStyle, alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: this.strokeStyle, width: this.lineWidth, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: this.fillStyle, alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- a made-up world: tunnels dug under a wavy land, at every depth, among ground, masonry and open air
const WW = 500, WH = 320, NN = WW * WH;
const mat = new Uint8Array(NN), bg = new Uint8Array(NN), shape = new Uint8Array(NN), surf0 = new Int16Array(WW);
let seed = 991; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let c = 0; c < WW; c++) surf0[c] = Math.round(30 + 12 * Math.sin(c / 19));
for (let c = 0; c < WW; c++) for (let r = 0; r < WH; r++) { const i = r * WW + c; mat[i] = r >= surf0[c] ? 1 + Math.floor(rnd() * 7) : 0; if (rnd() < 0.03 && r > surf0[c]) mat[i] = 8; }
for (let k = 0; k < 700; k++) { let c = Math.floor(rnd() * WW), r = surf0[c] + Math.floor(rnd() * 290);
  for (let n = 0; n < 12; n++) { if (c >= 0 && c < WW && r >= 0 && r < WH) { const i = r * WW + c; mat[i] = 0; bg[i] = rnd() < 0.9 ? 1 : 2; } if (rnd() < 0.6) c += rnd() < 0.5 ? 1 : -1; else r += rnd() < 0.5 ? 1 : -1; } }
// (the page's other parts the tunnels call, as stand-ins that write themselves into the record: the roots behind the wall, the
// works; the edges' shading pictures, by name)
let LOG = null;
const edges = () => ({ top: { key: "edge:top" }, left: { key: "edge:left" }, right: { key: "edge:right" } });
const drawRootChunks = (...a) => { LOG.push({ op: "roots", a }); }, tex = (k, v) => ({ key: k + ":" + v });
// (2026-12-02) the works, ladders and frames on dug tiles, by tile (the page's WK), drawn by the page's own drawWorks one way and by Tunnels.hz the other
const WK = new Uint8Array(NN); for (let i = 0; i < NN; i++) if (mat[i] === 0 && bg[i] === 1 && rnd() < 0.35) WK[i] = rnd() < 0.5 ? 1 : 2;
const WORKS = (() => { const k = app.indexOf("  function drawWorks("); return app.slice(k, app.indexOf("\n  }\n", k) + 5); })();
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "bg", "surf0", "at", "inside", "tex", "edges", "drawRootChunks", "WK",
  `let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}\n${WORKS}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { TNH, tunnelsLayerJS, tunnelsLayer, tunnelsCall, backCol, replayCalls, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, bg, surf0, (c, r) => r * WW + c, (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, tex, edges, drawRootChunks, WK);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Tunnels.hz", ROOT), "utf8");
// (0.0.381) built as the page builds it: with only the preamble's types the module names (world/app.js preambleFor); the whole preamble had grown near a browser's stack
const k0p = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0p, app.indexOf("\n  }\n", k0p) + 5) + "\nreturn preambleFor;")();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Tunnels", text: mod }], tail: "(colours = Tunnels.colours, paint = Tunnels.paint)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Tunnels.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 5).map(e => e.message || String(e)) })); process.exit(1); }
P.TNH.fn = J.value; J.value.colours(P.TNH.cols);
console.log(`Tunnels.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
// ---- 1. the back walls' colours: Hazel's table against the page's backCol, every depth
{ let differ = 0, first = null; for (let d = -3; d <= 300; d++) { const k = P.TNH.cols[Math.max(0, Math.min(255, d))], hz = `rgb(${k >> 16},${(k >> 8) & 255},${k & 255})`, js = P.backCol(d); if (hz !== js) { differ++; first = first || { d, js, hazel: hz }; } }
  console.log(`the back walls' colours at 304 depths (-3 to 300 rows): that differ from backCol's: ${differ}${first ? " " + JSON.stringify(first) : ""}`); if (differ) bad++; result.colours = { differ, first }; }
// ---- 2. the tunnels drawn two ways, call by call
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332, 40.96]) for (const [c0, r0] of [[0, 20], [123, 60], [300, 150], [440, 260]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s);
  views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1) }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, walls: 0, edges: 0, floors: 0 };
for (const v of views) {
  const draw = mode => { const r = recorder(); LOG = r.log; P.setCtx(r.g); P.tunnelsLayer(v.s, v.c0, v.c1, v.r0, v.r1, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.TNH.at[0];
  tally.walls += js.filter(c => c.op === "fillRect" && /^rgb\(/.test(c.fill)).length; tally.edges += js.filter(c => c.op === "drawImage").length; tally.floors += js.filter(c => c.op === "fillRect" && /^rgba/.test(c.fill)).length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.TNH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.walls} back walls, ${tally.edges} edges' pictures, ${tally.floors} floors lit, and the page's roots and works between, in their places): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
const time = (f, n) => { for (let i = 0; i < 30; i++) f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); return (performance.now() - t) / n; };
{ const nul = recorder().g; const noop = () => {}; for (const k of Object.keys(nul)) if (typeof nul[k] === "function") nul[k] = noop; LOG = [];
  P.setCtx(nul); const v = { s: 32, c0: 123, c1: 123 + 41, r0: 60, r1: 60 + 24 };
  result.nodeMs = { js: time(() => { LOG.length = 0; P.tunnelsLayerJS(v.s, v.c0, v.c1, v.r0, v.r1); }, 2000), act: time(() => P.tunnelsCall(v.s, v.c0, v.c1, v.r0, v.r1), 2000) };
  console.log("rough times in Node, ms a frame of 42 by 25 tiles, the canvas a stub:", JSON.stringify(result.nodeMs, (kk, vv) => (typeof vv === "number" ? +vv.toFixed(4) : vv))); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `TUNNELS-CHECK: ${bad} DIFFER` : "TUNNELS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
