// node/dreams-check.mjs (2026-12-05, ^ticket(976); Matthew: "okay -- let's do them", of the update's game half): the dreams' and the
// cat level's things a step takes. The page's own steps (world/app.js, run here as they are: checkersStep, celebrate) with their
// JavaScript, against the same functions with world/step/Dreams.hz taking them and calling the page's effects (FX), on the same die
// (Math.random, seeded) and clock: the world's tallies, each thing's state, the words, trophies, sounds and sparks the same, in order,
// for the gnome passing through many checker clouds and sparks at many places, with the sparks near their cap. No browser: Node and
// Hazel's library.
//   node --stack-size=984 node/dreams-check.mjs <hazel-lib.js>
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
const BODY = `const S = { parts: [], confetti: [], beams: [], smoke: [], leaves: [], frame: 0, g: { x: 0, y: 0 }, points: 0, level: "4" }; const LOG = []; const LINE = false; let HW = null;
  const words = { push: o => LOG.push(["word", o.t]) }, top = new Int32Array(900).map((_, c) => 100 + Math.round(4 * Math.sin(c / 9)));
  const SND = { gem: () => LOG.push(["snd gem"]) }, popWord = (t, x, y) => LOG.push(["pop", t, x, y]), trophy = k => LOG.push(["trophy", k]);
  const rand = () => 0, dirtyRootsAt = () => {}, dropStones = () => {}, gemFound = () => {}, keep = () => {}, catHeadFound = () => {}, useRide = () => {}, powerNote = () => {}, GEMAIM = {}, BOTH_DIGGERS = {}, travel = to => LOG.push(["travel", to]), rainbowBurst = () => {}, jellyGlow = () => 0, workSet = () => {};
  const halloweenHere = () => HW, CHECK_BACK = 3600; ${grab(/  const SLEEP_LIE = [^\n]*\n/)} let RINGS = null, BEDS = []; const BOT = { on: false }, bedsHere = () => BEDS; ${grab(/  const bedNear = [^\n]*\n/)} const LEVELS = { "1": { sleep: true, dreams: { out: "4", house: "5" } }, "4": { dream: "d" }, "5": { dream: "d" }, "6": { sleep: true, dreams: { out: "9" } } }, levelOf = k => LEVELS[k], ringsHere = () => RINGS.list, hornStab = (k, i) => LOG.push(["horn", k, i]), setTimeout = (f, ms) => { LOG.push(["later", ms]); f(); };
  ${grab(/  const RAINBOW = [^\n]*\n/)}${grab(/  const JELLY_SILVER = [^\n]*\n/)}
  const takesHz = () => !!TKH;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("checkersStep")}${fn("celebrate")}${fn("ringsStep")}${fn("sleepStep")}${fn("sleepTry")}${fn("wokeUp")}${grab(/  const dreamWay = [^\n]*\n/)}${grab(/  const dreamWayJS = [^\n]*\n/)}${grab(/  function forgetDreams\(\) [^\n]*\n/)}${grab(/  function forgetDreamsJS\(\) [^\n]*\n/)}
  return { S, LOG, checkersStep, celebrate, ringsStep, sleepStep, sleepTry, wokeUp, dreamWay, forgetDreams, setBeds: b => { BEDS = b; }, setHW: h => { HW = h; }, setRINGS: r => { RINGS = r; } };`;
const page = TKH => new Function("TKH", BODY)(TKH);
const pre = fs.readFileSync(new URL("step/dreams-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Dreams.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Dreams", text: mod }], tail: "(sparks = Dreams.sparks, checkers = Dreams.checkers, ringsTaken = Dreams.ringsTaken, sleepStep = Dreams.sleepStep, sleepTry = Dreams.sleepTry, wokeUp = Dreams.wokeUp, dreamWay = Dreams.dreamWay, forgetDreams = Dreams.forgetDreams)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
let ms = 1; const mrand = () => { ms = (Math.imul(ms, 22695477) + 1) >>> 0; return ms / 4294967296; };
const mr = Math.random, pn = performance.now; let bad = 0, n = 0;
const run = (W, f, seed, now) => { ms = seed; Math.random = mrand; performance.now = () => now; try { f(W); } finally { Math.random = mr; performance.now = pn; } };
const differ = (what, A, B, extra = "") => { const a = JSON.stringify([A.S, A.LOG, extra && extra(A)]), b = JSON.stringify([B.S, B.LOG, extra && extra(B)]);
  if (a === b) return false; bad++; let i = 0; while (a[i] === b[i]) i++; console.log(what, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 200), i + 150) + "\n HZ " + b.slice(Math.max(0, i - 200), i + 150)); return true; };
// ---- 1. sparks (celebrate): golden and rainbow, many counts and places, the sparks below and above their cap
for (let k = 0; k < 120 && bad < 3; k++) {
  const A = page(null), B = page({ fn: J.value });
  for (const W of [A, B]) { W.S.parts = Array.from({ length: k % 3 === 2 ? 170 : k % 5 }, (_, i) => ({ i })); run(W, P => P.celebrate(10 + k * 0.37, 50 - k * 0.1, 6 + (k % 11), k % 2 === 0), 77 + k, 9000 + k * 13.3); }
  n++; differ("sparks " + k, A, B);
}
// ---- 2. the checker clouds: the gnome walking through a row of them, high and low, over many frames; gone ones coming back
for (let w = 0; w < 4 && bad < 3; w++) {
  const A = page(null), B = page({ fn: J.value });
  const mk = () => ({ checkers: Array.from({ length: 12 }, (_, i) => ({ x: 20 + i * 9.5 + 0.5, up: i % 2 ? 4 + (i % 3) : 13 + (i % 5), w: [3, 4.5, 6][(i + w) % 3], ck: 0.34, pts: [50, 100, 200][i % 3], gone: false, back: 0, k: i })), pops: [], lanterns: [] });
  const HA = mk(), HB = mk(); A.setHW(HA); B.setHW(HB);
  for (let f = 0; f < 900; f++) {
    const gx = 15 + f * 0.13, row = (c => 100 + Math.round(4 * Math.sin(c / 9)))(Math.floor(gx)), gy = row - (f % 200 < 100 ? 4 + (f % 7) : 13 + (f % 9)) + 0.6;
    for (const W of [A, B]) { W.S.frame = f * (w + 1) * 5; W.S.g = { x: Math.round(gx * 1000), y: Math.round(gy * 1000) }; run(W, P => P.checkersStep(), 1000 * w + f + 1, 4000 + f * 16.7); }
    n++; if (differ("world " + w + " frame " + f, A, B, P => P === A ? HA : HB)) break;
  }
}
// ---- 3. the dreams' rings and constellations: the gnome running and jumping along arcs of rings (some hidden) and through
// constellations, fast jumps among them, over many frames; constellations finished
for (let w = 0; w < 4 && bad < 3; w++) {
  const A = page(null), B = page({ fn: J.value });
  const mk = () => { const list = [], groups = []; let k = 0;
    for (let g = 0; g < 6; g++) { const c = 10 + g * 20, n = 7, from = list.length;
      for (let i = 0; i < n; i++) { const t = i / (n - 1); list.push({ c, i, n, base: 100, x: c + 0.5 + t * 7, y: 100 - 0.55 - (2 + w) * 4 * t * (1 - t), k: k++, taken: false, at: 0, hidden: (i + g + w) % 9 === 4 }); }
      groups.push({ c, end: c + n * 1.15, n, base: 100, from, to: list.length }); }
    const stars = Array.from({ length: 3 }, (_, K) => ({ C: { icon: "🐻", name: "the bear " + K }, k: K, done: false, at: 0, n: 5, title: "🐻 The bear " + K,
      stars: Array.from({ length: 5 }, (_, j) => ({ x: 18 + K * 20 + j * 0.9, y: K === 0 ? 99.6 - (j % 2) * 0.3 : 95 - (j % 2) * 0.7, j, taken: false, at: 0 })) }));
    return { level: "4", list, groups, stars, allStars: stars.flatMap(K => K.stars), boost: 0, py: NaN }; };
  const RA = mk(), RB = mk(); A.setRINGS(RA); B.setRINGS(RB);
  for (const W of [A, B]) { W.S.ringsGot = 0; W.S.jumpBoost = 0; }
  for (let f = 0; f < 1300; f++) {
    const gx = 8 + f * 0.1, jump = (f % 37) / 36, gy = w === 3 ? 99.6 + 0.55 : 100 - 5 * 4 * jump * (1 - jump) + 0.55 + (f % 97 === 0 ? -30 : 0);   // (world 3 walks flat along the first constellation: every star, so it is whole)
    for (const W of [A, B]) { W.S.frame = f; W.S.g = { x: Math.round(gx * 1000), y: Math.round(gy * 1000) }; run(W, P => P.ringsStep(), 500 * w + f + 1, 8000 + f * 16.7); }
    n++; if (differ("rings world " + w + " frame " + f, A, B, P => P === A ? RA : RB)) break;
  }
  console.log("rings world", w + ":", RA.list.filter(Q => Q.taken).length, "rings and", RA.allStars.filter(Q => Q.taken).length, "stars taken,", RA.stars.filter(K => K.done).length, "constellations whole");
}
// ---- 4. sleeping: lying down in a tent and in a house, the night falling, the Zs, the dream each leads to; a bed with no dream,
// waking instead; waking from a dream, the night lifting, the morning
for (const [from, kind, phase] of [["1", "tent", "lie"], ["1", "house", "lie"], ["6", "house", "lie"], ["1", "tent", "wake"]]) {
  if (bad >= 3) break; const A = page(null), B = page({ fn: J.value });
  for (const W of [A, B]) { W.S.jumpBoost = 3; W.S.night = phase === "wake" ? 0.72 : 0; W.S.zzz = []; W.S.sleep = { phase, t: 0, from, x: 40.5, y: 101, kind, face: kind === "tent" ? -1 : 1 }; }
  for (let f = 0; f < 320; f++) { let any = false;
    for (const W of [A, B]) if (W.S.sleep && W.S.sleep.phase !== "dream") { any = true; run(W, P => P.sleepStep(), f + 1, 3000 + f * 16.7); }
    n++; if (differ("sleep " + from + " " + kind + " " + phase + " frame " + f, A, B)) break; if (!any) break; }
  console.log("sleep", from, kind, phase + ":", A.S.sleep ? A.S.sleep.phase : "over", "at night", A.S.night, JSON.stringify(A.LOG.filter(e => e[0] === "travel"))); }
// ---- 5. lying down: the gnome walking past a tent and a house's bed, down pressed and held and let go, on the ground and not,
// climbing, swimming, moving fast, on the carpet, fainted; then woken from a dream, or not (the wrong level, not from a dream)
{ const A = page(null), B = page({ fn: J.value }), mkBeds = () => [{ kind: "tent", x0: 29.6, x1: 31.4, y: 101, tx: 30.5 }, { kind: "house", x0: 44.2, x1: 45.4, y: 98 }];
  A.setBeds(mkBeds()); B.setBeds(mkBeds()); let lay = 0;
  for (let f = 0; f < 900 && bad < 3; f++) {
    const gx = 20 + (f % 300) * 0.1, gy = gx > 40 ? 98 + (f % 5 === 0 ? 0.4 : 0) : 101, down = f % 7 < 3, ground = f % 11 !== 3, climb = f % 13 === 5, vx = f % 17 === 2 ? 60 : 10, carpet = f % 50 === 7, faint = f % 61 === 9 ? 100 : 0;
    const out = [];
    for (const W of [A, B]) { W.S.level = "1"; W.S.sleep = null; W.S.faintAt = faint; W.S.carpet = { on: carpet }; W.S.keys = { down }; W.S.g = { x: Math.round(gx * 1000), y: Math.round(gy * 1000), vx, face: f % 2 ? 1 : -1, ground, climb, swim: false, under: false };
      run(W, P => out.push(P.sleepTry()), f + 1, 6000 + f * 16.7); }
    n++; if (out[0] !== out[1]) { bad++; console.log("lying down, frame", f, "JS", out[0], "HZ", out[1]); break; } if (out[0]) lay++;
    if (differ("lying down frame " + f, A, B)) break; }
  console.log("lying down:", lay, "times of 900 frames");
  for (const [from, to, level, phase] of [["4", "1", "1", "dream"], ["5", "1", "1", "dream"], ["4", "1", "6", "dream"], ["6", "1", "1", "dream"], ["4", "1", "1", "lie"]]) {
    for (const W of [A, B]) { W.S.level = level; W.S.quietTravel = true; W.S.night = 0; W.S.cam = { set: true }; W.S.g = { x: 1, y: 2, vx: 3, face: 1 }; W.S.sleep = { phase, t: 9, from: "1", x: 30.5, y: 101, kind: "tent", face: -1 };
      run(W, P => P.wokeUp(from, to), 1, 7000); }
    n++; if (differ("waking " + [from, to, level, phase].join(" "), A, B)) break; }
  // (the way out of a dream: home, quietly, while dreaming; else where it was going)
  for (const [from, to, sleep] of [["4", "9", { phase: "dream", from: "1" }], ["4", "9", { phase: "lie", from: "1" }], ["1", "4", { phase: "dream", from: "1" }], ["5", "2", { phase: "dream", from: "7" }], ["4", "2", null], ["5", "6", { phase: "dream", from: "6" }]]) {
    const out = []; for (const W of [A, B]) { W.S.quietTravel = "x"; W.S.sleep = sleep && { ...sleep }; out.push(W.dreamWay(from, to), W.S.quietTravel); }
    n++; if (out[0] !== out[2] || out[1] !== out[3]) { bad++; console.log("the way out of", from, "to", to, JSON.stringify(sleep), "JS", out.slice(0, 2), "HZ", out.slice(2)); } }
  // (a trip forgets the dreams' kept worlds, and only theirs)
  for (const away of [{ "1": { a: 1 }, "4": { b: 2 }, "5": {}, "6": { c: 3 } }, {}, undefined, { "4": {} }, { "2": {}, "9": {} }]) {
    for (const W of [A, B]) { W.S.away = away && JSON.parse(JSON.stringify(away)); W.forgetDreams(); }
    n++; if (JSON.stringify(A.S.away) !== JSON.stringify(B.S.away)) { bad++; console.log("forgetting the dreams", JSON.stringify(away), "JS", JSON.stringify(A.S.away), "HZ", JSON.stringify(B.S.away)); } } }
console.log(n, "steps (sparks, checker clouds, rings and stars, sleeping, lying down, waking):", bad ? "DIFFER" : "all the same");
console.log(bad ? "DREAMS-CHECK: DIFFER" : "DREAMS-CHECK: all the same");
process.exit(bad ? 1 : 0);
