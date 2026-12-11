// Report 88, sections 10 and 12 (Hazel reports series): a stable merge sort in Hazel (sort88/rules/Sort.hz), timed per edit from
// scratch, three ways: hazeljs interpreting it, hazel-jit's compiled code, and plain JavaScript's own sort (Array.prototype.sort,
// stable, the natural all-JS program) with the same comparator. Each call makes the input (n values, one removed: the edit), sorts
// it, and returns a checksum; the input alone is timed too, so the sort's own cost is the difference. All three checksums agree.
//
//   node --stack-size=8000 node/sort88.mjs time [out.jsonl] [--quick]
//   node --stack-size=8000 --expose-gc node/sort88.mjs mem <way> <cmp> <n>   (one fresh process per way: peak memory, a JSON line)
import Hazel from "hazeljs";
import { readFileSync, appendFileSync } from "node:fs";

const QUICK = process.argv.includes("--quick");
const args = process.argv.slice(2).filter(a => !a.startsWith("--"));
const MODE = args[0] || "time";
const read = f => readFileSync(new URL(`../sort88/rules/${f}`, import.meta.url), "utf8").replace(/\s+$/, "");
const TAIL = "(nat_input = Sort.nat_input, nat_sorted = Sort.nat_sorted, rec_input = Sort.rec_input, rec_sorted = Sort.rec_sorted, pt_input = Sort.pt_input, pt_sorted = Sort.pt_sorted)";
const SPEC = { preamble: read("preamble.hz"), modules: [{ name: "Sort", text: read("Sort.hz") }], tail: TAIL };

// ---- plain JavaScript: the same input, the same comparators, the same checksums
function gen(n, i) {
  const xs = []; let s = 20261210;
  for (let k = 0; k < n; k++) { const t = s * 48271; s = t - Math.floor(t / 2147483647) * 2147483647; xs.push(s - Math.floor(s / 1000000) * 1000000); }
  xs.splice(i, 1); return xs;
}
const rec = v => ({ a: v - Math.floor(v / 7) * 7, b: v - Math.floor(v / 101) * 101, v });
const pt = v => ({ x: v - Math.floor(v / 1000) * 1000, y: Math.floor(v / 1000) });
const d2 = p => (p.x - 500) * (p.x - 500) + (p.y - 500) * (p.y - 500);
const sum = (xs, f) => { let s = 0; for (let i = 0; i < xs.length; i++) s += i * f(xs[i]); return s; };
const JS = {
  nat_input: (n, i) => sum(gen(n, i), v => v),
  nat_sorted: (n, i) => sum(gen(n, i).sort((p, q) => p - q), v => v),
  rec_input: (n, i) => sum(gen(n, i).map(rec), r => r.v),
  rec_sorted: (n, i) => sum(gen(n, i).map(rec).sort((p, q) => p.a - q.a || p.b - q.b || p.v - q.v), r => r.v),
  pt_input: (n, i) => sum(gen(n, i).map(pt), p => p.y * 1000 + p.x),
  pt_sorted: (n, i) => sum(gen(n, i).map(pt).sort((p, q) => d2(p) - d2(q)), p => p.y * 1000 + p.x),
};

function build(way) {
  if (way === "js") return { ms: 0, v: JS };
  const t = performance.now();
  const r = way === "interp" ? Hazel.runProgram(SPEC) : Hazel.jitProgram(SPEC);
  const ms = performance.now() - t;
  if (!r.ok) { console.log(way, "did not build", JSON.stringify(r.errors).slice(0, 2000)); process.exit(1); }
  if (way === "jit" && !r.compiled) { console.log("hazel-jit did not compile the program", JSON.stringify(r).slice(0, 2000)); process.exit(1); }
  return { ms, v: r.value };
}

const median = xs => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
function clock(f, slow) {
  const minMs = (slow ? 2000 : 300) * (QUICK ? 0.1 : 1), minReps = QUICK ? 2 : slow ? 5 : 30, maxReps = slow ? 31 : 2000;
  for (let w = 0; w < (slow ? 1 : 5); w++) f(0);
  const per = []; const start = performance.now();
  while (per.length < maxReps && (per.length < minReps || performance.now() - start < minMs)) {
    const t = performance.now(); f(per.length + 1); per.push(performance.now() - t);
  }
  return { ms: median(per), min: Math.min(...per), reps: per.length };
}

const CMPS = ["nat", "rec", "pt"], SIZES = QUICK ? [200] : [1000, 2000, 10000];
if (MODE === "time") {
  const OUT = args[1];
  const ways = ["interp", "jit", "js"].map(w => [w, build(w)]);
  const emit = row => { const l = JSON.stringify(row); console.log(l); if (OUT) appendFileSync(OUT, l + "\n"); };
  for (const [w, b] of ways) emit({ build: w, ms: b.ms });
  for (const n of SIZES) for (const c of CMPS) {
    // (the edit removes a different element each call, as report 88's 30 removals do; i from the call's index)
    const at = k => Math.floor((k * 7919) % n);
    const want = JS[c + "_sorted"](n, at(3)), wantIn = JS[c + "_input"](n, at(3));
    for (const [w, b] of ways) {
      const slow = w === "interp";
      const got = b.v[c + "_sorted"](n, at(3)), gotIn = b.v[c + "_input"](n, at(3));
      const ok = got === want && gotIn === wantIn;
      const sorted = clock(k => b.v[c + "_sorted"](n, at(k)), slow), input = clock(k => b.v[c + "_input"](n, at(k)), slow);
      emit({ way: w, cmp: c, n, ok, got, want, sorted_ms: sorted.ms, input_ms: input.ms, sort_ms: sorted.ms - input.ms, reps: sorted.reps });
    }
  }
} else if (MODE === "mem") {
  const [, way, c, nS] = args, n = +nS;
  const b = build(way);
  global.gc && global.gc();
  const before = process.resourceUsage().maxRSS, heap0 = process.memoryUsage().heapUsed;
  for (let k = 0; k < 3; k++) b.v[c + "_sorted"](n, k);
  const after = process.resourceUsage().maxRSS;
  console.log(JSON.stringify({ mem: way, cmp: c, n, rss_before_kb: before, rss_peak_kb: after, rss_added_kb: after - before, heap_before_mb: heap0 / 1048576 }));
}
