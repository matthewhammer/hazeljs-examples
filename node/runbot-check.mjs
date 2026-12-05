// node/runbot-check.mjs (2026-12-02; Matthew: "okay, let's do the world update, and world build next, followed by bot"): the speed run's bot.
// The page's own botStepJS, botNextJS, botTargetsJS, botSkipJS, botReportJS, botRunDoneJS, botFinishJS, botPlanJS, botPlanOldJS, planOrderJS and
// planTreesOfJS (world/app.js, run here as they are, with their dispatchers) against the part "runbot" (world/step/Run.hz, RunEnd.hz, RunPlan.hz,
// RunWay.hz), on a small world made up here: whole runs (things, trees, gems, the dig) with the rules' planning off and on, a step at a time, the
// bot's hands moving the gnome to its target; and the way, the whole world's search, the report, the run's end and a target given up on, each
// called alone. Every call the bot makes of the page (logged with its arguments), and the bot, the world and the searches' memory after each step,
// the same both ways. The clock moves a step at a time (hazel-jit reads it too).
//   node --stack-size=984 node/runbot-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
let CLK = 1000; globalThis.performance = { now: () => CLK };
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const SRC = [grab(/  const planH = [^\n]*\n/), grab(/  const planOrderJS = [\s\S]*?\};\n/), grab(/  const planTreesOfJS = [\s\S]*?\};\n/), grab(/  const digCan = [^\n]*\n/),
  grab(/  const runTime = [^\n]*\n/), grab(/  function botSkipJS\(t\) [^\n]*\n/), ...["botNextJS", "botReportJS", "botRunDoneJS", "botFinishJS", "botStepJS", "botTargetsJS", "botPlanJS", "botPlanOldJS"].map(fn),
  grab(/  const RUH = [\s\S]*?\n  const planTreesOf = [^\n]*\n/)].join("");
const BODY = `const log = W0.log, WW = 24, WH = 16, NN = WW * WH, S = W0.S, mat = W0.mat, gem = W0.gem, shape = W0.shape, dist = new Float64Array(NN).fill(Infinity);
  const rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a, (k, v) => v instanceof Set ? [...v] : ArrayBuffer.isView(v) ? "#" + v.length : typeof v === "function" ? "fn" : v)]); return f(...a); };
  const AIR = 0, at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, modeOf = () => "js", partsBuild = () => null, botHz = () => W0.hz;
  const LRUN = { on: false }, LEVEL_RUNS = {}, surf0 = new Int32Array(WW);   // (2026-12-05: the level runs' records, which runsOf hands over too)
  const BOT = W0.BOT, REACH = W0.REACH, WAY = W0.WAY, PLAN = W0.PLAN, SEARCH = W0.SEARCH, DIGS = W0.DIGS, NUMF = { format: n => "#" + n };
  const ITEM = { shoes: { what: "👟 the running shoes" }, good: { what: "⛏️ the good digger" }, gear: { what: "🤿 the diving gear" } };
  const H = () => W0.HR, SND = W0.SND, $ = id => W0.els[id] || null, tmark = rec("tmark", () => 0);
  const digSteps = (m, r, t) => (m + r + (t | 0)) % 3, digCount = rec("digCount", () => ({ left: [], open: 0 }));
  const digChunk = rec("digChunk", () => W0.chunks.length ? W0.chunks.shift() : []);
  const botHands = rec("botHands", (t, g, gc, gr, gr0, here) => { W0.hands++; if (W0.hands % 3 === 0) { g.x = t.c * 1000 + 500; g.y = (t.r + 1) * 1000 + 1; if (t.item) t.item.taken = true; if (t.gemAt != null) gem[t.gemAt] = 0; if (t.digAt != null) mat[t.digAt] = 0; }
    if (W0.hands % 7 === 0) botSkip(t); if (W0.hands % 11 === 0) BOT.cur = null; });
  // (2026-12-02: the way's tile codes, the boulders' tiles and the windows are RunWay.hz's own now: the page's, as they are, on the same made-up world)
  const fix = W0.fix, bg = W0.bg, wat = W0.wat, treeMask = W0.tm, F_LADDER = 1, F_PLAT = 2, F_STAIR = 3, F_BRIDGE = 4, F_HATCH = 5, B_DUG = 1;
  const treeAt = (c, r) => inside(c, r) && treeMask[at(c, r)] === 1, KIT = { shoes: 1, flippers: 2, climber: 4 }, kitHas = (g, k) => !!g && (((g.kit | 0) & KIT[k]) !== 0);
  ${fn("wayCode")}${grab(/  function rockSet\(\) [^\n]*\n/)}${grab(/  function wayWindow\(sc, sr, tc, tr, m\) [^\n]*\n[^\n]*\n/)}
  const wayJS = rec("wayJS", (f, w, h, s, t, av, lim) => { const codes = [f(0, 0), f(1, 0), f(0, 1), f(1, 0), f(w - 1, h - 1)]; log.push(["codes", codes.join(",")]); return (s + t + W0.ways++) % 4 === 0 ? [] : [s, t]; });
  const botPlanSearch = rec("botPlanSearch", (tc, tr, avoid) => (tc + tr + W0.ways++) % 3 === 0 ? null : [at(tc, tr)]);
  const botItemOrder = rec("botItemOrder", (left, gc, gr) => [...left].reverse());
  const botTreeTargetsJS = rec("botTreeTargetsJS", gc => [{ c: 3, r: 4, what: "a great tree: its foot", part: true }, { c: 5, r: 2, what: "a great tree: up into its crown", part: true }]);
  const HN = W0.HN; ${SRC}
  RUH.fn = HN; RUH.mode = HN ? "act" : "js";
  return { botStep, botNext, botTargets, botSkip, botReport, botRunDone, botFinish, botPlan, botPlanOld, planOrder, planTreesOf, dist };`;
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8");
const PROGS = [["Run", "(step = Run.step, next = Run.next, skip = Run.skip)"], ["RunEnd", "(report = RunEnd.reportOut, runDone = RunEnd.runDone, finish = RunEnd.finish)"],
  ["RunPlan", "(targets = RunPlan.targetsOut, order = RunPlan.orderOut, trees = RunPlan.treesOut)"], ["RunWay", "(plan = RunWay.planOut, old = RunWay.planOldOut)"]];
const t0 = Date.now(); const HZ = {};
for (const [name, tail] of PROGS) { const mod = fs.readFileSync(new URL("step/" + name + ".hz", ROOT), "utf8"); const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name, text: mod }], tail });
  if (!J || !J.ok || !J.compiled) { console.log(name, "not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); } Object.assign(HZ, J.value); }
console.log("compiled the four programs in", Date.now() - t0, "ms");
const snap = (P, W) => JSON.stringify({ BOT: W.BOT, S: { g: W.S.g, keys: W.S.keys, banner: W.S.banner, party: W.S.party, items: W.S.items, ride: W.S.ride, mount: W.S.mount, tail: W.S.tail, carpet: W.S.carpet, jelly: W.S.jelly },
  REACH: W.REACH, WAY: W.WAY, PLAN: W.PLAN, els: W.els, gems: Array.from(W.gem).join(""), mat: Array.from(W.mat).join("") },
  (k, v) => v instanceof Set ? ["Set", ...v] : ArrayBuffer.isView(v) ? Array.from(v).join("") : typeof v === "function" ? undefined : v);
const world = (variant, HN) => {
  const W = { log: [], HN, hands: 0, ways: 0, hz: variant % 2 === 1, chunks: [[{ c: 2, r: 9, what: "⛏️ a tile", digAt: 9 * 24 + 2 }, { c: 4, r: 10, what: "⛏️ a tile", digAt: 10 * 24 + 4 }], [{ c: 7, r: 12, what: "⛏️ a tile", digAt: 12 * 24 + 7 }]] };
  W.mat = new Uint8Array(24 * 16).map((_, i) => (i >= 24 * 8 ? 1 + (i % 4) : 0)); W.fix = new Uint8Array(384).map((_, i) => (i % 37 === 4 ? 1 : i % 41 === 9 ? 2 : i % 43 === 3 ? 5 : 0)); W.bg = new Uint8Array(384).map((_, i) => (i % 29 === 1 ? 1 : 0));
  W.wat = new Float32Array(384).map((_, i) => (i > 150 && i % 7 < 3 ? 0.8 : i % 11 === 0 ? 0.3 : 0)); W.tm = new Uint8Array(384).map((_, i) => (i % 13 === 5 ? 1 : 0)); W.gem = new Uint8Array(24 * 16).map((_, i) => (i % 53 === 7 && i > 24 * 8 ? 2 : 0)); W.shape = new Uint8Array(24 * 16).map((_, i) => (i % 29 === 3 ? 1 : 0));
  W.S = { seed: 7 + variant * 1000003, g: { x: 5500, y: 8001, tool: variant % 3, gear: variant === 2, climbPack: variant === 1, kit: variant === 3 ? 4 : 0 }, keys: { left: true, right: false, up: true, down: false, dig: false, dash: true },
    items: [{ kind: "shoes", x: 9.4, y: 7.2, taken: false }, { kind: "good", x: 3.1, y: 7.9, taken: variant === 2 }, { kind: "gear", x: 15.6, y: 6.5, taken: false }],
    greats: [{ x: 12, foot: 8, h: 6, kind: 30, half: 1, limbs: [{ y: 2, side: 1, len: 3, house: 4 }, { y: 4, side: -1, len: 2, house: -1 }] }], bridges: [{ row: 6, x0: 14, x1: 18 }],
    boulders: [{ c: 6, r: 9 }, { c: 11, r: 10 }], banner: null, party: null, ride: { on: variant !== 1 }, mount: { x: 0, y: 0 }, tail: { on: true, meter: 4, fly: 1, lift: 2, flut: 3, rep: 1, keep: 9 }, carpet: { on: true }, jelly: { on: variant === 0 } };
  W.BOT = { on: true, phase: "", queue: [], cur: null, path: [], k: 0, lastCell: -1, still: 0, tries: 0, skipped: [], frames: 0, t0: 500, items: 0, parts: 0, partsAll: 0, gems: 0, gemsAll: 0, report: null,
    digAll: 40, digLeft: 7, skipMap: new Uint8Array(24 * 16), skipN: 0, digPass: 1, digT0: 0, chunks: 3, rng: 1, sayAt: 0, hasAnchor: false, ax: 0, ay: 0, ak: 0 };
  W.REACH = { ok: false, start: -1, digs: -1, rocks: "", hz: false }; W.WAY = { hazelOn: variant >= 2, hazel: 0, js: 0, ms: 0, hazelMs: 0, windows: [0, 0, 0] };
  W.PLAN = { hazel: variant % 2 === 1, calls: 0, ms: 0 }; W.SEARCH = { dist: new Int32Array(24 * 16).fill(2147483647), hd: null, st: null, out: null, rock: null }; W.DIGS = { n: 0 };
  const L = (n, f) => (...a) => { W.log.push([n, JSON.stringify(a)]); return f(...a); };
  W.HR = variant === 0 ? null : { plan_order: L("plan_order", (xs, gc, gr) => xs.map((_, i) => i).sort((a, b) => (a * 7 + 3) % xs.length - (b * 7 + 3) % xs.length)), plan_nearest: L("plan_nearest", (xs, gc, gr) => xs.map((_, i) => xs.length - 1 - i)),
    plan_trees: L("plan_trees", (gs, bs, gc) => [{ c: 12, r: 7, what: "a great tree: its foot" }, { c: 13, r: 5, what: "a great tree: limb 2 m up" }]), way: L("way", (codes, w, h, s, t, av, lim) => (codes.length + s) % 3 ? [s, t] : []) };
  W.SND = variant === 3 ? null : { musicOn: variant === 1, cleared: L("cleared", () => 0), celebrate: L("celebrate", () => 0) };
  const el = id => ({ id, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }); W.els = variant === 2 ? { run: el("run") } : { run: el("run"), digall: el("digall") };
  return W;
};
const run = HN => {
  const out = [], logs = []; const keep = console.log;
  try {
    for (let variant = 0; variant < 4; variant++) {
      const W = world(variant, HN); console.log = (...a) => W.log.push(["console.log", JSON.stringify(a)]); CLK = 1000 + variant;
      const P = new Function("W0", BODY)(W);
      // a whole run, a step at a time
      for (let k = 0; k < 160 && W.BOT.on; k++) { CLK += 17; W.BOT.frames++; if (k === 90) W.BOT.sayAt = CLK - 5; P.botStep(); out.push(variant + "." + k + " " + snap(P, W)); }
      // each alone: the way with and without tiles to avoid, out of reach as the last search found, the whole world's search, the report, the end, a target given up on
      W.BOT.on = true; W.REACH.ok = true; W.REACH.start = 8 * 24 + 5; W.REACH.digs = 0; W.REACH.rocks = "6,9;11,10"; W.REACH.hz = W.hz; P.dist[3 * 24 + 4] = Infinity;
      for (const [tc, tr, av] of [[4, 3, null], [5, 7, null], [9, 12, new Set([200, 9 * 24 + 6, 13])], [20, 14, null], [2, 2, new Set()]]) { CLK += 3; out.push("plan " + JSON.stringify(P.botPlan(tc, tr, av)) + " old " + JSON.stringify(P.botPlanOld(tc, tr, av)) + " " + snap(P, W)); }
      out.push("order " + JSON.stringify(P.planOrder(W.S.items, 4.5, 7.25)) + " trees " + JSON.stringify(P.planTreesOf(6.5)) + " report " + JSON.stringify(P.botReport()));
      for (const ph of ["items", "trees", "gems", "dig", "other"]) out.push("targets " + ph + " " + JSON.stringify(P.botTargets(ph)));
      P.botSkip({ c: 3, r: 4, what: "a thing" }); P.botSkip({ c: 1, r: 9, digAt: 9 * 24 + 1 }); P.botSkip({ c: 1, r: 9, digAt: 9 * 24 + 1 });
      W.BOT.phase = "dig"; W.BOT.report = null; CLK += 5; P.botFinish(); out.push("finish dig " + snap(P, W)); W.BOT.phase = "gems"; CLK += 5; P.botRunDone(); P.botFinish(); out.push("finish " + snap(P, W));
      W.BOT.phase = "items"; W.BOT.on = true; W.BOT.queue = []; W.BOT.skipOf = ["items", "trees", "items"]; W.BOT.skipped = ["a", "b", "c"]; W.BOT.retry = ""; W.BOT.cur = null; CLK += 5;
      out.push("next " + P.botNext() + " " + snap(P, W));
      logs.push(...W.log.map(e => variant + " " + e.join(" ")));
    }
  } finally { console.log = keep; }
  return { log: logs.join("\n"), out: out.join("\n"), n: logs.length, steps: out.length };
};
const A = run(null), B = run(HZ); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 400), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 400), i + 300)); }
console.log("4 worlds,", A.steps, "states and", A.n, "calls of the page:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
