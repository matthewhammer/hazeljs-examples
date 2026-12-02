// node/houses-check.mjs (2026-12-01; Matthew: "let's go onward, towards 100% Hazel, via hazel-jit"): the houses' kept pictures,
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
const HELPERS = [grab(/const seededR = [^\n]*\n/), grab(/const mixHex = [^\n]*\n[^\n]*\n/), grab(/const hexOf = [^\n]*\n/), grab(/const CURTAIN = [^\n]*\n/), grab(/const SHUTTER = [^\n]*\n/), grab(/const BLOOM = [^\n]*\n/),
  grab(/const rgbTexts = new Map\(\)[^\n]*\n/), grab(/const rgbText = [^\n]*\n/), grab(/const rgbaText = [^\n]*\n/)].join("");
const P = new Function(`let ctx = null, T = 25; const S = { frame: 0, windNow: 0 }; ${HELPERS}${fn("houseGeom")}${fn("roofPath")}${fn("paintHouse")}${fn("paintSmallHouse")}${fn("houseFrontJS")}${fn("replayCalls")}
  return { setCtx: c => { ctx = c; }, setT: t => { T = t; }, setFrame: (f, w) => { S.frame = f; S.windNow = w; }, paintHouse, paintSmallHouse, houseFrontJS, replayCalls };`)();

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

// ---- Hazel's houses
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Houses.hz", ROOT), "utf8");
const k = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k, app.indexOf("\n  }\n", k) + 4).trim())();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Houses", text: mod }], tail: "(paint = Houses.paint, small = Houses.small, front = Houses.front)" });
if (!(J && J.ok && J.compiled)) { console.log("Houses.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
console.log(`Houses.hz built and compiled in ${(performance.now() - t0).toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
let buf = new Float32Array(1 << 16); const at = new Int32Array(1);
const hazel = (call, r) => { for (;;) { at[0] = 0; try { call(); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds") { buf = new Float32Array(buf.length * 2); continue; } throw e; } if (at[0] <= buf.length) break; buf = new Float32Array(at[0] * 2); } P.setCtx(r.g); P.replayCalls(buf, at[0]); return at[0]; };

let seed = 2468; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const LATIN = ["Hedera helix", "Muscari armeniacum", "Quercus robur", "Rosa canina", "Filicinae", "Pinea", "Bellis perennis"];
let bad = 0, houses = 0, calls = 0, most = 0, sameExact = 0;
const one = (s, st, H0, small) => {
  const a = recorder(); P.setCtx(a.g); if (small) P.paintSmallHouse(a.g, s, H0); else P.paintHouse(a.g, s, st, H0);
  const b = recorder();
  const n = hazel(() => small ? J.value.small({ s, pi: Math.PI }, { seed: H0.x * 13 + H0.row, style: H0.style }, buf, at)
    : J.value.paint({ s, pi: Math.PI }, { seed: H0.x * 31 + H0.row * 7 + H0.style * 3, roof: st.roof, more: st.more, clad: st.clad || 0, win: st.win, walls: st.walls, trim: st.trim, roofc: st.roofc,
      ivy: /Heder/.test(st.latin), moss: /Musc|Filic|Querc|Pinea/.test(st.latin) }, buf, at), b);
  houses++; calls += a.log.length; most = Math.max(most, n);
  if (JSON.stringify(a.log) === JSON.stringify(b.log)) sameExact++;
  if (f32(a.log) !== f32(b.log)) { bad++;
    if (bad <= 3) { let i = 0; while (i < Math.max(a.log.length, b.log.length) && f32([a.log[i]]) === f32([b.log[i]])) i++;
      console.log("DIFFER", JSON.stringify({ s, st, H0, small, at: i, of: [a.log.length, b.log.length] }), "\n  js:   ", JSON.stringify(a.log[i]).slice(0, 700), "\n  hazel:", JSON.stringify(b.log[i]).slice(0, 700)); } } };
const style = () => ({ walls: Math.floor(rnd() * 16777216), trim: Math.floor(rnd() * 16777216), roofc: Math.floor(rnd() * 16777216), latin: LATIN[Math.floor(rnd() * LATIN.length)] });
const place = () => ({ x: Math.floor(rnd() * 896), row: Math.floor(rnd() * 200), style: Math.floor(rnd() * 40) });
// every house the styles make, at one tile size
for (let roof = 0; roof <= 8; roof++) for (let more = 0; more <= 11; more++) for (let clad = 0; clad <= 7; clad++) for (let win = 0; win <= 3; win++)
  one(25, { roof, more, clad, win, ...style() }, place(), false);
// houses at random, at other sizes
for (const s of [56, 17.333333333333332, 40.5, 8]) for (let i = 0; i < 150; i++)
  one(s, { roof: Math.floor(rnd() * 9), more: Math.floor(rnd() * 12), clad: Math.floor(rnd() * 8), win: Math.floor(rnd() * 4), ...style() }, place(), false);
// the small houses
for (const s of [25, 56, 17.333333333333332]) for (const style0 of [100, 101, 102]) for (let i = 0; i < 40; i++) one(s, null, { ...place(), style: style0 }, true);
// the fronts each frame: every one thing more, both sides for the sign, frames and winds
for (const T of [25, 40.5, 17.333333333333332]) for (let more = 0; more <= 11; more++) for (const roof of [0, 1, 7]) for (const [frame, wind] of [[0, 0], [123, 0.6], [4567, -1.2]]) {
  const st = { roof, more, roofc: 0x8b2a1e + more * 4099, walls: 0xc9a26b, trim: 0xf3e2c0 }, H0 = { x: 50 + more * 17 + roof, row: 60, style: 1 }, x = 333.5 + more, y = 444.25;
  const a = recorder(); P.setCtx(a.g); P.setT(T); P.setFrame(frame, wind); P.houseFrontJS(H0, x, y, st);
  const b = recorder(); hazel(() => J.value.front(T, frame, x, y, H0.x, more === 2 ? 1 : -1, st.roofc, roof, more, wind, buf, at), b); houses++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++;
    console.log("DIFFER front", JSON.stringify({ T, more, roof, frame, at: q, of: [a.log.length, b.log.length] }), "\n  js:   ", JSON.stringify(a.log[q]).slice(0, 500), "\n  hazel:", JSON.stringify(b.log[q]).slice(0, 500)); } } }
console.log(`${houses} houses painted both ways, ${calls} calls: the same as 32-bit floats in all but ${bad} (to the bit in ${sameExact}); the most buffer a house took, ${most} numbers`);
console.log(bad ? `HOUSES-CHECK: ${bad} DIFFER` : "HOUSES-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
