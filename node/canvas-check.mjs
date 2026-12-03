// node/canvas-check.mjs (2026-12-02; Matthew: "push draw category to 100%"): the canvases. The page's own newCanvasJS, dropCanvasJS
// and purgePicturesJS (world/app.js, run here as they are, with its counts, its pool and its caches) against world/draw/Canvas.hz make,
// drop and purge: a scripted run of canvases wanted (given again from the pool, made, past the test cap, past the page's own limit, too
// wide for a browser, whose context is refused or throws), let go of (into the pool, to the browser, twice, none), caches filled and every
// picture let go of (one cache throwing as it is), who asked counted or not: every canvas made, sized, cleared and let go of, every note
// kept, every canvas handed back, the counts, the pool and the caches the same both ways.
//   node --stack-size=984 node/canvas-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
// the host: a document whose canvases record what is done to them (a browser's: no wider than 16384, no context past 9 million pixels,
// some contexts thrown, some without reset), a clock and dates of the check's own
const W0 = { log: [], made: 0, clock: 0, dates: 0 };
const LIMIT = 9e6;
function fakeCanvas() {
  const id = "c" + W0.made++, n = W0.made; let w = 300, h = 150, g = null; const cv = { id };
  Object.defineProperty(cv, "width", { get: () => w, set: v => { W0.log.push(["w", id, v]); w = v > 16384 ? 0 : v; }, enumerable: true });
  Object.defineProperty(cv, "height", { get: () => h, set: v => { W0.log.push(["h", id, v]); h = v; }, enumerable: true });
  cv.getContext = t => { W0.log.push(["ctx", id, t]); if (n % 23 === 7) throw new Error("no context for " + id); if (w * h > LIMIT) return null;
    return g || (g = n % 11 === 3 ? { id: "g" + id } : { id: "g" + id, reset: () => W0.log.push(["reset", id]) }); };
  return cv;
}
globalThis.document = { createElement: t => { W0.log.push(["create", t]); return fakeCanvas(); } };
// (the clock moves by each step of the script, not by each reading: hazel-jit reads it too, to stop a run gone on too long)
Object.defineProperty(globalThis, "performance", { value: { now: () => W0.clock }, configurable: true, writable: true });
const RealDate = Date; globalThis.Date = class { toISOString() { return "D" + (W0.dates++); } static now() { return RealDate.now(); } };
const BODY = `const log = W0.log; const IOS = false; const location = { search: "?canvasCap=40" };
  const keep = (k, v) => log.push(["keep", k, JSON.stringify(v)]); const noteError = m => log.push(["noteError", m]);
  let traces = 0; const canvasTrace = () => "line" + (traces++ % 3);
  ${grab(/  const CANVAS = \{[\s\S]*?hard: [^\n]*\n/)}${grab(/  const POOL = new Map\(\)[^\n]*\n/)}
  ${fn("newCanvasJS")}${grab(/  function dropCanvasJS[\s\S]*?cv\.width = cv\.height = 0; \}\n/)}${grab(/  function emptyPoolJS\(\) [^\n]*\n/)}
  ${grab(/  const spriteCache = new Map\(\), SPRITES = [^\n]*\n/)}${grab(/  const STRIP_T = [^\n]*\n/)}${grab(/  function forget\(sp\) [^\n]*\n/)}
  ${grab(/  const RCH = 12, rootChunks = [^\n]*\n/)}${grab(/  function dropChunkJS\(ch\) [^\n]*\n/)}  function dropChunk(ch) { return dropChunkJS(ch); }   // (the page's JS twin: batch 5 put a Hazel dispatcher in front of it)

  let rootTmp = null, edgeSet = null, carpetArt = null; const texCache = new Map(), stoneTiles = new Map(), propLRU = [], fallenLRU = [];
  const S = { fallen: [], lodges: [] }; S.self = S;   // (the page's world refers to itself, as the page's does: 2026-12-02, a canvas let go of that was none, handed to Hazel, had the jit's boundary go through the world without end)
  ${fn("purgePicturesJS")}
  const CNV = { fn: CV, mode: CV ? "act" : "js" }; const canvasHz = () => !!CNV.fn;
  ${grab(/  let CANVASES = null;\n  const canvasesOf = [\s\S]*?world: S \}\);\n/)}${grab(/  function newCanvas\(w, h\) [^\n]*\n/)}${grab(/  const NO_CANVAS = [^\n]*\n/)}${grab(/  function dropCanvas\(cv\) [^\n]*\n/)}${grab(/  function purgePictures\(why\) [^\n]*\n/)}
  return { newCanvas, dropCanvas, purgePictures, CANVAS, POOL, pool: () => poolPx, spriteCache, strips, rootChunks, texCache, stoneTiles, propLRU, fallenLRU, S,
    addWhole: n => { wholePx += n; }, addStrip: n => { stripPx += n; }, setRootTmp: c => { rootTmp = c; }, setEdges: e => { edgeSet = e; }, setCarpet: a => { carpetArt = a; },
    counts: () => JSON.stringify({ wholePx, stripPx, rootTmp: rootTmp && rootTmp.id, edgeSet, carpetArt }) };`;
const page = CV => new Function("CV", "W0", BODY)(CV, W0);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Canvas.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Canvas", text: mod }], tail: "(make = Canvas.make, drop = Canvas.drop, purge = Canvas.purge)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
// the script
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const SIZES = [[40, 40], [40, 40], [40, 40], [80, 60], [12.3, 7.9], [56, 56], [3000, 2900], [20000, 10], [3100, 3100], [0.2, 0.5], [256, 128], [256, 128]];
const steps = [];
for (let i = 0; i < 1500; i++) {
  const r = rnd();
  if (i === 400) steps.push({ by: true }); if (i === 900) steps.push({ by: false }); if (i === 600) steps.push({ hard: 8e6 }); if (i === 1100) steps.push({ hard: Infinity });
  if (i % 211 === 100) steps.push({ throwing: true });
  if (r < 0.42) steps.push({ make: SIZES[Math.floor(rnd() * SIZES.length)] });
  else if (r < 0.74) steps.push({ drop: Math.floor(rnd() * 1e6) });
  else if (r < 0.9) steps.push({ cache: Math.floor(rnd() * 9), pick: Math.floor(rnd() * 1e6) });
  else if (r < 0.96) steps.push({ purge: "test " + i });
  else steps.push({ wait: true });
}
const run = CV => {
  W0.log = []; W0.made = 0; W0.clock = 0; W0.dates = 0;
  const P = page(CV); const live = [], out = []; let gone = null;
  const take = k => { if (!live.length) return null; const i = k % live.length; return live.splice(i, 1)[0]; };
  for (const st of steps) {
    W0.clock += 7;
    if (st.by !== undefined) { if (st.by) P.CANVAS.by = {}; else delete P.CANVAS.by; continue; }
    if (st.hard !== undefined) { P.CANVAS.hard = st.hard; continue; }
    if (st.wait) { W0.clock += 1000; continue; }
    if (st.purge) { P.purgePictures(st.purge); continue; }
    if (st.throwing) { P.spriteCache.set("boom", { get cv() { throw new Error("a picture that throws"); }, w: 1, h: 1 }); continue; }
    if (st.make) { const cv = P.newCanvas(st.make[0], st.make[1]); out.push(cv && cv.id); if (cv && cv.id) live.push(cv); else out.push(JSON.stringify(cv)); continue; }
    if (st.drop !== undefined) { const k = st.drop % 10; const cv = k === 0 ? null : k === 1 ? gone : k === 2 ? undefined : take(st.drop); P.dropCanvas(cv); if (cv) gone = cv; continue; }
    if (st.cache !== undefined) { const cv = take(st.pick); if (!cv) continue; const c2 = take(st.pick * 7 + 3);
      switch (st.cache) {
        case 0: P.spriteCache.set("sp" + cv.id, { cv, w: cv.width, h: cv.height, key: "sp" + cv.id }); P.addWhole(cv.width * cv.height); break;
        case 1: { const sp = { key: "big" + cv.id, strips: [cv, c2] }; P.strips.set(sp.key + "#0", { sp, i: 0, px: 10 }); if (c2) P.strips.set(sp.key + "#1", { sp, i: 1, px: 20 }); P.addStrip(30); break; }
        case 2: P.rootChunks.set(cv.id, { ground: cv, back: c2, front: null }); break;
        case 3: P.setRootTmp(cv); break;
        case 4: P.texCache.set(cv.id, cv); if (c2) P.stoneTiles.set(c2.id, c2); break;
        case 5: P.setEdges({ top: cv, left: c2, right: null }); break;
        case 6: P.setCarpet({ cv }); break;
        case 7: P.propLRU.push({ props: { cv } }, { props: null }); break;
        case 8: P.S.fallen.push({ pic: { cv } }); P.fallenLRU.push(cv.id); if (c2) P.S.lodges.push({ cache: { cv: c2 } }, {}); break;
      } }
  }
  const pool = JSON.stringify([...P.POOL].map(([k, L]) => [k, L.map(c => c.id)]));
  return { log: JSON.stringify(W0.log), out: out.join(","), state: JSON.stringify(P.CANVAS) + " pool " + P.pool() + " " + pool,
    caches: JSON.stringify([P.spriteCache.size, P.strips.size, P.rootChunks.size, P.texCache.size, P.stoneTiles.size, P.propLRU.length, P.fallenLRU.length, P.S.fallen.map(f => !!f.pic), P.S.lodges.map(f => !!f.cache)]) + P.counts(),
    n: W0.log.length, keeps: W0.log.filter(e => e[0] === "keep").length, errors: W0.log.filter(e => e[0] === "noteError").length };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out", "state", "caches"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 200) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 200)); }
const st = JSON.parse(A.state.split(" pool ")[0]);
console.log(steps.length, "steps:", A.n, "canvas operations,", st.made, "made,", st.reused, "given again,", st.freed, "let go of,", st.fails, "could not be made,", st.purges, "purges,", A.keeps, "notes kept,", A.errors, "errors noted:", bad ? bad + " differ" : "all the same");
process.exit(bad || !st.reused || !st.fails || !A.errors || !st.purges ? 1 : 0);
