// node/roots-check.mjs (2026-12-01; Matthew: "do those other things you said to get to 100%"): the roots' pictures, a patch at a
// time, the page's own rootChunk (world/app.js, run here as it is, with strokeLines) painted two ways: its JavaScript, and Hazel's
// Bits.roots, whose calls for the four canvases (the scratch, the ground, behind and in front) the page's own replayCalls makes.
// On made-up worlds (ground, dug tunnels, slopes) and roots and threads, patches at three tile sizes: every call on every canvas
// the page makes, in order, the same as 32-bit floats (as the canvas keeps them). No browser: Node and Hazel's library.
//   node --stack-size=984 node/roots-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const HELPERS = [grab(/const rgbTexts = new Map\(\)[^\n]*\n/), grab(/const rgbText = [^\n]*\n/), grab(/const rgbaText = [^\n]*\n/)].join("");
// ---- a canvas that writes down every call
globalThis.Path2D = class { rect() {} };
const colour = c => { if (typeof c !== "string") return c; let m = c.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i); if (m) c = "#" + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
  m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16), 1];
  m = c.match(/^rgba?\(([^)]*)\)$/); if (m) { const v = m[1].split(",").map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; } return c; };
function recorder(id) {
  const log = []; let path = [];
  const g = {
    id, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalAlpha: 1, globalCompositeOperation: "source-over",
    beginPath() { path = []; }, closePath() { path.push(["Z"]); }, moveTo(x, y) { path.push(["M", x, y]); }, lineTo(x, y) { path.push(["L", x, y]); },
    rect(...a) { path.push(["R", ...a]); }, arc(x, y, r, a0, a1, ccw) { path.push(["A", x, y, r, a0, a1, !!ccw]); },
    setTransform(...a) { log.push({ op: "setTransform", a: a.map((x, i) => i >= 4 ? Math.fround(x) === x ? x : x : x) }); },
    clearRect(...a) { log.push({ op: "clearRect", a }); },
    drawImage(cv, x, y) { log.push({ op: "drawImage", from: cv && cv.$id, x, y, alpha: this.globalAlpha, comp: this.globalCompositeOperation }); },
    fill() { log.push({ op: "fill", path: path.slice(), fill: colour(this.fillStyle), alpha: this.globalAlpha, comp: this.globalCompositeOperation }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: colour(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, alpha: this.globalAlpha, comp: this.globalCompositeOperation }); },
    save() {}, restore() {}, fillRect() { log.push({ op: "fillRect" }); },
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));
// ---- the page's own rootChunk, with what it needs
const PAGE = new Function("J", `let ctx = null, REPLAY_STRS = [], REPLAY_CVS = [], T = 25, WW = 40, WH = 30, cvs = [];
  const TCAP = 56, RCH = 12, IOS = false, LINE = false, rootChunks = new Map(), PAINT = { on: false, ms: 0, put: 0 }, paintOK = () => true;
  const AIR = 0, SOIL = 1, GRANITE = 7, B_DUG = 1; let mat = new Uint8Array(1), bg = new Uint8Array(1), shape = new Uint8Array(1);
  const S = { rootSets: [], threadSets: [] }, BTH = { mode: "js", fn: null };
  const inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, at = (c, r) => r * WW + c;
  const newCanvas = (w, h) => { const rec = ${recorder.toString().replace(/^function recorder/, "function")}(cvs.length); const cv = { $id: cvs.length, width: w, height: h, getContext: () => rec.g, log: rec.log }; rec.g.canvas = cv; cvs.push(cv); return cv; };
  const dropCanvas = () => {}; const colour = ${colour.toString()};
  ${HELPERS}${fn("dropChunkJS")}  function dropChunk(ch) { return dropChunkJS(ch); }
${fn("strokeLines")}${fn("rootChunk")}${fn("replayCalls")}
  return { run: (world, cx, cy, t, hz) => { WW = world.ww; WH = world.wh; mat = world.mat; bg = world.bg; shape = world.shape; S.rootSets = world.sets; S.threadSets = world.tsets; T = t;
      rootChunks.clear(); cvs = []; BTH.mode = hz ? "act" : "js"; BTH.fn = hz ? J : null; rootChunk(cx, cy); return cvs.map(c => c.log); } };`);
// ---- Hazel's
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Bits.hz", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k0, app.indexOf("\n  }\n", k0) + 4).trim())();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Bits", text: mod }], tail: "(roots = Bits.roots)" });
if (!(J && J.ok && J.compiled)) { console.log("Bits.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const P = PAGE(J.value.roots ? { roots: J.value.roots } : J.value);
let seed = 4321; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const world = dugP => { const ww = 40, wh = 30, n = ww * wh, mat = new Uint8Array(n), bg = new Uint8Array(n), shape = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const r = Math.floor(i / ww); if (r < 6) continue; mat[i] = 1 + Math.floor(rnd() * 9); if (rnd() < dugP) { mat[i] = 0; bg[i] = rnd() < 0.85 ? 1 : 2; } shape[i] = rnd() < 0.2 ? 1 + Math.floor(rnd() * 2) : 0; }
  const set = () => { const tx = Math.floor(rnd() * ww) * 100 + 50, m = 5 + Math.floor(rnd() * 40), L = new Float32Array(m * 5); const ws = [];
    for (let k = 0; k < m; k++) ws.push(1 + rnd() * 30); ws.sort((a, b) => a - b);
    for (let k = 0; k < m; k++) { const x = tx + (rnd() - 0.5) * 1200, y = 600 + rnd() * 1800; L.set([x, y, x + (rnd() - 0.5) * 300, y + rnd() * 250, ws[k]], k * 5); }
    return { tx, x0: 0, x1: ww, lines: L }; };
  return { ww, wh, mat, bg, shape, sets: Array.from({ length: 4 }, set), tsets: Array.from({ length: 2 }, set) }; };
let bad = 0, n = 0, calls = 0, withDug = 0;
for (let w = 0; w < 8; w++) { const W = world(w % 3 ? 0.25 : 0.003);
  for (const t of [25, 17.333333333333332, 64]) for (let cy = 0; cy <= 2; cy++) for (let cx = 0; cx <= 3; cx++) {
    const a = P.run(W, cx, cy, t, false), b = P.run(W, cx, cy, t, true); n++; calls += a.reduce((x, l) => x + l.length, 0); if (a.length > 2) withDug++;
    if (f32(a) !== f32(b)) { bad++; if (bad <= 3) { const A = f32(a), B = f32(b); let q = 0; while (A[q] === B[q]) q++; console.log("DIFFER", JSON.stringify({ w, t, cx, cy, canvases: [a.length, b.length] }), A.slice(Math.max(0, q - 200), q + 120), "\n   vs ", B.slice(Math.max(0, q - 200), q + 120)); } } } }
console.log(`${n} patches of roots painted both ways (${withDug} with dug tiles: four pictures), ${calls} calls: the same as 32-bit floats in all but ${bad}`);
console.log(bad ? `ROOTS-CHECK: ${bad} DIFFER` : "ROOTS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
