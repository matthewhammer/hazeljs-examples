// node/beavers-check.mjs (^ticket(920), 0.0.212): Gnome world's beavers, the page's own beaversStepJS (with lying, setLevel, run
// here as they are; World.beaver and World.water_row compiled from rules/World.hz, as the page has them) against
// rules/Beavers.hz compiled with World.hz (as in the rules' program), which writes the page's trees, beavers, dams and rivers in place; made-up valleys
// of trees round two or three lodges, each with its dam on a river, stepped from the same start, every tree's, beaver's, dam's and
// river's every field compared exactly after every step, long enough for trees to fall, be cut up, carried off and grow again.
//   node --stack-size=984 node/beavers-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis; require(fs.realpathSync(process.argv[2])); const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8"), rd = f => fs.readFileSync(new URL(f, ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fnOf = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const SRC = ["  const handsHz = () => false, HNH = {}, handsOf = () => null;\n", grab(/  const lying = [^\n]*\n/), fnOf("setLevel"), fnOf("beaversStepJS")].join("");   // (2026-12-02: setLevel a dispatcher, Hands.hz level, its JavaScript setLevelJS)
const pre = rd("rules/preamble.hz"), world = rd("rules/World.hz");
const R = Hazel.jitProgram({ preamble: pre, modules: [{ name: "World", text: world }], tail: "(beaver = World.beaver, water_row = World.water_row)" });
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "World", text: world }, { name: "Beavers", text: rd("rules/Beavers.hz") }], tail: "Beavers.step" });
for (const [n, X] of [["World", R], ["Beavers.hz", J]]) if (!(X && X.ok && X.compiled)) { console.log(n, "did not build:", JSON.stringify(((X && X.errors) || []).slice(0, 5).map(e => (e.message || String(e)).slice(0, 300))), X && X.reason); process.exit(1); }
const h = R.value;
let q = 3; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
let bad = 0, steps = 0; const seen = { felled: 0, cut: 0, taken: 0, laid: 0, washed: 0, regrown: 0 };
const sum = S => ({ felled: S.trees.filter(t => !t.alive).length, cut: S.trees.reduce((a, t) => a + t.cut, 0), logs: S.trees.reduce((a, t) => a + t.logs, 0), dams: S.dams.reduce((a, d) => a + d.logs, 0) });
for (let run = 0; run < 4; run++) {
  const lodges = run % 2 ? [40, 130] : [30, 95, 170], S = { frame: 0, damAt: 0, trees: [], beavers: [], dams: [], rivers: [] };
  for (let x = 2; x < 200; x++) if (rnd() < 0.6) S.trees.push({ x, kind: rnd() < 0.5 ? 2 : 3, h: 6 + Math.floor(rnd() * 8), alive: true, grow: rnd() < 0.85 ? 1 : 0.5, keep: rnd() < 0.05, fallAt: 0, fallDir: 0, regrow: 0,
    logs: 0, logsMax: 0, pileSeed: 0, cut: 0, pieces: 4 + Math.floor(rnd() * 10) });
  for (const L of lodges) { const Rv = { natural: 20, level: 20, bank: 12 + Math.floor(rnd() * 3), dam: null }, d = { at: L + 8, logs: Math.floor(rnd() * 10), river: Rv }; Rv.dam = d; S.rivers.push(Rv); S.dams.push(d);
    for (let k = 0; k < 2; k++) S.beavers.push({ b: { x: L * 100, face: 1, job: 0, t: 40 + k * 35, tree: -1, lodge: L, dam: L + 8, felled: -1, laid: false, cut: false }, px: L, py: 0 }); }
  S.damsWet = S.dams;
  const SH = structuredClone(S); SH.damsWet = SH.dams;   // (structuredClone keeps the river's dam the same object as the dam)
  const P = new Function("S", "h", `${SRC}\nreturn { step: () => beaversStepJS(h) };`)(S, h);
  for (let t = 0; t < 7000; t++) {
    S.frame = SH.frame = t * 6;
    const b0 = sum(S), alive0 = S.trees.filter(x => x.alive).length, dl = S.dams.map(d => d.logs);
    P.step(); J.value(SH, SH.trees, SH.dams, SH.beavers);
    const b1 = sum(S); seen.felled += Math.max(0, alive0 - S.trees.filter(x => x.alive).length); seen.cut += Math.max(0, b1.cut - b0.cut);
    seen.regrown += Math.max(0, S.trees.filter(x => x.alive).length - alive0); S.dams.forEach((d, k) => { if (d.logs > dl[k]) seen.laid++; if (d.logs < dl[k]) seen.washed++; });
    steps++;
    const pick = X => JSON.stringify([X.trees, X.beavers.map(B => B.b), X.dams.map(d => d.logs), X.rivers.map(r => r.level), X.damAt]);
    const a = pick(S), b = pick(SH);
    if (a !== b) { if (++bad <= 2) { const k = S.trees.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(SH.trees[i])), m = S.beavers.findIndex((x, i) => JSON.stringify(x.b) !== JSON.stringify(SH.beavers[i].b));
        console.log("DIFFER run", run, "step", t, "tree", k, k >= 0 ? JSON.stringify(S.trees[k]) + " vs " + JSON.stringify(SH.trees[k]) : "", "beaver", m, m >= 0 ? JSON.stringify(S.beavers[m].b) + " vs " + JSON.stringify(SH.beavers[m].b) : "", JSON.stringify(S.dams.map(d => d.logs)), JSON.stringify(SH.dams.map(d => d.logs))); }
      const C = structuredClone({ trees: S.trees, beavers: S.beavers, dams: S.dams, rivers: S.rivers });
      Object.assign(SH, C, { damAt: S.damAt }); SH.damsWet = SH.dams; }
  }
}
console.log(`${steps} steps over 4 valleys: ${seen.felled} trees felled, ${seen.cut} pieces cut, ${seen.laid} logs laid on dams, ${seen.washed} washed away, ${seen.regrown} trees grown again`);
console.log(bad ? `BEAVERS-CHECK: ${bad} steps DIFFER` : "BEAVERS-CHECK: every tree, beaver, dam and river the same, exactly, after every step");
process.exitCode = bad ? 1 : 0;
