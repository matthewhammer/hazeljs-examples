// node/levelrun-check.mjs (2026-12-05, ^ticket(978); Matthew: "okay -- let's do them", of the level runs): a level's own speed run. The
// page's own levelRunTargetsJS, levelRunStartJS, runCarpetOnJS, levelRunStopJS, levelRunStepJS, levelRunWalk, levelRunOut and
// levelRunWalkStep (world/app.js, run here as they are, with their dispatchers and the page's own runsOf) against step/LevelRun.hz and
// step/LevelWalk.hz, on a small world made up here: the fly run's coins and rainbows, the cat run's things (over the land, in a gnome
// house under it reached by a shaft, one buried in the ground, one the bot gives up on), a dream's rings and stars; runs begun from
// another level, stopped by hand, left by a trip, and run to their end. The bot's way and hands, the carpet's test, the trips and the
// buttons are the page's, written down here (each answering from what it is given, every call logged); a frame moves the gnome by the
// keys (the carpet stopped by ground) and takes what it touches. The world, the run's record, the bot and every call the same both ways.
//   node --stack-size=984 node/levelrun-check.mjs <hazel-lib.js>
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
const SRC = [grab(/  const LEVEL_RUNS = [^\n]*\n/), grab(/  const LRUN = [^\n]*\n/), grab(/  let RUNS = null;\n  const runsOf = [\s\S]*?lrFinish: rn => [^\n]*\n/),
  grab(/  const lrHz = [\s\S]*?\n  function runCarpetOn\(\) [^\n]*\n/), ...["levelRunTargetsJS", "levelRunStartJS", "runCarpetOnJS", "levelRunStepJS", "levelRunWalk", "levelRunOut", "levelRunWalkStep"].map(fn),
  grab(/  function levelRunStopJS\(say\) [^\n]*\n/), grab(/  function levelRunButtons\(\) [^\n]*\n/)].join("");
const BODY = `const log = W0.log, WW = 60, WH = 40, NN = WW * WH, S = W0.S, mat = W0.mat, shape = W0.shape, surf0 = W0.surf0, AIR = 0;
  const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const BOT = W0.BOT, WAY = W0.WAY, REACH = {}, PLAN = {}, SEARCH = {}, DIGS = {}, NUMF = {}, gem = new Uint8Array(NN), fix = gem, bg = gem, wat = new Float32Array(NN), treeMask = gem, dist = wat;
  const ITEM = { shoes: { what: "👟 the running shoes" }, flippers: { what: "🩴 the flippers" } }, SND = null;
  let RINGS = W0.RINGS; const RUH = { fn: W0.hz }, runHz = () => !!RUH.fn;
  const H = () => ({ rules: 1 }), botHz = () => false, tmark = () => 0, digSteps = () => 0, digChunk = () => 0, digCount = () => 0, botTargets = () => [], botFinish = () => {}, botRunDone = () => {};
  const wayJS = () => [], botPlanSearch = () => [], botItemOrder = () => [], botTreeTargetsJS = () => [];
  const digOK = () => S.level === "1", isCatStyle = () => S.level === "3", ringsHere = () => (RINGS.list || []);
  const $ = id => ({ setAttribute: (a, v) => log.push(["attr", id, a, v]) });
  const console = { warn: (m, x) => log.push(["warn", m, JSON.stringify(x)]) };
  const travel = k => { log.push(["travel", k]); S.level = k; }, stopBot = () => { log.push(["stopBot"]); BOT.on = false; };
  const carpetHits = (x, y) => { const c = Math.floor(x), r = Math.floor(y); log.push(["carpetHits", x, y]); return !inside(c, r) || mat[at(c, r)] !== AIR; };
  // (the bot's way: along the gnome's row to the shaft, down it, then along the target's row; nothing to column 7; to column 13, where the gnome is, as if open)
  const botPlan = (tc, tr, avoid) => { log.push(["botPlan", tc, tr, avoid, WAY.noDig, WAY.cat]); if (tc === 7) return null; if (tc === 13) return [at(Math.floor(S.g.x / 1000), Math.floor(S.g.y / 1000 - 0.5))]; const g = S.g, gc = Math.floor(g.x / 1000), gr = Math.floor(g.y / 1000 - 0.5), p = [];
    let c = gc, r = gr; const to = (cc, rr) => { while (c !== cc) { c += Math.sign(cc - c); p.push(at(c, r)); } while (r !== rr) { r += Math.sign(rr - r); p.push(at(c, r)); } };
    to(35, r); to(35, tr); to(tc, tr); return p; };
  // (the bot's hands: a tile toward the target each step; it gives up on what is at column 13)
  const botHands = (t, g, gc, gr, gr0, here) => { log.push(["hands", t.c, t.r, t.what, gc, gr, gr0, here]); if (t.c === 13 && BOT.k > 3) { BOT.cur = null; return; } BOT.k++;
    const dx = t.c + 0.5 - g.x / 1000, dy = t.r + 1 - g.y / 1000; S.g = { ...S.g, x: S.g.x + (Math.abs(dx) > 0.5 ? Math.sign(dx) * 1000 : 0), y: S.g.y + (Math.abs(dx) <= 0.5 && Math.abs(dy) > 0.5 ? Math.sign(dy) * 1000 : 0) }; };
  ${SRC}
  return { S, LRUN, BOT, WAY, levelRunStart, levelRunStop, levelRunStep, levelRunTargets, runCarpetOn, setRings: R => { RINGS = R; } };`;
const page = (hz, W0) => new Function("W0", BODY)({ ...W0, hz });
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8");
const build = (name, tail) => { const text = fs.readFileSync(new URL("step/" + name + ".hz", ROOT), "utf8"); return Hazel.jitProgram({ preamble: preambleFor(pre, text), modules: [{ name, text }], tail }); };
const t0 = Date.now();
const J1 = build("LevelRun", "(lrTargets = LevelRun.targets, lrStop = LevelRun.stopRun, lrCarpet = LevelRun.carpetOn, lrStart = LevelRun.start, lrFinish = LevelRun.finishOut)"), J2 = build("LevelWalk", "(lrStep = LevelWalk.step)");
for (const J of [J1, J2]) if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
const HZ = { ...J1.value, ...J2.value };
console.log("compiled the level runs' two programs in", Date.now() - t0, "ms");
// (the world: land at row 20 or 21, a gnome house under it (columns 30 to 40, rows 25 to 28) reached by a shaft at column 35)
const world = () => { const mat = new Uint8Array(60 * 40), shape = new Uint8Array(60 * 40), surf0 = new Int32Array(60);
  for (let c = 0; c < 60; c++) { surf0[c] = 20 + (c % 7 === 0 ? 1 : 0); for (let r = surf0[c]; r < 40; r++) mat[r * 60 + c] = 1; }
  for (let c = 30; c <= 40; c++) for (let r = 25; r <= 28; r++) mat[r * 60 + c] = 0; for (let r = 18; r < 25; r++) mat[r * 60 + 35] = 0; shape[27 * 60 + 33] = 1; shape[19 * 60 + 12] = 1;
  return { mat, shape, surf0 }; };
const things = () => [{ kind: "shoes", x: 12.5, y: 17.5, taken: false }, { kind: "coin", x: 44.5, y: 12.2, taken: false }, { kind: "flippers", x: 33.5, y: 27.5, taken: false },
  { kind: "gem", x: 50.5, y: 30.5, taken: false }, { kind: "heart", x: 38.4, y: 26.6, taken: false }, { kind: "bell", x: 13.5, y: 34.5, taken: false }, { kind: "old", x: 20, y: 10, taken: true }];
const rings = () => ({ level: "4", list: Array.from({ length: 9 }, (_, i) => ({ x: 5 + i * 5.5, y: 12 + (i % 3), taken: i === 4, hidden: i === 6 })),
  stars: [{ stars: [{ x: 22, y: 6, taken: false }, { x: 27, y: 5.5, taken: true }] }, { stars: [{ x: 51, y: 8, taken: false }] }] });
const fresh = (level, extra) => { const w = world();
  return { log: [], ...w, BOT: { on: level === "2", cur: null, k: 0 }, WAY: { noDig: false, cat: false }, RINGS: { level: null },
    S: { level, g: { x: 8500, y: 19000, vx: 3, vy: 4, face: -1, ground: true, climb: false, swim: false, under: false, dc: 2, dr: 3, dt: 1 }, keys: { left: false, right: true, up: false, down: false, dash: false },
      carpet: { have: false, on: false, vx: 5, vy: 6, face: 1 }, sleep: level === "1" ? { phase: "lie" } : null, night: 1, note: { t: 1 }, ride: { on: true }, jelly: { on: true }, tail: null,
      vortex: { armed: true }, portals: [{ armed: true }, { armed: true }], items: things(),
      coins: [{ x: 15.5, y: 14, taken: false }, { x: 25, y: 19.2, taken: false }, { x: 13.4, y: 3, taken: false }, { x: 40, y: 15, taken: true }, { x: 5.5, y: 30, taken: false }], rainbows: [{ x: 47, y: 9, gone: false }, { x: 30, y: 12, gone: true }], ...extra } }; };
const snap = P => JSON.stringify([P.S, P.LRUN, P.BOT, P.WAY], (k, v) => v instanceof Set ? ["Set", ...v] : v);
// (a frame: the run's step; the gnome moved by the keys, the carpet stopped by ground; what it touches taken)
const frame = P => { P.levelRunStep(); const S = P.S, g = S.g, k = S.keys; if (!g) return;
  if (S.carpet.on) { const nx = g.x + ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * (k.dash ? 500 : 250), ny = g.y + ((k.down ? 1 : 0) - (k.up ? 1 : 0)) * 250, c = Math.floor(nx / 1000), r = Math.floor(ny / 1000 - 0.5);
    if (c >= 0 && c < 60 && r >= 0 && r < 40 && P.W.mat[r * 60 + c] === 0) S.g = { ...g, x: nx, y: ny }; }
  const gx = S.g.x / 1000, gy = S.g.y / 1000 - 0.5, near = q => Math.hypot(q.x - gx, q.y - gy) < 0.7;
  for (const q of S.items) if (!q.taken && near(q)) q.taken = true; for (const q of S.coins) if (!q.taken && near(q)) q.taken = true; for (const q of S.rainbows) if (!q.gone && near(q)) q.gone = true;
  const R = P.rings(); for (const q of R.list || []) if (!q.taken && !q.hidden && near(q)) q.taken = true; for (const K of R.stars || []) for (const q of K.stars) if (!q.taken && near(q)) q.taken = true;
  };
let bad = 0, steps = 0, calls = 0, walks = 0, outs = 0; const ends = [];
const differ = (what, a, b) => { if (a === b) return false; bad++; let i = 0; while (a[i] === b[i]) i++; console.log(what, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 300), i + 200) + "\n HZ " + b.slice(Math.max(0, i - 300), i + 200)); return true; };
const pair = (level, extra) => { const W = fresh(level, extra), mk = hz => { const W0 = JSON.parse(JSON.stringify({ ...W, mat: [...W.mat], shape: [...W.shape], surf0: [...W.surf0] }));
    W0.mat = Uint8Array.from(W0.mat); W0.shape = Uint8Array.from(W0.shape); W0.surf0 = Int32Array.from(W0.surf0); W0.S.items = W.S.items.map(q => ({ ...q }));
    const P = page(hz, W0); P.W = W0; P.rings = () => W0.RINGS; P.setRings(W0.RINGS); return P; }; return [mk(null), mk(HZ)]; };
// (each run: the kind, the level begun on, frames to run, and what happens on the way)
for (const [kind, level, frames, how] of [["fly", "1", 900, ""], ["cat", "3", 4000, ""], ["dream1", "2", 1500, "rings"], ["cat", "3", 300, "stop"], ["fly", "2", 200, "leave"], ["cat", "3", 120, "quiet"], ["fly", "2", 60, "fainted"]]) {
  if (bad >= 3) break; CLK = 1000; const [A, B] = pair(level, how === "fainted" ? { faintAt: 5 } : {});
  if (how === "rings") for (const P of [A, B]) { const R = rings(); P.W.RINGS = R; P.setRings(R); P.rings = () => R; }
  const run = (what, f) => { for (const P of [A, B]) f(P); steps++; calls += A.W.log.length; const d = differ(kind + " " + how + " " + what, snap(A) + JSON.stringify(A.W.log), snap(B) + JSON.stringify(B.W.log)); A.W.log.length = 0; B.W.log.length = 0; return d; };
  const tg = []; for (const P of [A, B]) tg.push(JSON.stringify(P.levelRunTargets(kind)));
  if (differ(kind + " targets before", tg[0], tg[1])) continue;
  if (run("start", P => P.levelRunStart(kind))) continue;
  for (let f = 0; f < frames && A.LRUN.on; f++) {
    if (how === "stop" && f === 150) { if (run("stopped by hand", P => P.levelRunStop("⏹ stopped"))) break; continue; }
    if (how === "quiet" && f === 100) { if (run("stopped with nothing said", P => P.levelRunStop())) break; continue; }
    if (how === "leave" && f === 40) for (const P of [A, B]) P.S.level = "1";
    const was = A.LRUN.walk; if (run("frame " + f, frame)) break; CLK += 16.7; if (A.LRUN.walk && A.LRUN.walk !== was) A.LRUN.walk.out ? outs++ : walks++; }   // (the clock once for both pages' frame)
  ends.push(kind + "/" + how + ": " + (A.S.banner ? A.S.banner.text : "-") + (A.LRUN.result ? " [" + A.LRUN.result.frames + " frames; not reached: " + A.LRUN.missed.map(M => M.what + (M.buried ? " (buried)" : M.walked ? " (walked, given up)" : "")).join(", ") + "]" : ""));
  for (const P of [A, B]) P.S.carpet.on = false; run("carpet again", P => P.runCarpetOn());
}
for (const e of ends) console.log(" ", e);
console.log(steps, "steps,", calls, "calls of the page,", walks, "walks to a thing and", outs, "up out of the ground:", bad ? "DIFFER" : "all the same");
console.log(bad ? "LEVELRUN-CHECK: DIFFER" : "LEVELRUN-CHECK: all the same");
process.exit(bad ? 1 : 0);
