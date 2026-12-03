// node/plants-check.mjs (^ticket(908), 0.0.189; 0.0.192, the lilies over the water too, drawRiverOver and lotus): Gnome world's rivers' plants, the page's own code (world/app.js between "plants:
// begin" and "plants: end", with its drawRiverUnder, taper, sway, waterY and bedOf, and plantRiver to grow the plants, run here as
// they are, with the ground's replayCalls), drawn two ways onto a canvas that writes down every call: plantsLayerJS (the
// all-JavaScript app's) and Hazel's command buffer (Plants.paint, replayed by replayCalls); every drawing call compared, with its
// colour, line width and cap, path and transform, and each lily's lotus told back to the page, for a run of views, winds and
// clocks over a made-up world of rivers, their beds flat, sloped and dug away. No browser: Node and Hazel's library.
//   node --stack-size=8000 node/plants-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- plants: begin"), wb = app.indexOf("// ---- plants: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the plants' region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false, makeHz = () => false, MKH = {};\n", grab(/const lilyPadsOf = [^\n]*\n/), grab(/const hyp = [^\n]*\n/), grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");
const BACK = [grab(/const F_LADDER = 1[^\n]*\n/)].join("");
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const PLANTS = [grab(/const seededR = [^\n]*\n/), grab(/const poly = \(c, pts, fill\) => [^\n]*\n/), fn("taper"), grab(/const sway = \(seed, k = 1\) => [^\n]*\n/), grab(/const swayJS = \(seed, k = 1\) => [^\n]*\n/),
  ("var oddsHz = () => false;\n" + grab(/const waterY = \(R, x, now\) => [^\n]*\n/) + grab(/const waterYJS = \(R, x, now\) => [^\n]*\n/)), grab(/const bedOf = \(R, x\) => [^\n]*\n[^\n]*\n/), fn("drawRiverUnder"), fn("drawRiverOver"), fn("lotus"), fn("plantRiver")].join("");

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

// ---- a made-up world: rivers, their beds flat, sloped (shapes 1 and 2) and here and there dug away, deep and shallow; the page's
// plantRiver grows each one's plants (tape grass where deep, pondweed, milfoil, reeds at the edges, lilies and lotuses)
const WW = 400, WH = 80, NN = WW * WH;
const mat = new Uint8Array(NN), shape = new Uint8Array(NN), fix = new Uint8Array(NN);
let seed = 4242; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const rivers = [];
mat.fill(1);
for (let k = 0, x = 4; k < 14 && x < WW - 30; k++) { const w = 4 + Math.floor(rnd() * 18), level = 10 + Math.floor(rnd() * 30), bed = [];
  for (let j = 0; j < w; j++) { const b = level + 1 + Math.floor(rnd() * 7); bed.push(b); const c = x + j;
    for (let r = 0; r < b; r++) mat[r * WW + c] = 0;
    if (rnd() < 0.2) shape[b * WW + c] = 1 + Math.floor(rnd() * 2);
    if (rnd() < 0.06) for (let r = b; r < Math.min(WH, b + 6); r++) mat[r * WW + c] = 0; }
  rivers.push({ x, w, level, bed, kind: k % 3, natural: level }); x += w + 4 + Math.floor(rnd() * 12); }
const S = { rivers, lodges: [], windNow: 0 };
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "fix", "at", "S",
  `let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${PLANTS}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, PLH, plantsLayerJS, plantsLayer, plantsCall, liliesLayer, replayCalls, plantRiver, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, fix, (c, r) => r * WW + c, S);
for (const R of rivers) P.plantRiver(R);
const kinds = {}; for (const R of rivers) for (const p of R.plants) kinds[p.kind] = (kinds[p.kind] || 0) + 1;
console.log("the plants:", JSON.stringify(kinds), "lotuses", rivers.reduce((n, R) => n + R.plants.filter(p => p.lotus).length, 0));
let LOG = null;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Plants.hz", ROOT), "utf8");
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Plants", text: mod }], tail: "(paint = Plants.paint, over = Plants.over)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Plants.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.PLH.fn = J.value;
console.log(`Plants.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, wind, now] of [[0, 0.2, 1000], [130, -1.1, 77777.7], [260, 1.3, 31415.9]]) {
  const VW = Math.ceil(1280 / s); views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), wind, now }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, tapers: 0, strokes: 0 };
for (const v of views) {
  const draw = mode => { const r = recorder(); LOG = r.log; P.setCtx(r.g); S.windNow = v.wind; const realNow = performance.now; performance.now = () => v.now * 1.37;
    try { P.plantsLayer(v.s, v.c0, v.c1, v.now, mode); r.log.push({ op: "-- over the water --" }); P.liliesLayer(v.s, v.c0, v.c1, v.now, mode); } finally { performance.now = realNow; }
    r.log.push({ op: "lotus", at: rivers.map(R => R.plants.map(p => p.at === undefined ? "-" : p.at)) }); for (const R of rivers) for (const p of R.plants) delete p.at; return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.PLH.at[0]; tally.tapers += js.filter(c => c.op === "fill" && c.path.length === 19).length; tally.strokes += js.filter(c => c.op === "stroke").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ s: v.s, c0: v.c0, c1: v.c1, wind: v.wind, now: v.now, calls: js.length, numbers: P.PLH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.tapers} ribbons, ${tally.strokes} strokes): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `PLANTS-CHECK: ${bad} DIFFER` : "PLANTS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
