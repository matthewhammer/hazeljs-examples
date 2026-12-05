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
// (2026-12-05, ^ticket(979): each of the rides' state a dispatcher to page/RideState.hz, and its JS twin)
const SRC = ["rsHz", "rideOn", "rideOnJS", "RIDE_TOGGLE", "rideHave", "rideHaveJS", "ridesCan", "ridesCanJS", "rideWanted", "rideWantedJS", "nearClover", "nearCloverJS", "ridesHz"].map(line).join("")
  + grab(/  let RIDETBL = null;\n[\s\S]*?rideOnto: k => rideOnto\(k\) \}\);[^\n]*\n/)
  + ["carpetToggle", "jellyToggle", "rideOnto", "mountToggle", "rideToggle"].map(fn).join("");   // (each its dispatcher, then its JS twin)
const BODY = `const log = W0.log, S = W0.S, BOT = W0.BOT, KEYH = { installed: !!W0.HN, fn: W0.HN };
  const carpetHits = (x, y) => (log.push(["carpetHits", x, y]), W0.blocked()), jellyHits = (x, y) => (log.push(["jellyHits", x, y]), W0.blocked());
  function jellyPoof(g) { log.push(["poof", g.x, g.y, g.vx, g.ground]); }
  function useRide(which) { S.use = which; log.push(["use", which]); }
  const ridePop = b => log.push(["ridePop", b]), nextRide = () => W0.next(), RIDEPOP = {}, RIDES = {}, ridePick = k => log.push(["ridePick", k]), ridePopOpen = () => false;   // (the menu: tried on its own below)
  const WW = 40, WH = 30, AIR = 0, mat = W0.mat, wat = new Float32Array(WW * WH), at = (c, r) => r * WW + c, inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  const floorAt = (c, r) => (log.push(["floorAt", c, r]), W0.floor()), SND = { gem: () => log.push(["gem"]) };
  const tailToggle = () => { log.push(["tailToggle"]); if (S.tail) S.tail.on = !S.tail.on; };
  ${SRC}
  return { carpetToggle, jellyToggle, rideOnto, mountToggle, rideToggle };`;
const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), inp = fs.readFileSync(new URL("page/Input.hz", ROOT), "utf8"), rides = fs.readFileSync(new URL("page/Toggles.hz", ROOT), "utf8"), menu = fs.readFileSync(new URL("page/RideMenu.hz", ROOT), "utf8"), modes = fs.readFileSync(new URL("page/PadModes.hz", ROOT), "utf8"), touch = fs.readFileSync(new URL("page/Touch.hz", ROOT), "utf8");
const t0 = Date.now();
const K = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Input", text: inp }, { name: "Toggles", text: rides }, { name: "RideMenu", text: menu }, { name: "PadModes", text: modes }, { name: "Touch", text: touch }], tail: "(install = Input.install, pad = Input.installPad, padPlay = Input.padPlay, carpetToggle = Toggles.carpetToggle, jellyToggle = Toggles.jellyToggle, rideOnto = Toggles.rideOnto, mountToggle = Toggles.mountToggle, cloverToggle = Toggles.cloverToggle, ridePop = RideMenu.ridePop, padLearn = PadModes.padLearn, padTeach = PadModes.padTeach, padRide = PadModes.padRide, padPaused = PadModes.padPaused, padTaught = PadModes.padTaught, touchBuild = Touch.touchBuild)" });
if (!K || !K.ok || !K.compiled) { console.log("not compiled:", JSON.stringify(K && (K.errors || K.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled Input, Toggles, RideMenu, PadModes and Touch in", Date.now() - t0, "ms");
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
class E { constructor(tag) { this.tagName = tag; this.className = ""; this.kids = []; this.on = {}; this.attrs = {}; this.open = false; this.dataset = {}; this.caps = []; const set = new Set();
    this.classList = { toggle: (c, f) => { if (f === undefined ? !set.has(c) : f) set.add(c); else set.delete(c); }, add: c => set.add(c), remove: c => set.delete(c), list: () => [...set].join(" ") }; }
  append(...xs) { for (const x of xs) this.kids.push(x); } setAttribute(k, v) { this.attrs[k] = v; } addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  select() { this.selected = (this.selected || 0) + 1; } setPointerCapture(id) { if (id === 99) throw new Error("a synthetic press"); this.caps.push(id); } getBoundingClientRect() { return { left: 100, top: 200, width: 120, height: 120 }; }
  showModal() { this.open = true; } close() { if (!this.open) return; this.open = false; this.fire("close", {}); } fire(t, e) { for (const f of this.on[t] || []) f(e); }
  toJSON() { return [this.tagName, this.className, this.type, this.disabled, this.textContent, this.attrs, this.open, this.classList.list(), Object.keys(this.on).map(k => k + this.on[k].length).join(","), this.dataset, this.caps, this.hidden, this.value, this.selected, this.kids]; } }
const SRC2 = ["RIDES", "RIDEPOP", "ridePopOpen", "rsHz", "rideHave", "rideHaveJS", "ridesCan", "ridesCanJS", "nearClover", "nearCloverJS", "ridesHz", "rideOn", "rideOnJS", "RIDE_TOGGLE"].map(line).join("")
  + grab(/  let RIDETBL = null;\n[\s\S]*?rideOnto: k => rideOnto\(k\) \}\);[^\n]*\n/) + ["ridePick", "ridePop"].map(fn).join("");
const BODY2 = `const log = W0.log, S = W0.S, BOT = W0.BOT, KEYH = { installed: !!W0.HN, fn: W0.HN };
  const rideOnto = which => log.push(["rideOnto", which]), useRide = k => log.push(["use", k]), WW = 40, WH = 30, mat = new Uint8Array(WW * WH), wat = new Float32Array(WW * WH);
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

// (0.0.371) the game controller's other modes: the page's padLearnJS, padTeachJS, padRideJS and padPausedJS against page/PadModes.hz, frame by
// frame: 🎯 an action being set, 🎓 a step of teaching (the last one too), the ride screen (the arrows, the stick, its buttons), paused; the
// buttons newly pressed and held, the stick, standard or not, made up each frame. After each, the controller's state, the world and every call the same
const SRC3 = ["padLearnJS", "padTeachJS", "padRideJS", "padPausedJS", "padTaught"].map(fn).join("") + line("padModesHz") + grab(/  let PADTBL = null;\n[\s\S]*?readNote: \(\) => readNote\(\) \}\);\n/);
const BODY3 = `const log = W0.log, S = W0.S, PAD = W0.PAD, KEYH = { installed: !!W0.HN, fn: W0.HN };
  const PAD_ACTIONS = [["jump", "jump"], ["dig", "dig"], ["dash", "dash"], ["build", "build"], ["ride", "ride"], ["listen", "listen"], ["map", "map"], ["pause", "pause"]];
  const PAD_TEACH = [["A", "A (the bottom button)"], ["B", "B"], ["X", "X"], ["Y", "Y"], ["L", "L"], ["select", "select"], ["start", "start"]];
  const PAD_FROM_TEACH = { jump: "B", dig: "A", build: "X", dash: "Y", ride: "L", listen: "select", pause: "start" };
  const padKeepLayout = () => log.push(["keep", JSON.stringify(PAD.buttons)]), padSync = () => log.push(["sync"]), padLetGo = () => log.push(["letGo"]);
  const ridePick = k => log.push(["pick", k]), ridePop = b => log.push(["pop", b]), readNote = () => log.push(["read"]);
  ${SRC3}
  const PM = () => padModesHz() ? KEYH.fn : null;
  return { learn: fresh => { if (PM()) PM().padLearn(padsOf(), { fresh }); else padLearnJS(fresh); }, teach: fresh => { if (PM()) PM().padTeach(padsOf(), { fresh }); else padTeachJS(fresh); },
    ride: (std, now, fresh, g) => { if (PM()) PM().padRide(padsOf(), { std, now: [...now], fresh, ax: g.axes[0] || 0, ay: g.axes[1] || 0 }); else padRideJS(std, now, fresh, g); },
    paused: (fresh, PZ) => { if (PM()) PM().padPaused(padsOf(), { fresh, pz: PZ }); else padPausedJS(fresh, PZ); } };`;
const runModes = HN => {
  const log = [], out = []; let q = 17; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pickN = n => Math.floor(rnd() * n);
  const PAD = { name: "Pro Controller", mapping: "standard", buttons: { jump: 0, dig: 2, dash: 5, build: 3, ride: 1, listen: 4, map: 8, pause: 9 }, learn: null, teach: null }, S = { note: null };
  if (rnd() < 2) PAD.mapping = "";
  const W0 = { log, HN, S, PAD }; const P = new Function("W0", BODY3)(W0);
  const acts = ["jump", "dig", "dash", "build", "ride", "listen", "map", "pause"], PZ = { set: v => log.push(["pz", v]) };
  for (let i = 0; i < 600; i++) {
    const fresh = []; for (let k = 0; k < 1 + pickN(2); k++) fresh.push(pickN(16)); const now = new Set([...fresh, ...(rnd() < 0.5 ? [12 + pickN(4)] : [])]);
    for (const w of ["was12", "was13", "was14", "was15"]) PAD[w] = rnd() < 0.3;
    if (rnd() < 0.05) delete PAD.buttons[acts[pickN(8)]];
    const m = pickN(4), std = rnd() < 0.7, g = { axes: [rnd() * 2 - 1, rnd() < 0.2 ? undefined : rnd() * 2 - 1] };
    if (m === 0) { PAD.learn = acts[pickN(8)]; P.learn(fresh); }
    else if (m === 1) { if (!PAD.teach || PAD.teach.done) { PAD.teach = { step: pickN(7), got: {} }; if (rnd() < 0.5) PAD.teach.got.B = 3.5; PAD.buttons.map = pickN(3) - 1; } P.teach(fresh); }
    else if (m === 2) P.ride(std, now, fresh, g);
    else { S.note = rnd() < 0.5 ? { text: "a note" } : null; P.paused(fresh, PZ); }
    out.push(i + " " + m + " " + JSON.stringify(PAD) + " " + JSON.stringify(S) + " " + log.length);
  }
  return { log: JSON.stringify(log), out: out.join("\n") };
};
const PA = runModes(null), PB = runModes(K.value); let badP = 0;
for (const k of ["log", "out"]) if (PA[k] !== PB[k]) { badP++; let i = 0; while (PA[k][i] === PB[k][i]) i++; console.log("pad modes:", k, "differs at", i, "\n JS " + PA[k].slice(Math.max(0, i - 500), i + 300) + "\n HZ " + PB[k].slice(Math.max(0, i - 500), i + 300)); }
const kinds = {}; for (const c of JSON.parse(PA.log)) kinds[c[0]] = (kinds[c[0]] || 0) + 1;
console.log("the controller's modes: 600 frames,", JSON.parse(PA.log).length, "calls of the page", JSON.stringify(kinds) + ":", badP ? "DIFFER" : "all the same");

// (0.0.372) the controller on the screen: the page's touchBuildJS against page/Touch.hz's touchBuild, built on the stand-in document, then
// pressed: its buttons (pointer down, up, cancel, lost, a long press's menu; a synthetic press that cannot be captured) and its cross
// (a finger down, sliding round and out from the middle, let go; a second finger's moves ignored). After each, the whole controller, every
// button's state and every call of the page, the same
const SRC4 = line("touchHz") + grab(/  let TOUCHTBL = null;\n[^\n]*\n/) + fn("touchBuild");
const BODY4 = `const log = W0.log, TOUCH = W0.TOUCH, KEYH = { installed: !!W0.HN, fn: W0.HN };
  const touchSet = (i, on, x) => { log.push(["touchSet", i, on, x && x.attrs.class]); TOUCH.pad.buttons[i].pressed = on; }, touchLabels = () => log.push(["labels"]);
  ${SRC4}
  return { touchBuild };`;
const runTouch = HN => {
  const log = [], out = []; let q = 23; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pickN = n => Math.floor(rnd() * n);
  const D = { body: new E("body"), createElement: tag => new E(tag) }; globalThis.document = D;
  const TOUCH = { el: null, keys: "x", pad: { buttons: Array.from({ length: 17 }, () => ({ pressed: false })) } };
  const W0 = { log, HN, TOUCH }; const P = new Function("W0", BODY4)(W0); P.touchBuild();
  const all = []; const walk = e => { if (e && e.tagName) { if (Object.keys(e.on).length) all.push(e); e.kids.forEach(walk); } }; walk(TOUCH.el);
  const dpad = all.find(e => e.attrs.class === "dpad pad");
  for (let i = 0; i < 600; i++) {
    const el = rnd() < 0.5 ? dpad : all[pickN(all.length)], types = Object.keys(el.on), t = el === dpad && rnd() < 0.4 ? "pointermove" : types[pickN(types.length)];
    const e = { pointerId: [1, 1, 2, 99][pickN(4)], clientX: 100 + rnd() * 160 - 20, clientY: 200 + rnd() * 160 - 20, stopped: 0, preventDefault() { this.stopped++; } };
    el.fire(t, e);
    out.push(i + " " + t + " " + JSON.stringify(TOUCH.pad.buttons.map(b => b.pressed ? 1 : 0).join("")) + " " + e.stopped + " " + log.length + " " + JSON.stringify(D.body));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: all.length };
};
const TA = runTouch(null), TB = runTouch(K.value); let badT = 0;
for (const k of ["log", "out"]) if (TA[k] !== TB[k]) { badT++; let i = 0; while (TA[k][i] === TB[k][i]) i++; console.log("touch:", k, "differs at", i, "\n JS " + TA[k].slice(Math.max(0, i - 500), i + 300) + "\n HZ " + TB[k].slice(Math.max(0, i - 500), i + 300)); }
const presses = JSON.parse(TA.log).filter(c => c[0] === "touchSet" && c[2]).length;
console.log("the controller on the screen:", TA.n, "parts listening, 600 events,", JSON.parse(TA.log).length, "calls of the page,", presses, "presses:", badT ? "DIFFER" : "all the same");

// (0.0.373) the controller's dialog: the page's padDialogJS against page/PadDialog.hz (a program of its own, as the page builds it), on the
// stand-in document: built, shown, then its buttons clicked (🎓 teach, skip, stop, 📋 copy, each action's 🎯 set, ↺ the usual buttons, Done),
// its copy line focused, its keys, cancel; the controller connected or not, standard or not, the touch one or a real one, its buttons held,
// a step of teaching, each followed by PAD.ui.sync(). After each, the whole dialog, the controller's state and every call of the page, the same
const PDK = Hazel.jitProgram({ preamble: pre, modules: [{ name: "PadDialog", text: fs.readFileSync(new URL("page/PadDialog.hz", ROOT), "utf8") }], tail: "(padDialog = PadDialog.padDialog)" });
if (!PDK || !PDK.ok || !PDK.compiled) { console.log("PadDialog not compiled:", JSON.stringify(PDK && (PDK.errors || PDK.reason)).slice(0, 2000)); process.exit(1); }
const SRC5 = line("padDialogHz") + grab(/  let PADDLG = null;\n[\s\S]*?document\.execCommand\("copy"\); \} \} \}\);\n/) + fn("padDialog");
const BODY5 = `const log = W0.log, S = W0.S, PAD = W0.PAD, KEYH = { installed: !!W0.HN, fn: W0.HN };
  const PAD_ACTIONS = [["jump", "jump, climb"], ["dig", "dig"], ["dash", "dash"], ["build", "build"], ["ride", "ride"], ["listen", "listen"], ["map", "the map"], ["pause", "pause"]];
  const PAD_TEACH = [["a", "A (the bottom button)"], ["b", "B"], ["x", "X"], ["y", "Y"], ["start", "start"]];
  const TOUCH_ID = "on-screen controller", PAD_USUAL = { jump: 0, dash: 2, dig: 1, build: 3, ride: 4, listen: 8, pause: 9, map: -1 }, TOUCH_USUAL = { ...PAD_USUAL, map: 5 };
  const padSync = () => { log.push(["sync"]); if (PAD.ui && PAD.ui.dlg.open) PAD.ui.sync(); }, padTaught = () => { log.push(["taught"]); PAD.teach = { done: true, line: PAD.name + ": jump=0, dig=1" }; };
  const padKeepLayout = () => log.push(["keep", JSON.stringify(PAD.buttons)]), padButtonName = i => !(i >= 0) ? "—" : "button " + i;
  ${SRC5}
  return { padDialog };`;
const runDialog = HN => {
  const log = [], out = []; let q = 29; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pickN = n => Math.floor(rnd() * n);
  const D = { body: new E("body"), createElement: tag => new E(tag), execCommand: c => log.push(["exec", c]) }; globalThis.document = D;
  Object.defineProperty(globalThis, "navigator", { configurable: true, writable: true, value: { clipboard: { writeText: t => { log.push(["clip", t]); return { then: (f, g) => (rnd() < 0.7 ? f() : g()) }; } } } });
  const PAD = { name: "", mapping: "", id: "", buttons: { jump: 0, dash: 2, dig: 1, build: 3, ride: 4, listen: 8, pause: 9, map: -1 }, learn: null, teach: null, down: new Set(), ui: null }, S = { asking: true };
  const W0 = { log, HN, S, PAD }; const P = new Function("W0", BODY5)(W0); P.padDialog(); PAD.ui.dlg.showModal(); PAD.ui.sync();
  const clickable = []; const walk = e => { if (e && e.tagName) { if (e.on.click) clickable.push(e); e.kids.forEach(walk); } }; walk(PAD.ui.dlg);
  const line = (() => { let f = null; const w = e => { if (e && e.tagName) { if (e.tagName === "input") f = e; e.kids.forEach(w); } }; w(PAD.ui.dlg); return f; })();
  for (let i = 0; i < 400; i++) {
    const r = rnd(), dlg = PAD.ui.dlg; let ev = null;
    if (r < 0.45) { const b = clickable[pickN(clickable.length)]; ev = { stopped: 0 }; b.fire("click", ev); }
    else if (r < 0.5) line.fire("focus", {}); else if (r < 0.55) { ev = { key: "x", halted: 0, stopPropagation() { this.halted++; } }; dlg.fire("keydown", ev); }
    else if (r < 0.58) dlg.fire("cancel", {});
    else { const m = pickN(6);
      if (m === 0) PAD.name = rnd() < 0.3 ? "" : "Pro Controller (Vendor: 057e)".replace(/\s*\(.*$/, ""); else if (m === 1) PAD.mapping = rnd() < 0.6 ? "standard" : "";
      else if (m === 2) PAD.id = rnd() < 0.5 ? "on-screen controller" : "pad 1"; else if (m === 3) PAD.down = new Set(Array.from({ length: pickN(3) }, () => pickN(12)));
      else if (m === 4) { if (rnd() < 0.3) delete PAD.buttons[["jump", "dig", "map"][pickN(3)]]; } else PAD.teach = rnd() < 0.5 ? { step: pickN(5), got: {} } : rnd() < 0.5 ? null : { done: true, line: "pad: a=1" };
      if (rnd() < 0.3 && !dlg.open) dlg.showModal(); PAD.ui.sync(); }
    out.push(i + " " + JSON.stringify({ ...PAD, ui: !!PAD.ui, down: [...PAD.down] }) + " " + S.asking + " " + JSON.stringify(ev) + " " + log.length + " " + JSON.stringify(D.body));
  }
  return { log: JSON.stringify(log), out: out.join("\n"), n: clickable.length };
};
const DA = runDialog(null), DB = runDialog(PDK.value); let badD = 0;
for (const k of ["log", "out"]) if (DA[k] !== DB[k]) { badD++; let i = 0; while (DA[k][i] === DB[k][i]) i++; console.log("dialog:", k, "differs at", i, "\n JS " + DA[k].slice(Math.max(0, i - 500), i + 300) + "\n HZ " + DB[k].slice(Math.max(0, i - 500), i + 300)); }
const dk = {}; for (const c of JSON.parse(DA.log)) dk[c[0]] = (dk[c[0]] || 0) + 1;
console.log("the controller's dialog:", DA.n, "buttons, 400 actions,", JSON.parse(DA.log).length, "calls of the page", JSON.stringify(dk) + ":", badD ? "DIFFER" : "all the same");
process.exitCode = bad || badM || badP || badT || badD ? 1 : 0;
