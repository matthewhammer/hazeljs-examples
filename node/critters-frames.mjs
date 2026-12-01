// node/critters-frames.mjs (^ticket(908), 0.0.202): Gnome world's squirrels and beavers, all JavaScript (squirrelBody, drawBeaver) and
// in Hazel (Critters.squirrels and Critters.beavers' buffers, replayed), in the page itself: views at squirrels (one set scolding,
// one with an acorn) and at beavers, drawn whole both ways, every pixel compared; then timed.
//   node node/critters-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "critters-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "critters");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.crittersBuild(); })()`);
  say("Critters.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Critters.hz did not build");
  // views at squirrels and at beavers
  const R = await p.eval(`(() => { const T = WorldTest, S = T.S, out = [], far = (x, y) => out.every(o => Math.abs(o.x - x) > 20 || Math.abs(o.y - y) > 10);
    for (const p of T.squirrelPlaces(0, T.WW)) { const x = Math.max(0, Math.round(p.x - 12)), y = Math.max(0, Math.round(p.y - 7)); if (out.length < 3 && far(x, y)) out.push({ x, y, n: "a squirrel" }); }
    for (const B of S.beavers || []) { const x = Math.max(0, Math.round(B.px - 12)), y = Math.max(0, Math.round((B.py || T.surf0[Math.floor(B.px)]) - 7)); if (out.length < 6 && far(x, y)) out.push({ x, y, n: "a beaver" }); }
    return out; })()`);
  if (!R.length) throw new Error("no squirrels or beavers in this world to look at");
  say("views:", JSON.stringify(R));
  for (const v of R) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const keep = (S.squirrels || []).map(q => ({ scold: q.scold, acorn: q.acorn, sat: q.sat }));
      (S.squirrels || []).forEach((q, k) => { if (k % 3 === 0) q.scold = S.frame - 7; if (k % 3 === 1) { q.acorn = true; q.sat = true; } });
      const shot = mode => { let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.CRH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, squirrels: (S.squirrels || []).length, beavers: (S.beavers || []).length }; }
      finally { Math.random = realRandom; performance.now = realNow; S.camFix = null; T.CRH.mode = "js"; (S.squirrels || []).forEach((q, k) => Object.assign(q, keep[k])); } })()`);
    result.views.push({ ...v, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the critters')
    say(`view ${v.x},${v.y} (${v.n}), clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; squirrels ${r.squirrels}, beavers ${r.beavers}`);
  }
  // the squirrels and beavers alone, timed, over the whole world (every one in view)
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, out = {};
    const places = T.squirrelPlaces(0, T.WW), bs = (S.beavers || []).map(B => ({ B, x: (B.px + 0.5) * T.tile(), y: (B.py || 0) * T.tile(), swim: false }));
    const flush = () => g.getImageData(0, 0, 1, 1); g.save();
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => { T.squirrelsLayerJS(places); T.beaversLayerJS(bs); }, 100));
      (out.act = out.act || []).push(run(i => { T.squirrelsLayer(places, "act"); T.beaversLayer(bs, "act"); }, 100));
      (out.compute = out.compute || []).push(run(i => { T.squirrelsCall(places); T.beaversCall(bs); }, 100)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: T.tile(), squirrels: places.length, beavers: bs.length, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3) }; })()`);
  say("the squirrels and beavers alone, ms a frame over the whole world (median of 5 rounds of 100):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
