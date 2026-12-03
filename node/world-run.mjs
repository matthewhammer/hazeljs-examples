// node/world-run.mjs (2026-12-01; Matthew: "can we introduce some speed runs or something to avoid this going forward with more
// revisions and updates?", after the magic carpet had stopped flying unseen since 0.0.205, and "we want to speedrun with all JS and
// speedrun with maximum Hazel, as part of gnome world CI"). For a GitHub runner, NOT the laptop: headless Chrome (cdp.mjs).
// Gnome world twice, in one Chrome: ?all=js (every part the page's JavaScript, the rules plain.js and the twins) and ?all=hazel
// (every part Hazel's: the rules, the water as an action, the folk, every part of the drawing and of the update). Each way:
//   1. a fresh world (seed 7), the page's clock tied to the steps; every Hazel part built (the hazel way: any that fails, FAILS);
//   2. the 🏃 speed run for STEPS steps, the frame drawn every CHUNK, a fingerprint of the world at each (the gnome, what is found,
//      the beavers and dams, the trees felled, the boulders and pebbles); no error on the page (any, FAILS);
//   3. the rides, each by its keys, from open air over the land (or on it): the carpet up and across, the jellyfish up, Clover
//      across (and with ⇧ dash, faster), the cat tail up by jumps; each must move the gnome so far (any that does not, FAILS).
// Then the two ways' fingerprints, chunk by chunk: they must be the same (each part of Hazel is held to its JavaScript to the bit).
//   node node/world-run.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";

const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "world-run";
const STEPS = +(process.env.STEPS || 12000), CHUNK = +(process.env.CHUNK || 200);
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lines = [], log = (...a) => { const s = a.join(" "); console.log(s); lines.push(s); };
const fails = [];
const FAIL = (way, what) => { fails.push(`${way}: ${what}`); log(`  FAIL ${way}: ${what}`); };

const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && WorldTest.steps)";
// the Hazel parts' holders, by their names in WorldTest: each one in act mode must have its function built
const HOLDERS = "SKYH GRH WLH TNH SFH RMH FXH HSH TRH ITH LDH WKH PLH DKH WTH BTH MGH FLH PRH CVH WDH BDH CRH RBH VLH RDH GNH GSH WAH PBH BOH CSH DFH TKH FGH EFH RNH MMH TLH MKH".split(" ");
const SETUP = `(() => {
  const T = WorldTest, S = T.S; S.asking = true;
  // (the page's own loop stopped: in a Chrome that shows the page it ticks the world between this run's chunks whenever nothing
  // holds it (a banner closing lets S.asking go), so the slower way got a step more, now and then; it parted the two ways by one
  // step at step 11,000 on 0.0.215. A hidden page runs no loop, which is why the browser pane's run matched)
  S.simFrames = true;
  const cv = document.getElementById("world"); cv.style.width = "800px"; cv.style.height = "450px"; S.tileFix = 32; dispatchEvent(new Event("resize")); T.draw();
  // (the frame set to 0 BEFORE the world is made: making it wakes the water's blocks till S.frame + 300, and set after, the
  // blocks stayed awake till however many steps the page had run before, plus 300; the slower page's water woke differently,
  // and the two ways parted at step 301. A save loaded sets its frame first, as the game should)
  S.frame = 0;
  T.restartNow(); S.asking = true;
  Object.assign(S, { frame: 0, damAt: 0, rain: 0, rainAt: 0, windNow: 0.2, leaves: [] }); S.wind = undefined; Object.assign(S.cam, { x: 0, y: 0, set: false });
  window.__realNow = performance.now.bind(performance); performance.now = () => S.frame * (1000 / 60);
  return { seed: S.seed, rules: S.rules, all: T.ALL, compiled: !!S.built.compiled };
})()`;
const PRINT = `(() => { const S = WorldTest.S, g = S.g;
  const fnv = A => { const a = new Uint32Array(A.buffer, A.byteOffset, A.byteLength >> 2); let x = 2166136261; for (let i = 0; i < a.length; i++) { x ^= a[i]; x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); };
  return JSON.stringify({ water: fnv(WorldTest.wat), tiles: fnv(WorldTest.mat.length % 4 ? WorldTest.mat.slice(0, WorldTest.mat.length - WorldTest.mat.length % 4) : WorldTest.mat), roots: (WorldTest.S.rootPlan || []).filter(t => t.done).length, wind: JSON.stringify(S.wind || null), rain: S.rain, frame: S.frame, g: [g.x, g.y, g.vx, g.vy, g.face, !!g.ground, !!g.climb, !!g.swim], found: (S.items || []).filter(i => i.taken).length, gems: S.gems || 0, hearts: S.hearts,
    beavers: S.beavers.map(B => [B.b.x, B.b.job, B.b.tree]), dams: S.dams.map(d => d.logs), felled: S.trees.filter(t => !t.alive).map(t => t.x),
    logs: S.trees.reduce((a, t) => a + (t.logs || 0), 0), boulders: S.boulders.map(b => [b.c, b.r, b.falling ? 1 : 0]).join(";"), pebbles: S.pebbles.length }); })()`;
// a ride from open air: the gnome put over the land at column c, the ride given and taken, keys held for n steps; how far he went
const RIDE = (ride, keys, n, opts = {}) => `(() => { const T = WorldTest, S = T.S, c = ${opts.col || 70}, onLand = ${!!opts.onLand};
  T.bot(false); for (const r of ["carpet", "jelly", "tail"]) if (S[r] && S[r].on) S[r].on = false; if (S.ride && S.ride.on) S.ride.on = false;
  S.g = { ...S.g, x: (c + 0.5) * 1000, y: (T.surf0[c] - (onLand ? 0 : 4)) * 1000, vx: 0, vy: 0, ground: onLand, climb: false, swim: false, under: false, dc: -1, dr: -1, dt: 0 };
  S.faintAt = 0; S.keys = { left: false, right: false, up: false, down: false, dig: false, dash: false };
  ${opts.before || ""}
  const x0 = S.g.x, y0 = S.g.y, on = ${opts.on};
  Object.assign(S.keys, ${JSON.stringify(keys)});
  for (let i = 0; i < ${n}; i++) { ${opts.each || ""} T.steps(1, true); }
  S.keys = { left: false, right: false, up: false, down: false, dig: false, dash: false };
  return { ride: ${JSON.stringify(ride)}, on, dx: (S.g.x - x0) / 1000, up: (y0 - S.g.y) / 1000 }; })()`;
// (2026-12-03, ^ticket(934); Matthew: "yes, she digs when pushed into diggable ground") digging measured, on foot and on Clover: a pocket
// carved four tiles down (the gnome's tile and the one over it open, ground under it and around), the keys held 300 steps, the tiles dug counted
// (the ground within six columns and nine rows that is open after and was not before). Each case at its own column, so none digs into another's
const DIG = (col, onClover, keys, n) => `(() => { const T = WorldTest, S = T.S, c = ${col}, OFF = { left: false, right: false, up: false, down: false, dig: false, dash: false };
  T.bot(false); for (const r of ["carpet", "jelly", "tail"]) if (S[r] && S[r].on) S[r].on = false; if (S.ride && S.ride.on) S.ride.on = false;
  const rr = T.surf0[c] + 4; for (const r of [rr - 1, rr]) { const i = T.at(c, r); T.mat[i] = 0; T.bg[i] = 1; }
  for (let cc = c - 6; cc <= c + 8; cc++) for (let r = rr - 3; r <= rr + 6; r++) T.wat[T.at(cc, r)] = 0;   // (dry: wading has a speed of its own, which hid what the keys do on 12-03)
  S.g = { ...S.g, x: (c + 0.5) * 1000, y: (rr + 1) * 1000, vx: 0, vy: 0, face: 1, ground: true, climb: false, swim: false, under: false, dc: -1, dr: -1, dt: 0 };
  S.faintAt = 0; S.keys = { ...OFF };
  ${onClover ? "const M = S.mount; M.tame = true; M.hop = false; M.x = S.g.x; M.y = S.g.y; T.rideToggle();" : ""}
  const open = () => { let n = 0; for (let cc = c - 6; cc <= c + 6; cc++) for (let r = rr - 3; r <= rr + 6; r++) if (T.mat[T.at(cc, r)] === 0) n++; return n; };
  const n0 = open(), x0 = S.g.x, y0 = S.g.y, on0 = !!(S.ride && S.ride.on); Object.assign(S.keys, ${JSON.stringify(keys)});
  let air = 0; for (let i = 0; i < ${n}; i++) { T.steps(1, true); if (!S.g.ground && !S.g.climb) air++; }
  S.keys = { ...OFF }; const on = !!(S.ride && S.ride.on); if (S.ride && S.ride.on) S.ride.on = false;
  return { on0, on, dug: open() - n0, air, dx: (S.g.x - x0) / 1000, down: (S.g.y - y0) / 1000 }; })()`;
const DIGTRACE = (col, onClover, keys = { dig: true, right: true }) => DIG(col, onClover, keys, 60).replace("let air = 0; for (let i = 0; i < 60; i++) { T.steps(1, true); if (!S.g.ground && !S.g.climb) air++; }",
  "let air = 0; const tr = []; for (let i = 0; i < 60; i++) { T.steps(1, true); if (!S.g.ground && !S.g.climb) air++; const g = S.g; tr.push([i, g.x, g.y, g.vx, g.dc, g.dr, g.dt, g.ev, g.ground ? 1 : 0, g.face]); if (i < 3) { const a = T.near(g), b = T.rideNear(g), rows = o => [o.cx, o.cy, o.r0, o.r1, o.r2, o.r3, o.r4]; tr.push(['near', ...rows(a)], ['rideNear', ...rows(b)], ['ride', JSON.stringify(S.ride), !!g.gear]); } }").replace("return { on0, on,", "return { tr, on0, on,");
const TRACES = [{ name: "trace on foot", expr: DIGTRACE(170, false, { right: true }) }, { name: "trace on Clover", expr: DIGTRACE(190, true, { right: true }) }, { name: "trace on Clover dashing", expr: DIGTRACE(210, true, { right: true, dash: true }) }];
const DIGS = [
  { name: "pushing on foot, → only", expr: DIG(60, false, { right: true }, 300) },
  { name: "pushing on Clover, → only", expr: DIG(80, true, { right: true }, 300) },
  { name: "pushing on Clover, → and ⇧ dash", expr: DIG(100, true, { right: true, dash: true }, 300) },
  { name: "digging down on foot, X and ↓", expr: DIG(120, false, { dig: true, down: true }, 300) },
  { name: "digging down on Clover, X and ↓", expr: DIG(140, true, { dig: true, down: true }, 300) },
];
const MEMO = {};
const RIDES = [
  { name: "the carpet, up", expr: RIDE("carpet", { up: true }, 60, { before: "S.carpet.have = true; T.carpetToggle();", on: "S.carpet.on" }), ok: r => r.on && r.up >= 3 },
  { name: "the carpet, across", expr: RIDE("carpet", { right: true }, 60, { before: "S.carpet.have = true; T.carpetToggle();", on: "S.carpet.on" }), ok: r => r.on && r.dx >= 4 },
  { name: "the jellyfish, up", expr: RIDE("jelly", { up: true }, 120, { before: "if (S.jelly) S.jelly.have = true; T.jellyToggle();", on: "!!(S.jelly && S.jelly.on)" }), ok: r => r.on && r.up >= 1 },
  { name: "Clover, across", expr: RIDE("clover", { right: true }, 120, { onLand: true, before: "const M = S.mount; M.tame = true; M.hop = false; M.x = (c + 0.5) * 1000; M.y = T.surf0[c] * 1000; S.g.x = M.x; S.g.y = M.y; T.rideToggle();", on: "!!(S.ride && S.ride.on)" }), ok: r => r.on && r.dx >= 4 && (MEMO.clover = r.dx) },
  { name: "Clover, across with ⇧ dash", expr: RIDE("clover", { right: true, dash: true }, 120, { onLand: true, before: "const M = S.mount; M.tame = true; M.hop = false; M.x = (c + 0.5) * 1000; M.y = T.surf0[c] * 1000; S.g.x = M.x; S.g.y = M.y; T.rideToggle();", on: "!!(S.ride && S.ride.on)" }), ok: r => r.on && r.dx >= 2 * (MEMO.clover || 4) },
  { name: "the cat tail, up by jumps", expr: RIDE("tail", {}, 150, { onLand: true, before: "S.tail.have = true; T.tailToggle();", each: "if (i % 8 === 0) S.jumpQueued = true;", on: "!!(S.tail && S.tail.on)" }), ok: r => r.on && r.up >= 1 },
];

const C = await chrome();
const result = { steps: STEPS, chunk: CHUNK, ways: {} };
try {
  for (const way of ["js", "hazel"]) {
    log(`== ?all=${way}`);
    const p = await C.open(BASE + "world/?test=1", way);
    await p.send("Page.navigate", { url: BASE + "world/?test=1&all=" + way + "&seed=7" });   // (cdp.mjs's /json/new loses what follows an &)
    await sleep(1500);
    await p.until(READY, "the rules ready");
    const where = await p.eval("location.search + ' · ' + (window.Hazel && Hazel.build || '')"); log("  page:", where);
    const setup = await p.eval(SETUP); log("  set up:", JSON.stringify(setup));
    if (way === "js" && setup.rules !== "plain") FAIL(way, "the rules are not the plain JavaScript");
    // (one drawing after the set-up in both ways, alike: a drawing eases the camera, and the villagers and the creatures, who draw
    // from the page's dice, step only near it, so one drawing more in one way parted the wind's gusts by step 400, and the water)
    await p.eval("(() => { WorldTest.draw(); return 1; })()");
    if (way === "hazel") {
      const want = JSON.stringify(HOLDERS);
      try { await p.until(`(() => { const T = WorldTest; return ${want}.every(k => !T[k] || T[k].mode === "js" || T[k].fn || T[k].err); })()`, "every Hazel part built", 240000); } catch (e) { FAIL(way, e.message); }
      const st = await p.eval(`(() => { const T = WorldTest; return ${want}.map(k => T[k] ? [k, T[k].mode, !!T[k].fn, (T[k].err || "").slice(0, 120)] : [k, "missing"]); })()`);
      for (const [k, mode, built, err] of st) { if (mode === "missing") FAIL(way, `${k}: not in WorldTest`); else if (mode === "js") FAIL(way, `${k}: chosen JavaScript under ?all=hazel`); else if (!built) FAIL(way, `${k}: did not build: ${err}`); }
      log(`  Hazel parts: ${st.filter(x => x[2]).length} of ${st.length} built`);
    }
    await p.eval("WorldTest.bot(true)");
    const prints = []; const t0 = Date.now();
    for (let n = 0; n < STEPS; n += CHUNK) {
      await p.eval(`(() => { const T = WorldTest; if (!T.S.asking) T.S.asking = true; T.steps(${CHUNK}, true); T.draw(); return 1; })()`);
      prints.push(await p.eval(PRINT));
    }
    const last = JSON.parse(prints[prints.length - 1]);
    if (!(last.found > 0)) FAIL(way, "the speed run took nothing in " + STEPS + " steps: its bot did not run");
    log(`  the speed run: ${STEPS} steps in ${((Date.now() - t0) / 1000).toFixed(1)} s; things taken ${last.found}, gems ${last.gems}, trees felled ${last.felled.length}, dams ${last.dams.join("/")}`);
    const rides = [];
    for (const R of RIDES) { let r; try { r = await p.eval(R.expr); } catch (e) { r = { err: e.message }; }
      rides.push({ name: R.name, ...r }); const ok = !r.err && R.ok(r);
      log(`  ${ok ? "ok  " : "FAIL"} ${R.name}: ${r.err || `on ${r.on}, across ${r.dx.toFixed(2)} tiles, up ${r.up.toFixed(2)} tiles`}`);
      if (!ok) FAIL(way, `${R.name}: ${r.err || JSON.stringify(r)}`); }
    for (const R of DIGS) { let r; try { r = await p.eval(R.expr); } catch (e) { r = { err: e.message }; }
      rides.push({ name: R.name, ...r }); log(`  dig  ${R.name}: ${r.err || `rode ${r.on0}, dug ${r.dug} tiles, in the air ${r.air} of 300 steps, across ${r.dx.toFixed(2)}, down ${r.down.toFixed(2)}`}`); }   // (a measurement: it fails nothing)
    if (process.env.DIG_TRACE) for (const R of TRACES) { let r; try { r = await p.eval(R.expr); } catch (e) { r = { err: e.message }; }
      log(`  trace ${R.name}: ${r.err || JSON.stringify(r.tr)}`); }
    const errs = (await p.eval("WorldTest.errors()")).map(e => (e.msg || "") + " " + (e.where || ""));
    for (const e of [...errs, ...p.console.filter(c => /exception|error/.test(c))].slice(0, 10)) FAIL(way, "page error: " + e);
    result.ways[way] = { setup, prints, rides, errors: errs, console: p.console.slice(0, 40) };
    await p.shot(path.join(OUT, `world-${way}.png`));
  }
  const A = result.ways.js.prints, B = result.ways.hazel.prints;
  const k = A.findIndex((a, i) => a !== B[i]);
  if (k >= 0) { const a = JSON.parse(A[k]), b = JSON.parse(B[k]), parts = Object.keys(a).filter(f => JSON.stringify(a[f]) !== JSON.stringify(b[f]));
    FAIL("both", `the two ways part at chunk ${k} (steps ${k * CHUNK} to ${(k + 1) * CHUNK}), in: ${parts.join(", ")}\n` + parts.map(f => `    ${f}: js ${JSON.stringify(a[f]).slice(0, 300)} | hazel ${JSON.stringify(b[f]).slice(0, 300)}`).join("\n")); }
  else log(`== the two ways the same at every one of ${A.length} checkpoints`);
} finally { C.close(); }
result.fails = fails;
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1)); fs.writeFileSync(path.join(OUT, "log.txt"), lines.join("\n") + "\n");
log(fails.length ? `WORLD-RUN: ${fails.length} FAILED` : "WORLD-RUN: both ways ran, every ride moved, the two the same");
process.exitCode = fails.length ? 1 : 0;
