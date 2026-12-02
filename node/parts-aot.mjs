// node/parts-aot.mjs (2026-12-01; Matthew: "let's pre-JIT the 'most Hazel' option to speed up my reloads. It's worth the
// investment. Let's keep that going forward too"). For a GitHub runner, NOT the laptop: headless Chrome (cdp.mjs).
// Every Hazel part of Gnome world (the drawing's, the update's) compiled ahead of time, as node/world-aot.mjs does the rules:
//   1. the page under 🌰 Most Hazel (?all=hazel&noaotparts: the rules from rules-aot.json), each part compiled there as ever; its spec, the very program the page
//      built it from (preamble, modules, tail), taken from WorldTest.jitSpecs by the hash the page looks it up by;
//   2. each spec compiled once here with a library that hands the program back as text (Hazel.jitProgramSaved);
//   3. world/parts-aot.json: the shared runtime once, and each part's text, its wrappers and its data fields, by hash.
// The page (world/app.js jitPart) makes a part from it when its spec hashes the same; a part changed since compiles as before.
//   node node/parts-aot.mjs <base url> <hazel-lib.js> <out.json> [the library's name]
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { chrome } from "./cdp.mjs";

const [BASE, lib, out, libName = lib] = process.argv.slice(2);
if (!BASE || !lib || !out) { console.error("usage: node node/parts-aot.mjs <base url> <hazel-lib.js> <out.json> [library name]"); process.exit(2); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HOLDERS = "SKYH GRH WLH TNH SFH RMH FXH HSH TRH ITH LDH WKH PLH DKH WTH BTH MGH FLH PRH CVH WDH BDH CRH RBH VLH RDH GNH GSH WAH PBH BOH CSH DFH TKH FGH EFH RNH MMH TLH MKH".split(" ");

// 1. the specs, as the page builds them
const C = await chrome();
let specs;
try {
  const p = await C.open(BASE + "world/?test=1", "parts");
  await p.send("Page.navigate", { url: BASE + "world/?test=1&all=hazel&noaotparts&seed=7" });   // (cdp.mjs's /json/new loses what follows an &)
  await sleep(1500);
  await p.until("!!(window.WorldTest && WorldTest.S.built && WorldTest.S.built.ok && WorldTest.JIT_SPECS)", "the rules ready", 240000);
  const want = JSON.stringify(HOLDERS);
  await p.until(`(() => { const T = WorldTest; return ${want}.every(k => !T[k] || T[k].mode === "js" || T[k].fn || T[k].err); })()`, "every Hazel part built", 300000);
  const st = await p.eval(`(() => { const T = WorldTest; return ${want}.filter(k => T[k] && T[k].mode !== "js" && !T[k].fn).map(k => k + ": " + (T[k].err || "?")); })()`);
  if (st.length) { console.error("parts that did not build in the page:\n  " + st.join("\n  ")); process.exit(1); }
  specs = await p.eval("JSON.parse(JSON.stringify(WorldTest.JIT_SPECS))");
} finally { C.close(); }
const keys = Object.keys(specs).sort();
console.log(`${keys.length} part programs taken from the page`);
if (keys.length < 20) { console.error("too few: the page should build every part under ?all=hazel"); process.exit(1); }

// (unchanged specs, same library: the file stays as it is, so the job commits only a change)
const setKey = keys.join(",");
if (fs.existsSync(out)) { try { const was = JSON.parse(fs.readFileSync(out, "utf8")); if (was.setKey === setKey && was.lib === libName) { console.log("unchanged: " + out + " has these parts, from this library"); process.exit(0); } } catch (e) { /* made again */ } }

// 2. each compiled once, saved as text
await import(pathToFileURL(lib).href);
const Hazel = globalThis.Hazel;
if (typeof Hazel.jitProgramSaved !== "function") { console.error("this library has no Hazel.jitProgramSaved"); process.exit(1); }
const parts = {}; let runtime = null, total = 0;
for (const k of keys) {
  const spec = specs[k], name = spec.modules.map(m => m.name).join("+"), t0 = performance.now();
  const r = Hazel.jitProgramSaved(spec), ms = performance.now() - t0; total += ms;
  if (!r.ok || !r.compiled || !r.saved || (r.errors || []).length) { console.error(`${name}: not built:`, JSON.stringify({ ok: r.ok, compiled: r.compiled, reason: r.reason, errors: r.errors }).slice(0, 2000)); process.exit(1); }
  if (typeof r.value !== "object" || r.value === null) { console.error(`${name}: its program is not a record (the page makes each part's program one: world/app.js jitPart)`); process.exit(1); }
  const fns = Object.keys(r.value).filter(f => typeof r.value[f] === "function");
  if (!fns.length) { console.error(`${name}: no function to save`); process.exit(1); }
  const missing = fns.filter(f => typeof r.saved.wrap[f] !== "string");
  if (missing.length) { console.error(`${name}: not every function saved:`, missing.join(", ")); process.exit(1); }
  if (runtime === null) runtime = r.saved.runtime; else if (runtime !== r.saved.runtime) { console.error(`${name}: its runtime differs from the others'`); process.exit(1); }
  const data = {}; for (const f of Object.keys(r.value)) if (typeof r.value[f] !== "function") data[f] = r.value[f];
  // (made again from the text, as the page makes it: every function there)
  const R = (0, eval)("(" + runtime + ")"), cv = new Function("$R", r.saved.js)(R);
  for (const f of Object.keys(r.saved.wrap)) if (typeof (0, eval)(r.saved.wrap[f])(cv[f], () => { throw new Error("no fallback"); }) !== "function") { console.error(`${name}: ${f} not made again from its text`); process.exit(1); }
  parts[k] = { name, js: r.saved.js, wrap: r.saved.wrap, data };
  console.log(`  ${name}: ${(ms / 1000).toFixed(2)} s, ${(r.saved.js.length / 1024).toFixed(0)} KB, ${fns.length} functions`);
}

// 3. the file
const doc = { about: "Gnome world's Hazel parts compiled ahead of time by hazel-jit (node/parts-aot.mjs, the parts aot job): the page makes a part from here when its spec hashes the same, and compiles it otherwise (world/app.js jitPart)",
  at: new Date().toISOString(), lib: libName, build: Hazel.build || "", setKey, ms: Math.round(total), runtime, parts };
fs.writeFileSync(out, JSON.stringify(doc));
console.log(`${keys.length} parts compiled ahead of time in ${(total / 1000).toFixed(1)} s with ${libName}: ${(JSON.stringify(doc).length / 1024 / 1024).toFixed(2)} MB`);
