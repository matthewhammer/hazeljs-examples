// node/weather-frames.mjs (^ticket(908), 0.0.191): Gnome world's weather, all JavaScript (rainLayerJS, leavesLayerJS) and in Hazel
// (Weather.rain and Weather.leaves' buffers, replayed), in the page itself: a shower set going and 600 steps in a strong wind, so
// leaves are torn off the trees; views at the gnome and the trees near, drawn whole both ways, every pixel compared; then timed.
// For a GitHub runner, never the laptop: headless Chrome over its DevTools protocol (cdp.mjs).
//   node node/weather-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "weather-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "weather");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.weatherBuild(); })()`);
  say("Weather.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Weather.hz did not build");
  // a shower and a strong wind for 600 steps; views at the gnome and at the trees near it
  await p.eval(`(() => { const S = WorldTest.S; S.rain = 1; S.rainAt = S.frame + 1e9; S.windNow = 1.2; S.windGoal = 1.2; return true; })()`);
  for (let k = 0; k < 3; k++) await p.eval(`(WorldTest.S.rain = 1, WorldTest.tick(200), true)`);
  // (a strong wind tears leaves off only now and then, so the check scatters 80 over the view as the wind would: leaves and petals,
  // the colours the page gives them, turned every way)
  await p.eval(`(() => { const S = WorldTest.S, gx = S.g.x / 1000, gy = S.g.y / 1000, C = ["#5a8f2a", "#86a92e", "#c2a83a", "#2f7d32", "#fbfbf7", "#d7261e", "#5b6fd6", "#f6c915", "#9b5bd1"];
    for (let k = 0; k < 80; k++) { const petal = k % 3 === 0; S.leaves.push({ x: gx - 14 + (k * 7.31) % 40, y: gy - 9 + (k * 3.17) % 16, vy: 0.004, a: k * 0.77, life: 0, col: C[petal ? 4 + k % 5 : k % 4], petal: petal || undefined }); } return true; })()`);
  const R = await p.eval(`(() => { const S = WorldTest.S, gx = S.g.x / 1000, gy = S.g.y / 1000, out = [{ x: Math.max(0, Math.round(gx - 12)), y: Math.max(0, Math.round(gy - 8)), n: "the gnome, " + S.leaves.length + " leaves" }];
    for (const t of S.trees.filter(t => t.alive && Math.abs(t.x - gx) < 30).slice(0, 3)) out.push({ x: Math.max(0, Math.round(t.x - 12)), y: Math.max(0, Math.round(S.top ? 0 : 0) + Math.max(0, Math.round(gy - 10))), n: "a tree" });
    return out; })()`);
  say("views:", JSON.stringify(R));
  for (const v of R) for (const [wind, now] of [[0.2, 1000], [-1.1, 77777.7]]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.rain = 1; S.windNow = ${wind}; S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const shot = mode => { T.WTH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      try { shot("js"); shot("js");   // (a new view drawn twice first: what eases as a view first comes, a great tree's hollow, settles)
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd }; } finally { performance.now = realNow; S.camFix = null; T.WTH.mode = "js"; } })()`);
    result.views.push({ ...v, wind, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the weather's')
    say(`view ${v.x},${v.y} (${v.n}), wind ${wind}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}`);
  }
  // the weather alone, timed: the rain and the leaves, the JavaScript's and Hazel's buffers plus their replay
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), v = ${JSON.stringify(R[0] || { x: 0, y: 0 })};
    const c0 = v.x, c1 = v.x + 26, r0 = v.y, r1 = v.y + 15, out = {}; S.rain = 1;
    const flush = () => g.getImageData(0, 0, 1, 1); g.save(); g.translate(-c0 * s, -r0 * s);
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => { T.rainLayerJS(s, c0, c1, r0, r1); T.leavesLayerJS(s); }, 200));
      (out.act = out.act || []).push(run(i => { T.rainLayer(s, c0, c1, r0, r1, "act"); T.leavesLayer(s, "act"); }, 200));
      (out.compute = out.compute || []).push(run(i => { T.rainCall(s, c0, c1, r0, r1); T.leavesCall(s); }, 200)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, leaves: S.leaves.length, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3) }; })()`);
  say("the weather alone, ms a frame (median of 5 rounds of 200):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
