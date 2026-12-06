// node/heropick-check.mjs (2026-12-05, ^ticket(949)): the heroes in the ⚙️ menu, the page's heroPickerJS (world/app.js, run here as it
// is) against world/page/Menus.hz's heroPicker, built as the page builds it, on made-up menus (heroes with and without their picture's
// canvas, a hero the page does not know, the hero chosen known or not, no menu at all): each painting, mark and click handler, then
// clicks on the buttons, every change (the hero, what is kept, the marks, the banner, the button let go) the same.
//   node --stack-size=984 node/heropick-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const a = app.indexOf("  function heroPickerJS("); if (a < 0) throw new Error("not in app.js: heroPickerJS");
const SRC = app.slice(a, app.indexOf("\n  }\n", a) + 5);
const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("page/Menus.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Menus", text: mod }], tail: "(menuOpen = Menus.menuOpen, menuPanel = Menus.menuPanel, heroPicker = Menus.heroPicker, codeView = Menus.codeView, hudPlace = Menus.hudPlace, hudBox = Menus.hudBox, fit = Menus.fit)" });
if (!J || !J.ok || !J.compiled || typeof J.value.heroPicker !== "function") { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled Menus in", Date.now() - t0, "ms");
let q = 41; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const HEROES = { dad: { name: "Dad" }, mom: { name: "Mom" }, kid: { name: "The Kid" }, cat: { name: "CAT" } };
const WHO = ["dad", "mom", "kid", "cat", "ghost"];
const list = xs => Object.assign([...xs], { item: i => xs[i] ?? null });
// (a made-up menu: its buttons, each with or without a canvas; every call on them logged)
const menu = (log, n) => { const bs = []; for (let i = 0; i < n; i++) { const who = WHO[pick(WHO.length)], id = "b" + i;
    const pc = rnd() < 0.8 ? { width: 40 + pick(20), height: 50 + pick(20), getContext: () => ({ clearRect: (...xs) => log.push(["clear", id, ...xs]) }) } : null;
    const b = { dataset: { hero: who }, querySelector: s => s === "canvas" ? pc : (() => { throw new Error("button " + s); })(), setAttribute: (k, v) => log.push(["attr", id, k, v]), blur: () => log.push(["blur", id]), onclick: null, _pc: pc, _id: id };
    pc && (pc._id = id); bs.push(b); }
  return { querySelectorAll: s => s === "button[data-hero]" ? list(bs) : (() => { throw new Error("box " + s); })(), _bs: bs }; };
const run = HN => { q = 41; const out = [];
  for (let round = 0; round < 300; round++) {
    const log = [], S = { hero: WHO[pick(WHO.length)] }, box = rnd() < 0.9 ? menu(log, 1 + pick(6)) : null, t = { now: 1000 * round };
    const gnome = (g, x, y, s, ...rest) => log.push(["gnome", +x.toFixed(3), +y.toFixed(3), +s.toFixed(3), rest[rest.length - 1]]);
    const keep = (k, v) => log.push(["keep", k, v]), document = { getElementById: id => id === "heroes" ? box : null };
    if (!HN) { const performance = { now: () => t.now }; new Function("S", "HEROES", "keep", "gnome", "document", "performance", SRC + "\nheroPickerJS();")(S, HEROES, keep, gnome, document, performance); }
    else HN.heroPicker({ s: S, el: id => document.getElementById(id), heroes: HEROES, keep, now: () => t.now,
      paintHero: (pc, who) => { const g2 = pc.getContext("2d"); g2.clearRect(0, 0, pc.width, pc.height); gnome(g2, pc.width / 2, pc.height * 0.64, pc.height * 0.46, 2, true, false, 0, false, false, true, false, null, who); } });
    // (then clicks, as a player makes them)
    if (box) for (let c = 0; c < 4; c++) { const b = box._bs[pick(box._bs.length)]; t.now += 17; log.push(["click", b._id]); if (typeof b.onclick === "function") b.onclick({ type: "click" }); else log.push(["no handler"]); }
    out.push(JSON.stringify([log, S.hero, S.banner || null])); }
  return out; };
const A = run(null), B = run(J.value); let bad = 0, first = -1;
for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
if (first >= 0) console.log("first differs at round", first, "\n JS ", A[first].slice(0, 900), "\n HZ ", B[first].slice(0, 900));
console.log("🦸 heroes: " + A.length + " menus, each painted, marked and clicked four times,", bad ? bad + " DIFFER" : "all the same");
// (and the code beside the game, codeViewJS against Menus.hz's codeView: its class, the HUD, the buttons, the divider, the drawing after)
const c0 = app.indexOf("  function codeViewJS("); if (c0 < 0) throw new Error("not in app.js: codeViewJS");
const CV = app.slice(c0, app.indexOf("\n  }\n", c0) + 5);
const runCV = HN => { q = 43; const out = [];
  for (let i = 0; i < 400; i++) { const log = [], on = rnd() < 0.5, ids = { "code-btn": rnd() < 0.8, "code-menu": rnd() < 0.8 };
    const ROOT = { classList: { toggle: (c, v) => log.push(["toggle", c, v]) } }, hudPlace = () => log.push(["hudPlace"]);
    const $ = id => ids[id] ? { setAttribute: (k, v) => log.push(["attr", id, k, v]) } : null, keepOD = globalThis.OracleDivider;
    if (rnd() < 0.5) globalThis.OracleDivider = { set: () => log.push(["divider"]) }; else delete globalThis.OracleDivider;
    try { if (!HN) new Function("ROOT", "hudPlace", "$", "setTimeout", CV + "\ncodeViewJS(" + on + ");")(ROOT, hudPlace, $, () => log.push(["later"]));
      else HN.codeView({ root: ROOT, hudPlace, el: $, later: () => log.push(["later"]) }, on); } finally { if (keepOD) globalThis.OracleDivider = keepOD; else delete globalThis.OracleDivider; }
    out.push(JSON.stringify(log)); }
  return out; };
{ const A2 = runCV(null), B2 = runCV(J.value); let bad2 = 0, f2 = -1; for (let i = 0; i < A2.length; i++) if (A2[i] !== B2[i]) { bad2++; if (f2 < 0) f2 = i; }
  if (f2 >= 0) console.log("code view: first differs at", f2, "\n JS ", A2[f2], "\n HZ ", B2[f2]);
  console.log("📜 code view: " + A2.length + " turns on and off,", bad2 ? bad2 + " DIFFER" : "all the same"); bad += bad2; }
// (and where the HUD sits, hudPlaceJS and hudBoxJS against Menus.hz's hudPlace and hudBox: moved home or into the code's header, its
// class, its box over the canvas; no HUD, no header, the page not the app, a narrow window)
const h0 = app.indexOf("  function hudPlaceJS("), h1 = app.indexOf("\n  }\n", app.indexOf("  function hudBoxJS(")) + 5; if (h0 < 0 || h1 < 5) throw new Error("not in app.js: hudPlaceJS, hudBoxJS");
const HP = app.slice(h0, h1);
const runHud = HN => { q = 47; const out = [];
  for (let i = 0; i < 500; i++) { const log = [], S = { dirty: false, hudCss: "was" };
    const cls = (name, set) => ({ contains: c => set.has(c), toggle: (c, v) => { log.push(["toggle", name, c, v]); if (v) set.add(c); else set.delete(c); } });
    const home = { id: "home", insertBefore: (x, ref) => { log.push(["insert", "home", ref && ref.id]); x.parentElement = home; } };
    const head = rnd() < 0.85 ? { id: "head", insertBefore: (x, ref) => { log.push(["insert", "head", ref && ref.id]); x.parentElement = head; } } : null;
    const hudSet = new Set(rnd() < 0.3 ? ["in-code"] : []), HUD = rnd() < 0.9 ? { id: "hud", parentElement: rnd() < 0.5 ? home : head, classList: cls("hud", hudSet),
      getBoundingClientRect: () => ({ left: 100 + pick(50), bottom: 40 + pick(30), width: rnd() < 0.2 ? 0 : 120 }) } : null;
    const rootSet = new Set([...(rnd() < 0.5 ? ["gw-code"] : []), ...(rnd() < 0.8 ? ["gw-app"] : [])]), ROOT = { classList: cls("root", rootSet) };
    const cv = { getBoundingClientRect: () => ({ left: 10 + pick(5), top: 20 + pick(5) }) }, document = { querySelector: s => s === ".gw-code-head" ? head : null };
    const $ = id => ({ id }); globalThis.innerWidth = rnd() < 0.5 ? 800 : 1200;
    const which = rnd() < 0.7 ? "place" : "box";
    if (!HN) new Function("document", "HUD", "HUD_HOME", "ROOT", "$", "cv", "S", HP + "\n" + (which === "place" ? "hudPlaceJS();" : "hudBoxJS();"))(document, HUD, home, ROOT, $, cv, S);
    else HN[which === "place" ? "hudPlace" : "hudBox"]({ s: S, doc: document, hud: HUD, hudHome: home, cv, root: ROOT, el: $ });
    out.push(JSON.stringify([which, log, S, HUD && HUD.parentElement && HUD.parentElement.id, [...hudSet]])); }
  return out; };
{ const A3 = runHud(null), B3 = runHud(J.value); let bad3 = 0, f3 = -1; for (let i = 0; i < A3.length; i++) if (A3[i] !== B3[i]) { bad3++; if (f3 < 0) f3 = i; }
  if (f3 >= 0) console.log("HUD: first differs at", f3, "\n JS ", A3[f3], "\n HZ ", B3[f3]);
  console.log("🧭 the HUD placed: " + A3.length + " times,", bad3 ? bad3 + " DIFFER" : "all the same"); bad += bad3; }
// (and the canvas fitted, fitJS against Menus.hz's fit: its pixels, the tile and the view set on the page, the HUD's box; sizes, pixel
// ratios, a tile fixed or not, a HUD's box or none; the tile by the page's own tileForJS)
const f0 = app.indexOf("  function fitJS("); if (f0 < 0) throw new Error("not in app.js: fitJS");
const FIT = app.slice(f0, app.indexOf("\n  }\n", f0) + 5), tf0 = app.indexOf("  const tileForJS = ");
if (tf0 < 0) throw new Error("not in app.js: tileForJS");
const TILEFOR = new Function(app.slice(tf0, app.indexOf("\n", tf0)) + "\nreturn tileForJS;")();
const runFit = HN => { q = 53; const out = [];
  for (let i = 0; i < 600; i++) { const log = [], cv = { width: rnd() < 0.3 ? 0 : 800, height: 450, getBoundingClientRect: () => r };
    const r = { width: 200 + pick(2400), height: 120 + pick(1500) }, win = { devicePixelRatio: [1, 1.5, 2, 3, undefined][pick(5)] };
    const S = { tileFix: rnd() < 0.2 ? 24 + pick(20) : undefined, hudCss: rnd() < 0.5 ? { left: pick(300), bottom: pick(200) } : null };
    const texCache = { clear: () => log.push(["texClear"]) }, TCAP = 56, tileFor = (w, h) => TILEFOR(w, h);
    let view;
    if (!HN) { view = new Function("cv", "window", "tileFor", "TCAP", "texCache", "S", "let T = 0, VW = 0, VH = 0;\n" + FIT + "\nfitJS(); return [T, VW, VH];")(cv, win, tileFor, TCAP, texCache, S); }
    else { const keep = globalThis.devicePixelRatio; if (win.devicePixelRatio === undefined) delete globalThis.devicePixelRatio; else globalThis.devicePixelRatio = win.devicePixelRatio;
      try { HN.fit({ s: S, cv, tcap: TCAP, tileFor, texClear: () => texCache.clear(), setView: (t, vw, vh) => { view = [t, vw, vh]; } }); } finally { if (keep === undefined) delete globalThis.devicePixelRatio; else globalThis.devicePixelRatio = keep; } }
    out.push(JSON.stringify([log, cv.width, cv.height, view, S.hudBox])); }
  return out; };
{ const A4 = runFit(null), B4 = runFit(J.value); let bad4 = 0, f4 = -1; for (let i = 0; i < A4.length; i++) if (A4[i] !== B4[i]) { bad4++; if (f4 < 0) f4 = i; }
  if (f4 >= 0) console.log("fit: first differs at", f4, "\n JS ", A4[f4], "\n HZ ", B4[f4]);
  console.log("🖼️ the canvas fitted: " + A4.length + " times,", bad4 ? bad4 + " DIFFER" : "all the same"); bad += bad4; }
process.exitCode = bad ? 1 : 0;
