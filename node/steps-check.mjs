// node/steps-check.mjs (2026-12-02; the world's update toward 100%): the vortex touched, a heart lost, the camera's step. The page's
// own vortexStep, hurt and camStep (world/app.js, run here as they are) with their JavaScript, against the same with
// world/step/Takes.hz's vortexGo and hurtNow and world/step/Drift.hz's camGo calling the page's effects (FX): the gnome walking by
// the vortex, riding or not; hit again and again as the clock goes, till it faints; the camera following it: the vortex, the
// hearts, the camera, every field and every effect in order the same.
//   node --stack-size=984 node/steps-check.mjs <hazel-lib.js>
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
const BODY = `const VW = 30, VH = 17; const S = { g: null, vortex: null, ride: { on: false }, hearts: 5, hurtAt: -1e9, faintAt: 0, banner: null, cam: { x: 0, y: 0, set: false }, camFix: null, parts: [] };
  const BOT = { on: false }; const LOG = []; const workSet = (i, kind) => { S.works && S.works.set(i, kind); }; const words = { push: o => LOG.push(["word", o.t, o.x, o.y]) };  let SND = { caught: () => LOG.push(["snd caught"]), gem: () => LOG.push(["snd gem"]) };
  const popWord = (t, x, y) => words.push({ t, x, y, at: performance.now() }),   /* (as the page's: the clock read) */ travel = to => LOG.push(["travel", to]);
  const TKH = { fn: TK }, DFH = { fn: DF }; const takesHz = () => !!TKH.fn, driftHz = () => !!DFH.fn;
  ${grab(/  const hyp = [^\n]*\n/)}${fn("vortexStepJS")}${fn("camStepJS")}
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("vortexStep")}${fn("hurt")}${fn("camStep")}
  return { S, LOG, vortexStep, hurt, camStep };`;
const page = (TK, DF) => new Function("TK", "DF", BODY)(TK, DF);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8");
const build = (name, tail) => { const J = Hazel.jitProgram({ preamble: pre, modules: [{ name, text: fs.readFileSync(new URL("step/" + name + ".hz", ROOT), "utf8") }], tail });
  if (!J || !J.ok || !J.compiled) { console.log(name, "not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 2000)); process.exit(1); } return J.value; };
const TK = build("Takes", "(vortexGo = Takes.vortexGo, hurtNow = Takes.hurtNow)"), DF = build("Drift", "(camGo = Drift.camGo)");
let seed = 1; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
let bad = 0, steps = 0; const seen = { told: 0, through: 0, hurt: 0, faint: 0 };
for (let w = 0; w < 8 && !bad; w++) {
  const A = page(null, null), B = page(TK, DF);
  seed = 40 + w; const vx = 10 + rnd() * 30, vy = 10 + rnd() * 10;
  for (const W of [A, B]) W.S.vortex = { x: vx, y: vy, to: "2", armed: false, told: false };
  let gx = vx - 6, gy = vy + 0.5, clock = 1000;
  for (let k = 0; k < 1500; k++) {
    seed = 1000 * w + k + 7; gx += (rnd() - 0.5) * 0.9; gy += (rnd() - 0.5) * 0.4; if (k % 120 === 0) { gx = vx + (rnd() - 0.5) * 8; gy = vy + 0.5 + (rnd() - 0.5) * 4; }
    clock += 16.7 + (rnd() < 0.05 ? 900 : 0); const riding = rnd() < 0.3, hit = rnd() < 0.08, face = rnd() < 0.5 ? 1 : -1, fix = rnd() < 0.02, why = rnd() < 0.5 ? "💥 a boulder" : "😵 out of breath";
    const pn = performance.now; let tick = 0; performance.now = () => clock + (tick++) * 0.25;
    for (const W of [A, B]) { tick = 0; W.S.g = { x: gx * 1000, y: gy * 1000, face }; W.S.ride.on = riding; W.S.camFix = fix ? {} : null;
      if (W.S.faintAt && k % 200 === 0) { W.S.faintAt = 0; W.S.hearts = 5; }
      W.vortexStep(); if (hit) W.hurt(why); W.camStep(); }
    performance.now = pn; steps++;
    const st = W => JSON.stringify([W.S.vortex, W.S.hearts, W.S.hurtAt, W.S.faintAt, W.S.banner, W.S.cam, !!W.S.camStepped, W.LOG]);
    const a = st(A), b = st(B);
    if (a !== b) { bad++; let i = 0; while (a[i] === b[i]) i++; console.log("world", w, "step", k, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 200), i + 150) + "\n HZ " + b.slice(Math.max(0, i - 200), i + 150)); break; }
  }
  for (const e of A.LOG) { if (e[0] === "travel") seen.through++; if (e[0] === "snd caught") seen.hurt++; }
  if (A.S.faintAt) seen.faint++;
}
console.log(steps, "steps;", JSON.stringify(seen), ":", bad ? "DIFFER" : "all the same");
process.exit(bad ? 1 : 0);
