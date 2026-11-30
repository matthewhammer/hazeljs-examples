// node/carpet-frames.mjs (0.0.174; Matthew, of the carpet three times as fast with dash: "looks jerky", then, with the camera eased
// each step (0.0.172), "still very jerky"): how evenly the picture moves while the magic carpet flies, frame by frame. For a GitHub
// runner (headless Chrome over its DevTools protocol, cdp.mjs), never the laptop. The page's own frames are held (S.simFrames) and
// its frame run at a clock this script gives (WorldTest.frameAt(t)): screens of 60 frames a second, steady and with half a
// millisecond of wobble, of 120 and of 144. The game steps sixty times a second whatever the screen, so a frame draws whatever
// steps have run: at 120, a step every other frame. Each clock is flown twice from the same place, the picture drawn as the steps
// left it (LERP off, 0.0.173 and before) and drawn between the last two steps (LERP on, 0.0.174). For each frame: the view's move
// in pixels (what the eye sees the world do) and the gnome's place on the screen. Even motion is the same move every frame.
//   node node/carpet-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "carpet-frames", FRAMES = +(process.env.FRAMES || 360);
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), frames: FRAMES, runs: [] };
const CLOCKS = [
  { name: "60 Hz, steady", ms: 1000 / 60, wobble: 0 },
  { name: "60 Hz, ±0.5 ms", ms: 1000 / 60, wobble: 0.5 },
  { name: "120 Hz", ms: 1000 / 120, wobble: 0.25 },
  { name: "144 Hz", ms: 1000 / 144, wobble: 0.25 },
];
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "carpet");
  await p.until(READY, "the rules built and the world made", 300000);
  result.page = await p.eval(`(() => { const T = WorldTest; return { w: innerWidth, h: innerHeight, tile: T.tile(), lerp: !!T.LERP, version: (document.querySelector(".advanced-version") || {}).textContent || "" }; })()`);
  say("page:", JSON.stringify(result.page));
  if (!result.page.lerp) throw new Error("this page has no WorldTest.LERP (before 0.0.174)");
  // the girl, a fresh world, the carpet unrolled in open sky over the next 300 columns, the speed run off; the page's frames held
  // (the hero picked once: picked again with a world under way, the page asks whether to start a new one, and its frames wait)
  const START = `(() => { const T = WorldTest, S = T.S; S.asking = true; if (!window.__picked) { document.querySelector('#heroes button[data-hero="girl"]').click(); window.__picked = true; }
    const ask = document.getElementById("restart-ask"); if (ask && ask.open) ask.close(); T.restartNow(); T.BOT.on = false; S.menu = false;
    const g = S.g, gc = Math.floor(g.x / 1000); let hi = T.WH;
    for (let c = gc; c < Math.min(T.WW, gc + 300); c++) for (let r = 0; r < T.WH; r++) { const i = T.at(c, r); if (T.mat[i] || T.treeMask[i] || T.fix[i]) { if (r < hi) hi = r; break; } }
    const y = Math.max(3, hi - 6);
    S.g = { ...g, y: y * 1000, vx: 0, vy: 0, ground: false, climb: false, swim: false, under: false, dc: -1, dr: -1, dt: 0, face: 1 };
    Object.assign(S.carpet, { have: true, on: true, vx: 0, vy: 0, face: 1 }); S.cam.set = false; S.simFrames = true;
    for (const k in S.keys) S.keys[k] = false; S.keys.right = true; S.keys.dash = true; S.asking = false; return { x: g.x, y }; })()`;
  for (const clock of CLOCKS) for (const lerp of [false, true]) {
    const at = await p.eval(START);
    // a seeded wobble, the same for both ways of drawing
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, s = T.tile(); T.LERP.on = ${lerp}; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      // (the clock goes on from the page's own and from the last run's: a frame's time before the last one's would take steps away)
      let t = Math.max(window.__t || 0, performance.now()) + 200; const out = []; T.frameAt(t); T.frameAt(t += ${clock.ms});
      const gate = { asking: !!S.asking, menu: !!S.menu, hidden: document.hidden, built: !!(S.built && S.built.ok), g: !!S.g };
      for (let i = 0; i < ${FRAMES}; i++) { t += ${clock.ms} + (rnd() - 0.5) * 2 * ${clock.wobble}; const f0 = S.frame; const a = performance.now(); T.frameAt(t);
        const L = T.LERP.last || {}; out.push({ n: S.frame - f0, cx: +(L.cx * s).toFixed(2), gx: +(L.gx / 1000 * s).toFixed(2), a: L.a, ms: +(performance.now() - a).toFixed(2), vx: S.carpet.vx }); }
      S.keys.right = false; S.keys.dash = false; window.__t = t; out.gate = gate; return { out, gate }; })()`).then(x => { const o = x.out; o.gate = x.gate; return o; });
    const moves = r.slice(1).map((x, i) => +(x.cx - r[i].cx).toFixed(2)).slice(60);   // (the first second: the carpet speeding up, the camera catching up)
    const screen = r.map(x => +(x.gx - x.cx).toFixed(2)), dScreen = screen.slice(1).map((x, i) => +(x - screen[i]).toFixed(2)).slice(60);
    const st = a => { const m = a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); return { mean: +m.toFixed(2), sd: +Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length)).toFixed(2), min: Math.min(...a), max: Math.max(...a) }; };
    const m = st(moves), held = moves.filter(x => Math.abs(x) < 0.5).length, steps = {}; for (const f of r) steps[f.n] = (steps[f.n] || 0) + 1;
    const slowed = r.slice(60).filter(x => x.vx < 600).length;   // (dash held: the carpet below its 699 a step after the first second: held back)
    const run = { clock: clock.name, lerp, start: at, steps, carpetHeldBack: slowed, viewMovePx: m, framesStill: held, frames: moves.length, unevenness: m.mean ? +(m.sd / Math.abs(m.mean)).toFixed(3) : null,
      gnomeOnScreenMovePx: st(dScreen), drawMs: st(r.map(x => x.ms)), moves: moves.slice(0, 60), screen: dScreen.slice(0, 60) };
    result.runs.push(run);
    if (!Object.keys(steps).some(k => +k > 0)) say(`   (no steps: what holds a frame: ${JSON.stringify(r.gate)})`);
    say(`${clock.name}, ${lerp ? "drawn between steps (0.0.174)" : "drawn as the steps left it"}: steps a frame ${JSON.stringify(steps)}; the view's move a frame ${JSON.stringify(m)} px, still in ${held} of ${moves.length} frames, unevenness (sd/mean) ${run.unevenness}; the gnome on the screen ${JSON.stringify(run.gnomeOnScreenMovePx)} px; the carpet held back in ${slowed} frames`);
    say(`   moves: ${moves.slice(0, 40).join(" ")}`);
  }
  await p.eval("(WorldTest.S.simFrames = false, true)");
  if (p.console.length) say("console:", p.console.slice(0, 8).join(" | "));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
