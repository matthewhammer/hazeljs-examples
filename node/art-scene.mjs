// node/art-scene.mjs (0.0.179; Matthew, of Gnome world's link preview, showing a garden scene of cartoon creatures: "instead of
// the RHS text in the thumbnail -- do a collage of the artwork", "Like that, but with our artwork"): a scene drawn by the game's
// own painters (WorldTest.art), its characters large: the gnome with his lantern, Clover the rabbit, a frog, a robin and a
// squirrel on the ground; the girl on the magic carpet, the flying jellyfish, bees, a dragonfly and a butterfly in the air; a
// leafy tree, the game's flowers and clouds. 1200 by 1056, for the right of the card tools/make-thumbs.py draws (150 by 132
// there). For a GitHub runner, never the laptop: headless Chrome over its DevTools protocol (cdp.mjs).
//   node node/art-scene.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "art-scene";
fs.mkdirSync(OUT, { recursive: true });
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && WorldTest.art)";
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };

// the scene, in the page: tiles of S px, the ground's line at GY tiles; everything placed in tiles
const SCENE = `(() => {
  const T = WorldTest, A = T.art, S = T.S, W = 1200, H = 1056, s = 190, GY = 4.75, now = 1000;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  const keep = { carpet: S.carpet, jelly: S.jelly, hero: S.hero, wind: S.windNow };
  try {
    // the sky, the sun, far hills
    const sky = c.createLinearGradient(0, 0, 0, GY * s); sky.addColorStop(0, "#7cc4ef"); sky.addColorStop(1, "#dcf1fb"); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const sx = 5.55 * s, sy = 0.75 * s, glow = c.createRadialGradient(sx, sy, 0.2 * s, sx, sy, 1.1 * s); glow.addColorStop(0, "rgba(255,244,190,0.9)"); glow.addColorStop(1, "rgba(255,244,190,0)");
    c.fillStyle = glow; c.fillRect(0, 0, W, H); c.fillStyle = "#fff3b0"; c.beginPath(); c.arc(sx, sy, 0.42 * s, 0, 7); c.fill();
    for (const [x, y, w, sh] of [[0.55, 0.15, 3.0, 2], [3.6, 0.55, 2.3, 5], [-0.6, 1.35, 1.8, 7]]) { const a = A.cloudArt(sh, w, false); c.drawImage(a.cv, x * s, y * s, w * s, w * 0.5 * s); }
    c.fillStyle = "#a8d48a"; c.beginPath(); c.ellipse(1.6 * s, (GY + 0.35) * s, 3.4 * s, 1.25 * s, 0, 0, 7); c.fill();
    c.fillStyle = "#93c873"; c.beginPath(); c.ellipse(5.4 * s, (GY + 0.45) * s, 3.2 * s, 1.15 * s, 0, 0, 7); c.fill();
    // the leafy tree, at the left
    c.save(); c.translate(0.45 * s, GY * s); c.scale(s / 25, s / 25); A.leafyTree(c, 11, { h: 118 }); c.restore();
    // the ground: grass, soil
    const soil = c.createLinearGradient(0, GY * s, 0, H); soil.addColorStop(0, "#8a5a32"); soil.addColorStop(1, "#4a2f1a"); c.fillStyle = soil; c.fillRect(0, GY * s, W, H - GY * s);
    c.fillStyle = "#5aa83a"; c.fillRect(0, GY * s - 0.06 * s, W, 0.16 * s); c.fillStyle = "#468f2c"; c.fillRect(0, GY * s + 0.1 * s, W, 0.04 * s);
    c.fillStyle = "rgba(40,24,12,0.35)"; for (const [x, y, r] of [[0.8, 4.8, 0.06], [2.9, 5.1, 0.05], [4.4, 4.75, 0.07], [5.6, 5.2, 0.05], [1.9, 5.35, 0.04]]) { c.beginPath(); c.ellipse(x * s, y * s, r * s * 1.5, r * s, 0, 0, 7); c.fill(); }
    S.windNow = 0.15;
    // the flowers, behind the characters
    A.lend(c, s, () => { for (const [x, n, v, k] of [[0.15, 2, 3, 2], [1.5, 3, 0, 5], [3.75, 2, 4, 8], [4.95, 2, 1, 11], [6.1, 3, 2, 14]]) A.drawFlowers({ x: k, n, v }, x * s, GY * s, now); });
    // the ground's characters: a squirrel by the tree, the gnome with his lantern, a robin, Clover, a frog
    c.save(); c.translate(0.95 * s, GY * s); c.translate(0, -0.1 * s); A.squirrelBody(c, s * 2, { face: 1, kind: 0, id: 1 }, false, true); c.restore();
    { const K = A.BIRD.robin, u = s * K.L * 2.6; c.save(); c.translate(3.4 * s, GY * s - 0.3 * u); A.birdBody(c, u, K, 0, true, now, 3); c.restore(); }
    A.drawRabbit(c, 4.55 * s, GY * s, s, { face: -1, k: 1.1, pose: "sit", t: 0, gy: GY * s, fur: A.RABBIT_FUR[0], now });
    { const k = 1.7, s2 = s * k; A.lend(c, s2, () => A.drawFrog({ x: 5.7 / k, y: GY / k, face: -1, mode: "sit", tongue: -1e9, croak: 0, tx: 5.7 / k, ty: GY / k }, s2, now)); }
    // (Matthew: "the father gnome's face is obscured. Move him to the foreground?") the gnome last of the ground's characters, a
    // little larger and lower than the ground's line, in front of the others
    A.gnome(c, 2.3 * s, (GY + 0.12 - 0.62) * s, s * 1.26, 2, true, false, now, false, false, true, false, null, "dad");
    // in the air: the girl on the magic carpet, the jellyfish, bees, a dragonfly, a butterfly
    S.hero = "girl"; S.carpet = { have: true, on: true, vx: 0, vy: 0, face: 1, ph: 0, wisps: null };
    const gc = { x: 1950, y: 1800, face: 1, vx: 0, vy: 0 };
    A.lend(c, s, () => A.drawCarpet(gc, now, s));
    A.gnome(c, 1.95 * s, (1.8 - 0.48) * s, s * 0.98, 2, true, false, now, false, false, false, false, null, "girl");
    S.jelly = { have: true, on: true, vx: 0, vy: 0, beat: 0, lean: 0, face: 1, glowAt: -1e9, rings: [] };
    A.lend(c, s, () => A.drawJelly({ x: 4950, y: 1900, face: 1, vx: 0, vy: 0 }, now, s));
    // (the bugs drawn larger than in the game, at k times the tile, so they read in a small picture)
    for (const [k, b] of [[1.5, { kind: "dragon", x: 3.35, y: 2.45, face: -1, id: 2, col: "#2bb3a3" }], [1.9, { kind: "bee", x: 3.85, y: 3.35, face: 1, id: 5 }],
      [1.9, { kind: "bee", x: 5.75, y: 3.45, face: -1, id: 9 }], [1.8, { kind: "fly", x: 1.55, y: 3.3, face: 1, id: 4, col: "monarch" }]]) {
      const s2 = s * k; A.lend(c, s2, () => A.drawBug({ ...b, x: b.x / k, y: b.y / k }, s2, now)); }
  } finally { S.carpet = keep.carpet; S.jelly = keep.jelly; S.hero = keep.hero; S.windNow = keep.wind; }
  return cv.toDataURL("image/png");
})()`;

let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1", "art");
  await p.until(READY, "the rules built and the world made", 300000);
  const url = await p.eval(SCENE);
  fs.writeFileSync(path.join(OUT, "scene.png"), Buffer.from(url.split(",")[1], "base64"));
  say("scene.png written");
  if (p.console.length) say("console:", p.console.slice(0, 8).join(" | "));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
