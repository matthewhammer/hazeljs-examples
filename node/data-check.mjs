// node/data-check.mjs (2026-12-03, ^ticket(937), 0.0.387): the game's constant tables in Hazel, world/data/Tables.hz, against world/app.js's
// own. (1) Tables.hz is what node/data-tables.mjs writes from app.js today (else a table changed in app.js and Tables.hz is stale: run it).
// (2) Built as the page builds it, its tables() fills empty stand-ins of every table (an object with no fields, a list with no elements),
// and each comes out equal to the page's own, its fields in the same order.
//   node --stack-size=984 node/data-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
import { TABLES, literalOf, tablesHz } from "./data-tables.mjs";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url), app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const mod = fs.readFileSync(new URL("data/Tables.hz", ROOT), "utf8"), pre = fs.readFileSync(new URL("data/preamble.hz", ROOT), "utf8");
let bad = 0;
if (tablesHz(app) !== mod) { bad++; console.log("world/data/Tables.hz is stale: a table changed in world/app.js; run node node/data-tables.mjs"); }
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Tables", text: mod }], tail: "(tables = Tables.tables)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 3000)); process.exit(1); }
console.log("compiled Tables in", Date.now() - t0, "ms");
const page = {}, mine = {};
for (const n of TABLES) { page[n] = new Function("return (" + literalOf(app, n) + ")")(); mine[n] = Array.isArray(page[n]) ? [] : {}; }
J.value.tables(mine);
let chars = 0;
for (const n of TABLES) { const a = JSON.stringify(page[n]), b = JSON.stringify(mine[n]); chars += a.length; if (a !== b) { bad++; console.log(n + " differs:\n page  " + a.slice(0, 300) + "\n Hazel " + b.slice(0, 300)); } }
console.log("📋 the constant tables:", TABLES.length, "tables,", chars, "characters as JSON,", bad ? bad + " DIFFER" : "all the same, their fields in the same order");
process.exitCode = bad ? 1 : 0;
