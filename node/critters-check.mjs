// node/critters-check.mjs (^ticket(908), 0.0.202): Gnome world's squirrels and beavers, the page's own squirrelBody and drawBeaver
// (run here as they are, with the region "critters: begin" to "critters: end" and the ground's replayCalls), drawn two ways onto a
// canvas that writes down every call, and Hazel's command buffers (Critters.squirrels and Critters.beavers, replayed); every drawing
// call compared, for a run of views over squirrels red and grey, running, sitting, scared, with acorns, scolding, turned every way,
// and beavers at every job, swimming and on land.
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/critters-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- critters: begin"), wb = app.indexOf("// ---- critters: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the critters' region not found in world/app.js");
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
    setLineDash(d) { log.push({ op: "dash", d: d.slice() }); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    fill(p) { log.push({ op: "fill", path: p ? p.ops.slice() : path.slice(), fill: col(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: col(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- made-up squirrels and beavers
let seed = 6161; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const CRIT = [fnOf("squirrelBody"), fnOf("drawBeaver")].join("");
const S = { frame: 5000 };
const make = new Function("Q", "text", "TNOW", "S", "WW", "WH", "T",
  `const isCatStyle = () => false; let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${CRIT}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, CRH, squirrelsLayer, beaversLayer, setCtx: g => { ctx = g; } };`);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Critters.hz", ROOT), "utf8");
const result = { hazel: Hazel.build || null, views: [] };
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, fills: 0, strokes: 0 };
let bad = 0, J = null;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
for (const TILE of [32, 29, 47.5]) {
  const P = make(new URLSearchParams(""), async () => "", () => performance.now(), S, 300, 100, TILE);
  if (!J) { const t0 = performance.now(); J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Critters", text: mod }], tail: "(squirrels = Critters.squirrels, beavers = Critters.beavers)" });
    result.buildMs = +(performance.now() - t0).toFixed(1);
    if (!(J && J.ok && J.compiled)) { console.log("Critters.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, holes: J && J.holes, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
    console.log(`Critters.hz built and compiled in ${result.buildMs} ms (Hazel ${Hazel.build || "?"})`); }
  P.CRH.fn = J.value;
  for (let k = 0; k < 8; k++) {
    S.frame = 5000 + Math.floor(rnd() * 1000);
    const places = Array.from({ length: 12 }, (_, j) => { const q = { kind: j % 2, scared: j % 3 === 0, id: j, acorn: j % 4 === 1, scold: j % 5 === 0 ? S.frame - Math.floor(rnd() * 60) : j % 5 === 1 ? undefined : 0, face: rnd() < 0.5 ? -1 : 1 };
      return { q, x: 2 + rnd() * 38, y: 2 + rnd() * 20, rot: (rnd() - 0.5) * 3, moving: j % 3 !== 2, sit: j % 3 === 2 && j % 2 === 0 }; });
    const bs = Array.from({ length: 10 }, (_, j) => ({ B: { b: { face: j % 3 === 0 ? undefined : rnd() < 0.5 ? -1 : 1, job: [0, 1, 2, 3, 7, 3, 5, undefined, 2, 3][j] } }, x: rnd() * 1200, y: rnd() * 700, swim: j % 2 === 0 }));
    const draw = mode => { const r = recorder(); P.setCtx(r.g); P.squirrelsLayer(places, mode); r.log.push({ op: "-- beavers --" }); P.beaversLayer(bs, mode); return r.log; };
    const js = draw("js"), act = draw("act");
    tally.views++; tally.calls += js.length; tally.fills += js.filter(c => c.op === "fill").length; tally.strokes += js.filter(c => c.op === "stroke").length;
    const B = same(js, act), BF = same(f32(js), f32(act));
    tally.same += B; tally.sameF32 += BF;
    if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
      if (bad <= 3) console.log("DIFFER", TILE, k, JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
    result.views.push({ tile: TILE, k, calls: js.length, buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" }); } }
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.fills} fills, ${tally.strokes} strokes): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32})`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `CRITTERS-CHECK: ${bad} DIFFER` : "CRITTERS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
