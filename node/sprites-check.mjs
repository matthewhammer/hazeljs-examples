// node/sprites-check.mjs (2026-12-02; Matthew: "let's push draw category to 100%"): placing the pictures. The page's own drawTreeJS,
// drawHouseJS, drawRootChunksJS, drawSwayingJS and drawSpriteJS (world/app.js, run here as they are) against world/draw/Sprites.hz:
// trees of every kind standing (still, swaying, a willow's tassels, opening while the gnome is under one), fallen and falling; houses
// small and big, the gnome in one or not; the roots' chunks in view, with a picture or none; pictures kept whole or in strips, at their
// own scale or not, partly out of view: every call (blits, canvas calls, the rooms and fronts) the same, and the trees' and houses'
// opening.
//   node --stack-size=984 node/sprites-check.mjs <hazel-lib.js>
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
const dk = app.indexOf("  const drawsOf = () => DRAWS || (DRAWS = {"), dtext = app.slice(app.indexOf("{", dk), app.indexOf("} });", dk) + 1);
const SHORT = [...new Set([...dtext.matchAll(/(?:\{|,)\s*([A-Za-z_$][\w$]*)\s*(?=,|\})/g)].map(m => m[1]))];   // (every bare name in the page's DRAWS table, wherever it sits)
const EXTRA = ["treeSprite", "blitRows", "rootChunk", "insideHouse", "drawRoom", "drawHouseFront"];
const MINE = new Set(["drawTree", "drawHouse", "drawRootChunks", "sway", "rand", "landY", "storminess", "villagerAway", "carpetBob", "tailWag", "ladderPush", ...EXTRA]);
function recorder() {
  const log = [];
  const g = { fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, globalAlpha: 1,
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, translate(x, y) { log.push({ op: "translate", x, y }); }, rotate(a) { log.push({ op: "rotate", a }); },
    beginPath() { log.push({ op: "begin" }); }, ellipse(...a) { log.push({ op: "ellipse", a }); }, fill() { log.push({ op: "fill", f: this.fillStyle, al: this.globalAlpha }); },
    stroke() { log.push({ op: "stroke", s: this.strokeStyle, w: this.lineWidth }); }, fillRect(...a) { log.push({ op: "fillRect", a, f: this.fillStyle }); },
    drawImage(img, ...a) { log.push({ op: "drawImage", img: img && img.key, a, al: this.globalAlpha }); } };
  return { g, log };
}
const BODY = `const log = REC.log; let ctx = REC.g; const LINE = false, RCH = 12; let T = W0.T; const S = W0.S, surf0 = W0.surf0, VIEW = W0.VIEW;
  const id = x => x && typeof x === "object" ? (x.key || x.__id || "obj") : x;
  const rec = n => (...a) => { log.push({ op: n, a: a.map(id) }); };
  ${SHORT.filter(n => !MINE.has(n)).map(n => `const ${n} = rec("${n}");`).join(" ")}
  const landY = c => 30, storminess = () => 0, villagerAway = () => false, carpetBob = () => 0, tailWag = () => 0, ladderPush = () => 0, rand = () => 0.5;
  const sway = (seed, k) => W0.lean * k * (1 + (seed % 3) * 0.1);
  const treeSprite = (t, part = "front") => W0.sprite(t, part);
  const blitRows = (sp, sy, sh, dx, dy, f) => { log.push({ op: "blit", sp: sp.key, a: [sy, sh, dx, dy, f], al: ctx.globalAlpha }); };
  const rootChunk = (cx, cy) => ({ ground: (cx + cy) % 3 ? { key: "rg" + cx + ":" + cy } : undefined, front: (cx * cy) % 2 ? { key: "rf" + cx + ":" + cy } : undefined });
  const insideHouse = H => !!H.inside; const drawRoom = rec("drawRoom"), drawHouseFront = rec("drawHouseFront");
  ${fn("underTree")}${fn("drawTreeJS")}${fn("drawHouseJS")}${fn("drawRootChunksJS")}${fn("drawSwayingJS")}${grab(/  const drawSpriteJS = [^\n]*\n/)}
  const SPH = { fn: SH, mode: SH ? "act" : "js" }; const spritesHz = () => !!SPH.fn; const isCatStyle = () => false;
  ${grab(/  const spriteView = [^\n]*\n/)}${grab(/  function drawTree\(t, x, y\) [^\n]*\n/)}${grab(/  function drawHouse\(H0, x, y\) [^\n]*\n/)}${grab(/  function drawRootChunks\(c0, c1, r0, r1, s, which\) [^\n]*\n/)}${grab(/  function drawSwaying\(sp, x, y, k, lean, tassels = false, n = 6\) [^\n]*\n/)}${grab(/  const drawSprite = [^\n]*\n/)}
  ${grab(/  let DRAWS = null;\n  const drawsOf = [\s\S]*?\} \}\);\n/)}
  return { drawTree, drawHouse, drawRootChunks, drawSprite };`;
const page = (SH, REC, W0) => new Function("SH", "REC", "W0", BODY)(SH, REC, W0);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Sprites.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Sprites", text: mod }], tail: "(tree = Sprites.tree, house = Sprites.house, roots = Sprites.roots, swaying = Sprites.swaying, still = Sprites.still)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let bad = 0, calls = 0, n = 0; const tally = {};
for (let m = 0; m < 48; m++) {
  const T = [18, 32, 40, 56][m % 4], lean = [0, 0.0002, 0.03, -0.08, 0.2][m % 5];
  const world = () => {
    const surf0 = new Int32Array(200).fill(40), gx = 50 + (m % 6) * 1.3;
    const trees = Array.from({ length: 10 }, (_, j) => { const t = { __id: "t" + j, x: 45 + j * 2, h: 4 + j % 4, kind: j % 5, seed: j * 7, grow: 0.5 + (j % 3) * 0.25, alive: j % 7 !== 3, fallAt: 1000 + m - j * 9, fallDir: j % 2 ? -1 : 0 };
      if (j % 6 === 2) t.tall = true; if (j % 4 === 1 && m % 2) t.open = 0.5; return t; });
    const houses = Array.from({ length: 4 }, (_, j) => { const h = { __id: "h" + j, x: 40 + j * 5, row: 38, small: j === 3, inside: m % 3 === j }; if (m % 4 === 2) h.open = 0.3; return h; });
    return { T, lean, surf0, S: { frame: 1000 + m, g: m % 9 === 8 ? null : { x: gx * 1000, y: 39.5 * 1000 }, trees, houses }, VIEW: { y0: 300 + (m % 5) * 200, y1: 900 + m * 10 },
      sprite: (t, part) => ({ key: "sp" + t.x + part, deferred: t.x % 11 === 0, res: [40, 20, 56][t.x % 3] * (part === "back" ? 1 : 1), w: 120 + t.x, h: 160 + t.h * 10, ox: 1.5, oy: 3.2, ...(t.tall ? { strips: true, sh: 37 } : {}), cv: { key: "cv" + t.x + part } }), trees2: null };
  };
  const ra = recorder(), rb = recorder(), Wa = world(), Wb = world(), A = page(null, ra, Wa), B = page(J.value, rb, Wb);
  for (const [P, W] of [[A, Wa], [B, Wb]]) {
    for (const t of W.S.trees) P.drawTree(t, (t.x + 0.5) * T, 40 * T);
    for (const h of W.S.houses) P.drawHouse(h, (h.x + 0.5) * T, h.row * T);
    P.drawRootChunks(20 + m, 70 + m, 10, 50, T, m % 2 ? "front" : "ground");
    P.drawSprite({ key: "loose", res: 40, w: 50, h: 60, ox: 1, oy: 2 }, 300 + m, 200, 1 + (m % 3) * 0.5); }
  n++;
  const st = W => JSON.stringify([W.S.trees.map(t => t.open), W.S.houses.map(h => h.open)]);
  for (const e of ra.log) tally[e.op] = (tally[e.op] || 0) + 1;
  const la = JSON.stringify(ra.log) + st(Wa), lb = JSON.stringify(rb.log) + st(Wb); calls += ra.log.length;
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 4) console.log("scene", n, "T", T, "lean", lean, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 400), i + 250) + "\n HZ " + lb.slice(Math.max(0, i - 400), i + 250)); }
}
console.log("ran:", JSON.stringify(tally));
console.log(n, "scenes,", calls, "calls:", bad ? bad + " differ" : "all the same");
process.exit(bad || !tally.blit || !tally.drawImage || !tally.rotate || !tally.drawRoom ? 1 : 0);
