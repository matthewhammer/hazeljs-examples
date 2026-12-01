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
  const P = new Function("Q", "S", "PERF", "text", "toggleMap", "buildHere", "mountToggle", "readNote", "listen", "cv",
    `${PRE}\n${app.slice(a, b).replace(/addEventListener\("key(down|up)"[^\n]*\n/g, "")}\nreturn { keyDownJS, keyUpJS, keysHost };`);
  const S = { keys: { left: false, right: false, up: false, down: false, dig: false, dash: false }, jumpQueued: false, note: null }, PERF = { on: false };
  const p = P(new URLSearchParams(""), S, PERF, async () => "", () => calls.push("toggleMap"), () => calls.push("buildHere"), w => calls.push("mount:" + (w || "")), () => calls.push("readNote"), () => calls.push("listen"), { addEventListener() {} });
  return { ...p, S, PERF, calls };
};
class Ev { constructor(key, tag = "BODY", type = "") { this.key = key; this.target = { tagName: tag, type }; this.stopped = 0; } preventDefault() { this.stopped++; } }
const keys = ["ArrowLeft", "ArrowUp", "ArrowUp", "w", "a", "D", "Shift", "x", "z", "ArrowDown", "s", "m", "M", "f", "b", "r", "E", "c", "l", "q", "Enter", "1"];
const seq = []; let q = 3; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 400; i++) { const k = keys[Math.floor(rnd() * keys.length)]; seq.push([rnd() < 0.6 ? "down" : "up", k, rnd() < 0.05 ? "INPUT" : "BODY"]); }
// the page's way
const J = make(); const jsLog = [];
for (const [ud, k, tag] of seq) { const e = new Ev(k, tag); (ud === "down" ? J.keyDownJS : J.keyUpJS)(e); jsLog.push(JSON.stringify([J.S.keys, J.S.jumpQueued, J.PERF.on, J.calls.length, e.stopped])); J.S.jumpQueued = false; }
// Hazel's way
const H = make(); const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("page/Keys.hz", ROOT), "utf8");
const K = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Keys", text: mod }], tail: "Keys.install" });
if (!(K && K.ok && K.compiled)) { console.log("Keys.hz did not build:", JSON.stringify(((K && K.errors) || []).slice(0, 4).map(e => e.message || String(e)))); process.exit(1); }
const win = { hz: true, on: {}, addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); } };
K.value(win, H.S.keys, H.S, H.keysHost());
const hzLog = [];
for (const [ud, k, tag] of seq) { const e = new Ev(k, tag); for (const f of win.on["key" + ud] || []) f(e); hzLog.push(JSON.stringify([H.S.keys, H.S.jumpQueued, H.PERF.on, H.calls.length, e.stopped])); H.S.jumpQueued = false; }
let bad = 0; for (let i = 0; i < seq.length; i++) if (jsLog[i] !== hzLog[i]) { if (++bad <= 3) console.log("DIFFER at", i, JSON.stringify(seq[i]), "\n js:", jsLog[i], "\n hz:", hzLog[i]); }
const same = JSON.stringify(J.calls) === JSON.stringify(H.calls);
console.log(`${seq.length} key events; handlers installed by Hazel: ${Object.keys(win.on).join(", ")}; the page's functions called ${J.calls.length} times (${same ? "the same calls in order" : "DIFFERENT calls"})`);
console.log(bad || !same ? `KEYS-CHECK: ${bad} events DIFFER` : "KEYS-CHECK: all the same");
process.exitCode = bad || !same ? 1 : 0;
