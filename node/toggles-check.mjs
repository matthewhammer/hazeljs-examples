// node/toggles-check.mjs (2026-12-03, ^ticket(942) rides batch 1): Gnome world's rides and toggles. The page's carpetToggle, jellyToggle,
// rideOnto, mountToggle and (batch 2) Clover's rideToggle (world/app.js, run here as they are, with their dispatchers and the rides' table) against world/page/Toggles.hz,
// built with page/Input.hz as the page builds them, on a made-up world that changes as it goes: the carpet, the jellyfish and the cat tail
// had or not, Clover near or far and tame or not, carrots, a faint, the bot on, the gnome on the ground or a ladder or in the air, the keys
// held (the ride wanted), the carpet's and the jellyfish's room. 1000 actions each way; after each, the world and every call of the page the same.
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
  + grab(/  let RIDETBL = null;\n[\s\S]*?ridePopOpen: \(\) => ridePopOpen\(\) \}\);[^\n]*\n/)
  + ["carpetToggle", "jellyToggle", "rideOnto", "mountToggle", "rideToggle"].map(fn).join("");   // (each its dispatcher, then its JS twin)
const BODY = `const log = W0.log, S = W0.S, BOT = W0.BOT, KEYH = { installed: !!W0.HN, fn: W0.HN };
  const carpetHits = (x, y) => (log.push(["carpetHits", x, y]), W0.blocked()), jellyHits = (x, y) => (log.push(["jellyHits", x, y]), W0.blocked());
  function jellyPoof(g) { log.push(["poof", g.x, g.y, g.vx, g.ground]); }
  function useRide(which) { S.use = which; log.push(["use", which]); }
  const ridePop = b => log.push(["ridePop", b]), nextRide = () => W0.next(), RIDEPOP = {}, RIDES = {}, ridePick = k => log.push(["ridePick", k]), ridePopOpen = () => false;   // (the menu: tried on its own below)
  const WW = 40, WH = 30, AIR = 0, mat = W0.mat, at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const floorAt = (c, r) => (log.push(["floorAt", c, r]), W0.floor()), SND = { gem: () => log.push(["gem"]) };
  const tailToggle = () => { log.push(["tailToggle"]); if (S.tail) S.tail.on = !S.tail.on; };
  ${SRC}
  return { carpetToggle, jellyToggle, rideOnto, mountToggle, rideToggle };`;
const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), inp = fs.readFileSync(new URL("page/Input.hz", ROOT), "utf8"), rides = fs.readFileSync(new URL("page/Toggles.hz", ROOT), "utf8"), menu = fs.readFileSync(new URL("page/RideMenu.hz", ROOT), "utf8");
const t0 = Date.now();
const K = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Input", text: inp }, { name: "Toggles", text: rides }, { name: "RideMenu", text: menu }], tail: "(install = Input.install, pad = Input.installPad, padPlay = Input.padPlay, carpetToggle = Toggles.carpetToggle, jellyToggle = Toggles.jellyToggle, rideOnto = Toggles.rideOnto, mountToggle = Toggles.mountToggle, cloverToggle = Toggles.cloverToggle, ridePop = RideMenu.ridePop)" });
if (!K || !K.ok || !K.compiled) { console.log("not compiled:", JSON.stringify(K && (K.errors || K.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled Input, Toggles and RideMenu in", Date.now() - t0, "ms");
const run = HN => {
  CLK = 1000; const log = [], out = []; let q = 11; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; let kb = 0, kn = 0, ks = 0;
  const S = { g: { x: 5200, y: 8000, vx: 3, vy: -2, face: 1, ground: true, climb: false, swim: false, under: false, dc: 4, dr: 7, dt: 2 }, carpet: { have: false, on: false }, jelly: { have: false, on: false },
    tail: { have: true, on: false }, ride: { on: false }, mount: { x: 6000, y: 8000, face: 1, tame: false }, carrots: 0, faintAt: 0, keys: { left: false, right: false, up: false, down: false }, banner: null };
  const W0 = { log, HN, S, BOT: { on: false }, blocked: () => ++kb % 3 === 0, next: () => ["carpet", "tail", "jelly", "clover"][kn++ % 4], floor: () => ++ks % 3 !== 0,
    mat: Uint8Array.from({ length: 1200 }, (_, i) => (i * 7919) % 5 === 0 ? 1 : 0) };
  const P = new Function("W0", BODY)(W0);
  const acts = [() => P.rideToggle(), () => P.rideToggle(), () => P.carpetToggle(), () => P.jellyToggle(), () => P.rideOnto("clover"), () => P.rideOnto("carpet"), () => P.rideOnto("tail"), () => P.rideOnto("jelly"),
    () => P.mountToggle(), () => P.mountToggle(""), () => P.mountToggle("carpet"), () => P.mountToggle("jelly"), () => P.mountToggle("clover"), () => P.mountToggle("tail")];
  for (let i = 0; i < 1000; i++) {
    const r = rnd();   // the world changes a little
    if (r < 0.08) { if (S.carpet) S.carpet.have = !S.carpet.have; } else if (r < 0.16) { if (S.jelly) S.jelly.have = !S.jelly.have; } else if (r < 0.2) S.tail.have = !S.tail.have;
    else if (r < 0.26) S.mount.x = S.g.x + (rnd() < 0.5 ? 900 : 4000); else if (r < 0.3) S.mount.tame = !S.mount.tame; else if (r < 0.34) S.carrots = Math.floor(rnd() * 3);
    else if (r < 0.37) S.faintAt = S.faintAt ? 0 : 555; else if (r < 0.4) W0.BOT.on = !W0.BOT.on; else if (r < 0.46) { S.g.ground = rnd() < 0.5; S.g.climb = !S.g.ground && rnd() < 0.5; S.g.swim = !S.g.ground && !S.g.climb && rnd() < 0.3; S.g.under = !S.g.ground && rnd() < 0.15; }
    else if (r < 0.48) S.mount.hop = !S.mount.hop; else if (r < 0.5) S.mount.y = S.g.y + (rnd() < 0.8 ? 0 : 3000);
    else if (r < 0.52) S.g.face = rnd() < 0.5 ? -1 : 1; else if (r < 0.58) { for (const k of ["left", "right", "up", "down"]) S.keys[k] = rnd() < 0.3; }
    else if (r < 0.6) { S.g.y = 7000 + Math.floor(rnd() * 3000); S.g.x = 3000 + Math.floor(rnd() * 5000); }
    else if (r < 0.605) S.jelly = null; else if (r < 0.61) S.carpet = null; else if (r < 0.611) delete S.mount.face;   // (now and then none, or Clover facing nowhere: the page reads NaN)
    if (!S.jelly && rnd() < 0.15) S.jelly = { have: true, on: false }; if (!S.carpet && rnd() < 0.15) S.carpet = { have: true, on: false }; if (S.mount.face === undefined && rnd() < 0.2) S.mount.face = -1;
    const a = Math.floor(rnd() * acts.length); CLK += 16;
    acts[a]();
    out.push(i + " " + a + " " + JSON.stringify(S) + " " + log.length);
  }
  // and by hand, the two short ways the random run may miss: on Clover in the air (she must land first), and the carpet asked for on Clover
  W0.BOT.on = false; S.faintAt = 0; S.carpet = { have: true, on: false }; S.mount = { x: S.g.x, y: S.g.y, face: 1, tame: true };
  S.ride.on = true; S.g = { ...S.g, ground: false, climb: false, swim: false, under: false }; CLK += 16; P.rideToggle(); out.push("air " + JSON.stringify(S));
  CLK += 16; P.carpetToggle(); out.push("carpet on Clover " + JSON.stringify(S));
  S.g.ground = true; CLK += 16; P.rideToggle(); out.push("landed " + JSON.stringify(S));
  return { log: JSON.stringify(log), out: out.join("\n") };
};
const A = run(null), B = run(K.value); let bad = 0;
for (const k of ["log", "out"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 500), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 500), i + 300)); }
const banners = new Set(A.out.split("\n").map(l => (l.match(/"banner":\{"text":"([^"]*)"/) || [])[1]).filter(Boolean));
console.log("1000 actions:", JSON.parse(A.log).length, "calls of the page,", banners.size, "kinds of banner:", bad ? "DIFFER" : "all the same");
console.log("banners:", [...banners].map(b => b.slice(0, 34)).join(" | "));

// (batch 3) the rides' menu: the page's ridePop (and its ridePick, ridesCan, rideHave, nearClover, RIDES, RIDEPOP) against page/RideMenu.hz,
// on a stand-in document: the menu opened and closed, its buttons pressed and let go (too soon, and after a quarter second), clicked from the
// keyboard, its keys (◀ ▶ ▲ ▼, WASD, R or E, others) and cancel; the rides had or not. After each, the whole dialog (every element, its class,
// type, disabled, text, attributes, classes, listeners and children), the world, the menu's state and every call of the page, the same
class E { constructor(tag) { this.tagName = tag; this.className = ""; this.kids = []; this.on = {}; this.attrs = {}; this.open = false; const set = new Set();
    this.classList = { toggle: (c, f) => { if (f === undefined ? !set.has(c) : f) set.add(c); else set.delete(c); }, add: c => set.add(c), remove: c => set.delete(c), list: () => [...set].join(" ") }; }
  append(...xs) { for (const x of xs) this.kids.push(x); } setAttribute(k, v) { this.attrs[k] = v; } addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  showModal() { this.open = true; } close() { if (!this.open) return; this.open = false; this.fire("close", {}); } fire(t, e) { for (const f of this.on[t] || []) f(e); }
  toJSON() { return [this.tagName, this.className, this.type, this.disabled, this.textContent, this.attrs, this.open, this.classList.list(), Object.keys(this.on).map(k => k + this.on[k].length).join(","), this.kids]; } }
const SRC2 = ["RIDES", "RIDEPOP", "ridePopOpen", "rideHave", "ridesCan", "nearClover", "ridesHz", "rideOn", "RIDE_TOGGLE"].map(line).join("")
  + grab(/  let RIDETBL = null;\n[\s\S]*?ridePopOpen: \(\) => ridePopOpen\(\) \}\);[^\n]*\n/) + ["ridePick", "ridePop"].map(fn).join("");
const BODY2 = `const log = W0.log, S = W0.S, BOT = W0.BOT, KEYH = { installed: !!W0.HN, fn: W0.HN };
  const rideOnto = which => log.push(["rideOnto", which]), useRide = k => log.push(["use", k]);
  ${SRC2}
  return { ridePop, RIDEPOP };`;
const runMenu = HN => {
  CLK = 5000; const log = [], out = []; let q = 5; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const D = { body: new E("body"), createElement: tag => new E(tag) }; globalThis.document = D;
  const S = { g: { x: 5000, y: 8000, face: 1 }, mount: { x: 5600, y: 8000, face: 1, tame: false }, ride: { on: false }, carpet: { have: true, on: false }, tail: { have: false, on: false },
    jelly: { have: true, on: false }, carrots: 1, keys: { left: true, right: false, up: true, down: false }, asking: false };
  const W0 = { log, HN, S, BOT: { on: false } }; const P = new Function("W0", BODY2)(W0);
  const keys = ["ArrowLeft", "a", "ArrowRight", "D", "ArrowUp", "w", "ArrowDown", "s", "r", "E", "x", "Enter"];
  for (let i = 0; i < 400; i++) {
    const r = rnd(); CLK += Math.floor(rnd() * 400); const dlg = P.RIDEPOP.dlg; let ev = null;
    if (r < 0.14) P.ridePop(true); else if (r < 0.18) P.ridePop(false);
    else if (r < 0.7 && dlg) { const ids = ["clover", "carpet", "tail", "jelly", "none"], id = ids[Math.floor(rnd() * 5)], b = id === "none" ? dlg.kids[3] : P.RIDEPOP.btns[id].b;
      const t = ["pointerdown", "pointerup", "pointerup", "click"][Math.floor(rnd() * 4)]; ev = { detail: rnd() < 0.5 ? 0 : 1, stopped: 0, preventDefault() { this.stopped++; } }; b.fire(t, ev); }
    else if (r < 0.86 && dlg) { ev = { key: keys[Math.floor(rnd() * keys.length)], stopped: 0, halted: 0, preventDefault() { this.stopped++; }, stopPropagation() { this.halted++; } }; dlg.fire("keydown", ev); }
    else if (r < 0.9 && dlg) dlg.fire("cancel", {});
    else if (r < 0.94) S.tail.have = !S.tail.have; else if (r < 0.97) S.mount.tame = !S.mount.tame; else S.mount.x = S.g.x + (rnd() < 0.5 ? 600 : 5000);
    if (rnd() < 0.1) S.keys.left = true;
    out.push(i + " " + JSON.stringify(D.body) + " " + JSON.stringify(S) + " " + JSON.stringify([P.RIDEPOP.at, P.RIDEPOP.down ? P.RIDEPOP.down.className : null, Object.keys(P.RIDEPOP.btns)]) + " " + JSON.stringify(ev) + " " + log.length);
  }
  return { log: JSON.stringify(log), out: out.join("\n") };
};
const MA = runMenu(null), MB = runMenu(K.value); let badM = 0;
for (const k of ["log", "out"]) if (MA[k] !== MB[k]) { badM++; let i = 0; while (MA[k][i] === MB[k][i]) i++; console.log("menu:", k, "differs at", i, "\n JS " + MA[k].slice(Math.max(0, i - 500), i + 300) + "\n HZ " + MB[k].slice(Math.max(0, i - 500), i + 300)); }
const picks = JSON.parse(MA.log).filter(c => c[0] === "rideOnto").length, opens = MA.out.split("\n").filter(l => l.includes('"dialog","gw-ask gw-rides"')).length;
console.log("the rides' menu: 400 actions,", JSON.parse(MA.log).length, "calls of the page,", picks, "rides chosen:", badM ? "DIFFER" : "all the same");
process.exitCode = bad || badM ? 1 : 0;
