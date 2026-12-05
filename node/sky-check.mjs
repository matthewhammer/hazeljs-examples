// node/sky-check.mjs (^ticket(908), trial): Gnome world's sky, the page's own code (world/app.js between "sky: begin" and
// "sky: end", run here as it is), drawn three ways onto a canvas that writes down every call: skyLayerJS (the all-JavaScript
// app's sky), Hazel's display list (Sky.shapes, painted by skyPaintList) and Hazel's command buffer (Sky.paint, an action, replayed
// by skyPaintBuf); every drawing call compared, with the colour and opacity it is drawn in, for a run of views (cameras, storms,
// drifts, view sizes). Also the clouds made from the seed, Hazel's (Sky.clouds) against the page's (skyClouds), every number.
// No browser: Node and Hazel's library (a hazel-lib.js built from Hazel's trial/915-cells-speed), so it can run on the laptop.
//   node --stack-size=8000 node/sky-check.mjs <hazel-lib.js> [out.json]
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const LIB = process.argv[2], OUT = process.argv[3] || null;
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(LIB));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const a = app.indexOf("// ---- sky: begin"), b = app.indexOf("// ---- sky: end");
if (a < 0 || b < 0) throw new Error("the sky's region not found in world/app.js");
// (the page's helpers the region uses, copied from world/app.js as they are there)
const grab = (re) => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const HELPERS = [grab(/const seededR = seed => [^\n]*\n/), grab(/const mixHex = \(h, to, t\) => [^\n]*\n[^\n]*\n/)].join("");

// ---- a canvas that writes down what is drawn: each fill, fillRect and drawImage, with the path, the colour and the opacity
function recorder() {
  const log = []; let path = [];
  const fmt = v => (typeof v === "object" && v && v.stops ? { gradient: v.args, stops: v.stops } : v);
  const g = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineCap: "butt",
    createLinearGradient: (...args) => ({ args, stops: [], addColorStop(o, c) { this.stops.push([o, c]); } }),
    beginPath() { path = []; }, moveTo(x, y) { path.push(["M", x, y]); }, lineTo(x, y) { path.push(["L", x, y]); }, arc(...args) { path.push(["A", ...args]); },
    rect(...args) { path.push(["R", ...args]); }, closePath() { path.push(["Z"]); },
    fill() { log.push({ op: "fill", path: path.slice(), fill: fmt(this.fillStyle), alpha: this.globalAlpha }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: fmt(this.fillStyle), alpha: this.globalAlpha }); },
    drawImage(img, x, y) { log.push({ op: "drawImage", img: img.key || img.id, x, y, alpha: this.globalAlpha }); },
    save() {}, restore() {}, clip() {}, stroke() {}, setTransform() {},
  };
  return { g, log };
}
// (a cloud's picture: a canvas of its own whose painting is written down, so a picture is known by what was painted on it)
let made = 0;
function newCanvas(w, h) { const r = recorder(); return { id: ++made, width: Math.ceil(w), height: Math.ceil(h), getContext: () => r.g, get key() { return this.width + "x" + this.height + ":" + hash(JSON.stringify(r.log)); } }; }
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };

// ---- the page's sky, run here: the region's code with the page's names it reads
const S = { seed: 0, rain: 0 }, env = { ctx: null };
const make = new Function("env", "S", "newCanvas", "dropCanvas", "Q", "text", "TNOW", "WW", "SKY", "TCAP", "T",
  `let ctx = null; const levelOf = () => null, isCatStyle = () => false, kept = (k, d) => d, modeOf = k => ["act", "js"].includes(Q.get(k)) ? Q.get(k) : kept(k, "js") === "act" ? "act" : "js";   /* (0.0.180: the page's kept choices, here none) */ ${HELPERS}\n${app.slice(a, b)}\nconst skyClouds = skyCloudsJS, skyLightning = typeof skyLightningJS === "function" ? skyLightningJS : () => {};   /* (2026-12-02: the misc part dispatches them; their JavaScript here) */\nreturn { SKYC, SKYH, skyClouds, drawSkyClouds, cloudArt, skyLayerJS, skyPaintList, skyPaintBuf, skyView, skyLayer, setCtx: g => { ctx = g; } };`);
const P = make(env, S, newCanvas, () => {}, new URLSearchParams(""), async () => "", () => performance.now(), 896, 80, 56, 32);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Sky.hz", ROOT), "utf8");
// (0.0.381) built as the page builds it: with only the preamble's types the module names (world/app.js preambleFor); the whole preamble had grown near a browser's stack
const k0p = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0p, app.indexOf("\n  }\n", k0p) + 5) + "\nreturn preambleFor;")();
const t0 = performance.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Sky", text: mod }], tail: "(clouds = Sky.clouds, shapes = Sky.shapes, paint = Sky.paint, catClouds = Sky.catClouds)" });
const buildMs = performance.now() - t0;
if (!(J && J.ok && J.compiled)) { console.log("Sky.hz did not build:", JSON.stringify({ ok: J && J.ok, compiled: J && J.compiled, reason: J && J.reason, errors: ((J && J.errors) || []).slice(0, 5).map(e => e.message) })); process.exitCode = 1; throw new Error("Sky.hz did not build"); }
P.SKYH.fn = J.value;
console.log(`Sky.hz built and compiled in ${buildMs.toFixed(0)} ms (Hazel ${Hazel.build || "?"})`);

const result = { hazel: Hazel.build || null, buildMs: +buildMs.toFixed(1), seeds: [], views: [] };
let bad = 0;
// ---- 1. the clouds from the seed: Hazel's against the page's, every cloud, every number
for (const seed of [1, 7, 12345, 987654321]) {
  S.seed = seed; P.SKYC.list = null; const K = P.skyClouds(), H = J.value.clouds(seed);
  const js = { fair: K.list.map(c => [c.D.par, c.X, c.Y, c.spanX, c.shape, c.size, c.spd, c.D.w, c.D.a, c.storm]), storm: K.storm.map(c => [c.D.par, c.X, c.Y, c.spanX, c.shape, c.size, c.spd, c.D.w, c.D.a, c.storm]) };
  const hz = { fair: H.fair.map(c => [c.par, c.x, c.y, c.span, c.shape, c.size, c.spd, c.w, c.a, c.storm]), storm: H.storm.map(c => [c.par, c.x, c.y, c.span, c.shape, c.size, c.spd, c.w, c.a, c.storm]) };
  let differ = 0, first = null;
  for (const k of ["fair", "storm"]) { if (js[k].length !== hz[k].length) { differ++; first = first || { k, lengths: [js[k].length, hz[k].length] }; continue; }
    js[k].forEach((r, i) => r.forEach((v, j) => { if (!Object.is(v, hz[k][i][j])) { differ++; first = first || { k, i, j, js: v, hazel: hz[k][i][j] }; } })); }
  result.seeds.push({ seed, clouds: js.fair.length + js.storm.length, differ, first });
  console.log(`seed ${seed}: ${js.fair.length} fair clouds and ${js.storm.length} of the storm's; numbers that differ: ${differ}${first ? " " + JSON.stringify(first) : ""}`);
  if (differ) bad++;
}
// ---- 2. the sky drawn three ways, call by call
const views = [];
for (const [W, Hh] of [[800, 450], [1280, 720], [375, 667]]) for (const camY of [0, 30, 60, 85, 98, 110, 125]) for (const st of [0, 0.35, 1]) for (const camX of [0, 211.40625, 640.03125]) views.push({ W, Hh, camX, camY, st, drift: (camX * 7.3 + camY * 0.91) % 400 });
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
// (as the canvas sees a number: Chrome takes a path's points, an image's place and the opacity as 32-bit floats)
const f32 = log => JSON.parse(JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v)));
const tally = { views: 0, calls: 0, listSame: 0, listSameF32: 0, bufSame: 0, bufSameF32: 0 };
for (const v of views) {
  S.seed = 12345; P.SKYC.list = null; P.SKYC.drift = v.drift; P.SKYH.seed = -1;
  const draw = mode => { const r = recorder(); P.setCtx(r.g); P.skyLayer(0, 32, v.W, v.Hh, v.camX, v.camY, v.st, mode); return r.log; };
  const js = draw("js"), list = draw("list"), act = draw("act");
  tally.views++; tally.calls += js.length;
  const L = same(js, list), LF = same(f32(js), f32(list)), B = same(js, act), BF = same(f32(js), f32(act));
  tally.listSame += L; tally.listSameF32 += LF; tally.bufSame += B; tally.bufSameF32 += BF;
  if (!LF || !BF) { bad++; const firstDiff = (x, y) => { for (let i = 0; i < Math.max(x.length, y.length); i++) if (!same(f32([x[i]]), f32([y[i]]))) return { i, js: x[i], other: y[i] }; return null; };
    console.log("DIFFER", JSON.stringify(v), "list:", LF ? "same" : JSON.stringify(firstDiff(js, list)).slice(0, 600), "buffer:", BF ? "same" : JSON.stringify(firstDiff(js, act)).slice(0, 600)); }
  result.views.push({ ...v, calls: js.length, pictures: js.filter(c => c.op === "drawImage").length, list: L ? "same" : LF ? "same as 32-bit floats" : "DIFFERS", buffer: B ? "same" : BF ? "same as 32-bit floats" : "DIFFERS" });
}
result.tally = tally;
console.log(`${tally.views} views, ${tally.calls} drawing calls in all: the display list the same call for call in ${tally.listSame} (as 32-bit floats ${tally.listSameF32}); the command buffer in ${tally.bufSame} (as 32-bit floats ${tally.bufSameF32})`);
// ---- 2b. (2026-12-05, ^ticket(975)) the cat level's clouds at each of their depths, placed by Hazel (Sky.catClouds, calls 73 and 20, played
// here as the page's replayCalls plays them) against the page's drawSkyClouds: the same pictures at the same places and opacities
{ let cats = 0, catCalls = 0;
  for (const v of views) for (const par of [0.3, 0.5, 0.72]) {
    S.seed = 12345; P.SKYC.list = null; P.SKYC.drift = v.drift; P.SKYH.seed = -1;
    const a = recorder(); P.setCtx(a.g); P.drawSkyClouds(0, 32, v.W, v.Hh, v.camX, v.camY, par, v.st);
    const view = { w: v.W, h: v.Hh, s: 32, x: v.camX, y: v.camY, storm: v.st, drift: v.drift }, xs = J.value.catClouds(view, J.value.clouds(12345).fair, par), b = recorder(), F = Float32Array.from(xs);
    for (let i = 0; i < F.length;) { if (F[i] === 73) { b.g.globalAlpha = F[i + 6]; b.g.drawImage(P.cloudArt(F[i + 1], F[i + 2], F[i + 3] === 1).cv, F[i + 4], F[i + 5]); i += 7; } else if (F[i] === 20) { b.g.globalAlpha = F[i + 1]; i += 2; } else { bad++; console.log("cat clouds: a call not 73 or 20:", F[i]); break; } }
    cats++; catCalls += a.log.length;
    if (!same(f32(a.log), f32(b.log))) { bad++; console.log("DIFFER cat clouds", JSON.stringify(v), par, JSON.stringify(a.log).slice(0, 300), JSON.stringify(b.log).slice(0, 300)); } }
  console.log(`${cats} depths of the cat level's clouds, ${catCalls} pictures: placed by Hazel as by the page`); }
// ---- 3. a rough time in Node (not the browser's: the runner's job measures those)
const time = (f, n) => { for (let i = 0; i < 20; i++) f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); return (performance.now() - t) / n; };
{ S.seed = 12345; P.SKYH.seed = -1; P.SKYC.drift = 100; const nul = recorder().g; const noop = () => {}; for (const k of Object.keys(nul)) if (typeof nul[k] === "function" && k !== "createLinearGradient") nul[k] = noop;
  P.setCtx(nul); const k = J.value.clouds(12345), view = { w: 800, h: 450, s: 32, x: 211.40625, y: 98, storm: 0.35, drift: 100 };
  result.nodeMs = { js: time(() => P.skyLayerJS(0, 32, 800, 450, 211.40625, 98, 0.35), 2000), list: time(() => J.value.shapes(view, k), 2000), act: time(() => { P.SKYH.at[0] = 0; J.value.paint(view, k, P.SKYH.buf, P.SKYH.at); }, 2000) };
  console.log("rough times in Node, ms a frame, the canvas a stub (js: the page's sky; list, act: Hazel's part alone):", JSON.stringify(result.nodeMs, (kk, vv) => (typeof vv === "number" ? +vv.toFixed(4) : vv))); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(bad ? `SKY-CHECK: ${bad} DIFFER` : "SKY-CHECK: all the same");
process.exitCode = bad ? 1 : 0;   // (not process.exit: into a pipe, it can cut what was written)
