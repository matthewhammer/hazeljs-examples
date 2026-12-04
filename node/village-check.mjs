// node/village-check.mjs (2026-12-02; Matthew: "let's do the world update"): the villagers each step. The page's own villagersStepJS,
// villagerMoveJS, villagerReachJS and villagerInitJS (world/app.js, run here as they are, with its rand and ACT) against
// world/step/Village.hz villagers: a small village of rooms, platforms, bridges and land (dry, wet, by a river), villagers of every kind
// and place, Hazel's Villagers (a recorder here) or the folk's walk or the walk here, the greeting answering, saying nothing, throwing or
// missing: every call, every random number drawn, the villagers and the talk after each step the same both ways.
//   node --stack-size=984 node/village-check.mjs <hazel-lib.js>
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
const BODY = `const catFours = () => false; const log = W0.log, S = W0.S, WW = 40, WH = 30, VW = 16, AIR = 0, F_PLAT = 5, F_BRIDGE = 6, surf0 = "surf0", shape = "shape";
  let seedRand = 777; ${grab(/  const rand = [^\n]*\n/)}${grab(/  const ACT = [^\n]*\n/)}
  const inside = (c, r) => c >= 0 && r >= 0 && c < WW && r < WH, at = (c, r) => r * WW + c, fix = W0.fix, mat = W0.mat, wat = W0.wat;
  const landY = c => (log.push(["landY", c]), 10 + (c % 7 === 3 ? 1 : 0) + (c > 30 ? 2 : 0));
  const riverAt = x => (log.push(["riverAt", x]), x > 20 && x < 23 ? { x: 21 } : null);
  const handsHz = () => false, HNH = {}, handsOf = () => null;   // (2026-12-02: villagerAway a dispatcher, Hands.hz away)
  ${grab(/  const villagerAway = [^\n]*\n/)}${grab(/  const villagerAwayJS = [^\n]*\n/)}
  const frogsHz = () => W0.frogs, folkH = () => W0.folk ? { folk: true } : null;
  const villagerMoveHazel = (fh, v) => { log.push(["moveHazel", v.id]); v.x += 0.01; };
  const FGH = { fn: { villagers: (o, s0, sh, vs, sr) => { log.push(["Hz.villagers", JSON.stringify(o), vs.length, sr]); vs.forEach(v => { if (v.reach) v.x += 0.003; }); return (sr * 5 + 1) % 99991; } } };
  const VGH = { fn: VG, mode: VG ? "act" : "js" }; const villageHz = () => !!VGH.fn;
  ${grab(/  let VILLAGES = null;\n  const villagesOf = [^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  function villagersStep\(h\) [^\n]*\n/)}${fn("villagersStepJS")}
  ${grab(/  function villagerReach\(v\) [^\n]*\n/)}${fn("villagerReachJS")}${grab(/  function villagerInit\(v\) [^\n]*\n/)}${fn("villagerInitJS")}${grab(/  function villagerMove\(v\) [^\n]*\n/)}${fn("villagerMoveJS")}
  return { villagersStep, seed: () => seedRand };`;
const page = (VG, W0) => new Function("VG", "W0", BODY)(VG, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Village.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Village", text: mod }], tail: "(villagers = Village.villagers)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let seed = 8; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const run = VG => {
  seed = 8; const log = [];
  const fix = new Uint8Array(40 * 30), mat = new Uint8Array(40 * 30), wat = new Float32Array(40 * 30);
  for (let c = 5; c < 12; c++) fix[6 * 40 + c] = 5; for (let c = 12; c < 15; c++) fix[6 * 40 + c] = 6; for (let c = 0; c < 40; c++) for (let r = 0; r < 30; r++) mat[r * 40 + c] = r >= 11 + (c % 9 === 4 ? -2 : 0) ? 1 : 0;
  for (let c = 24; c < 28; c++) for (let r = 8; r < 11; r++) wat[r * 40 + c] = 1;
  const kinds = [{ where: 1 }, { where: 2, y: 6 }, { where: 3 }, { where: 0, room: { x: 30, w: 5, kind: 4 } }, { where: 0, room: { x: 2, w: 1, kind: 99 } }, { where: 1 }, { where: 2, y: 6.4 }, { where: 0, room: { x: 15, w: 3, kind: 0 } }];
  const W = { log, fix, mat, wat, frogs: false, folk: false,
    S: { g: { x: 9000, y: 10000, vx: 0 }, cam: { x: 0 }, frame: 0, talk: null, villagers: kinds.map((k, i) => ({ id: i, kind: i % 4, n: 0, x: [8, 9.5, 18, 31, 2.5, 25, 13, 16][i], y: k.y || 10, ...k })) } };
  const P = page(VG, W), S = W.S, out = [];
  const greetFor = i => i % 4 === 0 ? {} : { greet: (id, kind, where, n, rank, count) => { log.push(["greet", id, kind, where, n, rank, count]); if (n % 3 === 2) throw new Error("no words"); return n % 4 === 3 ? { name: "x" } : { name: "N" + id, line: "hello " + n }; } };
  for (let i = 0; i < 1500; i++) {
    S.frame = i;
    if (i % 50 === 0) { S.g.x = 1000 * (2 + Math.floor(rnd() * 34)); S.g.y = 1000 * (6 + Math.floor(rnd() * 5)); S.g.vx = rnd() < 0.2 ? 60 : 0; }
    if (i % 40 === 0) S.cam.x = Math.floor(rnd() * 25);
    if (i % 300 === 150) W.frogs = !W.frogs; if (i % 200 === 100) W.folk = !W.folk;
    if (i % 120 === 60 && S.talk) S.talk.speaking = !S.talk.speaking;
    if (i === 700) S.villagers.push({ id: 9, kind: 2, n: 5, rank: 2, count: 3, where: 1, x: 20.5, y: 10 }); if (i === 900) S.villagers = null; if (i === 920) S.villagers = [{ id: 10, kind: 1, n: 1, where: 1, x: 10, y: 10 }];
    P.villagersStep(greetFor(Math.floor(i / 100)));
    out.push(JSON.stringify([S.villagers, S.talk && { ...S.talk, v: S.talk.v && S.talk.v.id }, P.seed()]));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: log.length, talks: new Set(out.map(o => JSON.parse(o)[1] && JSON.parse(o)[1].line)).size, kinds: [...new Set(log.map(e => e[0]))].sort().join(" ") };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("1500 steps,", A.n, "calls (", A.kinds, "),", A.talks, "different lines said:", bad ? bad + " differ" : "all the same");
process.exit(bad || A.talks < 3 ? 1 : 0);
