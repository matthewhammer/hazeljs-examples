// node/birds-call-check.mjs (^ticket(919), trial): the birds drawn three ways, the page's JavaScript, Hazel's buffer replayed
// (Birds.hz) and Hazel calling the canvas itself (BirdsCall.hz, made by world/draw/make_call.py; Hazel's call, on the library
// of hazelgrove/hazel trial/908-call), compared call by call. Made from node/birds-check.mjs:
//   node --stack-size=984 node/birds-call-check.mjs <trial/908-call's hazel-lib.js>
// node/birds-check.mjs (^ticket(908), 0.0.201): Gnome world's birds, the page's own drawBird and birdBody (with BIRD, mixHex and
// waterY, run here as they are, with the region "wild: begin" to "wild: end" and the ground's replayCalls), drawn two ways onto a
// canvas that writes down every call, and Hazel's command buffer (Birds.paint, replayed); every drawing call compared, for a run of
// views over every kind, perched, hopping, pecking, flying up and down, soaring, and drakes, hens and swans, dabbling or not.
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/birds-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- wild: begin"), wb = app.indexOf("// ---- wild: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the wild's region not found in world/app.js");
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

// ---- made-up birds in a view of 40 by 24 tiles
let seed = 7171; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const BIRDS = [grab(/const BIRD = \{[\s\S]*?\n  \};\n/), grab(/const mixHex = [^\n]*\n[^\n]*\n/), ("var oddsHz = () => false;\n" + grab(/const waterY = [^\n]*\n/) + grab(/const waterYJS = [^\n]*\n/)), fnOf("birdBody"), fnOf("drawBird"),
  "function drawFrog() {}\nfunction drawBug() {}\n"].join("");
const S = { frame: 5000, frogs: [], bugs: [] };
const make = new Function("Q", "text", "TNOW", "S", "WW", "WH",
  `const isCatStyle = () => false; let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${BIRDS}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, BDH, birdsLayer, skyBirdsLayer, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), S, 300, 100);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Birds.hz", ROOT), "utf8");
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Birds", text: mod }], tail: "Birds.paint" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Birds.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, holes: J && J.holes, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.BDH.fn = J.value;
const modC = fs.readFileSync(new URL("draw/BirdsCall.hz", ROOT), "utf8");
const JC = Hazel.jitProgram({ preamble: P.preambleFor(pre, modC), modules: [{ name: "BirdsCall", text: modC }], tail: "BirdsCall.paint" });
if (!(JC && JC.ok && JC.compiled)) { console.log("BirdsCall.hz did not build:", JSON.stringify({ ok: JC && JC.ok, compiled: JC && JC.compiled, errors: ((JC && JC.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.BDH.fnCall = JC.value;
console.log(`Birds.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
const KINDS = ["sparrow", "robin", "jay", "hawk", "goose", "gull", "duck", "swan", "crow"];
const world = () => {
  S.windNow = (rnd() - 0.5) * 3;
  S.birds = Array.from({ length: 36 }, (_, k) => { const kind = KINDS[k % KINDS.length], water = kind === "duck" || kind === "swan";
    const mode = water ? "swim" : ["perch", "fly", "soar", "walk", "fly", "perch"][Math.floor(k / KINDS.length + k) % 6];
    return { kind, x: 2 + rnd() * 38, y: 2 + rnd() * 20, face: rnd() < 0.5 ? -1 : 1, mode, id: k, hop: mode === "walk" && k % 2 ? { t: rnd() } : null, peck: mode === "walk" && k % 3 === 0 ? 5 : 0,
      fly: { y0: rnd() * 10, y1: rnd() * 10 }, R: { level: 4 + rnd() * 16 }, hen: k % 2 === 1, dab: water && k % 4 === 3 ? 3 : 0 }; }); };
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, fills: 0, strokes: 0 };
let bad = 0;
for (let k = 0; k < 20; k++) {
  world(); const v = { s: k % 4 === 3 ? 47.5 : 32, c0: 0, c1: 40 - (k % 3) * 8, r0: 0, r1: 24 - (k % 2) * 6, now: 1000 + k * 1234.5 };
  // (0.0.208: and a flock up in the sky, geese or gulls, in the view's pixels, their wings at any beat)
  const flock = k % 2 ? "goose" : "gull", sky = Array.from({ length: 2 + (k % 8) }, () => ({ x: rnd() * 1280, y: rnd() * 700, face: k % 3 ? 1 : -1, flap: k % 4 === 1 ? 0.3 : rnd() * 400 }));
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.birdsLayer(v.s, v.now, v.c0, v.c1, v.r0, v.r1, mode); P.skyBirdsLayer(sky, flock, v.s, v.now, mode); return r.log; };
  const js = draw("js"), act = draw("call");   // (the comparison below is the JavaScript against Hazel's direct calls)
  tally.views++; tally.calls += js.length; tally.numbers += P.BDH.at[0]; tally.fills += js.filter(c => c.op === "fill").length; tally.strokes += js.filter(c => c.op === "stroke").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.BDH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.fills} fills, ${tally.strokes} strokes): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `BIRDS-CALL-CHECK: ${bad} DIFFER` : "BIRDS-CALL-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
