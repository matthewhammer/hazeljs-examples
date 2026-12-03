// node/gnome-check.mjs (^ticket(908), 0.0.206): Gnome world's gnome facing us, the page's own gnomeJS (with the heroes' looks,
// catTail and kitHas, run here as they are, with the region "gnome: begin" to "gnome: end" and the ground's replayCalls), drawn two
// ways onto a canvas that writes down every call, and Hazel's command buffer (Gnome.gnome, replayed); every drawing call compared,
// for every hero, every way he faces, stepping or still, cheering, swimming the crawl or treading, his diving gear, running shoes,
// flippers, the love shooter, the lantern lit or not or none, the cat tail behind him.
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/gnome-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- gnome: begin"), wb = app.indexOf("// ---- gnome: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the gnome's region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");
const BACK = [grab(/const F_LADDER = 1[^\n]*\n/)].join("");

// ---- a canvas that writes down what is drawn: each fill, fillRect and stroke, with its path, colour, opacity and line width
class Path2DRec { constructor() { this.ops = []; } rect(...args) { this.ops.push(["R", ...args]); } }
globalThis.Path2D = Path2DRec;
// (a colour as the canvas takes it: #rrggbb and rgb(r,g,b) the same)
const col = c00 => { if (typeof c00 !== "string") return c00; const c0 = c00.replace(/\s+/g, ""); const m8 = c0.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (m8) return `rgba(${parseInt(m8[1], 16)},${parseInt(m8[2], 16)},${parseInt(m8[3], 16)},${+(parseInt(m8[4], 16) / 255).toFixed(3)})`; const c = /^#[0-9a-f]{3}$/i.test(c0) ? "#" + [...c0.slice(1)].map(x => x + x).join("") : c0; const m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); return m ? `rgb(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)})` : c; };
function recorder() {
  const log = []; let path = [];
  const g = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, plain: false,
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, quadraticCurveTo(a, b, x, y) { path.push(["Q", a, b, x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); }, bezierCurveTo(...args) { path.push(["B", ...args]); }, lineCap: "butt",
    translate(x, y) { log.push({ op: "translate", x, y }); }, rotate(a) { log.push({ op: "rotate", a }); }, scale(x, y) { log.push({ op: "scale", x, y }); }, roundRect(...args) { path.push(["RR", ...args]); }, arc(...args) { path.push(["A", ...args]); }, ellipse(...args) { path.push(["E", ...args]); },
    createLinearGradient(...args) { return { lin: args, stops: [], addColorStop(o, c) { this.stops.push([o, col(c)]); } }; },
    createRadialGradient(...args) { return { rad: args, stops: [], addColorStop(o, c) { this.stops.push([o, col(c)]); } }; },
    drawImage(img, ...args) { log.push({ op: "drawImage", img: img && img.key, args, alpha: this.globalAlpha }); }, lineJoin: "miter",
    setLineDash(d) { log.push({ op: "dash", d: d.slice() }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: col(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: col(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, join: this.lineJoin, alpha: this.globalAlpha }); },
    strokeRect(...args) { log.push({ op: "strokeRect", args, line: col(this.strokeStyle), width: this.lineWidth }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- made-up gnomes
let seed = 2121; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const GN = [grab(/const KIT = [^\n]*\n/), grab(/  const HEROES = \{[\s\S]*?\n  \};\n/), grab(/const heroLook = [^\n]*\n/), grab(/const loverAt = [^\n]*\n/), grab(/const TAIL_BANDS = [^\n]*\n/),
  "const miscHz = () => false, MSH = {}, miscOf = () => null;\n", grab(/const tailWag = [^\n]*\n[^\n]*\n[^\n]*\n/), fnOf("catTail"), fnOf("gnomeJS"), fnOf("gnomeProfileJS")].join("");
const S = { frame: 5000 };
const make = new Function("Q", "text", "TNOW", "S", "WW", "WH", "T",
  `let ctx = null; let LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${GN}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, GNH, gnome, GSH, gnomeProfile, setCtx: g => { ctx = g; }, ctxOf: () => ctx };`);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Gnome.hz", ROOT), "utf8");
const result = { hazel: Hazel.build || null, views: [] };
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, fills: 0, strokes: 0 };
let bad = 0, J = null;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const HEROS = ["dad", "mom", "girl", "boy"];
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), S, 300, 100, 32);
{ const t0 = performance.now(); J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Gnome", text: mod }], tail: "Gnome.gnome" });
  result.buildMs = +(performance.now() - t0).toFixed(1);
  if (!(J && J.ok && J.compiled)) { console.log("Gnome.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, holes: J && J.holes, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
  console.log(`Gnome.hz built and compiled in ${result.buildMs} ms (Hazel ${Hazel.build || "?"})`); }
P.GNH.fn = J.value;
for (let k = 0; k < 64; k++) {
  const hero = HEROS[k % 4], d = Math.floor(k / 4) % 4, now = 1000 + rnd() * 90000;
  S.hero = hero; S.g = { kit: [0, 1, 2, 3][Math.floor(k / 16) % 4], swim: k % 5 === 0, under: k % 7 === 0 }; S.tail = k % 3 === 0 ? { on: true, fly: k % 2, meter: 60, wagAt: k % 6 === 0 ? now - 100 : -1e9 } : null;
  const pose = k % 9 === 4 ? { swim: true, stroke: true, t: now } : k % 9 === 7 ? { swim: true, stroke: false, t: now } : k % 9 === 8 ? { swim: true, stroke: true, under: true, t: now } : null;
  const args = [100 + rnd() * 600, 100 + rnd() * 400, 20 + rnd() * 40, d, k % 2 === 0, k % 3 !== 1, now, k % 5 === 1, k % 6 === 2, k % 8 !== 5, k % 11 === 3, pose, k % 13 === 6 ? HEROS[(k + 1) % 4] : null];
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.gnome(P.ctxOf(), ...args, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.fills += js.filter(c => c.op === "fill").length; tally.strokes += js.filter(c => c.op === "stroke").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i], before: x[i - 1] }; return null; };
    if (bad <= 3) console.log("DIFFER", k, hero, d, JSON.stringify(firstDiff(js, act)).slice(0, 1400)); }
  result.views.push({ k, hero, d, calls: js.length, buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" }); }
// ---- the gnome from the side (GnomeSide.profile): running, jumping up and down, swimming the crawl, treading, riding, every hero
const modS = fs.readFileSync(new URL("draw/GnomeSide.hz", ROOT), "utf8");
const JS2 = Hazel.jitProgram({ preamble: P.preambleFor(pre, modS), modules: [{ name: "GnomeSide", text: modS }], tail: "GnomeSide.profile" });
if (!(JS2 && JS2.ok && JS2.compiled)) { console.log("GnomeSide.hz did not build:", JSON.stringify({ ok: JS2 && JS2.ok, compiled: JS2 && JS2.compiled, reason: JS2 && JS2.reason, errors: ((JS2 && JS2.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.GSH.fn = JS2.value; console.log("GnomeSide.hz built and compiled");
for (let k = 0; k < 64; k++) {
  const hero = HEROS[k % 4], now = 1000 + rnd() * 90000;
  S.hero = hero; S.g = { kit: [0, 1, 2, 3][Math.floor(k / 16) % 4], swim: k % 5 === 0, under: k % 7 === 0 }; S.tail = k % 3 === 0 ? { on: true, fly: k % 2, meter: 60, wagAt: -1e9 } : null;
  const pose = k % 8 === 2 ? { swim: true, stroke: true, t: now } : k % 8 === 5 ? { swim: true, stroke: false, t: now } : k % 8 === 7 ? { ride: true } : null;
  const args = [100 + rnd() * 600, 100 + rnd() * 400, 20 + rnd() * 40, rnd() < 0.5 ? -1 : 1, k % 3 !== 1, k % 4 !== 3, (rnd() - 0.5) * 400, now, k % 5 === 1, pose, k % 13 === 6 ? HEROS[(k + 1) % 4] : null];
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.gnomeProfile(P.ctxOf(), ...args, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.fills += js.filter(c => c.op === "fill").length; tally.strokes += js.filter(c => c.op === "stroke").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i], before: x[i - 1] }; return null; };
    if (bad <= 3) console.log("DIFFER (side)", k, hero, JSON.stringify(firstDiff(js, act)).slice(0, 1400)); }
  result.views.push({ k, hero, side: true, calls: js.length, buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" }); }
result.tally = tally;
console.log(`${tally.views} gnomes, ${tally.calls} calls in all (${tally.fills} fills, ${tally.strokes} strokes): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32})`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `GNOME-CHECK: ${bad} DIFFER` : "GNOME-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
