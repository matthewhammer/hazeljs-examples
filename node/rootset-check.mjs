// node/rootset-check.mjs (2026-12-02, the making toward 100%): roots set in the ground. The page's own rootSetJS (world/app.js, run here
// as it is) against world/make/Roots.hz rootSet (the page's rootSet handing it the rules' lines): made-up ground and the rules' lines a
// stand-in gives both ways (widths tied on purpose, for the sort's order), trees' roots and mushrooms' threads, growing now and not,
// near the world's edges: the sets kept (their lines packed, their reach), every rooted tile and every patch marked to paint again, the same.
//   node --stack-size=984 node/rootset-check.mjs <hazel-lib.js>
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
const WW = 120, WH = 60, NN = WW * WH;
const BODY = `const WW = ${WW}, WH = ${WH}, NN = WW * WH; const { mat, root, PORES, S, log } = W0;
  const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const dirtyRootsX = (x0, x1) => log.push(["dirty", x0, x1]);
  const MKH = { fn: RH ? { rootSet: RH.rootSet } : null }; const makeHz = () => !!MKH.fn;
  ${grab(/  let ROOTD = null;\n  const rootsOf = [^\n]*\n/)}${fn("rootSet")}${fn("rootSetJS")}
  return { rootSet };`;
const page = (RH, W0) => new Function("RH", "W0", BODY)(RH, W0);
const pre = fs.readFileSync(new URL("make/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("make/Roots.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Roots", text: mod }], tail: "(rootSet = Roots.rootSet)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const lineSet = (xm, row, n, seed) => { let s = seed + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, (_, i) => ({ x0: xm + (r() - 0.5) * 900, y0: row * 100 + r() * 300, x1: xm + (r() - 0.5) * 1600, y1: row * 100 + 200 + r() * 900, w: [3, 6, 10, 10, 14, 6][(i + seed) % 6] })); };
const h = { roots: (xm, row, k, seed) => lineSet(xm, row, 5 + (k % 9), seed), threads: (xm, row, seed) => lineSet(xm, row, 4 + (seed % 5), seed + 7) };
let bad = 0, n = 0, rooted = 0, lines = 0;
for (let w = 0; w < 30; w++) {
  const world = () => { const mat = new Uint8Array(NN), root = new Uint8Array(NN), PORES = new Float32Array(10);
    for (let k = 1; k < 10; k++) PORES[k] = k % 3 ? 0.2 * k : 0; for (let r = 20; r < WH; r++) for (let c = 0; c < WW; c++) mat[r * WW + c] = 1 + ((c * 7 + r * 3 + w) % 9);
    for (let i = 0; i < NN; i += 13) root[i] = i % 4; return { mat, root, PORES, S: { rootSets: [], threadSets: [] }, log: [] }; };
  const Wa = world(), Wb = world(), A = page(null, Wa), B = page(J.value, Wb);
  for (let k = 0; k < 12; k++) {
    const t = k % 4 === 3 ? { x: (w * 13 + k * 17) % WW, row: 21 + k % 5, seed: w * 31 + k, kind: "shroom" } : { x: k === 0 ? 0 : k === 1 ? WW - 1 : (w * 11 + k * 19) % WW, row: 20 + k % 6, k: 70 + k * 9, seed: w * 29 + k };
    const grow = (k + w) % 3 !== 0; A.rootSet(h, t, grow); B.rootSet(h, t, grow); n++; }
  const st = W => JSON.stringify([W.S.rootSets.map(s => [s.tx, s.x0, s.x1, Array.from(s.lines)]), W.S.threadSets.map(s => [s.tx, s.x0, s.x1, Array.from(s.lines)]), W.log]);
  const ra = Array.from(Wa.root).join(""), rb = Array.from(Wb.root).join("");
  rooted += Wa.root.reduce((a, v) => a + v, 0); lines += Wa.S.rootSets.reduce((a, s) => a + s.lines.length / 5, 0) + Wa.S.threadSets.reduce((a, s) => a + s.lines.length / 5, 0);
  if (st(Wa) !== st(Wb) || ra !== rb) { bad++; if (bad < 4) { const a = st(Wa) + ra, b = st(Wb) + rb; let i = 0; while (a[i] === b[i]) i++; console.log("world", w, "differs at", i, "\n JS " + a.slice(Math.max(0, i - 200), i + 200) + "\n HZ " + b.slice(Math.max(0, i - 200), i + 200)); } }
}
console.log(n, "sets of roots and threads,", lines, "lines packed, the ground", rooted, "rooted in all:", bad ? bad + " worlds differ" : "all the same");
process.exit(bad ? 1 : 0);
