// node/rides-frames.mjs (^ticket(908), 0.0.205): Gnome world's magic carpet and jellyfish, all JavaScript (carpetLayerJS,
// jellyLayerJS) and in Hazel (Rides.carpet and Rides.jelly's buffers, replayed), in the page itself: the gnome on the carpet, still and
// flying fast each way, and the gnome as the jellyfish, beating, rising, glowing or not, its rings spreading; each frame drawn both
// ways from the same state (the carpet's ripple and wind put back before each), every pixel compared; then timed.
//   node node/rides-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "rides-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "rides");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.ridesBuild(); })()`);
  say("Rides.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Rides.hz did not build");
  // the gnome where it is, on the carpet or as the jellyfish, in a run of states
  const STATES = [
    { n: "carpet, still", carpet: { vx: 0, vy: 0, face: 1 } }, { n: "carpet, flying right", carpet: { vx: 230, vy: -40, face: 1 } },
    { n: "carpet, flying left", carpet: { vx: -200, vy: 60, face: -1 } }, { n: "jellyfish", jelly: { beat: 4, vx: 0, vy: -200, lean: 300, glow: false } },
    { n: "jellyfish, glowing", jelly: { beat: 20, vx: 150, vy: 80, lean: -500, glow: true } } ];
  for (const st of STATES) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), st = ${JSON.stringify(st)};
      const realNow = performance.now; performance.now = () => ${now};
      const keep = { carpet: S.carpet, jelly: S.jelly, hurtAt: S.hurtAt };
      S.hurtAt = -1e9;
      const fresh = () => { if (st.carpet) S.carpet = { have: true, on: true, vx: st.carpet.vx, vy: st.carpet.vy, face: st.carpet.face, ph: 2.5, wisps: [0, 1, 2, 3, 4, 5].map(j => ({ u: -0.25 + j * 0.29, side: j % 2 ? 1 : -1 })) };
        else S.carpet = keep.carpet && { ...keep.carpet, on: false };
        if (st.jelly) S.jelly = { have: true, on: true, vx: st.jelly.vx, vy: st.jelly.vy, beat: st.jelly.beat, lean: st.jelly.lean, face: 1, glowAt: st.jelly.glow ? ${now} - 2000 : -1e9,
          rings: [0, 1, 2].map(j => ({ x: S.g.x / 1000 + j * 0.3, y: S.g.y / 1000, a: 0.2 * j, at: ${now} - 120 * j, glow: st.jelly.glow })) };
        else S.jelly = keep.jelly && { ...keep.jelly, on: false }; };
      const shot = mode => { fresh(); let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.RDH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd }; }
      finally { Math.random = realRandom; performance.now = realNow; T.RDH.mode = "js"; S.carpet = keep.carpet; S.jelly = keep.jelly; S.hurtAt = keep.hurtAt; } })()`);
    result.views.push({ n: st.n, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the rides')
    say(`${st.n}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}`);
  }
  // the carpet flying and the jellyfish glowing, timed
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), res = {}, gn = S.g, keep = { carpet: S.carpet, jelly: S.jelly };
    S.carpet = { have: true, on: true, vx: 230, vy: -40, face: 1, ph: 2.5, wisps: [0, 1, 2, 3, 4, 5].map(j => ({ u: -0.25 + j * 0.29, side: j % 2 ? 1 : -1 })) };
    S.jelly = { have: true, on: true, vx: 150, vy: 80, beat: 20, lean: -500, face: 1, glowAt: performance.now(), rings: [0, 1, 2].map(j => ({ x: gn.x / 1000, y: gn.y / 1000, a: 0.2 * j, at: 5000 - 120 * j, glow: true })) };
    const flush = () => g.getImageData(0, 0, 1, 1); g.save();
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (res.js = res.js || []).push(run(i => { T.carpetLayerJS(gn, 5000, s); T.jellyLayerJS(gn, 5000, s); }, 100));
      (res.act = res.act || []).push(run(i => { T.carpetLayer(gn, 5000, s, "act"); T.jellyLayer(gn, 5000, s, "act"); }, 100));
      (res.compute = res.compute || []).push(run(i => { T.carpetCall(gn, 5000, s); T.jellyCall(gn, 5000, s); }, 100)); }
    g.restore(); S.carpet = keep.carpet; S.jelly = keep.jelly; const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, js: +med(res.js).toFixed(4), hazel: +med(res.act).toFixed(4), hazelComputing: +med(res.compute).toFixed(4), ratio: +(med(res.act) / med(res.js)).toFixed(3) }; })()`);
  say("the carpet flying and the jellyfish glowing, ms a frame (median of 5 rounds of 100):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
