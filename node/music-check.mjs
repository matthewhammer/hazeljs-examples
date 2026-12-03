// node/music-check.mjs (2026-12-02, ^ticket(943); Matthew: "we have music that it would be fun to see represented with hazel data types that
// describe MIDI sound data"): Gnome world's tunes played, shared/chip.js's own steps (stepsOf, for each tune and its dub under water) against
// world/sound/Music.hz's, from world/sound/Tunes.hz's tunes as Hazel values: every sixteenth's every note the same, in the same order.
//   node --stack-size=984 node/music-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2])); const Hazel = globalThis.Hazel;
new Function(fs.readFileSync(new URL("../shared/chip.js", import.meta.url), "utf8"))();
const { SONGS, dub } = globalThis.HazelChip;
const W = new URL("../world/sound/", import.meta.url), rd = f => fs.readFileSync(new URL(f, W), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: rd("preamble.hz"), modules: [{ name: "Tunes", text: rd("Tunes.hz") }, { name: "Music", text: rd("Music.hz") }],
  tail: "(names = map(Tunes.tunes, fun t -> t.name), tuneAt = fun i -> nth(Tunes.tunes, i), played = Music.played)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 2000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const names = Array.isArray(J.value.names) ? J.value.names : (() => { const out = []; for (let p = J.value.names; p; p = p.$n !== undefined ? p.$n : null) { if (p.$a) { out.push(...p.$a.slice(p.$i)); break; } out.push(p.$h); } return out; })();
let bad = 0, notes = 0;
names.forEach((name, i) => { const k = SONGS.findIndex(s => s.name === name); if (k < 0) { console.log("no such tune in chip.js:", name); bad++; return; }
  for (const d of [false, true]) {
    const js = d ? dub(k).steps : SONGS[k].steps, t1 = Date.now(), D = { out: null }, _ = J.value.played(D, J.value.tuneAt(i), d), hz = D.out, ms = Date.now() - t1;
    const A = JSON.stringify(js), B = JSON.stringify(hz); notes += js.reduce((n, s) => n + s.length, 0);
    if (A !== B) { bad++; let j = 0; while (A[j] === B[j]) j++; console.log(name + (d ? " (dub)" : ""), "differs at", j, "\n JS " + A.slice(Math.max(0, j - 200), j + 200) + "\n HZ " + B.slice(Math.max(0, j - 200), j + 200)); }
    else console.log(name + (d ? " (dub)" : ""), js.length, "sixteenths, the same", "(" + ms + " ms in Hazel)"); } });
console.log(names.length, "tunes and their dubs,", notes, "notes:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
