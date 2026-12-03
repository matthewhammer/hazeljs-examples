// node/surface-check.mjs (^ticket(908), 0.0.184): Gnome world's land top, the page's own code (world/app.js between "surface: begin"
// and "surface: end", run here as it is, with the ground's replayCalls), drawn two ways onto a canvas that writes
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
const wa = app.indexOf("// ---- surface: begin"), wb = app.indexOf("// ---- surface: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the surface's region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hyp = [^\n]*\n/), grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");
const BACK = [grab(/const GEMS = [^\n]*\n/), grab(/const poly = [^\n]*\n/), grab(/function taper\(c, p0, p1, p2, w0, w1, fill\) \{[\s\S]*?\n  \}\n/)].join("");

// ---- a canvas that writes down what is drawn: each fill, fillRect and stroke, with its path, colour, opacity and line width
class Path2DRec { constructor() { this.ops = []; } rect(...args) { this.ops.push(["R", ...args]); } }
globalThis.Path2D = Path2DRec;
// (a colour as the canvas takes it: #rrggbb and rgb(r,g,b) the same)
const col = c => { if (typeof c !== "string") return c; const m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); return m ? `rgb(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)})` : c; };
function recorder() {
  const log = []; let path = [];
  const g = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, plain: false,
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, quadraticCurveTo(a, b, x, y) { path.push(["Q", a, b, x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); },
    drawImage(img, x, y) { log.push({ op: "drawImage", img: img && img.key, x, y, alpha: this.globalAlpha }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: col(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: col(this.strokeStyle), width: this.lineWidth, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- a made-up world: a wavy land of every surface ground, slopes both ways, roots under them, damp tiles, gems, stones, a tile being dug
const WW = 400, WH = 120, NN = WW * WH;
const mat = new Uint8Array(NN), bg = new Uint8Array(NN), shape = new Uint8Array(NN), root = new Uint8Array(NN), gem = new Uint8Array(NN), stone = new Uint8Array(NN), wat = new Float32Array(NN);
const surf0 = new Int16Array(WW), top = new Int16Array(WW), PORES = new Float32Array(10);
PORES[1] = 0.45; PORES[2] = 0.25; PORES[3] = 0.55; PORES[4] = 0.15; PORES[5] = 0.05;
let seed = 4321; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let c = 0; c < WW; c++) { surf0[c] = Math.round(40 + 10 * Math.sin(c / 13) + 4 * Math.sin(c / 3)); top[c] = surf0[c] + (rnd() < 0.15 ? 1 : 0); }
for (let c = 0; c < WW; c++) for (let r = 0; r < WH; r++) { const i = r * WW + c; if (r < top[c]) continue;
  mat[i] = r === top[c] ? 1 + Math.floor(rnd() * 5) : 1 + Math.floor(rnd() * 7);
  if (r === top[c] && rnd() < 0.35) shape[i] = rnd() < 0.5 ? 1 : 2; if (rnd() < 0.3) root[i] = Math.floor(rnd() * 4);
  if (rnd() < 0.4) wat[i] = Math.fround(rnd() < 0.2 ? 0.96 + rnd() * 0.04 : rnd()); if (rnd() < 0.02) gem[i] = 1 + Math.floor(rnd() * 5); if (rnd() < 0.02) stone[i] = 1 + Math.floor(rnd() * 3); }
let LOG = null;
const stoneTile = v => ({ key: "stone:" + v }), digSteps = (m, r, tool) => 6 + m;
const S = { windNow: 0, frame: 0 };
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "bg", "root", "gem", "stone", "wat", "PORES", "top", "surf0", "at", "inside", "stoneTile", "digSteps", "S",
  `let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { SFH, surfaceLayerJS, surfaceLayer, surfaceCall, topsoilCol, replayCalls, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, bg, root, gem, stone, wat, PORES, top, surf0, (c, r) => r * WW + c, (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, stoneTile, digSteps, S);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Surface.hz", ROOT), "utf8");
// (0.0.381) built as the page builds it: with only the preamble's types the module names (world/app.js preambleFor); the whole preamble had grown near a browser's stack
const k0p = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0p, app.indexOf("\n  }\n", k0p) + 5) + "\nreturn preambleFor;")();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Surface", text: mod }], tail: "(paint = Surface.paint)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Surface.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.SFH.fn = J.value;
console.log(`Surface.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, r0] of [[0, 25], [130, 30], [270, 28]]) for (const [wind, now, frame, dig] of [[0, 1000, 0, null], [0.6, 123456.7, 160, [0.5, 3]], [-1.2, 8765.4, 1777, [1, 9]]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s), c1 = Math.min(WW - 1, c0 + VW + 1);
  views.push({ s, c0, c1, r0, r1: Math.min(WH - 1, r0 + VH + 1), wind, now, frame, dig: dig ? { c: c0 + 5, f: dig } : null }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0 };
for (const v of views) {
  S.windNow = v.wind; S.frame = v.frame;
  const dc = v.dig ? v.dig.c : -1, dr = v.dig ? top[dc] : -1, g = v.dig ? { dt: v.dig.f[1], dc, dr, tool: 1 } : { dt: 0, dc: -1, dr: -1, tool: 0 };
  const draw = mode => { const r = recorder(); LOG = r.log; P.setCtx(r.g); P.surfaceLayer(v.s, v.c0, v.c1, v.r0, v.r1, v.now, g, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.SFH.at[0];
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify({ s: v.s, c0: v.c0, wind: v.wind }), JSON.stringify(firstDiff(js, act)).slice(0, 1200)); }
  result.views.push({ s: v.s, c0: v.c0, wind: v.wind, calls: js.length, numbers: P.SFH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} drawing calls in all: the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
const time = (f, n) => { for (let i = 0; i < 30; i++) f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); return (performance.now() - t) / n; };
{ const nul = recorder().g; const noop = () => {}; for (const k of Object.keys(nul)) if (typeof nul[k] === "function") nul[k] = noop; LOG = [];
  P.setCtx(nul); const v = { s: 32, c0: 130, c1: 130 + 41, r0: 30, r1: 30 + 24 }, g = { dt: 0, dc: -1, dr: -1, tool: 0 }; S.windNow = 0.5;
  result.nodeMs = { js: time(() => P.surfaceLayerJS(v.s, v.c0, v.c1, v.r0, v.r1, 1000, g), 1000), act: time(() => P.surfaceCall(v.s, v.c0, v.c1, v.r0, v.r1, 1000, g), 1000) };
  console.log("rough times in Node, ms a frame of 42 by 25 tiles, the canvas a stub:", JSON.stringify(result.nodeMs, (kk, vv) => (typeof vv === "number" ? +vv.toFixed(4) : vv))); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `SURFACE-CHECK: ${bad} DIFFER` : "SURFACE-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
