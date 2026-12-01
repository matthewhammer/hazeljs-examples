// node/villagers-frames.mjs (^ticket(908), 0.0.204): Gnome world's villagers, all JavaScript (drawVillager, drawVillagerProfile,
// drawBusy) and in Hazel (Villagers.paint's buffer, replayed), in the page itself: views at villagers in the rooms, on the land and on
// the platforms, each set standing, walking or busy at every kind of work by turns, drawn whole both ways, every pixel compared;
// then timed.
//   node node/villagers-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "villagers-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "villagers");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.villagersBuild(); })()`);
  say("Villagers.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Villagers.hz did not build");
  // views at villagers: in a room, on the land, on a platform
  const R = await p.eval(`(() => { const T = WorldTest, S = T.S, out = [], seen = new Set();
    for (const v of S.villagers || []) { if (seen.has(v.where) || out.length >= 5) continue; seen.add(v.where); out.push({ x: Math.max(0, Math.round(v.x - 12)), y: Math.max(0, Math.round(v.y - 7)), n: "villagers (where " + v.where + ")" }); }
    return out; })()`);
  if (!R.length) throw new Error("no villagers in this world to look at");
  say("views:", JSON.stringify(R));
  const ACTS = ["stir", "sweep", "hammer", "read", "knit", "scrub", "water", "bucket", "carry", "rock"];
  for (const v of R) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const keep = (S.villagers || []).map(u => ({ mode: u.mode, act: u.act, step: u.step }));
      (S.villagers || []).forEach((u, k) => { u.mode = ["stand", "walk", "busy"][k % 3]; u.step = (u.step || 0) + k * 5; if (u.mode === "busy") u.act = ${JSON.stringify(ACTS)}[k % 10]; });
      const shot = mode => { let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.VLH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        const near = (S.villagers || []).filter(u => Math.abs(u.x - ${v.x} - 12) < 16 && Math.abs(u.y - ${v.y} - 7) < 10).length;
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, near }; }
      finally { Math.random = realRandom; performance.now = realNow; S.camFix = null; T.VLH.mode = "js"; (S.villagers || []).forEach((u, k) => Object.assign(u, keep[k])); } })()`);
    result.views.push({ ...v, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the villagers')
    say(`view ${v.x},${v.y} (${v.n}), clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; villagers near: ${r.near}`);
  }
  // all the villagers, timed: each standing, walking or busy by turns
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), res = {};
    const keep = S.villagers.map(u => ({ mode: u.mode, act: u.act })); S.villagers.forEach((u, k) => { u.mode = ["stand", "walk", "busy"][k % 3]; if (u.mode === "busy" && !u.act) u.act = "sweep"; });
    const list = S.villagers.slice(), flush = () => g.getImageData(0, 0, 1, 1); g.save();
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (res.js = res.js || []).push(run(i => T.villagersLayerJS(list, s, 5000 + i), 50));
      (res.act = res.act || []).push(run(i => T.villagersLayer(list, s, 5000 + i, "act"), 50));
      (res.compute = res.compute || []).push(run(i => T.villagersCall(list, s, 5000 + i), 50)); }
    g.restore(); S.villagers.forEach((u, k) => Object.assign(u, keep[k])); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, villagers: list.length, js: +med(res.js).toFixed(4), hazel: +med(res.act).toFixed(4), hazelComputing: +med(res.compute).toFixed(4), ratio: +(med(res.act) / med(res.js)).toFixed(3) }; })()`);
  say("all the villagers, ms a frame (median of 5 rounds of 50):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
