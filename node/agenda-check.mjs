// node/agenda-check.mjs (2026-12-03, ^ticket(938), 0.0.388): the speed run's agenda, the page's agendaDrawJS (world/app.js, run here as it
// is, with its dispatcher agendaDraw and its table AGT) against world/draw/HudAgenda.hz's agenda, built as the page builds it, over 3,000
// made-up moments of a run (none going, digging only, the four steps in turn, steps left short, paused, a target or none, tiles left aside;
// canvases of several sizes, or none; the 📊 box's top and width): every change to the agenda's element and its style, and what it keeps,
// the same.
//   node --stack-size=984 node/agenda-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const a = app.indexOf("  const AGT = "), b = app.indexOf("  setInterval(agendaDraw, 250);");
if (a < 0 || b < a) throw new Error("not in app.js: the agenda");
const BODY = `const W = W0, HDH = { fn: W.HN }, hudHz = () => !!HDH.fn, AGENDA = W.AGENDA, BOT = W.BOT, S = W.S, HUDB = W.HUDB, $ = id => W.el(id);
  ${app.slice(a, b)}
  return { agendaDraw };`;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/HudAgenda.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "HudAgenda", text: mod }], tail: "(agenda = HudAgenda.agenda)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled HudAgenda in", Date.now() - t0, "ms");
let q = 41; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const prop = (log, o, id, p, v0) => { let v = v0; Object.defineProperty(o, p, { get: () => v, set: x => { log.push(["set", id, p, x]); v = x; }, enumerable: true }); };
const run = HN => { q = 41; const log = [], out = [];
  const style = {}; for (const p of ["font", "bottom", "top", "width", "left"]) prop(log, style, "style", p, "");
  const kid = id => { const e = {}; prop(log, e, id, "innerHTML", ""); prop(log, e, id, "textContent", ""); return e; };
  const ol = kid("ol"), now = kid("now"), pause = kid("pause"), el = { style, querySelector: s => s === "ol" ? ol : s === ".gw-agenda-now" ? now : /^\[data-a=("?)pause\1\]$/.test(s) ? pause : (() => { throw new Error("selector " + s); })() };
  prop(log, el, "agenda", "hidden", true);
  const W = { HN, AGENDA: { el, last: "" }, BOT: {}, S: {}, HUDB: { y: 0, fpsTop: 0, fpsW: 0 }, cv: null, el: id => (id === "world" ? W.cv : null) };
  const P = new Function("W0", BODY)(W);
  for (let i = 0; i < 3000; i++) {
    const B = W.BOT; for (const k of Object.keys(B)) delete B[k];
    if (rnd() < 0.85) { B.on = true; B.phase = ["items", "trees", "gems", "dig", "dig", "plan"][pick(6)]; B.partsAll = pick(3) ? pick(30) : 0; B.parts = pick(31); B.items = pick(3) ? pick(20) : 0;
      if (rnd() < 0.3) B.report = { x: 1 }; B.digAll = pick(4) ? pick(60000) : 0; B.digLeft = pick(B.digAll + 1); B.skipped = Array.from({ length: pick(4) ? 0 : pick(5) }, () => 1);
      if (rnd() < 0.2) B.paused = true; else if (rnd() < 0.2) B.paused = false; if (rnd() < 0.5) B.cur = { what: ["a gem", "the tree at 40", "a carrot"][pick(3)] }; else if (rnd() < 0.3) B.cur = null;
      if (rnd() < 0.3) B.skipN = pick(50); }
    W.S.items = Array.from({ length: pick(25) }, () => ({ taken: rnd() < 0.6 })); if (rnd() < 0.9) W.S.found = pick(300); else delete W.S.found; if (rnd() < 0.9) W.S.gemTotal = pick(360); else delete W.S.gemTotal;
    W.cv = rnd() < 0.1 ? null : { height: [600, 900, 1600][pick(3)], clientHeight: [0, 300, 450, 800][pick(4)] }; W.HUDB.fpsTop = 400 + pick(1000); W.HUDB.fpsW = pick(4) ? 200 + rnd() * 200 : 0;
    log.length = 0; P.agendaDraw(); out.push(JSON.stringify([log, W.AGENDA.last])); }
  return out; };
const A = run(null), B = run(J.value); let bad = 0, first = -1;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
if (bad) console.log("first differs at moment", first, "\n JS ", A[first].slice(0, 900), "\n HZ ", B[first].slice(0, 900));
const changes = A.reduce((n, s) => n + JSON.parse(s)[0].length, 0);
console.log("🏃 the speed run's agenda: 3000 moments,", changes, "changes,", bad ? bad + " DIFFER" : "all the same");
process.exitCode = bad ? 1 : 0;
