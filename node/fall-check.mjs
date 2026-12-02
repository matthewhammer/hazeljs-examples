// node/fall-check.mjs (2026-12-02, the world's update): a fallen tree's limbs and pieces. The page's own fallenOf (world/app.js,
// run here as it is, with its growLimbs and leafyFrame) against world/step/Fall.hz's fallen, for trees of every kind, height and
// seed: every limb to the bit (its curve, widths, level, seed, the limb it grows from) and every piece in order the same.
// No browser: Node and Hazel's library.
//   node --stack-size=984 node/fall-check.mjs <hazel-lib.js>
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
const k1 = app.indexOf("  const TREE_LOOK = "), TREE_LOOK = app.slice(k1, app.indexOf("};\n", k1) + 3);
const PAGE = new Function(`const takesHz = () => false;   // (fallenOf's Hazel branch, step/Fall.hz, is what this check compares against: here, the JavaScript)
  ${grab(/  const seededR = [^\n]*\n/)}${grab(/  const atan2h = [^\n]*\n/)}${grab(/  const cubicAt = [^\n]*\n/)}${grab(/  const cubicTan = [^\n]*\n/)}${TREE_LOOK}
  ${fn("growLimbs")}${fn("leafyFrame")}${fn("fallenOf")}
  return { fallenOf };`)();
const pre = fs.readFileSync(new URL("step/fall-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Fall.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Fall", text: mod }], tail: "(fallen = Fall.fallen)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const same = (a, b) => Object.is(a, b) || (a === 0 && b === 0);
let bad = 0, n = 0, limbs = 0, pieces = 0;
for (const kind of [0, 1, 2, 3, 4, 5]) for (let s = 0; s < 40; s++) {
  const t = { kind, h: 4 + ((s * 37) % 90) / 10, seed: 1 + s * 7919 % 100000 };
  const A = PAGE.fallenOf(t), B = J.value.fallen(Math.PI, kind, t.h, t.seed);
  const segsB = B.segs.map(g => ({ P: [[g.x0, g.y0], [g.x1, g.y1], [g.x2, g.y2], [g.x3, g.y3]], w0: g.w0, w1: g.w1, lvl: g.lvl, k: g.k, parent: g.parent }));
  const piecesB = B.pieces.map(p => p.to >= 0 ? { i: p.i, to: p.to } : { i: p.i });
  let d = "";
  if (A.segs.length !== segsB.length) d = "limbs " + A.segs.length + " vs " + segsB.length;
  else A.segs.forEach((a, i) => { const b = segsB[i]; if (d) return;
    if (!a.P.every((p, j) => same(p[0], b.P[j][0]) && same(p[1], b.P[j][1]))) d = "limb " + i + " curve";
    else for (const f of ["w0", "w1", "lvl", "k", "parent"]) if (!same(a[f], b[f])) { d = "limb " + i + " " + f + ": " + a[f] + " vs " + b[f]; break; } });
  if (!d && JSON.stringify(A.pieces) !== JSON.stringify(piecesB)) d = "pieces";
  n++; limbs += A.segs.length; pieces += A.pieces.length;
  if (d) { bad++; if (bad < 6) console.log("kind", kind, "seed", t.seed, "h", t.h, ":", d); }
}
console.log(n, "trees,", limbs, "limbs,", pieces, "pieces:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
