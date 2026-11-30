// node/fixtures-frames.mjs (^ticket(908), 0.0.186; 0.0.194, views at the ladders up the great trees too): Gnome world's ladders, platforms, hatches and rope bridges, all JavaScript
// (fixturesLayerJS) and in Hazel (Fixtures.paint's buffer, replayed), in the page itself: the views with the most of them in sight,
// each drawn whole both ways, every pixel compared; then the fixtures alone timed.
// For a GitHub runner, never the laptop: headless Chrome over its DevTools protocol (cdp.mjs).
//   node node/fixtures-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "fixtures-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "fixtures");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.fixturesBuild(); })()`);
  say("Fixtures.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Fixtures.hz did not build");
  // views with the most fixtures in sight: the camera at each, its top left; and the clocks and winds each is drawn at
  const R = await p.eval(`(() => { const T = WorldTest, S = T.S, WW = T.WW, WH = T.WH, B = T.bg, M = T.mat, VW = 25, VH = 14, cand = [];
    for (let y = 0; y + VH < WH; y += 7) for (let x = 0; x + VW < WW; x += 12) { let n = 0; for (let r = y; r < y + VH; r++) for (let c = x; c < x + VW; c++) { const i = r * WW + c; if (T.fix[i] === 1 || T.fix[i] === 2 || T.fix[i] === 4 || T.fix[i] === 5) n++; } if (n > 6) cand.push({ x, y, n }); }
    cand.sort((a, b) => b.n - a.n); const out = []; for (const c of cand) if (out.every(o => Math.abs(o.x - c.x) > 30 || Math.abs(o.y - c.y) > 20)) out.push(c); return out.slice(0, 6); })()`);
  // (0.0.194) and a view at each of the first two great trees with a ladder up the trunk (their kind 30), its lower part and its top
  R.push(...await p.eval(`(() => { const S = WorldTest.S, out = []; for (const G of S.greats.filter(G => G.kind === 30).slice(0, 2)) { const top = Math.max(...G.limbs.map(l => l.y));
    out.push({ x: Math.max(0, G.x - 12), y: Math.max(0, Math.round(G.foot - 10)), n: "a ladder tree's foot" }, { x: Math.max(0, G.x - 12), y: Math.max(0, Math.round(G.foot - top - 8)), n: "a ladder tree's top" }); } return out; })()`));
  say("views:", JSON.stringify(R));
  for (const v of R) for (const [wind, now] of [[0.2, 1000], [-1.1, 77777.7], [1.3, 31415.9]]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.windNow = ${wind}; S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const shot = mode => { T.FXH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      try { shot("js"); shot("js");   // (a new view drawn twice first: what eases as a view first comes, a great tree's hollow, settles)
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd }; } finally { performance.now = realNow; S.camFix = null; T.FXH.mode = "js"; } })()`);
    result.views.push({ ...v, wind, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the fixtures')
    say(`view ${v.x},${v.y} (${v.n} fixture tiles), wind ${wind}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}`);
  }
  // the fixtures alone, timed: the JavaScript's drawing, and Hazel's buffer plus its replay, onto the page's canvas (each frame flushed)
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), v = ${JSON.stringify(R[0] || { x: 0, y: 0 })};
    const c0 = v.x, c1 = v.x + 26, r0 = v.y, r1 = v.y + 15, out = {}; S.windNow = 0.5;
    const flush = () => g.getImageData(0, 0, 1, 1); g.save(); g.translate(-c0 * s, -r0 * s);
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => T.fixturesLayerJS(s, c0, c1, r0, r1), 200));
      (out.act = out.act || []).push(run(i => { const n = T.fixturesCall(s, c0, c1, r0, r1); T.replayCalls(T.FXH.buf, n); }, 200));
      (out.compute = out.compute || []).push(run(i => T.fixturesCall(s, c0, c1, r0, r1), 200)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3) }; })()`);
  say("the fixtures alone, ms a frame (median of 5 rounds of 200):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
