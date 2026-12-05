// node/drive-check.mjs (2026-12-02; Matthew: "let's do the world update"): the gnome's step and its rides'. The page's own gnomeStepJS,
// jellyStepJS and carpetStepJS (world/app.js, run here as they are) against world/step/Drive.hz gnome, jelly and carpet: rules that write
// down each call and answer from what they are given (Hazel's and the JavaScript twins told apart), a scripted run of keys, the rides on
// and off, the cat tail flying, the twins asked for by ?jstail ?jsjelly ?jsfly, and every event a step can tell (a tile dug, a splash,
// out of breath, a low note, a pulse): every call, its arguments, and the world after each step the same both ways.
//   node --stack-size=984 node/drive-check.mjs <hazel-lib.js>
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
const BODY = `const catHero = () => false, sleepTry = () => false; const log = W0.log, S = W0.S, Q = W0.Q, SND = W0.SND; const digOK = () => S.level === "1";
  const rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a)]); return f ? f(...a) : undefined; };
  const near = rec("near", g => ({ cx: Math.floor(g.x / 1000), cy: 3 })), nearWide = rec("nearWide", g => ({ wide: Math.floor(g.x / 1000) }));
  const digOut = rec("digOut"), hurt = rec("hurt"), pickups = rec("pickups"), jellyPulsed = rec("jellyPulsed"), rideStep = rec("rideStep");
  const tailJS = rec("tailJS", W0.tail("js")), jellyJS = rec("jellyJS", W0.jelly("js")), flyJS = rec("flyJS", W0.fly("js"));
  const DVH = { fn: DV, mode: DV ? "act" : "js" }; const driveHz = () => !!DVH.fn;
  ${grab(/  let DRIVES = null;\n  const drivesOf = [^\n]*\n[^\n]*\n/)}  const FAST_FALL = { vy: 200 }, openSky = () => false;
${fn("gnomeStep")}${grab(/  function gnomeStep0\(h\) [^\n]*\n/)}${fn("gnomeStepJS")}
  ${grab(/  function jellyStep\(h\) [^\n]*\n/)}${fn("jellyStepJS")}${grab(/  function carpetStep\(h\) [^\n]*\n/)}${fn("carpetStepJS")}
  return { gnomeStep };`;
const page = (DV, W0) => new Function("DV", "W0", BODY)(DV, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Drive.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Drive", text: mod }], tail: "(gnome = Drive.gnome, jelly = Drive.jelly, carpet = Drive.carpet)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
// the rules: answers from what they are given, each its own way, so a call with other arguments shows
const evs = [0, 0, 1, 3, 4, 5, 0, 2];
const stepR = who => (g, n, p) => ({ x: g.x + p.dx * 90 + (p.dash ? 7 : 0), y: g.y + (p.jump ? -200 : 30) + (p.up ? -3 : 0) + (p.down ? 3 : 0), vx: p.dx * 90, vy: 5, face: p.dx || g.face, ground: !p.jump, climb: false, swim: false, under: false, air: 600, gear: !!g.gear, tool: g.tool | 0, kit: g.kit | 0,
  dc: (g.x / 1000 | 0) % 3 === 0 ? 4 : -1, dr: 7, dt: 0, ev: evs[(g.x / 97 | 0) % evs.length] + (p.dig ? 0 : 0), who, n: n.cx });
const tailR = who => (g, p, t) => ({ gnome: { ...g, y: g.y - 11, who }, pad: { ...p, up: !p.up }, tail: { meter: t.meter + 1, fly: t.fly + (p.dx ? 1 : 0), lift: (t.lift + 3) % 20, flut: t.flut, rep: t.rep + 2 } });
const jellyR = who => (g, n, p, j) => ({ gnome: { ...g, x: g.x + p.dx * 40, y: g.y - (p.up ? 30 : -10), who }, jelly: { vx: j.vx + p.dx, vy: j.vy + (p.jump ? -5 : 1), beat: (j.beat + 1) % 4, lean: j.lean - p.dx, face: p.dx || j.face } });
const flyR = who => (g, n, p, c) => ({ gnome: { ...g, x: g.x + p.dx * (p.dash ? 120 : 60), y: g.y + (p.up ? -40 : p.down ? 40 : 0), who, w: n.wide }, carpet: { vx: c.vx + p.dx, vy: c.vy + (p.up ? -1 : 0), face: p.dx || c.face } });
let seed = 4; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const run = DV => {
  seed = 4; clock = 0;
  const log = [], rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a)]); return f(...a); };
  const W = { log, Q: new Set(), SND: { splash: () => log.push(["splash"]), low: () => log.push(["low"]) }, tail: stepWho => tailR("tailJS"), jelly: () => jellyR("jellyJS"), fly: () => flyR("flyJS"),
    S: { g: { x: 5000, y: 3000, face: 1, climbPack: false, gear: false, tool: 1, kit: 0 }, keys: { left: false, right: false, up: false, down: false, dig: false, dash: false }, jumpQueued: false, level: "1", stepMs: [],
      tail: { on: false, meter: 3 }, jelly: { on: false }, carpet: { on: false, vx: 0 }, ride: { on: false } } };
  const P = page(DV, W), S = W.S, out = [];
  const h = { step: rec("h.step", stepR("hz")), tail: rec("h.tail", tailR("hz")), jelly: rec("h.jelly", jellyR("hz")), fly: rec("h.fly", flyR("hz")) };
  const hNoTail = { step: h.step, jelly: h.jelly, fly: h.fly };
  for (let i = 0; i < 700; i++) {
    clock += 16.5;
    const r = rnd(); const k = S.keys; k.left = r < 0.3; k.right = r > 0.6; k.up = rnd() < 0.3; k.down = rnd() < 0.2; k.dig = rnd() < 0.25; k.dash = rnd() < 0.3; S.jumpQueued = rnd() < 0.2;
    if (i % 50 === 0) S.level = ["1", "2", "1"][(i / 50) % 3];
    if (i % 97 === 10) S.tail.on = !S.tail.on; if (i % 131 === 30) S.jelly.on = !S.jelly.on; if (i % 113 === 60) S.carpet.on = !S.carpet.on; if (i % 173 === 90) S.ride.on = !S.ride.on;
    if (i % 89 === 5) S.g.climbPack = !S.g.climbPack; if (i === 300) S.jelly = null; if (i === 360) S.jelly = { on: true, vx: 2, face: -1 };
    if (i === 450) S.tail = { on: true }; if (i % 211 === 100) { if (W.Q.has("jstail")) W.Q.clear(); else ["jstail", "jsjelly", "jsfly"].forEach(x => W.Q.add(x)); }
    P.gnomeStep(i % 7 === 3 ? hNoTail : h);
    out.push(JSON.stringify(S));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: log.length, kinds: [...new Set(log.map(e => e[0]))].sort().join(" ") };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 200) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 200)); }
console.log("700 steps,", A.n, "calls (", A.kinds, "):", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
