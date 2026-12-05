// node/frame-check.mjs (2026-12-02; Matthew: "let's push draw category to 100%"): the frame. The page's own draw and drawJS (world/app.js,
// run here as they are) against world/draw/Frame.hz: every drawing function of the page a recorder of its name and arguments, the canvas
// a recorder too, the clock pinned, Math.random and the page's rand seeded alike both ways. Frames through every pose of the gnome (on
// the carpet, slow or fast; the jellyfish; riding Clover; fainted; blinking; sliding; striding, fast enough for dust; standing; the cat
// tail's fire; swimming and under), the camera's first frame, eased, stepped and fixed, the stair tree with the gnome in it and not, the
// rain, the rainbows, the vortex, the coins, the villagers and the frogs or none: every call in the same order with the same arguments,
// and what the frame writes (the camera, the rows in view, the sky's drift, the cap's top, the hollow's opening, the stride, the sparks)
// the same.
//   node --stack-size=984 node/frame-check.mjs <hazel-lib.js>
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.self = globalThis;
require(fs.realpathSync(process.argv[2]));
const Hazel = globalThis.Hazel;
const ROOT = new URL("../world/", import.meta.url);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8");
const grab = re => { const m = app.match(re); if (!m) throw new Error("not in app.js: " + re); return m[0]; };
const fn = name => { const k = app.indexOf("  function " + name + "("); if (k < 0) throw new Error("not in app.js: " + name); return app.slice(k, app.indexOf("\n  }\n", k) + 5); };
const k0 = app.indexOf("  function preambleFor("), preambleFor = new Function(app.slice(k0, app.indexOf("\n  }\n", k0) + 5) + "\nreturn preambleFor;")();
function recorder() {
  const log = [];
  const g = { fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, textAlign: "start", textBaseline: "alphabetic", font: "10px sans-serif", lineCap: "butt", globalAlpha: 1, imageSmoothingEnabled: true,
    save() { log.push({ op: "save" }); }, restore() { log.push({ op: "restore" }); }, translate(x, y) { log.push({ op: "translate", x, y }); }, rotate(a) { log.push({ op: "rotate", a }); },
    scale(x, y) { log.push({ op: "scale", x, y }); }, setTransform(...a) { log.push({ op: "setTransform", a }); }, fillRect(...a) { log.push({ op: "fillRect", a, f: this.fillStyle }); } };
  return { g, log };
}
const NAMES = ["pmark", "skyLayer", "skyLightning", "skyBirds", "drawTree", "drawPropRoots", "prepaintNear", "shroomsLayer", "drawFallen", "pilesLayer", "flowersLayer", "drawBunnies", "drawHollow",
  "groundLayer", "drawRootChunks", "wallsLayer", "drawPebbles", "drawCaves", "surfaceLayer", "roomsLayer", "fixturesLayer", "treeLaddersLayer", "drawHouse", "drawSquirrels", "villagersLayer",
  "worksLayer", "lodgesLayer", "plantsLayer", "drawFrog", "bouldersLayer", "coinsLayer", "drawItems", "drawClover", "drawCarpet", "drawJelly", "drawRider", "drawSwimMarks", "drawAim", "rainbowsLayer",
  "drawTalk", "bitsLayer", "waterLayer", "liliesLayer", "drawWild", "rainLayer", "skyFlash", "leavesLayer", "darkLayer", "drawWords", "drawPointers", "drawParty", "hud", "gnome", "gnomeProfile",
  "drawSwaying", "beaversLayer", "drawVortex"];
const dk = app.indexOf("  const drawsOf = () => DRAWS || (DRAWS = {"), dtext = app.slice(app.indexOf("{", dk), app.indexOf("} });", dk) + 1);
const SHORT = [...new Set([...dtext.matchAll(/(?:\{|,)\s*([A-Za-z_$][\w$]*)\s*(?=,|\})/g)].map(m => m[1]))];   // (every bare name in the page's DRAWS table, wherever it sits)
const DEFINED = new Set([...NAMES, "tunnelsLayer", "beaversPlaced", "storminess", "landY", "sway", "villagerAway", "carpetBob", "tailWag", "ladderPush", "tallBox", "greatBox", "bushSprite", "greatSprite", "rand", "fit"]);
const OTHER = SHORT.filter(n => !DEFINED.has(n));
const BODY = `const camTop = () => 0, catHero = () => false, catRider = () => false, sleeping = () => false, bedsLayer = () => {}, dreamLayer = () => {}, halloweenLayer = () => {}, moodLayer = () => {}; const log = REC.log; let ctx = REC.g; const LINE = false, WW = 896, WH = 220; let VW = W0.VW, VH = W0.VH, T = W0.T;
  const S = W0.S, SKYC = W0.SKYC, VIEW = { y0: 0, y1: 0 }, HEADTOP = { x: 0, y: 0 }, SPRITES = { painted: W0.painted };
  const cv = { width: W0.W, height: W0.H }, fit = () => 0;
  const performance = { now: () => W0.clock }; let r1 = 7, r2 = 11;
  const Math = new Proxy(globalThis.Math, { get: (o, k) => k === "random" ? () => (r1 = (r1 * 16807) % 2147483647) / 2147483647 : o[k] });
  const rand = () => (r2 = (r2 * 48271) % 2147483647) / 2147483647;
  const id = x => x && typeof x === "object" ? (Array.isArray(x) ? x.map(id) : x.__id || ("{" + Object.keys(x).join(",") + "}")) : x;
  const rec = n => (...a) => { log.push({ op: n, a: a.map(id) }); };
  ${NAMES.map(n => `const ${n} = rec("${n}");`).join(" ")}
  ${OTHER.map(n => `const ${n} = rec("${n}");`).join(" ")}
  const tunnelsLayer = (...a) => { log.push({ op: "tunnelsLayer", a }); return W0.dug; };
  const beaversPlaced = (c0, c1, s) => ({ __id: "placed:" + c0 + ":" + c1 + ":" + s });
  const storminess = () => W0.storm, landY = c => 30 + (c % 7) * 0.5, sway = (seed, k) => k * Math.sin(seed), villagerAway = v => !!v.away;
  const carpetBob = now => 0.03 * Math.sin(now / 380), tailWag = now => now / 300, ladderPush = (gx, gy, cl) => cl ? 0.1 : 0;
  const tallBox = t => ({ ox: 3 + t.h * 0.2 }), greatBox = G => ({ ox: 6 }), bushSprite = b => ({ __id: "bush" + b.x }), greatSprite = G => ({ __id: "great" + G.x });
  const miscHz = () => false, MSH = {}, miscOf = () => null;
  ${grab(/  const treeReach = [^\n]*\n/)}${grab(/  const treeReachJS = [^\n]*\n/)}${fn("frameState")}
  const FRM = { fn: FH, mode: FH ? "act" : "js" }; const frameHz = () => !!FRM.fn;
  ${grab(/  let DRAWS = null;\n  const drawsOf = [\s\S]*?\} \}\);\n/)}
  ${fn("draw")}${fn("drawJS")}
  return { draw, S, VIEW, HEADTOP, SKYC };`;
const page = (FH, REC, W0) => new Function("FH", "REC", "W0", BODY)(FH, REC, W0);
const pre = fs.readFileSync(new URL("draw/preamble.hz", ROOT), "utf8"), mod = fs.readFileSync(new URL("draw/Frame.hz", ROOT), "utf8");
const t0 = Date.now();
const J = Hazel.jitProgram({ preamble: preambleFor(pre, mod), modules: [{ name: "Frame", text: mod }], tail: "(frame = Frame.frame)" });
if (!J || !J.ok || !J.compiled) { console.log("not compiled:", JSON.stringify(J, (k, v) => typeof v === "function" ? "fn" : v).slice(0, 3000)); process.exit(1); }
console.log("compiled in", Date.now() - t0, "ms");
const POSES = ["carpet slow", "carpet fast", "jelly", "jelly blink", "ride", "faint", "blink", "slide", "stride", "stride fast", "stand", "tail fire", "swim", "under", "party", "climb"];
let bad = 0, calls = 0, n = 0; const tally = {}, tallyB = {}; let sparks = 0, opened = 0;
for (let m = 0; m < 64; m++) {
  const pose = POSES[m % POSES.length], s = [18, 32, 40, 56][m % 4], clock = 10000 + m * 517.3;
  const world = () => {
    const gx = 100 + m * 3.3, gy = 50 + (m % 9);
    const g = { x: gx * 1000, y: gy * 1000, face: m % 2 ? 1 : -1, vx: 0, vy: 30, climb: false, ground: true, swim: false, under: false, gear: m % 5 === 0, air: 300 };
    const S = { g, cam: { x: gx - 12, y: gy - 7, set: m % 7 !== 0 }, camStepped: m % 3 === 0 ? undefined : m % 3 === 1, camFix: m % 13 === 5 ? { x: 80, y: 40 } : null, frame: 1000 + m,
      keys: { up: false, down: false, dig: false }, hurtAt: -1e9, faintAt: 0, carpet: { on: false, vx: 0, face: 1 }, jelly: { on: false }, ride: m % 4 === 0 ? undefined : { on: false },
      tail: { on: false, fly: 0 }, party: null, windNow: [0, 0.3, -0.6][m % 3], rain: m % 6 === 1 ? 300 : 0, rainbows: m % 5 === 2 ? [{}] : [], beams: [], noHud: m % 11 === 4,
      vortex: m % 4 === 1 ? { __id: "vortex" } : null, coins: m % 3 === 2 ? [{}] : [], parts: [], strideAt: m % 2 ? undefined : clock - 30, stride: m % 2 ? undefined : 500 + m,
      trees: Array.from({ length: 12 }, (_, j) => { const t = { __id: "tree" + j, x: gx - 40 + j * 7, h: 4 + j % 5, kind: j % 5, alive: true, seed: j }; if (j % 6 === 2) t.tall = true; return t; }),
      bushes: Array.from({ length: 8 }, (_, j) => ({ __id: "bushobj" + j, x: gx - 30 + j * 9, v: j % 3 })),
      fallen: Array.from({ length: 4 }, (_, j) => ({ __id: "fallen" + j, x: gx - 20 + j * 12, t: { fallAt: 1000 + m - 30 * j } })),
      greats: [{ __id: "great31", x: Math.floor(gx) + (m % 2 ? 0 : 30), foot: Math.floor(gy) + 1, half: 2, kind: 31, v: 3, limbs: [{ y: 6 }, { y: 11 }], ...(m % 3 ? { open: 0.4 } : {}) },
        { __id: "great30", x: gx + 60, foot: 60, half: 1, kind: 30, v: 4, limbs: [{ y: 5 }] }],
      houses: Array.from({ length: 5 }, (_, j) => ({ __id: "house" + j, x: gx - 25 + j * 11, row: 40 + j })),
      villagers: m % 5 === 3 ? undefined : Array.from({ length: 6 }, (_, j) => ({ __id: "vill" + j, x: gx - 15 + j * 6, y: gy - 3 + j, away: j === 2 })),
      frogs: m % 7 === 6 ? undefined : Array.from({ length: 4 }, (_, j) => ({ __id: "frog" + j, x: gx - 4 + j * 3, mode: j % 2 ? "swim" : "sit" })) };
    if (pose.startsWith("carpet")) { S.carpet = { on: true, vx: pose === "carpet fast" ? 60 : 5, face: -1 }; }
    if (pose.startsWith("jelly")) S.jelly = { on: true };
    if (pose === "jelly blink" || pose === "blink") S.hurtAt = clock - 100 - (m % 2) * 100;
    if (pose === "ride") S.ride = { on: true };
    if (pose === "faint") S.faintAt = 5;
    if (pose === "slide") { g.vx = 120; S.keys.down = true; }
    if (pose === "stride") { g.vx = 40; }
    if (pose === "stride fast") { g.vx = -250; S.frame = 1200 + (m % 3); }
    if (pose === "tail fire") { S.tail = { on: true, fly: 3 }; g.ground = false; }
    if (pose === "swim") { g.swim = true; g.vx = 15; g.gear = false; }
    if (pose === "under") { g.under = true; g.ground = false; }
    if (pose === "party") S.party = { t: clock - 2000 };
    if (pose === "climb") { g.climb = true; g.ground = false; S.keys.up = true; }
    return { S, SKYC: { drift: 1.5, at: m % 5 ? clock - 16 : 0 }, VW: 24 + m % 3, VH: 14, T: s, W: 1280, H: 720, painted: 3, clock, storm: (m % 4) * 0.2, dug: m % 2 ? 5 : 0 };
  };
  const ra = recorder(), rb = recorder(), A = page(null, ra, world()), B = page(J.value, rb, world());
  A.draw(); B.draw(); n++;
  for (const [L, T2] of [[ra.log, tally], [rb.log, tallyB]]) for (const e of L) if (["gnome", "gnomeProfile", "drawCarpet", "drawJelly", "drawRider", "drawHollow", "villagersLayer", "drawFrog", "rainLayer", "hud", "drawVortex", "coinsLayer", "rotate", "drawRootChunks"].includes(e.op)) T2[e.op] = (T2[e.op] || 0) + 1;
  sparks += A.S.parts.length; opened += A.S.greats.filter(G => G.open > 0).length;
  const st = P => JSON.stringify([P.S.cam, P.S.camStepped, P.VIEW, P.SKYC, P.HEADTOP, P.S.greats.map(G => G.open), P.S.strideAt, P.S.stride, P.S.parts]);
  const la = JSON.stringify(ra.log) + st(A), lb = JSON.stringify(rb.log) + st(B); calls += ra.log.length;
  if (la !== lb) { bad++; let i = 0; while (la[i] === lb[i]) i++; if (bad < 4) console.log("frame", n, pose, "differs at", i, "\n JS " + la.slice(Math.max(0, i - 400), i + 250) + "\n HZ " + lb.slice(Math.max(0, i - 400), i + 250)); }
}
console.log("JS ran:", JSON.stringify(tally)); console.log("Hazel ran:", JSON.stringify(tallyB)); console.log("sparks", sparks, "hollows opening", opened);
if (JSON.stringify(tally) !== JSON.stringify(tallyB) || !tally.gnome || !tally.gnomeProfile || !tally.drawJelly || !tally.drawRider || !tally.drawHollow || !sparks) bad++;
console.log(n, "frames,", calls, "calls:", bad ? bad + " differ" : "all the same");
process.exit(bad ? 1 : 0);
