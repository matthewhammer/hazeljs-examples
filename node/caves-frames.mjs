// node/caves-frames.mjs (^ticket(908), 0.0.199): Gnome world's caverns, all JavaScript (stalactite, stalagmite, caveShrooms, drawBat,
// drawCaveFish) and in Hazel (Caves.paint's buffer, replayed), in the page itself: views at caverns, some of their bats set
// flying, drawn whole both ways (the dark over them lit by the lights each says), every pixel compared; then timed.
//   node node/caves-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "caves-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "caves");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.cavesBuild(); })()`);
  say("Caves.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Caves.hz did not build");
  // views at the caverns, the first drawn twice (each cavern's life made as it comes near), then half its bats set flying
  const R = await p.eval(`(() => { const S = WorldTest.S, out = [];
    for (const C of S.caves || []) if (out.length < 4) out.push({ x: Math.max(0, Math.round(C.x + C.w / 2 - 12)), y: Math.max(0, Math.round(C.y + C.h / 2 - 7)), n: "cavern " + (C.id ?? out.length) });
    return out; })()`);
  if (!R.length) throw new Error("no caverns in this world to look at");
  say("views:", JSON.stringify(R));
  for (const v of R) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const shot = mode => { let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.CVH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");   // (a new view drawn twice first: what eases as a view first comes settles, and each cavern near has its life)
        let flying = 0; for (const C of S.caves) if (C.life) C.life.bats.forEach((b, j) => { if (j % 2 === 0 && b.mode === "hang") { b.mode = "fly"; b.t = 1e9; b.vx = j % 4 ? 1.5 : -1.5; b.vy = 0; b.x += 0.3; b.y += 0.8; flying++; } });
        shot("js");
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        let bats = 0, fish = 0; for (const C of S.caves) if (C.life) { bats += C.life.bats.length; fish += C.life.fish.length; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, flying, bats, fish, lights: T.CAVEFX.lights.length }; } finally { Math.random = realRandom; performance.now = realNow; S.camFix = null; T.CVH.mode = "js"; } })()`);
    result.views.push({ ...v, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the caverns')
    say(`view ${v.x},${v.y} (${v.n}), clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; bats ${r.bats} (${r.flying} set flying), fish ${r.fish}, lights ${r.lights}`);
  }
  // (the caverns' layer alone, both ways, on a cleared canvas at the view's place: the tiles alone, then the creatures alone; and the
  // lights each says to the dark)
  result.alone = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), s = T.tile(), out = [];
    for (const v of ${JSON.stringify(R)}) { const c0 = v.x, c1 = v.x + Math.ceil(cv.width / s), r0 = v.y, r1 = v.y + Math.ceil(cv.height / s), now = 1000, lives = T.cavesStep(c0, c1, r0, r1, now);
      const shot = (mode, ls) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.translate(-c0 * s, -r0 * s); T.cavesLayer(s, c0, c1, r0, r1, now, ls, mode); g.setTransform(1, 0, 0, 1, 0, 0);
        return { px: g.getImageData(0, 0, cv.width, cv.height).data, lights: JSON.stringify(T.CAVEFX.lights) }; };
      const cmp = (a, b) => { let d = 0, mx = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; mx = Math.max(mx, e); const q = i >> 2, x = q % cv.width, y = (q / cv.width) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } } return { d, mx, box: d ? [x0, y0, x1, y1] : null }; };
      const tj = shot("js", []), ta = shot("act", []), cj = shot("js", lives), ca = shot("act", lives);
      out.push({ v, tiles: cmp(tj.px, ta.px), all: cmp(cj.px, ca.px), lightsSame: cj.lights === ca.lights, lightsJS: cj.lights.slice(0, 300), lightsHz: ca.lights.slice(0, 300) }); }
    return out; })()`);
  for (const o of result.alone) say("alone at", JSON.stringify(o.v), "tiles:", JSON.stringify(o.tiles), "with creatures:", JSON.stringify(o.all), "lights the same:", o.lightsSame, o.lightsSame ? "" : o.lightsJS + " | " + o.lightsHz);
  // the caverns alone, timed, at the first view
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), v = ${JSON.stringify(R[0] || { x: 0, y: 0 })};
    const c0 = v.x, c1 = v.x + 26, r0 = v.y, r1 = v.y + 16, now = 5000, lives = T.cavesStep(c0, c1, r0, r1, now), out = {};
    const flush = () => g.getImageData(0, 0, 1, 1); g.save(); g.translate(-c0 * s, -r0 * s);
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => T.cavesLayerJS(s, c0, c1, r0, r1, now + i, lives), 200));
      (out.act = out.act || []).push(run(i => T.cavesLayer(s, c0, c1, r0, r1, now + i, lives, "act"), 200));
      (out.compute = out.compute || []).push(run(i => T.cavesCall(s, c0, c1, r0, r1, now + i, lives), 200)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3), calls: T.CVH.at[0] }; })()`);
  say("the caverns alone, ms a frame (median of 5 rounds of 200):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
