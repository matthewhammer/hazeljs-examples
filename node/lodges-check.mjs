// node/lodges-check.mjs (^ticket(908), 0.0.187): Gnome world's beavers' lodges and dams, the page's own code (world/app.js
// between "lodges: begin" and "lodges: end", run here as it is, with the ground's replayCalls), drawn two ways onto a canvas that
// writes down every call: lodgesLayerJS (the all-JavaScript app's) and Hazel's command buffer (Lodges.paint, replayed by
// replayCalls); every drawing call compared, with its colour, opacity, line width and path, and each lodge the page's painter is
// asked for, for a run of views (tile sizes, places) over a made-up world of rivers with lodges and dams, the water at levels
// from low to over the dam. No browser: Node and Hazel's library.
//   node --stack-size=8000 node/lodges-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- lodges: begin"), wb = app.indexOf("// ---- lodges: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the lodges' region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), grab(/const hexRGB = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");
const BACK = [grab(/const F_LADDER = 1[^\n]*\n/)].join("");

// ---- a canvas that writes down what is drawn: each fill, fillRect and stroke, with its path, colour, opacity and line width
class Path2DRec { constructor() { this.ops = []; } rect(...args) { this.ops.push(["R", ...args]); } }
globalThis.Path2D = Path2DRec;
// (a colour as the canvas takes it: #rrggbb and rgb(r,g,b) the same)
const col = c0 => { if (typeof c0 !== "string") return c0; const c = /^#[0-9a-f]{3}$/i.test(c0) ? "#" + [...c0.slice(1)].map(x => x + x).join("") : c0; const m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); return m ? `rgb(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)})` : c; };
function recorder() {
  const log = []; let path = [];
  const g = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, plain: false,
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, quadraticCurveTo(a, b, x, y) { path.push(["Q", a, b, x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); }, roundRect(...args) { path.push(["RR", ...args]); },
    drawImage(img, x, y) { log.push({ op: "drawImage", img: img && img.key, x, y, alpha: this.globalAlpha }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: col(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: col(this.strokeStyle), width: this.lineWidth, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- a made-up world: rivers, some with a lodge, some with a dam, the water at levels from under the bed's top to over the dam
const WW = 300, WH = 100, NN = WW * WH;
const mat = new Uint8Array(NN), shape = new Uint8Array(NN), fix = new Uint8Array(NN);
let seed = 1357; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const rivers = [], lodges = [], dams = [];
for (let k = 0; k < 24; k++) { const x = Math.floor(rnd() * (WW - 14)), w = 3 + Math.floor(rnd() * 10), top = 10 + Math.floor(rnd() * 70), bed = [];
  for (let j = 0; j < w + 2; j++) bed.push(top + 1 + Math.floor(rnd() * 4) + (rnd() < 0.3 ? 0.5 : 0));
  const R = { x, w, bed, level: top + (rnd() * 6 - 1.5) + (rnd() < 0.3 ? 0 : 0.25) };
  rivers.push(R);
  if (rnd() < 0.6) lodges.push({ x: x + rnd() * w, w: 2 + Math.floor(rnd() * 3), river: R });
  if (rnd() < 0.7) dams.push({ x, w, river: R }); }
for (let k = 0; k < 6; k++) lodges.push({ x: Math.floor(rnd() * WW), w: 3, river: null });
dams.push({ x: 5, w: 4, river: null });
let LOG = null;
const drawLodgeCached = (L, s) => { LOG.push({ op: "lodge", i: lodges.indexOf(L), s }); };
const S = { lodges, dams };
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "fix", "at", "drawLodgeCached", "S",
  `let ctx = null; const LINE = false; const kept = (k, d) => d; ${HELPERS}${BACK}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { LDH, lodgesLayerJS, lodgesLayer, lodgesCall, replayCalls, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, fix, (c, r) => r * WW + c, drawLodgeCached, S);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Lodges.hz", ROOT), "utf8");
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Lodges", text: mod }], tail: "(paint = Lodges.paint)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Lodges.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.LDH.fn = J.value;
console.log(`Lodges.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, r0] of [[0, 0], [100, 30], [220, 60]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s);
  views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1) }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, lodges: 0, logs: 0 };
for (const v of views) {
  const draw = mode => { const r = recorder(); LOG = r.log; P.setCtx(r.g); P.lodgesLayer(v.s, v.c0, v.c1, v.r0, v.r1, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.LDH.at[0]; tally.lodges += js.filter(c => c.op === "lodge").length; tally.logs += js.filter(c => c.op === "fill").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.LDH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.lodges} lodges by the page's painter, ${tally.logs} logs): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `LODGES-CHECK: ${bad} DIFFER` : "LODGES-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
