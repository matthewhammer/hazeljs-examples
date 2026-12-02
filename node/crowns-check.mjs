// node/crowns-check.mjs (2026-12-02; Matthew: "I'd also like to handle 'making the world' at nearest to 100% as possible too"): the
// big trees' crowns as the world knows them. The page's own buildTreeMask and treeGraph (world/app.js, run here as they are, with
// its growLimbs, tallCrown and greatCrown) against world/make/Crowns.hz's mask, greatGraph and tallGraph, on made-up great and
// tall trees over made-up ground: every tile of the climbing mask, every point of the squirrels' ways (to the bit) and every link
// (in order) the same. No browser: Node and Hazel's library.
//   node --stack-size=984 node/crowns-check.mjs <hazel-lib.js>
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
const WW = 160, WH = 90, NN = WW * WH;
const PAGE = new Function("WW", "WH", "NN", `const AIR = 0; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const mat = new Uint8Array(NN), treeMask = new Uint8Array(NN), surf0 = new Int32Array(WW); const S = { greats: [], trees: [] }; const makeHz = () => false, MKH = {};
  ${grab(/  const seededR = [^\n]*\n/)}${grab(/  const hyp = [^\n]*\n/)}${grab(/  const atan2h = [^\n]*\n/)}${grab(/  const cubicAt = [^\n]*\n/)}${grab(/  const cubicTan = [^\n]*\n/)}
  ${fn("growLimbs")}${fn("tallCrown")}${fn("greatCrown")}${fn("buildTreeMask")}${fn("treeGraph")}${grab(/  function crownBox\(L, m\) [^\n]*\n[^\n]*\n/)}${grab(/  const tallBoxJS = [^\n]*\n/)}
  return { mat, treeMask, surf0, S, buildTreeMask, treeGraph, tallCrown, greatCrown, tallBoxJS, greatBoxJS };`)(WW, WH, NN);
const pre = fs.readFileSync(new URL("make/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("make/Crowns.hz", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("); const preambleFor = new Function("return " + app.slice(k0, app.indexOf("\n  }\n", k0) + 4).trim())();
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Crowns", text: mod }], tail: "(mask = Crowns.mask, greatGraph = Crowns.greatGraph, tallGraph = Crowns.tallGraph, greatBox = Crowns.greatBox, tallBox = Crowns.tallBox)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const H = J.value, DEG = new Int32Array(8192);
// made-up worlds: ground at a wavy height, some rock poking into the air, great trees with limbs under platforms, tall trees
let bad = 0, checks = 0;
const rnd = s => { let x = s; return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; };
for (let w = 0; w < 6; w++) {
  const r = rnd(w * 7 + 3), P = PAGE;
  for (let c = 0; c < WW; c++) P.surf0[c] = 50 + Math.round(6 * Math.sin(c / 9 + w));
  P.mat.fill(0); for (let c = 0; c < WW; c++) for (let y = P.surf0[c]; y < WH; y++) P.mat[y * WW + c] = 1;
  for (let k = 0; k < 40; k++) P.mat[Math.floor(r() * NN)] = 1 + Math.floor(r() * 7);
  P.S.greats = [...Array(2 + w % 2)].map((_, i) => { const x = 20 + i * 55 + Math.floor(r() * 10), half = 1 + Math.floor(r() * 2), h = 22 + Math.floor(r() * 12);
    return { x, foot: P.surf0[x], half, h, v: Math.floor(r() * 1000), limbs: [...Array(1 + Math.floor(r() * 3))].map((_, j) => ({ y: 6 + j * 5 + Math.floor(r() * 3), side: j % 2 ? 1 : -1, len: 2 + Math.floor(r() * 3) })) }; });
  P.S.trees = [...Array(5)].map((_, i) => ({ x: 8 + i * 30 + Math.floor(r() * 8), h: 6 + r() * 6, seed: Math.floor(r() * 5000), tall: i % 4 !== 3 }));
  P.buildTreeMask(); const jsMask = P.treeMask.slice();
  const hzMask = new Uint8Array(NN).fill(7);
  const gs = P.S.greats.map(G => ({ x: G.x, foot: G.foot, half: G.half, h: G.h, v: G.v, limbs: G.limbs.map(l => ({ y: l.y, side: l.side, len: l.len })) }));
  const ts = P.S.trees.filter(t => t.tall).map(t => ({ x: t.x, base: P.surf0[t.x], h: t.h, seed: t.seed }));
  H.mask(Math.PI, WW, WH, P.mat, hzMask, gs, ts);
  let md = 0, on = 0; for (let i = 0; i < NN; i++) { if (jsMask[i] !== hzMask[i]) md++; on += jsMask[i]; }
  checks++; if (md) { bad++; console.log("world", w, "mask differs in", md, "tiles"); }
  const same = (A, Bg, what) => { const B = { pts: Bg.pts.map(p => [p.x, p.y]), nb: A.pts.map(() => []) }; Bg.links.forEach(k => { B.nb[k.a].push(k.b); B.nb[k.b].push(k.a); });
    Bg.pts.forEach((p, i) => { if (p.i !== i) throw new Error("numbering " + what); });
    const d = A.pts.length !== B.pts.length ? "points " + A.pts.length + " vs " + B.pts.length : A.pts.some((p, i) => !Object.is(p[0], B.pts[i][0]) || !Object.is(p[1], B.pts[i][1])) ? "a point" : JSON.stringify(A.nb) !== JSON.stringify(B.nb) ? "the links" : "";
    checks++; if (d) { bad++; console.log("world", w, what, "differs:", d); } return A.pts.length; };
  let np = 0;
  for (const G of P.S.greats) { const C = P.greatCrown(G, 1), topY = -G.h * 0.74;
    C.segs.push({ P: [[0, -0.1], [0.15, topY * 0.33], [-0.1, topY * 0.66], [0, topY + 0.4]], w0: 3, w1: 1 }, { P: [[-4.5, 0], [-1.5, 0], [1.5, 0], [4.5, 0]], w0: 2.5, w1: 2.5 });
    np += same(P.treeGraph(C.segs, G.x + 0.5, G.foot), H.greatGraph(Math.PI, gs[P.S.greats.indexOf(G)], DEG), "great " + G.x); }
  for (const t of P.S.trees.filter(t => t.tall)) { const C = P.tallCrown(t, t.h * 1.45, 1); C.segs.push({ P: [[-3, 0], [-1, 0], [1, 0], [3, 0]], w0: 0.5, w1: 0.5 });
    np += same(P.treeGraph(C.segs, t.x + 0.5, P.surf0[t.x]), H.tallGraph(Math.PI, { x: t.x, base: P.surf0[t.x], h: t.h, seed: t.seed }, DEG), "tall " + t.x); }
  console.log("world", w, ":", on, "climbable tiles,", np, "points on the ways");
}
// (2026-12-02: the pictures' boxes, greatBox and tallBox, against the page's crownBox over its crowns)
{ let boxes = 0; for (let k = 0; k < 120; k++) { const G = { h: 18 + (k % 9) * 3, half: 1 + (k % 2), v: k * 37, kind: 30 + (k % 2), limbs: Array.from({ length: 1 + k % 4 }, (_, j) => ({ y: 5 + j * 4 + (k % 3), side: (j + k) % 2 ? 1 : -1, len: 3 + (j * 7 + k) % 6, house: -1 })) };
    const t = { h: 6 + (k % 11), seed: k * 13, tall: true };
    for (const [a, b] of [[PAGE.greatBoxJS(G), H.greatBox(Math.PI, G.h, G.half, G.v, G.limbs)], [PAGE.tallBoxJS(t), H.tallBox(Math.PI, t.h * 1.45, t.seed)]]) {
      checks++; boxes++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; if (bad < 4) console.log("box differs:", JSON.stringify(a), JSON.stringify(b)); } } }
  console.log(boxes, "pictures' boxes, great trees' and tall trees'"); }
console.log(bad ? bad + " of " + checks + " differ" : "all " + checks + " the same");
process.exit(bad ? 1 : 0);
