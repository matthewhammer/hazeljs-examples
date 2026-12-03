// node/frogs-check.mjs (2026-12-02; Matthew's list: "the creatures' minds writing page objects in place"): the frogs. The page's
// own frogsStep (world/app.js, run here as it is) with its JavaScript, frogStep and frogJS, against the same function with
// world/step/Frogs.hz writing the frogs in place, on made-up rivers with lily pads riding the waves, frogs on pads and banks,
// bugs about them and a gnome wandering near and far, in and out of the water: after every step every field of every frog (its
// jump too), every bug's gone, and the die the same. No browser: Node and Hazel's library.
//   node --stack-size=984 node/frogs-check.mjs <hazel-lib.js>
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
const WW = 120, WH = 60;
const BODY = `const NN = WW * WH, VW = 40; let seedRand = 7; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const surf0 = new Int32Array(WW), shape = new Uint8Array(NN), SND = null, Q = new Map(); const S = { frame: 0, bugs: [], frogs: [], rivers: [], windNow: 0, cam: { x: 0 }, g: null };
  ${grab(/  const rand = \(\) => [^\n]*\n/)}${("var oddsHz = () => false;\n" + grab(/  const landY = [^\n]*\n/) + grab(/  const landYJS = [^\n]*\n/))}${grab(/  const viewNear = [^\n]*\n/)}${("var oddsHz = () => false;\n" + grab(/  const waterY = [^\n]*\n/) + grab(/  const waterYJS = [^\n]*\n/))}${grab(/  const WILD = [^\n]*\n/)}${grab(/  const wildCall = [^\n]*\n/)}
  ${grab(/  const frogJS = [\s\S]*?\n  };\n/)}${grab(/  const FROG_MODE = [^\n]*\n/)}${grab(/  const lilyPadsOf = [^\n]*\n/)}${grab(/  const NEW_JUMP = [^\n]*\n/)}
  const frogsHz = () => !!FGH;
  ${fn("frogStep")}${fn("frogsStep")}
  return { S, surf0, shape, frogsStep, lilyPadsOf, NEW_JUMP, die: v => { if (v !== undefined) seedRand = v; return seedRand; } };`;
const page = FGH => new Function("WW", "WH", "FGH", BODY)(WW, WH, FGH);
const pre = fs.readFileSync(new URL("step/frog-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Frogs.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Frogs", text: mod }], tail: "(frogs = Frogs.frogs)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let rs = 1; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, steps = 0, jumps = 0, swims = 0, eaten = 0, croaks = 0;
for (let w = 0; w < 4; w++) {
  const A = makeWorld(w, false), B = makeWorld(w, true);
  for (let k = 0; k < 2500; k++) {
    rs = w * 1000 + k + 1; const gx = (k % 600 < 300 ? 8 + 90 * ((k % 300) / 300) : 20 + 70 * rr()), gy = 29 + 3 * rr(), wet = rr() < 0.3, wind = (rr() - 0.5) * 3;
    for (const W of [A, B]) { W.S.frame = k; W.S.windNow = wind; W.S.cam.x = (k % 300 < 150) ? 0 : 60; }
    const now = 1000 + k * 16.7; const pn = performance.now; performance.now = () => now;
    A.frogsStep(null, gx, gy, wet); B.frogsStep(null, gx, gy, wet); performance.now = pn;
    steps++;
    const fa = JSON.stringify(A.S.frogs.map(f => [f.x, f.y, f.mode, f.face, f.wait, f.padI, f.croak, f.tongue, f.tx, f.ty, f.jump])), fb = JSON.stringify(B.S.frogs.map(f => [f.x, f.y, f.mode, f.face, f.wait, f.padI, f.croak, f.tongue, f.tx, f.ty, f.jump]));
    const ba = JSON.stringify(A.S.bugs.map(b => b.gone)), bb = JSON.stringify(B.S.bugs.map(b => b.gone));
    if (fa !== fb || ba !== bb || A.die() !== B.die()) { bad++; if (bad < 4) console.log("world", w, "step", k, fa !== fb ? "frogs differ" : ba !== bb ? "bugs differ" : "die differs", fa !== fb ? "\n JS " + fa.slice(0, 400) + "\n HZ " + fb.slice(0, 400) : ""); break; }
    for (const f of A.S.frogs) { if (f.mode === "jump") jumps++; if (f.mode === "swim") swims++; if (f.croak === k) croaks++; if (f.tongue === k) eaten++; }
    // bugs come back after a while, as the page's bugs' step does, and wander
    for (const W of [A, B]) for (const b of W.S.bugs) { if (b.gone && k - b.gone > 120) b.gone = 0; b.x += Math.sin(k / 9 + b.id) * 0.05; }
  }
}
console.log(steps, "steps,", "frog-steps jumping", jumps, "swimming", swims, "; croaks", croaks, "; bugs eaten", eaten, ":", bad ? bad + " worlds differ" : "all the same");
process.exit(bad ? 1 : 0);

function makeWorld(w, hz) {
  const W = page(hz ? { fn: J.value } : null);
  rs = 77 + w; const S = W.S;
  for (let c = 0; c < WW; c++) W.surf0[c] = 30 + Math.round(3 * Math.sin(c / 7 + w)); for (let c = 1; c < WW; c++) if (W.surf0[c] < W.surf0[c - 1] && rr() < 0.5) W.shape[W.surf0[c] * WW + c] = 1;
  S.rivers = [0, 1, 2].map(i => { const R = { x: 10 + i * 35, w: 8 + i * 3, level: 31 + i * 0.5, plants: [] };
    if (i < 2) for (let k = 0; k < 3; k++) { const pads = [...Array(2 + k % 2)].map((_, d) => ({ x: R.x + 1 + k * 2.5 + d * 0.8 })); R.plants.push({ kind: "reed" }, { kind: "lily", pads }); }
    R.lilyPads = W.lilyPadsOf(R); return R; });
  S.rivers.forEach((R, ri) => { if (R.lilyPads.length) for (let k = 0; k < 3; k++) { const p = R.lilyPads[k * 2 % R.lilyPads.length]; S.frogs.push({ R, ri, padI: R.lilyPads.indexOf(p), bank: -1, x: p.x, y: R.level, mode: "sit", face: k % 2 ? 1 : -1, wait: 20 + 40 * k, croak: -1e9, tongue: -1e9, tx: 0, ty: 0, jump: W.NEW_JUMP(), id: S.frogs.length }); }
    else S.frogs.push({ R, ri, padI: -1, bank: R.x - 0.5, x: R.x - 0.5, y: 30, mode: "sit", face: 1, wait: 50, croak: -1e9, tongue: -1e9, tx: 0, ty: 0, jump: W.NEW_JUMP(), id: S.frogs.length }); });
  for (let k = 0; k < 18; k++) S.bugs.push({ x: 10 + k * 5, y: 30, gone: 0, id: k });
  W.die(12345 + w);
  return W;
}
