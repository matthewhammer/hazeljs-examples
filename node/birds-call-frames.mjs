// node/birds-call-frames.mjs (^ticket(919), trial): the birds three ways in the page, on Hazel's trial/908-call library
// (?libat=trial/908-call): the page's JavaScript, Hazel's buffer replayed (Birds.hz), and Hazel calling the canvas itself
// (BirdsCall.hz); every pixel of the JavaScript against the direct calls, then all three timed. Made from node/birds-frames.mjs:
// node/birds-frames.mjs (^ticket(908), 0.0.201): Gnome world's birds, all JavaScript (drawBird, birdBody) and in Hazel (Birds.paint's
// buffer, replayed), in the page itself: views at birds of each kind, ducks and swans on the rivers, drawn whole both ways, every
// pixel compared; then timed.
//   node node/birds-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "birds-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  // (cdp.mjs opens a tab with /json/new?<url>, and Chrome takes an "&" there as its own request's: the page got ?test=1 alone, and
  // the default library; so the whole address is navigated to once the tab is open)
  const p = await C.open(BASE + "world/?test=1", "birds");
  await p.send("Page.navigate", { url: BASE + "world/?test=1&libat=trial/908-call" });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    const a = await T.birdsBuild(), b = await T.birdsCallBuild(), h = await T.birdsCallBuild("BirdsCallH"); return { ok: a.ok && b.ok && h.ok, buffer: a, call: b, callh: h, lib: S.lib, build: window.Hazel && window.Hazel.build, search: location.search,
      fieldWriteReads: (() => { const J = window.Hazel.jitProgram({ preamble: "type C = (fillStyle = String) in\\n", modules: [{ name: "M", text: 'let f : (Obj(C), String) -> Act(()) = fun (c, s) -> field(c, "fillStyle") := s' }], tail: "M.f" });
        let n = 0; const o = Object.create({ get fillStyle() { n++; return ""; }, set fillStyle(v) {} }); J.value(o, "red"); return n; })() }; })()`);   // (the library's own build stamp can be stale: a field write that reads its getter is the library before c0a08efa93)
  if (p.console && p.console.length) say("console:", p.console.slice(0, 12).join(" | "));
  say("Birds.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Birds.hz did not build");
  // views at birds, one of each kind
  const R = await p.eval(`(() => { const S = WorldTest.S, out = [], kinds = new Set();
    for (const b of S.birds || []) { if (kinds.has(b.kind) || out.length >= 6) continue; const y = b.R ? b.R.level : b.y; if (!(y > 0)) continue; kinds.add(b.kind);
      out.push({ x: Math.max(0, Math.round(b.x - 12)), y: Math.max(0, Math.round(y - 7)), n: "a " + b.kind + " (" + b.mode + ")" }); }
    return out; })()`);
  if (!R.length) throw new Error("no birds in this world to look at");
  say("views:", JSON.stringify(R));
  for (const v of R) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const shot = mode => { let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.BDH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");
        const a = shot("js"), b = shot("call"), c2 = shot("js"), h = shot("callh"); let d = 0, dd = 0, mx = 0, dh = 0; for (let i = 0; i < a.length; i++) if (a[i] !== h[i]) dh++;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        const near = S.birds.filter(b => Math.abs(b.x - ${v.x} - 12) < 16).map(b => b.kind + ":" + b.mode).join(" ");
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, near, hostColoursDiffer: dh }; }
      finally { Math.random = realRandom; performance.now = realNow; S.camFix = null; T.BDH.mode = "js"; } })()`);
    result.views.push({ ...v, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the birds')
    say(`view ${v.x},${v.y} (${v.n}), clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; birds near: ${r.near}`);
  }
  // (0.0.208) a flock up in the sky, geese in a V or gulls gliding, held still in the view (the page moves it by the time passed,
  // none here: the clock is tied), drawn whole both ways
  for (const fl of [{ kind: "goose", n: 7, face: 1, x: 120 }, { kind: "gull", n: 4, face: -1, x: 200 }]) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, C = T.SKYC, cv = T.canvas, g = cv.getContext("2d"), fl = ${JSON.stringify(fl)};
      const x = Math.min(T.WW - 30, fl.x), y = Math.max(0, T.surf0[x + 12] - 34); S.camFix = { x, y };
      const realNow = performance.now; performance.now = () => ${now}; const keep = { flock: C.flock, flockAt: C.flockAt, at: C.at };
      const birds = Array.from({ length: fl.n }, (_, i) => fl.kind === "goose" ? { dx: -Math.ceil(i / 2) * 1.5, dy: Math.ceil(i / 2) * 0.85 * (i % 2 ? -1 : 1), ph: i * 0.9 } : { dx: -i * 2.3, dy: (i % 3 - 1) * 0.9, ph: i * 1.7 });
      const shot = (mode, none) => { C.flock = none ? null : { kind: fl.kind, birds, x: x + 16, y: y + 6, vx: 0, face: fl.face, born: ${now} }; C.at = ${now}; C.flockAt = 1e15;
        let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.BDH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");
        const a = shot("js"), b = shot("call"), c2 = shot("js"), off = shot("js", true); let d = 0, dd = 0, mx = 0, seen = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; if (a[i] !== off[i]) seen++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, flockPixels: seen }; }
      finally { Math.random = realRandom; performance.now = realNow; S.camFix = null; T.BDH.mode = "js"; Object.assign(C, keep); } })()`);
    result.views.push({ n: "a flock of " + fl.kind + "s up in the sky", now, ...r }); if (r.differ > r.jsAgain || !r.flockPixels) code = 1;
    say(`a flock of ${fl.n} ${fl.kind}s up in the sky, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; the flock changes ${r.flockPixels} channel values`);
  }
  // the birds alone, timed, over the whole world (every one in view)
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), c0 = 0, c1 = T.WW, r0 = 0, r1 = T.WH, now = 5000, out = {};
    const flush = () => g.getImageData(0, 0, 1, 1); g.save();
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    // (^ticket(922)) eleven rounds, the four ways in a turning order, so that none always runs first or after another
    const ways = { js: i => T.birdsLayerJS(s, now + i, c0, c1, r0, r1), act: i => T.birdsLayer(s, now + i, c0, c1, r0, r1, "act"), compute: i => T.birdsCall(s, now + i, c0, c1, r0, r1),
      call: i => T.birdsLayer(s, now + i, c0, c1, r0, r1, "call"), callh: i => T.birdsLayer(s, now + i, c0, c1, r0, r1, "callh") };
    const names = Object.keys(ways);
    for (let round = 0; round < 11; round++) for (let k = 0; k < names.length; k++) { const w = names[(k + round) % names.length]; (out[w] = out[w] || []).push(run(ways[w], 100)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, birds: S.birds.length, js: +med(out.js).toFixed(4), hazel: +med(out.act).toFixed(4), hazelComputing: +med(out.compute).toFixed(4), ratio: +(med(out.act) / med(out.js)).toFixed(3),
      call: +med(out.call).toFixed(4), callRatio: +(med(out.call) / med(out.js)).toFixed(3), callh: +med(out.callh).toFixed(4), rounds: out }; })()`);
  say("the birds alone, ms a frame over the whole world (median of 11 rounds of 100): js, hazel = buffer and replay, call = direct calls:", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
