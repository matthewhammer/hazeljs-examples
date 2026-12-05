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
const J = Hazel.jitProgram({ preamble: rd("preamble.hz"), modules: [{ name: "Tunes", text: rd("Tunes.hz") }, { name: "Music", text: rd("Music.hz") }, { name: "Dj", text: rd("Dj.hz") }, { name: "Play", text: rd("Play.hz") }, { name: "Sfx", text: rd("Sfx.hz") }],
  tail: "(count = Play.count, nameAt = Play.nameAt, playedAt = Play.playedAt, dj = Dj.step, where = Dj.where, level = Dj.level, fxCount = Sfx.count, fxName = Sfx.nameAt, effect = Sfx.effectOut)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J && (J.errors || J.reason)).slice(0, 2000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const names = Array.from({ length: J.value.count(0) }, (_, i) => J.value.nameAt(i));
let bad = 0, notes = 0;
names.forEach((name, i) => { const k = SONGS.findIndex(s => s.name === name); if (k < 0) { console.log("no such tune in chip.js:", name); bad++; return; }
  for (const d of [false, true]) {
    const js = d ? dub(k).steps : SONGS[k].steps, t1 = Date.now(), D = { out: null }, _ = J.value.playedAt(D, i, d), hz = D.out, ms = Date.now() - t1;
    const A = JSON.stringify(js), B = JSON.stringify(hz); notes += js.reduce((n, s) => n + s.length, 0);
    if (A !== B) { bad++; let j = 0; while (A[j] === B[j]) j++; console.log(name + (d ? " (dub)" : ""), "differs at", j, "\n JS " + A.slice(Math.max(0, j - 200), j + 200) + "\n HZ " + B.slice(Math.max(0, j - 200), j + 200)); }
    else console.log(name + (d ? " (dub)" : ""), js.length, "sixteenths, the same", "(" + ms + " ms in Hazel)"); } });
console.log(names.length, "tunes and their dubs,", notes, "notes:", bad ? bad + " differ" : "all the same");
// (^ticket(944)) the music's choice: the page's placeOfGnomeJS and musicStepJS against sound/Dj.hz's where and step, on walks made up here (on the
// land, down under it, into a village, up the trees, riding, in and out of the water, a party now and then), step by step: the DJ the same, the
// place the same, the same tunes mixed in
const app = fs.readFileSync(new URL("../world/app.js", import.meta.url), "utf8");
const DJSRC = app.slice(app.indexOf("  function placeOfGnomeJS()"), app.indexOf("  const musicNow = "));
let q = 5; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
const walk = []; { let x = 40, y = 10, under = false, ride = false, party = false; for (let f = 0; f < 3000; f++) { const r = rnd();
  if (r < 0.02) y = [8, 14, 16, 30, -6][Math.floor(rnd() * 5)]; if (r > 0.97) x = [5, 40, 61, 90][Math.floor(rnd() * 4)]; if (rnd() < 0.01) under = !under; if (rnd() < 0.004) ride = !ride; if (rnd() < 0.002) party = !party;
  walk.push({ x: x + rnd() * 0.5, y, under, ride, party }); } }
const runDj = hz => { const mixes = [], places = [], DJ = { place: "land", dub: false, cand: "land", candAt: 0, wet: 0 }, surf0 = Int32Array.from({ length: 100 }, (_, c) => 10 + (c % 7));
  const S = { g: null, ride: { on: false }, villages: [{ x0: 58, x1: 66 }, { x0: 88, x1: 92 }], party: null, frame: 0 }, SND = { musicOn: true, mix: (t, o) => mixes.push(S.frame + ":" + t + (o && o.dub ? " dub" : "")) };
  // (2026-12-05, ^ticket(981): and a level's own music, the page's dreamMusic and catMusic against Dj.hz level: the home level, the cat level, a dream)
  const isCatStyle = () => S.level === "3", levelOf = k => k === "4" ? { dream: "d" } : {};
  const P = new Function("S", "SND", "DJ", "surf0", "WW", "isCatStyle", "levelOf", "MUSIC", "const placeOfGnome = () => placeOfGnomeJS();\n" + DJSRC + "\nreturn { placeOfGnomeJS, musicStepJS, dreamMusic, catMusic };")(S, SND, DJ, surf0, 100, isCatStyle, levelOf, { land: "Lantern road", under: "Root cellar", village: "Second line", trees: "Garden sun", ride: "Boardwalk" });
  const d = { world: S, dj: DJ, ww: 100, surf0, snd: SND, out: null, isDream: () => S.level === "4", isCat: () => S.level === "3" };
  walk.forEach((w, f) => { S.frame = f; S.level = ["1", "3", "1", "4"][Math.floor(f / 400) % 4]; S.g = f % 997 === 5 ? null : { x: w.x * 1000, y: (10 + w.y) * 1000, under: w.under }; S.ride.on = w.ride; S.party = w.party ? { t: 1 } : null;
    let p; if (hz) { J.value.where(d); p = d.out; if (!J.value.level(d)) J.value.dj(d); } else { p = P.placeOfGnomeJS(); if (!(P.dreamMusic() || P.catMusic())) P.musicStepJS(); } places.push(p + JSON.stringify(DJ)); });
  return { mixes: mixes.join("|"), places: places.join("\n") }; };
const DA = runDj(false), DB = runDj(true); let djBad = 0;
for (const k of ["places", "mixes"]) if (DA[k] !== DB[k]) { djBad++; let j = 0; while (DA[k][j] === DB[k][j]) j++; console.log("DJ", k, "differs at", j, "\n JS " + DA[k].slice(Math.max(0, j - 200), j + 200) + "\n HZ " + DB[k].slice(Math.max(0, j - 200), j + 200)); }
console.log(walk.length, "steps of the music's choice,", DA.mixes.split("|").filter(Boolean).length, "tunes mixed in:", djBad ? "differ" : "all the same");
// (^ticket(944)) the sound effects: dig/sound.js's own (on a stand-in chip that writes down every sound asked of it) against sound/Sfx.hz's data played
// by DigSound.events: the same sounds, in the same order, with the same numbers
const calls = []; const realChip = globalThis.HazelChip;
globalThis.HazelChip = { ...realChip, make: () => ({ sfx: (f, duck = 0) => { calls.push(["sfx", duck]); f(0); }, tone: (...a) => calls.push(["tone", ...a]), hiss: (...a) => calls.push(["hiss", ...a]), seq: (...a) => calls.push(["seq", ...a]), fill: null }) };
new Function(fs.readFileSync(new URL("../dig/sound.js", import.meta.url), "utf8"))(); const DS = globalThis.DigSound; globalThis.HazelChip = realChip;
let fxBad = 0; const fxN = J.value.fxCount(0);
for (let i = 0; i < fxN; i++) { const name = J.value.fxName(i); calls.length = 0; DS[name](); const A = JSON.stringify(calls); calls.length = 0; const d = { out: null, duck: 0 }; J.value.effect(d, name); DS.events(d.out, d.duck); const B = JSON.stringify(calls);
  if (A !== B) { fxBad++; console.log("effect", name, "differs\n JS " + A.slice(0, 400) + "\n HZ " + B.slice(0, 400)); } }
console.log(fxN, "sound effects:", fxBad ? fxBad + " differ" : "all the same");
process.exit(bad || djBad || fxBad ? 1 : 0);
