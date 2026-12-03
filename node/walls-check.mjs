// node/walls-check.mjs (^ticket(908), 0.0.182): Gnome world's walls, the page's own code (world/app.js between "walls: begin" and
// "walls: end", run here as it is, with the ground's replayCalls), drawn two ways onto a canvas that writes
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
const wa = app.indexOf("// ---- walls: begin"), wb = app.indexOf("// ---- walls: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the walls' region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");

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

// ---- a made-up world: rooms of plaster and wood, stairs, caves, masonry and timber among the ground and the air
const WW = 500, WH = 150, NN = WW * WH;
const mat = new Uint8Array(NN), bg = new Uint8Array(NN), shape = new Uint8Array(NN), surf0 = new Int16Array(WW);
let seed = 777; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let i = 0; i < NN; i++) { const u = rnd(); mat[i] = u < 0.45 ? 0 : u < 0.55 ? 8 : u < 0.62 ? 9 : 1 + Math.floor(rnd() * 7); if (mat[i] === 0) bg[i] = Math.floor(rnd() * 6); else if (rnd() < 0.1) bg[i] = Math.floor(rnd() * 6); }
// (the pictures the page keeps, as a stand-in that says which: its kind and look)
const tex = (kind, v) => ({ key: kind + ":" + v });
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "bg", "surf0", "at", "tex",
  `let ctx = null; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { WLH, wallsLayerJS, wallsLayer, wallsCall, replayCalls, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, bg, surf0, (c, r) => r * WW + c, tex);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Walls.hz", ROOT), "utf8");
// (0.0.381) built as the page builds it: with only the preamble's types the module names (world/app.js preambleFor); the whole preamble had grown near a browser's stack
const k0p = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0p, app.indexOf("\n  }\n", k0p) + 5) + "\nreturn preambleFor;")();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Walls", text: mod }], tail: "(paint = Walls.paint)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Walls.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 5).map(e => e.message || String(e)) })); process.exit(1); }
P.WLH.fn = J.value;
console.log(`Walls.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332, 40.96]) for (const [c0, r0] of [[0, 0], [123, 37], [300, 80], [460, 120]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s);
  views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1) }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, kinds: {} };
for (const v of views) {
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.wallsLayer(v.s, v.c0, v.c1, v.r0, v.r1, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.WLH.at[0];
  for (const c of js) { const k = c.img.split(":")[0]; tally.kinds[k] = (tally.kinds[k] || 0) + 1; }
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.WLH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} pictures placed in all (by kind ${JSON.stringify(tally.kinds)}): the command buffer the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
const time = (f, n) => { for (let i = 0; i < 30; i++) f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); return (performance.now() - t) / n; };
{ const nul = recorder().g; const noop = () => {}; for (const k of Object.keys(nul)) if (typeof nul[k] === "function") nul[k] = noop;
  P.setCtx(nul); const v = { s: 32, c0: 123, c1: 123 + 41, r0: 37, r1: 37 + 24 };
  result.nodeMs = { js: time(() => P.wallsLayerJS(v.s, v.c0, v.c1, v.r0, v.r1), 2000), act: time(() => P.wallsCall(v.s, v.c0, v.c1, v.r0, v.r1), 2000) };
  console.log("rough times in Node, ms a frame of 42 by 25 tiles, the canvas a stub (js: the page's walls; act: Hazel's part alone):", JSON.stringify(result.nodeMs, (kk, vv) => (typeof vv === "number" ? +vv.toFixed(4) : vv))); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `WALLS-CHECK: ${bad} DIFFER` : "WALLS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
