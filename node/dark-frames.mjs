// node/dark-frames.mjs (^ticket(908), 0.0.190): Gnome world's dark under the ground, all JavaScript (darkLayerJS) and in Hazel
// (Dark.paint writing the picture's bytes), in the page itself: views underground (a room's lamp, a gem, the caves) and at the land's
// top, drawn whole both ways, every pixel compared; then the dark alone timed.
// For a GitHub runner, never the laptop: headless Chrome over its DevTools protocol (cdp.mjs).
//   node node/dark-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "dark-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "dark");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.darkBuild(); })()`);
  say("Dark.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Dark.hz did not build");
  // views under the ground: at rooms (their lamps), at gems, at a cave's glow; and one at the land's top
  const R = await p.eval(`(() => { const S = WorldTest.S, out = [];
    for (const R of S.rooms.slice(0, 2)) out.push({ x: Math.max(0, Math.round(R.x - 8)), y: Math.max(0, Math.round(R.y - 5)), n: "a room" });
    for (const it of S.items.filter(it => !it.taken).slice(0, 2)) out.push({ x: Math.max(0, Math.round(it.x - 12)), y: Math.max(0, Math.round(it.y - 7)), n: "a gem" });
    out.push({ x: Math.max(0, Math.round(S.g.x / 1000 - 12)), y: Math.max(0, Math.round(S.g.y / 1000 - 7)), n: "the gnome" });
    return out; })()`);
  say("views:", JSON.stringify(R));
  for (const v of R) for (const [wind, now] of [[0.2, 1000], [-1.1, 77777.7]]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.windNow = ${wind}; S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const shot = mode => { T.DKH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      try { shot("js"); shot("js");   // (a new view drawn twice first: what eases as a view first comes, a great tree's hollow, settles)
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd }; } finally { performance.now = realNow; S.camFix = null; T.DKH.mode = "js"; } })()`);
    result.views.push({ ...v, wind, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the dark')
    say(`view ${v.x},${v.y} (${v.n}), wind ${wind}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}`);
  }
  // the dark alone, timed: the JavaScript's working out and painting, and Hazel's writing of the bytes plus the same painting
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), v = ${JSON.stringify(R[0] || { x: 0, y: 0 })};
    const c0 = v.x, c1 = v.x + 26, r0 = v.y, r1 = v.y + 15, gx = v.x + 12.3, gy = v.y + 7.55, out = {};
    const flush = () => g.getImageData(0, 0, 1, 1); g.save(); g.translate(-c0 * s, -r0 * s);
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => T.darkLayerJS(s, c0, c1, r0, r1, gx, gy), 200));
      (out.act = out.act || []).push(run(i => T.darkLayer(s, c0, c1, r0, r1, gx, gy, "act"), 200));
      (out.compute = out.compute || []).push(run(i => T.darkCall(c0, c1, r0, r1, gx, gy, T.darkImg(c1 - c0 + 3, r1 - r0 + 3)), 200)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3) }; })()`);
  say("the dark alone, ms a frame (median of 5 rounds of 200):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
