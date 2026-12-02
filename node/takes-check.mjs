// node/takes-check.mjs (2026-12-01; Matthew: "let's go onto the 'world update' category"): the coins and rainbow clouds a step
// takes, the page's own coinsStepJS and rainbowsStepJS against world/step/Takes.hz's coins and rainbows, on made-up coins, clouds,
// gnome paths and cameras: every field the same after every step. No browser: Node and Hazel's library.
//   node --stack-size=8000 node/takes-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Takes.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Takes", text: mod }], tail: "(coins = Takes.coins, rainbows = Takes.rainbows)" });
if (!(J && J.ok && J.compiled)) { console.log("Takes.hz did not build:", JSON.stringify({ ok: J && J.ok, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
// (the page's own functions, taken as they are)
const fn = name => { const i = app.indexOf(`  function ${name}(`); if (i < 0) throw new Error("not in app.js: " + name); const j = app.indexOf("\n  }\n", i); return app.slice(i, j + 4); };
const js = new Function(`${fn("coinsStepJS")}\n${fn("rainbowsStepJS")}\nreturn { coins: coinsStepJS, rainbows: rainbowsStepJS };`)();
let seed = 777; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const world = () => ({ coins: Array.from({ length: 50 }, () => ({ x: rnd() * 60, y: 10 + rnd() * 20, taken: rnd() < 0.1, at: 0, ph: rnd() * 6 })),
  rainbows: Array.from({ length: 12 }, (_, k) => ({ k, x: rnd() * 60, y: 10 + rnd() * 20, w: 3 + Math.floor(rnd() * 6), gone: rnd() < 0.3, back: Math.floor(rnd() * 600) })) });
let bad = 0, steps = 0, took = 0, burst = 0, back = 0;
for (let w = 0; w < 12; w++) { seed = 777 + w; const A = world(); seed = 777 + w; const B = world(); seed = 99 + w;
  let gx = rnd() * 60, gy = 10 + rnd() * 20, cx = rnd() * 40, cy = rnd() * 20;
  for (let k = 0; k < 900; k++) { gx += (rnd() - 0.45) * 0.4; gy += (rnd() - 0.5) * 0.3; if (k % 50 === 0) { cx = rnd() * 60 - 10; cy = rnd() * 30 - 5; }
    const now = 1000 + k * 16.7 + rnd(), v = { touching: rnd() < 0.9, gx, gy: gy - 0.5, frame: k * 3, back: 300, camSet: rnd() < 0.95, cx, cy, vw: 25 + w, vh: 14 + w / 2 };
    const g0 = A.rainbows.filter(R => R.gone).length, t0 = A.coins.filter(C => C.taken).length;
    js.coins(A.coins, gx, gy - 0.55, now); js.rainbows(v, A.rainbows);
    J.value.coins(B.coins, gx, gy - 0.55, now); J.value.rainbows(v, B.rainbows); steps++;
    took += A.coins.filter(C => C.taken).length - t0; const g1 = A.rainbows.filter(R => R.gone).length; if (g1 > g0) burst += g1 - g0; else back += g0 - g1;
    if (JSON.stringify(A) !== JSON.stringify(B)) { bad++; if (bad <= 2) { const ka = JSON.stringify(A), kb = JSON.stringify(B); let q = 0; while (ka[q] === kb[q]) q++; console.log("DIFFER", w, k, ka.slice(Math.max(0, q - 120), q + 80), "\n  vs  ", kb.slice(Math.max(0, q - 120), q + 80)); } break; } } }
console.log(`${steps} steps both ways (${took} coins taken, rainbows: ${burst} burst, ${back} back), every field compared after each: ${bad ? bad + " worlds DIFFER" : "all the same"}`);
console.log(bad ? `TAKES-CHECK: ${bad} DIFFER` : "TAKES-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
