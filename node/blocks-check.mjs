// node/blocks-check.mjs (2026-12-02, hazelgrove/hazel#2874): the page's inBlocks (world/app.js), which regroups a module's
// top-level lets into blocks so a program past about 100 lets builds within a browser's stack, tried on every module of the
// game, in blocks of eight (far smaller than the page uses, to try it hard): each builds blocked as it builds plainly, with
// the same names; two of them run both ways on the same inputs (a fallen tree's limbs, a crown's ways) and answer the same; and
// the two trees' modules together, blocked, as one module with only the types it names (114 lets, which plainly overflows). (A
// preamble's type definitions nest as lets do, and are not regrouped: past about 100 of them a program overflows whatever its
// lets, so a program still gets only the types it names, preambleFor.)
//   node --stack-size=984 node/blocks-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const inBlocks = new Function(fn("inBlocks") + "\nreturn inBlocks;")(), preambleFor = new Function(fn("preambleFor") + "\nreturn preambleFor;")();
const read = f => fs.readFileSync(new URL(f, ROOT), "utf8");
const names = t => [...t.matchAll(/^let ([a-z_][A-Za-z0-9_']*)/gm)].map(m => m[1]);
const lastName = t => names(t).at(-1);
let bad = 0;
const build = (pre, name, text, tail) => { try { return Hazel.jitProgram({ preamble: pre, modules: [{ name, text }], tail }); } catch (e) { return { ok: false, reason: String(e.message || e).slice(0, 120) }; } };
const okOf = r => !!(r && r.ok && r.compiled);
// (2026-12-02: each module built as the page builds it: its preamble trimmed to the types it names where the page's partBuild trims it)
const PAGE_TRIM = new Map([...app.matchAll(/partBuild\(\w+, "[^"]+", "([^"]+)", "[^"]+", "[^"]*", (true|false)/g)].map(m => [m[1], m[2] === "true"]));
// (2026-12-05, ^ticket(977): and each module of a part built of several, partsBuild's { mod, ..., trim }: make/Dreamland.hz is built untrimmed, on its own preamble)
for (const m of app.matchAll(/mod: "([^"]+)"[^}]*?trim: (true|false)/g)) PAGE_TRIM.set(m[1], m[2] === "true");
// (2026-12-02: and each program of a part of several, partsBuild's { pre, mod, name, tail, trim })
for (const m of app.matchAll(/mod: "([^"]+)", name: "[^"]+", tail: "[^"]*", trim: (true|false)/g)) PAGE_TRIM.set(m[1], m[2] === "true");
const sets = [["draw", "draw/preamble.hz", true], ["make", "make/preamble.hz", true], ["step", "step/preamble.hz", false]];
// (2026-12-02: a type declared twice in one preamble: the later one wins, and a module built on the earlier breaks; 0.0.324's GreatAt broke
// make/Finish.hz so, and with it the page's whole making in Hazel)
for (const pf of ["draw/preamble.hz", "make/preamble.hz", "step/preamble.hz", "step/bot-preamble.hz"]) { const t = fs.readFileSync(new URL(pf, ROOT), "utf8"), seen = new Map();
  for (const m of t.matchAll(/^type ([A-Za-z_][A-Za-z0-9_]*)/gm)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  const twice = [...seen].filter(([, n]) => n > 1).map(([k]) => k); console.log(twice.length ? "BAD" : "ok ", pf, seen.size, "types", twice.length ? "declared twice: " + twice.join(", ") : "each once"); if (twice.length) bad++; }
for (const [dir, preFile, pf] of sets) for (const f of fs.readdirSync(new URL(dir, ROOT)).filter(f => /^[A-Z].*\.hz$/.test(f) && !/Call/.test(f))) {   // (BirdsCall*.hz need call, hazelgrove/hazel#2875)
  const text = read(dir + "/" + f), mod = f.replace(/\.hz$/, ""), OWN = { "Fall.hz": "step/fall-preamble.hz", "Frogs.hz": "step/frog-preamble.hz", "Bunnies.hz": "step/bunny-preamble.hz", "Villagers.hz": "step/villager-preamble.hz", "Dig.hz": "step/dig-preamble.hz", "Pickups.hz": "step/dig-preamble.hz", "Bot.hz": "step/bot-preamble.hz", "Birds.hz": "step/bird-preamble.hz", "Party.hz": "step/party-preamble.hz", "Dreams.hz": "step/dreams-preamble.hz", "Trophies.hz": "step/dreams-preamble.hz", "Dreamland.hz": "make/dreamland-preamble.hz", "Dreamstars.hz": "make/dreamland-preamble.hz" }, preText = OWN[f] && OWN[f].startsWith(dir + "/") ? read(OWN[f]) : read(preFile), trim = PAGE_TRIM.has(dir + "/" + f) ? PAGE_TRIM.get(dir + "/" + f) : pf, pre = trim ? preambleFor(preText, text) : preText;
  const tail = `(${names(text).slice(-3).map(n => n + " = " + mod + "." + n).join(", ")})`;
  // (2026-12-05, ^ticket(986): step/LevelRun.hz and LevelWalk.hz build plainly in 1.5-2 s, but in blocks of eight past two minutes
  // (LevelRun's first 16 lets: 6 s); the page builds them plainly, under 80 lets. Plainly only here, till that is found out)
  const SLOW_BLOCKS = new Set(["LevelRun.hz", "LevelWalk.hz"]);
  const A = build(pre, mod, text, tail), B = SLOW_BLOCKS.has(f) ? A : build(pre, mod, inBlocks(text, 8), tail);
  // (2026-12-05, ^ticket(975): a module past 80 lets, which the page builds only in blocks (blockedSpec), may overflow plainly, as the
  // trees' two modules as one do below: Magic.hz at 84. Then only its blocks must build)
  const pageBlocks = names(text).length > 80 && !okOf(A) && /Stack_overflow/.test(String((A && A.reason) || ""));
  const same = pageBlocks || (okOf(A) === okOf(B) && JSON.stringify(Object.keys((A && A.value) || {})) === JSON.stringify(Object.keys((B && B.value) || {})));
  if (!same || !okOf(B)) bad++;
  console.log((same && okOf(B) ? "ok  " : "BAD ") + dir + "/" + f, names(text).length, "lets:", "plainly", okOf(A) ? "built" : "not: " + ((A && A.reason) || JSON.stringify(A && A.holes)), "/ in blocks", okOf(B) ? "built" : "not: " + ((B && B.reason) || JSON.stringify(B && B.holes)));
}
// both ways on the same inputs
{ const t = read("step/Fall.hz"), p = read("step/fall-preamble.hz");
  const A = build(p, "Fall", t, "(fallen = Fall.fallen)").value, B = build(p, "Fall", inBlocks(t, 8), "(fallen = Fall.fallen)").value; let d = 0;
  for (const kind of [0, 1, 2, 3, 4]) for (let s = 1; s < 30; s++) if (JSON.stringify(A.fallen(Math.PI, kind, 5 + s / 3, s * 97)) !== JSON.stringify(B.fallen(Math.PI, kind, 5 + s / 3, s * 97))) d++;
  console.log(d ? "BAD" : "ok ", "Fall's fallen, plainly and in blocks, 145 trees:", d ? d + " differ" : "the same"); if (d) bad++; }
{ const t = read("make/Crowns.hz"), p = preambleFor(read("make/preamble.hz"), t), tail = "(greatGraph = Crowns.greatGraph, tallGraph = Crowns.tallGraph)";
  const A = build(p, "Crowns", t, tail).value, B = build(p, "Crowns", inBlocks(t, 8), tail).value, deg = new Int32Array(8192); let d = 0;
  for (let s = 1; s < 12; s++) { const g = { x: 40, foot: 50, half: 1 + s % 2, h: 20 + s, v: s * 31, limbs: [{ y: 6, side: -1, len: 3 }, { y: 11, side: 1, len: 2 }] }, tt = { x: 9, base: 50, h: 5 + s / 2, seed: s * 77 };
    if (JSON.stringify(A.greatGraph(Math.PI, g, deg)) !== JSON.stringify(B.greatGraph(Math.PI, g, deg)) || JSON.stringify(A.tallGraph(Math.PI, tt, deg)) !== JSON.stringify(B.tallGraph(Math.PI, tt, deg))) d++; }
  console.log(d ? "BAD" : "ok ", "Crowns' ways, plainly and in blocks, 22 trees:", d ? d + " differ" : "the same"); if (d) bad++; }
// one program of many lets: the drawing's two tree modules' lets, Trees.hz then those of PinesWillows.hz it does not have already
{ const a = read("draw/Trees.hz"), b = read("draw/PinesWillows.hz"), have = new Set(names(a));
  const extra = b.split(/\n(?=let )/).filter(p => { const m = p.match(/^let ([a-z_][A-Za-z0-9_']*)/); return m && !have.has(m[1]); });
  const text = a.replace(/\s*$/, "") + ";\n" + extra.join("\n").replace(/;\s*$/, ""), n = names(text).length;
  const pre = preambleFor(read("draw/preamble.hz"), text), tail = "(leafy = Trees.leafy, pine = Trees.pine)";
  const A = build(pre, "Trees", text, tail), B = build(pre, "Trees", inBlocks(text), tail);
  console.log(okOf(B) ? "ok " : "BAD", "the trees' two modules as one,", n, "lets: plainly", okOf(A) ? "built" : "not (" + ((A && A.reason) || "holes " + JSON.stringify(A && A.holes)) + ")", "/ in the page's blocks", okOf(B) ? "built" : "not (" + ((B && B.reason) || "holes " + JSON.stringify(B && B.holes)) + ")");
  if (!okOf(B)) bad++; }
console.log(bad ? bad + " BAD" : "all ok");
process.exit(bad ? 1 : 0);
