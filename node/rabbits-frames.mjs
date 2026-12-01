// node/rabbits-frames.mjs (^ticket(908), 0.0.203): Gnome world's rabbits, all JavaScript (drawRabbit) and in Hazel (Rabbits.paint's
// buffer, replayed), in the page itself: views at the wild rabbits (one set hopping, one nibbling) and at Clover waiting, and (0.0.208) Clover ridden by each hero, drawn whole
// both ways, every pixel compared; then timed.
//   node node/rabbits-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "rabbits-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "rabbits");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    return await T.rabbitsBuild(); })()`);
  say("Rabbits.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Rabbits.hz did not build");
  // views at the wild rabbits and at Clover
  const R = await p.eval(`(() => { const T = WorldTest, S = T.S, out = [], far = (x, y) => out.every(o => Math.abs(o.x - x) > 20 || Math.abs(o.y - y) > 10);
    if (S.mount && !(S.ride && S.ride.on)) out.push({ x: Math.max(0, Math.round(S.mount.x / 1000 - 12)), y: Math.max(0, Math.round(S.mount.y / 1000 - 7)), n: "Clover" });
    for (const b of S.bunnies || []) { const x = Math.max(0, Math.round(b.x - 12)), y = Math.max(0, T.surf0[Math.floor(b.x)] - 7); if (out.length < 5 && far(x, y)) out.push({ x, y, n: "a rabbit" }); }
    return out; })()`);
  if (!R.length) throw new Error("no rabbits in this world to look at");
  say("views:", JSON.stringify(R));
  for (const v of R) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"); S.camFix = { x: ${v.x}, y: ${v.y} };
      const realNow = performance.now; performance.now = () => ${now};
      const keep = (S.bunnies || []).map(b => ({ hop: b.hop, nib: b.nib }));
      (S.bunnies || []).forEach((b, k) => { const y = T.surf0[Math.floor(b.x)]; if (k % 3 === 0) b.hop = { y0: y, y1: y, t: 0.3 + 0.2 * (k % 4), h: 0.6 }; if (k % 3 === 1) b.nib = 5; });
      const shot = mode => { let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.RBH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, bunnies: (S.bunnies || []).length, clover: !!S.mount }; }
      finally { Math.random = realRandom; performance.now = realNow; S.camFix = null; T.RBH.mode = "js"; (S.bunnies || []).forEach((b, k) => Object.assign(b, keep[k])); } })()`);
    result.views.push({ ...v, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the rabbits')
    say(`view ${v.x},${v.y} (${v.n}), clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; rabbits ${r.bunnies}, Clover ${r.clover}`);
  }
  // (0.0.208) Clover ridden: each hero on her, sitting and hopping, with the diving kit, the climbing pack, both or neither; the
  // gnome drawn by the page, the reins over it
  const RIDES = [{ hero: "dad", g: { face: 1 } }, { hero: "girl", g: { face: -1, gear: true } }, { hero: "boy", g: { face: 1, climbPack: true, vx: 300 } },
    { hero: "mom", g: { face: -1, gear: true, climbPack: true, ground: false, vy: -150 } }];
  for (const st of RIDES) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), st = ${JSON.stringify(st)}, G = S.g;
      if (!S.mount) return { none: true };
      const realNow = performance.now; performance.now = () => ${now};
      const keepG = { ...G }, keep = { hero: S.hero, ride: S.ride, hurtAt: S.hurtAt };
      S.camFix = { x: Math.max(0, Math.round(S.mount.x / 1000 - 12)), y: Math.max(0, Math.round(S.mount.y / 1000 - 7)) };
      const fresh = () => { Object.assign(G, keepG, { x: S.mount.x, y: S.mount.y - (st.g.ground === false ? 600 : 0), vx: 0, vy: 0, ground: true, climb: false, swim: false, under: false, gear: false, climbPack: false }, st.g);
        S.hero = st.hero; S.hurtAt = -1e9; S.ride = { ...(keep.ride || {}), on: true }; };
      const shot = mode => { fresh(); let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.RBH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { for (let k = 0; k < 40; k++) shot("js");   // (mounting starts things that settle over some frames)
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, calls: T.RBH.calls }; }
      finally { Math.random = realRandom; performance.now = realNow; T.RBH.mode = "js"; S.camFix = null; Object.assign(G, keepG); Object.assign(S, keep); } })()`);
    if (r.none) { say("no Clover in this world"); code = 1; break; }
    result.views.push({ n: st.hero + " riding Clover", ...st, now, ...r }); if (r.differ > r.jsAgain) code = 1;
    say(`${st.hero} riding Clover ${JSON.stringify(st.g)}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; Hazel's rabbits drawn ${r.calls} times so far`);
  }
  // the rider alone, timed: Clover, a stand-in rider, the reins
  result.riderTimes = await p.eval(`(() => { const T = WorldTest, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), res = {};
    const R = { x: 300, y: 200, hx: 310, hy: 160, o: { face: 1, k: 1.15, pose: "hop", t: 0.4, saddle: true, rider: true, kit: true, pack: true, gy: 200, now: 5000 } }, none = () => {};
    const flush = () => g.getImageData(0, 0, 1, 1); g.save();
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (res.js = res.js || []).push(run(i => T.riderLayer(R, none, "js"), 400)); (res.act = res.act || []).push(run(i => T.riderLayer(R, none, "act"), 400)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, js: +med(res.js).toFixed(4), hazel: +med(res.act).toFixed(4), ratio: +(med(res.act) / med(res.js)).toFixed(3) }; })()`);
  say("Clover ridden alone, ms (median of 5 rounds of 400):", JSON.stringify(result.riderTimes));
  // the rabbits alone, timed: every wild rabbit, hopping, nibbling and sitting by turns, and Clover
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), out = [];
    const list = (S.bunnies || []).map((b, k) => ({ x: b.x * s, y: T.surf0[Math.floor(b.x)] * s, o: { face: b.face, k: 0.78, pose: ["sit", "hop", "nibble"][k % 3], t: (k % 5) / 4, fur: b.fur, ear: b.ear, gy: T.surf0[Math.floor(b.x)] * s, now: 5000 } }));
    if (S.mount) list.push({ x: 100, y: 100, o: { face: 1, k: 1.15, pose: "sit", t: 0, gy: 100, saddle: true, now: 5000 } });
    const res = {}, flush = () => g.getImageData(0, 0, 1, 1); g.save();
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    for (let round = 0; round < 5; round++) { (res.js = res.js || []).push(run(i => T.rabbitsLayerJS(list), 100));
      (res.act = res.act || []).push(run(i => T.rabbitsLayer(list, "act"), 100));
      (res.compute = res.compute || []).push(run(i => T.rabbitsCall(list), 100)); }
    g.restore(); const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, rabbits: list.length, js: +med(res.js).toFixed(4), hazel: +med(res.act).toFixed(4), hazelComputing: +med(res.compute).toFixed(4), ratio: +(med(res.act) / med(res.js)).toFixed(3) }; })()`);
  say("the rabbits alone, ms a frame (median of 5 rounds of 100):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
