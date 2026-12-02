// node/dig-check.mjs (2026-12-02; Matthew: "you are unblocked for 100%"): a tile dug. The page's own digOut (world/app.js, run here
// as it is) with its JavaScript, against the same function with world/step/Dig.hz doing it by calling the page's effects (FX, its
// own lines, run here as they are): on made-up ground of every kind, with stones and gems, the gnome beside, above and below the
// tiles it digs, a sound on and off: after every dig every array (ground, behind, water, shape, stones, gems, the land's top, the
// water's wake), the works, the world's fields, the sparks, the die and every effect, in order, the same.
//   node --stack-size=984 node/dig-check.mjs <hazel-lib.js>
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
const WW = 64, WH = 48;
const BODY = `const NN = WW * WH, AIR = 0, B_DUG = 1; let seedRand = 7; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const mat = new Uint8Array(NN), bg = new Uint8Array(NN), wat = new Float32Array(NN), shape = new Uint8Array(NN), stone = new Uint8Array(NN), gem = new Uint8Array(NN), top = new Int16Array(WW);
  const PORES = new Float32Array([0, 0.45, 0.3, 0.42, 0.25, 0.18, 0.12, 0.05, 0, 0]), COLOR = ["#000", "#8a5a2b", "#b0663a", "#d8c07a", "#c49a5a", "#6a6a72", "#cfcabb", "#8d8d8d", "#777", "#7a4a20"];
  const S = { frame: 0, g: { x: 0, y: 0 }, works: new Map(), parts: [], gems: 0, found: 0, gemTotal: 5, party: null, banner: null }; const LOG = []; const workSet = (i, kind) => { S.works && S.works.set(i, kind); }; let SND = null; const words = { push: o => LOG.push(["word", o.t, o.x, o.y]) }; 
  const catHeadFound = () => {}, useRide = () => {}, powerNote = () => {}, GEMAIM = {}, BOTH_DIGGERS = {}, dirtyRootsAt = (c, r) => LOG.push(["roots", c, r]), dropStones = (c, r, v) => LOG.push(["stones", c, r, v]), 
    popWord = (t, x, y) => LOG.push(["word", t, x, y]), keep = (k, v) => LOG.push(["keep", k, v]);
  const EFH = FGH; const effectsHz = () => !!EFH, DIGS = { n: 0 };
  ${fn("gemFound")}${grab(/  const rand = \(\) => [^\n]*\n/)}${grab(/  const WAKE_FOR = [^\n]*\n/)}${grab(/  const wakeNear = [^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  const topOf = [^\n]*\n/)}
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("digOut")}
  const snd = on => { SND = on ? { cleared: () => LOG.push(["snd cleared"]), musicOn: S.frame % 2 === 0, celebrate: () => LOG.push(["snd celebrate"]), gem: () => LOG.push(["snd gem"]), dig: () => LOG.push(["snd dig"]), digFill: () => { LOG.push(["snd fill"]); return { fill: S.frame }; } } : null; };
  return { S, LOG, mat, bg, wat, shape, stone, gem, top, wakeTill, digOut, topOf, snd, die: v => { if (v !== undefined) seedRand = v; return seedRand; } };`;
const page = FGH => new Function("WW", "WH", "FGH", BODY)(WW, WH, FGH);
const pre = fs.readFileSync(new URL("step/dig-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Dig.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Dig", text: mod }], tail: "(dig = Dig.dig)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let rs = 1; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, digs = 0, gems = 0, ladders = 0;
const state = W => JSON.stringify([W.S.found, W.S.party && W.S.party.burst, W.S.banner && W.S.banner.text, Array.from(W.mat), Array.from(W.bg), Array.from(W.wat), Array.from(W.shape), Array.from(W.stone), Array.from(W.gem), Array.from(W.top), Array.from(W.wakeTill),
  [...W.S.works], W.S.gems, W.S.digSndAt ?? 0, !!W.S.minimapDirty, W.S.parts, W.S.lastFill ?? null, W.LOG, W.die()]);
for (let w = 0; w < 5; w++) {
  const A = makeWorld(w, false), B = makeWorld(w, true);
  for (let k = 0; k < 900; k++) {
    rs = w * 9973 + k + 1; const c = Math.floor(rr() * WW), r = Math.floor(rr() * WH), gc = c + Math.floor(rr() * 3) - 1, gr = rr() < 0.4 ? r + (rr() < 0.5 ? 1 : -1) : r, sound = rr() < 0.7;
    for (const W of [A, B]) { W.S.frame = k * 3; W.S.g = { x: gc * 1000 + 500, y: gr * 1000 + 1 + Math.floor(rr() * 998) }; W.snd(sound); }
    rs = w * 9973 + k + 1;
    const g0 = A.gem[r * WW + c]; A.digOut(c, r); B.digOut(c, r); digs++; if (g0) gems++;
    const a = state(A), b = state(B);
    if (a !== b) { bad++; let i = 0; while (a[i] === b[i]) i++; console.log("world", w, "dig", k, "at", c, r, "differs at char", i, "\n JS " + a.slice(Math.max(0, i - 200), i + 200) + "\n HZ " + b.slice(Math.max(0, i - 200), i + 200)); break; }
  }
  ladders += [...A.S.works.values()].filter(v => v === "ladder").length;
}
console.log(digs, "digs,", gems, "gems found,", ladders, "ladders among the works :", bad ? bad + " worlds differ" : "all the same");
process.exit(bad ? 1 : 0);

function makeWorld(w, hz) {
  const W = page(hz ? { fn: J.value } : null); rs = 101 + w;
  for (let c = 0; c < WW; c++) { const s = 10 + Math.round(3 * Math.sin(c / 4 + w)); W.top[c] = s;
    for (let r = s; r < WH; r++) { const i = r * WW + c; W.mat[i] = 1 + Math.floor(rr() * 7); W.wat[i] = rr(); if (rr() < 0.08) W.stone[i] = 1 + Math.floor(rr() * 200); if (rr() < 0.05) W.gem[i] = 1 + Math.floor(rr() * 5); if (rr() < 0.1) W.shape[i] = 1 + Math.floor(rr() * 2); if (rr() < 0.1) W.bg[i] = 1; } }
  W.die(555 + w);
  return W;
}
