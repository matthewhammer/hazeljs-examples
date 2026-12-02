// node/watertail-check.mjs (2026-12-02; Matthew: "let's do the world update"): the water's hand-over to the rivers' rules. The page's own
// waterTailHazelJS (world/app.js, run here as it is) against world/step/WaterTail.hz tail: a small world of rivers (their levels, natural
// levels and beds), soils that take water and not, open tiles and dug ones, the rain begun, falling and stopping, tiles drying; the
// rules here write down what they are handed and answer from it: every list handed over, every tile of water, every tile woken, the
// rain and its time and the random numbers drawn the same both ways.
//   node --stack-size=984 node/watertail-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const BODY = `const log = W0.log, S = W0.S, WW = 50, WH = 30, AIR = 0, B_NONE = 0, mat = W0.mat, bg = W0.bg, wat = W0.wat, top = W0.top, surf0 = W0.surf0, PORES = W0.PORES, RIVERS = { calls: 0 };
  const at = (c, r) => r * WW + c, wakeNear = (c, r) => log.push(["wake", c, r]), riverAt = x => (log.push(["riverAt", x]), S.rivers.find(R => x >= R.x - 0.5 && x < R.x + R.w + 0.5) || null);
  let seedRand = 4242; ${grab(/  const rand = [^\n]*\n/)}
  const WLT = { fn: WT, mode: WT ? "act" : "js" }; const watertailHz = () => !!WLT.fn;
  ${grab(/  let WTAILS = null;\n  const wtailsOf = [^\n]*\n/)}${grab(/  function waterTailHazel\(h\) [^\n]*\n/)}${fn("waterTailHazelJS")}
  return { waterTailHazel, seed: () => seedRand, calls: () => RIVERS.calls };`;
const page = (WT, W0) => new Function("WT", "W0", BODY)(WT, W0);
const pre = fs.readFileSync(new URL("step/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/WaterTail.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "WaterTail", text: mod }], tail: "(tail = WaterTail.tail)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const run = WT => {
  const log = [], WW = 50, WH = 30;
  const mat = new Uint8Array(WW * WH), bg = new Uint8Array(WW * WH), wat = new Float32Array(WW * WH), top = new Int16Array(WW), surf0 = new Int32Array(WW), PORES = new Float32Array([0, 0.4, 0.2, 0.3, 0, 0.1, 0, 0, 0, 0]);
  for (let c = 0; c < WW; c++) { surf0[c] = 10 + (c % 5); top[c] = c === 44 ? WH : c === 45 ? 0 : surf0[c] + (c % 7 === 0 ? 1 : 0); for (let r = 0; r < WH; r++) { mat[r * WW + c] = r >= surf0[c] ? 1 + ((c + r) % 6) : 0; bg[r * WW + c] = r === surf0[c] - 1 && c % 4 === 1 ? 1 : 0; wat[r * WW + c] = ((c * 7 + r * 3) % 11) / 10; } }
  for (let c = 12; c < 18; c++) for (let r = 9; r < 15; r++) mat[r * WW + c] = 0;
  const S = { frame: 0, rain: 0, rainAt: 40, rivers: [{ x: 12, w: 6, level: 11, natural: 10, bed: [14, 15, 15, 15, 14, 13] }, { x: 30, w: 3, level: 12, natural: 13, bed: [12, 13, 12] }, { x: 40, w: 2, level: 1, natural: 2, bed: [0, 1] }], dry: [] };
  const rec = (n, f) => (...a) => { log.push([n, JSON.stringify(a)]); return f(...a); };
  const h = { rivers_hold: rec("hold", (cells, lv) => cells.map((x, k) => (x.r + k) % 3 !== 0 || x.w > 0.5)), rivers_pump: rec("pump", ws => ws.map((w, k) => w > 0.3 ? w * 0.75 : (k % 2 ? 0 : w))),
    rivers_starts: rec("starts", (rain, at, now) => !rain && now > at), rivers_next: rec("next", (now, u) => ({ rain: 30 + Math.floor(u * 20), at: now + 200 })),
    rivers_rain: rec("rain", ds => ds.filter((d, k) => d.land && (d.pores > 0 || d.open)).map((d, k) => ({ i: d.pores > 0 ? d.i : d.j, w: Math.min(1, (d.pores > 0 ? d.w : d.wj) + 0.06) }))),
    rivers_dry: rec("dry", cols => cols.map((c, k) => ({ w: c.has && c.pores > 0 && c.w > 0.25 ? c.w - 0.004 : c.w, wj: c.up && c.wj > 0 && c.wj < 0.2 && !c.river ? Math.max(0, c.wj - 0.01) : c.wj }))) };
  const P = page(WT, { log, S, mat, bg, wat, top, surf0, PORES });
  for (let i = 0; i < 400; i++) {
    S.frame = i;
    if (i % 25 === 0) S.dry = [3 * WW + 4, 12 * WW + 20, 14 * WW + (i % WW), 28 * WW + 49].slice(0, 1 + (i / 25) % 4);
    if (i === 200) S.rivers.push({ x: 20, w: 1, level: 9, natural: 9, bed: [12] });
    P.waterTailHazel(h);
  }
  return { log: JSON.stringify(log), wat: Buffer.from(wat.buffer).toString("base64"), rest: JSON.stringify([S.rain, S.rainAt, P.seed(), P.calls()]), n: log.length, kinds: [...new Set(log.map(e => e[0]))].sort().join(" ") };
};
const A = run(null), B = run(J.value); let bad = 0;
for (const k of ["log", "wat", "rest"]) if (A[k] !== B[k]) { bad++; let i = 0; while (A[k][i] === B[k][i]) i++; console.log(k, "differs at", i, "\n JS " + A[k].slice(Math.max(0, i - 300), i + 300) + "\n HZ " + B[k].slice(Math.max(0, i - 300), i + 300)); }
console.log("400 steps,", A.n, "calls (", A.kinds, "), rain", A.rest, ":", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
