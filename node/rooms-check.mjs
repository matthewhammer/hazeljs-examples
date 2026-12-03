// node/rooms-check.mjs (^ticket(908), 0.0.185): Gnome world's rooms, the page's own code (world/app.js between "rooms: begin"
// and "rooms: end", run here as it is, with the ground's replayCalls), drawn two ways onto a canvas that writes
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
const wa = app.indexOf("// ---- rooms: begin"), wb = app.indexOf("// ---- rooms: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the rooms' region not found in world/app.js");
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
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, quadraticCurveTo(a, b, x, y) { path.push(["Q", a, b, x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); },
    drawImage(img, x, y) { log.push({ op: "drawImage", img: img && img.key, x, y, alpha: this.globalAlpha }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: col(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: col(this.strokeStyle), width: this.lineWidth, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- a made-up world: rooms here and there, each with a few things; doors, some stacked, some at the world's top row
const WW = 300, WH = 100, NN = WW * WH;
const mat = new Uint8Array(NN), shape = new Uint8Array(NN), fix = new Uint8Array(NN);
let seed = 2468; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const rooms = [];
for (let k = 0; k < 60; k++) { const x = Math.floor(rnd() * (WW - 10)), y = Math.floor(rnd() * (WH - 8)), w = 3 + Math.floor(rnd() * 6), things = [];
  for (let n = Math.floor(rnd() * 5); n > 0; n--) things.push({ kind: 1 + Math.floor(rnd() * 12), at: Math.floor(rnd() * w * 10), w: 4 + Math.floor(rnd() * 12) });
  rooms.push({ x, y, w, kind: 1, things }); }
for (let k = 0; k < 400; k++) { const c = Math.floor(rnd() * WW), r = Math.floor(rnd() * WH); fix[r * WW + c] = rnd() < 0.7 ? 6 : 1; if (rnd() < 0.3 && r + 1 < WH) fix[(r + 1) * WW + c] = 6; }
for (let c = 0; c < WW; c += 17) fix[c] = 6;
let LOG = null;
const drawThing = (k, x, y, w) => { LOG.push({ op: "thing", k, x, y, w }); };
const S = { rooms };
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "fix", "at", "drawThing", "S",
  `let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { RMH, roomsLayerJS, roomsLayer, roomsCall, replayCalls, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, fix, (c, r) => r * WW + c, drawThing, S);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Rooms.hz", ROOT), "utf8");
// (0.0.381) built as the page builds it: with only the preamble's types the module names (world/app.js preambleFor); the whole preamble had grown near a browser's stack
const k0p = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0p, app.indexOf("\n  }\n", k0p) + 5) + "\nreturn preambleFor;")();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Rooms", text: mod }], tail: "(paint = Rooms.paint)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Rooms.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.RMH.fn = J.value;
console.log(`Rooms.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, r0] of [[0, 0], [100, 30], [220, 60]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s);
  views.push({ s, c0, c1: Math.min(WW - 1, c0 + VW + 1), r0, r1: Math.min(WH - 1, r0 + VH + 1) }); }
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, things: 0 };
for (const v of views) {
  const draw = mode => { const r = recorder(); LOG = r.log; P.setCtx(r.g); P.roomsLayer(v.s, v.c0, v.c1, v.r0, v.r1, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.RMH.at[0]; tally.things += js.filter(c => c.op === "thing").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.RMH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.things} things by the page's painter): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `ROOMS-CHECK: ${bad} DIFFER` : "ROOMS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
