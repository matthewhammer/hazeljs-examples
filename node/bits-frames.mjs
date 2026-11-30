// node/bits-frames.mjs (^ticket(908), 0.0.193): Gnome world's boulders, hearts and flying bits, all JavaScript (bouldersLayerJS,
// bitsLayerJS) and in Hazel (Bits.paint and Bits.bits' buffers, replayed), in the page itself: views at boulders and at hearts in
// the gnomes' homes, with dirt and fire scattered over each view (as a dig and the cat tail would make them), drawn whole both
// ways, every pixel compared; then timed.
//   node node/bits-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "bits-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "bits");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.bitsBuild(); })()`);
  say("Bits.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Bits.hz did not build");
  // views at boulders (those set wobbling) and at hearts; dirt and fire scattered over each view by the check, at every age
  const R = await p.eval(`(() => { const S = WorldTest.S, out = [];
    for (const b of S.boulders.slice(0, 2)) { b.wob = 20; out.push({ x: Math.max(0, b.c - 12), y: Math.max(0, b.r - 7), n: "a boulder, wobbling" }); }
    for (const h of (S.heartItems || []).filter(h => !h.taken).slice(0, 2)) out.push({ x: Math.max(0, Math.round(h.x - 12)), y: Math.max(0, Math.round(h.y - 7)), n: "a heart" });
    const C = ["#c8b48a", "#8b5a2b", "#f8fafc", "#c4b5fd"];
    for (const v of out) for (let k = 0; k < 60; k++) { const fire = k % 2 === 0, x = v.x + 2 + (k * 7.31) % 22, y = v.y + 1 + (k * 3.17) % 12;
      S.parts.push(fire ? { x, y, vx: 0, vy: 0, life: (k * 1.7) % 28, life0: 28, fire: true, col: "#fde047" } : { x, y, vx: 0, vy: 0, life: 20, col: C[k % 4] }); }
    for (const v of out) v.n += ", " + S.boulders.length + " boulders, " + S.parts.length + " bits";
    return out; })()`);
  if (!R.length) throw new Error("no boulder or heart in this world to look at");
  say("views:", JSON.stringify(R));
  for (const v of R) for (const [wind, now] of [[0.2, 1000], [-1.1, 77777.7]]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.windNow = ${wind}; S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const shot = mode => { T.BTH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      try { shot("js"); shot("js");   // (a new view drawn twice first: what eases as a view first comes, a great tree's hollow, settles)
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd }; } finally { performance.now = realNow; S.camFix = null; T.BTH.mode = "js"; } })()`);
    result.views.push({ ...v, wind, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the bits')
    say(`view ${v.x},${v.y} (${v.n}), wind ${wind}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}`);
  }
  // the bits alone, timed: the boulders and hearts, and the bits flying, the JavaScript's and Hazel's buffers plus their replay
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), v = ${JSON.stringify(R[0] || { x: 0, y: 0 })};
    const c0 = v.x, c1 = v.x + 26, r0 = v.y, r1 = v.y + 15, out = {}, now = 31415.9;
    const flush = () => g.getImageData(0, 0, 1, 1); g.save(); g.translate(-c0 * s, -r0 * s);
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => { T.bouldersLayerJS(s, c0, c1, r0, r1, now); T.bitsLayerJS(s); }, 200));
      (out.act = out.act || []).push(run(i => { T.bouldersLayer(s, c0, c1, r0, r1, now, "act"); T.bitsLayer(s, "act"); }, 200));
      (out.compute = out.compute || []).push(run(i => { T.bouldersCall(s, c0, c1, r0, r1, now); T.bitsCall(s); }, 200)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, bits: S.parts.length, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3) }; })()`);
  say("the bits alone, ms a frame (median of 5 rounds of 200):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
