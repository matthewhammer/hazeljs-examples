// node/world-baseline.mjs (^ticket(916), for ^report(74)'s revision; Matthew, 2026-11-30: "the numbers and speedup/slowdowns are
// measured against a 'native JS baseline' app -- a version of gnome world that uses JS everywhere, in a natural way. Then, we want
// to compare different JIT techniques, including the ones around direct mutable arrays and records, to that"; and "I'd want the
// 'end to end' numbers compared, and those more focused numbers compared. Neither one is enough on its own"). For a GitHub runner,
// NOT the laptop: headless Chrome over its DevTools protocol (cdp.mjs).
//   1. the save check's tour (node/world-save-check.mjs's: the girl, three hearts, the speed run, its tree climbing skipped, until
//      it has dug, found things and gems, a tree is felled and it rains), in a page of its own; the world saved (💾's own text);
//   2. each way of running Gnome world (MODES, below), a page of its own: the save loaded, everything a page carries from its own
//      past and a save does not set as a fresh page has it (WorldTest.settle), the view 25 by 14 tiles, its camera following the
//      gnome as drawing would (but nothing drawn: no roots grown), the page's clock tied to the steps (what the page times by the
//      clock comes at the same step however fast a way runs; the timing on the real clock), then the 🏃 speed run from there,
//      STEPS steps or to its end, three times from the same save:
//        A. bare: each step timed (the end-to-end numbers);
//        B. with ⏱'s parts (TP: the page's own marks between the parts of a step, on the real clock): each part's time;
//        C. under Chrome's sampling profiler (a sample each PROFILE_US µs): each sample put to the part of the step it is in, and
//           to the rules (a rule's body: compiled Hazel, its runtime and converters, Hazel's library, plain.js, or one of the
//           page's JavaScript twins of a rule) or the page (everything else: the loop, the bookkeeping, the hand-over to and
//           from the rules), or the collector;
//      after each, the world's digest (WorldTest.digest: each part of the state hashed), compared with the all-JS way's;
//   3. the interpreted way (S1) for INTERP_MS at most, one pass (B and C at once), and the all-JS way again to the same step.
//   node node/world-baseline.mjs [base url] [out dir]     (the site served at the base url: python3 -m http.server)
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";

const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "js-baseline";
const STEPS = +(process.env.STEPS || 20000), CHUNK = +(process.env.CHUNK || 1000), INTERP_MS = +(process.env.INTERP_MS || 180000), PROFILE_US = +(process.env.PROFILE_US || 500);
const TOUR_MAX = +(process.env.TOUR_MAX || 90000), LIBAT = process.env.LIBAT || "trial/915-cells", LIBAT_SPEED = process.env.LIBAT_SPEED || "trial/915-cells-speed";
const ONLY = (process.env.MODES || "S2,S3,S2t,S4,S5,S4s").split(",").filter(Boolean), INTERP_STEPS = +(process.env.INTERP_STEPS || 60);
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.join(OUT, "profiles"), { recursive: true });
const logLines = [], log = (...a) => { const s = a.join(" "); console.log(s); logLines.push(s); };
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && WorldTest.run)";

// ---- the ways. hz: every rule that has a Hazel version runs it (the gnome, the carpet, the tail, the jellyfish, Clover, the
// boulders, picking up, the wind, the beavers, the rabbits, the frogs, the birds, the water, the rivers, the villagers, the
// squirrels, the insects, the hawks, the speed run's planning and its way); not hz: ⚡, every one in the page's JavaScript
const MODES = [
  { id: "S0", name: "Gnome world, all JavaScript (⚡ and every 🧪 switch off)", q: "", hz: false },
  { id: "S2", name: "Hazel, compiled by hazel-jit as the page loads (the hazeljs branch's library)", q: "&noaot&nosaved", hz: true },
  { id: "S3", name: "Hazel, compiled ahead of time (world/rules-aot.json)", q: "", hz: true, aot: true },
  { id: "S2t", name: "S2 on the library of Hazel's trial/915-cells", q: `&libat=${LIBAT}&nosaved`, hz: true },
  { id: "S4", name: "S2t, the water as one action on the page's arrays (WaterAct.hz)", q: `&libat=${LIBAT}&nosaved`, hz: true, wact: true },
  { id: "S5", name: "S4, and the wind as an action on the page's record (WindAct.hz)", q: `&libat=${LIBAT}&nosaved`, hz: true, wact: true, windact: true },
  // (the action mode of Hazel's trial/915-cells-speed: Int arithmetic on two numbers inline, reads checked by their value, writes
  // by reading the place, a short each counting no step; the same WaterAct.hz)
  { id: "S4s", name: "S4 on the library of Hazel's trial/915-cells-speed (its action mode, faster)", q: `&libat=${LIBAT_SPEED}&nosaved`, hz: true, wact: true },
  // (interpreted: every piece Hazel's but the speed run's plan and way, which stay the page's (Plan.order alone took 110 minutes
  // interpreted, ^report(72)); INTERP_STEPS steps at most, INTERP_MS of stepping at most, checked between steps)
  { id: "S1", name: "Hazel, interpreted (the hazeljs branch's library, Hazel.runProgram); the speed run's plan and way the page's", q: "&interpreted", hz: true, interp: true, planJS: true },
].filter(m => !ONLY.length || ONLY.includes(m.id) || m.id === "S0");

// (the tour's progress, as the save check reads it)
const PROGRESS = `(() => { const T = WorldTest, S = T.S; let dug = 0; for (let i = 0; i < T.bg.length; i++) if (T.bg[i] === 1) dug++;
  return { frame: S.frame, dug: dug - (window.__dug0 || 0), things: S.items.filter(it => it.taken).length, gems: S.found || 0,
    felled: S.trees.filter(t => !t.alive).length, rain: S.rain, bot: T.BOT.on, phase: T.BOT.phase }; })()`;
// (a fingerprint of the world after a chunk: FNV-1a over what the steps change most)
const PRINT = `(() => { const S = WorldTest.S, g = S.g; const t = JSON.stringify([S.frame, g.x, g.y, g.vx, g.vy, g.tool, S.found || 0, S.items.map(i => i.taken ? 1 : 0).join(""),
  WorldTest.BOT.phase, S.rain, S.rainAt, S.windNow, S.beavers.map(B => [B.b.x, B.b.job])]);
  let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); })()`;

// (in a page: the view's size fixed and its own frames stopped; the clock tied to the steps, once)
const PREPARE = `(() => { const T = WorldTest, S = T.S; S.asking = true;
  const cv = document.getElementById("world"); cv.style.width = "800px"; cv.style.height = "450px"; S.tileFix = 32; T.draw(); S.still = true;
  if (!window.__realNow) { window.__realNow = T.TNOW; performance.now = () => S.frame * (1000 / 60); }
  return { lib: S.lib, build: window.Hazel && window.Hazel.build || null, compiled: !!S.built.compiled, aot: S.built.aot ? { at: S.built.aot.at, lib: S.built.aot.lib, build: S.built.aot.build } : null,
    builtMs: Math.round(S.built.ms || 0), ua: navigator.userAgent, view: (cv.width / T.tile()).toFixed(2) + " by " + (cv.height / T.tile()).toFixed(2) + " tiles" }; })()`;
// (the save loaded and the way set; the camera on the gnome; the speed run on)
const START = (m, tp) => `(async () => { const T = WorldTest, S = T.S; S.asking = true; S.still = true;
  await T.loadText(window.__save, "the baseline's save"); S.asking = true; T.settle();
  T.setRules(${JSON.stringify(m.hz ? "hazel" : "plain")}); const hz = ${!!m.hz};
  T.WATER.hazel = hz; T.RIVERS.hazel = hz; T.PLAN.hazel = hz && ${!m.planJS}; T.WAY.hazelOn = hz && ${!m.planJS}; T.FOLK.hazel = hz;
  T.WACT.on = ${!!m.wact}; T.WINDACT.on = ${!!m.windact}; T.settle();
  for (const k of ["calls"]) { T.WATER[k] = 0; T.RIVERS[k] = 0; T.FOLK[k] = 0; T.PLAN[k] = 0; T.WACT[k] = 0; T.WINDACT[k] = 0; } T.WAY.hazel = 0; T.WAY.js = 0;
  S.jumpQueued = false; for (const k in S.keys) S.keys[k] = false;
  T.TP.on = ${!!tp}; T.TP.ms = {};
  window.__follow = () => { const g = S.g, v = T.cam(S.cam.x, S.cam.y), gx = g.x / 1000, gy = g.y / 1000 - 0.45, tx = gx + g.face * 1.2 - v.VW / 2, ty = gy - v.VH / 2;
    if (!window.__camSet) { S.cam.x = tx; S.cam.y = ty; window.__camSet = true; } let x = S.cam.x + (tx - S.cam.x) * 0.12, y = S.cam.y + (ty - S.cam.y) * 0.12;
    x = Math.max(0, Math.min(T.WW - v.VW, x)); y = Math.max(0, Math.min(T.WH - v.VH, y)); T.cam(x, y); };
  window.__camSet = false; window.__follow();
  T.bot(true); window.__rec = new Float64Array(${STEPS}); window.__k = 0;
  const h = T.H(); return { rules: S.rules, plainWater: !(h && h.water_down), act: !!(T.WACT.on && T.WACT.fn), windAct: !!(T.WINDACT.on && T.WINDACT.fn), frame: S.frame, bot: T.BOT.on }; })()`;
// (a chunk of steps: each timed by the page (WorldTest.run), the camera following after each, outside its time)
const CHUNKRUN = n => `(() => { const T = WorldTest; let k = 0; for (; k < ${n}; k++) { const d = T.run(1, window.__rec, window.__k); if (!d) break; window.__k++; window.__follow(); } return { k, all: window.__k, phase: T.BOT.phase, on: T.BOT.on }; })()`;
const FINISH = `(() => { const T = WorldTest, S = T.S, n = window.__k, a = Array.from(window.__rec.subarray(0, n));
  const counts = { water: T.WATER.calls, rivers: T.RIVERS.calls, folk: T.FOLK.calls, plan: T.PLAN.calls, wayHazel: T.WAY.hazel, wayJS: T.WAY.js, waterAct: T.WACT.calls, windAct: T.WINDACT.calls };
  const r = { steps: n, ms: a, tp: T.TP.on ? T.TP.ms : null, counts, digest: T.digest(), bot: { phase: T.BOT.phase, on: T.BOT.on, items: S.items.filter(i => i.taken).length + "/" + S.items.length, gems: (S.found || 0) + "/" + S.gemTotal, frames: T.BOT.frames }, frame: S.frame };
  T.TP.on = false; T.stopBot(); return r; })()`;

const stats = ms => { const a = [...ms].sort((x, y) => x - y), n = a.length, sum = ms.reduce((x, y) => x + y, 0), q = p => n ? a[Math.min(n - 1, Math.floor(p * n))] : null;
  return { n, totalMs: +sum.toFixed(1), meanMs: n ? +(sum / n).toFixed(4) : null, medianMs: n ? +q(0.5).toFixed(4) : null, p10: n ? +q(0.1).toFixed(4) : null, p90: n ? +q(0.9).toFixed(4) : null, p99: n ? +q(0.99).toFixed(4) : null, maxMs: n ? +a[n - 1].toFixed(3) : null }; };
const differ = (a, b) => Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));

// ---- a profile put to the parts of a step, and to the rules or the page
const COMP = { botStep: "the speed run's plan and way", gnomeStep: "the gnome", pickupsNow: "picking up", bouldersStep: "boulders", waterStep: "water",
  waterTail: "rivers, rain, pumps", waterTailHazel: "rivers, rain, pumps", beaversStep: "beavers", windStep: "wind", squirrelsStep: "squirrels", villagersStep: "villagers",
  wildStep: "birds, frogs, insects", bunniesStep: "rabbits", tick: "the rest of a step" };
// (the page's JavaScript twins of the rules: in the all-JS way, the rules' bodies)
const TWINS = new Set(["waterPasses", "waterTail", "holdRiver", "flyJS", "tailJS", "jellyJS", "pre", "post", "boulderJS", "pickupJS", "windJS", "bunnyJS", "frogJS", "songJS", "swimJS",
  "villagerMove", "squirrelsJS", "bugsJS", "hawkJS", "wayJS", "botItemOrder", "greetJS"]);
const SPECIAL = new Set(["(root)", "(program)", "(idle)", "(garbage collector)"]);
function bucket(profile) {
  const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const isRule = cf => /\/world\/plain\.js/.test(cf.url) || /hazel-lib\.js/.test(cf.url) || (!cf.url && cf.scriptId !== "0" && !SPECIAL.has(cf.functionName))
    || (/\/world\/app\.js/.test(cf.url) && TWINS.has(cf.functionName));
  const memo = new Map();
  const of = id => { if (memo.has(id)) return memo.get(id); let rule = false, comp = null;
    for (let p = id; p !== undefined; p = parent.get(p)) { const cf = byId.get(p).callFrame;
      if (/\/world\/app\.js/.test(cf.url) && COMP[cf.functionName]) { comp = COMP[cf.functionName]; break; }
      if (isRule(cf)) rule = true; }
    const name = byId.get(id).callFrame.functionName;
    // (outside a step: the check's own loop round the steps, its clock and the camera's following; not the page's, not the rules')
    const r = name === "(garbage collector)" ? { comp: "collector", rule: false } : name === "(idle)" || name === "(program)" || name === "(root)" ? { comp: "idle", rule: false } : comp ? { comp, rule } : { comp: "outside", rule: false };
    memo.set(id, r); return r; };
  const parts = {}, top = {}; let gc = 0, idle = 0, total = 0, outside = 0;
  for (let i = 0; i < profile.samples.length; i++) {
    const dt = (profile.timeDeltas[i + 1] ?? 0) / 1000, id = profile.samples[i], c = of(id);
    if (c.comp === "idle") { idle += dt; continue; }
    if (c.comp === "collector") { gc += dt; continue; }
    if (c.comp === "outside") { outside += dt; continue; }
    total += dt; const P = parts[c.comp] || (parts[c.comp] = { page: 0, rules: 0 }); P[c.rule ? "rules" : "page"] += dt;
    if (c.rule) { const cf = byId.get(id).callFrame, k = (cf.url ? cf.url.split("/").pop() : cf.scriptId === "0" ? "(native)" : "(eval'd)") + " " + (cf.functionName || "(anonymous)"); top[k] = (top[k] || 0) + dt; }
  }
  const r2 = x => +x.toFixed(2);
  return { totalMs: r2(total), collectorMs: r2(gc), outsideMs: r2(outside), idleMs: r2(idle), parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, { page: r2(v.page), rules: r2(v.rules) }])),
    rulesTop: Object.fromEntries(Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => [k, r2(v)])) };
}

async function openMode(C, m) {
  const p = await C.open("about:blank", m.id);
  await p.send("Page.navigate", { url: BASE + "world/?test=1" + m.q });
  const t0 = Date.now(); for (;;) { let ok = false; try { ok = await p.eval(READY); } catch (e) { /* navigating */ } if (ok) break; if (Date.now() - t0 > 400000) throw new Error(`${m.id}: the rules not built after 400 s`); await sleep(500); }
  await p.eval(`window.__save = ${JSON.stringify(SAVE)}; true`);
  const info = await p.eval(PREPARE);
  { const want = (m.q.match(/libat=([^&]+)/) || [])[1]; if (want && !(info.lib || "").includes(want)) throw new Error(`${m.id}: the library of ${want} did not load (${info.lib})`); }
  if (m.wact) info.waterAct = await p.eval("WorldTest.waterActBuild()");
  if (m.windact) info.windAct = await p.eval("WorldTest.windActBuild()");
  return { p, info };
}
async function pass(p, m, kind, cap, limit = STEPS) {
  const st = await p.eval(START(m, kind !== "A"));
  if (kind === "C") { await p.send("Profiler.enable"); await p.send("Profiler.setSamplingInterval", { interval: PROFILE_US }); await p.send("Profiler.start"); }
  const prints = [], wall0 = Date.now(); let steps = 0, capped = false;
  for (;;) {
    const r = await p.eval(CHUNKRUN(Math.min(m.interp ? 1 : CHUNK, limit - steps))); steps = r.all;
    if (!m.interp || steps % 10 === 0) prints.push([steps, await p.eval(PRINT)]);
    if (r.k === 0 || !r.on || r.phase === "dig" || steps >= limit) break;
    if (cap && Date.now() - wall0 > cap) { capped = true; break; }
  }
  let profile = null;
  if (kind === "C") { profile = (await p.send("Profiler.stop")).profile; await p.send("Profiler.disable"); }
  const f = await p.eval(FINISH);
  return { start: st, steps: f.steps, capped, wallS: +((Date.now() - wall0) / 1000).toFixed(1), stats: stats(f.ms), ms: f.ms, tp: f.tp, counts: f.counts, digest: f.digest, bot: f.bot, frame: f.frame, prints, profile };
}

let SAVE = null, C = null, code = 0;
const save = () => { try { fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(JSON.parse(JSON.stringify(result, (k, v) => (k === "ms" && Array.isArray(v) ? undefined : v))), null, 1));
  fs.writeFileSync(path.join(OUT, "log.txt"), logLines.join("\n") + "\n"); } catch (e) { console.log("could not save: " + e); } };
const result = { what: "Gnome world: the all-JavaScript way (the baseline) and the Hazel ways, the speed run from one saved world (^ticket(916))", when: new Date().toISOString(),
  steps: STEPS, chunk: CHUNK, profileUs: PROFILE_US, interpMs: INTERP_MS, libat: LIBAT, modes: {} };
try {
  C = await chrome();
  // ---- 1. the tour, then the save
  const A = await C.open(BASE + "world/?test=1", "tour");
  await A.until(READY, "the tour's page: the rules built and the world made", 300000);
  await A.eval(`(() => { const T = WorldTest; T.S.asking = true; document.querySelector('#heroes button[data-hero="girl"]').click(); T.setRules("hazel");
    T.restartNow(); T.S.asking = true; T.S.hearts = 3; let d = 0; for (let i = 0; i < T.bg.length; i++) if (T.bg[i] === 1) d++; window.__dug0 = d; T.bot(true); return true; })()`);
  let P = null, steps = 0; const t0 = Date.now();
  while (steps < TOUR_MAX) {
    await A.eval(`(WorldTest.S.asking = true, WorldTest.tick(300), true)`); steps += 300;
    P = await A.eval(PROGRESS);
    if (!P.bot && steps < 600) await A.eval("WorldTest.bot(true)");
    if (P.phase === "trees") await A.eval("(WorldTest.BOT.queue = [], true)");
    if (P.dug >= 150 && P.things >= 3 && P.gems >= 5 && P.felled >= 1 && P.rain > 0 && steps >= 12000) break;
  }
  result.tour = { steps, s: Math.round((Date.now() - t0) / 1000), ...P };
  log("the tour:", JSON.stringify(result.tour));
  SAVE = await A.eval(`(async () => { const T = WorldTest; T.stopBot(); T.S.asking = true; return await T.saveText(T.snapshot()); })()`);
  fs.writeFileSync(path.join(OUT, "gnome-world-save.json"), SAVE);
  log(`💾 saved: ${(SAVE.length / 1024).toFixed(0)} KB`);
  // (the greeting's twin against World.greet, every kind, place, count and rank, the first lines of each)
  result.greet = await A.eval(`(() => { const T = WorldTest, h = T.S.built.value; let n = 0, same = 0, first = null;
    for (let kind = 1; kind <= 3; kind++) for (let where = 0; where <= 3; where++) for (let count = 1; count <= 4; count++) for (let rank = 0; rank < count; rank++) for (let k = 0; k < 6; k++) for (const who of [0, 7, 23]) {
      const a = h.greet(who, kind, where, k, rank, count), b = T.greetJS(who, kind, where, k, rank, count); n++; if (b && a.name === b.name && a.line === b.line) same++; else if (!first) first = { who, kind, where, k, rank, count, a, b }; }
    return { n, same, first }; })()`);
  log(`💬 greetJS against World.greet: the same at ${result.greet.same} of ${result.greet.n}`);
  await A.send("Page.close").catch(() => {});

  // ---- 2. each way, three passes from the save
  let S0page = null;
  for (const m of MODES) {
    log(`\n==== ${m.id}: ${m.name}`);
    let page;
    try { page = await openMode(C, m); } catch (e) { log(`${m.id}: FAILED to open: ${String(e && e.message || e).split("\n")[0]}`); result.modes[m.id] = { name: m.name, failed: String(e && e.message || e) }; continue; }
    const { p, info } = page; log(`${m.id}: ${JSON.stringify(info)}`);
    const R = result.modes[m.id] = { name: m.name, q: m.q, info, passes: {} };
    if ((m.wact && !(info.waterAct && info.waterAct.ok)) || (m.windact && !(info.windAct && info.windAct.ok))) log(`${m.id}: an action did NOT build: ${JSON.stringify({ water: info.waterAct, wind: info.windAct })}`);
    const kinds = m.interp ? ["C"] : ["A", "B", "C"];
    for (const kind of kinds) {
      let x; try { x = await pass(p, m, kind, m.interp ? INTERP_MS : 0, m.interp ? INTERP_STEPS : STEPS); } catch (e) { log(`${m.id} pass ${kind}: FAILED: ${String(e && e.message || e).split("\n")[0]}`); R.passes[kind] = { failed: String(e && e.message || e) }; continue; }
      if (x.profile) { fs.writeFileSync(path.join(OUT, "profiles", `${m.id}.cpuprofile`), JSON.stringify(x.profile)); x.buckets = bucket(x.profile); delete x.profile; }
      R.passes[kind] = x;
      log(`${m.id} pass ${kind}: ${x.steps} steps${x.capped ? " (stopped at its time limit)" : ""} in ${x.wallS} s; a step: median ${x.stats.medianMs} ms, mean ${x.stats.meanMs}, p90 ${x.stats.p90}; all ${(x.stats.totalMs / 1000).toFixed(2)} s; start ${JSON.stringify(x.start)}; bot ${JSON.stringify(x.bot)}; calls ${JSON.stringify(x.counts)}`);
      if (x.tp) log(`  ⏱ parts, ms a step: ${Object.entries(x.tp).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / x.steps).toFixed(4)}`).join("; ")}`);
      if (x.buckets) log(`  profile (ms over the pass): ${JSON.stringify({ total: x.buckets.totalMs, collector: x.buckets.collectorMs, parts: x.buckets.parts })}`);
      if (x.buckets) log(`  the rules' time, by function: ${JSON.stringify(x.buckets.rulesTop)}`);
    }
    // (the passes of one way, against each other: the same world each time)
    const ks = Object.keys(R.passes).filter(k => R.passes[k].digest);
    for (const k of ks.slice(1)) { const d = differ(R.passes[ks[0]].digest, R.passes[k].digest); if (d.length || R.passes[k].steps !== R.passes[ks[0]].steps) log(`${m.id}: pass ${k} differs from pass ${ks[0]}: steps ${R.passes[k].steps} vs ${R.passes[ks[0]].steps}; ${d.join(", ")}`); }
    if (m.id === "S0") S0page = p; else await p.send("Page.close").catch(() => {});
    save();   // (what there is so far, in case the job's time runs out)
  }
  // ---- 3. every way's world against the all-JS way's, after the same steps
  const S0 = result.modes.S0, base = S0 && S0.passes.A;
  result.compared = {};
  for (const [id, R] of Object.entries(result.modes)) { if (id === "S0" || !R.passes) continue;
    const x = R.passes.A || R.passes.C; if (!x || !x.digest) continue;
    let ref = base;
    if (x.steps !== base.steps && S0page) {   // (the interpreted way's few steps: the all-JS way again, to the same step)
      try { const y = await pass(S0page, { ...MODES.find(m => m.id === "S0"), interp: R.passes.C && !R.passes.A }, "A", 0, x.steps);
        ref = y; result.compared[id + "@S0"] = { steps: y.steps, stats: y.stats }; } catch (e) { log("S0 again: FAILED " + e); } }
    const d = differ(ref.digest, x.digest), pr = (() => { const n = Math.min(ref.prints.length, x.prints.length); for (let i = 0; i < n; i++) if (ref.prints[i][1] !== x.prints[i][1] || ref.prints[i][0] !== x.prints[i][0]) return { same: i, of: n, parted: x.prints[i][0] }; return { same: n, of: n }; })();
    result.compared[id] = { steps: x.steps, refSteps: ref.steps, differ: d, prints: pr };
    log(`${id} against S0 after ${x.steps} steps (S0 ${ref.steps}): ${d.length ? "DIFFERS in " + d.join(", ") : "every part of the world the same"}; fingerprints the same at ${pr.same} of ${pr.of}${pr.parted != null ? ` (parted by step ${pr.parted})` : ""}`);
  }
  // ---- the summary: each way's step against the all-JS way's
  const sum = {};
  for (const [id, R] of Object.entries(result.modes)) { if (!R.passes) continue; const a = R.passes.A || R.passes.C, b = R.passes.B || R.passes.C, c = R.passes.C;
    sum[id] = { steps: a && a.steps, medianMs: a && a.stats.medianMs, meanMs: a && a.stats.meanMs, totalS: a && +(a.stats.totalMs / 1000).toFixed(3),
      tp: b && b.tp ? Object.fromEntries(Object.entries(b.tp).map(([k, v]) => [k, +(v / b.steps).toFixed(4)])) : null,
      profile: c && c.buckets ? { steps: c.steps, totalMs: c.buckets.totalMs, collectorMs: c.buckets.collectorMs,
        rulesMs: +Object.values(c.buckets.parts).reduce((s, v) => s + v.rules, 0).toFixed(1), pageMs: +Object.values(c.buckets.parts).reduce((s, v) => s + v.page, 0).toFixed(1) } : null }; }
  const s0 = sum.S0;
  for (const v of Object.values(sum)) if (s0 && v.meanMs) { v.xMean = +(v.meanMs / s0.meanMs).toFixed(2); v.xMedian = +(v.medianMs / s0.medianMs).toFixed(2); }
  result.summary = sum;
  log("BASELINE-SUMMARY " + JSON.stringify(sum));
} catch (e) { log("FAIL: " + (e && e.stack || e)); code = 1; }
// (the steps' times: kept apart, as they are long)
const slim = JSON.parse(JSON.stringify(result, (k, v) => (k === "ms" && Array.isArray(v) ? undefined : v)));
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(slim, null, 1));
fs.writeFileSync(path.join(OUT, "steps-ms.json"), JSON.stringify(Object.fromEntries(Object.entries(result.modes).map(([id, R]) => [id, Object.fromEntries(Object.entries(R.passes || {}).map(([k, x]) => [k, (x.ms || []).map(v => +v.toFixed(4))]))]))));
fs.writeFileSync(path.join(OUT, "log.txt"), logLines.join("\n") + "\n");
if (C) C.close();
process.exit(code);
