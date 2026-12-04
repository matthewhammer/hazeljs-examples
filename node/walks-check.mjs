// node/walks-check.mjs (2026-12-02; Matthew's list: "the creatures' minds writing page objects in place"): the villagers' walks.
// The page's own villagersStep (world/app.js, run here as it is) with its JavaScript, villagerMove, against the same function with
// world/step/Villagers.hz writing the villagers in place, on made-up land with slopes, villagers in rooms and on the land, some
// with jobs, a gnome walking by and now and then one of them talking: after every step every field of every villager and the die
// the same. Each villager's span (the page's villagerReach, which reads the rooms) is made up here, the same for both.
//   node --stack-size=984 node/walks-check.mjs <hazel-lib.js>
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
const BODY = `const catFours = () => false; const NN = WW * WH, VW = 40; let seedRand = 7; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const surf0 = new Int32Array(WW), shape = new Uint8Array(NN); const S = { frame: 0, villagers: [], cam: { x: 0 }, g: null, talk: null };
  const villageHz = () => false; const frogsHz = () => !!FGH, folkH = () => null, villagerAway = v => false, villagerReach = v => [v.x - 2 - (v.id % 3), v.x + 1.5 + (v.id % 4) * 0.7];
  ${grab(/  const rand = \(\) => [^\n]*\n/)}${("var oddsHz = () => false;\n" + grab(/  const landY = [^\n]*\n/) + grab(/  const landYJS = [^\n]*\n/))}${grab(/  const ACT = [^\n]*\n/)}
  ${fn("villagerInit")}${fn("villagerMove")}${fn("villagersStep")}
  return { S, surf0, shape, villagersStep, die: v => { if (v !== undefined) seedRand = v; return seedRand; } };`;
const page = FGH => new Function("WW", "WH", "FGH", BODY)(WW, WH, FGH);
const pre = fs.readFileSync(new URL("step/villager-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Villagers.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Villagers", text: mod }], tail: "(villagers = Villagers.villagers)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let rs = 1; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, steps = 0, walks = 0, busy = 0, talks = 0;
const fields = W => JSON.stringify(W.S.villagers.map(v => [v.x, v.y, v.face, v.mode, v.timer, v.to, v.step, v.busy, v.onLand, v.ra, v.rb, v.fresh, v.act ?? null, !!v.reach]));
for (let w = 0; w < 4; w++) {
  const A = makeWorld(w, false), B = makeWorld(w, true);
  for (let k = 0; k < 4000; k++) {
    rs = w * 7919 + k + 1; const gx = 5 + 110 * ((k % 800) / 800), gy = 30 + 3 * rr(), talker = rr() < 0.3 ? Math.floor(rr() * 12) : -1;
    for (const W of [A, B]) { W.S.frame = k * 7 + 1; W.S.cam.x = (k % 600 < 300) ? 0 : 60; W.S.g = { x: gx * 1000, y: gy * 1000, vx: 100 };
      W.S.talk = talker >= 0 ? { v: W.S.villagers[talker], until: 1e9, speaking: true } : null; }
    A.villagersStep({}); B.villagersStep({}); steps++;
    const fa = fields(A), fb = fields(B);
    if (fa !== fb || A.die() !== B.die()) { bad++; console.log("world", w, "step", k, fa !== fb ? "villagers differ" : "die differs", "\n JS " + fa.slice(0, 600) + "\n HZ " + fb.slice(0, 600)); break; }
    for (const v of A.S.villagers) { if (v.mode === "walk") walks++; if (v.mode === "busy") busy++; } if (talker >= 0) talks++;
  }
}
console.log(steps, "steps; villager-steps walking", walks, "busy", busy, "; steps with one talking", talks, ":", bad ? bad + " worlds differ" : "all the same");
process.exit(bad ? 1 : 0);

function makeWorld(w, hz) {
  const W = page(hz ? { fn: J.value } : null), S = W.S; rs = 31 + w;
  for (let c = 0; c < WW; c++) W.surf0[c] = 30 + Math.round(2 * Math.sin(c / 5 + w)); for (let c = 1; c < WW; c++) if (W.surf0[c] !== W.surf0[c - 1] && rr() < 0.5) W.shape[W.surf0[c] * WW + c] = 1;
  for (let k = 0; k < 12; k++) { const where = k % 4, x = 6 + k * 9 + rr() * 3, room = where === 0 ? { kind: k % 13 } : undefined;
    const v = { id: k, kind: k % 3, where, x, y: where === 1 || where === 3 ? W.surf0[Math.floor(x)] : 40, n: 0, nextAt: 0, face: k % 2 ? 1 : -1, mode: "stand" }; if (room) v.room = room; S.villagers.push(v); }
  W.die(4242 + w);
  return W;
}
