// node/trees-check.mjs (a copy of node/houses-check.mjs's recorder) (2026-12-01; Matthew: "let's go onward, towards 100% Hazel, via hazel-jit"): the houses' kept pictures,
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
const block = (start, end) => { const a = app.indexOf(start); if (a < 0) throw new Error("not in app.js: " + start); return app.slice(a, app.indexOf(end, a) + end.length); };
const HELPERS = [grab(/const seededR = [^\n]*\n/), grab(/const poly = [^\n]*\n/), block("  const PADS = [", "\n  });\n"), fn("pad"), grab(/const BUSH_GREENS = [^\n]*\n/),
  grab(/  const bushSpriteJS = [^\n]*\n/), fn("bushPaintJS"),   // (2026-12-04: the bush's painter a function of its own, for the cat level's bushes)
  grab(/const mixHex = [^\n]*\n[^\n]*\n/), grab(/const hyp = [^\n]*\n/), grab(/const atan2h = [^\n]*\n/), grab(/const cubicAt = [^\n]*\n/), grab(/const cubicTan = [^\n]*\n/),
  fn("growLimbs"), fn("drawLimbs"), fn("leafyFrame"), fn("leafyTree"), fn("taper"), fn("pineTree"), fn("taper3"), fn("weepingWillow"), fn("tallCrown"), fn("paintTall"), fn("greatCrown"), fn("crownBox"), fn("greatSprite"), fn("subCubic"), fn("fallenOf"), fn("paintFallen"), fn("paintPropRoots"), block("  const TREE_LOOK = {", "} };\n"), grab(/const rgbTexts = new Map\(\)[^\n]*\n/), grab(/const rgbText = [^\n]*\n/), grab(/const rgbaText = [^\n]*\n/)].join("");
// (sprite: the painter handed back, to be called with a recording canvas)
const P = new Function(`let ctx = null; const S = {}; const sprite = (key, w, h, ox, oy, paint) => paint; const treesHz = () => false, takesHz = () => false, makeHz = () => false, MKH = {}; const landY = c => 60 + ((c * 7) % 5) * 0.5, inside = (c, r) => c >= 0 && c < 896, surf0 = new Float32Array(896).fill(60); S.rivers = [{ x: 300, w: 14, bed: Array.from({ length: 14 }, (_, j) => 64 + (j % 4) * 0.5) }, { x: 620, w: 10, bed: Array.from({ length: 10 }, (_, j) => 63 + (j % 3) * 0.5) }]; const riverAt = x => S.rivers.find(R => x >= R.x && x < R.x + R.w) || null; ${HELPERS}${fn("replayCalls")}
  return { setCtx: c => { ctx = c; }, bushSprite: bushSpriteJS, replayCalls, great: (g, G, u) => greatSprite(G)(g, u), fallenOf, paintFallen, landY, inside, hyp, paintPropRoots, riverAt, rivers: () => S.rivers, surf0, willow: (g, t, u, part) => weepingWillow(g, t, t.h * 1.1, u, part), tall: (g, t, u, part) => paintTall(g, t, t.h * 1.45 * (t.kind === 4 ? 1.1 : 1), u, part), pine: (g, t, u, part) => { const hT = t.h, sc = hT * 1.1 * u / 200; g.scale(sc, sc); if (part === "back") { g.fillStyle = "#5e3d22"; g.beginPath(); g.moveTo(-6, 2); g.lineTo(-2, -190); g.lineTo(2, -190); g.lineTo(6, 2); g.fill(); g.strokeStyle = "#5e3d22"; g.lineWidth = 3; g.beginPath(); for (let j = 0; j < 7; j++) { const y = -30 - j * 22, w = 50 * (1 - j / 8); g.moveTo(0, y); g.lineTo(-w, y + 10); g.moveTo(0, y - 6); g.lineTo(w, y + 4); } g.stroke(); return; } pineTree(g, t.seed + 1, ["#1f5f3a", "#245f34", "#2a6b3c"][t.seed % 3], 6 + Math.floor(t.h / 5)); }, leafy: (g, t, u, part) => { const hT = t.h, sc = hT * u / 330; g.scale(sc, sc); leafyTree(g, t.seed + 1, { ...(TREE_LOOK[t.kind] || TREE_LOOK[0]), bare: part === "back", tile: 330 / hT, px: sc }); } };`)();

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

// ---- Hazel's trees
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Trees.hz", ROOT), "utf8");
const k = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k, app.indexOf("\n  }\n", k) + 4).trim())();
const t0 = performance.now();
// (two programs, as the page builds them: Trees.hz, and PinesWillows.hz)
const mod2 = fs.readFileSync(new URL("draw/PinesWillows.hz", ROOT), "utf8");
const J1 = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Trees", text: mod }], tail: "(bush = Trees.bush, leafy = Trees.leafy, tall = Trees.tall, great = Trees.great, fallen = Trees.fallen)" });
const J2 = Hazel.jitProgram({ preamble: preambleFor(pre, mod2), modules: [{ name: "PinesWillows", text: mod2 }], tail: "(pine = PinesWillows.pine, willow = PinesWillows.willow, props = PinesWillows.props)" });
const J = J1.ok && J1.compiled && J2.ok && J2.compiled ? { ok: true, compiled: true, value: { ...J1.value, ...J2.value } } : (J1.ok && J1.compiled ? J2 : J1);
if (!(J && J.ok && J.compiled)) { console.log("Trees.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
console.log(`Trees.hz built and compiled in ${(performance.now() - t0).toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
let buf = new Float32Array(1 << 16); const at = new Int32Array(1);
const hazel = (call, r) => { for (;;) { at[0] = 0; try { call(); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds") { buf = new Float32Array(buf.length * 2); continue; } throw e; } if (at[0] <= buf.length) break; buf = new Float32Array(at[0] * 2); } P.setCtx(r.g); P.replayCalls(buf, at[0]); return at[0]; };
let bad = 0, pics = 0, calls = 0, most = 0;
const one = (what, js, hz) => { const a = recorder(); js(a.g); const b = recorder(); const n = hazel(hz, b); pics++; calls += a.log.length; most = Math.max(most, n);
  if (f32(a.log) !== f32(b.log)) { bad++;
    if (bad <= 3) { let i = 0; while (i < Math.max(a.log.length, b.log.length) && f32([a.log[i]]) === f32([b.log[i]])) i++;
      console.log("DIFFER", JSON.stringify({ what, at: i, of: [a.log.length, b.log.length] }), "\n  js:   ", JSON.stringify(a.log[i]).slice(0, 700), "\n  hazel:", JSON.stringify(b.log[i]).slice(0, 700)); } } };
// the bushes: every kind, at tile sizes, at columns across the world
for (const u of [25, 56, 17.333333333333332, 40.5]) for (let x = 0; x < 896; x += 4) { const v = x % 3, b = { x, v };
  one({ bush: b, u }, g => P.bushSprite(b)(g, u), () => J.value.bush(u, Math.PI, x, v, buf, at)); }
// the leafy trees: every kind but pines and willows, front and back (bare), heights and seeds, at tile sizes
for (const u of [25, 56, 17.333333333333332]) for (let i = 0; i < 120; i++) { const t = { kind: [0, 2, 3, 5][i % 4], h: 6 + (i * 7) % 9, seed: 1000 + i * 37 };
  for (const part of ["front", "back"]) one({ leafy: t, u, part }, g => P.leafy(g, t, u, part), () => J.value.leafy(u, Math.PI, t.h, t.seed + 1, t.kind, part === "back", buf, at)); }
// the pines: front and back (its trunk and bare boughs, as the page's treeSprite paints it), heights and seeds, at tile sizes
for (const u of [25, 56, 17.333333333333332]) for (let i = 0; i < 100; i++) { const t = { kind: 1, h: 8 + (i * 5) % 20, seed: 2000 + i * 41 };
  for (const part of ["front", "back"]) one({ pine: t, u, part }, g => P.pine(g, t, u, part), () => J.value.pine(u, Math.PI, t.h, t.h, t.seed, part === "back", buf, at)); }
// the willows (silvery one in three) and the tall trees, front and back, heights and seeds, at tile sizes
for (const u of [25, 56, 17.333333333333332]) for (let i = 0; i < 60; i++) { const w = { kind: 4, h: 8 + (i * 3) % 12, seed: 3000 + i * 29 }, tt = { kind: [0, 2, 4][i % 3], h: 10 + (i * 7) % 16, seed: 4000 + i * 31, tall: true };
  for (const part of ["front", "back"]) {
    one({ willow: w, u, part }, g => P.willow(g, w, u, part), () => J.value.willow(u, Math.PI, w.h * 1.1, w.seed, part === "back", buf, at));
    one({ tall: tt, u, part }, g => P.tall(g, tt, u, part), () => J.value.tall(u, Math.PI, tt.h * 1.45 * (tt.kind === 4 ? 1.1 : 1), tt.seed, part === "back", buf, at)); } }
// the great trees: a ladder tree (30) or a stair tree (31, its trunk wider), heights, limbs under platforms on either side
for (const u of [25, 40.5, 17.333333333333332]) for (let i = 0; i < 40; i++) { const kind = i % 3 ? 30 : 31, h = 34 + (i * 11) % 40, n = 2 + i % 5, limbs = [];
  for (let k = 0; k < n; k++) limbs.push({ y: 6 + Math.floor((h - 14) * (k + 0.5) / n), side: (i + k) % 2 ? 1 : -1, len: 2 + (i * 3 + k * 5) % 5, house: -1 });
  const G = { kind, x: 100 + i * 9, foot: 120, h, limbs, half: kind === 31 ? 2 : 1, v: 7 + i * 13 };
  one({ great: { kind, h, n, v: G.v }, u }, g => P.great(g, G, u), () => J.value.great(u, Math.PI, G.h, G.half, G.v, G.limbs.map(l => ({ y: l.y, side: l.side, len: l.len })), buf, at)); }
// the fallen trees: every kind, the trunk whole or cut, limbs taken, lying either way on uneven ground
for (const s0 of [25, 40.5, 17.333333333333332]) for (let i = 0; i < 60; i++) { const kind = [0, 1, 2, 3, 4][i % 5], t = { kind, x: 100 + i * 11, h: 10 + (i * 7) % 18, seed: 5000 + i * 23, fallDir: i % 2 ? 1 : -1 };
  const F = P.fallenOf(t); F.trunk = [1, 2 / 3, 1 / 3, 0][i % 4]; for (let j = 1; j < F.segs.length; j++) if ((i * 7 + j * 3) % 5 === 0) F.gone[j] = 1;
  const fl = { t, F }, dir = t.fallDir || 1, lt = P.hyp(F.segs[0].P[3][0], F.segs[0].P[3][1]), ground = [];
  for (let k = 1; k <= lt; k++) { const c = t.x + dir * k; if (P.inside(c, 0)) ground.push(P.landY(c)); }
  const ls = F.segs.map((sg, j) => ({ x0: sg.P[0][0], y0: sg.P[0][1], x1: sg.P[1][0], y1: sg.P[1][1], x2: sg.P[2][0], y2: sg.P[2][1], x3: sg.P[3][0], y3: sg.P[3][1], w0: sg.w0, w1: sg.w1, lvl: sg.lvl, k: sg.k, parent: sg.parent, gone: !!F.gone[j] }));
  one({ fallen: { kind, h: t.h, trunk: F.trunk }, u: s0 }, g => P.paintFallen(g, fl, s0), () => J.value.fallen(s0, Math.PI, kind, t.x, dir, P.landY(t.x), ground, ls, F.trunk, buf, at)); }
// the prop roots: every kind, tall or not, by the water or not, columns over land, banks and river beds
for (const s0 of [25, 40.5, 17.333333333333332]) for (let i = 0; i < 80; i++) { const kind = [0, 1, 2, 3, 4][i % 5], tx = [290, 305, 318, 612, 640, 100 + i * 3][i % 6], t = { kind, x: tx, h: 8 + (i * 7) % 20, seed: 6000 + i * 19, tall: i % 7 === 0 };
  const x = (tx + 0.5) * s0, y = P.landY(tx) * s0, wet = P.rivers().some(R => Math.abs(tx + 0.5 - (R.x + R.w / 2)) < R.w / 2 + 7), lands = [];
  for (let c0 = tx - 6; c0 <= tx + 6; c0++) { if (!P.inside(c0, P.surf0[c0] || 0)) { lands.push(-1e9); continue; } const R = P.riverAt(c0 + 0.5); const ey = R ? R.bed[Math.max(0, Math.min(R.w - 1, c0 - R.x))] : P.landY(c0); lands.push(Math.min(ey, P.landY(tx) + 4) + 0.15); }
  one({ props: { kind, tx, tall: t.tall, wet }, u: s0 }, g => P.paintPropRoots(g, t, x, y, s0), () => J2.value.props(s0, t.seed, kind, t.h, !!t.tall, tx, x, y, wet, lands, buf, at)); }
console.log(`${pics} pictures painted both ways, ${calls} calls: the same as 32-bit floats in all but ${bad}; the most buffer one took, ${most} numbers`);
console.log(bad ? `TREES-CHECK: ${bad} DIFFER` : "TREES-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
