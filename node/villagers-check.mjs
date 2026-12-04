// node/villagers-check.mjs (^ticket(908), 0.0.204): Gnome world's villagers, the page's own drawVillager, drawVillagerProfile and
// drawBusy (with mixHex and the villagers' palettes, run here as they are, with the region "villagers: begin" to "villagers: end" and
// the ground's replayCalls), drawn two ways onto a canvas that writes down every call, and Hazel's command buffer (Villagers.paint,
// replayed); every drawing call compared, for a run of views over gnomes, wives and children of every look, standing (holding each
// thing, blinking or not), walking each way at every step, and busy at every room's work.
// No browser: Node and Hazel's library.
//   node --stack-size=8000 node/villagers-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- villagers: begin"), wb = app.indexOf("// ---- villagers: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the villagers' region not found in world/app.js");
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
    strokeRect(...args) { log.push({ op: "strokeRect", args, line: col(this.strokeStyle), width: this.lineWidth }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: col(this.fillStyle), alpha: this.globalAlpha }); },
  };
  return { g, log };
}

// ---- made-up villagers
let seed = 4141; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const VIL = [grab(/const mixHex = [^\n]*\n[^\n]*\n/), grab(/const V_CAPS = [^\n]*\n/), grab(/const V_BEARD = [^\n]*\n/), grab(/const V_TUNIC = [^\n]*\n/), fnOf("drawVillager"), fnOf("drawVillagerProfile"), fnOf("drawBusy")].join("");
const S = { frame: 5000 };
const make = new Function("Q", "text", "TNOW", "S", "WW", "WH", "T",
  `let ctx = null; const LINE = false, isCatStyle = () => false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}${BACK}${VIL}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { preambleFor, VLH, villagersLayer, V_CAPS, V_WIFE, V_BEARD, V_HAIR, V_TUNIC, V_DRESS, V_PANTS, setCtx: g => { ctx = g; } };`);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Villagers.hz", ROOT), "utf8");
const result = { hazel: Hazel.build || null, views: [] };
const tally = { views: 0, calls: 0, same: 0, sameF32: 0, numbers: 0, fills: 0, strokes: 0 };
let bad = 0, J = null;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const ACTS = ["stir", "sweep", "hammer", "read", "knit", "scrub", "water", "bucket", "carry", "rock", null];
const pick = A => A[Math.floor(rnd() * A.length)];
for (const TILE of [32, 29, 47.5]) {
  const P = make(new URLSearchParams(""), async () => "", () => performance.now(), S, 300, 100, TILE);
  if (!J) { const t0 = performance.now(); J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Villagers", text: mod }], tail: "Villagers.paint" });
    result.buildMs = +(performance.now() - t0).toFixed(1);
    if (!(J && J.ok && J.compiled)) { console.log("Villagers.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, holes: J && J.holes, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
    console.log(`Villagers.hz built and compiled in ${result.buildMs} ms (Hazel ${Hazel.build || "?"})`); }
  P.VLH.fn = J.value;
  for (let k = 0; k < 8; k++) {
    const now = 1000 + Math.floor(rnd() * 90000) + (k % 2 ? 0.5 : 0);
    const list = Array.from({ length: 22 }, (_, j) => { const kind = j % 3;
      return { id: j * 7 + k, kind, x: 2 + rnd() * 30, y: 3 + rnd() * 18, face: j % 7 === 6 ? undefined : rnd() < 0.5 ? -1 : 1, mode: ["stand", "walk", "busy"][(j + k) % 3], step: Math.floor(rnd() * 200), act: ACTS[(j + k) % ACTS.length],
        look: { cap: kind === 1 ? pick(P.V_WIFE) : pick(P.V_CAPS), stripe: j % 4 === 0, patch: j % 5 === 1, droop: (rnd() - 0.5) * 0.5, beard: pick(P.V_BEARD), beardLen: 0.22 + 0.3 * rnd(), hair: pick(P.V_HAIR),
          coat: kind === 1 ? pick(P.V_DRESS) : pick(P.V_TUNIC), pants: pick(P.V_PANTS), item: j % 9, size: kind === 2 ? 0.7 + 0.08 * rnd() : 0.96 + 0.1 * rnd(), nose: 0.055 + 0.025 * rnd(), cheeks: j % 3 !== 2 } }; });
    for (const v of list) if (v.face === undefined) v.face = 1;
    const draw = mode => { const r = recorder(); P.setCtx(r.g); P.villagersLayer(list, TILE, now, mode); return r.log; };
    const js = draw("js"), act = draw("act");
    tally.views++; tally.calls += js.length; tally.fills += js.filter(c => c.op === "fill").length; tally.strokes += js.filter(c => c.op === "stroke").length;
    const B = same(js, act), BF = same(f32(js), f32(act));
    tally.same += B; tally.sameF32 += BF;
    if (!BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i], before: x[i - 1] }; return null; };
      if (bad <= 3) console.log("DIFFER", TILE, k, JSON.stringify(firstDiff(js, act)).slice(0, 1200)); }
    result.views.push({ tile: TILE, k, calls: js.length, buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" }); } }
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} calls in all (${tally.fills} fills, ${tally.strokes} strokes): the same call for call in ${tally.same} (as 32-bit floats ${tally.sameF32})`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `VILLAGERS-CHECK: ${bad} DIFFER` : "VILLAGERS-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
