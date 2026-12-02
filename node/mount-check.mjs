// node/mount-check.mjs (2026-12-02; Matthew: "let's do the world update"): Clover and the wild bunnies each step. The page's own
// bunniesStepJS (world/app.js, run here as it is, with its rand and cloverLook) against world/step/Mount.hz bunnies: a small world of
// floors and water, ways to dry land found or not, Clover hopping out of the water, settling, nibbling, waiting, turning to the gnome, her
// ears; ridden or not; the wild ones by Hazel's Bunnies (a recorder here) or the page's bunnyStep: every call, every random number drawn,
// Clover and the world after each step the same both ways.
//   node --stack-size=984 node/mount-check.mjs <hazel-lib.js>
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
let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock }, configurable: true, writable: true });
const BODY = `const log = W0.log, S = W0.S, SND = W0.SND, WW = 60, WH = 40, VW = 20, surf0 = "surf0", shape = "shape";
  let seedRand = 12345; ${grab(/  const rand = [^\n]*\n/)}
  const inside = (c, r) => c >= 0 && r >= 0 && c < WW && r < WH, at = (c, r) => r * WW + c, wat = W0.wat;
  const floorAt = (c, r) => (log.push(["floorAt", c, r]), r >= 20 + (c % 5));
  const dryLand = (x, y) => { log.push(["dryLand", x, y]); const k = Math.floor(x / 1000) % 4; return k === 0 ? null : k === 1 ? [[x, y]] : [[x, y], [x + 1000, y - 1000], [x + 2000, y - 1000]].slice(0, k); };
  const viewNear = (x, m = 8) => (log.push(["viewNear", x, m]), x > S.cam.x - m && x < S.cam.x + VW + m);
  const bunnyStep = (h, b, g) => { log.push(["bunnyStep", b.id, JSON.stringify(g)]); b.x += 0.5; };
  const FGH = { fn: { bunnies: (o, rivers, s0, sh, bs, sr) => { log.push(["Hz.bunnies", JSON.stringify(o), s0, sh, bs.length, sr]); return (sr * 7 + 3) % 100000; } } };
  const frogsHz = () => W0.frogs;
  ${grab(/  let cloverLook = 0;[^\n]*\n/)}
  const MTH = { fn: MT, mode: MT ? "act" : "js" }; const mountHz = () => !!MTH.fn;
  ${grab(/  let MOUNTS = null;\n  const mountsOf = [^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  function bunniesStep\(h\) [^\n]*\n/)}${fn("bunniesStepJS")}
  return { bunniesStep, seed: () => seedRand, look: () => cloverLook };`;
const page = (MT, W0) => new Function("MT", "W0", BODY)(MT, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Mount.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Mount", text: mod }], tail: "(bunnies = Mount.bunnies)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let seed = 6; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const run = MT => {
  seed = 6; clock = 0; const log = [];
  const wat = new Float32Array(60 * 40); for (let r = 14; r < 22; r++) for (let c = 10; c < 30; c++) wat[r * 60 + c] = (c + r) % 3 ? 1 : 0.3;
  const W = { log, wat, frogs: false, SND: { splash: () => log.push(["splash"]) },
    S: { g: { x: 15000, y: 18000 }, ride: { on: false }, cam: { x: 0 }, rivers: [], mount: { x: 12500, y: 17000, face: 1, nib: 0, wait: 3, ear: 0.2, hop: null }, bunnies: Array.from({ length: 6 }, (_, i) => ({ id: "b" + i, x: i * 9 })) } };
  const P = page(MT, W), S = W.S, out = [];
  for (let i = 0; i < 900; i++) {
    clock += 16.5;
    if (i % 25 === 0 && S.mount) { const M = S.mount; M.x = 1000 * (8 + Math.floor(rnd() * 24)) + 500; M.y = 1000 * (15 + Math.floor(rnd() * 7)) + 500; M.hop = null; }
    if (i % 70 === 20) S.ride.on = !S.ride.on; if (i % 150 === 75) W.frogs = !W.frogs; if (i % 40 === 7) S.g.x = 1000 * Math.floor(rnd() * 50);
    if (i === 500) S.mount = null; if (i === 520) S.mount = { x: 20500, y: 15000, face: -1, nib: 2, wait: 1, ear: 0, hop: null };
    if (i === 600) S.bunnies = null; if (i === 610) S.bunnies = [{ id: "c", x: 3 }];
    P.bunniesStep({ rules: true });
    out.push(JSON.stringify([S.mount, S.banner, P.seed(), P.look(), S.bunnies]));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: log.length, hops: log.filter(e => e[0] === "splash").length, kinds: [...new Set(log.map(e => e[0]))].sort().join(" ") };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 200) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 200)); }
console.log("900 steps,", A.n, "calls (", A.kinds, "),", A.hops, "hops out of the water:", bad ? bad + " differ" : "all the same");
process.exit(bad || !A.hops ? 1 : 0);
