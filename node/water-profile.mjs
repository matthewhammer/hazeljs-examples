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
  if (A.console.length) log("console:", A.console.slice(0, 10).join(" | "));
  fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
  log("WATER-PROFILE " + JSON.stringify(result));
  C.close(); process.exit(0);
} catch (e) {
  log("FAILED:", e && e.stack || e);
  fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
  if (C) C.close(); process.exit(1);
}
