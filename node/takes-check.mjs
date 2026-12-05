// node/takes-check.mjs (2026-12-01; Matthew: "let's go onto the 'world update' category"): the coins and rainbow clouds a step
// takes, the page's own coinsStepJS, rainbowsStepJS, vortexStepJS and heartsBackJS against world/step/Takes.hz's coins, rainbows, vortex and hearts, on
// made-up coins, clouds, vortices, gnome paths and cameras: every field the same after every step. No browser: Node and Hazel's library.
//   node --stack-size=8000 node/takes-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Takes.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Takes", text: mod }], tail: "(coins = Takes.coins, rainbows = Takes.rainbows, vortex = Takes.vortex, hearts = Takes.hearts, portalsGo = Takes.portalsGo)" });
const JT = Hazel.jitProgram({ preamble: fs.readFileSync(new URL("step/dreams-preamble.hz", ROOT), "utf8"), modules: [{ name: "Trophies", text: fs.readFileSync(new URL("step/Trophies.hz", ROOT), "utf8") }], tail: "(trophyWatch = Trophies.trophyWatch)" });   // (2026-12-05, ^ticket(987))
if (!JT || !JT.ok || !JT.compiled) { console.log("Trophies not compiled:", JSON.stringify(JT, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 2000)); process.exit(1); }
if (!(J && J.ok && J.compiled)) { console.log("Takes.hz did not build:", JSON.stringify({ ok: J && J.ok, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
// (the page's own functions, taken as they are)
const fn = name => { const i = app.indexOf(`  function ${name}(`); if (i < 0) throw new Error("not in app.js: " + name); const j = app.indexOf("\n  }\n", i); return app.slice(i, j + 4); };
const hyp = app.match(/  const hyp = [^\n;]*;/)[0];
const js = new Function(`${hyp}\n${fn("coinsStepJS")}\n${fn("rainbowsStepJS")}\n${fn("vortexStepJS")}\n${fn("heartsBackJS")}\nreturn { coins: coinsStepJS, rainbows: rainbowsStepJS, vortex: vortexStepJS, hearts: heartsBackJS };`)();
let seed = 777; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const world = () => ({ coins: Array.from({ length: 50 }, () => ({ x: rnd() * 60, y: 10 + rnd() * 20, taken: rnd() < 0.1, at: 0, ph: rnd() * 6 })),
  rainbows: Array.from({ length: 12 }, (_, k) => ({ k, x: rnd() * 60, y: 10 + rnd() * 20, w: 3 + Math.floor(rnd() * 6), gone: rnd() < 0.3, back: Math.floor(rnd() * 600) })),
  vortex: { x: rnd() * 60, y: 10 + rnd() * 20, to: "2", armed: rnd() < 0.5, told: false },
  hearts: Array.from({ length: 20 }, () => ({ x: rnd() * 60, y: 10 + rnd() * 20, taken: false })) });
let bad = 0, steps = 0, took = 0, burst = 0, back = 0; const answers = [0, 0, 0]; let heartsBack = 0;
for (let w = 0; w < 12; w++) { seed = 777 + w; const A = world(); seed = 777 + w; const B = world(); seed = 99 + w;
  let gx = rnd() * 60, gy = 10 + rnd() * 20, cx = rnd() * 40, cy = rnd() * 20;
  for (let k = 0; k < 900; k++) { gx += (rnd() - 0.45) * 0.4; gy += (rnd() - 0.5) * 0.3; if (k % 50 === 0) { cx = rnd() * 60 - 10; cy = rnd() * 30 - 5; }
    const now = 1000 + k * 16.7 + rnd(), v = { touching: rnd() < 0.9, gx, gy: gy - 0.5, frame: k * 3, back: 300, camSet: rnd() < 0.95, cx, cy, vw: 25 + w, vh: 14 + w / 2 };
    const g0 = A.rainbows.filter(R => R.gone).length, t0 = A.coins.filter(C => C.taken).length;
    js.coins(A.coins, gx, gy - 0.55, now); js.rainbows(v, A.rainbows);
    J.value.coins(B.coins, gx, gy - 0.55, now); J.value.rainbows(v, B.rainbows); steps++;
    if (k % 7 === 0) { gx = A.vortex.x + (rnd() - 0.5) * 6; gy = A.vortex.y + 0.5 + (rnd() - 0.5) * 6; }
    const riding = rnd() < 0.4, ra = js.vortex(A.vortex, gx, gy - 0.5, riding), rb = J.value.vortex(B.vortex, gx, gy - 0.5, riding); answers[ra]++;
    if (k % 5 === 0) { const i = Math.floor(rnd() * 20); A.hearts[i].taken = B.hearts[i].taken = true; }
    if (k % 3 === 0) { const t0h = A.hearts.filter(q => q.taken).length; js.hearts(A.hearts, cx, cy, v.vw, v.vh); J.value.hearts(B.hearts, cx, cy, v.vw, v.vh); heartsBack += t0h - A.hearts.filter(q => q.taken).length; }
    if (ra !== rb) { bad++; console.log("DIFFER vortex answer", w, k, ra, rb); break; }
    took += A.coins.filter(C => C.taken).length - t0; const g1 = A.rainbows.filter(R => R.gone).length; if (g1 > g0) burst += g1 - g0; else back += g0 - g1;
    if (JSON.stringify(A) !== JSON.stringify(B)) { bad++; if (bad <= 2) { const ka = JSON.stringify(A), kb = JSON.stringify(B); let q = 0; while (ka[q] === kb[q]) q++; console.log("DIFFER", w, k, ka.slice(Math.max(0, q - 120), q + 80), "\n  vs  ", kb.slice(Math.max(0, q - 120), q + 80)); } break; } } }
console.log(`${steps} steps both ways (${took} coins taken, rainbows: ${burst} burst, ${back} back; the vortex: ${answers[0]} nothing, ${answers[1]} told, ${answers[2]} through; ${heartsBack} hearts back), every field compared after each: ${bad ? bad + " worlds DIFFER" : "all the same"}`);
// (2026-12-05, ^ticket(987): the save's totals each step, the page's trophyWatchJS against Takes.hz trophyWatch: gems found, cat heads and coins
// taken, rainbow clouds burst and back, a new level or seed or an earlier frame starting afresh, this version's steps)
{ const TWJS = new Function("S", "TW", "trophy", "PAGE_VERSION", app.slice(app.indexOf("  function trophyWatchJS("), app.indexOf("\n  }\n", app.indexOf("  function trophyWatchJS(")) + 5) + "\nreturn trophyWatchJS;"); let tb = 0, tn = 0;
  for (let w = 0; w < 6 && !tb; w++) { seed = 700 + w;
    const mk = () => ({ S: { g: { x: 1 }, level: "1", seed: 7, frame: 0, found: 0, items: Array.from({ length: 12 }, (_, i) => ({ kind: i % 3 === 0 ? "cathead" : "gem", taken: false })), coins: Array.from({ length: 9 }, () => ({ taken: false })), rainbows: Array.from({ length: 4 }, () => ({ gone: false })) }, TW: { level: null } });
    const A = mk(), B = mk(), trophyOf = S => (k, n = 1) => { const T0 = S.trophies || (S.trophies = {}); T0[k] = (T0[k] | 0) + n; };
    const js = TWJS(A.S, A.TW, trophyOf(A.S), () => "0.0.4" + (w % 2)), fx = { trophyN: (k, n) => trophyOf(B.S)(k, n) };
    for (let k = 0; k < 400; k++) { const r = rnd();
      for (const W of [A, B]) { const S = W.S; S.frame += 1; if (k % 97 === 50) S.frame -= 30; if (k % 131 === 70) S.level = S.level === "1" ? "3" : "1"; if (k === 300) S.g = null; if (k === 310) S.g = { x: 2 }; }
      const i = Math.floor(r * 12), j = Math.floor(rnd() * 9), q = Math.floor(rnd() * 4), f = rnd() < 0.2, back = rnd() < 0.1;
      for (const W of [A, B]) { const S = W.S; if (r < 0.3) S.items[i].taken = true; if (r > 0.6) S.coins[j].taken = true; if (f) S.found += 1; S.rainbows[q].gone = !back; }
      js(); JT.value.trophyWatch(fx, B.S, B.TW, "0.0.4" + (w % 2)); tn++;
      const a = JSON.stringify([A.S.trophies, A.TW]), b = JSON.stringify([B.S.trophies, B.TW]); if (a !== b) { tb++; bad++; console.log("DIFFER trophies", w, k, "\n JS " + a.slice(0, 400) + "\n HZ " + b.slice(0, 400)); break; } } }
  console.log(`${tn} steps of the save's totals: ${tb ? "DIFFER" : "all the same"}`); }
// (2026-12-05, ^ticket(978): a level's other doorways, the page's portalsStepJS against Takes.hz portalsGo: each as the vortex is, a
// told banner and on to the next, the first gone through a trip and no more)
{ const P = new Function("S", "travel", "performance", `${hyp}\n${fn("vortexStepJS")}\n${fn("portalsStepJS")}\nreturn portalsStepJS;`); let pb = 0, trips = 0;
  for (let w = 0; w < 6; w++) { seed = 500 + w; const mk = () => ({ portals: Array.from({ length: 3 }, (_, i) => ({ x: 10 + i * 4 + rnd(), y: 15 + rnd() * 2, to: String(i + 1), armed: rnd() < 0.6, told: false, arrive: { x: 1, y: 2 } })), banner: null });
    const SA = mk(); seed = 500 + w; const SB = mk(); const la = [], lb = []; let clk = 2000; const perf = { now: () => clk };
    const jsStep = P(SA, k => la.push(["travel", k]), perf), fx = { world: () => SB, now: () => clk, travelTo: k => lb.push(["travel", k]) }; seed = 900 + w;
    for (let k = 0; k < 400; k++) { const gx = 8 + rnd() * 14, gy = 14 + rnd() * 4, riding = rnd() < 0.3; jsStep(gx, gy, riding); J.value.portalsGo(fx, SB.portals, gx, gy, riding); clk += 16.7; pb++;
      const a = JSON.stringify([SA, la]), b = JSON.stringify([SB, lb]); if (a !== b) { bad++; console.log("DIFFER portals", w, k, "\n JS " + a.slice(0, 400) + "\n HZ " + b.slice(0, 400)); break; } }
    trips += la.length; }
  console.log(`${pb} steps by a level's other doorways (${trips} trips): ${bad ? "DIFFER" : "all the same"}`); }
console.log(bad ? `TAKES-CHECK: ${bad} DIFFER` : "TAKES-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
