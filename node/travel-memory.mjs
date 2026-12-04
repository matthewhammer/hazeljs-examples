// node/travel-memory.mjs (2026-12-04, ^ticket(965); Matthew's Firefox froze in the flying level: "hazel: NOT ready, compiled, threw:
// out of memory", and ten trips among the five levels under ?all=hazel crashed a Chrome tab on the laptop). In headless Chrome on
// the runner (never the laptop): Gnome world opened three ways (all JavaScript; all Hazel but the travel; all Hazel), the same
// trips made among the levels round after round, the heap read after a collection at each trip, and the page's errors; then, all
// Hazel, the world kept and the page loaded again as a live update does ("Bringing back your world"), its heap read too. It
// fails only when a page crashes or stops; the numbers are for reading (travel-memory/result.json, the log).
//   node node/travel-memory.mjs <base url> [out dir] [rounds]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";

const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "travel-memory", ROUNDS = +(process.argv[4] || 5);
fs.mkdirSync(OUT, { recursive: true });
const LOG = [], log = (...a) => { const l = a.join(" "); LOG.push(l); console.log(l); fs.writeFileSync(path.join(OUT, "log.txt"), LOG.join("\n") + "\n"); };
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok)";
const TRIPS = ["2", "3", "1", "4", "5", "2", "1", "3", "2", "1"];
const WAYS = [["all JavaScript", "all=js"], ["all Hazel, travel in JavaScript", "all=hazel&travel=js"], ["all Hazel", "all=hazel"]];
const result = { rounds: ROUNDS, trips: TRIPS, ways: {} };
let failed = false;

const C = await chrome();
const heapOf = async p => { await p.send("HeapProfiler.collectGarbage").catch(() => {}); const h = await p.send("Runtime.getHeapUsage"); return Math.round(h.usedSize / 1e5) / 10; };
const STATE = "JSON.stringify({ level: WorldTest.S.level, away: Object.keys(WorldTest.S.away || {}), off: WorldTest.S.hazelOff || null, ok: !!(WorldTest.S.built && WorldTest.S.built.ok), errs: (window.__errs || []).slice(-3) })";
const CATCH = "window.__errs = window.__errs || []; window.addEventListener('error', e => window.__errs.push(String(e.message).slice(0, 160))); window.addEventListener('unhandledrejection', e => window.__errs.push('rejection: ' + String(e.reason && e.reason.message || e.reason).slice(0, 160))); 1";

for (const [name, q] of WAYS) {
  log(`== ${name} (?${q})`);
  const R = result.ways[name] = { heap: [], states: [], crashed: null };
  let p;
  try {
    p = await C.open(BASE + "world/?test=1", name);
    await p.send("HeapProfiler.enable").catch(() => {});
    await p.send("Page.navigate", { url: BASE + "world/?test=1&seed=7&" + q });   // (cdp.mjs's /json/new loses what follows an &)
    await new Promise(r => setTimeout(r, 1500));
    await p.until(READY, "the world made");
    await p.eval(CATCH);
    R.heap.push(["start", await heapOf(p)]); log(`  start: ${R.heap[0][1]} MB`);
    for (let r = 0; r < ROUNDS; r++) {
      for (const to of TRIPS) {
        const st = JSON.parse(await p.eval(`(() => { try { WorldTest.travel(${JSON.stringify(to)}); WorldTest.S.note = null; WorldTest.tick(10); } catch (e) { (window.__errs = window.__errs || []).push('travel: ' + String(e && e.message || e).slice(0, 160)); } return ${STATE}; })()`));
        R.states.push(st);
        if (!st.ok) { log(`  round ${r + 1}, to ${to}: rules not ready`, JSON.stringify(st)); failed = true; }
      }
      const mb = await heapOf(p); R.heap.push([`round ${r + 1}`, mb]);
      const st = R.states[R.states.length - 1];
      log(`  round ${r + 1}: ${mb} MB · in ${st.level}, kept ${st.away.join(",") || "none"}${st.off ? " · Hazel stopped: " + st.off.why : ""}${st.errs.length ? " · errors: " + st.errs.join(" | ") : ""}`);
    }
    if (q === "all=hazel") {   // (the world kept, and the page loaded again, as a live update's Switch does)
      await p.eval("(async () => { if (WorldTest.keepWorld) await WorldTest.keepWorld(); return 1; })()").catch(() => {});
      await p.send("Page.reload", { ignoreCache: false });
      await new Promise(r => setTimeout(r, 1500));
      await p.until(READY, "the world made again", 240000);
      await new Promise(r => setTimeout(r, 4000));
      const mb = await heapOf(p); R.heap.push(["after a reload", mb]); log(`  after a reload: ${mb} MB · ${await p.eval(STATE)}`);
    }
  } catch (e) {
    R.crashed = String(e && e.message || e).slice(0, 300); failed = true;
    log(`  STOPPED: ${R.crashed}`);
  }
  fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
  try { await p.close(); } catch (_) {}
}
try { C.close(); } catch (_) {}
log(failed ? "TRAVEL-MEMORY: a page stopped or its rules failed (above)" : "TRAVEL-MEMORY: every way ran its rounds");
process.exit(failed ? 1 : 0);
