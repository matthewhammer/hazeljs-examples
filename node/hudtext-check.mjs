// node/hudtext-check.mjs (2026-12-03, ^ticket(947)): the HUD's words, the page's cellWordsJS (world/app.js, run here as it is, with its
// dispatcher and its table) against world/draw/HudText.hz's cellWords, built as the page builds it, on a made-up world of 40 x 30 tiles
// (every ground, water from none to full, boulders, the bedrock rows) and 3,000 gnomes (where they stand, what they dig, their digger, none
// included): every line of words the same. And (0.0.380) the status line's words, hudWordsJS against HudText.hz's hudWords, on 4,000
// made-up states (the hearts, the gems and cat heads and coins, what is had and ridden, the wind, the rivers and places, the speed run's
// clock and finds, the gnome or none): every line, and its hearts, gems, where and place, the same.
//   node --stack-size=984 node/hudtext-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const SRC = grab(/  const ABOUT = \[[\s\S]*?\];\n/) + grab(/  let HUDTXT = null;\n[\s\S]*?join\("; "\) \}\);\n/) + fn("cellWords") + fn("cellWordsJS") + grab(/  const gemWords = .*\n/) + grab(/  const SWO = [^\n]*\n/) + fn("drawStatus");
const BODY = `const WW = 40, WH = 30, AIR = 0, GRANITE = 7, MASON = 8, TIMBER = 9, mat = W0.mat, wat = W0.wat, PORES = W0.PORES, HDH = { fn: W0.HN };
  const NAME = ["air", "soil", "clay", "sand", "sandstone", "shale", "limestone", "granite", "masonry", "timber"], hudHz = () => !!HDH.fn;
  const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, boulderAt = (c, r) => (c * 7 + r * 3) % 11 === 0;
  const digSteps = (m, r, tool) => m === 0 || m > 7 ? 0 : (tool | 0) >= (m === 7 ? (r >= WH - 4 ? 2 : 1) : 0) ? m * 7 + (r % 9) : 0;
  const S = W0.S, BOT = W0.BOT, surf0 = W0.surf0, NUMF = new Intl.NumberFormat(), window = W0.win, LIB_NPM = "https://cdn.example/hazeljs@0.0.16/hazel-lib.js", EL = { className: "", textContent: "" }, $ = () => EL;
  const riverAt = x => S.rivers.find(R => x >= R.x - 0.5 && x < R.x + R.w + 0.5) || null, hasFinder = () => S.items.some(it => it.kind === "finder" && it.taken);
  ${SRC}
  return { cellWords, hudWords, status: () => (drawStatus(), EL.className + " ‖ " + EL.textContent) };`;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/HudText.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "HudText", text: mod }], tail: "(cellWords = HudText.cellWords, hudWords = HudText.hudWords, statusWords = HudText.statusWords)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled HudText in", Date.now() - t0, "ms");
let q = 31; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const mat = Uint8Array.from({ length: 1200 }, (_, i) => (i % 13 === 0 ? 0 : pick(10))), wat = Float32Array.from({ length: 1200 }, () => [0, 0, 0.02, 0.1, 0.3, 0.6, 0.9, 1][pick(8)]);
const PORES = Float32Array.from({ length: 10 }, (_, m) => (m === 7 || m === 8 ? 0 : 0.1 * m));
const S = {}, BOT = {}, surf0 = Int32Array.from({ length: 40 }, (_, c) => 8 + (c * 5) % 7);
const run = HN => { const P = new Function("W0", BODY)({ mat, wat, PORES, HN, S, BOT, surf0, win: {} }); const out = []; q = 77;
  for (let i = 0; i < 3000; i++) { const g = { x: pick(42000) - 1000, y: pick(31000) + 1, dc: rnd() < 0.4 ? pick(42) - 1 : -1, dr: pick(31) - 1 }; if (rnd() < 0.8) g.tool = pick(4);
    out.push(P.cellWords(g)); }
  return out; };
const A = run(null), B = run(J.value); let bad = 0, first = -1;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
if (bad) console.log("first differs at", first, "\n JS ", A[first], "\n HZ ", B[first]);
const kinds = new Set(A.map(s => s.split(":")[0] + ":" + (s.split("·")[1] || "").trim().split(",")[0]));
console.log("cell words: 3000 gnomes,", kinds.size, "kinds of line,", bad ? bad + " DIFFER" : "all the same");
// ---- the status line's words
const opt = (p, v) => (rnd() < p ? v : undefined), num = (p, n) => (rnd() < p ? pick(n) : 0);
const state = () => {
  for (const k of Object.keys(S)) delete S[k]; for (const k of Object.keys(BOT)) delete BOT[k];
  const kinds = ["gem", "cathead", "finder", "heart", "key", "carrot"];
  Object.assign(S, { hearts: rnd() < 0.05 ? undefined : pick(7), catNeed: num(0.3, 6), gemTotal: num(0.6, 361), found: rnd() < 0.1 ? undefined : pick(360), coinTotal: num(0.4, 40), points: num(0.4, 3000),
    carrots: num(0.5, 4), items: Array.from({ length: pick(60) }, () => ({ kind: kinds[pick(kinds.length)], taken: rnd() < 0.5 })), coins: Array.from({ length: pick(40) }, () => ({ taken: rnd() < 0.5 })),
    ride: opt(0.6, { on: rnd() < 0.5 }), carpet: opt(0.6, { have: rnd() < 0.6, on: rnd() < 0.5 }), tail: opt(0.6, { on: rnd() < 0.5, fly: pick(3) - 1 }), jelly: opt(0.6, { have: rnd() < 0.6, on: rnd() < 0.5 }),
    windNow: rnd() < 0.1 ? undefined : (rnd() - 0.5) * 2.4,
    rivers: [{ x: 10, w: 4, natural: 14 }, { x: 28, w: 3, natural: 12 }],
    places: [{ x0: 2, x1: 9, name: "the meadow" }, { x0: 5, x1: 12, under: true, name: "the old mine" }, { x0: 20, x1: 33, name: rnd() < 0.2 ? "" : "Elmfold" }, { x0: 30, x1: 39, under: rnd() < 0.5, name: "the deep" }] });
  if (rnd() < 0.4) Object.assign(BOT, { on: true, phase: ["dig", "items", "gems", "dig"][pick(4)], frames: pick(400000), digAll: num(0.9, 60000), digLeft: 0, items: pick(30), parts: pick(20), partsAll: num(0.7, 30), gems: pick(300), gemsAll: num(0.7, 360) });
  else Object.assign(BOT, { on: false, phase: "" });
  if (BOT.digAll) BOT.digLeft = pick(BOT.digAll + 1);
  if (rnd() < 0.08) return null;
  const g = { x: pick(40000), y: pick(30000) + 1 }; if (rnd() < 0.2) g.swim = true; if (rnd() < 0.15) g.under = true; if (rnd() < 0.3) g.gear = true; if (rnd() < 0.3) g.climbPack = true; if (rnd() < 0.7) g.tool = pick(4);
  return g; };
const words = HN => { const P = new Function("W0", BODY)({ mat, wat, PORES, HN, S, BOT, surf0, win: {} }); const out = []; q = 991;
  for (let i = 0; i < 4000; i++) { const g = state(), o = P.hudWords(g); out.push([o.line, o.hearts, o.gems, o.where, o.place].join(" ‖ ")); }
  return out; };
const WA = words(null), WB = words(J.value); let wbad = 0, wfirst = -1;
for (let i = 0; i < WA.length; i++) if (WA[i] !== WB[i]) { wbad++; if (wfirst < 0) wfirst = i; }
if (wbad) console.log("first differs at", wfirst, "\n JS ", WA[wfirst], "\n HZ ", WB[wfirst]);
const wkinds = new Set(WA.map(s => s.replace(/[0-9]+/g, "#")));
console.log("status words: 4000 states,", wkinds.size, "different lines,", wbad ? wbad + " DIFFER" : "all the same");
console.log(" e.g.", WA[3], "\n e.g.", WA.find(s => s.startsWith("🏃")) || "(no speed run)");
// ---- the status line under the game (0.0.381): statusWordsJS against HudText.hz statusWords, through the page's drawStatus
const BUILTS = [() => null, () => ({ ok: false, threw: "making the world: x is not defined" }), () => ({ ok: false, errors: [{ module: "World", message: "unbound\n   name  foo" }, "a plain error", { message: "no module" }] }),
  () => ({ ok: false, errors: [] }), () => ({ ok: false }), () => ({ ok: true, aot: { at: "2026-12-03T09:41:00Z", lib: "hazel-jit trial/911" }, ms: rnd() * 40 }), () => ({ ok: true, aot: { at: "", lib: "" }, ms: 3.5 }),
  () => ({ ok: true, aot: { at: "2026-12", lib: "x" }, ms: 0.25 }), () => ({ ok: true, compiled: true, reason: "", ms: rnd() * 30000 }), () => ({ ok: true, compiled: false, reason: "too deep", ms: 41234.5 }), () => ({ ok: true, compiled: false, reason: "", ms: 999.95 })];
const statuses = HN => { const win = {}, P = new Function("W0", BODY)({ mat, wat, PORES, HN, S, BOT, surf0, win }); const out = []; q = 4242;
  for (let i = 0; i < 3000; i++) {
    for (const k of Object.keys(S)) delete S[k]; for (const k of Object.keys(win)) delete win[k];
    if (rnd() < 0.85) win.Hazel = {}; if (rnd() < 0.4) win.WorldPlain = {};
    Object.assign(S, { built: BUILTS[pick(BUILTS.length)](), libFailed: rnd() < 0.5, stepMs: Array.from({ length: pick(4) ? pick(121) : 0 }, () => rnd() * 3), rules: rnd() < 0.3 ? "plain" : "hazel",
      lib: rnd() < 0.3 ? "https://cdn.example/hazeljs@0.0.16/hazel-lib.js" : "https://build.hazel.org/hazeljs/hazel-lib.js" });
    if (rnd() < 0.5) { S.flyMs = Array.from({ length: pick(3) ? pick(121) : 0 }, () => rnd() * 2); S.flyBy = rnd() < 0.5 ? "JS" : "Hazel"; }
    out.push(P.status()); }
  return out; };
const SA = statuses(null), SB = statuses(J.value); let sbad = 0, sfirst = -1;
for (let i = 0; i < SA.length; i++) if (SA[i] !== SB[i]) { sbad++; if (sfirst < 0) sfirst = i; }
if (sbad) console.log("first differs at", sfirst, "\n JS ", SA[sfirst], "\n HZ ", SB[sfirst]);
const skinds = new Set(SA.map(s => s.replace(/[0-9.]+/g, "#")));
console.log("status line: 3000 states,", skinds.size, "kinds of line,", sbad ? sbad + " DIFFER" : "all the same");
process.exitCode = bad || wbad || sbad ? 1 : 0;
