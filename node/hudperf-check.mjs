// node/hudperf-check.mjs (2026-12-03, ^ticket(947), 0.0.382): the 📊 Developer box's numbers and its place, the page's drawPerfJS
// (world/app.js, run here as it is, with its dispatcher drawPerf and its table) against world/draw/HudPerf.hz's perf, built as the
// page builds it, over 2,000 made-up frames (the box on and off, no frames yet, the speed run's bot, the drawing's parts with ties,
// canvases of four heights, the share counted, none, or throwing, the bar pointed at or opened): every call on the canvas, every
// box and bubble asked for (their lines and measures), and what is kept (the box's width and font, the bar's place, HUDB, SHARE) the same.
//   node --stack-size=984 node/hudperf-check.mjs <hazel-lib.js>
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
const SRC = grab(/  const PFT = [\s\S]*?shareNow: [^\n]*\n/) + fn("drawPerf");
const BODY = `const log = W0.log, HDH = { fn: W0.HN }, hudHz = () => !!HDH.fn, PERF = W0.PERF, HUDB = W0.HUDB, BOT = W0.BOT, S = W0.S, SHARE = W0.SHARE, cv = W0.cv, ctx = W0.ctx;
  const perfBox = (c, ls, x, y, w, lh, bh, fps) => log.push(["perfBox", Array.from(ls), x, y, w, lh, bh, fps]), shareBubble = (c, x, foot, lh) => log.push(["bubble", x, foot, lh]), hazelShare = () => W0.share();
  ${SRC}
  return { drawPerf };`;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/HudPerf.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "HudPerf", text: mod }], tail: "(perf = HudPerf.perf)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled HudPerf in", Date.now() - t0, "ms");
let q = 23; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const run = HN => { q = 23; const log = [], out = [];
  let font = ""; const ctx = { save() { log.push(["save"]); }, restore() { log.push(["restore"]); }, setTransform(...a) { log.push(["setTransform", ...a]); },
    set font(v) { log.push(["font", v]); font = v.replace("ui-monospace, monospace", "ui-monospace,monospace"); }, get font() { return font; },   // (as a canvas, its own spelling of the font)
    measureText: t => ({ width: [...t].length * 6.9 + (t.length % 3) * 0.41 }) };
  const W = { log, HN, ctx, cv: { height: 900 }, PERF: { bots: [], botAcc: 0, on: true, frames: [], ticks: [], draws: [], parts: {}, last: 0, name: null }, HUDB: { y: 0, fpsTop: 0, fpsW: 0 },
    BOT: { on: false }, S: { frame: 0 }, SHARE: { d: null, at: -1, pct: null }, share: () => null };
  const P = new Function("W0", BODY)(W), names = ["sky", "ground", "trees", "water", "gnome", "hud", "walls", "rooms"];
  for (let f = 0; f < 2000; f++) {
    const Pf = W.PERF; Pf.on = rnd() < 0.93; if (f > 3) for (const k of ["frames", "ticks", "draws", "bots"]) { Pf[k].push(+(rnd() * 40 + (k === "frames" ? 8 : 0)).toFixed(pick(4))); if (Pf[k].length > 60) Pf[k].shift(); }
    if (f % 37 === 0) Pf.ticks = []; if (f % 211 === 5) Pf.frames = [];
    Pf.parts = {}; for (const k of names) if (rnd() < 0.7) Pf.parts[k] = pick(3) ? rnd() * 9 : 2.5;
    W.BOT.on = rnd() < 0.3; W.S.frame += 1 + pick(40); if (f % 97 === 0) W.cv.height = [600, 900, 1440, 2160][pick(4)];
    const sk = pick(10); W.share = sk === 0 ? () => { throw new Error("no share"); } : sk === 1 ? () => null : () => rnd();
    Pf.shareHover = rnd() < 0.3; Pf.shareOpen = rnd() < 0.1;
    log.length = 0; P.drawPerf();
    out.push(JSON.stringify([log, Pf.boxW, Pf.boxFont, Pf.barBox, W.HUDB, W.SHARE.at, W.SHARE.pct])); }
  return out; };
const A = run(null), B = run(J.value); let bad = 0, first = -1;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
if (bad) console.log("first differs at frame", first, "\n JS ", A[first].slice(0, 900), "\n HZ ", B[first].slice(0, 900));
const boxes = A.filter(s => s.includes('"perfBox"')).length, bubbles = A.filter(s => s.includes('"bubble"')).length;
console.log("📊 box: 2000 frames,", boxes, "boxes,", bubbles, "bubbles,", bad ? bad + " DIFFER" : "all the same");
process.exitCode = bad ? 1 : 0;
