// node/world-tour.mjs (0.0.165, for the tour report): Gnome world's 🧭 tour, recorded. For a GitHub runner, NOT the laptop:
// headless Chrome over its DevTools protocol (cdp.mjs), a window 1280 by 900. The page as anyone opens it (the rules Hazel,
// compiled ahead of time), the girl, a fresh world; every Hazel definition the page calls counted as it is called; its own
// frames stopped and its clock tied to its frame (the tour's 7 s are 420 frames); then 🧭 Tour, and the world stepped a few steps
// at a time. Each time the tour shows a stop, the page is pictured whole (the code beside the world, the definition lit, the
// line over it) once the code has scrolled to it, with the moment written down: the step, the speed run's phase and what it is
// doing, the gnome's place, the calls so far of each definition. The stops come as fast as their events, not 7 s apart: the
// tour's wait is cleared after each picture. The rules' text is kept too, for the report to show each definition.
//   node node/world-tour.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";

const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "world-tour", MAX = +(process.env.STEPS_MAX || 60000), CHUNK = 4;
fs.mkdirSync(path.join(OUT, "pictures"), { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok)";
const logLines = [], log = (...a) => { const s = a.join(" "); console.log(s); logLines.push(s); };
const result = { what: "Gnome world's tour, recorded: each stop's moment and picture (hazeljs-examples node/world-tour.mjs)", when: new Date().toISOString(), stops: [] };
const save = () => fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "tour");
  await p.until(READY, "the rules built and the world made", 300000);
  result.page = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true;
    document.querySelector('#heroes button[data-hero="girl"]').click(); T.restartNow(); S.asking = true; T.settle(); T.PERF.on = false;
    if (!window.__realNow) { window.__realNow = performance.now.bind(performance); performance.now = () => S.frame * (1000 / 60); }
    const V = S.built.value; window.__calls = {};
    for (const k of Object.keys(V)) { const f = V[k]; if (typeof f !== "function") continue; __calls[k] = 0; V[k] = function (...a) { __calls[k]++; return f.apply(this, a); }; }
    const vs = await fetch("../version.json?n=" + Date.now()).then(r => r.json()).catch(() => ({}));
    return { version: vs.number || null, seed: S.seed, rules: S.rules, aot: !!S.built.aot, compiled: !!S.built.compiled, lib: S.lib || null, ua: navigator.userAgent, window: innerWidth + "x" + innerHeight }; })()`);
  log("page:", JSON.stringify(result.page));
  result.sources = await p.eval(`(() => { const o = {}; for (const pre of document.querySelectorAll('.oracle-code pre[data-module]')) o[pre.dataset.module] = pre.textContent; return o; })()`);
  // 🧭: the code beside the world (the bar at the middle), the speed run on; the page's own frames stay stopped
  await p.eval(`(() => { const T = WorldTest; T.S.asking = false; T.tourOn(true); T.S.asking = true; if (window.OracleDivider) OracleDivider.set(innerWidth / 2 - 20); return T.TOUR.on && T.BOT.on; })()`);
  await sleep(800);
  let steps = 0, shown = 0;
  const STATE = `(() => { const T = WorldTest, S = T.S, g = S.g; return { shown: [...T.TOUR.shown], frame: S.frame, phase: T.BOT.phase, on: T.BOT.on,
    doing: T.BOT.cur && T.BOT.cur.what || null, gnome: g ? [+(g.x / 1000).toFixed(1), +(g.y / 1000).toFixed(1)] : null, calls: { ...window.__calls },
    say: (document.querySelector(".gw-tour-say") || {}).textContent || "" }; })()`;
  while (steps < MAX) {
    await p.eval(`(WorldTest.TOUR.at = -1e12, WorldTest.tick(${CHUNK}), true)`); steps += CHUNK;
    const st = await p.eval(`WorldTest.TOUR.shown.size`);
    if (st > shown) {
      await sleep(1500);   // (the code scrolled to the definition: at once, again at 0.4 s and 1.2 s)
      const s = await p.eval(STATE), id = s.shown[s.shown.length - 1], n = s.shown.length, file = `stop-${String(n).padStart(2, "0")}-${id}.png`;
      await p.eval("(WorldTest.draw(), true)");
      await p.shot(path.join(OUT, "pictures", file));
      result.stops.push({ n, id, file, steps, ...s }); shown = n; save();
      log(`stop ${n}, ${id}, at step ${steps} (frame ${s.frame}, ${s.phase}: ${s.doing || ""})`);
      if (n >= (await p.eval("WorldTest.TOUR_STOPS.length"))) break;
    }
    if (steps % 2000 === 0) { const b = await p.eval("({ on: WorldTest.BOT.on, phase: WorldTest.BOT.phase })"); log(`${steps} steps: ${JSON.stringify(b)}`); if (!b.on) break; }
  }
  result.steps = steps; result.stopsOf = await p.eval("WorldTest.TOUR_STOPS.map(s => ({ id: s.id, mod: s.mod, def: s.def, what: s.what, say: s.say }))");
  result.end = await p.eval(STATE);
  if (p.console.length) log("console:", p.console.slice(0, 12).join(" | "));
  log(`${result.stops.length} of ${result.stopsOf.length} stops in ${steps} steps`);
} catch (e) { log("FAIL: " + (e && e.stack || e)); code = 1; }
save();
fs.writeFileSync(path.join(OUT, "log.txt"), logLines.join("\n") + "\n");
if (C) C.close();
process.exit(code);
