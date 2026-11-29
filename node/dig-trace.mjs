// (bench/floats-checks only, ^ticket(912)) node/dig.mjs's game, interpreted, telling each call before it makes it, so a throw
// names its step and its call; RULES=<dir> reads the rules from <dir>/dig/rules (ints/ for the Int snapshot).
//   node node/dig-trace.mjs [steps]
import Hazel from "hazeljs";
import { readFileSync } from "node:fs";
const dir = process.env.RULES ? `../${process.env.RULES}/dig/rules/` : "../dig/rules/";
const read = f => readFileSync(new URL(dir + f, import.meta.url), "utf8").replace(/\s+$/, "");
const r = Hazel.runProgram({ preamble: read("preamble.hz"), modules: [{ name: "Dig", text: read("Dig.hz") }], tail: "(start = Dig.start, step = Dig.step, robot = Dig.robot)" });
console.log("rules", dir, "built:", r.ok);
if (!r.ok) process.exit(1);
const D = r.value, N = Number(process.argv[2] || 150);
const brief = g => JSON.stringify(g, (k, v) => Array.isArray(v) && v.length > 20 ? `[${v.length} items: ${JSON.stringify(v.slice(0, 6))}...]` : v).slice(0, 1500);
let g = D.start(42), n = 0, what = "";
try {
  for (; n < N && !g.over; n++) {
    what = "robot"; const t0 = performance.now(); const c = D.robot(g); const t1 = performance.now();
    what = "step"; const g2 = D.step(g, c.dir, c.flash);
    if (n < 5 || n % 10 === 0) console.log(`step ${n}: robot ${(t1 - t0).toFixed(0)} ms -> dir ${c.dir} flash ${c.flash}; step ${(performance.now() - t1).toFixed(0)} ms; you at ${g2.px},${g2.py} hit ${g2.hit} score ${g2.score}`);
    g = g2;
  }
  console.log(`done: ${n} steps, score ${g.score}, level ${g.level + 1}`);
} catch (e) {
  console.log(`THREW at step ${n}, in ${what}: ${String(e).slice(0, 300)}`);
  console.log("the state it was given:", brief(g));
  console.log(String(e.stack || "").split("\n").slice(0, 6).join("\n"));
  process.exit(3);
}
