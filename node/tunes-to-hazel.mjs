// node/tunes-to-hazel.mjs (2026-12-02, ^ticket(943); Matthew: "we have music that it would be fun to see represented with hazel data types that
// describe MIDI sound data"): Gnome world's tunes (world/app.js MUSIC: the land's, under the ground's, the village's, the trees', the ride's), as
// shared/chip.js writes them, written out as Hazel values of world/sound/preamble.hz's Tune into world/sound/Tunes.hz. Run again if a tune changes.
//   node node/tunes-to-hazel.mjs
import fs from "node:fs";
const chip = fs.readFileSync(new URL("../shared/chip.js", import.meta.url), "utf8");
const a = chip.indexOf("const TUNES = ["), b = chip.indexOf("  // ---- a tune as steps");
const TUNES = new Function(chip.slice(a, b) + "\nreturn TUNES;")();
const app = fs.readFileSync(new URL("../world/app.js", import.meta.url), "utf8");
const MUSIC = new Function(app.match(/  const MUSIC = \{[^\n]*\};/)[0] + "\nreturn MUSIC;")();
const names = [...new Set(Object.values(MUSIC))];
const str = s => JSON.stringify(s.replace(/#/g, "s")),   // (a sharp written "s": in a .hz file a number sign begins a comment)
  str0 = s => JSON.stringify(s), list = xs => "[" + xs.join(", ") + "]", flt = x => (Number.isInteger(x) ? x + "." : String(x));
const out = [`# Gnome world's tunes as Hazel values (^ticket(943)), written by node/tunes-to-hazel.mjs from shared/chip.js: ${names.join(", ")}. Each a Tune: its name, its band's style, its tempo in beats a minute, its swing, and its sections; a section its chords (one a bar, "C/D" the bar's halves, a sharp written s as in Fsm), its lead (a bar of sixteen sixteenths: a note, its sharp written s as in fs5, "-" the note before held, "." a rest), how many semitones up, the parts it leaves out, and a style of its own ("" the tune's) #`];
for (const n of names) { const T = TUNES.find(t => t.name === n); if (!T) throw new Error("no tune " + n);
  const secs = T.sections.map(s => `(chords = ${list(s.chords.map(str))}, lead = ${list(s.lead.map(l => str(l.trim())))}, up = ${s.up || 0}, mute = ${list((s.mute || []).map(str))}, style = ${str(s.style || "")})`);
  out.push(`let ${n.replace(/[^A-Za-z]+(.)/g, (_, c) => c.toUpperCase()).replace(/^./, c => c.toLowerCase())} : Tune = (name = ${str(T.name)}, style = ${str(T.style || "")}, bpm = ${flt(T.bpm)}, swing = ${flt(T.swing || 0)}, sections = [\n  ${secs.join(",\n  ")}]);`); }
out.push(`let tunes : [Tune] = [${names.map(n => n.replace(/[^A-Za-z]+(.)/g, (_, c) => c.toUpperCase()).replace(/^./, c => c.toLowerCase())).join(", ")}]`);
fs.writeFileSync(new URL("../world/sound/Tunes.hz", import.meta.url), out.join("\n") + "\n");
console.log("world/sound/Tunes.hz:", names.length, "tunes,", out.join("\n").length, "chars");
