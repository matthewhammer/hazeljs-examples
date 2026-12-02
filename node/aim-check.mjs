// node/aim-check.mjs (2026-12-02; the world's update toward 100%): the gem finder's aim. The page's own gemAim (world/app.js, run here
// as it is) with its JavaScript, against step/Pickups.hz's aim, on made-up worlds of the page's size (896 by 208 tiles) with gems
// scattered, few or many, and the gnome in many places, ties among them: the same gem chosen every time, and each one's time.
// No browser: Node and Hazel's library.
//   node --stack-size=984 node/aim-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const WW = 896, WH = 208, NN = WW * WH, gem = new Uint8Array(NN);
const BODY = `const S = { g: null, frame: 0 }, GEMAIM = { i: -1, at: -1e9 }, hasFinder = () => true, AIMST = new Int32Array(1); const effectsHz = () => !!EFH; ${fn("gemAim")} return { S, GEMAIM, gemAim };`;
const page = EFH => new Function("EFH", "gem", "WW", "NN", BODY)(EFH, gem, WW, NN);
const pre = fs.readFileSync(new URL("step/dig-preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("step/Pickups.hz", ROOT), "utf8");
const J = Hazel.jitProgram({ preamble: pre, modules: [{ name: "Pickups", text: mod }], tail: "(pickups = Pickups.pickups, aim = Pickups.aim)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
const A = page(null), B = page({ fn: J.value });
let rs = 5; const rr = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
let bad = 0, n = 0, msJS = 0, msHz = 0;
for (let w = 0; w < 8; w++) {
  gem.fill(0); const many = [3, 40, 400, 4000][w % 4]; for (let k = 0; k < many; k++) gem[Math.floor(rr() * NN)] = 1 + (k % 5);
  if (w === 3) { gem.fill(0); gem[100 * WW + 400] = 1; gem[100 * WW + 402] = 1; gem[98 * WW + 401] = 1; gem[102 * WW + 401] = 1; }   // (ties round (401.5, 100.5))
  for (let k = 0; k < 25; k++) {
    const gx = w === 3 ? 401.5 : rr() * WW, gy = w === 3 ? 101 : rr() * WH;
    for (const W of [A, B]) { W.S.g = { x: gx * 1000, y: gy * 1000 }; W.S.frame += 100; W.GEMAIM.i = -1; }
    let t = performance.now(); const a = A.gemAim(); msJS += performance.now() - t;
    t = performance.now(); const b = B.gemAim(); msHz += performance.now() - t; n++;
    if (a !== b) { bad++; if (bad <= 3) console.log("DIFFER world", w, "at", gx.toFixed(2), gy.toFixed(2), "JS", a, "Hazel", b); }
  }
}
console.log(`${n} aims over 8 worlds (3 to 4,000 gems, and ties): ${bad ? bad + " DIFFER" : "the same gem every time"}; a look ${(msJS / n).toFixed(2)} ms in JavaScript, ${(msHz / n).toFixed(2)} ms in Hazel (every 30 frames)`);
process.exit(bad ? 1 : 0);
