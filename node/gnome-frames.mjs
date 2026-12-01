// node/gnome-frames.mjs (^ticket(908), 0.0.206): Gnome world's gnome facing us, all JavaScript (gnomeJS) and in Hazel (Gnome.gnome's
// buffer, replayed), in the page itself: each hero standing each way, climbing (his back to us), cheering, in his diving gear with
// running shoes and the cat tail, treading water; each frame drawn both ways from the same state, every pixel compared; then timed.
//   node node/gnome-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "gnome-frames";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), views: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "gnome");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  result.build = await p.eval(`(async () => { const T = WorldTest, S = T.S; S.asking = true; S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; dispatchEvent(new Event("resize"));
    const a = await T.gnomeBuild(), b = await T.gnomeSideBuild(); return { ok: a.ok && b.ok, front: a, side: b }; })()`);
  say("Gnome.hz:", JSON.stringify(result.build));
  if (!result.build.ok) throw new Error("Gnome.hz did not build");
  // the gnome where he is, in a run of states
  const STATES = [
    { n: "dad standing, facing right", hero: "dad", g: { face: 1 } }, { n: "mom standing, facing left", hero: "mom", g: { face: -1 } },
    { n: "the girl climbing, her back to us", hero: "girl", g: { face: 1, climb: true, ground: false } }, { n: "the boy cheering", hero: "boy", g: { face: 1 }, party: true },
    { n: "dad diving, running shoes, the cat tail", hero: "dad", g: { face: -1, gear: true, kit: 1 }, tail: true }, { n: "the girl treading water", hero: "girl", g: { face: 1, swim: true } },
    { n: "dad running right (side)", hero: "dad", g: { face: 1, vx: 220 } }, { n: "the girl jumping left (side)", hero: "girl", g: { face: -1, vx: -150, ground: false, vy: -300 } },
    { n: "the boy falling, running shoes (side)", hero: "boy", g: { face: 1, vx: 120, ground: false, vy: 300, kit: 1 } }, { n: "mom swimming the crawl (side)", hero: "mom", g: { face: -1, vx: -150, swim: true } } ];
  for (const st of STATES) for (const now of [1000, 77777.7, 31415.9]) {
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), st = ${JSON.stringify(st)}, G = S.g;
      const realNow = performance.now; performance.now = () => ${now};
      const keepG = { ...G }, keep = { hero: S.hero, party: S.party, tail: S.tail, hurtAt: S.hurtAt, carpet: S.carpet, jelly: S.jelly, ride: S.ride };
      S.camFix = { x: Math.max(0, Math.round(G.x / 1000 - 12)), y: Math.max(0, Math.round(G.y / 1000 - 7)) };
      const fresh = () => { Object.assign(G, keepG, { vx: 0, vy: 0, ground: true, climb: false, swim: false, under: false, gear: false, kit: 0 }, st.g); S.hero = st.hero; S.hurtAt = -1e9;
        S.party = st.party ? { t: ${now} - 1000 } : null; S.tail = st.tail ? { on: true, fly: 0, meter: 60, wagAt: -1e9 } : keep.tail && { ...keep.tail, on: false };
        S.carpet = keep.carpet && { ...keep.carpet, on: false }; S.jelly = keep.jelly && { ...keep.jelly, on: false }; S.ride = keep.ride && { ...keep.ride, on: false }; };
      const shot = mode => { fresh(); let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; T.GNH.mode = mode; T.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const realRandom = Math.random; try { shot("js"); shot("js");
        const a = shot("js"), b = shot("act"), c2 = shot("js"); let d = 0, dd = 0, mx = 0;
        for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]); if (e) { d++; if (e > mx) mx = e; } if (a[i] !== c2[i]) dd++; }
        return { pixels: a.length / 4, differ: d, maxDiff: mx, jsAgain: dd, calls: T.GNH.calls + T.GSH.calls }; }
      finally { Math.random = realRandom; performance.now = realNow; T.GNH.mode = "js"; S.camFix = null; Object.assign(G, keepG); Object.assign(S, keep); } })()`);
    result.views.push({ n: st.n, now, ...r }); if (r.differ > r.jsAgain) code = 1;   // (a difference the all-JS frame also has from itself is not the gnome's)
    say(`${st.n}, clock ${now}: ${r.differ} of ${r.pixels * 4} channel values differ (largest ${r.maxDiff}); all-JS drawn again differs in ${r.jsAgain}; Hazel's gnome drawn ${r.calls} times so far`);
  }
  // the gnome alone, timed: dad facing us with his lantern, and the girl climbing
  result.times = await p.eval(`(() => { const T = WorldTest, S = T.S, cv = T.canvas, g = cv.getContext("2d"), NOW = T.TNOW, s = T.tile(), res = {}, keepHero = S.hero;
    const flush = () => g.getImageData(0, 0, 1, 1); g.save();
    const run = (f, n) => { for (let i = 0; i < 20; i++) f(i); flush(); const t = NOW(); for (let i = 0; i < n; i++) { f(i); } flush(); return (NOW() - t) / n; };
    const one = mode => i => { S.hero = "dad"; T.gnome(g, 300, 200, s * 0.98, 2, true, true, 5000 + i, false, false, true, false, null, null, mode); S.hero = "girl"; T.gnome(g, 400, 200, s * 0.98, 0, true, true, 5000 + i, true, false, true, false, null, null, mode); };
    for (let round = 0; round < 5; round++) { (res.js = res.js || []).push(run(one("js"), 200)); (res.act = res.act || []).push(run(one("act"), 200)); }
    g.restore(); S.hero = keepHero; const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
    return { tile: s, js: +med(res.js).toFixed(4), hazel: +med(res.act).toFixed(4), ratio: +(med(res.act) / med(res.js)).toFixed(3) }; })()`);
  say("two gnomes drawn, ms (median of 5 rounds of 200):", JSON.stringify(result.times));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
