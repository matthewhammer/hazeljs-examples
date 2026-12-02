// node/placed-check.mjs (2026-12-02, making toward 100%): what a level places by hand. The page's own placeHandJS (world/app.js, run
// here as it is) against world/make/Placed.hz pushing new objects onto the page's lists (placeHand): made-up levels with coins in
// groups of every shape (arc, ring, column, wave, a row, one unknown), of none, one or many, some inside rock or under the land; cat
// head gems in caves (some caves missing) and in the sky; rainbow clouds with a width and without: the coins, the things, the rainbow
// clouds and the counts the same afterwards, field for field.
//   node --stack-size=984 node/placed-check.mjs <hazel-lib.js>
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
const BODY = `const WW = 200, WH = 80; const { mat, surf0 } = W0; const S = { coins: [], items: [{ kind: "climb", x: 1, y: 2, taken: false }], rainbows: [] };
  ${grab(/  const AIR = 0, [^\n]*\n/)}${grab(/  const inside = [^\n]*\n/)}
  const at = (c, r) => r * WW + c, ITEM = {}, words = [], ctx = null;
  const MKH = { fn: MH, mode: MH ? "act" : "js" }; const makeHz = () => !!MKH.fn;
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("placeHandJS")}${fn("placeHand")}
  return { placeHand, S };`;
const page = (MH, W0) => new Function("MH", "W0", BODY)(MH, W0);
const pre = fs.readFileSync(new URL("make/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("make/Placed.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Placed", text: mod }], tail: "(placed = Placed.placed)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, ri = n => Math.floor(rnd() * n);
const WW = 200, WH = 80, SHAPES = ["arc", "ring", "column", "wave", "row", "zigzag"];
let bad = 0, n = 0, coins = 0, cats = 0, clouds = 0;
for (let w = 0; w < 40; w++) {
  const mat = new Uint8Array(WW * WH), surf0 = new Int32Array(WW);
  for (let c = 0; c < WW; c++) { surf0[c] = 30 + Math.round(8 * Math.sin(c / 13 + w)); for (let r = surf0[c]; r < WH; r++) mat[r * WW + c] = 1; }
  for (let k = 0; k < 30; k++) { const c = ri(WW), r = ri(WH); mat[r * WW + c] = 1; }   // (rock in the sky: a coin there left out)
  const caves = Array.from({ length: ri(5) }, () => ({ x: ri(WW - 10), w: 3 + ri(12), low: 40 + ri(30), y: 0, h: 3 }));
  const LV = w % 7 === 3 ? {} : {
    coins: { groups: Array.from({ length: ri(6) }, (_, j) => ({ x: ri(WW), up: ri(12) - 2, n: [0, 1, 2, 5, 9, 12.7][ri(6)], shape: SHAPES[(j + w) % SHAPES.length] })) },
    catHeads: w % 5 === 1 ? undefined : { need: w % 2 ? 7 : undefined, at: Array.from({ length: ri(5) }, (_, j) => j % 2 ? { cave: ri(6) } : { x: ri(WW), up: 3 + ri(6) }) },
    rainbows: w % 4 === 2 ? undefined : { points: w % 3 ? 150 : undefined, at: Array.from({ length: ri(4) }, (_, j) => ({ x: ri(WW), up: 5 + ri(8), w: j % 2 ? 4 + ri(5) : undefined })) } };
  const A = page(null, { mat, surf0 }), B = page(J.value, { mat, surf0 });
  A.placeHand(LV, caves); B.placeHand(LV, caves); n++;
  const pick = P => JSON.stringify([P.S.coins, P.S.items, P.S.rainbows, P.S.coinTotal, P.S.catNeed, P.S.rainbowPts, P.S.rainbowBack]);
  coins += A.S.coins.length; cats += A.S.items.length - 1; clouds += A.S.rainbows.length;
  if (pick(A) !== pick(B)) { bad++; if (bad < 4) { const a = pick(A), b = pick(B); let i = 0; while (a[i] === b[i]) i++; console.log("level", w, "differs at", i, "\n JS", a.slice(Math.max(0, i - 200), i + 200), "\n HZ", b.slice(Math.max(0, i - 200), i + 200)); } }
}
console.log(n, "levels:", coins, "coins,", cats, "cat head gems,", clouds, "rainbow clouds;", bad ? bad + " differ" : "all the same");
process.exit(bad || !coins || !cats || !clouds ? 1 : 0);
