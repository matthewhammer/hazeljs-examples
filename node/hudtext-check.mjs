// node/hudtext-check.mjs (2026-12-03, ^ticket(947)): the HUD's words, the page's cellWordsJS (world/app.js, run here as it is, with its
// dispatcher and its table) against world/draw/HudText.hz's cellWords, built as the page builds it, on a made-up world of 40 x 30 tiles
// (every ground, water from none to full, boulders, the bedrock rows) and 3,000 gnomes (where they stand, what they dig, their digger, none
// included): every line of words the same.
//   node --stack-size=984 node/hudtext-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const SRC = grab(/  const ABOUT = \[[\s\S]*?\];\n/) + grab(/  let HUDTXT = null;\n[\s\S]*?timber: TIMBER \}\);\n/) + fn("cellWords");
const BODY = `const WW = 40, WH = 30, AIR = 0, GRANITE = 7, MASON = 8, TIMBER = 9, mat = W0.mat, wat = W0.wat, PORES = W0.PORES, HDH = { fn: W0.HN };
  const NAME = ["air", "soil", "clay", "sand", "sandstone", "shale", "limestone", "granite", "masonry", "timber"], hudHz = () => !!HDH.fn;
  const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, boulderAt = (c, r) => (c * 7 + r * 3) % 11 === 0;
  const digSteps = (m, r, tool) => m === 0 || m > 7 ? 0 : (tool | 0) >= (m === 7 ? (r >= WH - 4 ? 2 : 1) : 0) ? m * 7 + (r % 9) : 0;
  ${SRC}
  return { cellWords };`;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/HudText.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "HudText", text: mod }], tail: "(cellWords = HudText.cellWords)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled HudText in", Date.now() - t0, "ms");
let q = 31; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const mat = Uint8Array.from({ length: 1200 }, (_, i) => (i % 13 === 0 ? 0 : pick(10))), wat = Float32Array.from({ length: 1200 }, () => [0, 0, 0.02, 0.1, 0.3, 0.6, 0.9, 1][pick(8)]);
const PORES = Float32Array.from({ length: 10 }, (_, m) => (m === 7 || m === 8 ? 0 : 0.1 * m));
const run = HN => { const P = new Function("W0", BODY)({ mat, wat, PORES, HN }); const out = []; q = 77;
  for (let i = 0; i < 3000; i++) { const g = { x: pick(42000) - 1000, y: pick(31000) + 1, dc: rnd() < 0.4 ? pick(42) - 1 : -1, dr: pick(31) - 1 }; if (rnd() < 0.8) g.tool = pick(4);
    out.push(P.cellWords(g)); }
  return out; };
const A = run(null), B = run(J.value); let bad = 0, first = -1;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
if (bad) console.log("first differs at", first, "\n JS ", A[first], "\n HZ ", B[first]);
const kinds = new Set(A.map(s => s.split(":")[0] + ":" + (s.split("·")[1] || "").trim().split(",")[0]));
console.log("cell words: 3000 gnomes,", kinds.size, "kinds of line,", bad ? bad + " DIFFER" : "all the same");
process.exitCode = bad ? 1 : 0;
