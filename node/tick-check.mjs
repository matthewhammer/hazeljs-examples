// node/tick-check.mjs (2026-12-02; Matthew: "then work update"): the step. The page's own tick and tickJS (world/app.js, run here as
// they are) against world/step/Tick.hz: every step function of the page a recorder of its name and arguments, the clock pinned, the
// page's rand seeded alike both ways. Steps fainted (riding, flying, as the jellyfish, with the tail; before and after the waking),
// awake with the speed run on, paused or off, at step counts that do and do not fall on the sixth, ninth, fifteenth and thirtieth, the
// camera set or not: every call in the same order with the same arguments, and the state written (the step count, the ride, Clover,
// the carpet, the jellyfish, the tail, the faint, the hearts, the camera, the chimney smoke) the same.
//   node --stack-size=984 node/tick-check.mjs <hazel-lib.js>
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
const STEPS = ["ensureRoots", "tmark", "gnomeStep", "rainbowsStep", "coinsStep", "vortexStep", "bouldersStep", "waterStep", "beaversStep", "windStep", "houseSmoke", "squirrelsStep", "pebblesStep",
  "villagersStep", "wildStep", "bunniesStep", "musicStep", "botStep", "heartsBackJS"];
const BODY = `const log = W0.log; const S = W0.S, BOT = W0.BOT, TP = { on: false }, PERF = { botAcc: 0 }, top = new Int32Array(900).fill(33); let VW = 24, VH = 14;
  const performance = { now: () => W0.clock }; let r2 = 11; const rand = () => (r2 = (r2 * 48271) % 2147483647) / 2147483647;
  const id = x => x && typeof x === "object" ? (x.__id || "obj") : x;
  const rec = n => (...a) => { log.push({ op: n, a: a.map(id) }); };
  ${STEPS.map(n => `const ${n} = rec("${n}");`).join(" ")}
  const driftHz = () => false, takesHz = () => false, DFH = {}, TKH = {};
  ${grab(/  function tickState\(\) \{[^\n]*\n[^\n]*\n[^\n]*\n/)}
  ${grab(/  let TICKS = null;\n  const ticksOf = [\s\S]*?\} \}\);\n/)}
  ${grab(/  function driftEarlyJS\(\) \{[^\n]*\n[^\n]*\n/)}${grab(/  function driftEarly\(\) [^\n]*\n/)}${grab(/  function driftLateJS\(\) \{[^\n]*\n[^\n]*\n/)}${grab(/  function driftLate\(\) [^\n]*\n/)}${grab(/  function heartsBack\(\) [^\n]*\n/)}
  const TKS = { fn: TH, mode: TH ? "act" : "js" }; const tickHz = () => !!TKS.fn;
  ${grab(/  function tick\(h\) [^\n]*\n/)}${fn("tickJS")}
  return { tick, S };`;
const page = (TH, W0) => new Function("TH", "W0", BODY)(TH, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Tick.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Tick", text: mod }], tail: "(tick = Tick.tick)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let bad = 0, n = 0, calls = 0, smoke = 0, woke = 0;
for (let m = 0; m < 120; m++) {
  const world = () => {
    const log = [], clock = 50000 + m * 97;
    const S = { __id: "S", frame: 1000 + m * 7 + (m % 3), faintAt: m % 5 === 1 ? clock - (m % 2 ? 2500 : 300) : 0, hearts: 2, start: { x: 12500 }, cam: { x: 1, y: 2, set: m % 4 !== 3 },
      g: m % 17 === 16 && m % 5 !== 1 ? null : { x: 51234 + m, y: 33000, face: m % 2 ? 1 : -1, vx: 5, vy: 0, air: 100 }, ride: m % 3 === 0 ? undefined : { on: m % 2 === 1 }, mount: { x: 0, y: 0, face: 1 },
      carpet: { on: m % 4 === 1 }, jelly: m % 6 === 0 ? undefined : { on: m % 5 === 1 }, tail: { on: m % 7 < 3, fly: 2, lift: 3, flut: 4, meter: 5, rep: 6 },
      trees: [{ alive: true, grow: 0.5 }], beavers: [{ b: { x: 300 }, px: 2 }], heartItems: [], windNow: 0.2,
      ducts: [{ kind: 3, x: 10, y0: 20 }, { kind: 1, x: 11, y0: 21 }, { kind: 3, x: 30, y0: 22 }], smoke: [{ x: 1, y: 2, r: 0.2, life: 199, drift: 0.01 }, { x: 1, y: 2, r: 0.2, life: 10, drift: 0.01 }],
      parts: [{ x: 0, y: 0, vx: 0.1, vy: 0, life: 1, fire: true }, { x: 0, y: 0, vx: 0.1, vy: 0, life: 9, fire: false }] };
    if (m % 11 === 5) S.tourWatch = () => log.push({ op: "tourWatch" });
    return { log, clock, S, BOT: { on: m % 3 !== 2, paused: m % 9 === 4, frames: 0 } };
  };
  const Wa = world(), Wb = world(), A = page(null, Wa), B = page(J.value, Wb);
  A.tick({ __id: "h" }); B.tick({ __id: "h" }); n++;
  const st = W => JSON.stringify([W.S.frame, W.S.faintAt, W.S.hearts, W.S.g, W.S.ride, W.S.mount, W.S.carpet, W.S.jelly, W.S.tail, W.S.cam, W.S.smoke, W.S.parts, W.S.trees, W.S.beavers, W.BOT.frames]);
  const la = JSON.stringify(Wa.log) + st(Wa), lb = JSON.stringify(Wb.log) + st(Wb); calls += Wa.log.length; smoke += Wa.S.smoke.length; woke += Wa.S.faintAt === 0 && (m % 5 === 1) ? 1 : 0;
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 4) console.log("step", n, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 300), i + 250) + "\n HZ " + lb.slice(Math.max(0, i - 300), i + 250)); }
}
console.log(n, "steps,", calls, "calls,", smoke, "puffs of smoke kept,", woke, "wakings:", bad ? bad + " differ" : "all the same");
process.exit(bad || !woke ? 1 : 0);
