// node/bunnies-check.mjs (2026-12-02; Matthew's list: "the creatures' minds writing page objects in place"): the wild bunnies. The
// page's own bunniesStep (world/app.js, run here as it is) with its JavaScript, bunnyStep and bunnyJS, against the same function
// with world/step/Bunnies.hz writing the bunnies in place, on made-up land with slopes, steps and rivers, a gnome wandering near
// and far, riding now and then: after every step every field of every bunny (its hop too) and the die the same. No browser:
// Node and Hazel's library.
//   node --stack-size=984 node/bunnies-check.mjs <hazel-lib.js>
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
const BODY = `const mountHz = () => false; const NN = WW * WH, VW = 40; let seedRand = 7; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const surf0 = new Int32Array(WW), shape = new Uint8Array(NN), SND = null, Q = new Map(); const S = { frame: 0, bunnies: [], rivers: [], cam: { x: 0 }, g: null, ride: { on: false }, mount: null };
  const frogsHz = () => !!FGH;
  ${grab(/  const rand = \(\) => [^\n]*\n/)}${("var oddsHz = () => false;\n" + grab(/  const landY = [^\n]*\n/) + grab(/  const landYJS = [^\n]*\n/))}${grab(/  const viewNear = [^\n]*\n/)}
  ${grab(/  const bunnyJS = [\s\S]*?\n  };\n/)}${grab(/  const NEW_HOP = [^\n]*\n/)}
  ${fn("bunnyStep")}${fn("bunniesStep")}
  return { S, surf0, shape, bunniesStep, NEW_HOP, die: v => { if (v !== undefined) seedRand = v; return seedRand; } };`;
const page = FGH => new Function("WW", "WH", "FGH", BODY)(WW, WH, FGH);
const pre = fs.readFileSync(new URL("step/bunny-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Bunnies.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Bunnies", text: mod }], tail: "(bunnies = Bunnies.bunnies)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let rs = 1; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, steps = 0, hops = 0, flees = 0, nibs = 0;
const fields = W => JSON.stringify(W.S.bunnies.map(b => [b.x, b.home, b.face, b.wait, b.nib, b.ear, b.flee, b.hop.on, b.hop.on ? [b.hop.x0, b.hop.x1, b.hop.y0, b.hop.y1, b.hop.t, b.hop.dur, b.hop.h] : null]));
for (let w = 0; w < 4; w++) {
  const A = makeWorld(w, false), B = makeWorld(w, true);
  for (let k = 0; k < 3000; k++) {
    rs = w * 1000 + k + 1; const gx = k % 500 < 250 ? 5 + 110 * ((k % 250) / 250) : 10 + 100 * rr(), riding = rr() < 0.15;
    for (const W of [A, B]) { W.S.frame = k; W.S.cam.x = (k % 400 < 200) ? 0 : 55; W.S.g = { x: gx * 1000, y: (W.surf0[Math.floor(gx)] - 0.5) * 1000 }; W.S.ride.on = riding; }
    A.bunniesStep(null); B.bunniesStep(null); steps++;
    const fa = fields(A), fb = fields(B);
    if (fa !== fb || A.die() !== B.die()) { bad++; console.log("world", w, "step", k, fa !== fb ? "bunnies differ" : "die differs", "\n JS " + fa.slice(0, 500) + "\n HZ " + fb.slice(0, 500)); break; }
    for (const b of A.S.bunnies) { if (b.hop.on) hops++; if (b.flee) flees++; if (b.nib > 0) nibs++; }
  }
}
console.log(steps, "steps; bunny-steps hopping", hops, "fleeing", flees, "nibbling", nibs, ":", bad ? bad + " worlds differ" : "all the same");
process.exit(bad ? 1 : 0);

function makeWorld(w, hz) {
  const W = page(hz ? { fn: J.value } : null), S = W.S; rs = 55 + w;
  for (let c = 0; c < WW; c++) W.surf0[c] = 30 + Math.round(2 * Math.sin(c / 6 + w)) + (c % 23 === 0 ? 2 : 0);
  for (let c = 1; c < WW; c++) if (W.surf0[c] !== W.surf0[c - 1] && rr() < 0.5) W.shape[W.surf0[c] * WW + c] = 1;
  S.rivers = [{ x: 30 + w, w: 5 }, { x: 80, w: 3 + w }];
  for (let k = 0; k < 9; k++) { const x = 8 + k * 12 + Math.floor(rr() * 4) + 0.5; S.bunnies.push({ x, home: x, face: k % 2 ? 1 : -1, hop: W.NEW_HOP(), flee: false, wait: Math.floor(rr() * 200), nib: 0, ear: 0, id: k }); }
  W.die(999 + w);
  return W;
}
