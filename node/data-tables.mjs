// node/data-tables.mjs (2026-12-03, ^ticket(937); Matthew: "is it possible to port the data and tables to Hazel too?" ... "ok, good plan",
// and 12-03 ~08:30: one precompiled data part, the JS copies kept for the first moments and counted as twins): writes world/data/Tables.hz,
// the game's constant tables (world/app.js's, each a literal the page never changes) as Hazel values of the type Js (data/preamble.hz):
// a string, a number, true or false, null, a list, an object of named values in its order. Run again whenever a table changes in app.js
// (node/data-check.mjs fails until then: every table Hazel's and the page's the same).
//   node node/data-tables.mjs [out.hz]
import fs from "node:fs";
export const TABLES = ["ITEM", "BIRD", "SHARE_CATS", "STAY_JS", "TREE_LOOK", "CAT_TAIL", "BOTH_DIGGERS", "ACT", "RIDES", "CLOUD_DEPTHS", "CLOUD_SIZES", "NO_BHOP", "NO_FLIGHT", "RABBIT_FUR",
  "HAWK_MODE", "HAWK_NAME", "ACT_CODE", "NO_RIVER", "BIRD_KIND", "BIRD_MODE", "BIRD_MODES", "GEMS", "HOUSE_ROOM", "PETAL", "RABBIT_POSE", "FLY_KIND", "BUG_KIND", "CARPET", "TOUR_STOPS", "HEROES", "ABOUT", "CONSTELLATIONS", "LEVEL_RUNS", "CAT_COATS", "OLD_BEARDS", "FAST_FALL", "PAD_ACTIONS", "PAD_TEACH", "PAD_PLACES", "TOUCH_MARK", "PAD_FROM_TEACH", "PAD_USUAL", "MUSIC", "OWL_TONES"];
// (each table's literal: from "NAME = " to its closing bracket, strings skipped)
export function literalOf(app, name) {
  const m = new RegExp("\\n  const (?:[^\\n]*?, )?" + name + " = ").exec(app); if (!m) throw new Error("not in app.js: " + name);
  let i = m.index + m[0].length; const open = app[i]; if (open !== "{" && open !== "[") throw new Error(name + ": not an object or a list literal");
  let depth = 0, q = null;
  for (let j = i; j < app.length; j++) { const c = app[j];
    if (q) { if (c === "\\") j++; else if (c === q) q = null; continue; }
    if (c === "/" && app[j + 1] === "/") { j = app.indexOf("\n", j); continue; }   // (a comment, whose apostrophes open nothing)
    if (c === "/" && app[j + 1] === "*") { j = app.indexOf("*/", j) + 1; continue; }
    if (c === '"' || c === "'" || c === "`") q = c; else if (c === "{" || c === "[") depth++; else if (c === "}" || c === "]") { depth--; if (depth === 0) return app.slice(i, j + 1); } }
  throw new Error(name + ": unclosed");
}
const camel = n => n.toLowerCase().replace(/_([a-z])/g, (_, c) => c.toUpperCase());
// (a value as Hazel writes it; numbers kept to six digits, as a Hazel module reads them back)
export function hz(v, path) {
  if (typeof v === "string") { if (/["\\\n]/.test(v)) throw new Error(path + ": a string with a quote, a backslash or a new line"); return 'Str("' + v + '")'; }
  if (typeof v === "number" && v < 0 && isFinite(v)) return hz(-v, path).replace(/^Num\((.*)\)$/, "Num((use Float in 0 - $1))");   // (2026-12-05: a negative number, as Hazel's modules write one)
  if (typeof v === "number") { if (!isFinite(v) || v < 0) throw new Error(path + ": " + v); const t = Number.isInteger(v) ? v + "." : String(v);
    if (t.replace(/[.]/g, "").replace(/^0+/, "").length > 6) throw new Error(path + ": " + v + " has more than six digits"); return "Num(" + t + ")"; }
  if (typeof v === "boolean") return "Flag(" + v + ")";
  if (v === null) return "Nil";
  if (Array.isArray(v)) return "List([" + v.map((x, i) => hz(x, path + "[" + i + "]")).join(", ") + "])";
  if (typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) return "Rec([" + Object.entries(v).map(([k, x]) => '("' + k + '", ' + hz(x, path + "." + k) + ")").join(", ") + "])";
  throw new Error(path + ": not plain data");
}
export function tablesHz(app) {
  const out = ["# The game's constant tables in Hazel (^ticket(937), written by node/data-tables.mjs from world/app.js, where each table is a literal the page never changes; Matthew, 2026-12-03: one precompiled data part, the page's own copies kept for the first moments and as the twins). tables(d): each written into the page's table of the same name (d, by name), so the page reads Hazel's from then on: an object's every field set again, a list's every element; no call that answers with its object (whose answer would cross as an object), and no push (an array argument is spread) #",
    "let toJs : Js -> Act(Obj(DtOpq)) = fun v ->",
    "  let pushAll : (Obj(DtOpq), [Js], Float) -> Act(()) = fun (a, xs, i) -> case xs | [] => pure(()) | x :: more => (let w <- toJs(x) in let r <- host(\"Reflect\") in let _ <- call(r, \"set\", (a, i, w)) in pushAll(a, more, (use Float in i + 1))) end in",
    "  let setAll : (Obj(DtOpq), [(String, Js)]) -> Act(()) = fun (o, fs) -> case fs | [] => pure(()) | (k, x) :: more => (let w <- toJs(x) in let r <- host(\"Reflect\") in let _ <- call(r, \"set\", (o, k, w)) in setAll(o, more)) end in",
    "  case v",
    "  | Str(s) => (let g <- host(\"String\") in call(g, \"call\", ((), s)))",
    "  | Num(x) => (let g <- host(\"Number\") in call(g, \"call\", ((), x)))",
    "  | Flag(b) => (let g <- host(\"Boolean\") in call(g, \"call\", ((), b)))",
    "  | Nil => (let j <- host(\"JSON\") in call(j, \"parse\", \"null\"))",
    "  | List(xs) => (let ac <- host(\"Array\") in let a <- construct(ac, ()) in let _ <- pushAll(a, xs, 0.) in pure(a))",
    "  | Rec(fs) => (let oc <- host(\"Object\") in let o <- construct(oc, ()) in let _ <- setAll(o, fs) in pure(o))",
    "  end;",
    "# a page's table filled again from a value: a list emptied and every element set by its index (push would spread a list element into its elements); an object's every field set (its fields are the same) #",
    "let putOne : (Obj(DtOpq), String, Js) -> Act(()) = fun (d, name, v) ->",
    "  let r <- host(\"Reflect\") in let t <- call(r, \"get\", (d, name)) in let w <- toJs(v) in",
    "  case v",
    "  | List(xs) => (let _ <- call(r, \"set\", (t, \"length\", 0.)) in let n <- field_or(w, \"length\", 0.) in each(0, int_of_float(n), fun i -> (let x <- call(r, \"get\", (w, float_of_int(i))) in let _ <- call(r, \"set\", (t, float_of_int(i), x)) in pure(()))))",
    "  | Rec(fs) => (let ob <- host(\"Object\") in let ks <- call(ob, \"keys\", w) in let n <- field_or(ks, \"length\", 0.) in each(0, int_of_float(n), fun i -> (let k <- call(ks, \"at\", float_of_int(i)) in let x <- call(r, \"get\", (w, k)) in let _ <- call(r, \"set\", (t, k, x)) in pure(()))))",
    "  | Str(s) => pure(()) | Num(x) => pure(()) | Flag(b) => pure(()) | Nil => pure(())",
    "  end;"];
  const lets = [];
  for (const name of TABLES) { const v = new Function("return (" + literalOf(app, name) + ")")(); const id = "t" + camel(name).replace(/^./, c => c.toUpperCase()); lets.push([name, id]);
    out.push("let " + id + " = " + hz(v, name) + ";"); }
  out.push("let all = [" + lets.map(([n, id]) => '("' + n + '", ' + id + ")").join(", ") + "];");
  out.push("let putAll : (Obj(DtOpq), [(String, Js)]) -> Act(()) = fun (d, l) -> case l | [] => pure(()) | (n, v) :: more => (let _ <- putOne(d, n, v) in putAll(d, more)) end;");
  out.push("# ---- every table (the page's d: its tables by name) #");
  out.push("let tables : Obj(DtOpq) -> Act(()) = fun d -> putAll(d, all)");
  return out.join("\n") + "\n";
}
if (import.meta.url === "file://" + process.argv[1]) {
  const app = fs.readFileSync(new URL("../world/app.js", import.meta.url), "utf8"), OUT = process.argv[2] || new URL("../world/data/Tables.hz", import.meta.url);
  const text = tablesHz(app); fs.writeFileSync(OUT, text); console.log("world/data/Tables.hz:", TABLES.length, "tables,", text.length, "characters");
}
