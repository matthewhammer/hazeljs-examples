// node/water-profile.mjs (^ticket(914), for ^report(73), "the water, a step"): Gnome world's water, a step, in the page's
// JavaScript and in Hazel, taken apart. For a GitHub runner, NOT the laptop: it runs headless Chrome (node/cdp.mjs).
//   1. the save check's tour (node/world-save-check.mjs's: the girl, the speed run digging, until it has dug, found and felled
//      and it rains), so the water is in the state the save check measures it in;
//   2. node/water-profile-page.js in the page: the water's passes four ways, each timed by WorldTest.waterSame and compared to
//      the bit (the ladder); what the Hazel path hands over (the census); the calls alone on those inputs (direct);
//   3. a CPU profile (50 us samples) of the Hazel path, each sample's time put to the page's own code, the converters
//      (each function's wrapper in rules-aot.json), the runtime, the compiled water (by the function it starts at in the
//      saved program), the collector, or other.
//   node node/water-profile.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";

const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "water-profile";
const STEPS_MAX = +(process.env.STEPS_MAX || 60000), CHUNK = 300;
// (^ticket(915)) LIBAT: a Hazel branch whose build.hazel.org library the page loads (?libat=), and WaterAct.hz compiled by it as rung 5
const LIBAT = process.env.LIBAT || "";
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(a.join(" "));
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok)";
const PROGRESS = `(() => { const T = WorldTest, S = T.S; let dug = 0; for (let i = 0; i < T.bg.length; i++) if (T.bg[i] === 1) dug++;
  return { frame: S.frame, dug: dug - (window.__dug0 || 0), things: S.items.filter(it => it.taken).length, gems: S.found || 0,
    felled: S.trees.filter(t => !t.alive).length, rain: S.rain, bot: T.BOT.on, phase: T.BOT.phase }; })()`;

// the compiled water's functions, by where each starts in the saved program (rules-aot.json's saved.js, one line)
const AOT = JSON.parse(fs.readFileSync(new URL("../world/rules-aot.json", import.meta.url)));
const SRC = AOT.saved.js;
const MARK = { f32: "(a$1560) =>", "lesser (tuple)": "function w$1566(", lesser: "(a$1566_0, a$1566_1) =>", down: "(a$1571) =>",
  "down, a tile": "(a$1573) =>", "give (tuple)": "function w$1591(", give: "(a$1591_0, a$1591_1, a$1591_2, a$1591_3) =>",
  across: "(a$1604) =>", "walk (tuple)": "function w$1608(", walk: "(a$1608_0, a$1608_1) =>", "backward (tuple)": "function w$1633(",
  backward: "(a$1633_0, a$1633_1) =>", "across, a tile": "(a$1640) =>" };
const AT = {}; for (const [k, m] of Object.entries(MARK)) { const i = SRC.indexOf(m); if (i < 0) throw new Error("not in rules-aot.json: " + m); AT[i] = k; }
const REGION = [SRC.indexOf("let$1559 = $R.fn("), SRC.indexOf("Water$1643")];
if (REGION[0] < 0 || REGION[1] < 0) throw new Error("the Water module not found in rules-aot.json");

let C = null;
const result = { what: "Gnome world's water, a step, four ways, and the Hazel path's profile (^ticket(914))", aot: { lib: AOT.lib, build: AOT.build, at: AOT.at } };
try {
  C = await chrome();
  const A = await C.open(BASE + "world/?test=ios", "page");
  const scripts = new Map(), prev = A.ws.onmessage;
  A.ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.method === "Debugger.scriptParsed") scripts.set(m.params.scriptId, m.params); prev(ev); };
  // (cdp.mjs's /json/new drops a second parameter after an &, so the trial's library is asked for by navigating)
  if (LIBAT) { await A.send("Page.navigate", { url: BASE + "world/?test=ios&libat=" + encodeURIComponent(LIBAT).replace(/%2F/g, "/") }); await new Promise(r => setTimeout(r, 1500)); }
  await A.until(READY, "the rules built and the world made");
  result.page = await A.eval("({ compiled: !!WorldTest.S.built.compiled, aot: !!WorldTest.S.built.aot, seed: WorldTest.S.seed, href: location.href, ua: navigator.userAgent })");
  log("page:", JSON.stringify(result.page));
  // ---- 1. the tour, as the save check's
  await A.eval(`(() => { const T = WorldTest; T.S.asking = true; document.querySelector('#heroes button[data-hero="girl"]').click();
    T.restartNow(); T.S.asking = true; T.S.tileFix = 56; T.S.hearts = 3; let d = 0; for (let i = 0; i < T.bg.length; i++) if (T.bg[i] === 1) d++; window.__dug0 = d; T.bot(true); return true; })()`);
  let P = null, steps = 0; const t0 = Date.now();
  while (steps < STEPS_MAX) {
    await A.eval(`(WorldTest.S.asking = true, WorldTest.tick(${CHUNK}), true)`); steps += CHUNK;
    P = await A.eval(PROGRESS);
    if (!P.bot && steps < 600) await A.eval("WorldTest.bot(true)");
    if (P.phase === "trees") await A.eval("(WorldTest.BOT.queue = [], true)");
    if (P.dug >= 150 && P.things >= 3 && P.gems >= 5 && P.felled >= 1 && P.rain > 0 && steps >= 12000) break;
  }
  result.tour = { steps, s: Math.round((Date.now() - t0) / 1000), ...P };
  log("the tour:", JSON.stringify(result.tour));
  // ---- 2. the four ways, the census, the calls alone
  await A.eval(fs.readFileSync(new URL("./water-profile-page.js", import.meta.url), "utf8"));
  result.lib = await A.eval("__WP.lib");
  result.libat = LIBAT || null;
  result.libLoaded = await A.eval("[...document.scripts].map(s => s.src).filter(s => /hazel-lib/.test(s))");
  log("library:", JSON.stringify(result.libLoaded));
  if (LIBAT) { result.act = await A.eval("__WP.actBuild(" + JSON.stringify(fs.readFileSync(new URL("./WaterAct.hz", import.meta.url), "utf8")) + ")"); log("WaterAct built:", JSON.stringify(result.act)); }
  result.census = await A.eval("__WP.census(20)");
  log("census (a step):", JSON.stringify(result.census));
  result.ladder = await A.eval("__WP.ladder(9, 20)");
  for (const k of ["ref", "js", "plain", "shaped", "hazel", "act"].filter(k => result.ladder[k])) log(`ladder ${k}: median ${result.ladder[k].median} ms a step (min ${result.ladder[k].min}, max ${result.ladder[k].max})`);
  log("ladder differences (tiles + wakings, all rounds):", JSON.stringify(result.ladder.differ));
  result.direct = await A.eval("__WP.direct(7)");
  log("the calls alone:", JSON.stringify(result.direct));
  // ---- 3. the profile
  await A.send("Debugger.enable");
  const heads = {};
  for (const [id, s] of scripts) if (!s.url && s.length < 2e6) { try { const r = await A.send("Debugger.getScriptSource", { scriptId: id }); heads[id] = { len: r.scriptSource.length, head: r.scriptSource.slice(0, 60) }; } catch (e) { /* gone */ } }
  await A.send("Debugger.disable");
  const kind = (cf) => {
    if (cf.url && /world\/app\.js/.test(cf.url)) return "page";
    if (cf.url) return "other script";
    const h = heads[cf.scriptId];
    if (!h) return "native";
    if (h.head.startsWith("(function (f, slow)")) return "crossing";
    if (h.len > 400000) return "compiled";
    if (h.len === AOT.saved.runtime.length + 2 || h.head.startsWith(AOT.saved.runtime.slice(0, 40)) || h.head.startsWith("(" + AOT.saved.runtime.slice(0, 40))) return "runtime";
    return "eval " + h.len;
  };
  await A.send("Profiler.enable"); await A.send("Profiler.setSamplingInterval", { interval: 50 });
  await A.send("Profiler.start");
  const prof0 = Date.now(); const last = await A.eval("__WP.profiled(8)");
  const { profile } = await A.send("Profiler.stop");
  fs.writeFileSync(path.join(OUT, "hazel-path.cpuprofile"), JSON.stringify(profile));
  log(`profiled: 8 x 20 steps in ${((Date.now() - prof0) / 1000).toFixed(1)} s; the last: ${JSON.stringify(last)}`);
  const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const PATHS = { waterPassesHazel: "hazel path", waterPasses: "js passes", waterPassesRef: "0.0.149 passes" };
  const bucketOf = id => { for (let p = id; p !== undefined; p = parent.get(p)) { const f = byId.get(p).callFrame.functionName; if (PATHS[f]) return PATHS[f]; } return null; };
  const self = {}, inPath = {}, compiledFns = {}, unknown = {};
  let total = 0;
  for (let i = 0; i < profile.samples.length; i++) {
    const dt = (profile.timeDeltas[i + 1] ?? 0) / 1000; total += dt;
    const n = byId.get(profile.samples[i]), cf = n.callFrame, name = cf.functionName;
    const b = bucketOf(n.id) || (name === "(garbage collector)" ? "collector" : name === "(idle)" || name === "(program)" ? name : "elsewhere");
    self[b] = (self[b] || 0) + dt;
    if (b !== "hazel path") continue;
    let k = kind(cf), sub = name || "(anonymous)";
    if (k === "compiled") {
      const col = cf.lineNumber === 2 ? cf.columnNumber : -1;
      if (AT[col]) sub = AT[col]; else if (col >= REGION[0] && col < REGION[1]) { sub = "water, other"; unknown[col] = SRC.slice(col, col + 40); } else sub = "compiled, other";
      compiledFns[sub] = (compiledFns[sub] || 0) + dt;
    }
    const key = k + " · " + sub;
    inPath[key] = (inPath[key] || 0) + dt;
  }
  const round = o => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +v.toFixed(2)]));
  result.profile = { intervalUs: 50, steps: 160, totalMs: +total.toFixed(1), buckets: round(self), hazelPath: round(inPath), compiled: round(compiledFns), unknownColumns: unknown };
  log("profile buckets (ms over 8 x 20 steps of each way):", JSON.stringify(result.profile.buckets));
  log("the Hazel path, self time by place (ms):"); for (const [k, v] of Object.entries(result.profile.hazelPath).slice(0, 40)) log(`  ${v.toFixed(2).padStart(8)}  ${k}`);
  log("the compiled water, self time by function (ms):", JSON.stringify(result.profile.compiled));
  if (Object.keys(unknown).length) log("water columns not named:", JSON.stringify(unknown));
  if (LIBAT && result.act && result.act.ok) {
    await A.send("Profiler.start");
    const lastAct = await A.eval("__WP.profiledAct(8)");
    const { profile: pa } = await A.send("Profiler.stop");
    fs.writeFileSync(path.join(OUT, "act-path.cpuprofile"), JSON.stringify(pa));
    log("profiled the action: 8 x 20 steps; the last:", JSON.stringify(lastAct));
    const byIdA = new Map(pa.nodes.map(n => [n.id, n])), parentA = new Map();
    for (const n of pa.nodes) for (const c of n.children || []) parentA.set(c, n.id);
    const inAct = id => { for (let q = id; q !== undefined; q = parentA.get(q)) if (byIdA.get(q).callFrame.functionName === "waterAct") return true; return false; };
    const selfA = {}; let totA = 0, gcA = 0;
    for (let i = 0; i < pa.samples.length; i++) {
      const dt = (pa.timeDeltas[i + 1] ?? 0) / 1000, n = byIdA.get(pa.samples[i]), cf = n.callFrame;
      if (cf.functionName === "(garbage collector)") { gcA += dt; continue; }
      if (!inAct(n.id)) continue;
      totA += dt; const key = kind(cf) + " · " + (cf.functionName || "(anonymous)") + (kind(cf).startsWith("eval") || kind(cf) === "compiled" ? " @" + cf.lineNumber + ":" + cf.columnNumber : "");
      selfA[key] = (selfA[key] || 0) + dt;
    }
    result.profileAct = { totalMs: +totA.toFixed(1), collectorMs: +gcA.toFixed(1), self: round(selfA) };
    log("the action's path, self time by place (ms over 160 steps):", totA.toFixed(1), "collector", gcA.toFixed(1));
    for (const [k, v] of Object.entries(result.profileAct.self).slice(0, 25)) log(`  ${v.toFixed(2).padStart(8)}  ${k}`);
  }
  // ---- 4. ("close the speed gap", 2026-11-30; Matthew: every number against the native JS baseline, Gnome world with
  // JavaScript everywhere) the all-JS app: this world saved, the page loaded again with the rules in plain JavaScript (⚡, as the
  // Advanced setting keeps it; the water, rivers, folk and creatures on their JS twins, as they are unless chosen), the save
  // loaded and the water's arrays and wakings put back as they were here; there, the water's step in the page's own
  // waterPasses (the all-JS app's) against the action, as the page builds it and as compiled with each cost taken out by hand
  // (node/act-variants.js), in rounds of their own; and CPU profiles of the action, by function and by line
  if (LIBAT && result.act && result.act.ok) {
    const src = JSON.stringify(fs.readFileSync(new URL("./WaterAct.hz", import.meta.url), "utf8"));
    const save = await A.eval("WorldTest.saveText(WorldTest.snapshot())"), wstate = await A.eval("__WP.waterState()");
    log(`the save: ${save.length} characters; the water here: frame ${wstate.frame}, wetFrom ${wstate.wetFrom}, rules ${wstate.rules}`);
    await A.eval("(WorldTest.setRules('plain'), true)");
    await A.send("Page.navigate", { url: BASE + "world/?test=ios&libat=" + encodeURIComponent(LIBAT).replace(/%2F/g, "/") }); await new Promise(r => setTimeout(r, 1500));
    await A.until(READY, "the all-JS page: the rules built and the world made");
    await A.eval("(WorldTest.S.asking = true, true)");
    await A.eval(fs.readFileSync(new URL("./act-variants.js", import.meta.url), "utf8"));
    await A.eval(fs.readFileSync(new URL("./water-profile-page.js", import.meta.url), "utf8"));
    await A.eval(`(async () => { const T = WorldTest; T.S.asking = true; await T.loadText(${JSON.stringify(save)}, "the tour"); T.S.asking = true; return true; })()`);
    result.allJs = { page: await A.eval("({ href: location.href, rules: WorldTest.S.rules, lib: [...document.scripts].map(s => s.src).filter(s => /hazel-lib/.test(s)) })") };
    result.allJs.state = await A.eval(`__WP.setWaterState(${JSON.stringify(wstate)})`);
    log("the all-JS page:", JSON.stringify(result.allJs));
    result.allJs.act = await A.eval("__WP.actBuild(" + src + ")"); log("WaterAct built there:", JSON.stringify(result.allJs.act));
    result.allJs.build = await A.eval("__WP.costsBuild(" + src + ")"); log("the variants built:", JSON.stringify(result.allJs.build));
    if (result.allJs.build.ok) {
      const R = +(process.env.ROUNDS || 15);
      result.allJs.costs = await A.eval(`__WP.costs(${R}, 20)`);
      const C = result.allJs.costs;
      log(`the all-JS app's water step (waterPasses), median of every call: ${C.jsMedian} ms; each way, ${R} rounds of its own, 20 steps each:`);
      for (const [k, w] of Object.entries(C.ways)) log(`  ${k.padEnd(4)} ${w.name.padEnd(36)} median ${w.median.toFixed(3)} ms a step (min ${w.min.toFixed(3)}), ${w.ratio}x the all-JS app (its own calls' JS ${w.jsMedian}: ${w.ratioOwn}x); differs ${w.differs}`);
      // the profiles: by function and by line, of a (a statement a line) and of the action as the page builds it
      const lineProfile = async (way, label) => {
        await A.send("Profiler.start");
        const last = await A.eval(`__WP.profiledWay(${JSON.stringify(way)}, 16)`);
        const { profile: p } = await A.send("Profiler.stop");
        fs.writeFileSync(path.join(OUT, `allJs-${way}.cpuprofile`), JSON.stringify(p));
        const byIdP = new Map(p.nodes.map(n => [n.id, n])), parentP = new Map();
        for (const n of p.nodes) for (const c of n.children || []) parentP.set(c, n.id);
        const selfMs = new Map(); let tot = 0, gc = 0;
        for (let i = 0; i < p.samples.length; i++) { const dt = (p.timeDeltas[i + 1] ?? 0) / 1000, n = byIdP.get(p.samples[i]);
          if (n.callFrame.functionName === "(garbage collector)") gc += dt;
          let inside = false; for (let q = n.id; q !== undefined; q = parentP.get(q)) { const nm = byIdP.get(q).callFrame.functionName; if (nm === "waterSameWith") { inside = true; break; } }
          if (!inside) continue; tot += dt; selfMs.set(n.id, (selfMs.get(n.id) || 0) + dt); }
        await A.send("Debugger.enable");
        const srcs = {}; const textOf = async id => { if (srcs[id] === undefined) { try { srcs[id] = (await A.send("Debugger.getScriptSource", { scriptId: id })).scriptSource; } catch (e) { srcs[id] = ""; } } return srcs[id]; };
        const byFn = {}, byLine = {};
        for (const [id, ms] of selfMs) { const n = byIdP.get(id), cf = n.callFrame, s = cf.url ? "" : await textOf(cf.scriptId);
          const where = cf.url ? cf.url.replace(/^.*\//, "") : (s.length ? "eval " + s.length : "native");
          const fk = `${where} · ${cf.functionName || "(anonymous)"} @${cf.lineNumber + 1}:${cf.columnNumber + 1}`; byFn[fk] = (byFn[fk] || 0) + ms;
          const pt = n.positionTicks || [], all = pt.reduce((a, t) => a + t.ticks, 0);
          if (!cf.url && s.length && all) { const L = s.split("\n"); for (const t of pt) { const lk = `${where}:${t.line}`; byLine[lk] = byLine[lk] || { ms: 0, text: (L[t.line - 1] || "").trim().slice(0, 170) }; byLine[lk].ms += ms * t.ticks / all; } } }
        await A.send("Debugger.disable");
        const top = o => Object.entries(o).sort((a, b) => (b[1].ms ?? b[1]) - (a[1].ms ?? a[1]));
        log(`profile of ${label} (16 x 20 steps of waterSameWith; its JS passes in it too): ${tot.toFixed(1)} ms, collector ${gc.toFixed(1)}; the last: ${JSON.stringify(last)}`);
        for (const [k, v] of top(byFn).slice(0, 14)) log(`  ${v.toFixed(2).padStart(8)}  ${k}`);
        const lines = top(byLine).slice(0, 40);
        if (lines.length) { log(`  by line (${label}):`); for (const [k, v] of lines) log(`  ${v.ms.toFixed(2).padStart(8)}  ${k}  ${v.text}`); }
        return { totalMs: +tot.toFixed(1), collectorMs: +gc.toFixed(1), byFunction: Object.fromEntries(top(byFn).slice(0, 30).map(([k, v]) => [k, +v.toFixed(2)])),
          byLine: lines.map(([k, v]) => ({ at: k, ms: +v.ms.toFixed(2), text: v.text })) };
      };
      await A.send("Profiler.enable"); await A.send("Profiler.setSamplingInterval", { interval: 50 });
      result.allJs.profileLines = await lineProfile("L", "a, as compiled, a statement a line");
      result.allJs.profilePage = await lineProfile("page", "the action as the page builds it");
    }
    // ("close the speed gap") before and after on one machine: the same all-JS page, save and water on LIBAT_BEFORE's library
    // (the Hazel before the change), then on LIBAT's again; each the action as the page builds it and as compiled (a), in
    // rounds of their own
    const LIBAT_BEFORE = process.env.LIBAT_BEFORE || "";
    if (LIBAT_BEFORE) {
      result.pairs = [];
      for (const lib of [LIBAT_BEFORE, LIBAT, LIBAT_BEFORE, LIBAT]) {
        await A.send("Page.navigate", { url: BASE + "world/?test=ios&libat=" + encodeURIComponent(lib).replace(/%2F/g, "/") }); await new Promise(r => setTimeout(r, 1500));
        await A.until(READY, "the all-JS page on " + lib);
        await A.eval("(WorldTest.S.asking = true, true)");
        await A.eval(fs.readFileSync(new URL("./act-variants.js", import.meta.url), "utf8"));
        await A.eval(fs.readFileSync(new URL("./water-profile-page.js", import.meta.url), "utf8"));
        await A.eval(`(async () => { const T = WorldTest; T.S.asking = true; await T.loadText(${JSON.stringify(save)}, "the tour"); T.S.asking = true; return true; })()`);
        const st = await A.eval(`__WP.setWaterState(${JSON.stringify(wstate)})`);
        const libs = await A.eval("[...document.scripts].map(s => s.src).filter(s => /hazel-lib/.test(s))");
        const act = await A.eval("__WP.actBuild(" + src + ")"), b = await A.eval("__WP.costsBuild(" + src + ", ['a'])");
        if (!act.ok || !b.ok) { log("not built on", lib, JSON.stringify({ act, b })); continue; }
        const C = await A.eval(`__WP.costs(${+(process.env.ROUNDS || 15)}, 20)`);
        const pr = { lib, libs, rules: st.rules, wetFrom: st.wetFrom, js: C.jsMedian, page: C.ways.page.median, pageRatio: C.ways.page.ratio, a: C.ways.a.median, aRatio: C.ways.a.ratio, differs: C.ways.page.differs + C.ways.a.differs };
        result.pairs.push(pr);
        log(`on ${lib}: the all-JS app's water ${pr.js} ms a step; the action as the page builds it ${pr.page} (${pr.pageRatio}x), as compiled ${pr.a} (${pr.aRatio}x); differs ${pr.differs}; ${JSON.stringify(libs)}`);
      }
    }
  }
  if (A.console.length) log("console:", A.console.slice(0, 10).join(" | "));
  fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
  log("WATER-PROFILE " + JSON.stringify(result));
  C.close(); process.exit(0);
} catch (e) {
  log("FAILED:", e && e.stack || e);
  fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
  if (C) C.close(); process.exit(1);
}
