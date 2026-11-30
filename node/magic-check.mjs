// node/magic-check.mjs (^ticket(908), 0.0.195): Gnome world's coins, rainbow clouds and beams, the page's own drawCoins and
// drawRainbows (run here as they are, with the region "magic: begin" to "magic: end" and the ground's replayCalls), drawn two ways
// onto a canvas that writes down every call, and Hazel's command buffers (Magic.coins and Magic.rainbows, replayed); every drawing
// call compared, with its colour (gradients' ends and stops), opacity, line width and cap, path, save and restore; and the beams
// the page keeps after the frame. For a run of views and clocks over made-up coins (some taken, rising), clouds and beams of every
// age. No browser: Node and Hazel's library.
//   node --stack-size=8000 node/magic-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- magic: begin"), wb = app.indexOf("// ---- magic: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the magic's region not found in world/app.js");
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
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, quadraticCurveTo(a, b, x, y) { path.push(["Q", a, b, x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); }, bezierCurveTo(...args) { path.push(["B", ...args]); }, lineCap: "butt",
    translate(x, y) { log.push({ op: "translate", x, y }); }, rotate(a) { log.push({ op: "rotate", a }); }, roundRect(...args) { path.push(["RR", ...args]); }, arc(...args) { path.push(["A", ...args]); }, ellipse(...args) { path.push(["E", ...args]); },
    createLinearGradient(...args) { return { lin: args, stops: [], addColorStop(o, c) { this.stops.push([o, col(c)]); } }; },
    createRadialGradient(...args) { return { rad: args, stops: [], addColorStop(o, c) { this.stops.push([o, col(c)]); } }; },
    drawImage(img, x, y) { log.push({ op: "drawImage", img: img && img.key, x, y, alpha: this.globalAlpha }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: col(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: col(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- made-up coins (some taken, at every age of rising), rainbow clouds (some gone) and beams of every age
const WW = 300, WH = 100, NN = WW * WH;
const mat = new Uint8Array(NN), shape = new Uint8Array(NN), fix = new Uint8Array(NN);
let seed = 1113; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const MAGIC = [grab(/const RAINBOW = [^\n]*\n/), fnOf("drawCoins"), fnOf("drawRainbows")].join("");
const coins = [], rainbows = [], beams = [];
let NOW0 = 0;
for (let k = 0; k < 150; k++) coins.push({ x: rnd() * WW, y: rnd() * WH, taken: rnd() < 0.3, ph: rnd() * 6.283, at: 0 });
for (let k = 0; k < 30; k++) rainbows.push({ k, x: rnd() * WW, y: rnd() * WH, w: 4 + rnd() * 6, gone: rnd() < 0.2, back: 0 });
const S = { coins, rainbows, beams: [] };
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "fix", "at", "S",
  `let ctx = null; const LINE = false; const kept = (k, d) => d; ${HELPERS}${BACK}${MAGIC}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, MGH, coinsLayer, rainbowsLayer, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, fix, (c, r) => r * WW + c, S);
let LOG = null;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Magic.hz", ROOT), "utf8");
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Magic", text: mod }], tail: "(coins = Magic.coins, rainbows = Magic.rainbows)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Magic.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.MGH.fn = J.value;
console.log(`Magic.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, r0, now] of [[0, 0, 1000], [100, 20, 77777.7], [230, 40, 31415.9]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s); views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1), now }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, gradients: 0, beams: 0 };
for (const v of views) {
  const draw = mode => { const r = recorder(); LOG = r.log; P.setCtx(r.g);
    for (const C of coins) if (C.taken) C.at = v.now - 400 * ((C.ph * 7) % 1.3);   // (taken a while ago: some rising, some gone)
    S.beams = []; for (let k = 0; k < 12; k++) S.beams.push({ x: v.c0 + 3 + k * 4.1, y: v.r0 + 3 + (k * 2.3) % 10, w: 6, at: v.now - 1600 * (k / 11), spin: k * 0.7 });
    P.coinsLayer(v.s, v.now, v.c0, v.c1, v.r0, v.r1, mode); P.rainbowsLayer(v.s, v.now, v.c0, v.c1, v.r0, v.r1, mode);
    r.log.push({ op: "beams kept", n: S.beams.length, at: S.beams.map(B => B.at) }); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.MGH.at[0]; tally.gradients += js.filter(c => c.op === "fill" && c.fill && (c.fill.lin || c.fill.rad)).length; tally.beams += js.filter(c => c.op === "stroke" && c.cap === "round").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.MGH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.gradients} gradient fills, ${tally.beams} rays): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `MAGIC-CHECK: ${bad} DIFFER` : "MAGIC-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
