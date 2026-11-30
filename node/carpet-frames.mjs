// node/carpet-frames.mjs (0.0.172; Matthew, of the carpet three times as fast with dash: "looks jerky", then, with the camera eased
// each step, "still very jerky"): the magic carpet flown across the same stretch twice, without dash and with it, the page running its
// own frames (headless Chrome on a GitHub runner, never the laptop), every frame recorded: its gap, its steps, its drawing and the
// drawing's costliest parts (the page's PERF.rec), and after it the gnome's place and the camera's, so the view's scroll each frame
// (pixels) and the gnome's place on the screen can be seen to jump. node node/carpet-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "carpet-frames", SECS = +(process.env.SECS || 6);
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), secs: SECS, ways: {} };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "carpet");
  await p.until(READY, "the rules built and the world made", 300000);
  result.page = await p.eval(`(() => { const T = WorldTest; return { w: innerWidth, h: innerHeight, cv: [T.canvas ? T.canvas.width : 0], tile: T.tile(), version: document.querySelector(".advanced-version") ? document.querySelector(".advanced-version").textContent : "" }; })()`);
  // the recorder: after each of the page's frames (its loop registered first), the gnome's x and the camera's as drawn, in pixels
  await p.eval(`(() => { window.__pos = []; const T = WorldTest; const loop = t => { const S = T.S, s = T.tile(); if (window.__on && S.g) __pos.push({ t: +t.toFixed(1), gx: +(S.g.x / 1000 * s).toFixed(1), cx: Math.round(S.cam.x * s) }); requestAnimationFrame(loop); }; requestAnimationFrame(loop); return true; })()`);
  for (const [way, dash] of [["walk pace, no dash", false], ["dash held", true]]) {
    await p.eval(`(() => { const T = WorldTest, S = T.S; S.asking = true; document.querySelector('#heroes button[data-hero="girl"]').click(); T.restartNow();
      S.carpet.have = true; S.carpet.on = true; S.carpet.vx = 0; S.carpet.vy = 0; S.cam.set = false; for (const k in S.keys) S.keys[k] = false; S.asking = false; return true; })()`);
    await p.eval(`(WorldTest.S.keys.up = true, true)`); await sleep(1500); await p.eval(`(WorldTest.S.keys.up = false, true)`);   // (up off the ground first)
    await p.eval(`(() => { const T = WorldTest; T.PERF.rec = []; window.__pos.length = 0; window.__on = true; T.S.keys.right = true; T.S.keys.dash = ${dash}; return true; })()`);
    await sleep(SECS * 1000);
    const r = await p.eval(`(() => { const T = WorldTest; window.__on = false; T.S.keys.right = false; T.S.keys.dash = false; const rec = T.PERF.rec; T.PERF.rec = null; return { rec, pos: window.__pos.slice() }; })()`);
    const gaps = r.rec.map(f => f.gap).filter(x => x > 0).sort((a, b) => a - b), q = f => gaps[Math.min(gaps.length - 1, Math.floor(f * gaps.length))];
    const steps = {}; for (const f of r.rec) steps[f.n] = (steps[f.n] || 0) + 1;
    const scroll = r.pos.slice(1).map((x, i) => x.cx - r.pos[i].cx), onScreen = r.pos.map(x => +(x.gx - x.cx).toFixed(1));
    const dScreen = onScreen.slice(1).map((x, i) => +(x - onScreen[i]).toFixed(1));
    const slow = r.rec.filter(f => f.gap > 20).slice(0, 12).map(f => ({ gap: f.gap, n: f.n, draw: f.draw, dparts: f.dparts, painted: f.painted }));
    const st = a => { const m = a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); return { mean: +m.toFixed(2), sd: +Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length)).toFixed(2), min: Math.min(...a), max: Math.max(...a) }; };
    result.ways[way] = { frames: r.rec.length, gap: { median: q(0.5), p90: q(0.9), max: gaps[gaps.length - 1], over20: gaps.filter(g => g > 20).length }, stepsPerFrame: steps,
      draw: st(r.rec.map(f => f.draw)), scrollPx: st(scroll), screenX: st(onScreen), screenStepPx: st(dScreen), slow, first: r.pos.slice(0, 40), scroll: scroll.slice(0, 120), screen: dScreen.slice(0, 120) };
    say(`${way}: ${r.rec.length} frames; gap ${JSON.stringify(result.ways[way].gap)}; steps a frame ${JSON.stringify(steps)}; draw ${JSON.stringify(result.ways[way].draw)}; the view's scroll a frame (px) ${JSON.stringify(result.ways[way].scrollPx)}; the gnome's move on the screen a frame (px) ${JSON.stringify(result.ways[way].screenStepPx)}`);
    say(`  scroll, frame by frame: ${scroll.slice(0, 60).join(" ")}`);
    say(`  the gnome on the screen, frame by frame: ${dScreen.slice(0, 60).join(" ")}`);
    if (slow.length) say(`  slow frames: ${JSON.stringify(slow.slice(0, 6))}`);
  }
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
