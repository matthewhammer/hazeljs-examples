// node/keys-check.mjs (^ticket(922), trial): Gnome world's keyboard, the page's keyDownJS and keyUpJS against world/page/Keys.hz
// installed by Hazel with callback on a stand-in window, the same events to each; after every event, the keys held, the jump
// queued, the page's functions called and the defaults stopped, compared. Needs Hazel's call and callback (trial/908-call).
//   node --stack-size=984 node/keys-check.mjs <trial/908-call's hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis; require(fs.realpathSync(process.argv[2])); const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const a = app.indexOf("// ---- keys: begin"), b = app.indexOf("// ---- keys: end");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const PRE = [grab(/  const KEYS = [^\n]*\n/), grab(/  const typing = [^\n]*\n/)].join("");
const make = () => {
  const calls = [];
  const P = new Function("Q", "S", "PERF", "text", "toggleMap", "buildHere", "mountToggle", "readNote", "listen", "cv", "modeOf",
    `${PRE}\n${app.slice(a, b).replace(/addEventListener\("key(down|up)"[^\n]*\n/g, "")}\nreturn { keyDownJS, keyUpJS, keysHost };`);
  const S = { keys: { left: false, right: false, up: false, down: false, dig: false, dash: false }, jumpQueued: false, note: null }, PERF = { on: false };
  const p = P(new URLSearchParams(""), S, PERF, async () => "", () => calls.push("toggleMap"), () => calls.push("buildHere"), w => calls.push("mount:" + (w || "")), () => calls.push("readNote"), () => calls.push("listen"), { addEventListener() {} }, () => "js");
  return { ...p, S, PERF, calls };
};
class Ev { constructor(key, tag = "BODY", type = "") { this.key = key; this.target = { tagName: tag, type }; this.stopped = 0; } preventDefault() { this.stopped++; } }
const keys = ["ArrowLeft", "ArrowUp", "ArrowUp", "w", "a", "D", "Shift", "x", "z", "ArrowDown", "s", "m", "M", "f", "b", "r", "E", "c", "l", "q", "Enter", "1"];
const seq = []; let q = 3; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 400; i++) { const k = keys[Math.floor(rnd() * keys.length)]; seq.push([rnd() < 0.03 ? "blur" : rnd() < 0.6 ? "down" : "up", k, rnd() < 0.05 ? "INPUT" : "BODY"]); }   // (2026-12-02, ^ticket(942): and the window left now and then, Input.hz's LetGoAll against the page's blur)
// the page's way
const J = make(); const jsLog = [];
for (const [ud, k, tag] of seq) { const e = new Ev(k, tag); if (ud === "blur") { for (const kk in J.S.keys) J.S.keys[kk] = false; } else (ud === "down" ? J.keyDownJS : J.keyUpJS)(e); jsLog.push(JSON.stringify([J.S.keys, J.S.jumpQueued, J.PERF.on, J.calls.length, e.stopped])); J.S.jumpQueued = false; }
// Hazel's way
const H = make(); const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("page/Input.hz", ROOT), "utf8");
const K = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Input", text: mod }], tail: "(install = Input.install, pad = Input.installPad, padPlay = Input.padPlay)" });
if (!(K && K.ok && K.compiled)) { console.log("Input.hz did not build:", JSON.stringify(((K && K.errors) || []).slice(0, 4).map(e => e.message || String(e)))); process.exit(1); }
const win = { hz: true, on: {}, addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); } };
K.value.install(win, H.S.keys, H.S, H.keysHost());
const hzLog = [];
for (const [ud, k, tag] of seq) { const e = new Ev(k, tag); for (const f of win.on[ud === "blur" ? "blur" : "key" + ud] || []) f(e); hzLog.push(JSON.stringify([H.S.keys, H.S.jumpQueued, H.PERF.on, H.calls.length, e.stopped])); H.S.jumpQueued = false; }
let bad = 0; for (let i = 0; i < seq.length; i++) if (jsLog[i] !== hzLog[i]) { if (++bad <= 3) console.log("DIFFER at", i, JSON.stringify(seq[i]), "\n js:", jsLog[i], "\n hz:", hzLog[i]); }
const same = JSON.stringify(J.calls) === JSON.stringify(H.calls);
console.log(`${seq.length} key events; handlers installed by Hazel: ${Object.keys(win.on).join(", ")}; the page's functions called ${J.calls.length} times (${same ? "the same calls in order" : "DIFFERENT calls"})`);
console.log(bad || !same ? `KEYS-CHECK: ${bad} events DIFFER` : "KEYS-CHECK: all the same");
// (2026-12-02, ^ticket(942)) the on-screen pad's buttons and the build and mount buttons: the page's own listeners (as app.js has them) against
// page/Input.hz's installPad on a stand-in document, the same pointer events to each; after each, the keys held, the jump queued, the buttons
// shown held, the pointers captured, the defaults stopped and the page's functions called, compared
const PAD = grab(/  for \(const b of document\.querySelectorAll\("\.gw-pad button\[data-k\]"\)\) \{[\s\S]*?\n  \}\n/) + grab(/  \{ const b = \$\("build"\)[^\n]*\n/) + grab(/  \{ const b = \$\("mount"\)[^\n]*\n/);
class El { constructor(id, k) { this.id = id; this.dataset = k ? { k } : {}; this.on = {}; this.caps = []; const set = new Set(); this.classList = { add: c => set.add(c), remove: c => set.delete(c), has: c => set.has(c) }; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); } setPointerCapture(id) { this.caps.push(id); } fire(t, e) { for (const f of this.on[t] || []) f(e); } }
const docOf = () => { const pads = ["left", "right", "up", "down", "dig", "dash"].map(k => new El("pad-" + k, k)), bs = { build: new El("build"), mount: new El("mount") };
  const list = Object.assign([...pads], { item: i => pads[i] }); return { pads, bs, querySelectorAll: () => list, getElementById: id => bs[id] || null }; };
const padSeq = []; for (let i = 0; i < 300; i++) padSeq.push([Math.floor(rnd() * 8), ["pointerdown", "pointerup", "pointercancel", "lostpointercapture", "contextmenu"][Math.floor(rnd() * 5)], Math.floor(rnd() * 4)]);
const runPad = install => { const D = docOf(), S = { keys: { left: false, right: false, up: false, down: false, dig: false, dash: false }, jumpQueued: false }, calls = [], log = [];
  install(D, S, calls); const els = [...D.pads, D.bs.build, D.bs.mount];
  for (const [j, t, pid] of padSeq) { const el = els[j], e = { pointerId: pid, stopped: 0, preventDefault() { this.stopped++; } }; el.fire(t, e);
    log.push(JSON.stringify([S.keys, S.jumpQueued, els.map(b => b.classList.has("held") ? 1 : 0).join(""), els.map(b => b.caps.length).join(","), e.stopped, calls.length])); S.jumpQueued = false; }
  return { log, calls }; };
const PJ = runPad((D, S, calls) => new Function("document", "$", "KEYH", "S", "buildHere", "mountToggle", PAD)(D, id => D.getElementById(id), { installed: false }, S, () => calls.push("buildHere"), w => calls.push("mount:" + (w || ""))));
const K2 = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Input", text: mod }], tail: "(install = Input.install, pad = Input.installPad, padPlay = Input.padPlay)" });
const PH = runPad((D, S, calls) => K2.value.pad(D, S.keys, S, { hz: true, typing: () => false, toggleMap: () => calls.push("toggleMap"), buildHere: () => calls.push("buildHere"), mount: () => calls.push("mount:"), mountCarpet: () => calls.push("mount:carpet"), listen: () => calls.push("listen") }));
let padBad = 0; for (let i = 0; i < padSeq.length; i++) if (PJ.log[i] !== PH.log[i]) { if (++padBad <= 3) console.log("PAD DIFFER at", i, JSON.stringify(padSeq[i]), "\n js:", PJ.log[i], "\n hz:", PH.log[i]); }
const padSame = JSON.stringify(PJ.calls) === JSON.stringify(PH.calls);
console.log(`${padSeq.length} pointer events on the pad and the buttons; the page's functions called ${PJ.calls.length} times (${padSame ? "the same calls in order" : "DIFFERENT calls"}): ${padBad || !padSame ? padBad + " DIFFER" : "all the same"}`);
// (2026-12-02, ^ticket(942)) a game controller in play: padPoll's last branch (0.0.375: its own padPlayJS), as app.js has it, against page/Input.hz's padPlay, frame by frame on
// controllers made up here (a standard layout or not, the stick anywhere, any buttons down, each action's button chosen or none)
const PLAY = app.slice(app.indexOf("    const stick = v => (Math.abs(v || 0) > 0.5"), app.indexOf('    if (hit("pause") && PZ) { padLetGo(); PZ.set(true); }') + '    if (hit("pause") && PZ) { padLetGo(); PZ.set(true); }'.length);   // (0.0.375: padPlayJS's body)
const playJS = new Function("S", "PAD", "listen", "buildHere", "mountToggle", "toggleMap", "padLetGo", "PZ", "g", "now", "fresh", "std", "const btn = a => (PAD.buttons[a] >= 0 ? PAD.buttons[a] : -2), hit = a => fresh.includes(btn(a));\n" + PLAY);
const frames = []; { let prev = new Set(); for (let i = 0; i < 500; i++) { const now = new Set(); for (let b = 0; b < 16; b++) if (rnd() < 0.12) now.add(b); const std = rnd() < 0.7, arrows = std ? [12, 13, 14, 15] : [];
  const fresh = [...now].filter(b => !prev.has(b) && !arrows.includes(b)); const ax = [-1, -0.3, 0, 0.6, 1][Math.floor(rnd() * 5)], ay = [-1, -0.7, 0, 0.2, 1][Math.floor(rnd() * 5)];
  frames.push({ now, fresh, std, axes: [ax, ay], gone: rnd() < 0.1 ? ["jump", "dig", "map"][Math.floor(rnd() * 3)] : "" }); prev = now; } }
const runPlay = hz => { const S = { keys: { left: false, right: false, up: false, down: false, dig: false, dash: false }, jumpQueued: false, note: null }, calls = [], log = [];
  const PAD = { held: {}, buttons: { jump: 0, dig: 2, dash: 5, build: 3, ride: 1, listen: 4, map: 8, pause: 9 } }, PZ = { set: v => calls.push("pause:" + v) }, letGo = () => calls.push("letGo");
  const host = { hz: true, typing: () => false, toggleMap: () => calls.push("toggleMap"), buildHere: () => calls.push("buildHere"), mount: () => calls.push("mount:"), mountCarpet: () => calls.push("mount:carpet"),
    listen: () => calls.push("readNote|listen"), listenOnly: () => calls.push("listen"), pause: () => { letGo(); PZ.set(true); } };
  for (const f of frames) { const was = PAD.buttons[f.gone]; if (f.gone) PAD.buttons[f.gone] = -1;
    if (hz) K2.value.padPlay(S.keys, S, host, { std: f.std, now: [...f.now], fresh: f.fresh, ax: f.axes[0], ay: f.axes[1], buttons: PAD.buttons, held: PAD.held });
    else playJS(S, PAD, () => calls.push("listen"), () => calls.push("buildHere"), w => calls.push("mount:" + (w || "")), () => calls.push("toggleMap"), letGo, PZ, { axes: f.axes }, f.now, f.fresh, f.std);
    if (f.gone) PAD.buttons[f.gone] = was; log.push(JSON.stringify([S.keys, S.jumpQueued, PAD.held, calls.length])); S.jumpQueued = false; }
  return { log, calls }; };
const GJ = runPlay(false), GH = runPlay(true); let playBad = 0; for (let i = 0; i < frames.length; i++) if (GJ.log[i] !== GH.log[i]) { if (++playBad <= 3) console.log("PLAY DIFFER at", i, "\n js:", GJ.log[i], "\n hz:", GH.log[i]); }
const playSame = JSON.stringify(GJ.calls) === JSON.stringify(GH.calls);
console.log(`${frames.length} frames of a game controller in play; the page's functions called ${GJ.calls.length} times (${playSame ? "the same calls in order" : "DIFFERENT calls"}): ${playBad || !playSame ? playBad + " DIFFER" : "all the same"}`);
process.exitCode = bad || !same || padBad || !padSame || playBad || !playSame ? 1 : 0;
