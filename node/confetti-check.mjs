// node/confetti-check.mjs (2026-12-01, towards 100% Hazel: the party's confetti, the page's confettiJS against world/draw/Bits.hz's confetti; a copy of node/clouds-check.mjs's recorder) (2026-12-01; Matthew: "let's go onward, towards 100% Hazel, via hazel-jit"): the houses' kept pictures,
// painted two ways onto a canvas that writes down every call: the page's own paintHouse and paintSmallHouse (world/app.js, run
// here as they are, with their helpers), and Hazel's Houses.paint and Houses.small (world/draw/Houses.hz), their calls written
// into the buffer and replayed by the page's own replayCalls. Every house the styles can make (each roof, one thing more,
// cladding and windows), at a tile size, then houses at random at other sizes, ivy and moss by name, and the small houses:
// each call, its path, colour, gradient, opacity, line and transform, the same as 32-bit floats (as the canvas keeps them).
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/houses-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const LIB = process.argv[2];
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(LIB));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const HELPERS = [grab(/const seededR = [^\n]*\n/), grab(/const mixHex = [^\n]*\n[^\n]*\n/), grab(/const STONE_COLS = [^\n]*\n/), grab(/const stoneShape = [^\n]*\n/), grab(/const rgbTexts = new Map\(\)[^\n]*\n/), grab(/const rgbText = [^\n]*\n/), grab(/const rgbaText = [^\n]*\n/), grab(/const confettoCol = [^\n]*\n/)].join("");
const P = new Function(`let ctx = null, T = 25; const S = { pebbles: [] }; ${HELPERS}${fn("confettiJS")}${fn("stonePath")}${fn("drawStone")}${fn("drawPebblesJS")}const smallHz = () => false; ${grab(/const stonesIn = [^\n]*\n/)}${grab(/const stonesInJS = [^\n]*\n/)}${fn("replayCalls")}
  return { setCtx: c => { ctx = c; }, setT: t => { T = t; }, setPebbles: p => { S.pebbles = p; }, confettiJS, confettoCol, drawPebblesJS, stonesIn, drawStone, replayCalls };`)();
// ---- a canvas that writes down every call (replayCalls makes three Path2Ds it does not use here)
globalThis.Path2D = class { rect() {} };
const colour = c => { if (typeof c !== "string") return c; let m = c.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i); if (m) c = "#" + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
  m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16), 1];
  m = c.match(/^rgba?\(([^)]*)\)$/); if (m) { const v = m[1].split(",").map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; } return c; };
function recorder() {
  const log = []; let path = [];
  const grad = (kind, args) => ({ kind, args, stops: [], addColorStop(o, c) { this.stops.push([o, colour(c)]); } });
  const style = v => v && typeof v === "object" ? { grad: v.kind, args: v.args, stops: v.stops } : colour(v);
  const g = {
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalAlpha: 1,
    beginPath() { path = []; }, closePath() { path.push(["Z"]); },
    moveTo(x, y) { path.push(["M", x, y]); }, lineTo(x, y) { path.push(["L", x, y]); },
    quadraticCurveTo(...a) { path.push(["Q", ...a]); }, bezierCurveTo(...a) { path.push(["B", ...a]); },
    arc(x, y, r, a0, a1, ccw) { path.push(["A", x, y, r, a0, a1, !!ccw]); }, ellipse(...a) { path.push(["E", ...a.slice(0, 7), !!a[7]]); },
    rect(...a) { path.push(["R", ...a]); }, roundRect(x, y, w, h, r) { path.push(["RR", x, y, w, h, Array.isArray(r) ? r : [r]]); },
    createLinearGradient(...a) { return grad("linear", a); }, createRadialGradient(...a) { return grad("radial", a); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    translate(x, y) { log.push({ op: "translate", x, y }); }, rotate(a) { log.push({ op: "rotate", a }); }, scale(x, y) { log.push({ op: "scale", x, y }); },
    fill() { log.push({ op: "fill", path: path.slice(), fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: style(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, join: this.lineJoin }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: style(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));

// ---- Hazel's bits
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Bits.hz", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k0, app.indexOf("\n  }\n", k0) + 4).trim())();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Bits", text: mod }], tail: "(paint = Bits.paint, bits = Bits.bits, confetti = Bits.confetti, pebbles = Bits.pebbles, stoneTile = Bits.stoneTile, edge = Bits.edge, tex = Bits.tex)" });
if (!(J && J.ok && J.compiled)) { console.log("Bits.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
let buf = new Float32Array(1 << 12); const at = new Int32Array(1);
const hazel = (call, r) => { for (;;) { at[0] = 0; try { call(); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds") { buf = new Float32Array(buf.length * 2); continue; } throw e; } if (at[0] <= buf.length) break; buf = new Float32Array(at[0] * 2); } P.setCtx(r.g); P.replayCalls(buf, at[0]); return at[0]; };
let seed = 97; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const COLS = ["#ffffff", "#e0f2fe", "#fde047", "#2e7bd6", "#c8322a", "#1f9e8a", "#f472b6", "#fff"];
let bad = 0, n = 0, calls = 0;
for (const s of [25, 56, 17.333333333333332]) for (let i = 0; i < 200; i++) {
  const keep = Array.from({ length: 1 + i % 12 }, () => ({ kind: Math.floor(rnd() * 4), x: rnd() * 60, y: rnd() * 40, z: 0.05 + rnd() * 0.3, rot: rnd() * 7, t: rnd() * 8, ph: rnd() * 6.3, col: COLS[Math.floor(rnd() * COLS.length)] }));
  const a = recorder(); P.setCtx(a.g); P.confettiJS(keep, s);
  const ps = keep.map(p => ({ ...p, pc: P.confettoCol(p.col), white: p.col === "#ffffff" }));   // (as the page gives each its colour, pc, once)
  const b = recorder(); hazel(() => J.value.confetti(s, Math.PI, ps, buf, at), b); n++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++;
    console.log("DIFFER", JSON.stringify({ s, i, at: q, of: [a.log.length, b.log.length] }), "\n  js:   ", JSON.stringify(a.log[q]).slice(0, 500), "\n  hazel:", JSON.stringify(b.log[q]).slice(0, 500)); } } }
// the pebbles: in front of the walls and behind, kinds and sizes, some out of view
for (const s of [25, 56, 17.333333333333332]) for (let i = 0; i < 100; i++) {
  const ps = Array.from({ length: 1 + i % 9 }, () => ({ x: rnd() * 50, y: rnd() * 30, rad: 0.1 + rnd() * 0.25, v: Math.floor(rnd() * 40), front: rnd() < 0.5 }));
  for (const front of [true, false]) { const a = recorder(); P.setCtx(a.g); P.setT(s); P.setPebbles(ps); P.drawPebblesJS(front, 5, 40, 3, 25);
    const b = recorder(); hazel(() => J.value.pebbles(s, front, 5, 40, 3, 25, Math.PI, ps, buf, at), b); n++; calls += a.log.length;
    if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) console.log("DIFFER pebbles", JSON.stringify({ s, i, front }), JSON.stringify(a.log[0]).slice(0, 300), JSON.stringify(b.log[0]).slice(0, 300)); } } }
// a tile's stones, set in it: every kind, at tile sizes
for (const s of [25, 56, 17.333333333333332, 32]) for (let v = 0; v < 120; v++) {
  const a = recorder(); P.setCtx(a.g); for (const st of P.stonesIn(v)) P.drawStone(a.g, st.dx * s, st.dy * s, st.rad * s, st.v, true, false);
  const b = recorder(); hazel(() => J.value.stoneTile(s, v, Math.PI, buf, at), b); n++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) console.log("DIFFER stoneTile", JSON.stringify({ s, v }), JSON.stringify(a.log[0]).slice(0, 300), JSON.stringify(b.log[0]).slice(0, 300)); } }
// ---- (2026-12-01) the ground's textures: the page's own tex (its kept canvas a recorder) against Bits.tex, every kind and variant, four tile sizes
{ const TX = new Function(`let T = 25, LINE = false, rec = null; const AIR = 0, SOIL = 1, CLAY = 2, SAND = 3, SSTONE = 4, SHALE = 5, LIME = 6, GRANITE = 7, MASON = 8, TIMBER = 9;
    const COLOR = ["#000000", "#6b4a2b", "#9c6b4e", "#d8c08a", "#a0522d", "#4b4f54", "#c9c2a6", "#7b7470", "#8f8a80", "#7a4f2a"]; const texCache = new Map(); const BTH = { mode: "js" };
    const newCanvas = () => ({ getContext: () => rec }); ${fn("tex")}
    return { tex, setT: t => { T = t; texCache.clear(); }, setRec: r => { rec = r; }, COLOR };`)();
  for (const s of [25, 56, 17.333333333333332, 32, 9]) for (const kind of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 100, 101, 102, 103, 104]) for (let v = 0; v < 4; v++) {
    const a = recorder(); TX.setT(s); TX.setRec(a.g); TX.tex(kind, v);
    const base = kind === 100 ? 0x4a2f1d : kind === 101 ? 0xe8dcc4 : kind === 102 ? 0x8a5a33 : kind === 103 ? 0x6b6258 : kind === 104 ? 0x3c3a3a : parseInt(TX.COLOR[kind].slice(1), 16);
    const b = recorder(); hazel(() => J.value.tex(kind, v, s, base, buf, at), b); n++; calls += a.log.length;
    if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; const ka = f32(a.log), kb = f32(b.log); while (ka[q] === kb[q]) q++; console.log("DIFFER tex", JSON.stringify({ s, kind, v }), ka.slice(Math.max(0, q - 150), q + 100), "\n   vs ", kb.slice(Math.max(0, q - 150), q + 100)); } } } }
console.log(`${n} handfuls of confetti and of pebbles drawn both ways, ${calls} calls: the same as 32-bit floats in all but ${bad}`);
console.log(bad ? `CONFETTI-CHECK: ${bad} DIFFER` : "CONFETTI-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
