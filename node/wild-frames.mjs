// node/wild-frames.mjs (^ticket(908), 0.0.200): Gnome world's frogs and bugs, all JavaScript (drawFrog, drawBug) and in Hazel
// (Wild.paint's buffer, replayed, the page's birds between), in the page itself: views at frogs and at bugs, a frog set croaking,
// one flicking its tongue, one jumping, drawn whole both ways, every pixel compared; then timed.
//   node node/wild-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "wild-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "wild");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.wildBuild(); })()`);
  say("Wild.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Wild.hz did not build");
  // views at frogs and at bugs
  const R = await p.eval(`(() => { const S = WorldTest.S, out = [], far = (x, y) => out.every(o => Math.abs(o.x - x) > 20 || Math.abs(o.y - y) > 10);
    for (const f of S.frogs || []) { const x = Math.max(0, Math.round(f.x - 12)), y = Math.max(0, Math.round(f.y - 7)); if (out.length < 3 && far(x, y)) out.push({ x, y, n: "a frog" }); }
    for (const b of S.bugs || []) { const x = Math.max(0, Math.round(b.x - 12)), y = Math.max(0, Math.round(b.y - 7)); if (out.length < 6 && far(x, y)) out.push({ x, y, n: "a " + b.kind }); }
    return out; })()`);
  if (!R.length) throw new Error("no frogs or bugs in this world to look at");
  say("views:", JSON.stringify(R));
  for (const v of R) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const keep = S.frogs.map(f => ({ mode: f.mode, croak: f.croak, tongue: f.tongue, tx: f.tx, ty: f.ty, jump: f.jump }));
      S.frogs.forEach((f, k) => { if (f.mode === "swim") return; if (k % 3 === 0) f.croak = S.frame - 9; if (k % 3 === 1) { f.tongue = S.frame - 4; f.tx = f.x + 1.2 * f.face; f.ty = f.y - 0.6; }
        if (k % 3 === 2) { f.mode = "jump"; f.jump = { x0: f.x - 1, x1: f.x + 1, y0: f.y, y1: f.y - 0.5, t: 0.4, h: 0.8 }; } });
      const shot = mode => { let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.WDH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, frogs: S.frogs.length, bugs: S.bugs.length, birds: S.birds.length }; }
      finally { Math.random = realRandom; performance.now = realNow; S.camFix = null; T.WDH.mode = "js"; S.frogs.forEach((f, k) => Object.assign(f, keep[k])); } })()`);
    result.views.push({ ...v, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the wild's)
    say(`view ${v.x},${v.y} (${v.n}), clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; frogs ${r.frogs}, bugs ${r.bugs}, birds ${r.birds}`);
  }
  // the frogs, birds and bugs alone, timed, over the whole world (every one in view)
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), c0 = 0, c1 = T.WW, r0 = 0, r1 = T.WH, now = 5000, out = {};
    const flush = () => g.getImageData(0, 0, 1, 1); g.save();
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (out.js = out.js || []).push(run(i => T.wildLayerJS(s, now + i, c0, c1, r0, r1), 100));
      (out.act = out.act || []).push(run(i => T.wildLayer(s, now + i, c0, c1, r0, r1, "act"), 100));
      (out.compute = out.compute || []).push(run(i => T.wildPaintCall(s, now + i, c0, c1, r0, r1), 100)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, frogs: S.frogs.length, bugs: S.bugs.length, birds: S.birds.length, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3) }; })()`);
  say("the wild alone (frogs and bugs in Hazel or JS, the birds JS both ways), ms a frame over the whole world (median of 5 rounds of 100):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
