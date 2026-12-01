// node/cavelife-check.mjs (^ticket(920)): Gnome world's caverns' life, the page's own cavesStepJS (run here as it is) against
// world/step/Caves.hz, which writes the page's bat and fish objects in place; made-up caverns of open air in rock, with ponds, bats
// on their roosts and fish in the ponds, a gnome wandering near and away, both stepped from the same start on the same dice (two
// rings, filled the same behind them), every bat's and fish's every field compared exactly after every step.
//   node --stack-size=984 node/cavelife-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis; require(fs.realpathSync(process.argv[2])); const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const SRC = [grab(/  const AIR = 0, SOIL = 1[^\n]*\n/), grab(/  const at = \(c, r\) => [^\n]*\n/), grab(/  const inside = \(c, r\) => [^\n]*\n/), grab(/  const rockAt = [^\n]*\n/),
  grab(/  const diceRefill = [^\n]*\n/), fnOf("cavesStepJS")].join("");
const WW = 50, WH = 30, NN = WW * WH;
let q = 5; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Caves.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Caves", text: mod }], tail: "Caves.step" });
if (!(J && J.ok && J.compiled)) { console.log("Caves.hz did not build:", JSON.stringify(((J && J.errors) || []).slice(0, 5).map(e => (e.message || String(e)).slice(0, 300)))); process.exit(1); }
let bad = 0, steps = 0; const seen = { flights: 0, homes: 0, hung: 0, turns: 0 };
for (let run = 0; run < 6; run++) {
  const mat = new Uint8Array(NN).fill(6), wat = new Float32Array(NN);
  for (let r = 8; r < 22; r++) for (let c = 4; c < 46; c++) if (rnd() < 0.93) mat[r * WW + c] = 0;
  for (let r = 18; r < 22; r++) for (let c = 10 + run; c < 30; c++) { mat[r * WW + c] = 0; wat[r * WW + c] = r === 18 && c % 7 === 0 ? 0.3 : 1; }
  const bats = [], fish = [];
  for (let k = 0; k < 8 + run; k++) { const c = 5 + Math.floor(rnd() * 40); bats.push({ hx: c + 0.5, hy: 8.02, x: c + 0.5, y: 8.02, vx: 0, vy: 0, mode: "hang", t: 0, ph: k * 1.3 }); }
  for (let k = 0; k < 4; k++) fish.push({ x: 12 + run + k * 3 + 0.5, y: 19.55 + 0.25 * rnd(), vx: (k % 2 ? 1 : -1) * (0.6 + 0.5 * rnd()), ph: k * 2.1 });
  const ring = () => ({ buf: new Float32Array(1024), cur: new Int32Array(1), from: 0 }), DJ = ring(), DH = ring();
  for (let k = 0; k < 1024; k++) DJ.buf[k] = DH.buf[k] = rnd();
  globalThis.Math_random_seq = null;
  const MathR = { ...Math, random: () => rnd() }, RJ = { ...Math }, mk = D => new Function("mat", "wat", "WW", "WH", "NN", "CDICE", "Math", `${SRC}\nreturn { step: cavesStepJS, refill: () => diceRefill(CDICE) };`);
  const vals = []; const seqMath = { ...Object.getOwnPropertyNames(Math).reduce((o, k) => (o[k] = Math[k], o), {}), random: () => vals.shift() };
  const P = mk(DJ)(mat, wat, WW, WH, NN, DJ, seqMath), PH = mk(DH)(mat, wat, WW, WH, NN, DH, seqMath);
  const BJ = structuredClone(bats), FJ = structuredClone(fish), BH = structuredClone(bats), FH = structuredClone(fish);
  let now = 1000;
  for (let t = 0; t < 1500; t++) {
    const dt = Math.min(0.05, 0.012 + rnd() * 0.04); now += dt * 1000;
    const near = Math.floor(t / 150) % 2 === 0, gx = near ? 5 + ((t * 0.07) % 40) : 49, gy = near ? 9 + rnd() * 4 : 29;
    const before = BJ.map(b => b.mode).join(), fv = FJ.map(f => Math.sign(f.vx)).join();
    P.step(BJ, FJ, gx, gy, dt, now);
    J.value({ ww: WW, wh: WH, frame: t, k: 43758.5453 }, mat, wat, DH.buf, DH.cur, BH, FH, gx, gy, dt, now);
    for (let k = 0; k < BJ.length; k++) { const a = before.split(",")[k], b = BJ[k].mode; if (a === "hang" && b === "fly") seen.flights++; if (a !== "home" && b === "home") seen.homes++; if (a === "home" && b === "hang") seen.hung++; }
    seen.turns += FJ.filter((f, k) => Math.sign(f.vx) !== +fv.split(",")[k]).length;
    const fills = []; for (let k = DJ.from; k !== DJ.cur[0]; k = (k + 1) % 1024) fills.push(rnd());   // (the same new dice into both rings)
    vals.push(...fills); P.refill(); vals.push(...fills); PH.refill();
    steps++;
    const a = JSON.stringify([BJ, FJ, DJ.cur[0]]), b = JSON.stringify([BH, FH, DH.cur[0]]);
    if (a !== b || !Object.is(BJ.map(x => x.vx).find(Object.is.bind(null, -0)), BH.map(x => x.vx).find(Object.is.bind(null, -0)))) {
      if (++bad <= 2) { const k = BJ.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(BH[i])); console.log("DIFFER run", run, "step", t, "bat", k, "\n js:", JSON.stringify(BJ[k] || FJ), "\n hz:", JSON.stringify(BH[k] || FH), "cur", DJ.cur[0], DH.cur[0]); }
      BH.splice(0, BH.length, ...structuredClone(BJ)); FH.splice(0, FH.length, ...structuredClone(FJ)); DH.cur[0] = DJ.cur[0]; DH.from = DJ.from; DH.buf.set(DJ.buf); }
  }
}
console.log(`${steps} steps over 6 caverns: ${seen.flights} take-offs, ${seen.homes} turned for home, ${seen.hung} hung up again, ${seen.turns} fish turns`);
console.log(bad ? `CAVELIFE-CHECK: ${bad} steps DIFFER` : "CAVELIFE-CHECK: every bat and fish the same, exactly, after every step, on the same dice");
process.exitCode = bad ? 1 : 0;
