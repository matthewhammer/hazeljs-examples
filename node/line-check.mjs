// node/line-check.mjs (2026-12-02; Matthew: "push draw category to 100%"): line art. The page's own lineCtxJS, faintColJS and darkColJS
// (world/app.js, run here as they are) against world/draw/Line.hz line: a recording canvas drawn on through the line canvas, a scripted
// run of colors (dark and light hex, rgb and rgba, faint and not, names, gradients faint or not by their stops), widths, scales, the
// canvas's own alpha, plain or outlined, fills and strokes of the current path and of a Path2D, rectangles, text, images, the canvas's
// own methods and fields read and written: every call on the real canvas (and whether it was called as its own), every field set, every
// value read back the same both ways.
//   node --stack-size=984 node/line-check.mjs <hazel-lib.js>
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
let paths = 0; globalThis.Path2D = class Path2D { constructor() { this.id = "p" + (paths++); } };
const show = x => x instanceof Path2D ? x.id : Array.isArray(x) ? "arr" + JSON.stringify(x) : typeof x === "function" ? "fn" : x && typeof x === "object" ? (x.id || "obj:" + JSON.stringify(x)) : x;
// the real canvas: its fields (each set recorded), its transform, its methods (each call recorded, and whether called as the canvas's own)
function realCanvas(log) {
  const st = { fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, globalAlpha: 1, font: "10px", lineCap: "butt", m: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } };
  const real = { id: "real" };
  for (const k of ["fillStyle", "strokeStyle", "lineWidth", "globalAlpha", "font", "lineCap"]) Object.defineProperty(real, k, { get: () => st[k], set: v => { log.push(["set", k, show(v)]); st[k] = v; }, enumerable: true });
  for (const f of ["save", "restore", "fill", "stroke", "fillRect", "strokeRect", "fillText", "drawImage", "beginPath", "moveTo", "lineTo", "arc", "setLineDash", "translate", "clip"])
    real[f] = function (...a) { log.push([f, this === real, ...a.map(show)]); return f === "drawImage" ? undefined : undefined; };
  real.setTransform = function (a, b) { st.m = { a, b, c: -b, d: a, e: 0, f: 0 }; log.push(["setTransform", this === real, a, b]); };
  real.getTransform = function () { log.push(["getTransform", this === real]); return { ...st.m }; };
  return real;
}
const BODY = `${grab(/  const faintColJS = [^\n]*\n/)}${grab(/  const darkColJS = [^\n]*\n[^\n]*\n[^\n]*\n/)}${fn("lineCtxJS")}
  const LNH = { fn: LN, mode: LN ? "act" : "js" }; const lineHz = () => !!LNH.fn;
  ${grab(/  function lineCtx\(real, lw = 1\.3\) [^\n]*\n/)}
  return { lineCtx };`;
const page = LN => new Function("LN", BODY)(LN);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Line.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Line", text: mod }], tail: "(line = Line.line, scene = Line.scene)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const COLORS = ["#000000", "#0a0a0a", "#141414", "#1a1a1a", "#fff", "#ffffff", "#F0E0D0", "#202020", "rgba(0,0,0,0.3)", "rgba(10, 10, 10, 0.9)", "rgba(255,255,255,0.49)", "rgba(255,255,255,0.5)", "rgb(5,5,5)", "rgb(30,40,50)", "rgb(20, 20, 20)",
  "red", "black", "hsl(0,0%,0%)", "rgba(1,2,3)", "rgba(1,2,3,4,5)", "xrgb(1,1,1)x", "rgb()", "#12345", "#abcdefa", "#0000001"];
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const pick = a => a[Math.floor(rnd() * a.length)];
const steps = [];
for (let i = 0; i < 2500; i++) {
  const r = rnd();
  if (r < 0.12) steps.push({ fillStyle: pick(COLORS) });
  else if (r < 0.2) steps.push({ strokeStyle: pick(COLORS) });
  else if (r < 0.25) steps.push({ grad: pick(["fill", "stroke"]), kind: pick(["createLinearGradient", "createRadialGradient"]), stops: Array.from({ length: 1 + Math.floor(rnd() * 3) }, (_, j, n) => [pick([0, 0.5, 0.99, 1]), pick(COLORS.concat(["rgba(0,0,0,0.1)", "rgba(9,9,9,0.14)", "rgba(9,9,9,0.15)"]))]) });
  else if (r < 0.31) steps.push({ lineWidth: pick([0.5, 1, 2, 3.5, 6, 12]) });
  else if (r < 0.34) steps.push({ scale: pick([1, 0.5, 2, 3, 0]), skew: pick([0, 0, 0.5]) });
  else if (r < 0.38) steps.push({ alpha: pick([1, 0.6, 0.5, 0.49, 0.2]) });
  else if (r < 0.41) steps.push({ plain: pick([true, false, undefined]) });
  else if (r < 0.52) steps.push({ fill: pick([0, 1, 2]) });
  else if (r < 0.63) steps.push({ stroke: pick([0, 1]) });
  else if (r < 0.68) steps.push({ rect: pick(["fillRect", "strokeRect"]), at: [Math.floor(rnd() * 50), 3, 7.5, 2] });
  else if (r < 0.71) steps.push({ text: pick(["hi", "Gnome"]) });
  else if (r < 0.73) steps.push({ image: true });
  else if (r < 0.88) steps.push({ own: pick(["beginPath", "moveTo", "lineTo", "arc", "setLineDash", "translate", "clip", "save", "restore"]) });
  else if (r < 0.93) steps.push({ read: pick(["plain", "real", "lw", "globalAlpha", "font", "lineWidth", "fillStyle", "nothing", "id"]) });
  else if (r < 0.97) steps.push({ field: pick(["font", "lineCap", "globalAlpha"]), v: pick(["12px", "round", 0.7, 1]) });
  else steps.push({ fresh: pick([1.3, 2, 0.6]) });
}
const run = LN => {
  paths = 0; const log = [], real = realCanvas(log), P0 = page(LN); let P = P0.lineCtx(real);
  for (const st of steps) {
    if (st.fresh) { P = P0.lineCtx(real, st.fresh); log.push(["fresh"]); continue; }
    if (st.fillStyle) { P.fillStyle = st.fillStyle; continue; }
    if (st.strokeStyle) { P.strokeStyle = st.strokeStyle; continue; }
    if (st.grad) { const g = P[st.kind](0, 0, 10, 10); for (const [o, c] of st.stops) g.addColorStop(o, c); log.push(["grad", JSON.stringify(g)]); P[st.grad + "Style"] = g; continue; }
    if (st.lineWidth) { P.lineWidth = st.lineWidth; continue; }
    if (st.scale !== undefined) { P.setTransform(st.scale, st.skew); continue; }
    if (st.alpha) { P.globalAlpha = st.alpha; continue; }
    if ("plain" in st) { P.plain = st.plain; continue; }
    if (st.fill !== undefined) { if (st.fill === 0) P.fill(); else if (st.fill === 1) P.fill(new Path2D()); else P.fill(new Path2D(), "evenodd"); continue; }
    if (st.stroke !== undefined) { if (st.stroke === 0) P.stroke(); else P.stroke(new Path2D()); continue; }
    if (st.rect) { P[st.rect](...st.at); continue; }
    if (st.text) { P.fillText(st.text, 4, 5); continue; }
    if (st.image) { P.drawImage({ id: "img" }, 1, 2, 3, 4); continue; }
    if (st.own) { const f = P[st.own]; f(1, 2); log.push(["own", st.own]); P[st.own]([3, 4]); continue; }
    if (st.read) { log.push(["read", st.read, show(P[st.read])]); continue; }
    if (st.field) { P[st.field] = st.v; continue; }
  }
  log.push(["symbol", String(P[Symbol.toStringTag]), typeof P[Symbol.iterator]]);
  return JSON.stringify(log);
};
// ---- a scene in line art (lineSceneJS against Line.hz scene): the view fixed and put back (missing, or a place), the frame drawn through the
// line canvas (its draw recording what it sees: line art on, the line canvas, the fixed view), and put back whether it draws or throws; a
// copy of the canvas handed back
const BODY2 = `const log = W0.log; const S = W0.S; let LINE = false; const cv = W0.cv, realCtx = W0.real; let ctx = realCtx; let draws = 0;
  const draw = () => { draws++; log.push(["draw", LINE, ctx === realCtx, !!(ctx && ctx.real === realCtx), JSON.stringify(S.camFix)]); ctx.fillRect(1, 2, 3, 4); if (draws % 4 === 3) throw new Error("a frame that throws " + draws); };
  ${grab(/  const faintColJS = [^\n]*\n/)}${grab(/  const darkColJS = [^\n]*\n[^\n]*\n[^\n]*\n/)}${fn("lineCtxJS")}
  const LNH = { fn: LN, mode: LN ? "act" : "js" }; const lineHz = () => !!LNH.fn;
  ${grab(/  function lineCtx\(real, lw = 1\.3\) [^\n]*\n/)}${grab(/  let SCENES = null;\n  const scenesOf = [^\n]*\n[^\n]*\n/)}${grab(/  function lineScene\(x, y\) [^\n]*\n/)}${grab(/  function lineSceneJS\(x, y\) [^\n]*\n[^\n]*\n/)}
  return { lineScene, state: () => JSON.stringify({ LINE, real: ctx === realCtx, camFix: S.camFix, has: "camFix" in S }) };`;
let made = 0;
const sceneRun = LN => { made = 0; const log = []; const real = realCanvas(log); const cv = { id: "cv", width: 320, height: 200 };
  globalThis.document = { createElement: t => { const c = { id: "out" + (made++) }; for (const k of ["width", "height"]) { let v = 0; Object.defineProperty(c, k, { get: () => v, set: x => { log.push(["out." + k, x]); v = x; } }); } c.getContext = () => ({ drawImage: (...a) => log.push(["drawImage", ...a.map(show)]) }); log.push(["create", t]); return c; } };
  const W = { log, S: { g: 1 }, cv, real }, P = new Function("LN", "W0", BODY2)(LN, W);
  for (let i = 0; i < 12; i++) { if (i === 5) W.S.camFix = null; if (i === 8) W.S.camFix = { x: 7, y: 8 }; cv.width = 320 + i; let r; try { r = P.lineScene(i * 3.5, 40 - i); } catch (e) { r = { threw: String(e.message) }; } log.push(["scene", i, r.id || JSON.stringify(r), P.state()]); }
  return JSON.stringify(log); };
const SA = sceneRun(null), SB = sceneRun(J.value);
const A = run(null), B = run(J.value); let bad = 0;
if (SA !== SB) { bad++; let i = 0; while (SA[i] === SB[i]) i++; console.log("the scenes differ at", i, "\n JS " + SA.slice(Math.max(0, i - 400), i + 200) + "\n HZ " + SB.slice(Math.max(0, i - 400), i + 200)); }
else console.log("12 scenes in line art (3 throwing, the view missing, none, or a place): the same both ways");
if (A !== B) { bad++; let i = 0; while (A[i] === B[i]) i++; console.log("the real canvas's log differs at", i, "\n JS " + A.slice(Math.max(0, i - 400), i + 200) + "\n HZ " + B.slice(Math.max(0, i - 400), i + 200)); }
const L = JSON.parse(A), count = k => L.filter(e => e[0] === k).length;
console.log(steps.length, "steps:", L.length, "calls and fields on the real canvas (", count("stroke"), "strokes,", count("fill"), "fills,", count("strokeRect"), "outlines,", count("setLineDash"), "dashes,", count("grad"), "gradients):", bad ? "differ" : "all the same");
process.exit(bad || count("stroke") < 100 ? 1 : 0);
