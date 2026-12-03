// node/odds-check.mjs (2026-12-02; Matthew: "let's do the world update"): the update's small ones. The page's own waterStepJS, waterYJS,
// carpetRippleJS, beaversPlacedJS, birdRiversJS, frogLeanJS, jellyGlowJS, jellyRingsJS, digStepsJS, boulderAtJS, landYJS and digOKJS
// (world/app.js, run here as they are) against world/step/Odds.hz: each asked both ways on many states (the water's rows and sweep, its
// surface in every wind, the carpet at every speed with its wisps, beavers swimming and on land, birds with rivers and without, frogs
// jumping and not, the jellyfish's glow and rings, every stuff and tool and depth, boulders falling and still, the land on slopes):
// every answer, every call and the state after the same both ways.
//   node --stack-size=984 node/odds-check.mjs <hazel-lib.js>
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
let clock = 0, rnd = 0.3; Object.defineProperty(globalThis, "performance", { value: { now: () => clock }, configurable: true, writable: true });
const BODY = `const log = W0.log, S = W0.S, WW = 30, WH = 20, LINE_ = W0, CARPET = { fast: 233 }, WAKE_FOR = 90; let LINE = false; const setLine = v => { LINE = v; };
  const top = W0.top, surf0 = W0.surf0, shape = W0.shape, DIGT = W0.DIGT, at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && r >= 0 && c < WW && r < WH;
  const riverAt = x => (log.push(["riverAt", x]), S.rivers.find(R => x >= R.x - 0.5 && x < R.x + R.w + 0.5) || null);
  const WATER = W0.WATER, waterActOK = () => (log.push(["waterActOK"]), W0.actOK), waterPassesAct = (...a) => log.push(["act", ...a]), H = () => W0.h, waterPassesHazel = (h, ...a) => log.push(["hz", ...a]), waterPasses = (...a) => log.push(["js", ...a]);
  const riversH = () => W0.rivers ? { r: 1 } : null, waterTailHazel = h => log.push(["tailHz"]), waterTail = () => log.push(["tail"]);
  let sweep = 1, wetFrom = 0; const NO_RIVER = { x: 0, w: 0, level: 0 }; let birdRiversOf = null, birdRiversN = -1, birdRiversL = null;
  ${grab(/  const ODH = \{ mode: modeOf\("odds"\)[^\n]*\n/).replace('modeOf("odds")', 'OD ? "act" : "js"')}  ODH.fn = OD; ${grab(/  const oddsHz = [^\n]*\n/)}${grab(/  let ODDS = null;\n/)}
  ${grab(/  const oddsOf = [^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}
  ${grab(/  function waterStep\(\) [^\n]*\n/)}${fn("waterStepJS")}${grab(/  const waterY = [^\n]*\n/)}${grab(/  const waterYJS = [^\n]*\n/)}
  ${grab(/  function carpetRipple\(s\) [^\n]*\n/)}${fn("carpetRippleJS")}${grab(/  function beaversPlaced\(c0, c1, s\) [^\n]*\n/)}${fn("beaversPlacedJS")}
  ${grab(/  const birdRivers = [^\n]*\n/)}${grab(/  const birdRiversJS = [^\n]*\n/)}${grab(/  const frogLean = [^\n]*\n/)}${grab(/  const frogLeanJS = [^\n]*\n/)}
  ${grab(/  const jellyGlow = [^\n]*\n/)}${grab(/  const jellyGlowJS = [^\n]*\n/)}${grab(/  function jellyRings\(now\) [^\n]*\n/)}${grab(/  function jellyRingsJS\(now\) [^\n]*\n/)}
  ${grab(/  const digSteps = [^\n]*\n/)}${grab(/  const digStepsJS = [^\n]*\n/)}${grab(/  const boulderAt = [^\n]*\n/)}${grab(/  const boulderAtJS = [^\n]*\n/)}
  ${grab(/  const landY = [^\n]*\n/)}${grab(/  const landYJS = [^\n]*\n/)}${grab(/  const digOK = [^\n]*\n/)}${grab(/  const digOKJS = [^\n]*\n/)}
  return { waterStep, waterY, carpetRipple, beaversPlaced, birdRivers, frogLean, jellyGlow, jellyRings, digSteps, boulderAt, landY, digOK, setLine, st: () => [sweep, wetFrom, birdRiversN] };`;
const page = (OD, W0) => new Function("OD", "W0", BODY)(OD, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Odds.hz", ROOT), "utf8");
const t0 = Date.now(), TAIL = "(water = Odds.water, waterY = Odds.waterY, ripple = Odds.ripple, placed = Odds.placed, birdRivers = Odds.birdRivers, frogLean = Odds.frogLean, jellyGlow = Odds.jellyGlow, jellyRings = Odds.jellyRings, digSteps = Odds.digSteps, boulderAt = Odds.boulderAt, landY = Odds.landY, digOK = Odds.digOK)";
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Odds", text: mod }], tail: TAIL });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const run = OD => {
  const log = [], out = []; let seed = 3; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647; clock = 0;
  const WW = 30, WH = 20, top = new Int16Array(WW), surf0 = new Int32Array(WW), shape = new Uint8Array(WW * WH), DIGT = new Uint8Array(120).map((_, i) => (i * 7) % 13);
  for (let c = 0; c < WW; c++) { surf0[c] = 6 + (c % 5); top[c] = c === 7 ? WH : surf0[c] - (c % 3 === 0 ? 1 : 0); if (c % 4 === 1) shape[surf0[c] * WW + c] = 1 + (c % 2); }
  const S = { frame: 0, windNow: 0.2, level: "1", rivers: [{ x: 10, w: 4, level: 5 }], carpet: { vx: 0, vy: 0 }, beavers: [{ px: 3.2 }, { px: 11.5, py: 4 }, { px: 25.9 }], birds: [{ R: { x: 1 } }, { k: 2 }],
    jelly: { glowAt: 0, rings: [] }, boulders: [{ c: 4, r: 3 }, { c: 6, r: 8, falling: true, oy: 0.4 }, { c: 6, r: 2, falling: true, oy: 0 }] };
  const W = { log, S, top, surf0, shape, DIGT, WATER: { act: false, hazel: false }, actOK: true, h: null, rivers: false, rand };
  globalThis.Math.random = rand;   // (the wisps' chance, the same for both: Hazel reads the host's Math)
  const P = page(OD, W);
  const J = x => JSON.stringify(x, (k, v) => k === "B" ? (v && v.px) : v);
  for (let i = 0; i < 360; i++) {
    clock = i * 17.3; S.frame = i; S.windNow = [0.2, -0.5, 0, 1.4, undefined, -2][i % 6];
    if (i % 50 === 0) { W.WATER.act = !W.WATER.act; W.actOK = i % 100 === 0; } if (i % 70 === 0) W.WATER.hazel = !W.WATER.hazel; if (i % 90 === 0) W.h = W.h ? null : { water_down: true }; if (i % 45 === 0) W.rivers = !W.rivers;
    P.waterStep();
    out.push(J([P.waterY(S.rivers[0], i * 0.37, clock), P.st()]));
    S.carpet.vx = i % 13 * 30 - 60; S.carpet.vy = i % 7 ? undefined : 40; P.setLine(i % 50 > 45); P.carpetRipple(32); out.push(J(S.carpet));
    out.push(J(P.beaversPlaced(-2 + (i % 25), 10 + (i % 25), 32)), J(S.beavers));
    if (i === 100) S.birds = [...S.birds, { R: null }]; if (i === 200) S.birds.push({ R: { x: 2 } }); out.push(J(P.birdRivers()));
    const f = i % 3 ? { mode: "jump", jump: { x0: 1, x1: 1 + (i % 5), y0: 2, y1: 2 - (i % 4) * 0.5, t: (i % 9) / 6, h: 0.8 } } : { mode: "sit" }; out.push(String(P.frogLean(f)));
    if (S.jelly) { if (i % 40 === 0) S.jelly.glowAt = clock - (i % 80) * 200; if (i % 30 === 5 && S.jelly.rings) S.jelly.rings.push({ at: clock - 300 }, { at: clock + 50 }); P.jellyRings(clock + 100); } out.push(String(P.jellyGlow()), J(S.jelly && S.jelly.rings));
    if (i === 250) S.jelly = null; if (i === 260) S.jelly = { rings: [{ at: 5 }] };
    out.push(String(P.digSteps(i % 12, i % WH, (i % 5) - 0.5)), String(P.boulderAt(4 + (i % 3), (i % 10))), String(P.landY(i % WW)));
    if (i === 300) S.level = "2"; out.push(String(P.digOK()));
  }
  return { log: J(log), out: out.join("\n"), n: log.length };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("360 steps, each of the twelve asked:", A.out.split("\n").length, "answers,", A.n, "calls:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
