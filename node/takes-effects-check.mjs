// node/takes-effects-check.mjs (2026-12-02; Matthew: "why not finish one of the other categories to 100%? ... world update?"): what
// follows a take. The page's own coinsStep and rainbowsStep (world/app.js, run here as they are) with their JavaScript, against the
// same with world/step/Takes.hz's coinsTaken and rainbowsBurst calling the page's effects (FX): coins and clouds taken and burst
// along a gnome's made-up path, a sound on and off, the sparks near their cap: the coins, the clouds, the counts, every spark and
// every effect in order the same (Math.random the same sequence for both).
//   node --stack-size=984 node/takes-effects-check.mjs <hazel-lib.js>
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
const BODY = `const VW = 30, VH = 17; const S = { g: null, coins: [], rainbows: [], parts: [], points: 0, frame: 0, cam: { x: 0, y: 0, set: true }, rainbowPts: 100, rainbowBack: 300, jelly: { on: false } };
  const LOG = []; const workSet = (i, kind) => { S.works && S.works.set(i, kind); }; let SND = null; const words = { push: o => LOG.push(["word", o.t, o.x, o.y]) }; 
  // (the page's own rainbowBurst, its die the check's seeded Math.random; the confetti and beams compared after)
  S.confetti = []; S.beams = [];
  const popWord = (t, x, y) => LOG.push(["word", t, x, y]);
  ${grab(/  const RAINBOW = [^\n]*\n/)}${fn("rainbowBurst")}
  const TKH = { fn: FGH }; const takesHz = () => !!TKH.fn;
  ${grab(/  const hyp = [^\n]*\n/)}${fn("coinsStepJS")}${fn("rainbowsStepJS")}
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("coinsStep")}${fn("rainbowsStep")}
  return { S, LOG, coinsStep, rainbowsStep, snd: on => { SND = on ? { gem: () => LOG.push(["snd gem"]), coin: () => LOG.push(["snd coin"]) } : null; } };`;
const page = FGH => new Function("FGH", BODY)(FGH);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Takes.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Takes", text: mod }], tail: "(coinsTaken = Takes.coinsTaken, rainbowsBurst = Takes.rainbowsBurst)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
let seed = 1; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
let mseed = 1; const mrand = () => { mseed = (Math.imul(mseed, 22695477) + 1) >>> 0; return mseed / 4294967296; };
const mr = Math.random; let bad = 0, steps = 0, took = 0, burst = 0;
for (let w = 0; w < 10 && !bad; w++) {
  const mk = () => { seed = 500 + w; const W = page(null); return W; };
  const A = mk(), B = page(J.value);
  for (const W of [A, B]) { seed = 500 + w;
    W.S.coins = Array.from({ length: 60 }, () => ({ x: rnd() * 60, y: 10 + rnd() * 20, taken: rnd() < 0.1, at: 0 }));
    W.S.rainbows = Array.from({ length: 14 }, () => ({ x: rnd() * 60, y: 10 + rnd() * 20, w: 3 + Math.floor(rnd() * 6), gone: rnd() < 0.3, back: Math.floor(rnd() * 600) }));
    W.S.parts = Array.from({ length: w % 2 ? 396 : 0 }, () => ({ x: 0 })); }
  seed = 90 + w; let gx = rnd() * 60, gy = 10 + rnd() * 20;
  for (let k = 0; k < 600; k++) {
    gx += (rnd() - 0.45) * 0.5; gy += (rnd() - 0.5) * 0.4; const sound = rnd() < 0.7, jelly = rnd() < 0.3, faint = rnd() < 0.03;
    const t0 = A.S.coins.filter(c => c.taken).length, g0 = A.S.rainbows.filter(r => r.gone).length;
    const pn = performance.now, now = 5000 + k * 16.7; performance.now = () => now;
    for (const W of [A, B]) { W.S.g = { x: gx * 1000, y: gy * 1000 }; W.S.frame = k * 3; W.S.faintAt = faint ? 1 : 0; W.S.jelly.on = jelly; W.snd(sound);
      mseed = 31 * w + k + 1; Math.random = mrand; W.coinsStep(); W.rainbowsStep(); Math.random = mr; }
    performance.now = pn; steps++;
    took += A.S.coins.filter(c => c.taken).length - t0; burst += Math.max(0, A.S.rainbows.filter(r => r.gone).length - g0);
    const a = JSON.stringify([A.S.coins, A.S.rainbows, A.S.coinsGot | 0, A.S.points, A.S.parts.slice(-60), A.S.confetti.slice(-100), A.S.beams, A.S.jelly, A.LOG]), b = JSON.stringify([B.S.coins, B.S.rainbows, B.S.coinsGot | 0, B.S.points, B.S.parts.slice(-60), B.S.confetti.slice(-100), B.S.beams, B.S.jelly, B.LOG]);
    if (a !== b) { bad++; let i = 0; while (a[i] === b[i]) i++; console.log("world", w, "step", k, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 200), i + 150) + "\n HZ " + b.slice(Math.max(0, i - 200), i + 150)); break; }
  }
}
console.log(steps, "steps;", took, "coins taken,", burst, "clouds burst :", bad ? "DIFFER" : "all the same");
process.exit(bad ? 1 : 0);
