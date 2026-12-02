// node/minimap-check.mjs (2026-12-02; Matthew: "keep going with our campaign --- 100% Hazel, component by component"): the map of
// the whole world. The page's own minimap (world/app.js, run here as it is) with its JavaScript, against the same with
// world/draw/Minimap.hz (its tiles' pixels and its overlay's calls replayed by the page's replayCalls), on made-up worlds with
// ground of every kind, water, gems, rooms, ladders, trees of every kind (felled, tall, growing), great trees with limbs and
// ladders, houses big and small: every pixel and every call on the map the same (numbers as 32-bit floats, colours alike).
//   node --stack-size=984 node/minimap-check.mjs <hazel-lib.js>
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
  };
  return { g, log };
}
const f32 = log => JSON.stringify(log, (k, v) => (typeof v === "number" ? Math.fround(v) : v));

const WW = 96, WH = 48, NN = WW * WH;
const BODY = `const AIR = 0, B_PLASTER = 2, B_WOOD = 3, B_STAIR = 4, F_LADDER = 1, F_STAIR = 3, F_DOOR = 6; const at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const mat = new Uint8Array(NN), fix = new Uint8Array(NN), wat = new Float32Array(NN), bg = new Uint8Array(NN), gem = new Uint8Array(NN), surf0 = new Int32Array(WW);
  const PORES = new Float32Array([0, 0.45, 0.3, 0.42, 0.25, 0.18, 0.12, 0.05, 0, 0]);
  const S = { trees: [], greats: [], houses: [], styles: [] };
  const mapImg = { data: new Uint8ClampedArray(NN * 4) }, mapCtx = { putImageData() {} }, mapCv = {}, map2Cv = { width: WW * 2, height: WH * 2 }; let ctx = null;
  const map2Ctx = REC.g; map2Ctx.clearRect = () => {}; map2Ctx.drawImage = () => {};
  const MMH = { mode: FGH ? "act" : "js", fn: FGH, buf: new Float32Array(1 << 12), at: new Int32Array(1), pal: null, px: null }; const minimapHz = () => !!MMH.fn;
  ${grab(/  const MAPCOL = [^\n]*\n/)}${grab(/  const MC = \(\(\) => \{[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  const map32 = [^\n]*\n/)}
  ${grab(/  const rgbTexts = new Map\(\)[^\n]*\n/)}${grab(/  const rgbText = [^\n]*\n/)}${grab(/  const rgbaText = [^\n]*\n/)}
  const tex = () => null, stoneTile = () => null, GEMS = [], drawLodgeCached = () => {}, LDH = {}, REPLAY_STRS = [], REPLAY_CVS = [];
  ${fn("replayCalls")}${fn("hzPaint")}${fn("minimap")}
  return { mat, fix, wat, bg, gem, surf0, S, minimap, map32, setCtx: g => { ctx = g; } };`;
const page = (FGH, REC) => new Function("WW", "WH", "NN", "FGH", "REC", BODY)(WW, WH, NN, FGH, REC);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Minimap.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Minimap", text: mod }], tail: "(tiles = Minimap.tiles, overlay = Minimap.overlay)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let rs = 1; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, calls = 0;
for (let w = 0; w < 6; w++) {
  const ra = recorder(), rb = recorder(), A = page(null, ra), B = page(J.value, rb);
  for (const W of [A, B]) {
    rs = 900 + w;
    for (let c = 0; c < WW; c++) W.surf0[c] = 16 + Math.round(4 * Math.sin(c / 6 + w));
    for (let i = 0; i < NN; i++) { const r = Math.floor(i / WW), c = i % WW, below = r >= W.surf0[c];
      W.mat[i] = below && rr() < 0.8 ? 1 + Math.floor(rr() * 9) : 0; W.wat[i] = rr() < 0.2 ? rr() : 0; if (rr() < 0.04) W.fix[i] = 1 + Math.floor(rr() * 6); if (rr() < 0.08) W.bg[i] = 1 + Math.floor(rr() * 5); if (W.mat[i] && rr() < 0.04) W.gem[i] = 1 + Math.floor(rr() * 5); }
    W.S.trees = [...Array(18)].map((_, k) => ({ x: 3 + k * 5, alive: rr() < 0.85, h: 4 + rr() * 8, tall: rr() < 0.3, grow: 0.4 + rr() * 0.6, kind: k % 6 }));
    W.S.greats = [...Array(3)].map((_, k) => ({ x: 12 + k * 30, foot: W.surf0[12 + k * 30], h: 18 + Math.floor(rr() * 8), half: 1 + (k % 2), limbs: [...Array(2 + k)].map((_, j) => ({ side: j % 2 ? 1 : -1, y: 4 + j * 3, len: 2 + j })) }));
    W.S.styles = [{ walls: 0xc9a27a, roofc: 0x7a3b2e }, { walls: 0xd8c8a8, roofc: 0x4a6b3a }];
    W.S.houses = [...Array(8)].map((_, k) => ({ x: 6 + k * 11, row: 10 + (k % 3), small: k % 3 === 0, style: k }));
  }
  A.minimap(); B.minimap();
  const pa = JSON.stringify(Array.from(A.map32)), pb = JSON.stringify(Array.from(new Uint32Array(B.map32.buffer)));
  const la = f32(ra.log), lb = f32(rb.log); calls += ra.log.length;
  if (pa !== pb) { bad++; console.log("world", w, "pixels differ"); }
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; console.log("world", w, "calls differ at", i, "\n JS " + la.slice(Math.max(0, i - 200), i + 150) + "\n HZ " + lb.slice(Math.max(0, i - 200), i + 150)); }
}
console.log("6 worlds,", WW * WH * 6, "pixels,", calls, "calls on the map:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
