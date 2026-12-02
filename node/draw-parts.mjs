// node/draw-parts.mjs (2026-12-02; Matthew, watching a speed run dig: "drawing seems especially expensive now ... by itself, it's
// over our 16.7ms budget ... is it caused by digging animations, or something else? moving to Hazel for drawing?", then "when I
// choose 'all JS' in settings, the drawing cost drops to a very low level"). For a GitHub runner, NOT the laptop: headless Chrome
// over its DevTools protocol (cdp.mjs). His own save (node/saves/dig-54195.json: every gem and thing found, the run digging), its
// speed run played the same way under each ⚖️ balance (all JavaScript, the mixture, most Hazel), each drawing part timed with the
// GPU's work finished before each part (PERF.flush), and the page's thread sampled: which parts cost more in Hazel, and where in them.
//   node node/draw-parts.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "draw-parts";
const RUN_MS = +(process.env.RUN_MS || 90000), SAMPLE_US = 500;
const SETUPS = [{ name: "all-js", q: "&all=js" }, { name: "mix", q: "&all=mix" }, { name: "most-hazel", q: "&all=hazel" }].filter(U => !process.env.ONLY || process.env.ONLY.split(",").includes(U.name));
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
const lines = [], log = (...a) => { const s = a.join(" "); console.log(s); lines.push(s); };
const q = (xs, p) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1) + 0.5))]; };
const f1 = x => (+x).toFixed(1);
const SAVE = fs.readFileSync(new URL("saves/dig-54195.json", import.meta.url), "utf8");
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && WorldTest.bot)";
const nameOf = n => { const cf = n.callFrame; return `${cf.functionName || "(anonymous)"} ${cf.url ? cf.url.replace(/^.*\//, "").replace(/\?.*$/, "") + ":" + (cf.lineNumber + 1) : cf.scriptId && cf.scriptId !== "0" ? "(compiled Hazel)" : "(native)"}`; };
const result = {};
const C = await chrome();
let code = 0;
for (const U of SETUPS) {
  try {
    const p = await C.open("about:blank", U.name);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
    await p.send("Page.navigate", { url: BASE + "world/?test=1" + U.q });
    const t0 = Date.now(); for (;;) { let ok = false; try { ok = await p.eval(READY); } catch (e) { /* navigating */ } if (ok) break; if (Date.now() - t0 > 300000) throw new Error("not ready after 300 s"); await sleep(500); }
    // (the Hazel parts chosen built: each holder's fn, or its error, before the run)
    await sleep(8000);
    await p.eval(`WorldTest.loadText(${JSON.stringify(SAVE)}, "dig-54195.json").then(() => true)`);
    await sleep(3000);
    const info = await p.eval(`(() => { const T = WorldTest, S = T.S; S.asking = false; S.menu = false; T.PERF.on = true; T.PERF.flush = false; T.CANVAS.by = {}; const cv = document.getElementById("world");
      return { canvas: cv.width + "×" + cv.height, tile: T.tile ? T.tile() : 0, found: S.found, level: S.level, share: (document.querySelector("#balance-only") || {}).textContent || "" }; })()`);
    log(`== ${U.name}: canvas ${info.canvas}, a tile ${info.tile} px, gems found ${info.found}`);
    await p.send("Profiler.enable"); await p.send("Profiler.setSamplingInterval", { interval: SAMPLE_US }); await p.send("Profiler.start");
    await p.eval(`(() => { const T = WorldTest; T.PERF.rec = []; T.bot(true); return T.BOT.on; })()`);
    // (Matthew: "oh, maybe a memory leak"; "restarting the page helped") the pictures kept, every 5 s of the run: how many pixels, made, let go
    const mem = []; for (let t = 0; t < RUN_MS; t += 5000) { await sleep(5000); mem.push(await p.eval(`(() => { const C = WorldTest.CANVAS; return { s: ${t / 1000 + 5}, mpx: +(C.px / 1e6).toFixed(2), made: C.made, freed: C.freed, reused: C.reused || 0 }; })()`)); }
    log(`  pictures kept (Mpx) every 5 s: ` + mem.map(m => m.mpx).join(" ") + `; made ${mem[mem.length - 1].made}, given again ${mem[mem.length - 1].reused}, let go ${mem[mem.length - 1].freed}`);
    const by = await p.eval(`JSON.stringify(Object.entries(WorldTest.CANVAS.by).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => [k.replace(/^at /, "").replace(/ \\(.*\\/world\\//, " ("), +(v / 1e6).toFixed(2)]))`);
    log(`  who keeps them (Mpx): ` + JSON.parse(by).map(([k, v]) => `${k} ${v}`).join(" · "));
    const R = await p.eval(`(() => { const T = WorldTest; const rec = T.PERF.rec; T.PERF.rec = null; T.bot(false); return { rec, phase: T.BOT.phase, dug: T.S.g ? T.S.g.x : 0 }; })()`);
    const P = (await p.send("Profiler.stop")).profile; p.ws.close();
    const rec = R.rec.filter(r => r.draw > 0), draws = rec.map(r => r.draw), gaps = rec.map(r => r.gap).filter(x => x > 0);
    const parts = {}; for (const r of rec) for (const [k, v] of Object.entries(r.dparts || {})) (parts[k] = parts[k] || []).push(v);
    const med = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, q(v.concat(Array(rec.length - v.length).fill(0)), 0.5)]).sort((a, b) => b[1] - a[1]));
    const steps = rec.map(r => r.ticks || 0), slow = gaps.filter(g => g > 100);
    log(`  frame gaps: p90 ${f1(q(gaps, 0.9))}, p99 ${f1(q(gaps, 0.99))}, worst ${f1(Math.max(...gaps))} ms; over 100 ms: ${slow.length} (${f1(slow.reduce((a, b) => a + b, 0) / 1000)} s in all); the steps a frame: median ${f1(q(steps, 0.5))} ms, p99 ${f1(q(steps, 0.99))}; the run at the end: ${R.phase || "-"}`);
    log(`  ${rec.length} frames; frame gap median ${f1(q(gaps, 0.5))} ms; drawing median ${f1(q(draws, 0.5))} ms, p90 ${f1(q(draws, 0.9))}`);
    log(`  drawing parts, median ms a frame: ` + Object.entries(med).filter(([, v]) => v >= 0.1).map(([k, v]) => `${k} ${f1(v)}`).join(" · "));
    const byId = new Map(P.nodes.map(n => [n.id, n])), self = new Map(); let total = 0;
    for (let i = 0; i < P.samples.length; i++) { const n = byId.get(P.samples[i]), dt = (P.timeDeltas[i + 1] || SAMPLE_US) / 1000; if (n.callFrame.functionName === "(idle)") continue; const k = nameOf(n); self.set(k, (self.get(k) || 0) + dt); total += dt; }
    const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 25);
    log(`  the page's thread (${f1(total / 1000)} s busy), top functions by self time: ` + top.map(([k, v]) => `${k} ${f1(100 * v / total)}%`).join(" · "));
    result[U.name] = { mem, by: JSON.parse(by), info, frames: rec.length, gapMedian: q(gaps, 0.5), drawMedian: q(draws, 0.5), drawP90: q(draws, 0.9), parts: med, top };
  } catch (e) { log(`${U.name}: FAILED: ` + (e && e.stack || e)); code = 1; }
}
// the parts side by side
const names = [...new Set(Object.values(result).flatMap(r => Object.keys(r.parts)))];
const rows = names.map(k => [k, ...SETUPS.map(U => result[U.name] ? result[U.name].parts[k] || 0 : 0)]).sort((a, b) => b[3] - b[1] - (a[3] - a[1]));
log(`\n== each part, median ms a frame: ` + SETUPS.map(U => U.name).join(" / "));
for (const [k, ...v] of rows) if (Math.max(...v) >= 0.1) log(`  ${k.padEnd(14)} ${v.map(x => f1(x).padStart(6)).join(" ")}`);
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1)); fs.writeFileSync(path.join(OUT, "log.txt"), lines.join("\n") + "\n");
C.close(); process.exit(code);
