// node/levelruns-page.mjs (2026-12-05, ^ticket(963); Matthew, 2026-12-04: "an extended speed run bot that goes through all levels and
// collects all collectables ... One for each level now"). For a GitHub runner, NOT the laptop: headless Chrome (cdp.mjs).
// Each level's own run (✈️ fly, 🐱 cat, 💭 dream 1, 💭 dream 2) played whole in the page, twice: with the page's JavaScript (?all=js)
// and with Hazel's (?all=hazel, the level runs being step/LevelRun.hz and LevelWalk.hz). The page's own frames stopped and its clock
// tied to the steps (a sixtieth of a second each), so a run is the same however fast the runner. For each: what it took of each
// kind, its time, and every thing it passed by, with the tiles around it ('#' ground, '~' water, '.' air, '@' the thing, 'g' where
// the gnome gave it up) and, for a ring, the ring as placed (its group's column, hidden or not); the gnome's way to it, every half
// second. Fails if a run never ends or does not start, or Hazel's run part is not built; two ways that take different numbers are noted.
//   node node/levelruns-page.mjs <base url> [out dir]     (the site served at the base url: python3 -m http.server)
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";

const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "levelruns-page";
const KINDS = (process.env.KINDS || "fly,cat,dream1,dream2").split(","), WAYS = (process.env.WAYS || "js,hazel").split(",");
// (^ticket(963), the hunt for what makes a run differ from one runner to the next) a way named js2 or hazel2 is the same page again;
// DET=kind:from:to fingerprints the world at every step of that run between those of its frames, and the ways are compared in pairs
const allOf = w => w.replace(/[0-9]+$/, "");
const DET = process.env.DET ? (([kind, a, b]) => ({ kind, a: +a, b: +b }))(process.env.DET.split(":")) : null;
const LEVELS = { fly: "2", cat: "3", dream1: "4", dream2: "5" };   // (the page's LEVEL_RUNS)
const MAX_FRAMES = 60 * 60 * 15;   // (fifteen minutes of the game's time: the first runs took under four)
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const logLines = [], log = (...a) => { const s = a.join(" "); console.log(s); logLines.push(s); };
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && WorldTest.steps && WorldTest.LRUN)";

// (in the page, once: its frames stopped, its clock the steps'; a recorder of the gnome's way to each target)
const SETUP = `(() => { const T = WorldTest, S = T.S; window.__det = ${JSON.stringify(DET)};
  window.__fp = () => { const S = WorldTest.S, L = WorldTest.LRUN, prim = o => { const r = {}; if (o) for (const k in o) { const v = o[k]; if (v === null || (typeof v !== "object" && typeof v !== "function")) r[k] = v; } return r; };
    const len = k => Array.isArray(S[k]) ? S[k].length : -1;
    const sp = prim(S); delete sp.minimapT; return { f: L.frames, S: sp, g: prim(S.g), carpet: prim(S.carpet), keys: { ...S.keys }, cam: prim(S.cam), lr: prim(L), n: { parts: len("parts"), confetti: len("confetti"), birds: len("birds"), smoke: len("smoke"), leaves: len("leaves"), beams: len("beams"), words: len("words") } }; }; S.asking = true; S.simFrames = true;   /* (the page's own frames stopped: with S.asking alone it still drew each frame, easing the camera, near which the creatures step, so a run varied with the runner, as node/world-speedrun.mjs found) */
  window.__realNow = window.__realNow || performance.now.bind(performance); performance.now = () => S.frame * (1000 / 60);
  const R = T.holders().runbot; return { runbot: R ? R.mode + (R.fn ? " built" : " not built") + (R.err ? " " + R.err : "") : "none", version: (document.querySelector('meta[name=version]') || {}).content || "" }; })()`;
const START = kind => `(() => { const show = x => Array.isArray(x) ? "[" + x.map(show).join(", ") + "]" : x && typeof x === "object" ? (x.c !== undefined ? JSON.stringify(String(x.c)) : String(x)) : JSON.stringify(x);
  try { const T = WorldTest, S = T.S, L = T.LRUN, lv = ${JSON.stringify(LEVELS[kind])};
  S.jumpBoost = 0;
  /* (the clock and the weather each run starts from, as node/world-speedrun.mjs sets them: the page's own frames ran a different number of
     times on each runner before they were stopped, and the wind, which blows the carpet, the rain and the smoke go by the frame) */
  Object.assign(S, { frame: 0, damAt: 0, rain: 0, rainAt: 0, windNow: 0.2, leaves: [], smoke: [], parts: [], confetti: [], beams: [] }); S.wind = undefined;
  T.freshLevel(lv); S.asking = true; T.levelRunStart(${JSON.stringify(kind)}); window.__way = {}; window.__trace = []; window.__detLog = []; window.__t0 = __realNow();
  return { on: L.on, level: S.level, total: L.total }; } catch (e) { return { on: false, err: "at the start: " + show(e) + " " + String(e && e.stack || "").split("\\n").slice(0, 8).join(" | ") }; } })()`;
// (n steps, one at a time: the gnome's place every 30 frames, kept by the target it is after)
const STEP = n => `(() => { const T = WorldTest, S = T.S, L = T.LRUN; let k = 0;
  for (; k < ${n} && L.on; k++) { try { T.steps(1, true); } catch (e) {
      const show = x => Array.isArray(x) ? "[" + x.map(show).join(", ") + "]" : x && typeof x === "object" ? (x.c !== undefined ? JSON.stringify(String(x.c)) : String(x)) : JSON.stringify(x);
      return { k, on: L.on, err: show(e) + " " + String(e && e.stack || "").split("\\n").slice(0, 6).join(" | "), frames: L.frames, cur: L.cur && L.cur.key, g: [S.g.x / 1000, S.g.y / 1000] }; } if (L.cur && S.frame % 30 === 0) { const w = __way[L.cur.key] || (__way[L.cur.key] = []); if (w.length < 80) w.push([+(S.g.x / 1000).toFixed(2), +(S.g.y / 1000).toFixed(2)]); }
    if (window.__det && L.kind === __det.kind && L.frames >= __det.a && L.frames <= __det.b) __detLog.push(__fp());
    if (L.frames % 30 === 0 && __trace.length < 4000) __trace.push([L.frames, S.g.x, S.g.y, L.cur ? L.cur.key : "", L.walk ? 1 : 0, Object.keys(S.keys).filter(q => S.keys[q]).join("")]); }
  return { k, on: L.on, frames: L.frames, banner: S.banner && S.banner.text }; })()`;
// (the run's end: its result, and each thing passed by with the tiles around it)
const END = `(() => { const T = WorldTest, S = T.S, L = T.LRUN, r = L.result || null, mat = T.mat, wat = T.wat, WW = T.WW, WH = T.WH;
  const tiles = (x, y, fx, fy) => { const out = []; for (let rr = Math.floor(y) - 6; rr <= Math.floor(y) + 6; rr++) { let s = ""; for (let c = Math.floor(x) - 10; c <= Math.floor(x) + 10; c++) {
      if (c === Math.floor(x) && rr === Math.floor(y)) s += "@"; else if (fx != null && c === Math.floor(fx) && rr === Math.floor(fy)) s += "g";
      else if (c < 0 || c >= WW || rr < 0 || rr >= WH) s += " "; else { const i = rr * WW + c; s += mat[i] ? "#" : wat[i] >= 0.5 ? "~" : "."; } }
    out.push(String(rr).padStart(4) + " " + s); } return out; };
  const rings = (T.rings() || {}).list || [];
  const missed = (r ? r.missed : L.missed || []).map(M => { const o = { ...M, tiles: tiles(M.x, M.y, M.from && M.from[0], M.from && M.from[1]) };
    if (M.what === "ring") { const q = rings.reduce((a, b) => Math.hypot(b.x - M.x, b.y - M.y) < Math.hypot(a.x - M.x, a.y - M.y) ? b : a, rings[0]);
      if (q) o.ring = { c: q.c, i: q.i, n: q.n, base: q.base, x: +q.x.toFixed(2), y: +q.y.toFixed(2), hidden: q.hidden, taken: q.taken }; }
    const key = Object.keys(__way).find(k => true && __way[k].length && Math.hypot(__way[k][__way[k].length - 1][0] - M.from[0], __way[k][__way[k].length - 1][1] - M.from[1] - 0.5) < 3);
    if (key) o.way = __way[key]; return o; });
  return { result: r && { kind: r.kind, got: r.got, frames: r.frames, secs: r.secs }, total: L.total, missed, banner: S.banner && S.banner.text, level: S.level, wallMs: Math.round(__realNow() - __t0),
    boost: S.jumpBoost | 0, trace: __trace, det: window.__detLog || [],
    stuck: L.on ? { cur: L.cur, g: [+(S.g.x / 1000).toFixed(2), +(S.g.y / 1000).toFixed(2)], still: L.still, best: +(+L.best).toFixed(2), age: L.age, climb: L.climb, walk: !!L.walk, tiles: tiles(S.g.x / 1000, S.g.y / 1000 - 0.5), carpet: S.carpet && { on: S.carpet.on, vx: S.carpet.vx, vy: S.carpet.vy }, gs: { ground: S.g.ground, climb: S.g.climb, swim: S.g.swim, under: S.g.under, vx: S.g.vx, vy: S.g.vy }, left: (() => { try { return T.levelRunTargets(L.kind).length; } catch (e) { return "threw"; } })(), keys: Object.keys(S.keys).filter(q => S.keys[q]).join("") } : null }; })()`;

const fail = [], results = {};
let C = null;
try {
  C = await chrome();
  for (const way of WAYS) {
    const p = await C.open(BASE + "world/?test=1", way);
    await p.send("Page.navigate", { url: BASE + `world/?test=1&all=${allOf(way)}` });   // (cdp.mjs's /json/new loses what follows an &)
    await sleep(1500);
    await p.until(READY, `${way}: the rules built and the world made`, 300000);
    if (allOf(way) === "hazel") await p.until("(() => { const R = WorldTest.holders().runbot; return !R || R.mode === 'js' || !!R.fn || !!R.err; })()", "the run part built", 300000);
    const info = await p.eval(SETUP);
    log(`${way}: ${await p.eval("location.search")}; version ${info.version}; the run part: ${info.runbot}`);
    if (allOf(way) === "hazel" && !/built/.test(info.runbot)) fail.push(`hazel: the run part is not Hazel's (${info.runbot})`);
    results[way] = {};
    for (const kind of KINDS) { try {
      const st = await p.eval(START(kind));
      if (!st.on) { fail.push(`${way} ${kind}: the run did not start${st.err ? ": " + st.err : ""}`); log(`${way} ${kind}: did not start ${st.err || ""}`); continue; }
      let frames = 0, last = null;
      while (frames < MAX_FRAMES) { last = await p.eval(STEP(1200)); frames += last.k; if (last.err) throw new Error(`thrown in the page at frame ${last.frames}, after ${last.cur} at ${JSON.stringify(last.g)}: ${last.err}`); if (!last.on) break; }
      const end = await p.eval(END); results[way][kind] = end;
      const got = end.result ? Object.entries(end.result.got).map(([k, n]) => `${n}/${end.total[k]} ${k}`).join(", ") : "no result";
      log(`${way} ${kind}: ${last.on ? "NOT DONE after " + frames + " frames" : "done"}; ${got}; ${end.result ? end.result.frames + " frames (" + end.result.secs.toFixed(0) + " s of the game)" : ""}; ${(end.wallMs / 1000).toFixed(1)} s on the runner; "${end.banner}"`);
      if (last.on) { fail.push(`${way} ${kind}: not done in ${MAX_FRAMES} frames`); { const { tiles: tt, ...rest } = end.stuck || {}; log(`  stuck: ${JSON.stringify(rest)}`); for (const t of tt || []) log("    " + t); }
        // (where the gnome first went far under the land: the trace up to it)
        const i = end.trace.findIndex(x => x[2] / 1000 > 128); if (i >= 0) for (const x of end.trace.slice(Math.max(0, i - 12), i + 3)) log(`    ${JSON.stringify(x)}`); }
      for (const M of end.missed) {
        log(`  passed by: ${M.what} at (${M.x}, ${M.y}), given up from (${M.from})${M.buried ? ", buried" : ""}${M.ring ? `; the ring: group at column ${M.ring.c}, ${M.ring.i + 1} of ${M.ring.n}, at (${M.ring.x}, ${M.ring.y}), ${M.ring.hidden ? "hidden" : "shown"}` : ""}`);
        for (const t of M.tiles) log("    " + t);
        if (M.way) log("    the way to it: " + M.way.map(([x, y]) => `(${x},${y})`).join(" "));
      }
    } catch (e) { fail.push(`${way} ${kind}: ${String(e && e.message || e).split("\n").slice(0, 4).join(" | ")}`); log(`${way} ${kind}: FAILED ${String(e && e.message || e).split("\n")[0]}`); } }
    await p.close?.();
  }
  for (const kind of KINDS) { const a = results.js && results.js[kind], b = results.hazel && results.hazel[kind];
    if (a && b && JSON.stringify(a.result && a.result.got) !== JSON.stringify(b.result && b.result.got)) log(`note: ${kind}: JavaScript took ${JSON.stringify(a.result && a.result.got)}, Hazel ${JSON.stringify(b.result && b.result.got)}`);
    // (the first point where the two ways part: the gnome's place, its target, walking or not, the keys held, every 30 frames)
    if (a && b && a.trace && b.trace) { const i = a.trace.findIndex((x, k) => JSON.stringify(x) !== JSON.stringify(b.trace[k]));
      if (i < 0) log(`${kind}: the two ways the same at all ${a.trace.length} points of the trace`);
      else log(`${kind}: the two ways part at frame ${a.trace[i] ? a.trace[i][0] : "?"}:\n    before JS ${JSON.stringify(a.trace[i - 1])} HZ ${JSON.stringify(b.trace[i - 1])}\n    then   JS ${JSON.stringify(a.trace[i])} HZ ${JSON.stringify(b.trace[i])}`); } }
  // (DET: each pair of ways, the first step they part at and what differs there)
  if (DET) for (let i = 0; i + 1 < WAYS.length; i += 2) { const A = results[WAYS[i]] && results[WAYS[i]][DET.kind], B = results[WAYS[i + 1]] && results[WAYS[i + 1]][DET.kind];
    if (!A || !B) { log(`det ${WAYS[i]}/${WAYS[i + 1]}: a run missing`); continue; }
    const flat = (o, p = "", out = {}) => { for (const [k, v] of Object.entries(o || {})) { if (v && typeof v === "object") flat(v, p + k + ".", out); else out[p + k] = v; } return out; };
    const n = Math.min(A.det.length, B.det.length); let at = -1; for (let j = 0; j < n; j++) if (JSON.stringify(A.det[j]) !== JSON.stringify(B.det[j])) { at = j; break; }
    if (at < 0) { log(`det ${WAYS[i]}/${WAYS[i + 1]} ${DET.kind}: the same at all ${n} steps fingerprinted (${A.det.length}, ${B.det.length})`); continue; }
    const fa = flat(A.det[at]), fb = flat(B.det[at]), keys = [...new Set([...Object.keys(fa), ...Object.keys(fb)])].filter(q => JSON.stringify(fa[q]) !== JSON.stringify(fb[q]));
    log(`det ${WAYS[i]}/${WAYS[i + 1]} ${DET.kind}: part at its frame ${A.det[at].f} (step ${at} of the window); differing: ` + keys.slice(0, 40).map(q => `${q} ${JSON.stringify(fa[q])} vs ${JSON.stringify(fb[q])}`).join("; "));
    if (at > 0) { const pa = flat(A.det[at - 1]); log(`  the step before, the same: g ${pa["g.x"]},${pa["g.y"]} carpet ${pa["carpet.vx"]},${pa["carpet.vy"]} keys ${Object.keys(pa).filter(q => q.startsWith("keys.") && pa[q]).join(",")}`); } }
} catch (e) {
  fail.push("the check itself failed: " + (e && e.stack || e));
}
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), logLines.join("\n") + "\n");
if (C) C.close();
if (fail.length) { log("FAILED:"); for (const f of fail) log("  " + f); fs.writeFileSync(path.join(OUT, "log.txt"), logLines.join("\n") + "\n"); process.exit(1); }
log("passed"); fs.writeFileSync(path.join(OUT, "log.txt"), logLines.join("\n") + "\n"); process.exit(0);
