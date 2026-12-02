// node/pick-check.mjs (2026-12-02, the drawing toward 100%): a digger's picture. The page's own pickJS (world/app.js, run here as
// it is) against world/draw/Pick.hz drawing on the canvas by call, the good digger and the super one, at many sizes and moments: every
// call on the canvas the same (the head's Path2D, which Hazel draws as the same path, logged as its path).
//   node --stack-size=984 node/pick-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis; globalThis.Path2D = class { constructor() { this.path = []; } moveTo(x, y) { this.path.push(["M", x, y]); } lineTo(x, y) { this.path.push(["L", x, y]); } quadraticCurveTo(...a) { this.path.push(["Q", ...a]); } closePath() { this.path.push(["Z"]); } };
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const colour = c => { if (typeof c !== "string") return c; let m = c.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i); if (m) c = "#" + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
  m = c.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16), 1];
  m = c.match(/^rgba?\(([^)]*)\)$/); if (m) { const v = m[1].split(",").map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; } return c; };
function recorder() {
  const log = []; let path = [];
  const grad = (kind, args) => ({ kind, args, stops: [], addColorStop(o, c) { this.stops.push([o, colour(c)]); } });
  const style = v => v && typeof v === "object" ? { grad: v.kind, args: v.args, stops: v.stops } : colour(v);
  const g = {
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalAlpha: 1,
    beginPath() { path = []; }, closePath() { path.push(["Z"]); },
    moveTo(x, y) { path.push(["M", x, y]); }, lineTo(x, y) { path.push(["L", x, y]); },
    quadraticCurveTo(...a) { path.push(["Q", ...a]); }, bezierCurveTo(...a) { path.push(["B", ...a]); },
    arc(x, y, r, a0, a1, ccw) { path.push(["A", x, y, r, a0, a1, !!ccw]); }, ellipse(...a) { path.push(["E", ...a.slice(0, 7), !!a[7]]); },
    rect(...a) { path.push(["R", ...a]); }, roundRect(x, y, w, h, r) { path.push(["RR", x, y, w, h, Array.isArray(r) ? r : [r]]); },
    createLinearGradient(...a) { return grad("linear", a); }, createRadialGradient(...a) { return grad("radial", a); },
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, clip() { log.push({ op: "clip", path: path.slice() }); },
    translate(x, y) { log.push({ op: "translate", x, y }); }, rotate(a) { log.push({ op: "rotate", a }); }, scale(x, y) { log.push({ op: "scale", x, y }); },
    fill(p) { log.push({ op: "fill", path: p ? p.path.slice() : path.slice(), fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    stroke(p) { log.push({ op: "stroke", path: p ? p.path.slice() : path.slice(), line: style(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, join: this.lineJoin }); },
    drawImage(img, ...args) { log.push({ op: "drawImage", img: img && img.key, args }); }, strokeRect(...args) { log.push({ op: "strokeRect", args, line: style(this.strokeStyle), width: this.lineWidth }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic",
    fillText(t, x, y) { log.push({ op: "text", t, x, y, font: this.font, fill: style(this.fillStyle), align: this.textAlign, base: this.textBaseline, alpha: this.globalAlpha }); },
    strokeText(t, x, y) { log.push({ op: "strokeText", t, x, y, font: this.font, line: style(this.strokeStyle), width: this.lineWidth, align: this.textAlign, alpha: this.globalAlpha }); },
    measureText(t) { const px = parseFloat(this.font.replace(/^bold /, "")) || 10; return { width: t.length * px * (this.font.startsWith("bold") ? 0.6 : 0.52) }; },
    getTransform() { return { transformPoint: p => ({ x: p.x * 1.5 + 3, y: p.y * 1.5 + 7 }) }; },
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));

const BODY = `const LINE = false; const words = [], WW = 896, WH = 220; let ctx = REC.g;
  const ITEM = {}, pick0 = null, catTail = () => 0, catHeadGem = () => 0, gemCompass = () => 0, carpetTop = s => ({ cv: {}, W: 50, H: 14 });
  const PKH = { fn: PH, mode: PH ? "act" : "js" }; const pickHz = () => !!PKH.fn;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("pickJS")}${grab(/  function pick\(c, s, sup, now\) [^\n]*\n/)}
  return { pick };`;
const page = (PH, REC) => new Function("PH", "REC", BODY)(PH, REC);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Pick.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Pick", text: mod }], tail: "(pick = Pick.pick)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let bad = 0, calls = 0, n = 0;
for (const s of [12, 18, 27.5, 40, 56, 80]) for (let m = 0; m < 20; m++) for (const sup of [false, true]) {
  const ra = recorder(), rb = recorder(), A = page(null, ra), B = page(J.value, rb), now = 1000 + m * 137.9;
  A.pick(ra.g, s, sup, now); B.pick(rb.g, s, sup, now); n++;
  const la = f32(ra.log), lb = f32(rb.log); calls += ra.log.length;
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 4) console.log("picture", n, "s", s, "sup", sup, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 300), i + 200) + "\n HZ " + lb.slice(Math.max(0, i - 300), i + 200)); }
}
console.log(n, "pictures,", calls, "calls:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
