// node/dreamland-check.mjs (2026-12-05, ^ticket(977); Matthew: "okay -- let's do them", of the making's leftovers): the dreams' and
// the cat level's things placed. The page's own ringsHere (its groups of rings), placeRings and halloweenHere (world/app.js, run here
// as they are) with their JavaScript, against the same functions with world/make/Dreamland.hz placing them: every group, ring,
// jack-o'-lantern and checker cloud the same, number for number, over many made-up worlds (hills, caves, ponds) and seeds, and for
// every doubling of the gnome's jump. No browser: Node and Hazel's library.
//   node --stack-size=984 node/dreamland-check.mjs <hazel-lib.js>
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
const BODY = `const WW = 896, WH = 220, AIR = 0, S = { seed: 1, level: "4", parts: [], confetti: [], beams: [], smoke: [], leaves: [] }, LINE = false;
  const mat = new Uint8Array(WW * WH), wat = new Float32Array(WW * WH), top = new Int16Array(WW), surf0 = new Int32Array(WW), treeMask = new Uint8Array(WW * WH), at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const levelOf = k => ({ "4": { dream: "d" }, "3": {}, "1": { sleep: true, tents: [{ x: 30.5 }, { x: 77.2 }, { x: 403.7 }] } })[k], isCatStyle = () => true, makeHz = () => !!MKH;
  const words = [], rand = () => 0, popWord = () => {}, trophy = () => {}, SND = null, keep = () => {}, GEMAIM = {}, BOTH_DIGGERS = {}, travel = () => {}, workSet = () => {}, jellyGlow = () => 0, hornStab = () => {}, BOT = { on: false }, halloweenHere0 = null;
  ${grab(/  const seededR = [^\n]*\n/)}${grab(/  const hyp = [^\n]*\n/)}${grab(/  const RAINBOW = [^\n]*\n/)}${grab(/  const JELLY_SILVER = [^\n]*\n/)}
  ${grab(/  const CONSTELLATIONS = \[[\s\S]*?\}\];\n/)}${grab(/  const JUMP_UP = [^\n]*\n/)}
  let RINGS = { level: null }; const HW = { key: "", lanterns: [], checkers: [], pops: [] };
  ${grab(/  const FX = \{[\s\S]*?\} \};\n/)}
  ${fn("ringsHere")}${fn("ringGroupsJS")}${grab(/  let RG_NEW = null, RINGS_NEW = null;\n/)}${grab(/  const RING_CAP = [^\n]*\n/)}${fn("placeRings")}${grab(/  let CONSTS_NEW = null, STARS_TMP = null, CONST_FLAT = null;\n/)}${fn("starsOf")}${fn("halloweenHere")}${fn("catTreeMask")}${grab(/  let BEDS = [^\n]*\n/)}${grab(/  let BEDS_NEW = null;\n/)}${fn("bedsHere")}${grab(/  const TREE_LOOK = [^\n]*\n[^\n]*\n/)}
  const world = seed => { S.seed = seed; S.rooms = Array.from({ length: 6 }, (_, i) => ({ x: 50 + i * 70 + seed, y: 120 + i, h: 4, things: [{ kind: 1, at: 3 + i, w: 12 }, { kind: (i + seed) % 3, at: 20, w: 8 }, { kind: 1, at: 31, w: 9 + i % 2 }] })); RINGS = { level: null }; HW.key = ""; mat.fill(0); wat.fill(0);
    treeMask.fill(0); S.trees = []; for (let c = 0; c < WW; c++) { const t = 110 + Math.round(8 * Math.sin(c / 23 + seed) + 3 * Math.sin(c / 5.3 * (1 + seed % 3))); top[c] = t; surf0[c] = t;
      if (c % 9 === seed % 9) S.trees.push({ x: c, h: 4 + (c * 7 + seed) % 9, kind: (c + seed) % 5, alive: c % 37 !== 0, grow: c % 23 === 0 ? 0.6 : 1, ...(c % 41 === 0 ? { tall: true } : {}) }); for (let r = t; r < WH; r++) mat[at(c, r)] = 1; }
    for (let c = 40 + seed % 30; c < WW - 40; c += 61) for (let r = top[c] - 3; r < top[c]; r++) for (let d = 0; d < 6; d++) { mat[at(c + d, r)] = d % 2 ? 1 : 0; wat[at(c + d + 1, r - 1)] = d % 3 === 0 ? 0.8 : 0; } };
  return { S, world, catTreeMask, treeMask, bedsHere, ringsHere, placeRings, halloweenHere, get RINGS() { return RINGS; }, HW, setLevel: k => { S.level = k; }, setBoost: b => { S.jumpBoost = b; } };`;
const page = MKH => new Function("MKH", BODY)(MKH);
const pre = fs.readFileSync(new URL("make/dreamland-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("make/Dreamland.hz", ROOT), "utf8");
const J1 = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Dreamland", text: mod }], tail: "(ringGroups = Dreamland.ringGroups, ringsPlace = Dreamland.ringsPlace, halloween = Dreamland.halloween)" });
const J2 = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Dreamstars", text: fs.readFileSync(new URL("make/Dreamstars.hz", ROOT), "utf8") }], tail: "(catMask = Dreamstars.catMask, beds = Dreamstars.beds, constsPlace = Dreamstars.constsPlace)" });
const J = J1 && J1.ok && J1.compiled && J2 && J2.ok && J2.compiled ? { ok: true, compiled: true, value: { ...J1.value, ...J2.value } } : (J1 && J1.ok && J1.compiled ? J2 : J1);
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
let bad = 0, n = 0, rings = 0, things = 0, stars = 0;
const differ = (what, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) return false; bad++; let i = 0; while (x[i] === y[i]) i++;
  console.log(what, "differs at", i, "\n JS " + x.slice(Math.max(0, i - 200), i + 150) + "\n HZ " + y.slice(Math.max(0, i - 200), i + 150)); return true; };
for (const seed of [1, 2, 7, 12, 99, 12345, 777, 31]) {
  if (bad >= 3) break; const A = page(null), B = page({ fn: J.value });
  // (a dream: the groups and the rings, then the rings again for each doubling of the jump)
  for (const W of [A, B]) { W.world(seed); W.setLevel("4"); W.setBoost(0); W.ringsHere(); }
  n++; rings += A.RINGS.list.length; stars += A.RINGS.stars.length; if (differ("seed " + seed + " groups, rings and constellations", [A.RINGS.groups, A.RINGS.list, A.RINGS.stars], [B.RINGS.groups, B.RINGS.list, B.RINGS.stars])) continue;
  for (const boost of [1, 2, 3, 5, 8, 12]) {   // (8 and 12: past the cap of 256 rings an arc, ^ticket(963))
    for (const W of [A, B]) { W.setBoost(boost); W.ringsHere(); } n++; rings += A.RINGS.list.length;
    if (differ("seed " + seed + " boost " + boost, [A.RINGS.groups, A.RINGS.list], [B.RINGS.groups, B.RINGS.list])) break; }
  // (the cat level's Halloween)
  for (const W of [A, B]) { W.setLevel("3"); W.halloweenHere(); } n++; things += A.HW.lanterns.length + A.HW.checkers.length;
  differ("seed " + seed + " Halloween", [A.HW.lanterns, A.HW.checkers], [B.HW.lanterns, B.HW.checkers]);
  { const ba = (A.setLevel("1"), A.bedsHere()), bb = (B.setLevel("1"), B.bedsHere()); n++; things += ba.length; differ("seed " + seed + " beds", ba, bb); }
  for (const W of [A, B]) W.catTreeMask(); n++; things += A.treeMask.reduce((a, v) => a + v, 0);
  if (A.treeMask.some((v, i) => v !== B.treeMask[i])) { bad++; const i = A.treeMask.findIndex((v, j) => v !== B.treeMask[j]); console.log("seed", seed, "trees' mask differs at tile", i % 896, Math.floor(i / 896), A.treeMask[i], B.treeMask[i]); }
}
console.log(n, "placings,", rings, "rings,", stars, "constellations,", things, "lanterns, checker clouds and trees' tiles marked:", bad ? "DIFFER" : "all the same");
console.log(bad ? "DREAMLAND-CHECK: DIFFER" : "DREAMLAND-CHECK: all the same");
process.exit(bad ? 1 : 0);
