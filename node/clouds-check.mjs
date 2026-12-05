// node/clouds-check.mjs (2026-12-01, towards 100% Hazel: a cloud's kept picture, the page's cloudArt against world/draw/Sky.hz's cloud; a copy of node/lodges-check.mjs's recorder) (2026-12-01; Matthew: "let's go onward, towards 100% Hazel, via hazel-jit"): the houses' kept pictures,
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
const HELPERS = [grab(/const seededR = [^\n]*\n/), grab(/const rgbTexts = new Map\(\)[^\n]*\n/), grab(/const rgbText = [^\n]*\n/), grab(/const rgbaText = [^\n]*\n/)].join("");
// (the page's cloudArt, run as it is: its canvas the recorder, its cache emptied each time, the sky's Hazel off)
const P = new Function(`let ctx = null, T = 25, G = null, REPLAY_STRS = [], REPLAY_CVS = []; const CAT_PINK = "#ff6fae"; const TCAP = 56, LINE = false, isCatStyle = () => false, SKYC = { art: new Map() }, SKYH = { mode: "js" }; const dropCanvas = () => {}; const newCanvas = () => ({ getContext: () => G });
  ${HELPERS}${fn("cloudArt")}${fn("catCloudShapeJS")}${fn("drawTentJS")}${fn("drawSleepSignJS")}${grab(/const hueWrap = [^\n]*\n/)}${fn("hslPacked")}${fn("drawRingJS")}${fn("drawRingPopJS")}${fn("starLinesJS")}${fn("starPathJS")}${fn("drawStarJS")}${fn("drawStarPopJS")}${fn("catNightJS")}${fn("catHillJS")}${fn("batSilJS")}${fn("catCloudPaintJS")}${fn("dreamLayerJS")}${fn("dreamSkyJS")}${fn("bedsLayerJS")}${fn("moodLayerJS")}${fn("celebrateSkyJS")}${grab(/const skyFlashJS = [^\n]*\n[^\n]*\n/)}${fn("replayCalls")}
  return { catCloudShapeJS, setCtx: c => { ctx = c; }, setG: g => { G = g; SKYC.art.clear(); }, setT: t => { T = t; }, cloudArt, skyFlashJS, setBolt: b => { SKYC.bolt = b; }, replayCalls, drawTentJS, drawSleepSignJS, drawRingJS, drawRingPopJS, starLinesJS, drawStarJS, drawStarPopJS, catNightJS, catHillJS, catCloudPaintJS, dreamLayerJS, dreamSkyJS, bedsLayerJS, moodLayerJS, setCvs: a => { REPLAY_CVS = a; }, setStrs: a => { REPLAY_STRS = a; } };`)();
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
    translate(x, y) { log.push({ op: "translate", x, y }); }, setTransform(...m) { log.push({ op: "setTransform", m }); }, rotate(a) { log.push({ op: "rotate", a }); }, scale(x, y) { log.push({ op: "scale", x, y }); },
    fill() { log.push({ op: "fill", path: path.slice(), fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: style(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, join: this.lineJoin }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic", setLineDash(d) { log.push({ op: "dash", d: d.slice() }); }, strokeRect(...args) { log.push({ op: "strokeRect", args, line: style(this.strokeStyle), width: this.lineWidth, join: this.lineJoin }); },
    drawImage(cv, ...a) { log.push({ op: "img", id: cv.id, a, alpha: this.globalAlpha }); },
    fillText(t, x, y) { log.push({ op: "text", t, x, y, font: this.font, align: this.textAlign, base: this.textBaseline, fill: style(this.fillStyle) }); },
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));

// ---- Hazel's sky
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Sky.hz", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k0, app.indexOf("\n  }\n", k0) + 4).trim())();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Sky", text: mod }], tail: "(clouds = Sky.clouds, shapes = Sky.shapes, paint = Sky.paint, cloud = Sky.cloud, flash = Sky.flash, tent = Sky.tent, sign = Sky.sign, ring = Sky.ring, ringPop = Sky.ringPop, starLines = Sky.starLines, star = Sky.star, starPop = Sky.starPop, catNight = Sky.catNight, catHill = Sky.catHill, catCloud = Sky.catCloud, dream = Sky.dream, dreamNight = Sky.dreamNight, beds = Sky.beds, mood = Sky.mood, catCloudAll = Sky.catCloudAll)" });
if (!(J && J.ok && J.compiled)) { console.log("Sky.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
console.log(`Sky.hz built and compiled in ${(performance.now() - t0).toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
let buf = new Float32Array(1 << 12); const at = new Int32Array(1);
const hazel = (call, r) => { for (;;) { at[0] = 0; try { call(); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds") { buf = new Float32Array(buf.length * 2); continue; } throw e; } if (at[0] <= buf.length) break; buf = new Float32Array(at[0] * 2); } P.setCtx(r.g); P.replayCalls(buf, at[0]); return at[0]; };
let bad = 0, pics = 0, calls = 0;
for (const T of [25, 56, 17.333333333333332, 40.5, 64]) for (let shape = 0; shape < 4; shape++) for (const w of [3, 4.5, 6.25, 9, 12]) for (const storm of [false, true]) {
  const res = Math.min(T, 56);
  const a = recorder(); P.setG(a.g); P.setT(T); P.cloudArt(shape, w, storm);
  const b = recorder(); hazel(() => J.value.cloud(res, shape, w, storm, Math.PI, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++;
    console.log("DIFFER", JSON.stringify({ T, shape, w, storm, at: q, of: [a.log.length, b.log.length] }), "\n  js:   ", JSON.stringify(a.log[q]).slice(0, 600), "\n  hazel:", JSON.stringify(b.log[q]).slice(0, 600)); } } }
// the lightning's flash, through its fading
for (let age = 0; age < 460; age += 3.7) { const now = 50000 + age, W = 1280, H = 720;
  const a = recorder(); P.setG(a.g); P.setCtx(a.g); P.setBolt({ at: 50000 }); P.skyFlashJS(now, W, H);
  const b = recorder(); hazel(() => J.value.flash(now, 50000, W, H, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) console.log("DIFFER flash", age, JSON.stringify(a.log).slice(0, 300), JSON.stringify(b.log).slice(0, 300)); } }
// (2026-12-05) the dreams' tents, and the sleep sign over a bed, its words measured by the page
for (const s of [25, 32.5, 56 * 1.3, 17.333333333333332, 40]) for (let i = 0; i < 12; i++) { const x = 100 + i * 37.3, y = 400 - i * 11.1;
  const a = recorder(); P.drawTentJS(a.g, x, y, s); const b = recorder(); hazel(() => J.value.tent(x, y, s, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) console.log("DIFFER tent", s, i, JSON.stringify(a.log).slice(0, 300), JSON.stringify(b.log).slice(0, 300)); }
  const label = "😴 ↓ sleep", tw = label.length * Math.round(0.42 * s) * 0.55 + i, by = y - 70 + Math.sin(i) * 0.06 * s;
  const c = recorder(); P.drawSleepSignJS(c.g, x, by, s, label, tw); const d = recorder(); P.setStrs([label]); hazel(() => J.value.sign(x, by, s, tw, buf, at), d); P.setStrs([]); pics++; calls += c.log.length;
  if (f32(c.log) !== f32(d.log)) { bad++; if (bad <= 3) console.log("DIFFER sign", s, i, JSON.stringify(c.log).slice(0, 400), JSON.stringify(d.log).slice(0, 400)); } }
// (2026-12-05) the dreams' rings, spinning through the rainbow, and taken, swelling then bursting
for (const s of [25, 32.5, 56 * 1.3, 17.333333333333332, 40]) for (let i = 0; i < 60; i++) { const x = 30 + i * 13.7, qy = 20 + (i % 9) * 1.3, now = 7000 + i * 613.37, k = i * 3 + 1;
  const a = recorder(); P.drawRingJS(a.g, x, qy, s, now, k); const b = recorder(); hazel(() => J.value.ring(x, qy, s, now, k, Math.PI, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) console.log("DIFFER ring", s, i, JSON.stringify(a.log).slice(0, 400), JSON.stringify(b.log).slice(0, 400)); }
  const t = (i % 20) / 19;
  const c = recorder(); P.drawRingPopJS(c.g, x, qy, s, now, k, t); const d = recorder(); hazel(() => J.value.ringPop(x, qy, s, now, k, t, buf, at), d); pics++; calls += c.log.length;
  if (f32(c.log) !== f32(d.log)) { bad++; if (bad <= 3) console.log("DIFFER ringPop", s, i, t, JSON.stringify(c.log).slice(0, 400), JSON.stringify(d.log).slice(0, 400)); } }
// (2026-12-05) the constellations: their dashed lines, a star turning (either face), a star taken growing then bursting
for (const s of [25, 32.5, 56 * 1.3, 17.333333333333332, 40]) for (let i = 0; i < 40; i++) { const x = 30 + i * 13.7, y = 200 + (i % 9) * 17.3, now = 9000 + i * 437.71, j = i % 11, k = i % 4;
  const xs = Array.from({ length: 4 * (i % 6) }, (_, q) => 10 + q * 1.37 + i * 0.1);
  const a = recorder(); P.starLinesJS(a.g, xs, s); const b = recorder(); hazel(() => J.value.starLines(xs, s, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) console.log("DIFFER starLines", s, i, JSON.stringify(a.log).slice(0, 400), JSON.stringify(b.log).slice(0, 400)); }
  const c = recorder(); P.drawStarJS(c.g, x, y, s, now, j, k); const d = recorder(); hazel(() => J.value.star(x, y, s, now, j, k, Math.PI, buf, at), d); pics++; calls += c.log.length;
  if (f32(c.log) !== f32(d.log)) { bad++; if (bad <= 3) console.log("DIFFER star", s, i, JSON.stringify(c.log).slice(0, 400), JSON.stringify(d.log).slice(0, 400)); }
  const t = (i % 20) / 19;
  const e = recorder(); P.drawStarPopJS(e.g, x, y, s, t); const f = recorder(); hazel(() => J.value.starPop(x, y, s, t, Math.PI, buf, at), f); pics++; calls += e.log.length;
  if (f32(e.log) !== f32(f.log)) { bad++; if (bad <= 3) console.log("DIFFER starPop", s, i, t, JSON.stringify(e.log).slice(0, 400), JSON.stringify(f.log).slice(0, 400)); } }
// (2026-12-05) the cat level's night, at many moments and view sizes, and its far hills under many cameras
for (const [W, H] of [[1280, 720], [800, 600], [375, 812], [1920, 1080]]) for (let i = 0; i < 30; i++) { const now = 12345 + i * 1777.7;
  const a = recorder(); P.catNightJS(a.g, now, W, H); const b = recorder(); hazel(() => J.value.catNight(now, W, H, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++; console.log("DIFFER catNight", W, i, q, JSON.stringify(a.log[q]).slice(0, 400), JSON.stringify(b.log[q]).slice(0, 400)); } }
  const s = [25, 37, 56][i % 3], camX = 10 + i * 13.37, camY = 80 + (i % 7) * 3.1, land = 110 + (i % 5);
  for (const [par, col, amp, up] of [[0.25, 0x33204d, 2.5, 5], [0.5, 0x261640, 2, 2.5]]) {
    const c = recorder(); P.catHillJS(c.g, par, col, amp, up, land, s, W, H, camX, camY); const d = recorder(); hazel(() => J.value.catHill(par, col, amp, up, land, s, W, H, camX, camY, buf, at), d); pics++; calls += c.log.length;
    if (f32(c.log) !== f32(d.log)) { bad++; if (bad <= 3) console.log("DIFFER catHill", W, i, JSON.stringify(c.log).slice(0, 300), JSON.stringify(d.log).slice(0, 300)); } } }
// (2026-12-05) the cat clouds' pictures: puffs of many sizes and counts, the ears' piled puffs among them
for (let i = 0; i < 80; i++) { const Wp = 120 + i * 7.3, Hp = Math.round(Wp * (0.45 + (i % 5) * 0.04)), base = Hp * 0.9, n = 6 + (i % 13);
  const PS = Array.from({ length: n }, (_, q) => { const v = Math.sin(i * 7.1 + q * 3.3) * 1000; const f = v - Math.floor(v); return [Wp * (0.1 + 0.8 * f), base - Hp * (0.2 + 0.4 * ((q * 0.37) % 1)), Hp * (0.06 + 0.2 * f)]; });
  const a = recorder(); P.catCloudPaintJS(a.g, Wp, Hp, base, PS); const b = recorder(); hazel(() => J.value.catCloud(PS.flat(), Wp, Hp, base, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++; console.log("DIFFER catCloud", i, q, JSON.stringify(a.log[q]).slice(0, 300), JSON.stringify(b.log[q]).slice(0, 300)); } } }
// (2026-12-05, ^ticket(984)) the cat clouds' shapes too, lobes and ears: the page's catCloudShapeJS (its geometry, then catCloudPaintJS) against Sky.hz catCloudAll, many shapes and sizes
for (let i = 0; i < 90; i++) { const shape = i % 23, Wp = Math.ceil((60 + i * 5.7) * 1.3), Hp = Math.ceil((60 + i * 5.7) * 0.5 * 1.3);
  const a = recorder(); P.catCloudShapeJS(a.g, Wp, Hp, shape); const b = recorder(); hazel(() => J.value.catCloudAll(shape, Wp, Hp, 43758.5453, Math.PI, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++; console.log("DIFFER catCloudAll", i, q, JSON.stringify(a.log[q]).slice(0, 300), JSON.stringify(b.log[q]).slice(0, 300)); } } }
// (2026-12-05, ^ticket(908)) the dreams' whole layer: rings in view and out, hidden, taken at every stage; constellations in view
// and out, stars taken, lines between, one just done celebrating; many cameras and clocks
for (let i = 0; i < 120; i++) { const s = [25, 32.5, 56 * 1.3, 17.333333333333332, 40][i % 5], now = 20000 + i * 377.31, camX = 10 + i * 3.7, camY = 60 + (i % 7);
  const x0 = (camX - 2) * s, x1 = (camX + 40 + 2) * s, ya = camY - 2, yb = camY + 22 + 2;
  const qs = []; for (let q = 0; q < 30; q++) { const st = (q + i) % 7 === 0 ? 1 : (q + i) % 5 === 0 ? 2 : 0; qs.push(camX - 10 + q * 2.3, camY + 3 + (q % 9) * 2.9, q * 3 + i, st, st === 2 ? now - ((q * 97 + i * 31) % 900) : 0); }
  const ks = []; for (let K = 0; K < 4; K++) { const n = 5 + (K + i) % 4, done = (K + i) % 3 === 0 ? 1 : 0, kat = now - ((K * 613 + i * 211) % 2500), x00 = camX - 20 + K * 17;
    const rs = done ? Array.from({ length: 85 }, (_, q) => { const v = Math.sin((K * 97 + 5) * 71.3 + q * 13.7) * 43758.5453; return v - Math.floor(v); }) : [];
    const L = []; for (let q = 0; q + 1 < n; q++) L.push(q, q + 1); if (n > 5) L.push(0, n - 1);
    ks.push(K, done, kat, n, L.length, rs.length, x00, x00 + (n - 1) * 1.6);
    for (let q = 0; q < n; q++) { const tk = (q * 3 + K + i) % 4 === 0 ? 1 : 0; ks.push(x00 + q * 1.6, camY + 4 + (q % 3) * 1.2, q, tk, tk ? now - ((q * 131 + i * 17) % 1000) : 0); }
    ks.push(...L, ...rs); }
  const a = recorder(); P.dreamLayerJS(a.g, qs, ks, s, now, x0, x1, ya, yb); const b = recorder(); hazel(() => J.value.dream(qs, ks, s, now, x0, x1, ya, yb, Math.PI, buf, at), b); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++; console.log("DIFFER dream", i, q, a.log.length, b.log.length, JSON.stringify(a.log[q]).slice(0, 300), JSON.stringify(b.log[q]).slice(0, 300)); } } }
// (2026-12-05, ^ticket(975)) a dream's night sky: many cameras, high and low, view sizes and clocks
{ const R = i => { const v = Math.sin(777 * 71.3 + i * 13.7) * 43758.5453; return v - Math.floor(v); }, rs = []; for (let i = 0; i < 120; i++) rs.push(R(i), R(i + 100), R(i + 200), R(i + 300));
  for (let i = 0; i < 60; i++) { const [W, H] = [[1280, 720], [800, 600], [375, 812], [1920, 1080]][i % 4], now = 3000 + i * 911.3, camX = -40 + i * 17.3, camY = 150 - i * 4.7, s = [25, 37, 56, 17.333333333333332][i % 4];
    const a = recorder(); P.dreamSkyJS(a.g, now, W, H, camX, camY, s); const b = recorder(); hazel(() => J.value.dreamNight(now, W, H, camX, camY, s, rs, buf, at), b); pics++; calls += a.log.length;
    if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++; console.log("DIFFER dreamNight", i, q, a.log.length, b.log.length, JSON.stringify(a.log[q]).slice(0, 300), JSON.stringify(b.log[q]).slice(0, 300)); } } } }
// (2026-12-05, ^ticket(975)) the beds' layer: tents in view and out, with and without the sign, many cameras and clocks
for (let i = 0; i < 60; i++) { const s = [25, 37, 56, 17.333333333333332][i % 4], camX = 20 + i * 5.3, vw = 30 + (i % 5) * 7, now = 4000 + i * 517.3, sg = i % 3 ? 1 : 0, label = "😴 ↓ sleep", tw = 60 + i;
  const ts = []; for (let q = 0; q < 8; q++) ts.push(camX - 12 + q * 9.1, 100 + (q % 4));
  const a = recorder(); P.bedsLayerJS(a.g, ts, s, camX, vw, sg, camX + 7.5, 102, now, label, tw); const b = recorder(); P.setStrs([label]); hazel(() => J.value.beds(ts, s, camX, vw, sg, camX + 7.5, 102, now, tw, buf, at), b); P.setStrs([]); pics++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++; console.log("DIFFER beds", i, q, a.log.length, b.log.length, JSON.stringify(a.log[q]).slice(0, 300), JSON.stringify(b.log[q]).slice(0, 300)); } } }
// (2026-12-05, ^ticket(975)) the mood: a dream's fireflies over land of many heights (some under it), a night's tint at many depths,
// both and neither; many cameras, view sizes and clocks
{ const R = (sd, i) => { const v = Math.sin(sd * 71.3 + i * 13.7) * 43758.5453; return v - Math.floor(v); }, ns = []; for (let i = 0; i < 60; i++) ns.push(R(4242, i), R(4242, i + 100), R(4242, i + 200), R(4242, i + 300));
  const sprs = Array.from({ length: 12 }, (_, k) => ({ id: "f" + k }));
  for (let i = 0; i < 80; i++) { const [W, H] = [[1280, 720], [800, 600], [375, 812], [1920, 1080]][i % 4], T = [25, 37, 56, 17.333333333333332][i % 4], now = 7000 + i * 1311.7, camX = 30 + i * 9.7, camY = 80 + (i % 7) * 3.3;
    const n = [0, 0.3, 0.72, 0.5][(i >> 2) % 4], dream = i % 3 ? 1 : 0, fs = []; for (let q = 0; q < 28; q++) fs.push(R(i * 13 + 5, q), R(i * 13 + 5, q + 100), R(i * 13 + 5, q + 200), R(i * 13 + 5, q + 300));
    const ww = 896, cA = Math.max(0, Math.floor(camX)), cB = Math.min(ww - 1, Math.floor(camX + W / T) + 1), tops = []; for (let c = cA; c <= cB; c++) tops.push(camY + 8 + Math.round(6 * Math.sin(c * 0.3)));
    const a = recorder(); P.moodLayerJS(a.g, now, W, H, n, 0.72, dream, fs, ns, camX, camY, T, tops, cA, ww, sprs); const b = recorder(); P.setCvs(sprs); hazel(() => J.value.mood(now, W, H, n, 0.72, dream, fs, ns, camX, camY, T, tops, cA, ww, buf, at), b); pics++; calls += a.log.length;
    if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++; console.log("DIFFER mood", i, q, a.log.length, b.log.length, JSON.stringify(a.log[q]).slice(0, 300), JSON.stringify(b.log[q]).slice(0, 300)); } } } }
console.log(`${pics} clouds and flashes painted both ways, ${calls} calls: the same as 32-bit floats in all but ${bad}`);
console.log(bad ? `CLOUDS-CHECK: ${bad} DIFFER` : "CLOUDS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
