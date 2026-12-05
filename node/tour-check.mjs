// node/tour-check.mjs (2026-12-03, ^ticket(938), 0.0.389): the tour's eye, the page's tourWatchJS (world/app.js, run here as it is, with its
// dispatcher tourWatch and its table TWT) against world/draw/HudTour.hz's tourWatch, built as the page builds it, over 3,000 steps of a
// made-up run, one after another (so each step's stops depend on what the last one saw): the gnome stepping, jumping, digging, climbing,
// swimming, or none; the wind; things and gems found; greetings; birds near; new targets (the same object or a new one, null, none);
// boulders falling and frogs' tongues in view or not; trees felled; roots; the water; the tour on and off. Every stop queued, in order,
// what it keeps (TOUR.was, its target the same object), the stops shown and the page's calls, the same.
//   node --stack-size=984 node/tour-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const a = app.indexOf("  const TWT = "), b = app.indexOf("\n  }\n", app.indexOf("  function tourWatchJS(")) + 5;
if (a < 0 || b < a) throw new Error("not in app.js: the tour's eye");
const BODY = `const W = W0, log = W.log, HDH = { fn: W.HN }, hudHz = () => !!HDH.fn, S = W.S, TOUR = W.TOUR, BOT = W.BOT, WATER = W.WATER;
  let VW = 30, VH = 17; W.setView = (w, h) => { VW = w; VH = h; };
  const landY = x => (log.push(["landY", x]), 40 + (x % 7));
  const WW = 60, WH = 40, WSH = 3, WBC = Math.ceil(WW / 8), wat = W.wat, wakeTill = W.wake;   // (2026-12-05, ^ticket(981): the page's waterInView, the water and its wake made up below)
  ${app.slice(app.indexOf("  function waterInView()"), app.indexOf("\n  }\n", app.indexOf("  function waterInView()")) + 5)}
  const tourShow = id => { log.push(["tourShow", id]); TOUR.shown.add(id); TOUR.at = W.now(); };
  ${app.slice(a, b)}
  return { tourWatch };`;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/HudTour.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "HudTour", text: mod }], tail: "(tourWatch = HudTour.tourWatch, tourReset = HudTour.tourReset)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled HudTour in", Date.now() - t0, "ms");
let q = 43; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const realNow = performance.now;
const run = HN => { q = 43; const log = [], out = []; let now = 0;
  const POOL = [{ what: "a gem" }, { what: "the tree at 40" }, { what: "a carrot" }];
  const W = { log, HN, S: { frame: 0, items: [], trees: [], rootSets: [], boulders: [], cam: { x: 10, y: 20 } }, TOUR: { on: true, shown: new Set(), queue: [], at: 0, was: {} },
    BOT: { phase: "items", cur: null }, WATER: {}, now: () => now, wat: new Float32Array(60 * 40), wake: new Int32Array(8 * 5) };
  const P = new Function("W0", BODY)(W);
  W.S.items = Array.from({ length: 30 }, () => ({ taken: false })); W.S.trees = Array.from({ length: 20 }, (_, i) => ({ x: i * 9 + 2, alive: true }));
  performance.now = () => now;
  try {
    for (let i = 0; i < 3000; i++) {
      const S = W.S; now += 200 + pick(3000); S.frame += 1 + pick(40);
      if (rnd() < 0.03) { W.TOUR.on = !W.TOUR.on; } if (rnd() < 0.02) { W.TOUR.shown.clear(); W.TOUR.queue.length = 0; }
      S.g = rnd() < 0.05 ? undefined : { x: pick(200000), y: pick(60000), vx: rnd() < 0.4 ? rnd() - 0.5 : 0, ev: pick(4), climb: rnd() < 0.2, swim: rnd() < 0.2 };
      if (rnd() < 0.2) S.items[pick(30)].taken = true; if (rnd() < 0.1) S.trees[pick(20)].alive = false; if (rnd() < 0.05) S.trees[pick(20)].alive = true;
      if (rnd() < 0.15) S.found = (S.found || 0) + 1; else if (rnd() < 0.02) delete S.found; if (rnd() < 0.08) S.rootSets.push(1);
      S.windNow = rnd() < 0.1 ? undefined : rnd() - 0.5; S.talk = rnd() < 0.1 ? { who: 1 } : null;
      S.birds = rnd() < 0.2 ? undefined : Array.from({ length: pick(4) }, () => ({ kind: ["robin", "hawk", "jay"][pick(3)], x: (S.g ? S.g.x / 1000 : 0) + rnd() * 30 - 15, y: (S.g ? S.g.y / 1000 : 0) + rnd() * 14 - 7 }));
      W.BOT.phase = ["items", "trees", "gems", "dig"][pick(4)]; { const r = pick(6); if (r < 3) W.BOT.cur = POOL[r]; else if (r === 3) W.BOT.cur = { what: "new" }; else if (r === 4) W.BOT.cur = null; else W.BOT.cur = undefined; }
      S.boulders = Array.from({ length: pick(3) }, () => ({ falling: rnd() < 0.5, c: 10 + pick(40), r: 20 + pick(20) }));
      W.WATER.act = rnd() < 0.5; W.WATER.built = rnd() < 0.7 ? { ok: rnd() < 0.8 } : null;
      { const k = pick(3); W.wat.fill(k === 0 ? 0.5 : k === 1 ? 1 : 0); for (let j = 0; j < 6; j++) W.wat[pick(2400)] = rnd(); W.wake.fill(k === 0 && rnd() < 0.7 ? S.frame : 0); for (let j = 0; j < 8; j++) W.wake[pick(40)] = S.frame + pick(3) - 1; }
      S.frogs = rnd() < 0.3 ? undefined : Array.from({ length: pick(3) }, () => ({ tongue: rnd() < 0.5 ? S.frame : S.frame - 1, x: 10 + pick(40), y: 20 + pick(20) }));
      S.cam = { x: pick(60), y: pick(40) }; W.setView([30, 45][pick(2)], [17, 25][pick(2)]);
      log.length = 0; P.tourWatch();
      const w = W.TOUR.was; out.push(JSON.stringify([log, W.TOUR.queue, w, "cur" in w, w.cur === W.BOT.cur, [...W.TOUR.shown], W.TOUR.at])); }
  } finally { performance.now = realNow; }
  return out; };
const A = run(null), B = run(J.value); let bad = 0, first = -1;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
if (bad) console.log("first differs at step", first, "\n JS ", A[first].slice(0, 900), "\n HZ ", B[first].slice(0, 900));
const shows = A.reduce((n, s) => n + JSON.parse(s)[0].filter(e => e[0] === "tourShow").length, 0), stops = new Set(A.flatMap(s => JSON.parse(s)[5])).size;
console.log("🧭 the tour's eye: 3000 steps,", shows, "stops shown,", stops, "kinds of stop (" + [...new Set(A.flatMap(s => JSON.parse(s)[5]))].sort().join(" ") + "),", bad ? bad + " DIFFER" : "all the same");
process.exitCode = bad ? 1 : 0;
// (2026-12-05, ^ticket(982): the tour's record begun and ended, the page's tourResetJS against HudTour.hz tourReset)
{ const RJS = new Function("TOUR", "S", app.slice(app.indexOf("  function tourResetJS("), app.indexOf("\n", app.indexOf("  function tourResetJS("))) + "\nreturn tourResetJS;"); let rbad = 0;
  for (const [on, was] of [[true, false], [false, true], [true, true], [false, false]]) {
    const mk = () => ({ T: { on: was, shown: new Set(["a", "b"]), queue: ["x"], at: 4, was: { k: 1 }, water: null }, S: { frame: 9, tourSlow: was ? 2 : 0 } }), A = mk(), B = mk();
    RJS(A.T, A.S)(on); J.value.tourReset(B.T, B.S, on);
    const j = o => JSON.stringify(o, (k, v) => v instanceof Set ? ["Set", ...v] : v); if (j(A) !== j(B)) { rbad++; console.log("tourReset", on, was, "\n JS " + j(A) + "\n HZ " + j(B)); } }
  console.log("the tour begun and ended, 4 ways:", rbad ? "DIFFER" : "all the same"); if (rbad) process.exitCode = 1; }
