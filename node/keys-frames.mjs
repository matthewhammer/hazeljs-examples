// node/keys-frames.mjs (^ticket(922), trial): Gnome world's keyboard in the page itself, real key events (DevTools' Input), first to
// the page's own handlers, then to world/page/Input.hz's, which Hazel installs on the window with callback (on Hazel's
// trial/908-call library); after each key, the keys held, the jump queued, the speed overlay, the map, and whether the
// browser's default was stopped, compared. Keys that change the world (build, ride, listen) are left out. A GitHub runner.
//   node node/keys-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "keys-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString() }; let C = null, code = 0;
const KEYS = [["ArrowLeft", "ArrowLeft", 37], ["ArrowRight", "ArrowRight", 39], ["ArrowUp", "ArrowUp", 38], ["ArrowDown", "ArrowDown", 40], ["a", "KeyA", 65], ["d", "KeyD", 68],
  ["w", "KeyW", 87], ["z", "KeyZ", 90], ["s", "KeyS", 83], ["x", "KeyX", 88], ["Shift", "ShiftLeft", 16], ["m", "KeyM", 77], ["f", "KeyF", 70], ["q", "KeyQ", 81], ["Enter", "Enter", 13]];
let q = 5; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
const seq = []; for (let i = 0; i < 160; i++) { const k = KEYS[Math.floor(rnd() * KEYS.length)]; seq.push([rnd() < 0.6 ? "keyDown" : "keyUp", k]); }
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "keys");
  await p.send("Page.navigate", { url: BASE + "world/?test=1&libat=trial/908-call" });   // (cdp.mjs's open drops what follows an &)
  await p.until(READY, "the rules built and the world made", 300000);
  await p.eval(`(() => { const S = WorldTest.S; S.asking = true; window.__k = []; addEventListener("keydown", e => __k.push(e.defaultPrevented)); addEventListener("keyup", e => __k.push(e.defaultPrevented)); return true; })()`);
  const run = async () => { const states = [];
    for (const [type, [key, code0, vk]] of seq) {
      await p.send("Input.dispatchKeyEvent", { type, key, code: code0, windowsVirtualKeyCode: vk, text: type === "keyDown" && key.length === 1 ? key : undefined });
      states.push(await p.eval(`(() => { const T = WorldTest, S = T.S, o = JSON.stringify([S.keys, S.jumpQueued, T.PERF.on, S.map, __k.at(-1)]); S.jumpQueued = false; return o; })()`)); }
    return states; };
  const start = await p.eval(`JSON.stringify([WorldTest.S.map, WorldTest.PERF.on])`);
  const js = await run();
  await p.eval(`(() => { const T = WorldTest, S = T.S, [m, f] = ${start}; for (const k in S.keys) S.keys[k] = false; S.jumpQueued = false; if (S.map !== m) T.toggleMap ? T.toggleMap() : (S.map = m); T.PERF.on = f; return true; })()`);
  result.install = await p.eval(`(async () => { const r = await WorldTest.keysInstall(); window.__k = []; addEventListener("keydown", e => __k.push(e.defaultPrevented)); addEventListener("keyup", e => __k.push(e.defaultPrevented)); return { ...r, installed: WorldTest.KEYH.installed, lib: WorldTest.S.lib }; })()`);
  say("Input.hz installed by Hazel:", JSON.stringify(result.install));
  if (!result.install.ok) throw new Error("Input.hz not installed");
  // (the map and the overlay are toggles: back to where the page's run started them)
  const hz = await run();
  let bad = 0; for (let i = 0; i < seq.length; i++) if (js[i] !== hz[i]) { if (++bad <= 3) say("DIFFER at", i, JSON.stringify(seq[i]), "js", js[i], "hz", hz[i]); }
  result.events = seq.length; result.differ = bad;
  say(`${seq.length} real key events, the page's handlers then Hazel's: ${bad ? bad + " DIFFER" : "every state the same"}`);
  if (bad) code = 1;
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
