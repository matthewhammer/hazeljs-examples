// node/small-check.mjs (2026-12-02; Matthew: "push draw category to 100%"): the drawing's small helpers. The page's own stonesInJS,
// hexRGBJS, groundColJS, swayJS, carpetBobJS, ladderTreeJS and paintOKJS (world/app.js, run here as they are) against world/draw/Small.hz:
// every tile's look's stones, the hues' and other hex colors' parts, every material's color at every depth (and the cache they fill),
// the sway in every wind at many times, the carpet's bob at every speed, the ladder's tree in a scripted forest of great trees, the
// painting budget on and off: every answer the same both ways.
//   node --stack-size=984 node/small-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock }, configurable: true, writable: true });
const BODY = `${grab(/  const AIR = 0, SOIL = 1[^\n]*\n/)}${grab(/  const seededR = [^\n]*\n/)}
  const SMH = { fn: SM, mode: SM ? "act" : "js" }; const smallHz = () => !!SMH.fn;
  ${grab(/  const stonesIn = [^\n]*\n/)}${grab(/  const stonesInJS = [^\n]*\n/)}
  ${grab(/  const hexRGB = [^\n]*\n/)}${grab(/  const hexRGBJS = [^\n]*\n/)}${grab(/  const BANDS = [^\n]*\n/)}${grab(/  const bandAt = [^\n]*\n/)}${grab(/  const HUE = [^\n]*\n/)}${grab(/  const colCache = new Map\(\), rgbOf = [^\n]*\n/)}
  ${grab(/  let COLS = null;\n  const colsOf = [^\n]*\n/)}${grab(/  function groundCol\(m, d\) [^\n]*\n/)}${grab(/  function groundColJS\(m, d\) [^\n]*\n[^\n]*\n/)}
  const S = W0.S; ${grab(/  const sway = [^\n]*\n/)}${grab(/  const swayJS = [^\n]*\n/)}
  ${grab(/  const CARPET = [^\n]*\n/)}${grab(/  const carpetBob = [^\n]*\n/)}${grab(/  const carpetBobJS = [^\n]*\n/)}
  ${grab(/  const ladderTree = [^\n]*\n/)}${grab(/  const ladderTreeJS = [^\n]*\n/)}
  ${grab(/  const PAINT = [^\n]*\n/)}${grab(/  const paintOK = [^\n]*\n/)}${grab(/  const paintOKJS = [^\n]*\n/)}
  return { stonesIn, hexRGB, groundCol, colCache, sway, carpetBob, ladderTree, paintOK, PAINT, HUE };`;
const page = (SM, W0) => new Function("SM", "W0", BODY)(SM, W0);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Small.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Small", text: mod }], tail: "(stonesIn = Small.stonesIn, hexRGB = Small.hexRGB, groundCol = Small.groundCol, sway = Small.sway, carpetBob = Small.carpetBob, ladderTree = Small.ladderTree, paintOK = Small.paintOK)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// a forest of great trees, some ladder trees (kind 30), some with no limbs, shared by both ways
const greats = Array.from({ length: 40 }, (_, i) => ({ id: "G" + i, kind: i % 3 === 0 ? 30 : [1, 2, 30][i % 3], x: 5 + Math.floor(i / 2) * 7, foot: 30 + (i % 5) * 3, limbs: i % 7 === 3 ? [] : Array.from({ length: 1 + (i % 4) }, (_, j) => ({ y: 3 + ((i * 5 + j * 3) % 11) })) }));
const run = SM => {
  seed = 9; const W = { S: { greats, windNow: 0, carpet: { vx: 0, vy: 0 } } }, P = page(SM, W), out = [];
  for (let v = 0; v < 400; v++) out.push(JSON.stringify(P.stonesIn(v)));
  for (const h of [...Object.values(P.HUE), "#a16207", "#000000", "#ffffff", "#7f1d1d", "#12ab9F"]) out.push(JSON.stringify(P.hexRGB(h)));
  for (let m = 1; m <= 7; m++) for (let d = -120; d <= 300; d += (d < 0 ? 7 : 1)) out.push(m + ":" + d + "=" + P.groundCol(m, d));
  for (let m = 1; m <= 7; m++) for (let d = 0; d < 260; d += 3) out.push(P.groundCol(m, d + 0.5));
  out.push(JSON.stringify([...P.colCache]));
  for (let i = 0; i < 600; i++) { W.S.windNow = i % 9 === 0 ? undefined : (rnd() - 0.5) * 3; clock = i * 37.3; out.push(String(P.sway(i * 0.37, i % 4 === 0 ? undefined : 0.5 + (i % 3)))); }
  for (let i = 0; i < 300; i++) { W.S.carpet = i % 11 === 0 ? {} : { vx: (rnd() - 0.5) * 600, vy: i % 5 === 0 ? undefined : (rnd() - 0.5) * 300 }; out.push(String(P.carpetBob(i * 91.7))); }
  for (let c = 0; c < 150; c++) for (let r = 0; r < 48; r += 2) { const G = P.ladderTree(c, r); out.push(G === undefined ? "u" : G === null ? "n" : G.id); }
  for (const [on, ms] of [[false, 0], [true, 0], [true, 3.9], [true, 4], [true, 9], [false, 9]]) { P.PAINT.on = on; P.PAINT.ms = ms; out.push(String(P.paintOK())); }
  return out;
};
const A = run(null), B = run(J.value); let bad = 0;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { if (bad++ < 6) console.log("differs at", i, "\n JS " + A[i].slice(0, 300) + "\n HZ " + (B[i] || "").slice(0, 300)); }
const ladders = A.filter(x => /^G/.test(x)).length;
console.log(A.length, "answers (", ladders, "ladder trees found):", bad ? bad + " differ" : "all the same");
process.exit(bad || !ladders ? 1 : 0);
