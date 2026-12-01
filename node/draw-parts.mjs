// node/draw-parts.mjs (0.0.197; Matthew, of ^report(76), the tour: "please extend [it] with code for drawing, and each drawn image"):
// for each part of Gnome world's drawing ported to Hazel (world/draw/*.hz), two pictures at a view where it shows: the whole frame,
// every ported part drawn by Hazel, and the part alone, only what its Hazel draws (its layer function, in Hazel, into a canvas of its
// own on a plain backdrop, the camera's transform as draw() sets it). The world made fresh, then 8,000 steps of the speed run, so
// there are tunnels dug; things the first level lacks (coins, a rainbow cloud, beams, rain, leaves, dirt and fire) placed by the
// script by the gnome. For a GitHub runner, never the laptop: headless Chrome over its DevTools protocol (cdp.mjs).
//   node node/draw-parts.mjs [base url] [out dir]
import fs from "node:fs";
import path from "node:path";
import { chrome } from "./cdp.mjs";
const BASE = process.argv[2] || "http://127.0.0.1:8000/", OUT = process.argv[3] || "draw-parts";
fs.mkdirSync(OUT, { recursive: true });
// (^ticket(921), Matthew 2026-12-01: "let's extend this one with a tour of all of the drawing code") and the parts since: the
// mushrooms and piles, the caverns, frogs and bugs, birds, squirrels and beavers, rabbits, villagers, the carpet, the gnome
const KEYS = ["sky", "ground", "wet", "walls", "tunnels", "surface", "rooms", "fixtures", "lodges", "works", "plants", "dark", "weather", "bits", "magic", "flowers",
  "props", "caves", "wild", "birds", "critters", "rabbits", "villagers", "rides", "gnome"];
const READY = "!!(window.WorldTest && WorldTest.S.g && WorldTest.S.built && WorldTest.S.built.ok && window.Hazel && WorldTest.drawParts)";
const BUILT = `(() => { const H = WorldTest.drawParts.hz; return Object.keys(H).every(k => H[k].fn || H[k].err); })()`;
const log = [], say = (...a) => { const s = a.join(" "); console.log(s); log.push(s); };
const result = { when: new Date().toISOString(), parts: [] };
let C = null, code = 0;
try {
  C = await chrome();
  const p = await C.open(BASE + "world/?test=1&" + KEYS.map(k => k + "=act").join("&"), "draw-parts");
  await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 450, deviceScaleFactor: 1, mobile: false });
  await p.until(READY, "the rules built and the world made", 300000);
  say("at load:", JSON.stringify(await p.eval(`(() => { const H = WorldTest.drawParts.hz, o = { search: location.search }; for (const k in H) o[k] = H[k].mode; return o; })()`)));
  await p.eval(`(() => { const T = WorldTest, S = T.S; S.asking = true; const b = document.querySelector('#heroes button[data-hero="girl"]'); if (b) b.click(); T.restartNow();
    S.simFrames = true; T.PERF.on = false; S.map = false; S.noHud = true; for (const id of ["gw-hud", "gw-menu"]) { const x = document.getElementById(id); if (x) x.style.display = "none"; }
    for (const x of document.querySelectorAll(".gw-pad, .gw-touchpad, .gw-tour-say")) x.style.display = "none";
    dispatchEvent(new Event("resize")); S.asking = false; T.bot(true); return true; })()`);
  await p.eval(`(() => { const H = WorldTest.drawParts.hz; for (const k in H) H[k].mode = "act"; WorldTest.drawParts.build(); return true; })()`);
  try { await p.until(BUILT, "every drawing part built", 120000); }
  catch (e) { say("not built:", JSON.stringify(await p.eval(`(() => { const H = WorldTest.drawParts.hz, o = { hazel: !!window.Hazel, jit: !!(window.Hazel && window.Hazel.jitProgram), lib: WorldTest.S.lib };
      for (const k in H) o[k] = { mode: H[k].mode, fn: !!H[k].fn, err: H[k].err, building: H[k].building }; return o; })()`))); if (p.console.length) say("console:", p.console.slice(0, 20).join(" | ")); throw e; }
  result.built = await p.eval(`(() => { const H = WorldTest.drawParts.hz, o = {}; for (const k in H) o[k] = H[k].fn ? { ok: true, ms: Math.round(H[k].ms) } : { ok: false, err: H[k].err }; return o; })()`);
  say("built:", JSON.stringify(result.built));
  for (let k = 0; k < 8000; k += 200) await p.eval(`(WorldTest.tick(200), true)`);
  // the views: each part's, where it shows
  result.views = await p.eval(`(() => { const T = WorldTest, S = T.S, g = S.g, gx = Math.round(g.x / 1000), gy = Math.round(g.y / 1000), V = {};
    const at = (x, y, why) => ({ x: Math.max(0, Math.min(T.WW - 28, Math.round(x))), y: Math.max(0, Math.min(T.WH - 16, Math.round(y))), why });
    const land = c => T.surf0[Math.max(0, Math.min(T.WW - 1, c))];
    const R = S.rivers.find(R => R.plants && R.plants.some(P => P.kind === "lily")) || S.rivers[0];
    const D = S.dams.find(d => d.river) || null, L = S.lodges.find(L => L.river) || null, Vg = S.villages[0], G = S.greats.find(G => G.kind === 30);
    const F = S.flowers.slice().sort((a, b) => b.n - a.n)[0], B = S.boulders[0], Rm = S.rooms[0], H = (S.heartItems || []).find(h => !h.taken);
    V.sky = at(gx - 12, land(gx) - 11, "the land's top, by where the run began");
    V.surface = at(30, land(42) - 8, "the land's top");
    // (underground: the first level is mostly not for digging, and 8,000 steps dig a dozen tiles; so the script digs a tunnel as the
    // gnome would, two rows under the land, 16 tiles long, a dip in its floor, dry, and looks there)
    const x0 = V.surface.x + 4; for (let c = x0 + 4; c < x0 + 20; c++) for (const dr of [2, 3]) { const i = (land(c) + dr) * T.WW + c; T.mat[i] = 0; T.bg[i] = 1; T.wat[i] = 0; }
    for (let c = x0 + 9; c < x0 + 14; c++) { const i = (land(c) + 4) * T.WW + c; T.mat[i] = 0; T.bg[i] = 1; T.wat[i] = 0; }
    V.ground = at(x0, land(x0 + 12) - 5, "a tunnel the script dug, two rows under the land"); V.tunnels = V.ground; V.dark = V.ground;
    V.walls = Rm ? at(Rm.x - 10, Rm.y - 5, "a room") : V.ground; V.rooms = V.walls;
    V.fixtures = G ? at(G.x - 12, G.foot - 10, "a great tree with a ladder up its trunk") : V.walls;
    V.works = Vg ? at(Vg.x0 - 10, Vg.top - 6, "a village's door on the hill") : V.surface;
    V.lodges = D ? at(D.river.x - 6, D.river.level - 7, "a beavers' dam") : L ? at(L.x - 8, L.river.level - 7, "a lodge") : V.surface;
    V.wet = D ? at(D.river.x + D.river.w / 2 - 12, D.river.level - 6, "the river a dam holds back") : R ? at(R.x + R.w / 2 - 12, R.level - 6, "a river") : V.surface;
    const RP = S.rivers.filter(R => R.plants && R.plants.length).sort((a, b) => b.plants.length - a.plants.length)[0];
    V.plants = RP ? at(RP.x + RP.w / 2 - 12, RP.level - 6, "the river with the most plants (" + RP.plants.length + ")") : V.surface;
    V.flowers = F ? at(F.x - 12, land(F.x) - 9, "a clump of flowers") : V.surface;
    V.bits = B ? at(B.c - 12, B.r - 7, "a boulder, set wobbling; dirt and fire placed") : V.ground;
    V.magic = at(V.surface.x, V.surface.y, "coins, a rainbow cloud and beams placed");
    V.weather = at(V.sky.x, V.sky.y, "a shower set going, leaves placed");
    if (H) V.hearts = at(H.x - 12, H.y - 7, "a heart in a gnome's home");
    const Sh = (S.shrooms || [])[0], Cv = (S.caves || [])[0], Fr = (S.frogs || []).find(f => f.mode !== "swim"), Bd = (S.birds || []).find(b => b.kind === "robin" || b.kind === "jay") || (S.birds || [])[0];
    const Bv = (S.beavers || [])[0], M = S.mount, Vl = (S.villagers || [])[0];
    V.props = Sh ? at(Sh.x - 12, land(Sh.x) - 9, "a mushroom on the land") : V.surface;
    V.caves = Cv ? at(Cv.x + Cv.w / 2 - 14, Cv.y + Cv.h / 2 - 8, "a cavern, its bats and fish") : V.ground;
    V.wild = Fr ? at(Fr.x - 12, Fr.y - 8, "a frog, and the bugs about") : V.surface;
    V.birds = Bd ? at(Bd.x - 12, (Bd.R ? Bd.R.level : Bd.y) - 8, "a " + Bd.kind + " and the birds about") : V.surface;
    V.critters = Bv ? at(Bv.px - 12, land(Math.floor(Bv.px)) - 8, "a beaver by its river") : V.surface;
    V.rabbits = M ? at(M.x / 1000 - 12, M.y / 1000 - 8, "Clover, and the wild rabbits") : V.surface;
    V.villagers = Vl ? at(Vl.x - 12, Vl.y - 8, "villagers at home") : V.surface;
    V.rides = at(gx - 12, gy - 10, "the gnome on the magic carpet");
    V.gnome = at(gx - 12, gy - 8, "the gnome, facing us and from the side");
    return V; })()`);
  say("views:", JSON.stringify(result.views));
  const NOW = 31415.9;
  for (const key of KEYS) {
    const v = result.views[key];
    const r = await p.eval(`(() => { const T = WorldTest, S = T.S, P = T.drawParts, L = P.layers, cv = T.canvas, W = cv.width, Hh = cv.height, s = T.tile(), now = ${NOW}, key = ${JSON.stringify(key)}, v = ${JSON.stringify(v)};
      const realNow = performance.now, realRandom = Math.random; performance.now = () => now; let q = 77; Math.random = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
      const keep = { rain: S.rain, windNow: S.windNow, coins: S.coins, rainbows: S.rainbows, beams: S.beams, leaves: S.leaves, parts: S.parts, hearts: S.heartItems }, carpetWas = { have: S.carpet.have, on: S.carpet.on };
      try {
        S.windNow = 0.5; S.camFix = { x: v.x, y: v.y };
        if (key === "weather") { S.rain = 300; S.windNow = 0.9; S.leaves = []; const C = ["#5a8f2a", "#86a92e", "#c2a83a", "#2f7d32", "#fbfbf7", "#d7261e", "#5b6fd6", "#f6c915", "#9b5bd1"];
          for (let k = 0; k < 40; k++) { const petal = k % 3 === 0; S.leaves.push({ x: v.x + 2 + (k * 7.31) % 24, y: v.y + 1 + (k * 3.17) % 12, vy: 0.004, a: k * 0.77, life: 0, col: C[petal ? 4 + k % 5 : k % 4], petal: petal || undefined }); } }
        if (key === "rides") { S.carpet.have = true; S.carpet.on = true; }
        if (key === "magic") { S.coins = []; for (let k = 0; k < 12; k++) S.coins.push({ x: v.x + 3 + k * 1.2, y: v.y + 9 + (k % 3) * 0.7, taken: k % 5 === 0, at: now - 150, ph: (k * 0.55) % 6.283 });
          S.rainbows = [{ k: 3, x: v.x + 19, y: v.y + 4, w: 6, gone: false, back: 0 }]; S.beams = [{ x: v.x + 8, y: v.y + 4, w: 6, at: now - 500, spin: 0.4 }, { x: v.x + 13, y: v.y + 6, w: 6, at: now - 120, spin: 1.9 }]; }
        if (key === "bits") { S.parts = []; const C = ["#c8b48a", "#8b5a2b", "#f8fafc", "#c4b5fd"]; for (const b of S.boulders) b.wob = -1; if (S.boulders[0]) S.boulders[0].wob = 20;
          for (let k = 0; k < 60; k++) { const fire = k % 2 === 0, x = v.x + 2 + (k * 7.31) % 22, y = v.y + 1 + (k * 3.17) % 12; S.parts.push(fire ? { x, y, vx: 0, vy: 0, life: (k * 1.7) % 28, life0: 28, fire: true, col: "#fde047" } : { x, y, vx: 0, vy: 0, life: 20, col: C[k % 4] }); } }
        T.draw();
        const frame = cv.toDataURL("image/png");
        // the part alone: its layer, in Hazel, into a canvas of its own, with the camera's transform as draw() sets it
        // (^ticket(921)) the creatures alone, drawn 2.5 times closer about the middle of the view, so they are not a few pixels high
        const Z = key === "caves" ? 1.5 : ["props", "wild", "birds", "critters", "rabbits", "villagers", "rides", "gnome"].includes(key) ? 2.5 : 1, cxT = v.x + (W / s) / 2, cyT = v.y + (Hh / s) / 2 + (key === "rides" ? 2 : 0);   // (the caverns' ceilings need the room; the carpet, the gnome's height)
        const alone = (s => {
        const c2 = document.createElement("canvas"); c2.width = W; c2.height = Hh; const g2 = c2.getContext("2d");
        for (let y = 0; y < Hh; y += 16) for (let x = 0; x < W; x += 16) { g2.fillStyle = ((x + y) / 16) % 2 ? "#ecebe8" : "#f6f5f2"; g2.fillRect(x, y, 16, 16); }
        const VW = W / s, VH = Hh / s, camX = Math.round((cxT - VW / 2) * s) / s, camY = Math.round((cyT - VH / 2) * s) / s;
        const c0 = Math.max(0, Math.floor(camX) - 1), c1 = Math.min(T.WW - 1, Math.ceil(camX + VW) + 1), r0 = Math.max(0, Math.floor(camY) - 1), r1 = Math.min(T.WH - 1, Math.ceil(camY + VH) + 1);
        const g = S.g, gx = g.x / 1000, gy = g.y / 1000 - 0.45;
        const was = P.hz[key].mode; P.hz[key].mode = "act";
        T.art.lend(g2, s, () => {
          if (key === "sky") { L.skyLayer(now, s, W, Hh, camX, camY, P.storminess()); return; }
          g2.save(); g2.translate(-camX * s, -camY * s);
          const A = {
            ground: () => L.groundLayer(s, c0, c1, r0, r1), wet: () => L.waterLayer(s, c0, c1, r0, r1, now), walls: () => L.wallsLayer(s, c0, c1, r0, r1),
            tunnels: () => L.tunnelsLayer(s, c0, c1, r0, r1), surface: () => L.surfaceLayer(s, c0, c1, r0, r1, now, g), rooms: () => L.roomsLayer(s, c0, c1, r0, r1),
            fixtures: () => { L.fixturesLayer(s, c0, c1, r0, r1); L.treeLaddersLayer(c0, c1, s); }, works: () => L.worksLayer(s, c0, c1), lodges: () => L.lodgesLayer(s, c0, c1, r0, r1),
            plants: () => { L.plantsLayer(s, c0, c1, now); L.liliesLayer(s, c0, c1, now); }, bits: () => { L.bouldersLayer(s, c0, c1, r0, r1, now); L.bitsLayer(s); },
            magic: () => { L.coinsLayer(s, now, c0, c1, r0, r1); L.rainbowsLayer(s, now, c0, c1, r0, r1); }, flowers: () => L.flowersLayer(s, c0, c1, now),
            weather: () => { L.rainLayer(s, c0, c1, r0, r1); L.leavesLayer(s); },
            props: () => { L.shroomsLayer(s, c0, c1); L.pilesLayer(s, c0, c1); }, caves: () => L.drawCaves(c0, c1, r0, r1, s, now),
            wild: () => L.drawWild(s, now, c0, c1, r0, r1), birds: () => { L.birdsLayer(s, now, c0, c1, r0, r1); },
            critters: () => { L.drawSquirrels(c0, c1); L.beaversLayer(L.beaversPlaced(c0, c1, s)); },
            rabbits: () => { L.drawBunnies(c0, c1, now); L.drawClover(c0, c1, now); },
            villagers: () => L.villagersLayer(S.villagers.filter(u => u.x > c0 - 2 && u.x < c1 + 2 && u.y > r0 - 2 && u.y < r1 + 3 && !L.villagerAway(u)), s, now),
            rides: () => L.drawCarpet(g, now, s),
            gnome: () => { L.gnome(g2, (gx - 0.9) * s, (g.y / 1000) * s - 0.48 * s, s * 0.98, 2, true, false, now, g.gear, false, true, false, null);
              L.gnomeProfile(g2, (gx + 0.9) * s, (g.y / 1000) * s - 0.48 * s, s * 0.98, 1, true, true, 0, now, g.gear, null); } };
          if (key === "dark") { g2.restore(); g2.save(); g2.translate(-camX * s, -camY * s); L.darkLayer(s, c0, c1, r0, r1, gx, gy); }
          else A[key]();
          g2.restore(); });
        P.hz[key].mode = was;
        return { c2, c0, c1, r0, r1 }; })(s * Z);
        return { frame, alone: alone.c2.toDataURL("image/png"), view: v, tile: s, zoom: Z, c: [alone.c0, alone.c1], r: [alone.r0, alone.r1], calls: P.hz[key].at ? P.hz[key].at[0] : null };
      } finally { performance.now = realNow; Math.random = realRandom; S.camFix = null; Object.assign(S.carpet, carpetWas); Object.assign(S, { rain: keep.rain, windNow: keep.windNow, coins: keep.coins, rainbows: keep.rainbows, beams: keep.beams, leaves: keep.leaves, parts: keep.parts }); } })()`);
    for (const which of ["frame", "alone"]) fs.writeFileSync(path.join(OUT, `${which}-${key}.png`), Buffer.from(r[which].split(",")[1], "base64"));
    result.parts.push({ key, view: r.view, tile: r.tile, zoom: r.zoom, c: r.c, r: r.r, numbers: r.calls });
    say(`${key}: view ${r.view.x},${r.view.y} (${r.view.why}); the buffer's last call ${r.calls} numbers`);
  }
  if (p.console.length) say("console:", p.console.slice(0, 12).join(" | "));
} catch (e) { say("FAIL: " + (e && e.stack || e)); code = 1; }
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + "\n");
if (C) C.close();
process.exit(code);
