// node/items-check.mjs (2026-12-02, the drawing toward 100%: draw()'s own drawing moved out): the things to find. The page's own
// drawItemsJS (world/app.js, run here as it is) against world/draw/Items.hz drawing on the canvas by call, every kind of thing (some
// taken), at tiles of several sizes and many moments: every call on the canvas (paths, gradients and their stops, fonts, text) the
// same; the page's own pictures (the diggers, the cat tail, a cat head gem, the finder, the carpet's top) stand-ins both ways share.
//   node --stack-size=984 node/items-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis; if (!globalThis.Path2D) globalThis.Path2D = class { rect() {} moveTo() {} lineTo() {} closePath() {} };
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
    fill() { log.push({ op: "fill", path: path.slice(), fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", path: path.slice(), line: style(this.strokeStyle), width: this.lineWidth, cap: this.lineCap, join: this.lineJoin }); },
    drawImage(img, ...args) { log.push({ op: "drawImage", img: img && img.key, args }); }, strokeRect(...args) { log.push({ op: "strokeRect", args }); },
    fillRect(...args) { log.push({ op: "fillRect", args, fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic",
    fillText(t, x, y) { log.push({ op: "text", t, x, y, font: this.font, fill: style(this.fillStyle), align: this.textAlign, base: this.textBaseline }); },
    measureText(t) { const px = parseFloat(this.font.replace(/^bold /, "")) || 10; return { width: t.length * px * (this.font.startsWith("bold") ? 0.6 : 0.52) }; },
    getTransform() { return { transformPoint: p => ({ x: p.x * 1.5 + 3, y: p.y * 1.5 + 7 }) }; },
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));

const KINDS = ["climb", "good", "super", "carrot", "shoes", "tail", "cathead", "finder", "flippers", "climber", "carpet", "gear", "jelly"];
const BODY = `let ctx = REC.g; const S = { items: ITEMS }; const LINE = false, T = 40;
  const ITEM = new Proxy({}, { get: (o, k) => ({ label: "the " + String(k) + (String(k).length % 2 ? " ✨" : "") }) });
  const pick = (c, s, sup, now) => c.save(), catTail = (c, x, y, k, a) => c.rotate(a), catHeadGem = (c, s, now) => c.scale(s, now % 7), gemCompass = (c, u, a, now) => c.translate(u, a);
  const carpetTop = s => ({ cv: { key: "carpet" + s }, W: 50 + s, H: 14 });
  const ITM = { fn: FGH, mode: FGH ? "act" : "js" }; const itemsHz = () => !!ITM.fn; const HLW = { fn: HLH, mode: HLH ? "act" : "js" }; const hollowHz = () => !!HLW.fn;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  const WW = 896, HEADTOP = { x: 0, y: 0 }; let GI = -1; const gemAim = () => GI;
  ${fn("drawItemsJS")}${grab(/  function drawItems\(s, now\) [^\n]*\n/)}${fn("drawAimJS")}${fn("drawAim")}${fn("drawHollowJS")}${fn("drawHollow")}
  return { drawItems, drawAim, drawHollow, aimAt: (gi, hx, hy) => { GI = gi; HEADTOP.x = hx; HEADTOP.y = hy; } };`;
const page = (FGH, REC, ITEMS, HLH) => new Function("FGH", "REC", "ITEMS", "HLH", BODY)(FGH, REC, ITEMS, HLH);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Items.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Items", text: mod }], tail: "(items = Items.items, aim = Items.aim)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const hol = fs.readFileSync(new URL("draw/Hollow.hz", ROOT), "utf8"), t1 = Date.now();
const JH = Hazel.jitProgram({ preamble: preambleFor(pre, hol), modules: [{ name: "Hollow", text: hol }], tail: "(hollow = Hollow.hollow)" });
if (!JH || !JH.ok || !JH.compiled) { console.log("hollow not compiled:", JSON.stringify(JH, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("the hollow compiled in", Date.now() - t1, "ms");
let bad = 0, calls = 0, n = 0;
for (const s of [18, 32, 40, 56, 80]) for (let m = 0; m < 12; m++) {
  const its = () => KINDS.map((kind, k) => ({ kind, x: 3 + k * 2.5 + m * 0.1, y: 10 + (k % 4), taken: (k + m) % 5 === 0 }));
  const ra = recorder(), rb = recorder(), A = page(null, ra, its()), B = page(J.value, rb, its(), JH.value);
  const now = 1000 + m * 437.7; A.drawItems(s, now); B.drawItems(s, now); n++;
  for (const W of [A, B]) { W.aimAt(m * 9137 % (896 * 208), 3 + m * 1.7, 9 - m * 0.3); W.drawAim({ x: 1 }, s, now); }   // (the finder's aim, the gem anywhere, the gnome here and there)
  // (the stair tree's hollow, 2026-12-02: trunks of several widths, limbs up either side, as open as anything from shut to wide)
  for (let k = 0; k < 3; k++) { const half = 0.8 + k * 0.45 + m * 0.03, limbs = Array.from({ length: 2 + (k + m) % 4 }, (_, i) => ({ y: 3 + i * 2.6 + k * 0.3, side: (i + m) % 2 ? 1 : -1, len: 4 + i }));
    const x = 120 + k * 211.3 + m * 7.9, y = 400 + m * 13.1 - k * 5, top0 = y - (Math.max(...limbs.map(l => l.y)) + 1.2) * s, iw = (half + 0.2) * 2 * s * 0.75, open = ((m * 3 + k) % 9) / 8;
    for (const W of [A, B]) W.drawHollow({ open, limbs }, x, y, s, top0, iw); }
  const la = f32(ra.log), lb = f32(rb.log); calls += ra.log.length;
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 4) console.log("frame", n, "s", s, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 300), i + 200) + "\n HZ " + lb.slice(Math.max(0, i - 300), i + 200)); }
}
console.log(n, "frames of", KINDS.length, "things and 3 hollow trees,", calls, "calls:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
