// node/wild-check.mjs (^ticket(908), 0.0.200): Gnome world's frogs and bugs, the page's own drawFrog and drawBug (run here as they
// are, with the region "wild: begin" to "wild: end" and the ground's replayCalls), drawn two ways onto a canvas that writes down
// every call, and Hazel's command buffer (Wild.paint, replayed, the page's birds between, here a mark for each); every drawing call
// compared, for a run of views over frogs sitting, croaking, flicking their tongues and jumping, and dragonflies, bees and every
// kind of butterfly, resting and flying, some eaten.
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/wild-check.mjs <hazel-lib.js> [out.json]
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

// ---- made-up frogs and bugs in a view of 40 by 24 tiles
let seed = 9191; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const WILD = [grab(/const BFLY = [^\n]*\n/), fnOf("drawFrog"), fnOf("drawBug"), "function drawBird(b, s, now) { ctx.fillRect(b.x, b.y, 1, 1); }\n"].join("");
const S = { frame: 5000 };
const make = new Function("Q", "text", "TNOW", "S", "WW", "WH",
  `const isCatStyle = () => false; var oddsHz = () => false; let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${WILD}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, WDH, wildLayer, setCtx: g => { ctx = g; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), S, 300, 100);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Wild.hz", ROOT), "utf8");
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Wild", text: mod }], tail: "Wild.paint" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Wild.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, holes: J && J.holes, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.WDH.fn = J.value;
console.log(`Wild.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
const world = () => {
  S.frame = 5000 + Math.floor(rnd() * 100);
  S.frogs = Array.from({ length: 14 }, (_, k) => { const mode = ["sit", "sit", "jump", "swim", "jump", "sit"][k % 6], x = 2 + rnd() * 40, y = 3 + rnd() * 20;
    return { x, y, face: rnd() < 0.5 ? -1 : 1, mode, croak: k % 3 === 0 ? S.frame - Math.floor(rnd() * 50) : -1e9, tongue: k % 4 === 1 ? S.frame - Math.floor(rnd() * 14) : -1e9, tx: x + (rnd() - 0.5) * 2, ty: y - rnd(),
      jump: { x0: x - 1, x1: x + rnd() * 3, y0: y, y1: y + (rnd() - 0.5) * 2, t: rnd() * 1.2, h: 0.5 + rnd() } }; });
  S.bugs = Array.from({ length: 24 }, (_, k) => { const kind = ["dragon", "bee", "fly"][k % 3];
    return { kind, x: 1 + rnd() * 42, y: 1 + rnd() * 24, face: k % 5 === 0 ? undefined : rnd() < 0.5 ? -1 : 1, id: k, col: kind === "dragon" ? ["#2e7bd6", "#c8322a", "#1f9e8a"][k % 3] : kind === "fly" ? ["monarch", "brimstone", "white", "blue", "other"][k % 5] : undefined,
      rest: kind === "fly" && k % 2 ? 30 : 0, gone: k % 11 === 0 }; });
  S.birds = Array.from({ length: 4 }, (_, k) => ({ kind: "robin", x: 5 + k * 9, y: 6 + k })); };
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, fills: 0, strokes: 0 };
let bad = 0;
for (let k = 0; k < 20; k++) {
  world(); const v = { s: k % 4 === 3 ? 47.5 : 32, c0: 0, c1: 40 - (k % 3) * 8, r0: 0, r1: 24 - (k % 2) * 6, now: 1000 + k * 1234.5 };
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.wildLayer(v.s, v.now, v.c0, v.c1, v.r0, v.r1, mode); return r.log; };
  const js = draw("js"), act = draw("act");
  tally.views++; tally.calls += js.length; tally.numbers += P.WDH.at[0]; tally.fills += js.filter(c => c.op === "fill").length; tally.strokes += js.filter(c => c.op === "stroke").length;
  const B = same(js, act), BF = same(f32(js), f32(act));
  tally.same += B; tally.sameF32 += BF;
  if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), JSON.stringify(firstDiff(js, act)).slice(0, 900)); }
  result.views.push({ ...v, calls: js.length, numbers: P.WDH.at[0], buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.fills} fills, ${tally.strokes} strokes): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32}); ${tally.numbers} numbers written`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `WILD-CHECK: ${bad} DIFFER` : "WILD-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
