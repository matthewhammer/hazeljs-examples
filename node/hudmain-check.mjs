// node/hudmain-check.mjs (2026-12-03, ^ticket(947), 0.0.384): the HUD each frame, the page's hudJS (world/app.js, run here as it is,
// with its dispatcher hud and its table HMT) against world/draw/HudMain.hz's hud, built as the page builds it, over 3,000 made-up frames:
// the gnome or none (under the water, with gear or not), the rides had and on, Clover near or not, the banner new or old, the map on
// and its drawing due or not, things busy in the background, the tabs, the mount button there or not. What draws is the page's (here
// each logs what it was asked and answers made-up numbers): every call, its arguments and its order, every element's change, the
// canvas's settings and what is kept (S.hudLayout, S.minimap*, HUDB) the same. (0.0.385) And each frame the small pieces: a word
// popped up, the map toggled, an item's note (in the pause's box, or as the banner while the speed run goes or there is no box), its
// box closed: the words, the map's switch, the note, the banner, the keys let go, the box asked for, all the same.
//   node --stack-size=984 node/hudmain-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const SRC = grab(/  const HMT = [\s\S]*?hushTalk\(\); \} \};[^\n]*\n/) + fn("hud") + grab(/  const popWord = [^\n]*\n  const popWordJS = [^\n]*\n/)
  + grab(/  function toggleMap\(\) [^\n]*\n  function toggleMapJS\(\) [^\n]*\n/) + fn("powerNote");
const BODY = `const W = W0, log = W.log, HDH = { fn: W.HN }, hudHz = () => !!HDH.fn, S = W.S, HUDB = W.HUDB, BG = W.BG, TABS = W.TABS, cv = W.cv, ctx = W.ctx, $ = id => W.el(id);
  const document = { documentElement: { classList: { contains: c => (log.push(["fs?", c]), W.fsOn) } } };
  const hudWords = g => (log.push(["words", g === undefined ? "none" : g.x]), W.hw), hudStatus = (w, k, line) => (log.push(["status", w, k, line]), W.st);
  const cellWords = g => (log.push(["cellWords", g.x]), W.cw), hudCell = (w, k, cw, b) => (log.push(["cell", w, k, cw, b]), b + 31.5), hudAir = (k, b, a) => log.push(["air", k, b, a]);
  const hudNotes = (k, b, bl, tn) => (log.push(["notes", k, b, bl, tn]), b + 17.25), hudBanner = (w, h, k, now) => log.push(["banner", w, h, k, now]), minimap = () => log.push(["minimap"]);
  const hudMap = (w, k, now, gx, gy, fs) => log.push(["map", w, k, now, gx, gy, fs]), nearClover = () => (log.push(["nearClover"]), W.near), nextRide = () => (log.push(["nextRide"]), W.next);
  const words = W.words, keep = (k, v) => log.push(["keep", k, v]), ITEM = W.ITEM, BOT = W.BOT, pauser = () => W.pz, readNote = W.readNote, hushTalk = () => log.push(["hush"]);
  ${SRC}
  return { hud, popWord, toggleMap, powerNote };`;
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/HudMain.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "HudMain", text: mod }], tail: "(hud = HudMain.hud, popWord = HudMain.popWord, toggleMap = HudMain.toggleMap, powerNote = HudMain.powerNote)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled HudMain in", Date.now() - t0, "ms");
let q = 29; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const realNow = Date.now;
const elOf = (log, id) => { const e = { _a: {} }; for (const p of ["hidden", "textContent", "title"]) { let v = p === "hidden" ? true : ""; Object.defineProperty(e, p, { get: () => v, set: x => { log.push(["set", id, p, x]); v = x; } }); }
  e.getAttribute = a => (a in e._a ? e._a[a] : null); e.setAttribute = (a, v) => { log.push(["attr", id, a, v]); e._a[a] = v; }; return e; };
const run = HN => { q = 29; const log = [], out = [], els = {};
  const W = { log, HN, S: {}, HUDB: { y: 0, fpsTop: 0, fpsW: 0 }, BG: new Map(), TABS: { n: 1 }, cv: { width: 1200, height: 800 },
    ctx: { save() { log.push(["save"]); }, restore() { log.push(["restore"]); }, set textAlign(v) { log.push(["textAlign", v]); }, set textBaseline(v) { log.push(["textBaseline", v]); }, set font(v) { log.push(["font", v]); } },
    el: id => (id === "mount" && W.noMount ? null : els[id] || (els[id] = elOf(log, id))), words: [], BOT: { on: false }, readNote: () => log.push(["read"]),
    ITEM: { gem: { label: "💎 a gem", banner: "💎 A gem!" }, tail: { label: "🐈 the cat tail", banner: "🐈 The cat tail! R to fly" }, good: { label: "⛏️ the good digger", banner: "⛏️ The good digger!" } },
    pz: null };
  const P = new Function("W0", BODY)(W); let now = 1000, clock = 1.7e12, perf = 500;
  const realPerf = performance.now; try {
    Date.now = () => clock; performance.now = () => perf;
    for (let f = 0; f < 3000; f++) {
      now += 5 + pick(400); clock += 7 + pick(900); const S = W.S;
      for (const k of Object.keys(S)) if (!["minimapAt", "minimapT", "minimapDirty", "hudLayout"].includes(k)) delete S[k];
      if (rnd() < 0.9) S.g = { x: pick(800000), y: pick(200000), air: rnd() * 10 }; if (S.g && rnd() < 0.3) S.g.under = true; if (S.g && rnd() < 0.4) S.g.gear = rnd() < 0.5 ? 1 : 0;
      for (const r of ["ride", "carpet", "tail", "jelly"]) if (rnd() < 0.6) S[r] = { on: rnd() < 0.3, have: rnd() < 0.5 };
      if (rnd() < 0.5) S.banner = { t: now - pick(6000), text: "a banner" }; else if (rnd() < 0.5) S.banner = null;
      S.map = rnd() < 0.7; if (rnd() < 0.05) S.minimapAt = -1e9; if (rnd() < 0.1) delete S.minimapT; if (rnd() < 0.3) S.minimapDirty = rnd() < 0.5; else if (rnd() < 0.2) delete S.minimapDirty;
      S.frame = pick(100000); if (rnd() < 0.9) S.gems = pick(500);
      W.BG.clear(); for (let j = 0, n = pick(4); j < n; j++) W.BG.set("j" + j, { what: ["the rules", "the parts", "a world"][j % 3], t0: clock - pick(20000) });
      W.TABS.n = rnd() < 0.1 ? 1 : 1 + pick(3);   // (always a number in the page: 1 and the other tabs seen) W.cv.width = [700, 1200, 2400][pick(3)]; W.cv.height = [500, 800, 1600][pick(3)];
      W.near = rnd() < 0.4; W.next = ["clover", "carpet", "tail", "jelly"][pick(4)]; W.noMount = rnd() < 0.1; W.fsOn = rnd() < 0.3;
      W.hw = { line: "a line " + pick(9), hearts: "❤️".repeat(pick(6)), gems: "💎 " + pick(9), where: "🌿 on the land", place: rnd() < 0.5 ? "" : "Elmfold" };
      W.st = { y0: 10 + pick(20), tw: 300 + pick(400), n: 1 + pick(3), below: 60 + pick(80) }; W.cw = rnd() < 0.2 ? "" : "👣 underfoot: soil";
      log.length = 0; P.hud(now);
      out.push(JSON.stringify([log, S.hudLayout, S.minimapAt, S.minimapT, S.minimapDirty, W.HUDB]));
      // the small pieces
      perf += 1 + pick(50); log.length = 0; S.keys = { left: rnd() < 0.5, right: true, jump: false };
      P.popWord(["💎", "🪜", "too steep"][pick(3)], rnd() * 900, rnd() * 200); if (W.words.length > 5) W.words.shift();
      if (rnd() < 0.3) P.toggleMap();
      if (rnd() < 0.4) { W.BOT.on = rnd() < 0.3; W.pz = rnd() < 0.2 ? null : rnd() < 0.2 ? {} : { say: o => { log.push(["say", o.title, o.text, o.read === W.readNote, typeof o.close]); o.close(); } };
        const over = rnd() < 0.3 ? { label: "🐱 ten cat head gems", banner: "🐱 All ten!" } : null; P.powerNote(["gem", "tail", "good"][pick(3)], over); }
      out.push(JSON.stringify([log, W.words, S.map, S.banner, S.note, S.keys])); }
  } finally { Date.now = realNow; performance.now = realPerf; }
  return out; };
const A = run(null), B = run(J.value); let bad = 0, first = -1;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
if (bad) { const a = JSON.parse(A[first]), b = JSON.parse(B[first]); const k = a[0].findIndex((e, j) => JSON.stringify(e) !== JSON.stringify(b[0][j]));
  console.log("first differs at frame", first, "call", k, "\n JS ", JSON.stringify(k >= 0 ? a[0].slice(k, k + 3) : a.slice(1)), "\n HZ ", JSON.stringify(k >= 0 ? b[0].slice(k, k + 3) : b.slice(1))); }
const calls = A.reduce((n, s) => n + JSON.parse(s)[0].length, 0);
console.log("HUD each frame and its small pieces: 3000 frames,", calls, "calls and changes,", bad ? bad + " DIFFER" : "all the same");
process.exitCode = bad ? 1 : 0;
