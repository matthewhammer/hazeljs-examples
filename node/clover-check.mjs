// node/clover-check.mjs (2026-12-02, the update toward 100%): Clover's way to dry land. The page's own dryLandJS (world/app.js, run
// here as it is) against world/step/Clover.hz dry over the page's buffers (dryLand): made-up worlds of caves, water, platforms,
// bridges, hatches and boulders, from many places in and out of the water: every way the same, point for point (or none both
// ways), and Hazel's from buffer left as it found it (every tile unseen).
//   node --stack-size=984 node/clover-check.mjs <hazel-lib.js>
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
const BODY = `const WW = 120, WH = 70, NN = WW * WH; const { mat, fix, wat } = W0; const S = { boulders: W0.boulders };
  ${grab(/  const AIR = 0, [^\n]*\n/)}${grab(/  const F_LADDER = 1, [^\n]*\n/)}${grab(/  const inside = [^\n]*\n/)}
  const at = (c, r) => r * WW + c;
  ${("var oddsHz = () => false;\n" + grab(/  const boulderAt = [^\n]*\n/) + grab(/  const boulderAtJS = [^\n]*\n/))}${grab(/  const floorAt = [^\n]*\n/)}
  const CLH = { fn: CH, mode: CH ? "act" : "js" }; const cloverHz = () => !!CLH.fn; let DRY = null;
  ${fn("dryLandJS")}${fn("dryLand")}
  return { dryLand, dry: () => DRY };`;
const page = (CH, W0) => new Function("CH", "W0", BODY)(CH, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Clover.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Clover", text: mod }], tail: "(dry = Clover.dry)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const WW = 120, WH = 70, NN = WW * WH;
let bad = 0, n = 0, found = 0, none = 0, longest = 0;
for (let w = 0; w < 24; w++) {
  const mat = new Uint8Array(NN).fill(1), fix = new Uint8Array(NN), wat = new Float32Array(NN), boulders = [];
  const land = 20 + Math.floor(rnd() * 10);
  for (let r = 0; r < land; r++) for (let c = 0; c < WW; c++) mat[r * WW + c] = 0;   // (the sky)
  for (let k = 0; k < 18; k++) { const cx = Math.floor(rnd() * WW), cy = land + Math.floor(rnd() * (WH - land - 4)), rw = 3 + Math.floor(rnd() * 14), rh = 2 + Math.floor(rnd() * 6);   // (caves)
    for (let r = cy; r < Math.min(WH, cy + rh); r++) for (let c = cx; c < Math.min(WW, cx + rw); c++) mat[r * WW + c] = 0; }
  for (let k = 0; k < 10; k++) { const cx = Math.floor(rnd() * WW), cy = land + Math.floor(rnd() * (WH - land)), len = 5 + Math.floor(rnd() * 30);   // (passages)
    for (let j = 0; j < len; j++) { const c = Math.max(0, Math.min(WW - 1, cx + (k % 2 ? j : 0))), r = Math.max(0, Math.min(WH - 1, cy + (k % 2 ? 0 : j))); mat[r * WW + c] = 0; } }
  for (let i = 0; i < NN; i++) if (mat[i] === 0) { const r = Math.floor(i / WW); if (r > land - 6 + (w % 5) && rnd() < 0.9) wat[i] = rnd() < 0.85 ? 0.5 + rnd() * 0.5 : rnd() * 0.5; }   // (water, deep and shallow)
  for (let k = 0; k < 40; k++) { const i = Math.floor(rnd() * NN); if (mat[i] === 0) fix[i] = [2, 4, 5, 1, 3][k % 5]; }   // (platforms, bridges, hatches, ladders, stairs)
  for (let k = 0; k < 12; k++) { const c = Math.floor(rnd() * WW), r = Math.floor(rnd() * WH); if (mat[r * WW + c] === 0) boulders.push({ c, r, falling: k % 3 === 0, oy: k % 2 ? 0.3 : 0 }); }
  const W0 = { mat, fix, wat, boulders }, A = page(null, W0), B = page(J.value, W0);
  for (let k = 0; k < 40; k++) {
    let x = Math.floor(rnd() * WW * 1000), y = Math.floor(rnd() * WH * 1000) + 1;
    if (k % 2 === 0) { const wet = []; for (let i = 0; i < NN; i++) if (wat[i] >= 0.5) wet.push(i); if (wet.length) { const i = wet[Math.floor(rnd() * wet.length)]; x = (i % WW) * 1000 + 300 + Math.floor(rnd() * 400); y = (Math.floor(i / WW) + 1) * 1000 - Math.floor(rnd() * 600); } }
    if (k === 39) { x = -500; y = 1000; }   // (outside the world)
    const a = A.dryLand(x, y), b = B.dryLand(x, y); n++;
    if (a) { found++; longest = Math.max(longest, a.length); } else none++;
    const D = B.dry(); if (D && !D.from.every(v => v === -2)) { bad++; console.log("world", w, "from", x, y, ": Hazel left its from buffer marked"); }
    if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; if (bad < 4) console.log("world", w, "from", x, y, "\n JS", JSON.stringify(a), "\n HZ", JSON.stringify(b)); }
  }
}
console.log(n, "looks for dry land in 24 worlds:", found, "ways (the longest", longest, "hops),", none, "none;", bad ? bad + " differ" : "all the same");
process.exit(bad || !found || !none ? 1 : 0);
