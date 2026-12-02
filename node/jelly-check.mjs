// node/jelly-check.mjs (2026-12-02; the world's update toward 100%, Hazel making its own objects): the jellyfish's bursts. The
// page's own jellyPoof and jellyPulsed (world/app.js, run here as they are) with their JavaScript, against the same functions with
// world/step/Takes.hz's jellyPoof and jellyPulse making the sparks and the pulse's ring and calling the page's effects (FX), on the
// same die (Math.random, seeded) and clock: the sparks, the rings and the sounds the same, in order, for poofs and pulses at many
// places and tilts, glowing or not, with the sparks near their cap of 400. No browser: Node and Hazel's library.
//   node --stack-size=984 node/jelly-check.mjs <hazel-lib.js>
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
const BODY = `const S = { parts: [], jelly: { lean: 0, rings: [] }, confetti: [], beams: [], smoke: [], leaves: [] }; const LOG = []; const workSet = (i, kind) => { S.works && S.works.set(i, kind); }; let GLOW = false; const words = { push: o => LOG.push(["word", o.t]) };
  const SND = { flash: () => LOG.push(["snd flash"]), bloop: () => LOG.push(["snd bloop"]) }; const jellyGlow = () => GLOW ? 1 : 0;
  const rand = () => 0, popWord = () => {}, dirtyRootsAt = () => {}, dropStones = () => {}, gemFound = () => {}, keep = () => {}, catHeadFound = () => {}, useRide = () => {}, powerNote = () => {}, GEMAIM = {}, BOTH_DIGGERS = {}, travel = () => {}, rainbowBurst = () => {};
  ${grab(/  const RAINBOW = [^\n]*\n/)}${grab(/  const JELLY_SILVER = [^\n]*\n/)}
  const takesHz = () => !!TKH;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("jellyPulsed")}${fn("jellyPoof")}
  return { S, LOG, jellyPulsed, jellyPoof, glow: v => { GLOW = v; } };`;
const page = TKH => new Function("TKH", BODY)(TKH);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Takes.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Takes", text: mod }], tail: "(jellyPoof = Takes.jellyPoof, jellyPulse = Takes.jellyPulse)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
let ms = 1; const mrand = () => { ms = (Math.imul(ms, 22695477) + 1) >>> 0; return ms / 4294967296; };
const mr = Math.random, pn = performance.now; let bad = 0, n = 0;
for (let w = 0; w < 6 && !bad; w++) {
  const A = page(null), B = page({ fn: J.value });
  for (const W of [A, B]) W.S.parts = Array.from({ length: w % 3 === 2 ? 390 : 0 }, () => ({ x: 0 }));
  for (let k = 0; k < 200; k++) {
    const g = { x: 1000 * (10 + k * 0.37 + w), y: 1000 * (20 + Math.sin(k / 7) * 3) }, lean = Math.round(Math.sin(k / 5 + w) * 900), glow = (k + w) % 3 === 0, poof = k % 4 === 0;
    for (const W of [A, B]) { W.S.jelly.lean = lean; W.glow(glow); ms = 1000 * w + k + 1; Math.random = mrand; performance.now = () => 5000 + k * 16.7;
      if (poof) W.jellyPoof(g); else W.jellyPulsed(g); Math.random = mr; performance.now = pn; if (W.S.parts.length > 420) W.S.parts.length = 380; }
    n++;
    const a = JSON.stringify([A.S.parts.slice(-40), A.S.jelly.rings.slice(-5), A.LOG]), b = JSON.stringify([B.S.parts.slice(-40), B.S.jelly.rings.slice(-5), B.LOG]);
    if (a !== b) { bad++; let i = 0; while (a[i] === b[i]) i++; console.log("world", w, "burst", k, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 200), i + 150) + "\n HZ " + b.slice(Math.max(0, i - 200), i + 150)); break; }
  }
}
console.log(n, "bursts (poofs and pulses):", bad ? "DIFFER" : "all the same");
process.exit(bad ? 1 : 0);
