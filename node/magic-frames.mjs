// node/magic-frames.mjs (^ticket(908), 0.0.195): Gnome world's coins, rainbow clouds and beams, all JavaScript (drawCoins,
// drawRainbows) and in Hazel (Magic.coins and Magic.rainbows' buffers, replayed), in the page itself: the check places coins (some
// taken, rising), a rainbow cloud and beams of every age by the gnome (the first level has none of its own), drawn whole both ways,
// every pixel compared; then timed.
//   node node/magic-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "magic-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "magic");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.magicBuild(); })()`);
  say("Magic.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Magic.hz did not build");
  // coins, a rainbow cloud and beams placed by the gnome; views there
  const R = await p.eval(`(() => { const S = WorldTest.S, gx = S.g.x / 1000, gy = S.g.y / 1000, out = [];
    S.coins = S.coins || []; for (let k = 0; k < 24; k++) S.coins.push({ x: gx - 10 + k * 0.9, y: gy - 4 + (k % 5) * 0.8, taken: k % 4 === 0, at: 0, ph: (k * 0.55) % 6.283 });
    S.rainbows = S.rainbows || []; S.rainbows.push({ k: 3, x: gx + 4, y: gy - 6, w: 6, gone: false, back: 0 });
    out.push({ x: Math.max(0, Math.round(gx - 12)), y: Math.max(0, Math.round(gy - 9)), n: "the gnome, " + S.coins.length + " coins" });
    out.push({ x: Math.max(0, Math.round(gx - 6)), y: Math.max(0, Math.round(gy - 12)), n: "a rainbow cloud" });
    return out; })()`);
  say("views:", JSON.stringify(R));
  for (const v of R) for (const [wind, now] of [[0.2, 1000], [-1.1, 77777.7]]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.windNow = ${wind}; for (const C of S.coins) if (C.taken) C.at = ${now} - 400 * ((C.ph * 7) % 1.3); S.beams = []; for (let k = 0; k < 6; k++) S.beams.push({ x: ${v.x} + 6 + k * 2.5, y: ${v.y} + 4 + k, w: 6, at: ${now} - 1400 * (k / 5), spin: k * 0.9 }); S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const shot = mode => { T.MGH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      try { shot("js"); shot("js");   // (a new view drawn twice first: what eases as a view first comes, a great tree's hollow, settles)
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd }; } finally { performance.now = realNow; S.camFix = null; T.MGH.mode = "js"; } })()`);
    result.views.push({ ...v, wind, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the magic')
    say(`view ${v.x},${v.y} (${v.n}), wind ${wind}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}`);
  }
  // the magic alone, timed: the coins, the clouds and fresh beams, the JavaScript's and Hazel's buffers plus their replay
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), v = ${JSON.stringify(R[0] || { x: 0, y: 0 })};
    const c0 = v.x, c1 = v.x + 26, r0 = v.y, r1 = v.y + 15, out = {}, now = 31415.9;
    const beams = () => { S.beams = []; for (let k = 0; k < 6; k++) S.beams.push({ x: v.x + 6 + k * 2.5, y: v.y + 4 + k, w: 6, at: now - 1400 * (k / 5), spin: k * 0.9 }); };
    const flush = () => g.getImageData(0, 0, 1, 1); g.save(); g.translate(-c0 * s, -r0 * s);
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => { beams(); T.drawCoins(s, now, c0, c1, r0, r1); T.drawRainbows(s, now, c0, c1, r0, r1); }, 200));
      (out.act = out.act || []).push(run(i => { beams(); T.coinsLayer(s, now, c0, c1, r0, r1, "act"); T.rainbowsLayer(s, now, c0, c1, r0, r1, "act"); }, 200));
      (out.compute = out.compute || []).push(run(i => { beams(); T.coinsCall(s, now, c0, c1, r0, r1); T.rainbowsCall(s, now, c0, c1, r0, r1); }, 200)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, coins: S.coins.length, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3) }; })()`);
  say("the magic alone, ms a frame (median of 5 rounds of 200):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
