// node/steps-check.mjs (2026-12-02; Matthew: "let's do the world update"): the world's steps round their parts. The page's own windStepJS,
// wildDriveJS, beaversDriveJS and cavesDriveJS (world/app.js, run here as they are) against world/step/Steps.hz: the wind's rule (Hazel's
// and the twin), the leaves let go, blown and dropped; the frogs, insects and birds; the beavers' trees pieced once, the dams on rivers
// found again when they change, their rule run or its twin, the felling; the caverns in view, their bats and fish together, the clock:
// every call (here written down, each answering from what it is given), the world and the random numbers the same both ways.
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
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const BODY = `const log = W0.log, S = W0.S, Q = W0.Q, WW = 40, WH = 30, FX = "FX", surf0 = "surf0", mat = "mat", wat = "wat";
  let seedRand = 31; ${grab(/  const rand = [^\n]*\n/)}
  const rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a, (k, v) => typeof v === "function" ? "fn" : v)]); return f ? f(...a) : undefined; };
  const windJS = rec("windJS", (w, f, r) => ({ wind: { v: w.v + r.a * 0.01, aim: w.aim, next: f + 7, gust: r.b }, now: w.v * 2 + r.c }));
  const driftHz = () => W0.drift, DFH = { fn: { leafGo: rec("Hz.leafGo"), blow: rec("Hz.blow", (ls, w) => ls.forEach(l => { l.life += 30; l.y += w; })) } };
  const leafGoJS = rec("leafGoJS", () => S.leaves.push({ life: 0, y: S.frame % 35 })), leavesStepJS = rec("leavesStepJS", (ls, w) => ls.forEach(l => { l.life += 25; l.y += w * 2; }));
  const frogsStep = rec("frogsStep"), folkH = () => W0.folk ? { folk: 1 } : null, bugsHazel = rec("bugsHazel"), bugsJS = rec("bugsJS"), birdsStep = rec("birdsStep");
  const treePieces = rec("treePieces", () => S.trees.forEach(t => { t.pieces = 3; })), beaversStepJS = rec("beaversStepJS"), catTreesCheck = () => {}, fellView = rec("fellView"), BVH = { calls: 0 }, CSH = { calls: 0, fn: null };
  const CAVEFX = { lights: [], at: 0 }, CDICE = { buf: "buf", cur: "cur" }, caveLife = rec("caveLife", C => ({ C: C.id, bats: [{ b: C.id }, { b: C.id + 0.5 }], fish: C.id % 2 ? [{ f: C.id }] : [] }));
  const cavesStepJS = rec("cavesStepJS"), diceRefill = rec("diceRefill");
  const STH = { fn: ST, mode: ST ? "act" : "js" }; const stepsHz = () => !!STH.fn;
  ${grab(/  let STEPS = null;\n  const stepsOf = [^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}
  ${grab(/  function windStep\(h\) [^\n]*\n/)}${fn("windStepJS")}${grab(/  function wildStep\(h\) [^\n]*\n/)}${fn("wildDriveJS")}
  ${grab(/  function beaversStep\(h, mode = BVH.mode\) [^\n]*\n/)}${fn("beaversDriveJS")}${grab(/  function cavesStep\(c0, c1, r0, r1, now, mode = CSH.mode\) [^\n]*\n/)}${fn("cavesDriveJS")}
  return { windStep, wildStep, beaversStep, cavesStep, seed: () => seedRand, CSH, BVH, CAVEFX };`;
const page = (ST, W0) => new Function("ST", "W0", BODY)(ST, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Steps.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Steps", text: mod }], tail: "(wind = Steps.wind, wild = Steps.wild, beavers = Steps.beavers, caves = Steps.caves)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const run = ST => {
  const log = [], rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a)]); return f ? f(...a) : undefined; };
  const dams = [{ id: 1, river: true }, { id: 2 }, { id: 3, river: 1 }];
  const S = { frame: 0, g: { x: 5000, y: 9000, swim: false, under: true }, birds: [], trees: [{ id: "t" }], dams, beavers: [{ b: 1 }], leaves: [], caves: [{ id: 1, x: 2, w: 5, y: 10, h: 3 }, { id: 2, x: 30, w: 4, y: 20, h: 2 }, { id: 3, x: -40, w: 3, y: 2, h: 2 }] };
  const W = { log, S, Q: new Set(), drift: false, folk: false };
  const P = page(ST, W), out = [];
  const h = { wind: rec("h.wind", (w, f, r) => ({ wind: { v: w.v * 0.9 + r.a * 0.02, aim: w.aim + r.d * 0.001, next: w.next + 1, gust: r.e }, now: w.v + r.b })), beavers_step: rec("h.beavers_step") };
  for (let i = 0; i < 400; i++) {
    S.frame = i;
    if (i % 40 === 0) W.drift = !W.drift; if (i % 55 === 0) W.folk = !W.folk; if (i % 90 === 45) W.Q.has("jswind") ? W.Q.clear() : W.Q.add("jswind");
    if (i === 100) S.wind = null; if (i === 150) S.dams = [...dams, { id: 4, river: true }]; if (i === 160) S.trees.pieced = false; if (i === 200) S.g = { x: 20000, y: 12000, swim: 2 };
    if (i % 70 === 30) P.CSH.fn = P.CSH.fn ? null : (...a) => log.push(["CSH.fn", JSON.stringify(a.slice(5))]);
    const hh = i % 9 === 4 ? null : i % 9 === 5 ? {} : h;
    P.windStep(hh); P.wildStep(hh); P.beaversStep(hh, i % 3 ? "act" : "js");
    const lives = P.cavesStep(-5 + (i % 30), 15 + (i % 30), 5, 18 + (i % 10), 1000 + i * 16.6, i % 4 ? "act" : "js");
    if (i === 300) S.caves = null;
    out.push(JSON.stringify([S.wind, S.windNow, S.leaves.length, S.damsWet && S.damsWet.map(d => d.id), S.trees.pieced, lives, P.seed(), P.CSH.calls, P.BVH.calls, P.CAVEFX.at]));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: log.length, kinds: [...new Set(log.map(e => e[0]))].sort().join(" ") };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("400 steps,", A.n, "calls (", A.kinds, "):", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
