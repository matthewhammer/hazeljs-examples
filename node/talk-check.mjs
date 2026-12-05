// node/talk-check.mjs (2026-12-02; Matthew: "keep going with our campaign --- 100% Hazel, component by component"): a villager's
// words. The page's own drawTalk (world/app.js, run here as it is) with its JavaScript, against the same with world/draw/Talk.hz
// drawing on the canvas by call: words short and long, with and without a name, the listen button still and speaking, at tiles of
// several sizes: every call on the canvas (its text, fonts and alignment too) and the button's place for a tap the same.
//   node --stack-size=984 node/talk-check.mjs <hazel-lib.js>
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
    fillRect(...args) { log.push({ op: "fillRect", args, fill: style(this.fillStyle), alpha: this.globalAlpha }); },
    font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic",
    fillText(t, x, y) { log.push({ op: "text", t, x, y, font: this.font, fill: style(this.fillStyle), align: this.textAlign, base: this.textBaseline }); },
    measureText(t) { const px = parseFloat(this.font.replace(/^bold /, "")) || 10; return { width: t.length * px * (this.font.startsWith("bold") ? 0.6 : 0.52) }; },
    getTransform() { return { transformPoint: p => ({ x: p.x * 1.5 + 3, y: p.y * 1.5 + 7 }) }; },
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));

globalThis.DOMPoint = class { constructor(x, y) { this.x = x; this.y = y; } };
const BODY = `let ctx = REC.g; const S = { talk: null, talkBtn: null }; let SPEECH = SP; const LINE = false; const spoken = t => t.length > 12;
  const TLH = { mode: FGH ? "act" : "js", fn: FGH }; const talkHz = () => !!TLH.fn;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("drawTalk")}
  return { S, drawTalk };`;
const page = (FGH, REC, SP) => new Function("FGH", "REC", "SP", BODY)(FGH, REC, SP);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Talk.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Talk", text: mod }], tail: "(talk = Talk.talk, voiceTone = Talk.voiceTone)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const LINES = ["Hello there, friend!", "Good day to you, neighbour!", "The beavers raise the water with every log they lay, and the willows love to have their feet in the water.", "🙂", "Mind your cap on the low beams. The chimney draws well today. Can you smell the bread?", "Hi"];
let bad = 0, calls = 0, n = 0;
for (const sp of [false, true]) for (const s of [18, 32, 56, 80]) for (const [k, line] of LINES.entries()) for (const speaking of [false, true]) {
  const ra = recorder(), rb = recorder(), A = page(null, ra, sp), B = page(J.value, rb, sp);
  for (const W of [A, B]) W.S.talk = { v: { x: 10 + k, y: 20 + s / 10, look: { size: 0.8 + k * 0.05 } }, name: k % 2 ? "Gnome " + ["Ada", "Bo", "Cyd"][k % 3] : "", line, speaking, until: 1e9 };
  const now0 = 123456; const pn = performance.now; performance.now = () => now0;
  A.drawTalk(s); B.drawTalk(s); performance.now = pn; n++;
  const la = f32(ra.log) + JSON.stringify(A.S.talkBtn && { ...A.S.talkBtn, talk: !!A.S.talkBtn.talk }), lb = f32(rb.log) + JSON.stringify(B.S.talkBtn && { ...B.S.talkBtn, talk: !!B.S.talkBtn.talk }); calls += ra.log.length;
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 4) console.log("bubble", n, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 200), i + 150) + "\n HZ " + lb.slice(Math.max(0, i - 200), i + 150)); }
}
console.log(n, "bubbles,", calls, "calls:", bad ? bad + " differ" : "all the same");
// (2026-12-05, ^ticket(981): a villager's pitch and rate, the page's voiceToneJS against Talk.hz voiceTone: every kind, ids small and large, beards old and not)
{ const OLD_BEARDS = ["#f5f5f5", "#e0e0e0", "#bdbdbd"]; const VT = new Function("OLD_BEARDS", app.slice(app.indexOf("  function voiceToneJS("), app.indexOf("\n  }\n", app.indexOf("  function voiceToneJS(")) + 5) + "\nreturn voiceToneJS;")(OLD_BEARDS); let vb = 0, vn = 0;
  for (let id = 0; id < 3000; id += 7) for (const kind of [0, 1, 2]) for (const beard of ["#f5f5f5", "#bdbdbd", "#3a2a1a", ""]) { const v = { id: id * 1009 + (id % 5), kind, look: { beard } };
    const a = JSON.stringify(VT(v)), b = JSON.stringify(J.value.voiceTone(kind, v.id, beard, OLD_BEARDS)); vn++; if (a !== b) { vb++; if (vb < 3) console.log("voice", JSON.stringify(v), "JS", a, "HZ", b); } }
  console.log(vn, "voices' pitch and rate:", vb ? vb + " DIFFER" : "all the same"); if (vb) bad++; }
process.exit(bad ? 1 : 0);
