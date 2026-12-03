// node/toggles-check.mjs (2026-12-03, ^ticket(942) rides batch 1): Gnome world's rides and toggles. The page's carpetToggle, jellyToggle,
// rideOnto and mountToggle (world/app.js, run here as they are, with their dispatchers and the rides' table) against world/page/Toggles.hz,
// built with page/Input.hz as the page builds them, on a made-up world that changes as it goes: the carpet, the jellyfish and the cat tail
// had or not, Clover near or far and tame or not, carrots, a faint, the bot on, the gnome on the ground or a ladder or in the air, the keys
// held (the ride wanted), the carpet's and the jellyfish's room. 600 actions each way; after each, the world and every call of the page the same.
//   node --stack-size=984 node/toggles-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
let CLK = 1000; globalThis.performance = { now: () => CLK };
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const line = n => grab(new RegExp("  const " + n + " = [^\\n]*\\n"));
const SRC = ["rideOn", "RIDE_TOGGLE", "rideHave", "ridesCan", "rideWanted", "nearClover", "ridesHz"].map(line).join("")
  + grab(/  let RIDETBL = null;\n[\s\S]*?useRide\(k\) \}\);\n/)
  + ["carpetToggle", "jellyToggle", "rideOnto", "mountToggle"].map(fn).join("");   // (each its dispatcher, then its JS twin)
const BODY = `const log = W0.log, S = W0.S, BOT = W0.BOT, KEYH = { installed: !!W0.HN, fn: W0.HN };
  const carpetHits = (x, y) => (log.push(["carpetHits", x, y]), W0.blocked()), jellyHits = (x, y) => (log.push(["jellyHits", x, y]), W0.blocked());
  function jellyPoof(g) { log.push(["poof", g.x, g.y, g.vx, g.ground]); }
  function useRide(which) { S.use = which; log.push(["use", which]); }
  const ridePop = b => log.push(["ridePop", b]), nextRide = () => W0.next();
  const rideToggle = () => { log.push(["rideToggle"]); if (S.ride.on && W0.stuck()) { S.banner = { text: "stuck", t: 0 }; return; } S.ride.on = !S.ride.on; };
  const tailToggle = () => { log.push(["tailToggle"]); if (S.tail) S.tail.on = !S.tail.on; };
  ${SRC}
  return { carpetToggle, jellyToggle, rideOnto, mountToggle };`;
const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), inp = fs.readFileSync(new URL("page/Input.hz", ROOT), "utf8"), rides = fs.readFileSync(new URL("page/Toggles.hz", ROOT), "utf8");
const t0 = Date.now();
const K = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Input", text: inp }, { name: "Toggles", text: rides }], tail: "(install = Input.install, pad = Input.installPad, padPlay = Input.padPlay, carpetToggle = Toggles.carpetToggle, jellyToggle = Toggles.jellyToggle, rideOnto = Toggles.rideOnto, mountToggle = Toggles.mountToggle)" });
if (!K || !K.ok || !K.compiled) { console.log("not compiled:", JSON.stringify(K && (K.errors || K.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled Input and Toggles in", Date.now() - t0, "ms");
const run = HN => {
  CLK = 1000; const log = [], out = []; let q = 11; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; let kb = 0, kn = 0, ks = 0;
  const S = { g: { x: 5200, y: 8000, vx: 3, vy: -2, face: 1, ground: true, climb: false, swim: false, under: false, dc: 4, dr: 7, dt: 2 }, carpet: { have: false, on: false }, jelly: { have: false, on: false },
    tail: { have: true, on: false }, ride: { on: false }, mount: { x: 6000, y: 8000, tame: false }, carrots: 0, faintAt: 0, keys: { left: false, right: false, up: false, down: false }, banner: null };
  const W0 = { log, HN, S, BOT: { on: false }, blocked: () => ++kb % 3 === 0, next: () => ["carpet", "tail", "jelly", "clover"][kn++ % 4], stuck: () => ++ks % 3 === 0 };
  const P = new Function("W0", BODY)(W0);
  const acts = [() => P.carpetToggle(), () => P.jellyToggle(), () => P.rideOnto("clover"), () => P.rideOnto("carpet"), () => P.rideOnto("tail"), () => P.rideOnto("jelly"),
    () => P.mountToggle(), () => P.mountToggle(""), () => P.mountToggle("carpet"), () => P.mountToggle("jelly"), () => P.mountToggle("clover"), () => P.mountToggle("tail")];
  for (let i = 0; i < 600; i++) {
    const r = rnd();   // the world changes a little
    if (r < 0.08) { if (S.carpet) S.carpet.have = !S.carpet.have; } else if (r < 0.16) { if (S.jelly) S.jelly.have = !S.jelly.have; } else if (r < 0.2) S.tail.have = !S.tail.have;
    else if (r < 0.26) S.mount.x = S.g.x + (rnd() < 0.5 ? 900 : 4000); else if (r < 0.3) S.mount.tame = !S.mount.tame; else if (r < 0.34) S.carrots = Math.floor(rnd() * 3);
    else if (r < 0.37) S.faintAt = S.faintAt ? 0 : 555; else if (r < 0.4) W0.BOT.on = !W0.BOT.on; else if (r < 0.46) { S.g.ground = rnd() < 0.5; S.g.climb = !S.g.ground && rnd() < 0.5; }
    else if (r < 0.5) S.g.face = rnd() < 0.5 ? -1 : 1; else if (r < 0.58) { for (const k of ["left", "right", "up", "down"]) S.keys[k] = rnd() < 0.3; }
    else if (r < 0.6) { S.g.y = 7000 + Math.floor(rnd() * 3000); S.g.x = 3000 + Math.floor(rnd() * 5000); }
    else if (r < 0.61) S.jelly = S.jelly ? null : { have: true, on: false }; else if (r < 0.62) S.carpet = S.carpet ? null : { have: true, on: false };
    const a = Math.floor(rnd() * acts.length); CLK += 16;
    acts[a]();
    out.push(i + " " + a + " " + JSON.stringify(S) + " " + log.length);
  }
  return { log: JSON.stringify(log), out: out.join("\n") };
};
const A = run(null), B = run(K.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 500), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 500), i + 300)); }
const banners = new Set(A.out.split("\n").map(l => (l.match(/"banner":\{"text":"([^"]*)"/) || [])[1]).filter(Boolean));
console.log("600 actions:", JSON.parse(A.log).length, "calls of the page,", banners.size, "kinds of banner:", bad ? "DIFFER" : "all the same");
console.log("banners:", [...banners].map(b => b.slice(0, 34)).join(" | "));
process.exitCode = bad ? 1 : 0;
