// node/fixtures-check.mjs (^ticket(908), 0.0.186; 0.0.194, the ladders up the great trees too, drawTreeLadders): Gnome world's fixtures, the page's own code (world/app.js between "fixtures: begin"
// and "fixtures: end", run here as it is, with the ground's replayCalls), drawn two ways onto a canvas that writes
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
const wa = app.indexOf("// ---- fixtures: begin"), wb = app.indexOf("// ---- fixtures: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the fixtures' region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");
const BACK = [grab(/const F_LADDER = 1[^\n]*\n/), grab(/const ladderTree = [^\n]*\n/), grab(/const ladderTreeJS = [^\n]*\n/)].join("");

// ---- a canvas that writes down what is drawn: each fill, fillRect and stroke, with its path, colour, opacity and line width
class Path2DRec { constructor() { this.ops = []; } rect(...args) { this.ops.push(["R", ...args]); } }
globalThis.Path2D = Path2DRec;
// (a colour as the canvas takes it: #rrggbb and rgb(r,g,b) the same)
const col = c0 => { if (typeof c0 !== "string") return c0; const c = /^#[0-9a-f]{3}$/i.test(c0) ? "#" + [...c0.slice(1)].map(x => x + x).join("") : c0; const m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); return m ? `rgb(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)})` : c; };
function recorder() {
  const log = []; let path = [];
  const g = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, plain: false,
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, quadraticCurveTo(a, b, x, y) { path.push(["Q", a, b, x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); },
    drawImage(img, x, y) { log.push({ op: "drawImage", img: img && img.key, x, y, alpha: this.globalAlpha }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: col(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: col(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, alpha: this.globalAlpha }); }, lineCap: "butt",
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- a made-up world: ladders, platforms, hatches and rope bridges scattered, and stair trees whose trunks' ladders are the trees'
const WW = 300, WH = 100, NN = WW * WH;
const mat = new Uint8Array(NN), shape = new Uint8Array(NN), fix = new Uint8Array(NN);
let seed = 1357; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let i = 0; i < NN; i++) { const u = rnd(); fix[i] = u < 0.06 ? 1 : u < 0.09 ? 2 : u < 0.1 ? 5 : u < 0.14 ? 4 : u < 0.15 ? 3 : 0; }
const greats = [];
for (let k = 0; k < 20; k++) { const x = Math.floor(rnd() * WW), foot = 30 + Math.floor(rnd() * 60), ly = 3 + Math.floor(rnd() * 20), h = 8 + rnd() * 20;
  greats.push({ kind: rnd() < 0.6 ? 30 : 10, x, foot, v: rnd() * 100, box: { oy: h * (0.7 + 0.3 * rnd()), h }, limbs: [{ y: ly }, { y: 2.5 }, { y: ly }, { y: 3 + Math.floor(rnd() * 20) }, { y: 2 }] });
  for (let r = foot - 25; r < foot; r++) if (r >= 0) fix[r * WW + x] = 1; }
const S = { greats, windNow: 0 };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const TREES = [grab(/const seededR = [^\n]*\n/), grab(/const sway = \(seed, k = 1\) => [^\n]*\n/), grab(/const swayJS = \(seed, k = 1\) => [^\n]*\n/), grab(/const greatBox = G => [^\n]*\n/), "const miscHz = () => false, MSH = {}, miscOf = () => null;\n", grab(/  function treePush\(G, hy\) [^\n]*\n/), grab(/  function treePushJS\(G, hy\) [^\n]*\n/), fn("drawTreeLadders")].join("");
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "fix", "at", "S",
  `let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${TREES}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { FXH, fixturesLayerJS, fixturesLayer, fixturesCall, treeLaddersLayer, replayCalls, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, fix, (c, r) => r * WW + c, S);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Fixtures.hz", ROOT), "utf8");
// (0.0.381) built as the page builds it: with only the preamble's types the module names (world/app.js preambleFor); the whole preamble had grown near a browser's stack
const k0p = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0p, app.indexOf("\n  }\n", k0p) + 5) + "\nreturn preambleFor;")();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Fixtures", text: mod }], tail: "(paint = Fixtures.paint, trees = Fixtures.trees)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Fixtures.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.FXH.fn = J.value;
console.log(`Fixtures.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
let bad = 0; const tally = { views: 0, calls: 0, same: 0, sameF32: 0 };
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, r0] of [[0, 0], [100, 30], [220, 60]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s), v = { s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1) };
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.fixturesLayer(v.s, v.c0, v.c1, v.r0, v.r1, mode);
    S.windNow = [0.2, -1.1, 1.3][(v.c0 / 100 | 0) % 3]; const realNow = performance.now; performance.now = () => 4321.5 + v.c0 * 7.7;
    try { r.log.push({ op: "-- the trees' ladders --" }); P.treeLaddersLayer(v.c0, v.c1, v.s, mode); } finally { performance.now = realNow; } return r.log; };
  const js = draw("js"), act = draw("act"); tally.views++; tally.calls += js.length;
  const B = same(js, act), BF = same(f32(js), f32(act)); tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const fd = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(fd(js, act)).slice(0, 900)); } }
console.log(`${tally.views} views, ${tally.calls} calls in all: the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32})`);
console.log(bad ? `FIXTURES-CHECK: ${bad} DIFFER` : "FIXTURES-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
