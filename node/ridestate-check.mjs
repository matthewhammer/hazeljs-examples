// node/ridestate-check.mjs (2026-12-05, ^ticket(979); Matthew: "okay -- let's do them", of the rides): the rides' state. The page's own
// rideOnJS, rideHaveJS, nearCloverJS, ridesCanJS, nextRideJS, rideWantedJS, ridePickJS, carpetHitsJS, jellyHitsJS and carpetAfterTripJS
// (world/app.js, run here as they are) against page/RideState.hz, on many made-up worlds: rides on, had or missing, Clover near or far,
// tame or with carrots or neither, the ride used last, the arrows held; the carpet and the jellyfish at many places by ground, boulders,
// water and the world's edges; picks from the rides' menu, open or shut. Every answer, every call of the page (boulders, the menu, the
// rides got on) and the world after the same both ways. No browser: Node and Hazel's library.
//   node --stack-size=984 node/ridestate-check.mjs <hazel-lib.js>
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
const tail = grab(/  const RS_TAIL = "([^"]*)";/).match(/"([^"]*)"/)[1];
const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("page/RideState.hz", ROOT), "utf8");
const t0 = Date.now(), J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "RideState", text: mod }], tail });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const BODY = `const S = W0.S, log = W0.log, WW = 40, WH = 30, AIR = 0, mat = W0.mat, wat = W0.wat, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH, at = (c, r) => r * WW + c;
  const boulderAt = (c, r) => { log.push(["boulderAt", c, r]); return (c * 3 + r) % 11 === 0; };
  const ridePopOpen = () => (log.push(["ridePopOpen"]), W0.open), ridePop = b => log.push(["ridePop", b]), rideOnto = k => log.push(["rideOnto", k]);
  ${grab(/  const nearCloverJS = [^\n]*\n/)}${grab(/  const carpetHitsJS = [^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  const jellyHitsJS = [^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}
  ${grab(/  const nextRideJS = [^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  const rideHaveJS = [^\n]*\n/)}${grab(/  const rideOnJS = [^\n]*\n/)}${grab(/  const rideWantedJS = [^\n]*\n/)}${grab(/  const ridesCanJS = [^\n]*\n/)}
  ${fn("ridePickJS")}${fn("carpetAfterTripJS")}
  const nearClover = nearCloverJS, rideHave = rideHaveJS, ridesCan = ridesCanJS, carpetHits = carpetHitsJS;
  return { rideOn: () => rideOnJS() || "", rideHave: rideHaveJS, nearClover: nearCloverJS, ridesCan: ridesCanJS, nextRide: nextRideJS, rideWanted: () => rideWantedJS() || "", ridePick: ridePickJS, carpetHits: carpetHitsJS, jellyHits: jellyHitsJS, afterTrip: carpetAfterTripJS };`;
let seed = 31; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], b = p => rnd() < p;
const mat = new Uint8Array(40 * 30).map((_, i) => (i / 40 | 0) > 20 || (i % 40 === 7 && (i / 40 | 0) > 12) ? 1 : 0), wat = new Float32Array(40 * 30).map((_, i) => (i % 40 > 25 && (i / 40 | 0) > 15) ? 0.8 : 0);
const world = () => ({ g: b(0.95) ? { x: rnd() * 40000, y: rnd() * 30000, vx: 5, vy: 6, ground: b(0.5), climb: b(0.2), face: 1 } : null, mount: b(0.8) ? { x: rnd() * 40000, y: rnd() * 30000, tame: b(0.5) } : undefined,
  ride: { on: b(0.2) }, carpet: b(0.9) ? { have: b(0.6), on: b(0.3), vx: 3, vy: 4 } : undefined, tail: b(0.8) ? { have: b(0.5), on: b(0.2) } : null, jelly: b(0.7) ? { have: b(0.5), on: b(0.2) } : null,
  carrots: b(0.5) ? Math.floor(rnd() * 3) : undefined, use: pick(["clover", "carpet", "tail", "jelly", undefined, null, "boat"]), keys: { left: b(0.4), right: b(0.4), up: b(0.4), down: b(0.4) } });
let bad = 0, n = 0, calls = 0; const tally = {};
for (let w = 0; w < 400 && bad < 3; w++) {
  const S0 = world(); if (b(0.3) && S0.mount && S0.g) { S0.mount.x = S0.g.x + (rnd() - 0.5) * 3000; S0.mount.y = S0.g.y + (rnd() - 0.5) * 2600; }
  const open = b(0.6), mk = () => { const W0 = { S: JSON.parse(JSON.stringify(S0, (k, v) => v === undefined ? "__u" : v), (k, v) => v === "__u" ? undefined : v), log: [], mat, wat, open }; return W0; };
  const WA = mk(), WB = mk(), A = new Function("W0", BODY)(WA), d = { world: WB.S, mat, wat, ww: 40, wh: 30, boulderAt: (c, r) => { WB.log.push(["boulderAt", c, r]); return (c * 3 + r) % 11 === 0; },
    ridePopOpen: () => (WB.log.push(["ridePopOpen"]), open), ridePop: x => WB.log.push(["ridePop", x]), rideOnto: k => WB.log.push(["rideOnto", k]) };
  const x = rnd() * 44 - 2, y = rnd() * 34 - 2, which = pick(["clover", "carpet", "tail", "jelly", "boat"]);
  const asks = [["rideOn", [], []], ["rideHave", [which], [which]], ["nearClover", [], []], ["ridesCan", [], []], ["nextRide", [], []], ["rideWanted", [], []], ["carpetHits", [x, y], [x, y]], ["jellyHits", [x, y], [x, y]], ["ridePick", [which], [which]], ["afterTrip", [], []]];
  for (const [name, aa, ba] of asks) {
    const ra = A[name](...aa), hn = { rideOn: "rsOn", rideHave: "rsHave", nearClover: "rsNear", ridesCan: "rsCan", nextRide: "rsNext", rideWanted: "rsWanted", ridePick: "rsPick", carpetHits: "rsCarpetHits", jellyHits: "rsJellyHits", afterTrip: "rsAfterTrip" }[name];
    const rb = J.value[hn](d, ...ba); n++; calls += WA.log.length; tally[name + "=" + JSON.stringify(ra)] = (tally[name + "=" + JSON.stringify(ra)] || 0) + 1;
    const ja = JSON.stringify([ra === undefined ? null : ra, WA.S, WA.log]), jb = JSON.stringify([rb === undefined ? null : rb, WB.S, WB.log]);
    if (ja !== jb) { bad++; let i = 0; while (ja[i] === jb[i]) i++; console.log("world", w, name, JSON.stringify(aa), "differs at", i, "\n JS " + ja.slice(Math.max(0, i - 200), i + 200) + "\n HZ " + jb.slice(Math.max(0, i - 200), i + 200)); break; }
    WA.log.length = 0; WB.log.length = 0; } }
console.log(n, "answers,", calls, "calls of the page; answers seen:", Object.keys(tally).length);
console.log(bad ? "RIDESTATE-CHECK: DIFFER" : "RIDESTATE-CHECK: all the same");
process.exit(bad ? 1 : 0);
