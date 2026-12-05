// node/padstate-check.mjs (2026-12-05, ^ticket(980); Matthew: "okay -- let's do them", of the input's game half): the controller's state. The
// page's own padUseJS, padLetGoJS and padButtonNameJS (world/app.js, run here as they are) against page/PadState.hz: layouts taken up for
// controllers and for the one on the screen, with layouts kept and not (and kept ones that are not objects); held keys let go; every button's
// name on standard controllers and others. Every answer and the controller's record and the keys after the same both ways. Node and Hazel only.
//   node --stack-size=984 node/padstate-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
const tail = grab(/  const PS_TAIL = "([^"]*)";/).match(/"([^"]*)"/)[1];
const pre = fs.readFileSync(new URL("page/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("page/PadState.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "PadState", text: mod }], tail });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
const BODY = `const S = W0.S, PAD = W0.PAD, LAYOUTS = W0.LAYOUTS, padLayouts = () => LAYOUTS;
  ${grab(/  const PAD_USUAL = [^\n]*\n/)}${grab(/  const PAD_PLACES = [^\n]*\n/)}${grab(/  const TOUCH_ID = [^\n]*\n/)}${grab(/  const TOUCH_USUAL = [^\n]*\n/)}
  ${grab(/  const padButtonNameJS = [^\n]*\n/)}${grab(/  function padUseJS\(id\) [^\n]*\n[^\n]*\n/)}${grab(/  function padLetGoJS\(\) [^\n]*\n/)}
  return { padUseJS, padLetGoJS, padButtonNameJS, PAD_USUAL, TOUCH_USUAL, TOUCH_ID, PAD_PLACES };`;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const LAYOUTS = { "Pad A (STANDARD GAMEPAD)": { jump: 3, map: 7, carpet: 4, jelly: 6 }, "on-screen controller": { dig: 9 }, "Odd one": 5, "Listy": [1, 2], "Empty": {} };
let bad = 0, n = 0;
for (let w = 0; w < 300 && bad < 3; w++) {
  const mk = () => ({ S: { keys: { left: rnd() < 0.5, right: false, up: true, jump: rnd() < 0.5, dig: false } }, PAD: { id: "x", mapping: pick(["standard", "", "xinput"]), buttons: { jump: 0 }, held: rnd() < 0.7 ? { left: true, up: rnd() < 0.5, dig: false, jump: true } : {} }, LAYOUTS });
  seed = 7 + w * 31; const WA = mk(); seed = 7 + w * 31; const WB = mk(); seed = 900 + w;
  const A = new Function("W0", BODY)(WA), d = { pad: WB.PAD, world: WB.S, padUsual: A.PAD_USUAL, touchUsual: A.TOUCH_USUAL, touchId: A.TOUCH_ID, places: A.PAD_PLACES };
  const id = pick(["Pad A (STANDARD GAMEPAD)", "on-screen controller", "Odd one", "Listy", "Empty", "never seen"]), k = LAYOUTS[id];
  A.padUseJS(id); J.value.psUse(d, id, k && typeof k === "object" && !Array.isArray(k) ? k : {}); n++;
  if (JSON.stringify(WA) !== JSON.stringify(WB)) { bad++; console.log("layout", id, "\n JS " + JSON.stringify(WA) + "\n HZ " + JSON.stringify(WB)); continue; }
  for (const i of [-1, 0, 3, 7, 11, 16, 17, 25, NaN, undefined]) { const a = A.padButtonNameJS(i), b = J.value.psName(d, Number(i)); n++; if (a !== b) { bad++; console.log("name", WA.PAD.mapping, i, "JS", a, "HZ", b); break; } }
  A.padLetGoJS(); J.value.psLetGo(d); n++;
  if (JSON.stringify(WA) !== JSON.stringify(WB)) { bad++; console.log("let go\n JS " + JSON.stringify(WA) + "\n HZ " + JSON.stringify(WB)); } }
console.log(n, "answers (layouts taken up, buttons named, keys let go):", bad ? "DIFFER" : "all the same");
console.log(bad ? "PADSTATE-CHECK: DIFFER" : "PADSTATE-CHECK: all the same");
process.exit(bad ? 1 : 0);
