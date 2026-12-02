// node/squirrels-check.mjs (2026-12-02; Matthew: "let's do the world update"): the squirrels. The page's own squirrelsStepJS,
// squirrelsHazelJS and squirrelPlacesJS (world/app.js, run here as they are, with chunk32) against world/step/Squirrels.hz: squirrels on
// trees' graphs (one tree felled), the folk's squirrel rule here writing down what it is handed and answering from it, or the page's
// squirrelsJS where the folk's rules are not built; where each is drawn as its tree sways, running, still, sitting: every call, every
// squirrel, every place and the random numbers the same both ways.
//   node --stack-size=984 node/squirrels-check.mjs <hazel-lib.js>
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
const BODY = `const log = W0.log, S = W0.S, FOLK = { calls: 0 }; let seedRand = 555;
  const folkH = () => W0.folk ? W0.rules : null, squirrelsJS = (x, y) => { log.push(["squirrelsJS", x, y]); for (const q of S.squirrels) q.f = (q.f + 0.1) % 1; };
  ${grab(/  const chunk32 = [^\n]*\n/)}
  const SQH = { fn: SQ, mode: SQ ? "act" : "js" }; const squirrelsHz = () => !!SQH.fn;
  ${grab(/  let SQUIRRELS = null;\n  const squirrelsOf = [^\n]*\n/)}${grab(/  function squirrelsStep\(\) [^\n]*\n/)}${fn("squirrelsStepJS")}
  ${grab(/  function squirrelsHazel\(h, gx, gy\) [^\n]*\n/)}${fn("squirrelsHazelJS")}${grab(/  function squirrelPlaces\(c0, c1\) [^\n]*\n/)}${fn("squirrelPlacesJS")}
  return { squirrelsStep, squirrelPlaces, seed: () => seedRand, calls: () => FOLK.calls };`;
const page = (SQ, W0) => new Function("SQ", "W0", BODY)(SQ, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Squirrels.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Squirrels", text: mod }], tail: "(step = Squirrels.step, hand = Squirrels.hand, places = Squirrels.places)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const run = SQ => {
  const log = []; let lean = 0.01;
  const tree = (k, alive) => ({ tree: { alive }, spOy: 10 + k, oy: 12 + k, spH: 6, lean: () => lean * (k + 1), graph: { pts: Array.from({ length: 40 + k * 5 }, (_, i) => [k * 10 + (i % 7) * 0.7, 20 - i * 0.3]), nb: Array.from({ length: 40 + k * 5 }, (_, i) => [i > 0 ? i - 1 : 1, i + 1]) } });
  const Hs = [tree(0, true), tree(1, true), tree(2, false), { spOy: 5, oy: 6, spH: 4, lean: () => -lean, graph: { pts: [[30, 8], [31, 7], [32, 7], [33, 8]], nb: [[1], [0, 2], [1, 3], [2]] } }];
  const S = { g: { x: 8000, y: 15000 }, frame: 0, squirrels: Hs.flatMap((H, k) => [0, 1].map(j => ({ H, at: j, to: j + 1, prev: 0, f: 0.25 * j, wait: j ? 3 : 0, sat: j === 1, acorn: false }))) };
  const rules = { folk_squirrel: (q, pts, nb, gx, gy, s) => { log.push(["folk_squirrel", JSON.stringify(q), pts.length, pts[0].length, nb.length, gx, gy, s]); const n = pts.flat().length; const r = (s * 1103515245 + 12345) % 2147483647;
    const moved = q.wait > 0 ? { at: q.at, to: q.to, f: q.f, wait: q.wait - 1 } : q.f + 0.3 >= 1 ? { at: q.to, to: (q.to + 1 + (r % 3)) % n, f: 0, wait: r % 5 === 0 ? 6 : 0 } : { at: q.at, to: q.to, f: q.f + 0.3, wait: 0 };
    return { s: r, ...moved, prev: q.at, sat: r % 4 === 0, acorn: !q.acorn && r % 9 === 0, scared: Math.abs(gx - 10) < 3, scold: r % 7 === 0 }; } };
  const W = { log, S, rules, folk: true };
  const P = page(SQ, W), out = [];
  for (let i = 0; i < 300; i++) {
    S.frame = i; lean = Math.sin(i / 9) * 0.05; if (i % 30 === 0 && S.g) S.g.x = 1000 * (i % 40); if (i % 100 === 50) W.folk = !W.folk; if (i === 200) S.g = null; if (i === 210) S.g = { x: 30000, y: 8000 };
    P.squirrelsStep();
    const pl = P.squirrelPlaces(-2 + (i % 20), 25 + (i % 15));
    out.push(JSON.stringify([S.squirrels.map(q => ({ ...q, H: undefined })), pl.map(p => ({ ...p, q: S.squirrels.indexOf(p.q) })), P.seed(), P.calls()]));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: log.length, kinds: [...new Set(log.map(e => e[0]))].sort().join(" ") };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("300 steps,", A.n, "calls (", A.kinds, "):", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
