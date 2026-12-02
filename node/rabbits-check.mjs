// node/rabbits-check.mjs (^ticket(908), 0.0.203): Gnome world's rabbits, the page's own drawRabbit (with RABBIT_FUR, run here as it
// is, with the region "rabbits: begin" to "rabbits: end" and the ground's replayCalls), drawn two ways onto a canvas that writes down
// every call, and Hazel's command buffer (Rabbits.paint, replayed); every drawing call compared, for a run of views over rabbits in
// every pose (sitting, nibbling, hopping all the way through, swimming, climbing), every fur, each way, high over the ground and on
// it, and Clover in her saddle; and (0.0.208) Clover ridden, with the rider's pack and kit, the reins after the rider.
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/rabbits-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- rabbits: begin"), wb = app.indexOf("// ---- rabbits: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the rabbits' region not found in world/app.js");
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

// ---- made-up rabbits
let seed = 5151; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const RAB = [grab(/const RABBIT_FUR = [^\n]*\n/), fnOf("drawRabbit")].join("");
const S = { frame: 5000 };
const make = new Function("Q", "text", "TNOW", "S", "WW", "WH", "T",
  `let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${RAB}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, RBH, rabbitsLayer, riderLayer, RABBIT_FUR, setCtx: g => { ctx = g; } };`);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Rabbits.hz", ROOT), "utf8");
const result = { hazel: Hazel.build || null, views: [] };
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, fills: 0, strokes: 0 };
let bad = 0, J = null;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const POSES = ["sit", "hop", "nibble", "swim", "climb", undefined];
for (const TILE of [32, 29, 47.5]) {
  const P = make(new URLSearchParams(""), async () => "", () => performance.now(), S, 300, 100, TILE);
  if (!J) { const t0 = performance.now(); J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Rabbits", text: mod }], tail: "Rabbits.paint" });
    result.buildMs = +(performance.now() - t0).toFixed(1);
    if (!(J && J.ok && J.compiled)) { console.log("Rabbits.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, holes: J && J.holes, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
    console.log(`Rabbits.hz built and compiled in ${result.buildMs} ms (Hazel ${Hazel.build || "?"})`); }
  P.RBH.fn = J.value;
  for (let k = 0; k < 8; k++) {
    const now = 1000 + rnd() * 90000;
    const list = Array.from({ length: 14 }, (_, j) => { const x = rnd() * 1200, y = rnd() * 700, pose = POSES[(j + k) % POSES.length];
      return { x, y, o: { face: rnd() < 0.5 ? -1 : 1, k: j % 3 === 0 ? undefined : [0.78, 1.15][j % 2], pose, t: pose === "hop" ? (j % 4) / 3 : pose === "climb" ? rnd() * 20 : j % 5 === 0 ? undefined : 0,
        fur: j % 5 === 4 ? undefined : P.RABBIT_FUR[j % 4], ear: j % 3 === 1 ? rnd() : undefined, gy: j % 4 === 0 ? undefined : y + rnd() * 3 * TILE, saddle: j % 6 === 0, now } }; });
    // (0.0.208: and Clover ridden, in every pose, with the rider's pack, kit, both or neither, the rider drawn between (here a stand-in), the reins after)
    const riders = POSES.slice(0, 5).map((pose, j) => { const x = rnd() * 1200, y = rnd() * 700;
      return { x, y, hx: x + (rnd() - 0.5) * TILE, hy: y - rnd() * 1.4 * TILE, o: { face: rnd() < 0.5 ? -1 : 1, k: 1.15, pose, t: pose === "hop" ? (j + k) % 4 / 3 : pose === "climb" ? rnd() * 20 : 0,
        saddle: true, rider: true, kit: (j + k) % 2 ? "diver" : null, pack: (j + k) % 3 === 0, fur: P.RABBIT_FUR[0], gy: y + rnd() * 2 * TILE, now } }; });
    const draw = mode => { const r = recorder(); P.setCtx(r.g); P.rabbitsLayer(list, mode);
      for (const R of riders) P.riderLayer(R, () => { r.g.fillStyle = "#123456"; r.g.fillRect(R.x, R.y, 3, 4); }, mode); return r.log; };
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
console.log(bad ? `RABBITS-CHECK: ${bad} DIFFER` : "RABBITS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
