// node/ground-frames.mjs (^ticket(908), trial, for ^report(75) part two): Gnome world's ground, the second component of its drawing
// ported to Hazel, against Gnome world all in JavaScript. For a GitHub runner, NOT the laptop: headless Chrome over its DevTools
// protocol (cdp.mjs).
//   1. the save check's tour (node/world-baseline.mjs's), in a page of its own, and the world saved;
//   2. a page on Hazel's trial/915-cells-speed library (?libat=), the save loaded, every rule the page's JavaScript (⚡, every
//      Hazel switch off: the all-JavaScript app), the view 800 by 450 at 32 pixels a tile, its own frames stopped, its clock tied
//      to the frame; the ground's Hazel built (world/draw/Ground.hz, WorldTest.groundBuild) and the sky's (Sky.hz);
//      node/ground-frames-page.js;
//   3. the pixels: the ground alone two ways onto canvases of its own, in each scene and with the camera moved, and whole frames
//      all JavaScript, with the ground in Hazel, and with the ground and the sky in Hazel (pixComponent, pixFrame), every pixel
//      compared with the all-JavaScript one; pictures of each scene;
//   4. the times, in each scene: the ground alone (its parts: Hazel's call, the page's replay, JavaScript's own computing with
//      the canvas and its paths stubs; each frame's drawing finished inside its time) and whole frames, ROUNDS rounds of FRAMES
//      frames each, each way's rounds together in a block of their own, the collector run before each block;
//   5. a CPU profile of each way, the ground alone and whole frames, each sample's time put to the script it is in;
//   6. a control: the all-JavaScript app on the pages' own library (no ?libat), its ground and its frames, in two scenes.
//   node node/ground-frames.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";

const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "ground-frames";
const LIBAT = process.env.LIBAT || "trial/915-cells-speed", ROUNDS = +(process.env.ROUNDS || 15), FRAMES = +(process.env.FRAMES || 60), PROFILE_US = +(process.env.PROFILE_US || 50);
const TOUR_MAX = +(process.env.TOUR_MAX || 90000), SKIP_TOUR = !!process.env.SKIP_TOUR;
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.join(OUT, "profiles"), { recursive: true }); fs.mkdirSync(path.join(OUT, "pictures"), { recursive: true });
const logLines = [], log = (...a) => { const s = a.join(" "); console.log(s); logLines.push(s); };
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok)";
const PAGE = fs.readFileSync(new URL("./ground-frames-page.js", import.meta.url), "utf8");
const PROGRESS = `(() => { const T = WorldTest, S = T.S; let dug = 0; for (let i = 0; i < T.bg.length; i++) if (T.bg[i] === 1) dug++;
  return { frame: S.frame, dug: dug - (window.__dug0 || 0), things: S.items.filter(it => it.taken).length, gems: S.found || 0,
    felled: S.trees.filter(t => !t.alive).length, rain: S.rain, bot: T.BOT.on, phase: T.BOT.phase }; })()`;
// (the page made ready: the all-JavaScript app, the save loaded, the view fixed, its frames stopped, its clock tied to the frame)
const PREPARE = `(async () => { const T = WorldTest, S = T.S; S.asking = true; S.still = true;
  const cv = document.getElementById("world"); cv.style.width = "800px"; cv.style.height = "450px"; S.tileFix = 32;
  if (window.__save) { await T.loadText(window.__save, "the ground's save"); S.asking = true; T.settle(); }
  T.setRules("plain"); T.WATER.hazel = false; T.RIVERS.hazel = false; T.PLAN.hazel = false; T.WAY.hazelOn = false; T.FOLK.hazel = false; T.WACT.on = false; T.WINDACT.on = false; T.settle();
  S.still = true; T.draw();
  if (!window.__realNow) { window.__realNow = T.TNOW; performance.now = () => S.frame * (1000 / 60); }
  return { lib: S.lib, build: window.Hazel && window.Hazel.build || null, rules: S.rules, aot: !!S.built.aot, compiled: !!S.built.compiled, ua: navigator.userAgent,
    canvas: cv.width + "x" + cv.height, tile: T.tile(), view: (cv.width / T.tile()).toFixed(2) + " by " + (cv.height / T.tile()).toFixed(2) + " tiles", seed: S.seed, frame: S.frame }; })()`;

const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const r4 = x => (x == null ? null : +x.toFixed(4));
const summarize = rounds => { const keys = [...new Set(rounds.flatMap(r => Object.keys(r).filter(k => typeof r[k] === "number")))], o = {};
  for (const k of keys) { const a = rounds.map(r => r[k]).filter(x => typeof x === "number"); o[k] = { median: r4(med(a)), min: r4(Math.min(...a)), max: r4(Math.max(...a)), n: a.length }; } return o; };

// ---- a profile, each sample's self time put to the script it is in
function bucketByScript(profile, heads) {
  const byId = new Map(profile.nodes.map(n => [n.id, n]));
  const kind = cf => {
    if (cf.functionName === "(garbage collector)") return "collector";
    if (cf.functionName === "(idle)") return "idle";
    if (cf.functionName === "(program)" || cf.functionName === "(root)") return "the browser (program)";
    if (cf.url && /world\/app\.js/.test(cf.url)) return "the page (world/app.js)";
    if (cf.url && /hazel-lib/.test(cf.url)) return "Hazel's library (hazel-lib.js)";
    if (cf.url && /ground-frames-page/.test(cf.url)) return "the check's loop";
    if (cf.url) return "other script";
    const h = heads[cf.scriptId];
    if (!h) return cf.scriptId === "0" ? (cf.functionName === "getImageData" ? "the canvas: finishing the drawing (getImageData)" : "the canvas: its calls (native)") : "other eval'd";
    return h.kind;
  };
  const self = {}, fns = {}; let total = 0;
  for (let i = 0; i < profile.samples.length; i++) {
    const dt = (profile.timeDeltas[i + 1] ?? 0) / 1000, cf = byId.get(profile.samples[i]).callFrame, k = kind(cf);
    if (k === "idle") continue; total += dt; self[k] = (self[k] || 0) + dt;
    const f = k + " · " + (cf.functionName || "(anonymous)") + (k.startsWith("the compiled") ? ` @${cf.lineNumber}:${cf.columnNumber}` : ""); fns[f] = (fns[f] || 0) + dt; }
  const top = o => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 80).map(([k, v]) => [k, +v.toFixed(2)]));
  return { totalMs: +total.toFixed(1), byScript: top(self), byFunction: top(fns) };
}

let C = null, code = 0;
const result = { what: "Gnome world's ground: all JavaScript, and in Hazel (a command buffer of the canvas's calls written by an action on the world's arrays), to the pixel and timed, frame by frame; whole frames with the ground, and with the ground and the sky, in Hazel (^ticket(908))",
  when: new Date().toISOString(), libat: LIBAT, rounds: ROUNDS, frames: FRAMES, profileUs: PROFILE_US };
const save = () => fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
try {
  C = await chrome();
  // ---- 1. the tour, then the save
  let SAVE = null;
  if (!SKIP_TOUR) {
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
    await A.send("Page.close").catch(() => {});
  }
  // ---- 2. the measuring page
  const openPage = async (q, name) => {
    const p = await C.open("about:blank", name);
    const scripts = new Map(), prev = p.ws.onmessage;
    p.ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.method === "Debugger.scriptParsed") scripts.set(m.params.scriptId, m.params); prev(ev); };
    await p.send("Page.navigate", { url: BASE + "world/?test=1" + q });
    const t0 = Date.now(); for (;;) { let ok = false; try { ok = await p.eval(READY); } catch (e) { /* navigating */ } if (ok) break; if (Date.now() - t0 > 400000) throw new Error(`${name}: the rules not built after 400 s`); await sleep(500); }
    await p.eval(`window.__save = ${JSON.stringify(SAVE)}; true`);
    const info = await p.eval(PREPARE);
    return { p, info, scripts };
  };
  const libq = `&libat=${LIBAT}&nosaved`;
  const { p, info, scripts } = await openPage(libq, "ground");
  result.page = info; log("page:", JSON.stringify(info));
  if (!(info.lib || "").includes(LIBAT)) throw new Error(`the library of ${LIBAT} did not load (${info.lib})`);
  result.build = { ground: await p.eval("WorldTest.groundBuild()"), sky: await p.eval("WorldTest.skyBuild()") };
  log("Ground.hz and Sky.hz built:", JSON.stringify(result.build));
  if (!result.build.ground.ok) throw new Error("Ground.hz did not build: " + result.build.ground.err);
  if (!result.build.sky.ok) throw new Error("Sky.hz did not build: " + result.build.sky.err);
  await p.eval(PAGE);
  const sc = await p.eval("__GROUND.scenes()");
  result.scenes = sc; log("scenes:", JSON.stringify(sc));
  result.census = {};
  for (const k of Object.keys(sc)) { result.census[k] = await p.eval(`__GROUND.census(__GROUND.scenes().${k})`); log(`census ${k}:`, JSON.stringify(result.census[k])); }
  // ---- 3. the pixels: the ground alone in each scene and with the camera moved across and down by part of a tile; whole frames
  result.pixels = { component: {}, frame: {} };
  for (const k of Object.keys(sc)) {
    const comp = [];
    for (const [dx, dy] of [[0, 0], [5.5, 0], [-11.25, 0.75], [3.03125, -2.5], [17.96875, 1.40625]]) {
      const c = await p.eval(`(() => { const s = __GROUND.scenes().${k}, t = WorldTest.tile(); return __GROUND.pixComponent({ ...s, camX: Math.round((s.camX + ${dx}) * t) / t, camY: Math.max(0, Math.round((s.camY + ${dy}) * t) / t) }, ${dx === 0 && dy === 0}); })()`);
      if (c.png) { fs.writeFileSync(path.join(OUT, "pictures", `ground-${k}.png`), Buffer.from(c.png.split(",")[1], "base64")); delete c.png; }
      comp.push({ dx, dy, ...c }); }
    result.pixels.component[k] = comp;
    const fr = await p.eval(`__GROUND.pixFrame(__GROUND.scenes().${k}, true)`);
    if (fr.png) { fs.writeFileSync(path.join(OUT, "pictures", `frame-${k}.png`), Buffer.from(fr.png.split(",")[1], "base64")); delete fr.png; }
    result.pixels.frame[k] = fr;
    const worst = comp.reduce((m, c) => ({ differ: Math.max(m.differ, c.act.differ), maxDiff: Math.max(m.maxDiff, c.act.maxDiff) }), { differ: 0, maxDiff: 0 });
    log(`pixels ${k}: the ground alone, ${comp.length} views of ${comp[0].act.pixels} pixels: command buffer ${JSON.stringify(worst)} (most pixels differing in a view, largest difference); ` +
      `whole frame: all-JS again ${JSON.stringify(fr.jsAgain)}, the ground in Hazel ${JSON.stringify(fr.ground)}, the ground and the sky ${JSON.stringify(fr.both)}`);
  }
  save();
  // ---- 4. the times: each way's rounds in a block of their own, the collector run first
  const gc = async () => { try { await p.send("HeapProfiler.collectGarbage"); } catch (e) { /* not there */ } };
  result.times = { component: {}, frame: {} };
  for (const k of Object.keys(sc)) {
    result.times.component[k] = {}; result.times.frame[k] = {};
    for (const way of ["js", "act", "js"]) { await gc(); const rounds = await p.eval(`__GROUND.block("comp", __GROUND.scenes().${k}, ${JSON.stringify(way)}, ${ROUNDS}, ${FRAMES})`);
      const key = result.times.component[k][way] ? way + " again" : way; result.times.component[k][key] = { rounds, summary: summarize(rounds) };
      log(`ground alone, ${k}, ${key}: ${JSON.stringify(summarize(rounds))}`); }
    for (const way of ["js", "ground", "both", "js"]) { await gc(); const rounds = await p.eval(`__GROUND.block("frame", __GROUND.scenes().${k}, ${JSON.stringify(way)}, ${ROUNDS}, ${FRAMES})`);
      const key = result.times.frame[k][way] ? way + " again" : way; result.times.frame[k][key] = { rounds, summary: summarize(rounds) };
      log(`whole frames, ${k}, ${key}: ${JSON.stringify(summarize(rounds))}`); }
    save();
  }
  // ---- 5. the profiles: the ground alone and whole frames, each way, on the land and under it
  // (the scripts are told apart once every profile is taken: the debugger, which names them, stays off while anything is timed)
  const heads = {};
  const classify = async () => { await p.send("Debugger.enable"); await sleep(1000);
    for (const [id, s] of scripts) { if (s.url || heads[id]) continue; try { const r = await p.send("Debugger.getScriptSource", { scriptId: id }); const src = r.scriptSource;
      const kind = src.startsWith("(function (f, slow)") ? "converters" : /seg\(a\) \{ return a\.length === 0/.test(src) ? "Hazel's runtime ($R)"
        : /\bhue\$\d+/.test(src) && /\bband\$\d+/.test(src) ? "the compiled ground (Hazel's program)"
        : /\bmix\$\d+/.test(src) && /\bhill_y\$\d+/.test(src) ? "the compiled sky (Hazel's program)" : /^\(function anonymous\(\$R/.test(src) ? "Gnome world's rules, compiled"
        : /ground-frames-page\.js|^__GROUND\./.test(src) ? "the check's loop" : "other eval'd";
      heads[id] = { id, len: src.length, head: src.slice(0, 80), kind };
      if (kind === "the compiled ground (Hazel's program)") fs.writeFileSync(path.join(OUT, "profiles", "ground-compiled-" + id + ".js"), src);
      if (kind === "Hazel's runtime ($R)") fs.writeFileSync(path.join(OUT, "profiles", "runtime-" + id + ".js"), src); } catch (e) { /* gone */ } }
    await p.send("Debugger.disable"); };
  result.profiles = {}; const taken = [];
  for (const k of ["land", "under"]) for (const [kind, ways] of [["compute", ["js", "act"]], ["comp", ["js", "act"]], ["frame", ["js", "ground", "both"]]]) for (const way of ways) {
    await gc();
    await p.send("Profiler.enable"); await p.send("Profiler.setSamplingInterval", { interval: PROFILE_US }); await p.send("Profiler.start");
    const rounds = await p.eval(`__GROUND.block(${JSON.stringify(kind)}, __GROUND.scenes().${k}, ${JSON.stringify(way)}, ${kind === "compute" ? 40 : 5}, ${FRAMES}, 1)`);
    const { profile } = await p.send("Profiler.stop"); await p.send("Profiler.disable");
    const name = `${k}-${kind === "comp" ? "ground" : kind}-${way}`;
    fs.writeFileSync(path.join(OUT, "profiles", name + ".cpuprofile"), JSON.stringify(profile));
    taken.push({ name, profile, rounds });
  }
  await classify();
  for (const { name, profile, rounds } of taken) { const b = bucketByScript(profile, heads); b.rounds = rounds; result.profiles[name] = b;
    log(`profile ${name}: ${b.totalMs} ms sampled; by script: ${JSON.stringify(b.byScript)}`); }
  result.evalScripts = Object.values(heads).map(h => ({ id: h.id, len: h.len, kind: h.kind, head: h.head }));
  log("eval'd scripts:", JSON.stringify(result.evalScripts.map(h => [h.kind, h.len])));
  if (p.console.length) log("console:", p.console.slice(0, 12).join(" | "));
  save();
  await p.send("Page.close").catch(() => {});
  // ---- 6. the control: the all-JavaScript app on the pages' own library, its ground and frames, on the land and under it
  try {
    const { p: q, info: qi } = await openPage("", "control");
    qi.aotInfo = await q.eval("(() => { const A = WorldTest.S.built.aot; return A ? { at: A.at, lib: A.lib, build: A.build } : null; })()");
    await q.eval(PAGE); result.control = { page: qi, component: {}, frame: {} };
    for (const k of ["land", "under"]) {
      const rc = await q.eval(`__GROUND.block("comp", __GROUND.scenes().${k}, "js", ${ROUNDS}, ${FRAMES})`), rf = await q.eval(`__GROUND.block("frame", __GROUND.scenes().${k}, "js", ${ROUNDS}, ${FRAMES})`);
      result.control.component[k] = summarize(rc); result.control.frame[k] = summarize(rf);
      log(`control (the pages' own library ${qi.lib}), ${k}: ground alone ${JSON.stringify(summarize(rc))}; whole frames ${JSON.stringify(summarize(rf))}`); }
    await q.send("Page.close").catch(() => {});
  } catch (e) { log("control: FAILED " + (e && e.message || e)); }
  // ---- the summary: each way against the all-JavaScript app's
  const sum = {};
  for (const k of Object.keys(sc)) { const c = result.times.component[k], f = result.times.frame[k], js = c.js.summary, fj = f.js.summary;
    sum[k] = { ground: { js: js.whole.median, jsCompute: js.compute.median, jsAgain: c["js again"].summary.whole.median, act: c.act.summary.whole.median, actCompute: c.act.summary.compute.median, actPaint: c.act.summary.paint.median },
      frame: { js: fj.frame.median, ground: f.ground.summary.frame.median, both: f.both.summary.frame.median, jsAgain: f["js again"].summary.frame.median } };
    const s = sum[k]; s.ground.xAct = r4(s.ground.act / s.ground.js); s.ground.xJsAgain = r4(s.ground.jsAgain / s.ground.js); s.ground.xActCompute = r4(s.ground.actCompute / s.ground.jsCompute);
    s.frame.xGround = r4(s.frame.ground / s.frame.js); s.frame.xBoth = r4(s.frame.both / s.frame.js); s.frame.xJsAgain = r4(s.frame.jsAgain / s.frame.js); }
  result.summary = sum;
  log("GROUND-SUMMARY " + JSON.stringify(sum));
} catch (e) { log("FAIL: " + (e && e.stack || e)); code = 1; }
save();
fs.writeFileSync(path.join(OUT, "log.txt"), logLines.join("\n") + "\n");
if (C) C.close();
process.exit(code);
