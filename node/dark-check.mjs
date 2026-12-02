// node/dark-check.mjs (^ticket(908), 0.0.190): Gnome world's dark under the ground, the page's own code (world/app.js between "dark:
// begin" and "dark: end", run here as it is), worked out two ways into the page's picture of a pixel a tile: darkLayerJS (the
// all-JavaScript app's) and Hazel's (Dark.paint, writing the picture's bytes in place); every byte compared, and the call that
// stretches the picture over the view, for a run of views over a made-up world (hills and valleys, the land dug down here and
// there, rooms' lamps, gems, caves' glow, the lantern) at several tile sizes. No browser: Node and Hazel's library.
//   node --stack-size=8000 node/dark-check.mjs <hazel-lib.js> [out.json]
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
const wa = app.indexOf("// ---- dark: begin"), wb = app.indexOf("// ---- dark: end");
if (a < 0 || b < 0 || wa < 0 || wb < 0) throw new Error("the ground's or the dark's region not found in world/app.js");
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const AIR = 0, SOIL = 1[^\n]*\n/), grab(/const B_NONE = 0[^\n]*\n/), "const smallHz = () => false;\n", grab(/const hexRGB = h => [^\n]*\n/), grab(/const hexRGBJS = h => [^\n]*\n/), grab(/const BANDS = [^\n]*\n/), grab(/const bandAt = d => [^\n]*\n/),
  grab(/const HUE = [^\n]*\n/), grab(/const colCache = new Map\(\)[^\n]*\n/), grab(/function groundCol\(m, d\) [^\n]*\n/), grab(/function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/), grab(/function slopeTri\(c2, x, y, s, k\) [^\n]*\n/)].join("");

// ---- a made-up world: the land's top rolling (surf0, as made) and dug down here and there (top, the highest solid tile now);
// rooms' lamps, gems (some taken), caves' glow
const WW = 300, WH = 100;
const mat = new Uint8Array(WW * WH), shape = new Uint8Array(WW * WH), fix = new Uint8Array(WW * WH);
let seed = 8642; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const surf0 = new Int16Array(WW), top = new Int16Array(WW);
for (let c = 0; c < WW; c++) { surf0[c] = Math.round(20 + 8 * Math.sin(c / 17) + 3 * Math.sin(c / 5)); top[c] = surf0[c] + (rnd() < 0.15 ? Math.floor(rnd() * 12) : rnd() < 0.05 ? -2 : 0); }
const lamps = [], items = [], caveLights = [];
for (let k = 0; k < 40; k++) lamps.push({ x: rnd() * WW, y: 25 + rnd() * 70, r: 5.5 });
for (let k = 0; k < 60; k++) items.push({ x: Math.floor(rnd() * WW) + 0.5, y: 22 + Math.floor(rnd() * 75) + 0.5, taken: rnd() < 0.3 });
for (let k = 0; k < 30; k++) caveLights.push({ x: rnd() * WW, y: 40 + rnd() * 55, r: rnd() < 0.5 ? 3.2 : 1.4 });
const S = { lamps, items }, CAVEFX = { lights: caveLights };
let LOG = null, IMG = null;
const darkImg = (w, h) => { if (!IMG || IMG.width !== w || IMG.height !== h) IMG = { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; return IMG; };
const darkCv = { key: "dark" }, darkCtx = { putImageData(img) { LOG.push({ op: "put", bytes: Array.from(img.data) }); } };
const g = { set imageSmoothingEnabled(v) { LOG.push({ op: "smooth", v }); }, drawImage(img, ...args) { LOG.push({ op: "drawImage", img: img.key, args }); } };
const make = new Function("Q", "text", "TNOW", "WW", "WH", "mat", "shape", "fix", "at", "S", "top", "surf0", "CAVEFX", "darkImg", "darkCv", "darkCtx",
  `let ctx = null; const LINE = false; const kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js"; ${HELPERS}\n${app.slice(a, b)}\n${app.slice(wa, wb)}\nreturn { DKH, darkLayerJS, darkLayer, darkCall, preambleFor, setCtx: c => { ctx = c; } };`);
const P = make(new URLSearchParams(""), async () => "", () => performance.now(), WW, WH, mat, shape, fix, (c, r) => r * WW + c, S, top, surf0, CAVEFX, darkImg, darkCv, darkCtx);
P.setCtx(g);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Dark.hz", ROOT), "utf8");
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: P.preambleFor(pre, mod), modules: [{ name: "Dark", text: mod }], tail: "(paint = Dark.paint)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Dark.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 6).map(e => e.message || String(e)) })); process.exit(1); }
P.DKH.fn = J.value;
console.log(`Dark.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);
const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), views: [] };
let bad = 0;
const views = [];
for (const s of [32, 24.5, 56, 17.333333333333332]) for (const [c0, r0] of [[0, 5], [100, 25], [230, 60]]) {
  const VW = Math.ceil(1280 / s), VH = Math.ceil(720 / s), c1 = Math.min(WW - 1, c0 + VW + 1);
  views.push({ s, c0, c1, r0, r1: Math.min(WH - 1, r0 + VH + 1), gx: (c0 + c1) / 2 + 0.3, gy: r0 + VH / 2 + 0.55 }); }
views.push({ s: 32, c0: 290, c1: 299, r0: 90, r1: 99, gx: 295, gy: 95 });   // (at the world's edge: tiles outside it)
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const tally = { views: 0, pixels: 0, lit: 0, same: 0 };
for (const v of views) {
  const draw = mode => { LOG = []; IMG = null; P.darkLayer(v.s, v.c0, v.c1, v.r0, v.r1, v.gx, v.gy, mode); return LOG; };
  const js = draw("js"), act = draw("act");
  const px = js[0].bytes.length / 4; tally.views++; tally.pixels += px;
  for (let i = 3; i < js[0].bytes.length; i += 4) if (js[0].bytes[i] > 0 && js[0].bytes[i] < 229) tally.lit++;
  const B = same(js, act); tally.same += B;
  if (!B) { bad++; const x = js[0].bytes, y = act[0].bytes; let first = -1, n = 0; for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) { n++; if (first < 0) first = i; }
    if (bad <= 3) console.log("DIFFER", JSON.stringify(v), `bytes differ: ${n}, first at ${first}: ${x[first]} vs ${y[first]}`, same(js.slice(1), act.slice(1)) ? "(the calls the same)" : JSON.stringify(js.slice(1)) + " vs " + JSON.stringify(act.slice(1))); }
  result.views.push({ ...v, pixels: px, picture: B ? "same" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.pixels} tiles' darkness in all (${tally.lit} lit part way): the same byte for byte in ${tally.same}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `DARK-CHECK: ${bad} DIFFER` : "DARK-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
