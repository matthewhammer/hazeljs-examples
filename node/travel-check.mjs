// node/travel-check.mjs (2026-12-02; Matthew: "let's do the world update"): through the vortex. The page's own travelJS (world/app.js, run
// here as it is) against world/step/Travel.hz travel: levels known and not, made fresh, made again as they were left, left in an earlier
// shape, throwing as they are made or made again; the rides had and on, the hero, the points, the bot, a vortex's way out or the start:
// every call (snapshot, restore, build, keep, the banner, the welcome) and the world after each trip the same both ways.
//   node --stack-size=984 node/travel-check.mjs <hazel-lib.js>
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
let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock }, configurable: true, writable: true });
const BODY = `const log = W0.log, S = W0.S, SND = W0.SND, BOT = W0.BOT, top = W0.top;
  const HEROES = { dad: {}, mom: {}, kid: {} }, console = { error: e => log.push(["console.error", String(e && e.message || e)]) };
  const LEVELS = { "1": { v: 1, seed: 7, name: "Home" }, "2": { v: 3, seed: 11, name: "Sky Garden", by: "N the maker", dig: false, welcome: { label: "🐙", text: "Fly!" } }, "3": { v: 1, seed: 13, name: "Deep", by: "M", hello: "🐱 The cat level, its own hello" }, "4": { v: 2, seed: 99, name: "Broken" } };
  const H = () => W0.rules, levelOf = k => (log.push(["levelOf", k]), LEVELS[k] || null);
  const snapshot = () => { log.push(["snapshot", S.level]); return { level: S.level, seed: S.seed, levelV: (LEVELS[S.level] || {}).v, g: { ...S.g }, away: S.away, note: "kept " + S.level }; };
  const restore = (h, d) => { log.push(["restore", d.level, d.note, Object.keys(d).join(",")]); if (d.level === "4") throw new Error("level 4 would not come back"); S.level = d.level; S.seed = d.seed; S.g = { ...d.g }; S.away = d.away; S.vortex = d.level === "1" ? { arrive: { x: 3.4, y: 9, face: -1 } } : null; if (d.level === "3") S.hero = "kid"; };
  const build = (h, seed) => { log.push(["build", seed, S.level]); if (seed === 99) throw "a world that would not be made"; S.g = { x: 1, y: 1, tool: 0, fresh: seed }; S.vortex = seed === 11 ? { arrive: { x: 2.5, y: 4, face: 0 }, armed: true } : null; S.start = { x: 12500 + seed * 1000 }; if (seed === 13) S.jelly = null; if (seed === 11) S.hero = "mom"; };
  const keep = (k, v) => log.push(["keep", k, v]), heroPicker = () => log.push(["heroPicker"]), digButton = () => log.push(["digButton"]), keepWorld = () => log.push(["keepWorld"]);
  const powerNote = (k, o) => log.push(["powerNote", k, JSON.stringify(o)]);
  const arriveBy = (from, to) => log.push(["arriveBy", from, to]); const travelHzSafe = to => TVH.fn.travel(travelsOf(), to), dreamWay = (f, t) => t, wokeUp = () => {}, forgetDreams = () => {}, carpetAfterTrip = () => {}, TRAVEL_HZ_OK = true;   // (the check still compares Hazel's travel with the page's)   // (2026-12-04: the page's, out by another doorway; here only noted)
  const TVH = { fn: TV, mode: TV ? "act" : "js" }; const travelHz = () => !!TVH.fn;
  ${grab(/  let TRAVELS = null;\n  const travelsOf = [^\n]*\n[^\n]*\n[^\n]*\n/)}${grab(/  function travel\(to\) [^\n]*\n/)}${fn("travelJS")}
  return { travel };`;
const page = (TV, W0) => new Function("TV", "W0", BODY)(TV, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Travel.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Travel", text: mod }], tail: "(travel = Travel.travel, arriveBy = Travel.arriveBy)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
let seed = 2; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const run = TV => {
  seed = 2; clock = 0; const log = [];
  const top = new Int16Array(200); for (let c = 0; c < 200; c++) top[c] = 20 + (c % 9);
  const W = { log, top, rules: { rules: true }, BOT: { on: false }, SND: { gem: () => log.push(["gem"]) },
    S: { level: "1", seed: 7, g: { x: 5000, y: 3000, tool: 2, kit: 5, gear: true, climbPack: true, air: 400 }, hearts: 4, points: 17.9, hero: "dad", away: {}, cam: { set: true }, start: { x: 12500 },
      carpet: { have: true, on: false }, tail: { have: false, on: false }, jelly: { have: false, on: false, vx: 3 }, ride: { on: true }, vortex: { arrive: { x: 50.5, y: 10, face: 1 }, armed: true } } };
  const P = page(TV, W), S = W.S, out = [];
  const trips = ["2", "1", "3", "1", "x", "4", "2", "1", "2", "3", "4", "1", "3", "2", "1"];
  for (let i = 0; i < 60; i++) {
    clock += 1000;
    const to = trips[i % trips.length];
    if (i % 3 === 0) S.carpet.on = !S.carpet.on; if (i % 4 === 1) S.tail.have = true, S.tail.on = rnd() < 0.5; if (S.jelly && i % 5 === 2) S.jelly.have = true, S.jelly.on = true;
    if (i % 7 === 3) S.hero = ["mom", "kid", "nobody", "dad"][i % 4]; if (i % 11 === 5) W.BOT.on = !W.BOT.on; if (i === 20) W.rules = null; if (i === 23) W.rules = { rules: 2 };
    if (i === 30) delete S.g.air; if (i === 33) S.g = null; if (i === 34) S.g = { x: 2000, y: 1000, tool: 1 };
    if (i % 13 === 6) for (const k of Object.keys(S.away)) S.away[k].levelV = 0;
    P.travel(to);
    out.push(JSON.stringify(S));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: log.length, kinds: [...new Set(log.map(e => e[0]))].sort().join(" ") };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 400), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 400), i + 300)); }
console.log("60 trips,", A.n, "calls (", A.kinds, "):", bad ? bad + " differ" : "all the same");
// (2026-12-05, ^ticket(978): out by the doorway that leads back, the page's arriveByJS against Travel.hz arriveBy: the doorway to the level
// come from, if any; not when the trip went nowhere, to another level, with no gnome or no doorways)
{ const AJS = new Function("S", "keepWorld", fn("arriveByJS") + "return arriveByJS;");
  const P0 = () => [{ to: "1", x: 3, arrive: { x: 4.5, y: 19.2, face: -1 }, armed: true }, { to: "3", x: 50, arrive: { x: 48.25, y: 18 }, armed: true }, { x: 9, arrive: { x: 1, y: 1 } }, { to: "1", x: 60, arrive: { x: 9, y: 9 }, armed: true }];
  let k = 0;
  for (const [from, to, level, ps, g] of [["1", "2", "2", P0(), true], ["3", "2", "2", P0(), true], ["5", "2", "2", P0(), true], ["2", "2", "2", P0(), true], ["1", "2", "4", P0(), true], ["1", "2", "2", P0(), false], ["1", "2", "2", undefined, true], ["3", "2", "2", [], true]]) {
    const mk = () => ({ level, portals: ps && JSON.parse(JSON.stringify(ps)), g: g ? { x: 7, y: 8, vx: 3, vy: 4, face: 1, ground: true } : null, cam: { set: true, x: 1 } }), SA = mk(), SB = mk(), la = [], lb = [];
    AJS(SA, () => la.push("keepWorld"))(from, to); J.value.arriveBy({ world: SB, keepWorld: () => lb.push("keepWorld") }, from, to); k++;
    const x = JSON.stringify([SA, la]), y = JSON.stringify([SB, lb]); if (x !== y) { bad++; console.log("out by the doorway", from, to, level, "\n JS " + x + "\n HZ " + y); } }
  console.log(k, "ways out by a doorway:", bad ? "DIFFER" : "all the same"); }
process.exit(bad ? 1 : 0);
