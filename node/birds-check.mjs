// node/birds-check.mjs (2026-12-02; the world's update toward 100%): the birds' step. The page's own birdsStep (world/app.js, run
// here as it is) with its JavaScript (swimStep, swimJS), against the same function with world/step/Birds.hz writing the ducks and
// swans in place and calling the page's effects (FX: hawk, song, wildCall, rand), on made-up rivers with ducks and swans, hawks
// and songbirds among them (their steps stand-ins that throw the die too, so the order of every throw is checked), the gnome
// wandering near and far, in and out of the water, the view moving: after every step every duck's and swan's place, aim, face,
// dabbling and wait, every other bird's place, every call and the die the same. No browser: Node and Hazel's library.
//   node --stack-size=984 node/birds-check.mjs <hazel-lib.js>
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
const BODY = `const VW = 40, Q = new Map(), LOG = []; let seedRand = 1;
  const SND = { quack: () => LOG.push("quack"), honk: () => LOG.push("honk") };
  const S = { frame: 0, birds: [], cam: { x: 0 }, g: null };
  ${grab(/  const rand = \(\) => [^\n]*\n/)}${grab(/  const viewNear = [^\n]*\n/)}${grab(/  const WILD = [^\n]*\n/)}${grab(/  const wildCall = [^\n]*\n/)}
  ${grab(/  const swimJS = [\s\S]*?\n  };\n/)}
  const folkH = () => null, H = () => null, frogsHz = () => !!FGH;
  const hawkJS = (b, gx, gy) => { b.x += (rand() - 0.5) * 0.2 + (gx - b.x) * 0.001; }, hawkHazel = hawkJS;
  const songStep = (h, b, gx, gy) => { b.x += (rand() - 0.5) * 0.1; if (b.mode === "fly") b.fly.x1 += 0.01; };
  const FX = { rand: () => rand(),
${grab(/    hawk: b => [^\n]*\n/)}${grab(/    song: b => [^\n]*\n/)}${grab(/    wildCall: \(n, x, y\) => [^\n]*\n/)}  };
  ${grab(/  const NO_RIVER = [^\n]*\n/)}${("var oddsHz = () => false;\n" + grab(/  const birdRivers = [^\n]*\n/) + grab(/  const birdRiversJS = [^\n]*\n/))}${fn("swimStep")}${fn("birdsStep") + fn("birdsStepJS")}
  return { S, LOG, birdsStep, die: v => { if (v !== undefined) seedRand = v; return seedRand; } };`;
const page = FGH => new Function("FGH", BODY)(FGH);
const pre = fs.readFileSync(new URL("step/bird-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Birds.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Birds", text: mod }], tail: "(birds = Birds.birds)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let rs = 1; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, steps = 0, dabbles = 0, calls = 0, near = 0;
const view = W => JSON.stringify(W.S.birds.map(b => b.R ? [b.x, b.tx, b.face, b.dab, b.wait] : [b.x, b.fly ? b.fly.x1 : 0]));
for (let w = 0; w < 4; w++) {
  const A = makeWorld(w, false), B = makeWorld(w, true);
  for (let k = 0; k < 4000; k++) {
    rs = w * 1000 + k + 1; const gx = (k % 800 < 400 ? 5 + 100 * ((k % 400) / 400) : 10 + 90 * rr()), gy = 28 + 6 * rr(), wet = rr() < 0.3;
    for (const W of [A, B]) { W.S.frame = k; W.S.cam.x = [0, 30, 60, 15][Math.floor(k / 250) % 4]; W.S.g = { x: gx * 1000, y: (gy + 0.5) * 1000 }; }
    A.birdsStep(null, gx, gy, wet); B.birdsStep(null, gx, gy, wet); steps++;
    const va = view(A), vb = view(B), la = A.LOG.join(), lb = B.LOG.join();
    if (va !== vb || la !== lb || A.die() !== B.die()) { bad++; if (bad < 4) console.log("world", w, "step", k, va !== vb ? "birds differ\n JS " + va.slice(0, 500) + "\n HZ " + vb.slice(0, 500) : la !== lb ? "calls differ " + la.slice(-80) + " | " + lb.slice(-80) : "die differs " + A.die() + " " + B.die()); }
    for (const b of A.S.birds) { if (b.R && b.dab > 0) dabbles++; if (b.R && Math.abs(b.x - gx) < 3) near++; }
  }
  calls += A.LOG.length;
}
console.log(steps, "steps; duck- and swan-steps dabbling", dabbles, ", with the gnome near", near, "; calls", calls, ":", bad ? bad + " steps differ" : "all the same");
process.exit(bad ? 1 : 0);

function makeWorld(w, hz) {
  const W = page(hz ? { fn: J.value } : null), S = W.S;
  rs = 77 + w;
  const rivers = [0, 1, 2].map(i => ({ x: 8 + i * 30, w: 6 + i * 4, level: 30 + i * 0.5 }));
  rivers.forEach((R, i) => { for (let k = 0; k < 3; k++) S.birds.push({ kind: "duck", R, mode: "swim", x: R.x + 0.8 + rr() * (R.w - 1.6), tx: 0, face: rr() < 0.5 ? -1 : 1, hen: k % 2 === 1, dab: 0, wait: Math.floor(rr() * 200), id: S.birds.length });
    if (i === 2) for (let k = 0; k < 2; k++) S.birds.push({ kind: "swan", R, mode: "swim", x: R.x + 2 + k * 1.6 + rr() * 2, tx: 0, face: 1, dab: 0, wait: Math.floor(rr() * 300), id: S.birds.length });
    S.birds.push({ kind: "hawk", x: R.x + 3, y: 10, id: S.birds.length });
    S.birds.push({ kind: "sparrow", mode: i === 1 ? "fly" : "ground", fly: { x1: R.x + 10 }, x: R.x + 5, y: 29, id: S.birds.length }); });
  W.die(12345 + w);
  return W;
}
