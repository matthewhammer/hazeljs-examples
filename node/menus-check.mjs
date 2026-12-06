// node/menus-check.mjs (2026-12-03, ^ticket(947), 0.0.385): the ⚙️ menu, the page's menuPanelJS and menuOpenJS (world/app.js, run here as
// they are, with their dispatchers and their table MNT) against world/page/Menus.hz's menuPanel and menuOpen, built as the page builds
// them, on a made-up menu (its panels, one without a name; its tabs; ⚙️ Advanced's details there or not; no menu at all): 1,500 steps of
// opening (a panel asked for, none, one that is not there), closing and choosing a panel, every change to the page (what is shown, which
// tab is selected and focused, the ☰ button, the keys let go, the pad, the panel kept) the same.
//   node --stack-size=984 node/menus-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const a = app.indexOf("  let menuLast = kept("), b = app.indexOf("\n  }\n", app.indexOf("  function menuOpenJS(")) + 5;
if (a < 0 || b < 5) throw new Error("not in app.js: the menu");
const SRC = app.slice(a, b);
const BODY = `const W = W0, log = W.log, S = W.S, MENU = W.menu, document = W.doc, KEYH = W.KEYH, $ = id => W.el(id);
  const kept = (k, v) => v, keep = (k, v) => log.push(["keep", k, v]), padLetGo = () => log.push(["padLetGo"]);
  const HEROES = {}, gnome = () => {}, ROOT = {}, TCAP = 56;   // (2026-12-05: MNT lends the heroes' painting and the code view's root too, ^ticket(949); node/heropick-check.mjs checks that)
  ${SRC}
  return { menuOpen, menuPanel, last: () => menuLast };`;
const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("page/Menus.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Menus", text: mod }], tail: "(menuOpen = Menus.menuOpen, menuPanel = Menus.menuPanel)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled Menus in", Date.now() - t0, "ms");
let q = 37; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rnd() * n);
const NAMES = ["play", "advanced", "heroes", "sound", "about"];
const list = xs => Object.assign([...xs], { item: i => xs[i] ?? null });
const el = (log, id, ds) => { const e = { id, dataset: ds || {}, _a: {} }; for (const p of ["hidden", "open"]) { let v = p === "hidden"; Object.defineProperty(e, p, { get: () => v, set: x => { log.push(["set", id, p, x]); v = x; } }); }
  e.setAttribute = (k, v) => { log.push(["attr", id, k, v]); e._a[k] = String(v); }; e.getAttribute = k => (k in e._a ? e._a[k] : null); e.focus = o => log.push(["focus", id, JSON.stringify(o)]); return e; };
const run = (HN, withMenu) => { q = 37; const log = [], out = [];
  const panels = [...NAMES.map(n => el(log, "panel:" + n, { panel: n })), el(log, "panel:nameless", {})], tabs = NAMES.map(n => el(log, "tab:" + n, { panel: n }));
  const val = s => (s.match(/=["']([^"']*)["']/) || [])[1];
  const menu = withMenu ? Object.assign(el(log, "menu"), {
    querySelector: s => s.startsWith(".gw-panel[data-panel=") ? panels.find(p => p.dataset.panel === val(s)) || null : s.startsWith(".gw-menu-tabs [aria-selected=") ? tabs.find(t => t._a["aria-selected"] === val(s)) || null : (() => { throw new Error("selector " + s); })(),
    querySelectorAll: s => s === ".gw-menu-tabs [data-panel]" ? list(tabs) : s === ".gw-panel" ? list(panels) : (() => { throw new Error("selectors " + s); })() }) : null;
  const details = el(log, "details"), btn = el(log, "menu-btn"), W = { log, S: { keys: {}, menu: false }, menu, KEYH: { installed: !!HN, fn: HN }, el: id => (id === "menu-btn" ? btn : null) };
  W.doc = { querySelector: s => s === "#advanced > details" ? (W.noDetails ? null : details) : (() => { throw new Error("doc " + s); })() };
  const P = new Function("W0", BODY)(W), keepDoc = globalThis.document; globalThis.document = W.doc;
  try {
    for (let i = 0; i < 1500; i++) {
      W.S.keys = { left: rnd() < 0.5, right: rnd() < 0.5, jump: true }; W.noDetails = rnd() < 0.3; log.length = 0;
      const r = pick(5), nm = [...NAMES, "nowhere", "nameless"][pick(7)];
      if (r < 2) P.menuOpen(true, rnd() < 0.3 ? undefined : nm); else if (r < 3) P.menuOpen(false); else if (r < 4) P.menuOpen(rnd() < 0.5 ? 1 : 0, nm); else if (withMenu) P.menuPanel(nm); else P.menuOpen(false);   // (with no menu the page asks only menuOpen, which looks first; menuPanelJS would throw)
      out.push(JSON.stringify([log, W.S.keys, W.S.menu, P.last()])); }
  } finally { globalThis.document = keepDoc; }
  return out; };
let bad = 0, steps = 0;
for (const withMenu of [true, false]) {
  const A = run(null, withMenu), B = run(J.value, withMenu); let first = -1;
  for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) { bad++; if (first < 0) first = i; }
  if (first >= 0) console.log((withMenu ? "with" : "without") + " a menu: first differs at step", first, "\n JS ", A[first].slice(0, 700), "\n HZ ", B[first].slice(0, 700));
  steps += A.length; }
console.log("⚙️ menu: " + steps + " steps (with a menu and without),", bad ? bad + " DIFFER" : "all the same");
process.exitCode = bad ? 1 : 0;
