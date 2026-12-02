// node/things-check.mjs (2026-12-01, towards 100% Hazel: the rooms' things; a copy of node/trees-check.mjs's recorder) (2026-12-01; Matthew: "let's go onward, towards 100% Hazel, via hazel-jit"): the houses' kept pictures,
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
const HELPERS = [grab(/const rgbTexts = new Map\(\)[^\n]*\n/), grab(/const rgbText = [^\n]*\n/), grab(/const rgbaText = [^\n]*\n/)].join("");
// (the page's drawThing, run as it is: it draws on ctx at the tile size T, by the page's frame count)
const P = new Function(`let ctx = null, T = 25; const S = { frame: 0 }; const thingsHz = () => false; ${HELPERS}${fn("drawThingJS")}${fn("replayCalls")}
  return { setCtx: c => { ctx = c; }, setT: t => { T = t; }, setFrame: f => { S.frame = f; }, drawThing: drawThingJS, replayCalls };`)();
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

// ---- Hazel's things
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Things.hz", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k0, app.indexOf("\n  }\n", k0) + 4).trim())();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Things", text: mod }], tail: "(thing = Things.thing)" });
if (!(J && J.ok && J.compiled)) { console.log("Things.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
console.log(`Things.hz built and compiled in ${(performance.now() - t0).toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
let buf = new Float32Array(1 << 14); const at = new Int32Array(1);
const hazel = (call, r) => { for (;;) { at[0] = 0; try { call(); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds") { buf = new Float32Array(buf.length * 2); continue; } throw e; } if (at[0] <= buf.length) break; buf = new Float32Array(at[0] * 2); } P.setCtx(r.g); P.replayCalls(buf, at[0]); return at[0]; };
let bad = 0, pics = 0, calls = 0;
for (const s of [25, 56, 17.333333333333332, 40.5]) for (let k = 0; k <= 37; k++) for (const wT of [0.8, 1.3, 2.2, 3.7]) for (const frame of [0, 37, 1234]) {
  const w = wT * s, x = 103.25 + k * 7.5, y = 411.5;
  const a = recorder(); P.setCtx(a.g); P.setT(s); P.setFrame(frame); P.drawThing(k, x, y, w);
  const b = recorder(); hazel(() => J.value.thing(s, frame, k, x, y, w, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let i = 0; while (i < Math.max(a.log.length, b.log.length) && f32([a.log[i]]) === f32([b.log[i]])) i++;
    console.log("DIFFER", JSON.stringify({ k, s, w, frame, at: i, of: [a.log.length, b.log.length] }), "\n  js:   ", JSON.stringify(a.log[i]).slice(0, 600), "\n  hazel:", JSON.stringify(b.log[i]).slice(0, 600)); } } }
console.log(`${pics} things drawn both ways, ${calls} calls: the same as 32-bit floats in all but ${bad}`);
console.log(bad ? `THINGS-CHECK: ${bad} DIFFER` : "THINGS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
