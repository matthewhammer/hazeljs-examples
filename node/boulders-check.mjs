// node/boulders-check.mjs (^ticket(920)): Gnome world's boulders, the page's own bouldersStep (with boulderJS, run here as they
// are) against world/step/Boulders.hz, which writes the page's boulder objects in place; made-up worlds of ground with pits dug
// under the boulders, fixtures, water and a gnome walking under them, both stepped from the same start, every boulder's every field
// compared exactly after every step, and the wobbles, landings and hits counted the same.
//   node --stack-size=984 node/boulders-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis; require(fs.realpathSync(process.argv[2])); const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const constOf = name => { const k = app.indexOf("  const " + name + " = "); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  };\n", k) + 6); };
const SRC = [grab(/  const AIR = 0, SOIL = 1[^\n]*\n/), grab(/  const at = \(c, r\) => [^\n]*\n/), grab(/  const inside = \(c, r\) => [^\n]*\n/), constOf("boulderJS"), fnOf("bouldersStep")].join("");
const WW = 40, WH = 30, NN = WW * WH;
let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
const make = (W, S, out) => new Function("S", "mat", "fix", "wat", "WW", "WH", "NN", "SND", "hurt", "Q", `${SRC}\nreturn { step: () => bouldersStep(undefined, "js") };`)(
  S, W.mat, W.fix, W.wat, WW, WH, NN, { wobble: () => out.wobbles++, land: () => out.lands++ }, () => out.hits++, new Map());
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Boulders.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Boulders", text: mod }], tail: "Boulders.step" });
if (!(J && J.ok && J.compiled)) { console.log("Boulders.hz did not build:", JSON.stringify(((J && J.errors) || []).slice(0, 5).map(e => (e.message || String(e)).slice(0, 300)))); process.exit(1); }
let bad = 0, steps = 0, sounds = 0; const OJ = { wobbles: 0, lands: 0, hits: 0 }, OH = { wobbles: 0, lands: 0, hits: 0 };
for (let run = 0; run < 6; run++) {
  const mat = new Uint8Array(NN), fix = new Uint8Array(NN), wat = new Float32Array(NN), boulders = [];
  for (let c = 0; c < WW; c++) for (let r = 12; r < WH; r++) mat[r * WW + c] = 1 + Math.floor(rnd() * 4);
  for (let k = 0; k < 10 + run * 2; k++) { const c = Math.floor(rnd() * WW), r = 12 + Math.floor(rnd() * 10); mat[r * WW + c] = 0; boulders.push({ c, r, oy: 0, wob: -1, falling: false }); }
  for (let k = 0; k < 5; k++) fix[(13 + Math.floor(rnd() * 12)) * WW + Math.floor(rnd() * WW)] = 1 + Math.floor(rnd() * 5);
  for (let c = 4; c < 10; c++) for (let r = 18; r < 26; r++) wat[r * WW + c] = rnd() < 0.7 ? 1 : 0.4;
  const W0 = { mat, fix, wat }, copy = () => ({ mat: W0.mat.slice(), fix: W0.fix.slice(), wat: W0.wat.slice() });
  const WJ = copy(), WHz = copy(), SJ = { frame: 0, g: { x: 0, y: 0 }, boulders: structuredClone(boulders) }, SH = { frame: 0, g: { x: 0, y: 0 }, boulders: structuredClone(boulders) };
  const P = make(WJ, SJ, OJ);
  for (let t = 0; t < 500; t++) {
    SJ.frame = SH.frame = t; const fb = SJ.boulders.find(b => b.falling);   // (the gnome under a falling boulder half the time, to be hit)
    const gx = fb && t % 2 ? fb.c + 0.5 + (rnd() - 0.5) : (t * 0.13) % WW, gy = fb && t % 2 ? fb.r + fb.oy + 1.2 + rnd() * 0.8 : 14 + 8 * Math.abs(Math.sin(t / 37));
    SJ.g = SH.g = { x: gx * 1000, y: gy * 1000 };
    if (t % 8 === 4) { const c = Math.floor(rnd() * WW); for (let r = 12; r < 12 + Math.floor(rnd() * 14); r++) { WJ.mat[r * WW + c] = 0; WHz.mat[r * WW + c] = 0; } }   // (a shaft dug: some boulders lose their ground)
    const j0 = { ...OJ }; P.step(); const jw = OJ.wobbles > j0.wobbles, jl = OJ.lands > j0.lands;
    const th = J.value({ ww: WW, wh: WH, frame: t, k: 43758.5453 }, WHz.mat, WHz.fix, WHz.wat, SH.boulders, gx, gy);
    OH.wobbles += th.wobbles ? 1 : 0; OH.lands += th.lands ? 1 : 0; OH.hits += th.hits;   // (the page plays one wobble and one landing a step, as the JavaScript's sounds overlap; a hurt for each hit)
    if (jw !== !!th.wobbles || jl !== !!th.lands) sounds++;
    steps++;
    if (JSON.stringify(SJ.boulders) !== JSON.stringify(SH.boulders)) { if (++bad <= 2) { const i = SJ.boulders.findIndex((b, k) => JSON.stringify(b) !== JSON.stringify(SH.boulders[k])); console.log("DIFFER run", run, "step", t, "boulder", i, "\n js:", JSON.stringify(SJ.boulders[i]), "\n hz:", JSON.stringify(SH.boulders[i])); }
      SH.boulders = structuredClone(SJ.boulders); }
  }
}
const fell = OJ.lands;
console.log(`${steps} steps over 6 worlds: JS wobbles ${OJ.wobbles}, landings ${OJ.lands}, hits ${OJ.hits}; Hazel steps with a wobble ${OH.wobbles}, with a landing ${OH.lands}, hits ${OH.hits}`);
const hitsOk = OJ.hits === OH.hits && sounds === 0;
console.log(bad || !hitsOk ? `BOULDERS-CHECK: ${bad} steps DIFFER${hitsOk ? "" : ", hits or sounds differ (" + sounds + " steps)"}` : `BOULDERS-CHECK: every boulder the same, exactly, after every step (${fell} landings, ${OJ.hits} hits; the sounds and hurts the same each step)`);
process.exitCode = bad || !hitsOk ? 1 : 0;
