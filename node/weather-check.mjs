// node/weather-check.mjs (^ticket(908), 0.0.191): Gnome world's weather, the page's own code (world/app.js between "weather: begin"
// and "weather: end", run here as it is, with the ground's replayCalls), drawn two ways onto a canvas that writes down every call:
// rainLayerJS and leavesLayerJS (the all-JavaScript app's) and Hazel's command buffers (Weather.rain and Weather.leaves, replayed by
// replayCalls); every drawing call compared, with its colour, line width, path and transform, for a run of views, frame counts
// and winds over a made-up land (its top rolling, dug down here and there) and 160 leaves and petals. No browser: Node and Hazel.
//   node --stack-size=8000 node/weather-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- weather: begin"), wb = app.indexOf("// ---- weather: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the weather's region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");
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
    drawImage(img, x, y) { log.push({ op: "drawImage", img: img && img.key, x, y, alpha: this.globalAlpha }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: col(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: col(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- a made-up land: its top rolling and dug down here and there; leaves and petals of every colour, turned every way
const WW = 300, WH = 100, NN = WW * WH;
const mat = new Uint8Array(NN), shape = new Uint8Array(NN), fix = new Uint8Array(NN), top = new Int16Array(WW);
let seed = 7531; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let c = 0; c < WW; c++) top[c] = Math.round(30 + 10 * Math.sin(c / 13)) + (rnd() < 0.1 ? Math.floor(rnd() * 10) : 0);
const COLS = ["#5a8f2a", "#86a92e", "#c2a83a", "#2f7d32", "#fbfbf7", "#d7261e", "#5b6fd6", "#f6c915", "#9b5bd1"], leaves = [];
for (let k = 0; k < 160; k++) { const petal = rnd() < 0.4; leaves.push({ x: rnd() * WW, y: rnd() * 60, vy: 0.004, a: rnd() * 6, life: 0, col: COLS[petal ? 4 + Math.floor(rnd() * 5) : Math.floor(rnd() * 4)], petal: petal || undefined }); }
const S = { leaves, frame: 0, windNow: 0, rain: 1 };
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "fix", "at", "S", "top",
  `let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, WTH, rainLayer, leavesLayer, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, fix, (c, r) => r * WW + c, S, top);
let LOG = null;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Weather.hz", ROOT), "utf8");
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Weather", text: mod }], tail: "(rain = Weather.rain, leaves = Weather.leaves)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Weather.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.WTH.fn = J.value;
console.log(`Weather.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, r0, frame, wind] of [[0, 0, 0, 0.2], [100, 20, 1234, -1.1], [230, 40, 98765, 1.3]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s); views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1), frame, wind }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, streaks: 0, leaves: 0 };
for (const v of views) {
  const draw = mode => { const r = recorder(); LOG = r.log; P.setCtx(r.g); S.windNow = v.wind; S.frame = v.frame; P.rainLayer(v.s, v.c0, v.c1, v.r0, v.r1, mode); P.leavesLayer(v.s, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.WTH.at[0]; tally.streaks += js.filter(c => c.op === "stroke").reduce((n, c) => n + c.path.length / 2, 0); tally.leaves += js.filter(c => c.op === "fill").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.WTH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.streaks} streaks of rain, ${tally.leaves} leaves): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `WEATHER-CHECK: ${bad} DIFFER` : "WEATHER-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
