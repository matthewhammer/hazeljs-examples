// node/pointers-check.mjs (2026-12-02, the drawing toward 100%: draw()'s own drawing moved out): the pointers at the edge of the view.
// The page's own drawPointersJS (world/app.js, run here as it is) against world/draw/Pointers.hz drawing on the canvas by call: things
// to find in view and out of it on every side (some taken), with and without the vortex and the finder's gem, at tiles of several sizes,
// views of several shapes and many moments: every call on the canvas (paths, fonts, text) the same.
//   node --stack-size=984 node/pointers-check.mjs <hazel-lib.js>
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
    fillText(t, x, y) { log.push({ op: "text", t, x, y, font: this.font, fill: style(this.fillStyle), align: this.textAlign, base: this.textBaseline, alpha: this.globalAlpha }); },
    strokeText(t, x, y) { log.push({ op: "strokeText", t, x, y, font: this.font, line: style(this.strokeStyle), width: this.lineWidth, align: this.textAlign, alpha: this.globalAlpha }); },
    measureText(t) { const px = parseFloat(this.font.replace(/^bold /, "")) || 10; return { width: t.length * px * (this.font.startsWith("bold") ? 0.6 : 0.52) }; },
    getTransform() { return { transformPoint: p => ({ x: p.x * 1.5 + 3, y: p.y * 1.5 + 7 }) }; },
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));

const KINDS = ["climb", "good", "super", "carrot", "shoes", "tail", "cathead", "finder", "flippers", "climber", "carpet", "gear", "jelly"];
const BODY = `let ctx = REC.g; const S = W0.S; const performance = { now: () => W0.clock }; const LINE = false, WW = 896; let VW = W0.VW, VH = W0.VH;
  const ITEM = new Proxy({}, { get: (o, k) => ({ icon: "i" + String(k).length + String(k)[0], label: String(k) }) });
  const pick = () => 0, catTail = () => 0, catHeadGem = () => 0, gemCompass = () => 0, carpetTop = s => ({ cv: {}, W: 50, H: 14 });
  const words = W0.words, GEMAIM = W0.GEMAIM, gem = W0.gem, hasFinder = () => W0.finder;
  const PTR = { fn: PH, mode: PH ? "act" : "js" }; const pointersHz = () => !!PTR.fn;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("edgePointerJS")}${fn("drawPointersJS")}${fn("drawPointers")}${fn("drawWordsJS")}${grab(/  function drawWords\(s, now\) [^\n]*\n/)}${fn("drawSwimMarksJS")}${fn("drawSwimMarks")}${fn("lodgeBeaversJS")}${grab(/  function lodgeBeavers\(c, s, mid, cx, fy, chW\) [^\n]*\n/)}
  return { drawPointers, drawWords, drawSwimMarks, lodgeBeavers, words, ctx };`;
const page = (PH, REC, W0) => new Function("PH", "REC", "W0", BODY)(PH, REC, W0);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Pointers.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Pointers", text: mod }], tail: "(pointers = Pointers.pointers, words = Pointers.words, swimMarks = Pointers.swimMarks, sleepers = Pointers.sleepers)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let bad = 0, calls = 0, n = 0, shown = 0, wordsN = 0, dropped = 0, swum = 0, lodged = 0;
for (const s of [18, 32, 40, 56, 80]) for (let m = 0; m < 16; m++) {
  const VW = 20 + (m % 5) * 3.7, VH = 11 + (m % 3) * 2.9, camX = 100 + m * 13.3, camY = 40 + m * 3.1;
  const world = () => { const gi = m % 4 === 3 ? -1 : 50 * 896 + 300 + m * 977;
    const gem = new Uint8Array(896 * 220); if (gi >= 0 && m % 4 !== 2) gem[gi] = 1;
    const words = Array.from({ length: (m * 3) % 9 }, (_, i) => ({ t: ["+1 🪙", "ouch", "💎 gem!", "yum"][i % 4], x: camX + 3 + i * 1.7, y: camY + 4 + (i % 3), at: 1000 + m * 437.7 - ((i * 517 + m * 211) % 1900) }));
    return { clock: 5000 + m * 433.1, words, VW, VH, GEMAIM: { i: gi }, gem, finder: m % 5 !== 4,
      S: { beavers: Array.from({ length: 1 + m % 6 }, (_, j) => ({ b: { job: (j + m) % 4 === 3 ? 2 : 0, lodge: 40 + (j % 3) * 2.5 + (m % 2) * 3 } })), g: { x: (camX + VW / 2 + 0.3) * 1000, y: (camY + VH / 2 - 0.2) * 1000 },
        vortex: m % 3 === 1 ? null : { x: camX + (m % 2 ? -30 : VW + 12) + m, y: camY + VH * 0.5 + (m % 7) * 9 - 20 },
        items: KINDS.map((kind, k) => ({ kind, x: camX + VW / 2 + Math.cos(k * 0.9 + m) * (k % 3 ? 60 : 4) + 0.25, y: camY + VH / 2 + Math.sin(k * 0.9 + m) * (k % 3 ? 45 : 2), taken: (k + m) % 6 === 0 })) } }; };
  const ra = recorder(), rb = recorder(), A = page(null, ra, world()), B = page(J.value, rb, world());
  const now = 1000 + m * 437.7; A.drawPointers(s, now, camX, camY); B.drawPointers(s, now, camX, camY); n++;
  const w0 = A.words.length; A.drawWords(s, now); B.drawWords(s, now); wordsN += w0; dropped += w0 - A.words.length;
  if (JSON.stringify(A.words) !== JSON.stringify(B.words)) { bad++; if (bad < 4) console.log("frame", n, "the words left differ:\n JS", JSON.stringify(A.words), "\n HZ", JSON.stringify(B.words)); }
  // (the gnome in the water: under with its air from plenty to nearly none, with and without the diving gear; swimming at the top; on land)
  for (let q = 0; q < 4; q++) { const g = { x: (camX + 5 + q * 2.3) * 1000, y: (camY + 6.7 + m * 0.37) * 1000, under: q < 2 || q === 3 && m % 2 === 0, swim: q >= 2 && m % 3 !== 0, gear: q === 1 && m % 2 === 1, air: m % 4 === 0 ? 0 : 40 + m * 61 + q * 97 };
    for (const W of [A, B]) W.drawSwimMarks(g, g.x / 1000, s, now + q * 77.3); swum += g.under && !g.gear || g.swim && !g.under ? 1 : 0; }
  for (const W of [A, B]) for (const mid of [40.5, 44, 47.2]) W.lodgeBeavers(W.ctx, s, mid, mid * s + 3, 300 + m, s * 1.7 + m); lodged++;
  const la = f32(ra.log), lb = f32(rb.log); calls += ra.log.length; shown += ra.log.filter(e => e.op === "text" && / m$/.test(e.t)).length;
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 4) console.log("frame", n, "s", s, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 300), i + 200) + "\n HZ " + lb.slice(Math.max(0, i - 300), i + 200)); }
}
console.log(n, "frames,", shown, "pointers,", wordsN, "words (" + dropped + " faded and dropped),", swum, "gnomes in the water,", lodged * 3, "lodges with beavers asleep,", calls, "calls:", bad ? bad + " differ" : "all the same");
process.exit(bad || !shown || !dropped ? 1 : 0);
