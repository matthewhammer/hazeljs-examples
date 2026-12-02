// node/pickups-check.mjs (2026-12-02; Matthew: "you are unblocked for 100%"): picking things up. The page's own pickupsNow
// (world/app.js, run here as it is) with its JavaScript rule (pickupJS), against the same function with world/step/Pickups.hz
// doing it by calling the page's effects (FX, its own lines): things of every kind and hearts lying about made-up ground, loose
// gems, the gnome walking among them: after every step every thing and heart, the gnome's gear, the counts and every effect, in
// order, the same.
//   node --stack-size=984 node/pickups-check.mjs <hazel-lib.js>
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
const WW = 64, WH = 40, KINDS = ["climb", "gear", "carrot", "carpet", "tail", "finder", "cathead", "jelly", "shoes", "flippers", "climber", "good", "super"];
const BODY = `const NN = WW * WH, AIR = 0; let seedRand = 7; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, Q = new Map();
  const mat = new Uint8Array(NN), gem = new Uint8Array(NN), top = new Int16Array(WW);
  const S = { g: { x: 0, y: 0 }, items: [], heartItems: [], hearts: 3, carrots: 0, gems: 0, carpet: {}, tail: {}, jelly: {}, works: new Map(), parts: [], found: 0, gemTotal: 5, party: null, banner: null }; const LOG = []; const workSet = (i, kind) => { S.works && S.works.set(i, kind); }; let SND = null; const words = { push: o => LOG.push(["word", o.t, o.x, o.y]) }; 
  const H = () => null, dirtyRootsAt = () => {}, dropStones = () => {},  popWord = (t, x, y) => LOG.push(["word", t, x, y]), keep = (k, v) => LOG.push(["keep", k, v]),
    useRide = k => LOG.push(["ride", k]), powerNote = (k, o) => LOG.push(["note", k, o ? o.label : null]);
  const EFH = FGH; const effectsHz = () => !!EFH;
  ${fn("gemFound")}${fn("catHeadFound")}${grab(/  const CAT_TAIL = [^\n]*\n/)}${grab(/  const rand = \(\) => [^\n]*\n/)}${grab(/  const pickupJS = [\s\S]*?\n  };\n/)}${grab(/  const BOTH_DIGGERS = [^\n]*\n/)}${grab(/  const GEMAIM = [^\n]*\n/)}
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("pickupsNow")}
  SND = { gem: () => LOG.push(["snd gem"]) };
  return { S, LOG, mat, gem, GEMAIM, pickupsNow };`;
const page = FGH => new Function("WW", "WH", "FGH", BODY)(WW, WH, FGH);
const pre = fs.readFileSync(new URL("step/dig-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Pickups.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Pickups", text: mod }], tail: "(pickups = Pickups.pickups)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let rs = 1; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, steps = 0, taken = 0, hearts = 0, loose = 0, notes = 0;
const state = W => JSON.stringify([!!W.S.tail.have, W.S.found, W.S.party && W.S.party.burst, W.S.banner && W.S.banner.text, W.S.items, W.S.heartItems, W.S.g, W.S.hearts, W.S.carrots, W.S.gems, W.S.carpet, W.S.tail, W.S.jelly, W.GEMAIM.at, Array.from(W.gem), W.LOG]);
for (let w = 0; w < 6; w++) {
  const A = makeWorld(w, false), B = makeWorld(w, true);
  for (let k = 0; k < 1500; k++) {
    rs = w * 7717 + k + 1; const x = 1000 + Math.floor(rr() * (WW - 2) * 1000), y = 6000 + Math.floor(rr() * 30000);
    for (const W of [A, B]) { W.S.g = { ...W.S.g, x, y }; if (k % 300 === 299) { W.S.hearts = Math.max(1, W.S.hearts - 2); for (const h of W.S.heartItems) h.taken = false; } }
    const g0 = A.gem.reduce((n, v) => n + (v ? 1 : 0), 0);
    A.pickupsNow(); B.pickupsNow(); steps++;
    if (A.gem.reduce((n, v) => n + (v ? 1 : 0), 0) < g0) loose++;
    const a = state(A), b = state(B);
    if (a !== b) { bad++; let i = 0; while (a[i] === b[i]) i++; console.log("world", w, "step", k, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 250), i + 150) + "\n HZ " + b.slice(Math.max(0, i - 250), i + 150)); break; }
  }
  notes += A.LOG.filter(e => e[0] === "note" && e[1] === "tail").length; taken += A.S.items.filter(t => t.taken).length; hearts += A.LOG.filter(e => e[0] === "word" && e[1] !== "💎").length;
}
console.log(steps, "steps;", taken, "things taken (", notes, "cat-tail notes),", hearts, "hearts back,", loose, "loose gems :", bad ? bad + " worlds differ" : "all the same");
process.exit(bad ? 1 : 0);

function makeWorld(w, hz) {
  const W = page(hz ? { fn: J.value } : null); rs = 71 + w;
  for (let i = 0; i < WW * WH; i++) { W.mat[i] = rr() < 0.5 ? 0 : 1 + Math.floor(rr() * 6); if (rr() < 0.03) W.gem[i] = 1 + Math.floor(rr() * 5); }
  for (let k = 0; k < 160; k++) W.S.items.push({ kind: KINDS[k % KINDS.length], x: 1 + rr() * (WW - 2), y: 6 + rr() * 30, taken: false });
  for (let k = 0; k < 40; k++) W.S.heartItems.push({ x: 1 + rr() * (WW - 2), y: 6 + rr() * 30, taken: false });
  W.S.catNeed = 1 + (w % 3); if (w % 2) W.S.tail.have = true;   // (2026-12-02: the cat heads' last one reached, with the tail had already or not)
  return W;
}
