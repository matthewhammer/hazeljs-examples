// node/pebbles-check.mjs (^ticket(920)): Gnome world's pebbles, the page's own pebblesStep (with floorAt, boulderAt, seededR, run
// here as they are) against world/step/Pebbles.hz, which writes the page's pebble objects in place; a made-up world of ground,
// platforms, bridges, hatches, water and boulders, stones dropped into it, both stepped from the same start, every pebble's every
// field compared exactly after every step (and every eighth frame, the floor dug from under some, to wake them).
//   node --stack-size=984 node/pebbles-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis; require(fs.realpathSync(process.argv[2])); const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const SRC = [grab(/  const AIR = 0, SOIL = 1[^\n]*\n/), grab(/  const F_LADDER = 1[^\n]*\n/), grab(/  const at = \(c, r\) => [^\n]*\n/), grab(/  const inside = \(c, r\) => [^\n]*\n/),
  ("var oddsHz = () => false;\n" + grab(/  const boulderAt = [^\n]*\n/) + grab(/  const boulderAtJS = [^\n]*\n/)), grab(/  const floorAt = [^\n]*\n/), grab(/  const seededR = [^\n]*\n/), fnOf("pebblesStepJS")].join("");
const WW = 40, WH = 30, NN = WW * WH;
let q = 11; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
const world = () => { const mat = new Uint8Array(NN), fix = new Uint8Array(NN), wat = new Float32Array(NN);
  for (let c = 0; c < WW; c++) { const top = 20 + Math.floor(rnd() * 6); for (let r = top; r < WH; r++) mat[r * WW + c] = 1 + Math.floor(rnd() * 4); }
  for (let k = 0; k < 8; k++) { const c = Math.floor(rnd() * WW), r = 8 + Math.floor(rnd() * 10); fix[r * WW + c] = [2, 4, 5][k % 3]; }
  for (let c = 5; c < 12; c++) for (let r = 15; r < 20; r++) wat[r * WW + c] = rnd() < 0.8 ? 1 : 0.3;
  return { mat, fix, wat }; };
const make = (W, S) => new Function("S", "mat", "fix", "wat", "WW", "WH", "NN", `${SRC}\nreturn { pebblesStep: pebblesStepJS };`)(S, W.mat, W.fix, W.wat, WW, WH, NN);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Pebbles.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Pebbles", text: mod }], tail: "Pebbles.step" });
if (!(J && J.ok && J.compiled)) { console.log("Pebbles.hz did not build:", JSON.stringify(((J && J.errors) || []).slice(0, 5).map(e => (e.message || String(e)).slice(0, 300)))); process.exit(1); }
let bad = 0, steps = 0, landed = 0, total = 0;
for (let run = 0; run < 6; run++) {
  const W0 = world(), stones = [], boulders = [];
  for (let k = 0; k < 3; k++) boulders.push({ c: Math.floor(rnd() * WW), r: 10 + Math.floor(rnd() * 8), oy: k === 1 ? 0.4 : 0, wob: -1, falling: k === 1 });
  for (let k = 0; k < 40 + run * 10; k++) { const c = Math.floor(rnd() * WW), st = { dx: rnd(), dy: rnd(), rad: 0.08 + rnd() * 0.1, v: rnd() * 1000 };
    stones.push({ x: c + st.dx, y: 2 + rnd() * 12 + st.dy, vy: 0, vx: (st.dx - 0.5) * 0.01, rad: st.rad, v: st.v, front: rnd() < 0.4, rest: false, floor: -1 }); }
  const copy = () => ({ mat: W0.mat.slice(), fix: W0.fix.slice(), wat: W0.wat.slice() });
  const WJ = copy(), WH_ = copy(), SJ = { frame: 0, pebbles: structuredClone(stones), boulders: structuredClone(boulders) }, SH = { frame: 0, pebbles: structuredClone(stones), boulders: structuredClone(boulders) };
  const P = make(WJ, SJ);
  for (let t = 0; t < 400; t++) {
    SJ.frame = SH.frame = 1000 + t;
    if (t === 250) for (const W of [WJ, WH_]) for (let c = 0; c < WW; c += 3) for (let r = 18; r < WH; r++) W.mat[r * WW + c] = 0;   // (dug away under some, to wake them)
    P.pebblesStep();
    J.value({ ww: WW, wh: WH, frame: SH.frame, k: 43758.5453 }, WH_.mat, WH_.fix, WH_.wat, SH.boulders, SH.pebbles);
    steps++; const a = JSON.stringify(SJ.pebbles), b = JSON.stringify(SH.pebbles);
    if (a !== b) { if (++bad <= 2) { const i = SJ.pebbles.findIndex((p, k) => JSON.stringify(p) !== JSON.stringify(SH.pebbles[k])); console.log("DIFFER run", run, "step", t, "pebble", i, "\n js:", JSON.stringify(SJ.pebbles[i]), "\n hz:", JSON.stringify(SH.pebbles[i])); }
      SH.pebbles = structuredClone(SJ.pebbles); }
  }
  landed += SJ.pebbles.filter(p => p.rest).length; total += SJ.pebbles.length;
}
console.log(`${steps} steps over 6 worlds, ${total} stones (${landed} lying still at the end): ${bad ? bad + " steps DIFFER" : "every pebble the same, exactly, after every step"}`);
console.log(bad ? `PEBBLES-CHECK: ${bad} DIFFER` : "PEBBLES-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
