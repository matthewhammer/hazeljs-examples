// node/hud-check.mjs (2026-12-02, the drawing toward 100%: hud()'s drawing moved out, piece by piece): the HUD. The page's own
// hudMapMarksJS (world/app.js, run here as it is) against world/draw/Hud.hz drawing on the canvas by call: the overview map's marks
// (the view's box, things to find, some taken, the finder's gem or none, the gnome) at HUD scales, map sizes and moments: every call
// on the canvas the same.
//   node --stack-size=984 node/hud-check.mjs <hazel-lib.js>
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
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineCap: "butt", lineJoin: "miter", globalAlpha: 1, imageSmoothingEnabled: false,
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
    drawImage(img, ...args) { log.push({ op: "drawImage", img: img && img.key, args, alpha: this.globalAlpha, smooth: this.imageSmoothingEnabled }); }, strokeRect(...args) { log.push({ op: "strokeRect", args, line: style(this.strokeStyle), width: this.lineWidth }); },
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

const BANNERS = ["🎉 All the gems!", "You found the super climbing gear — now up the great trees, and into the crowns, and across the limbs to the next tree", "", "a  double  spaced banner", "🧞 The magic carpet!", "word"];
const LINES = ["🏃 1:23 · ⛏️ 1,234 of 50,000 · 12 chunks · pass 2  ❤️❤️❤️🤍🤍  💎 3 of 40  🥕 2  🧞  →→ windy  🕳️ 4 m down", "❤️❤️❤️❤️❤️  💎 0 of 12  ·  🌿 on the land", "", "a", "🏃 0:05 · items · 3/13 · the stair tree: limb 12 m up · a very long piece of words indeed to break  ·  tail", "·  lone  ·", "x   y    z"];
const CELLS = ["soil  ·  2 roots  ·  a gem!", "", "  ·  the second part only", "one very long cell word list  ·  that must wrap  ·  over lines  ·  more and more  ·  and more"];
const KINDS = ["climb", "good", "super", "carrot", "shoes", "tail", "cathead", "finder", "flippers", "climber", "carpet", "gear", "jelly"];
const BODY = `let ctx = REC.g; const S = W0.S; const LINE = false, WW = 896, WH = 220; let VW = W0.VW, VH = W0.VH;
  const ITEM = new Proxy({}, { get: (o, k) => ({ icon: "i" + String(k).length + String(k)[0], label: String(k) }) });
  const pick = () => 0, catTail = () => 0, catHeadGem = () => 0, gemCompass = () => 0, carpetTop = s => ({ cv: {}, W: 50, H: 14 });
  const cv = { height: W0.ch }, SHARE = { pct: W0.pct }, map2Cv = { key: "map" }, words = [], GEMAIM = W0.GEMAIM, gem = W0.gem, hasFinder = () => W0.finder;
  const HDH = { fn: HH, mode: HH ? "act" : "js" }; const hudHz = () => !!HDH.fn;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("hudMapMarksJS")}${fn("hudMapJS")}${fn("hudMap")}${fn("hudNotesJS")}${fn("hudNotes")}${grab(/  const shareText = [^\n]*\n/)}${fn("perfBoxJS")}${fn("perfBox")}${fn("hudBannerJS")}${fn("hudBanner")}${fn("hudStatusJS")}${fn("hudStatus")}${fn("hudCellJS")}${fn("hudCell")}${fn("hudAirJS")}${grab(/  function hudAir\(k, below, air\) [^\n]*\n/)}
  return { hudMap, hudBanner, hudStatus, hudCell, hudAir, hudNotes, perfBox, S, SHARE };`;
const page = (HH, REC, W0) => new Function("HH", "REC", "W0", BODY)(HH, REC, W0);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Hud.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Hud", text: mod }], tail: "(map = Hud.map, banner = Hud.banner, status = Hud.status, cell = Hud.cell, air = Hud.air, notes = Hud.notes, perfBox = Hud.perfBox)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let bad = 0, calls = 0, n = 0, marks = 0, notes = 0, perfs = 0, banners = 0, statuses = 0, lines = 0, cells = 0;
for (const k of [1, 1.37, 2.2]) for (let m = 0; m < 20; m++) {
  const W = 700 + m * 97, mw = Math.min(W * 0.3, 340 * k), mh = mw * 220 / 896, mx = W - mw - 10 * k, my = 10 * k + (m % 3) * 31.5;
  const VW = 20 + (m % 5) * 3.7, VH = 11 + (m % 3) * 2.9, gx = 30 + m * 41.3, gy = 20 + m * 9.1;
  const world = () => { const gi = m % 4 === 3 ? -1 : (40 + m * 7) * 896 + 300 + m * 977;
    const gem = new Uint8Array(896 * 220); if (gi >= 0 && m % 4 !== 2) gem[gi] = 1;
    return { ch: 500 + m * 31, pct: m % 5 === 0 ? null : [1, 0.9967, 0.99961, 0, 0.0004, 0.29, 0.57][m % 7] !== undefined && m % 3 === 0 ? [1, 0.9967, 0.99961, 0, 0.0004, 0.29, 0.57][m % 7] : (m * 0.0517) % 1, /* (and the shares that read 100, 99.7, 99.9, 0.0: shareText) */ VW, VH, GEMAIM: { i: gi }, gem, finder: m % 5 !== 4,
      S: { map: m % 4 !== 1, hudBox: m % 3 === 0 ? { left: 40 + m * 30, bottom: 50 + m } : null, banner: { t: 900 + m * 401.3, text: BANNERS[m % BANNERS.length] }, cam: { x: gx - VW / 2 + 0.37, y: gy - VH / 2 - 0.21 }, items: KINDS.map((kind, j) => ({ kind, x: 10 + j * 61.7 + m, y: 15 + (j * 37 + m * 11) % 190, taken: (j + m) % 6 === 0 })) } }; };
  const ra = recorder(), rb = recorder(), A = page(null, ra, world()), B = page(J.value, rb, world());
  const now = 1000 + m * 437.7; for (const fsOn of [false, true]) { A.S.hudLayout = {}; B.S.hudLayout = {}; A.hudMap(W, k, now, gx, gy, fsOn); B.hudMap(W, k, now, gx, gy, fsOn);
    if (JSON.stringify(A.S.hudLayout.map) !== JSON.stringify(B.S.hudLayout.map)) { bad++; console.log("map box", JSON.stringify(A.S.hudLayout.map), JSON.stringify(B.S.hudLayout.map)); } } n++;
  for (const R of [[A, ra], [B, rb]]) { const P = R[0], lh = Math.max(13, (500 + m * 31) / 50), bh = P.SHARE.pct == null ? 0 : Math.round(lh * 0.85), fps = [61, 47.5, 30, 55, 40][m % 5];
    P.perfBox(R[1].g, [`${fps} fps · 16.7 ms a frame · worst 40 ms`, "world 3.2 ms · drawing 9.1 ms", "trees 4.0 · sky 1.2 · tunnels 0.9"].slice(0, 1 + m % 3), 10, 300 - m, 280 + m * 3, lh, bh, fps); } perfs++;
  for (const [bgLine, tabs] of [["", 1], ["⏳ the dig's count · 1.3 s", 1], ["", 3], ["⏳ parts · 0.4 s   ⏳ the map · 12.0 s", 2]]) { const na = A.hudNotes(k, 100 + m, bgLine, tabs), nb = B.hudNotes(k, 100 + m, bgLine, tabs); notes++; if (na !== nb) { bad++; console.log("notes below", na, nb); } }
  A.hudBanner(W, 400 + m * 23, k, now); B.hudBanner(W, 400 + m * 23, k, now); banners++;
  for (const Wv of [W, 300 + m * 11, 1600]) { const line = LINES[(m + Wv) % LINES.length], cw = CELLS[(m + Wv) % CELLS.length];
    for (const R of [ra, rb]) R.g.font = `${Math.round(18 * k)}px sans-serif`;
    const sa = A.hudStatus(Wv, k, line), sb = B.hudStatus(Wv, k, line); statuses++; lines += sa.n;
    if (JSON.stringify([sa.y0, sa.tw, sa.n, sa.below]) !== JSON.stringify([sb.y0, sb.tw, sb.n, sb.below])) { bad++; if (bad < 4) console.log("status", JSON.stringify(line), "W", Wv, "\n JS", JSON.stringify(sa), "\n HZ", JSON.stringify(sb)); }
    if (cw) { const ba = A.hudCell(Wv, k, cw, sa.below), bb = B.hudCell(Wv, k, cw, sb.below); cells++; if (ba !== bb) { bad++; console.log("cell below", ba, bb); } }
    const airv = (m * 97 + Wv) % 600; A.hudAir(k, sa.below, airv); B.hudAir(k, sb.below, airv); }
  const la = f32(ra.log), lb = f32(rb.log); calls += ra.log.length; marks += ra.log.filter(e => e.op === "text").length;
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 4) console.log("frame", n, "k", k, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 300), i + 200) + "\n HZ " + lb.slice(Math.max(0, i - 300), i + 200)); }
}
console.log(n, "frames of the map,", marks, "marks,", banners, "banners,", statuses, "status boxes (" + lines + " lines),", cells, "cell boxes and as many air bars,", notes, "notes,", perfs, "developer boxes,", calls, "calls:", bad ? bad + " differ" : "all the same");
process.exit(bad || !marks ? 1 : 0);
