// node/magic-check.mjs (2026-12-01, towards 100% Hazel: the gem finder's compass and the cat head gem, the page's gemCompassJS and catHeadGemJS against world/draw/Magic.hz's compass and cathead; a copy of node/confetti-check.mjs's recorder) (2026-12-01; Matthew: "let's go onward, towards 100% Hazel, via hazel-jit"): the houses' kept pictures,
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
const P = new Function(`let ctx = null, REPLAY_STRS = [], REPLAY_CVS = [], VW = 25, VH = 14; const S = { cam: { x: 0, y: 0 } }; const LEVELS = { "1": { label: "the digging world", icon: "⛏️" }, "2": { label: "N’s flying world" }, "3": {} }; const levelOf = k => LEVELS[k]; const CAT_PINK = "#ff6fae", CAT_TEAL = "#7ef9ff", CAT_EAR = "#ff8fc8"; let T = 32; ${HELPERS}${fn("gemCompassJS")}${fn("catHeadGemJS")}${fn("drawLanternJS")}${fn("drawCatFaceJS")}${fn("halloweenLayerJS")}${fn("catTreeEarsJS")}${fn("catTreeLayerJS")}${fn("catHouseLayerJS")}${fn("catFolkJS")}${fn("catBushMarksJS")}${fn("catBushJS")}${fn("houseGeom")}${grab(/const hexOf = [^\n]*\n/)}${grab(/const mixHex = [^\n]*\n[^\n]*\n/)}${fn("drawBat")}${fn("checkerPaintJS")}${fn("drawOwlJS")}${fn("drawWebJS")}${fn("catEarJS")}${fn("drawVortexJS")}${fn("replayCalls")}
  return { setCtx: c => { ctx = c; }, setStrs: a => { REPLAY_STRS = a; }, setCvs: a => { REPLAY_CVS = a; }, halloweenLayerJS, catTreeEarsJS, catTreeLayerJS, catHouseLayerJS, catFolkJS, catBushJS, setView: (cx, cy, w, h) => { S.cam.x = cx; S.cam.y = cy; VW = w; VH = h; }, levelOf, gemCompassJS, catHeadGemJS, drawVortexJS, replayCalls, drawLanternJS, drawCatFaceJS, checkerPaintJS, drawOwlJS, drawWebJS, catEarJS, setT: t => { T = t; } };`)();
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
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalAlpha: 1, globalCompositeOperation: "source-over", font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic",
    measureText(t) { return { width: [...t].length * parseFloat(this.font.replace(/^bold /, "")) * 0.55 }; },
    fillText(text, x, y) { log.push({ op: "fillText", text, x, y, font: this.font, align: this.textAlign, base: this.textBaseline, fill: style(this.fillStyle), alpha: this.globalAlpha, comp: this.globalCompositeOperation }); },
    beginPath() { path = []; }, closePath() { path.push(["Z"]); },
    moveTo(x, y) { path.push(["M", x, y]); }, lineTo(x, y) { path.push(["L", x, y]); },
    quadraticCurveTo(...a) { path.push(["Q", ...a]); }, bezierCurveTo(...a) { path.push(["B", ...a]); },
    arc(x, y, r, a0, a1, ccw) { path.push(["A", x, y, r, a0, a1, !!ccw]); }, ellipse(...a) { path.push(["E", ...a.slice(0, 7), !!a[7]]); },
    rect(...a) { path.push(["R", ...a]); }, roundRect(x, y, w, h, r) { path.push(["RR", x, y, w, h, Array.isArray(r) ? r : [r]]); },
    createLinearGradient(...a) { return grad("linear", a); }, createRadialGradient(...a) { return grad("radial", a); },
    save() { this.$st = [...(this.$st || []), [this.font, this.textAlign, this.textBaseline, this.globalCompositeOperation, this.lineCap, this.globalAlpha, this.fillStyle, this.strokeStyle, this.lineWidth]]; log.push({ op: "save" }); },
    restore() { const t = (this.$st || []).pop(); if (t) [this.font, this.textAlign, this.textBaseline, this.globalCompositeOperation, this.lineCap, this.globalAlpha, this.fillStyle, this.strokeStyle, this.lineWidth] = t; log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    translate(x, y) { log.push({ op: "translate", x, y }); }, rotate(a) { log.push({ op: "rotate", a }); }, scale(x, y) { log.push({ op: "scale", x, y }); },
    fill() { log.push({ op: "fill", path: path.slice(), fill: style(this.fillStyle), alpha: this.globalAlpha, comp: this.globalCompositeOperation }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: style(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, join: this.lineJoin, alpha: this.globalAlpha, comp: this.globalCompositeOperation }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    clip() { log.push({ op: "clip", path: path.slice() }); }, drawImage(cv, x, y) { log.push({ op: "img", id: cv.id, x, y, alpha: this.globalAlpha }); }, strokeRect(...args) { log.push({ op: "strokeRect", args, line: style(this.strokeStyle), width: this.lineWidth }); },
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));

// ---- Hazel's magic
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Magic.hz", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k0, app.indexOf("\n  }\n", k0) + 4).trim())();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Magic", text: mod }], tail: "(coins = Magic.coins, rainbows = Magic.rainbows, compass = Magic.compass, cathead = Magic.cathead, vortex = Magic.vortex, lantern = Magic.lantern, catface = Magic.catface, checker = Magic.checker, owl = Magic.owl, web = Magic.web, catEar = Magic.catEar, halloween = Magic.halloween, treeEars = Magic.treeEars, catTree = Magic.catTree, catHouse = Magic.catHouse, catFolk = Magic.catFolk, bushMarks = Magic.bushMarks, catBush = Magic.catBush)" });
if (!(J && J.ok && J.compiled)) { console.log("Magic.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
let buf = new Float32Array(1 << 11); const at = new Int32Array(1);
const hazel = (call, r) => { for (;;) { at[0] = 0; try { call(); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds") { buf = new Float32Array(buf.length * 2); continue; } throw e; } if (at[0] <= buf.length) break; buf = new Float32Array(at[0] * 2); } P.setCtx(r.g); P.replayCalls(buf, at[0]); return at[0]; };
let bad = 0, n = 0, calls = 0;
const cmp = (what, js, hz) => { const a = recorder(); P.setCtx(a.g); js(a.g); const b = recorder(); hazel(hz, b); n++; calls += a.log.length;
  if (f32(a.log) !== f32(b.log)) { bad++; if (bad <= 3) { let q = 0; while (q < Math.max(a.log.length, b.log.length) && f32([a.log[q]]) === f32([b.log[q]])) q++;
    console.log("DIFFER", JSON.stringify({ what, at: q, of: [a.log.length, b.log.length] }), "\n  js:   ", JSON.stringify(a.log[q]).slice(0, 500), "\n  hazel:", JSON.stringify(b.log[q]).slice(0, 500)); } } };
for (const u of [25, 32.5, 56 * 1.3, 17.333333333333332]) for (let i = 0; i < 60; i++) { const now = 1000 + i * 977.3, ang = i * 0.731 - 3;
  cmp({ compass: u, i }, g => P.gemCompassJS(g, u, ang, now), () => J.value.compass(u, ang, now, Math.PI, buf, at));
  cmp({ cathead: u, i }, g => P.catHeadGemJS(g, u, now * 1.37), () => J.value.cathead(u, now * 1.37, buf, at)); }
// ---- (2026-12-01) the vortex, with and without its label, in view and out of it
const VSEEN = [0, 0];
for (const s of [25, 32.5, 56 * 1.3, 17.333333333333332]) for (let i = 0; i < 40; i++) { const now = 1000 + i * 977.3, to = String(1 + (i % 3)), V = { x: 10 + (i % 7) * 4.3, y: 30 + (i % 5) * 1.7, to };
  const cx = (i % 11) * 3 - 5, cy = 20 + (i % 4) * 4; P.setView(cx, cy, 25, 14);
  const L = P.levelOf(to), label = L && L.label ? (L.icon ? L.icon + " " : "") + L.label : "", tw = [...label].length * Math.round(0.5 * s) * 0.55;
  const ra = recorder(); P.setCtx(ra.g); P.drawVortexJS(V, s, now); VSEEN[0] += ra.log.length > 0; VSEEN[1] += ra.log.some(e => e.op === "fillText");
  cmp({ vortex: s, i }, g => P.drawVortexJS(V, s, now), () => { P.setStrs([label]); return J.value.vortex(V.x, V.y, s, now, cx, cy, 25, 14, !!label, tw, buf, at); }); }
// ---- (2026-12-05) the cat level's Halloween: jack-o'-lanterns at many moments, the popping cat faces fading, checker clouds' pictures of every
// width and check the level has, at several tile sizes
let HW = 0;
for (const u of [25 * 0.9, 32.5 * 0.9, 56 * 1.3 * 0.9, 17.333333333333332]) for (let i = 0; i < 40; i++) { const now = 1000 + i * 977.3, k = i % 9 + 0.37 * i;
  cmp({ lantern: u, i }, g => P.drawLanternJS(g, 100 + i * 3.7, 300 - i * 1.3, u, k, now), () => J.value.lantern(100 + i * 3.7, 300 - i * 1.3, u, k, now, buf, at));
  const r = u * (0.18 + (i % 5) * 0.05), al = Math.max(0, 1 - (i % 7) / 6);
  cmp({ catface: u, i }, g => P.drawCatFaceJS(g, 50 + i * 9.1, 80 + i * 2.3, r, al), () => J.value.catface(50 + i * 9.1, 80 + i * 2.3, r, al, buf, at)); HW += 2; }
for (const T0 of [25, 32, 37, 56, 17.333333333333332]) for (const w of [3, 4.5, 6]) for (const ck of [0.5, 0.34, 0.22]) {
  P.setT(T0); const Wp = Math.ceil(w * T0), Hp = Math.ceil(w * 0.62 * T0);
  cmp({ checker: [T0, w, ck] }, g => P.checkerPaintJS(g, Wp, Hp, ck), () => J.value.checker(Wp, Hp, T0, ck, Math.PI, buf, at)); HW++; }
// (the owls, hooting or not, eyes open or shut; the cobwebs in every corner, a spider in some)
for (const u of [25 * 0.42, 32.5 * 0.55, 56 * 0.6, 17.333333333333332 * 0.5]) for (let i = 0; i < 24; i++) { const hoot = i % 3 === 0, shut = i % 5 === 1, x = 40 + i * 7.3, y = 200 - i * 2.1 + (hoot ? Math.sin(i) * u * 0.03 : 0);
  cmp({ owl: u, i }, g => P.drawOwlJS(g, x, y, u, hoot, shut), () => J.value.owl(x, y, u, hoot ? 1 : 0, shut ? 1 : 0, buf, at)); HW++;
  const [dx, dy] = [[1, 1], [-1, 1], [1, -1], [-1, -1]][i % 4], a0 = Math.atan2(dy, dx) - Math.PI / 4, r = u * (1.2 + (i % 3) * 0.7), seed = i * 7 + 3;
  cmp({ web: u, i }, g => P.drawWebJS(g, x, y, r, a0, seed % 2), () => J.value.web(x, y, r, a0, seed % 2 ? 1 : 0, Math.PI, buf, at)); HW++; }
// (the tree houses' roof ears, thatched and shingled, at many tilts and sizes, in many roofs' colours)
const hex = n => "#" + n.toString(16).padStart(6, "0");
for (const s of [25, 37, 56, 17.333333333333332]) for (let i = 0; i < 24; i++) { const round = i % 2 === 0, ang = -0.6 + i * 0.05, w = 0.32 * s, h = 0.62 * s * (round ? 0.8 : 1.25) * (0.9 + 0.01 * i);
  const roofc = 0x8b4513 + i * 0x010203, dark = 0x3a1d08 + i * 0x000101, trim = 0xf5deb3 - i * 0x020100, x = 100 + i * 11.3, y = 300 - i * 3.7;
  cmp({ catEar: s, i }, g => P.catEarJS(g, x, y, ang, w, h, round, hex(roofc), hex(dark), hex(trim), s), () => J.value.catEar(x, y, ang, w, h, round ? 1 : 0, roofc, dark, trim, s, buf, at)); HW++; }
// (2026-12-05, ^ticket(975)) Halloween's whole layer: lanterns, checker clouds (gone and there, high and low), cat faces popping, the
// bats; many cameras, view sizes and clocks
for (let i = 0; i < 80; i++) { const s = [25, 37, 56, 17.333333333333332][i % 4], camX = 10 + i * 7.3, camY = 90 + (i % 9) * 1.7, vw = 25 + (i % 5) * 6, vh = 14 + (i % 3) * 4, now = 5000 + i * 733.1;
  const arts = [{ id: "a0" }, { id: "a1" }, { id: "a2" }], ls = [], qs = [], ps = [];
  for (let q = 0; q < 14; q++) ls.push(camX - 20 + q * 5, camY + 2 + (q % 7) * 3.5, q);
  for (let q = 0; q < 10; q++) qs.push(camX - 25 + q * 7.7 + 0.5, [3, 4.5, 6][q % 3], 4 + (q % 5) * 4, q, (q + i) % 4 === 0 ? 1 : 0, camY + 8 + (q % 3), q % 3, 30 + (q % 3) * 12);
  for (let q = 0; q < (i % 5); q++) ps.push(camX + 5 + q, camY + 6, 1.1 - q * 0.6, -2.2, 0.7, now - (q * 400 + i * 37) % 2000);
  cmp({ halloween: s, i }, g => P.halloweenLayerJS(g, ls, qs, ps, arts, s, now, camX, camY, vw, vh), () => { P.setCvs(arts); return J.value.halloween(ls, qs, ps, s, now, camX, camY, vw, vh, buf, at); }); HW++; }
// (2026-12-05, moved from clouds-check with ^ticket(975)) the cat level's trees' ears and leaf-pad mounds, leafy and needled, at many sizes
for (let i = 0; i < 80; i++) { const needles = i % 2 === 1, PG = needles ? ["#2f5f3a", "#3b7044", "#2a5233"] : ["#3d7a2c", "#4f9a3a", "#356b27"], pk = q => parseInt(PG[q].slice(1), 16);
  const ear = 10 + i * 0.9, apart = ear * (1.2 + (i % 7) * 0.1), ex = 200 + i * 9.7, ey = 300 - i * 2.3;
  cmp({ treeEars: i }, g => P.catTreeEarsJS(g, ex, ey, ear, apart, needles, PG), () => J.value.treeEars(ex, ey, ear, apart, needles ? 1 : 0, pk(0), pk(1), pk(2), buf, at)); HW++; }
// (2026-12-05, ^ticket(975)) a cat-level tree's marks, whole: every kind, tall and not, growing, leaning, the seeds that give a cobweb
// (either side, spider or none) and an owl (either side, hooting, blinking)
for (let i = 0; i < 160; i++) { const kind = i % 6, tall = i % 11 === 3 ? 1 : 0, s = [25, 37, 56, 17.333333333333332][i % 4], h = 3 + (i % 7) * 0.9, grow = tall ? 1 : [1, 0.6, 0.85][i % 3], oy = tall ? (i % 2 ? 9.5 : 0) : 0;
  const wide = 0.8 + (i % 5) * 0.1, lean = (i % 9 - 4) * 0.01, seed = 1000 + i * 7, frame = 500 + i * 13, owlAt = i % 4 === 1 ? frame - (i % 120) : -999, owlWho = i % 8 === 1 ? seed : -1, x = 300 + i * 3.1, y = 600 - i;
  cmp({ catTree: i }, g => P.catTreeLayerJS(g, x, y, s, kind, h, grow, tall, oy, wide, lean, seed, frame, owlAt, owlWho), () => J.value.catTree(x, y, s, kind, h, grow, tall, oy, wide, lean, seed, frame, owlAt, owlWho, Math.PI, buf, at)); HW++; }
// (2026-12-05, ^ticket(975)) a cat-level house's marks, whole: every roof, colours, seeds, columns and rows (with a cobweb and without)
for (let i = 0; i < 120; i++) { const R = i % 10, s = [25, 37, 56, 17.333333333333332][i % 4], roofc = ((0x40 + i) << 16) | ((0x30 + 2 * i) << 8) | (0x20 + i), trim = ((0xf5 - i) << 16) | ((0xde - i) << 8) | (0xb3 - i);
  const rr = q => { const v = Math.sin((i * 7 + 3) * 71.3 + q * 13.7) * 43758.5453; return v - Math.floor(v); }, x = 200 + i * 9.1, y = 500 - i * 1.7, hx = 30 + i, row = 80 + (i >> 1);
  cmp({ catHouse: i }, g => P.catHouseLayerJS(g, x, y, s, R, roofc, trim, rr(1), rr(3), rr(5), hx, row), () => J.value.catHouse(x, y, s, R, roofc, trim, rr(1), rr(3), rr(5), hx, row, Math.PI, buf, at)); HW++; }
// (2026-12-05, ^ticket(975)) the cat people: tails and faces, standing and walking either way, every coat, sizes and clocks
for (let i = 0; i < 60; i++) { const s = [25, 37, 56, 17.333333333333332][i % 4], now = 2000 + i * 611.7, vs = [], coats = [[0xe08a3c, 0xb8692a], [0x9aa0a8, 0x6e747c], [0xf5f1ea, 0xd9d2c4], [0x2b2b33, 0x17171d], [0x8a5a3a, 0x5e3c26]];
  for (let q = 0; q < 1 + (i % 4); q++) { const C = coats[(i + q) % 5]; vs.push(10 + q * 3.3 + i, 100 - q * 0.4, 0.9 + (q % 3) * 0.1, (i + q) % 3 === 0 ? 1 : 0, (i + q) % 2 ? 1 : -1, i * 3 + q, C[0], C[1]); }
  for (const part of [0, 1]) { cmp({ catFolk: i, part }, g => P.catFolkJS(g, vs, s, now, part), () => J.value.catFolk(vs, s, now, part, buf, at)); HW++; } }
// (2026-12-05, ^ticket(975), the bushes' marks moved from clouds-check) a cat-level bush's marks, whole: its ears and leaf pads, each
// kind's greens, many seeded numbers, and the columns that give a cobweb at its foot (either side, spider or none)
const GREENS = [["#1f4f24", "#285e2a", "#2f7d32", "#3a8a3c", "#47a047", "#58b050"], ["#2b4a1c", "#375f24", "#46742c", "#558a35", "#68a040", "#7fb54e"], ["#1d4630", "#265a3a", "#2f6e44", "#3b8250", "#48965c", "#5aaa6a"]];
for (let i = 0; i < 90; i++) { const G = GREENS[i % 3], rs = Array.from({ length: 18 }, (_, q) => { const v = Math.sin(i * 71.3 + q * 13.7) * 43758.5453; return v - Math.floor(v); }), pk = k => parseInt(G[k].slice(1), 16), bx = 40 + i;
  cmp({ catBush: i }, g => P.catBushJS(g, G, rs, bx), () => J.value.catBush(pk(1), pk(2), pk(3), pk(4), pk(5), rs, bx, Math.PI, buf, at)); HW++; }
console.log(`${HW} lanterns, cat faces, checker clouds, owls, cobwebs and roof ears among them`);
console.log(`${n} compasses, cat heads and vortices (${VSEEN[0]} in view, ${VSEEN[1]} labelled) drawn both ways, ${calls} calls: the same as 32-bit floats in all but ${bad}`);
console.log(bad ? `MAGIC-CHECK: ${bad} DIFFER` : "MAGIC-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
