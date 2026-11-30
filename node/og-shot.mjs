// node/og-shot.mjs (0.0.178; Matthew, of Gnome world's link pasted into Slack: "Something wrong with the thumbnail for gnome
// world?"; the page had no Open Graph tags, so Slack drew an empty picture): pictures of the game for its link preview,
// 1200 by 630 as Open Graph wants, the game alone (no buttons, map, frame times or tour), at a few moments of the speed run
// from a fresh world; one is kept as world/og.png. For a GitHub runner, never the laptop: headless Chrome over its DevTools
// protocol (cdp.mjs).
//   node node/og-shot.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "og-shots";
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const MOMENTS = [0, 600, 5000, 13000, 13500, 14000, 14500, 15000, 16000, 17000];   // (steps of the speed run before each picture)
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "og");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  // the girl, a fresh world, the speed run on; the page's own frames held, so only the test steps the world
  await p.eval(`(() => { const T = WorldTest, S = T.S; S.asking = true; document.querySelector('#heroes button[data-hero="girl"]').click(); T.restartNow();
    S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; for (const id of ["gw-hud", "gw-menu"]) { const x = document.getElementById(id); if (x) x.style.display = "none"; }
    for (const x of document.querySelectorAll(".gw-pad, .gw-touchpad, .gw-tour-say")) x.style.display = "none";
    dispatchEvent(new Event("resize")); S.asking = false; T.bot(true); return true; })()`);
  await sleep(500);
  let done = 0;
  for (const at of MOMENTS) {
    const n = at - done; if (n > 0) { for (let k = 0; k < n; k += 200) await p.eval(`(WorldTest.tick(${Math.min(200, n - k)}), true)`); done = at; }
    const st = await p.eval(`(() => { const T = WorldTest, S = T.S; S.banner = null; S.talk = null; T.draw(); const g = S.g, cv = document.getElementById("world");
      return { phase: T.BOT.phase, gnome: [+(g.x / 1000).toFixed(1), +(g.y / 1000).toFixed(1)], canvas: [cv.width, cv.height], window: [innerWidth, innerHeight] }; })()`);
    const file = `og-${String(at).padStart(5, "0")}.png`;
    await p.shot(path.join(OUT, file));
    say(`${file}: step ${at}, ${JSON.stringify(st)}`);
  }
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
