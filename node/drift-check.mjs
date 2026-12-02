// node/drift-check.mjs (2026-12-01; Matthew: "let's go onto the 'world update' category"): the world's drift each step, the page's
// own loops in tick against world/step/Drift.hz's early and late, on made-up trees, beavers, smoke and sparks: every field the
// same after every step. No browser: Node and Hazel's library.
//   node --stack-size=8000 node/drift-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Drift.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Drift", text: mod }], tail: "(early = Drift.early, late = Drift.late, cam = Drift.cam, blow = Drift.blow, leafGo = Drift.leafGo, smokeGo = Drift.smokeGo)" });
if (!(J && J.ok && J.compiled)) { console.log("Drift.hz did not build:", JSON.stringify({ ok: J && J.ok, reason: J && J.reason, errors: (J && J.errors || []).slice(0, 5) }).slice(0, 2000)); process.exit(1); }
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
// (the page's own loops, taken from tick as they are)
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const EARLY = grab(/for \(const t of S\.trees\) if \(t\.alive && t\.grow < 1\) t\.grow = [^\n]*/), BEAV = grab(/for \(const B of S\.beavers\) B\.px \+= [^\n]*/);
const SMOKE = grab(/for \(const s of S\.smoke\) \{ s\.y -= [^\n]*/), PARTS = grab(/for \(const p of S\.parts\) \{ p\.x \+= p\.vx; [^\n]*?p\.life--; \}/);
const fnOf = name => { const i = app.indexOf(`  function ${name}(`), j = app.indexOf("\n  }\n", i); return new Function(app.slice(i, j + 4) + `\nreturn ${name};`)(); };
const camJS = fnOf("camStepJS"), leavesJS = fnOf("leavesStepJS");
// (2026-12-02) a leaf blown off a tree: the page's own lines in windStep, on the same die both ways
const SPAWN = new Function("S", "rand", "surf0", grab(/if \(Math\.abs\(S\.windNow\) > 0\.75 && rand\(\) < 0\.25 && S\.g\) \{[\s\S]*?\}\); \}/));
const surf0 = new Int32Array(400).map((_, c) => 60 + Math.round(8 * Math.sin(c / 13)));
const die = s0 => { let s = s0; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
// (2026-12-02) a house's chimney smoking: the page's own houseSmoke, its geometry a stand-in both ways share, on the same die
const SMOKE_JS = new Function("S", "VW", "rand", "houseGeom", "driftHz", app.slice(app.indexOf("  function houseSmokeJS("), app.indexOf("\n  }\n", app.indexOf("  function houseSmokeJS(")) + 4) + "\nreturn houseSmokeJS;");
const geom = st => ({ chim: [st.cx, st.cy] }), STYLES = Array.from({ length: 5 }, (_, i) => ({ cx: 0.3 + i * 0.2, cy: -2 - i * 0.3 }));
const js = new Function("S", `${EARLY}\n${BEAV.replace(/ \}$/, "")}\n${SMOKE}\n${PARTS}`);
let seed = 4242; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const world = () => ({ trees: Array.from({ length: 30 }, () => ({ alive: rnd() < 0.8, grow: rnd() < 0.3 ? 1 : rnd(), x: Math.floor(rnd() * 400), h: 3 + rnd() * 8 })), beavers: Array.from({ length: 8 }, () => ({ px: rnd() * 400, b: { x: rnd() * 40000 } })),
  smoke: Array.from({ length: 40 }, () => ({ x: rnd() * 400, y: rnd() * 100, r: 0.1 + rnd() * 0.2, life: Math.floor(rnd() * 150), drift: 0.003 + rnd() * 0.006 })), cam: { x: 0, y: 0, set: false },
  leaves: Array.from({ length: 30 }, () => ({ x: rnd() * 400, y: rnd() * 100, vy: 0.004, a: rnd() * 6, life: Math.floor(rnd() * 300), col: "#5a8f2a" })),
  parts: Array.from({ length: 60 }, () => ({ fire: rnd() < 0.2, x: rnd() * 400, y: rnd() * 100, vx: (rnd() - 0.5) * 0.1, vy: -rnd() * 0.1, life: 10 + Math.floor(rnd() * 30) })), windNow: 0, styles: STYLES, houses: Array.from({ length: 16 }, (_, i) => ({ style: i * 7 % 23, x: 20 + i * 25 + Math.floor(rnd() * 10), row: 50 + Math.floor(rnd() * 20), side: 1, small: rnd() < 0.25 })) });
let bad = 0, steps = 0;
let born = 0, puffs = 0;
for (let w = 0; w < 10; w++) { seed = 4242 + w; const A = world(); seed = 4242 + w; const B = world(); const rA = die(77 + w), rB = die(77 + w), FXB = { rand: rB, leavesList: () => B.leaves, smokeList: () => B.smoke,
    chim: style => { const st = B.styles[style % B.styles.length]; if (!st) return [0, 0, 0]; const [cx, cy] = geom(st).chim; return [cx, cy, 1]; } };
  const smokeA = SMOKE_JS(A, 30, rA, geom, () => false);
  for (let k = 0; k < 200; k++) { const wind = Math.sin(k / 17 + w) * 1.2; A.windNow = wind; B.windNow = wind;
    js(A); J.value.early(B.trees, B.beavers); J.value.late(B.smoke, wind, B.parts);
    const tx = 30 + Math.sin(k / 23 + w) * 20 + (k % 40 < 20 ? 1.2 : -1.2) - 12.5, ty = 40 + Math.cos(k / 31) * 15 - 0.45 - 7; camJS(A.cam, tx, ty); J.value.cam(B.cam, tx, ty); const gx = 200 + Math.sin(k / 29 + w) * 150; A.g = B.g = { x: gx * 1000 }; const n0 = A.leaves.length;
    A.frame = B.frame = k; A.cam = A.cam || { x: 0 }; const camX = 100 + Math.sin(k / 37 + w) * 90, cA = A.cam.x; A.cam.x = camX; const s0 = A.smoke.length; smokeA(); puffs += A.smoke.length - s0; A.cam.x = cA; J.value.smokeGo(FXB, k, camX, 30, B.houses); delete A.frame; delete B.frame;
    SPAWN(A, rA, surf0); J.value.leafGo(FXB, wind, true, gx, B.trees, B.trees.length, surf0); born += A.leaves.length - n0; delete A.g; delete B.g;
    leavesJS(A.leaves, wind); J.value.blow(B.leaves, wind); steps++;
    if (JSON.stringify(A) !== JSON.stringify(B)) { bad++; if (bad <= 2) { const ka = JSON.stringify(A), kb = JSON.stringify(B); let q = 0; while (ka[q] === kb[q]) q++; console.log("DIFFER", w, k, ka.slice(Math.max(0, q - 120), q + 80), "\n  vs  ", kb.slice(Math.max(0, q - 120), q + 80)); } break; } } }
console.log(`${steps} steps of drift both ways (trees, beavers, smoke, sparks, leaves and ${born} blown off the trees, ${puffs} puffs from the chimneys, the camera), every field compared after each: ${bad ? bad + " worlds DIFFER" : "all the same"}`);
console.log(bad ? `DRIFT-CHECK: ${bad} DIFFER` : "DRIFT-CHECK: all the same");
process.exitCode = bad ? 1 : 0;
