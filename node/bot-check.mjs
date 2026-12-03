// node/bot-check.mjs (2026-12-02; Matthew: "let's move the speedrun bot to Hazel too, and have its own bar to track it"): the
// speed run's bot's hands. The page's own botStep and botHands (world/app.js, run here as they are) with their JavaScript, against
// the same with world/step/Bot.hz steering, on made-up ground with slopes, ladders, water and trees, along made-up ways, the gnome
// in every state (on the ground, climbing, swimming, under, falling, standing still till the bot is stuck and looks for another
// way): after every step the keys, the queued jump, every field of the bot, its way, the tiles it avoids and what it left the same.
//   node --stack-size=984 node/bot-check.mjs <hazel-lib.js>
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
const WW = 48, WH = 32;
const BODY = `const NN = WW * WH, AIR = 0, B_DUG = 1, F_LADDER = 1, F_STAIR = 3, F_HATCH = 5; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const mat = new Uint8Array(NN), shape = new Uint8Array(NN), fix = new Uint8Array(NN), bg = new Uint8Array(NN), wat = new Float32Array(NN), treeMask = new Uint8Array(NN), gem = new Uint8Array(NN);
  const S = { boulders: [], g: null, keys: { left: false, right: false, up: false, down: false, dig: false, dash: false }, jumpQueued: false, banner: null }; const LOG = []; let NEXT = null, REPLAN = null;
  const RNH = FGH; const botHz = () => !!RNH;
  const tmark = () => {}, planH = () => null, DIGT = new Uint8Array(120); for (let i = 0; i < 120; i++) DIGT[i] = (i * 7) % 5;
  const digSteps = (m, r, tool) => m > 9 ? 0 : DIGT[((Math.min(3, Math.max(0, tool | 0)) * 10 + m) * 3) + (r >= WH - 1 ? 2 : r >= WH - 4 ? 1 : 0)];
  const botNext = () => { if (!NEXT) return false; const n = NEXT(); BOT.cur = n.t; BOT.path = n.path; BOT.k = 0; BOT.still = 0; BOT.tries = 0; BOT.avoid = new Set(); return true; };
  const botPlan = (c, r, avoid) => { LOG.push(["replan", c, r, [...(avoid || [])]]); return REPLAN(c, r); };
  const LOGSKIP = [];
  ${grab(/  const treeAt = [^\n]*\n/)}${("var oddsHz = () => false;\n" + grab(/  const boulderAt = [^\n]*\n/) + grab(/  const boulderAtJS = [^\n]*\n/))}${grab(/  const dist = new Float64Array[^\n]*\n/)}const F_PLAT = 2, F_BRIDGE = 4;
  ${grab(/  const KIT = [^\n]*\n/)}${grab(/  const hyp = [^\n]*\n/)}
  ${grab(/  const BOT = \{[^\n]*\n[^\n]*\n/)}${grab(/  const DIG_CH = [^\n]*\n/)}${grab(/  const digCan = [^\n]*\n/)}${grab(/  const digRand = [^\n]*\n/)}
  const runHz = () => false, RUH = {}, runsOf = () => null;   // (2026-12-02: botStep, botSkip, botPlanOld dispatchers to the part runbot; their JavaScript twins here)
  ${fn("botClimb")}${fn("botStepJS")}const botStep = botStepJS;
  ${fn("botHands")}${grab(/  function digCount\(\) [^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}${fn("digChunk")}${grab(/  function botSkipJS\(t\) [^\n]*\n/)}const botSkip = botSkipJS;
  ${fn("botStand")}${grab(/  function botEnter\(c, r\) [^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  const SEARCH = [^\n]*\n/)}${grab(/  const REACH = [^\n]*\n/)}const DIGS = { n: 0 };
  ${fn("botPlanOldJS")}const botPlanOld = botPlanOldJS;
  ${fn("botPlanSearch")}
  return { S, BOT, LOG, mat, shape, fix, bg, wat, treeMask, botStep, digChunk, botSkip, botPlanOld, set: (n, rp) => { NEXT = n; REPLAN = rp; } };`;
const page = FGH => new Function("WW", "WH", "FGH", BODY)(WW, WH, FGH);
const pre = fs.readFileSync(new URL("step/bot-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Bot.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Bot", text: mod }], tail: "(headway = Bot.headway, steer = Bot.steer, digCount = Bot.digCount, digChunk = Bot.digChunk, search = Bot.search)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let rs = 1; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, steps = 0, stuck = 0, dash = 0, jumps = 0, digs = 0;
const walk = (c, r, n) => { const p = []; for (let k = 0; k < n; k++) { const d = rr(); c = Math.max(0, Math.min(WW - 1, c + (d < 0.45 ? 1 : d < 0.6 ? -1 : 0))); r = Math.max(0, Math.min(WH - 1, r + (d >= 0.6 && d < 0.8 ? 1 : d >= 0.8 ? -1 : 0))); p.push(r * WW + c); } return p; };
const state = W => JSON.stringify([W.S.keys, W.S.jumpQueued, W.BOT.k, W.BOT.still, W.BOT.tries, W.BOT.hasAnchor, W.BOT.ax, W.BOT.ay, W.BOT.ak, !!W.BOT.cur, W.BOT.path, [...(W.BOT.avoid || [])], W.LOG]);
for (let w = 0; w < 5; w++) {
  const A = makeWorld(w, false), B = makeWorld(w, true);
  let gx = 10.5, gy = 12, still = 0;
  for (let k = 0; k < 6000; k++) {
    rs = w * 31337 + k + 1;
    if (still > 0) still--; else if (rr() < 0.004) still = 260 + Math.floor(rr() * 40); else { gx = Math.max(0.2, Math.min(WW - 0.2, gx + (rr() - 0.5) * 0.6)); gy = Math.max(1.2, Math.min(WH - 0.2, gy + (rr() - 0.5) * 0.4)); }
    if (rr() < 0.3) gy = Math.min(gy, 8.5); const g = { x: Math.round(gx * 1000), y: Math.round(gy * 1000), vx: Math.round((rr() - 0.5) * 300), dt: still > 0 ? 0 : rr() < 0.02 ? 1 : 0, ground: rr() < 0.6, climb: rr() < 0.15, swim: rr() < 0.15, under: rr() < 0.1, climbPack: rr() < 0.3, kit: Math.floor(rr() * 8) };
    const seed = w * 999 + k;
    for (const W of [A, B]) { W.S.g = { ...g }; W.S.jumpQueued = false;
      W.set(() => { rs = seed; const c = Math.floor(gx), r = Math.floor(gy); const straight = rr() < 0.4, sr = Math.min(7, Math.max(1, r)); return { t: { c: Math.floor(rr() * WW), r: Math.floor(rr() * WH), what: "x" }, path: straight ? Array.from({ length: 12 }, (_, j) => sr * WW + Math.max(0, Math.min(WW - 1, c + j))) : walk(c, r, 5 + Math.floor(rr() * 30)) }; },
        (c, r) => { rs = seed + 7; return rr() < 0.15 ? [] : walk(Math.floor(gx), Math.floor(gy), 4 + Math.floor(rr() * 25)); }); }
    rs = seed + 3; const drop = rr() < 0.01;
    for (const W of [A, B]) { if (drop) W.BOT.cur = null; W.botStep(); }
    steps++;
    const a = state(A), b = state(B);
    if (a !== b) { bad++; let i = 0; while (a[i] === b[i]) i++; console.log("world", w, "step", k, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 250), i + 150) + "\n HZ " + b.slice(Math.max(0, i - 250), i + 150)); break; }
    if (A.S.keys.dash) dash++; if (A.S.jumpQueued) jumps++; if (A.S.keys.dig) digs++;
  }
  stuck += A.LOG.filter(e => e[0] === "replan").length;
}
// the dig: chunks picked and dug, some tiles set aside, a second pass
let chunks = 0, tilesOut = 0;
for (let w = 0; w < 4 && !bad; w++) {
  const A = makeWorld(w + 10, false), B = makeWorld(w + 10, true);
  for (const W of [A, B]) { W.BOT.rng = 12345 + w; W.BOT.skipMap.fill(0); W.BOT.skipN = 0; W.BOT.digPass = 1; W.BOT.digAll = 0; W.BOT.chunks = 0; }
  for (let k = 0; k < 400; k++) {
    rs = w * 4441 + k + 1; const g = { x: Math.floor(rr() * WW * 1000), y: 1000 + Math.floor(rr() * (WH - 1) * 1000), tool: Math.floor(rr() * 4) };
    for (const W of [A, B]) W.S.g = { ...g };
    const ta = A.digChunk(), tb = B.digChunk(); chunks++; tilesOut += ta.length;
    const fa = JSON.stringify([ta, A.BOT.digAll, A.BOT.digLeft, A.BOT.digPass, A.BOT.skipN, A.BOT.rng, A.BOT.chunks, Array.from(A.BOT.skipMap)]), fb = JSON.stringify([tb, B.BOT.digAll, B.BOT.digLeft, B.BOT.digPass, B.BOT.skipN, B.BOT.rng, B.BOT.chunks, Array.from(B.BOT.skipMap)]);
    if (fa !== fb) { bad++; let i = 0; while (fa[i] === fb[i]) i++; console.log("dig world", w, "chunk", k, "differs at", i, "\n JS " + fa.slice(Math.max(0, i - 200), i + 150) + "\n HZ " + fb.slice(Math.max(0, i - 200), i + 150)); break; }
    // dig most of the tiles given, set some aside
    for (const t of ta) { rs = t.digAt + k; const u = rr(); for (const W of [A, B]) { if (u < 0.8) W.mat[t.digAt] = 0; else W.botSkip({ digAt: t.digAt, c: t.c, r: t.r, what: "x" }); } }
  }
}
console.log(chunks, "chunks picked,", tilesOut, "tiles given to dig");
// the whole world's search: from the gnome to targets near and far, some tiles avoided, boulders in the way, with and without the gear
let searches = 0, found = 0, steps2 = 0;
for (let w = 0; w < 4 && !bad; w++) {
  const A = makeWorld(w + 20, false), B = makeWorld(w + 20, true);
  for (let k = 0; k < 120; k++) {
    rs = w * 5153 + k + 1; const g = { x: Math.floor(rr() * WW * 1000), y: 1000 + Math.floor(rr() * (WH - 1) * 1000), tool: Math.floor(rr() * 4), gear: rr() < 0.3, climbPack: rr() < 0.3, kit: Math.floor(rr() * 8) };
    const tc = Math.floor(rr() * WW), tr = Math.floor(rr() * WH), avoid = rr() < 0.3 ? new Set([Math.floor(rr() * WW * WH), Math.floor(rr() * WW * WH)]) : null;
    const bs = [...Array(Math.floor(rr() * 4))].map(() => ({ c: Math.floor(rr() * WW), r: Math.floor(rr() * WH), falling: rr() < 0.3, oy: rr() < 0.5 ? 0.3 : 0 }));
    for (const W of [A, B]) { W.S.g = { ...g }; W.S.boulders = bs; }
    const pa = A.botPlanOld(tc, tr, avoid), pb = B.botPlanOld(tc, tr, avoid); searches++; if (pa) { found++; steps2 += pa.length; }
    if (JSON.stringify(pa) !== JSON.stringify(pb)) { bad++; console.log("search world", w, "#", k, "differs:\n JS " + JSON.stringify(pa).slice(0, 300) + "\n HZ " + JSON.stringify(pb).slice(0, 300)); break; }
  }
}
console.log(searches, "whole-world searches,", found, "ways found,", steps2, "steps in them");
// and once at the size of Gnome world itself (896 by 64 tiles), within a browser's stack: the count is a loop, not a recursion
{ const BW = 896, BH = 64, n = BW * BH, m = new Uint8Array(n).fill(2), dt = new Uint8Array(120).fill(3), sk = new Uint8Array(n), lf = new Int32Array(Math.ceil(BW / 8) * Math.ceil(BH / 8) + 2);
  const bt = { digAll: 0, digLeft: 0, digPass: 1, skipN: 0, rng: 5, chunks: 0 }; let ok = false;
  try { const open = J.value.digCount(bt, m, dt, sk, lf, 1, { ww: BW, wh: BH }); const t = J.value.digChunk(bt, { gx: 400000, gy: 30000, tool: 1 }, m, dt, sk, lf, { ww: BW, wh: BH }); ok = open === n && t.length === 64; } catch (e) { console.log("full size threw:", String(e.message || e).slice(0, 120)); }
  let sok = false; try { const ds = new Int32Array(n), pv = new Int32Array(n), hi = new Int32Array(n * 8), hd = new Int32Array(n * 8), st = new Int32Array(3), out = new Int32Array(n);
    const z = new Uint8Array(n), wt = new Float32Array(n), mm = new Uint8Array(n); for (let i = 0; i < n; i++) mm[i] = (i / BW | 0) > 40 ? 2 : 0;
    const L = J.value.search({ sc: 3, sr: 39, tc: 890, tr: 39, tool: 1, gear: false }, { x: 3500, y: 39500, vx: 0, dt: 0, ground: true, climb: false, swim: false, under: false, pack: false, kit: 0 }, mm, z, z, wt, z, z, dt, [], ds, pv, hi, hd, st, out, { ww: BW, wh: BH });
    sok = L >= 887; if (!sok) console.log("full-size search length", L); } catch (e) { console.log("full size search threw:", String(e.message || e).slice(0, 120)); }
  console.log("the whole world's count and a chunk, and a search across it, at its full size:", ok && sok ? "ok" : "NOT OK"); if (!ok || !sok) bad++; }
console.log(steps, "steps;", stuck, "times stuck and a way looked for,", dash, "dashes,", jumps, "jumps,", digs, "digs on slopes :", bad ? bad + " worlds differ" : "all the same");
process.exit(bad ? 1 : 0);

function makeWorld(w, hz) {
  const W = page(hz ? { fn: J.value } : null); rs = 17 + w;
  for (let i = 0; i < WW * WH; i++) { W.mat[i] = i < 9 * WW || rr() < 0.6 ? 0 : 1 + Math.floor(rr() * 6); if (rr() < 0.1) W.shape[i] = 1 + Math.floor(rr() * 2); if (rr() < 0.05) W.fix[i] = [1, 3, 5][Math.floor(rr() * 3)]; if (rr() < 0.1) W.bg[i] = 1; W.wat[i] = rr() < 0.1 ? rr() : 0; if (rr() < 0.1) W.treeMask[i] = 1; }
  return W;
}
