// node/caves-check.mjs (^ticket(908), 0.0.199): Gnome world's caverns, the page's own stalactite, stalagmite, caveShrooms, drawBat
// and drawCaveFish (with caveHash and rockAt, run here as they are, with the region "caves: begin" to "caves: end" and the ground's
// replayCalls), drawn two ways onto a canvas that writes down every call, and Hazel's command buffer (Caves.paint, replayed); every
// drawing call compared, and the lights each says to the dark, for a run of views over made-up caverns with ponds, bats hanging and
// flying each way, and fish, at a run of clocks. Also the hash alone, against the page's, over many tiles.
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/caves-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- caves: begin"), wb = app.indexOf("// ---- caves: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the caverns' region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");
const BACK = [grab(/const F_LADDER = 1[^\n]*\n/)].join("");

// ---- a canvas that writes down what is drawn: each fill, fillRect and stroke, with its path, colour, opacity and line width
class Path2DRec { constructor() { this.ops = []; } rect(...args) { this.ops.push(["R", ...args]); } }
globalThis.Path2D = Path2DRec;
// (a colour as the canvas takes it: #rrggbb and rgb(r,g,b) the same)
const col = c0 => { if (typeof c0 !== "string") return c0; const m8 = c0.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (m8) return `rgba(${parseInt(m8[1], 16)},${parseInt(m8[2], 16)},${parseInt(m8[3], 16)},${+(parseInt(m8[4], 16) / 255).toFixed(3)})`; const c = /^#[0-9a-f]{3}$/i.test(c0) ? "#" + [...c0.slice(1)].map(x => x + x).join("") : c0; const m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); return m ? `rgb(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)})` : c; };
function recorder() {
  const log = []; let path = [];
  const g = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, plain: false,
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, quadraticCurveTo(a, b, x, y) { path.push(["Q", a, b, x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); }, bezierCurveTo(...args) { path.push(["B", ...args]); }, lineCap: "butt",
    translate(x, y) { log.push({ op: "translate", x, y }); }, rotate(a) { log.push({ op: "rotate", a }); }, scale(x, y) { log.push({ op: "scale", x, y }); }, roundRect(...args) { path.push(["RR", ...args]); }, arc(...args) { path.push(["A", ...args]); }, ellipse(...args) { path.push(["E", ...args]); },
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

// ---- made-up caverns: rock, blobs carved out of it (open, their back the cavern's rock), ponds in their floors, some damp tiles
const WW = 220, WH = 90, NN = WW * WH, AIR = 0, B_CAVE = 5;
const mat = new Uint8Array(NN), bg = new Uint8Array(NN), CAVE = new Uint8Array(NN), wat = new Float32Array(NN);
let seed = 4242; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
for (let i = 0; i < NN; i++) mat[i] = 1 + Math.floor(rnd() * 7);
const caves = [];
for (let k = 0; k < 14; k++) { const cx = 8 + Math.floor(rnd() * (WW - 16)), cy = 8 + Math.floor(rnd() * (WH - 16)), rx = 3 + rnd() * 6, ry = 2 + rnd() * 4;
  for (let r = Math.floor(cy - ry); r <= cy + ry; r++) for (let c = Math.floor(cx - rx); c <= cx + rx; c++) { if (c < 1 || c >= WW - 1 || r < 1 || r >= WH - 1) continue;
    const dx = (c - cx) / rx, dy = (r - cy) / ry; if (dx * dx + dy * dy > 1) continue; const i = r * WW + c; mat[i] = AIR; bg[i] = rnd() < 0.95 ? B_CAVE : 1; CAVE[i] = rnd() < 0.97 ? 1 : 0; }
  caves.push({ cx, cy, rx, ry }); }
// (a pond in each cavern's floor: the open tiles over rock in its lower rows wet, the ones over them half; a few damp)
for (let i = WW; i < NN - WW; i++) if (mat[i] === AIR && mat[i + WW] !== AIR) { if (rnd() < 0.4) { wat[i] = 0.6 + rnd() * 0.5; if (mat[i - WW] === AIR && rnd() < 0.5) wat[i - WW] = rnd() < 0.5 ? 1 : 0.55; } else if (rnd() < 0.2) wat[i] = rnd() * 0.49; }
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const CAVES = [grab(/const inside = [^\n]*\n/), grab(/const CAVEFX = [^\n]*\n/), grab(/const caveHash = [^\n]*\n/), grab(/const rockAt = [^\n]*\n/), grab(/const SHROOM_GLOW = [^\n]*\n/),
  fnOf("stalactite"), fnOf("stalagmite"), fnOf("caveShrooms"), fnOf("drawBat"), fnOf("drawCaveFish")].join("");
// (each cavern's life: bats hanging and flying, either way, and fish, some in water and some not, some out of view)
const lifeOf = () => caves.map((C, k) => ({
  bats: Array.from({ length: 2 + Math.floor(rnd() * 5) }, (_, j) => { const hang = rnd() < 0.4; return { x: C.cx + (rnd() - 0.5) * C.rx * 2, y: C.cy + (rnd() - 0.5) * C.ry * 2, mode: hang ? "hang" : rnd() < 0.5 ? "fly" : "home", vx: (rnd() - 0.5) * 8, ph: j * 1.3 }; }),
  fish: Array.from({ length: 1 + Math.floor(rnd() * 4) }, (_, j) => ({ x: C.cx + (rnd() - 0.5) * C.rx * 2, y: C.cy + C.ry * rnd(), vx: (rnd() < 0.5 ? -1 : 1) * (0.6 + 0.5 * rnd()), ph: j * 2.1 })) }));
const S = {};
const make = new Function("Q", "text", "TNOW", "WW", "WH", "NN", "mat", "shape", "fix", "bg", "CAVE", "wat", "at", "S", "top", "surf0", "T",
  `const isCatStyle = () => false; let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${CAVES}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, CVH, cavesLayer, CAVEFX, caveHash, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, NN, mat, new Uint8Array(NN), new Uint8Array(NN), bg, CAVE, wat, (c, r) => r * WW + c, S, new Int16Array(WW), new Int16Array(WW), 32);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Caves.hz", ROOT), "utf8");
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Caves", text: mod }], tail: "(paint = Caves.paint, xors = Caves.xors)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Caves.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, holes: J && J.holes, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
J.value.xors(P.CVH.xor); P.CVH.fn = J.value;
console.log(`Caves.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const [c0, r0] of [[0, 0], [40, 10], [80, 30], [120, 50], [160, 20], [180, 60], [20, 45]]) for (const now of [1000, 2345.6, 98765.4]) views.push({ s: 32, c0, c1: Math.min(WW - 1, c0 + 42), r0, r1: Math.min(WH - 1, r0 + 26), now });
views.push({ s: 47.5, c0: 30, c1: 70, r0: 5, r1: 40, now: 5555.5 });
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, fills: 0, strokes: 0, lights: 0, bats: 0, fish: 0 };
for (const v of views) {
  const lives = lifeOf();
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.cavesLayer(v.s, v.c0, v.c1, v.r0, v.r1, v.now, lives, mode); r.log.push({ op: "-- lights --", lights: P.CAVEFX.lights.map(l => ({ ...l })) }); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.CVH.at[0]; tally.fills += js.filter(c => c.op === "fill").length; tally.strokes += js.filter(c => c.op === "stroke").length;
  tally.lights += P.CAVEFX.lights.length; tally.bats += js.filter(c => c.op === "save").length;
  const LJ = JSON.stringify(js[js.length - 1]), LA = JSON.stringify(act[act.length - 1]); if (LJ !== LA) { bad++; console.log("LIGHTS DIFFER", JSON.stringify(v), LJ.slice(0, 300), "|", LA.slice(0, 300)); }   // (the lights exactly, not as 32-bit floats)
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.CVH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
// (the hash alone: Hazel's, built of whole-number sums and a table, against the page's caveHash)
const HJ = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Caves", text: mod }], tail: "Caves.hash" });
let hashBad = 0, hashN = 0;
if (HJ && HJ.ok && HJ.compiled) for (let i = 0; i < 186368 * 2; i += 97) for (let k = 0; k < 40; k += 3) { hashN++; if (HJ.value(P.CVH.xor, i, k) !== P.caveHash(i, k)) hashBad++; }
else hashBad = -1;
result.tally = tally; result.hash = { n: hashN, differ: hashBad };
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.fills} fills, ${tally.strokes} strokes, ${tally.bats} creatures, ${tally.lights} lights): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
console.log(`the hash: ${hashN} tiles and numbers, ${hashBad} differ`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad || hashBad ? `CAVES-CHECK: ${bad} DIFFER, hash ${hashBad}` : "CAVES-CHECK: all the same");
process.exitCode = bad || hashBad ? 1 : 0;
