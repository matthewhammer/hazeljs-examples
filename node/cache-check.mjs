// node/cache-check.mjs (2026-12-02; Matthew: "Picture cache"): the picture cache. The page's own spriteJS (world/app.js, run here as it is,
// with its forget, its limits and its counts) against world/draw/Cache.hz sprite: a scripted run of pictures asked for, kept, asked for
// again, at a new tile size, too big for one canvas, past the frame's painting budget, and enough of them, and big enough, to let the
// oldest go by count and by pixels: every canvas made and let go, every painting, every picture handed back, the cache's order and its
// counts the same both ways.
//   node --stack-size=984 node/cache-check.mjs <hazel-lib.js>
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
const BODY = `const log = W0.log; const LINE = false, IOS = false; const TREE_LOOK = { 0: { wide: 1 } }, tallBox = () => ({}); let T = 40; const setT = t => { T = t; };
  let clock = 1000; const performance = { now: () => (clock += 0.25) };
  let made = 0; const newCanvas = (w, h) => { const id = "cv" + (made++); log.push({ op: "newCanvas", id, w, h });
    return { id, getContext: () => ({ translate: (x, y) => log.push({ op: "translate", id, x, y }) }) }; };
  const dropCanvas = cv => { if (cv) log.push({ op: "dropCanvas", id: cv.id }); };
  ${grab(/  const TCAP = [^\n]*\n/)}${grab(/  const PAINT = [^\n]*\n/)}const smallHz = () => false; ${grab(/  const paintOK = [^\n]*\n/)}${grab(/  const paintOKJS = [^\n]*\n/)}${grab(/  const DEFERRED = [^\n]*\n/)}
  ${grab(/  const STRIP_T = [^\n]*\n/)}${grab(/  const spriteCache = new Map\(\), SPRITES = [^\n]*\n/)}${grab(/  function forget\(sp\) [^\n]*\n/)}
  ${fn("spriteJS")}
  const CCH = { fn: CH, mode: CH ? "act" : "js" }; const cacheHz = () => !!CCH.fn;
  let ctx = W0.ctx || null; const lineCtx = g => g;
  ${grab(/  let CACHES = null, PAINTER = null;\n  const cachesOf = [\s\S]*?out: null \}\);\n/)}${fn("sprite")}
  ${grab(/  function stripOf\(sp, i\) [^\n]*\n/)}${fn("stripOfJS")}${grab(/  function blitRows\(sp, sy, sh, dx, dy, f\) [^\n]*\n/)}${fn("blitRowsJS")}
  return { sprite, setT, spriteCache, PAINT, SPRITES, whole: () => wholePx, blitRows, strips, stripPx: () => stripPx };`;
const page = (CH, W0) => new Function("CH", "W0", BODY)(CH, W0);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Cache.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Cache", text: mod }], tail: "(sprite = Cache.sprite, treeBox = Cache.treeBox, strip = Cache.strip, blit = Cache.blit)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
// the script: each step a picture asked for (its key, size in tiles, anchor), now and then the tile size changed or the painting budget run out
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const steps = [];
for (let i = 0; i < 900; i++) {
  if (i % 97 === 50) steps.push({ t: [40, 18, 56, 32, 40][(i / 97) % 5 | 0] });
  if (i % 131 === 70) steps.push({ budget: true }); if (i % 131 === 90) steps.push({ budget: false });
  const k = Math.floor(rnd() * (i < 300 ? 40 : 110)), big = k % 37 === 5;
  steps.push({ key: "pic" + k, wT: big ? 60 : 2 + (k % 9) * 1.5, hT: big ? 52 : 3 + (k % 7) * 1.25, ox: 1 + (k % 4) * 0.5, oy: 2 + (k % 3) * 0.75 });
}
const run = CH => { const W = { log: [] }, P = page(CH, W), out = [];
  for (const st of steps) {
    if (st.t) { P.setT(st.t); continue; }
    if (st.budget !== undefined) { P.PAINT.on = st.budget; P.PAINT.ms = st.budget ? 9 : 0; continue; }
    const paint = (g, u) => W.log.push({ op: "paint", key: st.key, u });
    const sp = P.sprite(st.key, st.wT, st.hT, st.ox, st.oy, paint);
    out.push(JSON.stringify(sp, (k, v) => k === "cv" ? (v && v.id) : typeof v === "function" ? "fn" : v));
  }
  return { log: JSON.stringify(W.log), out: out.join("\n"), keys: [...P.spriteCache.keys()].join(","), counts: JSON.stringify([P.PAINT, P.SPRITES, P.whole()]), paints: W.log.filter(e => e.op === "paint").length, drops: W.log.filter(e => e.op === "dropCanvas").length };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out", "keys", "counts"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 200) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 200)); }
// ---- a tree's picture (treeSprite: its key, size and anchor by Hazel, Cache.hz treeBox) against treeSpriteJS: the cache a recorder of what
// it is asked, each painter run once on a recording canvas; every kind of tree, tall or not, front and back, Hazel's trees painting or not
const BODY2 = `const log = W0.log; const LINE = false; let T = 40, hzOn = W0.hz;
  const rec = n => (...a) => { log.push({ op: n, a: a.map(x => x && typeof x === "object" ? (x.__id || "obj") : x) }); };
  const g = new Proxy({}, { get: (o, k) => k === "__id" ? "g" : (...a) => log.push({ op: "g." + String(k), a }), set: (o, k, v) => (log.push({ op: "g." + String(k) + "=", v }), true) });
  const sprite = (key, w, h, ox, oy, paint) => { log.push({ op: "sprite", key, w, h, ox, oy }); paint(g, 40); return { __id: "sp:" + key }; };
  const treesHz = () => hzOn, treesPaint = (g2, f) => { log.push({ op: "treesPaint" }); f(); };
  const TRH = { buf: { __id: "buf" }, at: { __id: "at" }, fn: { tall: rec("Hz.tall"), willow: rec("Hz.willow"), pine: rec("Hz.pine"), leafy: rec("Hz.leafy") } };
  const paintTall = rec("paintTall"), weepingWillow = rec("weepingWillow"), pineTree = rec("pineTree"), leafyTree = rec("leafyTree");
  const tallBox = t => ({ w: 4 + t.h * 0.3, h: t.h * 1.6, ox: 2 + t.h * 0.15, oy: t.h * 1.5 });
  ${grab(/  const TREE_LOOK = [^\n]*\n[^\n]*\n/)}
  const spriteCache = new Map(), PAINT = {}, SPRITES = {}, DEFERRED = {}, forget = () => 0, newCanvas = () => 0, STRIP_T = 8; let wholePx = 0;
  const CCH = { fn: CH, mode: CH ? "act" : "js" }; const cacheHz = () => !!CCH.fn;
  const strips = new Map(), STRIP_BUDGET = 0; let stripPx = 0, ctx = null;   // (the strips' names the table hands over; not used here)
  ${grab(/  let CACHES = null, PAINTER = null;\n  const cachesOf = [\s\S]*?out: null \}\);\n/)}
  ${fn("paintTreeJS")}${fn("treePainter")}${fn("treeSprite")}${fn("treeSpriteJS")}
  return { treeSprite };`;
const page2 = (CH, W0) => new Function("CH", "W0", BODY2)(CH, W0);
let trees = 0;
for (const hz of [false, true]) for (let j = 0; j < 60; j++) {
  const t = { __id: "t" + j, h: 4 + (j % 13) + (j % 7 === 3 ? 0.5 : 0), kind: j % 5, seed: j * 31, alive: true }; if (j % 6 === 2) t.tall = true; if (j % 6 === 4) t.tall = false;
  for (const part of ["front", "back"]) { const Wa = { log: [], hz }, Wb = { log: [], hz };
    page2(null, Wa).treeSprite(t, part); page2(J.value, Wb).treeSprite(t, part); trees++;
    const la = JSON.stringify(Wa.log), lb = JSON.stringify(Wb.log);
    if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 6) console.log("tree", j, part, "hz", hz, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 200), i + 200) + "\n HZ " + lb.slice(Math.max(0, i - 200), i + 200)); } } }
console.log(trees, "trees' pictures asked for:", bad ? "some differ" : "all the same");
console.log(steps.length, "steps,", A.paints, "paintings,", A.drops, "canvases let go,", A.counts, ":", bad ? bad + " differ" : "all the same");
process.exitCode = bad || !A.drops ? 1 : 0;
// (2026-12-02, ^ticket(936)) the strips: pictures too big for one canvas drawn row by row (the page's stripOfJS, blitRowsJS against Cache.hz's strip
// and blit), scaled or not, past the frame's painting budget now and then, enough of them to let the oldest strips go by their pixels
{ const runStrips = CH => { const log = [], ctx = { drawImage: (...a) => log.push({ op: "draw", a: a.map(x => (x && x.id) || x) }) }, P = page(CH, { log, ctx });
    const sps = Array.from({ length: 6 }, (_, j) => ({ key: "big" + j, strips: [], sh: 8 * 40, w: 3000 + 200 * j, h: 1900 + 300 * j, ox: 1.5, oy: 2, res: 40, T: 40, line: false, paint: (g, u) => log.push({ op: "paint", key: "big" + j, u }) }));
    sps.push({ key: "small", cv: { id: "cvSmall" }, w: 300, h: 200, ox: 0, oy: 0, res: 40, T: 40 }, { key: "later", deferred: true, w: 10, h: 10 });
    let q = 9; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 400; k++) { if (k % 50 === 20) { P.PAINT.on = true; P.PAINT.ms = 99; } if (k % 50 === 30) P.PAINT.ms = 0; const sp = sps[Math.floor(r() * sps.length)], sy = Math.floor(r() * 1500), sh = 100 + Math.floor(r() * 900);
      P.blitRows(sp, sy, sh, Math.floor(r() * 500), Math.floor(r() * 300), [1, 1, 0.5, 1.25][Math.floor(r() * 4)]); log.push({ op: "after", px: P.stripPx(), keys: [...P.strips.keys()].join(","), put: P.PAINT.put }); }
    return JSON.stringify(log); };
  const SA = runStrips(null), SB = runStrips(J.value);
  if (SA !== SB) { let i = 0; while (SA[i] === SB[i]) i++; console.log("STRIPS differ at", i, "\n JS " + SA.slice(Math.max(0, i - 300), i + 300) + "\n HZ " + SB.slice(Math.max(0, i - 300), i + 300)); process.exitCode = 1; }
  else console.log("400 rows of big pictures drawn:", (SA.match(/"op":"paint"/g) || []).length, "strips painted,", (SA.match(/"op":"dropCanvas"/g) || []).length, "let go: all the same"); }
