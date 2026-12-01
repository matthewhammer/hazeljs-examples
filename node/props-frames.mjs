// node/props-frames.mjs (^ticket(908), 0.0.198): Gnome world's mushrooms and piles of logs, all JavaScript (drawShroom, drawPile) and
// in Hazel (Props.shrooms and Props.piles' buffers, replayed), in the page itself: views at mushrooms, and at piles (one placed by the
// script by a mushroom, if no tree has been felled), drawn whole both ways, every pixel compared; then timed.
//   node node/props-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "props-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "props");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.propsBuild(); })()`);
  say("Props.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Props.hz did not build");
  // views at mushrooms; a pile of logs placed by one if there is none
  const R = await p.eval(`(() => { const S = WorldTest.S, out = [];
    for (const m of S.shrooms) if (out.length < 3 && out.every(o => Math.abs(o.x - (m.x - 12)) > 20)) out.push({ x: Math.max(0, m.x - 12), y: Math.max(0, WorldTest.surf0[m.x] - 9), n: "mushrooms" });
    if (!S.piles.length && out.length) { S.piles.push({ x: out[0].x + 16, n: 7, max: 10, seed: 1234 }); S.piles.push({ x: out[0].x + 20, n: 3, max: 3, seed: 77 }); }
    for (const p of S.piles.slice(0, 2)) out.push({ x: Math.max(0, p.x - 12), y: Math.max(0, WorldTest.surf0[p.x] - 9), n: "a pile of " + p.n + " logs" });
    return out; })()`);
  if (!R.length) throw new Error("no mushrooms in this world to look at");
  say("views:", JSON.stringify(R));
  for (const v of R) for (const [wind, now] of [[0.2, 1000], [-1.1, 77777.7], [1.3, 31415.9]]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.windNow = ${wind}; S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const shot = mode => { S.leaves = []; let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.PRH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");   // (a new view drawn twice first: what eases as a view first comes, a great tree's hollow, settles)
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd }; } finally { Math.random = realRandom; performance.now = realNow; S.camFix = null; T.PRH.mode = "js"; } })()`);
    result.views.push({ ...v, wind, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the props')
    say(`view ${v.x},${v.y} (${v.n}), wind ${wind}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}`);
  }
  // the mushrooms and piles alone, timed
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), v = ${JSON.stringify(R[0] || { x: 0, y: 0 })};
    const c0 = v.x, c1 = v.x + 26, r0 = v.y, out = {};
    const flush = () => g.getImageData(0, 0, 1, 1); g.save(); g.translate(-c0 * s, -r0 * s);
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => { T.shroomsLayerJS(s, c0, c1); T.pilesLayerJS(s, c0, c1); }, 200));
      (out.act = out.act || []).push(run(i => { T.shroomsLayer(s, c0, c1, "act"); T.pilesLayer(s, c0, c1, "act"); }, 200));
      (out.compute = out.compute || []).push(run(i => { T.shroomsCall(s, c0, c1); T.pilesCall(s, c0, c1); }, 200)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3) }; })()`);
  say("the mushrooms and piles alone, ms a frame (median of 5 rounds of 200):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
