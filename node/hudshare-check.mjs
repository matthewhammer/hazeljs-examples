// node/hudshare-check.mjs (2026-12-03, ^ticket(947), 0.0.381): the 🌰 bubble, the page's shareBubbleJS (world/app.js, run here as it is,
// with its dispatcher shareBubble and its table) against world/draw/HudShare.hz's bubble, built as the page builds it, on 400 made-up
// counts by part (some parts empty, some all Hazel, some all JavaScript, ties), canvas widths (narrow ones move it left), line heights
// and versions: every call on the canvas the same, in the same order, with the same numbers.
//   node --stack-size=984 node/hudshare-check.mjs <hazel-lib.js>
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
const SRC = grab(/  const SHARE_CATS = [\s\S]*?\]\];[^\n]*\n/) + grab(/  const STAY_JS = [^\n]*\n/) + grab(/  const shareText = [^\n]*\n/) + grab(/  const SHT = [^\n]*\n/) + fn("shareBubble") + fn("shareBubbleJS");
const BODY = `const HDH = { fn: W0.HN }, hudHz = () => !!HDH.fn, hazelShareBy = () => W0.by(), SHARE = W0.SHARE, cv = W0.cv, document = { querySelector: () => W0.script };
  ${SRC}
  return { shareBubble, SHARE_CATS };`;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/HudShare.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "HudShare", text: mod }], tail: "(bubble = HudShare.bubble)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled HudShare in", Date.now() - t0, "ms");
let q = 17; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const ctxFor = log => ({ set fillStyle(v) { log.push(["fillStyle", v]); }, beginPath() { log.push(["beginPath"]); }, fill() { log.push(["fill"]); },
  roundRect(...a) { log.push(["roundRect", ...a]); }, fillText(...a) { log.push(["fillText", ...a]); }, fillRect(...a) { log.push(["fillRect", ...a]); },
  measureText: t => ({ width: [...t].length * 7.3 + (t.length % 5) * 0.37 }) });
const run = HN => { q = 17; const state = { by: null }, W = { HN, by: () => state.by, SHARE: { d: null }, cv: { width: 0 }, script: null };
  const P = new Function("W0", BODY)(W), keys = P.SHARE_CATS.map(([k]) => k), out = [];
  for (let n = 0; n < 400; n++) {
    const by = {}; for (const k of keys) { const f = pick(6); by[k] = { hz: f === 0 ? 0 : f === 1 ? 0 : pick(700000), js: f === 0 ? 0 : f === 2 ? 0 : f === 3 ? 5000 : pick(160000) }; }
    if (n % 7 === 0) for (const k of keys.slice(0, 4)) by[k] = { hz: 1000, js: 1000 };   // (ties)
    state.by = n % 50 === 49 ? null : by; W.cv.width = [3000, 1400, 600, 300][pick(4)];
    W.script = pick(5) ? { src: "https://x/world/app.js?v=0.0.381" } : null; W.SHARE.d = pick(3) ? { version: ["0.0.381", "0.0.380", ""][pick(3)] } : null;
    const log = []; P.shareBubble(ctxFor(log), pick(2000), 400 + pick(1600), 13 + pick(18)); out.push(JSON.stringify(log)); }
  return out; };
const A = run(null), B = run(J.value); let bad = 0, first = -1;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
if (bad) { const a = JSON.parse(A[first]), b = JSON.parse(B[first]); const k = a.findIndex((e, j) => JSON.stringify(e) !== JSON.stringify(b[j]));
  console.log("first differs at bubble", first, "call", k, "\n JS ", JSON.stringify(a.slice(k, k + 3)), "\n HZ ", JSON.stringify(b.slice(k, k + 3)), "\n lengths", a.length, b.length); }
const calls = A.reduce((n, s) => n + JSON.parse(s).length, 0);
console.log("🌰 bubble: 400 made-up counts,", calls, "calls on the canvas,", bad ? bad + " DIFFER" : "all the same");
process.exitCode = bad ? 1 : 0;
