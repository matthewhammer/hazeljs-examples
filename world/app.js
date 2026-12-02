// hazeljs-examples, Gnome world (0.0.76; Matthew, 2026-11-23: "I'd like a new variation of gnome dig. This one is called
// 'gnome world.', until I think of a better name"; "move the gnome in a sub-tile way"; "a world that's larger than one
// screen"; "fill the entire available screen with game tiles in full screen mode"; "the feel of a platform NES/SNES game ---
// we scroll the level smoothly to center the gnome we control"; "at least 8 or 16 screen fulls of width, and maybe 4 or 8
// screen fulls of height, between deep underground and trees and tree houses"). The world, 896 tiles across and 208 down
// (32 screens of 28 by 13 of 16; 448 by 128 until 0.0.102), planned by Hazel (World.plan: the land, the rock, the rivers, the beavers, the
// villages, the great trees, the places under the ground), and built here into its tiles. Every frame the gnome takes a step
// in Hazel (World.step: running, jumping, climbing, digging, swimming), the beavers think in Hazel ten times a second
// (World.beaver), and how high a dam holds its river is Hazel (World.water_row); here, the water seeping through the ground,
// the boulders falling, the camera, and the drawing.
//
// (Matthew: "please get inspired by the artwork of Rien Poortvliet ... This is a key inspiration. And we should give credit";
// "We aren't copying any image/illustration, but we are drawing inspiration and giving credit") The pictures are inspired by
// Rien Poortvliet's paintings for Gnomes (Wil Huygen and Rien Poortvliet, 1976): the woods, the gnomes' homes among the roots,
// the earth in cutaway. All of them are our own, drawn here; none of his is copied. The roots, the ground and the trees are
// Gnome dig's (and its trees Messed Up Dress Up's).
//
// (Matthew: "Or just use hazel jit as you prototype the game logic") The rules run compiled by hazel-jit: Hazel's library
// from the hazeljs branch's build (hazelgrove/hazel#2857), whose Hazel.jitProgram compiles them as the page loads; where that
// does not load, hazeljs 0.0.16 from npm runs them interpreted (?lib=npm asks for it), slower: a step 4 ms with 0.0.4, not 0.02.
(async () => {
  "use strict";
  // (0.0.104; Matthew, 2026-11-24: on the iPad, while walking, "the screen zooms into some form that gets stuck", only the
  // background hills to be seen; out of full screen it is right again, back in full screen wrong again; and "the ipad has a
  // broken screen, and I'm not sure if the input from touching meets the usual input expectations") What the page meets, kept
  // from its start for 🐞 under ⚙️ Advanced: the last errors, the touches (how many at once, pinches), and the page's zoom
  const WATCH = { t0: performance.now(), errors: [], touchMax: 0, multi: 0, gestures: 0, gesturesBlocked: 0, pointers: {}, lastTouch: null, zoomMin: 1, zoomMax: 1, zoomAt: null, zoomResets: 0 };
  const noteError = (msg, where) => { const k = String(msg).slice(0, 160), e = WATCH.errors.find(x => x.msg === k);
    if (e) { e.n++; e.last = performance.now(); } else { WATCH.errors.push({ msg: k, where: where || "", n: 1, first: performance.now(), last: performance.now() }); if (WATCH.errors.length > 8) WATCH.errors.shift(); } };
  addEventListener("error", e => noteError(e.message || e.error, e.filename ? `${String(e.filename).split("/").pop()}:${e.lineno}:${e.colno}` : ""));
  addEventListener("unhandledrejection", e => noteError("(promise) " + (e.reason && e.reason.message || e.reason)));
  document.addEventListener("touchstart", e => { const n = e.touches.length; WATCH.touchMax = Math.max(WATCH.touchMax, n); if (n >= 2) WATCH.multi++;
    const t = e.touches[0]; if (t) WATCH.lastTouch = { x: Math.round(t.clientX), y: Math.round(t.clientY), n, at: performance.now() }; }, { capture: true, passive: true });
  document.addEventListener("pointerdown", e => { WATCH.pointers[e.pointerType || "?"] = (WATCH.pointers[e.pointerType || "?"] || 0) + 1; }, { capture: true, passive: true });
  if (window.visualViewport) { const vz = () => { const z = visualViewport.scale; WATCH.zoomMin = Math.min(WATCH.zoomMin, z); WATCH.zoomMax = Math.max(WATCH.zoomMax, z); if (Math.abs(z - 1) > 0.01) WATCH.zoomAt = performance.now(); };
    visualViewport.addEventListener("resize", vz); visualViewport.addEventListener("scroll", vz); }
  const LIB_JIT = "https://build.hazel.org/hazeljs/hazel-lib.js", LIB_NPM = "https://cdn.jsdelivr.net/npm/hazeljs@0.0.16/hazel-lib.js";   // (0.0.177: 0.0.16, with the arrays, cells and actions)
  const WATER_PROGRAM = "water", WATER_TAIL = "(step = WaterAct.step)";   // (0.0.173: the water's action, its own program)
  const PROGRAM = "world", MODULES = ["World", "Fly", "Tail", "Ride", "Boulder", "Pickup", "Wind", "Bunny", "Frog", "Bird", "Jelly", "Water", "Path", "Plan", "Rivers", "Folk", "Beavers"];
  const TAIL = "(plan = World.plan, ground = World.ground, village = World.village, furnish = World.furnish, limbs = World.limbs, styles = World.styles, beaver = World.beaver, water_row = World.water_row, step = World.step, roots = World.roots, threads = World.threads, greet = World.greet, dig_steps = World.dig_steps, fly = Fly.step, tail = Tail.step, ride_pre = Ride.pre, ride_post = Ride.post, boulder = Boulder.step, pickup = Pickup.step, wind = Wind.step, bunny = Bunny.step, frog = Frog.step, bird = Bird.step, swim = Bird.swim, jelly = Jelly.step, water_down = Water.down, water_across = Water.across, way = Path.way, plan_order = Plan.order, plan_trees = Plan.trees, plan_nearest = Plan.nearest, plan_chunk = Plan.chunk, rivers_hold = Rivers.hold, rivers_pump = Rivers.pump, rivers_starts = Rivers.starts, rivers_next = Rivers.next, rivers_rain = Rivers.rain, rivers_dry = Rivers.dry, folk_walk = Folk.walk, folk_squirrel = Folk.squirrel, folk_bug = Folk.bug, folk_hawk = Folk.hawk, beavers_step = Beavers.step)";
  const KEY = "hazeljs-examples/world/";
  const Q = new URLSearchParams(location.search);
  const $ = id => document.getElementById(id);
  const text = async path => { const r = await fetch(path, { cache: "no-cache" }); if (!r.ok) throw new Error(path + ": " + r.status); return (await r.text()).replace(/\s+$/, ""); };
  const load = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.body.append(s); });
  const kept = (k, dflt) => { try { const v = JSON.parse(localStorage.getItem(KEY + k)); return v === null ? dflt : v; } catch (e) { return dflt; } };
  const keep = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* this visit only */ } };
  // (2026-12-01; Matthew: "If we are doing background work, let's show that in the HUD for Gnome World. Like: JIT compiling rules,
  // or whatever else", and "just add another line, below everything else, with a timer for how that's been happening") the work
  // going on behind the game, each with when it began (the real clock: a test ties performance.now to the steps); the HUD's last line
  const BG = new Map();
  const bgStart = (k, what) => { const b = BG.get(k); if (b) b.what = what; else BG.set(k, { what, t0: Date.now() }); };
  const bgEnd = k => BG.delete(k);
  // (2026-12-01; Matthew, his fps 9 with three Gnome world tabs open, 54 with one: "Is there a way for Gnome World to warn about
  // multiple tabs without violating the user's privacy?" ... "bright pink background, black text, says 'more than one tab: N tabs
  // open now'") The tabs of this site in this browser count each other on a BroadcastChannel: nothing leaves the computer, nothing
  // is kept, no permission asked. Every 2 s a tab asks "who is here?" and each other Gnome world tab answers at once (a message,
  // unlike a timer, is not held back in a hidden tab); those heard from in the last 5 s are counted. Firefox and Chrome run a
  // site's tabs in one process, taking turns: a hidden tab's timers and compiling take this one's frames
  const TABS = { id: Math.random().toString(36).slice(2), seen: new Map(), n: 1 };
  try {
    const ch = new BroadcastChannel("gnome-world-tabs");
    ch.onmessage = e => { const m = e.data || {}; if (!m.id || m.id === TABS.id) return;
      if (m.bye) TABS.seen.delete(m.id); else TABS.seen.set(m.id, Date.now());
      if (m.ask) ch.postMessage({ id: TABS.id }); };
    const ask = () => { const t = Date.now(); for (const [k, at] of TABS.seen) if (t - at > 5000) TABS.seen.delete(k); TABS.n = 1 + TABS.seen.size; ch.postMessage({ id: TABS.id, ask: true }); };
    ask(); setInterval(ask, 2000);
    addEventListener("pagehide", () => { try { ch.postMessage({ id: TABS.id, bye: true }); } catch (e) { /* closing */ } });
  } catch (e) { /* no BroadcastChannel: no count */ }
  // (2026-12-01; Matthew: "we want to speedrun with all JS and speedrun with maximum Hazel, as part of gnome world CI") ?all=js or
  // ?all=hazel: every Hazel/JS choice one way, unless the address names it: the drawing's and the update's parts (act or js), the
  // water (act or js), the folk (hazel or js), the rules (?rules=plain: the page's ⚡, plain.js and the twins). Nothing is kept
  // on this device by it. The trials on another library (?birds=call, ?keys=hazel) are not among them
  // (2026-12-01; Matthew: "I'd like a simple way to toggle between: mixture, all JS, maximum Hazel (eventually 100%, but for now,
  // whatever the max is)") the same, kept on this device: ⚙️ Hazel/JS Balance's switch at its top, BALANCE "mix" (each choice as
  // ticked below it), "js" or "hazel"; the address's ?all= over it
  const BALANCE = ["js", "hazel"].includes(kept("balance", "mix")) ? kept("balance", "mix") : "mix";
  let ALL = Q.get("all") === "js" ? "js" : Q.get("all") === "hazel" ? "hazel" : Q.get("all") === "mix" ? null : BALANCE === "mix" ? null : BALANCE;
  if (ALL) { for (const k of ["beavers", "birds", "bits", "boulders", "cavelife", "caves", "critters", "dark", "fixtures", "flowers", "drift", "takes", "make", "gnome", "ground", "houses", "lodges", "things", "trees", "magic", "pebbles", "plants", "props", "rabbits", "rides", "rooms", "sky", "surface", "tunnels", "villagers", "walls", "weather", "wet", "wild", "works"]) if (!Q.has(k)) Q.set(k, ALL === "js" ? "js" : "act");
    if (!Q.has("water")) Q.set("water", ALL === "js" ? "js" : "act"); for (const k of ["folk", "rivers", "plan", "way"]) if (!Q.has(k)) Q.set(k, ALL === "js" ? "js" : "hazel");   /* (the rivers, the speed run's planning and its way: 0.0.216) */ if (!Q.has("rules")) Q.set("rules", ALL === "js" ? "plain" : "hazel"); }
  // ---- (0.0.140; Matthew, 2026-11-26: "N has an idea for a new gnome world level"; "I want the current 'default/start world' to
  // be consistent in ongoing versions"; "let's be sure to save any seed numbers we use"; "let's be sure to save any structure not
  // entirely determined by that seed number to the .json file") The levels (levels.json): each one's seed, whether a gnome may
  // dig there, and all that is placed by hand, not by the seed. Read once, as the page opens; without it, the first level alone
  const LEVELS = await fetch("levels.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).catch(() => null) || { levels: { 1: { name: "Gnome world", seed: 7, dig: true } } };
  const levelOf = id => (LEVELS.levels && LEVELS.levels[id]) || null;
  // ---- (0.0.115; ^ticket(852); Matthew: on the iPad, in Safari, "sometimes every foreground component (everything but the back
  // hills) disappears. Then it sometimes reappears again, or never does"; not on the Linux laptop, in Firefox; since the world
  // grew bigger and more detailed) The pictures the page keeps, as canvases: Safari has a cap on all of them together (about 384 MB
  // on many iPads), and past it getContext gives no context, so the first picture painted then threw, and the rest of the frame
  // went undrawn, all but the sky and hills, drawn first and straight to the screen; till its garbage collector let go of enough
  // old canvases. So: every picture's canvas is made here, counted (CANVAS.px), and let go of at once (width and height 0, which
  // Safari frees then and there, not at its next collection); on an iPad or iPhone the caches are kept smaller; and a canvas that
  // cannot be made frees every picture kept, once a frame, and tries again, else gives a 1×1 blank one, drawn as nothing, so a
  // frame never stops half way. What happened is kept for 🐞 (and in this browser, for the next visit). ?canvasCap=MB imitates
  // Safari's cap, for trying it on a computer
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) || (q => q.has("ios") || q.get("test") === "ios")(new URLSearchParams(location.search));   // (?ios=1, or ?test=ios with the test hooks: its budgets, on a computer; one parameter, for the GitHub check, whose way of opening a page loses a second)
  const CANVAS = { px: 0, peak: 0, made: 0, freed: 0, fails: 0, failPx: 0, firstFail: null, lastFail: null, purges: 0, lastPurge: null, purgeFrame: -1,
                   cap: (() => { const q = new URLSearchParams(location.search).get("canvasCap"); return q ? Number(q) * 1e6 / 4 : Infinity; })(),
                   hard: IOS ? 64e6 : Infinity };   // (pixels: the page's own limit, 256 MB on iOS, past which the caches let go first)
  function newCanvas(w, h) {
    w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h)); const px = w * h;
    if (CANVAS.px + px > CANVAS.hard) purgePictures("past the page's own limit");
    for (let k = 0; k < 2; k++) {
      let cv = null, g = null;
      if (CANVAS.px + px <= CANVAS.cap) { cv = document.createElement("canvas"); cv.width = w; cv.height = h; try { g = cv.getContext("2d"); } catch (e) { g = null; } }
      if (g && cv.width === w && cv.height === h) { cv._px = px; CANVAS.px += px; CANVAS.made++; if (CANVAS.px > CANVAS.peak) CANVAS.peak = CANVAS.px; return cv; }
      if (cv) cv.width = cv.height = 0;
      CANVAS.fails++; CANVAS.failPx = px; CANVAS.lastFail = new Date().toISOString(); if (!CANVAS.firstFail) CANVAS.firstFail = CANVAS.lastFail;
      keep("canvasTrouble", { at: CANVAS.lastFail, first: CANVAS.firstFail, fails: CANVAS.fails, keptMpx: +(CANVAS.px / 1e6).toFixed(1), peakMpx: +(CANVAS.peak / 1e6).toFixed(1), wantPx: px, purges: CANVAS.purges });
      if (k === 0) purgePictures("a canvas could not be made");
    }
    const b = document.createElement("canvas"); b.width = b.height = 1; b._blank = true; return b;   // (drawn as next to nothing; let go of with the caches)
  }
  function dropCanvas(cv) { if (!cv || !cv._px) return; CANVAS.px -= cv._px; cv._px = 0; cv.width = cv.height = 0; CANVAS.freed++; }
  const SND = window.DigSound || null;
  // (^ticket(902)) numbers with their thousands marked, by one formatter made as the page loads: the first toLocaleString sets up
  // the browser's number formats (12 ms in Node on the laptop), and the HUD's first line of the speed run's dig took a 70 ms frame
  const NUMF = new Intl.NumberFormat(); NUMF.format(1234);   // (Gnome dig's music and sounds, dig/sound.js)

  // ---- the world's tiles: what is there (mat), its water (wat: for ground, the share of its pores full; for air, the share of
  // the tile full of water), what is behind an open tile (bg), what is on it (fix), a gem in it, roots in it, a digging's cracks
  // (0.0.102; Matthew, 2026-11-24: "To make the world all 'fit', let's extend the entire world to be larger, in terms of tiles")
  // twice as wide, and 80 rows more sky over the land (SKY), for trees three times as tall
  const WW = 896, WH = 208, NN = WW * WH, SKY = 80;
  const AIR = 0, SOIL = 1, CLAY = 2, SAND = 3, SSTONE = 4, SHALE = 5, LIME = 6, GRANITE = 7, MASON = 8, TIMBER = 9;
  const B_NONE = 0, B_DUG = 1, B_PLASTER = 2, B_WOOD = 3, B_STAIR = 4, B_CAVE = 5;
  const CAVE = new Uint8Array(NN);   // (0.0.127: 1, a tile of one of the caverns, as the world was made)
  // (0.0.131; ⏱ on this laptop: the water 1.61 ms of a step's 1.68, 96%; and the speed run's crawl on N's laptop) The water in
  // blocks of 8 tiles square, each stepped only while awake: while water moves in it (more than a ten-thousandth of a tile's in
  // a step), and for a second and a half after. Water moving wakes its block, and the one beside, over or under it when the tile
  // is at the block's edge (they may follow); a tile dug, the rain, a river's level changing, the pumps wake theirs; all of them
  // as the world is made or loaded. Asleep, a block's water stays as it is: still, or moving less than that. Where it never
  // stops (a river's water seeping down through sand toward the village's pumps, which draw it off), its blocks stay awake
  // (0.0.151, ^ticket(904); Matthew, 2026-11-27, choosing from ^report(69): "Yes, a thousandth") Water moving keeps its block awake only
  // when a tile's move in a step is more than a thousandth of a tile (WAKE_EPS; a ten-thousandth till 0.0.150): most of the water's
  // work had been seepage under a thousandth, from the rivers toward the villages' pumps, and now it settles a second and a half
  // after it is left alone, till digging, the rain or a river wakes it. The speed run 2.2 times as fast; tunnels and caves fill more
  // slowly (24% fewer open tiles flooded after 10,000 steps). QEPS stays a river's own test of a tile not at its level
  const WAKE_FOR = 90, QEPS = 1e-4, WAKE_EPS = 1e-3, WSH = 3, WM = 7, WBC = Math.ceil(WW / 8), wakeTill = new Int32Array(WBC * Math.ceil(WH / 8));
  const wakeNear = (c, r, t = S.frame + WAKE_FOR) => { if (c < 0 || c >= WW || r < 0 || r >= WH) return; const k = (r >> WSH) * WBC + (c >> WSH), cm = c & WM, rm = r & WM; wakeTill[k] = t;
    if (cm === 0) { if (c > 0) wakeTill[k - 1] = t; } else if (cm === WM && c + 1 < WW) wakeTill[k + 1] = t;
    if (rm === 0) { if (r > 0) wakeTill[k - WBC] = t; } else if (rm === WM && r + 1 < WH) wakeTill[k + WBC] = t; };
  const wakeAll = () => wakeTill.fill(S.frame + 300);
  const F_LADDER = 1, F_PLAT = 2, F_STAIR = 3, F_BRIDGE = 4, F_HATCH = 5, F_DOOR = 6;
  const mat = new Uint8Array(NN), wat = new Float32Array(NN), bg = new Uint8Array(NN), fix = new Uint8Array(NN), gem = new Uint8Array(NN), root = new Uint8Array(NN), stone = new Uint8Array(NN), shape = new Uint8Array(NN), treeMask = new Uint8Array(NN);
  const surf0 = new Int32Array(WW), top = new Int16Array(WW);   // (the land's surface as made; the highest solid tile now; 2026-12-01: surf0 an Int32Array, as Hazel's arrays are, so it crosses as it is; top stays an Int16Array, its bytes in every save)
  const at = (c, r) => r * WW + c;
  const inside = (c, r) => c >= 0 && c < WW && r >= 0 && r < WH;
  // each kind of ground, from Hazel (World.ground): its pores (0 to 1), water's flow through it (a share of the pores a step), the
  // share that clings, the steps to dig it, its color
  const PORES = new Float32Array(10), FLOW = new Float32Array(10), CLING = new Float32Array(10), DIG = new Uint8Array(10), COLOR = [], NAME = [];
  // (0.0.95) the steps a tile takes to dig, from the rules (World.dig_steps), for each digger (none, the good, the super, both: 0.0.138), each kind
  // of ground, and each band of rows: the ground, the bedrock (the last four rows) and the world's floor (the very last)
  const DIGT = new Uint8Array(4 * 10 * 3);
  const digSteps = (m, r, tool) => m > 9 ? 0 : DIGT[((Math.min(3, Math.max(0, tool | 0)) * 10 + m) * 3) + (r >= WH - 1 ? 2 : r >= WH - 4 ? 1 : 0)];
  const S = { built: null, lib: "", libFailed: false, plan: null, seed: kept("seed", (levelOf("1") || {}).seed || 7), level: "1", away: {}, points: 0, rivers: [], dams: [], lodges: [], beavers: [], rooms: [], villages: [],
    greats: [], trees: [], bushes: [], shrooms: [], flowers: [], rootSets: [], threadSets: [], rootPlan: [], boulders: [], ducts: [], lamps: [], items: [], houses: [], bridges: [], smoke: [], parts: [], drops: [], rain: 0, rainAt: 0,
    styles: [], dry: [], works: new Map(), windNow: 0.2, leaves: [], g: null, hero: kept("hero", "dad"), hearts: 5, gems: kept("gems", 0), hurtAt: -1e9, faintAt: 0, start: { x: 12500, y: 0 }, keys: { left: false, right: false, up: false, down: false, dig: false, dash: false },
    jumpQueued: false, cam: { x: 0, y: 0, set: false }, frame: 0, rules: Q.get("rules") === "plain" ? "plain" : "hazel",   /* (2026-12-01: the rules plain JavaScript only under 🟨 All JavaScript, ?all=js, or ?rules=plain; no longer kept, nor set by a save) */ map: kept("map", true), use: kept("use", "clover"), banner: null, places: [], stepMs: [], beaverAt: 0, damAt: 0, minimapAt: -1e9, dirty: true };
  // (0.0.133; Matthew: "on the kids' machines, I'd like a mode under advanced that uses plain JS for everything, to give them the
  // best possible performance when it's challenged. I don't want that to be the default, but I want it to be saved in the .json
  // save files once they enable it.") ⚡: the rules the game calls as it plays in plain JavaScript (plain.js: the gnome's step,
  // the beavers', the river's level; the page's own flyJS and tailJS for the carpet and the cat tail), Hazel's for what is done
  // once (the world's plan, its villages and trees); off unless chosen; kept on this device, and in a save made with it on
  let plainView = null, plainOf = null;
  const H = () => { if (!(S.built && S.built.ok)) return null; const v = S.built.value; if (S.rules !== "plain" || !window.WorldPlain) return v;
    if (plainOf !== v) { plainOf = v; plainView = { ...v, step: window.WorldPlain.step, beaver: window.WorldPlain.beaver, water_row: window.WorldPlain.water_row, fly: undefined, tail: undefined, ride_pre: undefined, ride_post: undefined, boulder: undefined, pickup: undefined, wind: undefined, bunny: undefined, frog: undefined, bird: undefined, swim: undefined, jelly: undefined, water_down: undefined, water_across: undefined, way: undefined, plan_order: undefined, plan_trees: undefined, plan_nearest: undefined, plan_chunk: undefined, rivers_hold: undefined, rivers_pump: undefined, rivers_starts: undefined, rivers_next: undefined, rivers_rain: undefined, rivers_dry: undefined }; }
    return plainView; };
  // (2026-12-01; Matthew: "I selected 'most hazel' after that --- it should undo that check, or we should just remove it since it's
  // now redundant and thus confusing") Under 🌰 Most Hazel or 🟨 All JavaScript the switch decides the rules, whatever a save made
  // with ⚡ on says, and the choice is not kept (🎛️ Mixture keeps its own)
  function setRules(r) { if (ALL) r = ALL === "js" ? "plain" : "hazel"; S.rules = r === "plain" ? "plain" : "hazel"; if (!ALL) keep("rules", S.rules); plainOf = null; const box = document.getElementById("rules-plain"); if (box) box.checked = S.rules === "plain"; if (typeof drawStatus === "function") drawStatus(); }
  let seedRand = 1;
  const rand = () => { seedRand = (seedRand * 1103515245 + 12345) & 0x7fffffff; return seedRand / 0x7fffffff; };

  // ---- building the world from Hazel's plan
  // (0.0.147; Matthew, 2026-11-27, of the flying level: "less underground volume, going down less into the ground and more into the
  // sky with the tile budget") a level's land lower than the seed's plan puts it, by d rows: its surface, its water table and
  // every place (each place's y is a row), so all of it, and everything placed by hand under or over the land, keeps its shape
  const lowered = (p, d) => !d ? p : { ...p, surface: p.surface.map(r => r + d), table: p.table.map(r => r + d), places: p.places.map(q => ({ ...q, y: q.y + d })) };
  function build(h, seed) {
    // (0.0.140) the level this world is: the first, as it always was; or one placed by hand from levels.json (N's, the second)
    const LV = levelOf(S.level) || levelOf("1") || {}, hand = S.level !== "1";
    const p = lowered(h.plan(seed), hand ? LV.lower | 0 : 0); S.plan = p; seedRand = seed * 7 + 3;
    for (let k = 0; k <= 9; k++) { const gr = h.ground(k); PORES[k] = gr.pores / 100; FLOW[k] = gr.flow / 1000; CLING[k] = gr.cling / 100; DIG[k] = gr.dig;
      for (let t = 0; t < 4; t++) [60, WH - 3, WH - 1].forEach((r, b) => { DIGT[(t * 10 + k) * 3 + b] = h.dig_steps ? h.dig_steps(k, r, t) : t === 0 && b < 2 && k <= 5 ? gr.dig : 0; });
      COLOR[k] = "#" + gr.color.toString(16).padStart(6, "0"); NAME[k] = gr.name; }
    S.styles = h.styles;
    mat.fill(AIR); wat.fill(0); bg.fill(B_NONE); fix.fill(0); gem.fill(0); root.fill(0); stone.fill(0); shape.fill(0);
    if (makeHz()) makeLand(p); else landJS(p);   // (2026-12-01: in Hazel, make/Ground.hz land)
    const byKind = k => p.places.filter(q => q.kind === k);
    const blob = (q, kind, fn) => { const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
      for (let c = q.x; c < q.x + q.w; c++) for (let r = q.y; r < q.y + q.h; r++) { if (!inside(c, r) || r < surf0[c] + 3 || r >= WH - 4) continue;
        const u = (c + 0.5 - cx) / (q.w / 2), v = (r + 0.5 - cy) / (q.h / 2); if (u * u + v * v <= 1 + 0.25 * Math.sin(c * 1.7 + r)) fn ? fn(c, r) : (mat[at(c, r)] = kind); } };
    // under the ground: old river gravel, limestone shelves (their caves), granite, and bowls of clay holding water (2026-12-01: in
    // Hazel, make/Ground.hz under, the page's die handed over and back)
    { const rows = [...byKind(41), ...byKind(42), ...byKind(43), ...byKind(40)]; if (makeHz()) makeUnder(rows, hand); else underJS(rows, hand); }
    // the rivers: the banks sloping down to each, its channel, a bed of sand and gravel under it
    { const qs = p.places.filter(q => q.kind >= 10 && q.kind <= 12); S.rivers = makeHz() ? makeRivers(qs) : riversJS(qs); }   // (2026-12-01: in Hazel, make/Ground.hz rivers)
    // the beavers' lodges, dams and the beavers
    S.lodges = byKind(13).map(q => ({ x: q.x, w: q.w, river: riverAt(q.x + q.w / 2) || riverAt(q.x + q.w + 3) || riverAt(q.x - 3) }));
    S.dams = byKind(14).map(q => { const R = riverAt(q.x + q.w / 2); const d = { x: q.x, w: q.w, logs: q.v, river: R, at: q.x + Math.floor(q.w / 2) }; if (R) R.dam = d; return d; });
    for (const d of S.dams) if (d.river) setLevel(h, d.river);
    for (const R of S.rivers) plantRiver(R);
    S.beavers = byKind(15).map(q => ({ b: { x: q.x * 100, face: 1, job: 0, t: 40 + q.v * 35, tree: -1, lodge: q.x, dam: q.w, felled: -1, laid: false, cut: false }, px: q.x, py: 0, swing: q.v }));
    // the villages, deep under the ground
    S.rooms = []; S.ducts = []; S.lamps = []; S.items = []; S.villages = [];
    // (0.0.140) a level placed by hand: its one gnome house (a hamlet's rooms, with none of the things a hamlet has), where levels.json puts it
    if (hand) { const HS = LV.house; if (HS) village(h, { x: HS.x, y: surf0[HS.x] + HS.deep }, 1, p.seed, true); }
    else for (const q of [...byKind(20), ...byKind(21)]) village(h, q, q.kind === 21 ? 1 : 0, p.seed);
    if (!hand && !S.items.some(it => it.kind === "good")) { const ws = S.rooms.find(R => R.kind === 4) || S.rooms[0]; if (ws) S.items.push({ kind: "good", x: ws.x + 0.9, y: ws.y + 3.2, taken: false }); }
    // the great trees, their limbs, platforms, ladders or stair, houses, and rope bridges to the trees beside the stair tree
    S.greats = []; S.houses = []; S.bridges = [];
    S.trees = byKind(50).map(q => treeFields({ x: q.x, kind: q.v, h: q.h, alive: true, grow: 1, fallAt: 0, regrow: 0, seed: q.x * 13 + q.h }));
    for (const q of [...byKind(30), ...byKind(31)]) greatTree(h, q);
    S.bushes = byKind(51).map(q => ({ x: q.x, v: q.v }));
    // (Matthew: "gnome should be able to climb the tree like an animal"; "even the parts without a ladder"; "if he has the
    // tree-climb pack"; "place that into one of the tree houses by default") the tree-climbing pack, in the lowest house of
    // the first great tree
    if (!hand) { const first = S.houses.filter(hs => !hs.small).sort((a, b) => b.row - a.row)[0]; if (first) S.items.push({ kind: "climb", x: first.x + 0.5 - first.side * 1.1, y: first.row - 0.55, taken: false }); }
    S.shrooms = byKind(53).map(q => ({ x: q.x, v: q.v }));
    S.flowers = byKind(54).map(q => ({ x: q.x, v: q.v, n: q.h }));
    S.rootSets = []; S.threadSets = []; shapeSurface(); makeSquirrels(); buildTreeMask(); makeVillagers(); makeWild(); makeBunnies();
    S.rootPlan = [...S.greats.map(G => ({ x: G.x, row: G.foot, k: 150, seed: G.v })), ...S.trees.map(t => ({ x: t.x, row: surf0[t.x], k: 70 + Math.round(t.h * 4 / 3) + (t.tall ? 30 : 0), seed: t.seed })),
      ...S.shrooms.map(m => ({ x: m.x, row: surf0[m.x], seed: m.x * 3 + m.v, kind: "shroom" }))];
    // roots: under each tree, spreading and thinning down; water goes down them faster
    if (!(S.built && S.built.compiled)) for (const t of [...S.trees, ...S.greats.map(g => ({ x: g.x, h: g.h * 0.7 }))]) { const deep = Math.min(14, Math.round(t.h * 0.3)), s = surf0[t.x];
      for (let r = s; r < s + deep && r < WH - 4; r++) { const spread = 1 + Math.floor((r - s) / 3);
        for (let c = t.x - spread; c <= t.x + spread; c++) if (inside(c, r) && PORES[mat[at(c, r)]] > 0) root[at(c, r)] = Math.min(3, root[at(c, r)] + (Math.abs(c - t.x) <= 1 ? 2 : 1)); } }
    // (0.0.127; Matthew: "let's introduce more 'cave areas' under the ground") caverns: sixteen or so, ten to twenty-five tiles
    // across and five to nine high, with a smaller chamber off one side, deep in the rock (fourteen tiles under the land at least,
    // ten over the bedrock), not by a village, a river or a great tree, nor near each other; carved by a chance of their own (the
    // rest of the world comes out as it did, but for the gems that would have lain where they are), before the gems; marked, so
    // the super digger's cave is still the limestone's
    CAVE.fill(0); S.caves = [];
    if (!hand) S.caves = makeHz() ? makeCaverns() : cavernsJS();   // (2026-12-01: in Hazel, make/Caverns.hz caverns)
    // gems in veins, and boulders, each in the ground (never in a room's walls)
    if (!hand) { if (makeHz()) makeGems(byKind(44)); else gemsJS(byKind(44)); }   // (2026-12-01: in Hazel, make/Ground.hz gems)
    // stones in the soil, the clay and the sand, below the turf
    // (by a chance of their own, so the rest of the world comes out as it did before them)
    if (makeHz()) MKH.fn.stones(WW, WH, S.seed * 31 + 5, mat, gem, stone, surf0); else stonesJS(S.seed * 31 + 5);   // (2026-12-01: in Hazel, make/Ground.hz stones)
    S.boulders = hand ? [] : makeHz() ? makeBoulders(byKind(45)) : bouldersJS(byKind(45));   // (2026-12-01: in Hazel, make/Ground.hz boulders)
    // the water: below the table, the ground full; above it, damp; near a river, the table up to the river; caves under it full
    if (makeHz()) makeWet(p, hand && LV.table ? LV.table : -1); else wetJS(p, hand && LV.table ? LV.table : -1);   // (2026-12-01: in Hazel, make/Ground.hz wet)
    // (0.0.127) the caverns' water: most a pond in their lowest row, the rest dry
    if (makeHz()) makePonds(); else pondsJS();   // (2026-12-01: in Hazel, make/Caverns.hz ponds)
    // (0.0.95) the super digger, deep: on the floor of the deepest cave in the limestone, which the good digger digs into; with no
    // cave, in a pocket in a body of granite near the bedrock
    if (!hand) { const best = makeHz() ? MKH.fn.superSpot(WW, WH, mat, bg, wat, gem, stone, root, shape, CAVE, new Int32Array(8)) : superSpotJS();   // (2026-12-01: in Hazel, make/Finish.hz superSpot)
      const c = best % WW, r = (best - c) / WW; S.items.push({ kind: "super", x: c + 0.5, y: r + 0.45, taken: false }); }
    // (0.0.106; N's ask, through Matthew: "a magic carpet ... The carpet is in the far right underground gnome house") the magic
    // carpet, in the farthest room of the gnome village farthest right, toward its far wall: the last of the things, so a save
    // made before it had one fewer (restore lets it in); after the super digger, the last before it
    S.carpet = { have: false, on: false, vx: 0, vy: 0, face: 1, ph: 0, wisps: null };
    S.tail = { have: false, on: false, meter: 0, fly: 0, lift: 0, flut: 0, rep: 0 };   // (0.0.116: the cat tail, N's)
    S.jelly = { have: false, on: false, vx: 0, vy: 0, beat: 0, lean: 0, face: 1, glowAt: -1e9, rings: [] };   // (0.0.146: the flying jellyfish, N's; 0.0.152: found in a gnome house of the flying level)
    { const v = [...S.villages].sort((a, b) => b.x1 - a.x1)[0], mine = v ? S.rooms.filter(R => R.x >= v.x0 && R.x < v.x1) : [];
      const R = mine.sort((a, b) => (b.x + b.w) - (a.x + a.w) || b.y - a.y)[0];
      if (R) S.items.push({ kind: "carpet", x: R.x + R.w - 1.4, y: R.y + 3.35, taken: false }); }
    // (0.0.109; Matthew: "a button on the RHS on the screen for dashing ... quicker with the running shoes (another item in the left
    // underground gnome house)") the running shoes, in the nearest room of the gnome village farthest left, toward its near wall,
    // clear of anything else there: now the last of the things (a save from before them has one fewer; restore lets it in)
    if (!hand) { const v = [...S.villages].sort((a, b) => a.x0 - b.x0)[0], mine = v ? S.rooms.filter(R => R.x >= v.x0 && R.x < v.x1) : [];
      const R = mine.sort((a, b) => a.x - b.x || b.y - a.y)[0];
      if (R) { const y = R.y + 3.35; let x = R.x + 1.4; while (x < R.x + R.w - 1 && S.items.some(it => Math.abs(it.x - x) < 1.2 && Math.abs(it.y - y) < 1.5)) x += 1.3;
        S.items.push({ kind: "shoes", x, y, taken: false }); } }
    // (0.0.114; Matthew: "swim flippers, shown only (1) as an item power up, in a right-hand tree house, somewhere"; "super climbing
    // gear --- like climbing gear but 3x faster") the swim flippers in the tree house farthest right, and the super climbing gear in
    // the highest tree house (neither the climbing pack's): now the last two of the things (a save from before them has two fewer;
    // restore lets them in)
    if (!hand) { const big = S.houses.filter(hs => !hs.small), pack = [...big].sort((a, b) => b.row - a.row)[0];
      const fl = big.filter(hs => hs !== pack).sort((a, b) => b.x - a.x)[0];
      if (fl) S.items.push({ kind: "flippers", x: fl.x + 0.5 - fl.side * 1.1, y: fl.row - 0.55, taken: false });
      const hi = big.filter(hs => hs !== pack && hs !== fl).sort((a, b) => a.row - b.row)[0];
      if (hi) S.items.push({ kind: "climber", x: hi.x + 0.5 - hi.side * 1.1, y: hi.row - 0.55, taken: false });
      // (0.0.116; N's ask, through Matthew: "a power up like magic carpet, but appears like a tail on the gnome person ... a
      // orange/red/yellow stripped cat tail") the cat tail, in the tree house farthest left (none of the three above): now the
      // last of the things (a save from before it has one fewer; restore lets it in)
      const lf = big.filter(hs => hs !== pack && hs !== fl && hs !== hi).sort((a, b) => a.x - b.x)[0];
      if (lf) S.items.push({ kind: "tail", x: lf.x + 0.5 - lf.side * 1.1, y: lf.row - 0.55, taken: false }); }
    // (0.0.126; Matthew: "The gem finder is initially placed near a patch of gems, not too far down. Perhaps on the left part of
    // the world.") the gem finder: in the left quarter of the world, four to twelve tiles under the land, in ground a gnome digs
    // with no digger, beside the richest patch of gems there (the most within three tiles; nearer the top and home, the better): now the
    // last of the things (a save from before it has one fewer; restore lets it in)
    if (!hand) { const best = makeHz() ? makeFinder() : finderJS();   // (2026-12-01: in Hazel, make/Finish.hz finderSpot)
      if (best) S.items.push({ kind: "finder", x: best.c + 0.5, y: best.r + 0.5, taken: false }); }
    S.rainbows = []; S.beams = []; S.catNeed = 0;
    S.coins = []; S.coinTotal = 0;
    if (hand) handMade(LV, h);   // (0.0.140: its caves, the tunnels to them, the cat heads, the rainbow clouds; 0.0.147: the pods, the coins)
    for (const R of S.rivers) holdRiver(R);
    for (let c = 0; c < WW; c++) top[c] = topOf(c);
    S.vortex = vortexOf(LV);   // (0.0.140: the doorway to the other level)
    wakeAll();   // (0.0.131: all the water's blocks awake, to settle)
    sweep = 1; wetFrom = 0;   // (0.0.132: the water's way across, the first step, the same in every world made: it went on from the page's steps before, and two runs of one world parted by it, ^ticket(873))
    S.dry = makeHz() ? makeDry() : dryJS();   // (2026-12-01: in Hazel, make/Finish.hz dryTiles)
    // where things are, for the words at the top of the picture
    S.places = [
      ...S.rivers.map(R => ({ x0: R.x - 3, x1: R.x + R.w + 3, name: R.dam ? `${R.name} and the beavers' dam` : R.name })),
      ...S.greats.map(g => ({ x0: g.x - 9, x1: g.x + 9, name: g.kind === 31 ? "the stair tree" : "a great tree, its ladders" })),
      ...S.villages.map(v => ({ x0: v.x0 - 2, x1: v.x1 + 2, name: S.level !== "1" ? "the gnome house" : v.which ? "the hamlet" : "the gnomes' village", under: true })),
    ];
    const g0 = { x: 12500, y: top[12] * 1000 };
    S.start = g0;
    S.g = { x: g0.x, y: g0.y, vx: 0, vy: 0, face: 1, ground: true, climb: false, swim: false, under: false, air: 600, gear: false, tool: 0, kit: 0, dc: -1, dr: -1, dt: 0, ev: 0 };
    // (Matthew: "let's have the upper left HUD show the total gems X / Y") this world's gems: how many there are, and found so far
    S.gemTotal = makeHz() ? MKH.fn.gemCount(NN, gem, new Int32Array(8)) : gemCountJS(); S.found = 0;   // (2026-12-01: in Hazel, make/Finish.hz gemCount)
    S.party = null; S.confetti = [];
    // (0.0.101; Matthew: "let's put hearts in the world that re-generate --- maybe in one room per gnome house"; "each heart
    // re-charges the heart meter by one heart") a heart in each gnomes' home: in the kitchen of the village and of the hamlet, and
    // in each tree house, toward the limb's end (the climbing pack lies toward the trunk); one taken comes back once its place is
    // out of sight
    S.heartItems = [];
    for (const v of S.villages) { const mine = S.rooms.filter(R => R.x >= v.x0 && R.x < v.x1), R = mine.find(R => R.kind === 1) || mine[0];
      if (R) S.heartItems.push({ x: R.x + R.w * 0.5, y: R.y + 3.3, taken: false }); }
    for (const hs of S.houses) if (!hs.small) S.heartItems.push({ x: hs.x + 0.5 + hs.side * 0.6, y: hs.row - 0.55, taken: false });
    sweep = 1; wetFrom = 0;   // (0.0.153: the water's pass across goes the same way in every world made, so a run repeats exactly)
    S.works = new Map(); S.hearts = 5; S.hurtAt = -1e9; S.faintAt = 0; S.cam.set = false; S.smoke = []; S.parts = []; S.pebbles = []; S.piles = []; S.fallen = []; S.talk = null; hushTalk(); rootChunks.clear(); S.minimapAt = -1e9; S.rain = 0; S.rainAt = S.frame + 60 * 60; S.banner = { text: hand ? "🌈 " + LV.name : "🌍 Gnome world", t: performance.now() };
  }
  const riverAt = x => S.rivers.find(R => x >= R.x - 0.5 && x < R.x + R.w + 0.5) || null;
  const topOf = c => { for (let r = 0; r < WH; r++) if (mat[at(c, r)] !== AIR) return r; return WH; };
  // (a dam's river at the height its logs hold it: World.water_row)
  function setLevel(h, R) { R.level = R.dam ? h.water_row(R.natural, R.bank, R.dam.logs) : R.natural; }
  // ---- (0.0.140; N's idea, through Matthew, 2026-11-26: "He wants digging to be disabled. There is almost no underground structure,
  // except for a gnome house with power ups, and caves with pre-existing tunnels to explore") A level placed by hand, from
  // levels.json: its caves (as the first level's caverns, each where it says, its top so many rows under the land over its
  // middle), shafts down to them from hatches in the land, a ladder all the way, and passages from one cave to another, three
  // tiles high, a ladder where they go down or up; the cat head gems; the rainbow clouds. Carved after the water is laid (the
  // ground water is deep there), so the tunnels are dry; a cave says whether it has a pond in its lowest row
  // a level placed by hand: its caves carved where the level says (each one's tiles, lowest row, pond and floor), a shaft of ladder
  // down from the land into a cave, a passage between two caves (as make/Village.hz's hand carves them)
  const handCarve = (c, r, b) => { if (!inside(c, r) || r >= WH - 4) return; const i = at(c, r);
    if (bg[i] === B_PLASTER || bg[i] === B_WOOD || bg[i] === B_STAIR || mat[i] === MASON || mat[i] === TIMBER) return;
    mat[i] = AIR; bg[i] = b; wat[i] = 0; gem[i] = 0; stone[i] = 0; root[i] = 0; shape[i] = 0; };
  const handAcross = (x0, x1, row) => { for (let c = Math.min(x0, x1); c <= Math.max(x0, x1); c++) for (let r = row - 2; r <= row; r++) handCarve(c, r, B_DUG); };
  function handCarveJS(LV) {
    const carve = handCarve, across = handAcross;
    const caves = (LV.caves || []).map((K, id) => {
      const mid = Math.min(WW - 1, K.x + (K.w >> 1)), C = { x: K.x, y: surf0[mid] + K.deep, w: K.w, h: K.h, n: 0, pond: !!K.pond, id, cells: [] }, cx = C.x + C.w / 2, cy = C.y + C.h / 2;
      for (let c = C.x; c < C.x + C.w; c++) for (let r = C.y; r < C.y + C.h; r++) { if (!inside(c, r) || r >= WH - 4) continue;
        const u = (c + 0.5 - cx) / (C.w / 2), v = (r + 0.5 - cy) / (C.h / 2);
        if (u * u + v * v <= 1 + 0.25 * Math.sin(c * 1.7 + r)) { const i = at(c, r); carve(c, r, B_CAVE); if (mat[i] === AIR && bg[i] === B_CAVE && !CAVE[i]) { CAVE[i] = 1; C.n++; C.cells.push(i); } } }
      let low = 0; for (const i of C.cells) low = Math.max(low, (i / WW) | 0);
      C.low = low; C.pondTop = C.pond ? low : low + 1; C.floor = low - 1;   // (a passage comes in a row over its lowest)
      for (const i of C.cells) wat[i] = ((i / WW) | 0) >= C.pondTop ? 1 : 0;
      S.caves.push(C); return C; });
    const T = LV.tunnels || {};
    for (const D of T.shafts || []) { const C = caves[D.to]; if (!C) continue; const s0 = Math.min(surf0[D.x], surf0[D.x + 1]);
      for (let r = s0 - 1; r <= C.floor; r++) for (const c of [D.x, D.x + 1]) { if (r >= s0) carve(c, r, B_DUG); if (inside(c, r) && mat[at(c, r)] === AIR) fix[at(c, r)] = r === s0 ? F_HATCH : F_LADDER; }
      across(D.x < C.x ? D.x + 2 : D.x - 1, C.x + (C.w >> 1), C.floor); }
    for (const P of T.passages || []) { const A = caves[P.from], B = caves[P.to]; if (!A || !B) continue;
      const ax = A.x + (A.w >> 1), bx = B.x + (B.w >> 1), lx = bx > ax ? B.x - 3 : B.x + B.w + 1;
      across(ax, lx, A.floor);
      for (let r = Math.min(A.floor, B.floor) - 2; r <= Math.max(A.floor, B.floor); r++) for (const c of [lx, lx + 1]) { carve(c, r, B_DUG); if (inside(c, r) && mat[at(c, r)] === AIR) fix[at(c, r)] = F_LADDER; }
      across(lx, bx, B.floor); }
    return caves;
  }
  function makeHand(LV) {
    const K = LV.caves || [], T = LV.tunnels || {}, sh = T.shafts || [], ps = T.passages || [];
    const kc = new Float32Array(K.length * 5), sr = new Float32Array(sh.length * 2), pr = new Float32Array(ps.length * 2), out = new Int32Array(K.length * 5), cells = new Int32Array(K.reduce((n, k) => n + k.w * k.h, 0) + 1), st = new Int32Array(3);
    K.forEach((k, j) => kc.set([k.x, k.w, k.h, k.deep, k.pond ? 1 : 0], j * 5)); sh.forEach((d, j) => sr.set([d.x, d.to], j * 2)); ps.forEach((d, j) => pr.set([d.from, d.to], j * 2));
    MKH.fn.hand(WW, WH, mat, bg, wat, gem, root, stone, shape, fix, CAVE, surf0, kc, K.length, sr, sh.length, pr, ps.length, out, cells, st);
    let off = 0; return K.map((k, id) => { const [y, n, low, pondTop, floor] = out.subarray(id * 5, id * 5 + 5);
      const C = { x: k.x, y, w: k.w, h: k.h, n, pond: !!k.pond, id, cells: Array.from(cells.subarray(off, off + n)), low, pondTop, floor }; off += n; S.caves.push(C); return C; });
  }
  // a pod: one room walled in masonry whatever is there, its stair, a door from the stair's foot
  function podJS(R, x0, s0) {
    const set = (c, r, m, b) => { if (!inside(c, r)) return; const i = at(c, r); mat[i] = m; if (b != null) bg[i] = b; wat[i] = 0; gem[i] = 0; root[i] = 0; stone[i] = 0; shape[i] = 0; }, bottom = R.y + 4;
    for (let c = R.x - 1; c <= R.x + R.w; c++) for (let r = R.y - 1; r <= R.y + 4; r++) set(c, r, r === R.y + 4 ? TIMBER : MASON);
    for (let c = R.x; c < R.x + R.w; c++) for (let r = R.y; r < R.y + 4; r++) set(c, r, AIR, [5, 10, 2, 12].includes(R.kind) ? B_WOOD : B_PLASTER);
    for (let r = R.y + 1; r < R.y + 4; r++) { set(x0 + 2, r, AIR, B_PLASTER); fix[at(x0 + 2, r)] = F_DOOR; }
    for (let r = s0 - 1; r < bottom; r++) { for (const c of [x0 - 1, x0 + 2]) { const i = at(c, r); if (r >= s0 && fix[i] !== F_DOOR) set(c, r, MASON); }
      for (const c of [x0, x0 + 1]) { set(c, r, AIR, r >= s0 ? B_STAIR : B_NONE); fix[at(c, r)] = r === s0 ? F_HATCH : F_LADDER; } }
    for (const c of [x0 - 1, x0, x0 + 1, x0 + 2]) set(c, bottom, MASON);
    for (let c = x0 - 1; c <= x0 + 2; c++) surf0[c] = Math.max(surf0[c], s0);
  }
  function handMade(LV, h) {
    // (2026-12-01: the caves, shafts and passages carved in Hazel, make/Village.hz hand; the pods as villages of one room, strict)
    const caves = makeHz() ? makeHand(LV) : handCarveJS(LV);
    // (0.0.147; Matthew: "gnome house 'pods' underground, accessible by existing ladders") the pods: a gnome house of one room
    // each, as a village's rooms are made (masonry round it, a timber floor, its furniture, a lamp), its stair two columns of
    // ladder down from a hatch in the land at x, walled in masonry, a door from the stair's foot into the room; a power up in it
    for (const P of (LV.pods && LV.pods.at) || []) {
      const x0 = P.x, s0 = Math.min(surf0[x0], surf0[x0 + 1]), R = { kind: P.kind | 0, x: x0 + 3, y: s0 + P.deep, w: P.w || 8, h: 4, up: 0 };
      if (makeHz()) MKH.fn.village(WW, WH, mat, bg, wat, gem, root, stone, shape, fix, surf0, Float32Array.from([R.x, R.y, R.w, R.kind, 0, -1]), 1, x0, true, new Int32Array(3));
      else podJS(R, x0, s0);
      R.things = h.furnish(R.kind, R.w); S.lamps.push({ x: R.x + R.w / 2, y: R.y + 0.7, r: 5.5 }); S.rooms.push(R);
      if (P.item) S.items.push({ kind: P.item, x: R.x + R.w - 1.4, y: R.y + 3.35, taken: false }); }
    // (0.0.147; Matthew: "put turning coins in the sky, a la Mario bros --- we collect flying/hovering coins in this level, not gems
    // in the ground") the coins: groups of them over the land, each group's shape about its first column, so far over the land
    // there; one that would be in something solid is left out
    for (const G of (LV.coins && LV.coins.groups) || []) { const base = surf0[Math.min(WW - 1, G.x)] - G.up, n = G.n | 0;
      for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) : 0.5, a = 2 * Math.PI * i / n;
        const [dx, dy] = G.shape === "arc" ? [i, -Math.round(Math.sin(Math.PI * f) * 2.4)] : G.shape === "ring" ? [2.2 + 2.2 * Math.cos(a), 2.2 * Math.sin(a)] : G.shape === "column" ? [0, -i] : G.shape === "wave" ? [i, -1.4 * Math.sin(i * 0.9)] : [i, 0];
        const x = G.x + 0.5 + dx, y = base + 0.5 + dy, c = Math.floor(x), r = Math.floor(y);
        if (!inside(c, r) || mat[at(c, r)] !== AIR || r >= surf0[c]) continue;
        S.coins.push({ x, y, taken: false, at: 0, ph: (i * 0.55 + G.x * 0.13) % 6.283 }); } }
    S.coinTotal = S.coins.length;
    // the cat head gems: on a cave's floor, in its middle; or in the sky, so far over the land
    const CH = LV.catHeads; S.catNeed = CH ? CH.need || 10 : 0;
    for (const P of (CH && CH.at) || []) { const C = P.cave != null ? caves[P.cave] : null; if (P.cave != null && !C) continue;
      S.items.push(C ? { kind: "cathead", x: C.x + (C.w >> 1) + 0.5, y: C.low + 0.35, taken: false } : { kind: "cathead", x: P.x + 0.5, y: surf0[P.x] - P.up, taken: false }); }
    // the rainbow clouds
    const RB = LV.rainbows; S.rainbowPts = RB ? RB.points || 100 : 0; S.rainbowBack = RB ? RB.back || 3600 : 0;
    S.rainbows = ((RB && RB.at) || []).map((P, k) => ({ k, x: P.x + 0.5, y: surf0[P.x] - P.up, w: P.w || 6, gone: false, back: 0 }));
  }
  // (0.0.140) the doorway to the other level, a swirling vortex: where levels.json puts it, and where the gnome comes out when it
  // comes back through it; in a world from another seed (🌍 New world), the first level's by rule, past the end of the highest
  // limb on the right of the great tree farthest right, as it is in the seed's own world
  function vortexOf(LV) {
    const V = LV && LV.vortex; if (!V || !levelOf(V.to)) return null;
    let x = V.x, y = V.y, ax = V.arrive ? V.arrive.x : V.x + 3, ay = V.arrive ? V.arrive.y : null;
    if (V.up != null) y = top[Math.floor(x)] - V.up;
    if (S.level === "1" && S.seed !== LV.seed) {
      const G = [...S.greats].sort((a, b) => b.x - a.x)[0], L = G && G.limbs.filter(l => l.side > 0).sort((a, b) => b.y - a.y)[0];
      if (!L) return null; const end = G.x + G.half + L.len, row = G.foot - L.y; x = end + 1.3; y = row - 1; ax = end - 2.5; ay = row; }
    if (ay == null) ay = top[Math.floor(ax)];
    return { x, y, to: V.to, arrive: { x: ax, y: ay, face: (V.arrive && V.arrive.face) || 1 }, armed: false, told: false };
  }
  // (0.0.152; N and Matthew: "digging in this level is globally disabled, even with clover, no matter the power ups"; "only the
  // first of the two levels permits any digging in the ground") Digging is the first level's alone. Elsewhere the gnome's step
  // (World.step) is shown every kind of ground a digger digs (1 to 7) as the gnomes' masonry (8), which none digs, its slopes kept:
  // so ↓, running into a wall, ↑, the dig button, on foot or on Clover, with whatever diggers, dig nothing (DIG_ON, set with the
  // level). Till 0.0.151 only the dig button asked, and the gnome's step dug ↓, ↑ and sideways in the flying level
  const digOK = () => S.level === "1";
  let DIG_ON = true;
  function digButton() { DIG_ON = digOK(); const b = document.querySelector('[data-k="dig"]'); if (b) b.hidden = !DIG_ON; }
  function holdRiver(R) {
    for (let k = 0; k < R.w; k++) { const c = R.x + k; for (let r = Math.min(R.level, R.natural) - 4; r < R.bed[k]; r++) { if (r < 0) continue; const i = at(c, r);
      if (mat[i] === AIR && bg[i] === B_NONE) { const w = r >= R.level ? 1 : 0; if (Math.abs(wat[i] - w) > QEPS) { wat[i] = w; wakeNear(c, r); } } } }
  }
  // a village: its rooms (World.village), walls of masonry round each, a timber floor, doorways between, the stair down from a
  // door on the hill, the things in each room (World.furnish), a lamp in each, and its chimneys and shafts up to the meadow
  // a village's tiles carved around its rooms: walls, floors, doorways, the stair, the ducts (its lowest floor, its stair's top and
  // each duct's top answered, as make/Village.hz's village writes them)
  function villageCarveJS(rooms, x0, cxs) {
    const set = (c, r, m, b) => { if (!inside(c, r)) return; const i = at(c, r); mat[i] = m; if (b != null) bg[i] = b; wat[i] = 0; gem[i] = 0; root[i] = 0; stone[i] = 0; shape[i] = 0; };
    const out = new Int32Array(2 + rooms.length); let bottom = 0;
    for (const R of rooms) { bottom = Math.max(bottom, R.y + 4);
      for (let c = R.x - 1; c <= R.x + R.w; c++) for (let r = R.y - 1; r <= R.y + 4; r++) { const i = at(c, r); if (bg[i] !== B_PLASTER && bg[i] !== B_WOOD) set(c, r, r === R.y + 4 ? TIMBER : MASON); }
      for (let c = R.x; c < R.x + R.w; c++) for (let r = R.y; r < R.y + 4; r++) set(c, r, AIR, [5, 10, 2, 12].includes(R.kind) ? B_WOOD : B_PLASTER); }
    // doorways: between rooms side by side on a floor, and from the stair into each floor's first room
    for (const R of rooms) { for (const o of rooms) if (o !== R && o.y === R.y && o.x === R.x + R.w + 1) for (let r = R.y + 1; r < R.y + 4; r++) { set(R.x + R.w, r, AIR, B_PLASTER); fix[at(R.x + R.w, r)] = F_DOOR; }
      if (R.x === x0 + 3) for (let r = R.y + 1; r < R.y + 4; r++) { set(x0 + 2, r, AIR, B_PLASTER); fix[at(x0 + 2, r)] = F_DOOR; } }
    // the stair: two columns, a ladder, walls of masonry, from the hatch in the hill down to the lowest floor
    const s0 = Math.min(surf0[x0], surf0[x0 + 1]);
    for (let r = s0 - 1; r < bottom; r++) { for (const c of [x0 - 1, x0 + 2]) { const i = at(c, r); if (r >= s0 && fix[i] !== F_DOOR) set(c, r, MASON); }
      for (const c of [x0, x0 + 1]) { set(c, r, AIR, r >= s0 ? B_STAIR : B_NONE); fix[at(c, r)] = r === s0 ? F_HATCH : F_LADDER; } }
    for (const c of [x0 - 1, x0, x0 + 1, x0 + 2]) set(c, bottom, MASON);
    for (let c = x0 - 1; c <= x0 + 2; c++) surf0[c] = Math.max(surf0[c], s0);
    // chimneys (over the hearth or the stove), light shafts and air shafts, each a duct of masonry up through the ground
    rooms.forEach((R, k) => { if (!R.up) return; const cx = cxs[k], top0 = surf0[cx];
      for (let r = top0; r < R.y; r++) { const i = at(cx, r); if (mat[i] !== AIR && bg[i] !== B_PLASTER && bg[i] !== B_WOOD) set(cx, r, MASON); }
      out[2 + k] = top0; });
    out[0] = bottom; out[1] = s0; return out;
  }
  function village(h, q, which, seed, bare = false) {
    const rooms = h.village(q.x, q.y, which, seed), x0 = q.x;
    for (const R of rooms) { R.things = h.furnish(R.kind, R.w); S.lamps.push({ x: R.x + R.w / 2, y: R.y + 0.7, r: 5.5 }); S.rooms.push(R); }
    // each duct's column: over the hearth or the stove for a chimney, else the room's middle (a light shaft one right of it)
    const cxs = rooms.map(R => { if (!R.up) return -1; const hearth = R.things.find(t => t.kind === 4 || t.kind === 5);
      return R.up === 3 && hearth ? R.x + Math.floor((hearth.at + hearth.w / 2) / 10) : R.x + Math.floor(R.w / 2) + (R.up === 2 ? 1 : 0); });
    // (2026-12-01: the tiles carved in Hazel, make/Village.hz village: the lowest floor, the stair's top, each duct's top handed back)
    let out; if (makeHz()) { const rows = new Float32Array(rooms.length * 6); rooms.forEach((R, k) => rows.set([R.x, R.y, R.w, R.kind, R.up || 0, cxs[k]], k * 6));
      out = new Int32Array(2 + rooms.length); MKH.fn.village(WW, WH, mat, bg, wat, gem, root, stone, shape, fix, surf0, rows, rooms.length, x0, false, out); }
    else out = villageCarveJS(rooms, x0, cxs);
    const bottom = out[0], s0 = out[1];
    rooms.forEach((R, k) => { if (!R.up) return; S.ducts.push({ kind: R.up, x: cxs[k], y0: out[2 + k], y1: R.y, room: R }); if (R.up === 1) S.lamps.push({ x: cxs[k] + 0.5, y: R.y + 1.5, r: 4.5, sun: true }); });
    // the diving gear, hung in the village's bath house (or its hall)
    if (which === 0 && !bare) { const bath = rooms.find(R => R.kind === 7) || rooms[0]; S.items.push({ kind: "gear", x: bath.x + bath.w - 1.2, y: bath.y + 2.2, taken: false }); }
    // (Matthew: "let's give more power ups in gnome world: * good digger * super digger") the good digger, leaning in the hamlet's
    // workshop (with no hamlet, the village's: placed once the villages are laid out)
    if (which === 1 && !bare) { const ws = rooms.find(R => R.kind === 4) || rooms[rooms.length - 1]; S.items.push({ kind: "good", x: ws.x + 0.9, y: ws.y + 3.2, taken: false }); }
    S.villages.push({ which, x0, x1: Math.max(...rooms.map(R => R.x + R.w)), top: s0, bottom });
  }
  // a great tree: its limbs (World.limbs), a platform out along each, a ladder up its trunk (30) or a stair inside it (31), the
  // houses at the limbs' ends; on the stair tree, rope bridges out to a tall tree beside it, a platform and a house on that
  // a great tree's built things: a ladder up its trunk or a stair inside it, a platform along each limb, and the rope bridges
  // with room (as make/Village.hz's great builds them)
  function greatFixJS(q, foot, half, limbs, room) {
    const highest = Math.max(...limbs.map(l => l.y));
    for (let r = foot - highest - 1; r < foot; r++) for (let c = q.x - (q.kind === 31 ? 1 : 0); c <= q.x + (q.kind === 31 ? 1 : 0); c++) if (inside(c, r) && mat[at(c, r)] === AIR) fix[at(c, r)] = q.kind === 31 ? F_STAIR : F_LADDER;
    limbs.forEach((L, j) => { const row = foot - L.y;
      for (let k = half; k <= half + L.len; k++) { const c = q.x + L.side * k; if (inside(c, row) && mat[at(c, row)] === AIR && !fix[at(c, row)]) fix[at(c, row)] = F_PLAT; }
      if (room[j]) { const cx = q.x + L.side * (half + L.len + 8);
        for (let k = half + L.len + 1; k < half + L.len + 7; k++) { const c = q.x + L.side * k; if (inside(c, row) && mat[at(c, row)] === AIR) fix[at(c, row)] = F_BRIDGE; }
        for (let c = cx - 2; c <= cx + 2; c++) if (inside(c, row) && mat[at(c, row)] === AIR) fix[at(c, row)] = F_PLAT; } });
  }
  function greatTree(h, q) {
    const foot = surf0[q.x], limbs = h.limbs(q.kind, q.h, q.v), half = q.kind === 31 ? 2 : 1;
    const G = { kind: q.kind, x: q.x, foot, h: q.h, limbs, half, v: q.v };
    // (each limb's bridge, if it has one and there is room for it: away from the world's edges and the rivers)
    const room = limbs.map(L => { if (!L.bridge) return 0; const cx = q.x + L.side * (half + L.len + 8); return cx > 3 && cx < WW - 4 && !riverAt(cx) && !riverAt(cx - 2) && !riverAt(cx + 2) ? 1 : 0; });
    // (2026-12-01: the trunk's ladder or stair, the platforms and the bridges built in Hazel, make/Village.hz great)
    if (makeHz()) { const rows = new Float32Array(limbs.length * 4); limbs.forEach((L, k) => rows.set([L.y, L.side, L.len, room[k]], k * 4)); MKH.fn.great(WW, WH, mat, fix, q.x, q.kind, foot, half, rows, limbs.length); }
    else greatFixJS(q, foot, half, limbs, room);
    limbs.forEach((L, k) => { const row = foot - L.y, end = q.x + L.side * (half + L.len - 1.6);
      if (L.house >= 0 && L.house < 100) S.houses.push({ style: L.house, x: end, row, side: L.side });
      else if (L.house >= 100) S.houses.push({ style: L.house, x: q.x + L.side * (half + L.len - 0.6), row, side: L.side, small: true });
      if (room[k]) { const cx = q.x + L.side * (half + L.len + 8), a = q.x + L.side * (half + L.len), b = q.x + L.side * (half + L.len + 6);
        S.bridges.push({ x0: Math.min(a, b) + (L.side > 0 ? 1 : 0), x1: Math.max(a, b) + (L.side > 0 ? 1 : 0), row });
        S.trees.push(treeFields({ x: cx, kind: 0, h: L.y + 6, alive: true, grow: 1, fallAt: 0, regrow: 0, seed: cx * 7, tall: true, keep: true }));
        S.houses.push({ style: (q.v + L.y) % 16, x: cx, row, side: L.side }); } });
    for (const hs of S.houses) if (!hs.small && !hs.things) hs.things = h.furnish(HOUSE_ROOM[hs.style % 16], 4);
    S.greats.push(G);
  }

  // ---- the water, a step: down first (from the bottom up, so a step moves it at most a tile), as fast as the slower of the two
  // grounds lets it, four times as fast where roots are, and never the share that clings; then across, where the tile below is
  // full or holds water back: toward the drier side, the ground giving water to a tunnel only when nearly full itself. The
  // rivers held at their level; now and then a shower over the land; a little drying at the surface
  let sweep = 1, wetFrom = 0;
  // (^ticket(904)) the water's two passes as they were through 0.0.149, kept for the tests alone: the passes below must give
  // every tile the very same water, to the bit (WorldTest.waterSame)
  function waterPassesRef(fr, wt, sw) {
    for (let r = WH - 2; r >= wetFrom; r--) { const base = r * WW, rb = (r >> WSH) * WBC;
      for (let bc = 0; bc < WBC; bc++) { if (wakeTill[rb + bc] < fr) continue; const cEnd = Math.min(WW, (bc << WSH) + 8);
      for (let c = bc << WSH; c < cEnd; c++) { const a = base + c, wa = wat[a]; if (wa <= 0.0005) continue;
        const ma = mat[a], pa = PORES[ma]; if (pa === 0) continue;
        const b = a + WW, mb = mat[b], pb = PORES[mb]; if (pb === 0) continue;
        const free = (wa - CLING[ma]) * pa; if (free <= 0) continue;
        const room = (1 - wat[b]) * pb; if (room <= 0.0001) continue;
        const k = Math.min(1, Math.min(FLOW[ma], FLOW[mb]) * (root[a] ? 1 + root[a] * 1.5 : 1));
        const qv = Math.min(free * k, room);
        wat[a] -= qv / pa; wat[b] += qv / pb; if (qv > WATER.eps) { wakeNear(c, r, wt); if ((r & WM) === WM) wakeNear(c, r + 1, wt); } } } }
    const sweep = sw;
    for (let r = wetFrom; r < WH - 1; r++) { const base = r * WW, rb = (r >> WSH) * WBC;
      for (let nb = 0; nb < WBC; nb++) { const bc = sweep > 0 ? nb : WBC - 1 - nb; if (wakeTill[rb + bc] < fr) continue; const cA = bc << WSH, cB = Math.min(WW, cA + 8);
      for (let n = 0; n < cB - cA; n++) { const c = sweep > 0 ? cA + n : cB - 1 - n, a = base + c, wa = wat[a]; if (wa <= 0.002) continue;
        const ma = mat[a], pa = PORES[ma]; if (pa === 0) continue;
        const b = a + WW; if (PORES[mat[b]] > 0 && wat[b] < 0.98) continue;
        for (let side = 0; side < 2; side++) { const d = side ? -sweep : sweep, c2 = c + d; if (c2 < 0 || c2 >= WW) continue;   // (0.0.102: no array made for each tile: 80,000 a step in the bigger world)
          const n2 = base + c2, mn = mat[n2], pn = PORES[mn]; if (pn === 0) continue;
          const sn = wat[n2]; if (sn >= wat[a] - 0.01) continue;
          if (mn === AIR && ma !== AIR && wat[a] < 0.9) continue;
          const k = Math.min(1, Math.min(FLOW[ma], FLOW[mn]) * 0.5 * (root[a] ? 2 : 1));
          const qv = (wat[a] - sn) * Math.min(pa, pn) * 0.5 * k;
          wat[a] -= qv / pa; wat[n2] += qv / pn; if (qv > WATER.eps) wakeNear(c, r, wt); } } } }
  }
  // (^ticket(904); ^report(68): the water was 88% to 93% of the speed run's steps) The two passes, each a tile's arithmetic as
  // before to the bit, with the world's arrays and the ground's numbers held in locals and Math.min written out as comparisons
  // (no -0 or NaN reaches them: every amount compared is a share of water, 0 or more). sw: the way the pass across goes
  function waterPasses(fr, wt, sw) {
    const W = wat, M = mat, P = PORES, F = FLOW, CL = CLING, RT = root, WK = wakeTill, from = wetFrom, eps = WATER.eps;
    for (let r = WH - 2; r >= from; r--) { const base = r * WW, rb = (r >> WSH) * WBC, edge = (r & WM) === WM;
      for (let bc = 0; bc < WBC; bc++) { if (WK[rb + bc] < fr) continue; const c0 = bc << WSH, cEnd = c0 + 8 < WW ? c0 + 8 : WW;
        for (let c = c0; c < cEnd; c++) { const a = base + c, wa = W[a]; if (wa <= 0.0005) continue;
          const ma = M[a], pa = P[ma]; if (pa === 0) continue;
          const b = a + WW, mb = M[b], pb = P[mb]; if (pb === 0) continue;
          const free = (wa - CL[ma]) * pa; if (free <= 0) continue;
          const room = (1 - W[b]) * pb; if (room <= 0.0001) continue;
          const fa = F[ma], fb = F[mb], ra = RT[a], kk = (fa < fb ? fa : fb) * (ra ? 1 + ra * 1.5 : 1), k = kk < 1 ? kk : 1;
          const fk = free * k, qv = fk < room ? fk : room;
          W[a] -= qv / pa; W[b] += qv / pb; if (qv > eps) { wakeNear(c, r, wt); if (edge) wakeNear(c, r + 1, wt); } } } }
    for (let r = from; r < WH - 1; r++) { const base = r * WW, rb = (r >> WSH) * WBC;
      for (let nb = 0; nb < WBC; nb++) { const bc = sw > 0 ? nb : WBC - 1 - nb; if (WK[rb + bc] < fr) continue; const cA = bc << WSH, cB = cA + 8 < WW ? cA + 8 : WW;
        for (let n = 0; n < cB - cA; n++) { const c = sw > 0 ? cA + n : cB - 1 - n, a = base + c; if (W[a] <= 0.002) continue;
          const ma = M[a], pa = P[ma]; if (pa === 0) continue;
          const b = a + WW; if (P[M[b]] > 0 && W[b] < 0.98) continue;
          const fa = F[ma], two = RT[a] ? 2 : 1;
          for (let side = 0; side < 2; side++) { const c2 = side ? c - sw : c + sw; if (c2 < 0 || c2 >= WW) continue;
            const n2 = base + c2, mn = M[n2], pn = P[mn]; if (pn === 0) continue;
            const sn = W[n2]; if (sn >= W[a] - 0.01) continue;
            if (mn === AIR && ma !== AIR && W[a] < 0.9) continue;
            const fn = F[mn], kk = (fa < fn ? fa : fn) * 0.5 * two, k = kk < 1 ? kk : 1;
            const qv = (W[a] - sn) * (pa < pn ? pa : pn) * 0.5 * k;
            W[a] -= qv / pa; W[n2] += qv / pn; if (qv > eps) wakeNear(c, r, wt); } } } }
  }
  // (^ticket(904)) The water in Hazel (rules/Water.hz), off by default: ⚙️ Advanced's "💧 the water in Hazel", or ?water=hazel,
  // kept on this device. The two passes as waterPasses makes them, block by block in the same order, each awake block's row
  // handed to Water.down (over the row under it) and Water.across (in the pass's way, with the tile either side, which takes
  // and does not give), the answers written back and the water round each tile that moved woken: every tile's water the same
  // to the bit (WorldTest.waterSame). For profiling and the reports: a call for each block of each row, every step
  // (eps: the least a tile's move that keeps the water round it awake, a thousandth of a tile since 0.0.151; ?wateps= tries another,
  // for measuring (?wateps=0.0001, the water of 0.0.150 and before); Water.hz wakes at a thousandth)
  // (0.0.173: a third way, "act", WaterAct.hz below; one way at a time, kept on this device as before)
  const WATER_WAY = Q.get("water") || kept("water", "js");
  const WATER = { hazel: WATER_WAY === "hazel", act: WATER_WAY === "act", calls: 0, eps: +(Q.get("wateps") || WAKE_EPS), build: null, built: null };
  function waterPassesHazel(h, fr, wt, sw) {
    const W = wat, M = mat, P = PORES, F = FLOW, CL = CLING, RT = root, WK = wakeTill, from = wetFrom;
    for (let r = WH - 2; r >= from; r--) { const base = r * WW, rb = (r >> WSH) * WBC, edge = (r & WM) === WM;
      for (let bc = 0; bc < WBC; bc++) { if (WK[rb + bc] < fr) continue; const c0 = bc << WSH, cEnd = c0 + 8 < WW ? c0 + 8 : WW, ts = [];
        for (let c = c0; c < cEnd; c++) { const a = base + c, b = a + WW, ma = M[a], mb = M[b];
          ts.push({ wa: W[a], wb: W[b], pa: P[ma], pb: P[mb], fa: F[ma], fb: F[mb], cl: CL[ma], root: RT[a] }); }
        const out = h.water_down(ts); WATER.calls++;
        for (let n = 0; n < out.length; n++) { const c = c0 + n, a = base + c; W[a] = out[n].wa; W[a + WW] = out[n].wb;
          if (out[n].moved) { wakeNear(c, r, wt); if (edge) wakeNear(c, r + 1, wt); } } } }
    for (let r = from; r < WH - 1; r++) { const base = r * WW, rb = (r >> WSH) * WBC;
      for (let nb = 0; nb < WBC; nb++) { const bc = sw > 0 ? nb : WBC - 1 - nb; if (WK[rb + bc] < fr) continue; const cA = bc << WSH, cB = cA + 8 < WW ? cA + 8 : WW;
        const cols = []; for (let n = -1; n <= cB - cA; n++) { const c = sw > 0 ? cA + n : cB - 1 - n; if (c >= 0 && c < WW) cols.push(c); }
        const cells = cols.map(c => { const a = base + c, b = a + WW, m = M[a]; return { w: W[a], air: m === AIR, p: P[m], f: F[m], root: RT[a], gives: c >= cA && c < cB, held: P[M[b]] > 0 && W[b] < 0.98 }; });
        const out = h.water_across(cells); WATER.calls++;
        for (let n = 0; n < out.length; n++) { const c = cols[n]; W[base + c] = out[n].w; if (out[n].moved) wakeNear(c, r, wt); } } }
  }
  // (0.0.173) The water as one Hazel action (rules/WaterAct.hz): its own small program, its preamble rules/water.hz, the type W of
  // what the page hands over. The page's own arrays are read and written in place by Hazel's arrays, cells and actions (Hazel
  // pull request 2873): no copy, no answer to write back. ⚙️ Hazel/JS Balance's "💧 the water as one Hazel action", ?water=act, or
  // the 🧭 tour. Built when first wanted, by the library the page loaded (the hazeljs branch's build has the actions, and npm's 0.0.16 since 0.0.177; npm's 0.0.15
  // does not, and the water then stays the page's). A step is one call, and every tile's water and every block's waking are the
  // same as waterPasses', to the bit (WorldTest.waterSame)
  const waterWorld = () => ({ wat, mat, root, wake: wakeTill, pores: PORES, flow: FLOW, cling: CLING, ww: WW, wh: WH, wbc: WBC, from: wetFrom, eps: WATER.eps });
  function waterActOK() { if (!WATER.built && WATER.build) WATER.build(); return !!(WATER.built && WATER.built.ok); }
  function waterPassesAct(fr, wt, sw) { WATER.built.fn(waterWorld(), fr, wt, sw); WATER.calls++; }
  // (tests: the ways of the passes from one state, every tile's water and every block's waking compared to the bit; the
  // state put back after each, and at the end)
  function waterSame(n = 20) {
    const w0 = wat.slice(), k0 = wakeTill.slice(), fr0 = S.frame, sw0 = sweep, h = H(), out = {};
    const run = f => { wat.set(w0); wakeTill.set(k0); S.frame = fr0; let sw = sw0; const t0 = performance.now();
      for (let i = 0; i < n; i++) { S.frame++; sw = -sw; f(S.frame, S.frame + WAKE_FOR, sw); } return { ms: (performance.now() - t0) / n, w: wat.slice(), k: wakeTill.slice() }; };
    const ref = run(waterPassesRef), js = run(waterPasses), hz = h && h.water_down ? run((fr, wt, sw) => waterPassesHazel(h, fr, wt, sw)) : null, act = waterActOK() ? run(waterPassesAct) : null;
    const diff = (A, B) => { let d = 0; for (let i = 0; i < A.length; i++) if (!Object.is(A[i], B[i])) d++; return d; };
    out.steps = n; out.refMs = +ref.ms.toFixed(3); out.jsMs = +js.ms.toFixed(3); out.jsWaterDiffers = diff(ref.w, js.w); out.jsWakeDiffers = diff(ref.k, js.k);
    if (hz) { out.hazelMs = +hz.ms.toFixed(3); out.hazelWaterDiffers = diff(ref.w, hz.w); out.hazelWakeDiffers = diff(ref.k, hz.k); }
    if (act) { out.actMs = +act.ms.toFixed(3); out.actWaterDiffers = diff(ref.w, act.w); out.actWakeDiffers = diff(ref.k, act.k); }
    if (WATER.built) out.act = { ok: WATER.built.ok, compiled: WATER.built.compiled, ms: WATER.built.ms, errors: WATER.built.errors, threw: WATER.built.threw, reason: WATER.built.reason };
    wat.set(w0); wakeTill.set(k0); S.frame = fr0; return out;
  }
  function waterStep() {
    // (0.0.102: no water lies higher than a row over the land's highest tile, where the rain falls: the rows of sky above skipped)
    if (S.frame % 60 === 0 || !wetFrom) { let m = WH; for (let c = 0; c < WW; c++) if (top[c] < m) m = top[c]; wetFrom = Math.max(0, m - 3); }
    const fr = S.frame, wt = fr + WAKE_FOR;
    sweep = -sweep;
    if (WATER.act && waterActOK()) waterPassesAct(fr, wt, sweep);
    else if (WATER.hazel && H() && H().water_down) waterPassesHazel(H(), fr, wt, sweep); else waterPasses(fr, wt, sweep);
    if (riversH()) waterTailHazel(riversH()); else waterTail();
  }
  // (^ticket(907)) the rivers held at their level, the pumps, the rain and the drying: the page's own (the twin), and Hazel's
  // (rules/Rivers.hz), off by default (⚙️ Advanced, or ?rivers=hazel), every tile's water the same (WorldTest.riversSame)
  const RIVERS = { hazel: Q.get("rivers") === "hazel" || (Q.get("rivers") !== "js" && kept("rivers", "js") === "hazel"), calls: 0 };
  const riversH = () => { const h = H(); return RIVERS.hazel && h && h.rivers_hold ? h : null; };
  function waterTail() {
    for (const R of S.rivers) holdRiver(R);
    // (Matthew: "The gnome's basement levels are flooded!") the villages' pumps: every room's and the stair's water drawn down a
    // little each step, as the gnomes' hand pumps at the stair's foot lift it up and out to the meadow
    for (const i of S.dry) if (wat[i] > 0) { wat[i] = Math.max(0, wat[i] - 0.004); wakeNear(i % WW, (i / WW) | 0); }
    // a shower now and then (fourteen seconds, every two minutes or so), and drying at the surface
    const now = S.frame;
    if (!S.rain && now > S.rainAt) { S.rain = 14 * 60; S.rainAt = now + (100 + Math.floor(rand() * 80)) * 60; }
    if (S.rain) { S.rain--; for (let n = 0; n < 24; n++) { const c = Math.floor(rand() * WW), r = top[c]; if (r >= WH || r > surf0[c] + 2) continue; const i = at(c, r);
      if (PORES[mat[i]] > 0) { wat[i] = Math.min(1, wat[i] + 0.06); wakeNear(c, r); } else if (r > 0 && mat[at(c, r - 1)] === AIR) { wat[at(c, r - 1)] = Math.min(1, wat[at(c, r - 1)] + 0.03); wakeNear(c, r - 1); } } }
    if (now % 30 === 0) for (let c = 0; c < WW; c++) { const r = top[c]; if (r >= WH) continue; const i = at(c, r); if (PORES[mat[i]] > 0 && wat[i] > 0.25) wat[i] -= 0.004;
      if (r > 0) { const j = at(c, r - 1); if (wat[j] > 0 && wat[j] < 0.2 && !riverAt(c)) wat[j] = Math.max(0, wat[j] - 0.01); } }
    }
  function waterTailHazel(h) {
    for (const R of S.rivers) { const cells = [];
      for (let k = 0; k < R.w; k++) { const c = R.x + k; for (let r = Math.min(R.level, R.natural) - 4; r < R.bed[k]; r++) { if (r < 0) continue; const i = at(c, r); if (mat[i] === AIR && bg[i] === B_NONE) cells.push({ c, r, i }); } }
      if (!cells.length) continue; const set = h.rivers_hold(cells.map(x => ({ r: x.r, w: wat[x.i] })), R.level); RIVERS.calls++;
      for (let n = 0; n < cells.length; n++) if (set[n]) { const x = cells[n]; wat[x.i] = x.r >= R.level ? 1 : 0; wakeNear(x.c, x.r); } }
    if (S.dry.length) { const ws = h.rivers_pump(S.dry.map(i => wat[i])); RIVERS.calls++;
      S.dry.forEach((i, n) => { if (wat[i] > 0) { wat[i] = ws[n]; wakeNear(i % WW, (i / WW) | 0); } }); }
    const now = S.frame;
    if (h.rivers_starts(S.rain | 0, S.rainAt | 0, now)) { const n = h.rivers_next(now, rand()); S.rain = n.rain; S.rainAt = n.at; }
    if (S.rain) { S.rain--; const drops = [];
      for (let n = 0; n < 24; n++) { const c = Math.floor(rand() * WW), r = top[c], i = r < WH ? at(c, r) : -1, j = r > 0 && r < WH ? at(c, r - 1) : -1;
        drops.push({ i: Math.max(i, 0), pores: i >= 0 ? PORES[mat[i]] : 0, w: i >= 0 ? wat[i] : 0, land: !(r >= WH || r > surf0[c] + 2), j: Math.max(j, 0), open: j >= 0 && mat[j] === AIR, wj: j >= 0 ? wat[j] : 0 }); }
      const ups = h.rivers_rain(drops); RIVERS.calls++;
      for (const u of ups) { wat[u.i] = u.w; const c = u.i % WW; wakeNear(c, (u.i - c) / WW); } }
    if (now % 30 === 0) { const cols = [];
      for (let c = 0; c < WW; c++) { const r = top[c], has = r < WH, i = has ? at(c, r) : 0, up = has && r > 0, j = up ? at(c, r - 1) : 0;
        cols.push({ has, pores: has ? PORES[mat[i]] : 0, w: has ? wat[i] : 0, up, wj: up ? wat[j] : 0, river: up ? !!riverAt(c) : false }); }
      const out = h.rivers_dry(cols); RIVERS.calls++;
      for (let c = 0; c < WW; c++) { const r = top[c]; if (r >= WH) continue; wat[at(c, r)] = out[c].w; if (r > 0) wat[at(c, r - 1)] = out[c].wj; } }
  }
  // (tests: from one state, n steps of the page's and of Hazel's, each with the same chances: every tile's water, every block's
  // waking, the rain and its time, and the chances left the same; the state put back after each)
  function riversSame(n = 120) {
    const h = H(); if (!h || !h.rivers_hold) return { built: false };
    const w0 = wat.slice(), k0 = wakeTill.slice(), f0 = S.frame, r0 = S.rain | 0, a0 = S.rainAt | 0, s0 = seedRand;
    const run = f => { wat.set(w0); wakeTill.set(k0); S.frame = f0; S.rain = r0; S.rainAt = a0; seedRand = s0; const t0 = performance.now();
      for (let i = 0; i < n; i++) { S.frame++; f(); } return { ms: (performance.now() - t0) / n, w: wat.slice(), k: wakeTill.slice(), rain: [S.rain, S.rainAt], seed: seedRand }; };
    const js = run(() => waterTail()), hz = run(() => waterTailHazel(h));
    const diff = (A, B) => { let d = 0; for (let i = 0; i < A.length; i++) if (!Object.is(A[i], B[i])) d++; return d; };
    const out = { steps: n, rain: js.rain, waterDiffers: diff(js.w, hz.w), wakeDiffers: diff(js.k, hz.k), rainSame: JSON.stringify(js.rain) === JSON.stringify(hz.rain), chancesSame: js.seed === hz.seed, jsMs: +js.ms.toFixed(3), hazelMs: +hz.ms.toFixed(3) };
    wat.set(w0); wakeTill.set(k0); S.frame = f0; S.rain = r0; S.rainAt = a0; seedRand = s0; return out;
  }
  // (tests, ^ticket(907): from one state, n steps of the page's villagers, squirrels and insects, all of them, near the view or
  // not, and n of Hazel's, with the gnome led past each squirrel and each insect's home in turn (so they flee); every one's
  // state, and the chances left, the same; the state put back after each)
  function folkSame(n = 240) {
    const h = H(); if (!h || !h.folk_walk) return { built: false };
    const snap = xs => xs.map(o => ({ ...o })), back = (xs, ss) => xs.forEach((o, i) => { for (const k of Object.keys(o)) if (!(k in ss[i])) delete o[k]; Object.assign(o, ss[i]); });
    const V0 = snap(S.villagers), Q0 = snap(S.squirrels), B0 = snap(S.bugs), f0 = S.frame, s0 = seedRand, t0 = S.talk;
    // (the hawks: each set near a great tree, its soaring nearly done, so it flies to the tree, rests, and is put up by the gnome)
    const hawks = S.birds.filter(b => b.kind === "hawk"), K0 = hawks.map(b => ({ ...b, fly: b.fly && { ...b.fly } })), G = S.greats;
    const K1 = K0.map((b, k) => ({ ...b, cx: G.length ? G[(k * 3) % G.length].x + 6 : b.cx, wait: 20 + 40 * k }));
    const putK = ss => hawks.forEach((o, i) => { for (const k of Object.keys(o)) if (!(k in ss[i])) delete o[k]; Object.assign(o, ss[i], { fly: ss[i].fly && { ...ss[i].fly } }); });
    const qAt = S.squirrels.map(q => { const P = q.H.graph.pts, a = P[q.at]; return [a[0] + 1.5, a[1] + 0.8]; }), bAt = S.bugs.map(b => [b.hx + 0.6, b.hy - 0.8]);
    const put = (K = K1) => { back(S.villagers, V0); back(S.squirrels, Q0); back(S.bugs, B0); putK(K); S.frame = f0; seedRand = s0; S.talk = null; };
    const run = (walk, sq, bug, hawk) => { put(); const t = { walk: 0, squirrels: 0, bugs: 0, hawks: 0 }; let fled = 0, near = 0; const modes = { soar: 0, fly: 0, rest: 0 };
      for (let i = 0; i < n; i++) { S.frame++; let a = performance.now();
        for (const v of S.villagers) walk(v); let b2 = performance.now(); t.walk += b2 - a;
        const [qx, qy] = qAt[Math.floor(i / 12) % qAt.length]; sq(qx, qy); a = performance.now(); t.squirrels += a - b2; for (const q of S.squirrels) if (q.scared && q.to !== q.at) fled++;
        const [bx, by] = bAt[Math.floor(i / 6) % bAt.length]; bug(bx, by); b2 = performance.now(); t.bugs += b2 - a; for (const b of S.bugs) if (!b.gone && hyp(b.x - bx, b.y - by) < 1.5) near++;
        for (const b of hawks) hawk(b, qx, qy); t.hawks += performance.now() - b2; for (const b of hawks) modes[b.mode]++; }
      const r = x => +(x / n).toFixed(3);
      return { ms: { walk: r(t.walk), squirrels: r(t.squirrels), bugs: r(t.bugs), hawks: r(t.hawks) }, seed: seedRand, fled, near, modes,
        k: hawks.map(b => [b.x, b.y, b.cx, b.a, b.face, b.wait, b.mode, b.fly ? [b.fly.x0, b.fly.y0, b.fly.x1, b.fly.y1, b.fly.t, b.fly.dur, b.fly.then] : null, b.rest ? G.indexOf(b.rest) : -1]),
        v: S.villagers.map(v => [v.x, v.y, v.face, v.mode, v.timer, v.to ?? null, v.step | 0, v.act ?? null]),
        q: S.squirrels.map(q => [q.at, q.to, q.prev, q.f, q.wait, !!q.sat, !!q.acorn, !!q.scared, q.scold | 0]),
        b: S.bugs.map(b => [b.x, b.y, b.vx || 0, b.vy || 0, b.tx, b.ty, b.wait | 0, b.rest | 0, !!b.land, b.face | 0, b.gone | 0]) }; };
    const js = run(v => villagerMove(v), (x, y) => squirrelsJS(x, y), (x, y) => bugsJS(x, y, true), (b, x, y) => hawkJS(b, x, y));
    const hz = run(v => villagerMoveHazel(h, v), (x, y) => squirrelsHazel(h, x, y), (x, y) => bugsHazel(h, x, y, true), (b, x, y) => hawkHazel(h, b, x, y));
    const differ = (A, B) => A.reduce((d, a, i) => d + (JSON.stringify(a) === JSON.stringify(B[i]) ? 0 : 1), 0);
    const out = { steps: n, villagers: js.v.length, squirrels: js.q.length, bugs: js.b.length,
      villagersDiffer: differ(js.v, hz.v), squirrelsDiffer: differ(js.q, hz.q), bugsDiffer: differ(js.b, hz.b), hawks: js.k.length, hawksDiffer: differ(js.k, hz.k), hawkSteps: js.modes, hawkStepsSame: JSON.stringify(js.modes) === JSON.stringify(hz.modes), chancesSame: js.seed === hz.seed,
      fleeSteps: js.fled, fleeSame: js.fled === hz.fled, nearSteps: js.near, scolded: js.q.filter(q => q[8]).length, walking: js.v.filter(v => v[3] === "walk").length, busy: js.v.filter(v => v[3] === "busy").length,
      resting: js.b.filter(b => b[7] > 0).length, jsMs: js.ms, hazelMs: hz.ms };
    put(K0); S.talk = t0; return out;
  }

  // ---- the gnome's step, in Hazel (World.step): the tiles round it, packed three to a number, each what is there, water, and
  // whether it can be climbed
  // (a tile within a standing tree, its trunk or its crown, or a great tree's: where the pack lets the gnome climb)
  // (Matthew: "we need more precise tree picking logic", the gnome with the pack climbing in the open sky over a crown) Where
  // the pack lets the gnome climb: the tiles a big tree's wood and leaves are in, worked out from the very limbs it is drawn
  // with (greatCrown, tallCrown, grown in tiles): its trunk, each limb (as wide as it is, and a little more), and each leaf pad
  // at the limbs' ends and inner forks (a flattened oval, a tile either side and half a tile up and down); a great tree's
  // trunk up to its crown. Not the sky over it, nor between its limbs where no leaves are; not the trees behind
  function buildTreeMask() {
    treeMask.fill(0);
    const mark = (c, r) => { if (inside(c, r) && mat[at(c, r)] === AIR) treeMask[at(c, r)] = 1; };
    const lay = (L, ox, oy) => {
      for (const sg of L.segs) { const len = Math.hypot(sg.P[3][0] - sg.P[0][0], sg.P[3][1] - sg.P[0][1]) * 1.15, n = Math.max(2, Math.ceil(len / 0.2));
        for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = cubicAt(sg.P, t), rad = (sg.w0 + (sg.w1 - sg.w0) * t) / 2 + 0.2, X = ox + x, Y = oy + y;
          for (let c = Math.floor(X - rad); c <= Math.floor(X + rad); c++) for (let r = Math.floor(Y - rad); r <= Math.floor(Y + rad); r++) mark(c, r); } }
      for (const [x, y] of [...L.tips, ...L.mids]) { const X = ox + x, Y = oy + y + 0.15;
        for (let c = Math.floor(X - 1.2); c <= Math.floor(X + 1.2); c++) for (let r = Math.floor(Y - 0.8); r <= Math.floor(Y + 0.8); r++) {
          const dx = (c + 0.5 - X) / 1.2, dy = (r + 0.5 - Y) / 0.75; if (dx * dx + dy * dy <= 1) mark(c, r); } } };
    for (const G of S.greats) { lay(greatCrown(G, 1), G.x + 0.5, G.foot);
      for (let r = G.foot - Math.ceil(G.h * 0.74) - 1; r < G.foot; r++) for (let c = G.x - G.half; c <= G.x + G.half; c++) mark(c, r); }
    for (const t of S.trees) if (t.tall) lay(tallCrown(t, t.h * 1.45, 1), t.x + 0.5, surf0[t.x]);
  }
  const treeAt = (c, r) => inside(c, r) && treeMask[at(c, r)] === 1;
  const boulderAt = (c, r) => S.boulders.some(b => b.c === c && (b.r === r || (b.falling && b.oy > 0 && b.r + 1 === r)));
  function code(c, r) {
    if (!inside(c, r)) return 8;   // (0.0.95: masonry, which nothing digs; it was granite, which the diggers dig)
    const i = at(c, r), m = mat[i];
    if (m !== AIR) return (DIG_ON || m > 7 ? m : MASON) + 64 * shape[i];   // (0.0.152: no digging off the first level)
    // (what is there, its water and whether it can be climbed, each worked out apart and then added: a platform across a tree's
    // trunk stays climbable with the pack; it had lost its climbing to the platform, and the gnome stuck under it)
    const what = boulderAt(c, r) ? 10 : fix[i] === F_PLAT || fix[i] === F_BRIDGE || fix[i] === F_HATCH ? 11 : 0;
    const climb = fix[i] === F_LADDER || fix[i] === F_STAIR || fix[i] === F_HATCH || bg[i] === B_DUG || (!!S.g && (!!S.g.climbPack || kitHas(S.g, "climber")) && what !== 10 && treeAt(c, r));
    return what + (wat[i] >= 0.5 ? 16 : 0) + (climb ? 32 : 0);
  }
  function near(g) {
    const cx = Math.floor(g.x / 1000), cy = Math.floor((g.y - 1) / 1000), row = r => code(cx - 1, r) + 512 * code(cx, r) + 262144 * code(cx + 1, r);
    return { cx, cy, r0: row(cy - 3), r1: row(cy - 2), r2: row(cy - 1), r3: row(cy), r4: row(cy + 1) };
  }
  // (0.0.174; the fast carpet's "very jerky": a dash step, 0.7 of a tile, reached past the window's three columns, and the flight
  // took the unseen column for masonry: the carpet stopped dead whenever the gnome stood near a tile's edge, and sped up again)
  // the carpet's window, two columns wider: e0 to e4, the columns two to the left and two to the right of the gnome's, each row
  // one number, the two tiles 512 apart
  function nearWide(g) {
    const n = near(g), cx = n.cx, cy = n.cy, row = r => code(cx - 2, r) + 512 * code(cx + 2, r);
    return { ...n, e0: row(cy - 3), e1: row(cy - 2), e2: row(cy - 1), e3: row(cy), e4: row(cy + 1) };
  }
  function digOut(c, r) {
    const i = at(c, r), m = mat[i];
    if (m === AIR) return;
    // (Matthew: "when i dig sideways I should build reinforcements. and upwards in the ground should indicate stairs and
    // reinforcements too") Gnome dig's works: a tile dug along, a timber set in it and in the one the gnome stands in; a tile
    // dug up or down, a ladder in both, its rails against cribbing
    { const g = S.g, gc = Math.floor(g.x / 1000), gr = Math.floor((g.y - 1) / 1000), here = inside(gc, gr) ? at(gc, gr) : -1, up = c === gc && r !== gr;
      if (up) { S.works.set(i, "ladder"); if (here >= 0 && bg[here] === B_DUG) S.works.set(here, "ladder"); }
      else { if (!S.works.has(i)) S.works.set(i, "frame"); if (here >= 0 && bg[here] === B_DUG && !S.works.has(here)) S.works.set(here, "frame"); } }
    const water = wat[i] * PORES[m];
    mat[i] = AIR; bg[i] = B_DUG; wat[i] = water; shape[i] = 0; dirtyRootsAt(c, r); wakeNear(c, r);
    if (stone[i]) { dropStones(c, r, stone[i]); stone[i] = 0; }
    if (gem[i]) { S.gems++; keep("gems", S.gems); gemFound(); popWord("💎", c + 0.5, r + 0.3); if (SND) SND.gem(); gem[i] = 0; }
    else if (SND && S.frame - (S.digSndAt || 0) > 2) { S.lastFill = SND.digFill ? SND.digFill() : (SND.dig(), null); S.digSndAt = S.frame; }   // (0.0.128: a drum fill on the beat)
    for (let k = 0; k < 7; k++) S.parts.push({ fire: false, x: c + 0.5, y: r + 0.5, vx: (rand() - 0.5) * 0.12, vy: -rand() * 0.12, life: 30 + rand() * 20, col: COLOR[m] });
    if (r <= top[c]) top[c] = topOf(c);
    S.minimapDirty = true;   // (^ticket(902): the map drawn again soon, not at once)
  }
  // (a sloped tile's ground, the triangle under its diagonal, as a path; and the height of its diagonal at a point across it)
  function slopeTri(c2, x, y, s, k) { c2.beginPath(); if (k === 1) { c2.moveTo(x, y + s + 0.5); c2.lineTo(x + s + 0.5, y); c2.lineTo(x + s + 0.5, y + s + 0.5); } else { c2.moveTo(x, y); c2.lineTo(x + s + 0.5, y + s + 0.5); c2.lineTo(x, y + s + 0.5); } c2.closePath(); }
  // (Matthew: "let's also do sloped banks, like Mario 3", "more realisitic, especially for creek and stream banks") Where the
  // land steps up or down by one tile, the corner of the higher ground is a sloped tile, ground only under its diagonal (shape
  // 1 sloping up to the east, 2 up to the west), and the gnome walks up and down it (World.step); a tree, a bush, a flower or a
  // toadstool on it stands on its diagonal, half a tile down (landY). Not under a great tree or a tall one, a village's door, a
  // lodge, a thing to be found or a dam; a river's bed slopes too, under the water; not a one-tile peak (both ways at once)
  const landY = c => surf0[c] + (inside(c, surf0[c]) && shape[at(c, surf0[c])] ? 0.5 : 0);
  function shapeSurface() {
    shape.fill(0);
    const busy = new Uint8Array(WW), mark = (x, d = 0) => { for (let c = Math.floor(x) - d; c <= Math.floor(x) + d; c++) if (c >= 0 && c < WW) busy[c] = 1; };
    for (const t of S.trees) if (t.tall) mark(t.x, 2); for (const G of S.greats) mark(G.x, G.half + 3); for (const v of S.villages) mark(v.x0 + 1, 3); for (const L of S.lodges) mark(L.x + L.w / 2, Math.ceil(L.w / 2) + 1);
    for (const it of S.items) mark(it.x); mark(S.start.x / 1000, 1); for (const d of S.dams) mark(d.at, 1);
    // (2026-12-01: in Hazel, make/Ground.hz shapeSurface, the columns levelled handed back for their tops)
    if (makeHz()) { const out = new Int32Array(WW + 1); MKH.fn.shapeSurface(WW, WH, busy, mat, fix, bg, gem, stone, root, shape, surf0, out); for (let k = 1; k <= out[0]; k++) top[out[k]] = topOf(out[k]); }
    else shapeSurfaceJS(busy);
  }
  function shapeSurfaceJS(busy) {
    const ok = (c, r) => inside(c, r) && !busy[c] && mat[at(c, r)] >= SOIL && mat[at(c, r)] <= GRANITE && inside(c, r - 1) && mat[at(c, r - 1)] === AIR && !fix[at(c, r - 1)] && bg[at(c, r - 1)] === B_NONE;
    // (a bump one tile wide and one high cannot slope both ways: it is levelled first, its top tile taken away)
    for (let c = 1; c + 1 < WW; c++) if (surf0[c - 1] === surf0[c] + 1 && surf0[c + 1] === surf0[c] + 1 && ok(c, surf0[c]) && !gem[at(c, surf0[c])]) { const i = at(c, surf0[c]); mat[i] = AIR; stone[i] = 0; root[i] = 0; surf0[c]++; top[c] = topOf(c); }
    const want = new Map();
    for (let c = 0; c + 1 < WW; c++) { const a = surf0[c], b = surf0[c + 1];
      if (b === a - 1 && ok(c + 1, b)) { const i = at(c + 1, b); want.set(i, want.has(i) ? 3 : 1); }
      if (b === a + 1 && ok(c, a)) { const i = at(c, a); want.set(i, want.has(i) ? 3 : 2); } }
    for (const [i, v] of want) if (v !== 3) { shape[i] = v; stone[i] = 0; gem[i] = 0; }
  }
  // (a river's banks: the channel was cut straight down; each side is cut back now into a bank one tile down for each across,
  // from the edge of the bed up to the land, so it slopes into the water as a creek's bank does)
  function slopeBanks(R) {
    for (const [edge, dir, bed] of [[R.x - 1, -1, R.bed[0]], [R.x + R.w, 1, R.bed[R.w - 1]]]) {
      for (let j = 0; ; j++) { const c = edge + dir * j, want = bed - 1 - j; if (c < 0 || c >= WW || want <= surf0[c]) break;
        for (let r = surf0[c]; r < want; r++) { const i = at(c, r); mat[i] = AIR; bg[i] = B_NONE; gem[i] = 0; }
        surf0[c] = want; }
    }
  }
  // (Matthew: "let's have rocks in the earth -- like the creatures in the earth, except totally immobile; they just fall when we
  // dig out that earth. They become a mixture of foreground and background piles in the result tile") Stones set in the soil,
  // the clay and the sand (more in gravelly sand, fewer in clay), one to three in a tile, rounded, grey and brown, each sunk in
  // its earth (a dark rim round it, its top lit). Dig the tile out and its stones drop, falling faster and faster (slower in
  // water) to the floor below them, earth or a plank or a bridge, a little bounce, and lie there, heaped, each settling on
  // those already there; some at the back of the hole (drawn before the gnome, darker) and some at the front (after it, so the
  // gnome goes behind them); dig the floor away and the heap falls on
  const STONE_COLS = ["#8f8a80", "#a39a86", "#7d7468", "#9c8a72", "#b5ab98", "#6f675c", "#8a7a66"];
  const stoneShape = v => { const r = seededR(v * 13 + 7), n = 7, pts = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rr = 0.75 + 0.3 * r(k); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * (0.62 + 0.2 * r(20))]); } return { pts, col: STONE_COLS[Math.floor(r(30) * STONE_COLS.length)] }; };
  function stonePath(c, x, y, rad, v) { const S2 = stoneShape(v); c.beginPath(); S2.pts.forEach(([px, py], k) => { const X = x + px * rad, Y = y + py * rad; k ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); return S2.col; }
  function drawStone(c, x, y, rad, v, set, dim) {
    const col = stonePath(c, x, y, rad, v); c.fillStyle = dim ? mixHex(col, "#1a120c", 0.38) : col; c.fill();
    if (set) { c.strokeStyle = "rgba(20,12,6,0.55)"; c.lineWidth = Math.max(1, rad * 0.22); c.stroke(); }
    c.fillStyle = dim ? "rgba(255,245,225,0.1)" : "rgba(255,245,225,0.3)"; c.beginPath(); c.ellipse(x + rad * 0.2, y - rad * 0.25, rad * 0.38, rad * 0.16, -0.3, 0, 7); c.fill();
    c.fillStyle = "rgba(0,0,0,0.18)"; c.beginPath(); c.ellipse(x - rad * 0.1, y + rad * 0.3, rad * 0.55, rad * 0.14, 0, 0, Math.PI); c.fill();
  }
  const stonesIn = v => { const r = seededR(v * 5 + 1), n = 1 + (v % 3), out = []; for (let k = 0; k < n; k++) { const rad = (n === 1 ? 0.2 : 0.13) + 0.09 * r(k * 3 + 2); out.push({ dx: rad + (1 - 2 * rad) * (n === 1 ? 0.5 + 0.3 * (r(k * 3) - 0.5) : (k + 0.5) / n), dy: rad + (1 - 2 * rad) * r(k * 3 + 1), rad, v: v * 7 + k }); } return out; };
  // (a tile's stones, set in it, drawn once for each look and size: a picture a tile square)
  const stoneTiles = new Map();
  function stoneTile(v) { const key = v + ":" + T + (LINE ? ":line" : ""); let cv = stoneTiles.get(key); if (cv) return cv;
    if (stoneTiles.size > 400) { for (const o of stoneTiles.values()) dropCanvas(o); stoneTiles.clear(); } cv = newCanvas(T, T); const c = cv.getContext("2d");
    // (2026-12-01: painted by Hazel when the bits are, Bits.hz's stoneTile, into the bits' own picture buffer: this runs inside the surface's replay)
    if (!LINE && BTH.mode !== "js" && BTH.fn && typeof BTH.fn.stoneTile === "function") { const P = BTH.pic || (BTH.pic = { buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0 }); hzPaint(c, P, () => BTH.fn.stoneTile(T, v, Math.PI, P.buf, P.at)); }
    else { const c2 = LINE ? lineCtx(c) : c; for (const st of stonesIn(v)) drawStone(c2, st.dx * T, st.dy * T, st.rad * T, st.v, true, false); }
    stoneTiles.set(key, cv); return cv; }
  function dropStones(c, r, v) {
    for (const st of stonesIn(v)) S.pebbles.push({ x: c + st.dx, y: r + st.dy + st.rad * 0.6, vy: 0, vx: (st.dx - 0.5) * 0.01, rad: st.rad, v: st.v, front: seededR(st.v)(9) < 0.4, rest: false, floor: -1 });   // (^ticket(920): floor -1, none yet, so a Hazel step finds the field to write)
  }
  const floorAt = (c, r) => !inside(c, r) || mat[at(c, r)] !== AIR || fix[at(c, r)] === F_PLAT || fix[at(c, r)] === F_BRIDGE || fix[at(c, r)] === F_HATCH || boulderAt(c, r);
  // ---- (^ticket(920), 0.0.209) the pebbles' step: the page's JavaScript (pebblesStepJS), or Hazel's (world/step/Pebbles.hz), which
  // writes the page's own pebble objects in place through field cells, each seeing those before it as the page's loop does. Chosen
  // in ⚙️ Hazel/JS Balance, or ?pebbles=act|js; kept on this device
  // ---- (2026-12-01; Matthew: "I'd also like to handle 'making the world' at nearest to 100% as possible too") build's passes over
  // the world's arrays, in JavaScript and in Hazel (make/Ground.hz): the land's layers, the stones in the soil, the water as made
  const planLerp = (a, i, step) => { const k = i / step, j = Math.min(a.length - 1, Math.floor(k)), f = k - j, b = a[Math.min(a.length - 1, j + 1)]; return a[j] * (1 - f) + b * f; };
  function landJS(p) {
    for (let c = 0; c < WW; c++) {
      const s = Math.round(planLerp(p.surface, c, 8)); surf0[c] = s;
      let r = s;
      for (let L = 0; L < p.layers.length; L++) {
        const lay = p.layers[L], last = L === p.layers.length - 1, t = last ? WH : Math.round(planLerp(lay.thick, c, 16));
        for (let k = 0; k < t && r < WH - 4; k++, r++) mat[at(c, r)] = lay.kind;
      }
      for (let r2 = WH - 4; r2 < WH; r2++) mat[at(c, r2)] = GRANITE;
    }
  }
  function stonesJS(seed) {
    const sr = seededR(seed); for (let c = 0; c < WW; c++) for (let r = surf0[c] + 1; r < WH; r++) { const i = at(c, r), m = mat[i]; if (gem[i] || !(m === SOIL || m === CLAY || m === SAND)) continue;
      if (sr(i) < (m === SAND ? 0.13 : m === SOIL ? 0.09 : 0.05)) stone[i] = 1 + Math.floor(sr(i + NN) * 250); }
  }
  function wetJS(p, table) {
    for (let c = 0; c < WW; c++) {
      let t = table >= 0 ? table : planLerp(p.table, c, 16);
      for (const R of S.rivers) { const d = c < R.x ? R.x - c : c >= R.x + R.w ? c - (R.x + R.w - 1) : 0; if (d < 40) t = Math.min(t, R.level + d / 3); }
      for (let r = 0; r < WH; r++) { const i = at(c, r), m = mat[i];
        if (m === AIR) { if (r >= t && r > surf0[c]) wat[i] = 1; continue; }
        if (PORES[m] > 0 && wat[i] === 0) wat[i] = r >= t ? 1 : r < surf0[c] + 1 ? 0.3 : m === SAND ? 0.15 : 0.3; }
    }
  }
  const blobJS = (q, kind, fn) => { const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    for (let c = q.x; c < q.x + q.w; c++) for (let r = q.y; r < q.y + q.h; r++) { if (!inside(c, r) || r < surf0[c] + 3 || r >= WH - 4) continue;
      const u = (c + 0.5 - cx) / (q.w / 2), v = (r + 0.5 - cy) / (q.h / 2); if (u * u + v * v <= 1 + 0.25 * Math.sin(c * 1.7 + r)) fn ? fn(c, r) : (mat[at(c, r)] = kind); } };
  function underJS(rows, hand) {
    for (const q of rows) {
      if (q.kind === 41) blobJS(q, SAND);
      else if (q.kind === 42) { blobJS(q, LIME); if (hand) continue;   // (0.0.140: in a level placed by hand, its caves are levels.json's)
        for (let k = 0; k < 2 + (q.v % 2); k++) { const w = 4 + Math.floor(rand() * Math.max(2, q.w / 3)), hh = 2 + Math.floor(rand() * 2), x = q.x + 2 + Math.floor(rand() * Math.max(1, q.w - w - 4)), y = q.y + 2 + Math.floor(rand() * Math.max(1, q.h - hh - 3));
          blobJS({ x, y, w, h: hh + 1 }, 0, (c, r) => { const i = at(c, r); if (mat[i] === LIME) { mat[i] = AIR; bg[i] = B_CAVE; } }); } }
      else if (q.kind === 43) blobJS(q, GRANITE);
      else if (!hand) { const cx = q.x + q.w / 2;
        for (let c = q.x; c < q.x + q.w; c++) { if (c < 0 || c >= WW) continue; const u = (c + 0.5 - cx) / (q.w / 2), d = Math.round(q.h * Math.sqrt(Math.max(0, 1 - u * u)));
          const bottom = q.y + Math.max(1, d);
          for (let r = q.y; r < bottom && r < WH - 4; r++) { const i = at(c, r); if (r > surf0[c] + 2) { mat[i] = SAND; wat[i] = 1; } }
          for (let r = bottom; r < bottom + 2 && r < WH - 4; r++) if (r > surf0[c] + 2) mat[at(c, r)] = CLAY;
          if (Math.abs(u) > 0.85) for (let r = q.y - 1; r < bottom; r++) if (r > surf0[c] + 2) { mat[at(c, r)] = CLAY; wat[at(c, r)] = 0; } } }
    }
  }
  const riverName = q => ["a creek", "the stream", "the river"][q.kind - 10];
  function riversJS(qs) {
    const out = [];
    for (const q of qs) {
      const R = { kind: q.kind, x: q.x, w: q.w, natural: q.y, level: q.y, depth: q.h, bed: [], bank: 0, dam: null, name: ["a creek", "the stream", "the river"][q.kind - 10] };
      for (let c = q.x - 4; c < q.x + q.w + 4; c++) { if (c < 0 || c >= WW || (c >= q.x && c < q.x + q.w)) continue;
        const d = c < q.x ? q.x - c : c - (q.x + q.w - 1), t = q.y - 5 + Math.min(1, Math.floor((4 - d) / 2));
        for (let r = surf0[c]; r < t; r++) mat[at(c, r)] = AIR;
        if (surf0[c] < t) surf0[c] = t; }
      for (let c = q.x; c < q.x + q.w; c++) { const u = (c - q.x + 0.5) / q.w * 2 - 1, d = Math.max(1, Math.round(q.h * Math.sqrt(Math.max(0.05, 1 - u * u))));
        const bed = q.y + d; R.bed.push(bed);
        for (let r = 0; r < bed; r++) { const i = at(c, r); mat[i] = AIR; bg[i] = B_NONE; }
        for (let r = bed; r < bed + 2; r++) mat[at(c, r)] = SAND;
        surf0[c] = bed; }
      R.bank = Math.max(surf0[q.x - 1] ?? q.y - 4, surf0[q.x + q.w] ?? q.y - 4);
      slopeBanks(R);
      out.push(R);
    }
    return out;
  }
  function makeRivers(qs) {
    const rows = new Float32Array(qs.length * 4), beds = new Int32Array(qs.reduce((n, q) => n + q.w, 0)), banks = new Int32Array(qs.length);
    qs.forEach((q, k) => rows.set([q.x, q.y, q.w, q.h], k * 4));
    MKH.fn.rivers(WW, WH, qs.length, rows, mat, bg, gem, surf0, beds, banks);
    let off = 0; return qs.map((q, k) => { const bed = Array.from(beds.subarray(off, off + q.w)); off += q.w;
      return { kind: q.kind, x: q.x, w: q.w, natural: q.y, level: q.y, depth: q.h, bed, bank: banks[k], dam: null, name: riverName(q) }; });
  }
  const diggable = i => mat[i] >= SOIL && mat[i] <= SHALE;
  function gemsJS(qs) {
    for (const q of qs) for (let k = 0; k < q.v; k++) { const c = q.x + Math.floor(rand() * (q.w + 2)) - 1, r = q.y + Math.floor(rand() * (q.h + 2)) - 1;
      if (inside(c, r) && r > surf0[c] + 1 && diggable(at(c, r))) gem[at(c, r)] = 1 + Math.floor(rand() * 5); }
  }
  function makeGems(qs) {
    const R = new Float32Array(qs.length * 5); qs.forEach((q, k) => R.set([q.x, q.y, q.w, q.h, q.v], k * 5));
    seedRand = MKH.fn.gems(WW, WH, qs.length, R, seedRand, mat, gem, surf0);
  }
  function bouldersJS(qs) {
    const out = [];
    for (const q of qs) { const c = q.x, r = q.y, i = inside(c, r) ? at(c, r) : -1;
      if (i >= 0 && r > surf0[c] + 1 && diggable(i) && inside(c, r + 1) && diggable(at(c, r + 1))) { mat[i] = AIR; bg[i] = B_DUG; gem[i] = 0; out.push({ c, r, oy: 0, wob: -1, falling: false }); } }
    return out;
  }
  function makeBoulders(qs) {
    const R = new Float32Array(qs.length * 2), out = new Int32Array(qs.length + 1); qs.forEach((q, k) => R.set([q.x, q.y], k * 2));
    const n = MKH.fn.boulders(WW, WH, qs.length, R, mat, bg, gem, surf0, out);
    return Array.from(out.subarray(1, n + 1), j => ({ c: qs[j].x, r: qs[j].y, oy: 0, wob: -1, falling: false }));
  }
  // (the caverns: a column is busy by a village, a river or a great tree)
  const caveBusy = x => S.villages.some(v => x > v.x0 - 8 && x < v.x1 + 8) || S.rivers.some(R => x > R.x - 8 && x < R.x + R.w + 8) || S.greats.some(G => Math.abs(G.x - x) < 6);
  function cavernsJS() {
    const caves = [], cr = seededR(S.seed * 101 + 7); let j = 0; const q = () => cr(j++), busy = caveBusy;
    for (let tries = 0; caves.length < 16 && tries < 400; tries++) {
      const w = 10 + Math.floor(q() * 16), h = 5 + Math.floor(q() * 5), x = 8 + Math.floor(q() * (WW - 16 - w)), mid = x + (w >> 1);
      if (busy(x) || busy(x + w) || busy(mid)) continue;
      const top0 = surf0[mid] + 14, bot = WH - 10 - h; if (bot <= top0) continue;
      const y = top0 + Math.floor(q() * (bot - top0));
      if (caves.some(C => x < C.x + C.w + 10 && x + w + 10 > C.x && y < C.y + C.h + 6 && y + h + 6 > C.y)) continue;
      const C = { x, y, w, h, n: 0, pond: q() < 0.6, id: caves.length, cells: [] };   // (cells: its own tiles)
      const cut = (c, r) => { const i = at(c, r); if (mat[i] >= SOIL && mat[i] <= GRANITE && bg[i] === B_NONE) { mat[i] = AIR; bg[i] = B_CAVE; CAVE[i] = 1; C.n++; C.cells.push(i); } };
      blobJS(C, 0, cut);
      const sw = 5 + Math.floor(q() * 6), sh = 3 + Math.floor(q() * 3), side = q() < 0.5 ? -1 : 1;
      blobJS({ x: side < 0 ? x - sw + 3 : x + w - 3, y: y + h - sh - 1 + Math.floor(q() * 2), w: sw, h: sh }, 0, cut);
      if (C.n >= 24) caves.push(C); }
    return caves;
  }
  function makeCaverns() {
    const busy = new Uint8Array(WW + 1); for (let x = 0; x <= WW; x++) busy[x] = caveBusy(x) ? 1 : 0;
    const caves = new Int32Array(16 * 6), cells = new Int32Array(16 * 1200), st = new Int32Array(3);
    MKH.fn.caverns(WW, WH, S.seed * 101 + 7, busy, mat, bg, CAVE, surf0, caves, cells, st);
    let off = 0; return Array.from({ length: st[0] }, (_, k) => { const [x, y, w, h, n, pond] = caves.subarray(k * 6, k * 6 + 6), C = { x, y, w, h, n, pond: pond === 1, id: k, cells: Array.from(cells.subarray(off, off + n)) }; off += n; return C; });
  }
  // (0.0.127) the caverns' water: most a pond in their lowest row, the rest dry
  function pondsJS() {
    for (const C of S.caves) { let low = 0; for (const i of C.cells) low = Math.max(low, (i / WW) | 0);
      C.low = low; C.pondTop = C.pond ? low : low + 1;   // (a pond in its lowest row: its banks dry, for stalagmites and mushrooms)
      for (const i of C.cells) wat[i] = ((i / WW) | 0) >= C.pondTop ? 1 : 0; }
  }
  function makePonds() {
    const n = S.caves.length, caves = new Int32Array(n * 6), cells = new Int32Array(S.caves.reduce((k, C) => k + C.cells.length, 0)), out = new Int32Array(n * 2); let off = 0;
    S.caves.forEach((C, k) => { caves.set([C.x, C.y, C.w, C.h, C.cells.length, C.pond ? 1 : 0], k * 6); cells.set(C.cells, off); off += C.cells.length; });
    MKH.fn.ponds(WW, n, caves, cells, wat, out);
    S.caves.forEach((C, k) => { C.low = out[k * 2]; C.pondTop = out[k * 2 + 1]; });
  }
  // the scans at the end of build: the super digger's tile, the gem finder's, the dry tiles, the gems (as make/Finish.hz's)
  function superSpotJS() {
    let best = -1; for (let i = 0; i + WW < NN; i++) if (bg[i] === B_CAVE && mat[i] === AIR && mat[i + WW] !== AIR && !CAVE[i]) best = i;   // (0.0.127: the limestone's, not a cavern's)
    if (best < 0) { const c0 = Math.floor(WW * 0.62), r0 = WH - 11;
      for (let c = c0 - 4; c <= c0 + 4; c++) for (let r = r0 - 3; r <= r0 + 3; r++) { const i = at(c, r); mat[i] = GRANITE; bg[i] = B_NONE; wat[i] = 0; gem[i] = 0; stone[i] = 0; root[i] = 0; shape[i] = 0; }
      for (let c = c0 - 1; c <= c0 + 1; c++) for (let r = r0 - 1; r <= r0; r++) { const i = at(c, r); mat[i] = AIR; bg[i] = B_CAVE; }
      best = at(c0, r0); }
    return best;
  }
  function finderJS() {
    let best = null;
    for (let c = 16; c < Math.floor(WW / 4); c++) for (let r = surf0[c] + 4; r <= surf0[c] + 12; r++) { if (!inside(c, r)) continue; const i = at(c, r);
      if (gem[i] || !diggable(i)) continue;
      let n = 0; for (let dc = -3; dc <= 3; dc++) for (let dr = -3; dr <= 3; dr++) if (inside(c + dc, r + dr) && gem[at(c + dc, r + dr)]) n++;
      const score = n * 4 - (r - surf0[c]) - c / 30; if (n > 0 && (!best || score > best.score)) best = { c, r, score }; }   // (nearer home, the better: found early)
    return best;
  }
  function makeFinder() { const b = new Float32Array(3), st = new Int32Array(8); MKH.fn.finderSpot(WW, WH, mat, gem, surf0, b, st); return st[4] ? { c: b[0], r: b[1] } : null; }
  function dryJS() { const out = []; for (let i = 0; i < NN; i++) if (mat[i] === AIR && (bg[i] === B_PLASTER || bg[i] === B_WOOD || bg[i] === B_STAIR)) out.push(i); return out; }
  function makeDry() { const out = new Int32Array(NN + 1), n = MKH.fn.dryTiles(NN, mat, bg, out); return Array.from(out.subarray(0, n)); }
  function gemCountJS() { let n = 0; for (let i = 0; i < NN; i++) if (gem[i]) n++; return n; }
  function makeUnder(rows, hand) {
    const R = new Float32Array(rows.length * 6); rows.forEach((q, k) => R.set([q.kind, q.x, q.y, q.w, q.h, q.v], k * 6));
    seedRand = MKH.fn.under({ ww: WW, wh: WH, hand: !!hand, n: rows.length }, R, mat, bg, wat, surf0, seedRand);
  }
  // (the plan's rows handed to Hazel as Float32Arrays: whole numbers, so exactly; the layers' thicknesses one after another)
  function makeLand(p) {
    const L = p.layers, kinds = Int32Array.from(L, l => l.kind), lens = Int32Array.from(L, l => l.thick.length), offs = new Int32Array(L.length); let n = 0;
    L.forEach((l, k) => { offs[k] = n; n += l.thick.length; }); const thick = new Float32Array(n); L.forEach((l, k) => thick.set(l.thick, offs[k]));
    MKH.fn.land({ ww: WW, wh: WH, sl: p.surface.length, nl: L.length }, Float32Array.from(p.surface), kinds, offs, lens, thick, mat, surf0);
  }
  function makeWet(p, table) {
    const R = new Float32Array(S.rivers.length * 3); S.rivers.forEach((q, k) => R.set([q.x, q.w, q.level], k * 3));
    MKH.fn.wet({ ww: WW, wh: WH, tl: p.table.length, table, nr: S.rivers.length }, Float32Array.from(p.table), R, PORES, mat, wat, surf0);
  }
  const MKH = { mode: ["act", "js"].includes(Q.get("make")) ? Q.get("make") : kept("make", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null };
  async function makeBuild() {
    MKH.err = "";
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!MKH.src) { const [pre, mod, mod2, mod3, mod4, mod5] = await Promise.all([text("make/preamble.hz?v=" + Date.now()), text("make/Ground.hz?v=" + Date.now()), text("make/Caverns.hz?v=" + Date.now()), text("make/Village.hz?v=" + Date.now()), text("make/Finish.hz?v=" + Date.now()), text("make/Plants.hz?v=" + Date.now())]); MKH.src = { pre, mod, mod2, mod3, mod4, mod5 }; } }
    catch (e) { MKH.err = String(e && e.message || e); return { ok: false, err: MKH.err }; }
    const t0 = TNOW(); let J;
    // (two programs, each within the browser's stack)
    let J2, J3, J4, J5; try { J = jitPart({ preamble: MKH.src.pre, modules: [{ name: "Ground", text: MKH.src.mod }], tail: "(land = Ground.land, stones = Ground.stones, wet = Ground.wet, under = Ground.under, rivers = Ground.rivers)" });
      J2 = jitPart({ preamble: MKH.src.pre, modules: [{ name: "Caverns", text: MKH.src.mod2 }], tail: "(gems = Caverns.gems, boulders = Caverns.boulders, shapeSurface = Caverns.shapeSurface, caverns = Caverns.caverns, ponds = Caverns.ponds)" });
      J3 = jitPart({ preamble: MKH.src.pre, modules: [{ name: "Village", text: MKH.src.mod3 }], tail: "(village = Village.village, great = Village.great, hand = Village.hand)" });
      J4 = jitPart({ preamble: MKH.src.pre, modules: [{ name: "Finish", text: MKH.src.mod4 }], tail: "(superSpot = Finish.superSpot, finderSpot = Finish.finderSpot, dryTiles = Finish.dryTiles, gemCount = Finish.gemCount, rabbits = Finish.rabbits)" });
      J5 = jitPart({ preamble: MKH.src.pre, modules: [{ name: "Plants", text: MKH.src.mod5 }], tail: "(plants = Plants.plants, villagers = Plants.villagers)" }); }
    catch (e) { MKH.err = String(e && e.message || e); return { ok: false, err: MKH.err }; }
    const okJ = j => j && j.ok && j.compiled && j.value;
    MKH.ms = TNOW() - t0; MKH.fn = okJ(J) && okJ(J2) && okJ(J3) && typeof J3.value.village === "function" && typeof J3.value.great === "function" && typeof J3.value.hand === "function" && okJ(J4) && ["superSpot", "finderSpot", "dryTiles", "gemCount", "rabbits"].every(k => typeof J4.value[k] === "function") && okJ(J5) && typeof J5.value.plants === "function" && typeof J5.value.villagers === "function" && ["land", "stones", "wet", "under", "rivers"].every(k => typeof J.value[k] === "function") && ["gems", "boulders", "shapeSurface", "caverns", "ponds"].every(k => typeof J2.value[k] === "function") ? { ...J.value, ...J2.value, ...J3.value, ...J4.value, ...J5.value } : null;
    if (!MKH.fn) MKH.err = [...((J && J.errors) || []), ...((J2 && J2.errors) || []), ...((J3 && J3.errors) || []), ...((J4 && J4.errors) || []), ...((J5 && J5.errors) || [])].map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || (J2 && J2.reason) || "not built";
    return { ok: !!MKH.fn, compiled: !!(J && J.compiled && J2 && J2.compiled && J3 && J3.compiled && J4 && J4.compiled && J5 && J5.compiled), ms: Math.round(MKH.ms), err: MKH.err };
  }
  const makeHz = () => MKH.mode !== "js" && !!MKH.fn;
  // ---- drift (2026-12-01; Matthew: "let's go onto the 'world update' category") The world's drift each step in Hazel (step/Drift.hz):
  // trees growing, beavers' drawn places easing, smoke rising and drifting, sparks flying, written in place (node/drift-check.mjs)
  const DFH = { mode: ["act", "js"].includes(Q.get("drift")) ? Q.get("drift") : kept("drift", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null };
  async function driftBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!DFH.src) { const [pre, mod] = await Promise.all([text("step/preamble.hz?v=" + Date.now()), text("step/Drift.hz?v=" + Date.now())]); DFH.src = { pre, mod }; } }
    catch (e) { DFH.err = String(e && e.message || e); return { ok: false, err: DFH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: DFH.src.pre, modules: [{ name: "Drift", text: DFH.src.mod }], tail: "(early = Drift.early, late = Drift.late, cam = Drift.cam, blow = Drift.blow)" }); }
    catch (e) { DFH.err = String(e && e.message || e); return { ok: false, err: DFH.err }; }
    DFH.ms = TNOW() - t0; DFH.fn = J && J.ok && J.compiled && J.value && typeof J.value.early === "function" && typeof J.value.late === "function" && typeof J.value.cam === "function" && typeof J.value.blow === "function" ? J.value : null;
    if (!DFH.fn) DFH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!DFH.fn, compiled: !!(J && J.compiled), ms: Math.round(DFH.ms), err: DFH.err };
  }
  const driftHz = () => DFH.mode !== "js" && !!DFH.fn;
  // ---- takes (2026-12-01) The coins and rainbow clouds a step takes, in Hazel (step/Takes.hz): coins taken, rainbows gone and back,
  // written in place; the page then counts them and makes their sounds, sparks and bursts (node/takes-check.mjs)
  const TKH = { mode: ["act", "js"].includes(Q.get("takes")) ? Q.get("takes") : kept("takes", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null };
  async function takesBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!TKH.src) { const [pre, mod] = await Promise.all([text("step/preamble.hz?v=" + Date.now()), text("step/Takes.hz?v=" + Date.now())]); TKH.src = { pre, mod }; } }
    catch (e) { TKH.err = String(e && e.message || e); return { ok: false, err: TKH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: TKH.src.pre, modules: [{ name: "Takes", text: TKH.src.mod }], tail: "(coins = Takes.coins, rainbows = Takes.rainbows, vortex = Takes.vortex, hearts = Takes.hearts)" }); }
    catch (e) { TKH.err = String(e && e.message || e); return { ok: false, err: TKH.err }; }
    TKH.ms = TNOW() - t0; TKH.fn = J && J.ok && J.compiled && J.value && typeof J.value.coins === "function" && typeof J.value.rainbows === "function" && typeof J.value.vortex === "function" && typeof J.value.hearts === "function" ? J.value : null;
    if (!TKH.fn) TKH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!TKH.fn, compiled: !!(J && J.compiled), ms: Math.round(TKH.ms), err: TKH.err };
  }
  const takesHz = () => TKH.mode !== "js" && !!TKH.fn;
  const PBH = { mode: ["act", "js"].includes(Q.get("pebbles")) ? Q.get("pebbles") : kept("pebbles", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", calls: 0, building: false };
  async function pebblesBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    let pre, mod; try { [pre, mod] = await Promise.all([text("step/preamble.hz?v=" + Date.now()), text("step/Pebbles.hz?v=" + Date.now())]); } catch (e) { PBH.err = String(e && e.message || e); return { ok: false, err: PBH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: pre, modules: [{ name: "Pebbles", text: mod }], tail: "Pebbles.step" }); } catch (e) { PBH.err = String(e && e.message || e); return { ok: false, err: PBH.err }; }
    PBH.ms = TNOW() - t0; PBH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!PBH.fn) PBH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!PBH.fn, compiled: !!(J && J.compiled), ms: Math.round(PBH.ms), err: PBH.err };
  }
  function pebblesStep(mode = PBH.mode) {
    if (!S.pebbles || !S.pebbles.length) return;
    if (mode === "act" && PBH.fn) { PBH.fn({ ww: WW, wh: WH, frame: S.frame, k: 43758.5453 }, mat, fix, wat, S.boulders, S.pebbles); PBH.calls++; return; }
    pebblesStepJS();
  }
  function pebblesStepJS() {
    if (!S.pebbles || !S.pebbles.length) return;
    for (const p of S.pebbles) { const c = Math.floor(p.x);
      // (Matthew: "fallen rock keeps oscillating after reaching bottom surface": one lying on the others checked the open tile it lay in,
      // and fell, and landed, over and over) lying still until the floor it lies over is dug away
      if (p.rest) { if (S.frame % 8 === 0 && !floorAt(c, p.floor >= 0 ? p.floor : Math.floor(p.y + 0.02))) p.rest = false; else continue; }
      const wet = inside(c, Math.floor(p.y)) && wat[at(c, Math.floor(p.y))] >= 0.5;
      p.vy = Math.min(wet ? 0.04 : 0.45, p.vy + (wet ? 0.004 : 0.012)); p.y += p.vy; p.x = Math.max(c + p.rad, Math.min(c + 1 - p.rad, p.x + p.vx));
      // (landing: on the stones already lying there, as it reaches the top of the heap, rolling a little off to one side; else on
      // the floor. It had been put back on top of the heap only once it reached the floor, half a tile on, and fell again, and
      // bounced, for ever: Matthew, "same bug")
      const fr = Math.floor(p.y); let land = null, under = null;
      for (const o of S.pebbles) if (o !== p && o.rest && Math.floor(o.x) === c && Math.abs(o.x - p.x) < (o.rad + p.rad) * 0.9) { const s2 = o.y - o.rad * 1.1;
        if (p.y >= s2 && p.y - p.vy <= s2 + 0.002 && (land === null || s2 < land)) { land = s2; under = o; } }
      if (land === null && floorAt(c, fr)) land = fr;
      if (land === null) continue;
      if (under) p.x = Math.max(c + p.rad, Math.min(c + 1 - p.rad, p.x + (p.x < under.x ? -1 : 1) * p.rad * 0.4 * (seededR(p.v)(3) + 0.3)));
      p.y = land; if (p.vy > 0.12) { p.vy = -p.vy * 0.25; p.y -= 0.01; } else { p.vy = 0; p.rest = true; p.vx = 0; p.floor = under ? (under.floor >= 0 ? under.floor : fr) : fr; } }
  }
  // (2026-12-01: drawn by Hazel when the bits are, Bits.hz's pebbles, into a buffer of their own)
  function drawPebbles(front, c0, c1, r0, r1) {
    if (!S.pebbles) return;
    if (!LINE && BTH.mode !== "js" && BTH.fn && typeof BTH.fn.pebbles === "function") { const P = BTH.pic || (BTH.pic = { buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0 });
      const ps = S.pebbles.map(p => ({ x: p.x, y: p.y, rad: p.rad, v: p.v, front: !!p.front })); hzPaint(ctx, P, () => BTH.fn.pebbles(T, !!front, c0, c1, r0, r1, Math.PI, ps, P.buf, P.at)); return; }
    drawPebblesJS(front, c0, c1, r0, r1);
  }
  function drawPebblesJS(front, c0, c1, r0, r1) {
    if (!S.pebbles) return; const s = T;
    for (const p of S.pebbles) { if (p.front !== front || p.x < c0 - 1 || p.x > c1 + 1 || p.y < r0 - 1 || p.y > r1 + 2) continue;
      const k = front ? 1 : 0.82; drawStone(ctx, p.x * s, (p.y - p.rad * 0.55 * k) * s, p.rad * k * s, p.v, false, !front); }
  }
  // (Matthew: "I should be able to build a bridge out of any pit") 🪵, B: standing at the edge of a pit or of the water, a plank
  // laid ahead at the gnome's own level, a bridge across, a plank a press; else, in a pit (or in its water), a ladder up the
  // gnome's own column, two rungs a press, to climb out by
  function buildHere() {
    const g = S.g; if (!g || S.faintAt) return;
    const c = Math.floor(g.x / 1000), stand = Math.floor(g.y / 1000), feet = Math.floor((g.y - 1) / 1000), ahead = c + g.face;
    const open = (cc, rr) => inside(cc, rr) && mat[at(cc, rr)] === AIR && !fix[at(cc, rr)] && !boulderAt(cc, rr);
    if (g.ground && open(ahead, stand)) { fix[at(ahead, stand)] = F_PLAT; S.works.set(at(ahead, stand), "plank"); popWord("🪵", ahead + 0.5, stand - 0.4); if (SND) SND.land(); return; }
    let n = 0;
    for (let r = feet; r > feet - 6 && n < 2; r--) { if (!inside(c, r) || mat[at(c, r)] !== AIR) break; if (!fix[at(c, r)]) { fix[at(c, r)] = F_LADDER; n++; } }
    if (n) { popWord("🪜", c + 0.5, feet - 1); if (SND) SND.land(); }
  }
  const words = [];
  const popWord = (t, x, y) => words.push({ t, x, y, at: performance.now() });
  function hurt(why) {
    if (performance.now() - S.hurtAt < 1500) return;
    S.hurtAt = performance.now(); S.hearts--; if (SND) SND.caught();
    popWord(why, S.g.x / 1000, S.g.y / 1000 - 1.6);
    if (S.hearts <= 0) { S.faintAt = performance.now(); S.banner = { text: "💫 The gnome fainted, and wakes up back home", t: performance.now() }; }
  }
  // ---- (Matthew: "let's do a speed run where we acquire each item and them run over each tree, and tunnel around in the
  // water to get every gem"; "every part of the foreground trees, like a DFS search would do") 🏃 The speed run: the gnome
  // plays the world by itself, as fast as the page can step it, only through the keys, each step Hazel's (World.step): first
  // each thing to be found, the nearest first; then every big tree, depth first: up its trunk, out along each limb to its
  // end and into its house, across each rope bridge to the tall tree and its platform, back, on up, into the crown; then every
  // gem, the nearest first, digging to it, swimming (with the gear) where the water is. Its way to each is found here, over the
  // tiles (a cheapest-path search, each move's cost the steps it takes); a target it cannot get to, after four tries, is left
  // and reported. (The search wants Hazel too: over the world's 57,344 tiles it waits on arrays, ticket 846)
  // (0.0.95) the things to find: each one's sign, its label over it, its name in the speed run, its banner when found
  // (0.0.114) the things that work by themselves, as the rules hold them: the gnome's kit, a bit for each
  const KIT = { shoes: 1, flippers: 2, climber: 4 }, kitHas = (g, k) => !!g && (((g.kit | 0) & KIT[k]) !== 0);
  const ITEM = {
    climb: { icon: "🧗", label: "🧗 tree-climbing pack", what: "🧗 the climbing pack", banner: "🧗 The tree-climbing pack: climb any tree, like a squirrel (↑)" },
    gear: { icon: "🤿", label: "🤿 diving gear", what: "🤿 the diving gear", banner: "🤿 The diving gear: breathe under the water as long as you like" },
    good: { icon: "⛏️", label: "⛏️ good digger", what: "⛏️ the good digger", banner: "⛏️ The good digger: tough ground goes faster, and limestone and granite give way" },
    super: { icon: "⚒️", label: "⚒️ super digger", what: "⚒️ the super digger", banner: "⚒️ The super digger: three times as fast, through anything, even the bedrock" },
    carrot: { icon: "🥕", label: "🥕 carrot", what: "🥕 a carrot", banner: "🥕 A carrot! Clover the rabbit 🐇 would love it: go and see her, and press R" },
    carpet: { icon: "🧞", label: "🧞 magic carpet", what: "🧞 the magic carpet", banner: "🧞 The magic carpet! Hold → and press R to fly it: the arrows steer, and let go, it floats" },
    // (0.0.114; Matthew: "more power up items, which are used by default (no need to turn them 'off')")
    flippers: { icon: "🏊", label: "🏊 swim flippers", what: "🏊 the swim flippers", banner: "🏊 The swim flippers: swim three times as fast, across, up and down (on by themselves in the water)" },
    tail: { icon: "🐈", label: "🐈 cat tail", what: "🐈 the cat tail", banner: "🐈 The cat tail! Hold ↑ and press R to put it on: jump, and keep pressing jump in the air, or hold it, to fly up (faster with the running shoes)" },
    climber: { icon: "🪝", label: "🪝 super climbing gear", what: "🪝 the super climbing gear", banner: "🪝 The super climbing gear: climb three times as fast, trees, ladders, stairs and tunnels" },
    // (0.0.126; Matthew: "a new item, gem finder -- it looks like a compass, but it's a bit magical too")
    finder: { icon: "🧭", label: "🧭 gem finder", what: "🧭 the gem finder", banner: "🧭 The gem finder! A magic compass: over your head, its needle points to the nearest gem still in the ground, and the map shows that gem big. Dig it out, and it points to the next" },
    // (0.0.140; N's level: "to earn the cat tail, instead of getting it in one go, we collect 10 cat head powerup gems")
    cathead: { icon: "🐱", label: "🐱 cat head gem", what: "🐱 a cat head gem", banner: "🐱 A cat head gem! Find all ten, and the cat tail is yours" },
    shoes: { icon: "👟", label: "👟 running shoes", what: "👟 the running shoes", banner: "👟 The running shoes: hold 💨 (or Shift) to dash, up to full speed in a flash" },
    // (0.0.152; N and Matthew: "let's drop the letter J and make the jelly fish a power up to get, like the carpet; it's in a gnome
    // house in the second level")
    jelly: { icon: "🪼", label: "🪼 flying jellyfish", what: "🪼 the flying jellyfish", banner: "🪼 The flying jellyfish! Hold ↓ and press R to turn into it: ↑ pulses you up like a rocket (hold it to keep pulsing), ← → lean and drift, ↓ sinks, let go and you hover. R again to change back" },
  };
  // (^ticket(907)) the speed run's planning in Hazel (rules/Plan.hz): off by default (⚙️ Advanced, or ?plan=hazel); the page's own,
  // below, is the twin, and the same answers (WorldTest.planSame)
  const PLAN = { hazel: Q.get("plan") === "hazel" || (Q.get("plan") !== "js" && kept("plan", "js") === "hazel"), calls: 0, ms: 0 };
  const planH = () => { const h = H(); return PLAN.hazel && h && h.plan_order ? h : null; };
  const planOrder = (left, gc, gr) => { const h = planH(); if (!h) return botItemOrder(left, gc, gr);
    const t0 = performance.now(), ix = h.plan_order(left.map(it => ({ x: it.x, y: it.y, kind: it.kind })), gc, gr); PLAN.calls++; PLAN.ms += performance.now() - t0; return ix.map(i => left[i]); };
  const planTreesOf = gc => { const h = planH(); if (!h) return null;
    const t0 = performance.now(), out = h.plan_trees(S.greats.map(G => ({ x: G.x, foot: G.foot, h: G.h, kind: G.kind, half: G.half, limbs: G.limbs.map(L => ({ y: L.y, side: L.side, len: L.len, house: L.house })) })), S.bridges.map(b => ({ row: b.row, x0: b.x0, x1: b.x1 })), gc);
    PLAN.calls++; PLAN.ms += performance.now() - t0; return out.map(t => ({ c: t.c, r: t.r, what: t.what, part: true })); };
  const BOT = { on: false, phase: "", queue: [], cur: null, path: [], k: 0, lastCell: -1, still: 0, tries: 0, skipped: [], frames: 0, t0: 0, items: 0, parts: 0, partsAll: 0, gems: 0, gemsAll: 0, report: null,
    digAll: 0, digLeft: 0, digSkip: new Set(), digPass: 1, digT0: 0, chunks: 0, rng: 1, sayAt: 0 };
  const dist = new Float64Array(NN), prev = new Int32Array(NN), heapI = new Int32Array(NN * 8), heapD = new Float64Array(NN * 8);   // (64-bit: in 32, a cost a hair lower rounded back to the same, and two tiles went on "improving" each other until the search's limit)
  function botClimb(c, r) { const i = at(c, r); return fix[i] === F_LADDER || fix[i] === F_STAIR || fix[i] === F_HATCH || bg[i] === B_DUG || wat[i] >= 0.5 || ((!!S.g.climbPack || kitHas(S.g, "climber")) && treeAt(c, r)); }
  function botStand(c, r) { if (r + 1 >= WH) return true; const b = at(c, r + 1); return mat[b] !== AIR || fix[b] === F_PLAT || fix[b] === F_BRIDGE || fix[b] === F_HATCH || boulderAt(c, r + 1); }
  // (a tile's cost to go into: open, a step; ground that can be dug, its digging too; rock that cannot, a boulder: no way)
  function botEnter(c, r) { if (!inside(c, r)) return Infinity; const i = at(c, r), m = mat[i];
    if (m !== AIR) { const d = digSteps(m, r, S.g.tool); return d > 0 ? 1 + d / 11 : Infinity; }
    if (boulderAt(c, r)) return Infinity;
    if (wat[i] >= 0.5 && !S.g.gear) { const deep = r > 0 && wat[at(c, r - 1)] >= 0.5 && r > 1 && wat[at(c, r - 2)] >= 0.5; return deep ? 40 : 1.6; }
    return 1; }
  // (^ticket(905); ^report(68), What next, step 5: "Find the run's way by A* rather than by searching the whole world from the
  // gnome outward, so a long search does not make a long step"; Matthew: "in Hazel") The run's way, by A*, in Hazel (rules/Path.hz,
  // Path.way), over a window of the world round the gnome and its target: 32 tiles more each way, then 128 (a way underground
  // goes round by the tunnels: within 16 tiles, 4 of 30 nearby gems were reached; within 32, all), then the whole world by the
  // search of 0.0.149 (botPlanOld: the whole world's tiles as a tree are no use to build for one search). Each tile one
  // number: the cost of going into it, in thousandths of a step (0 no way in), and whether it is ground, the gnome can climb in it,
  // or stand on what is under it. The costs are the search's of 0.0.149 to the thousandth; A* takes the least estimate, then the
  // least place, so Hazel's way and wayJS's are the very same (WorldTest.waySame). wayJS finds it unless Hazel's is chosen (WAY):
  // Hazel's search is about 25 times as long (no arrays in Hazel: its best costs a balanced tree, its frontier a heap of nodes)
  function wayCode(c, r, rocks) {
    if (!inside(c, r)) return 0;
    const i = at(c, r), m = mat[i], g = S.g;
    let cost;
    if (m !== AIR) { const d = digSteps(m, r, g.tool); cost = d > 0 ? 1000 + Math.round(d * 1000 / 11) : 0; }
    else if (rocks.has(i)) cost = 0;
    else if (wat[i] >= 0.5 && !g.gear) cost = (r > 0 && wat[at(c, r - 1)] >= 0.5 && r > 1 && wat[at(c, r - 2)] >= 0.5) ? 40000 : 1600;
    else cost = 1000;
    const climb = m === AIR && (fix[i] === F_LADDER || fix[i] === F_STAIR || fix[i] === F_HATCH || bg[i] === B_DUG || wat[i] >= 0.5 || ((!!g.climbPack || kitHas(g, "climber")) && treeAt(c, r)));
    let stand = true; if (r + 1 < WH) { const b = at(c, r + 1); stand = mat[b] !== AIR || fix[b] === F_PLAT || fix[b] === F_BRIDGE || fix[b] === F_HATCH || rocks.has(b); }
    return cost * 8 + (m !== AIR ? 4 : 0) + (climb ? 2 : 0) + (stand ? 1 : 0);
  }
  // (the boulders' tiles, as boulderAt finds them, once for a search)
  function rockSet() { const R = new Set(); for (const b of S.boulders) { if (inside(b.c, b.r)) R.add(at(b.c, b.r)); if (b.falling && b.oy > 0 && inside(b.c, b.r + 1)) R.add(at(b.c, b.r + 1)); } return R; }
  // the twin of Path.way, the same steps with arrays: a binary heap ordered by estimate, then place. codes: the window's numbers,
  // an array, or a function of (column, row) in the window that gives each as the search reaches it (the page's own search: a
  // way to the next tile looks at a few tiles, not the 4,225 of its window)
  function wayJS(codes, w, h, s, t, avoid, limit) {
    const at0 = typeof codes === "function" ? codes : (c, r) => codes[r * w + c];
    const n = w * h, best = new Float64Array(n).fill(-1), prev = new Int32Array(n).fill(-1), tc = t % w, tr = (t - tc) / w;
    const HF = [], HI = [], HG = []; let hn = 0;
    const less = (a, b) => HF[a] < HF[b] || (HF[a] === HF[b] && HI[a] < HI[b]);
    const swap = (a, b) => { let x = HF[a]; HF[a] = HF[b]; HF[b] = x; x = HI[a]; HI[a] = HI[b]; HI[b] = x; x = HG[a]; HG[a] = HG[b]; HG[b] = x; };
    const push = (f, i, g) => { HF[hn] = f; HI[hn] = i; HG[hn] = g; let j = hn++; while (j > 0) { const p = (j - 1) >> 1; if (!less(j, p)) break; swap(j, p); j = p; } };
    const pop = () => { hn--; swap(0, hn); let j = 0; for (;;) { const a = 2 * j + 1, b = a + 1; let m = j; if (a < hn && less(a, m)) m = a; if (b < hn && less(b, m)) m = b; if (m === j) break; swap(j, m); j = m; } return hn; };
    const guess = i => { const c = i % w; return 1000 * (Math.abs(c - tc) + Math.abs((i - c) / w - tr)); };
    const code = (c, r) => (c < 0 || c >= w || r < 0 || r >= h) ? 0 : at0(c, r);
    const go = (from, d, c2, r2, extra) => { const e = code(c2, r2) >> 3; if (e <= 0) return; const j = r2 * w + c2; if (avoid.has(j)) return;
      const nd = d + e + extra, old = best[j]; if (old >= 0 && nd >= old) return; best[j] = nd; prev[j] = from; push(nd + guess(j), j, nd); };
    best[s] = 0; push(guess(s), s, 0); let seen = 0;
    while (hn > 0) { if (seen >= limit) break; const k = pop(), i = HI[k], d = HG[k];
      if (d > best[i]) continue; if (i === t) break;
      const c = i % w, r = (i - c) / w, here = code(c, r), solid = (here >> 2) & 1, climb = (here >> 1) & 1, stand = here & 1, held = climb || stand || solid;
      if (held) { go(i, d, c - 1, r, 0); go(i, d, c + 1, r, 0); }
      go(i, d, c, r + 1, 0);
      const above = code(c, r - 1);
      if (climb || (((above >> 2) & 1) && held)) go(i, d, c, r - 1, 300);
      else if (stand) { go(i, d, c, r - 1, 1500); const up = r - 1 >= 0 && ((above >> 2) & 1) === 0;
        if (up && c - 1 >= 0 && (code(c - 1, r - 1) & 1)) go(i, d, c - 1, r - 1, 1800);
        if (up && c + 1 < w && (code(c + 1, r - 1) & 1)) go(i, d, c + 1, r - 1, 1800); }
      seen++; }
    if (best[t] < 0) return [];
    const path = []; for (let i = t; i !== s && i >= 0; i = prev[i]) path.push(i); return path.reverse();
  }
  // (a window round the gnome's tile and the target's, m tiles more each way; m Infinity, the whole world)
  function wayWindow(sc, sr, tc, tr, m) { const c0 = Math.max(0, Math.min(sc, tc) - m), c1 = Math.min(WW - 1, Math.max(sc, tc) + m), r0 = Math.max(0, Math.min(sr, tr) - m), r1 = Math.min(WH - 1, Math.max(sr, tr) + m);
    return { c0, r0, w: c1 - c0 + 1, h: r1 - r0 + 1 }; }
  // (hazelOn: Path.way, not wayJS, finds the run's way; off by default, ⚙️ Advanced or ?way=hazel: the same ways, about 25 times
  // the time (^report(69)), so a search through Hazel is itself a long step. The counts and times, for the reports)
  const WAY = { hazelOn: Q.get("way") === "hazel" || (Q.get("way") !== "js" && kept("way", "js") === "hazel"), hazel: 0, js: 0, ms: 0, hazelMs: 0, windows: [0, 0, 0] };
  // (tests: for targets (c, r), the way from where the gnome is by Hazel, by wayJS and by the search of 0.0.149: the same tiles, and
  // each one's time)
  function waySame(targets, m = 32) {
    const h = H(), g = S.g, sc = Math.floor(g.x / 1000), sr = Math.floor((g.y - 1) / 1000), rocks = rockSet(), out = { n: 0, same: 0, found: 0, firstDiff: null, hazelMs: 0, jsMs: 0, codesMs: 0, oldMs: 0, oldFound: 0, tiles: 0 };
    for (const [tc, tr] of targets) { if (sc === tc && sr === tr) continue;
      const Wn = wayWindow(sc, sr, tc, tr, m), n = Wn.w * Wn.h; let t0 = performance.now();
      const codes = new Int32Array(n); for (let r = 0; r < Wn.h; r++) for (let c = 0; c < Wn.w; c++) codes[r * Wn.w + c] = wayCode(Wn.c0 + c, Wn.r0 + r, rocks);
      out.codesMs += performance.now() - t0; out.tiles += n;
      const s = (sr - Wn.r0) * Wn.w + (sc - Wn.c0), t = (tr - Wn.r0) * Wn.w + (tc - Wn.c0);
      t0 = performance.now(); const pj = wayJS(codes, Wn.w, Wn.h, s, t, new Set(), n * 2); out.jsMs += performance.now() - t0;
      t0 = performance.now(); const ph = h && h.way ? h.way(Array.from(codes), Wn.w, Wn.h, s, t, [], n * 2) : null; out.hazelMs += performance.now() - t0;
      t0 = performance.now(); const po = botPlanOld(tc, tr, null); out.oldMs += performance.now() - t0; if (po) out.oldFound++;
      out.n++; if (pj.length) out.found++;
      if (ph && JSON.stringify(ph) === JSON.stringify(pj)) out.same++; else if (!out.firstDiff) out.firstDiff = { tc, tr, js: pj.slice(0, 8), hazel: ph && ph.slice(0, 8) }; }
    for (const k of ["hazelMs", "jsMs", "codesMs", "oldMs"]) out[k] = +out[k].toFixed(1);
    return out;
  }
  function botPlan(tc, tr, avoid) {
    const g = S.g, sc = Math.floor(g.x / 1000), sr = Math.floor((g.y - 1) / 1000);
    if (sc === tc && sr === tr) return [];
    const rocks = rockSet(), h = H(), byHazel = WAY.hazelOn && !!(h && h.way);
    for (let k = 0; k < 2; k++) { const m = [32, 128][k], Wn = wayWindow(sc, sr, tc, tr, m), n = Wn.w * Wn.h;
      // (for Hazel, every tile of the window, handed over as a list; for wayJS, each tile as the search reaches it, kept)
      const memo = new Int32Array(n).fill(-1), lazy = (c, r) => { const k = r * Wn.w + c; let v = memo[k]; if (v < 0) v = memo[k] = wayCode(Wn.c0 + c, Wn.r0 + r, rocks); return v; };
      let codes = null; if (byHazel) { codes = new Array(n); for (let r = 0; r < Wn.h; r++) for (let c = 0; c < Wn.w; c++) codes[r * Wn.w + c] = wayCode(Wn.c0 + c, Wn.r0 + r, rocks); }
      const s = (sr - Wn.r0) * Wn.w + (sc - Wn.c0), t = (tr - Wn.r0) * Wn.w + (tc - Wn.c0), av = [];
      if (avoid) for (const j of avoid) { const c = j % WW, r = (j - c) / WW; if (c >= Wn.c0 && c < Wn.c0 + Wn.w && r >= Wn.r0 && r < Wn.r0 + Wn.h) av.push((r - Wn.r0) * Wn.w + (c - Wn.c0)); }
      const t0 = performance.now(), hz = byHazel;
      const p = hz ? h.way(codes, Wn.w, Wn.h, s, t, av, n * 2) : wayJS(lazy, Wn.w, Wn.h, s, t, new Set(av), n * 2);
      const dt = performance.now() - t0; WAY.ms += dt; if (hz) { WAY.hazel++; WAY.hazelMs += dt; } else WAY.js++; WAY.windows[k]++;
      if (p.length) return p.map(i => at(Wn.c0 + i % Wn.w, Wn.r0 + ((i / Wn.w) | 0)));
    }
    // (no way within 128 tiles: the search of 0.0.149 over the whole world, which looks at a tile only as it reaches it)
    WAY.windows[2]++; const t0 = performance.now(), p = botPlanOld(tc, tr, avoid); WAY.ms += performance.now() - t0; WAY.js++; return p;
  }
  // (the way as it was found through 0.0.149: the cheapest way from the gnome outward over the whole world, for the tests and
  // ^report(69) alone)
  function botPlanOld(tc, tr, avoid) {
    const g = S.g, sc = Math.floor(g.x / 1000), sr = Math.floor((g.y - 1) / 1000), start = at(sc, sr), goal = at(tc, tr);
    dist.fill(Infinity); prev.fill(-1); dist[start] = 0; let n = 0;
    const push = (i, d) => { if (n >= heapI.length) return; let j = n++; while (j > 0) { const p = (j - 1) >> 1; if (heapD[p] <= d) break; heapI[j] = heapI[p]; heapD[j] = heapD[p]; j = p; } heapI[j] = i; heapD[j] = d; };
    const pop = () => { const top = heapI[0], last = heapI[--n], ld = heapD[n]; let j = 0; for (;;) { let k = 2 * j + 1; if (k >= n) break; if (k + 1 < n && heapD[k + 1] < heapD[k]) k++; if (heapD[k] >= ld) break; heapI[j] = heapI[k]; heapD[j] = heapD[k]; j = k; } heapI[j] = last; heapD[j] = ld; return top; };
    push(start, 0); let seen = 0;
    while (n > 0 && seen < NN * 2) { const di = heapD[0], i = pop(), c = i % WW, r = (i - c) / WW, d = dist[i];
      if (di > d) continue;   // (a stale entry: this tile was reached more cheaply since)
      seen++; if (i === goal) break;
      const climb = mat[i] === AIR && botClimb(c, r), stand = botStand(c, r), held = climb || stand || mat[i] !== AIR;
      const go = (c2, r2, extra) => { const e = botEnter(c2, r2); if (e === Infinity) return; const j = at(c2, r2); if (avoid && avoid.has(j)) return; const nd = d + e + extra; if (nd < dist[j]) { dist[j] = nd; prev[j] = i; push(j, nd); } };
      if (held) { go(c - 1, r, 0); go(c + 1, r, 0); }
      go(c, r + 1, 0);
      if (climb || (mat[at(c, r - 1)] !== AIR && held)) go(c, r - 1, 0.3);
      else if (stand) { go(c, r - 1, 1.5); for (const dx of [-1, 1]) if (inside(c + dx, r - 1) && mat[at(c, r - 1)] === AIR && botStand(c + dx, r - 1)) go(c + dx, r - 1, 1.8); } }
    if (!isFinite(dist[goal])) return null;
    const path = []; for (let i = goal; i !== start && i >= 0; i = prev[i]) path.push(i); path.reverse(); return path;
  }
  // (0.0.130; Matthew, watching the speed run with N: "I noticed that the order of getting items isn't very optimized") The order
  // of the things, planned as a whole: it was by how far each lay from where the run began, set once, so after each it set out
  // for the next nearest to home, often back across the world. Now the shortest round of them all from where the gnome is, every
  // order weighed (Held and Karp's way: for each set of things had and the last of them, the cheapest way there; a dozen things,
  // some four thousand sets): a step across a tile counted 1, up or down 1.6 (climbing and digging are slower); once the running
  // shoes are had, across 0.45 (the dash); the good digger before the super digger, which lies in rock only a digger digs
  function botItemOrder(left, gc, gr) {
    const n = left.length; if (n <= 1) return left;
    const P = [{ x: gc + 0.5, y: gr + 0.5 }, ...left], shoes = left.findIndex(it => it.kind === "shoes"), good = left.findIndex(it => it.kind === "good"), sup = left.findIndex(it => it.kind === "super");
    const cost = (a, b, fast) => Math.abs(P[a].x - P[b].x) * (fast ? 0.45 : 1) + Math.abs(P[a].y - P[b].y) * 1.6;
    const N = 1 << n, best = new Float64Array(N * n).fill(Infinity), from = new Int16Array(N * n).fill(-1);
    for (let j = 0; j < n; j++) if (j !== sup || good < 0) best[(1 << j) * n + j] = cost(0, j + 1, false);
    for (let m = 1; m < N; m++) for (let j = 0; j < n; j++) { const v = best[m * n + j]; if (!(m >> j & 1) || v === Infinity) continue;
      const fast = shoes >= 0 && (m >> shoes & 1);
      for (let k = 0; k < n; k++) { if (m >> k & 1) continue; if (k === sup && good >= 0 && !(m >> good & 1)) continue;
        const m2 = m | (1 << k), w = v + cost(j + 1, k + 1, fast); if (w < best[m2 * n + k]) { best[m2 * n + k] = w; from[m2 * n + k] = j; } } }
    let end = -1, bv = Infinity; for (let j = 0; j < n; j++) if (best[(N - 1) * n + j] < bv) { bv = best[(N - 1) * n + j]; end = j; }
    if (end < 0) return left;
    const order = []; for (let m = N - 1, j = end; j >= 0;) { order.push(left[j]); const pj = from[m * n + j]; m &= ~(1 << j); j = pj; }
    return order.reverse();
  }
  function botTargets(phase) {
    const g = S.g, gc = g.x / 1000, gr = g.y / 1000;
    if (phase === "items") return planOrder(S.items.filter(it => !it.taken), gc, gr).map(it => ({ c: Math.floor(it.x), r: Math.floor(it.y), what: ITEM[it.kind].what, item: it }));
    if (phase === "trees") { const hz = planTreesOf(gc); if (hz) return hz; const out = [];
      for (const G of [...S.greats].sort((a, b) => Math.abs(a.x - gc) - Math.abs(b.x - gc))) {
        const name = G.kind === 31 ? "the stair tree" : "a great tree";
        out.push({ c: G.x, r: G.foot - 1, what: `${name}: its foot`, part: true });
        for (const L of [...G.limbs].sort((a, b) => a.y - b.y)) { const row = G.foot - L.y - 1, end = G.x + L.side * (G.half + L.len - 1);
          out.push({ c: G.x + L.side * (G.half + 1), r: row, what: `${name}: limb ${L.y} m up`, part: true });
          out.push({ c: end, r: row, what: `${name}: the ${L.house >= 0 && L.house < 100 ? "house" : L.house >= 100 ? "bird house" : "end"} on limb ${L.y} m up`, part: true });
          const br = S.bridges.find(b => b.row === G.foot - L.y && (L.side > 0 ? b.x0 >= G.x : b.x1 <= G.x));
          if (br) { const far = L.side > 0 ? br.x1 + 2 : br.x0 - 3; out.push({ c: far, r: row, what: `${name}: across the rope bridge, the tall tree's house`, part: true }); out.push({ c: end, r: row, what: `${name}: back over the bridge`, part: true }); } }
        out.push({ c: G.x, r: G.foot - G.h + 2, what: `${name}: up into its crown`, part: true }); }
      return out; }
    if (phase === "gems") { const all = []; for (let i = 0; i < NN; i++) if (gem[i]) all.push(i); BOT.gemsAll = BOT.gemsAll || all.length;
      return all.map(i => ({ c: i % WW, r: Math.floor(i / WW), what: "💎 a gem", gemAt: i })); }
    if (phase === "dig") return digChunk();
    return [];
  }
  // (0.0.119; Matthew: "N and I just watched the full speed run. It was very satisfying. After it completes, during the
  // celebration, let's go into another phase --- dig up the entire world. randomly walk over the world, finding chunks of world
  // to dig, and dig them up. Keep going until every diggable tile is dug.") ⛏️ The dig, after the gems: the world in chunks of
  // 8 by 8 tiles; the gnome digs out every tile of the chunk it is in that its digger can dig, the nearest first, then walks on
  // at random to a chunk beside it (the eight round it) with some left to dig; none beside it has any, to one of the nearest
  // that has, at random among them. A tile it cannot get to, after four tries, waits for a second time round; the run ends when
  // none is left, or only tiles it could not get to twice. What no digger digs stays: the houses' masonry and timber, and the
  // bedrock's last row. The walk's chances are the world's own (from its seed): a world is dug the same way each time
  const DIG_CH = 8, DIG_CW = Math.ceil(WW / DIG_CH), DIG_CR = Math.ceil(WH / DIG_CH);
  const digCan = i => { const m = mat[i]; return m !== AIR && digSteps(m, (i / WW) | 0, S.g.tool) > 0; };
  const digRand = () => { BOT.rng = (BOT.rng * 1103515245 + 12345) & 0x7fffffff; return BOT.rng / 0x80000000; };
  // (every tile still to dig, by chunk; those waiting for the second time round not counted in the chunks)
  function digCount() { tmark("the speed run's way"); const left = new Int32Array(DIG_CW * DIG_CR); let all = 0, open = 0;
    for (let i = 0; i < NN; i++) if (digCan(i)) { all++; if (BOT.digSkip.has(i)) continue; const c = i % WW, r = (i - c) / WW; left[((r / DIG_CH) | 0) * DIG_CW + ((c / DIG_CH) | 0)]++; open++; }
    BOT.digLeft = all; if (!BOT.digAll) BOT.digAll = all; tmark("the dig's count"); return { left, open }; }
  function digChunk() {
    let { left, open } = digCount();
    if (!open && BOT.digSkip.size && BOT.digPass < 2) { BOT.digPass = 2; BOT.digSkip.clear(); ({ left, open } = digCount()); }
    if (!open) return [];
    const g = S.g, cc = Math.max(0, Math.min(DIG_CW - 1, Math.floor(g.x / 1000 / DIG_CH))), cr = Math.max(0, Math.min(DIG_CR - 1, Math.floor((g.y - 1) / 1000 / DIG_CH)));
    const hz = planH(); let k;
    if (hz) { const u = digRand(), t0 = performance.now(); k = hz.plan_chunk(Array.from(left), DIG_CW, cc, cr, u); PLAN.calls++; PLAN.ms += performance.now() - t0; }
    else { let pick = [];
    if (left[cr * DIG_CW + cc]) pick = [cr * DIG_CW + cc];
    else for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cc + dx, y = cr + dy;
      if ((dx || dy) && x >= 0 && x < DIG_CW && y >= 0 && y < DIG_CR && left[y * DIG_CW + x]) pick.push(y * DIG_CW + x); }
    if (!pick.length) { let best = Infinity;
      for (let k = 0; k < left.length; k++) if (left[k]) { const x = k % DIG_CW, y = (k - x) / DIG_CW, d = Math.abs(x - cc) + Math.abs(y - cr) * 1.5;
        if (d < best) { best = d; pick = [k]; } else if (d === best) pick.push(k); } }
    k = pick[Math.floor(digRand() * pick.length)]; }
    const x0 = (k % DIG_CW) * DIG_CH, y0 = Math.floor(k / DIG_CW) * DIG_CH, out = [];
    for (let r = y0; r < Math.min(WH, y0 + DIG_CH); r++) for (let c = x0; c < Math.min(WW, x0 + DIG_CH); c++) { const i = at(c, r); if (digCan(i) && !BOT.digSkip.has(i)) out.push({ c, r, what: "⛏️ a tile", digAt: i }); }
    BOT.chunks++; return out;
  }
  // (a target it cannot get to: a thing, a tree's part or a gem, reported; a tile to dig, kept for the second time round)
  function botSkip(t) { if (t.digAt != null) BOT.digSkip.add(t.digAt); else BOT.skipped.push(t.what + ` (${t.c}, ${t.r})`); }
  function botNext() {
    const g = S.g, gc = Math.floor(g.x / 1000), gr = Math.floor((g.y - 1) / 1000);
    for (;;) {
      if (!BOT.queue.length) {
        if (BOT.phase === "dig") { BOT.queue = digChunk(); if (BOT.queue.length) continue; botFinish(); return false; }
        const order = ["items", "trees", "gems", "dig"], i = order.indexOf(BOT.phase) + 1;
        if (i >= order.length) { botFinish(); return false; }
        if (order[i] === "dig") botRunDone();
        BOT.phase = order[i]; BOT.queue = botTargets(BOT.phase); if (BOT.phase === "trees") BOT.partsAll = BOT.queue.length; continue; }
      if (BOT.phase === "gems" || BOT.phase === "dig") { const h = planH();
        if (h) { const t0 = performance.now(), ix = h.plan_nearest(BOT.queue.map(t => ({ c: t.c, r: t.r })), gc, gr); PLAN.calls++; PLAN.ms += performance.now() - t0; const q = BOT.queue; BOT.queue = ix.map(i => q[i]); }
        else BOT.queue.sort((a, b) => Math.abs(a.c - gc) + Math.abs(a.r - gr) * 1.5 - Math.abs(b.c - gc) - Math.abs(b.r - gr) * 1.5); }
      const t = BOT.queue.shift(); if (t.gemAt != null && !gem[t.gemAt]) continue; if (t.item && t.item.taken) continue; if (t.digAt != null && !digCan(t.digAt)) continue;
      BOT.cur = t; BOT.tries = 0; BOT.avoid = new Set(); tmark("the speed run's way"); BOT.path = botPlan(t.c, t.r, null) || []; tmark("its path search"); BOT.k = 0; BOT.still = 0;
      if (!BOT.path.length && !(gc === t.c && gr === t.r)) { botSkip(t); continue; }
      return true; }
  }
  const runTime = frames => { const secs = frames / 60; return `${Math.floor(secs / 60)}:${String(Math.round(secs % 60) % 60).padStart(2, "0")}`; };
  function botReport() {
    return { time: runTime(BOT.frames), frames: BOT.frames, items: `${S.items.filter(i => i.taken).length}/${S.items.length}`, treeParts: `${BOT.parts}/${BOT.partsAll}`, gems: `${BOT.gems}/${BOT.gemsAll}`, skipped: [...BOT.skipped], realMs: Math.round(performance.now() - BOT.t0) };
  }
  // (the speed run done, as it always ended, its time and its banner; and on, during the celebration, to the dig)
  function botRunDone() {
    BOT.report = botReport(); console.log("speed run", BOT.report);
    S.banner = { text: `🏃 Speed run: ${BOT.report.time} · ${BOT.report.items} things · ${BOT.report.treeParts} tree parts · 💎 ${BOT.report.gems}`, t: performance.now() + 3000 };
    BOT.sayAt = performance.now() + 6500; BOT.digT0 = BOT.frames; BOT.digAll = 0; BOT.digLeft = 0; BOT.digSkip = new Set(); BOT.digPass = 1; BOT.chunks = 0;
    BOT.rng = ((S.seed | 0) * 7919 + 104729) & 0x7fffffff || 1;
  }
  // (tests, ^ticket(907): the planning both ways on this world: the order of all the things (from where the gnome is), the trees'
  // parts, the gems nearest first, and the dig's chunk from the gnome's chunk and from others, for several chances)
  function planSame() {
    const h = H(), out = { order: null, trees: null, nearest: null, chunks: 0, chunksSame: 0, ms: {} };
    if (!h || !h.plan_order) return { built: false };
    const g = S.g, gc = g.x / 1000, gr = g.y / 1000, J = x => JSON.stringify(x), time = (k, f) => { const t0 = performance.now(), v = f(); out.ms[k] = +((out.ms[k] || 0) + performance.now() - t0).toFixed(2); return v; };
    const things = S.items.slice(0, 13);
    const oj = time("orderJS", () => botItemOrder(things, gc, gr)).map(it => things.indexOf(it)), oh = time("orderHazel", () => h.plan_order(things.map(it => ({ x: it.x, y: it.y, kind: it.kind })), gc, gr));
    out.order = { n: things.length, same: J(oj) === J(oh), js: oj, hazel: oh };
    const wasOn = PLAN.hazel; PLAN.hazel = false; const tj = time("treesJS", () => botTargets("trees")); PLAN.hazel = true; const th = time("treesHazel", () => botTargets("trees")); PLAN.hazel = wasOn;
    out.trees = { n: tj.length, same: J(tj) === J(th) };
    const ic = Math.floor(gc), ir = Math.floor((g.y - 1) / 1000), gems = []; for (let i = 0; i < NN; i++) if (gem[i]) gems.push({ c: i % WW, r: Math.floor(i / WW) });
    const nj = time("nearestJS", () => gems.map((t, i) => ({ ...t, i })).sort((a, b) => Math.abs(a.c - ic) + Math.abs(a.r - ir) * 1.5 - Math.abs(b.c - ic) - Math.abs(b.r - ir) * 1.5).map(t => t.i));
    const nh = time("nearestHazel", () => h.plan_nearest(gems, ic, ir)); out.nearest = { n: gems.length, same: J(nj) === J(nh) };
    const { left } = digCount(), L = Array.from(left);
    for (const [cc, cr] of [[0, 0], [5, 3], [40, 20], [DIG_CW - 1, DIG_CR - 1], [Math.floor(gc / DIG_CH), Math.floor(ir / DIG_CH)]]) for (const u of [0, 0.37, 0.999]) {
      let pick = []; if (left[cr * DIG_CW + cc]) pick = [cr * DIG_CW + cc];
      else for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cc + dx, y = cr + dy; if ((dx || dy) && x >= 0 && x < DIG_CW && y >= 0 && y < DIG_CR && left[y * DIG_CW + x]) pick.push(y * DIG_CW + x); }
      if (!pick.length) { let best = Infinity; for (let k = 0; k < left.length; k++) if (left[k]) { const x = k % DIG_CW, y = (k - x) / DIG_CW, d = Math.abs(x - cc) + Math.abs(y - cr) * 1.5; if (d < best) { best = d; pick = [k]; } else if (d === best) pick.push(k); } }
      const kj = pick.length ? pick[Math.floor(u * pick.length)] : -1, kh = time("chunkHazel", () => h.plan_chunk(L, DIG_CW, cc, cr, u)); out.chunks++; if (kj === kh) out.chunksSame++; }
    return out;
  }
  function botFinish() {
    BOT.on = false; for (const k in S.keys) S.keys[k] = false;
    if (BOT.phase === "dig") { const R = BOT.report || botReport();
      R.dig = { time: runTime(BOT.frames - BOT.digT0), dug: BOT.digAll - BOT.digLeft, of: BOT.digAll, left: BOT.digLeft, chunks: BOT.chunks, all: runTime(BOT.frames), realMs: Math.round(performance.now() - BOT.t0) }; BOT.report = R;
      S.banner = { text: `⛏️ The whole world dug: ${NUMF.format(R.dig.dug)} tiles in ${R.dig.time}${R.dig.left ? ` (${R.dig.left} out of reach)` : ""} · 🏃 ${R.dig.all} in all`, t: performance.now() + 4000 };
      S.party = { t: performance.now(), burst: false }; if (SND) { SND.cleared(); if (SND.musicOn) SND.celebrate(); }
      console.log("speed run and dig", R); }
    else { BOT.report = botReport(); S.banner = { text: `🏃 Speed run: ${BOT.report.time} · ${BOT.report.items} things · ${BOT.report.treeParts} tree parts · 💎 ${BOT.report.gems}`, t: performance.now() }; console.log("speed run", BOT.report); }
    $("run").setAttribute("aria-pressed", "false"); const dg = $("digall"); if (dg) dg.setAttribute("aria-pressed", "false");
  }
  // (each step of the run: the keys toward the next tile on the way; arrived, the next target; no headway for four seconds,
  // the way again round where it stuck, four times, then on to the next)
  function botStep() {
    if (S.ride && S.ride.on) { const M = S.mount; S.ride.on = false; M.x = S.g.x; M.y = S.g.y; }   // (0.0.102: the speed run is on foot)
    if (S.tail && S.tail.on) Object.assign(S.tail, { on: false, meter: 0, fly: 0, lift: 0, flut: 0, rep: 0 });   // (0.0.116: and without the tail)
    if (S.carpet && S.carpet.on) S.carpet.on = false;
    if (S.jelly && S.jelly.on) S.jelly.on = false;
    const g = S.g, gc = Math.floor(g.x / 1000), gr0 = Math.floor((g.y - 1) / 1000), gr = inside(gc, gr0) && shape[at(gc, gr0)] ? gr0 - 1 : gr0, here = at(gc, gr);
    for (const k in S.keys) S.keys[k] = false;
    if (BOT.sayAt && performance.now() > BOT.sayAt) { BOT.sayAt = 0; S.banner = { text: "⛏️ And now: dig up the whole world, every tile a digger can dig", t: performance.now() + 1500 }; }
    // (the count for the run's line: once a second, ^ticket(902) of the real clock; once each 60 steps of the run was 24 times a
    // second in the speed run, every tile of the world each time)
    if (BOT.phase === "dig" && !(performance.now() - (BOT.countT || 0) < 1000)) { BOT.countT = performance.now(); digCount(); }
    if (!BOT.cur && !botNext()) return;
    const t = BOT.cur;
    const done = t.gemAt != null ? !gem[t.gemAt] : t.item ? t.item.taken : t.digAt != null ? !digCan(t.digAt) : Math.abs(gc - t.c) <= 0 && Math.abs(gr - t.r) <= 0;
    if (done) { if (t.gemAt != null) BOT.gems++; else if (t.item) BOT.items++; else if (t.digAt == null) BOT.parts++; BOT.cur = null; return; }
    // (0.0.102; Matthew: "I noticed when I turn on the speed run feature the gnome gets 'stuck' on slopes") No headway is measured
    // by how far the gnome has gone, not by the tile it is in: on a slope its feet go in and out of the sloped tile, the tile
    // changed every step or two, and the run, never seen as stuck, never looked for another way
    // Headway: a step further along the way, a tile dug, or a tile and a half gone (rocking to and fro over a tile is none)
    { const px = g.x / 1000, py = g.y / 1000; if (!BOT.anchor || BOT.k > BOT.anchor.k || Math.hypot(px - BOT.anchor.x, py - BOT.anchor.y) > 1.5 || g.dt > 0) { BOT.anchor = { x: px, y: py, k: BOT.k }; BOT.still = 0; } else BOT.still++; }
    if (BOT.still > 240) { BOT.still = 0; BOT.tries++; const wp = BOT.path[BOT.k]; if (wp != null) BOT.avoid.add(wp);
      if (BOT.tries > 4) { botSkip(t); BOT.cur = null; return; }
      tmark("the speed run's way"); BOT.path = botPlan(t.c, t.r, BOT.avoid) || []; tmark("its path search"); BOT.k = 0; if (!BOT.path.length) { botSkip(t); BOT.cur = null; return; } }
    for (let j = BOT.k; j < Math.min(BOT.path.length, BOT.k + 4); j++) if (BOT.path[j] === here) BOT.k = j + 1;
    if (BOT.anchor && BOT.k < BOT.anchor.k) BOT.anchor.k = BOT.k;   // (a new way: its steps counted from here)
    const wp = BOT.path[Math.min(BOT.k, BOT.path.length - 1)]; if (wp == null) { BOT.cur = null; return; }
    const wc = wp % WW, wr = (wp - wc) / WW;
    // (up: a jump from the ground, or out of the water from its surface, as a player would, onto a bank a tile higher; down on a
    // slope, the digger too: down alone slides down it)
    if (wr < gr) { S.keys.up = true; if (((g.ground && !botClimb(gc, gr)) || (g.swim && !g.under)) && mat[at(gc, gr - 1)] === AIR) S.jumpQueued = true; }
    else if (wr > gr && (wc === gc || !g.ground)) { if (!g.ground || Math.abs(g.vx) < 40) S.keys.down = true; if (g.ground && wc === gc && Math.abs(g.vx) < 40 && ((inside(gc, gr0) && shape[at(gc, gr0)]) || (inside(gc, gr0 + 1) && shape[at(gc, gr0 + 1)]))) S.keys.dig = true; }
    // (across: to a tile on the same row, run on; to stop over a tile to go down or up from, let go in time: let go, the gnome
    // slows by a quarter a step, so it goes on about three steps' worth of its speed, and it was running past the tile and back)
    const ex = wc + 0.5 - g.x / 1000, stopping = wr !== gr && g.ground && !g.climb && Math.abs(ex) < 2.5;
    if (!stopping) { if (wc > gc) S.keys.right = true; else if (wc < gc) S.keys.left = true; }
    // (0.0.130; Matthew: "while walking laterally, it doesn't seem like the gnome is dashing at all") It never did. Now, on the
    // ground, with four open tiles or more of its way ahead going the same way across (a step up or down a slope between them
    // allowed, not two), it holds the dash; fewer, it lets go, in time to slow for the turn
    if (!stopping && g.ground && !g.climb && !g.swim && !g.under && wc !== gc) { const dir = wc > gc ? 1 : -1; let run = 0, ups = 0, pc0 = gc;
      for (let j = BOT.k; j < Math.min(BOT.path.length, BOT.k + 14); j++) { const p = BOT.path[j], pc = p % WW, pr = (p - pc) / WW;
        if (mat[p] !== AIR) break;
        if (pc === pc0 + dir) { run++; ups = 0; pc0 = pc; } else if (pc === pc0 && Math.abs(pr - gr) <= 2 && ++ups <= 1) continue; else break; }
      if (run >= 4) S.keys.dash = true; }
    else if (Math.abs(ex) > Math.abs(g.vx) * 3 / 1000 + 0.12 && Math.sign(ex) !== -Math.sign(g.vx || ex)) { if (ex > 0) S.keys.right = true; else S.keys.left = true; }
    else if (wc !== gc && Math.abs(g.vx) < 15) { if (ex > 0) S.keys.right = true; else S.keys.left = true; }
  }
  function gnomeStep(h) {
    if (S.jelly && S.jelly.on) { jellyStep(h); return; }
    if (S.carpet && S.carpet.on) { carpetStep(h); return; }
    if (S.ride && S.ride.on) { rideStep(h); return; }
    const k = S.keys; let pad = { dx: (k.right ? 1 : 0) - (k.left ? 1 : 0), up: k.up, down: k.down, jump: S.jumpQueued, dig: !!k.dig && digOK(), dash: !!k.dash };
    S.jumpQueued = false;
    const t0 = performance.now();
    let g0 = S.g;
    if (S.tail && S.tail.on) {   // (0.0.116: the cat tail's flight, Hazel's Tail.step, before the gnome's own step; tailJS where the rules are not built)
      const T = S.tail, tt = { meter: T.meter | 0, fly: T.fly | 0, lift: T.lift | 0, flut: T.flut | 0, rep: T.rep | 0 }, byHazel = !!(h && h.tail) && !Q.has("jstail");
      const r = byHazel ? h.tail(S.g, pad, tt) : tailJS(S.g, pad, tt);
      g0 = { ...r.gnome }; if (S.g.climbPack) g0.climbPack = true; pad = { ...r.pad }; Object.assign(T, r.tail); S.tailBy = byHazel ? "Hazel" : "JS";
      if (r.tail.lift === 17) T.wagAt = performance.now(); }
    const g = h.step(g0, near(g0), pad); if (S.g.climbPack) g.climbPack = true;
    S.stepMs.push(performance.now() - t0); if (S.stepMs.length > 120) S.stepMs.shift();
    S.g = g;
    if (g.ev === 1 && g.dc >= 0) digOut(g.dc, g.dr);
    else if (g.ev === 3 && SND) SND.splash();
    else if (g.ev === 4) hurt("😵 out of breath");
    else if (g.ev === 5 && SND) SND.low();
    pickups();
  }
  // (0.0.121; Matthew: "lots of the power up text is too long -- need line wraps. and it goes by too fast -- let's have the game
  // pause while we read it, also please present a 'read aloud' button for it. unpause clears the text; or clicking on it.") A
  // thing found: the game paused, its words on the pause card, wrapped, with 🔊 Read aloud (L, or the controller's listen button,
  // reads them too); going on (the space bar, ▶️ Go on, a tap on the card, the controller's pause) clears them. The speed run
  // is not paused: its banner, as before
  // (0.0.138; N: "when we have both diggers, it's about 3x faster than the current max dig speed") the second digger found says so
  const BOTH_DIGGERS = { label: "⛏️⚒️ both diggers", banner: "⛏️⚒️ Both diggers! Digging is three times as fast as the super digger alone: granite in three steps, the bedrock in four." };
  function powerNote(kind, over = null) {
    const I = over || ITEM[kind], PZ = pauser();
    if (BOT.on || !PZ || !PZ.say) { S.banner = { text: I.banner, t: performance.now() }; return; }
    S.note = I.banner; S.banner = null; for (const k in S.keys) S.keys[k] = false;
    PZ.say({ title: I.label, text: I.banner, read: readNote, close: () => { S.note = null; hushTalk(); } });
  }
  function readNote() {
    if (!SPEECH || !S.note) return;
    // (the arrows as words, and the dash button's 💨 too; the other emoji not read out, nor the brackets they leave empty)
    const text = spoken(S.note.replace(/[↑▲]/g, " up ").replace(/[↓▼]/g, " down ").replace(/[←◀]/g, " left ").replace(/[→▶]/g, " right ").replace(/💨/g, "the dash button")).replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\((or)?\)/g, "").replace(/\s+([,.:;!?])/g, "$1").replace(/\s+/g, " ").trim(); if (!text) return;
    SPEECH.cancel(); const u = new SpeechSynthesisUtterance(text), all = SPEECH.getVoices(), v = all.find(x => /^en/i.test(x.lang) && x.default) || all.find(x => /^en/i.test(x.lang));
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
    u.rate = 0.86; u.pitch = 1; saying++; SPEECH.speak(u);   // (slow, for a child learning to read, as the villagers speak)
  }
  // ---- (0.0.126; Matthew: "Once we have this item, the gnome has an on-screen indicator pointing towards the nearest unfound
  // gem. Also, that same gem shows up as a large gem icon on the overview map. When we get that gem, the gem finder indicators
  // update to the next nearest gem.") The gem finder's aim: the gem still in the ground nearest the gnome, looked for again twice
  // a second as it moves, and at once when the one it points to is dug out
  const GEMAIM = { i: -1, at: -1e9 }, HEADTOP = { x: 0, y: 0 };   // (HEADTOP: the top of the gnome as last drawn, in tiles; 0.0.138)
  const hasFinder = () => S.items.some(it => it.kind === "finder" && it.taken);
  function gemAim() {
    if (!S.g || !hasFinder()) return (GEMAIM.i = -1);
    if (GEMAIM.i >= 0 && gem[GEMAIM.i] && S.frame - GEMAIM.at < 30 && S.frame >= GEMAIM.at) return GEMAIM.i;
    const gx = S.g.x / 1000, gy = S.g.y / 1000 - 0.5; let best = -1, bd = Infinity;
    for (let i = 0; i < NN; i++) if (gem[i]) { const c = i % WW, r = (i - c) / WW, d = (c + 0.5 - gx) * (c + 0.5 - gx) + (r + 0.5 - gy) * (r + 0.5 - gy); if (d < bd) { bd = d; best = i; } }
    GEMAIM.i = best; GEMAIM.at = S.frame; return best;
  }
  // (the gem finder drawn, u a tile: a brass compass, its face deep blue with stars twinkling in it, a soft violet glow round it,
  // and a needle red at its tip, a spark on it; ang, where the tip points)
  // (2026-12-01: drawn by Hazel when the magic is, Magic.hz's compass and cathead, each into a buffer of its own)
  const magicPic = () => MGH.pic || (MGH.pic = { buf: new Float32Array(1 << 11), at: new Int32Array(1), calls: 0 });
  function gemCompass(c, u, ang, now) {
    if (c === ctx && !LINE && MGH.mode !== "js" && MGH.fn && typeof MGH.fn.compass === "function") { const P = magicPic(); hzPaint(c, P, () => MGH.fn.compass(u, ang, now, Math.PI, P.buf, P.at)); return; }
    gemCompassJS(c, u, ang, now);
  }
  function catHeadGem(c, s, now) {
    if (c === ctx && !LINE && MGH.mode !== "js" && MGH.fn && typeof MGH.fn.cathead === "function") { const P = magicPic(); hzPaint(c, P, () => MGH.fn.cathead(s, now, P.buf, P.at)); return; }
    catHeadGemJS(c, s, now);
  }
  function gemCompassJS(c, u, ang, now) {
    const glow = c.createRadialGradient(0, 0, u * 0.2, 0, 0, u * 0.75); glow.addColorStop(0, "rgba(167,139,250,0.55)"); glow.addColorStop(1, "rgba(167,139,250,0)");
    c.fillStyle = glow; c.beginPath(); c.arc(0, 0, u * 0.75, 0, 7); c.fill();
    c.fillStyle = "#b7791f"; c.beginPath(); c.arc(0, 0, u * 0.42, 0, 7); c.fill(); c.fillStyle = "#f6d365"; c.beginPath(); c.arc(0, 0, u * 0.37, 0, 7); c.fill();
    const face = c.createRadialGradient(-u * 0.08, -u * 0.08, u * 0.02, 0, 0, u * 0.32); face.addColorStop(0, "#3b4cca"); face.addColorStop(1, "#1e1b4b");
    c.fillStyle = face; c.beginPath(); c.arc(0, 0, u * 0.31, 0, 7); c.fill();
    for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.4, rr = u * (0.12 + 0.05 * (k % 3)), tw = 0.5 + 0.5 * Math.sin(now / 240 + k * 1.7);
      c.fillStyle = `rgba(255,255,255,${(0.35 + 0.55 * tw).toFixed(2)})`; c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr, u * 0.018 * (1 + tw), 0, 7); c.fill(); }
    c.strokeStyle = "#f6d365"; c.lineWidth = Math.max(1, u * 0.025); c.beginPath();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.moveTo(Math.cos(a) * u * 0.25, Math.sin(a) * u * 0.25); c.lineTo(Math.cos(a) * u * 0.31, Math.sin(a) * u * 0.31); } c.stroke();
    c.save(); c.rotate(ang);
    c.fillStyle = "#ef4444"; c.beginPath(); c.moveTo(u * 0.3, 0); c.lineTo(0, -u * 0.06); c.lineTo(0, u * 0.06); c.closePath(); c.fill();
    c.fillStyle = "#f1f5f9"; c.beginPath(); c.moveTo(-u * 0.24, 0); c.lineTo(0, -u * 0.06); c.lineTo(0, u * 0.06); c.closePath(); c.fill();
    c.fillStyle = "#fde68a"; c.beginPath(); c.arc(u * 0.3, 0, u * 0.03 * (1.2 + Math.sin(now / 120)), 0, 7); c.fill();
    c.restore(); c.fillStyle = "#f6d365"; c.beginPath(); c.arc(0, 0, u * 0.045, 0, 7); c.fill();
  }
  // ---- picking things up (0.0.136; piece 4 of ^report(64)'s plan): what the gnome takes as it goes is Hazel's, Pickup.step; here
  // its twin in JavaScript, the same answers, for ⚡ and the check in Node. A thing is taken within 0.8 of a tile across and 1 up
  // or down of the gnome's middle, in the page's order; a heart the same, only while the gnome has fewer than five, and no more
  // than make five. What a thing gives the gnome is in the answer (the climbing pack, the diving gear, a carrot, the shoes,
  // flippers or claws, a digger: 1 the good, 2 the super, 3 both); the carpet, the cat tail and the gem finder give what the page holds
  const pickupJS = (me, things, hearts) => {
    const near = (tx, ty) => Math.abs(tx - me.x) < 0.8 && Math.abs(ty - (me.y - 0.5)) < 1, KITS = { shoes: 1, flippers: 2, climber: 4 };
    const m = { x: me.x, y: me.y, hearts: me.hearts, gear: me.gear, tool: me.tool, kit: me.kit, pack: me.pack, carrots: me.carrots }, items = [], hs = [];
    for (let i = 0; i < things.length; i++) { const t = things[i]; if (t.taken || !near(t.x, t.y)) continue; items.push(i); const k = t.kind;
      if (k === "climb") m.pack = true; else if (k === "gear") m.gear = true; else if (k === "carrot") m.carrots++;
      else if (k === "carpet" || k === "tail" || k === "finder" || k === "cathead" || k === "jelly") { /* the page's */ }
      else if (KITS[k]) m.kit |= KITS[k]; else m.tool |= k === "super" ? 2 : 1; }   // (0.0.138: both diggers kept, 3)
    for (let i = 0; i < hearts.length && m.hearts < 5; i++) { const h = hearts[i]; if (!h.taken && near(h.x, h.y)) { hs.push(i); m.hearts++; } }
    return { me: m, items, hearts: hs };
  };
  // (⏱ times it as a part of its own: the gnome's step so far, then this)
  function pickups() { tmark("the gnome"); pickupsNow(); tmark("picking things up"); }
  function pickupsNow() {
    const g = S.g;
    // (a gem lying loose in an open tile, as some came to: picked up as the gnome goes through it; the page's, a read of one tile)
    { const c = Math.floor(g.x / 1000), r = Math.floor((g.y - 500) / 1000), i = inside(c, r) ? at(c, r) : -1;
      if (i >= 0 && gem[i] && mat[i] === AIR) { gem[i] = 0; S.gems++; keep("gems", S.gems); gemFound(); popWord("💎", c + 0.5, r + 0.3); if (SND) SND.gem(); } }
    const h = H(), byHazel = !!(h && h.pickup) && !Q.has("jspickup");
    const me = { x: g.x / 1000, y: g.y / 1000, hearts: S.hearts, gear: !!g.gear, tool: g.tool | 0, kit: g.kit | 0, pack: !!g.climbPack, carrots: S.carrots | 0 };
    const hs = S.heartItems || [], a = byHazel ? h.pickup(me, S.items, hs) : pickupJS(me, S.items, hs);
    if (!a.items.length && !a.hearts.length) return;
    // what the things gave, onto the gnome (only what changed, as before); then each thing's sound, the page's part of it, its note
    const m = a.me, ch = {};
    if (m.gear !== me.gear) ch.gear = m.gear; if (m.tool !== me.tool) ch.tool = m.tool; if (m.kit !== me.kit) ch.kit = m.kit; if (m.pack !== me.pack) ch.climbPack = m.pack;
    if (Object.keys(ch).length) S.g = { ...S.g, ...ch }; if (m.carrots !== me.carrots) S.carrots = m.carrots;
    for (const i of a.items) { const it = S.items[i]; it.taken = true; if (SND) SND.gem();
      if (it.kind === "cathead") { catHeadFound(it); continue; }   // (0.0.140: no card for each; the tenth gives the cat tail)
      if (it.kind === "carpet") { S.carpet.have = true; useRide("carpet"); }
      else if (it.kind === "tail") { S.tail.have = true; useRide("tail"); }
      else if (it.kind === "jelly") { S.jelly.have = true; useRide("jelly"); }   // (0.0.152)
      else if (it.kind === "finder") GEMAIM.at = -1e9;   // (0.0.126: had, it looks for the nearest gem at once)
      powerNote(it.kind, (it.kind === "good" || it.kind === "super") && m.tool === 3 ? BOTH_DIGGERS : null); }
    // a heart, walked into, gives back one heart (not with all five: it stays for later)
    for (const i of a.hearts) { const hh = hs[i]; hh.taken = true; popWord("❤️", hh.x, hh.y - 0.7); if (SND) SND.gem(); }
    S.hearts = m.hearts;
  }
  // (0.0.140; N's level) a cat head gem found: how many of the ten, over it; the tenth, the cat tail, as if found, its card and a fanfare
  const CAT_TAIL = { label: "🐈 the cat tail", banner: "🐱 Ten cat head gems: the 🐈 cat tail is yours! Hold ↑ and press R to put it on: jump, and keep pressing jump in the air, or hold it, to fly up" };
  function catHeadFound(it) {
    const n = S.items.filter(t => t.kind === "cathead" && t.taken).length, need = S.catNeed || 10;
    popWord(`🐱 ${Math.min(n, need)}/${need}`, it.x, it.y - 0.7);
    if (n === need) { if (!S.tail.have) { S.tail.have = true; useRide("tail"); powerNote("tail", CAT_TAIL); }
      else powerNote("tail", { label: "🐱 ten cat head gems", banner: "🐱 All ten cat head gems! You have the cat tail already: hold ↑ and press R to put it on" });
      if (SND && SND.cleared) SND.cleared(); }
  }
  // (Matthew: "is there a celebration when we get them all? what happens?") There was none. The last gem of the world found: a
  // banner, Gnome dig's fanfare and its party tune, the gnome cheering, and its party: a burst of confetti, stars and bubbles
  // round the gnome, fountains of them from the corners of the view for half a minute, then the music as it was
  function gemFound() {
    S.found = (S.found || 0) + 1;
    if (S.gemTotal && S.found === S.gemTotal) { S.party = { t: performance.now(), burst: false };
      S.banner = { text: `🎉 Every gem in the world: ${S.found} of ${S.gemTotal}! 💎`, t: performance.now() + 2500 };
      if (SND) { SND.cleared(); if (SND.musicOn) SND.celebrate(); } }
  }
  const PARTY = ["#f43f5e", "#fb923c", "#facc15", "#4ade80", "#22d3ee", "#818cf8", "#e879f9", "#ffffff"];
  function spray(n, x, y, vx0, vy0, spread) {
    for (let i = 0; i < n && S.confetti.length < 500; i++) { const k = Math.random();
      S.confetti.push({ kind: k < 0.62 ? 0 : k < 0.86 ? 1 : 2, x, y, vx: vx0 + (Math.random() - 0.5) * spread, vy: vy0 - Math.random() * spread * 0.6, rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 14, col: PARTY[Math.floor(Math.random() * PARTY.length)], z: 0.12 + Math.random() * 0.12, ph: Math.random() * 6.3, t: 0 }); }
  }
  // (a colour as one number, for Hazel: #rrggbb or #rgb)
  const confettoCol = c => { if (typeof c !== "string" || c[0] !== "#") return 0; const h = c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1, 7); return parseInt(h, 16) || 0; };
  // (the confetti drawn, as drawParty drew each piece after moving it)
  function confettiJS(keep, s) {
    const c = ctx;
    for (const p of keep) { const x = p.x * s, y = p.y * s, z = p.z * s;

      if (p.kind === 0) { c.save(); c.translate(x, y); c.rotate(p.rot); c.scale(1, Math.cos(p.t * 9 + p.ph)); c.fillStyle = p.col; c.fillRect(-z, -z * 0.45, z * 2, z * 0.9); c.restore(); }
      else if (p.kind === 1) { const tw = 0.75 + 0.25 * Math.sin(p.t * 14 + p.ph); c.fillStyle = p.col === "#ffffff" ? "#fef08a" : p.col; c.beginPath();
        for (let i = 0; i < 10; i++) { const a = p.rot + i * Math.PI / 5, r = (i % 2 ? 0.45 : 1.15) * z * tw; if (i) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill(); }
      else if (p.kind === 3) { const k = Math.max(0, 1 - p.t / 3); c.save(); c.globalAlpha = Math.min(1, k * 1.6); c.translate(x, y); c.rotate(p.rot); const zz = z * 1.25;   // (0.0.140: a rainbow cloud's gems, cut stones in its colours, a glint on each)
        c.fillStyle = p.col; c.beginPath(); c.moveTo(0, -zz); c.lineTo(zz * 0.7, -zz * 0.25); c.lineTo(0, zz); c.lineTo(-zz * 0.7, -zz * 0.25); c.closePath(); c.fill();
        c.fillStyle = "rgba(255,255,255,0.55)"; c.beginPath(); c.moveTo(0, -zz); c.lineTo(zz * 0.7, -zz * 0.25); c.lineTo(0, -zz * 0.05); c.closePath(); c.fill(); c.restore(); }
      else { c.strokeStyle = "rgba(224,242,254,0.85)"; c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.arc(x, y, z * 1.6, 0, 7); c.stroke(); } }
  }
  function drawParty(s, now) {
    const P = S.party; if (!P && !(S.confetti && S.confetti.length)) return; const c = ctx, dt = Math.min(0.05, (now - (S.partyAt || now)) / 1000); S.partyAt = now;
    if (P) { const age = now - P.t, g = S.g, L = S.cam.x, B = S.cam.y + VH;
      if (!P.burst) { P.burst = true; spray(140, g.x / 1000, g.y / 1000 - 1, 0, -9, 11); }
      if (age < 30000) { const rate = age < 4000 ? 1 : 0.4; if (Math.random() < 0.7 * rate) spray(1, L + 0.6, B - 0.3, 6, -14, 3); if (Math.random() < 0.7 * rate) spray(1, L + VW - 0.6, B - 0.3, -6, -14, 3);
        if (Math.random() < 0.25 * rate && S.confetti.length < 500) S.confetti.push({ kind: 2, x: L + Math.random() * VW, y: B, vx: 0, vy: -1.8 - Math.random(), rot: 0, vr: 0, col: "#e0f2fe", z: 0.1 + Math.random() * 0.12, ph: Math.random() * 6.3, t: 0 }); }
      else { S.party = null; if (SND && SND.musicOn) { if (SND.play) SND.play(musicNow()); else SND.tune(0); } } }
    const keep = [];
    for (const p of S.confetti) { p.t += dt;
      if (p.kind === 2) { p.vy = Math.max(p.vy - 0.6 * dt, -2.8); p.x += (p.vx + Math.sin(p.t * 3 + p.ph) * 0.5) * dt; p.y += p.vy * dt; }
      else { p.vy = Math.min(p.vy + 11 * dt, p.kind === 0 ? 2.6 : 4.5); p.vx *= 1 - 1.2 * dt; p.x += (p.vx + (p.kind === 0 ? Math.sin(p.t * 5 + p.ph) * 0.6 : 0)) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
      if (p.t > 8 || p.y > S.cam.y + VH + 2 || p.y < S.cam.y - 3) continue;
      keep.push(p); }
    // (2026-12-01: the pieces drawn by Hazel when the bits are, Bits.hz's confetti; the page still moves them)
    if (BTH.mode !== "js" && BTH.fn && typeof BTH.fn.confetti === "function" && !LINE) {
      const ps = keep.map(p => ({ kind: p.kind, x: p.x, y: p.y, z: p.z, rot: p.rot || 0, t: p.t, ph: p.ph || 0, col: confettoCol(p.col), white: p.col === "#ffffff" }));
      for (;;) { BTH.at[0] = 0; try { BTH.fn.confetti(s, Math.PI, ps, BTH.buf, BTH.at); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds" && BTH.buf.length < 1 << 24) { BTH.buf = new Float32Array(BTH.buf.length * 2); continue; } throw e; } break; }
      replayCalls(BTH.buf, BTH.at[0]); }
    else confettiJS(keep, s);
    S.confetti = keep;
  }
  // (0.0.140) the swirling vortex: arms of light winding in to a dark eye, turning, sparks drawn into it
  function drawVortex(V, s, now) {
    // (2026-12-01; Matthew: "do those other things you said to get to 100%") drawn by Hazel when the magic is, Magic.hz's vortex, with
    // the new buffer calls (63 the blend, 64 the font, 65 the text's alignment, 66 a string the page hands over); the label's width
    // measured here, in its font, as drawVortexJS measures it
    if (!LINE && MGH.mode !== "js" && MGH.fn && typeof MGH.fn.vortex === "function") {
      const L = levelOf(V.to), label = L && L.label ? (L.icon ? L.icon + " " : "") + L.label : "";
      let tw = 0; if (label) { ctx.save(); ctx.font = `bold ${Math.round(0.5 * s)}px sans-serif`; tw = ctx.measureText(label).width; ctx.restore(); }
      const P = magicPic(); REPLAY_STRS = [label]; try { hzPaint(ctx, P, () => MGH.fn.vortex(V.x, V.y, s, now, S.cam.x, S.cam.y, VW, VH, !!label, tw, P.buf, P.at)); } finally { REPLAY_STRS = []; }
      return; }
    drawVortexJS(V, s, now);
  }
  function drawVortexJS(V, s, now) {
    const x = V.x * s, y = V.y * s, R = s * 1.7, t = now / 1000, c = ctx;
    if (x < (S.cam.x - 3) * s || x > (S.cam.x + VW + 3) * s || y < (S.cam.y - 3) * s || y > (S.cam.y + VH + 3) * s) return;
    c.save(); c.translate(x, y);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.5); glow.addColorStop(0, "rgba(76,29,149,0.95)"); glow.addColorStop(0.45, "rgba(124,58,237,0.5)"); glow.addColorStop(1, "rgba(167,139,250,0)");
    c.fillStyle = glow; c.beginPath(); c.arc(0, 0, R * 1.5, 0, 7); c.fill();
    c.globalCompositeOperation = "lighter"; c.lineCap = "round";
    const ARMS = ["#a78bfa", "#60a5fa", "#f472b6", "#22d3ee", "#c084fc"];
    for (let a = 0; a < 5; a++) { c.strokeStyle = ARMS[a]; c.lineWidth = Math.max(1.5, s * 0.16); c.globalAlpha = 0.75; c.beginPath();
      for (let k = 0; k <= 28; k++) { const f = k / 28, ang = -t * 2.6 + a * 1.2566 + f * 5.2, rr = R * (1 - f * 0.88); const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr * 0.92; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
      c.stroke(); }
    c.globalAlpha = 1;
    for (let k = 0; k < 9; k++) { const f = ((t * 0.7 + k / 9) % 1), ang = k * 2.4 - t * 3 + f * 4, rr = R * 1.35 * (1 - f); c.fillStyle = ARMS[k % 5];
      c.beginPath(); c.arc(Math.cos(ang) * rr, Math.sin(ang) * rr, s * 0.07 * (1 - f * 0.6), 0, 7); c.fill(); }
    c.globalCompositeOperation = "source-over";
    const eye = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.42); eye.addColorStop(0, "rgba(10,4,30,1)"); eye.addColorStop(1, "rgba(46,16,101,0)");
    c.fillStyle = eye; c.beginPath(); c.arc(0, 0, R * 0.42, 0, 7); c.fill();
    // (0.0.147; Matthew: "label the portal from 'digging' (initial) level to 'flying' level, in both directions") over it, in words,
    // the level it goes to
    const T = levelOf(V.to);
    if (T && T.label) { const label = (T.icon ? T.icon + " " : "") + T.label, fy = -R * 1.3 + Math.sin(t * 1.6) * s * 0.06;
      c.font = `bold ${Math.round(0.5 * s)}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; const tw = c.measureText(label).width;
      c.fillStyle = "rgba(46,16,101,0.82)"; c.beginPath(); c.roundRect(-tw / 2 - s * 0.25, fy - s * 0.36, tw + s * 0.5, s * 0.72, s * 0.25); c.fill();
      c.strokeStyle = "#c4b5fd"; c.lineWidth = Math.max(1, s / 20); c.stroke(); c.fillStyle = "#f5f3ff"; c.fillText(label, 0, fy); }
    c.restore();
  }
  // (0.0.140) the rainbow clouds, in front: puffs washed in the rainbow's colours, a soft bob; and a burst's beams of rainbow light
  function drawRainbows(s, now, c0, c1, r0, r1) {
    const c = ctx;
    for (const R of S.rainbows || []) { if (R.gone || R.x + R.w < c0 - 2 || R.x - R.w > c1 + 2 || R.y < r0 - 4 || R.y > r1 + 4) continue;
      const x = R.x * s, y = (R.y + Math.sin(now / 900 + R.k) * 0.15) * s, w = R.w * s / 2;
      const gr = c.createLinearGradient(x - w, y - w * 0.4, x + w, y + w * 0.4); RAINBOW.forEach((col, k) => gr.addColorStop(k / 6, col));
      // (puffs as shares of its half width: across, down, how big; overlapping, a cloud's lumpy top and flatter bottom)
      const P = [[-0.66, 0.1, 0.3], [-0.36, -0.08, 0.4], [0, -0.2, 0.46], [0.36, -0.06, 0.4], [0.66, 0.12, 0.29], [-0.24, 0.17, 0.34], [0.24, 0.17, 0.34]];
      const puffs = k => { c.beginPath(); for (const [px, py, pr] of P) { const rr = pr * w * k; c.moveTo(x + px * w + rr, y + py * w); c.arc(x + px * w, y + py * w, rr, 0, 7); } };
      c.save();
      c.fillStyle = "rgba(255,255,255,0.35)"; puffs(1.16); c.fill();   // (a soft halo, a size larger: no blur, which a canvas pays dearly for)
      c.fillStyle = "rgba(255,255,255,0.95)"; puffs(1); c.fill();
      c.globalAlpha = 0.5 + 0.15 * Math.sin(now / 400 + R.k); c.fillStyle = gr; puffs(0.86); c.fill();
      c.globalAlpha = 1; c.fillStyle = "rgba(255,255,255,0.55)"; c.beginPath(); c.ellipse(x - w * 0.15, y - w * 0.32, w * 0.3, w * 0.09, -0.1, 0, 7); c.fill();
      c.fillStyle = "rgba(255,255,255,0.85)";
      for (let k = 0; k < 3; k++) { const a = now / 600 + k * 2.1 + R.k, sx = x + Math.cos(a) * w * 0.6, sy = y + Math.sin(a * 1.3) * w * 0.2, z = s * (0.07 + 0.03 * Math.sin(now / 120 + k));
        c.beginPath(); c.moveTo(sx, sy - z * 2); c.lineTo(sx + z * 0.5, sy - z * 0.5); c.lineTo(sx + z * 2, sy); c.lineTo(sx + z * 0.5, sy + z * 0.5); c.lineTo(sx, sy + z * 2); c.lineTo(sx - z * 0.5, sy + z * 0.5); c.lineTo(sx - z * 2, sy); c.lineTo(sx - z * 0.5, sy - z * 0.5); c.closePath(); c.fill(); }
      c.restore(); }
    // the beams: rays of each colour turning out from where the cloud was, longer, then fading, over a second and a half
    const keepB = [];
    for (const B of S.beams || []) { const age = (now - B.at) / 1500; if (age >= 1) continue; keepB.push(B);
      const x = B.x * s, y = B.y * s, L = s * (2 + 9 * Math.sqrt(age)), a0 = B.spin + age * 1.4;
      c.save(); c.globalAlpha = (1 - age) * 0.85; c.lineCap = "round";   // (in their own colours: added as light, on a bright sky they went white)
      for (let k = 0; k < 14; k++) { const ang = a0 + k * 0.4488; c.strokeStyle = RAINBOW[k % 7]; c.lineWidth = s * (0.35 - 0.2 * age);
        c.beginPath(); c.moveTo(x + Math.cos(ang) * s * 0.6, y + Math.sin(ang) * s * 0.6); c.lineTo(x + Math.cos(ang) * L, y + Math.sin(ang) * L); c.stroke(); }
      if (age < 0.25) { c.globalAlpha = 1 - age * 4; const fl = c.createRadialGradient(x, y, 0, x, y, s * 2.5); fl.addColorStop(0, "rgba(255,255,255,1)"); fl.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = fl; c.beginPath(); c.arc(x, y, s * 2.5, 0, 7); c.fill(); }
      c.restore(); }
    S.beams = keepB;
  }
  // (0.0.140) a cat head gem: a stone cut as a cat's head, ears and all, in the cat tail's orange, red and yellow; green eyes that blink
  function catHeadGemJS(c, s, now) {
    const z = s * 0.32, blink = Math.sin(now / 1700) > 0.97 ? 0.15 : 1;
    c.beginPath(); c.moveTo(-z, -0.15 * z); c.lineTo(-0.95 * z, -1.05 * z); c.lineTo(-0.42 * z, -0.62 * z); c.lineTo(0.42 * z, -0.62 * z); c.lineTo(0.95 * z, -1.05 * z); c.lineTo(z, -0.15 * z); c.lineTo(0.62 * z, 0.72 * z); c.lineTo(0, 0.95 * z); c.lineTo(-0.62 * z, 0.72 * z); c.closePath();
    const gr = c.createLinearGradient(-z, -z, z, z); gr.addColorStop(0, "#fde047"); gr.addColorStop(0.5, "#f97316"); gr.addColorStop(1, "#dc2626");
    c.fillStyle = gr; c.fill(); c.lineWidth = Math.max(1, s / 26); c.strokeStyle = "rgba(90,30,10,0.9)"; c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = Math.max(1, s / 40); c.beginPath(); c.moveTo(-0.42 * z, -0.62 * z); c.lineTo(0, 0.95 * z); c.lineTo(0.42 * z, -0.62 * z); c.moveTo(-z, -0.15 * z); c.lineTo(z, -0.15 * z); c.stroke();
    c.fillStyle = "#15803d"; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 0.38 * z, 0.05 * z, 0.13 * z, 0.2 * z * blink, 0, 0, 7); c.fill(); }
    c.fillStyle = "#be185d"; c.beginPath(); c.moveTo(-0.1 * z, 0.33 * z); c.lineTo(0.1 * z, 0.33 * z); c.lineTo(0, 0.47 * z); c.closePath(); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.8)"; c.beginPath(); for (const sx of [-1, 1]) for (const dy of [-0.07, 0.08]) { c.moveTo(sx * 0.22 * z, 0.43 * z); c.lineTo(sx * 0.92 * z, (0.38 + dy) * z); } c.stroke();
    c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.ellipse(-0.52 * z, -0.33 * z, 0.12 * z, 0.07 * z, -0.6, 0, 7); c.fill();
  }
  // ---- the boulders: one with open air under it wobbles, then falls (slower in the water), landing where it can fall no further;
  // falling on the gnome, a heart. (0.0.135; piece 3 of ^report(64)'s plan) A boulder's step is Hazel's, Boulder.step; here its
  // twin in JavaScript, the same answers, for ⚡ and the check in Node. The page gives it what it sees round the boulder: the two
  // tiles under it open or not (no ground, no plank, no other boulder), whether it is in water, the gnome's feet; and it asks
  // only about a boulder that may move: one lying still with ground under it stays so (its answer would be just that)
  const boulderJS = (b, s) => {
    if (!b.falling) {
      if (!s.below) return { boulder: { c: b.c, r: b.r, oy: b.oy, wob: -1, falling: false }, wobble: false, landed: false, hit: false };
      if (b.wob < 0) return { boulder: { c: b.c, r: b.r, oy: b.oy, wob: 45, falling: false }, wobble: true, landed: false, hit: false };
      if (b.wob - 1 <= 0) return { boulder: { c: b.c, r: b.r, oy: 0, wob: b.wob - 1, falling: true }, wobble: false, landed: false, hit: false };
      return { boulder: { c: b.c, r: b.r, oy: b.oy, wob: b.wob - 1, falling: false }, wobble: false, landed: false, hit: false };
    }
    const oy1 = b.oy + (s.wet ? 0.04 : 0.11), moved = oy1 >= 1, r = moved ? b.r + 1 : b.r, landed = moved && !s.below2, oy = landed ? 0 : moved ? oy1 - 1 : oy1, top = r + oy, dx = s.gx - (b.c + 0.5);
    const hit = !landed && Math.abs(dx) < 0.8 && s.gy > top + 0.2 && s.gy - 0.9 < top + 1;
    return { boulder: { c: b.c, r, oy, wob: landed ? -1 : b.wob, falling: !landed }, wobble: false, landed, hit };
  };
  // ---- (^ticket(920), 0.0.210) the boulders' whole step in Hazel (world/step/Boulders.hz): each boulder's object written in place
  // through field cells, in the page's order; it answers how many wobbled, landed and hit, and the page plays those. Chosen in
  // ⚙️ Hazel/JS Balance, or ?boulders=act|js; kept on this device
  const BOH = { mode: ["act", "js"].includes(Q.get("boulders")) ? Q.get("boulders") : kept("boulders", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", calls: 0, building: false };
  async function bouldersBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    let pre, mod; try { [pre, mod] = await Promise.all([text("step/preamble.hz?v=" + Date.now()), text("step/Boulders.hz?v=" + Date.now())]); } catch (e) { BOH.err = String(e && e.message || e); return { ok: false, err: BOH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: pre, modules: [{ name: "Boulders", text: mod }], tail: "Boulders.step" }); } catch (e) { BOH.err = String(e && e.message || e); return { ok: false, err: BOH.err }; }
    BOH.ms = TNOW() - t0; BOH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!BOH.fn) BOH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!BOH.fn, compiled: !!(J && J.compiled), ms: Math.round(BOH.ms), err: BOH.err };
  }
  function bouldersStep(h, mode = BOH.mode) {
    if (mode === "act" && BOH.fn && S.boulders.length) {
      const t = BOH.fn({ ww: WW, wh: WH, frame: S.frame, k: 43758.5453 }, mat, fix, wat, S.boulders, S.g.x / 1000, S.g.y / 1000); BOH.calls++;
      if (SND) { if (t.wobbles) SND.wobble(); if (t.lands) SND.land(); } for (let k = 0; k < t.hits; k++) hurt("💥 a boulder");
      return;
    }
    const byHazel = !!(h && h.boulder) && !Q.has("jsboulder");
    for (const b of S.boulders) {
      const open = (c, r) => inside(c, r) && mat[at(c, r)] === AIR && !fix[at(c, r)] && !S.boulders.some(o => o !== b && o.c === c && o.r === r);
      const below = open(b.c, b.r + 1);
      if (!b.falling && !below && b.wob === -1) continue;   // (still, with ground under it: nothing to ask)
      const sees = { below, below2: open(b.c, b.r + 2), wet: inside(b.c, b.r) && wat[at(b.c, b.r)] > 0.5, gx: S.g.x / 1000, gy: S.g.y / 1000 };
      const a = byHazel ? h.boulder({ c: b.c, r: b.r, oy: b.oy, wob: b.wob, falling: !!b.falling }, sees) : boulderJS(b, sees);
      b.c = a.boulder.c; b.r = a.boulder.r; b.oy = a.boulder.oy; b.wob = a.boulder.wob; b.falling = a.boulder.falling;
      if (a.wobble && SND) SND.wobble(); if (a.landed && SND) SND.land(); if (a.hit) hurt("💥 a boulder");
    }
  }
  // (^ticket(920), 0.0.212; Matthew, 2026-12-01, of the two ways offered: "Store piles on trees") A felled tree's pile of logs and
  // what is left of it lying are kept on the tree itself: logs (in its pile), logsMax and pileSeed (the pile's look), cut (pieces
  // cut from it) and pieces (how many it falls into, worked out once as the tree is made), with keep and fallDir, every field there
  // from the start; so a beaver's step only writes fields, and Hazel can take it whole (world/step/Beavers.hz). S.piles and S.fallen,
  // which the drawing and the save read, are made from the trees after each step (fellView), in the order the trees fell. (Before,
  // each felling made a new pile and a new fallen tree, and a second felling of the same tree a second pile; now its logs add up.
  // The beavers are given the near piles and fallen trees in the trees' order, as the trees are, where it had been the order they fell)
  const treeFields = t => { t.keep = !!t.keep; t.fallDir = t.fallDir || 0; t.logs = t.logs || 0; t.logsMax = t.logsMax || 0; t.pileSeed = t.pileSeed || 0; t.cut = t.cut || 0; t.pieces = t.pieces || 0; return t; };
  const lying = t => !t.alive && t.cut < t.pieces;
  function treePieces() { for (const t of S.trees) if (!t.pieces) t.pieces = fallenOf(t).pieces.length; }
  function fellView() {
    const fl = [], pl = [], ts = S.trees.filter(t => t.logs > 0 || lying(t)).sort((a, b) => a.fallAt - b.fallAt);
    for (const t of ts) {
      if (lying(t)) { let f = t.fl; if (!f || f.at !== t.fallAt) { if (f && f.pic) dropCanvas(f.pic.cv); f = t.fl = { x: t.x, t, F: fallenOf(t), k: 0, at: t.fallAt }; }
        while (f.k < t.cut) cutPiece(f); fl.push(f); }
      pl.push(t.pile = Object.assign(t.pile || {}, { x: t.x, n: t.logs, max: t.logsMax, seed: t.pileSeed }));
    }
    S.fallen = fl; S.piles = pl;
  }
  const BVH = { mode: ["act", "js"].includes(Q.get("beavers")) ? Q.get("beavers") : kept("beavers", "js") === "act" ? "act" : "js", calls: 0 };   // (its step is the rules program's, h.beavers_step: built, or compiled ahead of time, with the rest)
  // ---- the beavers (World.beaver, ten times a second): the trees standing near each's lodge, the piles and the fallen trees there,
  // given; a tree it fells falls, and grows again from a sapling; a piece it cuts goes on the pile; a log it takes off to its dam
  // raises the dam a little, and with it its river (World.water_row); a log washes away from each dam every minute. In Hazel
  // (rules/Beavers.hz, in the rules' program), or the page's JavaScript (beaversStepJS); ⚙️ Hazel/JS Balance, or ?beavers=act|js
  function beaversStep(h, mode = BVH.mode) {
    if (!S.trees.pieced) { treePieces(); S.trees.pieced = true; }   // (how many pieces each tree falls into, once a world)
    if (!S.damsWet || S.damsWet.src !== S.dams) { S.damsWet = S.dams.filter(d => d.river); S.damsWet.src = S.dams; }   // (the dams on a river: a dam without one does nothing)
    if (mode === "act" && h && h.beavers_step) { h.beavers_step(S, S.trees, S.damsWet, S.beavers); BVH.calls++; } else beaversStepJS(h);
    fellView();
  }
  function beaversStepJS(h) {
    const dams = S.damsWet, level = d => setLevel(h, d.river);
    for (const B of S.beavers) { const lodge = B.b.lodge, by = t => Math.abs(t.x - lodge) <= 36;
      const near = S.trees.filter(t => t.alive && t.grow >= 1 && !t.keep && by(t)).map(t => t.x);
      const piles = S.trees.filter(t => t.logs > 0 && by(t)).map(t => t.x), fallen = S.trees.filter(t => lying(t) && by(t)).map(t => t.x);
      const b2 = h.beaver(B.b, near, piles, fallen);
      // (Matthew: "when the beavers carry a tree, they should carry one log at a time, from a huge pile that they create") a felled
      // tree lies where it fell, its pieces cut one at a time onto its pile; a beaver starting to drag takes one from it
      if (b2.felled >= 0) { const t = S.trees.find(t => t.x === b2.felled && t.alive); if (t) { t.alive = false; t.fallAt = S.frame; t.fallDir = b2.face; t.regrow = 90 * 60; t.cut = 0; t.logsMax = t.pieces; t.pileSeed = S.frame; } }
      if (b2.cut) { const t = S.trees.find(t => t.x === b2.tree && lying(t)); if (t) { t.cut++; t.logs++; } }
      if (b2.job === 3 && B.b.job !== 3) { const t = S.trees.find(t => t.x === b2.tree && t.logs > 0); if (t) t.logs--; }
      if (b2.laid) { const d = dams.find(d => Math.abs(d.at - b2.dam) <= 2); if (d) { d.logs = Math.min(d.logs + 1, 40); level(d); } }
      B.b = b2;
    }
    if (S.frame - S.damAt > 60 * 60) { S.damAt = S.frame; for (const d of dams) if (d.logs > 0) { d.logs--; level(d); } }
    for (const t of S.trees) if (!t.alive && --t.regrow <= 0) { t.alive = true; t.grow = 0.15; }
  }

  // ---- (Matthew: "let's have wind effects that are variable": "they affect hanging willow branches", "and waves on water
  // surface", "and grass/other light veg moving", "and trees moving") The wind: its strength and its way (-1 to 1, east the
  // positive way), wandering toward a new aim every six to sixteen seconds (now and then a strong one), with gusts on top of
  // it that die away; and in a gust, leaves blown off the trees. (0.0.137; piece 5 of ^report(64)'s plan) The wind's step is
  // Hazel's, Wind.step; here its twin in JavaScript, the same answers, for ⚡ and the check in Node. The page draws its five random
  // numbers each step, whether or not the wind uses them (before 0.0.137 it drew them only as it needed them), and gives them in;
  // the leaves stay the page's
  const windJS = (w, frame, r) => {
    let aim = w.aim, next = w.next;
    if (frame >= w.next) { aim = Math.max(-1, Math.min(1, (r.b - 0.38) * (r.a < 0.22 ? 2.4 : 1.1))); next = frame + Math.floor(60 * (6 + r.c * 10)); }
    const gust = (r.d < 0.0035 + 0.006 * Math.abs(w.v) ? (0.35 + r.e * 0.45) * (aim >= 0 ? 1 : -1) : w.gust) * 0.975, v = w.v + (aim - w.v) * 0.004;
    return { wind: { v, aim, next, gust }, now: Math.max(-1.4, Math.min(1.4, v + gust)) };
  };
  function leavesStepJS(ls, wind) {
    for (const l of ls) { l.x += wind * 0.06 + Math.sin(l.a) * 0.01; l.y += l.vy + Math.cos(l.a * 0.7) * 0.004; l.a += 0.08; l.life++; }
  }
  function windStep(h) {
    const W0 = S.wind || (S.wind = { v: 0.25, aim: 0.3, next: 0, gust: 0 });
    const r = { a: rand(), b: rand(), c: rand(), d: rand(), e: rand() }, byHazel = !!(h && h.wind) && !Q.has("jswind");
    const a = byHazel ? h.wind({ v: W0.v, aim: W0.aim, next: W0.next | 0, gust: W0.gust }, S.frame, r) : windJS(W0, S.frame, r);
    W0.v = a.wind.v; W0.aim = a.wind.aim; W0.next = a.wind.next; W0.gust = a.wind.gust; S.windNow = a.now;
    if (Math.abs(S.windNow) > 0.75 && rand() < 0.25 && S.g) { const t = S.trees[Math.floor(rand() * S.trees.length)];
      if (t && t.alive && Math.abs(t.x - S.g.x / 1000) < 30) S.leaves.push({ x: t.x + (rand() - 0.5) * t.h * 0.6, y: surf0[t.x] - t.h * (0.6 + 0.3 * rand()), vy: 0.004, a: rand() * 6, life: 0, col: ["#5a8f2a", "#86a92e", "#c2a83a", "#2f7d32"][Math.floor(rand() * 4)] }); }
    if (driftHz()) DFH.fn.blow(S.leaves, S.windNow); else leavesStepJS(S.leaves, S.windNow);   // (2026-12-01: in Hazel, step/Drift.hz blow)
    S.leaves = S.leaves.filter(l => l.life < 400 && l.y < WH);
  }
  // (how far a thing standing in the wind leans at its top, in tiles a tile of its height: the wind's lean, and a sway at the
  // thing's own pace, quicker and wider the stronger the wind)
  const sway = (seed, k = 1) => { const w = S.windNow || 0, t = performance.now(); return k * (w * 0.05 + (0.012 + 0.03 * Math.abs(w)) * Math.sin(t / (900 - 380 * Math.min(1, Math.abs(w))) + seed * 1.7)); };
  // (a picture drawn in bands, each pushed across by the sway, more toward its top (a tree bending), or, for a willow's
  // tassels, more toward their tips, below)
  // (0.0.95, Matthew: "the wind reduces the FPS to 11FPS?") Each band shifted across by whole pixels, not sheared: a sheared
  // picture is filtered as it is drawn, and in full screen the trees took 47 ms a frame so; shifted, at the picture's own size
  // (sprite: painted at the tile's size), a band is copied as it is, a tenth the cost. As many bands as keep each step to two and a half
  // pixels or so (80 at most), so that the bend still reads as a curve
  function drawSwaying(sp, x, y, k, lean, tassels = false, n = 6) {
    if (sp.deferred) return;
    const f = T / sp.res * k, w = sp.w, h = sp.h, hT = h / sp.res * k, one = Math.abs(f - 1) < 0.001;
    const push = v => (tassels ? Math.max(0, (v - 0.12) / 0.88) ** 1.3 * 1.6 + (1 - v) * 0.3 : (1 - v) * (1 - v)) * lean * hT * T;   // (v: 0 at the top, 1 at the foot)
    const X = x - sp.ox * T * k, Y = y - sp.oy * T * k, RX = Math.round(X), RY = Math.round(Y);
    const seen = (sy, sh) => Y + (sy + sh) * f >= VIEW.y0 - T && Y + sy * f <= VIEW.y1 + T;   // (a band in view, or near it)
    if (Math.abs(lean) < 0.0005 && !sp.strips) { if (one) ctx.drawImage(sp.cv, RX, RY); else ctx.drawImage(sp.cv, X, Y, w * f, h * f); return; }
    const span = Math.abs(push(1) - push(0)) + Math.abs(push(0.5) - push(0)), m = Math.max(n, Math.min(80, Math.ceil(span / 2.5)), sp.strips ? Math.ceil(h / sp.sh) : 0);
    for (let i = 0; i < m; i++) { const sy = Math.floor(i * h / m), sh = Math.floor((i + 1) * h / m) - sy; if (sh <= 0 || !seen(sy, sh)) continue;
      const dx = Math.round(push((sy + sh / 2) / h));
      if (one) blitRows(sp, sy, sh, RX + dx, RY + sy, 1);
      else blitRows(sp, sy, Math.min(h - sy, sh + 1), X + dx, Y + sy * f, f); }
  }

  // ---- one frame: the gnome, the boulders, the water, the beavers, the smoke; the camera after the gnome
  // (0.0.130; ⏱ under ⚙️ Advanced: a step's parts timed, while TP.on; otherwise a call that does nothing)
  // ---- (0.0.140; N's idea, through Matthew, 2026-11-26: "this new N-based level is linked to the existing one through a special
  // doorway ... as a swirling vortex"; "Provide a passage way back") Into the vortex, the gnome goes to the other level: this
  // world kept as it is (S.away, as a save is, and in a 💾 save and the world this browser keeps), the other one as it was left,
  // or made from its seed the first time; the gnome comes through with its hearts and its things (each level says whether it
  // may dig), and out by that level's vortex. The vortex waits until the gnome has stepped away from it before it takes it
  // again; not on Clover (she stays in her world), and not in the speed run
  function vortexStep() {
    const V = S.vortex, g = S.g; if (!V || !g || S.faintAt || BOT.on) return;
    // (2026-12-01) armed, told, or through, in Hazel (step/Takes.hz) or JavaScript; then the banner or the journey
    const gx = g.x / 1000, gy = g.y / 1000 - 0.5, riding = !!(S.ride && S.ride.on);   // (a gnome walking by, its middle half a tile up, touches it)
    const r = takesHz() ? TKH.fn.vortex(V, gx, gy, riding) : vortexStepJS(V, gx, gy, riding);
    if (r === 1) S.banner = { text: "🐇 Clover will not go into the vortex: hop off (R), then in you go", t: performance.now() };
    else if (r === 2) travel(V.to);
  }
  function vortexStepJS(V, gx, gy, riding) {
    const d = hyp(gx - V.x, gy - V.y);
    if (!V.armed) { if (d > 2.6) V.armed = true; return 0; }
    if (d > 1.3) { V.told = false; return 0; }
    if (riding) { if (!V.told) { V.told = true; return 1; } return 0; }
    return 2;
  }
  function travel(to) {
    const h = H(), LV = levelOf(to); if (!h || !S.g || !LV) return;
    const from = S.level, g = S.g, carry = { hearts: S.hearts, carpet: !!S.carpet.have, carpetOn: !!S.carpet.on, tail: !!S.tail.have, tailOn: !!S.tail.on, jelly: !!(S.jelly && S.jelly.have), jellyOn: !!(S.jelly && S.jelly.on), points: S.points | 0, hero: S.hero };
    const here = snapshot(); delete here.away;
    const away = { ...S.away, [from]: here }; let there = away[to]; delete away[to];
    if (there && (there.levelV | 0) !== (LV.v | 0)) there = null;   // (0.0.147: left in an earlier shape of that level: made fresh)
    try { if (there) restore(h, { ...there, level: to, away }); else { S.level = to; S.seed = LV.seed; build(h, S.seed); S.away = away; } }
    catch (e) { console.error(e); restore(h, { ...here, level: from, away: S.away }); S.banner = { text: "🌀 The vortex would not take you: " + (e && e.message || e), t: performance.now() }; return; }
    const V = S.vortex, A = V ? V.arrive : { x: S.start.x / 1000, y: top[Math.floor(S.start.x / 1000)], face: 1 }, mine = {};
    for (const k of ["tool", "kit", "gear", "climbPack", "air"]) if (g[k] !== undefined) mine[k] = g[k];
    S.g = { ...S.g, ...mine, x: Math.round(A.x * 1000), y: Math.round(A.y * 1000), vx: 0, vy: 0, face: A.face || 1, ground: false, climb: false, swim: false, under: false, dc: -1, dr: -1, dt: 0, ev: 0 };
    S.hearts = carry.hearts; S.points = carry.points;
    S.carpet.have = S.carpet.have || carry.carpet; S.carpet.on = carry.carpetOn && S.carpet.have;
    S.tail.have = S.tail.have || carry.tail; S.tail.on = carry.tailOn && S.tail.have;
    if (S.jelly) { S.jelly.have = S.jelly.have || carry.jelly; S.jelly.on = carry.jellyOn && S.jelly.have; S.jelly.vx = S.jelly.vy = S.jelly.beat = S.jelly.lean = 0; }
    if (S.ride) S.ride.on = false;
    if (HEROES[carry.hero] && S.hero !== carry.hero) { S.hero = carry.hero; keep("hero", S.hero); heroPicker(); }
    if (V) V.armed = false;
    S.cam.set = false; digButton();
    S.banner = { text: to === "1" ? "🌀 Home again: 🌍 " + LV.name : `🌀 🌈 ${LV.name}${LV.by ? ", " + LV.by.split(" ")[0] + "'s level" : ""}${LV.dig === false ? ": no digging here. Fly!" : ""}`, t: performance.now() };
    if (SND) SND.gem(); keepWorld();
    // (0.0.147; Matthew: "when we load the flying level, pause game and have an on-screen popup explain what to do: collect cat
    // heads, find the power ups, activate the jelly fish power, somehow")
    if (LV.welcome && !BOT.on) powerNote(null, { label: LV.welcome.label, banner: LV.welcome.text });
  }
  // (0.0.140; N's level: "a new kind of rainbow foreground cloud that gives us points for hitting it while flying, any way we are
  // flying. It explodes with a celebration of rainbow gems and rainbow light beams") A rainbow cloud flown into, on the carpet or
  // with the cat tail in the air: its points, then it bursts; a minute later, once it is out of sight, it is back
  const RAINBOW = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#6366f1", "#a855f7"];
  function rainbowsStep() {
    if (!S.rainbows || !S.rainbows.length) return;
    // (0.0.152; N and Matthew: "anytime the gnome hits a rainbow cloud, it collides and explodes --- not just the magic carpet; e.g.,
    // falling from a tree onto it, or riding clover should count too") any touch bursts it: on foot, falling, on Clover, flying.
    // (2026-12-01) Which are gone and back again, in Hazel (step/Takes.hz) or JavaScript; then each one burst this step: its points,
    // its word, its burst, a sound, a jellyfish's glow
    const g = S.g, touching = !!g && !S.faintAt, was = S.rainbows.map(R => R.gone);
    const v = { touching, gx: g ? g.x / 1000 : 0, gy: g ? g.y / 1000 - 0.5 : 0, frame: S.frame, back: S.rainbowBack || 3600, camSet: !!S.cam.set, cx: S.cam.x, cy: S.cam.y, vw: VW, vh: VH };
    if (takesHz()) TKH.fn.rainbows(v, S.rainbows); else rainbowsStepJS(v, S.rainbows);
    S.rainbows.forEach((R, i) => { if (!R.gone || was[i]) return; S.points = (S.points | 0) + (S.rainbowPts || 100);
      popWord(`🌈 +${S.rainbowPts || 100}`, R.x, R.y - 1.2); rainbowBurst(R.x, R.y, R.w); if (SND) SND.gem();
      if (S.jelly && S.jelly.on) S.jelly.glowAt = performance.now(); });   // (0.0.146: a jellyfish soaks up its colours)
  }
  function rainbowsStepJS(v, rs) {
    for (const R of rs) {
      if (R.gone) { if (v.frame >= R.back && v.camSet && (R.x + R.w < v.cx - 1 || R.x - R.w > v.cx + v.vw + 1 || R.y + 2 < v.cy || R.y - 2 > v.cy + v.vh)) R.gone = false; continue; }
      if (!v.touching) continue;
      const dx = (v.gx - R.x) / (R.w / 2 + 0.4), dy = (v.gy - R.y) / (R.w * 0.3 + 0.6);   // (as big as it is drawn)
      if (dx * dx + dy * dy <= 1) { R.gone = true; R.back = v.frame + v.back; }
    }
  }
  // (0.0.147) a coin touched, any way the gnome goes (flying, a jellyfish, on foot, on Clover): taken, a ding and a glint
  function coinsStep() {
    const g = S.g; if (!g || !S.coins || !S.coins.length || S.faintAt) return;
    // (2026-12-01) which are taken, in Hazel (step/Takes.hz) or JavaScript; then each one taken this step: counted, a ding, a glint
    const gx = g.x / 1000, gy = g.y / 1000 - 0.55, now = performance.now(), was = S.coins.map(C => C.taken);
    if (takesHz()) TKH.fn.coins(S.coins, gx, gy, now); else coinsStepJS(S.coins, gx, gy, now);
    S.coins.forEach((C, i) => { if (!C.taken || was[i]) return; S.coinsGot = (S.coinsGot | 0) + 1;
      if (SND && SND.coin) SND.coin(); else if (SND) SND.gem();
      for (let i = 0; i < 6 && S.parts.length < 400; i++) S.parts.push({ fire: false, x: C.x + (Math.random() - 0.5) * 0.3, y: C.y, vx: (Math.random() - 0.5) * 0.06, vy: -0.05 - Math.random() * 0.05, life: 14 + Math.random() * 10, col: i % 2 ? "#fde047" : "#f59e0b" }); });
  }
  function heartsBackJS(hs, cx, cy, vw, vh) {
    for (const hh of hs) if (hh.taken && (hh.x < cx - 1 || hh.x > cx + vw + 1 || hh.y < cy - 1 || hh.y > cy + vh + 1)) hh.taken = false;
  }
  function coinsStepJS(cs, gx, gy, now) {
    for (const C of cs) { if (C.taken || Math.abs(C.x - gx) > 0.8 || Math.abs(C.y - gy) > 1.0) continue; C.taken = true; C.at = now; }
  }
  // a turning coin: gold, its face narrowing to its edge and back as it turns, a rim, a mark on its face, a glint; one taken
  // rises and fades a moment
  function drawCoins(s, now, c0, c1, r0, r1) {
    const c = ctx;
    for (const C of S.coins) { if (C.x < c0 - 1 || C.x > c1 + 1 || C.y < r0 - 1 || C.y > r1 + 1) continue;
      let lift = 0, alpha = 1; if (C.taken) { const age = (now - (C.at || 0)) / 400; if (!(age >= 0 && age < 1)) continue; lift = age * 0.9; alpha = 1 - age; }
      const t = now / 260 + C.ph, k = Math.cos(t), rx = Math.max(0.06, Math.abs(k)) * 0.3 * s, ry = 0.36 * s, x = C.x * s, y = (C.y - lift + Math.sin(now / 700 + C.ph) * 0.05) * s;
      c.save(); c.globalAlpha = alpha;
      const gr = c.createLinearGradient(x - rx, y - ry, x + rx, y + ry); gr.addColorStop(0, "#fef08a"); gr.addColorStop(0.5, k > 0 ? "#facc15" : "#eab308"); gr.addColorStop(1, "#ca8a04");
      c.fillStyle = gr; c.strokeStyle = "#a16207"; c.lineWidth = Math.max(1, s * 0.045);
      c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); c.stroke();
      if (Math.abs(k) > 0.3) { c.strokeStyle = "rgba(161,98,7,0.75)"; c.lineWidth = Math.max(1, s * 0.035); c.beginPath(); c.ellipse(x, y, rx * 0.62, ry * 0.62, 0, 0, 7); c.stroke();
        c.fillStyle = "rgba(161,98,7,0.85)"; c.fillRect(x - rx * 0.12, y - ry * 0.35, rx * 0.24, ry * 0.7); }
      c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.ellipse(x - rx * 0.35, y - ry * 0.45, Math.max(1, rx * 0.18), ry * 0.14, -0.6, 0, 7); c.fill();
      c.restore(); }
  }
  function rainbowBurst(x, y, w) {
    for (let i = 0; i < 48 && S.confetti.length < 500; i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 7;
      S.confetti.push({ kind: 3, x: x + (Math.random() - 0.5) * w * 0.6, y: y + (Math.random() - 0.5), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 10, col: RAINBOW[i % 7], z: 0.17 + Math.random() * 0.12, ph: Math.random() * 6.3, t: 0 }); }
    S.beams.push({ x, y, w, at: performance.now(), spin: Math.random() * 6.3 });
  }
  const TP = { on: false, ms: {}, t: 0 };
  const tmark = k => { if (!TP.on) return; const t = performance.now(); TP.ms[k] = (TP.ms[k] || 0) + t - TP.t; TP.t = t; };
  function tick(h) {
    if (S.tourWatch) S.tourWatch();   // (0.0.165: 🧭 the tour watches each step)
    if (S.g) { const gc = Math.floor(S.g.x / 1000); ensureRoots(gc - 60, gc + 60); }   // (2026-12-01: each tree's roots grown as the gnome comes within 60 columns, three a step at most: the same world however it is drawn)
    if (TP.on) TP.t = performance.now();
    S.frame++;
    if (S.faintAt && S.ride && S.ride.on) { const M = S.mount; S.ride.on = false; M.x = S.g.x; M.y = S.g.y; M.face = S.g.face; }
    if (S.faintAt && S.carpet && S.carpet.on) S.carpet.on = false;
    if (S.faintAt && S.jelly && S.jelly.on) S.jelly.on = false;
    if (S.faintAt && S.tail && S.tail.on) Object.assign(S.tail, { fly: 0, lift: 0, flut: 0, meter: 0, rep: 0 });
    if (S.faintAt) { if (performance.now() - S.faintAt > 1800) { S.faintAt = 0; S.hearts = 5; S.g = { ...S.g, x: S.start.x, y: top[Math.floor(S.start.x / 1000)] * 1000, vx: 0, vy: 0, air: 600 }; S.cam.set = false; } }
    else { if (BOT.on) { BOT.frames++; botStep(); tmark("the speed run's way"); } gnomeStep(h); tmark("the gnome"); rainbowsStep(); coinsStep(); vortexStep(); tmark("rainbows, the vortex"); }
    bouldersStep(h); tmark("boulders");
    waterStep(); tmark("water");
    if (S.frame % 6 === 0) beaversStep(h); tmark("beavers");
    if (driftHz()) DFH.fn.early(S.trees, S.beavers); else { for (const t of S.trees) if (t.alive && t.grow < 1) t.grow = Math.min(1, t.grow + 1 / (60 * 60));
      for (const B of S.beavers) B.px += (B.b.x / 100 - B.px) * 0.18; }
    // (a heart taken comes back once its place has gone out of the view, so that none appears while you look; 2026-12-01: in Hazel,
    // step/Takes.hz hearts)
    if (S.frame % 30 === 0 && S.cam.set) { if (takesHz()) TKH.fn.hearts(S.heartItems || [], S.cam.x, S.cam.y, VW, VH); else heartsBackJS(S.heartItems || [], S.cam.x, S.cam.y, VW, VH); }
    if (S.frame % 9 === 0) for (const d of S.ducts) if (d.kind === 3) S.smoke.push({ x: d.x + 0.5 + (rand() - 0.5) * 0.2, y: d.y0 - 2.2, r: 0.18, life: 0, drift: 0.004 + rand() * 0.006 });
    tmark("trees, hearts, smoke");
    windStep(h); houseSmoke(); tmark("wind and smoke"); squirrelsStep(); tmark("squirrels"); pebblesStep(); tmark("pebbles"); villagersStep(h); tmark("villagers"); wildStep(h); tmark("birds, frogs, bugs"); bunniesStep(h); tmark("rabbits");
    if (S.frame % 15 === 0) musicStep();
    if (driftHz()) DFH.fn.late(S.smoke, S.windNow, S.parts);
    else { for (const s of S.smoke) { s.y -= 0.012; s.x += s.drift + S.windNow * 0.02; s.r += 0.006; s.life++; }
      for (const p of S.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.fire ? -0.002 : 0.01; p.life--; } }
    S.smoke = S.smoke.filter(s => s.life < 200);
    S.parts = S.parts.filter(p => p.life > 0);
    tmark("music, sparks");
  }

  // ---- drawing: the sky and far hills, the trees, the ground (its tiles; the water in it as blue, darker the fuller), the
  // rooms and their things, the great trees and their houses, the beavers, the boulders, the gnome, the water over all that is
  // in it, the dark underground (lit by the lantern, the lamps and the light shafts), and the words and the map
  const cv = $("world"), realCtx = cv.getContext("2d"); let ctx = realCtx, LINE = false;
  let T = 32, VW = 30, VH = 17;
  // (0.0.95, Matthew: "the wind reduces the FPS to 11FPS?") At most 56 pixels a tile: in full screen, at twice the pixels of the
  // screen, a tile was 80 and more, every picture stretched and filtered to it, 92 ms a frame; the canvas is drawn at most this
  // fine and the browser scales it to the screen. The trees, the bushes and the roots are painted at this size, and drawn 1:1
  const TCAP = 56;
  const tileFor = (w, hgt) => Math.max(12, Math.round(hgt > w ? w / 15 : Math.min(w / 28, hgt / 15.75)));
  function fit() {
    const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    let w = Math.max(320, Math.round(r.width * d)), hgt = Math.max(180, Math.round(r.height * d));
    const t0 = tileFor(w, hgt); if (t0 > TCAP) { const q = TCAP / t0; w = Math.round(w * q); hgt = Math.round(hgt * q); }
    if (cv.width !== w || cv.height !== hgt) { cv.width = w; cv.height = hgt; texCache.clear(); }
    T = S.tileFix || Math.min(TCAP, tileFor(w, hgt));   // (tileFix: the booklet's pictures, ?test=1, a wider view of the world at fewer pixels a tile)
    VW = cv.width / T; VH = cv.height / T;
    { const sc = cv.width / Math.max(1, r.width), c = S.hudCss; S.hudBox = c ? { left: c.left * sc, bottom: c.bottom * sc } : null; }   // (0.0.164)
  }
  // (each kind of ground a few tiles' worth of texture, made once for the tile's size: specks, layers, cracks, bricks, planks)
  const texCache = new Map();
  function tex(kind, v) {
    const key = kind * 8 + v + (LINE ? 100000 : 0); let t = texCache.get(key); if (t) return t;
    t = newCanvas(T, T); const c = t.getContext("2d");
    if (LINE) { c.fillStyle = "#fff"; c.fillRect(0, 0, T, T); texCache.set(key, t); return t; }
    // (2026-12-01; Matthew: "do those other things you said to get to 100%") painted by Hazel when the bits are, Bits.hz's tex, into the
    // bits' own picture buffer (this runs inside the ground's and walls' replays), the same die thrown the same way
    { const base = kind === 100 ? 0x4a2f1d : kind === 101 ? 0xe8dcc4 : kind === 102 ? 0x8a5a33 : kind === 103 ? 0x6b6258 : kind === 104 ? 0x3c3a3a : COLOR[kind] ? parseInt(COLOR[kind].slice(1), 16) : -1;
      if (base >= 0 && BTH.mode !== "js" && BTH.fn && typeof BTH.fn.tex === "function") { const P = BTH.pic || (BTH.pic = { buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0 });
        hzPaint(c, P, () => BTH.fn.tex(kind, v, T, base, P.buf, P.at)); texCache.set(key, t); return t; } }
    let r = 1 + kind * 7 + v * 131; const R = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    const base = kind === 100 ? "#4a2f1d" : kind === 101 ? "#e8dcc4" : kind === 102 ? "#8a5a33" : kind === 103 ? "#6b6258" : kind === 104 ? "#3c3a3a" : COLOR[kind];
    c.fillStyle = base; c.fillRect(0, 0, T, T);
    const speck = (n, col, s) => { c.fillStyle = col; for (let k = 0; k < n; k++) c.fillRect(Math.floor(R() * T), Math.floor(R() * T), s, s); };
    const u = Math.max(1, Math.round(T / 16));
    if (kind === SOIL) { speck(14, "rgba(0,0,0,0.18)", 2 * u); speck(8, "rgba(255,230,190,0.15)", u); }
    else if (kind === CLAY) { c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(0, T * 0.3, T, u); c.fillRect(0, T * 0.72, T, u); speck(6, "rgba(0,0,0,0.12)", u); }
    else if (kind === SAND) { for (let k = 0; k < 16; k++) { c.fillStyle = ["#a88b5a", "#d9c08a", "#8d7a63", "#c7ad7a"][k % 4]; c.beginPath(); c.arc(R() * T, R() * T, (0.5 + R() * 1.6) * u, 0, 7); c.fill(); } }
    else if (kind === SSTONE) { c.fillStyle = "rgba(120,60,30,0.25)"; for (let y = (v * 3) % 5; y < T; y += Math.round(T / 4)) c.fillRect(0, y, T, u); speck(10, "rgba(255,230,200,0.18)", u); }
    else if (kind === SHALE) { c.fillStyle = "rgba(0,0,0,0.25)"; for (let y = v; y < T; y += Math.round(T / 6)) c.fillRect(0, y, T, u); speck(6, "rgba(255,255,255,0.08)", u); }
    else if (kind === LIME) { speck(10, "rgba(0,0,0,0.1)", u); c.strokeStyle = "rgba(90,80,60,0.35)"; c.lineWidth = u; c.beginPath(); c.arc(T * (0.3 + 0.4 * R()), T * (0.3 + 0.4 * R()), T * 0.12, 0.3, 5.5); c.stroke(); }
    else if (kind === GRANITE) { for (let k = 0; k < 18; k++) { c.fillStyle = ["#5c5658", "#c9c2bd", "#b07a7a", "#3e3a3c"][k % 4]; c.fillRect(R() * T, R() * T, 2 * u, 2 * u); } }
    else if (kind === MASON) { c.fillStyle = "rgba(60,50,40,0.55)"; const hh = T / 2; c.fillRect(0, hh - u / 2, T, u); c.fillRect(0, 0, T, u / 2);
      c.fillRect((v % 2 ? T * 0.5 : T * 0.2), 0, u, hh); c.fillRect((v % 2 ? T * 0.15 : T * 0.7), hh, u, hh); speck(5, "rgba(255,255,255,0.1)", u); }
    else if (kind === TIMBER) { c.fillStyle = "rgba(60,30,10,0.45)"; c.fillRect(0, T / 2, T, u); c.fillRect((v * 0.3 % 1) * T, 0, u, T / 2); c.fillStyle = "rgba(255,220,170,0.15)"; c.fillRect(0, 0, T, u); }
    else if (kind === 100) { speck(12, "rgba(0,0,0,0.25)", 2 * u); speck(6, "rgba(255,220,180,0.08)", u); }   // (dug: the earth behind a tunnel)
    else if (kind === 101) { speck(8, "rgba(120,100,70,0.12)", u); }   // (plaster)
    else if (kind === 102) { c.fillStyle = "rgba(50,25,10,0.4)"; for (let x = 0; x < T; x += Math.round(T / 3)) c.fillRect(x, 0, u, T); }   // (wood paneling)
    else if (kind === 103) { c.fillStyle = "rgba(30,25,20,0.45)"; c.fillRect(0, T / 2, T, u); c.fillRect(T / 2, 0, u, T / 2); c.fillRect(T / 5, T / 2, u, T / 2); }   // (the stair's stones)
    else if (kind === 104) { speck(14, "rgba(255,255,255,0.06)", 2 * u); }   // (a cave)
    texCache.set(key, t); return t;
  }
  const GEMS = ["", "#ef4444", "#22c55e", "#3b82f6", "#a855f7", "#f59e0b"];
  // (Gnome dig's earth, darker deeper: its four bands, and deeper still; each other kind of ground its own hue toward them, and
  // darker with the depth too)
  const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mixRGB = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
  const BANDS = [[0, "#a16207"], [6, "#92400e"], [14, "#7c2d12"], [26, "#5b2112"], [50, "#40170e"], [90, "#2a100a"]].map(([d, h]) => [d, hexRGB(h)]);
  const bandAt = d => { d = Math.max(0, d); for (let k = 1; k < BANDS.length; k++) if (d <= BANDS[k][0]) { const [d0, a] = BANDS[k - 1], [d1, b] = BANDS[k]; return mixRGB(a, b, (d - d0) / (d1 - d0)); } return BANDS[BANDS.length - 1][1]; };
  const HUE = { [CLAY]: "#9a4a2c", [SAND]: "#bf9050", [SSTONE]: "#b8662c", [SHALE]: "#5e4a3e", [LIME]: "#b9ae94", [GRANITE]: "#77706f" };
  const colCache = new Map(), rgbOf = a => `rgb(${a[0]},${a[1]},${a[2]})`;
  function groundCol(m, d) { const k = m * 256 + Math.max(0, Math.min(255, d)); let v = colCache.get(k); if (v) return v;
    const band = bandAt(d); v = rgbOf(m === SOIL ? band : mixRGB(mixRGB(hexRGB(HUE[m]), band, 0.3), [20, 10, 5], Math.min(0.5, Math.max(0, d) / 110))); colCache.set(k, v); return v; }
  const backCol = d => { const k = 100000 + Math.max(0, Math.min(255, d)); let v = colCache.get(k); if (!v) { v = rgbOf(mixRGB(bandAt(d), [20, 10, 5], 0.62)); colCache.set(k, v); } return v; };
  // (layers the size of the picture, for the roots and the threads, laid on at once, so that overlaps do not darken)
  const layerCv = [document.createElement("canvas"), document.createElement("canvas")];
  function layer(k, camX, camY) { const L = layerCv[k]; if (L.width !== cv.width || L.height !== cv.height) { L.width = cv.width; L.height = cv.height; }
    const c = L.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, L.width, L.height); c.setTransform(1, 0, 0, 1, -camX * T, -camY * T); return c; }
  // (the lines of each set, thinnest first, in as few strokes as their widths allow; mirrored about their tree, and a little
  // lower, for the roots seen behind a tunnel's back wall)
  function strokeLines(c, sets, col, wMul, dx, dy, minW, mirror, s, fixedW = 0) {
    c.strokeStyle = col; c.lineCap = "round";
    for (const R of sets) { const L = R.lines; let cur = -1;
      for (let k = 0; k < L.length; k += 5) { const w = L[k + 4]; if (w < minW) continue;
        const q = fixedW ? Math.max(0.8, fixedW * s / 100) : Math.max(1, Math.round(w / 100 * s * wMul * 2) / 2);
        if (q !== cur) { if (cur >= 0) c.stroke(); c.lineWidth = q; c.beginPath(); cur = q; }
        let x0 = L[k], y0 = L[k + 1], x1 = L[k + 2], y1 = L[k + 3]; if (mirror) { x0 = 2 * R.tx - x0; x1 = 2 * R.tx - x1; y0 += 45; y1 += 45; }
        c.moveTo(x0 / 100 * s + dx, y0 / 100 * s + dy); c.lineTo(x1 / 100 * s + dx, y1 / 100 * s + dy); }
      if (cur >= 0) c.stroke(); }
  }
  // (Gnome dig's drawWorks: a ladder, its two rails and four rungs, against a cribbing post each side; a timber set: a post
  // either side, a cap under the earth above, a sill on the earth below, their joints pegged)
  function drawWorks(c0, c1, r0, r1, u) {
    const c = ctx, dug = (k, r) => inside(k, r) && mat[at(k, r)] === AIR;
    const plank = (x, y, w2, h2, col, edge) => { c.fillStyle = col; c.fillRect(x, y, w2, h2); c.fillStyle = edge; c.fillRect(x, y + h2 * 0.72, w2, h2 * 0.28); };
    for (const [i, kind] of S.works) {
      const k = i % WW, r = Math.floor(i / WW); if (k < c0 || k > c1 || r < r0 || r > r1 || mat[i] !== AIR) continue;
      const x = k * u, y = r * u;
      if (kind === "ladder") {
        for (const px of [0.02, 0.9]) plank(x + px * u, y - 0.5, u * 0.08, u + 1, "#8f6233", "#5f3d1c");
        for (const rx of [0.24, 0.7]) plank(x + rx * u, y - 0.5, u * 0.07, u + 1, "#b07d45", "#8a5c2e");
        for (let j = 0; j < 4; j++) { const ry = y + (j + 0.4) * u / 4; plank(x + 0.24 * u, ry, u * 0.53, u * 0.055, "#c48f55", "#8a5c2e"); }
      } else {
        for (const px of [0.06, 0.86]) plank(x + px * u, y + u * 0.06, u * 0.08, u * 0.9, "#9a6a37", "#6e4721");
        if (!dug(k, r - 1)) plank(x - 0.5, y + u * 0.02, u + 1, u * 0.1, "#a8743e", "#6e4721");
        if (!dug(k, r + 1)) plank(x - 0.5, y + u * 0.9, u + 1, u * 0.08, "#8f6233", "#5f3d1c");
        c.strokeStyle = "rgba(110, 71, 33, 0.85)"; c.lineWidth = u * 0.035; c.beginPath(); c.moveTo(x + u * 0.12, y + u * 0.14); c.lineTo(x + u * 0.3, y + u * 0.12); c.moveTo(x + u * 0.88, y + u * 0.14); c.lineTo(x + u * 0.7, y + u * 0.12); c.stroke();
      }
    }
  }
  // (a dug tile's shaded edges, made once for the tile's size)
  let edgeSet = null;
  function edges() {
    if (edgeSet && edgeSet.T === T) return edgeSet;
    if (edgeSet) { dropCanvas(edgeSet.top); dropCanvas(edgeSet.left); dropCanvas(edgeSet.right); }
    const mk = (w, h, x0, y0, x1, y1, a) => { const c = newCanvas(w, h), g = c.getContext("2d");
      // (2026-12-01: painted by Hazel when the bits are, Bits.hz's edge)
      if (!LINE && BTH.mode !== "js" && BTH.fn && typeof BTH.fn.edge === "function") { const P = BTH.pic || (BTH.pic = { buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0 }); hzPaint(g, P, () => BTH.fn.edge(c.width, c.height, x0, y0, x1, y1, Math.round(a * 1000), P.buf, P.at)); return c; }
      const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(8,4,2,${a})`); gr.addColorStop(1, "rgba(8,4,2,0)"); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); return c; };
    edgeSet = { T, top: mk(T + 0.5, T * 0.34, 0, 0, 0, T * 0.34, 0.55), left: mk(T * 0.16, T + 0.5, 0, 0, T * 0.16, 0, 0.35), right: mk(T * 0.16 + 0.5, T + 0.5, T * 0.16, 0, 0, 0, 0.35) };
    return edgeSet;
  }
  // (each tree's roots and each mushroom's threads, grown in Hazel as they come near the view, a few a frame; the roots tell the
  // water where to go faster)
  function ensureRoots(x0, x1) {
    const h = H(); if (!h || !h.roots || !(S.built && S.built.compiled)) return;
    let n = 0;
    for (const t of S.rootPlan) { if (t.done || t.x < x0 || t.x > x1) continue; if (n++ >= 3) break; t.done = true; rootSet(h, t, true); }
  }
  // (one tree's roots, or a mushroom's threads, from Hazel: their lines to draw, and, growing, the water's quicker way down them in
  // the tiles they cross; a saved world loaded has those tiles already (0.0.101), so its roots are only drawn again)
  function rootSet(h, t, grow) {
    { const lines = t.kind === "shroom" ? h.threads(t.x * 100 + 50, t.row, t.seed) : h.roots(t.x * 100 + 50, t.row, t.k, t.seed);
      lines.sort((a, b) => a.w - b.w);
      const L = new Float32Array(lines.length * 5); let lo = t.x, hi = t.x;
      lines.forEach((l, i) => { L[i * 5] = l.x0; L[i * 5 + 1] = l.y0; L[i * 5 + 2] = l.x1; L[i * 5 + 3] = l.y1; L[i * 5 + 4] = l.w; lo = Math.min(lo, l.x0 / 100, l.x1 / 100); hi = Math.max(hi, l.x0 / 100, l.x1 / 100);
        if (grow && t.kind !== "shroom") for (let q = 0; q <= 2; q++) { const c = Math.floor((l.x0 + (l.x1 - l.x0) * q / 2) / 100), r = Math.floor((l.y0 + (l.y1 - l.y0) * q / 2) / 100);
          if (inside(c, r) && PORES[mat[at(c, r)]] > 0) root[at(c, r)] = Math.min(3, root[at(c, r)] + (l.w >= 10 ? 2 : 1)); } });
      (t.kind === "shroom" ? S.threadSets : S.rootSets).push({ tx: t.x * 100 + 50, x0: Math.floor(lo) - 1, x1: Math.ceil(hi) + 1, lines: L }); dirtyRootsX(Math.floor(lo) - 1, Math.ceil(hi) + 1); }
  }
  // (Matthew: "it seems like there are performance challenges now with gnome world") The roots and threads, drawn once into
  // pictures of the world twelve tiles square, at up to 48 pixels a tile, and drawn again only where they change: they were
  // stroked again every frame, every line of every root in view, three times over the ground and three more in the tunnels, 40
  // to 90 ms a frame. Each square has the roots over its ground (the dark roots and their lighter edge, laid on at 0.3, the
  // threads at 0.4, kept to its ground's tiles, a slope's to under its diagonal), and, where it has tunnels, the roots seen
  // behind their back walls and the roots across them, in front of the gnome, kept to the tunnels. A square is drawn again when
  // a tile in it is dug, or when roots grow into it (ensureRoots, as the gnome goes)
  const RCH = 12, rootChunks = new Map();
  const dirtyRootsAt = (c, r) => { const ch = rootChunks.get(Math.floor(c / RCH) + "," + Math.floor(r / RCH)); if (ch) ch.dirty = true; };
  const dirtyRootsX = (x0, x1) => { for (const [k, ch] of rootChunks) { const cx = +k.split(",")[0]; if ((cx + 1) * RCH >= x0 && cx * RCH <= x1) ch.dirty = true; } };
  function dropChunk(ch) { if (!ch) return; dropCanvas(ch.ground); dropCanvas(ch.back); dropCanvas(ch.front); ch.ground = ch.back = ch.front = null; }
  const NO_ROOTS = { ground: null, back: null, front: null };
  function rootChunk(cx, cy) {
    const k = cx + "," + cy, res = Math.min(T, TCAP); let ch = rootChunks.get(k);
    if (ch && ch.res === res && !ch.dirty) { rootChunks.delete(k); rootChunks.set(k, ch); return ch; }
    // (^ticket(902)) a patch whose tiles were dug is painted again a quarter of a second after its last painting at the soonest
    // (the gnome digging, in the speed run every frame, had it painted every frame), and over the frame's budget, later
    if (ch && PAINT.on && ((ch.res === res && ch.dirty && performance.now() - (ch.at || 0) < 250) || !paintOK())) { if (!paintOK()) PAINT.put++; return ch; }
    if (!ch && !paintOK()) { PAINT.put++; return NO_ROOTS; }
    const pt0 = performance.now();
    const x0 = cx * RCH, y0 = cy * RCH, W = Math.ceil(RCH * res), sets = S.rootSets.filter(R => R.x1 >= x0 - 1 && R.x0 <= x0 + RCH + 1), tsets = S.threadSets.filter(R => R.x1 >= x0 - 1 && R.x0 <= x0 + RCH + 1);
    if (ch) dropChunk(ch);
    // (2026-12-01; Matthew: "do those other things you said to get to 100%") painted by Hazel when the bits are, Bits.hz's roots: it
    // writes every call for the four pictures (67 picks one, 68 clears, 69 lays one on another, 70 a shifted transform) and answers
    // whether any tile is dug; the page makes the pictures that needs and replays. The lines handed over in rows of six (x0, y0,
    // x1, y1, width, the tree's middle), a width of -1 ending each set
    if (!LINE && BTH.mode !== "js" && BTH.fn && typeof BTH.fn.roots === "function") {
      const pack = list => { let n = 0; for (const R of list) n += R.lines.length / 5 + 1; const L = new Float32Array(n * 6); let j = 0;
        for (const R of list) { const A = R.lines; for (let k = 0; k < A.length; k += 5, j += 6) { L[j] = A[k]; L[j + 1] = A[k + 1]; L[j + 2] = A[k + 2]; L[j + 3] = A[k + 3]; L[j + 4] = A[k + 4]; L[j + 5] = R.tx; } L[j + 4] = -1; j += 6; }
        return [L, n]; };
      const [ls, ns] = pack(sets), [ts, nt] = pack(tsets), P = BTH.roots || (BTH.roots = { buf: new Float32Array(1 << 14), at: new Int32Array(1), st: new Float32Array(3) }); let any = false;
      for (;;) { P.at[0] = 0; try { any = BTH.fn.roots({ x0, y0, rch: RCH, res, w: W, ww: WW, wh: WH, ns, nt }, ls, ts, mat, bg, shape, P.st, P.buf, P.at); }
        catch (e) { if (e && e.$invalid === "IndexOutOfBounds" && P.buf.length < 1 << 26) { P.buf = new Float32Array(P.buf.length * 2); continue; } throw e; } break; }
      const mk = () => newCanvas(W, W), tmp = mk(), ground = mk(), back = any ? mk() : null, front = any ? mk() : null, k0 = ctx;
      REPLAY_CVS = [tmp, ground, back, front]; try { replayCalls(P.buf, P.at[0]); } finally { ctx = k0; REPLAY_CVS = []; }
      dropCanvas(tmp);
      ch = { res, ground, back, front, dirty: false, at: performance.now() }; rootChunks.set(k, ch);
      while (rootChunks.size > (IOS ? 10 : 30)) { const q = rootChunks.keys().next().value; dropChunk(rootChunks.get(q)); rootChunks.delete(q); }
      PAINT.ms += performance.now() - pt0;
      return ch; }
    const mk = () => newCanvas(W, W), tmp = mk(), tg = tmp.getContext("2d");
    const pass = fn => { tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, W, W); tg.setTransform(1, 0, 0, 1, -x0 * res, -y0 * res); fn(tg); };
    const mask = (g, keep) => { g.globalCompositeOperation = "destination-in"; g.fillStyle = "#000"; g.beginPath();
      for (let r = y0; r < y0 + RCH; r++) for (let c = x0; c < x0 + RCH; c++) { if (!inside(c, r) || !keep(at(c, r))) continue; const X = (c - x0) * res, Y = (r - y0) * res, sk = shape[at(c, r)];
        if (sk === 1) { g.moveTo(X, Y + res + 0.5); g.lineTo(X + res + 0.5, Y); g.lineTo(X + res + 0.5, Y + res + 0.5); g.closePath(); }
        else if (sk === 2) { g.moveTo(X, Y); g.lineTo(X + res + 0.5, Y + res + 0.5); g.lineTo(X, Y + res + 0.5); g.closePath(); } else g.rect(X, Y, res + 0.5, res + 0.5); }
      g.fill(); g.globalCompositeOperation = "source-over"; };
    const ground = mk(), gg = ground.getContext("2d");
    pass(t => { strokeLines(t, sets, "#24120a", 1, 0, 0, 0, false, res); strokeLines(t, sets, "#3d2414", 0.35, -1, -1, 9, false, res); }); gg.globalAlpha = 0.3; gg.drawImage(tmp, 0, 0);
    pass(t => strokeLines(t, tsets, "#fafaf5", 1, 0, 0, 0, false, res, 3)); gg.globalAlpha = 0.4; gg.drawImage(tmp, 0, 0); gg.globalAlpha = 1;
    mask(gg, i => mat[i] >= SOIL && mat[i] <= GRANITE);
    let back = null, front = null; const dug = i => mat[i] === AIR && bg[i] === B_DUG;
    let any = false; for (let r = y0; r < y0 + RCH && !any; r++) for (let c = x0; c < x0 + RCH; c++) if (inside(c, r) && dug(at(c, r))) { any = true; break; }
    if (any) { back = mk(); const bgc = back.getContext("2d");
      pass(t => strokeLines(t, sets, "#24120a", 1, 0, 0, 0, true, res)); bgc.globalAlpha = 0.42; bgc.drawImage(tmp, 0, 0);
      pass(t => strokeLines(t, sets, "#b08a63", 1, 0, 0, 0, false, res)); bgc.globalAlpha = 0.2; bgc.drawImage(tmp, 0, 0);
      pass(t => strokeLines(t, tsets, "#fafaf5", 1, 0, 0, 0, false, res, 3)); bgc.globalAlpha = 0.14; bgc.drawImage(tmp, 0, 0); bgc.globalAlpha = 1; mask(bgc, dug);
      front = mk(); const fg = front.getContext("2d"); fg.setTransform(1, 0, 0, 1, -x0 * res, -y0 * res);
      strokeLines(fg, sets, "rgba(5,2,1,0.45)", 1.05, res * 0.05, res * 0.07, 5, false, res); strokeLines(fg, sets, "#5b3a22", 1, 0, 0, 5, false, res); strokeLines(fg, sets, "#8a6440", 0.35, -res * 0.012, -res * 0.012, 5, false, res);
      fg.setTransform(1, 0, 0, 1, 0, 0); mask(fg, dug); }
    dropCanvas(tmp);
    ch = { res, ground, back, front, dirty: false, at: performance.now() }; rootChunks.set(k, ch);
    while (rootChunks.size > (IOS ? 10 : 30)) { const k0 = rootChunks.keys().next().value; dropChunk(rootChunks.get(k0)); rootChunks.delete(k0); }
    PAINT.ms += performance.now() - pt0;
    return ch;
  }
  function drawRootChunks(c0, c1, r0, r1, s, which) {
    if (LINE) return;
    for (let cy = Math.floor(r0 / RCH); cy <= Math.floor(r1 / RCH); cy++) for (let cx = Math.floor(c0 / RCH); cx <= Math.floor(c1 / RCH); cx++) {
      const ch = rootChunk(cx, cy), img = ch[which]; if (img) ctx.drawImage(img, cx * RCH * s, cy * RCH * s, RCH * s, RCH * s); }
  }
  // (Matthew: "let's add a gnome picker --- the user can choose which main char they want: gnome dad (current choice), gnome mom,
  // gnome girl, gnome boy") who the player is, each one's look: the cap, the clothes, the hair, and size (the children four
  // fifths as tall, standing on the same ground; Matthew: "the girl's clothing is black and magenta -- with stylized hat with
  // those two themes": her dress black, her apron and cuffs magenta, her cap magenta striped in black round the cone, its brim
  // black); dad's white beard and moustache; mom's auburn braids over her shoulders, her
  // dress and apron; the girl's brunette pigtails and freckles, her dress and apron; the boy's sandy-blond fringe and freckles (Matthew: "let's make
  // the girl brunette and the boy sandy-blond"; "boy has long hair too, but not in braides; as a pony tail": his hair drawn
  // back from the fringe and tied at the nape, the tail down his back, swinging as he runs)
  const HEROES = {
    dad: { name: "Gnome dad", size: 1, cap: "#dc2626", capDk: "#b91c1c", brim: "#a51c1c", coat: "#5ba3d6", coatDk: "#4386b8", cuff: "#3f7fae", legFar: "#3a6f99", hair: "#f1f5f9", hair2: "#e5e7eb", hairDk: "#cbd5e1", brow: "#f8fafc", nose: 2.9, beard: true },
    mom: { name: "Gnome mom", size: 0.95, cap: "#4f7d2e", capDk: "#3f6824", brim: "#33561c", coat: "#a3557a", coatDk: "#874262", cuff: "#733654", legFar: "#5b3a4c", hair: "#b0703c", hair2: "#9a5e30", hairDk: "#7a4520", brow: "#7a4520", nose: 2.3, dress: true, apron: "#f4ecd8", braids: true, lashes: true },
    girl: { name: "Gnome girl", size: 0.8, cap: "#e0287f", capDk: "#b81d66", brim: "#1c181e", stripe: "#1c181e", coat: "#2a2430", coatDk: "#1a161e", cuff: "#d6247a", legFar: "#141016", hair: "#6e4326", hair2: "#5c351c", hairDk: "#3f2412", brow: "#4a2c16", nose: 2.0, dress: true, apron: "#e0287f", pigtails: true, lashes: true, freckles: true },
    boy: { name: "Gnome boy", size: 0.8, cap: "#2f6db5", capDk: "#245a96", brim: "#1e4c80", coat: "#4f9a3a", coatDk: "#3f7f2e", cuff: "#356b27", legFar: "#2f5f25", hair: "#d9b46c", hair2: "#c49d58", hairDk: "#94743a", brow: "#a08048", nose: 2.0, fringe: true, ponytail: true, freckles: true },
  };
  const heroLook = who => HEROES[who || S.hero] || HEROES.dad;
  // (the gnome, Gnome dig's own, copied from dig/app.js: its cap, beard and lantern; and, for the water, a swimmer's arms and a tilt)
  const loverAt = () => {};
  // (0.0.116; N: "an animal tail, like in mario 3, except it's a orange/red/yellow stripped cat tail, not a raccoon tail") the
  // cat tail, in a gnome's units: from (x0, y0) out the way dir and up, curling at its end, in bands of orange, red and yellow,
  // thicker at the root; turned at its root by wag (radians)
  const TAIL_BANDS = ["#f97316", "#dc2626", "#facc15"];
  function catTail(c, x0, y0, dir, wag) {
    c.save(); c.translate(x0, y0); c.rotate(dir * wag);
    const P = [[0, 0], [dir * 11, 5], [dir * 21, -3], [dir * 18, -17]], at = t => { const m = 1 - t; return [0, 1].map(k => m * m * m * P[0][k] + 3 * m * m * t * P[1][k] + 3 * m * t * t * P[2][k] + t * t * t * P[3][k]); };
    c.lineCap = "round"; const n = 12;
    for (let i = 0; i < n; i++) { const [ax, ay] = at(i / n), [bx, by] = at((i + 1) / n); c.strokeStyle = "rgba(60, 20, 0, 0.55)"; c.lineWidth = 6.4 - i * 0.26; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
    for (let i = 0; i < n; i++) { const [ax, ay] = at(i / n), [bx, by] = at((i + 1) / n); c.strokeStyle = i === n - 1 ? "#fef3c7" : TAIL_BANDS[i % 3]; c.lineWidth = 5 - i * 0.24; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
    c.lineCap = "butt"; c.restore();
  }
  const tailWag = now => { const T = S.tail; if (!T) return 0; const flap = now - (T.wagAt || -1e9) < 260;
    return flap ? Math.sin(now / 32) * 0.85 : T.fly > 0 ? Math.sin(now / 90) * 0.35 : T.meter >= 50 ? Math.sin(now / 55) * 0.2 : Math.sin(now / 420) * 0.12; };
  function gnomeJS(c, x, y, u, d, ready, moving, now, diving, loves, lamp = true, cheer = false, pose = null, who = null) {
    if (cheer) { d = 2; moving = false; }
    const L = heroLook(who);
    const back = d === 0, flip = d === 3 ? -1 : 1, side = d === 1 || d === 3, step = moving ? Math.sin(now / 70) : 0;
    const bob = cheer ? -Math.abs(Math.sin(now / 150)) * 6 : moving ? -Math.abs(step) * 1.4 : 0, wave = cheer ? Math.sin(now / 110) * 2.5 : 0;
    c.save(); c.translate(x, y); c.scale(flip * u / 40, u / 40); c.translate(0, bob);
    if (L.size !== 1) { c.translate(0, 19); c.scale(L.size, L.size); c.translate(0, -19); }   // (smaller, the feet where they were)
    // (Gnome world: swimming along, he lies forward into the stroke, turned about his hips, his head up out of the water)
    if (pose && pose.swim && pose.stroke) { c.translate(0, 6); c.rotate(1.0); c.translate(0, -6); }
    const E = (cx, cy, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(cx, cy, rx, ry, rot, 0, 7); c.fill(); };
    if (!pose) E(0, 19 - bob, 13, 3.4, "rgba(0, 0, 0, 0.32)");   // (his shadow)
    if (!who && S.tail && S.tail.on) catTail(c, 4, 9, 1, tailWag(now));   // (0.0.116: the cat tail, out to one side and up, behind him)
    const tail = (x0, y0, x1, y1, w, sw) => { const mx = (x0 + x1) / 2 + sw, my = (y0 + y1) / 2; c.fillStyle = L.hair2; c.beginPath(); c.moveTo(x0 - w, y0); c.quadraticCurveTo(mx - w * 1.1, my, x1, y1); c.quadraticCurveTo(mx + w * 1.1, my, x0 + w, y0); c.closePath(); c.fill();
      c.strokeStyle = L.hairDk; c.lineWidth = 0.5; c.beginPath(); for (const k of [-0.5, 0, 0.5]) { c.moveTo(x0 + k * w, y0 + 0.5); c.quadraticCurveTo(mx + k * w * 0.8, my, x1 + k * 0.4, y1 - 1); } c.stroke(); };
    if (L.ponytail && !back) tail(side ? 6.5 : 7, -10, side ? 10.5 : 9.5, 3.5, 2.6, 1.5);   // (the boy's ponytail, behind him, showing past his shoulder)
    const shod = !who && kitHas(S.g, "shoes");   // (0.0.109: the hero in the running shoes, red, white-soled, a white stripe)
    const finned = !who && kitHas(S.g, "flippers") && (S.g.swim || S.g.under);   // (0.0.114: the swim flippers, seen only in the water)
    for (const s2 of [-1, 1]) {   // (boots, a step at a time, with fur at the top)
      const lift = s2 * step > 0 ? -2 * Math.abs(step) : 0, bx = s2 * 6 - 4 + (s2 > 0 ? 1 : -1);
      c.fillStyle = shod ? "#dc2626" : "#5a3a22"; c.beginPath(); c.roundRect(bx, 13 + lift, 9, 6, 2.5); c.fill();
      c.fillStyle = shod ? "#f8fafc" : "#7a5636"; c.beginPath(); c.roundRect(s2 * 6 - 4, 11.5 + lift, 8, 3, 1.5); c.fill();
      if (shod) { c.beginPath(); c.roundRect(bx - 0.3, 17.3 + lift, 9.6, 1.9, 0.9); c.fill(); c.fillRect(bx + 2.2, 15 + lift, 4.6, 1); }
      if (finned) { c.fillStyle = "#14b8a6"; c.beginPath(); c.moveTo(bx - 0.5, 16.5 + lift); c.lineTo(bx + 9.5, 16.5 + lift); c.lineTo(bx + 13, 25 + lift); c.quadraticCurveTo(bx + 4.5, 27 + lift, bx - 4, 25 + lift); c.closePath(); c.fill();
        c.strokeStyle = "rgba(255, 255, 255, 0.55)"; c.lineWidth = 0.7; c.beginPath(); for (const k of [-0.6, 0, 0.6]) { c.moveTo(bx + 4.5, 17.5 + lift); c.lineTo(bx + 4.5 + k * 8, 25.5 + lift); } c.stroke(); }
    }
    const tank = () => { c.fillStyle = "#facc15"; c.beginPath(); c.roundRect(back ? -5 : -15, -7, back ? 10 : 7, 17, 3.5); c.fill();
      c.fillStyle = "#a16207"; c.fillRect(back ? -1.5 : -13, -9.5, 3, 3); };
    if (diving && !back) tank();   // (0.0.68: the diving gear on, its air tank on his back, behind him, or, his back to us, on it)
    // (the tunic, its sleeves and the belt; or the dress, longer and fuller, its apron over the front tied at the waist)
    const hem = L.dress ? 16 : 13, flare = L.dress ? 13.5 : 12;
    c.fillStyle = L.coat; c.beginPath(); c.moveTo(-9, -3); c.lineTo(9, -3); c.lineTo(flare, hem); c.quadraticCurveTo(0, hem + 2, -flare, hem); c.closePath(); c.fill();
    c.fillStyle = L.coatDk; c.beginPath(); c.moveTo(3, -3); c.lineTo(9, -3); c.lineTo(flare, hem); c.quadraticCurveTo(7, hem + 1.3, 4, hem + 1.5); c.closePath(); c.fill();
    if (!L.dress) { c.fillStyle = "#5c3a1a"; c.fillRect(-11.5, 4.6, 23, 5); }
    else if (!back) { c.fillStyle = L.apron; c.beginPath(); c.moveTo(-6.5, 3); c.lineTo(6.5, 3); c.quadraticCurveTo(8.5, 10, 7.5, hem - 0.5); c.quadraticCurveTo(0, hem + 1.2, -7.5, hem - 0.5); c.quadraticCurveTo(-8.5, 10, -6.5, 3); c.fill();
      c.strokeStyle = "rgba(120,90,60,0.35)"; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-3, 6); c.quadraticCurveTo(-3.5, 10, -3.2, hem - 1); c.moveTo(2.5, 6); c.quadraticCurveTo(3, 10, 2.8, hem - 1); c.stroke();
      c.fillStyle = L.apron; c.fillRect(-10, 2.4, 20, 2.2); c.fillStyle = "rgba(120,90,60,0.25)"; c.fillRect(-10, 4.2, 20, 0.5); }
    else { c.fillStyle = L.apron; c.fillRect(-10, 2.4, 20, 2.2); E(0, 3.5, 2.2, 1.6, L.apron); E(-2.6, 6, 1, 2.6, L.apron, 0.3); E(2.6, 6, 1, 2.6, L.apron, -0.3); }   // (the apron's bow, at the back)
    if (diving && back) tank();
    if (!back && !L.dress) { c.fillStyle = "#d9a93a"; c.beginPath(); c.roundRect(-3.6, 3.9, 7.2, 6.4, 1.2); c.fill(); c.fillStyle = "#5c3a1a"; c.fillRect(-1.8, 5.6, 3.6, 3); c.fillStyle = "#f2d27a"; c.fillRect(-3.2, 4.2, 6.4, 0.9); }
    let lx = cheer ? 15 : side ? 14 : 13, ly = cheer ? -19 - wave : side ? 2 : 5;   // (the lantern's hand)
    let hx = cheer ? -14 : -11, hy = cheer ? -16 + wave : 8;
    // (Gnome world, after Messed Up Dress Up's swimmers: swimming along, the arms windmill half a turn apart, the front crawl;
    // treading at the surface, the lantern held up out of the water, the other hand sculling)
    if (pose && pose.swim) { const a = pose.t / 170;
      if (pose.stroke) { lx = 10 + 13 * Math.cos(a); ly = -1 + 13 * Math.sin(a); hx = -6 + 13 * Math.cos(a + Math.PI); hy = -1 + 13 * Math.sin(a + Math.PI); }
      else { lx = 13; ly = -16; hx = -13 + 2.5 * Math.sin(a * 2); hy = 3 + 1.5 * Math.cos(a * 2); } }   // (the other hand)
    c.strokeStyle = L.coat; c.lineWidth = 4.5; c.lineCap = "round";
    c.beginPath(); c.moveTo(-8, -1); c.lineTo(hx, hy - 1); c.moveTo(8, -1); c.lineTo(lx - 2, ly); c.stroke();
    // (Matthew: "realistic hands, with indications of fingers") each hand at a cuff of the sleeve, darker: a palm, four fingers curled
    // (the lines between them), a thumb; the lantern's hand closed round its handle, drawn after it, below
    const cuff = (x0, y0, s2) => { E(x0, y0, 2.9, 1.7, L.cuff, s2 * 0.6); c.strokeStyle = "rgba(0,0,0,0.18)"; c.lineWidth = 0.4; c.beginPath(); c.ellipse(x0, y0, 2.9, 1.7, s2 * 0.6, 0.2, Math.PI - 0.2); c.stroke(); };
    const hand = (x0, y0, s2) => { E(x0, y0, 2.5, 2.3, "#f2c9a0"); E(x0 + s2 * 1.7, y0 - 1.1, 1.05, 1.45, "#ebbd93", s2 * -0.6);
      c.strokeStyle = "#c98f6c"; c.lineWidth = 0.42; c.lineCap = "round"; c.beginPath(); for (const k of [-0.8, 0.1, 1.0]) { c.moveTo(x0 - s2 * 2.1, y0 + k); c.quadraticCurveTo(x0 - s2 * 0.8, y0 + k + 0.35, x0 + s2 * 0.7, y0 + k * 1.05 + 0.25); } c.stroke(); c.lineCap = "butt"; };
    cuff(hx + 0.9, hy - 1.6, -1); hand(hx, hy, -1); cuff(lx - 2.6, ly - 1.0, 1);
    if (loves && !back) { c.save(); c.translate(hx - 1, hy + 1); loverAt(c, 0, 0, 26, now, false); c.restore(); }   // (0.0.71: the love shooter in his other hand)
    // (the lantern: a handle, a dark frame, its glass lit when it is ready; 0.0.73: only once he has it)
    if (lamp) {
      if (ready) { const gl = c.createRadialGradient(lx + 1, ly + 7, 0, lx + 1, ly + 7, 12); gl.addColorStop(0, "rgba(254, 240, 138, 0.75)"); gl.addColorStop(1, "rgba(254, 240, 138, 0)"); c.fillStyle = gl; c.beginPath(); c.arc(lx + 1, ly + 7, 12, 0, 7); c.fill(); }
    // (Matthew: "detailed lantern") its ring handle; a little roof and a knob on it; four posts and a crossbar round two panes of
    // glass, lit; inside, the flame on its wick; a base plate under it all
    { const cx = lx + 1, tp = ly + 3, dk = "#262626";
      c.strokeStyle = dk; c.lineWidth = 0.9; c.beginPath(); c.moveTo(cx - 2.4, tp + 0.6); c.quadraticCurveTo(cx - 2.2, tp - 3.4, cx, tp - 3.4); c.quadraticCurveTo(cx + 2.2, tp - 3.4, cx + 2.4, tp + 0.6); c.stroke();
      c.fillStyle = dk; c.beginPath(); c.moveTo(cx - 3.3, tp + 1.7); c.lineTo(cx - 1.5, tp - 0.1); c.lineTo(cx + 1.5, tp - 0.1); c.lineTo(cx + 3.3, tp + 1.7); c.closePath(); c.fill();
      E(cx, tp - 0.5, 0.8, 0.7, "#3a3a3a");
      c.fillStyle = ready ? "#fef08a" : "#b08a3a"; c.fillRect(cx - 2.6, tp + 1.7, 5.2, 7.6);
      if (ready) { c.fillStyle = "#f59e0b"; c.beginPath(); c.moveTo(cx, tp + 3.2); c.quadraticCurveTo(cx + 1.5, tp + 5.8, cx, tp + 7.2); c.quadraticCurveTo(cx - 1.5, tp + 5.8, cx, tp + 3.2); c.fill();
        c.fillStyle = "#fffbeb"; c.beginPath(); c.moveTo(cx, tp + 4.4); c.quadraticCurveTo(cx + 0.7, tp + 6, cx, tp + 6.9); c.quadraticCurveTo(cx - 0.7, tp + 6, cx, tp + 4.4); c.fill(); }
      c.fillStyle = dk; c.fillRect(cx - 0.5, tp + 7.1, 1, 1.2);
      for (const px of [cx - 3, cx + 2.3]) c.fillRect(px, tp + 1.5, 0.75, 8.2); c.fillRect(cx - 0.3, tp + 1.7, 0.6, 7.6); c.fillRect(cx - 2.9, tp + 5.3, 5.8, 0.5);
      c.fillStyle = "rgba(255,255,255,0.55)"; c.fillRect(cx - 2.1, tp + 2.3, 0.6, 2.4);
      c.fillStyle = dk; c.beginPath(); c.moveTo(cx - 3.2, tp + 9.3); c.lineTo(cx + 3.2, tp + 9.3); c.lineTo(cx + 3.6, tp + 10.6); c.lineTo(cx - 3.6, tp + 10.6); c.closePath(); c.fill(); }
    }
    hand(lx - 1.4, ly + 0.2, 1);
    // (mom's braids, down over her shoulders, ribbons at their ends; the girl's pigtails, out from under her cap at either side)
    const plait = (x0, y0, x1, y1, n, r0) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, rr = r0 * (1 - 0.3 * t);
        E(px, py, rr, rr * 0.8, i % 2 ? L.hair2 : L.hair); c.strokeStyle = L.hairDk; c.lineWidth = 0.45; c.beginPath(); c.arc(px, py, rr * 0.75, 0.4, 2.7); c.stroke(); } };
    const pigtails = () => { const ox = side ? 1.5 : 0; for (const s2 of [-1, 1]) { const bx = ox + s2 * 9.5; plait(bx, -13, bx + s2 * 4.5, -6, 4, 2.3); E(bx + s2 * 5.2, -5, 1.4, 2.2, L.hair, s2 * -0.5); E(bx + s2 * 1.6, -11.2, 1.6, 1.1, L.cap); } };
    const braids = () => { const ox = side ? 1.5 : 0; for (const s2 of [-1, 1]) { const bx = ox + s2 * 7.2; plait(bx, -8, bx + s2 * 1.2, 4.5, 6, 2.1); E(bx + s2 * 1.3, 6.2, 1.6, 1.1, L.capDk); E(bx + s2 * 1.4, 7.6, 1.1, 1.6, L.hair2); } };
    if (back) {   // (his back: the beard showing at either side under the cap; hers, her hair down her back, the braids or pigtails)
      if (L.beard) { E(-7.5, -6, 3.5, 6, L.hair, 0.3); E(7.5, -6, 3.5, 6, L.hair, -0.3); }
      if (L.braids) { c.fillStyle = L.hair2; c.beginPath(); c.moveTo(-8, -14); c.quadraticCurveTo(-9.5, -4, -6, 1); c.lineTo(6, 1); c.quadraticCurveTo(9.5, -4, 8, -14); c.closePath(); c.fill(); }
      c.fillStyle = L.hair2; c.beginPath(); c.ellipse(0, -9.5, 8, 6.5, 0, 0, 7); c.fill();   // (the hair under the cap)
      c.strokeStyle = L.hairDk; c.lineWidth = 0.8; c.beginPath(); for (const hx of [-5, -2, 1, 4]) { c.moveTo(hx, -14); c.quadraticCurveTo(hx + 1, -9, hx, L.braids ? 0 : -4); } c.stroke();
      if (L.pigtails) pigtails();
      if (L.ponytail) { tail(0, -6.5, 0.8, 7, 3.2, Math.sin(now / 300) * 0.6); E(0, -6.5, 2.6, 1.3, L.capDk); }   // (his ponytail down his back, tied at the nape)
    } else {
      // (the face, rosy cheeks, the beard down over the tunic, its strands)
      // (mom's and the girl's hair, long, behind the face and down past it at the sides; it covers their ears)
      if (L.braids || L.pigtails) { const ox = side ? 1.5 : 0; c.fillStyle = L.hair2; c.beginPath(); c.moveTo(ox - 9, -15); c.quadraticCurveTo(ox - 10.5, -8, ox - 8, L.braids ? -3 : -6); c.lineTo(ox + 8, L.braids ? -3 : -6); c.quadraticCurveTo(ox + 10.5, -8, ox + 9, -15); c.closePath(); c.fill(); }
      // (Matthew: "gnomes should have ears") his ears, out at the sides of his head, half behind his face, the sideburns over their fronts
      if (!L.braids && !L.pigtails) for (const s2 of [-1, 1]) { const ex3 = (side ? 1.5 : 0) + s2 * (side && s2 < 0 ? 7.6 : 8.4), sc3 = side && s2 < 0 ? 0.8 : 1;
        E(ex3, -10.6, 1.9 * sc3, 2.8, "#efbf94", s2 * 0.15); E(ex3 + s2 * 0.3, -10.4, 0.9 * sc3, 1.6, "#d99a76", s2 * 0.15); }
      c.fillStyle = "#f2c9a0"; c.beginPath(); c.ellipse(side ? 1.5 : 0, L.beard ? -10.5 : -10.1, 7.5, L.beard ? 6.5 : 7, 0, 0, 7); c.fill();
      // (Gnome world; Matthew: "gnome should have side burns connecting head hair to beard") down each side of his face,
      // from the hair under the cap to the beard
      if (L.beard) for (const s2 of [-1, 1]) { const sx = (side ? 1.5 : 0) + s2 * (side && s2 > 0 ? 6.4 : 6.9); c.fillStyle = L.hair; c.beginPath(); c.moveTo(sx - 1.6, -15); c.quadraticCurveTo(sx - s2 * 0.4, -11, sx - 1.4 * s2 + (s2 < 0 ? 0 : 0), -6.5); c.lineTo(sx + s2 * 1.8, -7); c.quadraticCurveTo(sx + s2 * 2.2, -11, sx + 1.6, -15); c.closePath(); c.fill(); }
      E(side ? -3 : -5, -8, 2.2, 1.6, "rgba(244, 114, 114, 0.45)"); E(side ? 6 : 5, -8, 2.2, 1.6, "rgba(244, 114, 114, 0.45)");
      if (L.freckles) { c.fillStyle = "rgba(150, 85, 45, 0.55)"; for (const [fx3, fy3] of [[-5.6, -8.6], [-4.2, -7.6], [-6.2, -7.4], [4.6, -8.6], [6, -7.6], [3.8, -7.4]]) { c.beginPath(); c.arc(fx3 + (side ? 1.5 : 0), fy3, 0.42, 0, 7); c.fill(); } }
      if (L.beard) { c.fillStyle = "#f8fafc"; c.beginPath(); c.moveTo(-8 + (side ? 1 : 0), -8); c.quadraticCurveTo(-10, 3, (side ? 2 : 0), 12); c.quadraticCurveTo(10, 3, 8 + (side ? 2 : 0), -8); c.quadraticCurveTo(side ? 2 : 0, -2, -8 + (side ? 1 : 0), -8); c.fill();
      // (Matthew: "beard and beard texture") its locks, wavy, down to curls along its hem
      { const ox = side ? 1.5 : 0; for (const [bx, by] of [[-6.6, 0.5], [-4.6, 5.2], [-2.2, 9.4], [2.4, 9.4], [4.8, 5.2], [6.8, 0.5]]) E(bx + ox, by, 1.7, 1.5, "#f1f5f9", bx * 0.08);
        c.strokeStyle = "#cbd5e1"; c.lineWidth = 0.7; c.lineCap = "round"; c.beginPath();
        for (const bx of [-5, -3, -1, 1, 3, 5]) { c.moveTo(bx * 0.9 + ox, -4); c.bezierCurveTo(bx * 0.9 + ox + 1, -1, bx * 0.75 + ox - 1, 3, bx * 0.55 + ox + 0.5, 7 - Math.abs(bx) * 0.6); }
        for (const [bx, by] of [[-6.6, 0.5], [-4.6, 5.2], [-2.2, 9.4], [2.4, 9.4], [4.8, 5.2], [6.8, 0.5]]) { c.moveTo(bx + ox + 0.9, by - 0.5); c.arc(bx + ox, by, 0.9, -0.5, 2.6); }
        c.stroke(); c.lineCap = "butt"; } }
      if (L.braids) braids();
      const fx = side ? 2.5 : 0;   // (the face turned a little toward the way he goes)
      // eyes, each with a glint, under bushy white brows
      for (const s2 of [-1, 1]) { const ex2 = fx + s2 * 3.2;
        if (cheer) { c.strokeStyle = "#1f2937"; c.lineWidth = 1.1; c.beginPath(); c.arc(ex2, -10.4, 1.7, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); }
        else { E(ex2, -11.2, 1.5, 1.7, "#1f2937"); E(ex2 + 0.5, -11.8, 0.5, 0.5, "#ffffff"); }
        if (L.beard) { c.fillStyle = L.brow; c.beginPath(); c.ellipse(ex2 + s2 * 0.5, cheer ? -14.2 : -13.4, 3, 1.4, s2 * 0.3, 0, 7); c.fill();
          c.strokeStyle = L.hairDk; c.lineWidth = 0.5; c.beginPath(); c.moveTo(ex2 - 2, -13.2); c.lineTo(ex2 + 2.4, -13.8); c.stroke(); }
        else { c.strokeStyle = L.brow; c.lineWidth = 0.55; c.lineCap = "round"; c.beginPath(); c.arc(ex2 + s2 * 0.3, cheer ? -11.4 : -10.8, 3.2, Math.PI * 1.3, Math.PI * 1.7); c.stroke();   // (a soft brow, a fine arch, high)
          if (L.lashes && !cheer) { c.strokeStyle = "#1f2937"; c.lineWidth = 0.4; c.beginPath(); c.moveTo(ex2 + s2 * 1.3, -12.4); c.quadraticCurveTo(ex2 + s2 * 2.1, -12.7, ex2 + s2 * 2.5, -13.3); c.stroke(); }   // (a lash flicked up at the outer corner)
          c.lineCap = "butt"; } }
      if (cheer) { c.fillStyle = "#7f1d1d"; c.beginPath(); c.arc(fx, -5, 3.4, 0.08, Math.PI - 0.08); c.closePath(); c.fill(); E(fx, -2.5, 1.9, 1, "#f472b6"); }   // (his smile, open wide)
      // (Gnome world; Matthew: "draw lips/mouth") his mouth, just showing under the moustache
      if (!cheer && L.beard) { E(fx, -3.3, 1.7, 0.75, "#d9776a"); c.strokeStyle = "#8b2a2a"; c.lineWidth = 0.9; c.lineCap = "round"; c.beginPath(); c.arc(fx, -5.0, 2.0, 0.4, Math.PI - 0.4); c.stroke(); c.lineCap = "butt"; }   // (Matthew: "let's have them generally look content")
      // (no beard: a smile under the nose, the lips just showing)
      if (!cheer && !L.beard) { E(fx, -4.7, 1.5, 0.6, "#d9776a"); c.strokeStyle = "#8b2a2a"; c.lineWidth = 0.75; c.lineCap = "round"; c.beginPath(); c.arc(fx, -6.6, 1.9, 0.45, Math.PI - 0.45); c.stroke(); c.lineCap = "butt"; }
      // the moustache, sweeping out from under the nose, and the round nose
      if (L.beard) { E(fx - 3.6, -6.4, 4.6, 2.2, L.hair, 0.35); E(fx + 3.6, -6.4, 4.6, 2.2, L.hair, -0.35);
        c.strokeStyle = L.hairDk; c.lineWidth = 0.6; c.beginPath(); c.moveTo(fx, -7); c.lineTo(fx - 6.5, -5.2); c.moveTo(fx, -7); c.lineTo(fx + 6.5, -5.2); c.stroke(); }
      const nz = L.nose, ny = L.beard ? -8.6 : -8.9; E(fx + (side ? 1 : 0), ny, nz, nz * 0.9, "#f0997d"); E(fx + (side ? 0.2 : -0.8), ny - 0.8 * nz / 2.9, 0.9 * nz / 2.9, 0.7 * nz / 2.9, "rgba(255, 255, 255, 0.6)");
      if (diving) {   // (and the mask over his eyes, its strap round the back of his head)
        c.strokeStyle = "#0f172a"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(fx - 7, -11.5); c.lineTo(-9.5, -11); c.stroke();
        c.fillStyle = "#0284c7"; c.beginPath(); c.roundRect(fx - 7.5, -15.2, 15, 7.6, 3); c.fill();
        c.fillStyle = "rgba(224, 242, 254, 0.62)"; c.beginPath(); c.roundRect(fx - 6, -14, 12, 5.2, 2.2); c.fill();
        E(fx - 3.5, -13, 1.6, 0.7, "rgba(255, 255, 255, 0.85)", -0.3);
      }
    }
    if (back && diving) { c.strokeStyle = "#0f172a"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-8, -11.5); c.lineTo(8, -11.5); c.stroke(); }
    // (Matthew: "hair hat") white hair curling out under the cap at each side, down to the sideburns
    if (!back) for (const s2 of [-1, 1]) { const hx2 = (side ? 1.5 : 0) + s2 * 8.2; for (const [dx, dy, r2] of [[0, -14.2, 2.1], [s2 * 1.1, -12.6, 1.7], [-s2 * 1.4, -14.8, 1.6]]) E(hx2 + dx, dy, r2, r2 * 0.85, L.hair);
      c.strokeStyle = L.hairDk; c.lineWidth = 0.5; c.beginPath(); c.arc(hx2, -14.2, 1.2, 0.3, 2.8); c.arc(hx2 + s2 * 1.1, -12.6, 0.9, 0.3, 2.8); c.stroke(); }
    // (the boy's fringe, over his brow under the cap; mom's and the girl's hair parted under theirs)
    if (!back && !L.beard) { const ox = side ? 1.5 : 0;
      if (L.fringe) { c.fillStyle = L.hair; c.beginPath(); c.moveTo(ox - 7.5, -14.6); for (let i = 0; i <= 6; i++) { const xx = ox - 7.5 + i * 2.5; c.quadraticCurveTo(xx + 1.25, -15.4, xx + 1.25 + (i < 6 ? 0.6 : 0), i % 2 ? -12.4 : -12.9); } c.lineTo(ox + 7.5, -14.6); c.closePath(); c.fill(); }
      else { c.fillStyle = L.hair; c.beginPath(); c.moveTo(ox - 7.6, -14.4); c.quadraticCurveTo(ox - 3.5, -14.6, ox, -13.2); c.quadraticCurveTo(ox + 3.5, -14.6, ox + 7.6, -14.4); c.lineTo(ox + 7.6, -15.4); c.lineTo(ox - 7.6, -15.4); c.closePath(); c.fill(); }
      if (L.pigtails) pigtails(); }
    // (the tall red cap, pulled down over the brows, its tip bending back)
    c.fillStyle = L.cap; c.beginPath(); c.moveTo(-10, -14.5); c.quadraticCurveTo(-7, -25, -1, -34); c.quadraticCurveTo(2, -36, 4, -32.5); c.quadraticCurveTo(7, -24, 10, -14.5); c.quadraticCurveTo(0, -16, -10, -14.5); c.fill();
    if (L.stripe) { c.save(); c.beginPath(); c.moveTo(-10, -14.5); c.quadraticCurveTo(-7, -25, -1, -34); c.quadraticCurveTo(2, -36, 4, -32.5); c.quadraticCurveTo(7, -24, 10, -14.5); c.quadraticCurveTo(0, -16, -10, -14.5); c.clip();
      c.strokeStyle = L.stripe; c.lineWidth = 2.4; c.beginPath(); for (let k = 0; k < 4; k++) { const y0 = -18.5 - k * 4.6; c.moveTo(-12, y0 + 1.6); c.quadraticCurveTo(0, y0 - 1.4, 12, y0 - 2.4); } c.stroke(); c.restore(); }   // (the girl's stripes round the cone)
    c.fillStyle = L.capDk; c.beginPath(); c.moveTo(3, -33); c.quadraticCurveTo(7, -24, 10, -14.5); c.quadraticCurveTo(6, -15.3, 4, -15.5); c.quadraticCurveTo(4, -24, 3, -33); c.fill();
    c.strokeStyle = "rgba(255, 255, 255, 0.25)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, -17.5); c.quadraticCurveTo(-4, -26, -0.5, -32); c.stroke();
    c.strokeStyle = L.brim; c.lineWidth = 2; c.lineCap = "round"; c.beginPath(); c.moveTo(-9.6, -15.3); c.quadraticCurveTo(0, -16.8, 9.6, -15.3); c.stroke(); c.lineCap = "butt";   // (its brim)
    c.restore();
  }
  // (Matthew: "when the gnome is moving laterally, let's draw them in profile, like mario 3 as inspiration") The gnome from the
  // side, the way he goes, in the same cell of 40 units as the gnome facing us, its middle at x, y: his tall red cap leaning
  // back, its tip trailing; his round nose out in front, one eye under a bushy brow, the moustache sweeping back, the long
  // white beard down over his chest; his tunic and belt; the far arm swinging behind him, the near one holding the lantern out
  // ahead; his boots in a stride, a step every fifth of a second or so, his body bobbing; in the air, his legs tucked, the far
  // one back, the near one forward; with the diving gear, its tank on his back and its mask over his eye; swimming along, lying
  // forward into the stroke, his arms windmilling, his feet kicking
  function gnomeProfileJS(c, x, y, u, face, moving, ground, vy, now, diving, pose, who = null) {
    const L = heroLook(who);
    const swim = pose && pose.swim, stroke = swim && pose.stroke, p = now / 85, ride = !!(pose && pose.ride);
    const run = moving && ground && !swim, bob = run ? -Math.abs(Math.sin(p)) * 1.6 : 0;
    const E = (cx, cy, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(cx, cy, rx, ry, rot, 0, 7); c.fill(); };
    c.save(); c.translate(x, y); c.scale((face < 0 ? -1 : 1) * u / 40, u / 40); c.translate(0, bob);
    if (L.size !== 1) { c.translate(0, 19); c.scale(L.size, L.size); c.translate(0, -19); }
    if (stroke) { c.translate(0, 6); c.rotate(1.05); c.translate(0, -6); }
    else if (!ground && !swim) c.rotate(vy < 0 ? -0.08 : 0.06);
    else if (run) { c.translate(0, 18); c.rotate(0.08); c.translate(0, -18); }   // (leaning into the run)
    if (!swim && ground && !ride) E(0, 19 - bob, 12, 3.2, "rgba(0, 0, 0, 0.3)");
    if (!who && S.tail && S.tail.on && !ride) catTail(c, -5, 7, -1, tailWag(now));   // (0.0.116: the cat tail, out behind and up)
    // (the legs: a stride running; tucked in the air; kicking in the water; the far one darker, behind)
    const shod = !who && kitHas(S.g, "shoes");   // (0.0.109: the hero in the running shoes)
    const finned = !who && kitHas(S.g, "flippers") && (S.g.swim || S.g.under);   // (0.0.114: the swim flippers, seen only in the water)
    const leg = (a, near) => { const hx = near ? 1.5 : -1.5, hy = 10, fx = hx + Math.sin(a) * 8, fy = hy + Math.cos(a) * 8;
      c.strokeStyle = near ? L.coatDk : L.legFar; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(hx, hy); c.lineTo(fx, fy); c.stroke();
      c.fillStyle = shod ? (near ? "#dc2626" : "#991b1b") : near ? "#5a3a22" : "#47301c"; c.beginPath(); c.roundRect(fx - 3.2, fy - 1.5, 9, 5, 2.4); c.fill();
      c.fillStyle = shod ? (near ? "#f8fafc" : "#cbd5e1") : near ? "#7a5636" : "#64462c"; c.beginPath(); c.roundRect(fx - 3, fy - 2.8, 6, 2.6, 1.2); c.fill();
      if (shod) { c.beginPath(); c.roundRect(fx - 3.4, fy + 2.4, 9.6, 1.8, 0.9); c.fill(); c.fillRect(fx - 0.6, fy + 0.4, 4.4, 0.9); }
      if (finned) { c.fillStyle = near ? "#14b8a6" : "#0f766e"; c.beginPath(); c.moveTo(fx + 1, fy - 2); c.lineTo(fx + 15, fy - 4); c.quadraticCurveTo(fx + 18, fy + 1, fx + 15, fy + 6); c.lineTo(fx + 1, fy + 3.5); c.closePath(); c.fill();
        c.strokeStyle = "rgba(255, 255, 255, 0.5)"; c.lineWidth = 0.7; c.beginPath(); for (const k of [-2.5, 0.5, 3.5]) { c.moveTo(fx + 3, fy + 0.6); c.lineTo(fx + 15, fy + k); } c.stroke(); } };
    const kick = stroke ? Math.sin(p * 2.2) * 0.45 : 0;
    const aNear = ride ? 0.6 : swim ? kick : !ground ? 0.75 : run ? Math.sin(p) * 1.0 : 0, aFar = ride ? 0.4 : swim ? -kick : !ground ? -0.55 : run ? -Math.sin(p) * 1.0 : 0;   // (riding: astride the saddle)
    // (the far arm, behind him: swinging opposite the near leg, or windmilling)
    const shoulder = [0, -1.5], armAt = a => [shoulder[0] + Math.sin(a) * 10, shoulder[1] + Math.cos(a) * 10];
    const farA = ride ? 1.55 : stroke ? p * 1.2 + Math.PI : run ? -aNear * 0.9 : !ground ? -2.3 : 0.3, nearA = ride ? 1.8 : stroke ? p * 1.2 : run ? 0.9 + aNear * 0.25 : !ground ? 2.2 : 1.1;   // (riding: the reins held out)
    if (diving) { c.fillStyle = "#facc15"; c.beginPath(); c.roundRect(-13, -7, 7, 17, 3.5); c.fill(); c.fillStyle = "#a16207"; c.fillRect(-11, -9.5, 3, 3); }
    { const [hx, hy] = armAt(farA); c.strokeStyle = L.coatDk; c.lineWidth = 4.5; c.lineCap = "round"; c.beginPath(); c.moveTo(-1, -1); c.lineTo(hx - 1, hy); c.stroke(); E(hx - 1, hy, 2.3, 2.3, "#e0b48a"); }
    leg(aFar, false);
    // (the tunic, the back of it shaded; the belt, the buckle in front)
    const hem = L.dress ? 16 : 13, fl = L.dress ? 1.5 : 0;
    c.fillStyle = L.coat; c.beginPath(); c.moveTo(-6, -3); c.lineTo(5.5, -3); c.quadraticCurveTo(9, 4, 10 + fl, hem); c.quadraticCurveTo(0, hem + 2, -9.5 - fl, hem); c.quadraticCurveTo(-8, 4, -6, -3); c.fill();
    c.fillStyle = L.coatDk; c.beginPath(); c.moveTo(-6, -3); c.lineTo(-2, -3); c.lineTo(-3, hem + 1); c.quadraticCurveTo(-7, hem + 0.8, -9.5 - fl, hem); c.quadraticCurveTo(-8, 4, -6, -3); c.fill();
    if (!L.dress) { c.fillStyle = "#5c3a1a"; c.fillRect(-9.2, 4.6, 19.2, 5); c.fillStyle = "#d9a93a"; c.beginPath(); c.roundRect(5.6, 3.9, 5, 6.4, 1.2); c.fill(); c.fillStyle = "#5c3a1a"; c.fillRect(7, 5.6, 2.2, 3); }
    else { c.fillStyle = L.apron; c.beginPath(); c.moveTo(2.5, 3); c.lineTo(8, 3); c.quadraticCurveTo(10.8, 9, 11.2, hem - 0.5); c.quadraticCurveTo(6, hem + 0.8, 2, hem); c.quadraticCurveTo(3, 9, 2.5, 3); c.fill();
      c.fillRect(-8.6, 2.4, 17, 2.2); E(-8.6, 3.5, 1.6, 1.3, L.apron); E(-9.6, 6, 0.9, 2.3, L.apron, 0.4); }   // (the apron, its strings tied in a bow at the back)
    leg(aNear, true);
    // (the head from the side: the white hair at the back, the ear, the face, the nose, the eye and brow, the moustache, the beard)
    if (L.braids) { c.fillStyle = L.hair2; c.beginPath(); c.moveTo(-3, -15); c.quadraticCurveTo(-8.5, -10, -7, -3); c.lineTo(-2, -4); c.closePath(); c.fill();
      for (let i = 0; i < 6; i++) { const t = i / 5, rr = 2 * (1 - 0.3 * t); E(-6 - t * 1.5, -4 + t * 10, rr, rr * 0.8, i % 2 ? L.hair2 : L.hair); } E(-7.6, 7.2, 1.5, 1, L.capDk); }   // (her braid, down her back)
    if (L.ponytail) { const sw = run ? Math.sin(p * 2) * 1.6 : stroke ? 1.5 : Math.sin(now / 400) * 0.4; c.fillStyle = L.hair2; c.beginPath(); c.moveTo(-6.6, -10); c.quadraticCurveTo(-11 - sw, -4, -9.5 - sw * 1.4, 3); c.quadraticCurveTo(-7.5 - sw, -3, -3.6, -8); c.closePath(); c.fill();
      c.strokeStyle = L.hairDk; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-5.5, -9.4); c.quadraticCurveTo(-9.6 - sw, -3.5, -9.2 - sw * 1.4, 2); c.stroke(); E(-5.6, -9.4, 1.4, 1.7, L.capDk, 0.4); }   // (the boy's ponytail)
    if (L.pigtails) { for (let i = 0; i < 4; i++) { const t = i / 3, rr = 2.2 * (1 - 0.3 * t); E(-7 - t * 4.5, -12 + t * 6, rr, rr * 0.8, i % 2 ? L.hair2 : L.hair); } E(-12.3, -5, 1.3, 2, L.hair, 0.5); E(-7.4, -11.4, 1.5, 1, L.cap); }   // (her pigtail, out behind)
    E(-4.6, -9.5, 3.4, L.braids || L.pigtails ? 6.2 : 5.4, L.hair2);
    E(2, -10.5, 6.6, 6.4, "#f2c9a0");
    if (!L.beard) E(4.6, -6.4, 4.1, 2.7, "#f2c9a0");   // (no beard: the jaw and chin)
    // (the sideburn, from the hair behind the temple down in front of the ear to the beard at the jaw; the ear over it)
    if (L.beard) { c.fillStyle = L.hair; c.beginPath(); c.moveTo(-4, -14); c.quadraticCurveTo(0.8, -13.6, 1.2, -9.5); c.quadraticCurveTo(1.6, -6.4, -0.2, -4.6); c.lineTo(-3.8, -6.2); c.quadraticCurveTo(-3.2, -10, -4, -14); c.fill(); }
    else if (L.fringe) { c.fillStyle = L.hair; c.beginPath(); c.moveTo(-4, -14.5); c.quadraticCurveTo(0, -14, 0.6, -11); c.lineTo(-2, -11.5); c.closePath(); c.fill(); }   // (his short hair, in front of the ear)
    if (!L.braids && !L.pigtails) E(-1.8, -10, 1.6, 2.2, "#e0b48a");
    else { c.fillStyle = L.hair; c.beginPath(); c.moveTo(-4.5, -14.5); c.quadraticCurveTo(1.5, -14.2, 1, -10); c.quadraticCurveTo(0.2, -7, -3.5, -5.5); c.quadraticCurveTo(-5, -10, -4.5, -14.5); c.fill(); }   // (her hair, over her ear)
    E(4.5, -8, 2.2, 1.6, "rgba(244, 114, 114, 0.45)");
    if (L.freckles) { c.fillStyle = "rgba(150, 85, 45, 0.55)"; for (const [fx3, fy3] of [[3.6, -8.6], [5, -7.8], [4, -7.2]]) { c.beginPath(); c.arc(fx3, fy3, 0.42, 0, 7); c.fill(); } }
    if (L.beard) { c.fillStyle = "#f8fafc"; c.beginPath(); c.moveTo(-2.5, -8); c.quadraticCurveTo(-4, 3, 3.5, 12); c.quadraticCurveTo(10.5, 3, 9.5, -6.5); c.quadraticCurveTo(3, -3, -2.5, -8); c.fill();
      c.strokeStyle = "#cbd5e1"; c.lineWidth = 0.8; c.beginPath(); for (const bx of [0.5, 3, 5.5, 8]) { c.moveTo(bx, -4); c.quadraticCurveTo(bx * 0.75, 3, bx * 0.5 + 2, 9); } c.stroke();
      E(7.6, -4.2, 1.6, 0.95, "#8b2a2a"); E(7.9, -3.7, 1.3, 0.5, "#e58a7f");   // (his mouth, under the moustache)
      E(6.5, -6.3, 4.6, 2, L.hair, -0.25); }
    else { E(7.3, -5.2, 1.2, 0.55, "#d9776a"); c.strokeStyle = "#8b2a2a"; c.lineWidth = 0.7; c.lineCap = "round"; c.beginPath(); c.moveTo(6.2, -5.9); c.quadraticCurveTo(7.4, -5, 8.4, -5.9); c.stroke(); c.lineCap = "butt"; }   // (a smile)
    const nz = L.nose / 2.9; E(9.2 - (1 - nz) * 1.2, -8.8, 3.2 * nz, 2.8 * nz, "#f0997d"); E(8.6 - (1 - nz) * 1.2, -9.7, 0.9 * nz, 0.7 * nz, "rgba(255, 255, 255, 0.6)");
    E(5.4, -11.4, 1.3, 1.6, "#1f2937"); E(5.8, -12, 0.45, 0.45, "#ffffff");
    if (L.beard) { c.fillStyle = L.brow; c.beginPath(); c.ellipse(5.2, -13.5, 3, 1.3, -0.2, 0, 7); c.fill(); }
    else { c.strokeStyle = L.brow; c.lineWidth = 0.75; c.lineCap = "round"; c.beginPath(); c.arc(5.4, -11.2, 2.4, Math.PI * 1.25, Math.PI * 1.8); c.stroke();
      if (L.lashes) { c.strokeStyle = "#1f2937"; c.lineWidth = 0.45; c.beginPath(); c.moveTo(6.4, -12.6); c.lineTo(7.4, -13.4); c.moveTo(6.8, -12); c.lineTo(7.9, -12.5); c.stroke(); } c.lineCap = "butt"; }
    if (diving) { c.fillStyle = "#0284c7"; c.beginPath(); c.roundRect(2.5, -15, 7.5, 7, 2.6); c.fill(); c.fillStyle = "rgba(224, 242, 254, 0.62)"; c.beginPath(); c.roundRect(3.6, -14, 5.4, 5, 2); c.fill();
      c.strokeStyle = "#0f172a"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(2.5, -11.5); c.lineTo(-6, -11); c.stroke(); }
    // (the cap: its brim over the brow, the cone leaning back, the tip bending down behind him)
    c.fillStyle = L.cap; c.beginPath(); c.moveTo(9.5, -13.6); c.quadraticCurveTo(6, -24, -1, -30); c.quadraticCurveTo(-6, -34.5, -11.5, -31.5); c.quadraticCurveTo(-8.5, -29.5, -8, -25); c.quadraticCurveTo(-8.5, -18, -8.5, -12); c.quadraticCurveTo(0, -15.4, 9.5, -13.6); c.fill();
    if (L.stripe) { c.save(); c.beginPath(); c.moveTo(9.5, -13.6); c.quadraticCurveTo(6, -24, -1, -30); c.quadraticCurveTo(-6, -34.5, -11.5, -31.5); c.quadraticCurveTo(-8.5, -29.5, -8, -25); c.quadraticCurveTo(-8.5, -18, -8.5, -12); c.quadraticCurveTo(0, -15.4, 9.5, -13.6); c.clip();
      c.strokeStyle = L.stripe; c.lineWidth = 2.4; c.beginPath(); for (let k = 0; k < 4; k++) { const y0 = -17.5 - k * 4.2; c.moveTo(-10, y0 + 1 + k * 0.6); c.quadraticCurveTo(0, y0 - 1, 10, y0 - 3 + k * 0.8); } c.stroke(); c.restore();
      c.strokeStyle = L.brim; c.lineWidth = 2; c.lineCap = "round"; c.beginPath(); c.moveTo(-8.3, -12.4); c.quadraticCurveTo(0, -15.2, 9.3, -13.8); c.stroke(); c.lineCap = "butt"; }
    c.fillStyle = L.capDk; c.beginPath(); c.moveTo(-8.5, -12); c.quadraticCurveTo(-8.5, -18, -8, -25); c.quadraticCurveTo(-8.5, -29.5, -11.5, -31.5); c.quadraticCurveTo(-5, -26, -4.5, -13.2); c.fill();
    c.strokeStyle = "rgba(255, 255, 255, 0.25)"; c.lineWidth = 1; c.beginPath(); c.moveTo(6, -16.5); c.quadraticCurveTo(3, -24, -2, -28.5); c.stroke();
    // (the near arm, the lantern held out ahead, glowing)
    { const [hx, hy] = armAt(nearA), lx = hx + 1.5, ly = hy - 1 + (run ? Math.sin(p * 2) * 0.8 : 0);
      c.strokeStyle = L.coat; c.lineWidth = 4.5; c.lineCap = "round"; c.beginPath(); c.moveTo(1.5, -1); c.lineTo(hx, hy); c.stroke(); E(hx, hy, 2.4, 2.4, "#f2c9a0");
      const gl = c.createRadialGradient(lx + 1, ly + 7, 0, lx + 1, ly + 7, 12); gl.addColorStop(0, "rgba(254, 240, 138, 0.75)"); gl.addColorStop(1, "rgba(254, 240, 138, 0)"); c.fillStyle = gl; c.beginPath(); c.arc(lx + 1, ly + 7, 12, 0, 7); c.fill();
      c.strokeStyle = "#1f2937"; c.lineWidth = 1.2; c.beginPath(); c.arc(lx + 1, ly + 2.5, 2.2, Math.PI, 0); c.stroke();
      c.fillStyle = "#1f2937"; c.beginPath(); c.roundRect(lx - 2.5, ly + 2.5, 7, 9, 1.5); c.fill(); c.fillStyle = "#fef08a"; c.beginPath(); c.roundRect(lx - 1.3, ly + 4, 4.6, 6, 1); c.fill(); }
    c.restore();
  }
  // ---- (Matthew, 2026-11-23: "let's spend more polygons on the trees above surface too", "more realism"; "the trees leaves
  // should use the fractal branches and pads from Messed Up Dress Up, not these circles that look quite prototypy";
  // "foreground trees should have crowns, not trunks that just end like stumps") The trees as Messed Up Dress Up grows them
  // (dress-up/js/10-nature.js leafyTree, pineTree, taperSvg; 09-backgrounds.js padInner; by Matthew Hammer and family, Apache
  // 2.0), by way of Gnome dig's canvas port of them (dig/app.js, copied here): a trunk flaring at its roots, curved tapering
  // limbs forking up and out, leaf pads (low scalloped clouds, shaded beneath, lit on top) at their tips, darker behind and
  // lighter in front; a pine's tiers of drooping boughs. Each tree painted once into a picture of its own (a sprite), at its
  // own height here, and drawn from it. (Matthew: "please get inspired by the artwork of Rien Poortvliet"): in the spirit of
  // his woods for Gnomes (Wil Huygen and Rien Poortvliet, 1976), our own pictures, none of his copied.
  const seededR = seed => i => { const v = Math.sin(seed * 71.3 + i * 13.7) * 43758.5453; return v - Math.floor(v); };
  const poly = (c, pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const mixHex = (h, to, t) => { const a = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), b = [1, 3, 5].map(i => parseInt(to.slice(i, i + 2), 16));
    return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  // a curved, tapering limb: from p0 by way of p1 to p2, w0 wide to w1
  function taper(c, p0, p1, p2, w0, w1, fill) {
    const L = [], R = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8, x = (1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * p1[0] + u * u * p2[0], y = (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * p1[1] + u * u * p2[1];
      const dx = 2 * (1 - u) * (p1[0] - p0[0]) + 2 * u * (p2[0] - p1[0]), dy = 2 * (1 - u) * (p1[1] - p0[1]) + 2 * u * (p2[1] - p1[1]), d = hyp(dx, dy) || 1, w = (w0 + (w1 - w0) * u) / 2;
      L.push([x - dy / d * w, y + dx / d * w]); R.push([x + dy / d * w, y - dx / d * w]);
    }
    poly(c, [...L, ...R.reverse()], fill);
  }
  // (Matthew: "Trees need some help, and polish, especially where the branches branch out; lots of sloppy geometry. Tree
  // branches are generally too straight, and under-detailed, especially when large", and the stair tree's crown, its limbs
  // fanning straight out of the flat top of its trunk) A tree's limbs, grown as wood grows: each limb a long curve (a cubic,
  // wavering, bending toward the light as it goes); at its end it forks as a living limb does: the leader carrying on nearly
  // as thick, one or two side limbs thinner, each starting inside its parent, flared, so the fork is one piece of wood, and a
  // collar of wood swelling over the join; a big limb puts out a side shoot partway along it, too. Drawn as wood is lit (from
  // above and the east): the bark, the shade along each limb's underside, the light along its top, the furrows of the bark
  // following the limb, a knot here and there and moss on the big ones, and twigs at the ends
  // (2026-12-01, towards 100% Hazel: the trees' limbs. Hazel has no atan2 or hypot, so both versions use hyp (the folk's, below)
  // and atan2h, written the same way in draw/Trees.hz: a length by sqrt, an angle by atan and its quadrant; Matthew: "if it's helpful to revise both versions to
  // help ease the port challenges, please let me know". Either differs from Math's by a last bit at most, which no pixel shows)
  const atan2h = (y, x) => x > 0 ? Math.atan(y / x) : x < 0 ? (y >= 0 ? Math.atan(y / x) + Math.PI : Math.atan(y / x) - Math.PI) : y > 0 ? Math.PI / 2 : y < 0 ? -Math.PI / 2 : 0;
  const cubicAt = (P, t) => { const m = 1 - t; return [m * m * m * P[0][0] + 3 * m * m * t * P[1][0] + 3 * m * t * t * P[2][0] + t * t * t * P[3][0], m * m * m * P[0][1] + 3 * m * m * t * P[1][1] + 3 * m * t * t * P[2][1] + t * t * t * P[3][1]]; };
  const cubicTan = (P, t) => { const m = 1 - t; return [3 * m * m * (P[1][0] - P[0][0]) + 6 * m * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]), 3 * m * m * (P[1][1] - P[0][1]) + 6 * m * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1])]; };
  function growLimbs(r, starts, o = {}) {
    const L = { segs: [], tips: [], mids: [], joints: [] }, up = o.up ?? 0.25, spread = o.spread ?? 0.6, shrink = o.shrink ?? 0.68, wob = o.wob ?? 0.15; let id = 0;
    const toward = (a, b, f) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * f; };
    const grow = (x, y, a, len, w, lvl, flare, parent = -2) => { const k = ++id * 23, me = L.segs.length;
      const aE = toward(a, -Math.PI / 2, up) + (r(k) - 0.5) * 0.45, am = toward(a, aE, 0.5), ex = x + Math.cos(am) * len * 0.96, ey = y + Math.sin(am) * len * 0.96;
      const px = -Math.sin(am), py = Math.cos(am), v1 = (r(k + 1) - 0.5) * 2 * wob * len, v2 = (r(k + 2) - 0.5) * 2 * wob * len;
      const P = [[x, y], [x + Math.cos(a) * len * 0.36 + px * v1, y + Math.sin(a) * len * 0.36 + py * v1], [ex - Math.cos(aE) * len * 0.34 + px * v2, ey - Math.sin(aE) * len * 0.34 + py * v2], [ex, ey]];
      const w1 = w * (lvl === 0 ? 0.42 : 0.72); L.segs.push({ P, w0: w * flare, w1, lvl, k, parent });
      if (lvl === 0) { L.tips.push([ex, ey, aE]); return; }
      if (lvl === 1) L.mids.push([ex, ey]);
      L.joints.push([ex, ey, w1 * 0.58]);
      const bx = ex - Math.cos(aE) * w1 * 0.3, by = ey - Math.sin(aE) * w1 * 0.3, side = r(k + 6) < 0.5 ? -1 : 1, n = 1 + (r(k + 5) < 0.55 ? 1 : 0);
      grow(bx, by, aE + (r(k + 3) - 0.5) * 0.35, len * (0.72 + 0.12 * r(k + 4)), w1 * 0.86, lvl - 1, 1.12, me);
      for (let j = 0; j < n; j++) grow(bx, by, aE + (j === 0 ? side : -side) * (spread + 0.35 * r(k + 7 + j)), len * (shrink + 0.1 * r(k + 9 + j)), w1 * 0.64, lvl - 1, 1.2, me);
      if (lvl >= 2 && r(k + 12) < 0.7) { const t = 0.4 + 0.25 * r(k + 13), [sx, sy] = cubicAt(P, t), [tx, ty] = cubicTan(P, t), sd = r(k + 14) < 0.5 ? -1 : 1, wt = w + (w1 - w) * t;
        grow(sx, sy, atan2h(ty, tx) + sd * (0.75 + 0.3 * r(k + 15)), len * 0.5, wt * 0.46, lvl - 2, 1.3, me); }
    };
    for (const s0 of starts) grow(s0.x, s0.y, s0.a, s0.len, s0.w, s0.lvl, s0.flare || 1);
    return L;
  }
  function drawLimbs(g, L, bark, tile, px = 1) {
    const dk = mixHex(bark, "#000000", 0.5), lt = mixHex(bark, "#fff1d6", 0.4), N = 16, thin = 0.8 / px, LX = 0.45, LY = -0.89;
    const segs = [...L.segs].sort((a, b) => b.w0 - a.w0);
    for (const sg of segs) { const [mx, my] = cubicTan(sg.P, 0.5), md = hyp(mx, my) || 1, flip = (-my / md) * LX + (mx / md) * LY > 0 ? -1 : 1, C = [];
      for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = cubicAt(sg.P, t), [dx, dy] = cubicTan(sg.P, t), d = hyp(dx, dy) || 1;
        C.push([x, y, -dy / d * flip, dx / d * flip, (sg.w0 + (sg.w1 - sg.w0) * Math.pow(t, 0.7)) / 2]); }
      sg.C = C; }
    const band = (C, a, b, fill) => { g.fillStyle = fill; g.beginPath(); C.forEach(([x, y, nx, ny, w], i) => i ? g.lineTo(x + nx * w * a, y + ny * w * a) : g.moveTo(x + nx * w * a, y + ny * w * a));
      for (let i = C.length - 1; i >= 0; i--) { const [x, y, nx, ny, w] = C[i]; g.lineTo(x + nx * w * b, y + ny * w * b); } g.closePath(); g.fill(); };
    for (const sg of segs) band(sg.C, -1, 1, bark);
    for (const [x, y, rx, ry] of L.joints) { g.fillStyle = bark; g.beginPath(); g.ellipse(x, y, rx, ry ?? rx, 0, 0, 7); g.fill(); }
    for (const sg of segs) { if (sg.w0 * px < 2.5) continue; const Cb = sg.C.slice(Math.round(N * (sg.base ?? 0.06)));
      band(Cb, 0.2, 1, "rgba(30,18,8,0.2)"); band(Cb, 0.6, 1, "rgba(30,18,8,0.2)"); g.globalAlpha = 0.4; band(Cb, -0.9, -0.42, lt); g.globalAlpha = 1; }
    for (const [x, y, rx, ry] of L.joints) { const R2 = Math.max(rx, ry ?? rx); if (R2 * px < 2) continue; const gr = g.createRadialGradient(x + LX * R2 * 0.4, y + LY * R2 * 0.4, R2 * 0.1, x, y, R2 * 1.05);
      gr.addColorStop(0, "rgba(255,240,214,0.16)"); gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(30,18,8,0.3)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry ?? rx, 0, 0, 7); g.fill(); }
    for (const sg of segs) { if (sg.w0 < 0.18 * tile) continue; const rr = seededR(sg.k + 3), n = Math.min(6, Math.max(2, Math.floor(sg.w0 / (0.11 * tile))));
      g.strokeStyle = dk; g.globalAlpha = 0.42; g.lineWidth = Math.max(thin, 0.028 * tile);
      for (let j = 0; j < n; j++) { const f = -0.8 + 1.6 * (j + 0.5) / n + (rr(j) - 0.5) * 0.15, t1 = 0.55 + 0.45 * rr(j + 9); let on = false; g.beginPath();
        sg.C.forEach(([x, y, nx, ny, w], i) => { const t = i / N; if (t < (sg.base ?? 0.15) || t > t1 || w * 2 < 0.07 * tile) return; const q = f * w + Math.sin(t * 9 + j * 1.7 + sg.k) * w * 0.07; if (on) g.lineTo(x + nx * q, y + ny * q); else { g.moveTo(x + nx * q, y + ny * q); on = true; } }); g.stroke(); }
      g.globalAlpha = 1;
      if (sg.w0 > 0.3 * tile && rr(20) < 0.45) { const [x, y, nx, ny, w] = sg.C[Math.floor(N * (0.3 + 0.4 * rr(21)))], a = atan2h(ny, nx) + Math.PI / 2;
        g.fillStyle = dk; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(x + nx * w * 0.1, y + ny * w * 0.1, w * 0.3, w * 0.18, a, 0, 7); g.fill();
        g.globalAlpha = 0.5; g.strokeStyle = lt; g.lineWidth = Math.max(thin, 0.03 * tile); g.beginPath(); g.ellipse(x + nx * w * 0.1, y + ny * w * 0.1, w * 0.42, w * 0.28, a, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (sg.w0 > 0.35 * tile && rr(30) < 0.5) for (let q = 0; q < 9; q++) { const [x, y, nx, ny, w] = sg.C[Math.floor(N * (0.08 + 0.6 * rr(31 + q)))];
        g.fillStyle = ["#5a7a2a", "#6b8f32", "#4d6b22"][q % 3]; g.beginPath(); g.ellipse(x - nx * w * 0.82, y - ny * w * 0.82, (0.05 + 0.07 * rr(40 + q)) * tile, 0.035 * tile, atan2h(ny, nx) + Math.PI / 2, 0, 7); g.fill(); } }
    g.strokeStyle = mixHex(bark, "#000000", 0.2); g.lineCap = "round";
    L.tips.forEach(([x, y, a], i) => { const rr = seededR(i * 7 + 5); for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.6 + (rr(j) - 0.5) * 0.3, l = (0.25 + 0.25 * rr(j + 3)) * tile;
      g.lineWidth = Math.max(thin, 0.04 * tile); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * l * 0.5, y + Math.sin(b) * l * 0.5 - 0.05 * tile, x + Math.cos(b + 0.25) * l, y + Math.sin(b + 0.25) * l); g.stroke(); } });
    g.lineCap = "butt";
  }
  // a leaf pad's shape j (of 8): a scalloped top over a flat bottom; its shade beneath and its lit top
  const PADS = [...Array(8)].map((_, j) => {
    const r = v => { const z = Math.sin(j * 57.1 + v * 13.9) * 43758.5453; return z - Math.floor(z); };
    const w = 170 + 70 * r(1), h = 34 + 22 * r(2), bumps = 3 + j % 5, amp = 7 + 7 * r(3), lean = (r(4) - 0.5) * 0.6, top = [], bottom = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = (u - 0.5) * w, env = Math.pow(Math.sin(Math.PI * Math.pow(u, 1 + lean)), 0.7); top.push([x, -h * env - amp * Math.abs(Math.sin(Math.PI * bumps * u)) * env]); }
    for (let i = 12; i >= 0; i--) { const u = i / 12; bottom.push([(u - 0.5) * w, 5 * Math.sin(Math.PI * u)]); }
    return { all: [...top, ...bottom], shade: [...top.map(([x, y]) => [x, y * 0.3]), ...bottom], lit: top.filter((_, i) => i > 4 && i < 30).map(([x, y]) => [x * 0.7 - w * 0.06, y * 0.85 - 4]) };
  });
  function pad(c, j, x, y, sx, sy, color) {
    const P2 = PADS[((j % 8) + 8) % 8];
    c.save(); c.translate(x, y); c.scale(sx, sy); poly(c, P2.all, color); poly(c, P2.shade, "rgba(0, 0, 0, 0.2)"); poly(c, P2.lit, "rgba(255, 255, 255, 0.13)"); c.restore();
  }
  // a broadleaf tree: a trunk flaring at the roots, limbs forking up and out, leaf pads clustered at their tips
  function leafyFrame(seed, o = {}) {
    const r = seededR(seed), H2 = o.h ?? 320, wide = o.wide ?? 1, lean = (r(1) - 0.5) * 0.18, top = [Math.sin(lean) * H2 * 0.45, -H2 * 0.44];
    const L = growLimbs(r, [0, 1, 2].map(k => ({ x: top[0] + (k - 1) * 3, y: top[1] + 10 + 8 * r(25 + k), a: -Math.PI / 2 + (k - 1) * 0.7 * wide + (r(10 + k) - 0.5) * 0.3, len: H2 * (0.21 + 0.05 * r(20 + k)), w: 15, lvl: 1, flare: 1.25 })), { up: 0.22, spread: 0.55 * wide, shrink: 0.7, wob: 0.15 });
    L.segs.push({ P: [[0, 2], [top[0] * 0.15 + 4 * (r(3) - 0.5), -H2 * 0.15], [top[0] * 0.75 - 4 * (r(4) - 0.5), -H2 * 0.3], top], w0: 30, w1: 19, lvl: 3, k: seed, parent: -1 });
    return { L, top, r, H2, wide };
  }
  function leafyTree(c, seed, o = {}) {
    const r = seededR(seed), H2 = o.h ?? 320, wide = o.wide ?? 1, bark = o.bark ?? "#6b4a2b", dk = mixHex(bark, "#000000", 0.35);
    const greens = o.greens ?? ["#285e2a", "#2f7d32", "#3a8a3c", "#47a047", "#58b050"];
    const lean = (r(1) - 0.5) * 0.18, top = [Math.sin(lean) * H2 * 0.45, -H2 * 0.44];
    if (o.shadow !== false) { c.fillStyle = "rgba(0, 0, 0, 0.15)"; c.beginPath(); c.ellipse(0, 2, 70 * wide, 11, 0, 0, 7); c.fill(); }   // (Gnome world: none for a great tree's crown, up in the air)
    for (const e of [-1, 1]) { c.fillStyle = bark; c.beginPath(); c.moveTo(e * 10, -24); c.quadraticCurveTo(e * 16, -4, e * (30 + 8 * r(2 + e)), 2); c.lineTo(e * 6, 2); c.closePath(); c.fill(); }
    const L = leafyFrame(seed, o).L;
    drawLimbs(c, L, bark, o.tile ?? 25, o.px ?? 1); const tips = L.tips;
    if (o.marks) { c.fillStyle = "#292524"; for (let i = 0; i < 7; i++) { const q = 0.08 + i * 0.12, x = top[0] * q * 0.9, y = -H2 * 0.44 * q - 6; c.fillRect(x - 8 + (i % 2) * 6, y, 9, 3); } }   // (a birch's dark marks)
    if (o.bare) return;   // (Gnome world: the tree bare, its limbs seen when the gnome is under it)
    const pads = [];
    for (let i = 0; i < 4; i++) pads.push([top[0] + (r(30 + i) - 0.5) * 140 * wide, top[1] - 60 - 70 * r(34 + i), 0.55 + 0.2 * r(38 + i), 0]);
    tips.forEach(([x, y], i) => { pads.push([x + (r(40 + i) - 0.5) * 30, y - 16, 0.42 + 0.16 * r(50 + i), 1]); pads.push([x + (r(60 + i) - 0.5) * 40, y + 8, 0.36 + 0.14 * r(70 + i), 2]); });
    pads.sort((a, b) => a[3] - b[3] || a[1] - b[1]);
    pads.forEach(([x, y, sc, layer], i) => { const j = Math.floor(r(80 + i) * 8), sx = sc * (r(90 + i) < 0.5 ? -1 : 1) * wide;
      pad(c, j, x, y, sx, sc, greens[Math.min(greens.length - 1, layer + Math.floor(r(100 + i) * 3))]); });
  }
  // a pine: a trunk, then tiers of drooping boughs, ragged at their tips, darker underneath
  // (0.0.102; Matthew: "let's add more detail to the pine trees") A pine (200 high): its trunk tapering all the way up, furrowed,
  // lit on the east side, a few dead stubs low on it; in each tier, boughs out from the trunk to each side, curving down at their
  // ends, the back ones darker, the front lighter, each with a fringe of needle tufts hanging under it and needles catching the
  // light along its top; cones hanging under the upper boughs
  function pineTree(c, seed, color, n = 5) {
    const r = seededR(seed), dk = mixHex(color, "#000000", 0.35), lt = mixHex(color, "#8bc34a", 0.3), hi = mixHex(color, "#e6f5c8", 0.4);
    c.fillStyle = "#5e3d22"; c.beginPath(); c.moveTo(-7, 2); c.lineTo(-1.2, -188); c.lineTo(1.2, -188); c.lineTo(7, 2); c.fill();
    c.fillStyle = "rgba(255,228,196,0.16)"; c.beginPath(); c.moveTo(2, 2); c.lineTo(0.3, -186); c.lineTo(1.2, -186); c.lineTo(7, 2); c.fill();
    c.strokeStyle = "rgba(30,15,5,0.4)"; c.lineWidth = 0.8; c.beginPath(); for (let k = 0; k < 4; k++) { const x0 = -4.5 + k * 3; c.moveTo(x0, 2); for (let y = 0; y > -70; y -= 7) c.lineTo(x0 * (1 + y / 260) + (r(k * 30 + y) - 0.5) * 1.2, y - 7); } c.stroke();
    c.lineCap = "round";
    // (0.0.110; Matthew: "pine tree branches don't connect to pads of needles above them", "add some branching, and extra
    // length") Low on the trunk, under the lowest tier, four limbs, longer, each curving out and up from the trunk into that
    // tier's needles, where its end is lost: the lower pair reaching furthest; each forks partway, a twig rising more steeply
    // into the needles above it, and a lesser one near its end. Every end is placed at the middle of the front bough over it
    // (the same formulas as bough's, below), so each goes into its pad of needles whatever the tree's chance gave it
    { const th0 = 60, tip0 = -24 - th0, y0f = tip0 + th0 * 0.84 * 0.95, d0 = th0 * (0.22 + 0.2 * r(11));
      const mid = (sd, x) => { const L = 62 * (0.9 + 0.2 * r(6 + sd)), t = Math.min(1, x / L), s2 = t / (1.1 - 0.1 * t);   // (the front bough's top, a quadratic curve, at x; its underside; between them)
        const top = (1 - s2) ** 2 * (y0f - 4) + 2 * s2 * (1 - s2) * (y0f - 6 - d0 * 0.15) + s2 * s2 * (y0f + d0 - 1.5), under = y0f + d0 * t * t + 3; return (top + under) / 2; };
      const tw = x => Math.max(1.4, 7 - 0.0305 * -x);   // (the trunk's half width at a height)
      const bark = "#4a3019", lit = "rgba(255,228,196,0.2)";
      const limb = (p0, p1, p2, w0, w1) => { taper(c, p0, p1, p2, w0, w1, bark);
        c.strokeStyle = lit; c.lineWidth = Math.max(0.4, w1 * 0.45); c.beginPath(); c.moveTo(p0[0], p0[1] - w0 * 0.3); c.quadraticCurveTo(p1[0], p1[1] - (w0 + w1) * 0.15, p2[0], p2[1] - w1 * 0.3); c.stroke(); };
      const at = (p0, p1, p2, u) => [(1 - u) ** 2 * p0[0] + 2 * u * (1 - u) * p1[0] + u * u * p2[0], (1 - u) ** 2 * p0[1] + 2 * u * (1 - u) * p1[1] + u * u * p2[1]];
      for (let k = 0; k < 4; k++) {
        const sd = [-1, 1, 1, -1][k], ys = -11 - k * 5.5 - 2 * r(k + 60), low = k < 2, X = low ? 32 + 10 * r(k + 61) : 22 + 7 * r(k + 61), Y = mid(sd, X);
        const p0 = [sd * tw(ys) * 0.5, ys], p2 = [sd * X, Y], p1 = [sd * X * 0.45, ys - (ys - Y) * 0.25 - 2];   // (out first, then up into the needles: it droops a little under its own weight)
        // the fork: a twig from partway along, rising more steeply into the bough above; a lesser one near the end, out and up
        const fa = 0.42 + 0.12 * r(k + 62), f0 = at(p0, p1, p2, fa), fx = sd * X * (0.62 + 0.1 * r(k + 63)), f2 = [fx, mid(sd, Math.abs(fx)) - 7 - 4 * r(k + 64)], f1 = [(f0[0] + f2[0]) / 2 - sd * 2, (f0[1] + f2[1]) / 2 + 2];
        const ga = 0.72 + 0.08 * r(k + 65), g0 = at(p0, p1, p2, ga), gx = sd * Math.min(X + 6, 44), g2 = [gx, mid(sd, Math.abs(gx)) - 1.5], g1 = [(g0[0] + g2[0]) / 2, (g0[1] + g2[1]) / 2 + 1.5];
        const w0 = low ? 3.6 : 3, w1 = 1.1;
        limb(f0, f1, f2, w0 * 0.55, 0.6); limb(g0, g1, g2, w0 * 0.4, 0.5); limb(p0, p1, p2, w0, w1);
        if (r(k + 66) < 0.5) { const n0 = at(p0, p1, p2, 0.22 + 0.1 * r(k + 67)); limb(n0, [n0[0] + sd * 2.5, n0[1] + 1.5], [n0[0] + sd * 4.5, n0[1] + 3.5], 1.1, 0.5); }   // (now and then a short dead twig, hanging under it)
      } }
    const bough = (sd, y0, len, droop, col, j, b) => { const tx = sd * len, ty = y0 + droop, mx = sd * len * 0.55, n2 = Math.max(5, Math.round(len / 4.5));
      const path = dy => { c.beginPath(); c.moveTo(0, y0 - 4 + dy); c.quadraticCurveTo(mx, y0 - 6 - droop * 0.15 + dy, tx, ty - 1.5 + dy);
        let px = tx, py = ty + 2 + dy;   // (the underside: uneven tufts of needles hanging, each a rounded scallop)
        for (let i = 1; i <= n2; i++) { const t = 1 - i / n2, x = tx * t, yb = y0 + droop * t * t + 3 + dy, hang = (3.5 + 4 * r(j * 97 + b * 13 + i)) * (0.55 + 0.45 * (1 - t));
          c.quadraticCurveTo((px + x) / 2 + sd * 1.2, Math.max(py, yb) + hang, x, yb); px = x; py = yb; }
        c.closePath(); };
      c.fillStyle = "rgba(0,0,0,0.24)"; path(3.5); c.fill(); c.fillStyle = col; path(0); c.fill();
      c.lineWidth = 0.8; c.globalAlpha = b > 1 ? 0.75 : 0.45; c.strokeStyle = hi; c.beginPath();   // (needles catching the light, inside the bough's top; darker ones along its middle)
      for (let i = 1; i < n2; i++) { const t = i / n2, x = tx * t, y = y0 - 1.5 - droop * 0.12 * Math.sin(Math.PI * t) + droop * t * t * 0.85; c.moveTo(x, y); c.lineTo(x + sd * 3, y + 1.6); c.moveTo(x + sd * 1.5, y + 0.4); c.lineTo(x + sd * 3.6, y - 0.6); } c.stroke();
      c.strokeStyle = dk; c.globalAlpha = 0.5; c.beginPath(); for (let i = 1; i < n2; i += 2) { const t = i / n2, x = tx * t, y = y0 + droop * t * t + 1; c.moveTo(x, y); c.lineTo(x + sd * 2.6, y + 2.2); } c.stroke(); c.globalAlpha = 1; };
    for (let j = 0; j < n; j++) {
      const u = j / n, y = -24 - u * 156, hw = 62 * (1 - u * 0.84), th = 60 - 22 * u, tip = y - th;
      for (let b = 0; b < 3; b++) for (const sd of [-1, 1]) { const f = (b + 1) / 3, len = hw * (0.55 + 0.45 * f) * (0.9 + 0.2 * r(j * 20 + b * 3 + sd)), y0 = tip + th * (0.22 + 0.62 * f) * 0.95, droop = th * (0.22 + 0.2 * r(j * 20 + b + 9));
        bough(sd, y0, len, droop, b === 0 ? dk : b === 1 ? color : lt, j, b * 2 + (sd > 0 ? 1 : 0)); }
      c.fillStyle = color; c.beginPath(); c.moveTo(0, tip - 2); c.lineTo(hw * 0.12, tip + th * 0.3); c.lineTo(-hw * 0.12, tip + th * 0.3); c.closePath(); c.fill();   // (the leader at its top)
      if (u > 0.35 && u < 0.9) for (const sd of [-1, 1]) if (r(j * 7 + sd + 300) < 0.35) { const cx = sd * hw * (0.55 + 0.25 * r(j + 310)), cy = tip + th * 0.8;
        c.fillStyle = "#7a4a26"; c.beginPath(); c.ellipse(cx, cy + 4, 1.8, 3.2, sd * 0.2, 0, 7); c.fill(); c.strokeStyle = "#4a2c14"; c.lineWidth = 0.5; c.beginPath(); for (let q = 0; q < 3; q++) { c.moveTo(cx - 1.6, cy + 2.3 + q * 1.7); c.lineTo(cx + 1.6, cy + 3 + q * 1.7); } c.stroke(); }
    }
    c.lineCap = "butt";
  }
  // (Matthew: "use this material to create a early 1990s game manual, as a zine"; "May need to add line-only drawing function")
  // Line art, for the manual's pictures and its coloring pages: the game's own drawing, through a canvas that draws each filled
  // shape white with a black outline, each thick stroke as an outlined tube and each thin one as a black line, text in black,
  // and leaves out what is only shading (a fill or a stroke fainter than half, a gradient all of whose colors are)
  const faintCol = col => { if (typeof col !== "string") return !!(col && col.faint); const m = /rgba?\(([^)]+)\)/.exec(col); if (!m) return false; const p = m[1].split(",").map(Number); return p.length === 4 && p[3] < 0.5; };
  const darkCol = col => { if (typeof col !== "string") return false; let r, g, b; const h = /^#([0-9a-f]{6})$/i.exec(col), m = /rgba?\(([^)]+)\)/.exec(col);
    if (h) { const n = parseInt(h[1], 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; } else if (m) { [r, g, b] = m[1].split(",").map(Number); } else return false;
    return 0.3 * r + 0.59 * g + 0.11 * b < 22; };   // (0.0.102: eyes and pupils black; the girl's black coat, 39, left open to color in)
  function lineCtx(real, lw = 1.3) {
    let faintFill = false, faintStroke = false, width = 1, darkFill = false;
    // (widths in the screen's pixels, whatever the drawing's own scale: the gnome is drawn at 40 to a tile, scaled)
    const sc = () => { const m = real.getTransform(); return Math.hypot(m.a, m.b) || 1; };
    const out = () => { real.strokeStyle = "#111"; real.lineWidth = lw / sc(); real.setLineDash([]); };
    const P = new Proxy(real, {
      get(t, k) {
        if (k === "fill") return (...a) => { if (real.globalAlpha < 0.5 || faintFill) return; real.save(); real.fillStyle = darkFill ? "#111" : "#fff"; real.fill(...a); if (!P.plain) { out(); a[0] instanceof Path2D ? real.stroke(a[0]) : real.stroke(); } real.restore(); };
        if (k === "stroke") return (...a) => { if (real.globalAlpha < 0.5 || faintStroke) return; real.save();
          const k = sc(), dev = width * k;
          if (dev > 3) { real.strokeStyle = "#111"; real.lineWidth = width + 2 * lw / k; a[0] instanceof Path2D ? real.stroke(a[0]) : real.stroke(); real.strokeStyle = "#fff"; real.lineWidth = width; }
          else { real.strokeStyle = "#111"; real.lineWidth = Math.max(0.8, Math.min(dev, lw)) / k; }
          a[0] instanceof Path2D ? real.stroke(a[0]) : real.stroke(); real.restore(); };
        if (k === "fillRect") return (x, y, w, h) => { if (real.globalAlpha < 0.5 || faintFill) return; real.save(); real.fillStyle = "#fff"; real.fillRect(x, y, w, h); if (!P.plain) { out(); real.strokeRect(x, y, w, h); } real.restore(); };
        if (k === "strokeRect") return (x, y, w, h) => { if (real.globalAlpha < 0.5 || faintStroke) return; real.save(); out(); real.strokeRect(x, y, w, h); real.restore(); };
        if (k === "plain") return t.__plain;
        if (k === "real") return real; if (k === "lw") return lw;   // (0.0.102: for a drawing that outlines several shapes as one, the rabbit's body)
        if (k === "fillText") return (...a) => { real.save(); real.fillStyle = "#111"; real.fillText(...a); real.restore(); };
        if (k === "createLinearGradient" || k === "createRadialGradient") return () => { let all = true; const g = { faint: true, addColorStop(o, c) { if (!faintCol(c)) all = false; const a = /rgba\(([^)]+)\)/.exec(c); g.faint = all || (o >= 0.99 && !!a && Number(a[1].split(",")[3]) < 0.15); } }; return g; };
        if (k === "drawImage") return (...a) => real.drawImage(...a);
        const v = real[k]; return typeof v === "function" ? v.bind(real) : v;
      },
      set(t, k, v) {
        if (k === "fillStyle") { faintFill = faintCol(v); darkFill = darkCol(v); return true; }
        if (k === "strokeStyle") { faintStroke = faintCol(v); return true; }
        if (k === "lineWidth") { width = v; return true; }
        if (k === "plain") { t.__plain = v; return true; }
        real[k] = v; return true;
      } });
    return P;
  }
  const spriteCache = new Map(), SPRITES = { painted: 0, strips: 0 };
  // (^ticket(902); Matthew, 2026-11-27, demoing the 🏃 speed run: "the frame rate was very poor, and the 'worst time' reported in
  // the HUD was hundreds of ms") A frame's painting of new pictures, budgeted: the speed run sweeps the view across the world
  // several times as fast as a player, and each tree, great tree, house or patch of roots coming into view was painted in the
  // frame that first showed it, several at once: up to 150 ms of a frame on a GitHub runner, and more with the CPU slowed. Now,
  // in the page's own frames (timedDraw), once a frame has painted PAINT.budget ms of pictures, the rest wait for the next frame
  // (the first of a frame is always painted, so each comes in its turn): one not yet painted is not drawn for a frame or two, or
  // its older picture is (a patch of roots before a tile was dug, a picture at the size before a resize). Drawing for the
  // booklet, the tests and the zine is never put off
  const PAINT = { on: false, ms: 0, budget: 4, put: 0 };
  const paintOK = () => !PAINT.on || PAINT.ms < PAINT.budget;
  const DEFERRED = { deferred: true, w: 0, h: 0, ox: 0, oy: 0, res: 1, T: 0 };
  // (0.0.102: the trees three times as tall) A very big picture (over 6 million pixels: a great tree, the tall trees by it) is
  // kept in strips eight tiles tall, each painted the first time it is drawn, so only the strips in view are painted and held;
  // at most 40 million pixels of strips are kept (the oldest let go): a great tree a hundred tiles tall would be 15 million
  // pixels in one. The other pictures, whole, at most 48 million pixels of them (and 70 pictures)
  const STRIP_T = 8, BIG_PX = 6e6, STRIP_BUDGET = IOS ? 12e6 : 40e6, WHOLE_BUDGET = IOS ? 16e6 : 48e6, SPRITES_KEPT = IOS ? 40 : 70, strips = new Map(); let stripPx = 0, wholePx = 0;   // (0.0.115: smaller on an iPad or iPhone)
  const VIEW = { y0: -1e9, y1: 1e9 };   // (the rows in view, in the world's pixels, for skipping strips out of it: draw sets it)
  function forget(sp) { if (sp && sp.cv) { wholePx -= sp.w * sp.h; dropCanvas(sp.cv); sp.cv = null; } if (!sp || !sp.strips) return; sp.strips.forEach((cv, i) => { const k = sp.key + "#" + i, e = strips.get(k); if (e) { stripPx -= e.px; strips.delete(k); } dropCanvas(cv); }); sp.strips = []; }
  function purgePictures(why) {
    const now = performance.now(); if (CANVAS.purgeT && now - CANVAS.purgeT < 250) return; CANVAS.purgeT = now;
    CANVAS.purges++; CANVAS.lastPurge = new Date().toISOString() + " (" + why + ")";
    const each = (f) => { try { f(); } catch (e) { noteError("purge: " + (e && e.message || e)); } };
    each(() => { for (const sp of spriteCache.values()) forget(sp); spriteCache.clear(); wholePx = 0; });
    each(() => { for (const e of strips.values()) { if (e.sp.strips) { dropCanvas(e.sp.strips[e.i]); e.sp.strips[e.i] = null; } } strips.clear(); stripPx = 0; });
    each(() => { for (const ch of rootChunks.values()) dropChunk(ch); rootChunks.clear(); });
    each(() => { for (const t of texCache.values()) dropCanvas(t); texCache.clear(); for (const t of stoneTiles.values()) dropCanvas(t); stoneTiles.clear(); });
    each(() => { if (edgeSet) { dropCanvas(edgeSet.top); dropCanvas(edgeSet.left); dropCanvas(edgeSet.right); edgeSet = null; } if (carpetArt) { dropCanvas(carpetArt.cv); carpetArt = null; } });
    each(() => { for (const t of propLRU) if (t.props) { dropCanvas(t.props.cv); t.props = null; } propLRU.length = 0; });
    each(() => { for (const fl of S.fallen || []) if (fl.pic) { dropCanvas(fl.pic.cv); fl.pic = null; } fallenLRU.length = 0; for (const L of S.lodges || []) if (L.cache) { dropCanvas(L.cache.cv); L.cache = null; } });
  }
  function sprite(key, wT, hT, ox, oy, paint) {
    if (LINE) key = "line:" + key;
    let sp = spriteCache.get(key);
    if (sp && sp.T === T) { spriteCache.delete(key); spriteCache.set(key, sp); return sp; }
    if (!paintOK()) { PAINT.put++; return sp || DEFERRED; }   // (^ticket(902): the frame's painting done; the older picture, or none, this frame)
    const pt0 = performance.now();
    forget(sp);
    const res = Math.min(T, LINE ? 64 : TCAP), W = Math.ceil(wT * res), Hp = Math.ceil(hT * res);
    if (W * Hp > BIG_PX) sp = { strips: [], sh: STRIP_T * res, w: W, h: Hp, ox, oy, res, T, key, paint, line: LINE };
    else { SPRITES.painted++;   // (counted, for the frame times: sprites painted afresh)
      const c = newCanvas(W, Hp);
      const g0 = c.getContext("2d"), g = LINE ? lineCtx(g0) : g0; g0.translate(ox * res, oy * res); paint(g, res);
      sp = { cv: c, ox, oy, res, T, w: W, h: Hp }; wholePx += W * Hp; }
    spriteCache.set(key, sp);
    while ((spriteCache.size > SPRITES_KEPT || wholePx > WHOLE_BUDGET) && spriteCache.size > 1) { const k0 = spriteCache.keys().next().value; forget(spriteCache.get(k0)); spriteCache.delete(k0); }
    PAINT.ms += performance.now() - pt0;
    return sp;
  }
  function stripOf(sp, i) {
    const k = sp.key + "#" + i; let cv = sp.strips[i];
    if (cv) { const e = strips.get(k); strips.delete(k); strips.set(k, e); return cv; }
    if (!paintOK()) { PAINT.put++; return null; }   // (^ticket(902): painted in a later frame)
    const pt0 = performance.now();
    SPRITES.painted++; SPRITES.strips++;
    const h = Math.min(sp.sh, sp.h - i * sp.sh); cv = newCanvas(sp.w, h);
    const g0 = cv.getContext("2d"), g = sp.line ? lineCtx(g0) : g0; g0.translate(sp.ox * sp.res, sp.oy * sp.res - i * sp.sh); sp.paint(g, sp.res);
    sp.strips[i] = cv; strips.set(k, { sp, i, px: sp.w * h }); stripPx += sp.w * h;
    while (stripPx > STRIP_BUDGET && strips.size > 1) { const [k0, e] = strips.entries().next().value; strips.delete(k0); dropCanvas(e.sp.strips[e.i]); e.sp.strips[e.i] = null; stripPx -= e.px; }
    PAINT.ms += performance.now() - pt0;
    return cv;
  }
  // (a picture's rows sy to sy + sh drawn at dx, dy, scaled by f: from its canvas, or from the strips they fall in)
  function blitRows(sp, sy, sh, dx, dy, f) {
    if (sp.deferred) return;
    if (!sp.strips) { if (f === 1) ctx.drawImage(sp.cv, 0, sy, sp.w, sh, dx, dy, sp.w, sh); else ctx.drawImage(sp.cv, 0, sy, sp.w, sh, dx, dy, sp.w * f, sh * f); return; }
    for (let i = Math.floor(sy / sp.sh), e = sy + sh; i * sp.sh < e; i++) { const a = Math.max(sy, i * sp.sh), b = Math.min(e, (i + 1) * sp.sh, sp.h); if (b <= a) continue;
      const cv = stripOf(sp, i); if (!cv) continue; if (f === 1) ctx.drawImage(cv, 0, a - i * sp.sh, sp.w, b - a, dx, dy + (a - sy), sp.w, b - a); else ctx.drawImage(cv, 0, a - i * sp.sh, sp.w, b - a, dx, dy + (a - sy) * f, sp.w * f, (b - a) * f); }
  }
  const drawSprite = (sp, x, y, k = 1) => { const f = T / sp.res * k; blitRows(sp, 0, sp.h, x - sp.ox * T * k, y - sp.oy * T * k, f); };
  const TREE_LOOK = { 0: { wide: 1.05 }, 2: { wide: 0.8, bark: "#e9e4dc", marks: true, greens: ["#4d7c0f", "#5a8f2a", "#6aa832", "#7cbf3a", "#93d04a"] },
    3: { wide: 0.75, bark: "#c9c7b3", greens: ["#5a7a1f", "#6f9228", "#86a83a", "#a3c24e", "#c2d86a"] }, 4: { wide: 1.25, bark: "#5e4630", greens: ["#3f5e2c", "#4f6f33", "#5f803b", "#74934a", "#8aa85a"] } };
  // (Matthew: "the willow trees should look much better"; "look at real examples", and three photographs of weeping willows)
  // A weeping willow as the photographs have it: a broad dome, as wide as it is tall or wider; a thick, gnarled trunk leaning a
  // little, mossy on its lit side, splitting low into sinuous limbs that arch up and out and droop at their tips; and the leaves
  // in tassels hanging in layers from the limbs, behind and in front, the curtain reaching nearly to the ground, gaps in it
  // showing the trunk and limbs inside; yellow-green, or (one in three) silvery blue-green; lit from the east, where the sun is.
  // In two parts: its back (the back curtains, the trunk, the limbs) and its front (the front curtains, the light on them)
  function taper3(g, p0, p1, p2, p3, w0, w1, fill) {
    const L = [], R = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, mt = 1 - t;
      const x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0], y = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
      const dx = 3 * mt * mt * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]), dy = 3 * mt * mt * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
      const d = hyp(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2; L.push([x - dy / d * w, y + dx / d * w]); R.push([x + dy / d * w, y - dx / d * w]); }
    poly(g, [...L, ...R.reverse()], fill);
  }
  function weepingWillow(g, t, hT, u, part) {
    const r = seededR(t.seed + 9), h = hT * u, W = h * (0.62 + 0.12 * r(1)), lean = (r(2) - 0.5) * u * 1.2, blue = t.seed % 3 === 0;
    const back = blue ? ["#3e5a55", "#4d6c66", "#5d7d76"] : ["#4a6418", "#5a7820", "#6b8a26"], front = blue ? ["#6f948b", "#86a9a0", "#a3c2b9"] : ["#86a92e", "#a2c23e", "#bcd75a"], hi = blue ? "#cfe0da" : "#dcec86";
    const bark = "#4e3e2c", moss = "rgba(120,140,60,0.45)";
    const top = x => -h * (0.98 - 0.55 * (x / W) ** 2) + (r(x / u * 1.7 + 3) - 0.5) * u * 0.6;   // (the dome)
    // (a tassel: a narrow strip of small leaves, tapering, hanging from y0 to y1, swaying a little; its edges ragged)
    const tassel = (x, y0, y1, col, wid) => { const n = Math.max(4, Math.round((y1 - y0) / (u * 0.22))), sway = (r(x * 1.3 + y0) - 0.5) * u * 0.5, L = [], R = [];
      for (let k = 0; k <= n; k++) { const q = k / n, cx = x + sway * q * q, cy = y0 + (y1 - y0) * q, w = wid * (1 - 0.75 * q) * (k % 2 ? 1.25 : 0.8); L.push([cx - w, cy]); R.push([cx + w, cy + u * 0.06]); }
      poly(g, [...L, ...R.reverse()], col); };
    const layer = (cols, y0off, gap, dw, step) => { for (let x = -W; x <= W; x += u * step) { if (r(x * 2.9 + y0off) < gap) continue;
      const xx = x + (r(x * 5.1) - 0.5) * u * 0.2, edge = Math.abs(xx) / W, y0 = top(xx) + y0off * h + r(x * 3.7) * u * 0.6;
      const y1 = -u * (0.15 + 0.9 * r(x * 7.3 + y0off)) - (1 - edge) * h * 0.08 * r(x * 1.1);
      if (y1 - y0 < u) continue; tassel(xx, y0, y1, cols[Math.floor(r(x * 4.3 + y0off) * 3)], u * dw); } };
    if (part === "back") {
      layer(back, 0, 0.08, 0.2, 0.26);
      // the trunk, gnarled and leaning, its foot flaring, moss on its lit side; the limbs, sinuous, arching out and drooping
      const fx = lean, fy = -h * 0.3;
      taper3(g, [0, u * 0.05], [u * 0.25, -h * 0.1], [lean * 0.5 - u * 0.2, -h * 0.2], [fx, fy], u * 1.05, u * 0.75, bark);
      for (const e of [-1, 1]) { g.fillStyle = bark; g.beginPath(); g.moveTo(e * u * 0.3, -u * 0.8); g.quadraticCurveTo(e * u * 0.45, -u * 0.15, e * u * 1.0, u * 0.05); g.lineTo(e * u * 0.1, u * 0.05); g.closePath(); g.fill(); }
      g.strokeStyle = "rgba(25,18,10,0.5)"; g.lineWidth = Math.max(1, u / 18);
      for (let j = 0; j < 5; j++) { const f = (j / 4 - 0.5) * 0.8; g.beginPath(); g.moveTo(f * u, 0); g.bezierCurveTo(f * u + u * 0.2, -h * 0.1, lean * 0.5 + f * u * 0.6, -h * 0.2, fx + f * u * 0.5, fy); g.stroke(); }
      g.fillStyle = moss; g.beginPath(); g.ellipse(u * 0.25, -h * 0.12, u * 0.18, h * 0.09, 0.1, 0, 7); g.fill();
      for (let k = 0; k < 5; k++) { const side = k - 2, a = -Math.PI / 2 + side * 0.5 + (r(k + 20) - 0.5) * 0.25, reach = W * (0.55 + 0.35 * r(k + 30));
        const p3 = [fx + Math.cos(a) * reach * 1.25, fy + Math.sin(a) * h * 0.5 + h * 0.12 * Math.abs(side) * 0.6];
        taper3(g, [fx, fy], [fx + Math.cos(a) * reach * 0.25, fy - h * (0.3 + 0.1 * r(k + 40))], [p3[0] * 0.8, p3[1] - h * 0.25], p3, u * (0.55 - 0.06 * Math.abs(side)), u * 0.1, bark);
        g.fillStyle = moss; g.beginPath(); g.ellipse(fx + Math.cos(a) * reach * 0.3 + u * 0.1, fy - h * 0.2, u * 0.12, u * 0.4, a + 1.6, 0, 7); g.fill();
        g.strokeStyle = bark; g.lineWidth = Math.max(1, u / 16); g.beginPath(); for (let j = 0; j < 4; j++) { const q = 0.45 + j * 0.14, x0 = fx + (p3[0] - fx) * q, y0 = fy - h * 0.28 + (p3[1] - fy + h * 0.28) * q;
          g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (r(k * 9 + j) - 0.5) * u * 1.4, y0 - u * 0.6, x0 + (r(k * 7 + j) - 0.5) * u * 1.8, y0 + u * 0.9); } g.stroke(); }
      return; }
    // the curtains in front, gaps in them; the light along the east and the top
    layer(front, 0.06, 0.3, 0.22, 0.3);
    layer([front[2], hi, front[1]], 0.1, 0.62, 0.16, 0.34);
    g.globalAlpha = 0.55; for (let x = W * 0.1; x <= W; x += u * 0.4) { if (r(x * 8.1) < 0.4) continue; const y0 = top(x) + u * 0.2, y1 = y0 + h * (0.2 + 0.3 * r(x * 6.6)); tassel(x, y0, y1, hi, u * 0.1); } g.globalAlpha = 1;
  }
  // (two pictures of each tree: its back, seen always, and its front, faded away while the gnome is under the tree, so the
  // inside shows, as a cutaway (Matthew: "when we go under a tree, we should reveal the 'cut away'"; "same for other trees,
  // but especially willows since they have low hanging leaves"; "on the ground surface", "esp near water"): a willow's back
  // curtains, trunk and limbs, and its front curtains; another tree bare, its trunk and limbs, and whole)
  function tallCrown(t, hT, u) {
    const r = seededR(t.seed + 21), h = hT * u, topY = -h * 0.55;
    const tw = Math.max(0.9 * u, h * 0.026), tw1 = tw * 0.62, sd = r(4) < 0.5 ? -1 : 1;
    const L = growLimbs(r, [
      { x: 0, y: topY + 0.3 * u, a: -Math.PI / 2 + (r(1) - 0.5) * 0.2, len: h * 0.085, w: tw1 * 0.85, lvl: 3, flare: 1.2 },
      { x: -0.05 * u, y: topY + 1.0 * u, a: -Math.PI / 2 - 0.7 - 0.2 * r(2), len: h * 0.08, w: tw1 * 0.72, lvl: 3, flare: 1.3 },
      { x: 0.05 * u, y: topY + 1.8 * u, a: -Math.PI / 2 + 0.7 + 0.2 * r(3), len: h * 0.08, w: tw1 * 0.72, lvl: 3, flare: 1.3 },
      { x: sd * 0.1 * u, y: topY + 3.6 * u, a: -Math.PI / 2 + sd * (1.1 + 0.2 * r(5)), len: h * 0.06, w: tw1 * 0.5, lvl: 2, flare: 1.4 }], { up: 0.22, spread: 0.6, shrink: 0.66, wob: 0.15 });
    L.segs.push({ P: [[0, u * 0.05], [u * 0.2, topY * 0.33], [-u * 0.14, topY * 0.68], [0, topY + 0.2 * u]], w0: tw, w1: tw1, lvl: 4, k: t.seed + 7 });
    L.tw = tw; return L;
  }
  // (Matthew: "geometry/clipping bug?") A tall tree (by a great tree, its bridge's and its house's) grown as a great tree's crown
  // is: its trunk tapering up into three limbs leaving it at heights a little apart, and one lower, each forking again and
  // again (growLimbs), leaf pads of a tree's size at their ends and their inner forks; not Dress Up's small tree drawn large,
  // whose pads came out as slabs nine tiles wide and ran past the edges of its picture
  function paintTall(g, t, hT, u, part) {
    const r = seededR(t.seed + 21), h = hT * u, bark = "#6b4a2b", topY = -h * 0.55, greens = ["#1f4f24", "#285e2a", "#2f7d32", "#3a8a3c", "#47a047", "#58b050"];
    const L = tallCrown(t, hT, u), tw = L.tw;
    const padAt = (x, y, sc, col, j) => { g.save(); g.translate(x, y); const k = u * sc / 200; g.scale(k * (r(j) < 0.5 ? -1 : 1), k); pad(g, Math.floor(r(j + 1) * 8), 0, 0, 1, 1, col); g.restore(); };
    if (part !== "back") { L.mids.forEach(([x, y], i) => padAt(x + (r(i + 260) - 0.5) * u, y + u * 0.2, 2.6 + 0.6 * r(i + 270), greens[Math.floor(r(i + 280) * 2)], i * 5 + 1300));
      L.tips.forEach(([x, y], i) => padAt(x + (r(i + 300) - 0.5) * u * 0.6, y - u * 0.2, 2.1 + 0.7 * r(i + 310), greens[Math.floor(r(i + 320) * 2)], i * 5 + 400)); }
    for (const e of [-1, 1]) { g.fillStyle = bark; g.beginPath(); g.moveTo(e * tw * 0.35, -u * 0.9); g.quadraticCurveTo(e * tw * 0.5, -u * 0.12, e * (tw * 0.6 + u * 0.55), u * 0.05); g.lineTo(e * tw * 0.1, u * 0.05); g.closePath(); g.fill(); }
    drawLimbs(g, L, bark, u, 1);
    if (part !== "back") { L.mids.forEach(([x, y], i) => { if (r(i + 1400) < 0.5) padAt(x + (r(i + 1410) - 0.5) * u * 1.2, y + u * 0.3, 1.9 + 0.6 * r(i + 1420), greens[2 + Math.floor(r(i + 1430) * 2)], i * 5 + 1500); });
      L.tips.forEach(([x, y], i) => { padAt(x + (r(i + 500) - 0.5) * u, y + u * 0.45, 1.7 + 0.6 * r(i + 510), greens[2 + Math.floor(r(i + 520) * 3)], i * 5 + 600);
        if (r(i + 530) < 0.45) padAt(x + (r(i + 540) - 0.5) * u * 1.4, y - u * 0.6, 1.4 + 0.5 * r(i + 550), greens[3 + Math.floor(r(i + 560) * 3)], i * 5 + 700); }); }
  }
  function treeSprite(t, part = "front") {
    const hT = t.h * (t.tall ? 1.45 : 1) * (t.kind === 4 ? 1.1 : 1), wT = (t.tall ? 0.75 : t.kind === 1 ? 0.5 : t.kind === 4 ? 1.05 : 0.95 * (TREE_LOOK[t.kind] || TREE_LOOK[0]).wide) * hT + 2;
    // (2026-12-01: every tree painted by Hazel when the trees are, draw/Trees.hz: the tall ones, the willows, the pines, the leafy ones)
    const hz = treesHz(), back = part === "back", inHazel = f => (g, u) => treesPaint(g, () => f(u));
    if (t.tall) { const B = tallBox(t); return sprite(`tree:${t.kind}:${t.h}:${t.seed}:1:${part}${hz ? ":hz" : ""}`, B.w, B.h, B.ox, B.oy,
      hz ? inHazel(u => TRH.fn.tall(u, Math.PI, hT, t.seed, back, TRH.buf, TRH.at)) : (g, u) => paintTall(g, t, hT, u, part)); }
    const half = (t.kind === 1 ? 0.36 : t.kind === 4 ? 0.68 : 0.58 * (TREE_LOOK[t.kind] || TREE_LOOK[0]).wide) * hT + 1.5, up = (t.kind === 1 ? 1.2 : 1.08) * hT + 1.5;
    if (hz) return sprite(`tree:${t.kind}:${t.h}:${t.seed}:0:${part}:hz`, half * 2, up + 1, half, up, inHazel(u =>
      t.kind === 4 ? TRH.fn.willow(u, Math.PI, hT, t.seed, back, TRH.buf, TRH.at) : t.kind === 1 ? TRH.fn.pine(u, Math.PI, hT, t.h, t.seed, back, TRH.buf, TRH.at)
        : TRH.fn.leafy(u, Math.PI, hT, t.seed + 1, t.kind, back, TRH.buf, TRH.at)));
    return sprite(`tree:${t.kind}:${t.h}:${t.seed}:0:${part}`, half * 2, up + 1, half, up, (g, u) => {
      if (t.kind === 4) { weepingWillow(g, t, hT, u, part); return; }
      if (t.kind === 1) { const sc = hT * 1.1 * u / 200; g.scale(sc, sc);
        if (part === "back") { g.fillStyle = "#5e3d22"; g.beginPath(); g.moveTo(-6, 2); g.lineTo(-2, -190); g.lineTo(2, -190); g.lineTo(6, 2); g.fill();
          g.strokeStyle = "#5e3d22"; g.lineWidth = 3; g.beginPath(); for (let j = 0; j < 7; j++) { const y = -30 - j * 22, w = 50 * (1 - j / 8); g.moveTo(0, y); g.lineTo(-w, y + 10); g.moveTo(0, y - 6); g.lineTo(w, y + 4); } g.stroke(); return; }
        pineTree(g, t.seed + 1, ["#1f5f3a", "#245f34", "#2a6b3c"][t.seed % 3], 6 + Math.floor(t.h / 5)); return; }
      const sc = hT * u / 330; g.scale(sc, sc); leafyTree(g, t.seed + 1, { ...(TREE_LOOK[t.kind] || TREE_LOOK[0]), bare: part === "back", tile: 330 / hT, px: sc });
    });
  }
  // (Matthew: "let's polish up the roots that reach the sloped ground --- we need branching into the ground, like mangrove
  // forests, in general") Each tree's roots branch out from its trunk above the ground and arch down into it, as a mangrove's
  // do: two or three each side, from a little way up the trunk, out a tile or two and down to the ground where they land (lower,
  // and longer, where the ground falls away, down a bank); by the water, more of them and longer, down into the water to the
  // bed. Each a tapering curve of bark, a rootlet off the bigger ones, its top lit
  const propLRU = [];   // (the trees whose prop roots are painted: the forty last seen)
  function drawPropRoots(t, x, y, s) {
    if (!t.alive || t.grow < 0.6) return;
    const key = s + ":" + y + (LINE ? ":line" : ""), P2 = t.props;
    if (!P2 || P2.key !== key) { if (P2) dropCanvas(P2.cv); const ox = 6 * s, oy = 2.5 * s, cv2 = newCanvas(12 * s, 8 * s);
      const g = cv2.getContext("2d"); g.translate(ox - x, oy - y);
      // (2026-12-01: painted by Hazel when the trees are, PinesWillows.hz's props: whether the tree is by a river, and where a root
      // would land in each column round it, handed in)
      if (treesHz()) { const wet = S.rivers.some(R => Math.abs(t.x + 0.5 - (R.x + R.w / 2)) < R.w / 2 + 7), lands = [];
        for (let c0 = t.x - 6; c0 <= t.x + 6; c0++) { if (!inside(c0, surf0[c0] || 0)) { lands.push(-1e9); continue; } const R = riverAt(c0 + 0.5); const ey = R ? R.bed[Math.max(0, Math.min(R.w - 1, c0 - R.x))] : landY(c0); lands.push(Math.min(ey, landY(t.x) + 4) + 0.15); }
        const Pk = TRH.pic || (TRH.pic = { buf: new Float32Array(1 << 14), at: new Int32Array(1), calls: 0 }); hzPaint(g, Pk, () => TRH.fn.props(s, t.seed, t.kind, t.h, !!t.tall, t.x, x, y, wet, lands, Pk.buf, Pk.at)); }
      else paintPropRoots(LINE ? lineCtx(g) : g, t, x, y, s);
      t.props = { key, cv: cv2, ox, oy };
      propLRU.push(t); if (propLRU.length > (IOS ? 16 : 40)) { const o = propLRU.shift(); if (o !== t && o.props) { dropCanvas(o.props.cv); o.props = null; } } }
    ctx.drawImage(t.props.cv, x - t.props.ox, y - t.props.oy);
  }
  function paintPropRoots(ctx, t, x, y, s) {
    const r = seededR(t.seed * 3 + 17), hT = t.h * (t.tall ? 1.45 : 1) * (t.kind === 4 ? 1.1 : 1), trunkW = t.tall ? Math.max(0.9, hT * 0.026) : t.kind === 1 ? 0.3 : Math.min(1.1, 0.075 * hT);
    const wet = S.rivers.some(R => Math.abs(t.x + 0.5 - (R.x + R.w / 2)) < R.w / 2 + 7), per = (wet ? 4 : 2) + (t.kind === 4 ? 1 : 0), bark = t.kind === 2 ? "#cfc8bc" : t.kind === 3 ? "#b9b6a3" : "#5e4630";
    for (const sd of [-1, 1]) for (let k = 0; k < per; k++) { const q = j => r(sd * 50 + k * 7 + j);
      const x0 = x + sd * trunkW * (0.25 + 0.2 * q(1)) * s, y0 = y - (0.25 + (wet ? 0.9 : 0.5) * q(2)) * s;
      const reach = (wet ? 1.2 : 0.7) + (wet ? 1.6 : 0.9) * q(3) + trunkW * 0.5, ex = t.x + 0.5 + sd * reach, ec = Math.floor(ex);
      if (!inside(ec, surf0[ec] || 0)) continue;
      const R = riverAt(ec + 0.5); let ey = R ? R.bed[Math.max(0, Math.min(R.w - 1, ec - R.x))] : landY(ec); ey = Math.min(ey, landY(t.x) + 4) + 0.15;
      const X1 = ex * s, Y1 = ey * s, w0 = (0.12 + 0.08 * q(4)) * s * Math.min(1.4, 0.6 + trunkW * 0.5);
      const cx1 = x0 + (X1 - x0) * 0.45, cy1 = Math.min(y0, Y1) - (0.25 + 0.35 * q(5)) * s;
      taper(ctx, [x0, y0], [cx1, cy1], [X1, Y1], w0, w0 * 0.3, bark);
      ctx.strokeStyle = "rgba(255,240,215,0.22)"; ctx.lineWidth = Math.max(1, w0 * 0.25); ctx.beginPath(); ctx.moveTo(x0, y0 - w0 * 0.3); ctx.quadraticCurveTo(cx1, cy1 - w0 * 0.3, X1, Y1 - w0 * 0.2); ctx.stroke();
      if (q(6) < 0.6) { const t2 = 0.55 + 0.2 * q(7), mx = (1 - t2) * (1 - t2) * x0 + 2 * t2 * (1 - t2) * cx1 + t2 * t2 * X1, my = (1 - t2) * (1 - t2) * y0 + 2 * t2 * (1 - t2) * cy1 + t2 * t2 * Y1;
        const lx = mx + sd * (0.3 + 0.4 * q(8)) * s; taper(ctx, [mx, my], [lx - sd * 0.1 * s, my + 0.1 * s], [lx, Y1 + 0.05 * s], w0 * 0.45, w0 * 0.15, bark); } }
  }
  // (how far each tree is opened: the gnome under its crown, on the land or in the water beside it)
  function underTree(t) {
    const g = S.g; if (!g) return false;
    const hT = t.h * (t.kind === 4 ? 1.1 : 1), half = (t.kind === 1 ? 0.35 : t.kind === 4 ? 0.75 : 0.55) * hT, gx = g.x / 1000, gy = g.y / 1000, foot = surf0[t.x];
    return Math.abs(gx - (t.x + 0.5)) < half && gy <= foot + 2.5 && gy >= foot - hT * 0.8;
  }
  // (0.0.102; Matthew: "bushes scale up by 3x as well, and add detail where appropriate") A bush three times as big, about seven
  // tiles across and four and a half tall: woody stems fanning up out of the ground, a twig off each; leaf pads in a dome, the
  // back ones darker, the front lighter; small leaves catching the light on the front; and by its kind (World.plan's v), red
  // berries in clusters (2), white blossoms (1), or only leaves (0)
  const BUSH_GREENS = [["#1f4f24", "#285e2a", "#2f7d32", "#3a8a3c", "#47a047", "#58b050"], ["#2b4a1c", "#375f24", "#46742c", "#558a35", "#68a040", "#7fb54e"], ["#1d4630", "#265a3a", "#2f6e44", "#3b8250", "#48965c", "#5aaa6a"]];
  // ---- trees: begin (2026-12-01; Matthew: "Yes, the trees") The trees' and bushes' kept pictures in Hazel (draw/Trees.hz), as the
  // houses' are: the picture's calls written into a buffer and replayed into the picture the page keeps, the same calls with the
  // same numbers (node/trees-check.mjs). First the bushes, with the leaf pads the trees share
  const TRH = { mode: ["act", "js"].includes(Q.get("trees")) ? Q.get("trees") : kept("trees", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
    buf: new Float32Array(1 << 18), at: new Int32Array(1), calls: 0 };
  async function treesBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    // (two programs: Trees.hz, the bushes, the leafy and the tall trees, which share the leaf pads and the limbs; PinesWillows.hz,
    // the pines and the willows. In one module, 97 top-level lets, building it in the page overflowed the browser's stack)
    try { if (!TRH.src) { const [pre, mod, mod2] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Trees.hz?v=" + Date.now()), text("draw/PinesWillows.hz?v=" + Date.now())]); TRH.src = { pre, mod, mod2 }; } }
    catch (e) { TRH.err = String(e && e.message || e); return { ok: false, err: TRH.err }; }
    const t0 = TNOW(); let J;
    try { const J1 = jitPart({ preamble: preambleFor(TRH.src.pre, TRH.src.mod), modules: [{ name: "Trees", text: TRH.src.mod }], tail: "(bush = Trees.bush, leafy = Trees.leafy, tall = Trees.tall, great = Trees.great, fallen = Trees.fallen)" });
      const J2 = jitPart({ preamble: preambleFor(TRH.src.pre, TRH.src.mod2), modules: [{ name: "PinesWillows", text: TRH.src.mod2 }], tail: "(pine = PinesWillows.pine, willow = PinesWillows.willow, props = PinesWillows.props)" });
      J = J1 && J1.ok && J1.compiled && J2 && J2.ok && J2.compiled ? { ok: true, compiled: true, value: { ...J1.value, ...J2.value } } : { ok: false, compiled: false, errors: [...((J1 && J1.errors) || []), ...((J2 && J2.errors) || [])], reason: (J1 && J1.reason) || (J2 && J2.reason) }; }
    catch (e) { TRH.err = String(e && e.message || e); return { ok: false, err: TRH.err }; }
    TRH.ms = TNOW() - t0; TRH.fn = J && J.ok && J.compiled && J.value && ["bush", "leafy", "pine", "willow", "tall", "great", "fallen", "props"].every(k => typeof J.value[k] === "function") ? J.value : null;
    if (!TRH.fn) TRH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!TRH.fn, compiled: !!(J && J.compiled), ms: Math.round(TRH.ms), err: TRH.err };
  }
  const treesHz = () => TRH.mode !== "js" && !!TRH.fn && !LINE;
  // (a picture by Hazel: its calls into the buffer, the buffer made larger and the calls written again if they did not fit, then
  // replayed onto the picture's own canvas)
  function treesPaint(g, call) {
    // (compiled Hazel checks its writes' bounds, and throws IndexOutOfBounds past the end, so a picture too big is painted again
    // into a buffer twice as large)
    for (;;) { TRH.at[0] = 0; try { call(); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds" && TRH.buf.length < 1 << 26) { TRH.buf = new Float32Array(TRH.buf.length * 2); continue; } throw e; }
      if (TRH.at[0] <= TRH.buf.length) break; TRH.buf = new Float32Array(TRH.at[0] * 2); }
    TRH.calls++; const k = ctx; ctx = g; try { replayCalls(TRH.buf, TRH.at[0]); } finally { ctx = k; }
  }
  const bushSprite = b => treesHz() ? sprite(`bush:${b.x}:${b.v}:hz`, 9, 6, 4.5, 5.6, (g, u) => treesPaint(g, () => TRH.fn.bush(u, Math.PI, b.x, b.v, TRH.buf, TRH.at))) : bushSpriteJS(b);
  // ---- trees: end
  const bushSpriteJS = b => sprite(`bush:${b.x}:${b.v}`, 9, 6, 4.5, 5.6, (g, u) => { const r = seededR(b.x * 7 + b.v), G = BUSH_GREENS[b.v % 3]; g.scale(u / 40, u / 40);   // (40 to a tile)
    g.fillStyle = "rgba(0,0,0,0.16)"; g.beginPath(); g.ellipse(0, 3, 140, 9, 0, 0, 7); g.fill();
    g.lineCap = "round"; g.strokeStyle = "#5a4128";
    for (let i = 0; i < 7; i++) { const x0 = (r(i + 70) - 0.5) * 36, a = (i / 6 - 0.5) * 2.1 + (r(i + 71) - 0.5) * 0.3, L = 100 + 50 * r(i + 72), x1 = x0 + Math.sin(a) * L, y1 = -Math.cos(a) * L * 0.85 - 18;
      g.lineWidth = 7 - (i % 3) * 1.5; g.beginPath(); g.moveTo(x0, 3); g.quadraticCurveTo(x0 + Math.sin(a) * L * 0.25, -L * 0.45, x1, y1); g.stroke();
      const tx = x0 + Math.sin(a) * L * 0.55, ty = -L * 0.5; g.lineWidth = 2.5; g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + (a >= 0 ? 1 : -1) * (18 + 10 * r(i + 73)), ty - 20); g.stroke(); }
    for (let i = 0, n = 22; i < n; i++) { const k = i / n, ang = Math.PI * (0.06 + 0.88 * r(i)), rad = (0.35 + 0.65 * Math.sqrt(r(i + 10))) * (1 - k * 0.3);
      pad(g, Math.floor(r(i + 30) * 8), Math.cos(ang) * 118 * rad, 12 - Math.sin(ang) * 150 * rad * (0.8 + 0.2 * (1 - k)), 0.3 + 0.14 * r(i + 40), 0.9 + 0.5 * r(i + 50), G[Math.min(5, Math.floor(k * 6))]); }
    g.globalAlpha = 0.75; for (let i = 0; i < 46; i++) { const ang = Math.PI * (0.05 + 0.9 * r(i + 100)), rad = Math.sqrt(r(i + 110));
      g.fillStyle = r(i + 120) < 0.55 ? G[5] : "#9ccc65"; g.beginPath(); g.ellipse(Math.cos(ang) * 112 * rad, -Math.sin(ang) * 140 * rad - 8, 7, 3.2, (r(i + 130) - 0.5) * 2.4, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (b.v === 2) for (let i = 0; i < 13; i++) { const ang = Math.PI * (0.1 + 0.8 * r(i + 150)), rad = 0.3 + 0.65 * r(i + 160), cx = Math.cos(ang) * 110 * rad, cy = -Math.sin(ang) * 135 * rad - 10;
      for (let k = 0; k < 3; k++) { const bx = cx + (k - 1) * 6, by = cy + (k === 1 ? -5 : 0); g.fillStyle = "#b91c1c"; g.beginPath(); g.arc(bx, by, 5, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.arc(bx - 1.5, by - 1.8, 1.4, 0, 7); g.fill(); } }
    if (b.v === 1) for (let i = 0; i < 16; i++) { const ang = Math.PI * (0.08 + 0.84 * r(i + 170)), rad = 0.3 + 0.68 * r(i + 180), cx = Math.cos(ang) * 112 * rad, cy = -Math.sin(ang) * 138 * rad - 10;
      g.fillStyle = r(i + 190) < 0.3 ? "#f9d7e3" : "#fbfbf5"; for (let k = 0; k < 5; k++) { const a = k * 1.2566 + r(i + 200); g.beginPath(); g.ellipse(cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 4.5, 4, 2.6, a, 0, 7); g.fill(); }
      g.fillStyle = "#f2c12e"; g.beginPath(); g.arc(cx, cy, 2.2, 0, 7); g.fill(); } });
  // (a felled tree: falling for a second, then a stump; a sapling grows, its picture drawn small)
  function drawTree(t, x, y) {
    const c = ctx;
    if (!t.alive) {
      const f = Math.min(1, (S.frame - t.fallAt) / 50);
      c.fillStyle = "#5e4630"; c.fillRect(x - 0.2 * T, y - 0.35 * T, 0.4 * T, 0.35 * T); c.fillStyle = "#d9b98a"; c.beginPath(); c.ellipse(x, y - 0.35 * T, 0.2 * T, 0.08 * T, 0, 0, 7); c.fill();
      c.strokeStyle = "#a8875e"; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y - 0.35 * T, 0.1 * T, 0.04 * T, 0, 0, 7); c.stroke();
      if (f < 1) { c.save(); c.translate(x, y - 0.35 * T); c.rotate((t.fallDir || 1) * f * Math.PI / 2); c.globalAlpha = 1 - f * 0.6; drawSprite(treeSprite(t), 0, 0.35 * T); c.restore(); }
      return; }
    const k = t.tall ? 1 : t.grow;
    t.open = (t.open || 0) + ((underTree(t) ? 1 : 0) - (t.open || 0)) * 0.12;
    const lean = sway(t.seed, t.kind === 1 ? 0.6 : t.kind === 4 ? 0.8 : 1);
    // (in bands, each pushed across by the sway: a willow's front curtains in seven, its back in four, a tree in six; ten each had
    // cost 4 ms a willow a frame)
    if (t.open > 0.02 || t.kind === 4) { drawSwaying(treeSprite(t, "back"), x, y, k, lean, false, 4); ctx.globalAlpha = 1 - 0.85 * t.open; }
    drawSwaying(treeSprite(t, "front"), x, y, k, t.kind === 4 ? lean * 1.8 : lean, t.kind === 4, t.kind === 4 ? 7 : 6); ctx.globalAlpha = 1;
  }
  // (Matthew: "let's draw more flowers that also are affected by wind"; "esp strong wind blows the flowers dramatically") The
  // flowers of a tile (World.plan: a daisy, a poppy, a bluebell, a buttercup, a lupine; one to three of them), each on its stem,
  // bowing the way the wind blows and fluttering at its own pace; in a strong wind bent right over, their petals streaming
  // out behind, some blown off
  const PETAL = ["#fbfbf7", "#d7261e", "#5b6fd6", "#f6c915", "#9b5bd1"];
  function drawFlowers(f, x0, y0, now) {
    const c = ctx, s = T, w = S.windNow || 0, aw = Math.min(1.4, Math.abs(w));
    // (0.0.102; Matthew: "flowers get bigger, since gnomes are not people; they are the size of about 6 to 12 inches, like the
    // height of a small flower") each about as tall as a gnome, or taller (a lupine): twice as tall as before, their heads and leaves
    // twice the size, fewer to a tile
    const n = f.n;
    for (let k = 0; k < n; k++) {
      const seed = f.x * 7 + k * 13, x = x0 + (k - (n - 1) / 2) * (1.1 / n) * s + ((seed % 5) - 2) * 0.05 * s, h = s * (0.85 + 0.22 * (seed % 4)) * (f.v === 4 ? 1.3 : 1);
      const flutter = Math.sin(now / (330 - 140 * Math.min(1, aw)) + seed * 0.7), bend = Math.max(-1.35, Math.min(1.35, w * 1.05 + (0.1 + 0.42 * aw) * flutter * 0.6));
      const tx = x + Math.sin(bend) * h, ty = y0 - Math.cos(bend) * h;
      c.strokeStyle = "#4d7c0f"; c.lineWidth = Math.max(1, s * 0.06); c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + Math.sin(bend) * h * 0.25, y0 - h * 0.62, tx, ty); c.stroke();
      c.fillStyle = "#5a8f2a"; c.beginPath(); c.ellipse(x + Math.sin(bend) * h * 0.18 + s * 0.1, y0 - h * 0.35, s * 0.14, s * 0.045, -0.6 + bend, 0, 7); c.fill();
      c.fillStyle = "#4d7c0f"; c.beginPath(); c.ellipse(x + Math.sin(bend) * h * 0.1 - s * 0.09, y0 - h * 0.2, s * 0.12, s * 0.04, 0.6 + bend, 0, 7); c.fill();
      c.save(); c.translate(tx, ty); c.rotate(bend); c.scale(2.6, 2.6);
      const stream = Math.max(0, aw - 0.55) * 1.6 * Math.sign(w);   // (in a strong wind, the petals drawn out downwind)
      const petal = (a, len, wid, col) => { c.save(); c.rotate(a); c.translate(0, -len / 2); c.scale(1 + Math.abs(stream) * 0.8, 1); c.fillStyle = col; c.beginPath(); c.ellipse(stream * s * 0.03, 0, wid, len / 2, 0, 0, 7); c.fill(); c.restore(); };
      if (f.v === 0 || f.v === 3) { const n = f.v === 0 ? 8 : 5; for (let j = 0; j < n; j++) petal(j * 6.283 / n + (stream > 0 ? 0.3 : stream < 0 ? -0.3 : 0), s * (f.v === 0 ? 0.13 : 0.09), s * (f.v === 0 ? 0.03 : 0.045), PETAL[f.v]);
        c.fillStyle = f.v === 0 ? "#f2c12e" : "#e8a50c"; c.beginPath(); c.arc(0, 0, s * 0.04, 0, 7); c.fill(); }
      else if (f.v === 1) { for (const a of [-0.9, -0.3, 0.3, 0.9]) petal(a, s * 0.13, s * 0.07, PETAL[1]); c.fillStyle = "#1f1a17"; c.beginPath(); c.arc(0, -s * 0.03, s * 0.035, 0, 7); c.fill(); }
      else if (f.v === 2) { c.strokeStyle = "#4d7c0f"; c.lineWidth = Math.max(1, s * 0.025); for (let j = 0; j < 3; j++) { const bx = (j - 1) * s * 0.06, by = j * s * 0.07; c.beginPath(); c.moveTo(0, by); c.quadraticCurveTo(bx + s * 0.05, by, bx + s * 0.07, by + s * 0.06); c.stroke();
        c.fillStyle = PETAL[2]; c.beginPath(); c.moveTo(bx + s * 0.03, by + s * 0.05); c.quadraticCurveTo(bx + s * 0.07, by + s * 0.17, bx + s * 0.11, by + s * 0.05); c.closePath(); c.fill(); } }
      else { for (let j = 0; j < 7; j++) { c.fillStyle = j < 2 ? "#c69ae8" : PETAL[4]; c.beginPath(); c.ellipse((j % 2 ? 1 : -1) * s * 0.025, -j * s * 0.045, s * 0.035 * (1 + Math.abs(stream) * 0.5), s * 0.025, 0, 0, 7); c.fill(); } }
      c.restore();
      if (aw > 0.85 && Math.random() < 0.004 * aw && S.leaves.length < 160) S.leaves.push({ x: tx / s, y: ty / s, vy: 0.002, a: Math.random() * 6, life: 0, col: PETAL[f.v], petal: true });
    }
  }
  // (Matthew: "rivers creeks and so on -- -should have aquatic plants anchored on the bottom, sometimes"; "let's also have lily
  // pads that float on top with roots that extend down into the pond bed (or very edge of river)"; "lily pads have locus flowers
  // --- realistic ones") Each river's plants, placed once from the river itself: here and there on its bed tape grass (long
  // ribbons, where it is deep), pondweed (a stem of oval leaves) and milfoil (a stem in feathery whorls); in the shallows at its
  // edges reeds and bulrushes standing up out of the water; and where the water is five rows deep or less, toward the banks,
  // clumps of lily pads, each pad floating on the waves on its stem from a rhizome rooted in the bed; over some a lotus, its
  // bloom held up out of the water on its own stalk, or a bud. None where a lodge stands.
  function plantRiver(R) {
    // (2026-12-01: grown in Hazel, make/Plants.hz plants: each kind's own fields kept, in the page's order)
    if (makeHz()) { const spans = S.lodges.filter(L => L.river === R).map(L => ({ a: L.x - 1, b: L.x + L.w }));
      R.plants = MKH.fn.plants(R.x, R.w, R.kind, R.level, R.bed, spans).map(p => p.kind === "reed" ? { kind: p.kind, k: p.k, x: p.x, n: p.n, cat: p.cat, seed: p.seed }
        : p.kind === "lily" ? { kind: p.kind, k: p.k, x: p.x, pads: p.pads.map(d => ({ x: d.x, rx: d.rx, notch: d.notch, seed: d.seed })), lotus: p.lotus || null, lx: p.lx, seed: p.seed }
        : { kind: p.kind, k: p.k, x: p.x, n: p.n, hgt: p.hgt, seed: p.seed }); return; }
    const r = seededR(R.x * 31 + R.w * 7 + R.kind), P = []; let j = 0; const q = () => r(j++);
    for (let k = 0; k < R.w; k++) { const c = R.x + k, depth = R.bed[k] - R.level, edge = Math.min(k, R.w - 1 - k);
      if (S.lodges.some(L => L.river === R && c >= L.x - 1 && c <= L.x + L.w)) continue;   // (a dam spans the channel, behind the water: plants grow before it)
      if (edge <= 1 && depth <= 3 && q() < 0.7) P.push({ kind: "reed", k, x: c + 0.2 + q() * 0.6, n: 3 + Math.floor(q() * 4), cat: q() < 0.65, seed: q() * 100 });
      else if (depth >= 1 && q() < 0.42) { const v = q(); P.push({ kind: depth >= 4 && v < 0.5 ? "tape" : v < 0.78 ? "pondweed" : "milfoil", k, x: c + 0.15 + q() * 0.7, n: 4 + Math.floor(q() * 5), hgt: 0.45 + q() * 0.4, seed: q() * 100 }); }
      if (depth >= 1 && depth <= 5 && edge <= 4 && q() < 0.3) { const n = 2 + Math.floor(q() * 3), pads = [];
        for (let i = 0; i < n; i++) pads.push({ x: Math.max(R.x + 0.4, Math.min(R.x + R.w - 0.4, c + 0.5 + (i - (n - 1) / 2) * (0.7 + q() * 0.35))), rx: 0.34 + q() * 0.2, notch: q() * 6.28, seed: q() * 100 });
        P.push({ kind: "lily", k, x: c + 0.5, pads, lotus: q() < 0.5 ? (q() < 0.72 ? "bloom" : "bud") : null, lx: c + 0.3 + q() * 0.4, seed: q() * 100 }); } }
    R.plants = P;
  }
  // (the water's surface over x, in tiles, as the water is drawn: the same waves)
  const waterY = (R, x, now) => { const ww = S.windNow || 0, amp = 0.02 + 0.09 * Math.min(1.2, Math.abs(ww)), ph = now / 380 * (ww >= 0 ? -1 : 1); return R.level + amp * Math.sin(x * 1.9 + ph) + amp * 0.4 * Math.sin(x * 4.3 + ph * 1.7); };
  // (the ground under x, in tiles: the first solid tile down from the water's surface, on a slope its diagonal under x; -1, none
  // within the bed's depth and two more, as where the bed was dug away)
  const bedOf = (R, x) => { const c = Math.floor(x), fx = x - c; if (c < 0 || c >= WW) return -1; const k = Math.max(0, Math.min(R.w - 1, c - R.x)), lim = (R.bed[k] ?? R.level) + 3;
    for (let r = Math.max(0, R.level); r <= lim && r < WH; r++) { const i = at(c, r); if (mat[i] === AIR) continue; const sh = shape[i]; return sh === 1 ? r + 1 - fx : sh === 2 ? r + fx : r; } return -1; };
  // under the water's surface, before the water is laid over them: the plants on the bed, the reeds, the lilies' stems and roots,
  // the lotus's stalk
  function drawRiverUnder(R, s, now) {
    const c = ctx, cur = Math.sin(now / 1700 + R.x) * 0.5 + 0.5;   // (the current, now stronger, now weaker)
    for (const P of R.plants) { const bed = bedOf(R, P.x); if (bed < 0) continue; const x0 = P.x * s, y0 = bed * s + s * 0.08, depth = bed - R.level;
      if (P.kind === "tape") { for (let i = 0; i < P.n; i++) { const h = P.hgt * depth * (0.65 + 0.35 * Math.sin(P.seed + i * 2.1) ** 2) * s, sw = (0.12 + 0.18 * cur) * Math.sin(now / 900 + P.seed + i * 0.8) + 0.12, bx = x0 + (i - P.n / 2) * 0.05 * s;
          taper(c, [bx, y0], [bx + sw * h * 0.35, y0 - h * 0.55], [bx + sw * h * 0.9, y0 - h], s * 0.06, s * 0.015, i % 3 === 0 ? "#5fb34a" : i % 3 === 1 ? "#86c95a" : "#4a9d3e"); } }
      else if (P.kind === "pondweed" || P.kind === "milfoil") { const h = P.hgt * depth * s, sw = (0.08 + 0.1 * cur) * Math.sin(now / 1100 + P.seed) + 0.06;
        const at2 = t => [x0 + sw * h * t * t, y0 - h * t];
        c.strokeStyle = P.kind === "pondweed" ? "#8a9c38" : "#6aa84a"; c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0, y0 - h * 0.5, ...at2(1)); c.stroke();
        const m = P.n + 3;
        if (P.kind === "pondweed") for (let i = 1; i < m; i++) { const t = i / m, [lx, ly] = at2(t), side = i % 2 ? 1 : -1, a = side * (0.9 - 0.4 * t) - sw;
          c.fillStyle = i % 3 === 0 ? "#b2c447" : "#93b83a"; c.beginPath(); c.ellipse(lx + side * s * 0.09, ly, s * 0.12 * (1 - 0.3 * t), s * 0.045, a, 0, 7); c.fill(); }
        else { c.strokeStyle = "#9bd86e"; c.lineWidth = Math.max(1, s * 0.018); c.beginPath(); for (let i = 1; i < m; i++) { const t = i / m, [lx, ly] = at2(t), z = s * 0.14 * (1 - 0.4 * t);
            for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3 + i; c.moveTo(lx, ly); c.lineTo(lx + Math.cos(an) * z, ly + Math.sin(an) * z * 0.45 - z * 0.15); } } c.stroke(); } }
      else if (P.kind === "reed") { const top = R.level - (0.7 + 0.5 * Math.sin(P.seed) ** 2), lean = sway(P.seed, 0.6);
        for (let i = 0; i < P.n; i++) { const h = (bed - top) * s * (0.75 + 0.25 * Math.sin(P.seed + i * 1.7) ** 2), bx = x0 + (i - P.n / 2) * 0.06 * s, tx = bx + lean * h * 0.9 + (i - P.n / 2) * 0.05 * s;
          taper(c, [bx, y0], [bx + (tx - bx) * 0.3, y0 - h * 0.6], [tx, y0 - h], s * 0.07, s * 0.01, i % 2 ? "#5d8a32" : "#7aa23e"); }
        if (P.cat) { const h = (bed - top + 0.35) * s, tx = x0 + lean * h * 0.9;
          c.strokeStyle = "#6a7d34"; c.lineWidth = Math.max(1, s * 0.035); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0, y0 - h * 0.6, tx, y0 - h); c.stroke();
          c.save(); c.translate(tx, y0 - h); c.rotate(lean * 0.9); c.fillStyle = "#6b4226"; c.beginPath(); c.roundRect(-s * 0.06, s * 0.02, s * 0.12, s * 0.34, s * 0.06); c.fill();
          c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(-s * 0.035, s * 0.05, s * 0.025, s * 0.28); c.strokeStyle = "#8a7a50"; c.lineWidth = Math.max(1, s * 0.015); c.beginPath(); c.moveTo(0, s * 0.02); c.lineTo(0, -s * 0.16); c.stroke(); c.restore(); } }
      else if (P.kind === "lily") {
        // (the rhizome along the bed, its roots down into it; a stem up to each pad, and to the lotus)
        c.strokeStyle = "#5a4630"; c.lineWidth = Math.max(1, s * 0.07); c.lineCap = "round"; c.beginPath(); c.moveTo(x0 - s * 0.3, y0); c.quadraticCurveTo(x0, y0 - s * 0.05, x0 + s * 0.3, y0 + s * 0.02); c.stroke();
        c.strokeStyle = "rgba(90,70,48,0.8)"; c.lineWidth = Math.max(1, s * 0.015); c.beginPath(); for (let i = 0; i < 6; i++) { const rx = x0 + (i - 2.5) * s * 0.1; c.moveTo(rx, y0 + s * 0.02); c.quadraticCurveTo(rx + Math.sin(P.seed + i) * s * 0.08, y0 + s * 0.2, rx + Math.sin(P.seed + i * 2) * s * 0.12, y0 + s * (0.3 + 0.15 * Math.sin(i + P.seed) ** 2)); } c.stroke();
        c.strokeStyle = "#7d8f3a"; c.lineWidth = Math.max(1, s * 0.025);
        for (const pd of P.pads) { const py = waterY(R, pd.x, now) * s; c.beginPath(); c.moveTo(x0 + (pd.x - P.x) * s * 0.25, y0); c.bezierCurveTo(x0 + (pd.x - P.x) * s * 0.4, y0 - (y0 - py) * 0.4, pd.x * s + Math.sin(now / 1300 + pd.seed) * s * 0.15, py + (y0 - py) * 0.3, pd.x * s, py + s * 0.03); c.stroke(); }
        if (P.lotus) { const fy = (waterY(R, P.lx, now) - (P.lotus === "bloom" ? 0.85 : 0.65)) * s, lean = sway(P.seed, 0.5), fx = P.lx * s + lean * s * 0.6;
          c.strokeStyle = "#6f8a3a"; c.lineWidth = Math.max(1, s * 0.035); c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0, y0 - (y0 - fy) * 0.5, fx - lean * s * 0.4, fy + (y0 - fy) * 0.3, fx, fy); c.stroke();
          P.at = [fx, fy, lean]; } else P.at = null;
        c.lineCap = "butt"; } }
  }
  // over the water: the lily pads floating, rising and falling on the waves, each a flattened disc with its notch, its veins and
  // its sheen; and the lotus over them
  function drawRiverOver(R, s, now) {
    const c = ctx;
    for (const P of R.plants) { if (P.kind !== "lily" || bedOf(R, P.x) < 0) continue;
      for (const pd of P.pads) { const x = pd.x * s, y = waterY(R, pd.x, now) * s, rx = pd.rx * s, ry = rx * 0.24, tilt = (waterY(R, pd.x + 0.2, now) - waterY(R, pd.x - 0.2, now)) * 1.2;
        c.save(); c.translate(x, y); c.rotate(tilt);
        c.fillStyle = "#2f5a22"; c.beginPath(); c.ellipse(0, ry * 0.45, rx, ry, 0, 0, 7); c.fill();   // (its rim, under)
        const n0 = pd.notch, gap = 0.32; c.fillStyle = "#4f8f35"; c.beginPath(); c.moveTo(0, 0); c.ellipse(0, 0, rx, ry, 0, n0 + gap / 2, n0 + Math.PI * 2 - gap / 2); c.closePath(); c.fill();
        c.strokeStyle = "rgba(170,210,120,0.55)"; c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); for (let v = 0; v < 7; v++) { const a = n0 + gap + v * (Math.PI * 2 - 2 * gap) / 6; c.moveTo(0, 0); c.lineTo(Math.cos(a) * rx * 0.85, Math.sin(a) * ry * 0.85); } c.stroke();
        c.strokeStyle = "rgba(220,240,200,0.5)"; c.beginPath(); c.ellipse(0, 0, rx * 0.92, ry * 0.8, 0, Math.PI * 1.1, Math.PI * 1.75); c.stroke();
        c.restore(); }
      if (P.at) lotus(c, P.at[0], P.at[1], s * (P.lotus === "bud" ? 0.32 : 0.44), P.at[2], P.lotus === "bud", P.seed, now); }
  }
  // (Matthew: "lily pads have locus flowers --- realistic ones") A sacred lotus from the side: its petals broad and pointed,
  // white at the base flushing to rose at the tips, each veined; the back petals splayed, the outer ones opened out level,
  // the inner ones upright round the flat-topped seed pod, yellow-green and pitted, a ring of golden stamens round it; two
  // front petals over it all; green sepals under. A bud: a tight rose teardrop on its green cup.
  function lotus(c, x, y, z, lean, bud, seed, now) {
    c.save(); c.translate(x, y); c.rotate(lean * 0.6 + Math.sin(now / 1500 + seed) * 0.03);
    const petal = (a, len, wid, deep, front) => { c.save(); c.rotate(a); const g = c.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, "#fff7fa"); g.addColorStop(0.55, deep ? "#f6b9cf" : "#fbd3e1"); g.addColorStop(1, deep ? "#d9467f" : "#e8709c");
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-wid, -len * 0.25, -wid * 0.9, -len * 0.8, 0, -len); c.bezierCurveTo(wid * 0.9, -len * 0.8, wid, -len * 0.25, 0, 0); c.fill();
      c.strokeStyle = deep ? "rgba(170,40,90,0.35)" : "rgba(190,60,110,0.28)"; c.lineWidth = Math.max(0.6, z * 0.025); c.beginPath(); for (const v of [-0.45, 0, 0.45]) { c.moveTo(0, -len * 0.06); c.quadraticCurveTo(v * wid * 0.8, -len * 0.5, v * wid * 0.3, -len * 0.93); } c.stroke();
      if (front) { c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = Math.max(0.6, z * 0.03); c.beginPath(); c.moveTo(-wid * 0.3, -len * 0.2); c.quadraticCurveTo(-wid * 0.55, -len * 0.55, -wid * 0.15, -len * 0.85); c.stroke(); }
      c.restore(); };
    // (the sepals, green, under the flower)
    c.fillStyle = "#5f8a34"; for (const a of [-0.9, 0.9]) { c.save(); c.rotate(a); c.beginPath(); c.ellipse(0, -z * 0.15, z * 0.12, z * 0.3, 0, 0, 7); c.fill(); c.restore(); }
    if (bud) { const g = c.createLinearGradient(0, 0, 0, -z * 1.3); g.addColorStop(0, "#f7d6e2"); g.addColorStop(1, "#d9467f"); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-z * 0.5, -z * 0.35, -z * 0.35, -z * 1.0, 0, -z * 1.3); c.bezierCurveTo(z * 0.35, -z * 1.0, z * 0.5, -z * 0.35, 0, 0); c.fill();
      c.strokeStyle = "rgba(170,40,90,0.4)"; c.lineWidth = Math.max(0.6, z * 0.03); c.beginPath(); c.moveTo(0, -z * 0.1); c.quadraticCurveTo(z * 0.12, -z * 0.7, 0, -z * 1.25); c.moveTo(-z * 0.2, -z * 0.15); c.quadraticCurveTo(-z * 0.25, -z * 0.7, -z * 0.04, -z * 1.2); c.stroke(); c.restore(); return; }
    for (const a of [-1.05, -0.55, 0.55, 1.05]) petal(a, z * 1.05, z * 0.36, true, false);   // (the back petals, splayed)
    for (const a of [-1.45, 1.45]) petal(a, z * 0.95, z * 0.34, true, false);   // (the outer ones, opened out level)
    for (const a of [-0.28, 0.28]) petal(a, z * 0.95, z * 0.3, false, false);   // (the inner ones, upright)
    // (the seed pod: flat-topped, yellow-green, pitted; the stamens round it)
    c.strokeStyle = "#f2c230"; c.lineWidth = Math.max(0.6, z * 0.035); c.beginPath(); for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * 0.2; c.moveTo(0, -z * 0.32); c.lineTo(Math.cos(a) * z * 0.36, -z * 0.32 + Math.sin(a) * z * 0.28); } c.stroke();
    c.fillStyle = "#c9c94a"; c.beginPath(); c.moveTo(-z * 0.2, -z * 0.5); c.lineTo(z * 0.2, -z * 0.5); c.lineTo(z * 0.12, -z * 0.3); c.lineTo(-z * 0.12, -z * 0.3); c.closePath(); c.fill();
    c.fillStyle = "#e5e07a"; c.beginPath(); c.ellipse(0, -z * 0.5, z * 0.2, z * 0.05, 0, 0, 7); c.fill(); c.fillStyle = "#8a8a2a"; for (const dx of [-0.1, 0, 0.1]) { c.beginPath(); c.arc(dx * z, -z * 0.5, z * 0.018, 0, 7); c.fill(); }
    for (const a of [-0.62, 0.62]) petal(a, z * 0.82, z * 0.32, false, true);   // (the front petals, over it all)
    petal(0, z * 0.7, z * 0.28, false, true);
    c.restore();
  }
  // a mushroom on the land: a fly agaric (red, flecked white) or a bolete (brown, stout)
  function drawShroom(m, x, y) {
    const c = ctx, s0 = T * (0.7 + (m.x % 3) * 0.12);
    if (m.v === 0) { c.fillStyle = "#f3efe4"; c.beginPath(); c.moveTo(x - s0 * 0.08, y); c.lineTo(x - s0 * 0.06, y - s0 * 0.45); c.lineTo(x + s0 * 0.06, y - s0 * 0.45); c.lineTo(x + s0 * 0.1, y); c.fill();
      c.fillStyle = "#e9e1cf"; c.fillRect(x - s0 * 0.1, y - s0 * 0.3, s0 * 0.2, s0 * 0.04);
      c.fillStyle = "#c8321e"; c.beginPath(); c.ellipse(x, y - s0 * 0.45, s0 * 0.3, s0 * 0.2, 0, Math.PI, 0); c.fill();
      c.fillStyle = "rgba(0,0,0,0.18)"; c.beginPath(); c.ellipse(x, y - s0 * 0.46, s0 * 0.3, s0 * 0.05, 0, 0, Math.PI); c.fill();
      c.fillStyle = "#fffaf0"; for (const [dx, dy, r] of [[-0.15, -0.52, 0.035], [0.02, -0.6, 0.03], [0.16, -0.5, 0.03], [-0.04, -0.5, 0.025], [0.1, -0.56, 0.02]]) { c.beginPath(); c.arc(x + dx * s0, y + dy * s0, r * s0, 0, 7); c.fill(); } }
    else { c.fillStyle = "#e5d6b8"; c.beginPath(); c.ellipse(x, y - s0 * 0.16, s0 * 0.11, s0 * 0.17, 0, 0, 7); c.fill();
      c.fillStyle = "#7a4a26"; c.beginPath(); c.ellipse(x, y - s0 * 0.34, s0 * 0.22, s0 * 0.14, 0, Math.PI, 0); c.fill(); c.fillStyle = "#9a6438"; c.beginPath(); c.ellipse(x + s0 * 0.05, y - s0 * 0.4, s0 * 0.08, s0 * 0.04, 0, 0, 7); c.fill(); }
  }
  function greatCrown(G, u) {
    const h = G.h * u, bw = (G.half + 0.75) * u, r = seededR(G.v + 5), topY = -h * 0.74, topW = u * 1.5;
    const C = growLimbs(r, [
      { x: 0, y: topY + 0.4 * u, a: -Math.PI / 2 + (r(1) - 0.5) * 0.25, len: h * 0.12, w: topW * 0.72, lvl: 3, flare: 1.25 },
      { x: -0.15 * u, y: topY + 1.2 * u, a: -Math.PI / 2 - 0.62 - 0.2 * r(2), len: h * 0.115, w: topW * 0.62, lvl: 3, flare: 1.3 },
      { x: 0.15 * u, y: topY + 0.9 * u, a: -Math.PI / 2 + 0.62 + 0.2 * r(3), len: h * 0.115, w: topW * 0.62, lvl: 3, flare: 1.3 },
      { x: -0.3 * u, y: topY + 3.4 * u, a: -Math.PI / 2 - 1.05 - 0.15 * r(4), len: h * 0.09, w: topW * 0.42, lvl: 2, flare: 1.45 },
      { x: 0.3 * u, y: topY + 4.3 * u, a: -Math.PI / 2 + 1.05 + 0.15 * r(5), len: h * 0.09, w: topW * 0.42, lvl: 2, flare: 1.45 },
      ...G.limbs.map(L => ({ x: L.side * (G.half + L.len) * u * 0.62, y: -L.y * u + 0.2 * u, a: -Math.PI / 2 + L.side * 0.35, len: u * 1.9, w: u * 0.3, lvl: 1, flare: 1.25 }))],
      { up: 0.2, spread: 0.6, shrink: 0.66, wob: 0.14 });
    for (const L of G.limbs) { const ly = -L.y * u, ex = L.side * (G.half + L.len + 0.3) * u, x0 = L.side * bw * 0.3;
      C.segs.push({ P: [[x0, ly + 1.8 * u], [x0 + (ex - x0) * 0.3, ly + 1.15 * u], [x0 + (ex - x0) * 0.68, ly + 0.45 * u], [ex, ly + 0.3 * u]], w0: u * 1.25, w1: u * 0.34, lvl: 3, k: 900 + L.y, base: 0.22 }); }
    return C;
  }
  // (Matthew: "discontinuity in tree pad patterns", a tall tree's picture cut off straight up and down) A big tree's picture
  // is as big as its grown crown needs, its limbs' reach and a margin for the pads at their ends: not a guess, which clipped it
  function crownBox(L, m) { let x0 = 0, x1 = 0, y0 = 0; for (const sg of L.segs) for (const p of sg.P) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; }
    const half = Math.max(-x0, x1) + m; return { w: half * 2, h: -y0 + m + 1.2, ox: half, oy: -y0 + m }; }
  const tallBox = t => t.box || (t.box = crownBox(tallCrown(t, t.h * 1.45, 1), 3));
  const greatBox = G => G.box || (G.box = crownBox(greatCrown(G, 1), 3.5));
  // a great tree: a wide leafy crown at the top of it, pads over each house, the trunk wide and buttressed, furrowed, a curved
  // limb out under each platform
  function greatSprite(G) {
    const B = greatBox(G);
    // (2026-12-01: painted by Hazel when the trees are, draw/Trees.hz's great: its limbs under the platforms handed in as records)
    if (treesHz()) { const ls = G.hzLimbs || (G.hzLimbs = G.limbs.map(L => ({ y: L.y, side: L.side, len: L.len })));
      return sprite(`great:${G.x}:${G.v}:hz`, B.w, B.h, B.ox, B.oy, (g, u) => treesPaint(g, () => TRH.fn.great(u, Math.PI, G.h, G.half, G.v, ls, TRH.buf, TRH.at))); }
    return sprite(`great:${G.x}:${G.v}`, B.w, B.h, B.ox, B.oy, (g, u) => {
      // (Matthew: "top of tree still looks like multiple trunks, and crown isn't natural"; then "see branch point", the trunk
      // cut off flat and its limbs fanning straight out of it) its crown grows out of its trunk: the trunk carrying on as the
      // leader, two great limbs leaving it a little below, two lower ones further down, more level, each forking again and
      // again (growLimbs); a limb out under each platform, curving up to it, a collar where it leaves the trunk, and a branch
      // up from each, its pads over the house; leaf pads at every end and inner fork, tree-sized, darker behind, lighter in front
      const h = G.h * u, bw = (G.half + 0.75) * u, bark = "#6b4a2b", dk = "#45301c", r = seededR(G.v + 5), topY = -h * 0.74, topW = u * 1.5;
      const greens = ["#1f4f24", "#285e2a", "#2f7d32", "#3a8a3c", "#47a047", "#58b050"];
      const C = greatCrown(G, u);
      const padAt = (x, y, sc, col, j) => { g.save(); g.translate(x, y); const k = u * sc / 200; g.scale(k * (r(j) < 0.5 ? -1 : 1), k); pad(g, Math.floor(r(j + 1) * 8), 0, 0, 1, 1, col); g.restore(); };
      C.mids.forEach(([x, y], i) => padAt(x + (r(i + 260) - 0.5) * u, y + u * 0.2, 3.2 + 0.8 * r(i + 270), greens[Math.floor(r(i + 280) * 2)], i * 5 + 1300));
      C.tips.forEach(([x, y], i) => padAt(x + (r(i + 300) - 0.5) * u * 0.8, y - u * 0.2, 2.4 + 0.9 * r(i + 310), greens[Math.floor(r(i + 320) * 2)], i * 5 + 400));
      // (the trunk: buttresses flaring out over the ground, tapering up into the crown; the light to the east; its furrows)
      g.fillStyle = bark; g.beginPath(); g.moveTo(-bw - 2.2 * u, u * 0.1); g.bezierCurveTo(-bw - 0.6 * u, -u * 0.1, -bw - 0.1 * u, -u * 0.6, -bw * 0.95, -u * 1.6);
      g.bezierCurveTo(-bw * 0.8, -h * 0.35, -topW * 0.9, -h * 0.6, -topW * 0.55, topY); g.quadraticCurveTo(0, topY - 0.5 * u, topW * 0.55, topY);
      g.bezierCurveTo(topW * 0.9, -h * 0.6, bw * 0.8, -h * 0.35, bw * 0.95, -u * 1.6); g.bezierCurveTo(bw + 0.1 * u, -u * 0.6, bw + 0.6 * u, -u * 0.1, bw + 2.2 * u, u * 0.1); g.closePath(); g.fill();
      g.fillStyle = "rgba(255,240,220,0.08)"; g.beginPath(); g.moveTo(bw * 0.2, -u); g.bezierCurveTo(bw * 0.5, -h * 0.35, topW * 0.5, -h * 0.6, topW * 0.1, topY); g.lineTo(topW * 0.5, topY); g.bezierCurveTo(topW * 0.85, -h * 0.6, bw * 0.78, -h * 0.35, bw * 0.9, -u); g.fill();
      g.fillStyle = "rgba(30,18,8,0.16)"; g.beginPath(); g.moveTo(-bw * 0.95, -u * 1.6); g.bezierCurveTo(-bw * 0.8, -h * 0.35, -topW * 0.9, -h * 0.6, -topW * 0.55, topY); g.lineTo(-topW * 0.2, topY); g.bezierCurveTo(-topW * 0.5, -h * 0.6, -bw * 0.45, -h * 0.35, -bw * 0.55, -u * 1.6); g.fill();
      g.strokeStyle = dk; g.globalAlpha = 0.5; g.lineWidth = Math.max(1, u / 14);
      for (let j = 0; j < 13; j++) { const f = j / 12 * 2 - 1; g.beginPath(); g.moveTo(f * (bw + 1.1 * u), u * 0.05); for (let k = 1; k <= 14; k++) { const y = topY * k / 14, wv = bw + (topW * 0.55 - bw) * k / 14; g.lineTo(f * wv + (r(j * 20 + k) - 0.5) * u * 0.1, y); } g.stroke(); }
      g.globalAlpha = 1;
      drawLimbs(g, C, bark, u, 1);
      C.mids.forEach(([x, y], i) => { if (r(i + 1400) < 0.55) padAt(x + (r(i + 1410) - 0.5) * u * 1.4, y + u * 0.3, 2.2 + 0.7 * r(i + 1420), greens[2 + Math.floor(r(i + 1430) * 2)], i * 5 + 1500); });
      C.tips.forEach(([x, y], i) => { padAt(x + (r(i + 500) - 0.5) * u * 1.2, y + u * 0.5, 1.9 + 0.8 * r(i + 510), greens[2 + Math.floor(r(i + 520) * 3)], i * 5 + 600);
        if (r(i + 530) < 0.45) padAt(x + (r(i + 540) - 0.5) * u * 1.6, y - u * 0.7, 1.6 + 0.6 * r(i + 550), greens[3 + Math.floor(r(i + 560) * 3)], i * 5 + 700); });
    });
  }
  // (Matthew: "let's have the ladders run in segments, and move with the tree behind it", "in the wind") A great tree's ladder
  // is in sections, one from the ground to the first platform and one from each platform up to the next, each a little askew,
  // lashed to the trunk with rope at its foot and its top, the next starting just below the platform, inside the one before;
  // and it sways as the tree does, each point pushed across by as much as the tree's picture is at its height. The gnome on it
  // sways with it
  function treePush(G, hy) { const B = greatBox(G), v = (B.oy - hy) / B.h; return (1 - v) * (1 - v) * sway(G.v, 0.18) * B.h; }
  const ladderTree = (c, r) => S.greats.find(G => G.kind === 30 && c === G.x && r < G.foot && r >= G.foot - Math.max(...G.limbs.map(l => l.y)) - 1);
  function ladderPush(gx, gy, climbing) { if (!climbing) return 0; const G = ladderTree(Math.floor(gx), Math.floor(gy - 0.5)); return G ? treePush(G, G.foot - gy + 0.5) : 0; }
  function drawTreeLadders(c0, c1, s) {
    const c = ctx;
    for (const G of S.greats) { if (G.kind !== 30 || G.x < c0 - 3 || G.x > c1 + 3) continue;
      const rows = [...new Set(G.limbs.map(l => l.y))].sort((a, b) => a - b), top = rows[rows.length - 1] + 1, stops = [0, ...rows.filter(y => y < top), top], r = seededR(G.v * 3 + 1), cx = G.x + 0.5;
      for (let k = 0; k + 1 < stops.length; k++) {
        const h0 = stops[k] - (k ? 0.4 : 0), h1 = stops[k + 1] + 0.3; if (h1 - h0 < 0.6) continue;
        const skew = (r(k) - 0.5) * 0.18, xb = (cx + skew + treePush(G, h0)) * s, xt = (cx - skew * 0.6 + treePush(G, h1)) * s, yb = (G.foot - h0) * s, yt = (G.foot - h1) * s, hw = 0.3 * s;
        const at2 = t => [xb + (xt - xb) * t, yb + (yt - yb) * t];
        // (its shadow on the trunk, its rails, its rungs, a rail's lit edge)
        c.lineCap = "round"; c.strokeStyle = "rgba(20,12,6,0.35)"; c.lineWidth = 0.1 * s;
        for (const e of [-1, 1]) { c.beginPath(); c.moveTo(xb + e * hw + 0.07 * s, yb + 0.05 * s); c.lineTo(xt + e * hw + 0.07 * s, yt + 0.05 * s); c.stroke(); }
        const n = Math.max(2, Math.round((h1 - h0) / 0.34)); c.strokeStyle = "#a0703f"; c.lineWidth = 0.075 * s;
        for (let j = 0; j < n; j++) { const [x, y] = at2((j + 0.5) / n); c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke(); }
        c.strokeStyle = "#7a4f2a"; c.lineWidth = 0.1 * s; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(xb + e * hw, yb); c.lineTo(xt + e * hw, yt); c.stroke(); }
        c.strokeStyle = "rgba(255,230,190,0.3)"; c.lineWidth = Math.max(1, 0.025 * s); for (const e of [-1, 1]) { c.beginPath(); c.moveTo(xb + e * hw + 0.03 * s, yb); c.lineTo(xt + e * hw + 0.03 * s, yt); c.stroke(); }
        // (the rope lashings, at its foot and its top, round each rail and the trunk)
        c.strokeStyle = "#d8c49a"; c.lineWidth = Math.max(1, 0.03 * s); c.lineCap = "butt";
        for (const t of [0.06, 0.94]) { const [x, y] = at2(t); for (const e of [-1, 1]) { const rx = x + e * hw; c.beginPath();
          for (let q = 0; q < 3; q++) { c.moveTo(rx - 0.09 * s, y - 0.07 * s + q * 0.05 * s); c.lineTo(rx + 0.09 * s, y - 0.03 * s + q * 0.05 * s); } c.stroke(); } }
      }
    }
  }
  // (Matthew: "let's put a lot of gnome NPCs into the world, and give them a chance to say something friendly to the main char
  // when engaged"; "again, use Rien Poortvliet, but add our own imagination of variations for all villiagers") The villagers:
  // one or two in each room of the villages, sixteen out on the land and by the water, one on each great tree's platform by a
  // house. Each its own: a gnome (most of them), a gnome wife or a child; the tall pointed cap (red for most of the gnomes, as
  // Poortvliet paints them, and the wives' a soft grey-green; some of ours blue, green, brown or plum, striped or patched); a
  // beard long or short, white, grey, ginger or brown, or the wife's braids; a tunic or a dress and apron, a belt; and
  // something in hand (a pipe, a basket of berries, a walking stick, a lantern, a mushroom, a book, a watering can). They turn
  // to the gnome as it comes; and when it stops by one, there is a good chance it says something (World.greet), in a bubble
  const V_CAPS = ["#c62828", "#b71c1c", "#d84315", "#c62828", "#c62828", "#2e7d32", "#1565c0", "#6d4c41", "#6a1b9a"], V_WIFE = ["#6b7d4a", "#7a8b5a", "#8a6f9e", "#5b7c8a"];
  const V_BEARD = ["#f5f5f5", "#e0e0e0", "#bdbdbd", "#d2691e", "#8d6e63"], V_HAIR = ["#e8c872", "#a0522d", "#d9d4cc", "#5d4037"];
  const V_TUNIC = ["#1e5aa8", "#2f6b3a", "#7a4a26", "#b8860b", "#3e5f8a", "#8b3a3a"], V_DRESS = ["#4a5a7a", "#6b3a3a", "#3f5f3a", "#5a4a6a"], V_PANTS = ["#5d4037", "#6b6b6b", "#4e5d3a"];
  function makeVillagers() {
    S.villagers = []; const r = seededR(S.seed * 17 + 3); let id = 0;
    // (2026-12-01: made in Hazel, make/Plants.hz villagers: their looks by number into the page's lists, their rooms by number)
    if (makeHz()) { const lk = { wife: V_WIFE.length, caps: V_CAPS.length, beards: V_BEARD.length, hairs: V_HAIR.length, dresses: V_DRESS.length, tunics: V_TUNIC.length, pants: V_PANTS.length };
      const vs = MKH.fn.villagers(S.seed * 17 + 3, lk, S.rooms.map(R => ({ x: R.x, y: R.y, w: R.w })), WW, WH, surf0, shape, S.rivers.map(R => ({ x: R.x, w: R.w })), fix,
        S.houses.map(hs => ({ x: hs.x, row: hs.row, side: hs.side, small: !!hs.small })));
      for (const v of vs) { const wife = v.kind === 1, o = { id: v.id, kind: v.kind, where: v.where, x: v.x, y: v.y, n: 0, nextAt: 0, face: v.face,
          look: { cap: wife ? V_WIFE[v.cap] : V_CAPS[v.cap], stripe: v.stripe, patch: v.patch, droop: v.droop, beard: V_BEARD[v.beard], beardLen: v.beardLen, hair: V_HAIR[v.hair],
            coat: wife ? V_DRESS[v.coat] : V_TUNIC[v.coat], pants: V_PANTS[v.pants], item: v.item, size: v.size, nose: v.nose, cheeks: v.cheeks } };
        if (v.room >= 0) o.room = S.rooms[v.room]; S.villagers.push(o); }
      const per = {}; for (const v of S.villagers) v.rank = per[v.where] = (per[v.where] ?? -1) + 1; for (const v of S.villagers) v.count = per[v.where] + 1;
      return; }
    const add = (x, y, where, kindBias = 0) => { const k = id++, q = j => r(k * 31 + j), u = q(1);
      const kind = u < 0.5 - kindBias ? 0 : u < 0.82 ? 1 : 2;
      S.villagers.push({ id: k, kind, where, x, y, n: 0, nextAt: 0, face: q(2) < 0.5 ? -1 : 1,
        look: { cap: kind === 1 ? V_WIFE[Math.floor(q(3) * V_WIFE.length)] : V_CAPS[Math.floor(q(3) * V_CAPS.length)], stripe: q(4) < 0.18, patch: q(5) < 0.15, droop: (q(6) - 0.5) * 0.5,
          beard: V_BEARD[Math.floor(q(7) * V_BEARD.length)], beardLen: 0.22 + 0.3 * q(8), hair: V_HAIR[Math.floor(q(9) * V_HAIR.length)],
          coat: kind === 1 ? V_DRESS[Math.floor(q(10) * V_DRESS.length)] : V_TUNIC[Math.floor(q(10) * V_TUNIC.length)], pants: V_PANTS[Math.floor(q(11) * V_PANTS.length)],
          item: Math.floor(q(12) * 9), size: kind === 2 ? 0.7 + 0.08 * q(13) : kind === 1 ? 0.92 + 0.06 * q(13) : 0.96 + 0.1 * q(13), nose: 0.055 + 0.025 * q(14), cheeks: q(15) < 0.6 } }); };
    for (const R of S.rooms) { const n = R.w >= 6 ? 2 : 1; for (let j = 0; j < n; j++) { add(R.x + 1 + (R.w - 2) * (n === 1 ? 0.5 : j === 0 ? 0.2 : 0.8) + 0.5, R.y + 4, 0, -0.15); S.villagers[S.villagers.length - 1].room = R; } }
    for (let k = 0; k < 16; k++) { let c = Math.floor((k + 0.5) * WW / 16 + (r(500 + k) - 0.5) * 12); c = Math.max(4, Math.min(WW - 5, c));
      for (let t = 0; t < 12 && riverAt(c + 0.5); t++) c += 2;
      const nearWater = S.rivers.some(R => c > R.x - R.w / 2 - 8 && c < R.x + R.w * 1.5 + 8); add(c + 0.5, landY(c), nearWater ? 3 : 1); }
    for (const hs of S.houses) { if (hs.small) continue; for (const d of [2.4, 1.8, 3.0]) { const x = hs.x + 0.5 - hs.side * d, c = Math.floor(x); if (inside(c, hs.row) && fix[at(c, hs.row)] === F_PLAT) { add(x, hs.row, 2); break; } } }
    // (each villager's rank among those of its place, and how many there are: World.greet gives each its own lines)
    const per = {}; for (const v of S.villagers) v.rank = per[v.where] = (per[v.where] ?? -1) + 1; for (const v of S.villagers) v.count = per[v.where] + 1;
  }
  // (a villager whose room has flooded has gone up to a dry one: not seen there, nor heard)
  const villagerAway = v => { const c = Math.floor(v.x), r = Math.floor(v.y - 0.5); return inside(c, r) && wat[at(c, r)] >= 0.5; };
  function villagersStep(h) {
    if (!S.villagers || !S.g) return; const g = S.g, gx = g.x / 1000, gy = g.y / 1000, mid = S.cam.x + VW / 2, fh = folkH();
    for (const v of S.villagers) { if (Math.abs(v.x - mid) < VW) { if (fh) villagerMoveHazel(fh, v); else villagerMove(v); } if (v.mode !== "walk" && Math.abs(v.x - gx) < 4 && Math.abs(v.y - gy) < 2) v.face = gx > v.x ? 1 : -1; }
    if (S.talk && S.frame > S.talk.until && !S.talk.speaking) S.talk = null;
    if (S.frame % 6 || (S.talk && S.talk.speaking)) return;
    let best = null, bd = 1e9; for (const v of S.villagers) { if (villagerAway(v)) continue; const dx = Math.abs(v.x - gx), dy = Math.abs(v.y - gy); if (dx < 1.7 && dy < 1.3 && dx < bd) { bd = dx; best = v; } }
    if (!best || (S.talk && S.talk.v === best) || S.frame < best.nextAt || Math.abs(g.vx) > 40) return;
    if (typeof h.greet === "function") { let t = null; try { t = h.greet(best.id, best.kind, best.where, best.n, best.rank ?? 0, best.count ?? 1); } catch (e) { t = null; }
      if (t && t.line) { S.talk = { v: best, name: t.name, line: t.line, until: S.frame + 60 * 5 }; best.n++; best.nextAt = S.frame + 60 * 10; return; } }
    best.nextAt = S.frame + 60 * 4; S.talk = { v: best, name: "", line: "🙂", until: S.frame + 60 * 1.5 };
  }
  function drawVillager(v, s, now, c0 = ctx, busy = false) {
    const c = c0, L = v.look, u = s * L.size, x = v.x * s, y = v.y * s, f = v.face, br = Math.sin(now / 700 + v.id) * 0.012, blink = Math.floor(now / 140 + v.id * 7) % 37 === 0;
    const ell = (col, ex, ey, rx, ry, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + ex * u, y + ey * u, rx * u, ry * u, a, 0, 7); c.fill(); };
    const poly2 = (col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(x + px * u, y + py * u) : c.moveTo(x + px * u, y + py * u)); c.closePath(); c.fill(); };
    ell("rgba(0,0,0,0.18)", 0, 0, 0.3, 0.05);
    // (boots, legs or skirt, the coat, the belt)
    for (const e of [-1, 1]) ell("#3e2a1a", e * 0.1, -0.035, 0.1, 0.05);
    if (v.kind === 1) { poly2(L.coat, [[-0.27, -0.05], [0.27, -0.05], [0.19, -0.46 + br], [-0.19, -0.46 + br]]); poly2("#efe7d4", [[-0.15, -0.07], [0.15, -0.07], [0.12, -0.38], [-0.12, -0.38]]); c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(x - 0.15 * u, y - 0.2 * u, 0.3 * u, Math.max(1, u * 0.012)); }
    else { for (const e of [-1, 1]) poly2(L.pants, [[e * 0.02, -0.07], [e * 0.18, -0.07], [e * 0.16, -0.21], [e * 0.02, -0.21]]); poly2(L.coat, [[-0.24, -0.17], [0.24, -0.17], [0.19, -0.47 + br], [-0.19, -0.47 + br]]);
      c.fillStyle = "#4a2e1a"; c.fillRect(x - 0.23 * u, y - 0.26 * u, 0.46 * u, 0.055 * u); c.fillStyle = "#d4a52a"; c.fillRect(x - 0.04 * u, y - 0.267 * u, 0.08 * u, 0.068 * u); }
    // (arms, hands)
    for (const e of [-1, 1]) { c.strokeStyle = L.coat; c.lineWidth = 0.09 * u; c.lineCap = "round"; c.beginPath(); c.moveTo(x + e * 0.18 * u, y - 0.42 * u); c.lineTo(x + e * 0.26 * u, y - 0.27 * u); c.stroke(); ell("#f1c9a5", e * 0.26, -0.25, 0.045, 0.045); }
    c.lineCap = "butt";
    // (the head: face, cheeks, eyes under a bushy brow, the big round nose; beard or braids; the cap)
    const hy = -0.6 + br;
    if (v.kind === 1) for (const e of [-1, 1]) { c.strokeStyle = L.hair; c.lineWidth = 0.05 * u; c.lineCap = "round"; c.beginPath(); c.moveTo(x + e * 0.11 * u, y + (hy - 0.02) * u); c.quadraticCurveTo(x + e * 0.17 * u, y + (hy + 0.1) * u, x + e * 0.14 * u, y + (hy + 0.24) * u); c.stroke(); ell(L.hair, e * 0.14, hy + 0.26, 0.025, 0.02); c.lineCap = "butt"; }
    // (Matthew: "gnomes should have ears"; "or long hair obscuring it") ears out at the sides, half behind the face; a wife's hair
    // falls over hers
    if (v.kind !== 1) for (const e of [-1, 1]) { ell("#eab993", e * 0.15, hy + 0.005, 0.034, 0.052, e * 0.15); ell("#d49474", e * 0.155, hy + 0.01, 0.016, 0.03, e * 0.15); }
    ell("#f1c9a5", 0, hy, 0.145, 0.135);
    if (v.kind === 1) for (const e of [-1, 1]) ell(L.hair, e * 0.135, hy + 0.01, 0.04, 0.085, e * 0.2);
    // (Matthew: "NPC gnomes need hair on their head sides. They seem too bare") hair curling out under the cap at each side, down
    // over the tops of the ears: a gnome's the color of his beard, a child's its own
    else { const hc = v.kind === 0 ? L.beard : L.hair, hd = mixHex(hc, "#000000", 0.18);
      for (const e of [-1, 1]) { ell(hc, e * 0.128, hy - 0.075, 0.05, 0.042); ell(hc, e * 0.148, hy - 0.035, 0.04, 0.038); ell(hc, e * 0.112, hy - 0.098, 0.045, 0.03);
        c.strokeStyle = hd; c.lineWidth = Math.max(1, 0.008 * u); c.beginPath(); c.arc(x + e * 0.13 * u, y + (hy - 0.07) * u, 0.025 * u, 0.3, 2.6); c.stroke(); } }
    if (L.cheeks) for (const e of [-1, 1]) ell("rgba(230,120,110,0.45)", e * 0.075, hy + 0.035, 0.035, 0.025);
    if (v.kind === 0) { poly2(L.beard, [[-0.12, hy + 0.01], [0.12, hy + 0.01], [0.06, hy + 0.08 + L.beardLen], [0, hy + 0.12 + L.beardLen], [-0.06, hy + 0.08 + L.beardLen]]);
      for (const e of [-1, 1]) ell(L.beard, e * 0.05, hy + 0.045, 0.06, 0.028, e * 0.3);
      c.strokeStyle = "rgba(0,0,0,0.12)"; c.lineWidth = Math.max(1, u / 60); for (const e of [-0.04, 0, 0.04]) { c.beginPath(); c.moveTo(x + e * u, y + (hy + 0.08) * u); c.lineTo(x + e * 0.8 * u, y + (hy + 0.05 + L.beardLen) * u); c.stroke(); } }
    // (Matthew: "the NPC gnomes should have faces"; "I dislike the gnome style where the hat is pulled over the face") the eyes
    // open under the brows, whites and all, the cap well up on the head above them
    const ex = f * 0.012; for (const e of [-1, 1]) { if (blink) { c.strokeStyle = "#3a2a1a"; c.lineWidth = Math.max(1, u / 40); c.beginPath(); c.moveTo(x + (e * 0.052 - 0.02) * u, y + (hy - 0.015) * u); c.lineTo(x + (e * 0.052 + 0.02) * u, y + (hy - 0.015) * u); c.stroke(); }
      else { ell("#fffaf0", e * 0.052, hy - 0.015, 0.027, 0.023); ell("#2a1a10", e * 0.052 + ex, hy - 0.013, 0.015, 0.017); ell("#fff", e * 0.052 + ex + 0.006, hy - 0.02, 0.005, 0.005); }
      // (Matthew: "all of the line-only gnomes look angry"; "let's have them generally look content") soft brows arched up, a
      // smiling crease under each eye
      c.strokeStyle = mixHex(v.kind === 0 ? L.beard : L.hair, "#5a4030", v.kind === 0 ? 0.25 : 0); c.lineWidth = Math.max(1, 0.018 * u); c.lineCap = "round"; c.beginPath(); c.arc(x + e * 0.054 * u, y + (hy - 0.035) * u, 0.034 * u, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
      if (!blink) { c.strokeStyle = "rgba(150,90,70,0.6)"; c.lineWidth = Math.max(1, 0.01 * u); c.beginPath(); c.arc(x + e * 0.052 * u, y + (hy - 0.022) * u, 0.03 * u, Math.PI * 0.25, Math.PI * 0.75); c.stroke(); } c.lineCap = "butt"; }
    ell("#e8a08a", ex * 1.5, hy + 0.025, L.nose, L.nose * 0.9); ell("rgba(255,255,255,0.35)", ex * 1.5 - 0.015, hy + 0.01, L.nose * 0.3, L.nose * 0.25);
    // (a smile: a gnome's under his moustache, over his beard)
    // (Matthew: "mouths are on top of noses") below the nose, round and big as it is: a gnome's moustache under it, his smile under that
    { const nb = hy + 0.025 + L.nose * 0.9, my = v.kind === 0 ? nb + 0.03 : nb + 0.012;
      if (v.kind === 0) for (const e of [-1, 1]) ell(L.beard, ex * 1.5 + e * 0.036, nb + 0.004, 0.042, 0.018, e * 0.35);
      c.strokeStyle = "#8a3a32"; c.lineWidth = Math.max(1, u / 40); c.lineCap = "round"; c.beginPath(); c.arc(x + ex * 1.5 * u, y + my * u, 0.03 * u, 0.3, Math.PI - 0.3); c.stroke(); c.lineCap = "butt"; }
    const capH = v.kind === 2 ? 0.34 : 0.48, tipX = (L.droop + f * 0.06) * 0.3, cb = hy - 0.095;
    poly2(L.cap, [[-0.155, cb], [0.155, cb], [tipX, cb - capH]]);
    if (L.stripe) { c.save(); c.beginPath(); c.moveTo(x - 0.155 * u, y + cb * u); c.lineTo(x + 0.155 * u, y + cb * u); c.lineTo(x + tipX * u, y + (cb - capH) * u); c.closePath(); c.clip(); c.fillStyle = "rgba(255,255,255,0.35)"; for (let k = 1; k < 4; k++) c.fillRect(x - 0.2 * u, y + (cb - k * capH / 4) * u, 0.4 * u, 0.035 * u); c.restore(); }
    if (L.patch) { c.fillStyle = "#c8a032"; c.fillRect(x + 0.02 * u, y + (cb - 0.16) * u, 0.06 * u, 0.06 * u); c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = Math.max(1, u / 70); c.strokeRect(x + 0.02 * u, y + (cb - 0.16) * u, 0.06 * u, 0.06 * u); }
    poly2("rgba(255,255,255,0.15)", [[0.04, cb - 0.01], [0.12, cb - 0.01], [tipX, cb - capH]]);
    ell(mixHex(L.cap, "#000000", 0.25), 0, cb, 0.16, 0.026);
    // (what it holds, in the hand on the side it faces)
    const hx = f * 0.26, hy2 = -0.25, I = busy ? -1 : v.kind === 2 ? (L.item % 3 === 0 ? 4 : 9) : v.kind === 1 ? [1, 1, 3, 5, 6, 9, 1, 6, 9][L.item] : [0, 2, 3, 5, 0, 2, 9, 6, 0][L.item];
    if (I === 0) { c.strokeStyle = "#5a3a1e"; c.lineWidth = 0.025 * u; c.beginPath(); c.moveTo(x + f * 0.03 * u, y + (hy + 0.07) * u); c.quadraticCurveTo(x + f * 0.12 * u, y + (hy + 0.12) * u, x + f * 0.17 * u, y + (hy + 0.06) * u); c.stroke(); ell("#5a3a1e", f * 0.18, hy + 0.04, 0.03, 0.035);
      const sm = (now / 900 + v.id) % 1; ell(`rgba(220,220,220,${(0.5 * (1 - sm)).toFixed(2)})`, f * 0.2 + sm * 0.05, hy - 0.04 - sm * 0.25, 0.03 + sm * 0.04, 0.03 + sm * 0.04); }
    else if (I === 1) { ell("#a0703f", hx, hy2 + 0.08, 0.1, 0.07); c.strokeStyle = "#7a4f2a"; c.lineWidth = 0.02 * u; c.beginPath(); c.arc(x + hx * u, y + (hy2 + 0.06) * u, 0.09 * u, Math.PI, 0); c.stroke(); for (let k = 0; k < 4; k++) ell(["#b71c1c", "#6a1b9a", "#b71c1c", "#1a237e"][k], hx - 0.06 + k * 0.04, hy2 + 0.035, 0.022, 0.022); }
    else if (I === 2) { c.strokeStyle = "#6b4a2b"; c.lineWidth = 0.035 * u; c.beginPath(); c.moveTo(x + hx * u, y + (hy2 - 0.25) * u); c.lineTo(x + (hx + f * 0.04) * u, y); c.stroke(); }
    else if (I === 3) { c.strokeStyle = "#333"; c.lineWidth = Math.max(1, u / 50); c.beginPath(); c.moveTo(x + hx * u, y + hy2 * u); c.lineTo(x + hx * u, y + (hy2 + 0.06) * u); c.stroke(); c.fillStyle = "#2a2a2a"; c.fillRect(x + (hx - 0.045) * u, y + (hy2 + 0.06) * u, 0.09 * u, 0.13 * u); ell(`rgba(255,214,120,${(0.8 + 0.2 * Math.sin(now / 90 + v.id)).toFixed(2)})`, hx, hy2 + 0.125, 0.032, 0.045); }
    else if (I === 4) { ell("#efe7d4", hx, hy2 + 0.05, 0.022, 0.05); ell("#c62828", hx, hy2, 0.07, 0.04); ell("#fff", hx - 0.02, hy2 - 0.01, 0.012, 0.01); }
    else if (I === 5) { c.fillStyle = "#7a1f1f"; c.fillRect(x + (hx - 0.06) * u, y + (hy2 - 0.02) * u, 0.12 * u, 0.09 * u); c.fillStyle = "#efe7d4"; c.fillRect(x + (hx - 0.055) * u, y + (hy2 - 0.015) * u, 0.11 * u, 0.012 * u); }
    else if (I === 6) { ell("#7b8a8f", hx, hy2 + 0.06, 0.08, 0.065); c.strokeStyle = "#7b8a8f"; c.lineWidth = 0.025 * u; c.beginPath(); c.moveTo(x + (hx + f * 0.07) * u, y + (hy2 + 0.05) * u); c.lineTo(x + (hx + f * 0.16) * u, y + (hy2 - 0.02) * u); c.stroke(); }
  }
  // (Matthew: "let's give the NPCs some more movement"; "maybe they stand still for a few seconds, then walk around back and forth
  // -- we need profile views of each, and walking"; "and some "busy" animations, like they are cooking, or cleaning, or doing other
  // things in the underground houses") Each villager stands a while (two to seven seconds), then walks a little way, to a place
  // in its own reach: across its room, along its stretch of land (its ground's height, a tile up or down at most), along its
  // platform; and stands again. In the village, at its place, it is busy at what its room is for. The gnome coming to talk, it
  // stops and turns to it
  const ACT = { 1: "stir", 3: "carry", 4: "hammer", 5: "read", 6: "stir", 7: "scrub", 8: "water", 9: "bucket", 10: "knit", 11: "knit", 12: "rock", 0: "sweep", 2: "sweep" };
  function villagerReach(v) {
    if (v.room) return [v.room.x + 0.6, v.room.x + v.room.w - 0.6];
    const c0 = Math.floor(v.x); let lo = c0, hi = c0;
    if (v.where === 2) { const r = Math.round(v.y), ok = c => inside(c, r) && (fix[at(c, r)] === F_PLAT || fix[at(c, r)] === F_BRIDGE);
      while (lo > c0 - 3 && ok(lo - 1)) lo--; while (hi < c0 + 3 && ok(hi + 1)) hi++; }
    else { const h0 = landY(c0), ok = c => inside(c, 1) && !riverAt(c + 0.5) && Math.abs(landY(c) - h0) <= 1.01 && mat[at(c, Math.floor(landY(c) - 0.5))] === AIR;
      while (lo > c0 - 3 && ok(lo - 1)) lo--; while (hi < c0 + 3 && ok(hi + 1)) hi++; }
    return [lo + 0.5, hi + 0.5];
  }
  function villagerMove(v) {
    if (!v.reach) { v.reach = villagerReach(v); v.mode = "stand"; v.timer = 60 + Math.floor(rand() * 300); v.act = v.room ? ACT[v.room.kind] || "sweep" : null; }
    if (S.talk && S.talk.v === v) { v.mode = "stand"; v.timer = Math.max(v.timer, 90); return; }
    if (v.mode === "walk") { const dx = v.to - v.x, sp = 0.022; if (Math.abs(dx) <= sp) { v.x = v.to; v.mode = v.act ? "busy" : "stand"; v.timer = (v.act ? 300 : 120) + Math.floor(rand() * 300); } else { v.x += Math.sign(dx) * sp; v.face = Math.sign(dx); }
      if (v.where === 1 || v.where === 3) v.y = landY(Math.floor(v.x)); v.step = (v.step || 0) + 1; return; }
    if (--v.timer > 0) return;
    const [a, b] = v.reach; if (b - a < 0.6) { v.timer = 400; return; }
    v.to = a + (b - a) * rand(); if (Math.abs(v.to - v.x) < 0.5) v.to = v.x < (a + b) / 2 ? b : a; v.mode = "walk";
  }
  // (^ticket(907)) the villagers walking, the squirrels, the insects and the hawks: the page's own (the twins: villagerMove,
  // squirrelsJS, bugsJS, hawkJS), and Hazel's (rules/Folk.hz), off by default (⚙️ Advanced, or ?folk=hazel). Hazel draws the page's own chances: the
  // seed goes in and comes back, so each draws where and as the page would, and every creature does the same (WorldTest.folkSame)
  const FOLK = { hazel: Q.get("folk") === "hazel" || (Q.get("folk") !== "js" && kept("folk", "js") === "hazel"), calls: 0 };
  const folkH = () => { const h = H(); return FOLK.hazel && h && h.folk_walk ? h : null; };
  const hyp = (dx, dy) => Math.sqrt(dx * dx + dy * dy);   // (as Folk.hz's dist: Math.hypot can differ in the last bit)
  const MODE_OF = { stand: 0, walk: 1, busy: 2 }, MODE_NAME = ["stand", "walk", "busy"];
  function villagerMoveHazel(h, v) {
    const fresh = !v.reach; if (fresh) { v.reach = villagerReach(v); v.act = v.room ? ACT[v.room.kind] || "sweep" : null; }
    const [a, b] = v.reach, land = v.where === 1 || v.where === 3, lands = []; let c0 = 0;
    if (land && !fresh && v.mode === "walk") { c0 = Math.floor(Math.min(v.x, v.to)); const c1 = Math.floor(Math.max(v.x, v.to)); for (let c = c0; c <= c1; c++) lands.push(landY(c)); }
    const o = h.folk_walk({ x: v.x, y: v.y, face: v.face | 0, mode: fresh ? 0 : MODE_OF[v.mode] | 0, timer: v.timer | 0, to: v.to ?? v.x, step: v.step | 0, busy: !!v.act, fresh },
      a, b, !!(S.talk && S.talk.v === v), land, c0, lands, seedRand); FOLK.calls++;
    seedRand = o.s; v.x = o.x; v.y = o.y; v.face = o.face; v.mode = MODE_NAME[o.mode]; v.timer = o.timer; if (o.mode === 1 || v.to !== undefined) v.to = o.to; if (o.step !== (v.step | 0)) v.step = o.step;
  }
  // a villager walking, from the side, the way it goes: its cap leaning back, its nose out in front, an eye, an ear, a gnome's beard
  // down from his chin, a wife's braid behind; the near arm and the far swinging, the legs striding
  function drawVillagerProfile(v, s, now, c0 = ctx) {
    const c = c0, L = v.look, u = s * L.size, x = v.x * s, y = v.y * s, f = v.face || 1, ph = (v.step || 0) * 0.28, sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 0.015;
    const ell = (col, ex, ey, rx, ry, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + f * ex * u, y + ey * u, rx * u, ry * u, f * a, 0, 7); c.fill(); };
    const poly2 = (col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(x + f * px * u, y + py * u) : c.moveTo(x + f * px * u, y + py * u)); c.closePath(); c.fill(); };
    const limb = (col, x0, y0, x1, y1, w) => { c.strokeStyle = col; c.lineWidth = w * u; c.lineCap = "round"; c.beginPath(); c.moveTo(x + f * x0 * u, y + y0 * u); c.lineTo(x + f * x1 * u, y + y1 * u); c.stroke(); c.lineCap = "butt"; };
    ell("rgba(0,0,0,0.18)", 0, 0, 0.22, 0.045);
    // (the far arm and leg, darker, behind)
    limb(mixHex(L.coat, "#000000", 0.25), 0, -0.42, -0.12 * sw, -0.26, 0.085); ell("#e2b48e", -0.12 * sw, -0.24, 0.042, 0.042);
    if (v.kind !== 1) limb(mixHex(L.pants, "#000000", 0.2), 0, -0.2, -0.1 * sw, -0.05, 0.11); ell("#2e1f12", -0.1 * sw + 0.04, -0.03, 0.08, 0.04);
    // (the body, the near leg, the belt or apron)
    if (v.kind === 1) poly2(L.coat, [[-0.17, -0.05 - bob], [0.2, -0.05 - bob], [0.13, -0.46 - bob], [-0.12, -0.46 - bob]]);
    else { limb(L.pants, 0, -0.2, 0.1 * sw, -0.05, 0.11); poly2(L.coat, [[-0.15, -0.17 - bob], [0.17, -0.17 - bob], [0.13, -0.47 - bob], [-0.12, -0.47 - bob]]); }
    ell("#3e2a1a", 0.1 * sw + 0.04, -0.03, 0.085, 0.042);
    if (v.kind === 1) poly2("#efe7d4", [[0.05, -0.07 - bob], [0.2, -0.07 - bob], [0.15, -0.38 - bob], [0.06, -0.38 - bob]]);
    else { c.fillStyle = "#4a2e1a"; c.fillRect(x - 0.16 * u, y - (0.265 + bob) * u, 0.33 * u, 0.05 * u); }
    // (the head: the braid or the hair behind, the ear, the face, the nose out in front, an eye, the beard, the cap leaning back)
    const hy = -0.6 - bob;
    if (v.kind === 1) { limb(L.hair, -0.1, hy, -0.15, hy + 0.24, 0.05); ell(L.hair, -0.15, hy + 0.26, 0.03, 0.025); ell(L.hair, -0.06, hy + 0.01, 0.09, 0.1); }
    else ell(v.kind === 0 ? L.beard : L.hair, -0.07, hy + 0.0, 0.08, 0.09);
    ell("#f1c9a5", 0.01, hy, 0.12, 0.125);
    if (v.kind !== 1) { ell("#eab993", -0.04, hy + 0.01, 0.03, 0.05); ell("#d49474", -0.04, hy + 0.015, 0.014, 0.028); }
    ell("#2a1a10", 0.07, hy - 0.015, 0.016, 0.019); ell("#fff", 0.075, hy - 0.022, 0.005, 0.005);
    c.strokeStyle = v.kind === 0 ? L.beard : L.hair; c.lineWidth = Math.max(1, 0.016 * u); c.lineCap = "round"; c.beginPath(); c.arc(x + f * 0.07 * u, y + (hy - 0.035) * u, 0.03 * u, f > 0 ? Math.PI * 1.2 : Math.PI * 1.2, Math.PI * 1.8); c.stroke(); c.lineCap = "butt";
    if (L.cheeks) ell("rgba(230,120,110,0.45)", 0.05, hy + 0.04, 0.03, 0.022);
    if (v.kind === 0) { poly2(L.beard, [[0.01, hy + 0.03], [0.13, hy + 0.04], [0.12, hy + 0.12 + L.beardLen * 0.6], [0.05, hy + 0.1 + L.beardLen], [-0.03, hy + 0.08]]);
      c.strokeStyle = "rgba(0,0,0,0.12)"; c.lineWidth = Math.max(1, u / 60); c.beginPath(); for (const k of [0.03, 0.07]) { c.moveTo(x + f * k * u, y + (hy + 0.06) * u); c.lineTo(x + f * (k + 0.01) * u, y + (hy + 0.05 + L.beardLen * 0.8) * u); } c.stroke(); }
    else { c.strokeStyle = "#8a3a32"; c.lineWidth = Math.max(1, u / 45); c.beginPath(); c.arc(x + f * 0.09 * u, y + (hy + 0.05) * u, 0.02 * u, f > 0 ? 0.2 : Math.PI - 1.2, f > 0 ? 1.2 : Math.PI - 0.2); c.stroke(); }
    ell("#e8a08a", 0.125, hy + 0.025, L.nose * 0.85, L.nose * 0.8);
    const capH = v.kind === 2 ? 0.34 : 0.48, cb = hy - 0.09;
    poly2(L.cap, [[-0.15, cb + 0.01], [0.14, cb - 0.01], [-0.09, cb - capH * 0.97]]);
    ell(mixHex(L.cap, "#000000", 0.25), 0, cb, 0.15, 0.025, -0.08);
    // (the near arm, swinging, its hand, what it holds)
    limb(L.coat, 0.02, -0.42 - bob, 0.12 * sw, -0.26, 0.085); ell("#f1c9a5", 0.12 * sw, -0.24, 0.042, 0.042);
  }
  // (busy: what a villager's room is for, with its hands, a little prop, moving)
  function drawBusy(v, s, now, c0 = ctx) {
    const c = c0, u = s * v.look.size, x = v.x * s, y = v.y * s, f = v.face || 1, t = now / 1000 + v.id;
    const ell = (col, ex, ey, rx, ry, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + f * ex * u, y + ey * u, rx * u, ry * u, f * a, 0, 7); c.fill(); };
    const line = (col, x0, y0, x1, y1, w) => { c.strokeStyle = col; c.lineWidth = Math.max(1, w * u); c.lineCap = "round"; c.beginPath(); c.moveTo(x + f * x0 * u, y + y0 * u); c.lineTo(x + f * x1 * u, y + y1 * u); c.stroke(); c.lineCap = "butt"; };
    const a = v.act;
    if (a === "stir") { ell("#3a3a3a", 0.42, -0.12, 0.16, 0.12); ell("#5a5a5a", 0.42, -0.2, 0.17, 0.035); const k = t * 3, lx = 0.42 + Math.cos(k) * 0.07; line("#8b5a2b", 0.26, -0.3, lx, -0.2 + Math.sin(k) * 0.015, 0.025);
      for (let j = 0; j < 3; j++) { const q = (t * 0.6 + j / 3) % 1; ell(`rgba(235,235,235,${(0.5 * (1 - q)).toFixed(2)})`, 0.42 + Math.sin(q * 6 + j) * 0.04, -0.25 - q * 0.35, 0.03 + q * 0.04, 0.03 + q * 0.04); } }
    else if (a === "sweep") { const k = Math.sin(t * 4) * 0.12; line("#8b5a2b", 0.24, -0.34, 0.3 + k, 0.0, 0.025); c.fillStyle = "#c9a24a"; c.beginPath(); c.moveTo(x + f * (0.24 + k) * u, y - 0.03 * u); c.lineTo(x + f * (0.38 + k) * u, y - 0.03 * u); c.lineTo(x + f * (0.42 + k) * u, y + 0.01 * u); c.lineTo(x + f * (0.2 + k) * u, y + 0.01 * u); c.closePath(); c.fill();
      if (Math.sin(t * 4) > 0.8) ell("rgba(160,140,110,0.4)", 0.45 + k, -0.03, 0.05, 0.02); }
    else if (a === "hammer") { const k = Math.max(0, Math.sin(t * 5)); ell("#6b6b6b", 0.4, -0.18, 0.12, 0.05); line("#8b5a2b", 0.26, -0.28, 0.35, -0.28 - k * 0.2, 0.025); ell("#555", 0.37, -0.3 - k * 0.2, 0.05, 0.025); if (k < 0.08) ell("#ffd166", 0.42, -0.25, 0.02, 0.02); }
    else if (a === "read") { const k = Math.sin(t * 0.7); c.fillStyle = "#7a1f1f"; c.fillRect(x - 0.1 * u, y - 0.36 * u, 0.2 * u, 0.12 * u); c.fillStyle = "#f5efe1"; c.fillRect(x - 0.09 * u, y - 0.355 * u, 0.085 * u, 0.1 * u); c.fillRect(x + 0.005 * u, y - 0.355 * u, 0.085 * u, 0.1 * u); if (k > 0.9) { c.fillStyle = "#fffaf0"; c.beginPath(); c.moveTo(x, y - 0.355 * u); c.lineTo(x + 0.05 * u, y - 0.4 * u); c.lineTo(x + 0.05 * u, y - 0.3 * u); c.lineTo(x, y - 0.255 * u); c.fill(); } }
    else if (a === "knit") { const k = Math.sin(t * 6) * 0.03; ell("#b03a5b", 0.0, -0.3, 0.07, 0.05); line("#c8c8c8", -0.12, -0.32 + k, 0.06, -0.26, 0.012); line("#c8c8c8", 0.12, -0.32 - k, -0.06, -0.26, 0.012); ell("#b03a5b", 0.3, -0.03, 0.06, 0.05); }
    else if (a === "scrub") { const k = Math.sin(t * 7) * 0.06; ell("#8b5a2b", 0.4, -0.1, 0.18, 0.1); ell("#cfe8f7", 0.4, -0.16, 0.16, 0.03); ell("#e9e1d0", 0.38 + k, -0.18, 0.05, 0.025); for (let j = 0; j < 3; j++) ell("rgba(255,255,255,0.8)", 0.32 + j * 0.07, -0.21 - ((t + j) % 1) * 0.08, 0.018, 0.018); }
    else if (a === "water") { const k = Math.sin(t * 1.5) * 0.15; c.save(); c.translate(x + f * 0.3 * u, y - 0.28 * u); c.rotate(f * (0.3 + k)); c.fillStyle = "#7b8a8f"; c.fillRect(-0.06 * u, -0.05 * u, 0.12 * u, 0.1 * u); c.restore(); for (let j = 0; j < 3; j++) ell("rgba(140,190,240,0.8)", 0.42 + j * 0.02, -0.18 + ((t * 2 + j / 3) % 1) * 0.15, 0.01, 0.018); ell("#c8a46a", 0.45, -0.03, 0.06, 0.04); }
    else if (a === "bucket") { const k = (Math.sin(t * 1.2) + 1) / 2; line("#d8c49a", 0.3, -0.5, 0.3, -0.2 + k * 0.15, 0.012); ell("#7a5a3a", 0.3, -0.15 + k * 0.15, 0.06, 0.05); }
    else if (a === "carry") { ell("#c88a4a", 0.0, -0.3, 0.07, 0.08); ell("#efe7d4", 0.0, -0.38, 0.06, 0.015); }
    else if (a === "rock") { const k = Math.sin(t * 2) * 0.1; c.save(); c.translate(x + f * 0.4 * u, y - 0.05 * u); c.rotate(k); c.fillStyle = "#8b5a2b"; c.beginPath(); c.ellipse(0, 0, 0.18 * u, 0.1 * u, 0, 0, Math.PI); c.fill(); c.fillStyle = "#f3d9e0"; c.fillRect(-0.1 * u, -0.08 * u, 0.2 * u, 0.08 * u); c.restore(); }
  }
  function drawTalk(s) {
    const T2 = S.talk; if (!T2) { if (!LINE) S.talkBtn = null; return; } const v = T2.v, c = ctx, x = v.x * s, y = (v.y - 1.25 * v.look.size) * s, fs = Math.max(11, Math.round(0.3 * s)), pad = 0.18 * s, maxW = 5.2 * s;
    c.font = `${fs}px system-ui, sans-serif`; const words = T2.line.split(" "), lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
    c.font = `bold ${fs}px system-ui, sans-serif`; const nameW = T2.name ? c.measureText(T2.name).width : 0; c.font = `${fs}px system-ui, sans-serif`;
    // (0.0.104) room on the right for the listen button, when there are words to read aloud
    const lh = fs * 1.25, bs = SPEECH && spoken(T2.line) ? Math.max(lh * 1.3, 0.5 * s) : 0, textH = (lines.length + (T2.name ? 1 : 0)) * lh;
    const w = Math.max(nameW, ...lines.map(l => c.measureText(l).width)) + pad * 2 + (bs ? bs + pad * 0.6 : 0), h = Math.max(textH, bs) + pad * 1.4, bx = x - w / 2, by = y - h;
    c.fillStyle = "rgba(255,252,240,0.96)"; c.strokeStyle = "#5a3a1e"; c.lineWidth = Math.max(1, s / 30); c.beginPath(); c.roundRect(bx, by, w, h, 0.2 * s); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 0.15 * s, by + h - 1); c.lineTo(x, by + h + 0.25 * s); c.lineTo(x + 0.15 * s, by + h - 1); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x - 0.15 * s, by + h); c.lineTo(x, by + h + 0.25 * s); c.lineTo(x + 0.15 * s, by + h); c.stroke();
    c.textAlign = "left"; c.textBaseline = "top"; let ty = by + pad * 0.7;
    if (T2.name) { c.font = `bold ${fs}px system-ui, sans-serif`; c.fillStyle = "#7a2a1a"; c.fillText(T2.name, bx + pad, ty); ty += lh; c.font = `${fs}px system-ui, sans-serif`; }
    c.fillStyle = "#2a2018"; for (const l of lines) { c.fillText(l, bx + pad, ty); ty += lh; } c.textBaseline = "alphabetic";
    if (bs) {   // (the listen button: a speaker in a round button, its waves pulsing while it speaks)
      const R = bs / 2, cx = bx + w - pad * 0.7 - R, cy = by + h / 2, ux = R / 10, k = T2.speaking ? 1 + 0.18 * Math.sin(performance.now() / 110) : 1;
      c.fillStyle = T2.speaking ? "#2e7d32" : "#2f6fb5"; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(cx - 5.2 * ux, cy - 2.2 * ux); c.lineTo(cx - 2.6 * ux, cy - 2.2 * ux); c.lineTo(cx + 0.8 * ux, cy - 5.4 * ux); c.lineTo(cx + 0.8 * ux, cy + 5.4 * ux); c.lineTo(cx - 2.6 * ux, cy + 2.2 * ux); c.lineTo(cx - 5.2 * ux, cy + 2.2 * ux); c.closePath(); c.fill();
      c.strokeStyle = "#fff"; c.lineWidth = Math.max(1, 1.2 * ux); c.lineCap = "round";
      for (const [r, a] of [[3.4, 0.75], [5.8, 0.8]]) { c.beginPath(); c.arc(cx + 1.6 * ux, cy, r * ux * k, -a, a); c.stroke(); } c.lineCap = "butt";
      // (where it is on the canvas, in its pixels, for a tap: a little bigger than drawn, for small fingers)
      if (!LINE && c.getTransform) { const m = c.getTransform(), p0 = m.transformPoint(new DOMPoint(cx - R * 1.4, cy - R * 1.4)), p1 = m.transformPoint(new DOMPoint(cx + R * 1.4, cy + R * 1.4));
        S.talkBtn = { x0: Math.min(p0.x, p1.x), y0: Math.min(p0.y, p1.y), x1: Math.max(p0.x, p1.x), y1: Math.max(p0.y, p1.y), talk: T2 }; }
    } else if (!LINE) S.talkBtn = null;
  }
  // (N, through Matthew, 2026-11-24: "can the popups with text from NPCs also have a "listen" button in that bubble that speaks
  // the text? He's still learning to read"; "Use voices that match the NPC") Listening: the speaker button in a villager's
  // bubble, or L, reads its line aloud in a voice of the villager's own, chosen from the voices the browser has: a gnome a
  // man's voice, low, lower and slower with a white or grey beard; a gnome wife a woman's voice, a little high; a child a high
  // voice, a little quicker; each villager always the same one. All a little slow, for a child learning to read. While it
  // speaks, the bubble stays up, no other villager cuts in, and the music softens; the emoji in a line are not read out.
  const SPEECH = typeof speechSynthesis !== "undefined" && typeof SpeechSynthesisUtterance === "function" ? speechSynthesis : null;
  const SAYS_FEMALE = /female|woman|girl|samantha|victoria|karen|moira|tessa|fiona|zira|susan|serena|kate|allison|\bava\b|joanna|salli|kimberly|emma|\bamy\b|libby|sonia|aria|jenny|catherine|nicky|martha|ellie|natasha|clara|zoe/i;
  const SAYS_MALE = /\bmale\b|\bman\b|daniel|\balex\b|fred|david|mark|george|james|\btom\b|oliver|aaron|arthur|gordon|rishi|thomas|\bguy\b|ryan|christopher|eric|brian|matthew|joey|justin|liam|william/i;
  const OLD_BEARDS = new Set(["#f5f5f5", "#e0e0e0", "#bdbdbd"]);
  function spoken(t) { return String(t || "").replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu, "").replace(/\s+/g, " ").trim(); }
  function voiceOf(v) {
    const all = SPEECH ? SPEECH.getVoices() : [], en = all.filter(x => /^en/i.test(x.lang)), pool = en.length ? en : all;
    const female = pool.filter(x => SAYS_FEMALE.test(x.name)), male = pool.filter(x => !SAYS_FEMALE.test(x.name) && SAYS_MALE.test(x.name));
    const want = v.kind === 0 ? male : female, from = want.length ? want : pool, q = ((v.id * 2654435761) >>> 0) / 4294967296, old = v.kind === 0 && OLD_BEARDS.has(v.look.beard);
    return { voice: from.length ? from[v.id % from.length] : null,
      pitch: v.kind === 2 ? 1.55 + 0.25 * q : v.kind === 1 ? 1.12 + 0.15 * q : (old ? 0.6 : 0.78) + 0.15 * q,
      rate: v.kind === 2 ? 0.98 : v.kind === 1 ? 0.9 : old ? 0.78 : 0.86 };
  }
  let saying = 0;   // (the latest utterance: an earlier one's end, arriving after a new one began, leaves the music soft)
  function listen() {
    const T2 = S.talk; if (!SPEECH || !T2) return; const text = spoken(T2.line); if (!text) return;
    SPEECH.cancel(); const u = new SpeechSynthesisUtterance(text), V = voiceOf(T2.v), me = ++saying;
    if (V.voice) { u.voice = V.voice; u.lang = V.voice.lang; } else u.lang = "en-US";
    u.pitch = V.pitch; u.rate = V.rate;
    const done = () => { if (me !== saying) return; if (S.talk === T2) { T2.speaking = false; T2.until = Math.max(T2.until, S.frame + 60 * 2); } if (SND && SND.hush) SND.hush(1); };
    u.onend = done; u.onerror = done;
    T2.speaking = true; T2.until = Math.max(T2.until, S.frame + 60 * 3); if (SND && SND.hush) SND.hush(0.3);
    SPEECH.speak(u);
  }
  function hushTalk() { saying++; if (SPEECH && (SPEECH.speaking || SPEECH.pending)) SPEECH.cancel(); if (SND && SND.hush) SND.hush(1); }
  // (Matthew: "trees should have squirrels running around, and generally avoiding the gnome") Squirrels: three in each great
  // tree, one in each tall one, red or grey. They run along the limbs the tree is drawn with (its crown grown again, in tiles,
  // and laid out as paths: each limb a run of points, its base joined to the limb it grows from), up and down the trunk, out
  // under the platforms and down onto the ground round its foot; now and then they stop and sit up, tail curled over their
  // backs, an acorn in their paws; and when the gnome comes within four or five tiles they are off, twice as fast, by
  // whichever way leads furthest from it, and, cornered, they freeze and scold it
  function treeGraph(segs, ox, oy) {
    const pts = [], nb = [], link = (a, b) => { if (a !== b && !nb[a].includes(b)) { nb[a].push(b); nb[b].push(a); } };
    for (const sg of [...segs].sort((a, b) => b.w0 - a.w0)) {
      const len = Math.hypot(sg.P[3][0] - sg.P[0][0], sg.P[3][1] - sg.P[0][1]) * 1.1, n = Math.max(1, Math.round(len / 0.6)), from = pts.length;
      for (let i = 0; i <= n; i++) { const [x, y] = cubicAt(sg.P, i / n); pts.push([ox + x, oy + y]); nb.push([]); if (i) link(pts.length - 2, pts.length - 1); }
      let bi = -1, bj = -1, bd = 2.5;
      for (let i = from; i < pts.length; i++) for (let j = 0; j < from; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d < bd) { bd = d; bi = i; bj = j; } }
      if (bi >= 0) link(bi, bj); }
    // (and the leaps: from the end of a limb to any other limb within a tile and a half of it)
    const ends = []; for (let i = 0; i < pts.length; i++) if (nb[i].length === 1) ends.push(i);
    for (const i of ends) for (let j = 0; j < pts.length; j++) if (j !== i && !nb[i].includes(j) && Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 1.5 && Math.abs(i - j) > 3) { link(i, j); break; }
    return { pts, nb };
  }
  function makeSquirrels() {
    S.squirrels = []; const rr = seededR(S.seed * 3 + 11); let id = 0;
    const homes = [...S.greats.map(G => { const C = greatCrown(G, 1), topY = -G.h * 0.74;
        C.segs.push({ P: [[0, -0.1], [0.15, topY * 0.33], [-0.1, topY * 0.66], [0, topY + 0.4]], w0: 3, w1: 1 }, { P: [[-4.5, 0], [-1.5, 0], [1.5, 0], [4.5, 0]], w0: 2.5, w1: 2.5 });
        const B = greatBox(G); return { n: 3, graph: treeGraph(C.segs, G.x + 0.5, G.foot), cx: G.x + 0.5, half: G.half + 0.4, oy: G.foot, spH: B.h, spOy: B.oy, lean: () => sway(G.v, 0.18) }; }),
      ...S.trees.filter(t => t.tall).map(t => { const hT = t.h * 1.45, C = tallCrown(t, hT, 1); C.segs.push({ P: [[-3, 0], [-1, 0], [1, 0], [3, 0]], w0: 0.5, w1: 0.5 });
        const B = tallBox(t); return { n: 1, tree: t, graph: treeGraph(C.segs, t.x + 0.5, surf0[t.x]), cx: t.x + 0.5, half: 0.5, oy: surf0[t.x], spH: B.h, spOy: B.oy, lean: () => sway(t.seed, 1) }; })];
    S.treeHomes = homes;   // (the birds perch along these limbs too)
    for (const H of homes) for (let k = 0; k < H.n; k++) { const at = Math.floor(rr(id * 5 + 1) * H.graph.pts.length);
      S.squirrels.push({ H, id: id++, at, to: at, prev: -1, f: 0, wait: Math.floor(rr(id * 5 + 2) * 120), face: 1, kind: rr(id * 5 + 3) < 0.3 ? 1 : 0 }); }
  }
  function squirrelsStep() {
    const g = S.g; if (!g || !S.squirrels) return; const gx = g.x / 1000, gy = g.y / 1000 - 0.6, fh = folkH();
    if (fh) squirrelsHazel(fh, gx, gy); else squirrelsJS(gx, gy);
  }
  function squirrelsJS(gx, gy) {
    for (const q of S.squirrels) { if (q.H.tree && !q.H.tree.alive) continue;
      const P = q.H.graph.pts, NB = q.H.graph.nb, a = P[q.at], b = P[q.to], x = a[0] + (b[0] - a[0]) * q.f, y = a[1] + (b[1] - a[1]) * q.f;
      q.scared = hyp(x - gx, y - gy) < 4.5; if (q.scared && q.sat) { q.wait = 0; q.sat = false; }
      if (q.wait > 0) { q.wait--; continue; }
      if (q.to !== q.at) { const L = hyp(b[0] - a[0], b[1] - a[1]) || 0.01; q.f += (q.scared ? 0.16 : 0.065) / L; if (q.f < 1) continue; q.f = 0; q.prev = q.at; q.at = q.to; }
      const here = P[q.at], opts = NB[q.at];
      if (q.scared) {   // (fleeing: the way, within thirty points along the limbs, to the point furthest from the gnome, not passing close by it)
        const par = new Map([[q.at, -1]]), dep = new Map([[q.at, 0]]), queue = [q.at]; let best = q.at, bd = hyp(here[0] - gx, here[1] - gy) + 0.3;
        for (let qi = 0; qi < queue.length; qi++) { const u = queue[qi], du = dep.get(u); if (du >= 30) continue;
          for (const n of NB[u]) { if (par.has(n)) continue; const dn = hyp(P[n][0] - gx, P[n][1] - gy); if (dn < 1.4) continue; par.set(n, u); dep.set(n, du + 1); queue.push(n); if (dn > bd) { bd = dn; best = n; } } }
        let step = best; while (step !== q.at && par.get(step) !== q.at) step = par.get(step);
        q.to = step; if (step === q.at) { q.wait = 10; q.scold = S.frame; } }
      else if (rand() < 0.03) { q.wait = 50 + Math.floor(rand() * 170); q.sat = true; q.acorn = rand() < 0.45; q.to = q.at; }
      else { const fw = opts.filter(n => n !== q.prev), from = fw.length ? fw : opts; q.to = from.length ? from[Math.floor(rand() * from.length)] : q.at; q.sat = false; } }
  }
  // (the graph handed to Hazel 32 points to a chunk, made once a tree, so a point is a few dozen steps away in Folk.hz's lists)
  const chunk32 = xs => { const out = []; for (let i = 0; i < xs.length; i += 32) out.push(xs.slice(i, i + 32)); return out; };
  function squirrelsHazel(h, gx, gy) {
    for (const q of S.squirrels) { if (q.H.tree && !q.H.tree.alive) continue;
      const G = q.H.graph; if (!G.hz) G.hz = { pts: chunk32(G.pts.map(p => ({ x: p[0], y: p[1] }))), nb: chunk32(G.nb) };
      const o = h.folk_squirrel({ at: q.at, to: q.to, prev: q.prev, f: q.f, wait: q.wait, sat: !!q.sat, acorn: !!q.acorn }, G.hz.pts, G.hz.nb, gx, gy, seedRand); FOLK.calls++;
      seedRand = o.s; q.at = o.at; q.to = o.to; q.prev = o.prev; q.f = o.f; q.wait = o.wait; q.sat = o.sat; q.acorn = o.acorn; q.scared = o.scared; if (o.scold) q.scold = S.frame; }
  }
  // (^ticket(908), 0.0.202: drawSquirrels split in two: squirrelPlaces, where each squirrel in view is on its bough, swaying with its
  // tree, which way it faces and how it is turned (Math.atan2), the page's; and the drawing, squirrelsLayer, in JavaScript
  // (squirrelsLayerJS) or in Hazel (world/draw/Critters.hz))
  function drawSquirrels(c0, c1) { if (!S.squirrels) return; squirrelsLayer(squirrelPlaces(c0, c1)); }
  function squirrelPlaces(c0, c1) {
    const out = [];
    for (const q of S.squirrels) { const H = q.H; if (H.tree && !H.tree.alive) continue;
      const P = H.graph.pts, a = P[q.at], b = P[q.to]; let x = a[0] + (b[0] - a[0]) * q.f; const y = a[1] + (b[1] - a[1]) * q.f; if (x < c0 - 2 || x > c1 + 2) continue;
      const v = (H.spOy - (H.oy - y)) / H.spH; x += (1 - v) * (1 - v) * H.lean() * H.spH;   // (swaying with its tree)
      const moving = q.to !== q.at && q.wait <= 0, ang = moving ? Math.atan2(b[1] - a[1], b[0] - a[0]) : (q.ang ?? 0); if (moving) q.ang = ang;
      if (Math.abs(Math.cos(ang)) > 0.2) q.face = Math.cos(ang) > 0 ? 1 : -1;
      const level = Math.abs(Math.sin(ang)) < 0.6; let rot = q.face > 0 ? ang : Math.PI - ang; rot = Math.atan2(Math.sin(rot), Math.cos(rot)); if (!moving && level) rot = 0;
      out.push({ q, x, y, rot, moving, sit: !!(q.sat && level) }); }
    return out;
  }
  function squirrelBody(c, s, q, run, sit) {
    const fur = q.kind ? "#8d8b88" : "#b5531d", dark = q.kind ? "#66635f" : "#7f3410", belly = q.kind ? "#efece6" : "#f3dcb8", t = S.frame * (q.scared ? 0.7 : 0.38), ph = run ? Math.sin(t) : 0;
    const ell = (col, x, y, rx, ry, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x * s, y * s, rx * s, ry * s, a, 0, 7); c.fill(); };
    const tail = (pts, w) => { c.lineCap = "round"; c.strokeStyle = dark; c.globalAlpha = 0.45; c.lineWidth = w * 1.3 * s; c.setLineDash([w * 0.18 * s, w * 0.12 * s]); c.beginPath(); c.moveTo(pts[0] * s, pts[1] * s); c.bezierCurveTo(pts[2] * s, pts[3] * s, pts[4] * s, pts[5] * s, pts[6] * s, pts[7] * s); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      c.strokeStyle = fur; c.lineWidth = w * s; c.beginPath(); c.moveTo(pts[0] * s, pts[1] * s); c.bezierCurveTo(pts[2] * s, pts[3] * s, pts[4] * s, pts[5] * s, pts[6] * s, pts[7] * s); c.stroke();
      c.strokeStyle = q.kind ? "rgba(255,255,255,0.35)" : "rgba(255,214,160,0.4)"; c.lineWidth = w * 0.35 * s; c.stroke(); c.lineCap = "butt"; };
    const head = (hx, hy) => { ell(fur, hx, hy, 0.075, 0.064); ell(belly, hx + 0.03, hy + 0.025, 0.04, 0.025);
      c.fillStyle = fur; c.beginPath(); c.moveTo((hx - 0.04) * s, (hy - 0.04) * s); c.lineTo((hx - 0.02) * s, (hy - 0.12) * s); c.lineTo((hx + 0.01) * s, (hy - 0.05) * s); c.fill();
      ell("#111", hx + 0.03, hy - 0.012, 0.014, 0.016); ell("#fff", hx + 0.035, hy - 0.018, 0.005, 0.005); ell("#3a1a0a", hx + 0.075, hy + 0.005, 0.012, 0.01); };
    if (sit) { const w = Math.sin(S.frame / 9 + q.id) * 0.02;
      tail([-0.1, -0.06, -0.36, -0.12, -0.32, -0.56 + w, -0.1, -0.56 + w], 0.15);
      ell(fur, -0.03, -0.1, 0.12, 0.1); ell(fur, 0.03, -0.25, 0.08, 0.14, -0.25); ell(belly, 0.07, -0.23, 0.045, 0.1, -0.25); head(0.08, -0.41);
      ell(dark, 0.06, -0.01, 0.07, 0.022);
      if (q.acorn) { ell("#8a5a2a", 0.14, -0.29, 0.032, 0.038); ell("#5a3a1e", 0.14, -0.315, 0.036, 0.018); } ell(fur, 0.12, -0.29, 0.03, 0.022); }
    else { const st = 1 + 0.18 * ph, lift = run ? Math.max(0, Math.sin(t)) * 0.05 : 0;
      tail([-0.15, -0.13 - lift, -0.38, -0.1 + 0.06 * ph, -0.44, -0.4, -0.24, -0.44 + 0.05 * ph], 0.14);
      ell(dark, -0.1 - 0.05 * ph, -0.035, 0.065, 0.032); ell(fur, 0, -0.12 - lift, 0.19 * st, 0.095); ell(belly, 0.03, -0.075 - lift, 0.12, 0.035);
      ell(dark, 0.13 + 0.05 * ph, -0.03, 0.045, 0.024); head(0.2 + 0.03 * ph, -0.18 - lift); }
    if (q.scold && S.frame - q.scold < 40) { c.strokeStyle = "#222"; c.lineWidth = Math.max(1, s / 30); c.beginPath(); for (const k of [0, 1]) { c.moveTo((0.28 + k * 0.08) * s, (-0.32 - k * 0.04) * s); c.lineTo((0.33 + k * 0.08) * s, (-0.42 - k * 0.04) * s); } c.stroke(); }
  }
  // ---- (Matthew: "and let's add insects, and frogs"; "and birds"; "birds fly; they land in tree branches, and they swim on the
  // water. hawks. sparrows blue jays robins ducks swans") The wildlife, as the squirrels are: placed once from the world, each
  // stepped only while near the view, shy of the gnome.
  //  - frogs on the lily pads (one to a clump, three to a river at most) or, on a river with none, its bank: sitting, a croak now
  //    and then, the throat puffed out; a hop to another pad now and then; the gnome near, a leap into the water, a swim under it
  //    and up onto the pad furthest from it; a flick of the tongue at an insect that comes close, and the insect gone
  //  - insects: dragonflies over each river, darting and hovering; butterflies (monarch, brimstone, cabbage white, common blue)
  //    and bumblebees about the flowers, settling on them now and then
  //  - birds: sparrows in little flocks by the bushes and robins on the open grass, hopping and pecking, up into the trees when
  //    the gnome comes and down again once it has gone; blue jays in the branches, hopping limb to limb, now and then off to
  //    another tree; two hawks soaring in wide circles high over the gnome's part of the world, now and then resting at the top
  //    of a great tree; mallards on every river, drakes and hens, paddling, dabbling tail up, away from the gnome; two swans on
  //    the river, gliding
  const WILD = { callAt: -1e9 };
  const wildCall = (name, x, y) => { const g = S.g; if (!SND || !SND[name] || S.frame - WILD.callAt < 90 || !g || Math.hypot(x - g.x / 1000, y - g.y / 1000) > 12) return; WILD.callAt = S.frame; SND[name](); };
  const viewNear = (x, m = 8) => x > S.cam.x - m && x < S.cam.x + VW + m;
  function makeWild() {
    const rr = seededR(S.seed * 5 + 77); let j = 0; const q = () => rr(j++);
    S.frogs = []; S.bugs = []; S.birds = [];
    for (const R of S.rivers) { const lilies = (R.plants || []).filter(P => P.kind === "lily");
      for (const P of lilies.slice(0, 3)) { const pd = P.pads[Math.floor(q() * P.pads.length)]; S.frogs.push({ R, pad: pd, x: pd.x, y: R.level, mode: "sit", face: q() < 0.5 ? -1 : 1, wait: 60 + Math.floor(q() * 300), croak: -1e9, tongue: -1e9, id: j }); }
      if (!lilies.length && q() < 0.7) { const side = q() < 0.5 ? -1 : 1, c = side < 0 ? R.x - 1 : R.x + R.w; S.frogs.push({ R, pad: null, bank: c + 0.5, x: c + 0.5, y: landY(c), mode: "sit", face: -side, wait: 100, croak: -1e9, tongue: -1e9, id: j }); }
      for (let k = 0; k < Math.min(3, 1 + Math.floor(R.w / 6)); k++) S.bugs.push({ kind: "dragon", hx: R.x + R.w * (0.2 + 0.6 * q()), hw: Math.max(1.5, R.w / 2), hy: R.level, x: R.x + R.w / 2, y: R.level - 1, tx: R.x + R.w / 2, ty: R.level - 1, wait: 0, col: ["#2e7bd6", "#c8322a", "#1f9e8a"][Math.floor(q() * 3)], id: j++ }); }
    for (const f of S.flowers) if (q() < 0.3) { const fly = q() < 0.65; S.bugs.push({ kind: fly ? "fly" : "bee", hx: f.x + 0.5, hw: 3, hy: landY(f.x), x: f.x + 0.5, y: landY(f.x) - 1, tx: f.x + 0.5, ty: landY(f.x) - 1, vx: 0, vy: 0, wait: 0, rest: 0,
      col: fly ? ["monarch", "brimstone", "white", "blue"][Math.floor(q() * 4)] : "bee", id: j++ }); }
    // (where a bird perches: along the limbs of the great and tall trees, away from the trunk's foot; and atop each small tree)
    S.perches = []; for (const H of S.treeHomes || []) H.graph.pts.forEach((p, i) => { if (p[1] < H.oy - 2.5 && H.graph.nb[i].length <= 2 && Math.abs(p[0] - H.cx) > H.half + 0.6) S.perches.push({ H, i, px: p[0] }); });   // (out on a limb, not on the trunk)
    // (0.0.102: the big trees' limbs have thousands of points; every so many kept, about 600 perches, each with its column, px)
    { const k = Math.max(1, Math.ceil(S.perches.length / 600)); S.perches = S.perches.filter((pr, i) => i % k === 0); }
    // (and in each tree's crown, now three times as tall, three perches: low out to one side, higher to the other, near the top)
    for (const t of S.trees) if (!t.tall && t.kind !== 4) for (const [fx, fy] of [[-0.28, 0.5], [0.24, 0.66], [0.05, 0.84]]) S.perches.push({ tree: t, fx: fx * (t.kind === 1 ? 0.5 : 1), fy, px: t.x + 0.5 });
    const P = S.perches, perch = () => P[Math.floor(q() * P.length)];
    if (P.length) for (let k = 0; k < Math.min(12, Math.floor(P.length / 10)); k++) { const pr = perch(); S.birds.push({ kind: "jay", mode: "perch", perch: pr, x: 0, y: 0, face: q() < 0.5 ? -1 : 1, wait: 60 + Math.floor(q() * 400), id: j++ }); }
    const ground = (kind, x) => { const c = Math.max(1, Math.min(WW - 2, Math.floor(x))); return { kind, mode: "ground", home: c + 0.5, x: c + 0.5, y: landY(c), face: q() < 0.5 ? -1 : 1, wait: Math.floor(q() * 120), hop: null, peck: 0, id: j++ }; };
    for (const b of S.bushes) if (q() < 0.35 && !riverAt(b.x)) { const n = 3 + Math.floor(q() * 3); for (let i = 0; i < n; i++) S.birds.push(ground("sparrow", b.x + (q() - 0.5) * 3)); }
    for (let x = 6; x < WW - 6; x += 9) if (q() < 0.35 && !riverAt(x) && !riverAt(x + 3)) S.birds.push(ground("robin", x + q() * 3));
    for (let k = 0; k < 2; k++) S.birds.push({ kind: "hawk", mode: "soar", cx: 12 + k * 30, r: 6 + q() * 4, a: q() * 6.28, x: 12, y: 10, face: 1, wait: 1200 + Math.floor(q() * 1800), id: j++ });
    for (const R of S.rivers) { const n = R.w >= 8 ? 2 + Math.floor(q() * 3) : q() < 0.5 ? 1 : 0;
      for (let i = 0; i < n; i++) S.birds.push({ kind: "duck", R, mode: "swim", x: R.x + 0.8 + q() * (R.w - 1.6), tx: 0, face: q() < 0.5 ? -1 : 1, hen: i % 2 === 1, dab: 0, wait: Math.floor(q() * 200), id: j++ });
      if (R.name === "the river") for (let i = 0; i < 2; i++) S.birds.push({ kind: "swan", R, mode: "swim", x: R.x + 2 + i * 1.6 + q() * 2, tx: 0, face: 1, dab: 0, wait: Math.floor(q() * 300), id: j++ }); }
  }
  // (a perch's place now, in tiles, swaying with its tree as the squirrels do)
  function perchAt(pr) {
    if (pr.H) { const H = pr.H, p = H.graph.pts[pr.i], v = (H.spOy - (H.oy - p[1])) / H.spH; return [p[0] + (1 - v) * (1 - v) * H.lean() * H.spH, p[1] - 0.06]; }
    const t = pr.tree; if (!t.alive) return null; const hT = t.h * (t.kind === 1 ? 1.05 : 0.93) * t.grow, fy = pr.fy || 1;
    return [t.x + 0.5 + (pr.fx || 0) * hT + sway(t.seed, t.kind === 1 ? 0.6 : 1) * hT * 1.2 * fy * fy, surf0[t.x] - hT * fy];
  }
  const flyTo = (b, x1, y1, then) => { b.fly = { x0: b.x, y0: b.y, x1, y1, t: 0, dur: Math.max(30, hyp(x1 - b.x, y1 - b.y) * (b.kind === "hawk" ? 9 : 6)), then }; b.mode = "fly"; b.face = x1 >= b.x ? 1 : -1; };
  // (0.0.142; piece 6 of ^report(64)'s plan, its second part: a frog's mind is Hazel's, Frog.step; here its twin in JavaScript,
  // the same answers, for ⚡ and the check in Node. The page draws five random numbers for each frog it steps, whether or not the
  // frog uses them, and gives them in with its river: the water's level, its ends, the land under the frog, its bank, the
  // river's pads each where it rides the waves now (the page's clock), the bugs near it, and whether its tongue is ready. A
  // frog's mode is 0 sitting, 1 jumping, 2 swimming; its pad its place in the river's pads, or -1. The distance to the gnome by
  // its square; a whole number cut toward zero (Math.trunc), as Hazel's int_of_float)
  const frogJS = (f, g, w, r) => {
    const ab = Math.abs, dx = f.x - g.x, dy = f.y - g.y, d2 = dx * dx + dy * dy, j = f.jump, none = { croak: false, ate: -1, plop: false };
    if (f.mode === 1) { const t = j.t + 1 / j.dur, J = { ...j, t };
      return t >= 1 ? { frog: { ...f, x: j.x1, y: j.y1, mode: j.into, wait: 40 + Math.trunc(r.a * 200), jump: J }, croak: false, ate: -1, plop: j.into === 2 && d2 < 100 }
        : { frog: { ...f, x: j.x0 + (j.x1 - j.x0) * t, y: j.y0 + (j.y1 - j.y0) * t - Math.sin(3.141592653589793 * t) * j.h, jump: J }, ...none }; }
    if (f.mode === 2) { const P = w.pads; let aim = -1;
      if (P.length) { aim = 0; let d = ab(P[0].x - g.x); for (let k = 0; k < P.length; k++) if (ab(P[k].x - g.x) > d) { aim = k; d = ab(P[k].x - g.x); } }
      const tx = aim >= 0 ? P[aim].x : w.bank, ty = w.level + 0.55, to = tx - f.x;
      const x = f.x + (to > 0 ? 1 : to < 0 ? -1 : 0) * (0.035 < ab(to) ? 0.035 : ab(to)), y = f.y + (ty - f.y) * 0.08, face = tx >= f.x ? 1 : -1, there = ab(tx - x) < 0.05 && d2 > 16;
      if (there && f.wait - 1 <= 0) return { frog: { ...f, x, y, mode: 1, face, wait: f.wait - 1, pad: aim, jump: { x0: x, y0: y, x1: tx, y1: aim >= 0 ? P[aim].y : w.banky, t: 0, dur: 24, h: 0.6, into: 0 } }, ...none };
      return { frog: { ...f, x, y, mode: 2, face, wait: there ? f.wait - 1 : f.wait }, ...none }; }
    const on = f.pad >= 0, p = on ? w.pads[f.pad] : null, x = on ? p.x : f.x, y = on ? p.y : w.land;
    if (d2 < (g.wet ? 12.25 : 6.25)) { const away = x >= g.x ? 1 : -1, want = x + away * (0.8 + r.b * 0.8), lo = w.rx + 0.4, hi = w.rx + w.rw - 0.4, m = hi < want ? hi : want;
      return { frog: { ...f, x, y, mode: 1, face: away, wait: 90, pad: -1, jump: { x0: x, y0: y, x1: lo > m ? lo : m, y1: w.level + 0.4, t: 0, dur: 26, h: 0.7, into: 2 } }, ...none }; }
    const croak = r.c < 0.0035, ate = w.lick ? w.bugs.findIndex(b => ab(b.x - (x + f.face * 0.5)) < 0.7 && y - b.y > -0.2 && y - b.y < 1.2) : -1, wait = f.wait - 1;
    if (wait <= 0 && on) { const others = []; w.pads.forEach((q, k) => { if (k !== f.pad && ab(q.x - x) < 2.6) others.push(k); });
      const rest = 300 + Math.trunc(r.d * 600);
      if (others.length) { const k = others[Math.trunc(r.e * others.length)], q = w.pads[k];
        return { frog: { ...f, x, y, mode: 1, face: q.x >= x ? 1 : -1, wait: rest, pad: k, jump: { x0: x, y0: y, x1: q.x, y1: q.y, t: 0, dur: 28, h: 0.75, into: 0 } }, croak, ate, plop: false }; }
      return { frog: { ...f, x, y, mode: 0, wait: rest }, croak, ate, plop: false }; }
    return { frog: { ...f, x, y, mode: 0, wait }, croak, ate, plop: false };
  };
  const FROG_MODE = { sit: 0, jump: 1, swim: 2 }, FROG_MODES = ["sit", "jump", "swim"], NO_JUMP = { x0: 0, y0: 0, x1: 0, y1: 0, t: 0, dur: 1, h: 0, into: 0 };
  // (what a frog's mind is given, and its answer kept: the frog, its sounds, the bug it eats)
  function frogStep(h, f, gx, gy, wet, now) {
    const R = f.R, P = R.plants.flatMap(pl => pl.kind === "lily" ? pl.pads : []), pads = P.map(q => ({ x: q.x, y: waterY(R, q.x, now) - 0.04 }));
    const r = { a: rand(), b: rand(), c: rand(), d: rand(), e: rand() }, bank = f.bank ?? f.x, J = f.jump, near = S.bugs.filter(b => !b.gone && Math.abs(b.x - f.x) < 3);
    const f0 = { x: f.x, y: f.y, mode: FROG_MODE[f.mode], face: f.face, wait: f.wait | 0, pad: f.pad ? P.indexOf(f.pad) : -1,
      jump: J ? { x0: J.x0, y0: J.y0, x1: J.x1, y1: J.y1, t: J.t, dur: J.dur, h: J.h, into: FROG_MODE[J.into] } : NO_JUMP };
    const w = { level: R.level, rx: R.x, rw: R.w, land: landY(Math.floor(f.x)), bank, banky: waterY(R, bank, now) - 0.04, pads, bugs: near.map(b => ({ x: b.x, y: b.y })), lick: S.frame - f.tongue > 60 };
    const a = h && h.frog && !Q.has("jsfrog") ? h.frog(f0, { x: gx, y: gy, wet: !!wet }, w, r) : frogJS(f0, { x: gx, y: gy, wet: !!wet }, w, r), F = a.frog, A = F.jump;
    f.x = F.x; f.y = F.y; f.mode = FROG_MODES[F.mode]; f.face = F.face; f.wait = F.wait; f.pad = F.pad >= 0 ? P[F.pad] : null;
    if (J || F.mode === 1) f.jump = { x0: A.x0, y0: A.y0, x1: A.x1, y1: A.y1, t: A.t, dur: A.dur, h: A.h, into: FROG_MODES[A.into] };
    if (a.plop && SND && S.frame - (WILD.plopAt || 0) > 30) { WILD.plopAt = S.frame; SND.splash(); }
    if (a.croak) { f.croak = S.frame; wildCall("croak", f.x, f.y); }
    if (a.ate >= 0) { const b = near[a.ate]; f.tongue = S.frame; f.tx = b.x; f.ty = b.y; b.gone = S.frame; }
  }
  // (0.0.143; piece 6 of ^report(64)'s plan, its third part: a songbird's mind (the sparrows, the robins, the jays: on the ground,
  // perched, or flying between) and a duck's or a swan's are Hazel's, Bird.step and Bird.swim; here their twins in JavaScript, the
  // same answers, for ⚡ and the check in Node. A songbird's mode is 0 on the ground, 1 perched, 2 flying; its perch its place in
  // S.perches, or -1; a flight ends in mode next (the page's flight calls it then). The page draws six random numbers for each bird it steps and gives them in, with
  // the land under it and beside it, the rivers near, its perch where the wind has it now, and, on a step it may choose a perch
  // (scared, or on its perch with its wait run out), the perches within 16 tiles where the wind has them now (else none: working
  // them out every step for every bird would cost more than the bird). Distances by their squares (a flight's length by Math.sqrt,
  // as Hazel's sqrt), a whole number cut toward zero (Math.trunc). The hawks stay the page's)
  const songJS = (b, g, w, r) => {
    const ab = Math.abs, sq = (x, y) => x * x + y * y;
    const flyTo = (B, x1, y1, next) => { const v = Math.sqrt(sq(x1 - B.x, y1 - B.y)) * 6; return { ...B, mode: 2, face: x1 >= B.x ? 1 : -1, fly: { x0: B.x, y0: B.y, x1, y1, t: 0, dur: v > 30 ? v : 30, next } }; };
    const scare = sq(b.x - g.x, b.y - g.y) < (b.jay ? 4.84 : 9);
    if (b.mode === 2) { const F = b.fly, t = F.t + 1 / F.dur, fly = { ...F, t };
      if (t >= 1) return { bird: { ...b, mode: F.next, x: F.x1, y: F.y1, fly }, call: false };
      const e = t * t * (3 - 2 * t), len = Math.sqrt(sq(F.x1 - F.x0, F.y1 - F.y0)) * 0.25, arc = Math.sin(Math.PI * t) * (len < 2 ? len : 2);
      return { bird: { ...b, x: F.x0 + (F.x1 - F.x0) * e, y: F.y0 + (F.y1 - F.y0) * e - arc, fly }, call: false }; }
    if (b.mode === 1) {
      if (!w.at.ok) return { bird: { ...b, mode: 0, home: b.x, hashome: true }, call: false };
      const x = w.at.x, y = w.at.y, wait = scare ? b.wait : b.wait - 1;
      if (!scare && wait > 0) return { bird: { ...b, x, y, wait }, call: false };
      const B = { ...b, x, y, wait: 200 + Math.trunc(r.a * 500) };
      if (b.hashome && !scare && sq(b.home - g.x, w.homey - g.y) > 36) return { bird: flyTo(B, b.home, w.homey, 0), call: false };
      const opts = w.perches.filter(p => p.i !== b.perch && ab(p.x - x) < (scare ? 12 : 7) && sq(p.x - g.x, p.y - g.y) > 16);
      if (opts.length) { const p = opts[Math.trunc(r.b * opts.length)]; return { bird: { ...flyTo(B, p.x, p.y, 1), perch: p.i }, call: r.c < 0.4 }; }
      return { bird: B, call: false }; }
    const y = w.land, B = { ...b, y };
    if (scare) { const opts = w.perches.filter(p => ab(p.x - b.x) < 12 && sq(p.x - g.x, p.y - g.y) > 16).sort((p, q) => ab(p.x - b.x) - ab(q.x - b.x));
      if (opts.length) { const p = opts[Math.trunc(r.b * (opts.length < 3 ? opts.length : 3))]; return { bird: { ...flyTo({ ...B, wait: 300 + Math.trunc(r.a * 300) }, p.x, p.y, 1), perch: p.i }, call: true }; } }
    if (b.hop.on) { const t = b.hop.t + 1 / 10; return { bird: { ...B, x: b.hop.x0 + (b.hop.x1 - b.hop.x0) * (t < 1 ? t : 1), hop: { ...b.hop, on: t < 1, t } }, call: false }; }
    if (b.peck > 0) return { bird: { ...B, peck: b.peck - 1 }, call: false };
    const wait = b.wait - 1; if (wait > 0) return { bird: { ...B, wait }, call: false };
    const nw = 20 + Math.trunc(r.a * 90);
    if (r.c < 0.45) return { bird: { ...B, wait: nw, peck: 18 + Math.trunc(r.d * 20) }, call: false };
    const dx = (r.e < 0.5 ? -1 : 1) * (0.15 + r.f * 0.25), to = ab(b.x + dx - b.home) > 3 ? b.x - dx : b.x + dx, c = Math.trunc(to), land = w.land3[c - w.c0] ?? 0;
    if (c > 0 && c < w.ww - 1 && !w.rivers.some(v => to >= v.x0 && to < v.x1) && ab(land - y) < 0.6) return { bird: { ...B, wait: nw, face: to > b.x ? 1 : -1, hop: { on: true, x0: b.x, x1: to, t: 0 } }, call: false };
    return { bird: { ...B, wait: nw }, call: false };
  };
  const swimJS = (b, g, w, r) => {
    const ab = Math.abs, near = ab(b.x - g.x) < (g.wet ? 3.5 : 2.2) && g.y > w.level - 2.5;
    let tx = b.tx, dab = b.dab, wait = b.wait, call = false;
    if (near) { tx = g.x < w.x + w.w / 2 ? w.x + w.w - 0.6 : w.x + 0.6; dab = 0; call = r.a < 0.02; }
    else { wait = b.wait - 1; if (wait <= 0) { wait = 120 + Math.trunc(r.b * 400); tx = w.x + 0.7 + r.c * (w.w - 1.4); if (!b.swan && r.d < 0.35) dab = 70 + Math.trunc(r.e * 60); call = r.f < 0.15; } }
    if (dab > 0) return { bird: { ...b, tx, dab: dab - 1, wait }, call };
    const sp = (near ? 0.04 : 0.012) * (b.swan ? 0.8 : 1), to = tx - b.x;
    if (ab(to) > 0.05) return { bird: { ...b, tx, dab, wait, face: to > 0 ? 1 : -1, x: b.x + (to > 0 ? 1 : -1) * (sp < ab(to) ? sp : ab(to)) }, call };
    return { bird: { ...b, tx, dab, wait }, call };
  };
  const BIRD_MODE = { ground: 0, perch: 1, fly: 2 }, BIRD_MODES = ["ground", "perch", "fly"];
  const NO_BHOP = { on: false, x0: 0, x1: 0, t: 0 }, NO_FLIGHT = { x0: 0, y0: 0, x1: 0, y1: 0, t: 0, dur: 1, next: 0 };
  let perchIxOf = null, perchIx = null;   // (each perch's place in S.perches, made again when the list is)
  const perchIndex = pr => { if (!pr) return -1; if (perchIxOf !== S.perches) { perchIxOf = S.perches; perchIx = new Map(S.perches.map((p, i) => [p, i])); } return perchIx.get(pr) ?? -1; };
  // (what a songbird's mind is given, and its answer kept)
  function songStep(h, b, gx, gy) {
    const mode = BIRD_MODE[b.mode], at = mode === 1 ? perchAt(b.perch) : null, jay = b.kind === "jay", hashome = b.home != null;
    const scare = (b.x - gx) * (b.x - gx) + (b.y - gy) * (b.y - gy) < (jay ? 4.84 : 9), need = mode === 1 ? !!at && (scare || (b.wait | 0) - 1 <= 0) : mode === 0 && scare;
    const cx = at ? at[0] : b.x, perches = [];
    if (need) S.perches.forEach((pr, i) => { if (Math.abs(pr.px - cx) < 16) { const a = perchAt(pr); if (a) perches.push({ i, x: a[0], y: a[1] }); } });
    const c0 = Math.floor(b.x) - 1, land3 = [0, 1, 2].map(k => landY(Math.max(0, Math.min(WW - 1, c0 + k)))), H = b.hop, F = b.fly;
    const b0 = { jay, x: b.x, y: b.y, mode, face: b.face, wait: b.wait | 0, peck: b.peck | 0, home: hashome ? b.home : 0, hashome, perch: perchIndex(b.perch),
      hop: H ? { on: true, x0: H.x0, x1: H.x1, t: H.t } : NO_BHOP, fly: F ? { x0: F.x0, y0: F.y0, x1: F.x1, y1: F.y1, t: F.t, dur: F.dur, next: BIRD_MODE[F.then] } : NO_FLIGHT };
    const w = { at: at ? { ok: true, x: at[0], y: at[1] } : { ok: false, x: 0, y: 0 }, homey: hashome ? landY(Math.floor(b.home)) : 0, land: landY(Math.max(0, Math.min(WW - 1, Math.floor(b.x)))), c0, ww: WW, land3,
      rivers: S.rivers.filter(R => R.x - 0.5 < b.x + 2 && R.x + R.w + 0.5 > b.x - 2).map(R => ({ x0: R.x - 0.5, x1: R.x + R.w + 0.5 })), perches };
    const r = { a: rand(), b: rand(), c: rand(), d: rand(), e: rand(), f: rand() }, g = { x: gx, y: gy };
    const a = h && h.bird && !Q.has("jsbird") ? h.bird(b0, g, w, r) : songJS(b0, g, w, r), B = a.bird;
    b.x = B.x; b.y = B.y; b.mode = BIRD_MODES[B.mode]; b.face = B.face; b.wait = B.wait; b.peck = B.peck; if (B.hashome) b.home = B.home;
    if (B.perch !== b0.perch) b.perch = S.perches[B.perch];
    b.hop = B.hop.on ? { x0: B.hop.x0, x1: B.hop.x1, t: B.hop.t } : null;
    if (F || B.mode === 2) b.fly = { x0: B.fly.x0, y0: B.fly.y0, x1: B.fly.x1, y1: B.fly.y1, t: B.fly.t, dur: B.fly.dur, then: BIRD_MODES[B.fly.next] };
    if (a.call) wildCall(mode === 0 ? (b.kind === "robin" ? "robin" : "chirp") : jay ? "jay" : b.kind === "robin" ? "robin" : "chirp", b.x, b.y);
  }
  // (what a duck's or a swan's mind is given, and its answer kept)
  function swimStep(h, b, gx, gy, wet) {
    const R = b.R, swan = b.kind === "swan", b0 = { swan, x: b.x, tx: b.tx, face: b.face, dab: b.dab | 0, wait: b.wait | 0 }, w = { x: R.x, w: R.w, level: R.level }, g = { x: gx, y: gy, wet: !!wet };
    const r = { a: rand(), b: rand(), c: rand(), d: rand(), e: rand(), f: rand() };
    const a = h && h.swim && !Q.has("jsbird") ? h.swim(b0, g, w, r) : swimJS(b0, g, w, r), B = a.bird;
    b.x = B.x; b.tx = B.tx; b.face = B.face; b.dab = B.dab; b.wait = B.wait;
    if (a.call) wildCall(swan ? "honk" : "quack", b0.x, R.level);
  }
  function wildStep(h) {
    const g = S.g; if (!g || !S.birds) return; const gx = g.x / 1000, gy = g.y / 1000 - 0.5, wet = g.swim || g.under;
    // frogs (their minds Hazel's, Frog.step, 0.0.142)
    { const now = performance.now(); for (const f of S.frogs) if (viewNear(f.x)) frogStep(h, f, gx, gy, wet, now); }
    // insects
    { const fh = folkH(); if (fh) bugsHazel(fh, gx, gy); else bugsJS(gx, gy); }
    // birds
    const fh = folkH();
    for (const b of S.birds) {
      if (b.kind === "hawk") { if (fh) hawkHazel(fh, b, gx, gy); else hawkJS(b, gx, gy); continue; }
      // (0.0.143: the ducks' and swans' minds Hazel's, Bird.swim; the songbirds', Bird.step; the hawks' stay here, above)
      if (b.kind === "duck" || b.kind === "swan") { if (viewNear(b.R.x + b.R.w / 2, 14)) swimStep(h, b, gx, gy, wet); continue; }
      if (!viewNear(b.mode === "fly" ? b.fly.x1 : b.x, 14) && !viewNear(b.x, 14)) continue;
      songStep(h, b, gx, gy); }
  }
  // (the insects near the view: the page's own, the twin, out of wildStep for ^ticket(907); and Hazel's, Folk.bug, each from
  // its flowers within reach (made once), those standing, and the land's height there)
  function bugsJS(gx, gy, all = false) {
    for (const b of S.bugs) { if (!all && !viewNear(b.hx)) continue;
      if (b.gone) { if (S.frame - b.gone > 900) { b.gone = 0; b.x = b.hx; b.y = b.hy - 1.5; } continue; }
      if (b.kind === "dragon") { if (--b.wait <= 0) { b.tx = b.hx + (rand() - 0.5) * 2 * b.hw; b.ty = b.hy - 0.35 - rand() * 1.6; b.wait = 30 + Math.floor(rand() * 90); }
        const k = hyp(b.tx - b.x, b.ty - b.y) > 0.05 ? 0.12 : 0; b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k + Math.sin(S.frame / 7 + b.id) * 0.004; if (Math.abs(b.tx - b.x) > 0.05) b.face = b.tx > b.x ? 1 : -1; continue; }
      if (b.rest > 0) { b.rest--; continue; }
      const fast = b.kind === "bee" ? 0.05 : 0.03, flee = hyp(b.x - gx, b.y - gy) < 1.5;
      if (--b.wait <= 0) { b.wait = (b.kind === "bee" ? 20 : 50) + Math.floor(rand() * 80);
        if (!flee && rand() < (b.kind === "bee" ? 0.35 : 0.2)) { const fl = S.flowers.filter(f => Math.abs(f.x + 0.5 - b.hx) < b.hw && top[f.x] >= surf0[f.x]); if (fl.length) { const f = fl[Math.floor(rand() * fl.length)]; b.tx = f.x + 0.5 + (rand() - 0.5) * 0.4; b.ty = landY(f.x) - 0.5; b.land = true; } }
        else { b.tx = b.hx + (rand() - 0.5) * 2 * b.hw; b.ty = b.hy - 0.5 - rand() * 2.2; b.land = false; } }
      b.vx += Math.sign(b.tx - b.x) * fast * 0.12 + (rand() - 0.5) * 0.01; b.vy += Math.sign(b.ty - b.y) * fast * 0.1 + (rand() - 0.5) * 0.012; b.vx *= 0.9; b.vy *= 0.9;
      if (flee) { b.vx += Math.sign(b.x - gx) * 0.01; b.vy -= 0.006; }
      b.x += b.vx; b.y += b.vy; if (Math.abs(b.vx) > 0.004) b.face = b.vx > 0 ? 1 : -1;
      if (b.land && hyp(b.tx - b.x, b.ty - b.y) < 0.12) { b.x = b.tx; b.y = b.ty; b.vx = b.vy = 0; b.rest = 90 + Math.floor(rand() * 200); b.land = false; } }
  }
  const BUG_KIND = { dragon: 0, bee: 1, fly: 2 };
  function bugsHazel(h, gx, gy, all = false) {
    for (const b of S.bugs) { if (!all && !viewNear(b.hx)) continue;
      const kind = BUG_KIND[b.kind]; let fl = [];
      if (kind) { if (!b.fls) b.fls = S.flowers.filter(f => Math.abs(f.x + 0.5 - b.hx) < b.hw); fl = b.fls.filter(f => top[f.x] >= surf0[f.x]).map(f => ({ x: f.x, ly: landY(f.x) })); }
      const o = h.folk_bug({ x: b.x, y: b.y, vx: b.vx || 0, vy: b.vy || 0, tx: b.tx, ty: b.ty, wait: b.wait | 0, rest: b.rest | 0, land: !!b.land, face: b.face | 0, gone: b.gone | 0, kind, id: b.id | 0, hx: b.hx, hy: b.hy, hw: b.hw },
        gx, gy, S.frame, fl, seedRand); FOLK.calls++;
      seedRand = o.s; b.x = o.x; b.y = o.y; b.tx = o.tx; b.ty = o.ty; b.wait = o.wait; if (o.face !== (b.face | 0)) b.face = o.face; if (o.gone !== (b.gone | 0)) b.gone = o.gone;
      if (kind) { b.vx = o.vx; b.vy = o.vy; b.rest = o.rest; if (o.land !== !!b.land) b.land = o.land; } }
  }
  // (^ticket(907)) a hawk: the page's own, the twin (its rounding, Math.round, as floor(x + 0.5), and its angle as Folk.hz works
  // them out), and Hazel's, Folk.hawk
  const rnd = x => Math.floor(x + 0.5);
  const angle = (y, x) => { if (x === 0) return y > 0 ? Math.PI / 2 : y < 0 ? 0 - Math.PI / 2 : 0; const z = Math.atan(Math.abs(y / x)); return x > 0 ? (y < 0 ? 0 - z : z) : (y < 0 ? z - Math.PI : Math.PI - z); };
  function hawkJS(b, gx, gy) {
    b.cx += (gx - b.cx) * 0.0015;
    if (b.mode === "soar") { b.a += 0.006; const c = Math.max(0, Math.min(WW - 1, rnd(b.cx))), base = Math.min(surf0[c], S.cam.y + VH * 0.5) - 9;
      const nx = b.cx + Math.cos(b.a) * b.r * 1.6, ny = base + Math.sin(b.a) * b.r * 0.3; b.face = nx >= b.x ? 1 : -1; b.x = nx; b.y = ny;
      if (--b.wait <= 0) { const G = S.greats.filter(G => Math.abs(G.x - b.x) < 30).sort((a, c2) => Math.abs(a.x - b.x) - Math.abs(c2.x - b.x))[0];
        if (G) { b.rest = G; flyTo(b, G.x + 0.5, G.foot - G.h * 0.74 - 0.9, "rest"); wildCall("hawk", b.x, b.y); } else b.wait = 900; } }
    else if (b.mode === "fly") stepFlight(b);
    else if (b.mode === "rest") { if (--b.wait <= 0 || hyp(b.x - gx, b.y - gy) < 3) { b.wait = 1500 + Math.floor(rand() * 2000); b.a = angle((b.y - (surf0[Math.max(0, Math.min(WW - 1, rnd(b.cx)))] - 9)) / 0.3, (b.x - b.cx) / 1.6) || 0; flyTo(b, b.cx + Math.cos(b.a) * b.r * 1.6, b.y - 3, "soar"); } }
  }
  const HAWK_MODE = { soar: 0, fly: 1, rest: 2 }, HAWK_NAME = ["soar", "fly", "rest"]; let hawkGreats = { of: null, list: [] };
  function hawkHazel(h, b, gx, gy) {
    if (hawkGreats.of !== S.greats) hawkGreats = { of: S.greats, list: S.greats.map(G => ({ x: G.x, foot: G.foot, h: G.h })) };
    const c0 = rnd(b.cx) - 4, grounds = []; for (let i = 0; i < 9; i++) grounds.push(surf0[Math.max(0, Math.min(WW - 1, c0 + i))]);
    const F = b.fly || { x0: 0, y0: 0, x1: 0, y1: 0, t: 0, dur: 30, then: "soar" }, was = b.mode;
    const o = h.folk_hawk({ x: b.x, y: b.y, cx: b.cx, a: b.a, r: b.r, face: b.face | 0, wait: b.wait | 0, mode: HAWK_MODE[b.mode], x0: F.x0, y0: F.y0, x1: F.x1, y1: F.y1, t: F.t, dur: F.dur, next: HAWK_MODE[F.then] },
      gx, gy, c0, grounds, S.cam.y + VH * 0.5, hawkGreats.list, seedRand); FOLK.calls++;
    seedRand = o.s; b.x = o.x; b.y = o.y; b.cx = o.cx; b.a = o.a; b.face = o.face; b.wait = o.wait; b.mode = HAWK_NAME[o.mode];
    if (o.mode === 1 || was === "fly") b.fly = { x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1, t: o.t, dur: o.dur, then: HAWK_NAME[o.next] };
    if (o.call) { b.rest = S.greats[o.rest]; wildCall("hawk", b.x, b.y); }
  }
  function stepFlight(b) {
    const F = b.fly; F.t += 1 / F.dur; const t = Math.min(1, F.t), e = t * t * (3 - 2 * t), arc = Math.sin(Math.PI * t) * Math.min(2, hyp(F.x1 - F.x0, F.y1 - F.y0) * 0.25);
    b.x = F.x0 + (F.x1 - F.x0) * e; b.y = F.y0 + (F.y1 - F.y0) * e - arc;
    if (F.t >= 1) { b.mode = F.then; b.x = F.x1; b.y = F.y1; if (b.mode === "rest") b.wait = 600 + Math.floor(rand() * 900); }
  }
  // ---- (0.0.102; Matthew, 2026-11-24: "introduce bunny rabbits. one of the bunnys has a special saddle, like a horse, and
  // reins. if we have a carrot piece and give that rabbit the carrot piece, it will let us rid it around the world. We can get
  // on and off, and when on, we hop around and avoid water (jumping over it is an option, but not swimming)"; "the rabbit
  // should hop"; "jumping is very high, so we can jump over each stream/creek"; "the rabbit can dig very fast --- faster than
  // the gnome"; "when the gnome has swim gear, the rabbit can swim underground to dig"; "the gnome has a kit that supplies stuff
  // to the rabbit"; "climbing is enabled with the climbing gear, like the swimming gear") The bunnies: wild ones in the meadows,
  // nibbling and hopping about their homes, and away from a gnome on foot; and Clover, saddled and bridled, in the meadow past
  // the carrot garden by the start. Give her a carrot (R, or 🐇) and she lets the gnome ride. The gnome's own step in Hazel
  // (World.step) moves the two of them, as the page asks it: twice as fast across; a hop at every landing while a way is held;
  // a leap (↑) nearly six tiles high, long enough to clear the creeks and the stream; digging three times as fast; the ladders,
  // the stair and the trees only with the climbing pack (without it, the window World.step sees has nothing to climb); the
  // water only with the diving gear (without it, water at her feet ahead is a wall to her, but not in a leap, and a landing in
  // the water puts her back where she last stood dry). With the pack or the gear, she wears her own (the gnome's kit has one
  // for her). Off again (R) anywhere on the ground; she waits there
  const RABBIT_FUR = [["#9c8466", "#6e5a44", "#efe6d6"], ["#a8a39a", "#77726a", "#f2efe8"], ["#8a6a4a", "#5e4630", "#eadcc4"], ["#c9b89a", "#9a8668", "#f6efe2"]];
  function makeBunnies() {
    const rr = seededR(S.seed * 11 + 91); let j = 0; const q = () => rr(j++);
    S.bunnies = []; S.carrots = 0; S.ride = { on: false, leap: false, hop: false, safe: null };
    const open = c => c > 4 && c < WW - 5 && !riverAt(c) && !riverAt(c - 3) && !riverAt(c + 3) && Math.abs(surf0[c - 1] - surf0[c + 1]) <= 1 && !S.greats.some(G => Math.abs(G.x - c) < 4);
    let c, cc;
    // (2026-12-01: where they go, and their dice, in Hazel, make/Finish.hz rabbits: each rabbit's whole numbers handed back)
    if (makeHz()) { const rv = new Float32Array(S.rivers.length * 2), gr = Int32Array.from(S.greats, G => G.x), out = new Int32Array(3 + 6 * (Math.ceil(WW / 28) * 2 + 2));
      S.rivers.forEach((R, k) => rv.set([R.x, R.w], k * 2)); MKH.fn.rabbits(WW, S.seed * 11 + 91, surf0, rv, S.rivers.length, gr, gr.length, out);
      for (let k = 0; k < out[0]; k++) { const [x, i, face, wait, id, fur] = out.subarray(3 + k * 6, 9 + k * 6);
        S.bunnies.push({ x: x + 0.5 + i * 1.4, home: x + 0.5, face, hop: null, wait, nib: 0, ear: 0, id, fur: RABBIT_FUR[fur] }); }
      c = out[1]; cc = out[2]; }
    else {
      for (let x = 20; x < WW - 20; x += 28 + Math.floor(q() * 30)) if (open(x)) { const n = q() < 0.4 ? 2 : 1;
        for (let i = 0; i < n; i++) S.bunnies.push({ x: x + 0.5 + i * 1.4, home: x + 0.5, face: q() < 0.5 ? -1 : 1, hop: null, wait: Math.floor(q() * 200), nib: 0, ear: 0, id: j, fur: RABBIT_FUR[1 + Math.floor(q() * 3)] }); }
      c = 44; while (c < 90 && !open(c)) c++;
      cc = c + 2; while (cc < c + 10 && !open(cc)) cc++; }
    S.mount = { x: (c + 0.5) * 1000, y: surf0[c] * 1000, face: -1, tame: false, nib: 0, ear: 0, wait: 60 };
    // (0.0.123; Matthew: "let's have only one carrot on the ground, just to the right of the clover the rabbit. instead of three in
    // row to the left") one carrot, two steps to Clover's right (or the first open ground after); and the pantry's, as before
    S.items.push({ kind: "carrot", x: cc + 0.5, y: surf0[cc] - 0.5, taken: false });
    const pantry = S.rooms.find(R => R.kind === 3); if (pantry) S.items.push({ kind: "carrot", x: pantry.x + pantry.w * 0.7, y: pantry.y + 3.3, taken: false });
  }
  // (0.0.124; Matthew: "we should permit getting off clover in these situations; post dismount, clover automatically jumps to the
  // nearest dry land") The nearest dry land from her feet: the first open tile, dry, with ground (or a plank) under it, found
  // going out through the open tiles round her, within some thousands of them; and the way there, tile by tile (her feet's
  // place in each), which she hops along: never through a wall
  function dryLand(x, y) {
    const c0 = Math.floor(x / 1000), r0 = Math.floor((y - 1) / 1000), open = (c, r) => inside(c, r) && mat[at(c, r)] === AIR && !boulderAt(c, r);
    if (!inside(c0, r0)) return null;
    const from = new Map([[at(c0, r0), -1]]), q = [at(c0, r0)];
    for (let k = 0; k < q.length && k < 6000; k++) { const i = q[k], c = i % WW, r = (i - c) / WW;
      if (open(c, r) && wat[i] < 0.5 && floorAt(c, r + 1)) { const way = []; for (let j = i; j >= 0; j = from.get(j)) { const cj = j % WW; way.push([(cj + 0.5) * 1000, ((j - cj) / WW + 1) * 1000]); } way.reverse(); way[0] = [x, y]; return way; }
      for (const [dc, dr] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const c2 = c + dc, r2 = r + dr; if (!open(c2, r2)) continue; const j = at(c2, r2); if (from.has(j)) continue; from.set(j, i); q.push(j); } }
    return null;
  }
  let cloverLook = 0;   // (steps till she looks for dry land again, none found)
  // (0.0.141; piece 6 of ^report(64)'s plan, its first part: a wild bunny's mind is Hazel's, Bunny.step; here its twin in
  // JavaScript, the same answers, for ⚡ and the check in Node. The page draws six random numbers for each wild bunny it steps,
  // whether or not the bunny uses them (before 0.0.141 it drew them as it needed them), and gives them in with the land's
  // height at seven columns round it (from c0, three to its left) and the rivers near it; a hop is { on, x0, x1, y0, y1, t, dur,
  // h }, off when it is not hopping. A whole number cut toward zero (Math.trunc), as Hazel's int_of_float; the distance to the
  // gnome by its square, against 3.5 tiles squared
  const bunnyJS = (b, g, w, r) => {
    const h = b.hop;
    if (h.on) { const t = h.t + 1 / h.dur, x = h.x0 + (h.x1 - h.x0) * (t < 1 ? t : 1);
      return t >= 1 ? { ...b, x, wait: b.flee ? 1 : 25 + Math.trunc(r.a * 120), hop: { ...h, on: false, t } } : { ...b, x, hop: { ...h, t } }; }
    const by = w.land[3], dx = b.x - g.x, dy = by - g.y, flee = dx * dx + dy * dy < 12.25 && !g.riding;
    const ear = r.b < 0.006 ? 0.45 : b.ear - 0.03 < 0 ? 0 : b.ear - 0.03;
    if (b.nib > 0 && !flee) return { ...b, nib: b.nib - 1, ear, flee };
    const wait = flee ? b.wait : b.wait - 1;
    if (!flee && wait > 0) return { ...b, wait, ear, flee };
    if (!flee && r.c < 0.45) return { ...b, wait: 40, nib: 60 + Math.trunc(r.d * 100), ear, flee };
    const off = b.x - b.home, away = flee ? (b.x >= g.x ? 1 : -1) : Math.abs(off) > 5 ? (off < 0 ? 1 : -1) : r.e < 0.5 ? -1 : 1;
    const to = b.x + away * (flee ? 1.5 + r.f * 0.8 : 0.5 + r.f * 0.7), c = Math.trunc(to), land = w.land[c - w.c0] ?? 0, rise = land - by;
    if (c > 1 && c < w.ww - 2 && !w.rivers.some(v => to >= v.x0 && to < v.x1) && Math.abs(rise) < 1.3)
      return { ...b, face: away, wait, ear, flee, hop: { on: true, x0: b.x, x1: to, y0: by, y1: land, t: 0, dur: flee ? 16 : 22, h: flee ? 0.9 : 0.45 } };
    return { ...b, face: -away, wait: 40, ear, flee };
  };
  const NO_HOP = { on: false, x0: 0, x1: 0, y0: 0, y1: 0, t: 0, dur: 1, h: 0 };
  // (what a wild bunny's mind is given: the bunny, the gnome, the land round it, its random numbers; and its answer kept)
  function bunnyStep(h, b, gnome) {
    const r = { a: rand(), b: rand(), c: rand(), d: rand(), e: rand(), f: rand() }, c0 = Math.floor(b.x) - 3, land = [];
    for (let c = c0; c <= c0 + 6; c++) land.push(landY(Math.max(0, Math.min(WW - 1, c))));
    const rivers = S.rivers.filter(R => R.x - 0.5 < b.x + 4 && R.x + R.w + 0.5 > b.x - 4).map(R => ({ x0: R.x - 0.5, x1: R.x + R.w + 0.5 }));
    const H0 = b.hop, b0 = { x: b.x, home: b.home, face: b.face, wait: b.wait | 0, nib: b.nib | 0, ear: b.ear, flee: !!b.flee,
      hop: H0 ? { on: true, x0: H0.x0, x1: H0.x1, y0: H0.y0, y1: H0.y1, t: H0.t, dur: H0.dur, h: H0.h } : NO_HOP }, w = { c0, ww: WW, land, rivers };
    const a = h && h.bunny && !Q.has("jsbunny") ? h.bunny(b0, gnome, w, r) : bunnyJS(b0, gnome, w, r), A = a.hop;
    b.x = a.x; b.face = a.face; b.wait = a.wait; b.nib = a.nib; b.ear = a.ear; b.flee = a.flee;
    b.hop = A.on ? { x0: A.x0, x1: A.x1, y0: A.y0, y1: A.y1, t: A.t, dur: A.dur, h: A.h } : null;
  }
  function bunniesStep(h) {
    const g = S.g; if (!g || !S.bunnies) return; const gx = g.x / 1000, gy = g.y / 1000, riding = S.ride.on, M = S.mount;
    // (her hops to dry land: a tile a hop, seven steps each, along the way; drawn up along each hop's arc, drawClover)
    if (M && !riding && M.hop) { const J = M.hop, a = J.way[J.k], b = J.way[J.k + 1];
      J.t = Math.min(1, J.t + 1 / 7); M.x = Math.round(a[0] + (b[0] - a[0]) * J.t); M.y = Math.round(a[1] + (b[1] - a[1]) * J.t); if (b[0] !== a[0]) M.face = b[0] > a[0] ? 1 : -1;
      if (J.t >= 1) { J.k++; J.t = 0; if (J.k >= J.way.length - 1) M.hop = null; } }
    // (in the water, waiting: off to the nearest dry land, as soon as she is left there, or the water comes up to her)
    else if (M && !riding && --cloverLook <= 0) { const mc = Math.floor(M.x / 1000), mr = Math.floor((M.y - 450) / 1000);
      if (inside(mc, mr) && wat[at(mc, mr)] >= 0.5) { const way = dryLand(M.x, M.y);
        if (way && way.length >= 2) { M.hop = { way, k: 0, t: 0 }; M.nib = 0; if (SND) SND.splash(); S.banner = { text: "🐇 Clover hops out of the water, to dry land", t: performance.now() }; }
        else cloverLook = 60; } }
    if (M && !riding && !M.hop) { const c = Math.floor(M.x / 1000); let r = Math.ceil(M.y / 1000 - 0.001); while (r < WH && !floorAt(c, r)) r++;   // (if the ground under her went, she drops onto what is under it)
      if (r * 1000 > M.y) M.y = Math.min(r * 1000, M.y + 200);
      if (M.nib > 0) M.nib--; else if (--M.wait <= 0) { M.wait = 90 + Math.floor(rand() * 240); if (rand() < 0.55) M.nib = 50 + Math.floor(rand() * 70); else M.face = g.x > M.x ? 1 : -1; }
      M.ear = Math.max(0, M.ear - 0.03); if (rand() < 0.008) M.ear = 0.45; }
    // (the wild ones: each one in view, its mind Hazel's, Bunny.step, 0.0.141)
    const gnome = { x: gx, y: gy, riding: !!riding };
    for (const b of S.bunnies) if (viewNear(b.x, 12)) bunnyStep(h, b, gnome);
  }
  // (what World.step sees round Clover and the gnome: without the gear, outside a leap, a column beside her with water at her
  // feet or below them, before any ground, a wall. (0.0.106; Matthew: "there's a stuck state when we ride the rabbit into a hole
  // we dig -- let's say that rabbits can climb out of the earth, but not other ladders in the gnome house, or to tree houses.
  // Rabbits can navigate underground, even with a rider.") What she can climb: dug earth, a hole or a tunnel, with her claws;
  // not a ladder, a stair or a hatch, nor a tree, pack or no pack)
  function rideNear(g) {
    const cx = Math.floor(g.x / 1000), cy = Math.floor((g.y - 1) / 1000), R = S.ride, wall = [false, false, false];
    if (!g.gear && !R.leap && !g.swim && !g.under) for (const d of [-1, 1]) for (let r = cy - 1; r <= cy + 12; r++) { const v = code(cx + d, r); if (v & 16 && v < 64) { wall[d + 1] = true; break; } if (r > cy && (v & 15) >= 1 && (v & 15) <= 10) break; }
    // (what she climbs: dug earth, and (0.0.124; Matthew: "clover wont' climb up a ladder that we created earlier without her?")
    // ladders, stairs and hatches; not trees)
    const t = (c, r) => { if (wall[c - cx + 1] && r <= cy) return 10; const v = code(c, r), i = inside(c, r) ? at(c, r) : -1;
      return v < 64 && (v & 32) && !(i >= 0 && (bg[i] === B_DUG || fix[i] === F_LADDER || fix[i] === F_STAIR || fix[i] === F_HATCH)) ? v - 32 : v; };
    const row = r => t(cx - 1, r) + 512 * t(cx, r) + 262144 * t(cx + 1, r);
    return { cx, cy, r0: row(cy - 3), r1: row(cy - 2), r2: row(cy - 1), r3: row(cy), r4: row(cy + 1) };
  }
  // (0.0.134; piece 2 of ^report(64)'s plan: her ride's two halves round World.step in Hazel, Ride.pre and Ride.post; here their
  // twin in JavaScript, the same answers, for ⚡ and for the check in Node. Her state as a record: want, leapt, hop, leap, and her
  // safe place as safe, sx, sy. The rules: ↑ pressed in the air kept a moment, for when she lands; a leap its whole height, up held
  // or not; rising in a hop or a leap, World.step told up is held, so it does not cut the jump short; (0.0.118, Matthew: "clover
  // got stuck in the ground for me": climbing out of water, she is not swimming) (0.0.124, stuck again in a pool: a safe place the
  // water has reached is none; she wades to a ladder or the bank)
  const rideJS = {
    pre(g, k, c) {
      const wet = g.swim || g.under, want = k.jump ? 40 : c.want > 0 ? c.want - 1 : 0;
      const leap = (want > 0 || (k.up && c.leapt)) && g.ground && !g.climb && !wet, hop = !leap && g.ground && k.dx !== 0 && !k.dig && !k.down && !g.climb && !wet;
      return { pad: { dx: k.dig ? k.dx : k.dash ? k.dx * 6 : k.dx * 2, up: k.up || ((c.hop || c.leap) && !g.ground && g.vy < 0), down: k.down, jump: leap || hop || (k.jump && (g.climb || wet)), dig: k.dig, dash: false },
        leap, clover: { want: leap ? 0 : want, leapt: c.leapt, hop: c.hop, leap: c.leap, safe: c.safe, sx: c.sx, sy: c.sy } };
    },
    post(g, k, c, leap, wet) {
      const jumped = g.ev === 2, still = g.ground || g.climb || g.swim || g.under, safe = c.safe && !wet, back = !g.gear && (g.swim || g.under) && !g.climb && safe, face = g.face < 0 ? -1 : 1;
      const h = back ? { x: c.sx, y: c.sy, vx: 0, vy: 0, face, ground: true, climb: false, swim: false, under: false, air: 600, gear: g.gear, tool: g.tool, kit: g.kit, dc: -1, dr: -1, dt: 0, ev: 0 }
        : { x: g.x, y: g.y, vx: g.vx, vy: jumped ? (leap ? (k.dash ? -450 : -360) : (k.dash ? -250 : -165)) : g.vy, face, ground: g.ground, climb: g.climb, swim: g.swim, under: g.under, air: g.air, gear: g.gear, tool: g.tool, kit: g.kit, dc: g.dc, dr: g.dr, dt: g.dc >= 0 && g.dt > 0 ? g.dt + 2 : g.dt, ev: g.ev };
      const dry = h.ground && !h.swim && !h.under;
      return { gnome: h, clover: { want: c.want, leapt: (jumped && leap ? true : c.leapt) && k.up, hop: (jumped ? !leap : c.hop) && !still && !back, leap: (jumped && leap ? true : c.leap) && !still && !back,
        safe: dry || safe, sx: dry ? h.x : c.sx, sy: dry ? h.y : c.sy }, back };
    },
  };
  function rideStep(h) {
    const k = S.keys, R = S.ride, g0 = S.g, keys = { dx: (k.right ? 1 : 0) - (k.left ? 1 : 0), up: !!k.up, down: !!k.down, jump: !!S.jumpQueued, dig: !!k.dig, dash: !!k.dash };   // (2026-12-01: ⇧ dash, Clover three times as fast, hopping higher)
    const c0 = { want: R.want | 0, leapt: !!R.leapt, hop: !!R.hop, leap: !!R.leap, safe: !!R.safe, sx: R.safe ? R.safe.x : 0, sy: R.safe ? R.safe.y : 0 };
    const byHazel = !!(h && h.ride_pre) && !Q.has("jsride"), t0 = performance.now();
    const a = byHazel ? h.ride_pre(g0, keys, c0) : rideJS.pre(g0, keys, c0);
    S.jumpQueued = false;
    let g = { ...h.step(g0, rideNear(g0), a.pad) };   // (a plain copy: a record World.step gives back keeps its fields inside, and a change made to it here would not reach the next step)
    const wet = R.safe ? (() => { const sc = Math.floor(R.safe.x / 1000), sr = Math.floor((R.safe.y - 450) / 1000); return inside(sc, sr) && wat[at(sc, sr)] >= 0.5; })() : false;
    const b = byHazel ? h.ride_post(g, keys, a.clover, a.leap, wet) : rideJS.post(g, keys, a.clover, a.leap, wet);
    S.stepMs.push(performance.now() - t0); if (S.stepMs.length > 120) S.stepMs.shift(); S.rideBy = byHazel ? "Hazel" : "JS";
    g = { ...b.gnome }; if (g0.climbPack) g.climbPack = true;
    const c = b.clover; R.want = c.want; R.leapt = c.leapt; R.hop = c.hop; R.leap = c.leap; R.safe = c.safe ? { x: c.sx, y: c.sy } : null;
    if (b.back) { if (SND) SND.splash(); S.banner = { text: "🐇 Clover won't swim without her diving kit 🤿", t: performance.now() }; }
    S.g = g;
    if (g.ev === 1 && g.dc >= 0) digOut(g.dc, g.dr);
    else if (g.ev === 3 && SND) SND.splash();
    else if (g.ev === 4) hurt("😵 out of breath");
    pickups();
  }
  const nearClover = () => { const g = S.g, M = S.mount; return !!(g && M && !S.ride.on && Math.abs(M.x - g.x) < 1700 && Math.abs(M.y - g.y) < 1500); };
  function rideToggle() {
    const g = S.g, R = S.ride, M = S.mount; if (!g || !M || S.faintAt || BOT.on) return;
    const say = text => { S.banner = { text, t: performance.now() }; };
    // (0.0.124; Matthew: "stuck state with clover. cannot dismount -- not on solid ground ... we cannot get out": off anywhere but
    // in the air, in the water or on a ladder too; she stays where you leave her, sitting on what is under her)
    if (R.on) { if (!g.ground && !g.swim && !g.under && !g.climb) { say("🐇 Wait till she lands"); return; }
      R.on = false; M.x = g.x; M.y = g.y; M.face = g.face; M.wait = 120; M.nib = 0;
      const c = Math.floor((g.x - g.face * 700) / 1000), r = Math.floor((g.y - 1) / 1000), free = inside(c, r) && mat[at(c, r)] === AIR && inside(c, r - 1) && mat[at(c, r - 1)] === AIR && floorAt(c, r + 1);
      S.g = { ...g, x: free ? g.x - g.face * 700 : g.x, vx: 0, vy: 0, dc: -1, dr: -1, dt: 0 }; say("🐇 Off you hop: Clover waits here"); return; }
    if (!nearClover() || M.hop) return;
    if (!M.tame) { if (!(S.carrots > 0)) { say("🐇 Clover would like a carrot 🥕"); return; }
      S.carrots--; M.tame = true; useRide("clover"); if (SND) SND.gem(); say("🥕 Clover munches the carrot, and lets you ride! (R to get off)"); }
    R.on = true; R.hop = R.leap = false; R.safe = { x: M.x, y: M.y };
    S.g = { ...g, x: M.x, y: M.y, vx: 0, vy: 0, ground: true, climb: false, swim: false, under: false, face: M.face, dc: -1, dr: -1, dt: 0 };
  }
  // ---- (0.0.106; N's ask, through Matthew, 2026-11-25) 🧞 The magic carpet: "Once obtained, the gnome can fly into the air on
  // it, by enabling it ... The carpet floats in midair, stationary, unless the arrow keys are engaged. The carpet responds in a
  // precise way, and is pretty fast going laterally. As it goes, there's an animation that indicates wind rolling over and under
  // it, causing it to flap like a sideways flag." C (or 🧞) puts it under the gnome, lifted a little, and takes it away again
  // anywhere (the gnome falls as ever). On it, this step moves the gnome, not World.step: its speed eases to the arrows' in a
  // few frames and to a stop as quickly, so it goes where it is sent and stays there; through open air, not ground, rock, a
  // boulder or into the water (it skims the top)
  const CARPET = { fast: 233, up: 150 };   // (thousandths of a tile a step: across, up or down; Fly.step's)
  // (the lift's check when the carpet is unrolled, in tiles)
  const carpetHits = (x, y) => { const rb = Math.floor(y + 0.28);
    for (let c = Math.floor(x - 0.38); c <= Math.floor(x + 0.38); c++) for (let r = Math.floor(y - 0.92); r <= rb; r++) {
      if (!inside(c, r)) return true; const i = at(c, r); if (mat[i] !== AIR || boulderAt(c, r) || (r === rb && wat[i] >= 0.5)) return true; }
    return false; };
  // (0.0.107; ^ticket(861), Matthew: "More and more of gnome world's game logic into hazel, from JS") the carpet's flight is
  // Hazel's now (rules/Fly.hz, Fly.step), from the same window of tiles World.step reads. This is the same step in JavaScript,
  // as it was before the move and kept beside it: the page's own answer while the rules build or when they cannot (an edit
  // that breaks them), ?jsfly=1 to fly by it, and the measure the move is timed against (node/fly-check.mjs: the same answer
  // at every step)
  function flyJS(g, n, p, c) {
    const md = (a, b) => a - Math.trunc(a / b) * b, q = (a, b) => Math.trunc(a / b);
    const tile = (col, row) => { const k = col - n.cx + 1, j = row - n.cy + 3; if (k < -1 || k > 3 || j < 0 || j > 4) return 8;
      if (k === -1 || k === 3) { const ev = j === 0 ? n.e0 : j === 1 ? n.e1 : j === 2 ? n.e2 : j === 3 ? n.e3 : n.e4; return md(k === -1 ? ev : q(ev, 512), 512); }   // (0.0.174: the wide window's outer columns)
      const rv = j === 0 ? n.r0 : j === 1 ? n.r1 : j === 2 ? n.r2 : j === 3 ? n.r3 : n.r4; return md(k === 0 ? rv : k === 1 ? q(rv, 512) : q(rv, 262144), 512); };
    const stops = (v, under) => { const w = md(v, 16); return v >= 64 || (w >= 1 && w <= 10) || (under && md(q(v, 16), 2) === 1); };
    const meets = (x, y) => { if (x < 380 || y < 920) return true; const c0 = q(x - 380, 1000), c1 = q(x + 380, 1000), r0 = q(y - 920, 1000), rb = q(y + 280, 1000);
      const down = col => { for (let r = r0; r <= rb; r++) if (stops(tile(col, r), r === rb)) return true; return false; };
      return down(c0) || (c1 !== c0 && down(c1)); };
    const ease = (v, t, a) => t - v > a ? v + a : v - t > a ? v - a : t;
    const sp = p.dash ? 3 : 1;   // (0.0.168: three times as fast with dash held, the running shoes or not)
    const dy = (p.down ? 1 : 0) - (p.up ? 1 : 0), vx = ease(c.vx, p.dx * 233 * sp, 47 * sp), vy = ease(c.vy, dy * 150 * sp, 38 * sp);
    const x = vx === 0 || meets(g.x + vx, g.y) ? g.x : g.x + vx, vx2 = x === g.x ? 0 : vx;
    const y = vy === 0 || meets(x, g.y + vy) ? g.y : g.y + vy, vy2 = y === g.y ? 0 : vy;
    const face = p.dx !== 0 ? p.dx : c.face;
    return { gnome: { x, y, vx: 0, vy: 0, face, ground: false, climb: false, swim: false, under: false, air: g.air > 600 ? g.air : 600, gear: g.gear, tool: g.tool, kit: g.kit, dc: -1, dr: -1, dt: 0, ev: 0 }, carpet: { vx: vx2, vy: vy2, face } };
  }
  function carpetStep(h) {
    const C = S.carpet, k = S.keys, g0 = S.g, pad = { dx: (k.right ? 1 : 0) - (k.left ? 1 : 0), up: !!k.up, down: !!k.down, jump: false, dig: false, dash: !!k.dash };
    S.jumpQueued = false;
    const cr = { vx: C.vx | 0, vy: C.vy | 0, face: C.face < 0 ? -1 : 1 }, byHazel = !!(h && h.fly) && !Q.has("jsfly"), t0 = performance.now();
    const nw = nearWide(g0), f = byHazel ? h.fly(g0, nw, pad, cr) : flyJS(g0, nw, pad, cr);
    (S.flyMs || (S.flyMs = [])).push(performance.now() - t0); if (S.flyMs.length > 120) S.flyMs.shift(); S.flyBy = byHazel ? "Hazel" : "JS";
    const g = { ...f.gnome }; if (g0.climbPack) g.climbPack = true;   // (a plain copy, the pack kept: World.step's way, gnomeStep)
    C.vx = f.carpet.vx; C.vy = f.carpet.vy; C.face = f.carpet.face;
    S.g = g;
    pickups();
  }
  function carpetToggle() {
    const C = S.carpet, g = S.g; if (!C || !C.have || !g || S.faintAt || BOT.on) return;
    const say = text => { S.banner = { text, t: performance.now() }; };
    if (S.ride && S.ride.on) { say("🐇 Hop off Clover first (R), then fly"); return; }
    if (C.on) { C.on = false; C.vx = C.vy = 0; S.g = { ...g, vx: 0, vy: 0 }; say("🧞 The carpet rolls itself up, back in your pack"); return; }
    const x = g.x / 1000, y = g.y / 1000 - (g.ground || g.climb ? 0.35 : 0);
    if (carpetHits(x, y)) { say("🧞 No room to unroll the carpet here"); return; }
    C.on = true; C.vx = C.vy = 0; C.face = g.face < 0 ? -1 : 1;
    S.g = { ...g, y: Math.round(y * 1000), vx: 0, vy: 0, ground: false, climb: false, swim: false, under: false, dc: -1, dr: -1, dt: 0 };
    say("🧞 Up on the magic carpet! The arrows fly it; let go and it floats (R to get off)");
  }
  // ---- (0.0.146; N's ask, through Matthew, 2026-11-27: "when we press up and (another button, TBD), we turn into a flying
  // jellyfish object. Our inspiration are real jellyfish (except this one flies in the air), includin the way that they pulse
  // their bodies to shoot up really fast like a rocket. N wants that action included in its dynamics. When not moving, they
  // hover in the air and wave their arms below them gently, like there's a calm breeze"; "See recent jelly fish UFO photos in
  // the news for more inspiration"; "The flying jellyfish form should also interact with the rainbow clouds") 🪼 The flying
  // jellyfish: ↑ held and J (the 🪼 on the pad; the right shoulder button on a controller) turns the gnome into one, from
  // anywhere, off whatever it rides; J again (or R) turns it back. Its flight is Hazel's (rules/Jelly.hz, Jelly.step); this is
  // the same step in JavaScript, the page's answer while the rules build or when they cannot, ?jsjelly=1 to fly by it, and
  // checked against Jelly.step at every step (node/fly-check.mjs). Drawn as the jellyfish UFO filmed over Anchorage in June
  // 2026 was described (while its filmer was photographing a rainbow): black and silver, a bell over several ribbon-like arms
  // that sway each on its own; with a real jellyfish's four rings showing through the bell, two eyes, and the gnome's cap on
  // top. A rainbow cloud flown into bursts, as for the carpet and the tail, and the jellyfish soaks up its colours a while
  function jellyJS(g, n, p, j) {
    const md = (a, b) => a - Math.trunc(a / b) * b, q = (a, b) => Math.trunc(a / b);
    const tile = (col, row) => { const k = col - n.cx + 1, r = row - n.cy + 3; if (k < 0 || k > 2 || r < 0 || r > 4) return 8;
      const rv = r === 0 ? n.r0 : r === 1 ? n.r1 : r === 2 ? n.r2 : r === 3 ? n.r3 : n.r4; return md(k === 0 ? rv : k === 1 ? q(rv, 512) : q(rv, 262144), 512); };
    const stops = v => { const w = md(v, 16); return v >= 64 || (w >= 1 && w <= 10); };
    const meets = (x, y) => { if (x < 380 || y < 920) return true; const c0 = q(x - 380, 1000), c1 = q(x + 380, 1000), r0 = q(y - 920, 1000), rb = q(y + 280, 1000);
      const down = col => { for (let r = r0; r <= rb; r++) if (stops(tile(col, r))) return true; return false; };
      return down(c0) || (c1 !== c0 && down(c1)); };
    const calm = (v, t) => { const d = v - t, a = q(d < 0 ? -d : d, 16) + 2; return d > a ? v - a : d < -a ? v + a : t; };
    const pulse = (p.jump && (j.beat === 0 || j.beat > 12)) || (p.up && j.beat === 0);
    const beat = pulse ? 1 : j.beat > 0 && j.beat < 40 ? j.beat + 1 : 0;
    const lt = p.dx * 450, lean = lt - j.lean > 30 ? j.lean + 30 : j.lean - lt > 30 ? j.lean - 30 : lt, push = beat >= 1 && beat <= 8;
    const vx = calm(j.vx + (push ? q(64 * lean, 1000) : 0), p.dx * 100), vy = calm(j.vy - (push ? 64 : 0), p.down ? 120 : 0);
    const go = (v, hits) => v === 0 ? 0 : !hits(v) ? v : !hits(q(v, 2)) ? q(v, 2) : !hits(q(v, 4)) ? q(v, 4) : 0;
    const x = g.x + go(vx, d => meets(g.x + d, g.y)), vx2 = x === g.x + vx ? vx : 0;
    const y = g.y + go(vy, d => meets(x, g.y + d)), vy2 = y === g.y + vy ? vy : 0;
    const face = p.dx !== 0 ? p.dx : j.face;
    return { gnome: { x, y, vx: 0, vy: 0, face, ground: false, climb: false, swim: false, under: false, air: g.air > 600 ? g.air : 600, gear: g.gear, tool: g.tool, kit: g.kit, dc: -1, dr: -1, dt: 0, ev: 0 }, jelly: { vx: vx2, vy: vy2, beat, lean, face } };
  }
  function jellyStep(h) {
    const J = S.jelly, k = S.keys, g0 = S.g, pad = { dx: (k.right ? 1 : 0) - (k.left ? 1 : 0), up: !!k.up, down: !!k.down, jump: !!S.jumpQueued, dig: false, dash: false };
    S.jumpQueued = false;
    const jr = { vx: J.vx | 0, vy: J.vy | 0, beat: J.beat | 0, lean: J.lean | 0, face: J.face < 0 ? -1 : 1 }, byHazel = !!(h && h.jelly) && !Q.has("jsjelly"), t0 = performance.now();
    const f = byHazel ? h.jelly(g0, near(g0), pad, jr) : jellyJS(g0, near(g0), pad, jr);
    (S.jellyMs || (S.jellyMs = [])).push(performance.now() - t0); if (S.jellyMs.length > 120) S.jellyMs.shift(); S.jellyBy = byHazel ? "Hazel" : "JS";
    const g = { ...f.gnome }; if (g0.climbPack) g.climbPack = true;   // (a plain copy, the pack kept: World.step's way, gnomeStep)
    J.vx = f.jelly.vx; J.vy = f.jelly.vy; J.beat = f.jelly.beat; J.lean = f.jelly.lean; J.face = f.jelly.face;
    S.g = g;
    if (J.beat === 1) jellyPulsed(g);
    pickups();
  }
  // (a pulse: a bloop, a ring of light pushed out under the bell, and a puff of sparkles going the other way)
  const JELLY_SILVER = ["#f8fafc", "#e2e8f0", "#cbd5e1", "#c4b5fd"];
  function jellyPulsed(g) {
    const J = S.jelly, a = Math.atan2(J.lean | 0, 1000) * 0.8, glow = jellyGlow() > 0, x = g.x / 1000 + Math.sin(a) * 0.42, y = g.y / 1000 - Math.cos(a) * 0.42;
    if (SND && SND.bloop) SND.bloop();
    (J.rings || (J.rings = [])).push({ x, y, a, at: performance.now(), glow });
    for (let i = 0; i < 8 && S.parts.length < 400; i++) S.parts.push({ fire: false, x: x + (Math.random() - 0.5) * 0.5, y: y + 0.1, vx: -Math.sin(a) * 0.04 + (Math.random() - 0.5) * 0.03, vy: 0.02 + Math.random() * 0.04, life: 16 + Math.random() * 12,
      col: glow ? RAINBOW[i % 7] : JELLY_SILVER[i % 4] });
  }
  function jellyPoof(g) {
    for (let i = 0; i < 24 && S.parts.length < 400; i++) { const a = Math.random() * 6.283, v = 0.03 + Math.random() * 0.06;
      S.parts.push({ fire: false, x: g.x / 1000 + Math.cos(a) * 0.2, y: g.y / 1000 - 0.6 + Math.sin(a) * 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.02, life: 20 + Math.random() * 16, col: JELLY_SILVER[i % 4] }); }
    if (SND && SND.flash) SND.flash();
  }
  // (the room it needs, as the carpet's lift checks it, in tiles: but the water is no bar to a jellyfish)
  const jellyHits = (x, y) => { const rb = Math.floor(y + 0.28);
    for (let c = Math.floor(x - 0.38); c <= Math.floor(x + 0.38); c++) for (let r = Math.floor(y - 0.92); r <= rb; r++) {
      if (!inside(c, r)) return true; const i = at(c, r); if (mat[i] !== AIR || boulderAt(c, r)) return true; }
    return false; };
  function jellyToggle() {
    const J = S.jelly, g = S.g; if (!J || !g || S.faintAt || BOT.on) return;
    const say = text => { S.banner = { text, t: performance.now() }; };
    if (J.on) { J.on = false; J.vx = J.vy = J.beat = J.lean = 0; S.g = { ...g, vx: 0, vy: 0 }; jellyPoof(g); say("🪼 Back to a gnome again"); return; }
    const on = rideOn(); if (on) { RIDE_TOGGLE[on](); if (rideOn()) return; }   // (off the ride first; off Clover only on solid ground: else she stays, and her banner says so)
    const x = g.x / 1000, y = g.y / 1000 - (g.ground || g.climb ? 0.35 : 0);
    if (jellyHits(x, y)) { say("🪼 No room to turn into a jellyfish here"); return; }
    J.on = true; J.vx = J.vy = J.beat = J.lean = 0; J.face = g.face < 0 ? -1 : 1;
    S.g = { ...g, y: Math.round(y * 1000), vx: 0, vy: 0, ground: false, climb: false, swim: false, under: false, dc: -1, dr: -1, dt: 0 };
    jellyPoof(S.g);
    say("🪼 A flying jellyfish! ↑ pulses you up like a rocket (hold it to keep pulsing), ← → lean and drift, ↓ sinks, and let go to hover. R to change back");
  }
  // (twelve seconds of a rainbow cloud's colours, the last two fading)
  const jellyGlow = () => { const t = (performance.now() - ((S.jelly && S.jelly.glowAt) || -1e9)) / 12000; return t < 0 || t >= 1 ? 0 : t < 0.83 ? 1 : (1 - t) / 0.17; };
  // the jellyfish: its bell turned about its feet as it leans, squeezed narrow and tall in a pulse and filling again after, a slow
  // breath while it hovers; under it, six thin arms from its rim and two frilled ones from its middle, each swaying on its own,
  // a wave running down it, all of them drifting with the breeze, trailing behind as it goes, stretched long as it shoots up and
  // gathered short as it sinks; the rings of its pulses spreading below it
  // (^ticket(908), 0.0.205: drawJelly split in two: jellyRings, its pulses' rings forgotten as they fade, the page's; and the drawing,
  // jellyLayer, in JavaScript (jellyLayerJS) or in Hazel (world/draw/Rides.hz))
  function drawJelly(g, now, s) { jellyRings(now); jellyLayer(g, now, s); }
  function jellyRings(now) { const J = S.jelly; J.rings = (J.rings || []).filter(R => { const age = (now - R.at) / 500; return !(age >= 1 || age < 0); }); }
  function jellyLayerJS(g, now, s) {
    const J = S.jelly, c = ctx, b = J.beat | 0, vx = J.vx | 0, vy = J.vy | 0, sp = Math.min(1, Math.hypot(vx, vy) / 150), glow = jellyGlow(), look = heroLook();
    const squeeze = b >= 1 && b <= 8 ? b / 8 : b > 8 ? (1 - (b - 8) / 32) ** 2 : 0;
    const k = Math.max(squeeze, (1 - sp) * 0.08 * (0.5 + 0.5 * Math.sin(now / 650)));
    const a = Math.atan2(J.lean | 0, 1000) * 0.8, ca = Math.cos(a), sa = Math.sin(a);
    const fy = g.y / 1000 + (1 - sp) * Math.sin(now / 900) * 0.05, mx = g.x / 1000 + sa * 0.42, my = fy - ca * 0.42;   // (the rim's middle, in tiles)
    const w = 0.5 * (1 - 0.24 * k), hh = 0.52 * (1 + 0.18 * k);
    // the rings of its pulses, under everything
    for (const R of J.rings || []) { const age = (now - R.at) / 500; if (age >= 1 || age < 0) continue;
      const rx = (0.3 + age * 0.7) * s, ry = rx * 0.3, d = 0.25 + age * 0.9;
      c.save(); c.translate((R.x - Math.sin(R.a) * d) * s, (R.y + Math.cos(R.a) * d) * s); c.rotate(R.a);
      c.globalAlpha = (1 - age) * 0.8; c.lineWidth = Math.max(1, s * 0.07 * (1 - age));
      if (R.glow) { for (let i = 0; i < 3; i++) { c.strokeStyle = RAINBOW[(i * 2 + Math.floor(age * 7)) % 7]; c.beginPath(); c.ellipse(0, i * s * 0.05, rx * (1 - i * 0.12), ry, 0, 0, 7); c.stroke(); } }
      else { c.strokeStyle = "#f1f5f9"; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.stroke(); }
      c.restore(); }
    // its arms: in the world's frame, from points on its rim turned with the bell
    const breeze = Math.max(-1, Math.min(1, S.windNow || 0)) * 0.22, trail = -vx / 260, up = Math.max(0, Math.min(1, -vy / 300)), sink = Math.max(0, Math.min(1, vy / 120));
    const ARMS = [[-0.86, 0.72, 0], [-0.56, 0.86, 0], [-0.26, 0.95, 0], [0.26, 0.95, 0], [0.56, 0.86, 0], [0.86, 0.72, 0], [-0.13, 0.66, 1], [0.13, 0.7, 1]];
    ARMS.forEach(([u, L0, oral], i) => {
      const rx = mx + ca * u * w, ry = my + sa * u * w + 0.02, L = L0 * (1 + 0.35 * up) * (1 - 0.3 * sink), gather = 1 - 0.45 * squeeze, pts = [];
      for (let t = 0; t <= 10; t++) { const v = t / 10;
        const sway = Math.sin(now / (470 + 57 * i) + i * 1.9 - v * 3.4) * (0.05 + 0.07 * (1 - sp)) * (1 - 0.6 * squeeze) * v;
        pts.push([(rx + sa * L * v * 0.4 + sway + (breeze * (1 - up) + trail) * v ** 1.5 + u * w * 0.25 * v * (gather - 0.55)) * s, (ry + L * v * (1 - 0.12 * Math.abs(trail))) * s]); }
      const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let t = 1; t < pts.length - 1; t++) c.quadraticCurveTo(pts[t][0], pts[t][1], (pts[t][0] + pts[t + 1][0]) / 2, (pts[t][1] + pts[t + 1][1]) / 2); c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
      const col = glow > 0.3 ? RAINBOW[(i + Math.floor(now / 300)) % 7] : null;
      c.save(); c.lineCap = "round"; c.lineJoin = "round";
      if (oral) { c.globalAlpha = 0.85; c.strokeStyle = col || "#e2e8f0"; c.lineWidth = Math.max(2, s * 0.13); path(); c.stroke();
        c.globalAlpha = 0.9; c.strokeStyle = col ? "#ffffff" : "#94a3b8"; c.lineWidth = Math.max(1, s * 0.035); c.setLineDash([Math.max(2, s * 0.06), Math.max(2, s * 0.05)]); path(); c.stroke(); }   // (its frill)
      else { c.globalAlpha = 0.9; c.strokeStyle = col || "#1f2937"; c.lineWidth = Math.max(1, s * 0.045); path(); c.stroke(); }
      c.restore(); });
    // its bell, in its own frame: the rim's middle at the origin, up the way it points
    c.save(); c.translate(mx * s, my * s); c.rotate(a);
    const W = w * s, Hh = hh * s;
    const rim = () => { for (let i = 7; i >= 0; i--) { const x0 = -W + (i / 8) * 2 * W; c.quadraticCurveTo(x0 + W / 8, Hh * 0.14, x0, 0); } };
    const dome = () => { c.beginPath(); c.moveTo(-W, 0); c.bezierCurveTo(-W * 1.02, -Hh * 0.75, -W * 0.6, -Hh, 0, -Hh); c.bezierCurveTo(W * 0.6, -Hh, W * 1.02, -Hh * 0.75, W, 0); rim(); c.closePath(); };
    if (glow > 0) { const hl = c.createRadialGradient(0, -Hh * 0.45, 0, 0, -Hh * 0.45, W * 2.2); hl.addColorStop(0, `rgba(255,255,255,${0.45 * glow})`); hl.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = hl; c.beginPath(); c.arc(0, -Hh * 0.45, W * 2.2, 0, 7); c.fill(); }
    const gr = c.createRadialGradient(-W * 0.35, -Hh * 0.75, 0, 0, -Hh * 0.35, W * 1.25);
    gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, "#e2e8f0"); gr.addColorStop(0.75, "#94a3b8"); gr.addColorStop(1, "#475569");
    c.globalAlpha = 0.9; c.fillStyle = gr; dome(); c.fill();
    if (glow > 0) { const rb = c.createLinearGradient(-W, -Hh, W, 0); RAINBOW.forEach((col, i) => rb.addColorStop(i / 6, col)); c.globalAlpha = 0.55 * glow; c.fillStyle = rb; dome(); c.fill(); }
    // (a real jellyfish's four rings, seen through its bell)
    c.globalAlpha = 0.5; c.strokeStyle = glow > 0.3 ? "#ffffff" : "#a78bfa"; c.lineWidth = Math.max(1, s * 0.04);
    for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.ellipse(Math.cos(an) * W * 0.3, -Hh * 0.42 + Math.sin(an) * Hh * 0.16, W * 0.17, Hh * 0.1, an, 0, 7); c.stroke(); }
    // its rim, black, scalloped; its edge; a shine on its top
    c.globalAlpha = 1; c.strokeStyle = "#111827"; c.lineWidth = Math.max(1.5, s * 0.06); c.beginPath(); c.moveTo(W, 0); rim(); c.stroke();
    c.lineWidth = Math.max(1, s * 0.025); c.globalAlpha = 0.7; dome(); c.stroke();
    c.globalAlpha = 0.65; c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(-W * 0.38, -Hh * 0.72, W * 0.22, Hh * 0.09, -0.5, 0, 7); c.fill();
    // its eyes, looking the way it faces, blinking now and then
    c.globalAlpha = 1; const shut = (now % 4300) < 130, ex = J.face * W * 0.1;
    for (const sx of [-1, 1]) { const x = sx * W * 0.3 + ex, y = -Hh * 0.3;
      if (shut) { c.strokeStyle = "#111827"; c.lineWidth = Math.max(1, s * 0.04); c.beginPath(); c.moveTo(x - s * 0.08, y); c.lineTo(x + s * 0.08, y); c.stroke(); continue; }
      c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(x, y, s * 0.095, s * 0.12, 0, 0, 7); c.fill(); c.strokeStyle = "#111827"; c.lineWidth = Math.max(1, s * 0.025); c.stroke();
      c.fillStyle = "#111827"; c.beginPath(); c.arc(x + J.face * s * 0.03, y + s * 0.02, s * 0.055, 0, 7); c.fill();
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x + J.face * s * 0.01, y - s * 0.015, s * 0.02, 0, 7); c.fill(); }
    // the gnome's cap on top, its tip bending back from the way it goes
    const tipX = (-J.face * 0.08 - vx / 900) * s, tipY = -Hh - 0.4 * s * (1 - 0.2 * k);
    c.fillStyle = look.cap; c.strokeStyle = look.capDk; c.lineWidth = Math.max(1, s * 0.03);
    c.beginPath(); c.moveTo(-s * 0.15, -Hh * 0.93); c.quadraticCurveTo(-s * 0.08, -Hh - 0.2 * s, tipX, tipY); c.quadraticCurveTo(s * 0.06, -Hh - 0.16 * s, s * 0.15, -Hh * 0.93); c.closePath(); c.fill(); c.stroke();
    c.restore();
    // sparkles round it, while it glows
    if (glow > 0) { c.save(); c.globalAlpha = glow; c.fillStyle = "#ffffff";
      for (let i = 0; i < 4; i++) { const an = now / 500 + i * 1.57, px = (mx + Math.cos(an) * 0.75) * s, py = (my - 0.3 + Math.sin(an * 1.3) * 0.45) * s, z = s * (0.05 + 0.025 * Math.sin(now / 110 + i));
        c.beginPath(); c.moveTo(px, py - z * 2); c.lineTo(px + z * 0.5, py - z * 0.5); c.lineTo(px + z * 2, py); c.lineTo(px + z * 0.5, py + z * 0.5); c.lineTo(px, py + z * 2); c.lineTo(px - z * 0.5, py + z * 0.5); c.lineTo(px - z * 2, py); c.lineTo(px - z * 0.5, py - z * 0.5); c.closePath(); c.fill(); }
      c.restore(); }
  }
  // ---- (0.0.113; Matthew, 2026-11-25: "on/off carpet and on/off clover should be a common action --- when we have access to both,
  // there should be an inventory system (pop up box like messed up dress up) that selects if it's clover or the magic carpet
  // that we are using during the 'on' action.") One action, R (E, and C as the booklet has it, too; 🐇/🧞 on the pad; L on a
  // controller): on Clover or the carpet, off it. Off: whichever you are on. On: the one chosen in 🎒 your things (S.use), when
  // both can be had (the carpet found, and Clover near); else the one that can. The choice follows the ride got last (the carpet
  // found, Clover won over with a carrot), and is kept for the next visit
  function useRide(which) { S.use = which; keep("use", which); }
  // (0.0.116) the cat tail: the same step, the tail's flight before it (Tail.hz); this is that rule in JavaScript, the page's own
  // answer while the rules build or when they cannot, and checked against Tail.step at every step (node/fly-check.mjs)
  function tailJS(g, p, t) {
    const wet = g.climb || g.swim || g.under, full = t.meter >= 50, takeoff = p.jump && g.ground && full && !wet, speed = Math.abs(g.vx);
    const meter0 = g.ground ? (speed >= 270 ? Math.min(t.meter + 1, 50) : Math.max(t.meter - 3, 0)) : t.meter;
    const air = !g.ground && !wet, flap = air && (p.jump || (p.up && t.rep <= 0)), fly0 = takeoff || flap ? 240 : g.ground || wet ? 0 : Math.max(t.fly - 1, 0), ended = t.fly === 1 && fly0 === 0;
    const meter = ended || (t.fly > 0 && g.ground) ? 0 : meter0;
    const lift0 = flap ? 18 : air ? t.lift : 0, flut0 = flap ? 36 : air ? t.flut : 0;   // (0.0.120: every press of jump in the air a flap, as Tail.hz)
    const flying = air && fly0 > 0, lifting = lift0 > 0, fluttering = !lifting && flut0 > 0 && g.vy > 30;
    return { gnome: { x: g.x, y: g.y, vx: g.vx, vy: lifting ? (g.vy < -81 ? g.vy : -81) : fluttering ? 19 : g.vy, face: g.face, ground: g.ground, climb: g.climb, swim: g.swim, under: g.under, air: g.air, gear: g.gear, tool: g.tool, kit: g.kit, dc: g.dc, dr: g.dr, dt: g.dt, ev: g.ev },
             pad: { dx: p.dx, up: p.up && (!flying || g.vy < -81), down: p.down && !flying, jump: p.jump, dig: p.dig, dash: p.dash }, tail: { meter, fly: fly0, lift: Math.max(lift0 - 1, 0), flut: Math.max(flut0 - 1, 0), rep: flap ? ((g.kit & 1) === 1 ? 12 : 24) : air && p.up && t.rep > 0 ? t.rep - 1 : 0 } };   // (0.0.123: up held, a flap every 24 steps, 12 with the shoes)
  }
  function tailToggle() {
    const T = S.tail, g = S.g; if (!T || !T.have || !g || S.faintAt || BOT.on) return;
    const say = text => { S.banner = { text, t: performance.now() }; };
    if (T.on) { Object.assign(T, { on: false, meter: 0, fly: 0, lift: 0, flut: 0, rep: 0 }); say("🐈 The cat tail, off: tucked away in your pack"); return; }
    Object.assign(T, { on: true, meter: 0, fly: 0, lift: 0, flut: 0, rep: 0 }); say("🐈 The cat tail! Jump, and keep pressing jump in the air, or hold it, to fly up (R to take it off)");
  }
  // (Clover not yet won over, near, with a carrot in hand: R gives it to her, whatever is chosen, as 🎒 cannot choose her till then)
  const nextRide = () => { const M = S.mount, ok = { clover: nearClover() && !!M && (M.tame || S.carrots > 0), carpet: !!(S.carpet && S.carpet.have), tail: !!(S.tail && S.tail.have), jelly: !!(S.jelly && S.jelly.have) };
    if (ok.clover && !M.tame) return "clover";   // (her carrot first)
    if (ok[S.use]) return S.use;
    return ok.clover ? "clover" : ok.carpet ? "carpet" : ok.tail ? "tail" : ok.jelly ? "jelly" : "clover"; };
  // (0.0.117; Matthew, playing with N: the 🎒 screen "doesn't work. it's pretty broken and frustrating. Instead of this screen, N
  // wants to use a button combo: dpad Left + ride/on/off button = get on rabbit (get off carpet, off tail); dpad Right +
  // ride/on/off button = get on carpet (get off rabbit, off tail); dpad Down + ride/on/off button = use tail, and get off
  // carpet/rabit") The ride button (R, the 🐇/🧞/🐈 on the pad, L on a controller) with a way held, the arrows of the keyboard,
  // the pad or the controller: ◀ Clover, ▶ the carpet, ▲ the cat tail: off whatever else you are on, then on that one (the same
  // again: off it). Alone: off what you are on, or else on the one used last (or whichever you can). (0.0.120; Matthew: "the cat
  // tail should be item/on/off + dpad UP. dpad down is always dig, on the ground, and it overrides our intent": ▲, was ▼)
  // (0.0.152; N and Matthew: "integrate with the direction arrow pad plus 'ride' button ... isn't there an unused arrow?") ▼ and the
  // ride button: the flying jellyfish, once found. ▼ alone still digs on the ground, in the first level; with the ride button it is
  // the jellyfish's, and the jellyfish lifts off at once
  const rideHave = which => (which === "carpet" ? !!(S.carpet && S.carpet.have) : which === "tail" ? !!(S.tail && S.tail.have) : which === "jelly" ? !!(S.jelly && S.jelly.have) : !!(S.mount && S.mount.tame));
  const rideOn = () => (S.ride && S.ride.on ? "clover" : S.carpet && S.carpet.on ? "carpet" : S.tail && S.tail.on ? "tail" : S.jelly && S.jelly.on ? "jelly" : null);
  const RIDE_TOGGLE = { clover: () => rideToggle(), carpet: () => carpetToggle(), tail: () => tailToggle(), jelly: () => jellyToggle() };
  const rideWanted = () => { const k = S.keys; return k.left && !k.right ? "clover" : k.right && !k.left ? "carpet" : k.up && !k.down ? "tail" : k.down && !k.up ? "jelly" : null; };
  function rideOnto(which) {
    const say = text => { S.banner = { text, t: performance.now() }; };
    if (which === "carpet" && !rideHave("carpet")) { say("🧞 No magic carpet yet: it lies in the farthest room of the hamlet, far right, underground"); return; }
    if (which === "tail" && !rideHave("tail")) { say("🐈 No cat tail yet: it lies in the tree house farthest left"); return; }
    if (which === "jelly" && !rideHave("jelly")) { say("🪼 No flying jellyfish yet: it waits in a gnome house under the flying level, down a ladder from a hatch"); return; }
    if (which === "clover" && !nearClover()) { say("🐇 Clover isn't near: she waits where you left her (◀ and R, beside her)"); return; }
    RIDE_TOGGLE[which]();   // (its own on or off: on, as nothing is on now)
    if (rideOn() === which) useRide(which);
  }
  // (Matthew: "when the user is not riding anything, but presses the 'ride' button, it's okay to pop up a screen, but it should
  // work") The ride button alone, on nothing, with two or three rides at hand: a screen to choose, laid out as the combos are, ◀
  // Clover, ▶ the carpet, ▲ the cat tail; a tap on one (begun on it: not the tap that opened the screen, which the 0.0.113 screen
  // took as a choice), or that way on the keyboard or a controller, gets on it at once; the ride button again, B, start or
  // Escape shuts it. With one at hand, the button gets on it; with none, says why
  const RIDES = { clover: ["🐇", "Clover", "◀"], carpet: ["🧞", "the magic carpet", "▶"], tail: ["🐈", "the cat tail", "▲"], jelly: ["🪼", "the flying jellyfish", "▼"] };
  const ridesCan = () => { const M = S.mount; return { clover: nearClover() && !!M && (M.tame || S.carrots > 0), carpet: rideHave("carpet"), tail: rideHave("tail"), jelly: rideHave("jelly") }; };
  const RIDEPOP = { dlg: null, at: 0, down: null, btns: {} };
  const ridePopOpen = () => !!(RIDEPOP.dlg && RIDEPOP.dlg.open);
  function ridePick(which) {
    if (!ridePopOpen()) return;
    if (!ridesCan()[which]) { rideOnto(which); return; }   // (not at hand: its banner says why; the screen stays)
    ridePop(false); rideOnto(which);
  }
  function ridePop(on) {
    if (!on) { if (ridePopOpen()) RIDEPOP.dlg.close(); S.asking = false; RIDEPOP.down = null; return; }
    if (!RIDEPOP.dlg) {
      const el = (tag, cls, kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of [].concat(kids || [])) e.append(k); return e; };
      const dlg = el("dialog", "gw-ask gw-rides"); dlg.setAttribute("aria-label", "Which one to ride");
      const grid = el("div", "gw-rides-grid");
      const tap = (b, act) => {   // (a press begun on this button, let go of on it, and not the one that opened the screen)
        b.addEventListener("pointerdown", e => { e.preventDefault(); RIDEPOP.down = b; });
        b.addEventListener("pointerup", e => { e.preventDefault(); const mine = RIDEPOP.down === b; RIDEPOP.down = null; if (mine && performance.now() - RIDEPOP.at > 250) act(); });
        b.addEventListener("click", e => { e.preventDefault(); if (e.detail === 0) act(); }); };   // (Enter or space on it)
      for (const [id, [icon, name, way]] of Object.entries(RIDES)) {
        const note = el("span", "gw-rides-note"), b = el("button", "gw-rides-pick gw-rides-" + id, [el("span", "gw-rides-icon", icon), el("span", "gw-rides-name", name), el("span", "gw-rides-way", way), note]);
        b.type = "button"; tap(b, () => ridePick(id)); grid.append(b); RIDEPOP.btns[id] = { b, note }; }
      const none = el("button", "gw-rides-none", "✕ none"); none.type = "button"; tap(none, () => ridePop(false));
      dlg.append(el("p", "gw-ask-q", "Which one?"), grid, el("p", "muted gw-rides-how", "Tap one, or press its way: ◀ ▶ ▲ ▼. Next time: hold that way and press the ride button."), none);
      dlg.addEventListener("keydown", e => { e.stopPropagation();
        const k = e.key, pick = k === "ArrowLeft" || k === "a" || k === "A" ? "clover" : k === "ArrowRight" || k === "d" || k === "D" ? "carpet" : k === "ArrowUp" || k === "w" || k === "W" ? "tail" : k === "ArrowDown" || k === "s" || k === "S" ? "jelly" : null;
        if (pick) { e.preventDefault(); ridePick(pick); } else if (k === "r" || k === "R" || k === "e" || k === "E") { e.preventDefault(); ridePop(false); } });
      const after = () => { S.asking = false; RIDEPOP.down = null; };
      dlg.addEventListener("cancel", after); dlg.addEventListener("close", after);
      document.body.append(dlg); RIDEPOP.dlg = dlg;
    }
    const can = ridesCan();
    for (const [id, { b, note }] of Object.entries(RIDEPOP.btns)) { b.disabled = false; b.classList.toggle("off", !can[id]);
      note.textContent = can[id] ? (id === "clover" && !S.mount.tame ? "her carrot first 🥕" : "") : id === "carpet" || id === "tail" || id === "jelly" ? "not found yet" : rideHave("clover") ? "not near" : "find her a carrot 🥕"; }
    for (const k in S.keys) S.keys[k] = false;
    S.asking = true; RIDEPOP.at = performance.now(); RIDEPOP.down = null; RIDEPOP.dlg.showModal();
  }
  function mountToggle(want = rideWanted()) {
    const on = rideOn();
    if (!want) { if (on) { RIDE_TOGGLE[on](); return; }
      const can = ridesCan(), n = Object.keys(can).filter(k => can[k]);
      if (n.length >= 2) ridePop(true); else rideOnto(n.length === 1 ? n[0] : nextRide());
      return; }
    if (on === want) { RIDE_TOGGLE[on](); return; }
    if (on) { RIDE_TOGGLE[on](); if (rideOn()) return; }   // (off the other first; off Clover only on solid ground: else she stays, and her banner says so)
    rideOnto(want);
  }
  // (still, it bobs a little in the air; going, it holds steady and the cloth ripples instead)
  const carpetBob = now => { const C = S.carpet, sp = Math.min(1, Math.hypot(C.vx || 0, C.vy || 0) / CARPET.fast); return (1 - sp) * Math.sin(now / 380) * 0.05; };
  // the carpet's top, painted once for each size (N: "the carpet itself has a tile pattern with squares overlapping in complex
  // ways, like old fashioned singles, but coming from the center and moving out to the edges, with 4 way symmetry. Let's use the
  // colors gold (fringe and pattern) and various orange/red/dark red filling colors"): squares on a grid, each larger than its
  // cell and pushed a little away from the middle, laid from the middle out, ring by ring, each ring over the edges of the ring
  // inside it, as shingles lie; within a ring, those nearer the middle lines first, so it is the same from either side and
  // either end. Seen from a little above, the squares are foreshortened, as the carpet is
  const CARPET_FILL = ["#7f1d1d", "#b91c1c", "#ea580c", "#9a3412", "#dc2626", "#f97316", "#991b1b"];
  let carpetArt = null;
  function carpetTop(s) {
    const W = Math.max(28, Math.round(1.8 * s)), Hh = Math.max(10, Math.round(0.5 * s));
    if (carpetArt && carpetArt.W === W && carpetArt.H === Hh) return carpetArt;
    if (carpetArt) dropCanvas(carpetArt.cv);
    const cv2 = newCanvas(W, Hh); const c = cv2.getContext("2d");
    c.fillStyle = "#4c0d0d"; c.fillRect(0, 0, W, Hh);
    // (a grid of diamond-shaped squares, 13 across and 5 down, the rings rectangles round the middle one, as the carpet is)
    const NI = 6, NJ = 2, pad = Math.max(1.5, Hh * 0.12), cw = (W / 2 - pad) / (NI + 0.8), ch = (Hh / 2 - pad) / (NJ + 0.8), cells = [];
    for (let i = -NI; i <= NI; i++) for (let j = -NJ; j <= NJ; j++) cells.push({ i, j, ring: Math.max(Math.abs(i) / NI, Math.abs(j) / NJ) });
    cells.sort((a, b) => a.ring - b.ring || (Math.abs(a.i) + Math.abs(a.j)) - (Math.abs(b.i) + Math.abs(b.j)));
    const dia = (x, y, rx, ry) => { c.beginPath(); c.moveTo(x, y - ry); c.lineTo(x + rx, y); c.lineTo(x, y + ry); c.lineTo(x - rx, y); c.closePath(); };
    const lw = Math.max(0.7, Math.min(cw, ch) * 0.2), sh = Math.max(1, Math.round(Math.min(cw, ch) * 0.3));
    for (const q of cells) { const ring = Math.round(q.ring * NI), mid = q.i === 0 && q.j === 0;
      const x = W / 2 + q.i * cw, y = Hh / 2 + q.j * ch, rx = cw * (mid ? 1.25 : 0.86), ry = ch * (mid ? 1.25 : 0.9);
      // its shadow, a little outward, on the shingles inside it; then the shingle, gold-edged, a gold seed in it
      c.fillStyle = "rgba(25,4,4,0.75)"; dia(x + Math.sign(q.i) * sh, y + Math.sign(q.j) * sh, rx, ry); c.fill();
      c.fillStyle = mid ? "#f59e0b" : CARPET_FILL[((q.i + q.j) & 1 ? ring + 3 : ring) % CARPET_FILL.length]; dia(x, y, rx, ry); c.fill();
      c.strokeStyle = "#fbbf24"; c.lineWidth = lw; c.stroke();
      c.fillStyle = mid ? "#b91c1c" : "#fcd34d"; dia(x, y, rx * (mid ? 0.55 : 0.28), ry * (mid ? 0.55 : 0.28)); c.fill(); }
    // its border: gold, a broad line at the edge and a fine one inside it
    c.strokeStyle = "#f59e0b"; c.lineWidth = Math.max(1, pad * 0.6); c.strokeRect(pad * 0.3, pad * 0.3, W - pad * 0.6, Hh - pad * 0.6);
    c.strokeStyle = "#fde68a"; c.lineWidth = Math.max(0.6, pad * 0.18); c.strokeRect(pad * 0.75, pad * 0.75, W - pad * 1.5, Hh - pad * 1.5);
    return (carpetArt = { cv: cv2, W, H: Hh });
  }
  // the carpet flying, under the gnome's feet: its top in sixteen strips, each shifted up or down by whole pixels (no shear, so no
  // filtering: one sprite copied in pieces), a ripple running back along it from the leading end and growing toward the trailing
  // end, as a flag streams; its edge under it; gold tassels at both ends, the trailing ones streaming; and the wind, curls of it
  // rolling back over the top and under the cloth
  // (^ticket(908), 0.0.205: drawCarpet split in two: carpetRipple, the ripple's phase and the wind's curls moving (by the page's
  // dice), the page's; and the drawing, carpetLayer, in JavaScript (carpetLayerJS) or in Hazel (world/draw/Rides.hz))
  // (2026-12-01: named carpetRipple, as it had been named carpetStep, the flight's own name, and so took the flight's place: from
  // 0.0.205 the carpet would not fly, nor the jellyfish swim, jellyRings likewise. Matthew: "carpet doesn't work now -- I'm stuck")
  function drawCarpet(g, now, s) { carpetRipple(s); carpetLayer(g, now, s); }
  function carpetRipple(s) {
    const C = S.carpet, sp = Math.min(1, Math.hypot(C.vx || 0, C.vy || 0) / CARPET.fast);
    C.ph = (C.ph || 0) + 0.12 + 0.35 * sp;
    if (LINE || sp < 0.12) return;
    if (!C.wisps) C.wisps = Array.from({ length: 6 }, (_, j) => ({ u: j / 6 * 1.6 - 0.3, side: j % 2 ? 1 : -1 }));
    for (const w of C.wisps) { w.u += 0.03 + 0.07 * sp; if (w.u > 1.35) { w.u = -0.3; w.side = Math.random() < 0.5 ? -1 : 1; } }
  }
  function carpetLayerJS(g, now, s) {
    const C = S.carpet, art = carpetTop(s), W = art.W, Hh = art.H, sp = Math.min(1, Math.hypot(C.vx || 0, C.vy || 0) / CARPET.fast), dir = C.face || 1;
    const x0 = Math.round(g.x / 1000 * s - W / 2), y0 = Math.round((g.y / 1000 - 0.12 + carpetBob(now)) * s);
    const n = 16, sw = W / n, amp = (0.025 + 0.11 * sp) * s, edge = Math.max(1, Math.round(s * 0.05)), offs = [];
    for (let k2 = 0; k2 < n; k2++) { const u = dir > 0 ? 1 - (k2 + 0.5) / n : (k2 + 0.5) / n;
      const dy = Math.round(Math.sin(C.ph - u * 5.5) * amp * (0.25 + 0.75 * u)); offs.push(dy);
      const sx = Math.floor(k2 * sw), sw2 = Math.floor((k2 + 1) * sw) - sx;
      if (!LINE) { ctx.fillStyle = "#3f0a0a"; ctx.fillRect(x0 + sx, y0 + dy + Hh, sw2, edge); }
      ctx.drawImage(art.cv, sx, 0, sw2, Hh, x0 + sx, y0 + dy, sw2, Hh); }
    // the fringe (Matthew: "let's have the fringe look like individual strands, like grass or other features we have now"): at
    // each end, strands, each its own length, its own gold and its own sway, as the grass blades are drawn; at rest they hang a
    // little, out and down; flying, the trailing end's stream back and wave, and the leading end's are pressed back short
    const FR = ["#fbbf24", "#f59e0b", "#fde68a", "#eab308"], m = 11;
    ctx.lineWidth = Math.max(1, s / 44); ctx.lineCap = "round";
    for (const end of [-1, 1]) { const lead = end === dir && sp > 0.12, ex = end < 0 ? x0 : x0 + W, ey = y0 + offs[end < 0 ? 0 : n - 1];
      for (let j = 0; j < m; j++) { const h = ((j * 7919 + (end > 0 ? 31 : 0)) % 97) / 97, yy = ey + (j + 0.5) * Hh / m;
        const len = s * (0.12 + 0.08 * h) * (lead ? 0.6 : 1 + 0.45 * sp), wv = Math.sin(C.ph * (1.3 + 0.5 * h) + j * 0.9) * (lead ? 0.015 : 0.03 + 0.08 * sp) * s;
        const tx = ex + end * len, ty = yy + (1 - sp) * (0.05 + 0.04 * h) * s + wv;
        ctx.strokeStyle = FR[(j + (end > 0 ? 1 : 0)) % FR.length]; ctx.beginPath(); ctx.moveTo(ex, yy); ctx.quadraticCurveTo(ex + end * len * 0.55, yy + wv * 0.35, tx, ty); ctx.stroke(); } }
    ctx.lineCap = "butt";
    // the wind
    if (LINE || sp < 0.12) return;
    ctx.lineWidth = Math.max(1, s / 26); ctx.lineCap = "round";
    for (const w of C.wisps) {
      const lead = dir > 0 ? x0 + W : x0, px = lead - dir * w.u * W, a = Math.max(0, Math.min(1, (sp - 0.12) * 1.6)) * Math.min(1, (1.35 - w.u) * 2, (w.u + 0.3) * 3);
      if (a <= 0.02) continue;
      const over = w.side > 0, py = over ? y0 - s * 0.16 : y0 + Hh + edge + s * 0.14, len = s * 0.42;
      ctx.strokeStyle = `rgba(240,248,255,${(0.75 * a).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(px, py);
      if (w.u < 0.95) ctx.quadraticCurveTo(px - dir * len * 0.5, py + (over ? -1 : 1) * s * 0.06, px - dir * len, py);
      else { const r = s * 0.12, cx = px - dir * len * 0.4, cy = py + (over ? 1 : -1) * r;   // (past the trailing end, it rolls over the edge, or up under it)
        ctx.lineTo(cx, py); ctx.arc(cx, cy, r, over ? -Math.PI / 2 : Math.PI / 2, (over ? -Math.PI / 2 : Math.PI / 2) + dir * Math.PI * 1.3, dir < 0); }
      ctx.stroke(); }
    ctx.lineCap = "butt";
  }
  // ---- (0.0.102; Matthew: "let's add different music tracks, --- look at the gnome dig game, and messed up dress up, and let's take
  // the current loop and extend it into about 10 sections that vary the current loop"; "I'd like a reggae dub remix of the current
  // music when we are under water --- half tempo -- keep the beat going, and fade like a DJ") The music by where the gnome is, as
  // each of Dress Up's backgrounds has its own tune, from Gnome dig's: on the land, Lantern road (the gnome's hop grown to ten
  // sections); under the ground, Root cellar; in a village, Second line; high in the great trees, Garden sun; riding Clover,
  // Boardwalk; and under the water, the dub of whichever it is, at half time, from the same bar so the beat goes on. A change
  // waits until the gnome has been in the new place a second and a half (the dub, a third of a second under), and comes in on
  // the next bar over two and a half seconds, the other going out thinned from the bottom (../shared/chip.js, mix)
  const MUSIC = { land: "Lantern road", under: "Root cellar", village: "Second line", trees: "Garden sun", ride: "Boardwalk" };
  const DJ = { place: "land", dub: false, cand: "land", candAt: 0, wet: 0 };
  function placeOfGnome() { const g = S.g; if (!g) return "land"; if (S.ride && S.ride.on) return "ride";
    const gx = g.x / 1000, c = Math.max(0, Math.min(WW - 1, Math.floor(gx))), depth = g.y / 1000 - surf0[c];
    if (depth > 3 && S.villages.some(v => gx >= v.x0 - 1 && gx <= v.x1 + 1)) return "village"; if (depth > 4) return "under"; if (depth < -12) return "trees"; return "land"; }
  function musicStep() {
    if (!SND || !SND.mix || !SND.musicOn || S.party) return;
    const p = placeOfGnome(); if (p !== DJ.cand) { DJ.cand = p; DJ.candAt = S.frame; }
    DJ.wet = S.g && S.g.under ? Math.min(DJ.wet + 15, 60) : Math.max(DJ.wet - 15, 0);
    const dub = DJ.dub ? DJ.wet > 0 : DJ.wet >= 20, place = S.frame - DJ.candAt >= 90 ? DJ.cand : DJ.place;
    if (place !== DJ.place || dub !== DJ.dub) { DJ.place = place; DJ.dub = dub; SND.mix(MUSIC[place], { dub }); }
  }
  const musicNow = () => MUSIC[DJ.place];
  // ---- drawing the wildlife
  // (a frog from the side, facing right: sitting, its long hind leg folded under it, eye up on its head, throat puffed when it
  // croaks, the tongue out to an insect; leaping, stretched out; swimming, its legs kicking)
  function drawFrog(f, s, now) {
    const c = ctx, u = s * 0.62, x = f.x * s, y = f.y * s, G = "#5aa13a", Gd = "#3f7d28", spot = "#2f6a24", belly = "#dfe9a8";
    const E = (col, ex, ey, rx, ry, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(ex * u, ey * u, rx * u, ry * u, a, 0, 7); c.fill(); };
    c.save(); c.translate(x, y); c.scale(f.face, 1);
    if (f.mode === "jump" || f.mode === "swim") { const J = f.jump, ang = f.mode === "jump" ? Math.atan2((J.y1 - J.y0) - Math.cos(Math.PI * Math.min(1, J.t)) * Math.PI * J.h, Math.abs(J.x1 - J.x0) + 0.01) * 0.6 : 0, k = f.mode === "swim" ? Math.sin(now / 120) : 1;
      c.translate(0, -0.2 * u); c.rotate(ang);
      for (const side of [-1, 1]) { const ext = 0.45 + 0.25 * k * side * (f.mode === "swim" ? 1 : 0); c.strokeStyle = side < 0 ? Gd : G; c.lineWidth = 0.1 * u; c.lineCap = "round"; c.beginPath(); c.moveTo(-0.25 * u, 0); c.lineTo(-(0.25 + ext * 0.6) * u, (0.05 + side * 0.05) * u); c.lineTo(-(0.25 + ext * 1.3) * u, (0.02 + side * 0.08) * u); c.stroke();
        E(side < 0 ? Gd : G, -(0.3 + ext * 1.3), 0.02 + side * 0.08, 0.1, 0.035, 0.3); }
      E(G, 0, 0, 0.42, 0.17); E(belly, 0.05, 0.08, 0.3, 0.07); E(G, 0.38, -0.03, 0.18, 0.13); for (const [sx, sy] of [[-0.15, -0.08], [0.05, -0.1], [-0.28, -0.02]]) E(spot, sx, sy, 0.05, 0.035);
      E(G, 0.38, -0.14, 0.08, 0.07); E("#e8c43a", 0.39, -0.15, 0.055, 0.05); E("#111", 0.395, -0.15, 0.04, 0.02);
      c.strokeStyle = G; c.lineWidth = 0.07 * u; c.beginPath(); c.moveTo(0.25 * u, 0.08 * u); c.lineTo(0.5 * u, 0.18 * u); c.stroke(); c.lineCap = "butt"; c.restore(); return; }
    // sitting
    E(Gd, -0.02, -0.03, 0.3, 0.06, 0.08); E(Gd, 0.28, -0.03, 0.09, 0.035);   // (the far foot, the near hand's toes)
    E(G, -0.2, -0.16, 0.26, 0.15, -0.35);   // (the thigh, folded)
    E(G, 0.02, -0.3, 0.4, 0.22, -0.4); E(belly, 0.12, -0.2, 0.26, 0.11, -0.35);   // (the body, its belly)
    E(G, 0.33, -0.47, 0.21, 0.15, -0.12);   // (the head)
    for (const [sx, sy, r] of [[-0.12, -0.42, 0.05], [0.04, -0.47, 0.04], [-0.27, -0.24, 0.045], [0.1, -0.36, 0.03], [-0.25, -0.12, 0.035]]) E(spot, sx, sy, r, r * 0.75);
    E(G, 0.33, -0.6, 0.1, 0.09); E("#e8c43a", 0.34, -0.61, 0.072, 0.066); E("#111", 0.345, -0.61, 0.052, 0.024); E("#fff", 0.36, -0.635, 0.016, 0.013);   // (the eye, gold, its pupil level)
    E(Gd, 0.42, -0.55, 0.025, 0.02);   // (the nostril)
    c.strokeStyle = "#2a4a1a"; c.lineWidth = Math.max(1, 0.025 * u); c.beginPath(); c.moveTo(0.18 * u, -0.42 * u); c.quadraticCurveTo(0.4 * u, -0.4 * u, 0.53 * u, -0.46 * u); c.stroke();
    E("#8a6a3a", 0.2, -0.47, 0.04, 0.04);   // (the eardrum)
    c.strokeStyle = G; c.lineWidth = 0.07 * u; c.lineCap = "round"; c.beginPath(); c.moveTo(0.22 * u, -0.25 * u); c.lineTo(0.3 * u, -0.05 * u); c.stroke(); c.lineCap = "butt";   // (the front leg)
    const cr = S.frame - f.croak; if (cr < 40) { const puff = 0.6 + 0.4 * Math.abs(Math.sin(cr / 6)); E("rgba(248,244,205,0.95)", 0.36, -0.33, 0.13 * puff, 0.11 * puff); }
    const tg = S.frame - f.tongue; if (tg < 12) { const k = Math.sin(Math.PI * tg / 12); c.strokeStyle = "#e0607a"; c.lineWidth = Math.max(1.5, 0.05 * u); c.lineCap = "round"; c.beginPath(); c.moveTo(0.52 * u, -0.45 * u);
      c.lineTo(0.52 * u + ((f.tx - f.x) * f.face * s - 0.52 * u) * k, -0.45 * u + ((f.ty - f.y) * s + 0.45 * u) * k); c.stroke(); c.lineCap = "butt"; }
    c.restore();
  }
  // (a dragonfly: a long slim abdomen, ringed, a thorax, big eyes, four clear wings beating to a blur; a butterfly: its wings
  // opening and closing, each kind its own colors and marks; a bumblebee: round, banded black and gold, its wings a blur)
  const BFLY = { monarch: ["#e8781c", "#1a1a1a", "#ffffff"], brimstone: ["#f3e04a", "#c9b22a", "#e8d23a"], white: ["#f6f4ec", "#3a3a3a", "#d8d6cc"], blue: ["#6a8fe0", "#2a3a7a", "#ffffff"] };
  function drawBug(b, s, now) {
    if (b.gone) return; const c = ctx, x = b.x * s, y = b.y * s; c.save(); c.translate(x, y); c.scale(b.face || 1, 1);
    if (b.kind === "dragon") { const u = s * 0.8, f = Math.sin(now / 18 + b.id);
      c.fillStyle = "rgba(220,235,255,0.45)"; for (const [wx, a] of [[0.02, -0.5 + f * 0.35], [-0.04, -0.6 - f * 0.35]]) { c.save(); c.translate(wx * u, -0.02 * u); c.rotate(a); c.beginPath(); c.ellipse(0, -0.2 * u, 0.06 * u, 0.22 * u, 0, 0, 7); c.fill(); c.restore(); }
      c.strokeStyle = b.col; c.lineWidth = Math.max(1, 0.04 * u); c.lineCap = "round"; c.beginPath(); c.moveTo(-0.05 * u, 0); c.lineTo(-0.5 * u, 0.02 * u); c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.5)"; c.lineWidth = Math.max(1, 0.02 * u); c.beginPath(); for (let i = 1; i < 7; i++) { const sx = -0.05 * u - i * 0.065 * u; c.moveTo(sx, -0.02 * u); c.lineTo(sx, 0.025 * u); } c.stroke();
      c.fillStyle = b.col; c.beginPath(); c.ellipse(0.02 * u, 0, 0.07 * u, 0.045 * u, 0, 0, 7); c.fill(); c.fillStyle = "#1a2a3a"; c.beginPath(); c.arc(0.1 * u, -0.01 * u, 0.04 * u, 0, 7); c.fill(); c.lineCap = "butt"; c.restore(); return; }
    if (b.kind === "bee") { const u = s * 0.26, f = Math.sin(now / 15 + b.id);
      c.fillStyle = "rgba(230,240,255,0.6)"; c.beginPath(); c.ellipse(-0.05 * u, -0.35 * u, 0.18 * u, (0.25 + 0.1 * f) * u, -0.3, 0, 7); c.fill();
      c.fillStyle = "#f2b81e"; c.beginPath(); c.ellipse(0, 0, 0.42 * u, 0.3 * u, 0, 0, 7); c.fill(); c.fillStyle = "#1a1a1a"; for (const bx of [-0.18, 0.08]) c.fillRect(bx * u, -0.3 * u, 0.1 * u, 0.6 * u);
      c.beginPath(); c.arc(0.4 * u, -0.02 * u, 0.17 * u, 0, 7); c.fill(); c.restore(); return; }
    const [w, k, d] = BFLY[b.col] || BFLY.monarch, u = s * 0.42, open = b.rest > 0 ? 0.55 + 0.45 * Math.sin(now / 500 + b.id) : Math.abs(Math.sin(now / 70 + b.id));
    c.fillStyle = "#2a2018"; c.beginPath(); c.ellipse(0, 0, 0.2 * u, 0.04 * u, 0, 0, 7); c.fill();
    for (const [sy, sc] of [[-1, 1], [1, 0.75]]) { c.save(); c.scale(1, -sy * Math.max(0.08, open)); c.fillStyle = w; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0.35 * u, -0.6 * u * sc, -0.1 * u, -0.75 * u * sc, -0.15 * u, -0.1 * u); c.closePath(); c.fill();
      c.strokeStyle = k; c.lineWidth = Math.max(1, 0.04 * u); c.stroke(); c.fillStyle = d; c.beginPath(); c.arc(0.05 * u, -0.45 * u * sc, 0.04 * u, 0, 7); c.fill(); c.restore(); }
    c.strokeStyle = "#2a2018"; c.lineWidth = Math.max(1, 0.02 * u); c.beginPath(); c.moveTo(0.18 * u, -0.02 * u); c.lineTo(0.3 * u, -0.14 * u); c.stroke(); c.restore();
  }
  // (a bird from the side, facing right, its kind's size and colors: standing, perched or swimming, or flying, its wings beating;
  // the hawk soaring on still wings, a beat now and then)
  const BIRD = {
    sparrow: { L: 0.24, body: "#9a6a3a", back: "#7a4e28", belly: "#ddd0b8", head: "#8a5a32", cap: "#6e6a62", face: "#c8c2b4", bill: "#4a4038", tail: "#6a4424", mark: "#2a2018" },
    robin: { L: 0.3, body: "#6e6256", back: "#5e5248", belly: "#e0662a", head: "#3a3430", cap: "#3a3430", face: "#3a3430", bill: "#e0b030", tail: "#3a3430", mark: "#fff" },
    jay: { L: 0.34, body: "#4a86d8", back: "#3a72c4", belly: "#eef0f4", head: "#4a86d8", cap: "#3a72c4", face: "#f4f6f8", bill: "#1a1a1a", tail: "#2f62b8", mark: "#1a1a1a", crest: true, bars: true },
    hawk: { L: 0.62, body: "#7a4e2a", back: "#5e3a1e", belly: "#f0e3cc", head: "#6a4426", cap: "#5e3a1e", face: "#efe2c8", bill: "#2a2a2a", tail: "#b5552a", mark: "#4a2e18", hook: true },
    // (0.0.125: the birds of the open sky, flying over: a goose, brown with its black head and neck and white cheek; a gull, white and grey)
    goose: { L: 0.5, body: "#8a7d6c", back: "#6a5e50", belly: "#ece6da", head: "#1e1e1e", cap: "#1e1e1e", face: "#f4f2ec", bill: "#1a1a1a", tail: "#2a2622", mark: "#3a332c" },
    gull: { L: 0.42, body: "#f4f6f8", back: "#a9b4c0", belly: "#ffffff", head: "#f8f9fb", cap: "#eef1f4", face: "#ffffff", bill: "#f2c43a", tail: "#e6eaee", mark: "#2a2a2a" },
  };
  // (0.0.102; Matthew: "birds will generally look better if scaled up by 2x compared to current size. more detail on larger birds
  // so they aren't just ovals with line-wings sticking out") A bird twice the size, drawn as a bird is built: one smooth body,
  // the breast full and the back flat, narrowing into a tail of four feathers fanned a little, each with a pale edge; a round
  // head, its cap and cheek, an eye with a pale ring and a glint, the bill in two halves; perched, its wing folded along its side
  // (the coverts, then the long flight feathers stacked to their tips, each edged) and its legs gripping, three toes forward
  // and one back; flying, each wing spread, its leading edge bent at the wrist, five primaries fingered at the tip and the
  // secondaries scalloped back to the body, the far wing darker. Its kind's marks: a sparrow's streaked back and wing bars, a
  // robin's eye ring, a jay's crest, necklace and barred wings, a hawk's streaked breast, barred tail and hooked yellow-based bill
  function birdBody(c, u, K, flap, perched, now, id) {
    const E = (col, ex, ey, rx, ry, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(ex * u, ey * u, rx * u, ry * u, a, 0, 7); c.fill(); };
    const lw = Math.max(1, 0.02 * u), dk = mixHex(K.back, "#000000", 0.3), pale = mixHex(K.back, "#ffffff", 0.35), up = perched ? 0 : Math.sin(flap), hy = perched ? -0.17 : -0.07;
    const wing = near => { const ox = near ? 0.06 : -0.03, k = near ? 1 : 0.86, col = near ? K.back : dk;
      const wx = ox - 0.1, wy = -0.46 * up * k - 0.03, tx = ox - 0.44, ty = -0.9 * up * k - 0.02, rx = ox - 0.34, ry = -0.42 * up * k + 0.05;
      c.fillStyle = col; c.beginPath(); c.moveTo((ox + 0.1) * u, -0.04 * u); c.quadraticCurveTo((ox + 0.02) * u, (wy * 0.55 - 0.05) * u, wx * u, wy * u); c.lineTo(tx * u, ty * u);
      for (let f = 1; f <= 5; f++) { const t = f / 5, bx = tx + (rx - tx) * t, by = ty + (ry - ty) * t, nx = bx + 0.05, ny = by - 0.03 * Math.sign(up || 1); c.lineTo(nx * u, ny * u); c.lineTo(bx * u, by * u); }
      for (let f = 1; f <= 4; f++) { const t = f / 4, x = rx + (ox - 0.14 - rx) * t, y = ry + (0.02 - ry) * t; c.quadraticCurveTo((x - 0.04) * u, (y + 0.05) * u, x * u, y * u); }
      c.closePath(); c.fill();
      c.fillStyle = near ? pale : K.back; c.beginPath(); c.moveTo((ox + 0.1) * u, -0.04 * u); c.quadraticCurveTo((ox + 0.02) * u, (wy * 0.55 - 0.05) * u, wx * u, wy * u);
      c.lineTo((wx - 0.12) * u, (wy + (ty - wy) * 0.3) * u); c.quadraticCurveTo((ox - 0.08) * u, (wy * 0.4) * u, (ox - 0.02) * u, 0.02 * u); c.closePath(); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
      c.strokeStyle = "rgba(0,0,0,0.28)"; c.lineWidth = lw; c.beginPath(); for (let f = 1; f <= 4; f++) { const t = f / 5; c.moveTo((wx - 0.04) * u, (wy + 0.03) * u); c.lineTo((tx + (rx - tx) * t + 0.03) * u, (ty + (ry - ty) * t) * u); } c.stroke();
      if (K.bars && near) { c.strokeStyle = K.mark; c.lineWidth = lw * 1.5; c.beginPath(); for (let f = 0; f < 3; f++) { const t = 0.35 + f * 0.2; c.moveTo((wx + (rx - wx) * t) * u, (wy + (ry - wy) * t) * u); c.lineTo((wx + (tx - wx) * t) * u, (wy + (ty - wy) * t) * u); } c.stroke(); } };
    if (!perched) wing(false);
    c.save(); c.translate(-0.28 * u, perched ? 0.02 * u : -0.01 * u); c.rotate(perched ? 0.42 : 0.03);   // (the tail)
    for (let i = 0; i < 4; i++) { c.save(); c.rotate((i - 1.5) * (perched ? 0.06 : 0.11)); c.fillStyle = i % 2 ? K.tail : mixHex(K.tail, "#000000", 0.15);
      c.beginPath(); c.moveTo(0, -0.045 * u); c.lineTo(-0.3 * u, -0.042 * u); c.quadraticCurveTo(-0.36 * u, 0, -0.3 * u, 0.042 * u); c.lineTo(0, 0.045 * u); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = lw; c.beginPath(); c.moveTo(-0.05 * u, 0.04 * u); c.lineTo(-0.3 * u, 0.04 * u); c.stroke(); c.restore(); }
    if (K.hook) { c.strokeStyle = K.mark; c.lineWidth = lw * 1.6; c.beginPath(); for (const bx of [-0.12, -0.2, -0.27]) { c.moveTo(bx * u, -0.06 * u); c.lineTo(bx * u, 0.06 * u); } c.stroke(); }
    c.restore();
    c.save(); c.rotate(perched ? -0.15 : 0);   // (the body)
    const body = () => { c.beginPath(); c.moveTo(0.3 * u, -0.12 * u); c.bezierCurveTo(0.43 * u, 0.02 * u, 0.3 * u, 0.2 * u, 0.04 * u, 0.2 * u); c.bezierCurveTo(-0.16 * u, 0.2 * u, -0.28 * u, 0.1 * u, -0.36 * u, 0.04 * u);
      c.lineTo(-0.36 * u, -0.04 * u); c.bezierCurveTo(-0.2 * u, -0.16 * u, 0.08 * u, -0.21 * u, 0.3 * u, -0.12 * u); c.closePath(); };
    c.fillStyle = K.body; body(); c.fill(); c.save(); body(); c.clip();
    E(K.belly, 0.1, 0.14, 0.32, 0.13); E(K.back, -0.08, -0.17, 0.34, 0.08);
    if (K === BIRD.sparrow) { for (let i = 0; i < 6; i++) E(K.mark, -0.22 + i * 0.07, -0.11 + (i % 2) * 0.02, 0.04, 0.012, -0.2); for (let i = 0; i < 5; i++) E("rgba(120,90,60,0.5)", 0.02 + i * 0.05, 0.1 + (i % 2) * 0.03, 0.02, 0.008, 0.3); }
    if (K.hook) for (let i = 0; i < 9; i++) E(K.mark, -0.05 + (i % 3) * 0.09 + Math.floor(i / 3) * 0.03, 0.06 + Math.floor(i / 3) * 0.04, 0.016, 0.024);
    if (K === BIRD.jay) { c.strokeStyle = K.mark; c.lineWidth = lw * 1.8; c.beginPath(); c.arc(0.3 * u, -0.04 * u, 0.14 * u, 0.3, 2.3); c.stroke(); }
    c.restore(); c.restore();
    E(K.body, 0.3, hy + 0.06, 0.13, 0.11);   // (the neck)
    E(K.head, 0.33, hy, 0.15, 0.13); E(K.cap, 0.31, hy - 0.07, 0.12, 0.065); E(K.face, 0.38, hy + 0.03, 0.08, 0.055);
    if (K.crest) { c.fillStyle = K.cap; c.beginPath(); c.moveTo(0.26 * u, (hy - 0.08) * u); c.quadraticCurveTo(0.14 * u, (hy - 0.2) * u, 0.12 * u, (hy - 0.3) * u); c.quadraticCurveTo(0.25 * u, (hy - 0.22) * u, 0.37 * u, (hy - 0.11) * u); c.fill(); }
    c.fillStyle = K.bill; c.beginPath(); c.moveTo(0.45 * u, (hy - 0.035) * u); c.quadraticCurveTo((K.hook ? 0.56 : 0.54) * u, (hy - 0.02) * u, (K.hook ? 0.55 : 0.6) * u, (hy + (K.hook ? 0.05 : 0.005)) * u); c.lineTo(0.45 * u, (hy + 0.005) * u); c.fill();
    c.fillStyle = mixHex(K.bill, "#000000", 0.3); c.beginPath(); c.moveTo(0.45 * u, (hy + 0.008) * u); c.lineTo((K.hook ? 0.52 : 0.57) * u, (hy + 0.012) * u); c.lineTo(0.45 * u, (hy + 0.035) * u); c.fill();
    if (K.hook) E("#f2c43a", 0.445, hy - 0.01, 0.03, 0.026);
    E(K === BIRD.robin ? "#f4f0e6" : "rgba(255,255,255,0.55)", 0.37, hy - 0.025, 0.04, 0.036); E("#111", 0.37, hy - 0.025, 0.027, 0.027); E("#fff", 0.38, hy - 0.035, 0.009, 0.009);
    if (K === BIRD.sparrow) E(K.mark, 0.41, hy + 0.08, 0.05, 0.035);
    if (perched) { c.save(); c.rotate(-0.15);   // (the folded wing: the coverts, then the flight feathers stacked to their tips)
      c.fillStyle = K.back; c.beginPath(); c.moveTo(0.16 * u, -0.1 * u); c.quadraticCurveTo(0.05 * u, 0.1 * u, -0.2 * u, 0.08 * u); c.lineTo(-0.44 * u, 0.04 * u); c.quadraticCurveTo(-0.2 * u, -0.08 * u, 0.16 * u, -0.1 * u); c.fill();
      for (let f = 0; f < 4; f++) { const x0 = -0.12 - f * 0.08, y0 = 0.07 - f * 0.012; c.fillStyle = f % 2 ? K.back : dk; c.beginPath(); c.moveTo((x0 + 0.08) * u, (y0 - 0.06) * u); c.quadraticCurveTo((x0 - 0.12) * u, (y0 - 0.04) * u, (x0 - 0.14) * u, y0 * u); c.lineTo((x0 + 0.06) * u, (y0 + 0.01) * u); c.fill();
        c.strokeStyle = "rgba(255,255,255,0.25)"; c.lineWidth = lw; c.beginPath(); c.moveTo((x0 + 0.05) * u, (y0 + 0.005) * u); c.lineTo((x0 - 0.12) * u, y0 * u); c.stroke(); }
      c.fillStyle = pale; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(0.04 * u, -0.06 * u, 0.13 * u, 0.045 * u, -0.1, 0, 7); c.fill(); c.globalAlpha = 1;
      if (K === BIRD.sparrow) { c.strokeStyle = "#f2ece0"; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(0.1 * u, -0.03 * u); c.lineTo(-0.08 * u, 0.0); c.moveTo(0.06 * u, 0.02 * u); c.lineTo(-0.12 * u, 0.05 * u); c.stroke(); }
      if (K.bars) { c.strokeStyle = K.mark; c.lineWidth = lw * 1.4; c.beginPath(); for (let f = 0; f < 4; f++) { const x = -0.06 - f * 0.08; c.moveTo(x * u, -0.04 * u); c.lineTo((x - 0.03) * u, 0.07 * u); } c.stroke(); c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(0.02 * u, -0.05 * u); c.lineTo(-0.02 * u, 0.06 * u); c.stroke(); }
      c.restore();
      const leg = K.hook ? "#e8b830" : "#5a4a3a"; c.strokeStyle = leg; c.lineWidth = Math.max(1, 0.028 * u); c.lineCap = "round"; c.beginPath();
      for (const lx of [-0.03, 0.06]) { c.moveTo(lx * u, 0.15 * u); c.lineTo((lx - 0.01) * u, 0.29 * u); c.lineTo((lx + 0.08) * u, 0.3 * u); c.moveTo((lx - 0.01) * u, 0.29 * u); c.lineTo((lx + 0.05) * u, 0.32 * u); c.moveTo((lx - 0.01) * u, 0.29 * u); c.lineTo((lx - 0.07) * u, 0.3 * u); }
      c.stroke(); c.lineCap = "butt"; }
    else wing(true);
  }
  function drawBird(b, s, now) {
    const c = ctx;
    if (b.kind === "duck" || b.kind === "swan") { const R = b.R, wy = waterY(R, b.x, now), x = b.x * s, y = wy * s, u = s * (b.kind === "swan" ? 2.8 : 1.9), sw = b.kind === "swan";   // (0.0.102: twice the size)
      const E = (col, ex, ey, rx, ry, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(ex * u, ey * u, rx * u, ry * u, a, 0, 7); c.fill(); };
      c.save(); c.translate(x, y); c.scale(b.face, 1); c.beginPath(); c.rect(-u, -2 * u, 2 * u, 2 * u + 0.04 * u); c.clip();   // (only what is over the water)
      const dab = b.dab > 0; if (dab) c.rotate(0.9);
      const body = sw ? "#fbfbf7" : b.hen ? "#9a7a55" : "#b8b8b0", back = sw ? "#ecece6" : b.hen ? "#7a5a38" : "#8a8a82";
      E(body, 0, -0.08, 0.42, 0.18); E(back, -0.08, -0.14, 0.3, 0.08); c.fillStyle = sw ? "#ecece6" : b.hen ? "#6a4a2a" : "#1a1a1a"; c.beginPath(); c.moveTo(-0.36 * u, -0.12 * u); c.lineTo(-0.5 * u, -0.24 * u); c.lineTo(-0.4 * u, -0.06 * u); c.fill();   // (the body, the tail up)
      if (!sw && !b.hen) { c.strokeStyle = "#1a1a1a"; c.lineWidth = Math.max(1, 0.03 * u); c.beginPath(); c.arc(-0.42 * u, -0.27 * u, 0.04 * u, 0.5, 4); c.stroke(); E("#6b3a2a", 0.25, -0.1, 0.13, 0.1); }   // (a drake's curl, his chestnut breast)
      if (!sw && !b.hen) E("#3a5ea8", -0.08, -0.14, 0.07, 0.03);   // (the blue speculum)
      if (!dab) { if (sw) { c.strokeStyle = body; c.lineWidth = 0.09 * u; c.lineCap = "round"; c.beginPath(); c.moveTo(0.25 * u, -0.12 * u); c.bezierCurveTo(0.45 * u, -0.3 * u, 0.15 * u, -0.5 * u, 0.32 * u, -0.72 * u); c.stroke(); c.lineCap = "butt";
          E(body, 0.36, -0.74, 0.08, 0.06); c.fillStyle = "#e8722a"; c.beginPath(); c.moveTo(0.4 * u, -0.77 * u); c.lineTo(0.56 * u, -0.7 * u); c.lineTo(0.42 * u, -0.69 * u); c.fill(); E("#1a1a1a", 0.41, -0.75, 0.035, 0.03); E("#111", 0.36, -0.76, 0.014, 0.014); }
        else { E(b.hen ? "#8a6a45" : "#1f6e3a", 0.33, -0.3, 0.11, 0.09); if (!b.hen) { E("rgba(120,220,160,0.35)", 0.3, -0.33, 0.06, 0.03); c.strokeStyle = "#fff"; c.lineWidth = Math.max(1, 0.025 * u); c.beginPath(); c.arc(0.3 * u, -0.2 * u, 0.06 * u, 0.6, 2.8); c.stroke(); }
          c.fillStyle = b.hen ? "#c87a2a" : "#e8c43a"; c.beginPath(); c.moveTo(0.42 * u, -0.31 * u); c.quadraticCurveTo(0.56 * u, -0.29 * u, 0.55 * u, -0.25 * u); c.lineTo(0.41 * u, -0.26 * u); c.fill(); E("#111", 0.37, -0.33, 0.018, 0.018); } }
      c.restore(); c.strokeStyle = "rgba(230,245,255,0.55)"; c.lineWidth = Math.max(1, s / 30); c.beginPath(); c.ellipse(x, y + 0.02 * s, u * 0.5, u * 0.05, 0, 0, Math.PI); c.stroke(); return; }
    const K = BIRD[b.kind]; if (!K) return; const u = s * K.L * 6, flying = b.mode === "fly" || b.mode === "soar";
    const flap = b.mode === "soar" ? (Math.sin(now / 900 + b.id) > 0.85 ? now / 70 : 0.35) : flying ? now / (b.kind === "hawk" ? 90 : 45) + b.id : 0;
    const hopY = b.hop ? -Math.sin(Math.PI * b.hop.t) * 0.12 : 0, pk = b.peck > 0 ? 0.5 : 0;
    c.save(); c.translate(b.x * s, (b.y + hopY) * s - (flying ? 0 : 0.3 * u)); c.scale(b.face, 1); if (pk) c.rotate(pk); else if (b.mode === "fly") c.rotate(Math.max(-0.4, Math.min(0.4, (b.fly.y1 - b.fly.y0) * 0.1)));
    birdBody(c, u, K, flap, !flying, now, b.id); c.restore();
  }
  // (a rabbit from the side, facing right, 40 to a tile at k = 1, its feet at x, y: the haunch, the back and the chest, the head
  // with its muzzle, nose, eye and whiskers, two long ears (the far one darker), the white tail, the paws; sitting, nibbling
  // (the head down), hopping (t from the take-off to the landing: the hind legs out behind, the ears laid back), swimming or
  // climbing. Clover's tack: a red blanket under a leather saddle, the girth, a stirrup, the bridle; her diving kit (goggles, a
  // snorkel, a little tank) and her climbing pack. Its mouth, where the reins go, given back)
  function drawRabbit(c, x, y, s, o) {
    const k = o.k || 1, [fur, dark, belly] = o.fur || RABBIT_FUR[0], pose = o.pose || "sit", t = o.t || 0, f = o.face < 0 ? -1 : 1;
    const E = (cx, cy, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(cx, cy, rx, ry, rot, 0, 7); c.fill(); };
    const st = pose === "hop" ? Math.sin(Math.PI * t) : 0, lean = pose === "hop" ? -0.32 * Math.cos(Math.PI * t) : pose === "swim" ? 0.08 : 0;
    const headX = pose === "nibble" ? 21 : 18 + 4 * st, headY = pose === "nibble" ? -11 : -25 + 3 * st, hx = -9 - 4 * st;
    const earA = pose === "hop" ? -1.05 + 0.25 * (1 - st) : pose === "swim" ? -1.25 : pose === "nibble" ? -0.6 : -0.3 + (o.ear || 0) * 0.6;
    // (Matthew: "why does the shadow not stay on the ground?") the shadow on the ground under her (o.gy), smaller and fainter the higher she is
    if (pose !== "swim" && pose !== "climb") { const gy = o.gy ?? y, up = Math.max(0, (gy - y) / s), q = Math.max(0.25, 1 - up / 4);
      c.fillStyle = `rgba(0,0,0,${(0.2 * q).toFixed(3)})`; c.beginPath(); c.ellipse(x, gy + 0.5 * s / 40 * k, (20 + 4 * st) * q * s / 40 * k, 3 * q * s / 40 * k, 0, 0, 7); c.fill(); }
    c.save(); c.translate(x, y); c.scale(f * s / 40 * k, s / 40 * k);
    // (0.0.106; Matthew: "it's not a jump, it's climbing up the implied earth wall, using its claws"; "with a rider, I think it
    // turns sideways (rider sticking out left or right), and moving its limbs like a crawl") climbing: upright, her belly to the
    // earth she faces, her paws and hind feet on it, each pair reaching and pulling in turn as she goes (o.t, how far she has climbed)
    if (pose === "climb") { c.translate(0, -16); c.rotate(-Math.PI / 2); c.translate(0, 16); }
    c.rotate(lean);
    const ear = (dx, col, a, inner) => { const bx = headX - 3 + dx, by = headY - 5, cx = bx + Math.sin(a) * 10, cy = by - Math.cos(a) * 10; E(cx, cy, 3.4, 11, col, a); if (inner) E(cx + Math.sin(a) * 0.6, cy + 0.6, 1.5, 8, "#e6a49c", a); };
    // (Matthew: "the rabbit hopping animation should show the hind feet, in at least one frame, right?") In a hop, each hind leg
    // from the haunch to the hock, and the long hind foot from it: pushing off behind her, back and down; trailing out behind in
    // the air; swinging forward under her belly to land (a rabbit's hind feet come down ahead of its front paws)
    const foot = (dx, col, ph = 0) => { if (pose === "hop") { const tt = Math.max(0, Math.min(1, t + ph)), th = (tt < 0.6 ? 150 + 30 * tt / 0.6 : 180 - (tt - 0.6) / 0.4 * 165) * Math.PI / 180;
        const kx = hx - 4 + dx + (tt > 0.6 ? 14 * (tt - 0.6) / 0.4 : 0), ky = -5 + (tt > 0.6 ? -2 * (tt - 0.6) / 0.4 : 0);
        c.strokeStyle = col; c.lineWidth = 6.5; c.lineCap = "round"; c.beginPath(); c.moveTo(hx + 1 + dx, -11); c.lineTo(kx, ky); c.stroke(); c.lineCap = "butt";
        E(kx + Math.cos(th) * 6.5, ky + Math.sin(th) * 6.5, 7.5, 2.9, col, th); E(kx + Math.cos(th) * 12.5, ky + Math.sin(th) * 12.5, 2.4, 2.2, col); }
      else if (pose === "swim") { c.save(); c.translate(hx + dx, -6); c.rotate(0.6 + 0.4 * Math.sin(o.now / 120)); E(-9, 0, 10, 3, col); c.restore(); }
      else if (pose === "climb") E(hx + 3 + dx + 3.5 * Math.sin(t + (dx ? 0 : Math.PI)), 0.5, 9, 3, col, 0.1);
      else E(hx + 3 + dx, -2.6, 10, 3, col); };
    const paw = (dx, col) => { if (pose === "hop") { const px = t < 0.35 ? 12 : t < 0.7 ? 24 : 22, py = t < 0.35 ? -7 : t < 0.7 ? -10 : -2.5; E(px + dx, py, 5, 2.4, col, t < 0.35 ? 0.5 : t < 0.7 ? -0.4 : 0.1); } else if (pose === "climb") { const r = Math.sin(t + (dx > 0 ? Math.PI : 0)); E(19 + dx * 0.6 + 4.5 * r, -3 + dx * 0.4, 5.2, 2.4, col, -0.15); E(23 + dx * 0.6 + 4.5 * r, -1.2 + dx * 0.4, 1.2, 1, "#f5efe4"); } else if (pose === "swim") E(17 + dx, -5 + 2 * Math.sin(o.now / 120 + dx), 4.5, 2.2, col, 0.4); else E(14 + dx, -2, 4, 2.4, col); };
    ear(-2.5, dark, earA - 0.2, false);
    foot(3, dark, 0.06); paw(-2, dark);
    // (the tail, the haunch, the back, the chest, the neck and the head: in the booklet's line drawing, outlined as one shape, all
    // their outlines first and then all their insides over them, so that only the rabbit's own edge shows, not each part's)
    const body = [[hx - 13.5 + 2 * st, -15, 5.6, 5.2, "#fbfaf6", 0], [hx, -12, 15, 12, fur, 0], [2, -15, 18, 11, fur, -0.12 - 0.1 * st], [12 + 3 * st, -17, 9, 10, fur, 0],
      [headX - 4, headY + 4, 7, 7, fur, 0], [headX, headY, 9.5, 8, fur, pose === "nibble" ? 0.5 : -0.15]], R = c.real;
    if (R) { const m = R.getTransform(), w = 2 * c.lw / (Math.hypot(m.a, m.b) || 1); R.save(); R.strokeStyle = "#111"; R.lineWidth = w; for (const b of body) { R.beginPath(); R.ellipse(b[0], b[1], b[2], b[3], b[5], 0, 7); R.stroke(); }
      R.fillStyle = "#fff"; for (const b of body) { R.beginPath(); R.ellipse(b[0], b[1], b[2], b[3], b[5], 0, 7); R.fill(); } R.restore(); }
    else { for (const b of body.slice(0, 4)) E(...b); E(hx + 2, -16, 9, 6, "rgba(255,255,255,0.08)", -0.3); E(4, -7.5, 13, 4.6, belly, -0.05); }
    c.strokeStyle = "rgba(60,40,25,0.25)"; c.lineWidth = 0.8; c.beginPath(); c.arc(hx + 2, -11, 9, -2.2, -0.6); c.stroke();   // (the haunch's line)
    foot(0, fur); paw(2, belly);
    if (!R) { E(...body[4]); E(...body[5]); }
    E(headX + 6, headY + 3, 4.5, 3.6, belly); E(headX + 9.4, headY + 1.6, 1.4, 1.1, "#d77a86");
    E(headX + 2, headY - 2, 2.3, 2.5, "#1b120c"); E(headX + 2.7, headY - 2.8, 0.8, 0.8, "#fff");
    c.strokeStyle = "rgba(70,50,35,0.55)"; c.lineWidth = 0.45; c.beginPath(); for (const a of [-0.25, 0, 0.25]) { c.moveTo(headX + 8, headY + 3); c.lineTo(headX + 8 + Math.cos(a) * 9, headY + 3 + Math.sin(a) * 6); } c.stroke();
    ear(0.5, fur, earA, true);
    if (o.saddle) {
      c.fillStyle = "#b91c1c"; c.beginPath(); c.moveTo(-12, -24); c.quadraticCurveTo(0, -30, 11, -25); c.lineTo(10, -17); c.quadraticCurveTo(0, -19, -11, -16); c.closePath(); c.fill();   // (the blanket)
      c.fillStyle = "#facc15"; for (let i = 0; i < 6; i++) c.fillRect(-10 + i * 3.8, -17.5 + Math.abs(i - 2.5) * 0.3, 1.6, 2.4);
      c.strokeStyle = "#4a2e18"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(1, -22); c.lineTo(2, -4); c.stroke();   // (the girth)
      c.fillStyle = "#7a4a26"; c.beginPath(); c.moveTo(-9, -27); c.quadraticCurveTo(-10, -32, -6.5, -32); c.quadraticCurveTo(0, -27.5, 6, -29.5); c.quadraticCurveTo(9.5, -33, 10, -28); c.quadraticCurveTo(1, -22.5, -9, -27); c.fill();   // (the saddle, its cantle and pommel)
      c.fillStyle = "rgba(255,230,190,0.25)"; c.beginPath(); c.ellipse(-1, -28.5, 5, 1.2, -0.05, 0, 7); c.fill();
      c.strokeStyle = "#3a2414"; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, -25); c.lineTo(-2.5, -13); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.moveTo(-5.5, -12.5); c.lineTo(0.5, -12.5); c.stroke();   // (the stirrup)
      c.strokeStyle = "#4a2e18"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(headX + 7.5, headY + 3.5); c.lineTo(headX - 2, headY - 5); c.moveTo(headX + 7.5, headY + 3.5); c.lineTo(headX - 4, headY + 5); c.stroke();   // (the bridle)
      E(headX + 7.5, headY + 3.5, 1.3, 1.3, "#d1d5db");
      if (!o.rider) { c.strokeStyle = "#4a2e18"; c.lineWidth = 1; c.beginPath(); c.moveTo(headX + 7.5, headY + 3.5); c.quadraticCurveTo(headX - 2, headY + 12, 8, -28); c.stroke(); } }
    if (o.pack) { c.fillStyle = "#3f6212"; c.beginPath(); c.roundRect(hx - 6, -27, 10, 9, 2.5); c.fill(); c.fillStyle = "#65a30d"; c.fillRect(hx - 5, -24, 8, 2.4);
      c.strokeStyle = "#d8c49a"; c.lineWidth = 1.4; c.beginPath(); c.arc(hx - 1, -30, 3, 0, 7); c.stroke(); }
    if (o.kit) { c.fillStyle = "#facc15"; c.beginPath(); c.roundRect(hx - 7, -29, 6, 11, 3); c.fill(); c.fillStyle = "#a16207"; c.fillRect(hx - 5.5, -31, 3, 2.4);   // (her little tank)
      c.strokeStyle = "#0f172a"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(headX - 6, headY - 3); c.lineTo(headX + 1, headY - 3); c.stroke();
      E(headX + 2.2, headY - 2.2, 3.6, 3.6, "rgba(186,230,253,0.55)"); c.strokeStyle = "#0284c7"; c.lineWidth = 1.3; c.beginPath(); c.arc(headX + 2.2, headY - 2.2, 3.6, 0, 7); c.stroke();
      c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.lineCap = "round"; c.beginPath(); c.moveTo(headX + 7, headY + 4); c.quadraticCurveTo(headX + 3, headY + 6, headX - 1, headY - 9); c.lineTo(headX - 1, headY - 15); c.stroke(); c.lineCap = "butt"; }
    c.restore();
    return [x + f * (headX + 7.5) * s / 40 * k, y + (headY + 3.5) * s / 40 * k];
  }
  // (^ticket(908), 0.0.203: where each wild rabbit is, the page's; drawn in JavaScript (drawRabbit) or in Hazel (world/draw/Rabbits.hz))
  // (^ticket(921): moved out of draw() as it was, so ^report(76)'s pictures can draw the beavers alone) where each beaver in view
  // is, its height eased toward the river's or the land's
  function beaversPlaced(c0, c1, s) {
    const bs = []; for (const B of S.beavers) { const c = Math.floor(B.px), R = riverAt(c + 0.5), y = R ? R.level + 0.35 : landY(Math.max(0, Math.min(WW - 1, c))); B.py = B.py ? B.py + (y - B.py) * 0.25 : y; if (c < c0 - 3 || c > c1 + 3) continue; bs.push({ B, x: (B.px + 0.5) * s, y: B.py * s, swim: !!R }); }
    return bs;
  }
  function drawBunnies(c0, c1, now) {
    const s = T, out = [];
    for (const b of S.bunnies || []) { if (b.x < c0 - 2 || b.x > c1 + 2) continue; const H = b.hop;
      const y = H ? H.y0 + (H.y1 - H.y0) * Math.min(1, H.t) - Math.sin(Math.PI * Math.min(1, H.t)) * H.h : landY(Math.max(0, Math.min(WW - 1, Math.floor(b.x))));
      const gy = H ? H.y0 + (H.y1 - H.y0) * Math.min(1, H.t) : y;
      out.push({ x: b.x * s, y: y * s, o: { face: b.face, k: 0.78, pose: H ? "hop" : b.nib > 0 ? "nibble" : "sit", t: H ? Math.min(1, H.t) : 0, fur: b.fur, ear: b.ear, gy: gy * s, now } }); }
    rabbitsLayer(out);
  }
  // (0.0.122; Matthew: "clover disappears when we dismount") Clover waiting, where you left her, drawn with the gnome, after the
  // ground: she was drawn with the wild rabbits, before the great trees, the ground and the back walls of tunnels dug, so that,
  // left in a tunnel or by a great tree, she was painted over (ridden, she is drawn with the gnome, and was seen)
  function drawClover(c0, c1, now) {
    const s = T, M = S.mount;
    if (M && !S.ride.on && M.x / 1000 > c0 - 2 && M.x / 1000 < c1 + 2) { const J = M.hop, x = M.x / 1000 * s, y = (M.y / 1000 - (J ? Math.sin(Math.PI * J.t) * 0.45 : 0)) * s;   // (0.0.124: in a hop, up along its arc)
      rabbitsLayer([{ x, y, o: { face: M.face, k: 1.15, pose: J ? "hop" : M.nib > 0 ? "nibble" : "sit", t: J ? J.t : 0, gy: M.y / 1000 * s, saddle: true, fur: RABBIT_FUR[0], ear: M.ear, now } }]);   // (^ticket(908), 0.0.203: in JavaScript or in Hazel)
      if (nearClover() && !LINE) { const word = M.tame ? "🐇 R: ride Clover" : S.carrots > 0 ? "🥕 R: give Clover a carrot" : "🐇 Clover would like a carrot 🥕";
        ctx.font = `bold ${Math.round(0.34 * s)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const tw = ctx.measureText(word).width, ly = y - 1.75 * s;
        ctx.fillStyle = "rgba(30,20,8,0.72)"; ctx.beginPath(); ctx.roundRect(x - tw / 2 - s * 0.16, ly - s * 0.24, tw + s * 0.32, s * 0.48, s * 0.16); ctx.fill();
        ctx.fillStyle = "#fff8d0"; ctx.fillText(word, x, ly); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; } }
  }
  // (the gnome riding: Clover under it, in her pose, the gnome sitting the saddle, the reins from its hands to her mouth; ducking
  // under a low roof)
  function drawRider(g, now) {
    const s = T, gx = g.x / 1000, lp = ladderPush(gx, g.y / 1000, g.climb), x = (gx + lp) * s, y = g.y / 1000 * s, wet = g.swim || g.under, moving = Math.abs(g.vx) > 10;
    const fc = Math.floor(gx); let fr = Math.ceil(g.y / 1000 - 0.001); while (fr < g.y / 1000 + 14 && !floorAt(fc, fr) && !(inside(fc, fr) && wat[at(fc, fr)] >= 0.5)) fr++;   // (the ground, or the water, under her)
    // (in dug earth she can climb any way, but along a tunnel's floor she hops as ever: climbing, she is on the wall, with nothing under her)
    const onFloor = fr * 1000 - g.y < 80 && floorAt(fc, fr);
    const pose = g.climb && !onFloor && !wet ? "climb" : wet ? "swim" : (!g.ground && !g.climb) || moving ? "hop" : "sit";
    const t = pose === "climb" ? g.y / 1000 * 9 : !g.ground && !g.climb && !wet ? Math.max(0, Math.min(1, 0.5 + g.vy / 400)) : moving ? 0.95 : 0;
    const low = (() => { const c = Math.floor(gx), r = Math.floor((g.y - 1) / 1000) - 1; return inside(c, r) && mat[at(c, r)] !== AIR; })();
    const o = { face: g.face, k: 1.15, pose, t, saddle: true, rider: true, kit: g.gear, pack: g.climbPack || kitHas(g, "climber"), fur: RABBIT_FUR[0], gy: fr * s, now };
    const climb = pose === "climb", lean = climb ? -Math.PI / 2 : (low ? 0.9 : 0) + (pose === "hop" ? (t - 0.5) * 0.3 : 0);
    const ox = x - g.face * (climb ? 0.76 : 0.05) * s, oy = y - (climb ? 0.46 : low ? 0.78 : 1.08) * s;
    { const a = g.face * lean; HEADTOP.x = (ox + 0.83 * s * Math.sin(a)) / s; HEADTOP.y = Math.min(oy - 0.83 * s * Math.cos(a), oy - 0.4 * s) / s; }   // (0.0.138: the top of the rider, cap or shoulder, for the gem finder)
    const ha = g.face * lean, hx0 = 0.24 * s * g.face, hy0 = -0.08 * s, hx = ox + hx0 * Math.cos(ha) - hy0 * Math.sin(ha), hy = oy + hx0 * Math.sin(ha) + hy0 * Math.cos(ha);
    // (^ticket(908), 0.0.208: Clover, the rider over her and the reins, in JavaScript or in Hazel (world/draw/Rabbits.hz))
    riderLayer({ x, y, hx, hy, o }, () => { ctx.save(); ctx.translate(ox, oy); ctx.rotate(g.face * lean); gnomeProfile(ctx, 0, 0, s * 0.98, g.face, false, true, 0, now, g.gear, { ride: true }); ctx.restore(); });
  }
  function drawWild(s, now, c0, c1, r0, r1) { wildLayer(s, now, c0, c1, r0, r1); }
  // ---- wild: begin (^ticket(908), 0.0.200: node/wild-check.mjs reads the page's wild from here to its end, with drawFrog and drawBug)
  // The frogs on land, the birds, the bugs: the all-JavaScript app's, the baseline the frogs and bugs in Hazel (world/draw/Wild.hz)
  // are measured against
  const birdsLayerJS = (s, now, c0, c1, r0, r1) => { const vis = (x, y) => x > c0 - 1 && x < c1 + 2 && y > r0 - 2 && y < r1 + 2;
    for (const b of S.birds) if (vis(b.x, b.kind === "duck" || b.kind === "swan" ? b.R.level : b.y)) drawBird(b, s, now); };
  function wildLayerJS(s, now, c0, c1, r0, r1) {
    if (!S.birds) return; const vis = (x, y) => x > c0 - 1 && x < c1 + 2 && y > r0 - 2 && y < r1 + 2;
    for (const f of S.frogs) if (f.mode !== "swim" && vis(f.x, f.y)) drawFrog(f, s, now);
    birdsLayer(s, now, c0, c1, r0, r1);
    for (const b of S.bugs) if (vis(b.x, b.y)) drawBug(b, s, now);
  }
  // (Matthew, of the creatures: "Let's do this next, within our limits for 5 hour and week") The frogs and bugs in Hazel
  // (world/draw/Wild.hz), handed over each frame as fresh records; a jumping frog's lean worked out here, with Math.atan2, which
  // Hazel has not got. Hazel writes the frogs, says where they end (at[1]), then the bugs; the birds, still the page's, drawn
  // between. Chosen in ⚙️ Hazel/JS Balance, or ?wild=act|js; kept on this device
  const FLY_KIND = { monarch: 0, brimstone: 1, white: 2, blue: 3 };
  const WDH = { mode: ["act", "js"].includes(Q.get("wild")) ? Q.get("wild") : kept("wild", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 13), at: new Int32Array(2), cols: new Map(), calls: 0, building: false };
  async function wildBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!WDH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Wild.hz?v=" + Date.now())]); WDH.src = { pre, mod }; } }
    catch (e) { WDH.err = String(e && e.message || e); return { ok: false, err: WDH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(WDH.src.pre, WDH.src.mod), modules: [{ name: "Wild", text: WDH.src.mod }], tail: "Wild.paint" }); }
    catch (e) { WDH.err = String(e && e.message || e); return { ok: false, err: WDH.err }; }
    WDH.ms = TNOW() - t0; WDH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!WDH.fn) WDH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!WDH.fn, compiled: !!(J && J.compiled), ms: Math.round(WDH.ms), err: WDH.err };
  }
  const frogLean = f => { if (f.mode !== "jump") return 0; const J = f.jump; return Math.atan2((J.y1 - J.y0) - Math.cos(Math.PI * Math.min(1, J.t)) * Math.PI * J.h, Math.abs(J.x1 - J.x0) + 0.01) * 0.6; };
  function wildPaintCall(s, now, c0, c1, r0, r1) {
    const col = c => { let k = WDH.cols.get(c); if (k === undefined) { k = parseInt(c.slice(1), 16); WDH.cols.set(c, k); } return k; };
    const fs = S.frogs.map(f => ({ x: f.x, y: f.y, face: f.face, mode: f.mode === "jump" ? 1 : f.mode === "swim" ? 2 : 0, lean: frogLean(f), croak: f.croak, tongue: f.tongue, tx: f.tx ?? 0, ty: f.ty ?? 0 }));
    const bs = S.bugs.map(b => ({ kind: b.kind === "dragon" ? 0 : b.kind === "bee" ? 1 : 2, x: b.x, y: b.y, face: b.face || 1, id: b.id, col: b.kind === "dragon" ? col(b.col) : FLY_KIND[b.col] || 0, rest: b.rest || 0, gone: !!b.gone }));
    const need = 256 + fs.length * 400 + bs.length * 200; if (WDH.buf.length < need) WDH.buf = new Float32Array(need * 2);
    WDH.at[0] = 0; WDH.at[1] = 0; WDH.fn({ s, c0, c1, r0, r1, now, frame: S.frame, pi: Math.PI }, fs, bs, WDH.buf, WDH.at); WDH.calls++;
    return WDH.at[0];
  }
  function wildLayer(s, now, c0, c1, r0, r1, mode = WDH.mode) {
    if (mode === "js" || !WDH.fn || !S.birds) { wildLayerJS(s, now, c0, c1, r0, r1); return; }
    const n = wildPaintCall(s, now, c0, c1, r0, r1), split = WDH.at[1];
    replayCalls(WDH.buf, split);
    birdsLayer(s, now, c0, c1, r0, r1);
    replayCalls(WDH.buf, n, split);
  }
  // (Matthew, of the creatures) The birds in Hazel (world/draw/Birds.hz): drawn between the frogs and the bugs, whichever draws
  // those; handed over each frame as fresh records. Chosen in ⚙️ Hazel/JS Balance, or ?birds=act|js; kept on this device
  const BIRD_KIND = { sparrow: 0, robin: 1, jay: 2, hawk: 3, goose: 4, gull: 5, duck: 6, swan: 7 };
  const BDH = { mode: ["act", "js", "call", "callh"].includes(Q.get("birds")) ? Q.get("birds") : kept("birds", "js") === "act" ? "act" : "js", fn: null, fnCall: null, fnCallH: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 14), at: new Int32Array(1), calls: 0, building: false };
  async function birdsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!BDH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Birds.hz?v=" + Date.now())]); BDH.src = { pre, mod }; } }
    catch (e) { BDH.err = String(e && e.message || e); return { ok: false, err: BDH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(BDH.src.pre, BDH.src.mod), modules: [{ name: "Birds", text: BDH.src.mod }], tail: "Birds.paint" }); }
    catch (e) { BDH.err = String(e && e.message || e); return { ok: false, err: BDH.err }; }
    BDH.ms = TNOW() - t0; BDH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!BDH.fn) BDH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!BDH.fn, compiled: !!(J && J.compiled), ms: Math.round(BDH.ms), err: BDH.err };
  }
  // (^ticket(919), trial) the birds drawn by Hazel calling the canvas itself (world/draw/BirdsCall.hz, made from Birds.hz by
  // world/draw/make_call.py; Hazel's call, on the library ?libat=trial/908-call): ?birds=call; no buffer, no replay
  async function birdsCallBuild(mod0 = "BirdsCall") {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    let pre, mod; try { [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text(`draw/${mod0}.hz?v=` + Date.now())]); }
    catch (e) { return { ok: false, err: String(e && e.message || e) }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(pre, mod), modules: [{ name: mod0, text: mod }], tail: mod0 + ".paint" }); }
    catch (e) { return { ok: false, err: String(e && e.message || e) }; }
    const fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (mod0 === "BirdsCallH") BDH.fnCallH = fn; else BDH.fnCall = fn;
    return { ok: !!fn, compiled: !!(J && J.compiled), ms: Math.round(TNOW() - t0), err: fn ? "" : ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built" };
  }
  function birdsCall(s, now, c0, c1, r0, r1, direct = false) {
    const bs = []; for (const b of S.birds) { const kind = BIRD_KIND[b.kind]; if (kind === undefined) continue; const water = kind >= 6;
      bs.push({ kind, x: b.x, y: water ? 0 : b.y, face: b.face, mode: b.mode === "fly" ? 1 : b.mode === "soar" ? 2 : 0, id: b.id, hops: !!b.hop, hop: b.hop ? b.hop.t : 0, peck: b.peck > 0,
        tilt: b.mode === "fly" ? b.fly.y1 - b.fly.y0 : 0, level: water ? b.R.level : 0, hen: !!b.hen, dab: b.dab > 0, flap: 0 }); }
    const view = { s, c0, c1, r0, r1, now, wind: S.windNow || 0, pi: Math.PI };
    if (direct === "h") { ctx.hzRgb = rgbText; ctx.hzRgba = rgbaText; BDH.fnCallH(view, bs, ctx, BDH.at); BDH.calls++; return 0; }   // (^ticket(922), an experiment: the colour's text the replay's own)
    if (direct) { BDH.fnCall(view, bs, ctx, BDH.at); BDH.calls++; return 0; }
    const need = 256 + bs.length * 900; if (BDH.buf.length < need) BDH.buf = new Float32Array(need * 2);
    BDH.at[0] = 0; BDH.fn(view, bs, BDH.buf, BDH.at); BDH.calls++;
    return BDH.at[0];
  }
  function birdsLayer(s, now, c0, c1, r0, r1, mode = BDH.mode) {
    if (mode === "call" && BDH.fnCall) { birdsCall(s, now, c0, c1, r0, r1, true); return; }
    if (mode === "callh" && BDH.fnCallH) { birdsCall(s, now, c0, c1, r0, r1, "h"); return; }
    if (mode === "js" || !BDH.fn) { birdsLayerJS(s, now, c0, c1, r0, r1); return; }
    const n = birdsCall(s, now, c0, c1, r0, r1); replayCalls(BDH.buf, n);
  }
  // (0.0.208) A flock up in the sky (skyBirds has them, a goose or a gull each, in the view's pixels, with their wings' beat):
  // in JavaScript, or in Hazel (world/draw/Birds.hz) with the birds
  function skyBirdsLayerJS(list, kind, s, now) { const K = BIRD[kind], u = s * K.L * 3.2;   // (half the size of the birds by the ground: up there, further off)
    for (const b of list) { ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.face, 1); birdBody(ctx, u, K, b.flap, false, now, 0); ctx.restore(); } }
  function skyBirdsLayer(list, kind, s, now, mode = BDH.mode) {
    const direct = mode === "call" && BDH.fnCall;
    if (!direct && (mode === "js" || !BDH.fn)) { skyBirdsLayerJS(list, kind, s, now); return; } if (!list.length) return;
    const k = BIRD_KIND[kind], bs = list.map(b => ({ kind: k, x: b.x, y: b.y, face: b.face, mode: 3, id: 0, hops: false, hop: 0, peck: false, tilt: 0, level: 0, hen: false, dab: false, flap: b.flap }));
    if (direct) { BDH.fnCall({ s, c0: 0, c1: 0, r0: 0, r1: 0, now, wind: S.windNow || 0, pi: Math.PI }, bs, ctx, BDH.at); BDH.calls++; return; }
    const need = 256 + bs.length * 900; if (BDH.buf.length < need) BDH.buf = new Float32Array(need * 2);
    BDH.at[0] = 0; BDH.fn({ s, c0: 0, c1: 0, r0: 0, r1: 0, now, wind: S.windNow || 0, pi: Math.PI }, bs, BDH.buf, BDH.at); BDH.calls++;
    replayCalls(BDH.buf, BDH.at[0]);
  }
  // ---- wild: end
  // a tree house (one of the sixteen styles, World.styles), its floor at y, its middle at x
  // (Matthew: "tree houses should have interiors, and a way to go inside of them"; "no inside of tree houses?") Walking in
  // through its door, the gnome is inside: the house's front fades away, as a tree's does, and there is its room, paneled,
  // its window lit, a lamp, and its things (World.furnish), the kind of room its style says
  const HOUSE_ROOM = [10, 2, 12, 4, 1, 6, 11, 5, 2, 1, 4, 10, 5, 1, 12, 2];
  const insideHouse = H0 => { const g = S.g; return !!g && !H0.small && Math.abs(g.x / 1000 - (H0.x + 0.5)) < 1.8 && Math.abs(g.y / 1000 - H0.row) < 0.35; };
  // (2026-12-01: a house's room drawn by Hazel when the things are, Things.hz's room, its things with it)
  function drawRoom(H0, x, y) {
    if (!thingsHz()) { drawRoomJS(H0, x, y); return; }
    const st = S.styles[H0.style % S.styles.length];
    for (;;) { ITH.at[0] = 0; try { ITH.fn.room(T, S.frame, x, y, H0.x, st ? st.walls : 0xc9a26b, st ? st.roofc : 0x9f1239, H0.things || [], ITH.buf, ITH.at); }
      catch (e) { if (e && e.$invalid === "IndexOutOfBounds" && ITH.buf.length < 1 << 22) { ITH.buf = new Float32Array(ITH.buf.length * 2); continue; } throw e; } break; }
    ITH.calls++; replayCalls(ITH.buf, ITH.at[0]);
  }
  function drawRoomJS(H0, x, y) {
    const c = ctx, s = T, st = S.styles[H0.style % S.styles.length], wall = st ? hexOf(st.walls) : "#c9a26b", w = 3.8 * s, L = x - w / 2, top = y - 2.5 * s, r = seededR(H0.x * 5 + 3);
    const box = (col, bx, by, bw, bh, rr = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(bx, by, bw, bh, rr); c.fill(); }, lw = v => Math.max(1, v * s);
    const paper = mixHex(wall, "#f5ead2", 0.45), wains = mixHex(wall, "#3a2412", 0.55), rug = st ? hexOf(st.roofc) : "#9f1239";
    // (the walls: papered above, sprigs on the paper, paneled below a rail; the ceiling's beam, herbs drying from it)
    box(paper, L, top, w, 2.5 * s); c.fillStyle = mixHex(paper, "#000000", 0.12);
    for (let j = 0; j < 9; j++) for (let k = 0; k < 4; k++) { const px = L + (j + (k % 2) * 0.5) * w / 9 + 0.1 * s, py = top + 0.45 * s + k * 0.33 * s; c.beginPath(); c.arc(px, py, 0.035 * s, 0, 7); c.fill(); c.fillRect(px - lw(0.01), py, lw(0.02), 0.08 * s); }
    box(wains, L, y - 0.9 * s, w, 0.9 * s); c.fillStyle = "rgba(0,0,0,0.18)"; for (let k = 0; k < 6; k++) { c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = lw(0.02); c.strokeRect(L + 0.1 * s + k * w / 6, y - 0.78 * s, w / 6 - 0.2 * s, 0.6 * s); }
    box(mixHex(wains, "#000000", 0.25), L, y - 0.95 * s, w, 0.08 * s);
    const gr0 = c.createLinearGradient(0, y - 0.12 * s, 0, y); gr0.addColorStop(0, "#8a5a32"); gr0.addColorStop(1, "#5e3c1e"); c.fillStyle = gr0; c.fillRect(L, y - 0.12 * s, w, 0.12 * s);
    c.fillStyle = "rgba(0,0,0,0.25)"; for (let k = 1; k < 9; k++) c.fillRect(L + k * w / 9 + (k % 2) * 0.1 * s, y - 0.12 * s, lw(0.02), 0.12 * s);
    box("#5a3a1e", L, top, w, 0.16 * s); c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(L, top + 0.12 * s, w, 0.03 * s);
    for (let k = 0; k < 3; k++) { const hx = L + (0.55 + k * 0.32) * s; c.strokeStyle = "#7a5a30"; c.lineWidth = lw(0.02); c.beginPath(); c.moveTo(hx, top + 0.16 * s); c.lineTo(hx, top + 0.3 * s); c.stroke();
      c.fillStyle = ["#5f7f3a", "#7a5aa0", "#8a9a4a"][k]; c.beginPath(); c.moveTo(hx - 0.08 * s, top + 0.3 * s); c.lineTo(hx + 0.08 * s, top + 0.3 * s); c.lineTo(hx + 0.03 * s, top + 0.62 * s); c.lineTo(hx - 0.03 * s, top + 0.62 * s); c.fill(); }
    // (a picture on the wall: a hill under the sky, in a gilt frame)
    { const px = L + 0.45 * s, py = top + 0.75 * s; box("#b8860b", px - 0.04 * s, py - 0.04 * s, 0.68 * s, 0.5 * s, 0.03 * s); box("#9fd0ee", px, py, 0.6 * s, 0.42 * s);
      c.fillStyle = "#5a9a3a"; c.beginPath(); c.moveTo(px, py + 0.42 * s); c.quadraticCurveTo(px + 0.25 * s, py + 0.1 * s, px + 0.6 * s, py + 0.3 * s); c.lineTo(px + 0.6 * s, py + 0.42 * s); c.fill();
      c.fillStyle = "#f2c12e"; c.beginPath(); c.arc(px + 0.45 * s, py + 0.12 * s, 0.05 * s, 0, 7); c.fill(); }
    // (the window, the sky and a leafy branch through it, curtains tied back)
    { const wx = x + 0.9 * s, wy = y - 1.9 * s, ww = 0.6 * s; box("#5e3d22", wx - 0.06 * s, wy - 0.06 * s, ww + 0.12 * s, ww + 0.12 * s, 0.02 * s);
      const gw = c.createLinearGradient(0, wy, 0, wy + ww); gw.addColorStop(0, "#8cc4ec"); gw.addColorStop(1, "#cfe8f7"); c.fillStyle = gw; c.fillRect(wx, wy, ww, ww);
      c.fillStyle = "#4f8a3a"; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(wx + (0.1 + 0.15 * k) * s, wy + (0.12 + 0.06 * (k % 2)) * s, 0.09 * s, 0.05 * s, 0.4, 0, 7); c.fill(); }
      c.fillStyle = "#5e3d22"; c.fillRect(wx + ww / 2 - lw(0.015), wy, lw(0.03), ww); c.fillRect(wx, wy + ww / 2 - lw(0.015), ww, lw(0.03));
      const cur = CURTAIN[Math.floor(r(1) * CURTAIN.length)]; for (const e of [0, 1]) { c.fillStyle = cur; c.beginPath(); const ex = e ? wx + ww + 0.08 * s : wx - 0.08 * s, ix = e ? wx + ww - 0.1 * s : wx + 0.1 * s;
        c.moveTo(ex, wy - 0.1 * s); c.lineTo(ix, wy - 0.1 * s); c.quadraticCurveTo(e ? ex - 0.02 * s : ex + 0.02 * s, wy + 0.35 * s, ex, wy + ww + 0.12 * s); c.closePath(); c.fill(); }
      box("#5e3d22", wx - 0.15 * s, wy - 0.14 * s, ww + 0.3 * s, 0.05 * s); box("#5e3d22", wx - 0.1 * s, wy + ww + 0.04 * s, ww + 0.2 * s, 0.06 * s); }
    // (a rug on the boards)
    c.fillStyle = rug; c.beginPath(); c.ellipse(x - 0.2 * s, y - 0.06 * s, 1.15 * s, 0.09 * s, 0, 0, 7); c.fill(); c.strokeStyle = "rgba(255,240,200,0.5)"; c.lineWidth = lw(0.02); c.beginPath(); c.ellipse(x - 0.2 * s, y - 0.06 * s, 0.9 * s, 0.06 * s, 0, 0, 7); c.stroke();
    c.save(); c.beginPath(); c.rect(L, top, w, 2.5 * s); c.clip();
    for (const t of H0.things || []) drawThing(t.kind, L - 0.1 * s + t.at / 10 * s, y, t.w / 10 * s);
    c.restore();
    // (the lamp hanging from the beam, its warm light flickering on the room)
    const fl = 0.5 + 0.5 * Math.sin(S.frame / 6 + H0.x) * Math.sin(S.frame / 3.7), lx = x, ly = top + 0.55 * s;
    c.strokeStyle = "#333"; c.lineWidth = lw(0.025); c.beginPath(); c.moveTo(lx, top + 0.16 * s); c.lineTo(lx, ly - 0.08 * s); c.stroke(); box("#2a2a2a", lx - 0.1 * s, ly - 0.1 * s, 0.2 * s, 0.04 * s); box("#fde68a", lx - 0.07 * s, ly - 0.06 * s, 0.14 * s, 0.18 * s, 0.03 * s); box("#2a2a2a", lx - 0.09 * s, ly + 0.12 * s, 0.18 * s, 0.03 * s);
    const gl = c.createRadialGradient(lx, ly, 0, lx, ly, 2.4 * s); gl.addColorStop(0, `rgba(255,214,140,${(0.24 + 0.06 * fl).toFixed(3)})`); gl.addColorStop(1, "rgba(255,214,140,0)"); c.fillStyle = gl; c.fillRect(L, top, w, 2.5 * s);
    const gs = c.createLinearGradient(L, 0, L + w, 0); gs.addColorStop(0, "rgba(0,0,0,0.25)"); gs.addColorStop(0.2, "rgba(0,0,0,0)"); gs.addColorStop(0.8, "rgba(0,0,0,0)"); gs.addColorStop(1, "rgba(0,0,0,0.25)"); c.fillStyle = gs; c.fillRect(L, top, w, 2.5 * s);
  }
  function drawHouse(H0, x, y) {
    const c = ctx, s = T, col = n => "#" + n.toString(16).padStart(6, "0");
    if (!H0.small) { H0.open = (H0.open || 0) + ((insideHouse(H0) ? 1 : 0) - (H0.open || 0)) * 0.15; if (H0.open > 0.02) drawRoom(H0, x, y); }
    if (H0.open > 0.02) c.globalAlpha = 1 - 0.9 * H0.open;
    drawHouseFront(H0, x, y); c.globalAlpha = 1;
  }
  // (Matthew: "add even more detail to each tree house --- polish") A tree house is painted once into a picture of its own
  // (as a tree is): its walls made as its style says (shingles course by course, boards and battens, logs with their cut
  // ends at the corners, half-timbering, stone, birch bark, plaster), the light from the east and the shadow under the eaves;
  // its door of planks on strap hinges, a stone step, a lantern; its windows framed, on sills, lit from inside, curtained, with
  // shutters (a heart cut in each) and boxes of flowers; its roof shingled course by course (scales on a cap or a dome, a
  // mushroom's gills under it, layered straw for thatch), barge boards and a finial, moss on the old ones; a stone chimney with
  // its pot; a gutter and its downspout, into a rain barrel (the rain kept, as the village keeps it); and its one thing more,
  // in the same detail. Over the picture, each frame: the lantern's flame, the sign swinging in the wind, the bees, the
  // weathercock turning, and the smoke from the chimney (S.smoke)
  const hexOf = n => "#" + n.toString(16).padStart(6, "0");
  const CURTAIN = ["#b91c1c", "#1d4ed8", "#15803d", "#a16207", "#7e22ce", "#c2410c", "#0f766e", "#be185d"];
  const SHUTTER = ["#2f5d3a", "#7f1d1d", "#1e3a5f", "#5b4636", "#3f5f2a", "#6b2f5a"];
  const BLOOM = ["#e53935", "#f2c12e", "#e85d75", "#fafafa", "#8e5bd8", "#f08a24"];
  function houseGeom(st) {
    const w = 3.8, hw = w / 2, top0 = -2.5, ov = 0.45, R = st.roof, M = st.more;
    const roofAt = dx => { const a = Math.abs(dx);
      if (R === 0) return top0 - 1.2 * Math.max(0, 1 - a / (hw + ov));
      if (R === 1) return top0 - 2 * Math.max(0, 1 - a / (hw + ov * 0.6));
      if (R === 2) return top0 - 1.2 * Math.min(1, Math.max(0, (hw + ov - a) / (hw + ov - w * 0.2)));
      if (R === 3) return top0 + 0.2 - 2 * Math.max(0, 1 - (a / (hw + ov * 1.4)) ** 2);
      if (R === 4) return top0 + 0.1 - 1.3 * Math.max(0, 1 - (a / (hw + ov)) ** 2);
      if (R === 5) return top0 - 2.6 * Math.max(0, 1 - a / (hw + ov));
      if (R === 6) return top0 - Math.sqrt(Math.max(0, hw * hw - a * a));
      if (R === 7) return top0 - 0.2 - 0.9 * (dx + hw + ov) / (w + 2 * ov);
      return top0 + 0.3 - 1.35 * Math.max(0, 1 - (a / (hw + ov * 1.3)) ** 2); };
    const cx = M === 4 ? hw + 0.08 : (R === 7 || M === 7) ? -0.95 : 0.95, chim = [cx, roofAt(cx) - (M === 4 ? 0.9 : R === 6 || R === 3 ? 0.45 : 0.7)];
    return { w, hw, top0, ov, roofAt, chim, sign: M === 2 ? 1 : -1 };
  }
  function roofPath(g, R, L, w, top0, ov, s) {
    const x = L + w / 2; g.beginPath();
    if (R === 0) { g.moveTo(L - ov, top0); g.lineTo(x, top0 - 1.2 * s); g.lineTo(L + w + ov, top0); }
    else if (R === 1) { g.moveTo(L - ov * 0.6, top0); g.lineTo(x, top0 - 2 * s); g.lineTo(L + w + ov * 0.6, top0); }
    else if (R === 2) { g.moveTo(L - ov, top0); g.lineTo(L + w * 0.3, top0 - 1.2 * s); g.lineTo(L + w * 0.7, top0 - 1.2 * s); g.lineTo(L + w + ov, top0); }
    else if (R === 3) { g.moveTo(L - ov * 1.4, top0 + 0.2 * s); g.bezierCurveTo(L - ov, top0 - 2.4 * s, L + w + ov, top0 - 2.4 * s, L + w + ov * 1.4, top0 + 0.2 * s); }
    else if (R === 4) { g.moveTo(L - ov, top0 + 0.1 * s); g.bezierCurveTo(L - ov, top0 - 1.6 * s, L + w + ov, top0 - 1.6 * s, L + w + ov, top0 + 0.1 * s); }
    else if (R === 5) { g.moveTo(L - ov, top0); g.lineTo(x, top0 - 2.6 * s); g.lineTo(L + w + ov, top0); }
    else if (R === 6) { g.moveTo(L, top0); g.arc(x, top0, w / 2, Math.PI, 0); }
    else if (R === 7) { g.moveTo(L - ov, top0 - 0.2 * s); g.lineTo(L + w + ov, top0 - 1.1 * s); g.lineTo(L + w + ov, top0); g.lineTo(L - ov, top0); }
    else { g.moveTo(L - ov * 1.3, top0 + 0.3 * s); g.quadraticCurveTo(x, top0 - 2.4 * s, L + w + ov * 1.3, top0 + 0.3 * s); }
    g.closePath();
  }
  // ---- houses: begin (2026-12-01; Matthew: "let's go onward, towards 100% Hazel, via hazel-jit") The houses' kept pictures in
  // Hazel (draw/Houses.hz): paintHouse's and paintSmallHouse's calls written into a buffer and replayed into the picture the page
  // keeps (the sprite's own canvas), the same calls with the same numbers (node/houses-check.mjs, every house the styles make)
  const HSH = { mode: ["act", "js"].includes(Q.get("houses")) ? Q.get("houses") : kept("houses", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
    buf: new Float32Array(1 << 16), at: new Int32Array(1), calls: 0 };
  async function housesBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!HSH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Houses.hz?v=" + Date.now())]); HSH.src = { pre, mod }; } }
    catch (e) { HSH.err = String(e && e.message || e); return { ok: false, err: HSH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(HSH.src.pre, HSH.src.mod), modules: [{ name: "Houses", text: HSH.src.mod }], tail: "(paint = Houses.paint, small = Houses.small, front = Houses.front)" }); }
    catch (e) { HSH.err = String(e && e.message || e); return { ok: false, err: HSH.err }; }
    HSH.ms = TNOW() - t0; HSH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" && typeof J.value.small === "function" && typeof J.value.front === "function" ? J.value : null;
    if (!HSH.fn) HSH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    else if (HSH.mode !== "js") for (const k of [...spriteCache.keys()]) if (/^(small)?house:/.test(k)) { forget(spriteCache.get(k)); spriteCache.delete(k); }   // (the pictures painted by the JavaScript meanwhile, painted again)
    return { ok: !!HSH.fn, compiled: !!(J && J.compiled), ms: Math.round(HSH.ms), err: HSH.err };
  }
  const houseHz = () => HSH.mode !== "js" && !!HSH.fn && !LINE;
  // (a house's picture by Hazel: its calls into the buffer, the buffer made larger and the calls written again if they did not fit,
  // then replayed onto the picture's own canvas)
  function housePaint(g, u, st, H0, small) {
    for (;;) { HSH.at[0] = 0; try {
      if (small) HSH.fn.small({ s: u, pi: Math.PI }, { seed: H0.x * 13 + H0.row, style: H0.style }, HSH.buf, HSH.at);
      else HSH.fn.paint({ s: u, pi: Math.PI }, { seed: H0.x * 31 + H0.row * 7 + H0.style * 3, roof: st.roof, more: st.more, clad: st.clad || 0, win: st.win, walls: st.walls, trim: st.trim, roofc: st.roofc,
        ivy: /Heder/.test(st.latin), moss: /Musc|Filic|Querc|Pinea/.test(st.latin) }, HSH.buf, HSH.at);
      } catch (e) { if (e && e.$invalid === "IndexOutOfBounds" && HSH.buf.length < 1 << 26) { HSH.buf = new Float32Array(HSH.buf.length * 2); continue; } throw e; }   // (as treesPaint)
      if (HSH.at[0] <= HSH.buf.length) break; HSH.buf = new Float32Array(HSH.at[0] * 2); }
    HSH.calls++; const k = ctx; ctx = g; try { replayCalls(HSH.buf, HSH.at[0]); } finally { ctx = k; }
  }
  // ---- houses: end
  function paintHouse(g, s, st, H0) {
    const Gm = houseGeom(st), r = seededR(H0.x * 31 + H0.row * 7 + H0.style * 3), x = 0, y = 0, R = st.roof, M = st.more, clad = st.clad || 0;
    const w = Gm.w * s, L = -w / 2, top0 = Gm.top0 * s, hh = -top0, ov = Gm.ov * s, lw = v => Math.max(1, v * s);
    const walls = hexOf(st.walls), trim = hexOf(st.trim), roofc = hexOf(st.roofc);
    const lum = n => ((n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255;
    const timber = lum(st.trim) < 0.4 ? trim : "#4a2e1a", shade = (c0, k, a) => mixHex(c0, k > 0 ? "#ffffff" : "#000000", a);
    const box = (col, bx, by, bw, bh, rr = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(bx, by, bw, bh, rr); g.fill(); };
    const curtain = CURTAIN[Math.floor(r(1) * CURTAIN.length)], shutCol = SHUTTER[Math.floor(r(2) * SHUTTER.length)];
    const shutters = (clad === 0 || clad === 1 || clad === 4 || clad === 5 || clad === 7) && st.win !== 1 && M !== 1;
    // (a shingled run of wall, from y0 down to y1: courses from the bottom up, each shingle its own shade; scalloped or square)
    const shingles = (c0, y0, y1, scal, rh = 0.27 * s, X0 = L, X1 = L + w) => { let row = 0;
      for (let yy = y1 - rh; yy > y0 - rh; yy -= rh * 0.8, row++) { let xx = X0 - (row % 2) * 0.13 * s, j = 0;
        while (xx < X1) { const sw = (0.22 + 0.1 * r(row * 40 + j + 11)) * s, q = row * 40 + j;
          g.fillStyle = shade(c0, r(q + 7) < 0.5 ? 1 : -1, 0.03 + 0.07 * r(q + 9)); g.beginPath();
          if (scal) { g.moveTo(xx, yy); g.lineTo(xx, yy + rh - sw / 2); g.arc(xx + sw / 2, yy + rh - sw / 2, sw / 2, Math.PI, 0, true); g.lineTo(xx + sw, yy); }
          else g.rect(xx, yy, sw - lw(0.025), rh);
          g.fill(); g.strokeStyle = "rgba(0,0,0,0.2)"; g.lineWidth = lw(0.022); g.stroke(); xx += sw; j++; } } };
    const stones = (y0, y1) => { g.fillStyle = "#5f584e"; g.fillRect(L, y0, w, y1 - y0); const rh = 0.29 * s; let k = 0;
      for (let yy = y1 - rh; yy > y0 - rh * 0.9; yy -= rh) { let xx = L - r(k * 3 + 1) * 0.2 * s;
        while (xx < L + w) { const sw = (0.28 + 0.34 * r(k + 50)) * s;
          box(mixHex(["#a8a090", "#9a9284", "#b5ab98", "#8f8a80", "#a39a86"][Math.floor(r(k + 60) * 5)], walls, 0.22), xx + lw(0.03), yy + lw(0.03), sw - lw(0.06), rh - lw(0.06), 0.08 * s);
          g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(xx + 0.06 * s, yy + 0.05 * s, sw * 0.45, 0.035 * s); g.fillStyle = "rgba(0,0,0,0.14)"; g.fillRect(xx + 0.05 * s, yy + rh - 0.09 * s, sw - 0.1 * s, 0.035 * s); xx += sw; k++; } } };
    // ---- the chimney (behind the roof; the big one outside its east wall, for a house with one thing more, the chimney) ----
    const [chx, chy] = Gm.chim, chimney = () => { const cw = (M === 4 ? 0.55 : 0.42) * s, cxp = chx * s, cyp = chy * s, base = M === 4 ? y : top0 + 0.4 * s;
      g.fillStyle = "#7d7266"; g.fillRect(cxp - cw / 2, cyp, cw, base - cyp);
      g.save(); g.beginPath(); g.rect(cxp - cw / 2, cyp, cw, base - cyp); g.clip(); let k = 0;
      for (let yy = base - 0.16 * s; yy > cyp - 0.16 * s; yy -= 0.16 * s, k++) for (let xx = cxp - cw / 2 - (k % 2) * 0.1 * s; xx < cxp + cw / 2; xx += 0.2 * s)
        box(["#9a8f80", "#8a8072", "#a59a88", "#93897a"][Math.floor(r(k * 13 + xx) * 4)], xx + lw(0.02), yy + lw(0.02), 0.2 * s - lw(0.04), 0.16 * s - lw(0.04), 0.03 * s);
      g.fillStyle = "rgba(255,240,210,0.14)"; g.fillRect(cxp + cw * 0.2, cyp, cw * 0.3, base - cyp); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(cxp - cw / 2, cyp, cw, 0.12 * s); g.restore();
      box("#6b6157", cxp - cw / 2 - 0.06 * s, cyp - 0.06 * s, cw + 0.12 * s, 0.1 * s, 0.02 * s);
      for (const e of (M === 4 ? [-0.12, 0.12] : [0])) { box("#b5653a", cxp + e * s - 0.08 * s, cyp - 0.26 * s, 0.16 * s, 0.21 * s, 0.03 * s); box("#8f4a28", cxp + e * s - 0.1 * s, cyp - 0.29 * s, 0.2 * s, 0.05 * s, 0.02 * s); } };
    if (M !== 4) chimney();
    // ---- the walls ----
    g.save(); g.beginPath(); g.rect(L, top0, w, hh); g.clip(); g.fillStyle = walls; g.fillRect(L, top0, w, hh);
    if (clad === 0) shingles(walls, top0, y, st.win === 0);
    else if (clad === 1) { const bw = 0.42 * s;
      for (let k = 0, xx = L; xx < L + w; xx += bw, k++) { g.fillStyle = shade(walls, r(k + 3) < 0.5 ? 1 : -1, 0.06 * r(k + 4)); g.fillRect(xx, top0, bw, hh);
        g.strokeStyle = "rgba(0,0,0,0.08)"; g.lineWidth = lw(0.015); for (let q = 0; q < 3; q++) { const gx = xx + (0.2 + 0.6 * r(k * 5 + q)) * bw; g.beginPath(); g.moveTo(gx, top0); g.bezierCurveTo(gx + 0.04 * s, top0 + hh * 0.3, gx - 0.04 * s, top0 + hh * 0.7, gx, y); g.stroke(); } }
      for (let xx = L + bw; xx < L + w; xx += bw) { g.fillStyle = shade(walls, -1, 0.22); g.fillRect(xx - 0.045 * s, top0, 0.09 * s, hh); g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(xx + 0.015 * s, top0, 0.025 * s, hh); } }
    else if (clad === 2) { const lh = 0.31 * s; g.fillStyle = "#d8c8a8"; g.fillRect(L, top0, w, hh);
      for (let k = 0, yy = y - lh; yy > top0 - lh; yy -= lh, k++) { const gr = g.createLinearGradient(0, yy, 0, yy + lh); gr.addColorStop(0, shade(walls, 1, 0.2)); gr.addColorStop(0.45, walls); gr.addColorStop(1, shade(walls, -1, 0.38));
        g.fillStyle = gr; g.beginPath(); g.roundRect(L - 0.2 * s, yy + 0.025 * s, w + 0.4 * s, lh - 0.05 * s, lh * 0.45); g.fill();
        g.strokeStyle = "rgba(0,0,0,0.13)"; g.lineWidth = lw(0.016); for (let q = 0; q < 3; q++) { const gx = L + r(k * 9 + q) * w; g.beginPath(); g.moveTo(gx, yy + lh * (0.35 + 0.3 * r(k * 9 + q + 2))); g.lineTo(gx + (0.3 + 0.5 * r(k * 9 + q + 4)) * s, yy + lh * 0.5); g.stroke(); }
        if (r(k + 90) < 0.6) { g.fillStyle = shade(walls, -1, 0.45); g.beginPath(); g.ellipse(L + (0.3 + 3.2 * r(k + 91)) * s, yy + lh * 0.5, 0.06 * s, 0.04 * s, 0, 0, 7); g.fill(); } } }
    else if (clad === 3 || clad === 7) {
      for (let k = 0; k < 46; k++) { g.fillStyle = r(k) < 0.5 ? "rgba(0,0,0,0.045)" : "rgba(255,255,255,0.07)"; g.beginPath(); g.ellipse(L + r(k + 100) * w, top0 + r(k + 200) * hh, (0.1 + 0.25 * r(k + 300)) * s, (0.06 + 0.12 * r(k + 400)) * s, r(k + 500) * 3, 0, 7); g.fill(); }
      if (clad === 7) { g.strokeStyle = "rgba(90,70,40,0.25)"; g.lineWidth = lw(0.015); for (let k = 0; k < 4; k++) { let px = L + (0.3 + 3.2 * r(k + 600)) * s, py = top0 + (0.3 + 1.6 * r(k + 610)) * s; g.beginPath(); g.moveTo(px, py); for (let q = 0; q < 4; q++) { px += (r(k * 9 + q + 620) - 0.5) * 0.25 * s; py += 0.1 * s; g.lineTo(px, py); } g.stroke(); }
        g.strokeStyle = "rgba(120,95,60,0.12)"; for (let k = 0; k < 22; k++) { const gx = L + r(k + 700) * w; g.beginPath(); g.moveTo(gx, top0); g.lineTo(gx + (r(k + 710) - 0.5) * 0.1 * s, y); g.stroke(); } }
      else { const tb = 0.12 * s, beam = (x0, y0, x1, y1) => { g.strokeStyle = timber; g.lineWidth = tb; g.lineCap = "butt"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
        for (const px of [-1.82, -0.62, 0.62, 1.82]) beam(px * s, top0, px * s, y);
        for (const py of [top0 + 0.08 * s, y - 1.98 * s, y - 1.08 * s]) beam(L, py, L + w, py);
        for (const e of [-1, 1]) { beam(e * 1.82 * s, y - 1.08 * s, e * 1.22 * s, y); beam(e * 0.62 * s, y - 1.08 * s, e * 1.22 * s, y);
          beam(e * 1.82 * s, y - 1.98 * s, e * 0.62 * s, top0 + 0.08 * s); beam(e * 0.62 * s, y - 1.98 * s, e * 1.82 * s, top0 + 0.08 * s); }
        g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = lw(0.02); for (const px of [-1.82, -0.62, 0.62, 1.82]) { g.beginPath(); g.moveTo(px * s + tb * 0.3, top0); g.lineTo(px * s + tb * 0.3, y); g.stroke(); } } }
    else if (clad === 4) { shingles(walls, top0, y - 0.9 * s, st.win === 0); stones(y - 0.9 * s, y); box(trim, L, y - 0.98 * s, w, 0.1 * s); }
    else if (clad === 5) stones(top0, y);
    else if (clad === 6) { g.fillStyle = "rgba(0,0,0,0.05)"; for (let k = 0; k < 6; k++) g.fillRect(L + r(k + 40) * w, top0, (0.2 + 0.3 * r(k + 41)) * s, hh);
      for (let k = 0; k < 70; k++) { g.fillStyle = r(k + 800) < 0.8 ? "rgba(30,30,30,0.75)" : "rgba(120,90,60,0.5)"; box(g.fillStyle, L + r(k + 810) * w, top0 + r(k + 820) * hh, (0.08 + 0.3 * r(k + 830)) * s, (0.025 + 0.035 * r(k + 840)) * s, 0.02 * s); }
      for (let k = 0; k < 5; k++) { g.fillStyle = "rgba(40,35,30,0.55)"; g.beginPath(); g.ellipse(L + r(k + 850) * w, top0 + r(k + 860) * hh, (0.12 + 0.12 * r(k + 870)) * s, 0.08 * s, 0, 0, 7); g.fill(); } }
    // (the light from the east, the dirt of years along the floor, and the shadow under the eaves)
    let gr = g.createLinearGradient(L, 0, L + w, 0); gr.addColorStop(0, "rgba(0,0,0,0.16)"); gr.addColorStop(0.6, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(255,236,200,0.12)"); g.fillStyle = gr; g.fillRect(L, top0, w, hh);
    gr = g.createLinearGradient(0, y - 0.5 * s, 0, y); gr.addColorStop(0, "rgba(40,25,10,0)"); gr.addColorStop(1, "rgba(40,25,10,0.28)"); g.fillStyle = gr; g.fillRect(L, y - 0.5 * s, w, 0.5 * s);
    gr = g.createLinearGradient(0, top0, 0, top0 + 0.6 * s); gr.addColorStop(0, "rgba(0,0,0,0.38)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(L, top0, w, 0.6 * s);
    g.restore();
    if (clad === 2) for (let yy = y - 0.31 * s; yy > top0 - 0.31 * s; yy -= 0.31 * s) for (const ex of [L - 0.1 * s, L + w + 0.1 * s]) {   // (the logs' cut ends at the corners)
      g.fillStyle = "#c79a62"; g.beginPath(); g.arc(ex, yy + 0.155 * s, 0.14 * s, 0, 7); g.fill(); g.strokeStyle = "rgba(90,55,25,0.55)"; g.lineWidth = lw(0.015);
      for (const rr of [0.04, 0.08, 0.115]) { g.beginPath(); g.arc(ex, yy + 0.155 * s, rr * s, 0, 7); g.stroke(); } }
    if (clad !== 2 && clad !== 5) for (const e of [L, L + w - 0.13 * s]) { box(trim, e, top0, 0.13 * s, hh); g.fillStyle = "rgba(255,255,255,0.15)"; g.fillRect(e + 0.08 * s, top0, 0.03 * s, hh); }
    box(trim, L - 0.12 * s, y - 0.13 * s, w + 0.24 * s, 0.13 * s); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(L - 0.12 * s, y - 0.03 * s, w + 0.24 * s, 0.03 * s);
    // (ivy up the walls of the house named for it)
    if (/Heder/.test(st.latin)) for (const e of [-1, 1]) { let px = e * (Gm.hw - 0.25) * s, py = y - 0.1 * s; g.strokeStyle = "#3b2a1a"; g.lineWidth = lw(0.035); const pts = [[px, py]];
      for (let k = 0; k < 12; k++) { px += (r(k * 3 + e * 50) - 0.5) * 0.35 * s - e * 0.02 * s; py -= 0.2 * s; pts.push([px, py]); }
      g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
      pts.forEach(([a, b], i) => { if (i === 0) return; for (const d of [-1, 1]) { g.fillStyle = (i + d) % 3 ? "#2e6b2a" : "#3f8a35"; g.beginPath(); const lx = a + d * 0.12 * s, ly = b + 0.02 * s;
        g.moveTo(lx, ly - 0.09 * s); g.lineTo(lx + 0.08 * s, ly); g.lineTo(lx + 0.03 * s, ly + 0.02 * s); g.lineTo(lx, ly + 0.08 * s); g.lineTo(lx - 0.03 * s, ly + 0.02 * s); g.lineTo(lx - 0.08 * s, ly); g.closePath(); g.fill(); } }); }
    // ---- the door: a frame, planks, strap hinges, a ring, a little window, a stone step ----
    const dw = 0.7 * s, dh = 1.3 * s, dl = x - dw / 2, dt = y - dh;
    box(trim, dl - 0.09 * s, dt - 0.09 * s, dw + 0.18 * s, dh + 0.09 * s, [0.44 * s, 0.44 * s, 0, 0]);
    const doorCol = r(5) < 0.45 ? SHUTTER[Math.floor(r(6) * SHUTTER.length)] : "#5a3820"; box(doorCol, dl, dt, dw, dh, [0.35 * s, 0.35 * s, 0, 0]);
    g.save(); g.beginPath(); g.roundRect(dl, dt, dw, dh, [0.35 * s, 0.35 * s, 0, 0]); g.clip();
    g.fillStyle = "rgba(0,0,0,0.22)"; for (let k = 1; k < 4; k++) g.fillRect(dl + k * dw / 4 - lw(0.012), dt, lw(0.025), dh);
    gr = g.createLinearGradient(dl, 0, dl + dw, 0); gr.addColorStop(0, "rgba(0,0,0,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0.06)"); g.fillStyle = gr; g.fillRect(dl, dt, dw, dh);
    for (const hy of [dt + 0.42 * s, y - 0.3 * s]) { box("#222", dl - 0.02 * s, hy - 0.035 * s, dw * 0.62, 0.07 * s, 0.03 * s); g.beginPath(); g.arc(dl + dw * 0.6, hy, 0.05 * s, 0, 7); g.fill();
      g.fillStyle = "#555"; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(dl + (0.08 + k * 0.14) * s, hy, 0.015 * s, 0, 7); g.fill(); } }
    if (st.win === 1 || st.win === 3) { g.fillStyle = trim; g.beginPath(); g.arc(x, dt + 0.32 * s, 0.13 * s, 0, 7); g.fill(); g.fillStyle = "#ffe29a"; g.beginPath(); g.arc(x, dt + 0.32 * s, 0.09 * s, 0, 7); g.fill(); }
    g.restore();
    g.strokeStyle = "#c8a032"; g.lineWidth = lw(0.03); g.beginPath(); g.arc(x + 0.2 * s, y - 0.62 * s, 0.06 * s, 0, 7); g.stroke(); box("#c8a032", x + 0.17 * s, y - 0.7 * s, 0.06 * s, 0.05 * s, 0.02 * s);
    box("#8e8a80", dl - 0.14 * s, y - 0.08 * s, dw + 0.28 * s, 0.08 * s, 0.02 * s); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(dl - 0.12 * s, y - 0.08 * s, dw + 0.24 * s, 0.02 * s);
    // (the lantern, on its bracket by the door; its flame is lit each frame)
    { const lx = x - 0.56 * s; g.strokeStyle = "#222"; g.lineWidth = lw(0.03); g.beginPath(); g.moveTo(lx - 0.1 * s, y - 1.2 * s); g.lineTo(lx + 0.1 * s, y - 1.2 * s); g.lineTo(lx, y - 1.13 * s); g.stroke();
      box("#2a2a2a", lx - 0.085 * s, y - 1.12 * s, 0.17 * s, 0.04 * s); box("rgba(255,226,154,0.9)", lx - 0.065 * s, y - 1.08 * s, 0.13 * s, 0.2 * s); box("#2a2a2a", lx - 0.085 * s, y - 0.88 * s, 0.17 * s, 0.035 * s);
      g.fillStyle = "#2a2a2a"; g.fillRect(lx - lw(0.01), y - 1.08 * s, lw(0.02), 0.2 * s); }
    // ---- the windows ----
    for (const sd of [-1, 1]) { const wx = x + sd * 1.15 * s, wy = y - 1.55 * s, bot = wy + (st.win === 1 ? 0.33 : st.win === 3 ? 0.35 : 0.32) * s;
      const shape = k => { g.beginPath(); if (st.win === 1) g.arc(wx, wy, (0.33 + k) * s, 0, 7); else if (st.win === 3) g.roundRect(wx - (0.3 + k) * s, wy - (0.4 + k) * s, (0.6 + 2 * k) * s, (0.75 + 2 * k) * s, [(0.3 + k) * s, (0.3 + k) * s, 0, 0]); else g.rect(wx - (0.32 + k) * s, wy - (0.32 + k) * s, (0.64 + 2 * k) * s, (0.64 + 2 * k) * s); };
      if (shutters) for (const e of [-1, 1]) { const sx = wx + e * 0.52 * s, sh = (st.win === 3 ? 0.78 : 0.7) * s, sy = bot - sh;
        box(shutCol, sx - 0.12 * s, sy, 0.24 * s, sh, 0.02 * s); g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(sx - lw(0.01), sy, lw(0.02), sh); g.fillRect(sx - 0.12 * s, sy + sh * 0.3, 0.24 * s, lw(0.025)); g.fillRect(sx - 0.12 * s, sy + sh * 0.7, 0.24 * s, lw(0.025));
        g.fillStyle = "#1a120c"; g.beginPath(); const hx = sx, hy = sy + sh * 0.18; g.moveTo(hx, hy + 0.07 * s); g.bezierCurveTo(hx - 0.09 * s, hy, hx - 0.04 * s, hy - 0.06 * s, hx, hy - 0.02 * s); g.bezierCurveTo(hx + 0.04 * s, hy - 0.06 * s, hx + 0.09 * s, hy, hx, hy + 0.07 * s); g.fill(); }
      g.fillStyle = trim; shape(0.08); g.fill();
      gr = g.createLinearGradient(0, wy - 0.4 * s, 0, wy + 0.4 * s); gr.addColorStop(0, "#fff3c4"); gr.addColorStop(1, "#eab25a"); g.fillStyle = gr; shape(0); g.fill();
      g.save(); shape(0); g.clip();
      g.fillStyle = "rgba(120,70,20,0.25)"; g.fillRect(wx - 0.4 * s, bot - 0.12 * s, 0.8 * s, 0.12 * s);
      for (const e of [-1, 1]) { g.fillStyle = curtain; g.beginPath(); g.moveTo(wx + e * 0.42 * s, wy - 0.45 * s); g.lineTo(wx + e * 0.06 * s, wy - 0.45 * s); g.quadraticCurveTo(wx + e * 0.2 * s, wy - 0.05 * s, wx + e * 0.36 * s, wy + 0.05 * s); g.lineTo(wx + e * 0.42 * s, bot); g.closePath(); g.fill();
        g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(wx + e * 0.3 * s - lw(0.01), wy - 0.45 * s, lw(0.02), 0.4 * s); box("#c8a032", wx + e * 0.33 * s - 0.03 * s, wy - 0.02 * s, 0.06 * s, 0.04 * s); }
      g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.moveTo(wx - 0.05 * s, wy - 0.45 * s); g.lineTo(wx + 0.08 * s, wy - 0.45 * s); g.lineTo(wx - 0.12 * s, wy + 0.4 * s); g.lineTo(wx - 0.25 * s, wy + 0.4 * s); g.closePath(); g.fill();
      g.restore();
      g.strokeStyle = trim; g.lineWidth = lw(0.065); g.beginPath();
      if (st.win === 2) { g.moveTo(wx - 0.32 * s, wy); g.lineTo(wx, wy - 0.32 * s); g.lineTo(wx + 0.32 * s, wy); g.lineTo(wx, wy + 0.32 * s); g.closePath(); g.moveTo(wx - 0.16 * s, wy - 0.16 * s); g.lineTo(wx + 0.16 * s, wy + 0.16 * s); g.moveTo(wx + 0.16 * s, wy - 0.16 * s); g.lineTo(wx - 0.16 * s, wy + 0.16 * s); }
      else { g.moveTo(wx - 0.33 * s, wy); g.lineTo(wx + 0.33 * s, wy); g.moveTo(wx, wy - 0.42 * s); g.lineTo(wx, wy + 0.36 * s); }
      g.stroke();
      if (st.win === 3) box(trim, wx - 0.07 * s, wy - 0.52 * s, 0.14 * s, 0.14 * s, 0.02 * s);
      if (st.win === 0 || st.win === 2) box(trim, wx - 0.46 * s, wy - 0.46 * s, 0.92 * s, 0.09 * s, 0.02 * s);
      box(trim, wx - 0.44 * s, bot + 0.04 * s, 0.88 * s, 0.09 * s, 0.02 * s); g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(wx - 0.4 * s, bot + 0.13 * s, 0.8 * s, 0.05 * s);
      // (a box of flowers under the sill: under both windows, for the house whose one thing more is its flowers)
      if (M === 8 || (r(70) < 0.75 && sd === (r(71) < 0.5 ? -1 : 1))) { const by = bot + 0.13 * s; box("#7a4a2a", wx - 0.38 * s, by, 0.76 * s, 0.18 * s, 0.02 * s); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(wx - 0.38 * s, by + 0.08 * s, 0.76 * s, lw(0.02));
        g.strokeStyle = "#3f7a2a"; g.lineWidth = lw(0.03); for (let k = 0; k < 4; k++) { const vx = wx + (-0.3 + 0.2 * k) * s; g.beginPath(); g.moveTo(vx, by + 0.17 * s); g.quadraticCurveTo(vx + 0.06 * s, by + 0.3 * s, vx + (r(k + sd * 20) - 0.5) * 0.1 * s, by + (0.3 + 0.15 * r(k + 30 + sd)) * s); g.stroke(); }
        for (let k = 0; k < (M === 8 ? 9 : 6); k++) { const fx = wx + (-0.32 + 0.64 * r(k * 3 + sd * 40 + 1)) * s, fy = by - (0.02 + 0.13 * r(k * 3 + sd * 40 + 2)) * s;
          g.fillStyle = k % 2 ? "#3f7a2a" : "#4f9a38"; g.beginPath(); g.ellipse(fx, fy + 0.04 * s, 0.07 * s, 0.045 * s, 0, 0, 7); g.fill(); }
        for (let k = 0; k < (M === 8 ? 8 : 5); k++) { const fx = wx + (-0.3 + 0.6 * r(k * 5 + sd * 60 + 1)) * s, fy = by - (0.06 + 0.16 * r(k * 5 + sd * 60 + 2)) * s, col = BLOOM[Math.floor(r(k * 5 + sd * 60 + 3) * BLOOM.length)];
          g.fillStyle = col; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(fx + Math.cos(p * 1.26) * 0.035 * s, fy + Math.sin(p * 1.26) * 0.035 * s, 0.03 * s, 0, 7); g.fill(); } g.fillStyle = "#f2c12e"; g.beginPath(); g.arc(fx, fy, 0.018 * s, 0, 7); g.fill(); } } }
    // ---- the gutter's downspout, into a rain barrel ----
    const ds = -Gm.sign, cornerX = ds * (Gm.hw + 0.06) * s, eaveY = (R === 7 ? (ds < 0 ? top0 - 0.15 * s : top0 - 1.0 * s) : R === 6 ? top0 : top0 + 0.08 * s), barrel = M === 9 || r(88) < 0.45;
    if (R !== 3 && R !== 8 && M !== 4) { const pipe = "#b87333", pw = 0.09 * s, eaveX = ds * (Gm.hw * s + (R === 6 ? 0 : ov * 0.75));
      g.strokeStyle = pipe; g.lineWidth = pw; g.lineCap = "round"; g.beginPath(); g.moveTo(eaveX, eaveY + 0.06 * s); g.lineTo(eaveX, eaveY + 0.2 * s); g.lineTo(cornerX, eaveY + 0.42 * s); g.lineTo(cornerX, y - (barrel ? 0.68 : 0.22) * s); if (!barrel) g.lineTo(cornerX + ds * 0.18 * s, y - 0.08 * s); g.stroke();
      g.strokeStyle = "rgba(255,230,190,0.45)"; g.lineWidth = lw(0.02); g.beginPath(); g.moveTo(cornerX + pw * 0.25, eaveY + 0.45 * s); g.lineTo(cornerX + pw * 0.25, y - (barrel ? 0.7 : 0.3) * s); g.stroke(); g.lineCap = "butt";
      box(pipe, eaveX - 0.1 * s, eaveY - 0.02 * s, 0.2 * s, 0.1 * s, 0.05 * s);
      for (const k of [0.35, 0.7]) box("#444", cornerX - 0.07 * s, eaveY + 0.45 * s + (y - eaveY - 0.9 * s) * k, 0.14 * s, 0.035 * s); }
    if (barrel || M === 9) { const bx = cornerX + ds * 0.3 * s;
      box("#8b5a2b", bx - 0.27 * s, y - 0.74 * s, 0.54 * s, 0.74 * s, 0.1 * s); g.fillStyle = "rgba(0,0,0,0.22)"; for (let k = 1; k < 5; k++) g.fillRect(bx - 0.27 * s + k * 0.108 * s, y - 0.72 * s, lw(0.02), 0.7 * s);
      gr = g.createLinearGradient(bx - 0.27 * s, 0, bx + 0.27 * s, 0); gr.addColorStop(0, "rgba(0,0,0,0.3)"); gr.addColorStop(0.7, "rgba(255,240,210,0.12)"); gr.addColorStop(1, "rgba(0,0,0,0.15)"); g.fillStyle = gr; g.fillRect(bx - 0.27 * s, y - 0.74 * s, 0.54 * s, 0.74 * s);
      for (const hy of [0.62, 0.18]) box("#3a3a3a", bx - 0.28 * s, y - hy * s, 0.56 * s, 0.05 * s);
      g.fillStyle = "#3d6b85"; g.beginPath(); g.ellipse(bx, y - 0.72 * s, 0.24 * s, 0.05 * s, 0, 0, 7); g.fill(); box("#c8a032", bx - ds * 0.3 * s, y - 0.3 * s, 0.08 * s, 0.05 * s); }
    // ---- the roof ----
    if (R === 3) { g.fillStyle = "#efe3cf"; g.beginPath(); g.ellipse(x, top0 + 0.2 * s, Gm.hw * s + ov * 1.4, 0.28 * s, 0, 0, Math.PI); g.fill(); g.strokeStyle = "rgba(120,90,60,0.4)"; g.lineWidth = lw(0.015);
      for (let k = -14; k <= 14; k++) { g.beginPath(); g.moveTo(x + k * 0.07 * s, top0 + 0.2 * s); g.lineTo(x + k * 0.17 * s, top0 + 0.2 * s + 0.26 * s * Math.sqrt(Math.max(0, 1 - (k / 15) ** 2))); g.stroke(); } }
    g.fillStyle = roofc; roofPath(g, R, L, w, top0, ov, s); g.fill();
    g.save(); roofPath(g, R, L, w, top0, ov, s); g.clip();
    if (R === 0 || R === 1 || R === 2 || R === 5 || R === 7) shingles(roofc, top0 - 3 * s, top0 + 0.05 * s, false, 0.2 * s, L - 2 * ov, L + w + 2 * ov);
    else if (R === 4 || R === 6) shingles(roofc, top0 - 3 * s, top0 + 0.15 * s, true, 0.17 * s, L - 2 * ov, L + w + 2 * ov);
    else if (R === 3) { gr = g.createRadialGradient(0.7 * s, top0 - 1.5 * s, 0.1 * s, 0, top0 - 0.5 * s, 3 * s); gr.addColorStop(0, shade(roofc, 1, 0.3)); gr.addColorStop(1, shade(roofc, -1, 0.3)); g.fillStyle = gr; g.fillRect(L - 2 * ov, top0 - 3 * s, w + 4 * ov, 3.4 * s); }
    else if (R === 8) { for (let k = 0, yy = top0 + 0.3 * s; yy > top0 - 1.4 * s; yy -= 0.24 * s, k++) { g.fillStyle = "rgba(60,40,10,0.3)"; g.fillRect(L - 2 * ov, yy - 0.05 * s, w + 4 * ov, 0.05 * s);
        for (let j = 0; j < 70; j++) { const sx = L - 1.5 * ov + r(k * 100 + j) * (w + 3 * ov); g.strokeStyle = r(k * 100 + j + 50) < 0.5 ? shade(roofc, 1, 0.25) : shade(roofc, -1, 0.2); g.lineWidth = lw(0.02); g.beginPath(); g.moveTo(sx, yy - 0.22 * s); g.lineTo(sx + (sx > 0 ? 1 : -1) * 0.04 * s, yy); g.stroke(); } } }
    gr = g.createLinearGradient(-3 * s, 0, 3 * s, 0); gr.addColorStop(0, "rgba(0,0,0,0.2)"); gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(255,240,200,0.12)"); g.fillStyle = gr; g.fillRect(-4 * s, top0 - 3 * s, 8 * s, 3.5 * s);
    if (/Musc|Filic|Querc|Pinea/.test(st.latin) || r(97) < 0.25) for (let k = 0; k < 9; k++) { const mx = (r(k + 900) < 0.5 ? -1 : 1) * (0.6 + 1.6 * r(k + 901)) * s, my = Gm.roofAt(mx / s) * s + (0.12 + 0.25 * r(k + 902)) * s;
      g.fillStyle = ["#4d7c0f", "#5a8f2a", "#3f6212"][k % 3]; g.beginPath(); g.ellipse(mx, my, (0.1 + 0.14 * r(k + 903)) * s, (0.05 + 0.05 * r(k + 904)) * s, (r(k + 905) - 0.5) * 0.6, 0, 7); g.fill(); }
    g.restore();
    if (R === 3) { g.fillStyle = "rgba(255,255,255,0.9)"; for (const [dx, dy, rr] of [[-0.9, -0.9, 0.22], [0.5, -1.2, 0.17], [1.2, -0.6, 0.14], [-0.1, -1.5, 0.12], [-1.6, -0.35, 0.12], [1.85, -0.2, 0.09], [0.15, -0.75, 0.09]]) {
      g.beginPath(); g.ellipse(x + dx * s, top0 + dy * s, rr * s, rr * 0.8 * s, 0, 0, 7); g.fill(); g.fillStyle = "rgba(0,0,0,0.08)"; g.beginPath(); g.ellipse(x + dx * s, top0 + (dy + rr * 0.3) * s, rr * 0.9 * s, rr * 0.4 * s, 0, 0, Math.PI); g.fill(); g.fillStyle = "rgba(255,255,255,0.9)"; } }
    g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = lw(0.05); roofPath(g, R, L, w, top0, ov, s); g.stroke();
    if (R === 0 || R === 1 || R === 5) { const pk = R === 0 ? 1.2 : R === 1 ? 2 : 2.6, ex = R === 1 ? ov * 0.6 : ov;
      g.strokeStyle = trim; g.lineWidth = 0.12 * s; g.lineJoin = "round"; g.beginPath(); g.moveTo(L - ex, top0 + 0.02 * s); g.lineTo(x, top0 - pk * s + 0.05 * s); g.lineTo(L + w + ex, top0 + 0.02 * s); g.stroke(); g.lineJoin = "miter";
      g.fillStyle = trim; g.beginPath(); g.moveTo(x, top0 - (pk + 0.45) * s); g.lineTo(x + 0.07 * s, top0 - (pk + 0.05) * s); g.lineTo(x - 0.07 * s, top0 - (pk + 0.05) * s); g.fill(); g.beginPath(); g.arc(x, top0 - (pk + 0.2) * s, 0.07 * s, 0, 7); g.fill();
      if (R !== 5) { g.strokeStyle = trim; g.lineWidth = lw(0.04); g.beginPath(); g.moveTo(x - 0.4 * s, top0 - (pk - 0.25) * s); g.lineTo(x, top0 - (pk - 0.55) * s); g.lineTo(x + 0.4 * s, top0 - (pk - 0.25) * s); g.moveTo(x, top0 - (pk - 0.55) * s); g.lineTo(x, top0 - pk * s); g.stroke(); } }
    if (R === 2) { g.strokeStyle = shade(roofc, -1, 0.3); g.lineWidth = 0.08 * s; g.beginPath(); g.moveTo(L + w * 0.3, top0 - 1.2 * s); g.lineTo(L + w * 0.7, top0 - 1.2 * s); g.stroke(); }
    if (R === 4) { box("#5a3a1e", x - 0.06 * s, top0 - 1.55 * s, 0.12 * s, 0.4 * s, 0.04 * s); g.strokeStyle = "#5a3a1e"; g.lineWidth = lw(0.04); g.beginPath(); g.moveTo(x, top0 - 1.45 * s); g.quadraticCurveTo(x + 0.25 * s, top0 - 1.7 * s, x + 0.35 * s, top0 - 1.5 * s); g.stroke(); }
    if (R === 8) { g.strokeStyle = shade(roofc, -1, 0.35); g.lineWidth = lw(0.025); for (let j = 0; j < 26; j++) { const xx = L - ov * 1.3 + j * (w + 2.6 * ov) / 25; g.beginPath(); g.moveTo(xx, top0 + 0.22 * s); g.lineTo(xx + (r(j + 990) - 0.5) * 0.06 * s, top0 + (0.33 + 0.08 * r(j + 991)) * s); g.stroke(); } }
    if (R <= 1) { g.fillStyle = trim; for (let j = 0; j < 4; j++) { g.fillRect(L - ov + j * 0.18 * s, top0 - 0.05 * s, 0.07 * s, 0.25 * s); g.fillRect(L + w + ov - j * 0.18 * s - 0.07 * s, top0 - 0.05 * s, 0.07 * s, 0.25 * s); }
      g.strokeStyle = trim; g.lineWidth = lw(0.08); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x + sd * w * 0.46, top0); g.lineTo(x + sd * w * 0.46, top0 + 0.35 * s); g.lineTo(x + sd * w * 0.3, top0); g.stroke(); } }
    if (M === 4) chimney();
    // ---- its one thing more ----
    g.lineWidth = lw(0.07);
    if (M === 1) { for (const sd of [-1, 1]) { const px = x + sd * 0.75 * s; g.fillStyle = trim; g.beginPath(); g.moveTo(px - 0.07 * s, y - 1.65 * s); g.lineTo(px + 0.07 * s, y - 1.65 * s); g.lineTo(px + 0.13 * s, y - 0.3 * s); g.lineTo(px - 0.13 * s, y - 0.3 * s); g.fill();
        g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(px - 0.1 * s, y - 1.6 * s, 0.05 * s, 1.3 * s); box("#8e8a80", px - 0.18 * s, y - 0.32 * s, 0.36 * s, 0.32 * s, 0.03 * s); g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(px - 0.18 * s, y - 0.17 * s, 0.36 * s, lw(0.02)); }
      g.fillStyle = roofc; g.beginPath(); g.moveTo(x - 1.02 * s, y - 1.62 * s); g.lineTo(x, y - 2.22 * s); g.lineTo(x + 1.02 * s, y - 1.62 * s); g.closePath(); g.fill();
      g.save(); g.clip(); shingles(roofc, y - 2.3 * s, y - 1.6 * s, false, 0.16 * s, x - 1.1 * s, x + 1.1 * s); g.restore();
      g.strokeStyle = trim; g.lineWidth = 0.09 * s; g.beginPath(); g.moveTo(x - 1.02 * s, y - 1.6 * s); g.lineTo(x, y - 2.22 * s); g.lineTo(x + 1.02 * s, y - 1.6 * s); g.stroke(); box(trim, x - 0.9 * s, y - 1.68 * s, 1.8 * s, 0.08 * s); }
    else if (M === 2) { const bxl = L - 0.55 * s, fy = top0 + 0.7 * s; box(trim, bxl, fy, 0.6 * s, 0.1 * s); for (const k of [0, 1]) { g.strokeStyle = trim; g.lineWidth = lw(0.05); g.beginPath(); g.moveTo(L - (0.05 + k * 0.35) * s, fy + 0.1 * s); g.lineTo(L - 0.02 * s, fy + 0.5 * s); g.stroke(); }
      for (let j = 0; j < 5; j++) box(trim, bxl + 0.02 * s + j * 0.12 * s, fy - 0.38 * s, 0.05 * s, 0.38 * s, 0.02 * s); box(trim, bxl, fy - 0.42 * s, 0.6 * s, 0.06 * s);
      box("#b45309", bxl + 0.05 * s, fy - 0.22 * s, 0.16 * s, 0.2 * s, [0, 0, 0.04 * s, 0.04 * s]); g.fillStyle = "#3f7a2a"; g.beginPath(); g.arc(bxl + 0.13 * s, fy - 0.3 * s, 0.11 * s, 0, 7); g.fill(); g.fillStyle = BLOOM[0]; g.beginPath(); g.arc(bxl + 0.1 * s, fy - 0.36 * s, 0.04 * s, 0, 7); g.fill(); }
    else if (M === 3) { const tx = L + w - 0.1 * s, tw = 0.8 * s, ty0 = top0 - 1.6 * s; g.fillStyle = walls; g.fillRect(tx - 0.4 * s, ty0, tw, 1.6 * s + 0.2 * s);
      g.save(); g.beginPath(); g.rect(tx - 0.4 * s, ty0, tw, 1.8 * s); g.clip(); if (clad === 0 || clad === 4) shingles(walls, ty0, top0 + 0.2 * s, false, 0.2 * s, tx - 0.5 * s, tx + 0.5 * s);
      gr = g.createLinearGradient(tx - 0.4 * s, 0, tx + 0.4 * s, 0); gr.addColorStop(0, "rgba(0,0,0,0.25)"); gr.addColorStop(1, "rgba(255,240,200,0.1)"); g.fillStyle = gr; g.fillRect(tx - 0.4 * s, ty0, tw, 1.8 * s); g.restore();
      box(trim, tx - 0.17 * s, top0 - 1.25 * s, 0.34 * s, 0.5 * s, [0.17 * s, 0.17 * s, 0, 0]); box("#ffe29a", tx - 0.12 * s, top0 - 1.2 * s, 0.24 * s, 0.42 * s, [0.12 * s, 0.12 * s, 0, 0]); g.fillStyle = trim; g.fillRect(tx - lw(0.015), top0 - 1.2 * s, lw(0.03), 0.42 * s);
      g.fillStyle = roofc; g.beginPath(); g.moveTo(tx - 0.58 * s, ty0 + 0.05 * s); g.lineTo(tx, ty0 - 1.15 * s); g.lineTo(tx + 0.58 * s, ty0 + 0.05 * s); g.closePath(); g.fill(); g.save(); g.clip(); shingles(roofc, ty0 - 1.3 * s, ty0 + 0.05 * s, true, 0.15 * s, tx - 0.7 * s, tx + 0.7 * s); g.restore();
      g.fillStyle = trim; g.beginPath(); g.arc(tx, ty0 - 1.2 * s, 0.07 * s, 0, 7); g.fill(); g.fillRect(tx - lw(0.015), ty0 - 1.45 * s, lw(0.03), 0.25 * s); }
    else if (M === 5) { const dy0 = top0 - 0.95 * s; g.fillStyle = walls; g.fillRect(x - 0.42 * s, dy0, 0.84 * s, 0.75 * s); g.save(); g.beginPath(); g.rect(x - 0.42 * s, dy0, 0.84 * s, 0.75 * s); g.clip(); shingles(walls, dy0, dy0 + 0.75 * s, true, 0.16 * s, x - 0.5 * s, x + 0.5 * s); g.restore();
      box(trim, x - 0.27 * s, dy0 + 0.12 * s, 0.54 * s, 0.48 * s); box("#ffe29a", x - 0.22 * s, dy0 + 0.16 * s, 0.44 * s, 0.4 * s); g.fillStyle = trim; g.fillRect(x - lw(0.015), dy0 + 0.16 * s, lw(0.03), 0.4 * s); g.fillRect(x - 0.22 * s, dy0 + 0.35 * s, 0.44 * s, lw(0.03));
      g.fillStyle = roofc; g.beginPath(); g.moveTo(x - 0.58 * s, dy0 + 0.02 * s); g.lineTo(x, dy0 - 0.48 * s); g.lineTo(x + 0.58 * s, dy0 + 0.02 * s); g.closePath(); g.fill(); g.strokeStyle = trim; g.lineWidth = 0.07 * s; g.stroke(); }
    else if (M === 6) { const pk = top0 - 2 * s; for (const e of [-1, 1]) box(trim, x + e * 0.28 * s - 0.05 * s, pk - 0.85 * s, 0.1 * s, 0.95 * s);
      g.fillStyle = roofc; g.beginPath(); g.moveTo(x - 0.48 * s, pk - 0.8 * s); g.lineTo(x, pk - 1.2 * s); g.lineTo(x + 0.48 * s, pk - 0.8 * s); g.closePath(); g.fill(); g.strokeStyle = trim; g.lineWidth = 0.06 * s; g.stroke();
      g.fillStyle = "#c8a032"; g.beginPath(); g.moveTo(x - 0.2 * s, pk - 0.12 * s); g.quadraticCurveTo(x - 0.15 * s, pk - 0.7 * s, x, pk - 0.72 * s); g.quadraticCurveTo(x + 0.15 * s, pk - 0.7 * s, x + 0.2 * s, pk - 0.12 * s); g.closePath(); g.fill();
      g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x + 0.05 * s, pk - 0.6 * s, 0.04 * s, 0.4 * s); g.fillStyle = "#8a6a1a"; g.beginPath(); g.arc(x, pk - 0.08 * s, 0.05 * s, 0, 7); g.fill(); }
    else if (M === 7) { const tx = x + 0.25 * s, ty = top0 - 1.75 * s; g.strokeStyle = "#3a3a3a"; g.lineWidth = lw(0.04); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - 0.25 * s, top0 - 1.3 * s); g.moveTo(tx, ty); g.lineTo(tx + 0.25 * s, top0 - 1.2 * s); g.stroke();
      g.save(); g.translate(tx, ty); g.rotate(-0.62); box("#b8860b", -0.15 * s, -0.09 * s, 1.0 * s, 0.18 * s, 0.04 * s); box("#8a6a1a", 0.82 * s, -0.11 * s, 0.12 * s, 0.22 * s, 0.03 * s); box("#8a6a1a", -0.22 * s, -0.06 * s, 0.1 * s, 0.12 * s, 0.02 * s);
      for (const k of [0.15, 0.45]) box("#6b4f12", k * s, -0.1 * s, 0.05 * s, 0.2 * s); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(-0.1 * s, -0.07 * s, 0.9 * s, 0.03 * s); g.restore(); }
    else if (M === 10) { const top = top0 - (R === 1 ? 2 : R === 7 ? 0.65 : 1.2) * s; g.strokeStyle = "#333"; g.lineWidth = lw(0.04); g.beginPath(); g.moveTo(x, top); g.lineTo(x, top - 0.75 * s); g.moveTo(x - 0.3 * s, top - 0.4 * s); g.lineTo(x + 0.3 * s, top - 0.4 * s); g.stroke();
      g.fillStyle = "#333"; g.beginPath(); g.arc(x, top - 0.4 * s, 0.05 * s, 0, 7); g.fill(); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(x + e * 0.3 * s, top - 0.4 * s); g.lineTo(x + e * 0.24 * s, top - 0.45 * s); g.lineTo(x + e * 0.24 * s, top - 0.35 * s); g.fill(); } }
    else if (M === 11) for (let k = 0; k < 2; k++) { const bx = L - (0.45 + k * 0.62) * s; box("#6b4a2b", bx - 0.3 * s, y - 0.1 * s, 0.6 * s, 0.1 * s);
      for (let j = 0; j < 5; j++) { g.fillStyle = j % 2 ? "#d4a640" : "#e3b448"; g.beginPath(); g.ellipse(bx, y - 0.2 * s - j * 0.12 * s, (0.3 - j * 0.05) * s, 0.08 * s, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(120,80,20,0.5)"; g.lineWidth = lw(0.015); g.stroke(); }
      g.fillStyle = "#3a2510"; g.beginPath(); g.arc(bx, y - 0.2 * s, 0.05 * s, Math.PI, 0); g.fill(); }
    // (a robin on the ridge of some)
    if ((R === 0 || R === 1 || R === 2 || R === 7) && r(99) < 0.3 && M !== 6 && M !== 10) { const bx = (r(98) - 0.5) * 1.6 * s, by = Gm.roofAt(bx / s) * s;
      g.fillStyle = "#6b4a2b"; g.beginPath(); g.ellipse(bx, by - 0.1 * s, 0.13 * s, 0.09 * s, 0, 0, 7); g.fill(); g.beginPath(); g.arc(bx + 0.11 * s, by - 0.18 * s, 0.06 * s, 0, 7); g.fill();
      g.fillStyle = "#e0662a"; g.beginPath(); g.ellipse(bx + 0.06 * s, by - 0.1 * s, 0.06 * s, 0.06 * s, 0, 0, 7); g.fill(); g.fillStyle = "#222"; g.fillRect(bx + 0.15 * s, by - 0.19 * s, 0.05 * s, 0.02 * s); g.fillRect(bx - 0.22 * s, by - 0.12 * s, 0.1 * s, 0.03 * s); }
  }
  // a small house: a bird's (a box on a bracket, its roof shingled, a perch, a bird looking out) or a squirrel's (round, mossy)
  function paintSmallHouse(g, s, H0) {
    const r = seededR(H0.x * 13 + H0.row), box = (col, bx, by, bw, bh, rr = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(bx, by, bw, bh, rr); g.fill(); };
    if (H0.style === 101) { g.fillStyle = "#7a5a3a"; g.beginPath(); g.ellipse(0, -0.5 * s, 0.48 * s, 0.45 * s, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(60,40,20,0.6)"; g.lineWidth = Math.max(1, s / 30); for (let k = 0; k < 14; k++) { const a = r(k) * 6.28, rr = 0.2 + 0.25 * r(k + 20); g.beginPath(); g.moveTo(Math.cos(a) * rr * s, -0.5 * s + Math.sin(a) * rr * s); g.lineTo(Math.cos(a + 0.5) * (rr + 0.1) * s, -0.5 * s + Math.sin(a + 0.5) * (rr + 0.1) * s); g.stroke(); }
      g.fillStyle = "#4d7c0f"; g.beginPath(); g.ellipse(-0.1 * s, -0.88 * s, 0.3 * s, 0.1 * s, -0.2, 0, 7); g.fill();
      g.fillStyle = "#1a1008"; g.beginPath(); g.arc(0.05 * s, -0.48 * s, 0.14 * s, 0, 7); g.fill();
      for (const [ax, ay] of [[0.4, -0.12], [0.55, -0.1], [0.47, -0.22]]) { box("#b5651d", ax * s - 0.06 * s, ay * s - 0.05 * s, 0.12 * s, 0.11 * s, 0.05 * s); box("#6b4a2b", ax * s - 0.065 * s, ay * s - 0.08 * s, 0.13 * s, 0.05 * s, 0.03 * s); }
      return; }
    box("#5a3a1e", -0.06 * s, -0.12 * s, 0.12 * s, 0.12 * s); box(H0.style === 100 ? "#c0703a" : "#8a6a4a", -0.35 * s, -0.82 * s, 0.7 * s, 0.72 * s, 0.03 * s);
    g.fillStyle = "rgba(0,0,0,0.15)"; for (let k = 1; k < 4; k++) g.fillRect(-0.35 * s + k * 0.175 * s, -0.82 * s, Math.max(1, s / 40), 0.72 * s);
    g.fillStyle = "#5a3a1e"; g.beginPath(); g.moveTo(-0.52 * s, -0.78 * s); g.lineTo(0, -1.22 * s); g.lineTo(0.52 * s, -0.78 * s); g.closePath(); g.fill();
    g.save(); g.clip(); g.fillStyle = "rgba(0,0,0,0.25)"; for (let yy = -0.86; yy > -1.25; yy -= 0.1) g.fillRect(-0.6 * s, yy * s, 1.2 * s, Math.max(1, s / 40)); g.restore();
    g.fillStyle = "#1a1008"; g.beginPath(); g.arc(0, -0.52 * s, 0.13 * s, 0, 7); g.fill();
    if (r(3) < 0.5) { g.fillStyle = "#7a8fa6"; g.beginPath(); g.arc(0, -0.5 * s, 0.09 * s, 0, 7); g.fill(); g.fillStyle = "#222"; g.beginPath(); g.arc(0.03 * s, -0.53 * s, 0.022 * s, 0, 7); g.fill(); g.fillStyle = "#f2c12e"; g.beginPath(); g.moveTo(0.08 * s, -0.5 * s); g.lineTo(0.15 * s, -0.48 * s); g.lineTo(0.08 * s, -0.46 * s); g.fill(); }
    box("#3a2510", -0.03 * s, -0.33 * s, 0.06 * s, 0.03 * s); box("#3a2510", -0.02 * s, -0.33 * s, 0.03 * s, 0.14 * s);
  }
  function houseFrontJS(H0, x, y, st) {
    const c = ctx, s = T;
    const Gm = houseGeom(st), fl = 0.5 + 0.5 * Math.sin(S.frame / 5 + H0.x) * Math.sin(S.frame / 3.1 + H0.x * 2), M = st.more;
    // (the lantern's flame)
    { const lx = x - 0.56 * s, ly = y - 0.98 * s, gr = c.createRadialGradient(lx, ly, 0, lx, ly, 0.55 * s); gr.addColorStop(0, `rgba(255,200,90,${(0.32 + 0.12 * fl).toFixed(3)})`); gr.addColorStop(1, "rgba(255,200,90,0)");
      c.fillStyle = gr; c.fillRect(lx - 0.55 * s, ly - 0.55 * s, 1.1 * s, 1.1 * s); c.fillStyle = "#fff4c2"; c.beginPath(); c.ellipse(lx, ly + 0.02 * s, 0.025 * s, (0.045 + 0.015 * fl) * s, 0, 0, 7); c.fill(); }
    // (the sign on its bracket, swinging in the wind: the house's name in gnome letters, its emblem in the roof's color)
    { const e = Gm.sign, bx0 = x + e * Gm.hw * s, by = y - 2.05 * s, bx = bx0 + e * 0.42 * s, a = Math.sin(S.frame / 37 + H0.x) * 0.05 + (S.windNow || 0) * 0.35;
      c.strokeStyle = "#222"; c.lineWidth = Math.max(1, s / 30); c.beginPath(); c.moveTo(bx0, by); c.lineTo(bx0 + e * 0.6 * s, by); c.moveTo(bx0, by + 0.18 * s); c.lineTo(bx0 + e * 0.2 * s, by); c.stroke();
      c.save(); c.translate(bx, by); c.rotate(a); c.beginPath(); c.moveTo(-0.2 * s, 0); c.lineTo(-0.2 * s, 0.12 * s); c.moveTo(0.2 * s, 0); c.lineTo(0.2 * s, 0.12 * s); c.stroke();
      c.fillStyle = "#7a4a2a"; c.beginPath(); c.roundRect(-0.3 * s, 0.12 * s, 0.6 * s, 0.32 * s, 0.05 * s); c.fill(); c.strokeStyle = "#4a2e1a"; c.lineWidth = Math.max(1, s / 24); c.stroke();
      c.fillStyle = hexOf(st.roofc); c.beginPath(); c.arc(-0.17 * s, 0.28 * s, 0.07 * s, 0, 7); c.fill(); c.fillStyle = "#f3e2c0"; c.fillRect(-0.06 * s, 0.21 * s, 0.28 * s, 0.03 * s); c.fillRect(-0.06 * s, 0.3 * s, 0.2 * s, 0.03 * s); c.restore(); }
    // (the weathercock, turned to face the wind)
    if (M === 10) { const top = y - 2.5 * s - (st.roof === 1 ? 2 : st.roof === 7 ? 0.65 : 1.2) * s - 0.75 * s, f = (S.windNow || 0) >= 0 ? -1 : 1; c.save(); c.translate(x, top); c.scale(f, 1);
      c.fillStyle = "#333"; c.beginPath(); c.moveTo(-0.3 * s, 0); c.lineTo(0.15 * s, 0); c.lineTo(0.22 * s, -0.12 * s); c.lineTo(0.3 * s, -0.1 * s); c.lineTo(0.24 * s, -0.22 * s); c.lineTo(0.12 * s, -0.2 * s); c.lineTo(0.02 * s, -0.08 * s); c.lineTo(-0.15 * s, -0.12 * s); c.lineTo(-0.32 * s, -0.3 * s); c.lineTo(-0.25 * s, -0.08 * s); c.closePath(); c.fill(); c.restore(); }
    // (the bees, about their skeps)
    if (M === 11) { c.fillStyle = "#2a2205"; for (let k = 0; k < 6; k++) { const t = S.frame / 30 + k * 1.7, bx = x - Gm.hw * s - (0.6 + 0.5 * Math.sin(t * 1.3 + k)) * s, by = y - (0.6 + 0.35 * Math.sin(t * 2.1 + k * 2)) * s;
      c.fillStyle = "#f2c12e"; c.beginPath(); c.ellipse(bx, by, 0.035 * s, 0.025 * s, 0, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,0.6)"; c.beginPath(); c.ellipse(bx, by - 0.03 * s, 0.025 * s, 0.015 * s, 0, 0, 7); c.fill(); } }
  }
  function drawHouseFront(H0, x, y) {
    const c = ctx, s = T;
    const hz = houseHz(), way = hz ? ":hz" : "";
    if (H0.small) { drawSprite(sprite(`smallhouse:${H0.x}:${H0.row}:${H0.style}${way}`, 1.4, 1.6, 0.7, 1.35, (g, u) => hz ? housePaint(g, u, null, H0, true) : paintSmallHouse(g, u, H0)), x, y); return; }
    const st = S.styles[H0.style % S.styles.length]; if (!st) return;
    drawSprite(sprite(`house:${H0.x}:${H0.row}:${H0.style}${way}`, 8, 7.2, 4, 6.4, (g, u) => hz ? housePaint(g, u, st, H0, false) : paintHouse(g, u, st, H0)), x, y);
    // (2026-12-01: the front's details each frame, by Hazel when the houses are, Houses.hz's front)
    if (hz) { for (;;) { HSH.at[0] = 0; try { HSH.fn.front(s, S.frame, x, y, H0.x, st.more === 2 ? 1 : -1, st.roofc, st.roof, st.more, S.windNow || 0, HSH.buf, HSH.at); }
        catch (e) { if (e && e.$invalid === "IndexOutOfBounds" && HSH.buf.length < 1 << 26) { HSH.buf = new Float32Array(HSH.buf.length * 2); continue; } throw e; } break; }
      replayCalls(HSH.buf, HSH.at[0]); }
    else houseFrontJS(H0, x, y, st);
  }
  // (the smoke from each tree house's chimney near the view)
  function houseSmoke() {
    if (S.frame % 11) return; const mid = S.cam.x + VW / 2;
    for (const hs of S.houses) { if (hs.small || Math.abs(hs.x - mid) > VW) continue; const st = S.styles[hs.style % S.styles.length]; if (!st) continue; const [cx, cy] = houseGeom(st).chim;
      S.smoke.push({ x: hs.x + 0.5 + cx + (rand() - 0.5) * 0.1, y: hs.row + cy - 0.3, r: 0.12, life: 0, drift: 0.003 + rand() * 0.004 }); }
  }
  // a thing in a room (World.furnish), its left edge at x, standing on the floor at y, w its width (all in pixels)
  // ---- things: begin (2026-12-01; Matthew: "let's get to 100% of all draw code first") The rooms' and houses' things in Hazel
  // (draw/Things.hz): each thing's calls into a buffer and replayed onto the canvas, the same calls with the same numbers
  // (node/things-check.mjs, every kind at sizes and frames)
  const ITH = { mode: ["act", "js"].includes(Q.get("things")) ? Q.get("things") : kept("things", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
    buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0 };
  async function thingsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!ITH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Things.hz?v=" + Date.now())]); ITH.src = { pre, mod }; } }
    catch (e) { ITH.err = String(e && e.message || e); return { ok: false, err: ITH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(ITH.src.pre, ITH.src.mod), modules: [{ name: "Things", text: ITH.src.mod }], tail: "(thing = Things.thing, room = Things.room)" }); }
    catch (e) { ITH.err = String(e && e.message || e); return { ok: false, err: ITH.err }; }
    ITH.ms = TNOW() - t0; ITH.fn = J && J.ok && J.compiled && J.value && typeof J.value.thing === "function" && typeof J.value.room === "function" ? J.value : null;
    if (!ITH.fn) ITH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!ITH.fn, compiled: !!(J && J.compiled), ms: Math.round(ITH.ms), err: ITH.err };
  }
  const thingsHz = () => ITH.mode !== "js" && !!ITH.fn && !LINE;
  function drawThing(k, x, y, w) {
    if (!thingsHz()) { drawThingJS(k, x, y, w); return; }
    for (;;) { ITH.at[0] = 0; try { ITH.fn.thing(T, S.frame, k, x, y, w, ITH.buf, ITH.at); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds" && ITH.buf.length < 1 << 22) { ITH.buf = new Float32Array(ITH.buf.length * 2); continue; } throw e; }
      break; }
    ITH.calls++; replayCalls(ITH.buf, ITH.at[0]);
  }
  // ---- things: end
  function drawThingJS(k, x, y, w) {
    const c = ctx, s = T, m = x + w / 2;
    const box = (col, bx, by, bw, bh, rr = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(bx, by, bw, bh, rr); c.fill(); };
    const ell = (col, ex, ey, rx, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, 7); c.fill(); };
    const wood = "#8b5a2b", dark = "#5a3a1e";
    switch (k) {
      case 1: box(dark, x, y - 0.9 * s, 0.12 * s, 0.9 * s); box(dark, x + w - 0.12 * s, y - 0.6 * s, 0.12 * s, 0.6 * s); box("#e9e1d0", x + 0.1 * s, y - 0.55 * s, w - 0.2 * s, 0.25 * s, 3); box("#c0392b", x + 0.4 * s, y - 0.5 * s, w - 0.5 * s, 0.22 * s, 3); ell("#fff", x + 0.3 * s, y - 0.62 * s, 0.22 * s, 0.1 * s); box(wood, x, y - 0.3 * s, w, 0.12 * s); break;
      case 2: box(wood, x, y - 0.8 * s, w, 0.1 * s); box(dark, x + 0.1 * s, y - 0.7 * s, 0.08 * s, 0.7 * s); box(dark, x + w - 0.18 * s, y - 0.7 * s, 0.08 * s, 0.7 * s); ell("#e9e1d0", m, y - 0.86 * s, 0.18 * s, 0.05 * s); break;
      case 3: box(dark, x + 0.05 * s, y - 1.05 * s, 0.07 * s, 1.05 * s); box(wood, x, y - 0.5 * s, w, 0.08 * s); box(dark, x + w - 0.1 * s, y - 0.45 * s, 0.07 * s, 0.45 * s); break;
      case 4: box("#7d7068", x, y - 2.2 * s, w, 2.2 * s); box("#5a4f48", x - 0.1 * s, y - 1.5 * s, w + 0.2 * s, 0.14 * s); box("#1a120c", x + 0.25 * s, y - 1.25 * s, w - 0.5 * s, 1.25 * s, [0.4 * s, 0.4 * s, 0, 0]);
        { const f = Math.sin(S.frame / 4) * 0.08 * s; ell("#f59e0b", m, y - 0.35 * s, 0.32 * s, 0.32 * s + f); ell("#fde047", m, y - 0.25 * s, 0.16 * s, 0.2 * s - f / 2); } break;
      case 5: box("#2d2d2d", x, y - 1.1 * s, w, 1.1 * s, 3); box("#444", x - 0.05 * s, y - 1.15 * s, w + 0.1 * s, 0.1 * s); box("#c2410c", x + 0.2 * s, y - 0.6 * s, 0.35 * s, 0.25 * s); box("#888", x + w * 0.6, y - 1.35 * s, 0.3 * s, 0.22 * s, 2); break;
      case 6: { const sy = y - 2.4 * s; box(wood, x, sy, w, 0.08 * s); box(wood, x, sy + 0.7 * s, w, 0.08 * s); for (let j = 0; j < Math.floor(w / (0.3 * s)); j++) { box(["#d97706", "#65a30d", "#b91c1c", "#e5e7eb"][j % 4], x + 0.08 * s + j * 0.3 * s, sy - 0.32 * s, 0.2 * s, 0.32 * s, 2); box(["#92400e", "#e5e7eb", "#4d7c0f"][j % 3], x + 0.1 * s + j * 0.3 * s, sy + 0.4 * s, 0.18 * s, 0.3 * s, 2); } break; }
      case 7: box("#8b5a2b", x, y - 1 * s, w, 1 * s, 0.25 * s); box("#555", x, y - 0.8 * s, w, 0.06 * s); box("#555", x, y - 0.25 * s, w, 0.06 * s); break;
      case 8: box("#6b4a2b", m - 0.25 * s, y - 0.45 * s, 0.5 * s, 0.45 * s); c.fillStyle = "#3a3a3a"; c.beginPath(); c.moveTo(x, y - 0.65 * s); c.lineTo(x + w, y - 0.65 * s); c.lineTo(x + w - 0.2 * s, y - 0.45 * s); c.lineTo(x + 0.2 * s, y - 0.45 * s); c.fill(); break;
      case 9: c.fillStyle = "#7a4a2a"; c.beginPath(); c.moveTo(x, y - 0.3 * s); c.lineTo(x + w, y - 0.55 * s); c.lineTo(x + w, y - 0.15 * s); c.closePath(); c.fill(); box("#3a2a1a", x + w - 0.1 * s, y - 0.5 * s, 0.2 * s, 0.4 * s); break;
      case 10: box(wood, x, y - 0.9 * s, w, 0.12 * s); box(dark, x + 0.1 * s, y - 0.8 * s, 0.1 * s, 0.8 * s); box(dark, x + w - 0.2 * s, y - 0.8 * s, 0.1 * s, 0.8 * s); box("#777", x + 0.3 * s, y - 1.15 * s, 0.5 * s, 0.08 * s); box("#a0522d", x + 0.3 * s, y - 1.12 * s, 0.12 * s, 0.25 * s);
        c.strokeStyle = "#555"; c.lineWidth = Math.max(1, s / 16); for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(x + w * 0.5 + j * 0.2 * s, y - 2.2 * s); c.lineTo(x + w * 0.5 + j * 0.2 * s, y - 1.7 * s); c.stroke(); } break;
      case 11: box(dark, x, y - 2.4 * s, w, 2.4 * s); for (let r = 0; r < 4; r++) for (let j = 0; j < Math.floor(w / (0.13 * s)) - 1; j++) box(["#b91c1c", "#1d4ed8", "#15803d", "#a16207", "#7e22ce"][(r * 3 + j) % 5], x + 0.08 * s + j * 0.13 * s, y - 2.3 * s + r * 0.58 * s, 0.1 * s, 0.45 * s); break;
      case 12: box(wood, x, y - 0.85 * s, w, 0.1 * s); box(dark, x + 0.05 * s, y - 0.75 * s, 0.4 * s, 0.75 * s); box(dark, x + w - 0.12 * s, y - 0.75 * s, 0.08 * s, 0.75 * s); box("#f5f0e1", x + w - 0.4 * s, y - 1.05 * s, 0.08 * s, 0.2 * s); ell("#fde047", x + w - 0.36 * s, y - 1.12 * s, 0.05 * s, 0.08 * s); box("#e9e1d0", x + 0.5 * s, y - 0.9 * s, 0.4 * s, 0.05 * s); break;
      case 13: c.fillStyle = "#9a6a3a"; c.beginPath(); c.moveTo(x, y - 0.8 * s); c.lineTo(x + w, y - 0.8 * s); c.lineTo(x + w - 0.15 * s, y); c.lineTo(x + 0.15 * s, y); c.fill(); box("#7dd3fc", x + 0.05 * s, y - 0.75 * s, w - 0.1 * s, 0.1 * s); box("#555", x, y - 0.55 * s, w, 0.05 * s); break;
      case 14: box("#3f6212", m - 0.12 * s, y - 1.3 * s, 0.24 * s, 1.3 * s); box("#4d7c0f", m - 0.2 * s, y - 1.35 * s, 0.4 * s, 0.1 * s); c.strokeStyle = "#3f6212"; c.lineWidth = 0.08 * s; c.beginPath(); c.moveTo(m, y - 1.25 * s); c.lineTo(m + 0.45 * s, y - 1.55 * s); c.stroke(); box("#3f6212", m + 0.1 * s, y - 1.0 * s, 0.25 * s, 0.08 * s); break;
      case 15: box(wood, x, y - 1 * s, w, 0.1 * s); box(dark, x + 0.08 * s, y - 0.9 * s, 0.08 * s, 0.9 * s); box(dark, x + w - 0.16 * s, y - 0.9 * s, 0.08 * s, 0.9 * s); ell("#e5e7eb", m, y - 1.08 * s, 0.25 * s, 0.08 * s); box("#94a3b8", m - 0.25 * s, y - 1.9 * s, 0.5 * s, 0.6 * s, 0.25 * s); break;
      case 16: box("#5a3a1e", x, y - 0.4 * s, w, 0.4 * s); for (let j = 0; j < Math.floor(w / (0.25 * s)); j++) { const mx = x + 0.15 * s + j * 0.25 * s; box("#f5f0e1", mx - 0.03 * s, y - 0.6 * s, 0.06 * s, 0.2 * s); ell(j % 2 ? "#c2410c" : "#e8d9b5", mx, y - 0.62 * s, 0.12 * s, 0.06 * s); } break;
      case 17: box(wood, x, y - 2 * s, 0.1 * s, 2 * s); box(wood, x + w - 0.1 * s, y - 2 * s, 0.1 * s, 2 * s); box(wood, x, y - 2 * s, w, 0.1 * s); box(wood, x, y - 0.9 * s, w, 0.1 * s);
        c.strokeStyle = "#d4a373"; c.lineWidth = Math.max(1, s / 30); for (let j = 1; j < 10; j++) { c.beginPath(); c.moveTo(x + j * w / 10, y - 1.9 * s); c.lineTo(x + j * w / 10, y - 0.9 * s); c.stroke(); } box("#b45309", x + 0.15 * s, y - 1.5 * s, w - 0.3 * s, 0.4 * s); break;
      case 18: c.strokeStyle = wood; c.lineWidth = 0.08 * s; c.beginPath(); c.arc(x + w * 0.6, y - 0.85 * s, 0.42 * s, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x + w * 0.6, y - 0.85 * s); c.lineTo(x + w * 0.6, y); c.moveTo(x, y); c.lineTo(x + 0.3 * s, y - 0.6 * s); c.stroke();
        c.save(); c.translate(x + w * 0.6, y - 0.85 * s); c.rotate(S.frame / 20); c.lineWidth = Math.max(1, s / 24); c.beginPath(); for (let j = 0; j < 4; j++) { c.moveTo(0, 0); c.lineTo(Math.cos(j * 0.8) * 0.4 * s, Math.sin(j * 0.8) * 0.4 * s); } c.stroke(); c.restore(); box("#f5f0e1", x + 0.15 * s, y - 0.95 * s, 0.2 * s, 0.25 * s, 3); break;
      case 19: box("#9a6a3a", m - 0.22 * s, y - 0.9 * s, 0.44 * s, 0.9 * s, 0.1 * s); box(dark, m - 0.03 * s, y - 1.3 * s, 0.06 * s, 0.4 * s); break;
      case 20: box(dark, x, y - 2.6 * s, w, 2.6 * s, 0.15 * s); ell("#f5f0e1", m, y - 2.15 * s, w * 0.35, w * 0.35); c.strokeStyle = "#333"; c.lineWidth = Math.max(1, s / 24); c.beginPath(); c.moveTo(m, y - 2.15 * s); c.lineTo(m, y - 2.3 * s); c.moveTo(m, y - 2.15 * s); c.lineTo(m + 0.1 * s, y - 2.15 * s); c.stroke();
        { const a = Math.sin(S.frame / 30) * 0.35; c.strokeStyle = "#c8a032"; c.lineWidth = Math.max(1, s / 20); c.beginPath(); c.moveTo(m, y - 1.7 * s); c.lineTo(m + Math.sin(a) * 0.8 * s, y - 1.7 * s + Math.cos(a) * 0.8 * s); c.stroke(); ell("#c8a032", m + Math.sin(a) * 0.8 * s, y - 1.7 * s + Math.cos(a) * 0.8 * s, 0.1 * s, 0.1 * s); } break;
      case 21: { const a = Math.sin(S.frame / 40) * 0.06; c.save(); c.translate(m, y); c.rotate(a); box(wood, -w / 2, -0.55 * s, w, 0.08 * s); box(dark, w / 2 - 0.12 * s, -1.2 * s, 0.08 * s, 0.7 * s); c.strokeStyle = dark; c.lineWidth = 0.07 * s; c.beginPath(); c.moveTo(-w / 2, -0.05 * s); c.quadraticCurveTo(0, 0.12 * s, w / 2, -0.05 * s); c.stroke(); box(dark, -w / 2 + 0.1 * s, -0.5 * s, 0.07 * s, 0.45 * s); c.restore(); break; }
      case 22: box("#a16207", x, y - 1.3 * s, w, 1.3 * s, 3); box("#ca8a04", x + 0.08 * s, y - 1.2 * s, w - 0.16 * s, 0.5 * s, 2); box("#bfe3f5", x + 0.15 * s, y - 1.15 * s, w - 0.3 * s, 0.3 * s, 2); box("#888", x + w - 0.2 * s, y - 0.6 * s, 0.08 * s, 0.2 * s); break;
      case 23: box("#9f1239", x, y - 0.06 * s, w, 0.06 * s); box("#f59e0b", x + 0.2 * s, y - 0.06 * s, w - 0.4 * s, 0.03 * s); break;
      case 25: c.fillStyle = "#c9a26b"; c.beginPath(); c.moveTo(x, y - 0.8 * s); c.quadraticCurveTo(m, y + 0.1 * s, x + w, y - 0.8 * s); c.lineTo(x + w - 0.1 * s, y - 0.35 * s); c.lineTo(x + 0.1 * s, y - 0.35 * s); c.fill(); box("#bae6fd", x + 0.15 * s, y - 0.75 * s, w - 0.3 * s, 0.2 * s, 3); break;
      case 26: box("#7a4a2a", x, y - 0.7 * s, w, 0.7 * s, 3); box("#5a3a1e", x, y - 0.7 * s, w, 0.2 * s, 3); box("#c8a032", m - 0.06 * s, y - 0.55 * s, 0.12 * s, 0.15 * s); break;
      case 27: box("#8e8a80", x, y - 1 * s, w, 1 * s, 0.1 * s); c.fillStyle = "rgba(0,0,0,0.2)"; for (let j = 0; j < 3; j++) c.fillRect(x, y - 0.33 * s * (j + 1), w, Math.max(1, s / 20)); box(dark, x + 0.1 * s, y - 2.1 * s, 0.1 * s, 1.1 * s); box(dark, x + w - 0.2 * s, y - 2.1 * s, 0.1 * s, 1.1 * s); box(dark, x + 0.1 * s, y - 2.1 * s, w - 0.2 * s, 0.1 * s);
        box("#6b6b6b", m - 0.15 * s, y - 1.75 * s + Math.sin(S.frame / 50) * 0.2 * s, 0.3 * s, 0.3 * s, 2); break;
      case 28: box("#b45309", m - 0.25 * s, y - 0.45 * s, 0.5 * s, 0.45 * s, [0, 0, 0.1 * s, 0.1 * s]); c.strokeStyle = "#15803d"; c.lineWidth = 0.08 * s; for (let j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(m, y - 0.45 * s); c.quadraticCurveTo(m + j * 0.25 * s, y - 1.2 * s, m + j * 0.38 * s, y - 0.8 * s); c.stroke(); } break;
      case 29: box("#7c2d12", x, y - 2.6 * s, w, 1.3 * s); box("#f59e0b", x + 0.1 * s, y - 2.5 * s, w - 0.2 * s, 1.1 * s); ell("#15803d", m, y - 2 * s, w * 0.3, 0.3 * s); box(dark, x - 0.05 * s, y - 2.65 * s, w + 0.1 * s, 0.08 * s); break;
      case 30: box(wood, x, y - 0.8 * s, w, 0.12 * s); for (const f of [0.1, 0.5, 0.88]) box(dark, x + w * f - 0.05 * s, y - 0.7 * s, 0.1 * s, 0.7 * s); box(dark, x + 0.1 * s, y - 0.4 * s, w - 0.2 * s, 0.08 * s);
        for (let j = 0; j < Math.floor(w / (0.6 * s)); j++) { ell("#e9e1d0", x + 0.4 * s + j * 0.6 * s, y - 0.86 * s, 0.17 * s, 0.05 * s); } break;
      case 31: box("#8e8a80", x, y - 0.9 * s, w, 0.9 * s, 2); box("#6b6b6b", x + 0.1 * s, y - 0.85 * s, w - 0.2 * s, 0.25 * s, 2); box("#9a6a3a", x + w - 0.45 * s, y - 1.25 * s, 0.35 * s, 0.35 * s, 2); break;
      case 32: c.strokeStyle = "#7a7a7a"; c.lineWidth = 0.18 * s; c.beginPath(); c.arc(m, y - 0.75 * s, 0.35 * s, 0, 7); c.stroke(); box(dark, x, y - 0.5 * s, w, 0.08 * s); box(dark, x + 0.05 * s, y - 0.45 * s, 0.08 * s, 0.45 * s); box(dark, x + w - 0.13 * s, y - 0.45 * s, 0.08 * s, 0.45 * s); break;
      case 33: box(dark, m - 0.05 * s, y - 0.7 * s, 0.1 * s, 0.7 * s); ell("#2563eb", m, y - 0.95 * s, 0.25 * s, 0.25 * s); ell("#16a34a", m - 0.05 * s, y - 1 * s, 0.1 * s, 0.13 * s); break;
      case 34: c.strokeStyle = "#333"; c.lineWidth = Math.max(1, s / 20); c.beginPath(); c.moveTo(m, y - 1.4 * s); c.lineTo(m, y - 0.95 * s); c.stroke(); ell("#2d2d2d", m, y - 0.75 * s, 0.3 * s, 0.24 * s); ell("#f59e0b", m, y - 0.2 * s, 0.25 * s, 0.18 * s); break;
      case 35: box(dark, x, y - 2.2 * s, w, 0.08 * s); for (let j = 0; j < 3; j++) box(["#166534", "#7c2d12", "#1e3a8a"][j], x + 0.1 * s + j * 0.28 * s, y - 2.15 * s, 0.24 * s, 0.9 * s, [0, 0, 0.1 * s, 0.1 * s]); break;
      case 36: box(dark, x, y - 2.2 * s, 0.1 * s, 2.2 * s); box(dark, x + w - 0.1 * s, y - 2.2 * s, 0.1 * s, 2.2 * s); for (const yy of [0.35, 1.35]) { box(wood, x, y - yy * s, w, 0.1 * s); box("#1d4ed8", x + 0.2 * s, y - (yy + 0.22) * s, w - 0.3 * s, 0.2 * s, 3); ell("#fff", x + 0.3 * s, y - (yy + 0.28) * s, 0.18 * s, 0.08 * s); } break;
    }
  }
  // (Matthew: "the interior of the beaver dams' house structures should be shown", with a cutaway of a lodge) A lodge in
  // cutaway, as the world is: a dome of sticks and mud on the river's bed (or on the bank), stones round its foot; inside, its
  // chamber, dry, just above the water: the feeding floor, peeled sticks on it, and the nest, higher, its bedding of shredded
  // wood; two tunnels from the floor down through the base to the entrances under the water; the air vent at the top, where
  // the sticks are loose; and the beavers resting in it, curled up asleep
  function lodgeBeavers(c, s, mid, cx, fy, chW) {
    let n = 0;
    for (const B of S.beavers) { if (B.b.job !== 0 || Math.abs(B.b.lodge - mid) > 4) continue; const x = cx + chW * (0.45 + 0.22 * n) - (n > 1 ? chW * 0.9 : 0), y = fy - s * (n > 1 ? 0.12 : 0.36); n++;
      c.fillStyle = "#3b2a1e"; c.beginPath(); c.ellipse(x - s * 0.2, y - s * 0.05, s * 0.2, s * 0.07, -0.4, 0, 7); c.fill();
      c.fillStyle = "#7a4a28"; c.beginPath(); c.ellipse(x, y - s * 0.17, s * 0.3, s * 0.18, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + s * 0.24, y - s * 0.12, s * 0.13, s * 0.1, 0, 0, 7); c.fill();
      c.strokeStyle = "#1a1008"; c.lineWidth = Math.max(1, s / 30); c.beginPath(); c.arc(x + s * 0.27, y - s * 0.15, s * 0.03, 0.2, Math.PI - 0.2); c.stroke();
      if (Math.floor(performance.now() / 900 + n) % 3 === 0) { c.fillStyle = "rgba(255,255,255,0.7)"; c.font = `${Math.round(0.28 * s)}px sans-serif`; c.fillText("z", x + s * 0.3, y - s * 0.45); } }
  }
  // (a lodge drawn once for each height of its water, its 140 sticks among them, and the beavers asleep in it drawn over it each
  // frame: performance, Matthew: "it seems like there are performance challenges now")
  // (a kept picture painted by Hazel: its calls into a buffer of its own, the buffer made twice as large while a write falls past its
  // end (compiled Hazel throws IndexOutOfBounds there), then replayed onto the picture's canvas)
  function hzPaint(g, P, call) {
    for (;;) { P.at[0] = 0; try { call(); } catch (e) { if (e && e.$invalid === "IndexOutOfBounds" && P.buf.length < 1 << 26) { P.buf = new Float32Array(P.buf.length * 2); continue; } throw e; } break; }
    P.calls = (P.calls || 0) + 1; const k = ctx; ctx = g; try { replayCalls(P.buf, P.at[0]); } finally { ctx = k; }
  }
  function drawLodgeCached(L, s) {
    const R = L.river, mid = L.x + L.w / 2, k = Math.floor(mid) - R.x, inCh = k >= 0 && k < R.w, base = inCh ? R.bed[k] : surf0[Math.max(0, Math.min(WW - 1, Math.floor(mid)))], lvl = R.level;
    const W = (L.w / 2 + 1.1) * s, cx = mid * s, by = base * s, topY = (Math.min(lvl, base) - 3.3) * s, key = lvl + ":" + base + ":" + s + (LINE ? ":line" : "");
    if (!L.cache || L.cache.key !== key) { if (L.cache) dropCanvas(L.cache.cv); const x0 = cx - W - s, y0 = topY - s, cv2 = newCanvas(2 * W + 2 * s, by - topY + 2.5 * s);
      const g = cv2.getContext("2d"); g.translate(-x0, -y0);
      // (2026-12-01: the body painted by Hazel when the lodges are, Lodges.hz's body, into a buffer of its own: this runs inside the
      // replay of the lodges' buffer, opcode 26)
      if (LDH.mode !== "js" && LDH.fn && !LINE) { const P = LDH.pic || (LDH.pic = { buf: new Float32Array(1 << 13), at: new Int32Array(1), calls: 0 }); hzPaint(g, P, () => LDH.fn.body(s, Math.PI, L.x, L.w, base, lvl, P.buf, P.at)); }
      else drawLodge(L, s, LINE ? lineCtx(g) : g, "body");
      L.cache = { key, cv: cv2, x0, y0 }; }
    ctx.drawImage(L.cache.cv, L.cache.x0, L.cache.y0); drawLodge(L, s, ctx, "beavers");
  }
  function drawLodge(L, s, cc = ctx, part = "all") {
    const c = cc, R = L.river, mid = L.x + L.w / 2, k = Math.floor(mid) - R.x, inCh = k >= 0 && k < R.w;
    const base = inCh ? R.bed[k] : surf0[Math.max(0, Math.min(WW - 1, Math.floor(mid)))], lvl = R.level, r = seededR(L.x * 7 + 3);
    const cx = mid * s, by = base * s, W = (L.w / 2 + 1.1) * s, topY = (Math.min(lvl, base) - 3.3) * s, ry = by - topY;
    const dome = () => { c.beginPath(); c.moveTo(cx - W, by); c.bezierCurveTo(cx - W, by - ry * 0.75, cx - W * 0.55, topY, cx, topY); c.bezierCurveTo(cx + W * 0.55, topY, cx + W, by - ry * 0.75, cx + W, by); c.closePath(); };
    if (part === "beavers") { lodgeBeavers(c, s, mid, cx, (lvl - 0.15) * s, W * 0.62); return; }
    // (the mass: mud packed among the sticks)
    c.fillStyle = "#5e4128"; dome(); c.fill();
    c.save(); dome(); c.clip();
    c.lineCap = "round";
    for (let j = 0; j < 140; j++) { const a = r(j) * Math.PI, d = 0.55 + 0.45 * r(j + 300), x = cx + Math.cos(a) * W * d * (r(j + 600) < 0.5 ? -1 : 1), y = by - Math.sin(a) * ry * d * (0.4 + 0.6 * r(j + 900)) + (r(j + 1200) - 0.5) * s * 0.3;
      const ang = (r(j + 1500) - 0.5) * 2.4, len = s * (0.4 + 0.7 * r(j + 1800));
      c.strokeStyle = ["#8a6440", "#a07a4a", "#6b4a2b", "#c4a274", "#4a3220"][j % 5]; c.lineWidth = Math.max(1, s * (0.05 + 0.05 * r(j + 2100)));
      c.beginPath(); c.moveTo(x - Math.cos(ang) * len / 2, y - Math.sin(ang) * len / 2); c.lineTo(x + Math.cos(ang) * len / 2, y + Math.sin(ang) * len / 2); c.stroke(); }
    // (the chamber: a dry room just above the water, its floor a little over the waterline; the nest higher, to the east)
    const fy = (lvl - 0.15) * s, chH = Math.min(1.7 * s, (fy - topY) * 0.66), chW = W * 0.62;
    c.fillStyle = "#24170d"; c.beginPath(); c.moveTo(cx - chW, fy); c.bezierCurveTo(cx - chW, fy - chH * 0.9, cx - chW * 0.4, fy - chH * 1.1, cx + chW * 0.1, fy - chH); c.bezierCurveTo(cx + chW * 0.7, fy - chH * 1.15, cx + chW * 1.05, fy - chH * 0.8, cx + chW, fy - s * 0.25); c.lineTo(cx + chW * 0.3, fy - s * 0.25); c.lineTo(cx + chW * 0.25, fy); c.closePath(); c.fill();
    c.fillStyle = "#4a3220"; c.fillRect(cx - chW, fy - s * 0.06, chW * 1.25, s * 0.1); c.fillRect(cx + chW * 0.25, fy - s * 0.31, chW * 0.75, s * 0.1);
    c.strokeStyle = "#d8c48a"; c.lineWidth = Math.max(1, s / 28); c.beginPath();
    for (let j = 0; j < 26; j++) { const x = cx + chW * (0.3 + 0.65 * r(j + 2400)), y = fy - s * (0.32 + 0.12 * r(j + 2500)); c.moveTo(x, y); c.lineTo(x + s * (r(j + 2600) - 0.5) * 0.4, y - s * 0.04 * r(j + 2700)); } c.stroke();
    c.strokeStyle = "#e8d8b0"; c.lineWidth = Math.max(1, s / 16); c.beginPath(); for (let j = 0; j < 3; j++) { const x = cx - chW * (0.8 - 0.25 * j); c.moveTo(x, fy - s * 0.1); c.lineTo(x + s * 0.35, fy - s * 0.14); } c.stroke();
    // (two tunnels down from the floor, through the base, to the entrances under the water)
    c.strokeStyle = "#1b2833"; c.lineWidth = s * 0.42;
    for (const [x0, x1] of [[cx - chW * 0.55, cx - W * 0.85], [cx - chW * 0.1, cx + W * 0.2]]) { c.beginPath(); c.moveTo(x0, fy - s * 0.05); c.quadraticCurveTo((x0 + x1) / 2, fy + (by - fy) * 0.35, x1, by - s * 0.35); c.stroke(); }
    // (the air vent, loose sticks at the top)
    c.strokeStyle = "rgba(255,240,210,0.25)"; c.lineWidth = Math.max(1, s / 20); c.beginPath(); for (let j = 0; j < 5; j++) { const x = cx + (j - 2) * s * 0.12; c.moveTo(x, topY + s * 0.1); c.lineTo(x + s * 0.05, topY + s * 0.5); } c.stroke();
    // (the beavers resting, curled up asleep in the nest)
    if (part === "all") lodgeBeavers(c, s, mid, cx, fy, chW);
    c.restore();
    c.strokeStyle = "#3a2818"; c.lineWidth = Math.max(1, s / 14); dome(); c.stroke();
    // (stones round its foot)
    for (let j = 0; j < 7; j++) { c.fillStyle = ["#8a8580", "#a39e98", "#6f6a66"][j % 3]; c.beginPath(); c.ellipse(cx - W + (j + 0.5) * W * 2 / 7, by - s * 0.08, s * (0.18 + 0.1 * r(j + 3000)), s * 0.12, 0, 0, 7); c.fill(); }
  }
  // (Matthew: "let's have the beavers produce logs from the fallen tree in stages, not instantly", "doing DFS ideally") A felled
  // tree lies where it fell, its limbs as it grew them (the same limbs it was drawn with; a pine's boughs, a willow's arching
  // limbs), and the beavers cut it up a log at a time, depth first: down each limb to its ends, each limb's own limbs cut
  // before it, the thinnest twigs going with the limb they grow on, and the trunk last, in three logs, its top first. Each cut
  // is a log onto the pile beside it (World.beaver's cut), and that piece is gone from the tree on the ground
  function subCubic(P, f) { const lerp2 = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], a = lerp2(P[0], P[1]), b = lerp2(P[1], P[2]), c2 = lerp2(P[2], P[3]), d = lerp2(a, b), e = lerp2(b, c2), m = lerp2(d, e); return [P[0], a, d, m]; }
  function fallenOf(t) {
    const hT = t.h * (t.kind === 4 ? 1.1 : 1), segs = [];
    if (t.kind === 1 || t.kind === 4) { const H = hT * (t.kind === 1 ? 0.9 : 0.55), r = seededR(t.seed + 5);
      segs.push({ P: [[0, 0], [0.05, -H * 0.33], [-0.05, -H * 0.66], [0, -H]], w0: t.kind === 1 ? 0.32 : 0.55, w1: t.kind === 1 ? 0.08 : 0.35, lvl: 3, k: 1, parent: -1 });
      const n = t.kind === 1 ? 5 + Math.floor(t.h / 3) : 4;
      for (let j = 0; j < n; j++) { const sd = j % 2 ? 1 : -1, y0 = t.kind === 1 ? -H * (0.22 + 0.7 * j / n) : -H * (0.85 + 0.03 * j), len = t.kind === 1 ? 0.5 + 1.4 * (1 - j / n) : hT * (0.3 + 0.08 * r(j));
        const ex = sd * len, ey = y0 + (t.kind === 1 ? 0.25 * len : -0.2 * len);
        segs.push({ P: [[0, y0], [sd * len * 0.35, y0 - 0.1 * len], [sd * len * 0.7, ey - 0.05], [ex, ey + (t.kind === 4 ? len * 0.4 : 0)]], w0: t.kind === 1 ? 0.12 : 0.24, w1: 0.05, lvl: 0, k: j + 2, parent: 0 }); } }
    else { const fr = leafyFrame(t.seed + 1, TREE_LOOK[t.kind] || TREE_LOOK[0]), k = hT / 330, ti = fr.L.segs.length - 1;
      for (const sg of fr.L.segs) segs.push({ P: sg.P.map(([x, y]) => [x * k, y * k]), w0: sg.w0 * k, w1: sg.w1 * k, lvl: sg.lvl, k: sg.k, parent: sg.parent === -2 ? ti : sg.parent ?? -1 });
      const tr = segs.splice(ti, 1)[0]; segs.unshift(tr); for (const sg of segs) if (sg !== tr) sg.parent = sg.parent === ti ? 0 : sg.parent < ti ? sg.parent + 1 : sg.parent; tr.parent = -1; }
    // (the pieces, depth first: each limb after its own limbs; the trunk last, top first)
    const kids = segs.map(() => []); segs.forEach((sg, i) => { if (sg.parent >= 0) kids[sg.parent].push(i); });
    const pieces = [], visit = i => { for (const c of kids[i]) visit(c); if (i === 0) pieces.push({ i: 0, to: 2 / 3 }, { i: 0, to: 1 / 3 }, { i: 0, to: 0 }); else if (segs[i].w0 >= 0.1) pieces.push({ i }); };
    visit(0);
    return { segs, pieces, trunk: 1, gone: new Uint8Array(segs.length) };
  }
  function cutPiece(fl) { const p = fl.F.pieces[fl.k++]; if (!p) return; if (p.i === 0) fl.F.trunk = p.to; else fl.F.gone[p.i] = 1; }
  const fallenLRU = [];   // (0.0.115: the fallen trees whose pictures are kept, the last few drawn: each is millions of pixels)
  function drawFallen(fl, s) {
    const t = fl.t, hT = t.h * (t.kind === 4 ? 1.1 : 1) + 3, x = (t.x + 0.5) * s, gy = landY(t.x) * s, key = fl.k + ":" + s + (LINE ? ":line" : "");
    if (!fl.pic || fl.pic.key !== key) { if (fl.pic) dropCanvas(fl.pic.cv); const ox = hT * s, oy = hT * 0.8 * s, cv2 = newCanvas(2 * hT * s, (hT * 0.8 + 2.5) * s);
      const g = cv2.getContext("2d"); g.translate(ox - x, oy - gy);
      // (2026-12-01: painted by Hazel when the trees are, Trees.hz's fallen: the limbs as fallenOf has them, which taken, how much trunk
      // is left, and the land's row under each column along it, handed in)
      if (treesHz()) { const F = fl.F, dir = t.fallDir || 1, lt = hyp(F.segs[0].P[3][0], F.segs[0].P[3][1]), ground = [];
        for (let k = 1; k <= lt; k++) { const c = t.x + dir * k; if (inside(c, 0)) ground.push(landY(c)); }
        const ls = F.segs.map((sg, j) => ({ x0: sg.P[0][0], y0: sg.P[0][1], x1: sg.P[1][0], y1: sg.P[1][1], x2: sg.P[2][0], y2: sg.P[2][1], x3: sg.P[3][0], y3: sg.P[3][1], w0: sg.w0, w1: sg.w1, lvl: sg.lvl, k: sg.k, parent: sg.parent, gone: !!F.gone[j] }));
        const Pk = TRH.pic || (TRH.pic = { buf: new Float32Array(1 << 14), at: new Int32Array(1), calls: 0 }); hzPaint(g, Pk, () => TRH.fn.fallen(s, Math.PI, t.kind, t.x, dir, landY(t.x), ground, ls, F.trunk, Pk.buf, Pk.at)); }
      else paintFallen(LINE ? lineCtx(g) : g, fl, s);
      fl.pic = { key, cv: cv2, ox, oy };
      fallenLRU.push(fl); while (fallenLRU.length > (IOS ? 2 : 8)) { const o = fallenLRU.shift(); if (o !== fl && o.pic) { dropCanvas(o.pic.cv); o.pic = null; } } }
    ctx.drawImage(fl.pic.cv, x - fl.pic.ox, gy - fl.pic.oy);
  }
  function paintFallen(ctx, fl, s) {
    const t = fl.t, F = fl.F, dir = t.fallDir || 1, gy = landY(t.x), x = (t.x + 0.5) * s, half = F.segs[0].w0 / 2;
    const seen = i => { for (let j = i; j > 0; j = F.segs[j].parent) if (F.gone[j]) return false; return i === 0 ? F.trunk > 0 : !F.gone[i]; };
    const L = { segs: [], tips: [], mids: [], joints: [] };
    F.segs.forEach((sg, i) => { if (!seen(i)) return; const P = i === 0 ? subCubic(sg.P, F.trunk) : sg.P; L.segs.push({ P: P.map(([a, b]) => [a * s, b * s]), w0: sg.w0 * s, w1: (i === 0 ? sg.w0 + (sg.w1 - sg.w0) * F.trunk : sg.w1) * s, lvl: sg.lvl, k: sg.k, base: 0.1 }); });
    if (!L.segs.length) return;
    // (lying along the ground: its trunk tilted up to rest on the highest ground under it, not buried in a bank)
    const Lt = hyp(F.segs[0].P[3][0], F.segs[0].P[3][1]); let hi = gy; for (let k = 1; k <= Lt; k++) { const c = t.x + dir * k; if (inside(c, 0)) hi = Math.min(hi, landY(c)); }
    const tilt = atan2h(Math.max(0, gy - hi) + half, Lt);
    ctx.save(); ctx.translate(x + dir * 0.25 * s, (gy - 0.05) * s - half * s); ctx.rotate(dir * (Math.PI / 2 - tilt));
    drawLimbs(ctx, L, (TREE_LOOK[t.kind] || {}).bark || "#6b4a2b", s, 1);
    // (its leaves, wilting, on the ends of the limbs still on it)
    const greens = t.kind === 1 ? ["#1f5f3a", "#245f34"] : t.kind === 4 ? ["#86a92e", "#a2c23e"] : ["#5a7a2a", "#6b8a30", "#7a9a3a"];
    F.segs.forEach((sg, i) => { if (i === 0 || !seen(i) || sg.lvl > 0) return; const [ex, ey] = sg.P[3]; pad(ctx, sg.k % 8, ex * s, ey * s + 0.1 * s, (t.kind === 1 ? 0.004 : 0.006) * s * (sg.k % 2 ? 1 : -1), 0.006 * s, greens[sg.k % greens.length]); });
    ctx.restore();
  }
  // a pile of logs, their cut ends to us, stacked in rows, each row one fewer, as many as are left: bark round each, the pale
  // wood, its rings
  function drawPile(p, x, y) {
    const c = ctx, s = T, rad = 0.25 * s; let base = 1; while (base * (base + 1) / 2 < p.max) base++;
    let k = 0;
    for (let row = 0; row < base && k < p.n; row++) for (let j = 0; j < base - row && k < p.n; j++, k++) {
      const lx = x + (j - (base - row - 1) / 2) * rad * 2.05, ly = y - rad - row * rad * 1.75, rr = rad * (0.9 + 0.15 * ((k * 7 + p.seed) % 5) / 4);
      c.fillStyle = "#4a3020"; c.beginPath(); c.arc(lx, ly, rr, 0, 7); c.fill(); c.fillStyle = "#d9b98a"; c.beginPath(); c.arc(lx, ly, rr * 0.8, 0, 7); c.fill();
      c.strokeStyle = "rgba(140,95,50,0.55)"; c.lineWidth = Math.max(1, s / 40); c.beginPath(); c.arc(lx, ly, rr * 0.5, 0, 7); c.stroke(); c.beginPath(); c.arc(lx, ly, rr * 0.25, 0, 7); c.stroke();
      c.fillStyle = "rgba(255,240,215,0.25)"; c.beginPath(); c.arc(lx - rr * 0.25, ly - rr * 0.25, rr * 0.3, 0, 7); c.fill(); }
  }
  function drawBeaver(B, x, y, swimming) {
    const c = ctx, s = T, f = B.b.face || 1, job = B.b.job;
    if (job === 0) return;   // (in the lodge, resting: drawn there, drawLodge)
    c.save(); c.translate(x, y); c.scale(f, 1);
    const bob = job === 2 || job === 7 ? Math.sin(S.frame / 3) * 0.05 * s : 0;
    c.fillStyle = "#3b2a1e"; c.beginPath(); c.ellipse(-0.55 * s, -0.1 * s, 0.32 * s, 0.11 * s, -0.2, 0, 7); c.fill();   // (the tail, flat)
    c.fillStyle = "#7a4a28"; c.beginPath(); c.ellipse(0, -0.3 * s, 0.42 * s, 0.28 * s, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(0.38 * s, -0.42 * s + bob, 0.2 * s, 0.17 * s, 0, 0, 7); c.fill();
    c.fillStyle = "#1a1008"; c.beginPath(); c.arc(0.45 * s, -0.48 * s + bob, 0.035 * s, 0, 7); c.fill(); c.beginPath(); c.arc(0.57 * s, -0.42 * s + bob, 0.04 * s, 0, 7); c.fill();
    c.fillStyle = "#fde68a"; c.fillRect(0.5 * s, -0.36 * s + bob, 0.06 * s, 0.08 * s);
    c.fillStyle = "#5a3a1e"; c.beginPath(); c.arc(0.28 * s, -0.58 * s + bob, 0.06 * s, 0, 7); c.fill();
    if (!swimming) { c.fillStyle = "#5a3a1e"; c.fillRect(-0.2 * s, -0.1 * s, 0.1 * s, 0.12 * s); c.fillRect(0.2 * s, -0.1 * s, 0.1 * s, 0.12 * s); }
    if (job === 3) { c.fillStyle = "#6b4a2b"; c.beginPath(); c.roundRect(-1.05 * s, -0.56 * s, 1.15 * s, 0.26 * s, 0.12 * s); c.fill(); c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = Math.max(1, s / 30); c.beginPath(); c.moveTo(-0.95 * s, -0.47 * s); c.lineTo(0, -0.47 * s); c.moveTo(-0.9 * s, -0.38 * s); c.lineTo(-0.1 * s, -0.38 * s); c.stroke();
      c.fillStyle = "#d9b98a"; c.beginPath(); c.ellipse(-1.05 * s, -0.43 * s, 0.07 * s, 0.13 * s, 0, 0, 7); c.fill(); c.strokeStyle = "rgba(120,80,40,0.6)"; c.beginPath(); c.ellipse(-1.05 * s, -0.43 * s, 0.035 * s, 0.07 * s, 0, 0, 7); c.stroke(); }
    c.restore();
  }
  // ---- (0.0.125; Matthew: "when we fly into the sky portion of the game world, we don't see enough background stuff --- let's
  // ensure that there are birds up there sometimes, and more clouds, and more detailed pad-style clouds. or storm clouds for
  // storm weather, etc.") The sky: clouds at three depths (far, small, pale and slow; near, big and bright), each depth moving
  // past at its own speed as the view moves (parallax), spread over the whole sky, so that there are always some in view, high
  // or low, and drifting with the wind; each cloud drawn as the trees' leaf pads are, puffs lit on top and shaded beneath, its
  // base flat, painted once at the size it is drawn (never scaled up: that cost the iPad). In a storm (the rain) the sky darkens,
  // the clouds turn grey, a deck of storm clouds rolls in, and now and then lightning. And now and then a flight of birds crosses
  // the view up there: geese in a V, or gulls gliding. All of it only drawn: not in the world's state, nor in a save
  const TNOW = performance.now.bind(performance);   // (the real clock, kept as the page loaded it: a check may tie performance.now to the frame)
  // ---- sky: begin (^ticket(908), trial: node/sky-check.mjs reads the page's sky from here to its end, the same code)
  const SKYC = { list: null, storm: null, seed: -1, drift: 0, at: 0, art: new Map(), flock: null, flockAt: 0, bolt: null };
  const CLOUD_DEPTHS = [{ par: 0.3, n: 190, w: 3.2, a: 0.7 }, { par: 0.5, n: 340, w: 5, a: 0.86 }, { par: 0.72, n: 370, w: 7.5, a: 1 }], CLOUD_SIZES = [0.7, 1, 1.4];   // (each depth's clouds in three sizes; the far ones paler)
  function skyClouds() {
    if (SKYC.list && SKYC.seed === S.seed) return SKYC;
    const r = seededR(S.seed * 17 + 3); let j = 0; const q = () => r(j++);
    const make = (D, n, storm) => { const spanX = WW * D.par + 70, spanY = 118 * D.par + 18, out = [];
      for (let k = 0; k < n; k++) out.push({ D, X: q() * spanX - 30, Y: q() * spanY - 4, spanX, shape: Math.floor(q() * 4), size: Math.floor(q() * 3), spd: 0.6 + q() * 0.8, storm }); return out; };
    SKYC.list = CLOUD_DEPTHS.flatMap(D => make(D, D.n, false));
    SKYC.storm = make({ par: 0.6, n: 0, w: 8, a: 1 }, 420, true);
    SKYC.seed = S.seed; return SKYC;
  }
  // (a cloud's picture: w tiles wide at this tile size; its puffs from its shape; fair or stormy)
  function cloudArt(shape, w, storm) {
    const res = Math.min(T, TCAP), key = `${shape}:${w}:${storm ? 1 : 0}`; let a = SKYC.art.get(key);
    if (a && a.res === res) { SKYC.art.delete(key); SKYC.art.set(key, a); return a; }   // (the last used, last)
    if (a) { dropCanvas(a.cv); SKYC.art.delete(key); }
    while (SKYC.art.size >= 80) { const k0 = SKYC.art.keys().next().value; dropCanvas(SKYC.art.get(k0).cv); SKYC.art.delete(k0); }   // (at most 80 kept, the least used let go: an iPad's canvas memory)
    const Wp = Math.ceil(w * res), Hp = Math.ceil(w * 0.5 * res), cv2 = newCanvas(Wp, Hp), g = cv2.getContext("2d");
    // (2026-12-01: painted by Hazel when the sky is, Sky.hz's cloud, into a buffer of its own: this runs inside the sky's replay)
    if (SKYH.mode !== "js" && SKYH.fn && typeof SKYH.fn.cloud === "function" && !LINE) {
      const P = SKYH.pic || (SKYH.pic = { buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0 }); hzPaint(g, P, () => SKYH.fn.cloud(res, shape, w, !!storm, Math.PI, P.buf, P.at));
      a = { cv: cv2, res, w: Wp, h: Hp }; SKYC.art.set(key, a); return a; }
    const r = seededR(shape * 37 + 11), base = Hp * 0.84, n = 4 + shape % 3, lobes = [];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, rad = Hp * (0.2 + 0.24 * Math.sin(Math.PI * t) * (0.8 + 0.4 * r(i)));
      lobes.push([Wp * (0.14 + 0.72 * t) + (r(i + 10) - 0.5) * Wp * 0.05, base - rad * (0.5 + 0.35 * r(i + 20)), rad]); }
    for (let i = 0; i < n - 1; i++) { const t = (i + 1) / n, rad = Hp * (0.15 + 0.1 * r(i + 30)); lobes.push([Wp * (0.14 + 0.72 * t), base - rad * 0.45, rad]); }
    const C = storm ? { shade: "#3c4454", lit: "#6e7a8b", rim: "#93a0b2", under: "rgba(30,34,44,0.6)" } : { shade: "#b9c8db", lit: "#ffffff", rim: "#eef5fc", under: "rgba(150,170,196,0.55)" };
    const sil = () => { g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x + rr, y); g.arc(x, y, rr, 0, 7); } g.rect(Wp * 0.12, base - Hp * 0.18, Wp * 0.76, Hp * 0.18); };
    g.save(); g.beginPath(); g.rect(0, 0, Wp, base); g.clip();   // (its base flat)
    g.fillStyle = C.shade; sil(); g.fill();
    g.save(); sil(); g.clip();   // (each puff lit on top: the puffs again, a little up and to the left)
    g.fillStyle = C.lit; g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x - rr * 0.1 + rr * 0.9, y - rr * 0.24); g.arc(x - rr * 0.1, y - rr * 0.24, rr * 0.9, 0, 7); } g.fill();
    const gr = g.createLinearGradient(0, base - Hp * 0.4, 0, base); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, C.under); g.fillStyle = gr; g.fillRect(0, 0, Wp, base);   // (shaded beneath)
    g.strokeStyle = C.rim; g.lineWidth = Math.max(1, res * 0.035); g.lineCap = "round";   // (a pale rim on each puff's lit side)
    for (const [x, y, rr] of lobes) { g.beginPath(); g.arc(x - rr * 0.1, y - rr * 0.2, rr * 0.72, Math.PI * 1.08, Math.PI * 1.55); g.stroke(); }
    g.restore(); g.restore();
    a = { cv: cv2, res, w: Wp, h: Hp }; SKYC.art.set(key, a); return a;
  }
  // (how stormy, 0 to 1: the rain's own time, coming on over a second and a half and going off as it ends)
  const storminess = () => (S.rain > 0 ? Math.max(0, Math.min(1, Math.min(S.rain, 14 * 60 - S.rain) / 90)) : 0);
  function drawSkyClouds(now, s, W, Hh, camX, camY, which, st) {
    const K = skyClouds(), drift = SKYC.drift, wide = W / s + 12, deep = Hh / s + 6;
    const list = which === "storm" ? K.storm : K.list.filter(cl => cl.D.par === which);
    for (const cl of list) { const D = cl.D, X = ((cl.X + drift * cl.spd * D.par) % cl.spanX + cl.spanX) % cl.spanX - 30, x = X - camX * D.par, y = cl.Y - camY * D.par;
      if (x < -D.w * 1.4 - 2 || x > wide || y < -5 || y > deep) continue;
      const w = Math.max(2, Math.round(D.w * CLOUD_SIZES[cl.size])), px = Math.round(x * s), py = Math.round(y * s);
      if (cl.storm) { ctx.globalAlpha = st; ctx.drawImage(cloudArt(cl.shape, w, true).cv, px, py); continue; }
      if (st < 1) { ctx.globalAlpha = D.a * (1 - st * 0.85); ctx.drawImage(cloudArt(cl.shape, w, false).cv, px, py); }
      if (st > 0) { ctx.globalAlpha = st; ctx.drawImage(cloudArt(cl.shape, w, true).cv, px, py); } }
    ctx.globalAlpha = 1;
  }
  // (^ticket(908), trial) The sky's gradient, the sun, the clouds at three depths among the two far hills, and in a storm its
  // deck: the frame's sky as the page has drawn it since 0.0.125, moved here whole from draw(), which calls it (skyLayer) before
  // the lightning and the birds. All JavaScript: the all-JavaScript app's sky, the baseline the sky in Hazel is measured against
  function skyLayerJS(now, s, W, Hh, camX, camY, st) {
    const mix = (a, b) => mixHex(a, b, st);
    const sk = ctx.createLinearGradient(0, 0, 0, Hh); sk.addColorStop(0, mix("#5fa8e0", "#3d4859")); sk.addColorStop(1, mix("#cfe9f7", "#8d99a9")); ctx.fillStyle = sk; ctx.fillRect(0, 0, W, Hh);
    const skyY = y => (y - camY) * s;
    if (st < 1) { ctx.globalAlpha = 1 - st; ctx.fillStyle = "#fff6c2"; ctx.beginPath(); ctx.arc(W * 0.82, skyY(6 + SKY) * 0.4 + s * 2, s * 1.4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    drawSkyClouds(now, s, W, Hh, camX, camY, 0.3, st);
    const hill = (par, col, amp, base) => { ctx.fillStyle = mix(col, "#4f5e55"); ctx.beginPath(); ctx.moveTo(0, Hh);
      for (let px = 0; px <= W + 8; px += 8) { const wx = (px / s + camX * par); ctx.lineTo(px, (base - amp * (Math.sin(wx / 9) * 0.6 + Math.sin(wx / 23 + 1) * 0.8) - camY * (1 - par) - camY * par) * s); }
      ctx.lineTo(W, Hh); ctx.fill(); };
    hill(0.25, "#a8c8a0", 4, 33 + SKY);
    drawSkyClouds(now, s, W, Hh, camX, camY, 0.5, st);
    hill(0.5, "#86b07a", 3, 36 + SKY);
    if (st > 0) drawSkyClouds(now, s, W, Hh, camX, camY, "storm", st);
    drawSkyClouds(now, s, W, Hh, camX, camY, 0.72, st);
  }
  // ---- (^ticket(908), trial; Matthew, 2026-11-28: "let's start to port the drawing code from JS to Hazel ... one component at a
  // time, and measure the time difference for drawing everything in JS vs everything (we can) in Hazel, as we go") The same sky
  // in Hazel (world/draw/Sky.hz, its types in world/draw/preamble.hz), two ways, on Hazel's trial/915-cells-speed library
  // (?libat=trial/915-cells-speed): ?sky=list, Hazel gives the shapes in order (Sky.shapes, a display list) and skyPaintList
  // paints them; ?sky=act, Hazel writes them as numbers into a command buffer, a Float32Array (Sky.paint, an action), and
  // skyPaintBuf replays it. The clouds are made once from the seed, in Hazel (Sky.clouds), as skyClouds makes them; each
  // cloud's picture is still cloudArt's. Built with skyBuild() once the page has loaded Hazel; until then, and with ?sky=js
  // (the default), the sky is skyLayerJS's
  // (0.0.180: chosen in ⚙️ Hazel/JS Balance, "act", or ?sky=act|list|js; kept on this device)
  const SKYH = { mode: ["list", "act", "js"].includes(Q.get("sky")) ? Q.get("sky") : kept("sky", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null, sky: null, seed: -1,
                 buf: new Float32Array(1 << 15), at: new Int32Array(1), calls: 0 };
  async function skyBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!SKYH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Sky.hz?v=" + Date.now())]); SKYH.src = { pre, mod }; } }
    catch (e) { SKYH.err = String(e && e.message || e); return { ok: false, err: SKYH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(SKYH.src.pre, SKYH.src.mod), modules: [{ name: "Sky", text: SKYH.src.mod }], tail: "(clouds = Sky.clouds, shapes = Sky.shapes, paint = Sky.paint, cloud = Sky.cloud, flash = Sky.flash)" }); }
    catch (e) { SKYH.err = String(e && e.message || e); return { ok: false, err: SKYH.err }; }
    SKYH.ms = TNOW() - t0; SKYH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null; SKYH.seed = -1;
    if (!SKYH.fn) SKYH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!SKYH.fn, compiled: !!(J && J.compiled), ms: Math.round(SKYH.ms), err: SKYH.err };
  }
  // (what Hazel's sky is drawn from: the view, the camera, the storm and the drift, as Sky.hz's View; the clouds, made once a seed)
  const skyView = (s, W, Hh, camX, camY, st) => ({ w: W, h: Hh, s, x: camX, y: camY, storm: st, drift: SKYC.drift });
  const skyOfSeed = () => { if (SKYH.seed !== S.seed) { SKYH.sky = SKYH.fn.clouds(S.seed); SKYH.seed = S.seed; } return SKYH.sky; };
  function skyLayer(now, s, W, Hh, camX, camY, st, mode = SKYH.mode) {
    if (mode === "js" || !SKYH.fn) return skyLayerJS(now, s, W, Hh, camX, camY, st);
    const v = skyView(s, W, Hh, camX, camY, st), k = skyOfSeed();
    if (mode === "list") skyPaintList(SKYH.fn.shapes(v, k), W, Hh);
    else { SKYH.at[0] = 0; SKYH.fn.paint(v, k, SKYH.buf, SKYH.at); skyPaintBuf(SKYH.buf, SKYH.at[0], W, Hh); }
    SKYH.calls++;
  }
  // (a colour as the canvas is given it: #rrggbb, as mixHex writes it)
  const skyHex = (r, g, b) => "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
  // (the display list painted: each shape as skyLayerJS draws it, the opacity set where it changes and 1 again at the end)
  function skyPaintList(L, W, Hh) {
    let a = 1;
    for (let i = 0; i < L.length; i++) { const sh = L[i], v = sh.value;   // (a constructor reaches the page as { tag, value })
      switch (sh.tag) {
        case "CloudAt": if (v.alpha !== a) ctx.globalAlpha = a = v.alpha; ctx.drawImage(cloudArt(v.shape, v.w, v.storm).cv, v.x, v.y); break;
        case "Polygon": { if (a !== 1) ctx.globalAlpha = a = 1; ctx.fillStyle = skyHex(v.fill.r, v.fill.g, v.fill.b); ctx.beginPath(); const p = v.pts; ctx.moveTo(p[0], p[1]);
          for (let j = 2; j < p.length; j += 2) ctx.lineTo(p[j], p[j + 1]); ctx.fill(); break; }
        case "Gradient": { if (a !== 1) ctx.globalAlpha = a = 1; const g = ctx.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, skyHex(v.top.r, v.top.g, v.top.b)); g.addColorStop(1, skyHex(v.bottom.r, v.bottom.g, v.bottom.b));
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh); break; }
        case "Disc": if (v.alpha !== a) ctx.globalAlpha = a = v.alpha; ctx.fillStyle = skyHex(v.fill.r, v.fill.g, v.fill.b); ctx.beginPath(); ctx.arc(v.x, v.y, v.rad, 0, 7); ctx.fill(); break;
      } }
    ctx.globalAlpha = 1;
  }
  // (the command buffer replayed: 1 the gradient, 2 a disc, 3 a cloud's picture, 4 a polygon; as skyPaintList paints each)
  function skyPaintBuf(b, n, W, Hh) {
    let a = 1;
    for (let i = 0; i < n;) { const op = b[i];
      if (op === 3) { if (b[i + 6] !== a) ctx.globalAlpha = a = b[i + 6]; ctx.drawImage(cloudArt(b[i + 1], b[i + 2], b[i + 3] === 1).cv, b[i + 4], b[i + 5]); i += 7; }
      else if (op === 4) { if (a !== 1) ctx.globalAlpha = a = 1; ctx.fillStyle = skyHex(b[i + 1], b[i + 2], b[i + 3]); const m = b[i + 4]; ctx.beginPath(); ctx.moveTo(b[i + 5], b[i + 6]);
        for (let j = 1; j < m; j++) ctx.lineTo(b[i + 5 + 2 * j], b[i + 6 + 2 * j]); ctx.fill(); i += 5 + 2 * m; }
      else if (op === 1) { if (a !== 1) ctx.globalAlpha = a = 1; const g = ctx.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, skyHex(b[i + 1], b[i + 2], b[i + 3])); g.addColorStop(1, skyHex(b[i + 4], b[i + 5], b[i + 6]));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh); i += 7; }
      else if (op === 2) { if (b[i + 7] !== a) ctx.globalAlpha = a = b[i + 7]; ctx.fillStyle = skyHex(b[i + 4], b[i + 5], b[i + 6]); ctx.beginPath(); ctx.arc(b[i + 1], b[i + 2], b[i + 3], 0, 7); ctx.fill(); i += 8; }
      else break; }
    ctx.globalAlpha = 1;
  }
  // ---- sky: end
  // (a flight of birds up in the sky, now and then, while the view is up there: geese in a V or gulls gliding, crossing it
  // with the wind or against it, at five tiles a second or so; drawn as the other birds are)
  function skyBirds(now, s, W, Hh, camX, camY) {
    const dt = Math.min(0.05, Math.max(0, (now - (SKYC.at || now)) / 1000)), VWt = W / s, VHt = Hh / s;
    const land = surf0[Math.max(0, Math.min(WW - 1, Math.floor(camX + VWt / 2)))], up = camY + VHt * 0.6 < land - 5;
    let F = SKYC.flock;
    if (!F && up && now > SKYC.flockAt) { const goose = Math.random() < 0.6, n = goose ? 5 + Math.floor(Math.random() * 5) : 2 + Math.floor(Math.random() * 3), dir = Math.random() < 0.5 ? 1 : -1;
      const y = camY + VHt * (0.15 + Math.random() * 0.45), birds = [];
      for (let i = 0; i < n; i++) birds.push(goose ? { dx: -Math.ceil(i / 2) * 1.5, dy: Math.ceil(i / 2) * 0.85 * (i % 2 ? -1 : 1), ph: Math.random() * 6 } : { dx: -i * (1.8 + Math.random()), dy: (Math.random() - 0.5) * 2.4, ph: Math.random() * 6 });
      F = SKYC.flock = { kind: goose ? "goose" : "gull", birds, x: dir > 0 ? camX - 3 : camX + VWt + 3, y, vx: dir * (goose ? 5 : 4) * (1 + 0.15 * (S.windNow || 0) * dir), face: dir, born: now }; }
    if (F) { F.x += F.vx * dt; if (F.kind === "gull") F.y += Math.sin(now / 900) * dt * 0.4;
      const list = [];
      for (const b of F.birds) { const bx = F.x + b.dx * F.face, by = F.y + b.dy; if (bx < camX - 4 || bx > camX + VWt + 4 || by < camY - 3 || by > camY + VHt + 3) continue;
        const flap = F.kind === "gull" ? (Math.sin(now / 1100 + b.ph) > 0.6 ? now / 80 + b.ph : 0.3) : now / 110 + b.ph;
        list.push({ x: (bx - camX) * s, y: (by - camY) * s, face: F.face, flap }); }
      skyBirdsLayer(list, F.kind, s, now);   // (^ticket(908), 0.0.208: in JavaScript or in Hazel, with the birds)
      const gone = F.face > 0 ? F.x - 12 > camX + VWt : F.x + 12 < camX;
      if (gone || now - F.born > 60000 || Math.abs(F.y - (camY + VHt / 2)) > VHt * 2) { SKYC.flock = null; SKYC.flockAt = now + (6000 + Math.random() * 14000); } }
  }
  // (lightning, in a storm's thick: now and then a jagged bolt from the clouds and the whole view lit for a moment)
  function skyLightning(now, s, W, Hh, st) {
    if (st > 0.8 && !SKYC.bolt && Math.random() < 1 / 360) { const x0 = W * (0.15 + Math.random() * 0.7), pts = [[x0, Hh * 0.08]]; let x = x0, y = Hh * 0.08;
      while (y < Hh * (0.55 + Math.random() * 0.25)) { x += (Math.random() - 0.5) * s * 1.6; y += s * (0.5 + Math.random() * 0.7); pts.push([x, y]); }
      SKYC.bolt = { pts, at: now }; }
    const B = SKYC.bolt; if (!B) return; const age = now - B.at; if (age > 420) { SKYC.bolt = null; return; }
    if (age < 160) { ctx.strokeStyle = "rgba(255,255,240,0.95)"; ctx.lineWidth = Math.max(2, s / 10); ctx.lineJoin = "round"; ctx.beginPath(); B.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.strokeStyle = "rgba(200,220,255,0.45)"; ctx.lineWidth = Math.max(5, s / 4); ctx.stroke(); }
  }
  // (2026-12-01: drawn by Hazel when the sky is, Sky.hz's flash)
  const skyFlash = (now, W, Hh) => { const B = SKYC.bolt; if (!B) return;
    if (!LINE && SKYH.mode !== "js" && SKYH.fn && typeof SKYH.fn.flash === "function") { const P = SKYH.pic || (SKYH.pic = { buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0 }); hzPaint(ctx, P, () => SKYH.fn.flash(now, B.at, W, Hh, P.buf, P.at)); return; }
    skyFlashJS(now, W, Hh); };
  const skyFlashJS = (now, W, Hh) => { const B = SKYC.bolt; if (!B) return; const age = now - B.at, a = age < 90 ? 0.32 : age < 420 ? 0.32 * (1 - (age - 90) / 330) : 0; if (a <= 0) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(235,240,255,${a.toFixed(3)})`; ctx.fillRect(0, 0, W, Hh); ctx.restore(); };
  // ---- (0.0.127; Matthew: "special tiles that indicate cave features (stalagtites/mites) bats fish in the cave ponds that are
  // bright white, from being underground animals mushrooms that live in caves?") In the caverns, drawn tile by tile as they come
  // into view, each tile's by the world's own chance (the same each time): stalactites hanging where there is rock over a tile,
  // now and then a drop falling from a tip; stalagmites rising from the dry floor; and clusters of cave mushrooms, their caps
  // glowing cyan, mint or violet, each a little light in the dark. And their life, made as a cavern first comes near the view:
  // bats hanging from its ceiling, that take flight round the cavern as the gnome comes near, flit about it, and go back to hang;
  // and in its pond, cave fish, blind and bright white, swimming to and fro. Only drawn: not the world's state, not in a save
  const CAVEFX = { lights: [], at: 0 };
  const caveHash = (i, k) => { let x = (i * 374761393 + k * 668265263) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const rockAt = i => i >= 0 && i < NN && mat[i] >= SOIL && mat[i] <= GRANITE;
  function stalactite(c, r, s, i, now) {
    const n = caveHash(i, 3) < 0.4 ? 2 : 1;
    for (let k = 0; k < n; k++) { const cx = (c + 0.25 + 0.5 * (n === 1 ? 0.5 : k) + (caveHash(i, 4 + k) - 0.5) * 0.25) * s, top = r * s, L = s * (0.55 + 0.85 * caveHash(i, 6 + k)), W = s * (0.17 + 0.16 * caveHash(i, 8 + k));
      const gr = ctx.createLinearGradient(cx - W, 0, cx + W, 0); gr.addColorStop(0, "#8d7f68"); gr.addColorStop(0.45, "#cbbd9f"); gr.addColorStop(1, "#6e624f");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(cx - W, top); ctx.quadraticCurveTo(cx - W * 0.45, top + L * 0.55, cx, top + L); ctx.quadraticCurveTo(cx + W * 0.45, top + L * 0.55, cx + W, top); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,248,230,0.35)"; ctx.lineWidth = Math.max(1, s / 40); ctx.beginPath(); ctx.moveTo(cx - W * 0.3, top + 1); ctx.lineTo(cx - W * 0.08, top + L * 0.75); ctx.stroke();
      // (a drop, now and then, falling from the tip)
      const per = 2600 + caveHash(i, 10 + k) * 3000, t = ((now + caveHash(i, 12 + k) * per) % per) / per;
      if (t < 0.3) { const dy = t < 0.12 ? 0 : (t - 0.12) / 0.18 * s * 1.4; ctx.fillStyle = "rgba(190,225,255,0.85)"; ctx.beginPath(); ctx.ellipse(cx, top + L + s * 0.04 + dy, s * 0.03, s * 0.05, 0, 0, 7); ctx.fill(); } }
  }
  function stalagmite(c, r, s, i) {
    const n = caveHash(i, 13) < 0.35 ? 2 : 1;
    for (let k = 0; k < n; k++) { const cx = (c + 0.25 + 0.5 * (n === 1 ? 0.5 : k) + (caveHash(i, 14 + k) - 0.5) * 0.25) * s, foot = (r + 1) * s, L = s * (0.45 + 0.65 * caveHash(i, 16 + k)), W = s * (0.22 + 0.16 * caveHash(i, 18 + k));
      const gr = ctx.createLinearGradient(cx - W, 0, cx + W, 0); gr.addColorStop(0, "#857760"); gr.addColorStop(0.4, "#c4b596"); gr.addColorStop(1, "#665a48");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(cx - W, foot); ctx.quadraticCurveTo(cx - W * 0.55, foot - L * 0.6, cx - W * 0.12, foot - L); ctx.quadraticCurveTo(cx, foot - L * 1.06, cx + W * 0.12, foot - L);
      ctx.quadraticCurveTo(cx + W * 0.55, foot - L * 0.6, cx + W, foot); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(60,50,38,0.45)"; ctx.lineWidth = Math.max(1, s / 45); ctx.beginPath(); for (let b = 1; b <= 2; b++) { const y = foot - L * b / 3, hw = W * (1 - b / 3 * 0.8); ctx.moveTo(cx - hw, y); ctx.quadraticCurveTo(cx, y + s * 0.03, cx + hw, y); } ctx.stroke(); }
  }
  const SHROOM_GLOW = ["#67e8f9", "#86efac", "#c4b5fd", "#5eead4"];
  function caveShrooms(c, r, s, i, now) {
    const col = SHROOM_GLOW[Math.floor(caveHash(i, 20) * SHROOM_GLOW.length)], n = 2 + Math.floor(caveHash(i, 21) * 3), foot = (r + 1) * s, pulse = 0.85 + 0.15 * Math.sin(now / 900 + i);
    const gx = (c + 0.5) * s, glow = ctx.createRadialGradient(gx, foot - s * 0.2, 0, gx, foot - s * 0.2, s * 0.9 * pulse); glow.addColorStop(0, col + "66"); glow.addColorStop(1, col + "00");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(gx, foot - s * 0.2, s * 0.9 * pulse, 0, 7); ctx.fill();
    for (let k = 0; k < n; k++) { const x = (c + 0.18 + 0.64 * (k + caveHash(i, 22 + k) * 0.6) / n) * s, hgt = s * (0.14 + 0.22 * caveHash(i, 26 + k)), cap = s * (0.07 + 0.08 * caveHash(i, 30 + k));
      ctx.strokeStyle = "#e7e5e4"; ctx.lineWidth = Math.max(1, s * 0.035); ctx.beginPath(); ctx.moveTo(x, foot); ctx.quadraticCurveTo(x + s * 0.03, foot - hgt * 0.5, x, foot - hgt); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, foot - hgt, cap, cap * 0.62, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(x - cap * 0.35, foot - hgt - cap * 0.3, cap * 0.16, 0, 7); ctx.fill(); }
    CAVEFX.lights.push({ x: c + 0.5, y: r + 0.7, r: 3.2 });
  }
  // (a cavern's life, made as it first comes near: its roosts, ceiling tiles with no stalactite, four to eight bats on them; its
  // pond's fish, two to four)
  function caveLife(C) {
    if (C.life) return C.life;
    const roosts = [], ponds = [];
    for (const i of C.cells) { const c = i % WW, r = (i - c) / WW; if (mat[i] !== AIR || bg[i] !== B_CAVE) continue;
      if (rockAt(i - WW) && caveHash(i, 1) >= 0.5) roosts.push([c, r]);
      if (wat[i] >= 0.5 && !(r > 0 && wat[i - WW] >= 0.5)) ponds.push([c, r]); }
    const bats = [], fish = [], nb = Math.min(roosts.length, 4 + (C.id % 5));
    for (let k = 0; k < nb; k++) { const [c, r] = roosts[Math.floor(caveHash(C.id * 31 + k, 40) * roosts.length)]; bats.push({ hx: c + 0.5, hy: r + 0.02, x: c + 0.5, y: r + 0.02, vx: 0, vy: 0, mode: "hang", t: 0, ph: k * 1.3 }); }
    if (ponds.length) for (let k = 0; k < 2 + (C.id % 3); k++) { const [c, r] = ponds[Math.floor(caveHash(C.id * 17 + k, 41) * ponds.length)]; fish.push({ x: c + 0.5, y: r + 0.55 + 0.25 * caveHash(k, 42), vx: (k % 2 ? 1 : -1) * (0.6 + 0.5 * caveHash(C.id + k, 43)), ph: k * 2.1 }); }
    return (C.life = { bats, fish });
  }
  function drawBat(b, s, now) {
    const x = b.x * s, y = b.y * s, u = s * 0.62; ctx.save(); ctx.translate(x, y);
    if (b.mode === "hang") { ctx.fillStyle = "#2b2230"; ctx.beginPath(); ctx.ellipse(0, u * 0.42, u * 0.2, u * 0.4, 0, 0, 7); ctx.fill();   // (hanging, its wings wrapped round it, upside down)
      ctx.beginPath(); ctx.moveTo(-u * 0.1, 0); ctx.lineTo(-u * 0.06, u * 0.06); ctx.moveTo(u * 0.1, 0); ctx.lineTo(u * 0.06, u * 0.06); ctx.strokeStyle = "#2b2230"; ctx.lineWidth = Math.max(1, u * 0.05); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u * 0.13, u * 0.78); ctx.lineTo(-u * 0.2, u * 0.95); ctx.lineTo(-u * 0.03, u * 0.82); ctx.moveTo(u * 0.13, u * 0.78); ctx.lineTo(u * 0.2, u * 0.95); ctx.lineTo(u * 0.03, u * 0.82); ctx.fill();
      ctx.fillStyle = "#f87171"; ctx.beginPath(); ctx.arc(-u * 0.07, u * 0.7, u * 0.03, 0, 7); ctx.arc(u * 0.07, u * 0.7, u * 0.03, 0, 7); ctx.fill(); ctx.restore(); return; }
    const flap = Math.sin(now / 45 + b.ph), face = b.vx < 0 ? -1 : 1; ctx.scale(face, 1);
    ctx.fillStyle = "#5e4b72";   // (its wings a little lighter than the dark, so it is seen flitting)
    for (const side of [-1, 1]) { const tipY = -u * 0.55 * flap; ctx.beginPath(); ctx.moveTo(0, -u * 0.05);   // (each wing: its finger bones fanned, the skin between scalloped)
      ctx.lineTo(side * u * 0.45, tipY - u * 0.12); ctx.lineTo(side * u * 0.95, tipY + u * 0.05);
      ctx.quadraticCurveTo(side * u * 0.78, tipY + u * 0.2, side * u * 0.62, tipY + u * 0.22); ctx.quadraticCurveTo(side * u * 0.48, tipY + u * 0.1, side * u * 0.35, tipY + u * 0.26);
      ctx.quadraticCurveTo(side * u * 0.2, tipY * 0.4 + u * 0.12, 0, u * 0.12); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = "#3a2d44"; ctx.beginPath(); ctx.ellipse(0, u * 0.02, u * 0.16, u * 0.22, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(u * 0.05, -u * 0.2, u * 0.12, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-u * 0.02, -u * 0.28); ctx.lineTo(-u * 0.04, -u * 0.44); ctx.lineTo(u * 0.06, -u * 0.3); ctx.moveTo(u * 0.08, -u * 0.29); ctx.lineTo(u * 0.14, -u * 0.44); ctx.lineTo(u * 0.17, -u * 0.25); ctx.fill();
    ctx.fillStyle = "#f87171"; ctx.beginPath(); ctx.arc(u * 0.11, -u * 0.22, u * 0.028, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawCaveFish(f, s, now) {
    const x = f.x * s, y = (f.y + 0.04 * Math.sin(now / 500 + f.ph)) * s, u = s * 0.52, face = f.vx < 0 ? -1 : 1, wag = Math.sin(now / 160 + f.ph) * 0.35;
    ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, u * 1.1); glow.addColorStop(0, "rgba(255,255,255,0.35)"); glow.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, u * 1.1, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,240,245,0.75)"; ctx.beginPath(); ctx.moveTo(-u * 0.45, 0); ctx.lineTo(-u * 0.85, -u * 0.28 + wag * u * 0.3); ctx.lineTo(-u * 0.78, wag * u * 0.2); ctx.lineTo(-u * 0.85, u * 0.28 + wag * u * 0.3); ctx.closePath(); ctx.fill();   // (the tail)
    ctx.fillStyle = "#fbfbff"; ctx.beginPath(); ctx.ellipse(0, 0, u * 0.55, u * 0.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,228,236,0.8)"; ctx.beginPath(); ctx.moveTo(-u * 0.1, -u * 0.17); ctx.quadraticCurveTo(-u * 0.25, -u * 0.36, -u * 0.38, -u * 0.12); ctx.fill();   // (the fin on its back)
    ctx.strokeStyle = "#f9a8d4"; ctx.lineWidth = Math.max(1, u * 0.05); ctx.beginPath(); ctx.arc(u * 0.25, 0, u * 0.12, -1.1, 1.1); ctx.stroke();   // (pink gills: blind, no eyes)
    ctx.restore();
  }
  // (^ticket(908), 0.0.199: drawCaves split in two: cavesStep, the bats and fish moving, by the page's own dice, still the page's;
  // and the drawing, cavesLayer, in JavaScript (cavesLayerJS) or in Hazel (world/draw/Caves.hz). The same order as before: the
  // tiles drawn, then each cavern near the view in turn, its bats then its fish)
  function drawCaves(c0, c1, r0, r1, s, now) {
    const lives = cavesStep(c0, c1, r0, r1, now);
    cavesLayer(s, c0, c1, r0, r1, now, lives);
  }
  // (each cavern near the view: its life made as it first comes near, its bats taking flight as the gnome comes near, flitting,
  // going home to hang; its fish swimming to and fro, turning at the pond's end. The caverns' lives, in order, for the drawing)
  // (^ticket(920), 0.0.211; Matthew, 2026-12-01: "Yes, do that") the caverns' life is stepped by the page's JavaScript
  // (cavesStepJS) or by Hazel (world/step/Caves.hz), chosen in ⚙️ Hazel/JS Balance or ?cavelife=act|js, kept on this device. Both draw
  // their dice in turn from one ring of 1024 (CDICE), filled again behind them each step, and take distances by Math.sqrt (it had been
  // Math.hypot, which may differ in the last bit), so that the two are the same to the bit; all the bats of the caverns near the view
  // first, then all their fish (it had been each cavern's bats then its fish, in turn)
  const CDICE = { buf: new Float32Array(1024).map(() => Math.random()), cur: new Int32Array(1), from: 0 };
  const diceRefill = D => { for (let k = D.from; k !== D.cur[0]; k = (k + 1) % D.buf.length) D.buf[k] = Math.random(); D.from = D.cur[0]; };
  const CSH = { mode: ["act", "js"].includes(Q.get("cavelife")) ? Q.get("cavelife") : kept("cavelife", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", calls: 0, building: false };
  async function cavesStepBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    let pre, mod; try { [pre, mod] = await Promise.all([text("step/preamble.hz?v=" + Date.now()), text("step/Caves.hz?v=" + Date.now())]); } catch (e) { CSH.err = String(e && e.message || e); return { ok: false, err: CSH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: pre, modules: [{ name: "Caves", text: mod }], tail: "Caves.step" }); } catch (e) { CSH.err = String(e && e.message || e); return { ok: false, err: CSH.err }; }
    CSH.ms = TNOW() - t0; CSH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!CSH.fn) CSH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!CSH.fn, compiled: !!(J && J.compiled), ms: Math.round(CSH.ms), err: CSH.err };
  }
  function cavesStep(c0, c1, r0, r1, now, mode = CSH.mode) {
    const dt = Math.min(0.05, Math.max(0, (now - (CAVEFX.at || now)) / 1000)); CAVEFX.at = now;
    const lives = [], g = S.g; if (!g || !S.caves) return lives; const gx = g.x / 1000, gy = g.y / 1000 - 0.5;
    for (const C of S.caves) { if (C.x + C.w + 12 < c0 - 4 || C.x - 12 > c1 + 4 || C.y + C.h + 6 < r0 - 4 || C.y - 3 > r1 + 4) continue; lives.push(caveLife(C)); }
    if (!lives.length) return lives;
    const bats = lives.flatMap(L => L.bats), fish = lives.flatMap(L => L.fish);
    if (mode === "act" && CSH.fn) { CSH.fn({ ww: WW, wh: WH, frame: S.frame | 0, k: 43758.5453 }, mat, wat, CDICE.buf, CDICE.cur, bats, fish, gx, gy, dt, now); CSH.calls++; }
    else cavesStepJS(bats, fish, gx, gy, dt, now);
    diceRefill(CDICE);
    return lives;
  }
  function cavesStepJS(bats, fish, gx, gy, dt, now) {
    const roll = () => { const n = CDICE.cur[0], v = CDICE.buf[n]; CDICE.cur[0] = n + 1 >= 1024 ? 0 : n + 1; return v; };
    const open = (x, y) => { const c = Math.floor(x), r = Math.floor(y); return inside(c, r) && mat[at(c, r)] === AIR && !rockAt(at(c, r)); };
    for (const b of bats) {
      const near = Math.sqrt((b.x - gx) * (b.x - gx) + (b.y - gy) * (b.y - gy)) < 6;
      if (b.mode === "hang" && near) { b.mode = "fly"; b.t = 6 + roll() * 5; b.vx = (roll() - 0.5) * 6; b.vy = 2 + roll() * 2; }
      if (b.mode === "fly") { b.t -= dt; b.vx += (roll() - 0.5) * 30 * dt; b.vy += (roll() - 0.5) * 30 * dt; const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy), mx = 5; if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; }
        if (b.t <= 0 && !near) b.mode = "home";
        const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; if (open(nx, b.y)) b.x = nx; else b.vx = -b.vx; if (open(b.x, ny)) b.y = ny; else b.vy = -b.vy; }
      else if (b.mode === "home") { const dx = b.hx - b.x, dy = b.hy - b.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 0.15) { b.mode = "hang"; b.x = b.hx; b.y = b.hy; }
        else { const sp = Math.min(4, d * 3); b.vx = dx / d * sp + Math.sin(now / 90 + b.ph) * 0.8; b.vy = dy / d * sp; b.x += b.vx * dt; b.y += b.vy * dt; if (near) { b.mode = "fly"; b.t = 4; } } } }
    for (const f of fish) { const nx = f.x + f.vx * dt, c = Math.floor(nx + Math.sign(f.vx) * 0.35), r = Math.floor(f.y), i = inside(c, r) ? at(c, r) : -1;
      if (i < 0 || mat[i] !== AIR || wat[i] < 0.5 || roll() < 0.002) f.vx = -f.vx; else f.x = nx; }
  }
  // ---- gnome: begin (^ticket(908), 0.0.206: node/gnome-check.mjs reads the page's gnome from here to its end, with gnomeJS)
  // (Matthew, of the creatures) The gnome facing us in Hazel (world/draw/Gnome.hz), on the frame's own canvas: his look (the hero's
  // colours and marks) and what he wears and does handed over each time he is drawn; the cat tail behind him the page's own, drawn
  // where Hazel says (call 58). Drawn anywhere else (the hero picker's picture, the line drawing), the page's gnomeJS. Chosen in
  // ⚙️ Hazel/JS Balance, or ?gnome=act|js; kept on this device
  const GNH = { mode: ["act", "js"].includes(Q.get("gnome")) ? Q.get("gnome") : kept("gnome", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 13), at: new Int32Array(1), looks: new Map(), calls: 0, building: false };
  async function gnomeBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!GNH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Gnome.hz?v=" + Date.now())]); GNH.src = { pre, mod }; } }
    catch (e) { GNH.err = String(e && e.message || e); return { ok: false, err: GNH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(GNH.src.pre, GNH.src.mod), modules: [{ name: "Gnome", text: GNH.src.mod }], tail: "Gnome.gnome" }); }
    catch (e) { GNH.err = String(e && e.message || e); return { ok: false, err: GNH.err }; }
    GNH.ms = TNOW() - t0; GNH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!GNH.fn) GNH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!GNH.fn, compiled: !!(J && J.compiled), ms: Math.round(GNH.ms), err: GNH.err };
  }
  // (a hero's look, as numbers: its colours packed, its marks, made once a hero)
  function gnomeLook(L) {
    let k = GNH.looks.get(L); if (k) return k;
    const col = c => c ? parseInt(c.slice(1), 16) : 0;
    k = { size: L.size, cap: col(L.cap), capDk: col(L.capDk), brim: col(L.brim), coat: col(L.coat), coatDk: col(L.coatDk), cuff: col(L.cuff), legFar: col(L.legFar), hair: col(L.hair), hair2: col(L.hair2), hairDk: col(L.hairDk),
      brow: col(L.brow), nose: L.nose, beard: !!L.beard, dress: !!L.dress, apron: col(L.apron), braids: !!L.braids, pigtails: !!L.pigtails, ponytail: !!L.ponytail, fringe: !!L.fringe, lashes: !!L.lashes,
      freckles: !!L.freckles, striped: !!L.stripe, stripe: col(L.stripe) };
    GNH.looks.set(L, k); return k;
  }
  function gnomeCall(x, y, u, d, ready, moving, now, diving, loves, lamp, cheer, pose, who) {
    const tail = !!(!who && S.tail && S.tail.on), g = S.g;
    const args = { x, y, u, d, ready: !!ready, moving: !!moving, now, diving: !!diving, loves: !!loves, lamp: !!lamp, cheer: !!cheer, swim: !!(pose && pose.swim), stroke: !!(pose && pose.swim && pose.stroke),
      poseT: pose && pose.t || 0, hasPose: !!pose, tail, wag: tail ? tailWag(now) : 0, shod: !who && kitHas(g, "shoes"), finned: !who && kitHas(g, "flippers") && !!g && !!(g.swim || g.under), pi: Math.PI };
    GNH.at[0] = 0; GNH.fn(args, gnomeLook(heroLook(who)), GNH.buf, GNH.at); GNH.calls++;
    return GNH.at[0];
  }
  function gnome(c, x, y, u, d, ready, moving, now, diving, loves, lamp = true, cheer = false, pose = null, who = null, mode = GNH.mode) {
    if (mode === "js" || !GNH.fn || c !== ctx || LINE) { gnomeJS(c, x, y, u, d, ready, moving, now, diving, loves, lamp, cheer, pose, who); return; }
    const n = gnomeCall(x, y, u, d, ready, moving, now, diving, loves, lamp, cheer, pose, who); replayCalls(GNH.buf, n);
  }
  // (0.0.207) The gnome from the side in Hazel (world/draw/GnomeSide.hz): the same, as gnomeProfile draws him; its cat tail the
  // page's (call 59). Chosen with the gnome facing us, or ?gnome=act|js
  const GSH = { fn: null, ms: 0, err: "", src: null, buf: new Float32Array(1 << 13), at: new Int32Array(1), calls: 0, building: false };
  async function gnomeSideBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!GSH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/GnomeSide.hz?v=" + Date.now())]); GSH.src = { pre, mod }; } }
    catch (e) { GSH.err = String(e && e.message || e); return { ok: false, err: GSH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(GSH.src.pre, GSH.src.mod), modules: [{ name: "GnomeSide", text: GSH.src.mod }], tail: "GnomeSide.profile" }); }
    catch (e) { GSH.err = String(e && e.message || e); return { ok: false, err: GSH.err }; }
    GSH.ms = TNOW() - t0; GSH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!GSH.fn) GSH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!GSH.fn, compiled: !!(J && J.compiled), ms: Math.round(GSH.ms), err: GSH.err };
  }
  function gnomeSideCall(x, y, u, face, moving, ground, vy, now, diving, pose, who) {
    const ride = !!(pose && pose.ride), tail = !!(!who && S.tail && S.tail.on && !ride), g = S.g, swim = !!(pose && pose.swim);
    const args = { x, y, u, face, moving: !!moving, ground: !!ground, vy, now, diving: !!diving, swim, stroke: !!(swim && pose.stroke), ride, tail, wag: tail ? tailWag(now) : 0,
      shod: !who && kitHas(g, "shoes"), finned: !who && kitHas(g, "flippers") && !!g && !!(g.swim || g.under), pi: Math.PI };
    GSH.at[0] = 0; GSH.fn(args, gnomeLook(heroLook(who)), GSH.buf, GSH.at); GSH.calls++;
    return GSH.at[0];
  }
  function gnomeProfile(c, x, y, u, face, moving, ground, vy, now, diving, pose, who = null, mode = GNH.mode) {
    if (mode === "js" || !GSH.fn || c !== ctx || LINE) { gnomeProfileJS(c, x, y, u, face, moving, ground, vy, now, diving, pose, who); return; }
    const n = gnomeSideCall(x, y, u, face, moving, ground, vy, now, diving, pose, who); replayCalls(GSH.buf, n);
  }
  // ---- gnome: end
  // ---- rides: begin (^ticket(908), 0.0.205: node/rides-check.mjs reads the page's rides from here to its end, with carpetLayerJS
  // and jellyLayerJS)
  // (Matthew, of the creatures) The carpet and the jellyfish in Hazel (world/draw/Rides.hz): what changes as they are drawn moved
  // to carpetRipple and jellyRings, the page's; their speeds and the jellyfish's lean worked out here (Math.hypot, Math.atan2), and the
  // carpet's top the page's kept picture. Chosen in ⚙️ Hazel/JS Balance, or ?rides=act|js; kept on this device
  const RDH = { mode: ["act", "js"].includes(Q.get("rides")) ? Q.get("rides") : kept("rides", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 12), at: new Int32Array(1), cols: new Map(), calls: 0, building: false };
  async function ridesBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!RDH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Rides.hz?v=" + Date.now())]); RDH.src = { pre, mod }; } }
    catch (e) { RDH.err = String(e && e.message || e); return { ok: false, err: RDH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(RDH.src.pre, RDH.src.mod), modules: [{ name: "Rides", text: RDH.src.mod }], tail: "(carpet = Rides.carpet, jelly = Rides.jelly)" }); }
    catch (e) { RDH.err = String(e && e.message || e); return { ok: false, err: RDH.err }; }
    RDH.ms = TNOW() - t0; RDH.fn = J && J.ok && J.compiled && J.value && typeof J.value.carpet === "function" && typeof J.value.jelly === "function" ? J.value : null;
    if (!RDH.fn) RDH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!RDH.fn, compiled: !!(J && J.compiled), ms: Math.round(RDH.ms), err: RDH.err };
  }
  function carpetCall(g, now, s) {
    const C = S.carpet, art = carpetTop(s), sp = Math.min(1, Math.hypot(C.vx || 0, C.vy || 0) / CARPET.fast);
    const ws = (C.wisps || []).map(w => ({ u: w.u, side: w.side }));
    RDH.at[0] = 0; RDH.fn.carpet({ s, pi: Math.PI, gx: g.x / 1000, gy: g.y / 1000, bob: carpetBob(now), w: art.W, h: art.H, sp, ph: C.ph, dir: C.face || 1, line: !!LINE }, ws, RDH.buf, RDH.at); RDH.calls++;
    return RDH.at[0];
  }
  function jellyCall(g, now, s) {
    const J = S.jelly, vx = J.vx | 0, vy = J.vy | 0, look = heroLook();
    const col = c => { let k = RDH.cols.get(c); if (k === undefined) { k = parseInt(c.slice(1), 16); RDH.cols.set(c, k); } return k; };
    const rs = (J.rings || []).map(R => ({ x: R.x, y: R.y, a: R.a, at: R.at, glow: !!R.glow }));
    const need = 4096 + rs.length * 120; if (RDH.buf.length < need) RDH.buf = new Float32Array(need * 2);
    RDH.at[0] = 0; RDH.fn.jelly({ s, now, pi: Math.PI, gx: g.x / 1000, gy: g.y / 1000, sp: Math.min(1, Math.hypot(vx, vy) / 150), a: Math.atan2(J.lean | 0, 1000) * 0.8, glow: jellyGlow(),
      wind: S.windNow || 0, face: J.face, beat: J.beat | 0, vx, vy, cap: col(look.cap), capDk: col(look.capDk) }, rs, RDH.buf, RDH.at); RDH.calls++;
    return RDH.at[0];
  }
  function carpetLayer(g, now, s, mode = RDH.mode) {
    if (mode === "js" || !RDH.fn) { carpetLayerJS(g, now, s); return; }
    const n = carpetCall(g, now, s); replayCalls(RDH.buf, n);
  }
  function jellyLayer(g, now, s, mode = RDH.mode) {
    if (mode === "js" || !RDH.fn) { jellyLayerJS(g, now, s); return; }
    const n = jellyCall(g, now, s); replayCalls(RDH.buf, n);
  }
  // ---- rides: end
  // ---- villagers: begin (^ticket(908), 0.0.204: node/villagers-check.mjs reads the page's villagers from here to its end, with
  // drawVillager, drawVillagerProfile and drawBusy)
  // The villagers in view, standing, walking or busy: the all-JavaScript app's, the baseline the villagers in Hazel
  // (world/draw/Villagers.hz) are measured against
  function villagersLayerJS(list, s, now) {
    for (const v of list) { if (v.mode === "walk") drawVillagerProfile(v, s, now); else { drawVillager(v, s, now, ctx, v.mode === "busy"); if (v.mode === "busy") drawBusy(v, s, now); } }
  }
  // (Matthew, of the creatures) The same in Hazel (world/draw/Villagers.hz), handed over each frame as fresh records, each with its
  // look. Chosen in ⚙️ Hazel/JS Balance, or ?villagers=act|js; kept on this device
  const ACT_CODE = { stir: 0, sweep: 1, hammer: 2, read: 3, knit: 4, scrub: 5, water: 6, bucket: 7, carry: 8, rock: 9 };
  const VLH = { mode: ["act", "js"].includes(Q.get("villagers")) ? Q.get("villagers") : kept("villagers", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 13), at: new Int32Array(1), cols: new Map(), calls: 0, building: false };
  async function villagersBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!VLH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Villagers.hz?v=" + Date.now())]); VLH.src = { pre, mod }; } }
    catch (e) { VLH.err = String(e && e.message || e); return { ok: false, err: VLH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(VLH.src.pre, VLH.src.mod), modules: [{ name: "Villagers", text: VLH.src.mod }], tail: "Villagers.paint" }); }
    catch (e) { VLH.err = String(e && e.message || e); return { ok: false, err: VLH.err }; }
    VLH.ms = TNOW() - t0; VLH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!VLH.fn) VLH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!VLH.fn, compiled: !!(J && J.compiled), ms: Math.round(VLH.ms), err: VLH.err };
  }
  function villagersCall(list, s, now) {
    const col = c => { if (!c) return 0; let k = VLH.cols.get(c); if (k === undefined) { k = parseInt(c.slice(1), 16); VLH.cols.set(c, k); } return k; };
    const vs = list.map(v => { const L = v.look;
      return { x: v.x, y: v.y, face: v.face ?? 1, id: v.id, kind: v.kind | 0, mode: v.mode === "walk" ? 1 : v.mode === "busy" ? 2 : 0, step: v.step || 0, act: ACT_CODE[v.act] ?? -1,
        size: L.size, coat: col(L.coat), pants: col(L.pants), hair: col(L.hair), beard: col(L.beard), cap: col(L.cap), cheeks: !!L.cheeks, stripe: !!L.stripe, patch: !!L.patch,
        beardLen: L.beardLen || 0, nose: L.nose, droop: L.droop || 0, item: L.item | 0 }; });
    const need = 256 + vs.length * 1200; if (VLH.buf.length < need) VLH.buf = new Float32Array(need * 2);
    VLH.at[0] = 0; VLH.fn({ s, now, pi: Math.PI }, vs, VLH.buf, VLH.at); VLH.calls++;
    return VLH.at[0];
  }
  function villagersLayer(list, s, now, mode = VLH.mode) {
    if (mode === "js" || !VLH.fn) { villagersLayerJS(list, s, now); return; }
    const n = villagersCall(list, s, now); replayCalls(VLH.buf, n);
  }
  // ---- villagers: end
  // ---- rabbits: begin (^ticket(908), 0.0.203: node/rabbits-check.mjs reads the page's rabbits from here to its end, with drawRabbit)
  // The wild rabbits and Clover waiting, where the page has them: the all-JavaScript app's, the baseline the rabbits in Hazel
  // (world/draw/Rabbits.hz) are measured against
  function rabbitsLayerJS(list) { for (const r of list) drawRabbit(ctx, r.x, r.y, T, r.o); }
  // (the gnome riding: Clover under it, the rider (gnome(), the page's, in JavaScript or in Hazel) and the reins from its hands
  // (hx, hy) to her bit)
  function riderLayerJS(r, gnome) {
    const s = T, mouth = drawRabbit(ctx, r.x, r.y, s, r.o), hx = r.hx, hy = r.hy; gnome();
    ctx.strokeStyle = "#4a2e18"; ctx.lineWidth = Math.max(1, s / 30); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + mouth[0]) / 2, Math.max(hy, mouth[1]) + 0.12 * s, mouth[0], mouth[1]); ctx.stroke();
  }
  // (Matthew, of the creatures) The same in Hazel (world/draw/Rabbits.hz), handed over each frame as fresh records; and (0.0.208)
  // Clover ridden, the rider's kit and pack on her, the reins after the rider. The line drawing (LINE) stays the page's. Chosen in
  // ⚙️ Hazel/JS Balance, or ?rabbits=act|js; kept on this device
  const RABBIT_POSE = { sit: 0, hop: 1, nibble: 2, swim: 3, climb: 4 };
  const RBH = { mode: ["act", "js"].includes(Q.get("rabbits")) ? Q.get("rabbits") : kept("rabbits", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 12), at: new Int32Array(2), cols: new Map(), calls: 0, building: false };
  async function rabbitsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!RBH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Rabbits.hz?v=" + Date.now())]); RBH.src = { pre, mod }; } }
    catch (e) { RBH.err = String(e && e.message || e); return { ok: false, err: RBH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(RBH.src.pre, RBH.src.mod), modules: [{ name: "Rabbits", text: RBH.src.mod }], tail: "Rabbits.paint" }); }
    catch (e) { RBH.err = String(e && e.message || e); return { ok: false, err: RBH.err }; }
    RBH.ms = TNOW() - t0; RBH.fn = J && J.ok && J.compiled && typeof J.value === "function" ? J.value : null;
    if (!RBH.fn) RBH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!RBH.fn, compiled: !!(J && J.compiled), ms: Math.round(RBH.ms), err: RBH.err };
  }
  function rabbitsCall(list) {
    const col = c => { let k = RBH.cols.get(c); if (k === undefined) { k = parseInt(c.slice(1), 16); RBH.cols.set(c, k); } return k; };
    const rs = list.map(r => { const { x, y, o } = r, [fur, dark, belly] = o.fur || RABBIT_FUR[0];
      return { x, y, gy: o.gy ?? y, face: o.face, k: o.k || 1, pose: RABBIT_POSE[o.pose || "sit"] ?? 0, t: o.t || 0, ear: o.ear || 0, fur: col(fur), dark: col(dark), belly: col(belly), saddle: !!o.saddle,
        rider: !!o.rider, pack: !!o.pack, kit: !!o.kit, handX: r.hx ?? 0, handY: r.hy ?? 0 }; });
    const need = 256 + rs.length * 700; if (RBH.buf.length < need) RBH.buf = new Float32Array(need * 2);
    RBH.at[0] = 0; RBH.fn({ s: T, now: list.length ? list[0].o.now : 0, pi: Math.PI }, rs, RBH.buf, RBH.at); RBH.calls++;
    return RBH.at[0];
  }
  function rabbitsLayer(list, mode = RBH.mode) {
    if (mode === "js" || !RBH.fn || LINE) { rabbitsLayerJS(list); return; }
    const n = rabbitsCall(list); replayCalls(RBH.buf, n);
  }
  function riderLayer(r, gnome, mode = RBH.mode) {
    if (mode === "js" || !RBH.fn || LINE) { riderLayerJS(r, gnome); return; }
    const n = rabbitsCall([r]), split = RBH.at[1]; replayCalls(RBH.buf, split); gnome(); replayCalls(RBH.buf, n, split);
  }
  // ---- rabbits: end
  // ---- critters: begin (^ticket(908), 0.0.202: node/critters-check.mjs reads the page's critters from here to its end, with squirrelBody and drawBeaver)
  // The squirrels and the beavers, where the page has placed them: the all-JavaScript app's, the baseline the critters in Hazel
  // (world/draw/Critters.hz) are measured against
  function squirrelsLayerJS(places) {
    const c = ctx, s = T;
    for (const p of places) { c.save(); c.translate(p.x * s, p.y * s); c.scale(p.q.face, 1); c.rotate(p.rot); c.translate(0, -0.1 * s); squirrelBody(c, s * 2, p.q, p.moving, p.sit); c.restore(); }   // (0.0.102: twice the size)
  }
  function beaversLayerJS(bs) { for (const b of bs) drawBeaver(b.B, b.x, b.y, b.swim); }
  // (Matthew, of the creatures) The same in Hazel (world/draw/Critters.hz), handed over each frame as fresh records. Chosen in
  // ⚙️ Hazel/JS Balance, or ?critters=act|js; kept on this device
  const CRH = { mode: ["act", "js"].includes(Q.get("critters")) ? Q.get("critters") : kept("critters", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0, building: false };
  async function crittersBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!CRH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Critters.hz?v=" + Date.now())]); CRH.src = { pre, mod }; } }
    catch (e) { CRH.err = String(e && e.message || e); return { ok: false, err: CRH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(CRH.src.pre, CRH.src.mod), modules: [{ name: "Critters", text: CRH.src.mod }], tail: "(squirrels = Critters.squirrels, beavers = Critters.beavers)" }); }
    catch (e) { CRH.err = String(e && e.message || e); return { ok: false, err: CRH.err }; }
    CRH.ms = TNOW() - t0; CRH.fn = J && J.ok && J.compiled && J.value && typeof J.value.squirrels === "function" && typeof J.value.beavers === "function" ? J.value : null;
    if (!CRH.fn) CRH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!CRH.fn, compiled: !!(J && J.compiled), ms: Math.round(CRH.ms), err: CRH.err };
  }
  function squirrelsCall(places) {
    const qs = places.map(p => ({ x: p.x, y: p.y, face: p.q.face, rot: p.rot, moving: !!p.moving, sit: p.sit, grey: !!p.q.kind, scared: !!p.q.scared, id: p.q.id, acorn: !!p.q.acorn, scold: p.q.scold || 0 }));
    const need = 256 + qs.length * 400; if (CRH.buf.length < need) CRH.buf = new Float32Array(need * 2);
    CRH.at[0] = 0; CRH.fn.squirrels({ s: T, frame: S.frame }, qs, CRH.buf, CRH.at); CRH.calls++;
    return CRH.at[0];
  }
  function beaversCall(bs) {
    const rs = bs.map(b => ({ x: b.x, y: b.y, swimming: b.swim, face: b.B.b.face || 1, job: typeof b.B.b.job === "number" ? b.B.b.job : -1 }));
    const need = 256 + rs.length * 200; if (CRH.buf.length < need) CRH.buf = new Float32Array(need * 2);
    CRH.at[0] = 0; CRH.fn.beavers({ s: T, frame: S.frame }, rs, CRH.buf, CRH.at); CRH.calls++;
    return CRH.at[0];
  }
  function squirrelsLayer(places, mode = CRH.mode) {
    if (mode === "js" || !CRH.fn) { squirrelsLayerJS(places); return; }
    const n = squirrelsCall(places); replayCalls(CRH.buf, n);
  }
  function beaversLayer(bs, mode = CRH.mode) {
    if (mode === "js" || !CRH.fn) { beaversLayerJS(bs); return; }
    const n = beaversCall(bs); replayCalls(CRH.buf, n);
  }
  // ---- critters: end
  // ---- caves: begin (^ticket(908), 0.0.199: node/caves-check.mjs reads the page's caverns from here to its end, with stalactite,
  // stalagmite, caveShrooms, drawBat and drawCaveFish)
  // The caverns' drawing: the all-JavaScript app's, the baseline the caverns in Hazel (world/draw/Caves.hz) are measured against
  function cavesLayerJS(s, c0, c1, r0, r1, now, lives) {
    CAVEFX.lights.length = 0;
    for (let r = Math.max(1, r0); r <= Math.min(WH - 2, r1); r++) for (let c = c0; c <= c1; c++) { const i = at(c, r); if (!CAVE[i] || mat[i] !== AIR || bg[i] !== B_CAVE) continue;
      if (rockAt(i - WW) && caveHash(i, 1) < 0.5) stalactite(c, r, s, i, now);
      if (rockAt(i + WW) && wat[i] < 0.5) { const h2 = caveHash(i, 2); if (h2 < 0.3) stalagmite(c, r, s, i); else if (h2 < 0.48) caveShrooms(c, r, s, i, now); } }
    for (const L of lives) {
      for (const b of L.bats) if (b.x > c0 - 2 && b.x < c1 + 2 && b.y > r0 - 2 && b.y < r1 + 2) drawBat(b, s, now);
      for (const f of L.fish) { const here = inside(Math.floor(f.x), Math.floor(f.y)) ? at(Math.floor(f.x), Math.floor(f.y)) : -1; if (here < 0 || wat[here] < 0.5) continue;   // (its water gone: not seen)
        if (f.x > c0 - 2 && f.x < c1 + 2 && f.y > r0 - 2 && f.y < r1 + 2) { drawCaveFish(f, s, now); CAVEFX.lights.push({ x: f.x, y: f.y, r: 1.4 }); } } }   // (bright white: they show in the dark)
  }
  // (Matthew, of the creatures: "Let's do this next, within our limits for 5 hour and week") The same in Hazel (world/draw/Caves.hz):
  // the world's arrays read in place (mat, bg, CAVE, wat); the caverns' bats and fish handed over each frame, where cavesStep has
  // them; the table of exclusive-ors its hash looks up, filled by Hazel once when built. Chosen in ⚙️ Hazel/JS Balance, or
  // ?caves=act|js; kept on this device
  const CVH = { mode: ["act", "js"].includes(Q.get("caves")) ? Q.get("caves") : kept("caves", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 14), at: new Int32Array(1), xor: new Int32Array(65536), calls: 0, building: false };
  async function cavesBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!CVH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Caves.hz?v=" + Date.now())]); CVH.src = { pre, mod }; } }
    catch (e) { CVH.err = String(e && e.message || e); return { ok: false, err: CVH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(CVH.src.pre, CVH.src.mod), modules: [{ name: "Caves", text: CVH.src.mod }], tail: "(paint = Caves.paint, xors = Caves.xors)" }); }
    catch (e) { CVH.err = String(e && e.message || e); return { ok: false, err: CVH.err }; }
    const fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" && typeof J.value.xors === "function" ? J.value : null;
    if (fn) { try { fn.xors(CVH.xor); } catch (e) { CVH.err = "its table: " + String(e && e.message || e); return { ok: false, err: CVH.err }; } }
    CVH.ms = TNOW() - t0; CVH.fn = fn;
    if (!CVH.fn) CVH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!CVH.fn, compiled: !!(J && J.compiled), ms: Math.round(CVH.ms), err: CVH.err };
  }
  function cavesCall(s, c0, c1, r0, r1, now, lives) {
    const ls = lives.map(L => ({ bats: L.bats.map(b => ({ x: b.x, y: b.y, hang: b.mode === "hang", vx: b.vx, ph: b.ph })), fish: L.fish.map(f => ({ x: f.x, y: f.y, vx: f.vx, ph: f.ph })) }));
    const need = 4096 + (c1 - c0 + 1) * (r1 - r0 + 1) * 8 + lives.reduce((k, L) => k + L.bats.length * 160 + L.fish.length * 160, 0);
    if (CVH.buf.length < need) CVH.buf = new Float32Array(need * 2);
    CVH.at[0] = 0; CVH.fn.paint({ s, ww: WW, wh: WH, c0, c1, r0, r1, now, pi: Math.PI }, mat, bg, CAVE, wat, ls, CVH.xor, CVH.buf, CVH.at); CVH.calls++;
    return CVH.at[0];
  }
  function cavesLayer(s, c0, c1, r0, r1, now, lives, mode = CVH.mode) {
    if (mode === "js" || !CVH.fn) { cavesLayerJS(s, c0, c1, r0, r1, now, lives); return; }
    CAVEFX.lights.length = 0;
    const n = cavesCall(s, c0, c1, r0, r1, now, lives); replayCalls(CVH.buf, n);
  }
  // ---- caves: end
  // ---- ground: begin
  // (0.0.189: the preamble had grown, with each part's types, past what the browser's stack builds: Ground.hz overflowed) Each
  // module built with only the preamble's types it names, and the types those name, in the preamble's order; its comments left out
  function preambleFor(pre, mod) {
    const types = pre.split("\n").filter(l => l.startsWith("type ")).map(l => ({ l, name: l.slice(5).split(/[\s=]/)[0] }));
    const used = new Set(), names = t => types.filter(u => new RegExp("\\b" + u.name + "\\b").test(t)).map(u => u.name);
    const add = t => { for (const nm of names(t)) if (!used.has(nm)) { used.add(nm); add(types.find(u => u.name === nm).l.replace(/^type \w+/, "")); } };
    add(mod);
    return types.filter(u => used.has(u.name)).map(u => u.l).join("\n") + "\n";
  }
  // (^ticket(908), trial) The ground's tiles: every tile of ground in view as Gnome dig paints it, each kind flat, darker deeper, a
  // fleck or two, its own faint marks, a slope's tile a triangle with its diagonal drawn faintly; the frame's ground as the page has
  // drawn it, moved here whole from draw(), which calls it (groundLayer) after the great trees and before the roots. All
  // JavaScript: the all-JavaScript app's ground, the baseline the ground in Hazel is measured against
  function groundLayerJS(s, c0, c1, r0, r1) {
    // the ground, as Gnome dig paints it: each kind flat, darker deeper, a fleck or two, its own faint marks
    const dk = new Path2D(), lt = new Path2D(), ln = new Path2D(), sp = Math.max(1, s * 0.08);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const m = mat[at(c, r)]; if (m < SOIL || m > GRANITE) continue;
      const x = c * s, y = r * s, hsh = (c * 73 + r * 151) % 97;
      ctx.fillStyle = groundCol(m, r - surf0[c]); const sk = shape[at(c, r)]; if (sk) { slopeTri(ctx, x, y, s, sk); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = Math.max(1, s * 0.03); ctx.beginPath(); if (sk === 1) { ctx.moveTo(x, y + s); ctx.lineTo(x + s, y); } else { ctx.moveTo(x, y); ctx.lineTo(x + s, y + s); } ctx.stroke(); continue; }
      ctx.fillRect(x, y, s + 0.5, s + 0.5);
      dk.rect(x + s * (0.15 + (hsh % 5) * 0.03), y + s * 0.3, sp, sp); dk.rect(x + s * 0.65, y + s * (0.6 + (hsh % 3) * 0.08), sp, sp);
      if (m === SAND) { lt.rect(x + s * 0.4, y + s * 0.15, sp * 1.3, sp); dk.rect(x + s * 0.8, y + s * 0.45, sp * 1.2, sp * 1.2); lt.rect(x + s * 0.25, y + s * 0.75, sp, sp); }
      else if (m === SSTONE) lt.rect(x, y + s * (0.2 + (hsh % 6) * 0.1), s, Math.max(1, s * 0.04));
      else if (m === SHALE) { ln.rect(x, y + s * 0.35, s, Math.max(1, s * 0.035)); ln.rect(x, y + s * 0.72, s, Math.max(1, s * 0.035)); }
      else if (m === LIME) { lt.rect(x + s * 0.5, y + s * 0.2, sp, sp); lt.rect(x + s * 0.3, y + s * 0.62, sp * 1.5, sp * 0.6); }
      else if (m === GRANITE) { lt.rect(x + s * 0.3, y + s * 0.15, sp, sp); lt.rect(x + s * 0.75, y + s * 0.5, sp, sp); dk.rect(x + s * 0.45, y + s * 0.8, sp, sp); } }
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fill(dk); ctx.fillStyle = "rgba(255,232,200,0.1)"; ctx.fill(lt); ctx.fillStyle = "rgba(0,0,0,0.14)"; ctx.fill(ln);
  }
  // ---- (^ticket(908), trial; the second component) The same ground in Hazel (world/draw/Ground.hz, its view's type in
  // world/draw/preamble.hz), on Hazel's trial/915-cells-speed library (?libat=trial/915-cells-speed): ?ground=act, Hazel writes
  // the canvas's own calls as numbers into a command buffer, a Float32Array (Ground.paint, an action on the world's own arrays:
  // mat and shape, Uint8Arrays, handed over as they are; surf0, an Int16Array, copied into an Int32Array at each call, Hazel's
  // arrays being Float32, Uint8 and Int32), and replayCalls replays them. The colours, a table made once in Hazel
  // (Ground.colours), as groundCol's cache fills as it goes. Built with groundBuild() once the page has loaded Hazel; until then,
  // and with ?ground=js (the default), the ground is groundLayerJS's
  // (0.0.180: chosen in ⚙️ Hazel/JS Balance, or ?ground=act|js; kept on this device)
  const GRH = { mode: ["act", "js"].includes(Q.get("ground")) ? Q.get("ground") : kept("ground", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null, cols: new Int32Array(8 * 256), surf: new Int32Array(WW),
                buf: new Float32Array(1 << 16), at: new Int32Array(1), calls: 0 };
  async function groundBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!GRH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Ground.hz?v=" + Date.now())]); GRH.src = { pre, mod }; } }
    catch (e) { GRH.err = String(e && e.message || e); return { ok: false, err: GRH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(GRH.src.pre, GRH.src.mod), modules: [{ name: "Ground", text: GRH.src.mod }], tail: "(colours = Ground.colours, paint = Ground.paint)" }); }
    catch (e) { GRH.err = String(e && e.message || e); return { ok: false, err: GRH.err }; }
    GRH.ms = TNOW() - t0; GRH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (!GRH.fn) GRH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    else try { GRH.fn.colours(GRH.cols); } catch (e) { GRH.fn = null; GRH.err = "the colours: " + String(e && e.message || e); }
    return { ok: !!GRH.fn, compiled: !!(J && J.compiled), ms: Math.round(GRH.ms), err: GRH.err };
  }
  // (what Hazel's ground is drawn from, as Ground.hz's GroundView; and the buffer made larger when a view needs more: 37 numbers a tile at most, 21 at the end)
  const groundView = (s, c0, c1, r0, r1) => ({ s, ww: WW, c0, c1, r0, r1 });
  function groundCall(s, c0, c1, r0, r1) {
    const need = (c1 - c0 + 1) * (r1 - r0 + 1) * 37 + 21; if (GRH.buf.length < need) GRH.buf = new Float32Array(need * 2);
    GRH.surf.set(surf0); GRH.at[0] = 0; GRH.fn.paint(groundView(s, c0, c1, r0, r1), mat, shape, GRH.surf, GRH.cols, GRH.buf, GRH.at); GRH.calls++;
    return GRH.at[0];
  }
  function groundLayer(s, c0, c1, r0, r1, mode = GRH.mode) {
    ctx.plain = true;
    if (mode === "js" || !GRH.fn) groundLayerJS(s, c0, c1, r0, r1);
    else { const n = groundCall(s, c0, c1, r0, r1); replayCalls(GRH.buf, n); }   // (the call first: it may make the buffer larger)
    ctx.plain = false;
  }
  // (the canvas's calls replayed from their numbers, the drawing's shared vocabulary as Ground.hz lists it: 1 fill colour, 2 fill
  // colour and opacity, 3 line colour and opacity, 4 line width, 5 fillRect, 6 beginPath, 7 moveTo, 8 lineTo, 9 closePath, 10 fill,
  // 11 stroke, 12 a rectangle added to one of three paths, 13 fill one of those; each colour's text made once and kept, as
  // groundCol keeps its own)
  const rgbTexts = new Map(), rgbaTexts = new Map();
  const rgbText = k => { let v = rgbTexts.get(k); if (v === undefined) { v = `rgb(${k >> 16},${(k >> 8) & 255},${k & 255})`; rgbTexts.set(k, v); } return v; };
  const rgbaText = (r, g, b, a) => { const k = ((r * 256 + g) * 256 + b) * 1024 + a; let v = rgbaTexts.get(k); if (v === undefined) { v = `rgba(${r},${g},${b},${a / 1000})`; rgbaTexts.set(k, v); } return v; };
  let REPLAY_STRS = [], REPLAY_CVS = [];   // (2026-12-01: the strings a part's buffer names by number, call 66; the canvases, 67 and 69)
  function replayCalls(b, n, i0 = 0) {   // (0.0.183: from i0, the tunnels' second pass)
    const P = [new Path2D(), new Path2D(), new Path2D()]; let EG = null;
    for (let i = i0; i < n;) {
      switch (b[i]) {
        case 1: ctx.fillStyle = rgbText(b[i + 1]); i += 2; break;
        case 5: ctx.fillRect(b[i + 1], b[i + 2], b[i + 3], b[i + 4]); i += 5; break;
        case 12: P[b[i + 1]].rect(b[i + 2], b[i + 3], b[i + 4], b[i + 5]); i += 6; break;
        case 2: ctx.fillStyle = rgbaText(b[i + 1], b[i + 2], b[i + 3], b[i + 4]); i += 5; break;
        case 3: ctx.strokeStyle = rgbaText(b[i + 1], b[i + 2], b[i + 3], b[i + 4]); i += 5; break;
        case 4: ctx.lineWidth = b[i + 1]; i += 2; break;
        case 6: ctx.beginPath(); i += 1; break;
        case 7: ctx.moveTo(b[i + 1], b[i + 2]); i += 3; break;
        case 8: ctx.lineTo(b[i + 1], b[i + 2]); i += 3; break;
        case 9: ctx.closePath(); i += 1; break;
        case 10: ctx.fill(); i += 1; break;
        case 11: ctx.stroke(); i += 1; break;
        case 13: ctx.fill(P[b[i + 1]]); i += 2; break;
        case 14: ctx.save(); i += 1; break;   // (0.0.181, the water's wedges on the slopes: 14 save, 15 clip, 16 restore)
        case 15: ctx.clip(); i += 1; break;
        case 16: ctx.restore(); i += 1; break;
        case 17: ctx.drawImage(tex(b[i + 1], b[i + 2]), b[i + 3], b[i + 4]); i += 5; break;
        case 19: ctx.quadraticCurveTo(b[i + 1], b[i + 2], b[i + 3], b[i + 4]); i += 5; break;   // (0.0.184, the surface's: 19 a curve, 20 an opacity,
        case 20: ctx.globalAlpha = b[i + 1]; i += 2; break;                                      // 21 a stone's picture placed, 22 a colour whose opacity
        case 21: ctx.drawImage(stoneTile(b[i + 1]), b[i + 2], b[i + 3]); i += 4; break;        // is written with so many decimals (as the page writes
        case 22: ctx.fillStyle = `rgba(${b[i + 1]},${b[i + 2]},${b[i + 3]},${b[i + 4].toFixed(b[i + 5])})`; i += 6; break;   // it), 23 a gem's colour)
        case 23: ctx.fillStyle = GEMS[b[i + 1]]; i += 2; break;
        case 26: drawLodgeCached(S.lodges[b[i + 1]], LDH.s); i += 2; break;   // (0.0.187: a lodge, the page's kept picture, by its place in S.lodges)
        case 27: ctx.roundRect(b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5]); i += 6; break;   // (0.0.187: a dam's log)
        case 28: ctx.arc(b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5]); i += 6; break;   // (0.0.188, the village's works: 28 an arc, 29 an ellipse,
        case 29: ctx.ellipse(b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5], b[i + 6], b[i + 7]); i += 8; break;   // 30 a fill fading down, its colour's
        case 30: { const gr = ctx.createLinearGradient(0, b[i + 1], 0, b[i + 2]); gr.addColorStop(0, rgbaText(b[i + 3], b[i + 4], b[i + 5], b[i + 6]));   // opacity at
          gr.addColorStop(1, rgbaText(b[i + 3], b[i + 4], b[i + 5], b[i + 7])); ctx.fillStyle = gr; i += 8; break; }   // its top and its foot, in thousandths;
        case 31: ctx.fillStyle = `rgba(200,200,200,${(0.5 * (1 - b[i + 1] / 200)).toFixed(3)})`; i += 2; break;   // 31 the smoke's grey at its age, as the page writes it)
        case 32: ctx.lineCap = b[i + 1] ? "round" : "butt"; i += 2; break;   // (0.0.189, the rivers' plants: 32 a line's cap, 33 a bezier curve,
        case 33: ctx.bezierCurveTo(b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5], b[i + 6]); i += 7; break;   // 34 translate, 35 rotate; 36 a lily's
        case 34: ctx.translate(b[i + 1], b[i + 2]); i += 3; break;   // lotus is at (fx, fy, lean), 37 it has none: told back into the plant's at,
        case 35: ctx.rotate(b[i + 1]); i += 2; break;               // which drawRiverOver reads)
        case 36: S.rivers[b[i + 1]].plants[b[i + 2]].at = [b[i + 3] + b[i + 4], b[i + 5] + b[i + 6], b[i + 7] + b[i + 8]]; i += 9; break;   // (0.0.192: each as two 32-bit floats)
        case 37: S.rivers[b[i + 1]].plants[b[i + 2]].at = null; i += 3; break;
        case 38: ctx.translate(b[i + 1] + b[i + 2], b[i + 3] + b[i + 4]); i += 5; break;   // (0.0.191, the leaves: 38 translate and 39 rotate, each number
        case 39: ctx.rotate(b[i + 1] + b[i + 2]); i += 3; break;                         // two 32-bit floats, its nearest and what is left over)
        case 40: { const len = b[i + 1] + b[i + 2], n = b[i + 3], gr = ctx.createLinearGradient(0, 0, 0, -len);   // (0.0.192, the lotus: a fill fading from (0, 0)
          for (let k = 0; k < n; k++) gr.addColorStop(b[i + 4 + 2 * k] / 1000, rgbText(b[i + 5 + 2 * k]));     // up to (0, -len), len as two 32-bit floats, its
          ctx.fillStyle = gr; i += 4 + 2 * n; break; }                                                              // stops by thousandths and packed colours)
        case 41: { const x = b[i + 1] + b[i + 2], y = b[i + 3] + b[i + 4], gr = ctx.createRadialGradient(x, y, 0, x, y, b[i + 5] + b[i + 6]), n = b[i + 7];   // (0.0.193, a heart's glow: a fill
          for (let k = 0; k < n; k++) { const j = i + 8 + 5 * k; gr.addColorStop(b[j] / 1000, rgbaText(b[j + 1], b[j + 2], b[j + 3], b[j + 4])); }   // glowing out from a point, its middle and
          ctx.fillStyle = gr; i += 8 + 5 * n; break; }                                                                                          // reach as two 32-bit floats each)
        case 42: { const gr = ctx.createLinearGradient(b[i + 1] + b[i + 2], b[i + 3] + b[i + 4], b[i + 5] + b[i + 6], b[i + 7] + b[i + 8]), den = b[i + 9], n = b[i + 10];   // (0.0.195: a fill fading
          for (let k = 0; k < n; k++) gr.addColorStop(k / den, rgbText(b[i + 11 + k]));   // along a line, its ends as two 32-bit floats each, its stops at k/den)
          ctx.fillStyle = gr; i += 11 + n; break; }
        case 43: ctx.scale(b[i + 1] + b[i + 2], b[i + 3] + b[i + 4]); i += 5; break;   // (0.0.196, the flowers: 43 scale, as two 32-bit floats each; 44 a petal may fly off
        case 44: { const aw = Math.min(1.4, Math.abs(S.windNow || 0));          // from a head here, by the page's own dice, as drawFlowers rolls them)
          if (Math.random() < 0.004 * aw && S.leaves.length < 160) S.leaves.push({ x: b[i + 2] + b[i + 3], y: b[i + 4] + b[i + 5], vy: 0.002, a: Math.random() * 6, life: 0, col: PETAL[b[i + 1]], petal: true });
          i += 6; break; }
        case 25: { const s = RMH.s; drawThing(b[i + 1], (b[i + 2] + b[i + 4] / 10) * s, (b[i + 3] + 4) * s, b[i + 5] / 10 * s); i += 6; break; }   // (0.0.185: a room's thing, the page's drawThing by number; its place in pixels made here from whole numbers, as roomsLayerJS makes it)   // (0.0.185: a room's thing, the page's drawThing by number)
        case 45: { const gr = ctx.createLinearGradient(b[i + 1] + b[i + 2], b[i + 3] + b[i + 4], b[i + 5] + b[i + 6], b[i + 7] + b[i + 8]), n = b[i + 9];   // (0.0.199, the caverns: 45 a fill fading
          for (let k = 0; k < n; k++) gr.addColorStop(b[i + 10 + 2 * k] / 1000, rgbText(b[i + 11 + 2 * k]));   // along a line, its ends as two 32-bit floats each, its stops at so
          ctx.fillStyle = gr; i += 10 + 2 * n; break; }                                                          // many thousandths with a packed colour; 46 a light for the dark,
        case 46: CAVEFX.lights.push({ x: b[i + 1] + b[i + 2] + b[i + 3], y: b[i + 4] + b[i + 5] + b[i + 6], r: b[i + 7] + b[i + 8] + b[i + 9] }); i += 10; break;   // in tiles, each number as three 32-bit floats, which carry any double exactly; told back into CAVEFX.lights)
        case 47: ctx.rect(b[i + 1], b[i + 2], b[i + 3], b[i + 4]); i += 5; break;   // (0.0.201, a duck's clip: 47 a rectangle added to the path)
        case 48: { const n = b[i + 1], d = []; for (let k = 0; k < n; k++) d.push(b[i + 2 + k]); ctx.setLineDash(d); i += 2 + n; break; }   // (0.0.202, a squirrel's tail: 48 a line's dashes)
        case 49: ctx.fillStyle = `rgba(${b[i + 1]},${b[i + 2]},${b[i + 3]},${(b[i + 5] + b[i + 6]).toFixed(b[i + 4])})`; i += 7; break;   // (0.0.203, a rabbit's shadow: 49 as 22, the opacity as two 32-bit floats, written to so many decimals)
        case 50: ctx.strokeRect(b[i + 1], b[i + 2], b[i + 3], b[i + 4]); i += 5; break;   // (0.0.204, a villager's cap's patch: 50 a rectangle outlined)
        case 51: ctx.globalAlpha = b[i + 1] + b[i + 2]; i += 3; break;   // (0.0.205, the rides: 51 an opacity, as a pair)
        case 52: { const gr = ctx.createRadialGradient(b[i + 1] + b[i + 2], b[i + 3] + b[i + 4], b[i + 5] + b[i + 6], b[i + 7] + b[i + 8], b[i + 9] + b[i + 10], b[i + 11] + b[i + 12]), n = b[i + 13];   // (52 a radial fill
          for (let k = 0; k < n; k++) gr.addColorStop(b[i + 14 + 2 * k] / 1000, rgbText(b[i + 15 + 2 * k]));   // between two circles, as pairs, its stops packed colours at
          ctx.fillStyle = gr; i += 14 + 2 * n; break; }                                                          // so many thousandths)
        case 53: { const x = b[i + 1] + b[i + 2], y = b[i + 3] + b[i + 4], gr = ctx.createRadialGradient(x, y, 0, x, y, b[i + 5] + b[i + 6]), n = b[i + 7];   // (53 a glow, its stops'
          for (let k = 0; k < n; k++) { const j = i + 8 + 7 * k; gr.addColorStop(b[j] / 1000, `rgba(${b[j + 1]},${b[j + 2]},${b[j + 3]},${b[j + 4] + b[j + 5] + b[j + 6]})`); }   // opacities as the
          ctx.fillStyle = gr; i += 8 + 7 * n; break; }                                                                                                            // page writes them, three floats each)
        case 63: ctx.globalCompositeOperation = b[i + 1] === 1 ? "lighter" : b[i + 1] === 2 ? "destination-in" : "source-over"; i += 2; break;   // (2026-12-01, the vortex: 63 a blend,
        case 64: ctx.font = `${b[i + 2] ? "bold " : ""}${b[i + 1]}px sans-serif`; i += 3; break;                                                 // 64 a font (its size, bold), 65 the text's
        case 65: ctx.textAlign = b[i + 1] === 1 ? "center" : b[i + 1] === 2 ? "right" : "left"; ctx.textBaseline = b[i + 2] === 1 ? "middle" : b[i + 2] === 2 ? "top" : "alphabetic"; i += 3; break;   // alignment,
        case 66: ctx.fillText(REPLAY_STRS[b[i + 1]] ?? "", b[i + 2], b[i + 3]); i += 4; break;                                                   // 66 the page's string k, written at x, y)
        case 67: { const cv = REPLAY_CVS[b[i + 1]]; if (cv) ctx = cv.getContext("2d"); i += 2; break; }   // (2026-12-01, the roots' patches: 67 the canvas to draw on,
        case 68: ctx.clearRect(b[i + 1], b[i + 2], b[i + 3], b[i + 4]); i += 5; break;                  // one of those the page hands over; 68 a clearing; 69 one of
        case 69: ctx.drawImage(REPLAY_CVS[b[i + 1]], b[i + 2], b[i + 3]); i += 4; break;                // them laid at x, y; 70 a transform whose shift is two pairs)
        case 70: ctx.setTransform(b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5] + b[i + 6], b[i + 7] + b[i + 8]); i += 9; break;
        case 62: ctx.setTransform(b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5], b[i + 6]); i += 7; break;   // (2026-12-01, the sky's flash: 62 setTransform)
        case 60: ctx.roundRect(b[i + 1], b[i + 2], b[i + 3], b[i + 4], [b[i + 5], b[i + 6], b[i + 7], b[i + 8]]); i += 9; break;   // (2026-12-01, the houses: 60 a box, each corner its own
        case 61: { const rad = b[i + 1] === 1, j0 = i + 2, gr = rad ? ctx.createRadialGradient(b[j0], b[j0 + 1], b[j0 + 2], b[j0 + 3], b[j0 + 4], b[j0 + 5])   // round; 61 a fill fading
            : ctx.createLinearGradient(b[j0], b[j0 + 1], b[j0 + 2], b[j0 + 3]); let j = j0 + (rad ? 6 : 4); const n = b[j++];                   // along a line (kind 0) or between two
          for (let k = 0; k < n; k++, j += 5) gr.addColorStop(b[j] / 1000, rgbaText(b[j + 1], b[j + 2], b[j + 3], b[j + 4]));                     // circles (1), its stops at so many
          ctx.fillStyle = gr; i = j; break; }                                                                                                     // thousandths, each its colour and opacity)
        case 54: { const A = carpetArt; ctx.drawImage(A.cv, b[i + 1], 0, b[i + 2], A.H, b[i + 3], b[i + 4], b[i + 2], A.H); i += 5; break; }   // (54 a strip of the carpet's kept picture)
        case 55: ctx.arc(b[i + 1], b[i + 2], b[i + 3], b[i + 4], b[i + 5], !!b[i + 6]); i += 7; break;   // (55 an arc, drawn the other way if so)
        case 56: ctx.strokeStyle = `rgba(${b[i + 1]},${b[i + 2]},${b[i + 3]},${(b[i + 5] + b[i + 6]).toFixed(b[i + 4])})`; i += 7; break;   // (56 as 49, a line's colour)
        case 57: ctx.lineJoin = b[i + 1] ? "round" : "miter"; i += 2; break;   // (57 a line's join)
        case 58: catTail(ctx, 4, 9, 1, b[i + 1] + b[i + 2]); i += 3; break;   // (0.0.206, the gnome: 58 the page's cat tail, here, its wag as a pair)
        case 59: catTail(ctx, -5, 7, -1, b[i + 1] + b[i + 2]); i += 3; break;   // (0.0.207, the gnome from the side: 59 his cat tail, out behind)
        case 24: ctx.strokeStyle = rgbText(b[i + 1]); i += 2; break;
        case 18: { EG = EG || edges(); const k = b[i + 1]; ctx.drawImage(k === 0 ? EG.top : k === 1 ? EG.left : EG.right, b[i + 2], b[i + 3]); i += 4; break; }   // (0.0.183: a tunnel edge's shading)   // (0.0.182: a kept picture placed, the walls')
        default: i = n;
      } }
  }
  // ---- ground: end
  // ---- props: begin (^ticket(908), 0.0.198: node/props-check.mjs reads the page's props from here to its end, with drawShroom and drawPile)
  // The mushrooms and the piles of logs, moved here from draw(), which calls them (shroomsLayer after the bushes, pilesLayer after
  // the fallen trees): the all-JavaScript app's, the baseline the things in Hazel (world/draw/Props.hz) are measured against
  function shroomsLayerJS(s, c0, c1) {
    for (const m of S.shrooms) if (m.x >= c0 - 1 && m.x <= c1 + 1) drawShroom(m, (m.x + 0.5) * s, landY(m.x) * s);
  }
  function pilesLayerJS(s, c0, c1) {
    for (const p of S.piles) if (p.x >= c0 - 2 && p.x <= c1 + 2) drawPile(p, (p.x + 0.5) * s, landY(p.x) * s);
  }
  // (Matthew: "do Next in the queue items") The same in Hazel (world/draw/Props.hz). The mushrooms handed over once a world, the
  // piles each frame (logs are taken); the land's top (surf0) copied into an Int32Array, the world's shape read in place. Chosen in
  // ⚙️ Hazel/JS Balance, or ?props=act|js; kept on this device
  const PRH = { mode: ["act", "js"].includes(Q.get("props")) ? Q.get("props") : kept("props", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 12), at: new Int32Array(1), surf0: new Int32Array(WW), of: null, shrooms: null, calls: 0, building: false };
  async function propsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!PRH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Props.hz?v=" + Date.now())]); PRH.src = { pre, mod }; } }
    catch (e) { PRH.err = String(e && e.message || e); return { ok: false, err: PRH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(PRH.src.pre, PRH.src.mod), modules: [{ name: "Props", text: PRH.src.mod }], tail: "(shrooms = Props.shrooms, piles = Props.piles)" }); }
    catch (e) { PRH.err = String(e && e.message || e); return { ok: false, err: PRH.err }; }
    PRH.ms = TNOW() - t0; PRH.fn = J && J.ok && J.compiled && J.value && typeof J.value.shrooms === "function" && typeof J.value.piles === "function" ? J.value : null;
    if (!PRH.fn) PRH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!PRH.fn, compiled: !!(J && J.compiled), ms: Math.round(PRH.ms), err: PRH.err };
  }
  function shroomsCall(s, c0, c1) {
    if (PRH.of !== S.shrooms) { PRH.of = S.shrooms; PRH.shrooms = S.shrooms.map(m => ({ x: m.x, v: m.v })); }
    PRH.surf0.set(surf0); const need = 64 + PRH.shrooms.length * 90; if (PRH.buf.length < need) PRH.buf = new Float32Array(need * 2);
    PRH.at[0] = 0; PRH.fn.shrooms({ s, ww: WW, wh: WH, c0, c1, pi: Math.PI }, PRH.surf0, shape, PRH.shrooms, PRH.buf, PRH.at); PRH.calls++;
    return PRH.at[0];
  }
  function pilesCall(s, c0, c1) {
    const ps = S.piles.map(p => ({ x: p.x, n: p.n, max: p.max, seed: p.seed | 0 }));
    PRH.surf0.set(surf0); const need = 64 + ps.reduce((k, p) => k + p.n * 60, 0); if (PRH.buf.length < need) PRH.buf = new Float32Array(need * 2);
    PRH.at[0] = 0; PRH.fn.piles({ s, ww: WW, wh: WH, c0, c1, pi: Math.PI }, PRH.surf0, shape, ps, PRH.buf, PRH.at); PRH.calls++;
    return PRH.at[0];
  }
  function shroomsLayer(s, c0, c1, mode = PRH.mode) {
    if (mode === "js" || !PRH.fn) { shroomsLayerJS(s, c0, c1); return; }
    const n = shroomsCall(s, c0, c1); replayCalls(PRH.buf, n);
  }
  function pilesLayer(s, c0, c1, mode = PRH.mode) {
    if (mode === "js" || !PRH.fn) { pilesLayerJS(s, c0, c1); return; }
    const n = pilesCall(s, c0, c1); replayCalls(PRH.buf, n);
  }
  // ---- props: end
  // ---- flowers: begin (^ticket(908), 0.0.196: node/flowers-check.mjs reads the page's flowers from here to its end, with drawFlowers)
  // The flowers, moved here from draw(), which calls it (flowersLayer) after the piles: the all-JavaScript app's (drawFlowers, each
  // clump's), the baseline the flowers in Hazel (world/draw/Flowers.hz) are measured against
  function flowersLayerJS(s, c0, c1, now) {
    for (const f of S.flowers) if (f.x >= c0 - 2 && f.x <= c1 + 2 && top[f.x] >= surf0[f.x]) drawFlowers(f, (f.x + 0.5) * s, landY(f.x) * s, now);
  }
  // (Matthew: "keep going") The same in Hazel (world/draw/Flowers.hz). The clumps handed over once a world; the land's top (top and
  // surf0, Int16Arrays) copied into Int32Arrays each frame, the world's shape read in place. A petal flying off in a strong wind is
  // the page's dice, rolled where Hazel says a head is (call 44). Chosen in ⚙️ Hazel/JS Balance, or ?flowers=act|js; kept on this device
  const FLH = { mode: ["act", "js"].includes(Q.get("flowers")) ? Q.get("flowers") : kept("flowers", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 13), at: new Int32Array(1), top: new Int32Array(WW), surf0: new Int32Array(WW), of: null, flowers: null, calls: 0, building: false };
  async function flowersBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!FLH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Flowers.hz?v=" + Date.now())]); FLH.src = { pre, mod }; } }
    catch (e) { FLH.err = String(e && e.message || e); return { ok: false, err: FLH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(FLH.src.pre, FLH.src.mod), modules: [{ name: "Flowers", text: FLH.src.mod }], tail: "(paint = Flowers.paint)" }); }
    catch (e) { FLH.err = String(e && e.message || e); return { ok: false, err: FLH.err }; }
    FLH.ms = TNOW() - t0; FLH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (!FLH.fn) FLH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!FLH.fn, compiled: !!(J && J.compiled), ms: Math.round(FLH.ms), err: FLH.err };
  }
  function flowersCall(s, c0, c1, now) {
    if (FLH.of !== S.flowers) { FLH.of = S.flowers; FLH.flowers = S.flowers.map(f => ({ x: f.x, v: f.v, n: f.n })); }
    FLH.top.set(top); FLH.surf0.set(surf0);
    const need = 64 + FLH.flowers.reduce((n, f) => n + f.n * 420, 0); if (FLH.buf.length < need) FLH.buf = new Float32Array(need * 2);
    FLH.at[0] = 0; FLH.fn.paint({ s, ww: WW, wh: WH, c0, c1, now, wind: S.windNow || 0 }, FLH.top, FLH.surf0, shape, FLH.flowers, FLH.buf, FLH.at); FLH.calls++;
    return FLH.at[0];
  }
  function flowersLayer(s, c0, c1, now, mode = FLH.mode) {
    if (mode === "js" || !FLH.fn) { flowersLayerJS(s, c0, c1, now); return; }
    const n = flowersCall(s, c0, c1, now); replayCalls(FLH.buf, n);
  }
  // ---- flowers: end
  // ---- magic: begin (^ticket(908), 0.0.195: node/magic-check.mjs reads the page's magic from here to its end, with drawCoins and drawRainbows)
  // (Matthew: "keep going") The coins and the rainbow clouds and their beams in Hazel (world/draw/Magic.hz); the all-JavaScript
  // app's are the page's drawCoins and drawRainbows, as they were. Each frame the coins, the clouds not yet taken and the beams
  // are handed over as fresh records. The page's drawRainbows forgets a beam once it has faded, as it draws; Hazel draws only, so
  // the page forgets them itself after Hazel's frame, by the same rule. Chosen in ⚙️ Hazel/JS Balance, or ?magic=act|js; kept on
  // this device
  const MGH = { mode: ["act", "js"].includes(Q.get("magic")) ? Q.get("magic") : kept("magic", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 12), at: new Int32Array(1), calls: 0, building: false };
  async function magicBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!MGH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Magic.hz?v=" + Date.now())]); MGH.src = { pre, mod }; } }
    catch (e) { MGH.err = String(e && e.message || e); return { ok: false, err: MGH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(MGH.src.pre, MGH.src.mod), modules: [{ name: "Magic", text: MGH.src.mod }], tail: "(coins = Magic.coins, rainbows = Magic.rainbows, compass = Magic.compass, cathead = Magic.cathead, vortex = Magic.vortex)" }); }
    catch (e) { MGH.err = String(e && e.message || e); return { ok: false, err: MGH.err }; }
    MGH.ms = TNOW() - t0; MGH.fn = J && J.ok && J.compiled && J.value && typeof J.value.coins === "function" && typeof J.value.rainbows === "function" ? J.value : null;
    if (!MGH.fn) MGH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!MGH.fn, compiled: !!(J && J.compiled), ms: Math.round(MGH.ms), err: MGH.err };
  }
  function coinsCall(s, now, c0, c1, r0, r1) {
    const cs = S.coins.map(C => ({ x: C.x, y: C.y, ph: C.ph, taken: !!C.taken, at: C.at || 0 }));
    const need = 64 + cs.length * 90; if (MGH.buf.length < need) MGH.buf = new Float32Array(need * 2);
    MGH.at[0] = 0; MGH.fn.coins({ s, c0, c1, r0, r1, now }, cs, MGH.buf, MGH.at); MGH.calls++;
    return MGH.at[0];
  }
  function rainbowsCall(s, now, c0, c1, r0, r1) {
    const rs = (S.rainbows || []).filter(R => !R.gone).map(R => ({ x: R.x, y: R.y, w: R.w, k: R.k })), bs = (S.beams || []).map(B => ({ x: B.x, y: B.y, at: B.at, spin: B.spin }));
    const need = 64 + rs.length * 220 + bs.length * 260; if (MGH.buf.length < need) MGH.buf = new Float32Array(need * 2);
    MGH.at[0] = 0; MGH.fn.rainbows({ s, c0, c1, r0, r1, now }, rs, bs, MGH.buf, MGH.at); MGH.calls++;
    return MGH.at[0];
  }
  function coinsLayer(s, now, c0, c1, r0, r1, mode = MGH.mode) {
    if (mode === "js" || !MGH.fn) { drawCoins(s, now, c0, c1, r0, r1); return; }
    const n = coinsCall(s, now, c0, c1, r0, r1); replayCalls(MGH.buf, n);
  }
  function rainbowsLayer(s, now, c0, c1, r0, r1, mode = MGH.mode) {
    if (mode === "js" || !MGH.fn) { drawRainbows(s, now, c0, c1, r0, r1); return; }
    const n = rainbowsCall(s, now, c0, c1, r0, r1); replayCalls(MGH.buf, n);
    S.beams = (S.beams || []).filter(B => (now - B.at) / 1500 < 1);
  }
  // ---- magic: end
  // ---- bits: begin (^ticket(908), 0.0.193: node/bits-check.mjs reads the page's bits from here to its end, the same code)
  // The creatures' layer's small shapes, moved here whole from draw(), which calls them (bouldersLayer after the beavers,
  // bitsLayer over everything): the all-JavaScript app's, the baseline the bits in Hazel (world/draw/Bits.hz) are measured against
  function bouldersLayerJS(s, c0, c1, r0, r1, now) {
    for (const b of S.boulders) { if (b.c < c0 - 1 || b.c > c1 + 1 || b.r < r0 - 1 || b.r > r1 + 1) continue; const sh = b.wob > 0 ? Math.sin(now / 30) * 0.05 * s : 0, x = (b.c + 0.5) * s + sh, y = (b.r + b.oy + 0.5) * s;
      ctx.fillStyle = "#7d7b78"; ctx.beginPath(); ctx.ellipse(x, y + 0.04 * s, 0.47 * s, 0.44 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#a8a5a0"; ctx.beginPath(); ctx.ellipse(x - 0.12 * s, y - 0.12 * s, 0.22 * s, 0.16 * s, -0.4, 0, 7); ctx.fill(); }
    // (0.0.101) the hearts in the gnomes' homes: red, bobbing and beating a little, on a soft pink glow
    for (const hh of S.heartItems || []) { if (hh.taken || hh.x < c0 - 1 || hh.x > c1 + 1 || hh.y < r0 - 1 || hh.y > r1 + 1) continue;
      const x = hh.x * s, y = hh.y * s + Math.sin(now / 350 + hh.x) * 0.07 * s, beat = Math.max(0, Math.sin(now / 160 + hh.x)) ** 6, z = s * (0.3 + 0.04 * beat);
      if (!LINE) { const glow = ctx.createRadialGradient(x, y, 0, x, y, s * 0.9); glow.addColorStop(0, "rgba(255,140,165,0.6)"); glow.addColorStop(1, "rgba(255,140,165,0)"); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, s * 0.9, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(x, y + z * 0.95); ctx.bezierCurveTo(x - z * 1.3, y + z * 0.1, x - z * 1.05, y - z * 1.1, x, y - z * 0.45); ctx.bezierCurveTo(x + z * 1.05, y - z * 1.1, x + z * 1.3, y + z * 0.1, x, y + z * 0.95); ctx.closePath();
      ctx.fillStyle = "#e11d48"; ctx.fill(); ctx.lineWidth = Math.max(1, s / 24); ctx.strokeStyle = "rgba(90,10,30,0.85)"; ctx.stroke();
      if (!LINE) { ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.beginPath(); ctx.ellipse(x - z * 0.45, y - z * 0.38, z * 0.2, z * 0.12, -0.6, 0, 7); ctx.fill(); } }
  }
  function bitsLayerJS(s) {
    for (const p of S.parts) { if (p.fire) { const k = Math.max(0, p.life / p.life0); ctx.fillStyle = k > 0.65 ? "#fde047" : k > 0.35 ? "#fb923c" : "#ef4444"; ctx.globalAlpha = Math.min(1, 0.35 + k);
        ctx.beginPath(); ctx.arc(p.x * s, p.y * s, s * (0.04 + 0.1 * k), 0, 7); ctx.fill(); ctx.globalAlpha = 1; continue; }
      ctx.fillStyle = p.col; ctx.fillRect(p.x * s, p.y * s, s * 0.1, s * 0.1); }
  }
  // (Matthew: "keep going") The same in Hazel (world/draw/Bits.hz). The boulders, the hearts not taken and the bits flying handed
  // over each frame as fresh records (they move, fall, are taken), colours as numbers. Chosen in ⚙️ Hazel/JS Balance, or
  // ?bits=act|js; kept on this device. (The booklet's line drawings, LINE, are the JavaScript's)
  const BTH = { mode: ["act", "js"].includes(Q.get("bits")) ? Q.get("bits") : kept("bits", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 12), at: new Int32Array(1), cols: new Map(), calls: 0, building: false };
  async function bitsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!BTH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Bits.hz?v=" + Date.now())]); BTH.src = { pre, mod }; } }
    catch (e) { BTH.err = String(e && e.message || e); return { ok: false, err: BTH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(BTH.src.pre, BTH.src.mod), modules: [{ name: "Bits", text: BTH.src.mod }], tail: "(paint = Bits.paint, bits = Bits.bits, confetti = Bits.confetti, pebbles = Bits.pebbles, stoneTile = Bits.stoneTile, edge = Bits.edge, tex = Bits.tex, roots = Bits.roots)" }); }
    catch (e) { BTH.err = String(e && e.message || e); return { ok: false, err: BTH.err }; }
    BTH.ms = TNOW() - t0; BTH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" && typeof J.value.bits === "function" ? J.value : null;
    if (!BTH.fn) BTH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!BTH.fn, compiled: !!(J && J.compiled), ms: Math.round(BTH.ms), err: BTH.err };
  }
  function bouldersCall(s, c0, c1, r0, r1, now) {
    const bs = S.boulders.map(b => ({ c: b.c, r: b.r, oy: b.oy, wob: b.wob > 0 })), hs = (S.heartItems || []).filter(h => !h.taken).map(h => ({ x: h.x, y: h.y }));
    const need = 64 + bs.length * 24 + hs.length * 120; if (BTH.buf.length < need) BTH.buf = new Float32Array(need * 2);
    BTH.at[0] = 0; BTH.fn.paint({ s, c0, c1, r0, r1, now }, bs, hs, BTH.buf, BTH.at); BTH.calls++;
    return BTH.at[0];
  }
  function bitsCall(s) {
    const col = c => { let k = BTH.cols.get(c); if (k === undefined) { k = parseInt(String(c).slice(1), 16); BTH.cols.set(c, k); } return k; };
    const ps = S.parts.map(p => ({ x: p.x, y: p.y, col: p.fire ? 0 : col(p.col), fire: !!p.fire, life: p.life || 0, life0: p.life0 || 1 }));
    const need = 64 + ps.length * 16; if (BTH.buf.length < need) BTH.buf = new Float32Array(need * 2);
    BTH.at[0] = 0; BTH.fn.bits(s, ps, BTH.buf, BTH.at); BTH.calls++;
    return BTH.at[0];
  }
  function bouldersLayer(s, c0, c1, r0, r1, now, mode = BTH.mode) {
    if (mode === "js" || !BTH.fn || LINE) { bouldersLayerJS(s, c0, c1, r0, r1, now); return; }
    const n = bouldersCall(s, c0, c1, r0, r1, now); replayCalls(BTH.buf, n);
  }
  function bitsLayer(s, mode = BTH.mode) {
    if (mode === "js" || !BTH.fn) { bitsLayerJS(s); return; }
    const n = bitsCall(s); replayCalls(BTH.buf, n);
  }
  // ---- bits: end
  // ---- weather: begin (^ticket(908), 0.0.191: node/weather-check.mjs reads the page's weather from here to its end, the same code)
  // The rain and the falling leaves, moved here whole from draw(), which calls them (rainLayer in a shower, after the wildlife;
  // leavesLayer after the lightning): the all-JavaScript app's, the baseline the weather in Hazel (world/draw/Weather.hz) is
  // measured against
  function rainLayerJS(s, c0, c1, r0, r1) {
    ctx.strokeStyle = "rgba(200,220,255,0.6)"; ctx.lineWidth = Math.max(1, s / 24); ctx.beginPath(); for (let k = 0; k < 120; k++) { const x = (c0 + ((k * 37.7 + S.frame * 0.3 * (k % 3 + 1)) % (c1 - c0 + 1))) * s, y = (r0 + ((k * 13.3 + S.frame * 0.5) % (r1 - r0 + 1))) * s; const col = Math.floor(x / s); if (col >= 0 && col < WW && y / s < top[col]) { ctx.moveTo(x, y); ctx.lineTo(x + (S.windNow || 0) * 0.45 * s - 0.05 * s, y + 0.5 * s); } } ctx.stroke();
  }
  function leavesLayerJS(s) {
    for (const l of S.leaves) { ctx.save(); ctx.translate(l.x * s, l.y * s); ctx.rotate(l.a); ctx.fillStyle = l.col; ctx.beginPath(); ctx.ellipse(0, 0, s * (l.petal ? 0.06 : 0.12), s * (l.petal ? 0.035 : 0.05), 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
  // (Matthew: "keep going") The same in Hazel (world/draw/Weather.hz). The land's top (top, an Int16Array) copied into an
  // Int32Array each frame of rain; the leaves handed over each frame as fresh records, their colours as numbers. Chosen in ⚙️
  // Hazel/JS Balance, or ?weather=act|js; kept on this device
  const WTH = { mode: ["act", "js"].includes(Q.get("weather")) ? Q.get("weather") : kept("weather", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 12), at: new Int32Array(1), top: new Int32Array(WW), cols: new Map(), calls: 0, building: false };
  async function weatherBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!WTH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Weather.hz?v=" + Date.now())]); WTH.src = { pre, mod }; } }
    catch (e) { WTH.err = String(e && e.message || e); return { ok: false, err: WTH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(WTH.src.pre, WTH.src.mod), modules: [{ name: "Weather", text: WTH.src.mod }], tail: "(rain = Weather.rain, leaves = Weather.leaves)" }); }
    catch (e) { WTH.err = String(e && e.message || e); return { ok: false, err: WTH.err }; }
    WTH.ms = TNOW() - t0; WTH.fn = J && J.ok && J.compiled && J.value && typeof J.value.rain === "function" && typeof J.value.leaves === "function" ? J.value : null;
    if (!WTH.fn) WTH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!WTH.fn, compiled: !!(J && J.compiled), ms: Math.round(WTH.ms), err: WTH.err };
  }
  function rainCall(s, c0, c1, r0, r1) {
    WTH.top.set(top); WTH.at[0] = 0;
    WTH.fn.rain({ s, c0, c1, r0, r1, ww: WW, frame: S.frame, wind: S.windNow || 0 }, WTH.top, WTH.buf, WTH.at); WTH.calls++;
    return WTH.at[0];
  }
  function leavesCall(s) {
    const col = c => { let k = WTH.cols.get(c); if (k === undefined) { k = parseInt(c.slice(1), 16); WTH.cols.set(c, k); } return k; };
    const ls = S.leaves.map(l => ({ x: l.x, y: l.y, a: l.a, col: col(l.col), petal: !!l.petal }));
    if (WTH.buf.length < 64 + ls.length * 24) WTH.buf = new Float32Array((64 + ls.length * 24) * 2);
    WTH.at[0] = 0; WTH.fn.leaves(s, ls, WTH.buf, WTH.at); WTH.calls++;
    return WTH.at[0];
  }
  function rainLayer(s, c0, c1, r0, r1, mode = WTH.mode) {
    if (mode === "js" || !WTH.fn) { rainLayerJS(s, c0, c1, r0, r1); return; }
    const n = rainCall(s, c0, c1, r0, r1); replayCalls(WTH.buf, n);
  }
  function leavesLayer(s, mode = WTH.mode) {
    if (mode === "js" || !WTH.fn) { leavesLayerJS(s); return; }
    const n = leavesCall(s); replayCalls(WTH.buf, n);
  }
  // ---- weather: end
  // ---- dark: begin (^ticket(908), 0.0.190: node/dark-check.mjs reads the page's dark from here to its end, the same code)
  // The dark under the ground, moved here whole from draw(), which calls it (darkLayer) last before the words over the picture: the
  // all-JavaScript app's, the baseline the dark in Hazel (world/draw/Dark.hz) is measured against
  function darkLayerJS(s, c0, c1, r0, r1, gx, gy) {
      const lw = c1 - c0 + 3, lh = r1 - r0 + 3, img = darkImg(lw, lh), d = img.data;
      const lights = [{ x: gx, y: gy, r: 6.5 }, ...S.lamps.filter(l => l.x > c0 - 8 && l.x < c1 + 8 && l.y > r0 - 8 && l.y < r1 + 8), ...S.items.filter(it => !it.taken).map(it => ({ x: it.x, y: it.y, r: 3.5 })), ...CAVEFX.lights];   // (0.0.127: and the cave mushrooms' glow)
      for (let j = 0; j < lh; j++) for (let k = 0; k < lw; k++) { const c = c0 - 1 + k, r = r0 - 1 + j; let a = 0;
        if (c >= 0 && c < WW && r >= 0 && r < WH) { const sky = Math.min(top[c], surf0[c]); a = r <= sky ? 0 : Math.min(0.9, (r - sky) / 6);
          if (a > 0) { let L = 0; for (const l of lights) { const dx = c + 0.5 - l.x, dy = r + 0.5 - l.y, q = 1 - Math.sqrt(dx * dx + dy * dy) / l.r; if (q > L) L = q; } a *= 1 - Math.min(1, L * 1.3); } }
        const o = (j * lw + k) * 4; d[o] = 6; d[o + 1] = 4; d[o + 2] = 12; d[o + 3] = Math.round(a * 255); }
      darkCtx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(darkCv, 0, 0, lw, lh, (c0 - 1) * s, (r0 - 1) * s, lw * s, lh * s);
  }
  // (Matthew: "keep going") The same worked out in Hazel (world/draw/Dark.hz), which writes the picture's bytes (a Uint8Array over
  // the page's own ImageData, no copy); the lights handed over each frame as fresh records, as the page gathers them; the land's top
  // (top and surf0, Int16Arrays, which Hazel's arrays do not include) copied into Int32Arrays each frame. Chosen in ⚙️ Hazel/JS
  // Balance, or ?dark=act|js; kept on this device
  const DKH = { mode: ["act", "js"].includes(Q.get("dark")) ? Q.get("dark") : kept("dark", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                top: new Int32Array(WW), surf0: new Int32Array(WW), bytes: null, of: null, calls: 0, building: false };
  async function darkBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!DKH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Dark.hz?v=" + Date.now())]); DKH.src = { pre, mod }; } }
    catch (e) { DKH.err = String(e && e.message || e); return { ok: false, err: DKH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(DKH.src.pre, DKH.src.mod), modules: [{ name: "Dark", text: DKH.src.mod }], tail: "(paint = Dark.paint)" }); }
    catch (e) { DKH.err = String(e && e.message || e); return { ok: false, err: DKH.err }; }
    DKH.ms = TNOW() - t0; DKH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (!DKH.fn) DKH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!DKH.fn, compiled: !!(J && J.compiled), ms: Math.round(DKH.ms), err: DKH.err };
  }
  function darkCall(c0, c1, r0, r1, gx, gy, img) {
    if (DKH.of !== img.data) { DKH.of = img.data; DKH.bytes = new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.length); }
    DKH.top.set(top); DKH.surf0.set(surf0);
    const lights = [{ x: gx, y: gy, r: 6.5 }, ...S.lamps.filter(l => l.x > c0 - 8 && l.x < c1 + 8 && l.y > r0 - 8 && l.y < r1 + 8).map(l => ({ x: l.x, y: l.y, r: l.r })),
      ...S.items.filter(it => !it.taken).map(it => ({ x: it.x, y: it.y, r: 3.5 })), ...CAVEFX.lights.map(l => ({ x: l.x, y: l.y, r: l.r }))];
    DKH.fn.paint({ c0, c1, r0, r1, ww: WW, wh: WH }, DKH.top, DKH.surf0, lights, DKH.bytes); DKH.calls++;
  }
  function darkLayer(s, c0, c1, r0, r1, gx, gy, mode = DKH.mode) {
    if (mode === "js" || !DKH.fn) { darkLayerJS(s, c0, c1, r0, r1, gx, gy); return; }
    const lw = c1 - c0 + 3, lh = r1 - r0 + 3, img = darkImg(lw, lh);
    darkCall(c0, c1, r0, r1, gx, gy, img);
    darkCtx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(darkCv, 0, 0, lw, lh, (c0 - 1) * s, (r0 - 1) * s, lw * s, lh * s);
  }
  // ---- dark: end
  // ---- plants: begin (^ticket(908), 0.0.189: node/plants-check.mjs reads the page's plants from here to its end, the same code)
  // The rivers' plants under the water, moved here from draw(), which calls it (plantsLayer) after the lodges: the all-JavaScript
  // app's (drawRiverUnder, each river's), the baseline the plants in Hazel (world/draw/Plants.hz) are measured against
  function plantsLayerJS(s, c0, c1, now) {
    for (const R of S.rivers) if (R.plants && R.x <= c1 + 2 && R.x + R.w >= c0 - 2) drawRiverUnder(R, s, now);
  }
  // (Matthew: "keep going") The same in Hazel (world/draw/Plants.hz). Each river's plants handed over once (their kinds as numbers,
  // a lily's pads), the rivers each frame as fresh records (the water's level moves); the world's mat and shape read in place for
  // the bed under each plant. A lily's lotus is told back (calls 36, 37) into its plant's at, which drawRiverOver reads. Chosen in
  // ⚙️ Hazel/JS Balance, or ?plants=act|js; kept on this device
  const PLH = { mode: ["act", "js"].includes(Q.get("plants")) ? Q.get("plants") : kept("plants", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 14), at: new Int32Array(1), kinds: { tape: 0, pondweed: 1, milfoil: 2, reed: 3, lily: 4 }, lists: new WeakMap(), calls: 0, building: false };
  async function plantsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!PLH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Plants.hz?v=" + Date.now())]); PLH.src = { pre, mod }; } }
    catch (e) { PLH.err = String(e && e.message || e); return { ok: false, err: PLH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(PLH.src.pre, PLH.src.mod), modules: [{ name: "Plants", text: PLH.src.mod }], tail: "(paint = Plants.paint, over = Plants.over)" }); }
    catch (e) { PLH.err = String(e && e.message || e); return { ok: false, err: PLH.err }; }
    PLH.ms = TNOW() - t0; PLH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" && typeof J.value.over === "function" ? J.value : null;
    if (!PLH.fn) PLH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!PLH.fn, compiled: !!(J && J.compiled), ms: Math.round(PLH.ms), err: PLH.err };
  }
  // (the rivers with plants, as records each frame: their plants' list made once; and, for the lilies over the water, where each
  // lotus is this frame, from its plant's at)
  function plantsRivers(blooms) {
    const rs = []; let need = 64;
    S.rivers.forEach((R, i) => { if (!R.plants) return; let ps = PLH.lists.get(R.plants);
      if (!ps) { ps = R.plants.map((P, j) => ({ kind: PLH.kinds[P.kind], j, x: P.x, n: P.n || 0, hgt: P.hgt || 0, seed: P.seed, cat: !!P.cat, pads: (P.pads || []).map(q => ({ x: q.x, seed: q.seed, rx: q.rx, notch: q.notch })),
          lotus: P.lotus === "bloom" ? 1 : P.lotus === "bud" ? 2 : 0, lx: P.lx || 0 })); PLH.lists.set(R.plants, ps); }
      for (const P of ps) need += 40 + P.n * 64 + P.pads.length * 120 + 1400;
      const bs = []; if (blooms) R.plants.forEach((P, j) => { if (P.at) bs.push({ j, x: P.at[0], y: P.at[1], lean: P.at[2] }); });
      rs.push({ i, x: R.x, w: R.w, level: R.level, bed: R.bed.slice(0, R.w), plants: ps, blooms: bs }); });
    if (PLH.buf.length < need) PLH.buf = new Float32Array(need * 2);
    return rs;
  }
  function liliesCall(s, c0, c1, now) {
    const rs = plantsRivers(true);
    PLH.at[0] = 0; PLH.fn.over({ s, ww: WW, wh: WH, c0, c1, now, t: performance.now(), wind: S.windNow || 0, pi: Math.PI }, mat, shape, rs, PLH.buf, PLH.at); PLH.calls++;
    return PLH.at[0];
  }
  function liliesLayerJS(s, c0, c1, now) {
    for (const R of S.rivers) if (R.plants && R.x <= c1 + 2 && R.x + R.w >= c0 - 2) drawRiverOver(R, s, now);
  }
  function liliesLayer(s, c0, c1, now, mode = PLH.mode) {
    if (mode === "js" || !PLH.fn) { liliesLayerJS(s, c0, c1, now); return; }
    const n = liliesCall(s, c0, c1, now); replayCalls(PLH.buf, n);
  }
  function plantsCall(s, c0, c1, now) {
    const rs = plantsRivers(false);
    PLH.at[0] = 0; PLH.fn.paint({ s, ww: WW, wh: WH, c0, c1, now, t: performance.now(), wind: S.windNow || 0, pi: Math.PI }, mat, shape, rs, PLH.buf, PLH.at); PLH.calls++;
    return PLH.at[0];
  }
  function plantsLayer(s, c0, c1, now, mode = PLH.mode) {
    if (mode === "js" || !PLH.fn) { plantsLayerJS(s, c0, c1, now); return; }
    const n = plantsCall(s, c0, c1, now); replayCalls(PLH.buf, n);
  }
  // ---- plants: end
  // ---- works: begin (^ticket(908), 0.0.188: node/works-check.mjs reads the page's works from here to its end, the same code)
  // The village's works, moved here whole from draw(), which calls it (worksLayer) after the villagers: the all-JavaScript app's,
  // the baseline the works in Hazel (world/draw/Works.hz) are measured against
  function worksLayerJS(s, c0, c1) {
      // the village's door on the hill: a porch over the hatch; chimneys with smoke, light shafts' glass domes, air shafts' caps
      for (const v of S.villages) { const x = (v.x0 + 1) * s, y = v.top * s; if (v.x0 < c0 - 4 || v.x0 > c1 + 4) continue;
        ctx.fillStyle = "#8e8a80"; ctx.fillRect(x - 1.3 * s, y - 1.6 * s, 0.25 * s, 1.6 * s); ctx.fillRect(x + 1.05 * s, y - 1.6 * s, 0.25 * s, 1.6 * s);
        ctx.fillStyle = "#b91c1c"; ctx.beginPath(); ctx.moveTo(x - 1.6 * s, y - 1.6 * s); ctx.lineTo(x, y - 2.6 * s); ctx.lineTo(x + 1.6 * s, y - 1.6 * s); ctx.fill();
        ctx.fillStyle = "#fff"; for (const [dx, dy] of [[-0.6, -1.9], [0.4, -2.2], [0.9, -1.8]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 0.1 * s, 0, 7); ctx.fill(); } }
      for (const d of S.ducts) { if (d.x < c0 - 2 || d.x > c1 + 2) continue; const x = d.x * s, y0 = d.y0 * s;
        if (d.kind === 3) { ctx.fillStyle = "#8b4a3a"; ctx.fillRect(x + 0.2 * s, y0 - 2.2 * s, 0.6 * s, 2.2 * s); ctx.fillStyle = "#6b3a2a"; ctx.fillRect(x + 0.12 * s, y0 - 2.3 * s, 0.76 * s, 0.2 * s); }
        else if (d.kind === 1) { ctx.fillStyle = "rgba(200,235,255,0.85)"; ctx.beginPath(); ctx.arc(x + 0.5 * s, y0, 0.55 * s, Math.PI, 0); ctx.fill(); ctx.strokeStyle = "#555"; ctx.lineWidth = Math.max(1, s / 20); ctx.stroke(); }
        else { ctx.fillStyle = "#6b7280"; ctx.fillRect(x + 0.38 * s, y0 - 0.9 * s, 0.24 * s, 0.9 * s); ctx.beginPath(); ctx.ellipse(x + 0.5 * s, y0 - 0.95 * s, 0.45 * s, 0.18 * s, 0, Math.PI, 0); ctx.fill(); }
        // (through the rooms above its own, the duct as a pipe along the wall; and into its own room, a chimney hood or a beam of light)
        for (const R of S.rooms) if (R !== d.room && d.x >= R.x && d.x < R.x + R.w && R.y < d.y1) { ctx.fillStyle = d.kind === 3 ? "#6b3a2a" : "#7a7a7a"; ctx.fillRect(x + 0.3 * s, R.y * s, 0.4 * s, 4 * s); }
        if (d.kind === 1) { const R = d.room; const gr = ctx.createLinearGradient(0, R.y * s, 0, (R.y + 4) * s); gr.addColorStop(0, "rgba(255,240,180,0.45)"); gr.addColorStop(1, "rgba(255,240,180,0)"); ctx.fillStyle = gr;
          ctx.beginPath(); ctx.moveTo(x + 0.2 * s, R.y * s); ctx.lineTo(x + 0.8 * s, R.y * s); ctx.lineTo(x + 1.8 * s, (R.y + 4) * s); ctx.lineTo(x - 0.8 * s, (R.y + 4) * s); ctx.fill(); } }
      for (const sm of S.smoke) { ctx.fillStyle = `rgba(200,200,200,${(0.5 * (1 - sm.life / 200)).toFixed(3)})`; ctx.beginPath(); ctx.arc(sm.x * s, sm.y * s, sm.r * s, 0, 7); ctx.fill(); }
  }
  // (Matthew: "keep going") The same in Hazel (world/draw/Works.hz). The villages, ducts and rooms handed over once a world, as
  // records (a duct's room by its place in S.rooms); the smoke each frame, as fresh records, since every puff moves. Chosen in ⚙️
  // Hazel/JS Balance, or ?works=act|js; kept on this device
  const WKH = { mode: ["act", "js"].includes(Q.get("works")) ? Q.get("works") : kept("works", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 13), at: new Int32Array(1), of: null, villages: null, ducts: null, rooms: null, calls: 0, building: false };
  async function worksBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!WKH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Works.hz?v=" + Date.now())]); WKH.src = { pre, mod }; } }
    catch (e) { WKH.err = String(e && e.message || e); return { ok: false, err: WKH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(WKH.src.pre, WKH.src.mod), modules: [{ name: "Works", text: WKH.src.mod }], tail: "(paint = Works.paint)" }); }
    catch (e) { WKH.err = String(e && e.message || e); return { ok: false, err: WKH.err }; }
    WKH.ms = TNOW() - t0; WKH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (!WKH.fn) WKH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!WKH.fn, compiled: !!(J && J.compiled), ms: Math.round(WKH.ms), err: WKH.err };
  }
  function worksCall(s, c0, c1) {
    if (WKH.of !== S.ducts || WKH.villagesOf !== S.villages || WKH.roomsOf !== S.rooms) { WKH.of = S.ducts; WKH.villagesOf = S.villages; WKH.roomsOf = S.rooms;
      WKH.villages = S.villages.map(v => ({ x0: v.x0, top: v.top })); WKH.rooms = S.rooms.map((R, i) => ({ i, x: R.x, y: R.y, w: R.w }));
      WKH.ducts = S.ducts.map(d => ({ kind: d.kind, x: d.x, y0: d.y0, y1: d.y1, room: S.rooms.indexOf(d.room), ry: d.room ? d.room.y : 0 })); }
    const smoke = S.smoke.map(m => ({ x: m.x, y: m.y, r: m.r, life: m.life }));
    const need = 64 + WKH.villages.length * 48 + WKH.ducts.length * (64 + WKH.rooms.length * 7) + smoke.length * 12;
    if (WKH.buf.length < need) WKH.buf = new Float32Array(need * 2);
    WKH.at[0] = 0; WKH.fn.paint({ s, c0, c1, pi: Math.PI }, WKH.villages, WKH.ducts, WKH.rooms, smoke, WKH.buf, WKH.at); WKH.calls++;
    return WKH.at[0];
  }
  function worksLayer(s, c0, c1, mode = WKH.mode) {
    if (mode === "js" || !WKH.fn) { worksLayerJS(s, c0, c1); return; }
    const n = worksCall(s, c0, c1); replayCalls(WKH.buf, n);
  }
  // ---- works: end
  // ---- lodges: begin (^ticket(908), 0.0.187: node/lodges-check.mjs reads the page's lodges from here to its end, the same code)
  // The beavers' lodges and dams, moved here whole from draw(), which calls it (lodgesLayer) after the fixtures and the rest of their
  // layer: the all-JavaScript app's, the baseline the lodges and dams in Hazel (world/draw/Lodges.hz) are measured against
  function lodgesLayerJS(s, c0, c1, r0, r1) {
      // the beavers' lodges (domes of sticks) and dams (logs across the river, up to the water), behind the water
      for (const L of S.lodges) { if (!L.river || L.x > c1 + 8 || L.x + L.w < c0 - 8) continue; drawLodgeCached(L, s); }
      for (const d of S.dams) { const R = d.river; if (!R || R.x > c1 + 2 || R.x + R.w < c0 - 2) continue; ctx.globalAlpha = 0.45;
        for (let k = 0; k < R.w; k++) { const c = R.x + k; for (let rr = R.bed[k] - 1; rr >= R.level - 0.5; rr -= 0.5) { ctx.fillStyle = (k + Math.floor(rr * 2)) % 2 ? "#7a5230" : "#8b6040"; ctx.beginPath(); ctx.roundRect(c * s - 0.05 * s, rr * s, s * 1.1, 0.46 * s, 0.2 * s); ctx.fill(); } }
        ctx.globalAlpha = 1; ctx.strokeStyle = "#5e3d22"; ctx.lineWidth = Math.max(1, s / 10); for (let k = 0; k < R.w * 2; k++) { const x = (R.x + k / 2) * s; ctx.beginPath(); ctx.moveTo(x, (R.level - 0.4) * s); ctx.lineTo(x + 0.3 * s, (R.level - 0.9 - (k % 3) * 0.2) * s); ctx.stroke(); } }
  }
  // (Matthew: "keep going") The same in Hazel (world/draw/Lodges.hz). The lodges handed over once a world (their place, width, river);
  // the dams each frame, as fresh records, since a river's level moves and what crosses is not to change after (the converters
  // remember an object). Chosen in ⚙️ Hazel/JS Balance, or ?lodges=act|js; kept on this device
  const LDH = { mode: ["act", "js"].includes(Q.get("lodges")) ? Q.get("lodges") : kept("lodges", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 13), at: new Int32Array(1), s: 32, lodges: null, lodgesOf: null, calls: 0, building: false };
  async function lodgesBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!LDH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Lodges.hz?v=" + Date.now())]); LDH.src = { pre, mod }; } }
    catch (e) { LDH.err = String(e && e.message || e); return { ok: false, err: LDH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(LDH.src.pre, LDH.src.mod), modules: [{ name: "Lodges", text: LDH.src.mod }], tail: "(paint = Lodges.paint, body = Lodges.body)" }); }
    catch (e) { LDH.err = String(e && e.message || e); return { ok: false, err: LDH.err }; }
    LDH.ms = TNOW() - t0; LDH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" && typeof J.value.body === "function" ? J.value : null;
    if (!LDH.fn) LDH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!LDH.fn, compiled: !!(J && J.compiled), ms: Math.round(LDH.ms), err: LDH.err };
  }
  function lodgesCall(s, c0, c1, r0, r1) {
    if (LDH.lodgesOf !== S.lodges) { LDH.lodgesOf = S.lodges; LDH.lodges = S.lodges.map((L, i) => ({ i, x: L.x, w: L.w, river: !!L.river })); }
    const dams = []; for (const d of S.dams) { const R = d.river; if (R) dams.push({ x: R.x, w: R.w, level: R.level, bed: R.bed.slice(0, R.w) }); }
    const need = 64 + dams.reduce((n, d) => n + d.w * 2 * 12 + d.bed.reduce((m, b) => m + 24 * Math.max(0, Math.ceil((b - d.level + 1) * 2)), 0), 0) + LDH.lodges.length * 2;
    if (LDH.buf.length < need) LDH.buf = new Float32Array(need * 2);
    LDH.at[0] = 0; LDH.fn.paint({ s, ww: WW, c0, c1, r0, r1 }, LDH.lodges, dams, LDH.buf, LDH.at); LDH.calls++;
    return LDH.at[0];
  }
  function lodgesLayer(s, c0, c1, r0, r1, mode = LDH.mode) {
    if (mode === "js" || !LDH.fn) { lodgesLayerJS(s, c0, c1, r0, r1); return; }
    const n = lodgesCall(s, c0, c1, r0, r1); LDH.s = s; replayCalls(LDH.buf, n);
  }
  // ---- lodges: end
  // ---- fixtures: begin (^ticket(908), 0.0.186: node/fixtures-check.mjs reads the page's fixtures from here to its end, the same code)
  // The ladders, platforms, hatches and rope bridges, moved here whole from draw(), which calls it (fixturesLayer) after the rooms:
  // the all-JavaScript app's fixtures, the baseline the fixtures in Hazel (world/draw/Fixtures.hz) are measured against
  function fixturesLayerJS(s, c0, c1, r0, r1) {
      // ladders, the stair's steps, platforms, the hatch, rope bridges
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const f = fix[at(c, r)]; if (!f) continue; const x = c * s, y = r * s;
        if (f === F_LADDER) { if (ladderTree(c, r)) continue; ctx.fillStyle = "#8b5e34"; ctx.fillRect(x + 0.18 * s, y, 0.1 * s, s); ctx.fillRect(x + 0.72 * s, y, 0.1 * s, s); ctx.fillStyle = "#a0703f"; ctx.fillRect(x + 0.18 * s, y + 0.2 * s, 0.64 * s, 0.09 * s); ctx.fillRect(x + 0.18 * s, y + 0.7 * s, 0.64 * s, 0.09 * s); }
        else if (f === F_PLAT || f === F_HATCH) { ctx.fillStyle = f === F_HATCH ? "#7a4a28" : "#8b5a2b"; ctx.fillRect(x, y, s, 0.2 * s); ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x + s * 0.48, y, Math.max(1, s / 20), 0.2 * s); }
        else if (f === F_BRIDGE) { const sag = Math.sin(((c % 7) + 0.5) / 7 * Math.PI) * 0.12 * s; ctx.fillStyle = "#a0703f"; ctx.fillRect(x + 0.05 * s, y + sag, 0.9 * s, 0.14 * s); ctx.strokeStyle = "#d8c49a"; ctx.lineWidth = Math.max(1, s / 20); ctx.beginPath(); ctx.moveTo(x, y - 0.6 * s + sag); ctx.lineTo(x + s, y - 0.6 * s + sag); ctx.moveTo(x + 0.5 * s, y - 0.6 * s + sag); ctx.lineTo(x + 0.5 * s, y + sag); ctx.stroke(); } }
  }
  // (Matthew: "Yes, keep going") The same in Hazel (world/draw/Fixtures.hz), the stair trees handed over (each one's column and the rows
  // its ladder takes, as ladderTree tests them: made once a world). Chosen in ⚙️ Hazel/JS Balance, or ?fixtures=act|js; kept on this device
  const FXH = { mode: ["act", "js"].includes(Q.get("fixtures")) ? Q.get("fixtures") : kept("fixtures", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 14), at: new Int32Array(1), trees: null, treesOf: null, calls: 0, building: false };
  async function fixturesBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!FXH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Fixtures.hz?v=" + Date.now())]); FXH.src = { pre, mod }; } }
    catch (e) { FXH.err = String(e && e.message || e); return { ok: false, err: FXH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(FXH.src.pre, FXH.src.mod), modules: [{ name: "Fixtures", text: FXH.src.mod }], tail: "(paint = Fixtures.paint, trees = Fixtures.trees)" }); }
    catch (e) { FXH.err = String(e && e.message || e); return { ok: false, err: FXH.err }; }
    FXH.ms = TNOW() - t0; FXH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" && typeof J.value.trees === "function" ? J.value : null;
    if (!FXH.fn) FXH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!FXH.fn, compiled: !!(J && J.compiled), ms: Math.round(FXH.ms), err: FXH.err };
  }
  const stairTrees = () => { if (FXH.treesOf !== S.greats) { FXH.treesOf = S.greats; FXH.trees = S.greats.filter(G => G.kind === 30).map(G => ({ x: G.x, foot: G.foot, top: G.foot - Math.max(...G.limbs.map(l => l.y)) - 1 })); } return FXH.trees; };
  function fixturesCall(s, c0, c1, r0, r1) {
    const need = (c1 - c0 + 1) * (r1 - r0 + 1) * 40 + 8; if (FXH.buf.length < need) FXH.buf = new Float32Array(need * 2);
    FXH.at[0] = 0; FXH.fn.paint({ s, ww: WW, c0, c1, r0, r1 }, Math.PI, stairTrees(), fix, FXH.buf, FXH.at); FXH.calls++;
    return FXH.at[0];
  }
  function fixturesLayer(s, c0, c1, r0, r1, mode = FXH.mode) {
    if (mode === "js" || !FXH.fn) { fixturesLayerJS(s, c0, c1, r0, r1); return; }
    const n = fixturesCall(s, c0, c1, r0, r1); replayCalls(FXH.buf, n);
  }
  // (0.0.194) The ladders up the great trees' trunks, in Hazel too (Fixtures.trees): each such tree handed over once a world, its
  // picture's box (greatBox) and its limbs' rows; the wind's sway worked out in Hazel as the page's sway does
  function treeLaddersCall(c0, c1, s) {
    if (FXH.greatsOf !== S.greats) { FXH.greatsOf = S.greats; FXH.ladderTrees = S.greats.filter(G => G.kind === 30).map(G => { const B = greatBox(G); return { x: G.x, foot: G.foot, v: G.v, oy: B.oy, bh: B.h, ys: G.limbs.map(l => l.y) }; }); }
    const need = 64 + FXH.ladderTrees.reduce((n, g) => n + (g.ys.length + 1) * 900, 0); if (FXH.buf.length < need) FXH.buf = new Float32Array(need * 2);
    FXH.at[0] = 0; FXH.fn.trees({ s, c0, c1, t: performance.now(), wind: S.windNow || 0 }, FXH.ladderTrees, FXH.buf, FXH.at); FXH.calls++;
    return FXH.at[0];
  }
  function treeLaddersLayer(c0, c1, s, mode = FXH.mode) {
    if (mode === "js" || !FXH.fn) { drawTreeLadders(c0, c1, s); return; }
    const n = treeLaddersCall(c0, c1, s); replayCalls(FXH.buf, n);
  }
  // ---- fixtures: end
  // ---- rooms: begin (^ticket(908), 0.0.185: node/rooms-check.mjs reads the page's rooms from here to its end, the same code)
  // The rooms' things, their lamps and the doorways' frames, moved here whole from draw(), which calls it (roomsLayer) after the
  // land's top: the all-JavaScript app's rooms, the baseline the rooms in Hazel (world/draw/Rooms.hz) are measured against
  function roomsLayerJS(s, c0, c1, r0, r1) {
      // the rooms' things, the doorways' frames, a lamp in each room
      for (const R of S.rooms) { if (R.x + R.w < c0 || R.x > c1 || R.y + 5 < r0 || R.y > r1) continue;
        for (const t of R.things) drawThing(t.kind, (R.x + t.at / 10) * s, (R.y + 4) * s, t.w / 10 * s);
        const lx = (R.x + R.w / 2) * s, ly = R.y * s; ctx.strokeStyle = "#333"; ctx.lineWidth = Math.max(1, s / 24); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 0.45 * s); ctx.stroke();
        ctx.fillStyle = "#3a3a3a"; ctx.fillRect(lx - 0.12 * s, ly + 0.45 * s, 0.24 * s, 0.32 * s); ctx.fillStyle = "#fde68a"; ctx.fillRect(lx - 0.08 * s, ly + 0.5 * s, 0.16 * s, 0.22 * s); }
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (fix[at(c, r)] === F_DOOR && fix[at(c, r - 1)] !== F_DOOR) { ctx.fillStyle = "#6b4a2b"; ctx.fillRect(c * s, r * s, s, 0.15 * s); ctx.fillRect(c * s, r * s, 0.12 * s, 3 * s); ctx.fillRect(c * s + s - 0.12 * s, r * s, 0.12 * s, 3 * s); }
  }
  // (Matthew: "Yes, keep going") The same rooms in Hazel (world/draw/Rooms.hz): S.rooms read by its type, each room's things painted
  // by the page's drawThing called by number (call 25). Chosen in ⚙️ Hazel/JS Balance, or ?rooms=act|js; kept on this device
  const RMH = { mode: ["act", "js"].includes(Q.get("rooms")) ? Q.get("rooms") : kept("rooms", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 13), at: new Int32Array(1), s: 32, calls: 0, building: false };
  async function roomsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!RMH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Rooms.hz?v=" + Date.now())]); RMH.src = { pre, mod }; } }
    catch (e) { RMH.err = String(e && e.message || e); return { ok: false, err: RMH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(RMH.src.pre, RMH.src.mod), modules: [{ name: "Rooms", text: RMH.src.mod }], tail: "(paint = Rooms.paint)" }); }
    catch (e) { RMH.err = String(e && e.message || e); return { ok: false, err: RMH.err }; }
    RMH.ms = TNOW() - t0; RMH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (!RMH.fn) RMH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!RMH.fn, compiled: !!(J && J.compiled), ms: Math.round(RMH.ms), err: RMH.err };
  }
  function roomsCall(s, c0, c1, r0, r1) {
    const need = (c1 - c0 + 1) * (r1 - r0 + 1) * 16 + S.rooms.reduce((n, R) => n + 30 + 6 * R.things.length, 0) + 8; if (RMH.buf.length < need) RMH.buf = new Float32Array(need * 2);
    RMH.at[0] = 0; RMH.fn.paint({ s, ww: WW, c0, c1, r0, r1 }, S.rooms, fix, RMH.buf, RMH.at); RMH.calls++;
    return RMH.at[0];
  }
  function roomsLayer(s, c0, c1, r0, r1, mode = RMH.mode) {
    if (mode === "js" || !RMH.fn) { roomsLayerJS(s, c0, c1, r0, r1); return; }
    const n = roomsCall(s, c0, c1, r0, r1); RMH.s = s; replayCalls(RMH.buf, n);
  }
  // ---- rooms: end
  // ---- surface: begin (^ticket(908), 0.0.184: node/surface-check.mjs reads the page's surface from here to its end, the same code)
  // (0.0.184) The topsoil's colour: the ground's own (as groundCol works it out) 0.45 of the way to #24140a. Until 0.0.183 it was
  // mixHex(groundCol(...)), but groundCol gives "rgb(...)" and mixHex reads "#rrggbb": the colour came out "#NaNNaN3a", which the
  // canvas does not take, so the topsoil was painted in whatever colour was set before it, mostly the grass's green
  const topsoilCol = (m, d) => { const k = 200000 + m * 1000 + Math.max(-99, Math.min(255, d)); let v = colCache.get(k); if (v) return v;
    const band = bandAt(d), g0 = m === SOIL ? band : mixRGB(mixRGB(hexRGB(HUE[m]), band, 0.3), [20, 10, 5], Math.min(0.5, Math.max(0, d) / 110));
    v = rgbOf(mixRGB(g0, [36, 20, 10], 0.45)); colCache.set(k, v); return v; };
  // The land's top and what is on the ground, moved here whole from draw(), which calls it (surfaceLayer) after the tunnels: the
  // all-JavaScript app's surface, the baseline the surface in Hazel (world/draw/Surface.hz) is measured against
  function surfaceLayerJS(s, c0, c1, r0, r1, now, g) {
      // on the ground: grass along the land, the water in it (blue, darker the fuller), gems, a digging's cracks
      const dc = g.dt > 0 ? g.dc : -1, dr = g.dr;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = at(c, r), m = mat[i]; if (m === AIR) continue;
        if (r === top[c] && r <= surf0[c] + 1 && m <= SSTONE) { const sk = shape[i], gy0 = j => r * s + (sk === 1 ? s - (j + 0.3) * s / 7 : sk === 2 ? (j + 0.3) * s / 7 : 0);
          // (Matthew: "more root, surface polish here", the slopes down to a creek) the topsoil under the turf, darker, along the land
          // and down each slope; and, where a tree's roots run near a slope's face, a root or two out of it, arching back in
          { const x0 = c * s, y0 = r * s, th = 0.2 * s, tc = topsoilCol(m, r - surf0[c]); ctx.fillStyle = tc; ctx.globalAlpha = 0.55; ctx.beginPath();
            if (sk === 1) { ctx.moveTo(x0, y0 + s); ctx.lineTo(x0 + s, y0); ctx.lineTo(x0 + s, y0 + th * 1.4); ctx.lineTo(x0 + th * 1.4, y0 + s); }
            else if (sk === 2) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + s, y0 + s); ctx.lineTo(x0 + s - th * 1.4, y0 + s); ctx.lineTo(x0, y0 + th * 1.4); }
            else { ctx.moveTo(x0, y0); ctx.lineTo(x0 + s + 0.5, y0); for (let j = 4; j >= 0; j--) ctx.lineTo(x0 + j * s / 4, y0 + th * (0.8 + 0.4 * (((c * 5 + j * 3) % 4) / 3))); }
            ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
            const rd = Math.max(root[i], inside(c, r + 1) ? root[at(c, r + 1)] : 0);
            if (sk && rd > 0) for (let j = 0; j < rd; j++) { const h = ((c * 7 + r * 13 + j * 29) % 97) / 97, t0 = 0.12 + 0.5 * h, t1 = Math.min(0.95, t0 + 0.22 + 0.15 * ((j * 31 + c) % 5) / 5), lift = (0.12 + 0.18 * ((c + j * 7) % 3) / 2) * s;
              const P0 = [x0 + t0 * s, sk === 1 ? y0 + (1 - t0) * s : y0 + t0 * s], P1 = [x0 + t1 * s, sk === 1 ? y0 + (1 - t1) * s : y0 + t1 * s], nx = sk === 1 ? -0.707 : 0.707, ny = -0.707;
              const C = [(P0[0] + P1[0]) / 2 + nx * lift, (P0[1] + P1[1]) / 2 + ny * lift];
              taper(ctx, P0, C, P1, (0.07 + 0.03 * rd) * s, 0.04 * s, "#5b3a22"); ctx.strokeStyle = "rgba(255,230,190,0.3)"; ctx.lineWidth = Math.max(1, s * 0.015); ctx.beginPath(); ctx.moveTo(P0[0], P0[1] - 0.02 * s); ctx.quadraticCurveTo(C[0], C[1] - 0.02 * s, P1[0], P1[1] - 0.02 * s); ctx.stroke(); } }
          ctx.fillStyle = "#4d7c0f"; if (sk) { ctx.strokeStyle = "#4d7c0f"; ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.moveTo(c * s, r * s + (sk === 1 ? s : 0)); ctx.lineTo(c * s + s, r * s + (sk === 1 ? 0 : s)); ctx.stroke(); } else ctx.fillRect(c * s, r * s - s * 0.04, s + 0.5, s * 0.14);
          ctx.strokeStyle = "#65a30d"; ctx.lineWidth = Math.max(1, s * 0.035); ctx.beginPath();
          const gw = S.windNow || 0, gt = now / (520 - 200 * Math.min(1, Math.abs(gw)));
          for (let j = 0; j < 7; j++) { const bx = c * s + (j + 0.3) * s / 7, by = gy0(j), bh = s * (0.1 + ((c * 7 + j * 13) % 5) * 0.035), bend = gw * 0.7 + (0.15 + 0.4 * Math.abs(gw)) * Math.sin(gt + c * 0.9 + j * 1.3);
            ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + bend * bh * 0.2, by - bh * 0.6, bx + s * 0.03 * (((c + j) % 3) - 1) + bend * bh * 0.7, by - bh * (1 - 0.25 * Math.abs(bend))); } ctx.stroke(); }
        const w0 = wat[i]; if (PORES[m] > 0 && w0 > 0.05) { ctx.fillStyle = `rgba(37,99,235,${(0.03 + 0.2 * w0 * w0).toFixed(3)})`; if (shape[i]) { slopeTri(ctx, c * s, r * s, s, shape[i]); ctx.fill(); } else ctx.fillRect(c * s, r * s, s + 0.5, s + 0.5);
          if (w0 > 0.95 && ((c * 7 + r * 3 + (S.frame >> 4)) % 11 === 0)) { ctx.fillStyle = "rgba(200,230,255,0.45)"; ctx.fillRect(c * s + s * 0.4, r * s + s * 0.4, s * 0.1, s * 0.1); } }
        if (gem[i]) { const tw = 0.5 + 0.5 * Math.sin(now / 300 + c + r); ctx.fillStyle = GEMS[gem[i]]; ctx.beginPath(); ctx.moveTo(c * s + s * 0.5, r * s + s * 0.2); ctx.lineTo(c * s + s * 0.78, r * s + s * 0.45); ctx.lineTo(c * s + s * 0.5, r * s + s * 0.8); ctx.lineTo(c * s + s * 0.22, r * s + s * 0.45); ctx.fill();
          ctx.fillStyle = `rgba(255,255,255,${(0.4 + 0.5 * tw).toFixed(2)})`; ctx.fillRect(c * s + s * 0.42, r * s + s * 0.32, s * 0.1, s * 0.1); }
        if (stone[i]) ctx.drawImage(stoneTile(stone[i]), c * s, r * s);
        if (c === dc && r === dr) { ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = Math.max(1, s / 14); const f = Math.min(1, g.dt / Math.max(1, digSteps(m, r, g.tool))); ctx.beginPath();
          for (let j = 0; j < 1 + Math.floor(f * 4); j++) { const a = j * 1.7; ctx.moveTo(c * s + s / 2, r * s + s / 2); ctx.lineTo(c * s + s / 2 + Math.cos(a) * s * 0.45 * f, r * s + s / 2 + Math.sin(a) * s * 0.45 * f); } ctx.stroke(); } }
  }
  // (Matthew: "Yes, next one") The same surface in Hazel (world/draw/Surface.hz). Chosen in ⚙️ Hazel/JS Balance, or ?surface=act|js;
  // kept on this device. The booklet's line pictures (LINE), the page's
  const SFH = { mode: ["act", "js"].includes(Q.get("surface")) ? Q.get("surface") : kept("surface", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 15), at: new Int32Array(1), top: new Int32Array(WW), surf: new Int32Array(WW), calls: 0, building: false };
  async function surfaceBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!SFH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Surface.hz?v=" + Date.now())]); SFH.src = { pre, mod }; } }
    catch (e) { SFH.err = String(e && e.message || e); return { ok: false, err: SFH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(SFH.src.pre, SFH.src.mod), modules: [{ name: "Surface", text: SFH.src.mod }], tail: "(paint = Surface.paint)" }); }
    catch (e) { SFH.err = String(e && e.message || e); return { ok: false, err: SFH.err }; }
    SFH.ms = TNOW() - t0; SFH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (!SFH.fn) SFH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!SFH.fn, compiled: !!(J && J.compiled), ms: Math.round(SFH.ms), err: SFH.err };
  }
  // (what the surface is drawn from besides the world's arrays: the view, the wind and the clock, the frame (the damp ground's
  // glints), and the tile being dug, if one is, with how far its digging has gone)
  function surfaceView(s, c0, c1, r0, r1, now, g) {
    const dc = g.dt > 0 ? g.dc : -1, dr = g.dr;
    const f = dc >= 0 && inside(dc, dr) ? Math.min(1, g.dt / Math.max(1, digSteps(mat[at(dc, dr)], dr, g.tool))) : 0;
    return { s, ww: WW, wh: WH, c0, c1, r0, r1, wind: S.windNow || 0, now, frame: S.frame, dc, dr: dc >= 0 ? dr : -1, crack: f };
  }
  function surfaceCall(s, c0, c1, r0, r1, now, g) {
    const need = (c1 - c0 + 1) * (r1 - r0 + 1) * 40 + 400; if (SFH.buf.length < need) SFH.buf = new Float32Array(need * 2);
    SFH.top.set(top); SFH.surf.set(surf0); SFH.at[0] = 0;
    SFH.fn.paint(surfaceView(s, c0, c1, r0, r1, now, g), mat, shape, root, wat, gem, stone, PORES, SFH.top, SFH.surf, SFH.buf, SFH.at); SFH.calls++;
    return SFH.at[0];
  }
  function surfaceLayer(s, c0, c1, r0, r1, now, g, mode = SFH.mode) {
    if (mode === "js" || !SFH.fn || LINE) { surfaceLayerJS(s, c0, c1, r0, r1, now, g); return; }
    const n = surfaceCall(s, c0, c1, r0, r1, now, g); replayCalls(SFH.buf, n);
  }
  // ---- surface: end
  // ---- tunnels: begin (^ticket(908), 0.0.183: node/tunnels-check.mjs reads the page's tunnels from here to its end, the same code)
  // The dug tiles, moved here whole from draw(), which calls it (tunnelsLayer) after the walls: the all-JavaScript app's tunnels,
  // the baseline the tunnels in Hazel (world/draw/Tunnels.hz) are measured against
  function tunnelsLayerJS(s, c0, c1, r0, r1) {
      // the dug tiles (Gnome dig's dugLayer): a back wall of darker earth, the roots seen from behind it, the near roots faint and
      // light, the threads; each edge against the ground shaded, the floor lit a little
      const dugPath = new Path2D(); let dugN = 0;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = at(c, r); if (mat[i] !== AIR || bg[i] !== B_DUG) continue;
        ctx.fillStyle = backCol(r - surf0[c]); ctx.fillRect(c * s, r * s, s + 0.5, s + 0.5); dugPath.rect(c * s, r * s, s + 0.5, s + 0.5); dugN++; }
      if (dugN) {
        drawRootChunks(c0, c1, r0, r1, s, "back");
        const E = LINE ? null : edges(), open = (cc, rr) => inside(cc, rr) && mat[at(cc, rr)] === AIR;
        if (E) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = at(c, r); if (mat[i] !== AIR || bg[i] !== B_DUG) continue;
          if (!open(c, r - 1)) ctx.drawImage(E.top, c * s, r * s); if (!open(c - 1, r)) ctx.drawImage(E.left, c * s, r * s); if (!open(c + 1, r)) ctx.drawImage(E.right, c * s + s * 0.84, r * s);
          if (!open(c, r + 1)) { ctx.fillStyle = "rgba(255,228,196,0.07)"; ctx.fillRect(c * s, r * s + s * 0.9, s + 0.5, s * 0.1); } }
        drawWorks(c0, c1, r0, r1, s); }
    return dugN;
  }
  // (Matthew: "Yes, next one") The same tunnels in Hazel (world/draw/Tunnels.hz): the back walls (pass one), then where they end
  // (at[1]), the page's roots seen from behind, then the edges' shading pictures and the floors' light (pass two, call 18), then the
  // page's works. Chosen in ⚙️ Hazel/JS Balance, or ?tunnels=act|js; kept on this device. The booklet's line pictures (LINE), the page's
  const TNH = { mode: ["act", "js"].includes(Q.get("tunnels")) ? Q.get("tunnels") : kept("tunnels", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 15), at: new Int32Array(2), cols: new Int32Array(256), surf: new Int32Array(WW), calls: 0, building: false };
  async function tunnelsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!TNH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Tunnels.hz?v=" + Date.now())]); TNH.src = { pre, mod }; } }
    catch (e) { TNH.err = String(e && e.message || e); return { ok: false, err: TNH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(TNH.src.pre, TNH.src.mod), modules: [{ name: "Tunnels", text: TNH.src.mod }], tail: "(colours = Tunnels.colours, paint = Tunnels.paint)" }); }
    catch (e) { TNH.err = String(e && e.message || e); return { ok: false, err: TNH.err }; }
    TNH.ms = TNOW() - t0; TNH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (TNH.fn) TNH.fn.colours(TNH.cols);
    if (!TNH.fn) TNH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!TNH.fn, compiled: !!(J && J.compiled), ms: Math.round(TNH.ms), err: TNH.err };
  }
  function tunnelsCall(s, c0, c1, r0, r1) {
    const need = (c1 - c0 + 1) * (r1 - r0 + 1) * 29 + 8; if (TNH.buf.length < need) TNH.buf = new Float32Array(need * 2);
    TNH.surf.set(surf0); TNH.at[0] = 0; TNH.at[1] = 0; TNH.fn.paint({ s, ww: WW, c0, c1, r0, r1 }, WH, mat, bg, TNH.surf, TNH.cols, TNH.buf, TNH.at); TNH.calls++;
    return TNH.at[0];
  }
  function tunnelsLayer(s, c0, c1, r0, r1, mode = TNH.mode) {
    if (mode === "js" || !TNH.fn || LINE) return tunnelsLayerJS(s, c0, c1, r0, r1);
    const n = tunnelsCall(s, c0, c1, r0, r1), split = TNH.at[1];
    replayCalls(TNH.buf, split);
    if (split > 0) { drawRootChunks(c0, c1, r0, r1, s, "back"); replayCalls(TNH.buf, n, split); drawWorks(c0, c1, r0, r1, s); }
    return split > 0 ? 1 : 0;   // (whether any tile in view is dug, as dugN says it)
  }
  // ---- tunnels: end
  // ---- walls: begin (^ticket(908), 0.0.182: node/walls-check.mjs reads the page's walls from here to its end, the same code)
  // Masonry and timber, and what is behind each open tile under the land, moved here whole from draw(), which calls it
  // (wallsLayer) after the roots: the all-JavaScript app's walls, the baseline the walls in Hazel (world/draw/Walls.hz) are measured against
  function wallsLayerJS(s, c0, c1, r0, r1) {
      // masonry and timber, and what is behind each open tile under the land: rooms' walls, the stair's stones, a cave's rock
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = at(c, r), m = mat[i];
        if (m === MASON || m === TIMBER) { ctx.drawImage(tex(m, (c * 3 + r * 5) & 3), c * s, r * s); continue; }
        if (m !== AIR) continue; const b = bg[i];
        if (b === B_PLASTER || b === B_WOOD || b === B_STAIR || b === B_CAVE) ctx.drawImage(tex(b === B_PLASTER ? 101 : b === B_WOOD ? 102 : b === B_STAIR ? 103 : 104, (c * 7 + r * 3) & 3), c * s, r * s); }
  }
  // (Matthew, 2026-11-30: "Yes, next one") The same walls in Hazel (world/draw/Walls.hz): which kept picture goes where, as numbers
  // (call 17, replayCalls), the pictures still the page's (tex). Chosen in ⚙️ Hazel/JS Balance, or ?walls=act|js; kept on this device
  const WLH = { mode: ["act", "js"].includes(Q.get("walls")) ? Q.get("walls") : kept("walls", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 14), at: new Int32Array(1), calls: 0, building: false };
  async function wallsBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!WLH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/Walls.hz?v=" + Date.now())]); WLH.src = { pre, mod }; } }
    catch (e) { WLH.err = String(e && e.message || e); return { ok: false, err: WLH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(WLH.src.pre, WLH.src.mod), modules: [{ name: "Walls", text: WLH.src.mod }], tail: "(paint = Walls.paint)" }); }
    catch (e) { WLH.err = String(e && e.message || e); return { ok: false, err: WLH.err }; }
    WLH.ms = TNOW() - t0; WLH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (!WLH.fn) WLH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!WLH.fn, compiled: !!(J && J.compiled), ms: Math.round(WLH.ms), err: WLH.err };
  }
  function wallsCall(s, c0, c1, r0, r1) {
    const need = (c1 - c0 + 1) * (r1 - r0 + 1) * 5 + 8; if (WLH.buf.length < need) WLH.buf = new Float32Array(need * 2);
    WLH.at[0] = 0; WLH.fn.paint({ s, ww: WW, c0, c1, r0, r1 }, mat, bg, WLH.buf, WLH.at); WLH.calls++;
    return WLH.at[0];
  }
  function wallsLayer(s, c0, c1, r0, r1, mode = WLH.mode) {
    if (mode === "js" || !WLH.fn) wallsLayerJS(s, c0, c1, r0, r1);
    else { const n = wallsCall(s, c0, c1, r0, r1); replayCalls(WLH.buf, n); }
  }
  // ---- walls: end
  // ---- open water: begin (^ticket(908), 0.0.181: node/water-check.mjs reads the page's open water from here to its end, the same code)
  // The water in the open, moved here whole from draw(), which calls it (waterLayer) after the creatures: the all-JavaScript
  // app's water, the baseline the water in Hazel (world/draw/OpenWater.hz) is measured against
  function waterLayerJS(s, c0, c1, r0, r1, now) {
      // the water in the open (rivers, caves, tunnels flooded): over everything in it, so what is under it shows through, bluer
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = at(c, r);
        if (shape[i]) { const nc = shape[i] === 1 ? c - 1 : c + 1, nb = inside(nc, r) ? at(nc, r) : -1, up = r > 0 ? at(c, r - 1) : -1;
          const full = up >= 0 && mat[up] === AIR && wat[up] > 0.5, hgt = full ? 1 : nb >= 0 && mat[nb] === AIR ? Math.min(1, wat[nb]) : 0;
          if (hgt > 0.03) { ctx.save(); ctx.beginPath(); if (shape[i] === 1) { ctx.moveTo(c * s, r * s); ctx.lineTo(c * s + s, r * s); ctx.lineTo(c * s, r * s + s); } else { ctx.moveTo(c * s, r * s); ctx.lineTo(c * s + s, r * s); ctx.lineTo(c * s + s, r * s + s); } ctx.closePath(); ctx.clip();
            ctx.fillStyle = "rgba(40,120,210,0.45)"; ctx.fillRect(c * s, (r + 1 - hgt) * s, s + 0.5, hgt * s + 0.5); ctx.restore(); }
          continue; }
        if (mat[i] !== AIR) continue; const w0 = wat[i]; if (w0 < 0.03) continue;
        const above = r > 0 && mat[at(c, r - 1)] === AIR && wat[at(c, r - 1)] > 0.5, hgt = above ? 1 : Math.min(1, w0);
        if (above) { ctx.fillStyle = "rgba(40,120,210,0.45)"; ctx.fillRect(c * s, r * s, s, s + 0.5); continue; }
        // (the surface: waves, higher and quicker the stronger the wind, running the way it blows; white caps in a strong wind)
        const ww = S.windNow || 0, amp = s * (0.02 + 0.09 * Math.min(1.2, Math.abs(ww))), top = (r + 1 - hgt) * s, ph = now / 380 * (ww >= 0 ? -1 : 1);
        const wy = q => top + amp * Math.sin((c + q) * 1.9 + ph) + amp * 0.4 * Math.sin((c + q) * 4.3 + ph * 1.7);
        ctx.fillStyle = "rgba(40,120,210,0.45)"; ctx.beginPath(); ctx.moveTo(c * s, (r + 1) * s + 0.5); for (let q = 0; q <= 4; q++) ctx.lineTo((c + q / 4) * s + (q === 4 ? 0.5 : 0), wy(q / 4)); ctx.lineTo((c + 1) * s + 0.5, (r + 1) * s + 0.5); ctx.fill();
        ctx.strokeStyle = Math.abs(ww) > 0.8 && Math.sin(c * 2.3 + ph * 0.5) > 0.6 ? "rgba(255,255,255,0.9)" : "rgba(220,240,255,0.6)"; ctx.lineWidth = Math.max(1, s / 16);
        ctx.beginPath(); for (let q = 0; q <= 4; q++) { const xx = (c + q / 4) * s; if (q) ctx.lineTo(xx, wy(q / 4)); else ctx.moveTo(xx, wy(0)); } ctx.stroke(); }
  }
  // (Matthew, 2026-11-30: "let's keep working drawing ports --- and offering that as an option under advanced JS/Hazel balance")
  // The same water in Hazel (world/draw/OpenWater.hz, its types in world/draw/preamble.hz): an action reading the world's own
  // arrays, writing the canvas's calls into a Float32Array that replayCalls paints. Chosen in ⚙️ Hazel/JS Balance, or
  // ?wet=act|js; kept on this device; built when first chosen, by the library the page loaded
  const WAH = { mode: ["act", "js"].includes(Q.get("wet")) ? Q.get("wet") : kept("wet", "js") === "act" ? "act" : "js", fn: null, ms: 0, err: "", src: null,
                buf: new Float32Array(1 << 15), at: new Int32Array(1), calls: 0, building: false };
  async function wetBuild() {
    if (!jitReady()) return { ok: false, err: "Hazel is not loaded" };
    try { if (!WAH.src) { const [pre, mod] = await Promise.all([text("draw/preamble.hz?v=" + Date.now()), text("draw/OpenWater.hz?v=" + Date.now())]); WAH.src = { pre, mod }; } }
    catch (e) { WAH.err = String(e && e.message || e); return { ok: false, err: WAH.err }; }
    const t0 = TNOW(); let J;
    try { J = jitPart({ preamble: preambleFor(WAH.src.pre, WAH.src.mod), modules: [{ name: "OpenWater", text: WAH.src.mod }], tail: "(paint = OpenWater.paint)" }); }
    catch (e) { WAH.err = String(e && e.message || e); return { ok: false, err: WAH.err }; }
    WAH.ms = TNOW() - t0; WAH.fn = J && J.ok && J.compiled && J.value && typeof J.value.paint === "function" ? J.value : null;
    if (!WAH.fn) WAH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || (J && J.reason) || "not built";
    return { ok: !!WAH.fn, compiled: !!(J && J.compiled), ms: Math.round(WAH.ms), err: WAH.err };
  }
  const wetView = (s, c0, c1, r0, r1, now) => ({ s, ww: WW, wh: WH, c0, c1, r0, r1, wind: S.windNow || 0, now });
  function wetCall(s, c0, c1, r0, r1, now) {
    const need = (c1 - c0 + 1) * (r1 - r0 + 1) * 52 + 8; if (WAH.buf.length < need) WAH.buf = new Float32Array(need * 2);
    WAH.at[0] = 0; WAH.fn.paint(wetView(s, c0, c1, r0, r1, now), mat, shape, wat, WAH.buf, WAH.at); WAH.calls++;
    return WAH.at[0];
  }
  function waterLayer(s, c0, c1, r0, r1, now, mode = WAH.mode) {
    if (mode === "js" || !WAH.fn) waterLayerJS(s, c0, c1, r0, r1, now);
    else { const n = wetCall(s, c0, c1, r0, r1, now); replayCalls(WAH.buf, n); }   // (the call first: it may make the buffer larger)
  }
  // ---- open water: end
  function draw() {
    fit();
    const now = performance.now(), W = cv.width, Hh = cv.height, s = T, g = S.g;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!g) { ctx.fillStyle = "#8cc4ec"; ctx.fillRect(0, 0, W, Hh); return; }
    // (the camera: smoothly after the gnome, a little ahead the way it faces, kept inside the world)
    const gx = g.x / 1000, gy = g.y / 1000 - 0.45, tx = gx + g.face * 1.2 - VW / 2, ty = gy - VH / 2;
    if (!S.cam.set) { S.cam.x = tx; S.cam.y = ty; S.cam.set = true; }
    // (0.0.172) the page's own frames ease the camera with each step they take (camStep), so the view keeps pace with the gnome
    // however many steps a frame runs; a draw with no steps before it (a test's, a paused game's) eases it once, as before
    if (!S.camStepped) { S.cam.x += (tx - S.cam.x) * 0.12; S.cam.y += (ty - S.cam.y) * 0.12; }
    S.camStepped = false;
    S.cam.x = Math.max(0, Math.min(WW - VW, S.cam.x)); S.cam.y = Math.max(0, Math.min(WH - VH, S.cam.y));
    if (S.camFix) { S.cam.x = S.camFix.x; S.cam.y = S.camFix.y; }   // (the tests' fixed view)
    const camX = Math.round(S.cam.x * s) / s, camY = Math.round(S.cam.y * s) / s;
    const c0 = Math.max(0, Math.floor(camX) - 1), c1 = Math.min(WW - 1, Math.ceil(camX + VW) + 1), r0 = Math.max(0, Math.floor(camY) - 1), r1 = Math.min(WH - 1, Math.ceil(camY + VH) + 1);
    VIEW.y0 = camY * s; VIEW.y1 = (camY + VH) * s;
    pmark("sky");
    // the sky, the sun, far hills (slower, behind), clouds
    if (LINE) {   // (the booklet's line pictures: the sky as it was drawn for them)
      const sk = ctx.createLinearGradient(0, 0, 0, Hh); sk.addColorStop(0, "#5fa8e0"); sk.addColorStop(1, "#cfe9f7"); ctx.fillStyle = sk; ctx.fillRect(0, 0, W, Hh);
      const skyY = y => (y - camY) * s;
      ctx.fillStyle = "#fff6c2"; ctx.beginPath(); ctx.arc(W * 0.82, skyY(6 + SKY) * 0.4 + s * 2, s * 1.4, 0, 7); ctx.fill();
      for (const [par, col, amp, base] of [[0.25, "#a8c8a0", 4, 33 + SKY], [0.5, "#86b07a", 3, 36 + SKY]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, Hh);
        for (let px = 0; px <= W + 8; px += 8) { const wx = (px / s + camX * par); ctx.lineTo(px, (base - amp * (Math.sin(wx / 9) * 0.6 + Math.sin(wx / 23 + 1) * 0.8) - camY * (1 - par) - camY * par) * s); }
        ctx.lineTo(W, Hh); ctx.fill(); }
      for (let k = 0; k < 9; k++) { const cx = ((k * 61 + now / 900) % (WW * 0.6)) * 1.6 - camX * 0.35 * s / s; const x = (cx - camX * 0.0) * s * 0.5 + ((k * 137) % W), y = skyY(4 + SKY + (k * 7) % 12) * 0.6 + s;
        ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.beginPath(); ctx.ellipse(((x % (W + 400)) + W + 400) % (W + 400) - 200, y, s * 1.6, s * 0.45, 0, 0, 7); ctx.fill(); }
    } else {   // (0.0.125: the sky's clouds at three depths among the hills, storm and lightning, birds up high)
      const st = storminess(), dts = Math.min(0.05, Math.max(0, (now - (SKYC.at || now)) / 1000)), wind = S.windNow || 0;
      SKYC.drift += dts * (Math.sign(wind || 1) * (0.25 + Math.abs(wind) * 1.6));
      skyLayer(now, s, W, Hh, camX, camY, st);   // (^ticket(908), trial: the sky's gradient, sun, clouds and far hills, in JavaScript (skyLayerJS) or in Hazel)
      skyLightning(now, s, W, Hh, st);
      skyBirds(now, s, W, Hh, camX, camY);
      SKYC.at = now;
    }
    ctx.save(); ctx.translate(-camX * s, -camY * s);
    pmark("trees");
    // above the land: the trees, bushes and mushrooms (painted once, sprites), then the great trees over them
    const painted0 = SPRITES.painted, reach = t => t.tall ? tallBox(t).ox + 1 : t.h * (t.kind === 1 ? 0.4 : 0.75) + 2;
    for (const t of S.trees) { const m = reach(t); if (t.x >= c0 - m && t.x <= c1 + m) { drawTree(t, (t.x + 0.5) * s, landY(t.x) * s); drawPropRoots(t, (t.x + 0.5) * s, landY(t.x) * s, s); } }
    // (0.0.102) a tree just out of view, its picture painted now, one a frame, so that walking up to it does not wait on it
    if (SPRITES.painted === painted0 && !LINE) for (const t of S.trees) { const m = reach(t) + 24; if (!t.alive || t.tall || t.x < c0 - m || t.x > c1 + m) continue;
      const k = `tree:${t.kind}:${t.h}:${t.seed}:0:front`, sp = spriteCache.get(k); if (!sp || sp.T !== T) { treeSprite(t); if (t.kind === 4) treeSprite(t, "back"); break; } }
    pmark("bushes");
    for (const b of S.bushes) if (b.x >= c0 - 6 && b.x <= c1 + 6) drawSwaying(bushSprite(b), (b.x + 0.5) * s, landY(b.x) * s, 1, sway(b.x * 3, 0.9));
    pmark("shrooms");
    shroomsLayer(s, c0, c1);   // (^ticket(908), 0.0.198: the mushrooms, in JavaScript (shroomsLayerJS) or in Hazel)
    pmark("fallen");
    for (const fl of S.fallen) if (fl.x >= c0 - 16 && fl.x <= c1 + 16 && S.frame - fl.t.fallAt >= 50) drawFallen(fl, s);
    pmark("piles");
    pilesLayer(s, c0, c1);   // (^ticket(908), 0.0.198: the piles of logs, in JavaScript (pilesLayerJS) or in Hazel)
    pmark("flowers");
    flowersLayer(s, c0, c1, now);   // (^ticket(908), 0.0.196: the flowers, in JavaScript (flowersLayerJS) or in Hazel)
    pmark("bunnies");
    drawBunnies(c0, c1, now);
    pmark("greats");
    for (const G of S.greats) { const gm = greatBox(G).ox + 1; if (G.x + gm < c0 || G.x - gm > c1) continue; const x = (G.x + 0.5) * s, y = G.foot * s;
      drawSwaying(greatSprite(G), x, y, 1, sway(G.v, 0.18));
      if (G.kind === 31) {   // (the stair inside: the trunk cut away, a winding stair round a post, a door to each limb)
        const top0 = y - (Math.max(...G.limbs.map(l => l.y)) + 1.2) * s, iw = (G.half + 0.2) * 2 * s * 0.75;
        // (Matthew: "let's hide the internal of the tree that's hollow until we are there, as with the tree houses") the hollow
        // and its stair shown only while the gnome is in the trunk, opening and closing as a house's front does; outside, the bark
        const inTrunk = Math.abs(g.x / 1000 - (G.x + 0.5)) <= G.half + 0.3 && g.y / 1000 <= G.foot + 0.2 && g.y / 1000 >= G.foot - Math.max(...G.limbs.map(l => l.y)) - 2;
        G.open = (G.open || 0) + ((inTrunk ? 1 : 0) - (G.open || 0)) * 0.15; ctx.save(); ctx.globalAlpha = G.open;
        ctx.fillStyle = "#24160c"; ctx.beginPath(); ctx.roundRect(x - iw / 2, top0, iw, y - top0, [iw / 2, iw / 2, 0, 0]); ctx.fill();
        ctx.strokeStyle = "#5e3d22"; ctx.lineWidth = Math.max(2, s / 8); ctx.stroke();
        ctx.fillStyle = "#5e3d22"; ctx.fillRect(x - 0.12 * s, top0 + 0.3 * s, 0.24 * s, y - top0 - 0.3 * s);
        for (let yy = y - 0.5 * s, j = 0; yy > top0 + 0.4 * s; yy -= 0.5 * s, j++) { const a = j * 0.9, sx = Math.sin(a); ctx.fillStyle = Math.cos(a) > 0 ? "#b07a48" : "#7a5230";
          ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + sx * iw * 0.46, yy - 0.12 * s); ctx.lineTo(x + sx * iw * 0.46, yy + 0.02 * s); ctx.lineTo(x, yy + 0.12 * s); ctx.fill(); }
        ctx.restore();
        for (const L of G.limbs) { const ly = y - L.y * s; ctx.fillStyle = "#4a2e1a"; ctx.beginPath(); ctx.roundRect(x + L.side * (iw / 2) - (L.side > 0 ? 0 : 0.35 * s), ly - 1 * s, 0.35 * s, 1 * s, [0.15 * s, 0.15 * s, 0, 0]); ctx.fill(); } }
    }
    pmark("ground");
    groundLayer(s, c0, c1, r0, r1);   // (^ticket(908), trial: the ground's tiles, in JavaScript (groundLayerJS) or in Hazel)
    // (Matthew: "the tree roots have regressed, a lot, from the original gnome dig prototype game"; "it had foreground and
    // background elements, and accommodations for dug out earth tiles"; "the artwork behind those roots was a key part of the
    // aesthetic that I wanted to adopt") Gnome dig's roots and mycelium, grown in Hazel (World.roots, World.threads), and drawn
    // as Gnome dig draws them: one dark layer laid on faintly, a shade darker than the earth they cross, the threads pale;
    // behind a tunnel, its back wall darker and in it the roots seen from behind; across a tunnel, the roots that ran through it
    // as wood, over the gnome
    pmark("roots");
    // (2026-12-01: the roots grow in the step now, round the gnome, not here: grown as the view drew them, a world depended on how
    // often and how wide it was drawn, the water through the roots and the gnome climbing them with it; the CI run's two ways
    // parted by one drawing more in one of them)
    // (only over the ground: the roots grown before a bank was cut back do not cross the air over it; drawn once, rootChunk)
    drawRootChunks(c0, c1, r0, r1, s, "ground");
    pmark("walls");
    wallsLayer(s, c0, c1, r0, r1);   // (^ticket(908), 0.0.182: masonry, timber and the walls behind open tiles, in JavaScript (wallsLayerJS) or in Hazel)
    pmark("tunnels");
    const dugN = tunnelsLayer(s, c0, c1, r0, r1);   // (the dug tiles in view, for the near roots drawn over the gnome) (^ticket(908), 0.0.183: the dug tiles' back walls and edges, in JavaScript (tunnelsLayerJS) or in Hazel; the roots behind and the works between, the page's)
    drawPebbles(false, c0, c1, r0, r1);
    if (!LINE) drawCaves(c0, c1, r0, r1, s, now);   // (0.0.127: the caverns' stalactites, stalagmites, mushrooms, bats and fish)
    pmark("surface");
    surfaceLayer(s, c0, c1, r0, r1, now, g);   // (^ticket(908), 0.0.184: the land's top, its damp ground, gems, stones and a digging's cracks, in JavaScript (surfaceLayerJS) or in Hazel)
    pmark("rooms");
    roomsLayer(s, c0, c1, r0, r1);   // (^ticket(908), 0.0.185: the rooms' things and lamps and the doorways, in JavaScript (roomsLayerJS) or in Hazel)
    pmark("ladders");
    fixturesLayer(s, c0, c1, r0, r1);   // (^ticket(908), 0.0.186: the ladders, platforms, hatches and rope bridges, in JavaScript (fixturesLayerJS) or in Hazel)
    treeLaddersLayer(c0, c1, s);   // (^ticket(908), 0.0.194: the ladders up the great trees, in JavaScript (drawTreeLadders) or in Hazel, with the fixtures)
    for (const hs of S.houses) if (hs.x > c0 - 4 && hs.x < c1 + 4) drawHouse(hs, (hs.x + 0.5) * s, hs.row * s);
    drawSquirrels(c0, c1);
    if (S.villagers) villagersLayer(S.villagers.filter(v => v.x > c0 - 2 && v.x < c1 + 2 && v.y > r0 - 2 && v.y < r1 + 3 && !villagerAway(v)), s, now);   // (^ticket(908), 0.0.204: in JavaScript or in Hazel)
    worksLayer(s, c0, c1);   // (^ticket(908), 0.0.188: the village's porches, the ducts and the smoke, in JavaScript (worksLayerJS) or in Hazel)
    pmark("lodges");
    lodgesLayer(s, c0, c1, r0, r1);   // (^ticket(908), 0.0.187: the beavers' lodges and dams, in JavaScript (lodgesLayerJS) or in Hazel)
    pmark("plants");
    plantsLayer(s, c0, c1, now);   // (^ticket(908), 0.0.189: the rivers' plants under the water, in JavaScript (plantsLayerJS) or in Hazel)
    if (S.frogs) for (const f of S.frogs) if (f.mode === "swim" && f.x > c0 - 1 && f.x < c1 + 1) drawFrog(f, s, now);
    pmark("creatures");
    // the beavers, the boulders, the diving gear, the gnome, the dirt flying
    beaversLayer(beaversPlaced(c0, c1, s));   // (^ticket(908), 0.0.202: where each beaver is, the page's; drawn in JavaScript (beaversLayerJS) or in Hazel (world/draw/Critters.hz))
    bouldersLayer(s, c0, c1, r0, r1, now);   // (^ticket(908), 0.0.193: the boulders and the hearts, in JavaScript (bouldersLayerJS) or in Hazel)
    // (Matthew: "the items themselves need more emph in the game") each thing to be found: on a golden halo, pulsing, sparkles
    // going round it, drawn half again as large, bobbing, a sign over it with its name (and in the dark it glows: the lights,
    // below; off the screen, a pointer at the edge, in hud)
    if (S.vortex && !LINE) drawVortex(S.vortex, s, now);   // (0.0.140)
    if (S.coins && S.coins.length && !LINE) coinsLayer(s, now, c0, c1, r0, r1);   // (0.0.147) (^ticket(908), 0.0.195: in JavaScript (drawCoins) or in Hazel)
    for (const it of S.items) { if (it.taken) continue; const x = it.x * s, y = it.y * s + Math.sin(now / 300) * 0.08 * s, pulse = 0.75 + 0.25 * Math.sin(now / 260);
      const halo = ctx.createRadialGradient(x, y, 0, x, y, s * 1.3 * pulse); halo.addColorStop(0, "rgba(255,236,150,0.85)"); halo.addColorStop(0.45, "rgba(255,214,90,0.35)"); halo.addColorStop(1, "rgba(255,214,90,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, s * 1.3 * pulse, 0, 7); ctx.fill();
      for (let j = 0; j < 5; j++) { const a = now / 700 + j * 1.2566, rx = x + Math.cos(a) * s * 0.85, ry = y + Math.sin(a) * s * 0.55, z = s * (0.07 + 0.04 * Math.sin(now / 150 + j));
        ctx.fillStyle = "#fff8d0"; ctx.beginPath(); ctx.moveTo(rx, ry - z * 2); ctx.lineTo(rx + z * 0.5, ry - z * 0.5); ctx.lineTo(rx + z * 2, ry); ctx.lineTo(rx + z * 0.5, ry + z * 0.5); ctx.lineTo(rx, ry + z * 2); ctx.lineTo(rx - z * 0.5, ry + z * 0.5); ctx.lineTo(rx - z * 2, ry); ctx.lineTo(rx - z * 0.5, ry - z * 0.5); ctx.closePath(); ctx.fill(); }
      ctx.save(); ctx.translate(x, y); ctx.scale(1.5, 1.5); ctx.strokeStyle = "rgba(40,25,10,0.8)"; ctx.lineWidth = Math.max(1, s / 22);
      if (it.kind === "climb") { ctx.fillStyle = "#7a4a28"; ctx.beginPath(); ctx.roundRect(-0.25 * s, -0.3 * s, 0.5 * s, 0.6 * s, 0.12 * s); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#a0703f"; ctx.fillRect(-0.18 * s, -0.05 * s, 0.36 * s, 0.18 * s);
        ctx.strokeStyle = "#d8c49a"; ctx.lineWidth = Math.max(1, s / 16); ctx.beginPath(); ctx.arc(0.32 * s, 0, 0.16 * s, 0, 7); ctx.stroke(); ctx.strokeStyle = "#9ca3af"; ctx.beginPath(); ctx.moveTo(-0.25 * s, -0.2 * s); ctx.lineTo(-0.38 * s, 0.25 * s); ctx.stroke(); }
      else if (it.kind === "good" || it.kind === "super") pick(ctx, s, it.kind === "super", now);
      else if (it.kind === "carrot") { ctx.rotate(0.35); ctx.fillStyle = "#4d7c0f"; for (const a of [-0.5, -0.15, 0.2, 0.5]) { ctx.save(); ctx.translate(0, -0.18 * s); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, -0.2 * s, 0.05 * s, 0.2 * s, 0, 0, 7); ctx.fill(); ctx.restore(); }
        ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.moveTo(-0.13 * s, -0.2 * s); ctx.quadraticCurveTo(0, -0.26 * s, 0.13 * s, -0.2 * s); ctx.quadraticCurveTo(0.08 * s, 0.1 * s, 0, 0.38 * s); ctx.quadraticCurveTo(-0.08 * s, 0.1 * s, -0.13 * s, -0.2 * s); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(124,45,18,0.6)"; ctx.beginPath(); for (const yy of [-0.08, 0.04, 0.16]) { ctx.moveTo(-0.07 * s, yy * s); ctx.lineTo(0.02 * s, (yy + 0.02) * s); } ctx.stroke(); }
      else if (it.kind === "shoes") for (const [ox, oy, col] of [[-0.1, -0.1, "#b91c1c"], [0.06, 0.06, "#dc2626"]]) {   // (0.0.109: the running shoes, a pair, red, white-soled, a white stripe, laced)
        const X = v => (ox + v) * s, Y = v => (oy + v) * s;
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(X(-0.32), Y(0.12)); ctx.lineTo(X(-0.31), Y(-0.1)); ctx.quadraticCurveTo(X(-0.24), Y(-0.19), X(-0.12), Y(-0.15)); ctx.lineTo(X(0.04), Y(-0.06));
        ctx.quadraticCurveTo(X(0.24), Y(-0.05), X(0.33), Y(0.06)); ctx.lineTo(X(0.34), Y(0.12)); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.roundRect(X(-0.35), Y(0.09), 0.71 * s, 0.09 * s, 0.04 * s); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = Math.max(1, s / 18); ctx.beginPath(); ctx.moveTo(X(-0.22), Y(0.04)); ctx.quadraticCurveTo(X(-0.02), Y(0.03), X(0.14), Y(-0.03)); ctx.stroke();
        ctx.lineWidth = Math.max(1, s / 30); ctx.beginPath(); for (const k of [0, 1, 2]) { ctx.moveTo(X(-0.11 + k * 0.05), Y(-0.15 + k * 0.035)); ctx.lineTo(X(-0.06 + k * 0.05), Y(-0.1 + k * 0.035)); } ctx.stroke();
        ctx.strokeStyle = "rgba(40,25,10,0.8)"; ctx.lineWidth = Math.max(1, s / 22); }
      else if (it.kind === "tail") { ctx.save(); ctx.scale(s / 34, s / 34); catTail(ctx, -9, 8, 1, Math.sin(now / 300) * 0.2); ctx.restore(); }   // (0.0.116: the cat tail, curled)
      else if (it.kind === "cathead") catHeadGem(ctx, s, now);   // (0.0.140: N's ten)
      else if (it.kind === "finder") gemCompass(ctx, s * 0.95, now / 700 + Math.sin(now / 430) * 0.8, now);   // (0.0.126: the gem finder, its needle wandering till it is had)
      else if (it.kind === "flippers") for (const [ox, rot] of [[-0.15, -0.28], [0.15, 0.28]]) {   // (0.0.114: the swim flippers, a pair, teal, ribbed)
        ctx.save(); ctx.translate(ox * s, 0); ctx.rotate(rot);
        ctx.fillStyle = "#14b8a6"; ctx.beginPath(); ctx.moveTo(-0.08 * s, -0.24 * s); ctx.lineTo(0.08 * s, -0.24 * s); ctx.lineTo(0.17 * s, 0.32 * s); ctx.quadraticCurveTo(0, 0.4 * s, -0.17 * s, 0.32 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0f766e"; ctx.beginPath(); ctx.roundRect(-0.09 * s, -0.36 * s, 0.18 * s, 0.2 * s, 0.07 * s); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = Math.max(1, s / 40); ctx.beginPath(); for (const k of [-0.1, 0, 0.1]) { ctx.moveTo(0, -0.12 * s); ctx.lineTo(k * s, 0.33 * s); } ctx.stroke();
        ctx.restore(); ctx.strokeStyle = "rgba(40,25,10,0.8)"; ctx.lineWidth = Math.max(1, s / 22); }
      else if (it.kind === "climber") {   // (0.0.114: the super climbing gear: a blue pack, a golden hook, steel claws)
        ctx.fillStyle = "#1d4ed8"; ctx.beginPath(); ctx.roundRect(-0.25 * s, -0.3 * s, 0.5 * s, 0.6 * s, 0.12 * s); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#60a5fa"; ctx.fillRect(-0.18 * s, -0.05 * s, 0.36 * s, 0.18 * s);
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = Math.max(1, s / 13); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(0.36 * s, -0.4 * s); ctx.lineTo(0.36 * s, 0.06 * s); ctx.arc(0.27 * s, 0.06 * s, 0.09 * s, 0, Math.PI); ctx.stroke();
        ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = Math.max(1, s / 20); ctx.beginPath(); for (const k of [0, 1, 2]) { ctx.moveTo((-0.3 + k * 0.07) * s, 0.22 * s); ctx.lineTo((-0.37 + k * 0.07) * s, 0.4 * s); } ctx.stroke();
        ctx.lineCap = "butt"; ctx.strokeStyle = "rgba(40,25,10,0.8)"; ctx.lineWidth = Math.max(1, s / 22); }
      else if (it.kind === "carpet") { const art = carpetTop(s), w = s * 0.95, hh = w * art.H / art.W;   // (the magic carpet, flat, its tassels at both ends)
        if (LINE) ctx.strokeRect(-w / 2, -hh / 2, w, hh); else ctx.drawImage(art.cv, -w / 2, -hh / 2, w, hh);
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = Math.max(1, s / 34); ctx.beginPath();
        for (let j = 0; j < 4; j++) { const yy = -hh / 2 + (j + 0.5) * hh / 4; ctx.moveTo(-w / 2, yy); ctx.lineTo(-w / 2 - s * 0.07, yy); ctx.moveTo(w / 2, yy); ctx.lineTo(w / 2 + s * 0.07, yy); } ctx.stroke(); }
      else { ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.roundRect(-0.18 * s, -0.35 * s, 0.36 * s, 0.7 * s, 0.15 * s); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0284c7"; ctx.beginPath(); ctx.roundRect(0.2 * s, -0.3 * s, 0.45 * s, 0.25 * s, 0.1 * s); ctx.fill(); ctx.stroke(); ctx.fillStyle = "rgba(224,242,254,0.7)"; ctx.fillRect(0.26 * s, -0.25 * s, 0.33 * s, 0.13 * s); }
      ctx.restore();
      if (LINE) continue;   // (the booklet's line drawings: the thing, without its label)
      const label = ITEM[it.kind].label, ly = y - s * 1.25 + Math.sin(now / 300) * 0.05 * s;
      ctx.font = `bold ${Math.round(0.36 * s)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const tw = ctx.measureText(label).width;
      ctx.fillStyle = "rgba(30,20,8,0.72)"; ctx.beginPath(); ctx.roundRect(x - tw / 2 - s * 0.18, ly - s * 0.26, tw + s * 0.36, s * 0.52, s * 0.18); ctx.fill(); ctx.strokeStyle = "#fde68a"; ctx.lineWidth = Math.max(1, s / 24); ctx.stroke();
      ctx.fillStyle = "#fff8d0"; ctx.fillText(label, x, ly); ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; }
    drawClover(c0, c1, now);   // (0.0.122: with the gnome, not behind the ground)
    const blink = performance.now() - S.hurtAt < 1500 && Math.floor(now / 100) % 2 === 0;
    const flying = !!(S.carpet && S.carpet.on && !S.faintAt), jellied = !!(S.jelly && S.jelly.on && !S.faintAt);
    HEADTOP.x = gx; HEADTOP.y = g.y / 1000 - 1.31 + (flying ? carpetBob(now) : 0);   // (the cap's tip as the gnome is drawn; on Clover, drawRider's)
    if (flying) drawCarpet(g, now, s);
    if (jellied) { HEADTOP.y = g.y / 1000 - 1.35; if (!blink) drawJelly(g, now, s); }   // (0.0.146: the gnome as a jellyfish)
    else if (!S.faintAt && !blink && S.ride && S.ride.on) drawRider(g, now);
    else if (!blink && flying) { const C = S.carpet, gy0 = (g.y / 1000 + carpetBob(now)) * s - 0.48 * s;   // (standing on it: in profile going across, facing us still)
      if (Math.abs(C.vx) > 20) gnomeProfile(ctx, gx * s, gy0, s * 0.98, C.face, false, true, 0, now, g.gear, null);
      else gnome(ctx, gx * s, gy0, s * 0.98, 2, true, false, now, g.gear, false, true, false, null); }
    else if (!S.faintAt && !blink) {
      const moving = Math.abs(g.vx) > 10 || (g.climb && (S.keys.up || S.keys.down)), d = g.climb && !g.ground ? 0 : g.face > 0 ? 1 : 3;
      if (S.tail && S.tail.on && S.tail.fly > 0 && !g.ground && !LINE && !S.faintAt) {   // (0.0.116; N: "fire to come out of the tail when we are flying -- as it waves in the air")
        const w = tailWag(now), tx = g.x / 1000 - g.face * (0.42 + 0.1 * Math.cos(w)), ty = g.y / 1000 - 0.78 + 0.12 * Math.sin(w);
        for (let j = 0; j < 2; j++) S.parts.push({ fire: false, x: tx + (Math.random() - 0.5) * 0.12, y: ty + (Math.random() - 0.5) * 0.1, vx: -g.face * (0.01 + 0.02 * Math.random()) - g.vx / 4000, vy: -0.01 - 0.02 * Math.random(),
          life: 16 + Math.random() * 12, life0: 28, fire: true, col: "#fde047" }); }
      const swimPose = g.swim && !g.gear ? { swim: true, stroke: Math.abs(g.vx) > 10, t: now } : g.under ? { swim: true, stroke: true, under: true, t: now } : null;
      // (Matthew: "when the gnome is moving laterally, let's draw them in profile, like mario 3 as inspiration") running,
      // jumping, falling or swimming along, the gnome in profile; standing still or climbing, facing us, as before. (Matthew:
      // "I'm moving laterally but I don't see my profile view", wading along a tunnel he had dug, where the gnome counts as
      // climbing, since it can go any way there) Moving sideways, not pressing up or down, is in profile, climbing or not
      const lateral = (Math.abs(g.vx) > 10 && !(g.climb && (S.keys.up || S.keys.down))) || (!g.climb && !g.ground);
      const lp = ladderPush(gx, g.y / 1000, g.climb);
      // (Matthew: "down on a slope shouldn't dig --- it should do a slide animation that accelerates, like mario 3") sliding:
      // crouched, leaning back against the way it goes, the dust kicked up behind
      const sliding = g.ground && S.keys.down && !S.keys.dig && Math.abs(g.vx) > 60;
      if (sliding) { const dir = Math.sign(g.vx); ctx.save(); ctx.translate((gx + lp) * s, (g.y / 1000) * s); ctx.rotate(-dir * 0.32); ctx.scale(1, 0.8);
        gnomeProfile(ctx, 0, -0.48 * s, s * 0.98, dir, false, true, 0, now, g.gear, null); ctx.restore();
        if (S.frame % 2 === 0) S.parts.push({ fire: false, x: gx - dir * 0.25, y: g.y / 1000 - 0.05, vx: -dir * (0.01 + 0.03 * rand()), vy: -0.02 - 0.03 * rand(), life: 18 + rand() * 10, col: "#c8b48a" }); }
      else if (lateral) {
        // (0.0.109; Matthew: "a button ... for dashing (instead of walking) --- 3x the speed") past a walk, dashing: the stride
        // quickens with the speed (a clock of its own, run faster), the gnome leans further into it, dust kicks up from its heels
        const fast = g.ground && !g.climb && !swimPose ? Math.max(0, Math.min(1, (Math.abs(g.vx) - 100) / 176)) : 0, dts = Math.min(100, Math.max(0, now - (S.strideAt ?? now)));
        S.strideAt = now; S.stride = (S.stride ?? now) + dts * (1 + 1.4 * fast);
        const fx = (gx + lp) * s, fy = (g.y / 1000) * s;
        if (fast > 0) { ctx.save(); ctx.translate(fx, fy); ctx.rotate(g.face * 0.18 * fast); ctx.translate(-fx, -fy); }
        gnomeProfile(ctx, fx, fy - 0.48 * s, s * 0.98, g.face, Math.abs(g.vx) > 10, g.ground || g.climb, g.vy, S.stride, g.gear, swimPose);
        if (fast > 0) ctx.restore();
        if (fast > 0.2 && !LINE && S.frame % 3 === 0) { const dir = Math.sign(g.vx); S.parts.push({ fire: false, x: gx - dir * 0.3, y: g.y / 1000 - 0.05, vx: -dir * (0.01 + 0.025 * Math.random()), vy: -0.015 - 0.025 * Math.random(), life: 14 + Math.random() * 10, col: "#c8b48a" }); } }
      else gnome(ctx, (gx + lp) * s, (g.y / 1000) * s - 0.48 * s, s * 0.98, d, true, moving, now, g.gear, false, true, !!(S.party && now - S.party.t < 6000 && !swimPose), swimPose);
      if (g.under && !g.gear) { for (let j = 0; j < Math.ceil(g.air / 120); j++) { ctx.strokeStyle = g.air < 150 && Math.floor(now / 150) % 2 ? "#ef4444" : "rgba(220,240,255,0.9)"; ctx.lineWidth = Math.max(1, s / 20); ctx.beginPath(); ctx.arc((gx - 0.5 + j * 0.25) * s, (g.y / 1000 - 1.25 - (j % 2) * 0.12) * s, 0.09 * s, 0, 7); ctx.stroke(); } }
      if (g.swim && !g.under) { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = Math.max(1, s / 16); const wl = Math.floor((g.y / 1000 - 0.45)) ; const sx = gx * s, sy = (wl) * s;
        for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sx + sd * (0.45 + (now % 900) / 900 * 0.5) * s, sy, 0.18 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
    }
    // (0.0.126) the gem finder, had: over the gnome's head, its needle toward the nearest gem still in the ground; and that gem glowing.
    // (0.0.138; Matthew: "the gem finder obscures our head sometimes", "by default it looks fine (no carpet, no rabbit)") It hangs
    // over the top of the gnome as drawn, as far above it as on foot: on Clover she lifts the gnome 0.6 of a tile, and it was not
    { const gi = !LINE && g ? gemAim() : -1;
      if (gi >= 0) { const gc = gi % WW, gr = (gi - gc) / WW, tx = gc + 0.5, ty = gr + 0.5, hx = HEADTOP.x, hy = HEADTOP.y - 0.55, pulse = 0.8 + 0.2 * Math.sin(now / 220);
        const gl = ctx.createRadialGradient(tx * s, ty * s, 0, tx * s, ty * s, s * 1.1 * pulse); gl.addColorStop(0, "rgba(196,181,253,0.75)"); gl.addColorStop(1, "rgba(167,139,250,0)");
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(tx * s, ty * s, s * 1.1 * pulse, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(hx * s, hy * s); gemCompass(ctx, s * 1.3, Math.atan2(ty - hy, tx - hx), now); ctx.restore(); } }
    if (!LINE && ((S.rainbows && S.rainbows.length) || (S.beams && S.beams.length))) rainbowsLayer(s, now, c0, c1, r0, r1);   // (0.0.140: in front of everything) (^ticket(908), 0.0.195: in JavaScript (drawRainbows) or in Hazel)
    drawPebbles(true, c0, c1, r0, r1);
    drawTalk(s);
    bitsLayer(s);   // (^ticket(908), 0.0.193: the bits flying, dirt and fire, in JavaScript (bitsLayerJS) or in Hazel)
    // (Gnome dig's front layer: the roots that ran through a tunnel still crossing it, as wood, its shadow on the wall behind, its
    // bark, its top lit; the gnome goes behind them)
    if (dugN) drawRootChunks(c0, c1, r0, r1, s, "front");
    pmark("water");
    waterLayer(s, c0, c1, r0, r1, now);   // (^ticket(908), 0.0.181: the water in the open, in JavaScript (waterLayerJS) or in Hazel)
    liliesLayer(s, c0, c1, now);   // (^ticket(908), 0.0.192: the lilies' pads and the lotuses over the water, in JavaScript (liliesLayerJS) or in Hazel, with the plants)
    pmark("wildlife");
    drawWild(s, now, c0, c1, r0, r1);
    // rain, in a shower
    if (S.rain && !LINE) rainLayer(s, c0, c1, r0, r1);   // (^ticket(908), 0.0.191: the rain, in JavaScript (rainLayerJS) or in Hazel)
    if (!LINE) skyFlash(now, W, Hh);   // (0.0.125: lightning lights the whole view a moment)
    leavesLayer(s);   // (^ticket(908), 0.0.191: the leaves and petals falling, in JavaScript (leavesLayerJS) or in Hazel)
    pmark("dark");
    // the dark under the ground: each tile darker the further it is under the sky, lit by the lantern, the lamps and the light
    // shafts; drawn as a tiny picture, a pixel a tile, stretched smooth over the view
    if (!LINE) darkLayer(s, c0, c1, r0, r1, gx, gy);   // (^ticket(908), 0.0.190: the dark under the ground, worked out in JavaScript (darkLayerJS) or in Hazel)
    pmark("hud");
    // words floating up
    ctx.textAlign = "center"; ctx.font = `bold ${Math.round(0.55 * s)}px sans-serif`;
    for (let k = words.length - 1; k >= 0; k--) { const w = words[k], f = (now - w.at) / 1200; if (f > 1) { words.splice(k, 1); continue; } ctx.globalAlpha = 1 - f; ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 3; ctx.strokeText(w.t, w.x * s, (w.y - f) * s); ctx.fillText(w.t, w.x * s, (w.y - f) * s); ctx.globalAlpha = 1; }
    ctx.restore();
    // (each thing to be found that is off the screen: a pointer at the screen's edge, toward it, its sign and how far)
    // (0.0.126: and the gem the finder points to, off the screen: its pointer too, 💎 on violet)
    const edgePointer = (tx, ty, icon, ring, fill) => { const dx = tx - (camX + VW / 2), dy = ty - (camY + VH / 2);
      if (Math.abs(dx) < VW / 2 - 0.5 && Math.abs(dy) < VH / 2 - 0.5) return;
      const k = Math.min((VW / 2 - 1.4) / Math.max(0.001, Math.abs(dx)), (VH / 2 - 1.4) / Math.max(0.001, Math.abs(dy))), px = (VW / 2 + dx * k) * s, py = (VH / 2 + dy * k) * s, a = Math.atan2(dy, dx), pulse = 1 + 0.08 * Math.sin(now / 200);
      ctx.save(); ctx.translate(px, py); ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, s * 0.62 * pulse, 0, 7); ctx.fill(); ctx.strokeStyle = ring; ctx.lineWidth = Math.max(2, s / 14); ctx.stroke();
      ctx.save(); ctx.rotate(a); ctx.fillStyle = ring; ctx.beginPath(); ctx.moveTo(s * 0.95 * pulse, 0); ctx.lineTo(s * 0.62, -s * 0.22); ctx.lineTo(s * 0.62, s * 0.22); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.font = `${Math.round(0.6 * s)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.fillText(icon, 0, -s * 0.02);
      ctx.font = `bold ${Math.round(0.28 * s)}px sans-serif`; ctx.fillStyle = "#fff8d0"; ctx.fillText(`${Math.round(Math.hypot(tx - S.g.x / 1000, ty - S.g.y / 1000))} m`, 0, s * 0.85); ctx.restore(); };
    if (!LINE) for (const it of S.items) if (!it.taken) edgePointer(it.x, it.y, ITEM[it.kind].icon, "#fde68a", "rgba(30,20,8,0.7)");
    if (!LINE && S.vortex) edgePointer(S.vortex.x, S.vortex.y, "🌀", "#c4b5fd", "rgba(46,16,101,0.78)");   // (0.0.140)
    if (!LINE && GEMAIM.i >= 0 && gem[GEMAIM.i] && hasFinder()) { const gc = GEMAIM.i % WW; edgePointer(gc + 0.5, (GEMAIM.i - gc) / WW + 0.5, "💎", "#c4b5fd", "rgba(46,16,101,0.78)"); }
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    if (!LINE) { ctx.save(); ctx.translate(-camX * s, -camY * s); drawParty(s, now); ctx.restore(); }   // (in the world, where the gnome is)
    if (!LINE && !S.noHud) hud(now);   // (0.0.178: S.noHud, for the link preview's picture, node/og-shot.mjs)
  }
  const darkCv = document.createElement("canvas"), darkCtx = darkCv.getContext("2d"); let darkData = null;
  function darkImg(w, h) { if (darkCv.width !== w || darkCv.height !== h || !darkData) { darkCv.width = w; darkCv.height = h; darkData = darkCtx.createImageData(w, h); } return darkData; }
  // ---- the words over the picture: the hearts, the gems, how deep or how high, the place; a banner; and the map of the world
  const mapCv = document.createElement("canvas"); mapCv.width = WW; mapCv.height = WH; const mapCtx = mapCv.getContext("2d"); const mapImg = mapCtx.createImageData(WW, WH);
  const map2Cv = document.createElement("canvas"); map2Cv.width = WW * 2; map2Cv.height = WH * 2; const map2Ctx = map2Cv.getContext("2d");
  const MAPCOL = [[0, 0, 0], [122, 74, 36], [160, 99, 74], [194, 163, 107], [200, 135, 90], [91, 95, 102], [207, 202, 184], [138, 133, 136], [156, 143, 128], [139, 90, 43]];
  // (^ticket(902)) the map's colors, each packed once as the four bytes of a pixel (red first, as the browser's pixels lie in
  // memory), so that drawing the map is a pass over the tiles in order writing one number each: it made a new array of three
  // for every one of the world's 186,368 tiles, each time, 8 ms at a time on a GitHub runner and 33 ms with its CPU slowed four
  // times. The wet ground's colors go through the canvas's own rounding (ties to even), so every pixel is as it was
  const MC = (() => { const q = new Uint8ClampedArray(4), u = new Uint32Array(q.buffer), px = (r, g, b) => { q[0] = r; q[1] = g; q[2] = b; q[3] = 255; return u[0]; };
    return { water: px(50, 110, 200), sky: px(150, 200, 235), room: px(230, 200, 140), stair: px(120, 110, 100), dug: px(60, 40, 28), ladder: px(196, 150, 95), plank: px(139, 94, 52),
      solid: MAPCOL.map(c => px(c[0], c[1], c[2])), wet: MAPCOL.map(c => px(c[0] * 0.6, c[1] * 0.7, c[2] * 0.6 + 80)),
      gem: [[0, 0, 0], [255, 90, 90], [90, 235, 120], [110, 160, 255], [200, 120, 255], [255, 200, 60]].map(c => px(c[0], c[1], c[2])) }; })();
  const map32 = new Uint32Array(mapImg.data.buffer);
  function minimap() {
    for (let r = 0, i = 0; r < WH; r++) { const sky0 = r; for (let c = 0; c < WW; c++, i++) { const m = mat[i]; let v;
      if (m === AIR) { const f = fix[i];
        if (f && f !== F_DOOR) v = f === F_LADDER || f === F_STAIR ? MC.ladder : MC.plank;   // (ladders, the stair, platforms, bridges, planks)
        else if (wat[i] > 0.5) v = MC.water; else if (sky0 < surf0[c]) v = MC.sky; else { const b = bg[i]; v = b === B_PLASTER || b === B_WOOD ? MC.room : b === B_STAIR ? MC.stair : MC.dug; } }
      else { const gm = gem[i]; v = gm ? MC.gem[gm] : PORES[m] > 0 && wat[i] > 0.6 ? MC.wet[m] : MC.solid[m]; }
      map32[i] = v; } }
    mapCtx.putImageData(mapImg, 0, 0);
    // (Matthew: "foreground trees and tree houses do not appear in the overview map HUD"; "the overview map should not use ovals
    // for tree pads. Use triangles, if you must"; "arrays of triangles") Over the tiles, on a layer two pixels a tile: each
    // tree's crown as an array of triangles, its pads (a leafy tree's stacked three, two, one, low and wide; a pine's tiers; a
    // willow's dome, its tassels hanging as narrow triangles), its trunk (a felled tree, its stump); each great tree's crown in
    // rows of pads, more over each house, its trunk, limbs and ladder; each tree house, its walls and roof in their colors
    const m = map2Ctx, hex = n => "#" + n.toString(16).padStart(6, "0");
    m.imageSmoothingEnabled = false; m.clearRect(0, 0, map2Cv.width, map2Cv.height); m.drawImage(mapCv, 0, 0, map2Cv.width, map2Cv.height);
    m.save(); m.scale(2, 2);
    const tri = (x0, y0, x1, y1, x2, y2, col) => { m.fillStyle = col; m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1, y1); m.lineTo(x2, y2); m.closePath(); m.fill(); };
    const pad = (x, y, w, h, col) => tri(x - w / 2, y, x + w / 2, y, x, y - h, col);   // (a pad: a low, wide triangle, its base at y)
    const LEAF = { 0: ["#285e2a", "#2f7d32", "#47a047"], 2: ["#5a8f2a", "#6aa832", "#93d04a"], 3: ["#6f9228", "#86a83a", "#c2d86a"], 4: ["#5a7820", "#86a92e", "#bcd75a"] };
    for (const t of S.trees) { const foot = surf0[t.x], cx = t.x + 0.5;
      if (!t.alive) { m.fillStyle = "#6b4a2b"; m.fillRect(t.x + 0.25, foot - 0.5, 0.5, 0.5); continue; }
      const h = t.h * (t.tall ? 1.45 : 1) * t.grow;
      m.fillStyle = t.kind === 2 ? "#e9e4dc" : t.kind === 3 ? "#c9c7b3" : "#6b4a2b"; m.fillRect(cx - 0.25, foot - h * 0.5, 0.5, h * 0.5);
      if (t.kind === 1) { for (let k = 0; k < 4; k++) { const w = h * (0.62 - 0.12 * k), y = foot - h * (0.18 + 0.2 * k); pad(cx, y, w, h * 0.32, ["#1f5f3a", "#245f34", "#2a6b3c", "#357a46"][k]); } continue; }
      const C = LEAF[t.kind] || LEAF[0], hw = h * (t.kind === 4 ? 0.62 : t.kind === 0 ? 0.52 : 0.42), cy = foot - h * 0.58, th = h * 0.2;
      if (t.kind === 4) { for (let j = 0; j < 7; j++) { const x = cx - hw + (j + 0.5) * hw * 2 / 7, y0 = cy - h * 0.05 * Math.cos((j - 3) / 3.5 * 1.4); tri(x - hw / 7, y0, x + hw / 7, y0, x + 0.1, foot - h * (0.06 + 0.08 * (j % 2)), C[j % 2]); } }
      for (let k = 0; k < 3; k++) { const n = 3 - k, w = hw * 2 / 3 * (1.15 - 0.08 * k), y = cy - k * th * 0.85;
        for (let j = 0; j < n; j++) pad(n === 1 ? cx : cx - hw * (1 - 0.33 * k) + w / 2 + j * (hw * 2 * (1 - 0.33 * k) - w) / (n - 1), y, w, th, C[k]); } }
    for (const G of S.greats) { const cx = G.x + 0.5, h = G.h, C = LEAF[0];
      for (let k = 0; k < 4; k++) { const n = 6 - k, w = h * 0.28, y = G.foot - h * (0.72 + 0.11 * k), half = h * (0.5 - 0.08 * k);
        for (let j = 0; j < n; j++) pad(cx - half + w / 2 + j * (half * 2 - w) / (n - 1), y, w, h * 0.12, C[(j + k) % 3]); }
      m.fillStyle = "#6b4a2b"; m.fillRect(G.x - G.half, G.foot - h * 0.78, G.half * 2 + 1, h * 0.78);
      m.strokeStyle = "#6b4a2b"; m.lineWidth = 0.6;
      for (const L of G.limbs) { const ex = cx + L.side * (G.half + L.len), y = G.foot - L.y; m.beginPath(); m.moveTo(cx, y + 1.5); m.lineTo(ex, y + 0.4); m.stroke();
        pad(cx + L.side * (G.half + L.len * 0.55), y - 4.2, 2.6, 1.1, C[1]); pad(cx + L.side * (G.half + L.len * 0.85), y - 4.6, 2.2, 1, C[2]); }
      m.fillStyle = "#d8b07a"; for (let r = G.foot - G.h; r < G.foot; r++) for (let c = G.x - G.half; c <= G.x + G.half; c++) if (inside(c, r) && (fix[at(c, r)] === F_LADDER || fix[at(c, r)] === F_STAIR)) m.fillRect(c, r, 1, 1); }
    for (const hs of S.houses) { if (hs.small) { m.fillStyle = "#c0703a"; m.fillRect(hs.x, hs.row - 1, 0.8, 0.8); continue; }
      const st = S.styles[hs.style % S.styles.length]; if (!st) continue; const x0 = hs.x + 0.5 - 1.9;
      m.fillStyle = hex(st.walls); m.fillRect(x0, hs.row - 2.5, 3.8, 2.5); tri(x0 - 0.4, hs.row - 2.5, x0 + 4.2, hs.row - 2.5, x0 + 1.9, hs.row - 3.8, hex(st.roofc));
      m.fillStyle = "#3a2414"; m.fillRect(x0 + 1.6, hs.row - 1.2, 0.6, 1.2); }
    m.restore();
  }
  // (0.0.95) a digger, as found: a pick, its ash handle bound in leather; the good digger's head iron, the super digger's steel
  // with a gold collar and a diamond point, glinting
  function pick(c, s, sup, now) {
    if (sup) { const gl = c.createRadialGradient(0, 0, s * 0.05, 0, 0, s * 0.7); gl.addColorStop(0, "rgba(186,230,253,0.55)"); gl.addColorStop(1, "rgba(186,230,253,0)"); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, s * 0.7, 0, 7); c.fill(); }
    c.lineCap = "round"; c.strokeStyle = "rgba(40,25,10,0.85)"; c.lineWidth = s * 0.13; c.beginPath(); c.moveTo(-0.3 * s, 0.42 * s); c.lineTo(0.12 * s, -0.26 * s); c.stroke();
    c.strokeStyle = "#b07a45"; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(-0.3 * s, 0.42 * s); c.lineTo(0.12 * s, -0.26 * s); c.stroke();
    c.strokeStyle = "#5b3a1e"; c.lineWidth = s * 0.03; for (let k = 0; k < 3; k++) { const t = 0.12 + k * 0.06, x = -0.3 * s + 0.42 * s * t, y = 0.42 * s - 0.68 * s * t; c.beginPath(); c.moveTo(x - 0.05 * s, y - 0.02 * s); c.lineTo(x + 0.05 * s, y + 0.03 * s); c.stroke(); }
    const head = new Path2D(); head.moveTo(-0.42 * s, -0.02 * s); head.quadraticCurveTo(0.02 * s, -0.5 * s, 0.5 * s, -0.08 * s); head.quadraticCurveTo(0.06 * s, -0.36 * s, -0.42 * s, -0.02 * s);
    c.fillStyle = sup ? "#cbd5e1" : "#6b7280"; c.fill(head); c.strokeStyle = "rgba(30,30,35,0.9)"; c.lineWidth = Math.max(1, s / 26); c.stroke(head);
    c.strokeStyle = sup ? "rgba(255,255,255,0.8)" : "rgba(220,220,225,0.5)"; c.lineWidth = Math.max(1, s / 40); c.beginPath(); c.moveTo(-0.3 * s, -0.08 * s); c.quadraticCurveTo(0.02 * s, -0.4 * s, 0.38 * s, -0.12 * s); c.stroke();
    c.fillStyle = sup ? "#eab308" : "#4b5563"; c.beginPath(); c.roundRect(0.03 * s, -0.33 * s, 0.14 * s, 0.13 * s, 0.03 * s); c.fill(); c.stroke();
    if (sup) { c.fillStyle = "#a5f3fc"; c.beginPath(); c.moveTo(0.5 * s, -0.08 * s); c.lineTo(0.4 * s, -0.17 * s); c.lineTo(0.36 * s, -0.08 * s); c.closePath(); c.fill(); c.stroke();
      const tw = 0.5 + 0.5 * Math.sin(now / 160); c.fillStyle = `rgba(255,255,255,${(0.4 + 0.6 * tw).toFixed(2)})`; c.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = (i % 2 ? 0.03 : 0.11) * s * (0.6 + 0.4 * tw); const x = 0.44 * s + Math.cos(a) * rr, y = -0.2 * s + Math.sin(a) * rr; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.fill(); }
    c.lineCap = "butt";
  }
  // (Matthew: "show the current tile rock/soil description on the current top-left in-game HUD"; "and the moisture level of
  // that cell") the cell the gnome digs, else the ground under its feet, else the air or water it is in: what it is, how it digs
  // with the digger in hand, and how wet it is (its pores, how full of water)
  const ABOUT = ["", "soil: soft and dark, full of roots", "clay: sticky and tight; water stands on it", "sand and gravel: loose; water runs through", "sandstone: gritty and firm",
    "shale: hard, in thin sheets", "limestone: cracked; water seeps down through it", "granite: the hardest stone", "masonry: the gnomes' own walls", "timber: the gnomes' own beams"];
  function cellWords(g) {
    const gc = Math.floor(g.x / 1000), feet = Math.floor((g.y - 1) / 1000);
    let c = gc, r = feet + 1, how = "👣 underfoot";
    if (g.dc >= 0 && inside(g.dc, g.dr) && mat[at(g.dc, g.dr)] !== AIR) { c = g.dc; r = g.dr; how = "⛏️ digging"; }
    else if (!inside(c, r) || mat[at(c, r)] === AIR || boulderAt(c, r)) { r = feet; how = "here"; }
    if (!inside(c, r)) return "";
    const i = at(c, r), m = mat[i], w = wat[i], pct = Math.round(w * 100);
    if (m === AIR) return boulderAt(c, r) ? `${how}: a boulder` : w >= 0.5 ? `${how}: 🌊 water` : `${how}: open air${w > 0.05 ? ", 💧 a trickle of water" : ""}`;
    const bed = m === GRANITE && r >= WH - 4, about = bed ? (r >= WH - 1 ? "bedrock: the floor of the world" : "bedrock: the granite under the world") : ABOUT[m] || NAME[m];
    const d = digSteps(m, r, g.tool), need = d > 0 ? `⛏️ ${d <= 8 ? "easy" : d <= 20 ? "steady" : d <= 40 ? "hard" : "slow going"}, ${(d / 60).toFixed(1)} s`
      : m === MASON || m === TIMBER || r >= WH - 1 ? "⛏️ never dug" : (bed ? !(g.tool >= 2) : !(g.tool >= 1)) ? `⛏️ needs the ${bed ? "super" : "good"} digger` : "⛏️ never dug";
    const wet = PORES[m] === 0 ? "💧 none: water cannot soak in" : `💧 ${w < 0.05 ? "dry" : w < 0.25 ? "damp" : w < 0.5 ? "moist" : w < 0.85 ? "wet" : "soaked"}, ${pct}% full`;
    return `${how}: ${about}  ·  ${need}  ·  ${wet}`;
  }
  // (0.0.140) the gems' words: in a level with cat head gems and no others, those; and the rainbow points, once there are any
  const gemWords = () => (S.catNeed && !S.gemTotal ? `🐱 ${Math.min(S.catNeed, S.items.filter(t => t.kind === "cathead" && t.taken).length)} / ${S.catNeed}` : `💎 ${S.found || 0} / ${S.gemTotal || 0}`) + (S.coinTotal ? `  🪙 ${S.coins.filter(C => C.taken).length} / ${S.coinTotal}` : "") + (S.points ? `  🌈 ${S.points}` : "");
  function hud(now) {
    const W = cv.width, Hh = cv.height, k = Math.max(1, Math.min(2.2, W / 900)), g = S.g;
    ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "top";
    const pill = (x, y, w, h) => { ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10 * k); ctx.fill(); };
    ctx.font = `${Math.round(18 * k)}px sans-serif`;
    const hearts = "❤️".repeat(Math.max(0, S.hearts)) + "🤍".repeat(Math.max(0, 5 - S.hearts));
    const RV = g ? riverAt(g.x / 1000) : null, land = g ? (RV ? RV.natural - 4 : surf0[Math.floor(g.x / 1000)]) : 0, depth = g ? Math.round(g.y / 1000 - land) : 0;
    const where = g && (g.swim || g.under) ? (g.under ? "🫧 under the water" : "🏊 swimming") : depth > 1 ? `🕳️ ${depth} m down` : depth < -2 ? `🌳 ${-depth} m up` : "🌿 on the land";
    const gx = g ? g.x / 1000 : 0, place = (S.places.find(p => gx >= p.x0 && gx <= p.x1 && (!p.under || depth > 3)) || { name: "" }).name;
    const wv = S.windNow || 0, wa = Math.abs(wv), windWord = wa < 0.15 ? "calm" : wa < 0.45 ? "a breeze" : wa < 0.8 ? "windy" : "a gale", arrows = wa < 0.15 ? "" : (wv > 0 ? "→" : "←").repeat(wa < 0.45 ? 1 : wa < 0.8 ? 2 : 3);
    const runWord = BOT.on && BOT.phase === "dig" ? `🏃 ${Math.floor(BOT.frames / 3600)}:${String(Math.floor(BOT.frames / 60) % 60).padStart(2, "0")} · ⛏️ ${NUMF.format(BOT.digAll - BOT.digLeft)} of ${NUMF.format(BOT.digAll)} dug (${BOT.digAll ? Math.floor((BOT.digAll - BOT.digLeft) * 100 / BOT.digAll) : 0}%)  `
      : BOT.on ? `🏃 ${Math.floor(BOT.frames / 3600)}:${String(Math.floor(BOT.frames / 60) % 60).padStart(2, "0")} · ${BOT.phase} · ${BOT.items + S.items.filter(i => i.taken).length - BOT.items}/${S.items.length} · 🌳 ${BOT.parts}/${BOT.partsAll || "?"} · 💎 ${BOT.gems}/${BOT.gemsAll || "?"}  ` : "";
    { const mb = $("mount"), riding = !!(S.ride && S.ride.on), flying = !!(S.carpet && S.carpet.on), tailed = !!(S.tail && S.tail.on), jellied = !!(S.jelly && S.jelly.on), show = riding || flying || tailed || jellied || nearClover() || !!(S.carpet && S.carpet.have) || !!(S.tail && S.tail.have) || !!(S.jelly && S.jelly.have);
      if (mb) { if (mb.hidden === show) mb.hidden = !show; const which = riding ? "clover" : flying ? "carpet" : tailed ? "tail" : jellied ? "jelly" : nextRide(), icon = which === "carpet" ? "🧞" : which === "tail" ? "🐈" : which === "jelly" ? "🪼" : "🐇", on = String(riding || flying || tailed || jellied);
        if (mb.textContent !== icon) { mb.textContent = icon; mb.title = which === "carpet" ? "The magic carpet: on or off (R)" : which === "tail" ? "The cat tail: on or off (R)" : which === "jelly" ? "The flying jellyfish: on or off (▼ and R)" : "Ride Clover the rabbit: on or off (R); a carrot first"; }
        if (mb.getAttribute("aria-pressed") !== on) mb.setAttribute("aria-pressed", on); } }
    const line = `${runWord}${hearts}  ${gemWords()}${S.carrots ? "  🥕 " + S.carrots : ""}${S.ride && S.ride.on ? "  🐇" : ""}${S.carpet && S.carpet.have ? (S.carpet.on ? "  🧞 flying" : "  🧞") : ""}${S.tail && S.tail.on ? (S.tail.fly > 0 ? "  🐈 flying" : "  🐈") : ""}${S.jelly && S.jelly.have ? (S.jelly.on ? "  🪼 flying" : "  🪼") : ""}  🍃 ${windWord} ${arrows}  ${where}${g && g.gear ? "  🤿" : ""}${hasFinder() ? "  🧭" : ""}${g && g.climbPack ? "  🧗" : ""}${g && g.tool ? (g.tool >= 3 ? "  ⛏️⚒️" : g.tool >= 2 ? "  ⚒️" : "  ⛏️") : ""}${place ? "  ·  " + place : ""}`;
    // (0.0.176; Matthew: "let's line-wrap that status bar, and avoid overlapping behind the overview map") the line in as many lines
    // as it needs to keep clear of the map in the top right corner, each piece whole (the hearts, the gems, the wind, where), a
    // piece too long for a line (the speed run's) broken at its dots
    const mapL = S.map ? W - Math.min(W * 0.3, 340 * k) - 10 * k : W, room = mapL - 40 * k, raw = line.split(/ {2,}/).filter(Boolean), parts = [], sl = [];
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === "·" && i + 1 < raw.length) { parts.push("· " + raw[++i]); continue; }
      if (ctx.measureText(raw[i]).width > room) parts.push(...raw[i].split(" · ").map((x, j, a) => j < a.length - 1 ? x + " ·" : x)); else parts.push(raw[i]); }
    for (const p of parts) { const last = sl[sl.length - 1]; if (last !== undefined && ctx.measureText(last + "  " + p).width <= room) sl[sl.length - 1] = last + "  " + p; else sl.push(p); }
    if (!sl.length) sl.push("");
    const tw = Math.max(...sl.map(l => ctx.measureText(l).width));
    // (0.0.164: under the buttons over the game where they would cover it, as in a phone's narrow window; S.hudBox, in the canvas's pixels)
    const hb = S.hudBox, y0 = hb && hb.left < 10 * k + tw + 20 * k ? Math.max(10 * k, hb.bottom + 6 * k) : 10 * k;
    pill(10 * k, y0, tw + 20 * k, (6 + 24 * sl.length) * k); ctx.fillStyle = "#fff"; sl.forEach((l, j) => ctx.fillText(l, 20 * k, y0 + (5 + 24 * j) * k));
    let below = y0 + (12 + 24 * sl.length) * k;
    S.hudLayout = { status: { x0: 10 * k, y0, x1: 10 * k + tw + 20 * k, y1: y0 + (6 + 24 * sl.length) * k, lines: sl.length }, map: null };   // (for the save check: no overlap)
    // (the cell's words, as many lines as they need to keep clear of the map in the top right corner)
    { const cw = g ? cellWords(g) : ""; if (cw) { ctx.font = `${Math.round(14 * k)}px sans-serif`;
        const room = (S.map ? W - Math.min(W * 0.3, 340 * k) - 10 * k : W) - 40 * k, lines = [];
        for (const part of cw.split("  ·  ")) { const last = lines[lines.length - 1]; if (last && ctx.measureText(last + "  ·  " + part).width <= room) lines[lines.length - 1] = last + "  ·  " + part; else lines.push(part); }
        const w2 = Math.max(...lines.map(l => ctx.measureText(l).width)); pill(10 * k, below, w2 + 20 * k, (6 + 18 * lines.length) * k); ctx.fillStyle = "#f5f5dc";
        lines.forEach((l, j) => ctx.fillText(l, 20 * k, below + (4 + 18 * j) * k)); below += (12 + 18 * lines.length) * k; ctx.font = `${Math.round(18 * k)}px sans-serif`; } }
    if (g && g.under && !g.gear) { const f = g.air / 600; pill(10 * k, below, 160 * k, 16 * k); ctx.fillStyle = f < 0.25 ? "#ef4444" : "#7dd3fc"; ctx.fillRect(14 * k, below + 4 * k, 152 * k * f, 8 * k); }
    if (BG.size) { ctx.font = `${Math.round(14 * k)}px sans-serif`; const t = Date.now();
      const line = "⏳ " + [...BG.values()].map(b => `${b.what} · ${((t - b.t0) / 1000).toFixed(1)} s`).join("   ⏳ ");
      const w3 = ctx.measureText(line).width; pill(10 * k, below, w3 + 20 * k, 24 * k); ctx.fillStyle = "#fde68a"; ctx.fillText(line, 20 * k, below + 4 * k); below += 30 * k; ctx.font = `${Math.round(18 * k)}px sans-serif`; }
    if (TABS.n > 1) { ctx.font = `bold ${Math.round(15 * k)}px sans-serif`; const line = `⚠️ more than one tab: ${TABS.n} tabs open now`, w4 = ctx.measureText(line).width;
      ctx.fillStyle = "#ff4fb4"; ctx.beginPath(); ctx.roundRect(10 * k, below, w4 + 20 * k, 26 * k, 10 * k); ctx.fill(); ctx.fillStyle = "#000"; ctx.fillText(line, 20 * k, below + 5 * k); below += 32 * k; ctx.font = `${Math.round(18 * k)}px sans-serif`; }
    if (S.banner && now - S.banner.t < 3500) { const f = Math.min(1, (3500 - (now - S.banner.t)) / 500); ctx.globalAlpha = f; ctx.font = `bold ${Math.round(24 * k)}px sans-serif`; ctx.textAlign = "center";
      // (0.0.166; Matthew: "Those big-text pop ups should line-wrap": a banner wider than the view, as beside the code, in lines that fit)
      const room = W - 56 * k, lines = [];
      for (const word of String(S.banner.text).split(" ")) { const last = lines[lines.length - 1]; if (last !== undefined && ctx.measureText(last + " " + word).width <= room) lines[lines.length - 1] = last + " " + word; else lines.push(word); }
      const bw = Math.min(W - 24 * k, Math.max(...lines.map(l => ctx.measureText(l).width))), y0 = Hh * 0.18;
      pill(W / 2 - bw / 2 - 16 * k, y0, bw + 32 * k, (10 + 30 * lines.length) * k); ctx.fillStyle = "#fff";
      lines.forEach((l, j) => ctx.fillText(l, W / 2, y0 + (8 + 30 * j) * k)); ctx.globalAlpha = 1; }
    if (S.map && g) {
      // (^ticket(902)) on the clock, not the world's steps: every 45 steps was every frame of the speed run (24 steps or so a frame),
      // all 57,344 tiles each time, and each tile dug had it drawn again at once; now every 0.75 s, and a quarter of a second
      // after a tile is dug at the soonest (a new world, or one loaded, at once)
      if (S.minimapAt === -1e9 || now - (S.minimapT || 0) > 750 || (S.minimapDirty && now - (S.minimapT || 0) > 250)) { minimap(); S.minimapAt = S.frame; S.minimapT = now; S.minimapDirty = false; }
      const mw = Math.min(W * 0.3, 340 * k), mh = mw * WH / WW, mx = W - mw - 10 * k, my = S.hudBox && mx + mw > S.hudBox.left ? Math.max(10 * k, S.hudBox.bottom + 6 * k) : 10 * k + (document.documentElement.classList.contains("oracle-fs") ? 40 * k : 0);   // (0.0.164: under the buttons over the game, where they are over it)
      ctx.globalAlpha = 0.88; ctx.imageSmoothingEnabled = true; ctx.drawImage(map2Cv, mx, my, mw, mh); ctx.globalAlpha = 1;
      if (S.hudLayout) S.hudLayout.map = { x0: mx, y0: my, x1: mx + mw, y1: my + mh };
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.strokeRect(mx + S.cam.x / WW * mw, my + S.cam.y / WH * mh, VW / WW * mw, VH / WH * mh);
      // (Matthew: "overview map should show placement of all items on map that can be aquired") each thing still to be found,
      // marked where it is: the diving gear 🤿 and the tree-climbing pack 🧗, on a dark spot, big enough to read; the gems are the
      // map's colored flecks, each its own color
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${Math.round(13 * k)}px sans-serif`;
      for (const it of S.items) { if (it.taken) continue; const ix = mx + it.x / WW * mw, iy = my + it.y / WH * mh;
        ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.arc(ix, iy, 8 * k, 0, 7); ctx.fill(); ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillText(ITEM[it.kind].icon, ix, iy + 0.5 * k); }
      // (0.0.126: the gem the finder points to, big on the map, pulsing)
      if (GEMAIM.i >= 0 && gem[GEMAIM.i] && hasFinder()) { const gc = GEMAIM.i % WW, ix = mx + (gc + 0.5) / WW * mw, iy = my + ((GEMAIM.i - gc) / WW + 0.5) / WH * mh, pz = 1 + 0.15 * Math.sin(now / 220);
        ctx.fillStyle = "rgba(46,16,101,0.75)"; ctx.beginPath(); ctx.arc(ix, iy, 12 * k * pz, 0, 7); ctx.fill(); ctx.strokeStyle = "#c4b5fd"; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = `${Math.round(19 * k)}px sans-serif`; ctx.fillText("💎", ix, iy + 0.5 * k); ctx.font = `${Math.round(13 * k)}px sans-serif`; }
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(mx + gx / WW * mw, my + g.y / 1000 / WH * mh, 3 * k, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1; ctx.strokeRect(mx, my, mw, mh); }
    ctx.restore();
    if (S.frame % 15 === 0) { $("gems").textContent = gemWords(); $("gems").title = `this world's gems: found, and all there are (${S.gems} found in all your worlds)`; $("hearts").textContent = hearts; $("where").textContent = place || where; }
  }

  // (Matthew: "it seems like there are performance challenges now with gnome world"; "can we add a FPS HUD please?") The frame's
  // times: frames a second, the frame's time from one to the next, the world's steps in it and its drawing, the worst frame of the
  // last second; and the drawing in parts (pmark: each part's time, smoothed over a second), the three costliest shown. F hides it
  const PERF = { on: true, frames: [], ticks: [], draws: [], parts: {}, last: 0, name: null };
  function pmark(name) { if (PERF.flush) realCtx.getImageData(0, 0, 1, 1);   // (testing: the GPU's work finished before each section is timed)
    const t = performance.now(); if (PERF.name) { PERF.parts[PERF.name] = (PERF.parts[PERF.name] || 0) * 0.95 + (t - PERF.last) * 0.05; if (PERF.raw) PERF.raw[PERF.name] = (PERF.raw[PERF.name] || 0) + t - PERF.last; } PERF.name = name; PERF.last = t; }
  // (2026-12-01; Matthew: "can you put a very slim progress bar at the bottom of the FPS metrics part of the HUD that says what
  // percent of all code is Hazel in the current selection", and "as a rule, we will re-estimate as we go, and update this bar for
  // each release") hazel-share.json (node/hazel-share.mjs, remade by the parts aot job on every change) has each component's Hazel
  // and the JavaScript it replaces, in characters with comments left out, and the JavaScript with no Hazel counterpart (base);
  // the share is the Hazel running now over all the code running now, by what is chosen (a part chosen counts before it is built)
  const SHARE = { d: null, at: -1, pct: null };
  fetch("hazel-share.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(d => { SHARE.d = d; }).catch(() => {});
  // (2026-12-01; Matthew: "when we hover over the bar that says what % is Hazel, let's have another bubble next to its FPS bubble, to
  // the right, that breaks down each category for Hazel vs JS ... Drawing, State handling, Event handling, Or whatever categories
  // make sense and line up with the code itself") the same sums by category: each component's (the rules, the update, the drawing),
  // and the JavaScript with no counterpart by ^report(77)'s groups (hazel-share.json's baseBy)
  const SHARE_CATS = [["rules", "🧠 the rules: the game’s logic each step"], ["update", "🔁 the update around them: the world’s state"], ["drawing", "🎨 the drawing"],
    ["making", "🌍 making the world"], ["page", "🖱️ the page: HUD, menus, input, sound (events)"], ["checks", "💾 saves, checks, the test bot"], ["helpers", "🧰 helpers"], ["glue", "🔌 calling Hazel (goal: none)"]];
  function hazelShareBy() {
    const d = SHARE.d; if (!d || !d.parts) return null; const P = d.parts, by = {};
    for (const [k] of SHARE_CATS) by[k] = { hz: 0, js: (d.baseBy && d.baseBy[k]) || 0 };
    const add = (key, on) => { const c = P[key]; if (!c) return; const b = by[c.cat] || by.drawing; if (on) b.hz += c.hazel; else b.js += c.js; };
    add("rules", S.rules === "hazel");
    if (WATER.act) add("water:act", true); else if (WATER.hazel) add("water:hazel", true); else add("water", false);
    add("rivers", RIVERS.hazel); add("plan", PLAN.hazel); add("way", WAY.hazelOn); add("folk", FOLK.hazel);
    const H = { pebbles: PBH, boulders: BOH, cavelife: CSH, beavers: BVH, sky: SKYH, ground: GRH, wet: WAH, walls: WLH, tunnels: TNH, surface: SFH, dark: DKH, rooms: RMH, fixtures: FXH, lodges: LDH,
      works: WKH, plants: PLH, flowers: FLH, props: PRH, weather: WTH, bits: BTH, magic: MGH, caves: CVH, wild: WDH, birds: BDH, critters: CRH, rabbits: RBH, villagers: VLH, rides: RDH, gnome: GNH,
      houses: HSH, trees: TRH, things: ITH, drift: DFH, takes: TKH, make: MKH };
    let drawOn = false, stepOn = false, makeOn = false;
    for (const [k, h] of Object.entries(H)) { const on = !!h && h.mode !== "js"; add(k, on); if (on && ["pebbles", "boulders", "cavelife", "drift", "takes"].includes(k)) stepOn = true; else if (on && k === "make") makeOn = true; else if (on && k !== "beavers") drawOn = true; }
    if (drawOn) add("draw:types", true); if (stepOn) add("step:types", true); if (makeOn) add("make:types", true);
    return by;
  }
  function hazelShare() { const by = hazelShareBy(); if (!by) return null; let hz = 0, js = 0; for (const b of Object.values(by)) { hz += b.hz; js += b.js; } return hz / Math.max(1, hz + js); }
  // (where the pointer is over the canvas, in its pixels, for the share bar's bubble: shown while over the bar, or, on a touch
  // screen, tapped open and tapped closed)
  { const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
    const over = p => { const b = PERF.barBox; return !!b && p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1; };
    cv.addEventListener("pointermove", e => { if (e.pointerType === "mouse") PERF.shareHover = over(at(e)); }, { passive: true });
    cv.addEventListener("pointerleave", () => { PERF.shareHover = false; }, { passive: true });
    cv.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" && over(at(e))) PERF.shareOpen = !PERF.shareOpen; }, { passive: true }); }
  // (the bubble: to the right of the frame times, its foot level with theirs; a row a category, its share of Hazel in the code
  // running now, a bar as the HUD's, and the characters each way)
  function shareBubble(c, x, foot, lh) {
    const by = hazelShareBy(); if (!by) return; const K = n => n >= 1000 ? Math.round(n / 1000) + "k" : String(n);
    const rows = SHARE_CATS.map(([k, label]) => [label, by[k].hz, by[k].js]); let hz = 0, js = 0; for (const [, a, b] of rows) { hz += a; js += b; }
    // (2026-12-01; Matthew: "please print the release version in the top line of the code portion details") the page's version, and the
    // version the parts were counted at (hazel-share.json, recounted by the parts aot job each release)
    const ver = (document.querySelector('script[src*="app.js?v="]') || { src: "" }).src.split("?v=")[1] || "?", counted = SHARE.d && SHARE.d.version;
    const title = `🌰 Hazel and JavaScript in the code running now, by part (characters) · Gnome world ${ver}${counted && counted !== ver ? ` (counted at ${counted})` : ""}`;
    const lw = Math.max(...rows.map(([l]) => c.measureText(l).width)), nw = c.measureText("100% ").width, bw = Math.max(60, lh * 5), cw = c.measureText("000k JS of all · goal 0").width;
    const w = Math.max(c.measureText(title).width, lw + 12 + nw + bw + 12 + cw) + 16, h = lh * (rows.length + 2) + 12, y = foot - h;
    x = Math.max(4, Math.min(x, cv.width - w - 4));   // (on a narrow screen, moved left to fit, over the frame times)
    c.fillStyle = "rgba(0,0,0,0.78)"; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill();
    c.fillStyle = "#ffb02e"; c.fillText(title, x + 8, y + 4);
    const row = (i, label, a, b, bold) => { const ty = y + 4 + (i + 1) * lh, p = a / Math.max(1, a + b); c.fillStyle = bold ? "#ffffff" : "#e8e2d0"; c.fillText(label, x + 8, ty);
      c.fillStyle = "#ffb02e"; c.fillText(`${Math.round(p * 100)}%`, x + 8 + lw + 12, ty);
      const bx = x + 8 + lw + 12 + nw, bt = Math.max(3, Math.round(lh * 0.22)), byy = ty + Math.round(lh * 0.32); c.fillStyle = "#555a66"; c.fillRect(bx, byy, bw, bt); c.fillStyle = "#ffb02e"; c.fillRect(bx, byy, Math.round(bw * p), bt);
      c.fillStyle = "#c9c3b3"; c.fillText(`${K(a)} Hazel · ${K(b)} JS`, bx + bw + 12, ty); };
    // (2026-12-01; Matthew: "and calling Hazel to 0% -- maybe make that category last, and make the bar inverted somehow, and a
    // different color") the page's side of calling Hazel, last, under the whole: its share of all the code running, which should
    // go to none (one program, call in place of the replay), a cyan bar filling from the right
    const glue = rows.length - 1, inv = (i, label, b) => { const ty = y + 4 + (i + 1) * lh, p = b / Math.max(1, hz + js); c.fillStyle = "#e8e2d0"; c.fillText(label, x + 8, ty);
      c.fillStyle = "#5ad8ff"; c.fillText(`${Math.round(p * 100)}%`, x + 8 + lw + 12, ty);
      const bx = x + 8 + lw + 12 + nw, bt = Math.max(3, Math.round(lh * 0.22)), byy = ty + Math.round(lh * 0.32), fw = Math.max(1, Math.round(bw * p));
      c.fillStyle = "#3d4a55"; c.fillRect(bx, byy, bw, bt); c.fillStyle = "#5ad8ff"; c.fillRect(bx + bw - fw, byy, fw, bt);
      c.fillStyle = "#c9c3b3"; c.fillText(`${K(b)} JS of all · goal 0`, bx + bw + 12, ty); };
    rows.forEach(([l, a, b], i) => { if (i !== glue) row(i, l, a, b, false); }); row(glue, "all the code running", hz, js, true); inv(glue + 1, rows[glue][0], rows[glue][2]);
  }
  function drawPerf() {
    if (!PERF.on || !PERF.frames.length) return; const c = ctx, avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
    const fr = avg(PERF.frames), fps = 1000 / Math.max(1, fr), worst = Math.max(...PERF.frames), top = Object.entries(PERF.parts).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const lines = [`${fps.toFixed(0)} fps · ${fr.toFixed(1)} ms a frame · worst ${worst.toFixed(0)} ms`, `world ${avg(PERF.ticks).toFixed(1)} ms · drawing ${avg(PERF.draws).toFixed(1)} ms`, top.map(([k, v]) => `${k} ${v.toFixed(1)}`).join(" · ")];
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = `${Math.round(Math.max(11, cv.height / 60))}px ui-monospace, monospace`; const lh = Math.max(13, cv.height / 50), x = 10, y = cv.height - 10 - lh * lines.length - 8;
    // (2026-12-01; Matthew: "let's avoid resizing that FPS HUD collection -- when we do, the bar resizes and it's confusing to watch")
    // the box as wide as its longest usual line from the start, never narrower; wider only if a line needs it, and then it stays
    const font = c.font; if (PERF.boxFont !== font) { PERF.boxFont = font; PERF.boxW = c.measureText("100 fps · 100.0 ms a frame · worst 1000 ms").width + 16; }
    const w = PERF.boxW = Math.max(PERF.boxW, ...lines.map(l => c.measureText(l).width + 16));
    if (S.frame - SHARE.at > 30 || SHARE.at < 0) { SHARE.at = S.frame; try { SHARE.pct = hazelShare(); } catch (e) { SHARE.pct = null; } }
    const bh = SHARE.pct == null ? 0 : Math.round(lh * 0.85), y1 = y - bh;   // (the box grows up by the bar's row)
    c.fillStyle = "rgba(0,0,0,0.6)"; c.beginPath(); c.roundRect(x, y1, w, lh * lines.length + 8 + bh, 6); c.fill();
    c.fillStyle = fps >= 55 ? "#9be89b" : fps >= 40 ? "#f2c12e" : "#ff7a6a"; c.textBaseline = "top"; lines.forEach((l, i) => { c.fillText(l, x + 8, y1 + 4 + i * lh); if (!i) c.fillStyle = "#e8e2d0"; });
    if (bh) { c.font = `${Math.round(Math.max(10, cv.height / 70))}px ui-monospace, monospace`;
      const pct = SHARE.pct, label = `🌰 ${Math.round(pct * 100)}% Hazel`, ty = y1 + 4 + lines.length * lh, lw0 = c.measureText("🌰 100% Hazel").width, bx = x + 8 + lw0 + 8, bw = Math.max(20, w - (bx - x) - 8), bt = Math.max(3, Math.round(lh * 0.22));
      c.fillStyle = "#ffb02e"; c.fillText(label, x + 8, ty);
      const by = ty + Math.round(lh * 0.32); c.fillStyle = "#555a66"; c.fillRect(bx, by, bw, bt); c.fillStyle = "#ffb02e"; c.fillRect(bx, by, Math.round(bw * pct), bt); }   // (Matthew: "a bright color, and a dim color thats still not black")
    PERF.barBox = bh ? { x0: x, y0: y1 + 4 + lines.length * lh - 2, x1: x + w, y1: y1 + lh * lines.length + 8 + bh } : null;
    if (bh && (PERF.shareHover || PERF.shareOpen)) shareBubble(c, x + w + 8, y1 + lh * lines.length + 8 + bh, lh);
    c.restore();
  }
  // ---- the loop: a step each sixtieth of a second (several to catch up, at most four a frame), then the picture
  let acc = 0, lastT = 0;
  // (0.0.172; Matthew, of the carpet three times as fast: "looks jerky --- not smooth, like before") The camera follows the gnome
  // a share of the way with each step the page's frames take, not once a frame: a late frame runs two steps, and at the carpet's
  // 0.7 of a tile a step the gnome jumped against a view that moved only once, so it shuddered; now the view takes both steps too
  function camStep() {
    const g = S.g; if (!g || S.camFix) return;
    const tx = g.x / 1000 + g.face * 1.2 - VW / 2, ty = g.y / 1000 - 0.45 - VH / 2;
    if (driftHz()) DFH.fn.cam(S.cam, tx, ty); else camStepJS(S.cam, tx, ty);   // (2026-12-01: in Hazel, step/Drift.hz cam)
    S.camStepped = true;
  }
  function camStepJS(cam, tx, ty) {
    if (!cam.set) { cam.x = tx; cam.y = ty; cam.set = true; }
    cam.x += (tx - cam.x) * 0.12; cam.y += (ty - cam.y) * 0.12;
  }
  // (0.0.174; Matthew, of the carpet three times as fast: "still very jerky", after 0.0.172) The picture between steps. The game
  // steps sixty times a second and a frame draws whatever steps have run: on a screen of 120 frames a second, a step every other
  // frame; at 60, now and then a frame with no step and the next with two, as the screen's clock and the steps' drift apart. At
  // the fast carpet's 0.7 of a tile a step, each frame held and each double step shows as a jump. Now a frame draws the gnome and
  // the view where they are between the last two steps, by how far the clock has gone toward the next, so the picture moves
  // evenly, a step (16 ms) behind. Not in the speed run (many steps a frame), nor across a jump of more than two tiles (a faint,
  // a door, a new level), nor with ?nolerp. (WorldTest.frameAt(t) runs a frame at a clock a test gives, S.simFrames holding the
  // page's own; node/carpet-frames.mjs)
  const LERP = { on: !Q.has("nolerp"), g: null, cx: 0, cy: 0, last: null };
  function lerpKeep() { LERP.g = S.g; LERP.cx = S.cam.x; LERP.cy = S.cam.y; }
  function lerpOn(a) {
    const g = S.g, p = LERP.g;
    if (!LERP.on || !g || !p || S.camFix || !(a >= 0 && a < 1) || Math.abs(g.x - p.x) > 2000 || Math.abs(g.y - p.y) > 2000 || Math.abs(S.cam.x - LERP.cx) > 2 || Math.abs(S.cam.y - LERP.cy) > 2) return null;
    const keep = { g, cx: S.cam.x, cy: S.cam.y };
    S.g = { ...g, x: p.x + (g.x - p.x) * a, y: p.y + (g.y - p.y) * a };
    S.cam.x = LERP.cx + (S.cam.x - LERP.cx) * a; S.cam.y = LERP.cy + (S.cam.y - LERP.cy) * a; S.camStepped = true;
    return keep;
  }
  function lerpOff(k, a) {
    LERP.last = { cx: S.cam.x, cy: S.cam.y, gx: S.g ? S.g.x : 0, gy: S.g ? S.g.y : 0, a: k ? +a.toFixed(3) : null };   // (what was drawn)
    if (!k) return; S.g = k.g; S.cam.x = Math.max(0, Math.min(WW - VW, k.cx)); S.cam.y = Math.max(0, Math.min(WH - VH, k.cy));
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (S.simFrames) return;
    frameBody(t);
  }
  function frameBody(t) {
    if (PERF.prevT) { PERF.frames.push(t - PERF.prevT); if (PERF.frames.length > 60) PERF.frames.shift(); } PERF.prevT = t;
    const h = H();
    if (!h || !S.g || document.hidden || S.asking || S.menu || (P && P.paused())) { lastT = t; timedDraw(); return; }
    acc += Math.min(100, t - (lastT || t)) * 60 / 1000; lastT = t;
    let n = 0; const tt = performance.now();
    // (^ticket(902): a test's record of each frame, PERF.rec an array: its steps, the slowest of them and, with ⏱'s parts on
    // (TP.on), where that one's time went; the drawing's parts; the speed run's phase. Off, a step is only tick(h))
    const REC = PERF.rec; let tmax = 0, tpart = null;
    const one = !REC ? tick : hh => { const a = performance.now(), before = TP.on ? { ...TP.ms } : null; tick(hh); const d = performance.now() - a;
      if (d > tmax) { tmax = d; if (before) { tpart = {}; for (const k in TP.ms) { const v = TP.ms[k] - (before[k] || 0); if (v >= 0.05) tpart[k] = +v.toFixed(2); } } } };
    // (^ticket(902)) The speed run steps the world as fast as the page can: till 0.0.148, for 12 ms of every frame, then the drawing,
    // so a frame whose drawing took more than 4.7 ms missed the screen's sixtieth of a second, and on a big screen or a busy
    // laptop the run went at 30 frames a second. Now its steps take what a frame leaves after its drawing (smoothed): 14 ms in
    // all, at least 4 ms of steps and at most 12; the run goes a little slower where drawing costs more, and keeps 60
    try { if (BOT.on) { const tq = performance.now(), budget = Math.max(4, Math.min(12, 14 - (PERF.drawAvg || 4))); PERF.stepBudget = budget; while (performance.now() - tq < budget && BOT.on && !(S.tourSlow && n >= S.tourSlow)) { one(h); camStep(); n++; } acc = 0; } else while (acc >= 1 && n < 4) { lerpKeep(); one(h); camStep(); acc -= 1; n++; } } catch (e) { S.built = { ...S.built, ok: false, threw: String(e && e.message || e) }; drawStatus(); console.error(e); return; }
    if (n >= 4 && !BOT.on) acc = 0;
    const tms = performance.now() - tt; PERF.ticks.push(tms); if (PERF.ticks.length > 60) PERF.ticks.shift();
    if (REC) PERF.raw = {};
    const d0 = performance.now(), a = BOT.on ? 1 : acc, lp = lerpOn(a); try { timedDraw(); } finally { lerpOff(lp, a); }
    if (REC) { REC.push({ t: +t.toFixed(1), gap: PERF.frames.length ? +PERF.frames[PERF.frames.length - 1].toFixed(1) : 0, n, ticks: +tms.toFixed(2), tmax: +tmax.toFixed(2), tpart, draw: +(performance.now() - d0).toFixed(2),
      dparts: Object.fromEntries(Object.entries(PERF.raw).filter(([, v]) => v >= 0.2).map(([k, v]) => [k, +v.toFixed(2)])), phase: BOT.on ? BOT.phase : "", frame: S.frame,
      budget: BOT.on ? +(PERF.stepBudget || 0).toFixed(1) : 0, put: PAINT.put, painted: SPRITES.painted }); PERF.raw = null; }
  }
  // (a scene in line art: the frame drawn through the line canvas, onto a canvas of its own)
  function lineScene(x, y) { const keep = S.camFix; S.camFix = { x, y }; LINE = true; ctx = lineCtx(realCtx); realCtx.save(); realCtx.setTransform(1, 0, 0, 1, 0, 0); realCtx.fillStyle = "#fff"; realCtx.fillRect(0, 0, cv.width, cv.height); realCtx.restore();
    try { draw(); } finally { LINE = false; ctx = realCtx; S.camFix = keep; } const out = document.createElement("canvas"); out.width = cv.width; out.height = cv.height; out.getContext("2d").drawImage(cv, 0, 0); return out; }
  function timedDraw() { const t0 = performance.now(); PERF.name = null; PAINT.on = !LINE; PAINT.ms = 0; try { draw(); } finally { PAINT.on = false; } pmark(null); const d = performance.now() - t0; PERF.draws.push(d); if (PERF.draws.length > 60) PERF.draws.shift();
    PERF.drawAvg = PERF.drawAvg == null ? d : PERF.drawAvg * 0.8 + Math.min(d, 30) * 0.2; drawPerf(); }
  requestAnimationFrame(frame);

  // ---- the keys and the buttons
  const KEYS = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", z: "up", Z: "up", ArrowDown: "down", s: "down", S: "down", x: "dig", X: "dig", Shift: "dash" };
  const typing = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== "checkbox";
  // ---- keys: begin (^ticket(922): node/keys-check.mjs reads the page's keys from here to its end)
  // The keyboard, as the page has it (keyDownJS, keyUpJS), or (?keys=hazel, on Hazel's trial/908-call library) as Hazel has it
  // (world/page/Keys.hz), installed on the window by Hazel with callback: the browser calls Hazel a key at a time
  function keyDownJS(e) {
    if (typing(e)) return;
    const k = KEYS[e.key];
    if (k) { if (e.key.startsWith("Arrow")) e.preventDefault(); if (k === "up" && !S.keys.up) S.jumpQueued = true; S.keys[k] = true; }
    else if (e.key === "m" || e.key === "M") toggleMap();
    else if (e.key === "f" || e.key === "F") PERF.on = !PERF.on;
    else if (e.key === "b" || e.key === "B") { e.preventDefault(); buildHere(); }
    else if (e.key === "r" || e.key === "R" || e.key === "e" || e.key === "E") { e.preventDefault(); mountToggle(); }
    else if (e.key === "c" || e.key === "C") { e.preventDefault(); mountToggle("carpet"); }   // (the booklet's key for the carpet)
    else if (e.key === "l" || e.key === "L") { e.preventDefault(); if (S.note) readNote(); else listen(); }
  }
  function keyUpJS(e) { const k = KEYS[e.key]; if (k) S.keys[k] = false; }
  const KEYH = { on: Q.get("keys") === "hazel", installed: false, err: "" };
  const keysHost = () => ({ hz: true, typing: e => typing(e), toggleMap: () => toggleMap(), togglePerf: () => { PERF.on = !PERF.on; }, buildHere: () => buildHere(),
    mount: () => mountToggle(), mountCarpet: () => mountToggle("carpet"), listen: () => { if (S.note) readNote(); else listen(); } });
  async function keysInstall(win = window) {
    if (!window.Hazel || !window.Hazel.jitProgram) return { ok: false, err: "Hazel is not loaded" };
    let pre, mod; try { [pre, mod] = await Promise.all([text("page/preamble.hz?v=" + Date.now()), text("page/Keys.hz?v=" + Date.now())]); } catch (e) { return { ok: false, err: String(e && e.message || e) }; }
    const J = window.Hazel.jitProgram({ preamble: pre, modules: [{ name: "Keys", text: mod }], tail: "Keys.install" });
    if (!(J && J.ok && J.compiled && typeof J.value === "function")) { KEYH.err = ((J && J.errors) || []).map(e => e.message || String(e)).slice(0, 3).join("; ") || "not built"; return { ok: false, err: KEYH.err }; }
    J.value(win, S.keys, S, keysHost()); KEYH.installed = true; return { ok: true };
  }
  addEventListener("keydown", e => { if (!KEYH.installed) keyDownJS(e); });
  // (0.0.104) a tap or a click on the listen button in a villager's bubble
  cv.addEventListener("pointerdown", e => { const B = S.talkBtn; if (!B || B.talk !== S.talk) return; const r = cv.getBoundingClientRect();
    const px = (e.clientX - r.left) * cv.width / r.width, py = (e.clientY - r.top) * cv.height / r.height;
    if (px >= B.x0 && px <= B.x1 && py >= B.y0 && py <= B.y1) { e.preventDefault(); listen(); } });
  addEventListener("keyup", e => { if (!KEYH.installed) keyUpJS(e); });
  // ---- keys: end
  addEventListener("blur", () => { for (const k in S.keys) S.keys[k] = false; });
  for (const b of document.querySelectorAll(".gw-pad button[data-k]")) {
    const k = b.dataset.k;
    b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); b.classList.add("held"); if (k === "up" && !S.keys.up) S.jumpQueued = true; S.keys[k] = true; });
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, () => { b.classList.remove("held"); S.keys[k] = false; });
    b.addEventListener("contextmenu", e => e.preventDefault());
  }
  { const b = $("build"); if (b) b.addEventListener("pointerdown", e => { e.preventDefault(); buildHere(); }); }
  { const b = $("mount"); if (b) b.addEventListener("pointerdown", e => { e.preventDefault(); mountToggle(); }); }
  // (0.0.130; Matthew: "let's have a 'dig everything' automation, next to the 'speed run' button, that's just digging up the
  // whole world, randomly, for fun. When we enable this button, if the gnome doesn't have the full dig/swim capabilities, let's
  // just add them, as if we got them ourselves. It's like a cheat code.") 🕳️: the good and the super digger, the diving gear and
  // the swim flippers, each had if it was not, as if found; then the speed run's dig alone, its walk from a chance of its own
  // each time; again, it stops
  { const b = $("digall"); if (b) b.addEventListener("click", () => {
      if (BOT.on) { stopBot(); b.blur(); return; }
      if (S.level !== "1") { S.banner = { text: "⛏️ No digging in this level: the 🌀 vortex at the far left goes home", t: performance.now() }; b.blur(); return; }   // (0.0.140)
      const h = H(); if (!h || !S.g) return;
      const got = []; for (const it of S.items) if (!it.taken && (it.kind === "good" || it.kind === "super" || it.kind === "gear" || it.kind === "flippers")) { it.taken = true; got.push(ITEM[it.kind].icon); }
      S.g = { ...S.g, tool: 3, gear: true, kit: (S.g.kit | 0) | KIT.flippers };   // (0.0.138: both diggers, as if found)
      Object.assign(BOT, { on: true, phase: "dig", queue: [], cur: null, path: [], k: 0, skipped: [], frames: 0, t0: performance.now(), items: 0, parts: 0, partsAll: 0, gems: 0, gemsAll: 0, report: null,
        digAll: 0, digLeft: 0, digSkip: new Set(), digPass: 1, digT0: 0, chunks: 0, sayAt: 0, rng: 1 + Math.floor(Math.random() * 0x7ffffffe) });
      b.setAttribute("aria-pressed", "true"); $("run").setAttribute("aria-pressed", "false");
      S.banner = { text: `🕳️ Dig everything!${got.length ? ` ${got.join(" ")} yours` : ""}`, t: performance.now() + 1500 }; b.blur(); }); }
  { const b = $("run"); if (b) b.addEventListener("click", () => { if (!BOT.on && S.level !== "1") { S.banner = { text: "🏃 The speed run tours the first world: the 🌀 vortex at the far left goes home", t: performance.now() }; b.blur(); return; }   // (0.0.140)
      BOT.on = !BOT.on; b.setAttribute("aria-pressed", String(BOT.on)); const dg = $("digall"); if (dg) dg.setAttribute("aria-pressed", "false");
      if (BOT.on) { Object.assign(BOT, { phase: "", queue: [], cur: null, path: [], k: 0, skipped: [], frames: 0, t0: performance.now(), items: 0, parts: 0, partsAll: 0, gems: 0, gemsAll: 0, report: null, digAll: 0, digLeft: 0, digSkip: new Set(), digPass: 1, digT0: 0, chunks: 0, sayAt: 0 }); S.banner = { text: "🏃 Speed run: every thing, every part of every big tree, every gem", t: performance.now() }; }
      else for (const k in S.keys) S.keys[k] = false; b.blur(); }); }
  // ---- 🎮 a game controller (0.0.112; Matthew, 2026-11-25: "We have a Linux laptop that N often uses. Let's add game controller
  // support ... for the buttons, and a configure controller feature -- see messed up dress up for the game controller configure
  // support.") Through the browser's Gamepad API, as Dress Up does it: the controller's arrows (buttons 12 to 15 on a pad with the
  // "standard" numbers) or its left stick (where a plain USB pad puts its arrows) are ← → ↑ ↓; each action is one of its buttons.
  // The usual ones, on a SNES-style pad: B (bottom) jump, Y (left) dash, held, as Mario runs, A (right) dig, X (top) build, L ride
  // Clover, R the magic carpet, select 🔊 a villager's words aloud, start pause; the map has none (M). 🎮, beside the other
  // buttons, sets them: 🎓 teach it your controller (B, A, X, Y, L, R, select and start pressed as asked: for a pad that numbers
  // its buttons its own way), or 🎯 set one action's button (the next one pressed). Each pad's layout is kept by its name and put
  // back whenever it connects. Polled each frame while one is connected, never without one.
  const PAD_ACTIONS = [["jump", "⬆️ jump (as ↑)"], ["dash", "💨 dash, held (as Shift)"], ["dig", "⛏️ dig (as X)"], ["build", "🪵 build (as B)"],
                       ["ride", "🐇🧞🐈🪼 on or off; with ◀ Clover, ▶ the carpet, ▲ the cat tail, ▼ the flying jellyfish (as R)"],
                       ["listen", "🔊 a villager's words aloud (as L)"], ["pause", "⏸ pause, or go on (as the space bar)"], ["map", "🗺️ the map, shown or hidden (as M)"]];
  const PAD_USUAL = { jump: 0, dash: 2, dig: 1, build: 3, ride: 4, listen: 8, pause: 9, map: -1 };
  const PAD_TEACH = [["B", "B, the bottom button"], ["A", "A, the right one"], ["X", "X, the top one"], ["Y", "Y, the left one"],
                     ["L", "L, the left shoulder"], ["R", "R, the right shoulder"], ["select", "select"], ["start", "start"]];
  const PAD_FROM_TEACH = { jump: "B", dig: "A", build: "X", dash: "Y", ride: "L", listen: "select", pause: "start" };
  const PAD_PLACES = ["bottom", "right", "left", "top", "left shoulder", "right shoulder", "left trigger", "right trigger", "select", "start", "left stick", "right stick", "up", "down", "left", "right", "home"];
  const PAD = { id: "", name: "", mapping: "", down: new Set(), held: {}, learn: null, teach: null, loop: 0, buttons: { ...PAD_USUAL }, ui: null, lastSx: 0, was12: false, was14: false, was15: false };
  // (0.0.164; Matthew, 2026-11-30: "Let's adopt the on-screen control style of Messed Up Dress Up, instead of having the buttons we
  // have now. Let's drop those and replace with game controller, but on screen") The controller on the screen: Messed Up Dress
  // Up's (ticket 150), a SNES controller's two halves in the window's bottom corners, built once (touchBuild, below). It is a pad
  // like a real one, with the standard numbers (TOUCH.pad), which padPoll reads while it is shown and no real controller is
  // connected, so every action, 🎓 teach and 🎯 set work on it as on a real one, its layout kept by its own id. Its usual layout is
  // the real one's, B jump, A dig, Y dash, X build, L ride, select listen, start pause, with the map on R. Shown to start on a
  // screen that can be touched; 🎮 over the game shows or hides it, and the choice is kept
  const TOUCH_ID = "on-screen controller";
  const TOUCH_USUAL = { ...PAD_USUAL, map: 5 };
  const TOUCH = { want: false, shown: false, el: null, keys: "",
    pad: { id: TOUCH_ID, index: -1, connected: true, mapping: "standard", axes: [0, 0, 0, 0], timestamp: 0,
           buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0, at: 0, tok: 0 })) } };
  { const k = kept("touchpad", null); TOUCH.want = k === null ? (navigator.maxTouchPoints > 0 || !!(window.matchMedia && matchMedia("(any-pointer: coarse)").matches)) : !!k; }
  const padButtonName = i => !(i >= 0) ? "—" : PAD.mapping === "standard" && PAD_PLACES[i] ? `${PAD_PLACES[i]} (button ${i})` : `button ${i}`;
  const padLayouts = () => { const all = kept("pads", {}); return all && typeof all === "object" ? all : {}; };
  function padKeepLayout() { if (!PAD.id) return; const all = padLayouts(); all[PAD.id] = { ...PAD.buttons }; keep("pads", all); }
  function padUse(id) { const k = padLayouts()[id]; PAD.buttons = { ...(id === TOUCH_ID ? TOUCH_USUAL : PAD_USUAL), ...(k && typeof k === "object" ? k : {}) }; PAD.id = id;
    delete PAD.buttons.carpet; delete PAD.buttons.items; delete PAD.buttons.jelly; }   // (0.0.152: the jellyfish is the ride button's, with ▼)   // (0.0.146: a layout from before the jellyfish, its button already some other action's: none)   // (a layout from 0.0.112 or 0.0.113: their 🧞 and 🎒 buttons are gone)
  function padTaught() {
    const G = PAD.teach.got, at = k => (Number.isInteger(G[k]) ? G[k] : -1);
    for (const [a, k] of Object.entries(PAD_FROM_TEACH)) PAD.buttons[a] = at(k);
    if (PAD.buttons.map >= 0 && PAD_ACTIONS.some(([a]) => a !== "map" && PAD.buttons[a] === PAD.buttons.map)) PAD.buttons.map = -1;
    PAD.teach = { done: true, line: `${PAD.name} (${PAD.mapping === "standard" ? "standard numbers" : "its own numbers"}): ` + PAD_TEACH.map(([k]) => `${k}=${at(k)}`).join(", ") };
    padKeepLayout();
  }
  function padLetGo() { for (const k in PAD.held) if (PAD.held[k]) S.keys[k] = false; PAD.held = {}; }
  const padOpen = () => !!(PAD.ui && PAD.ui.dlg.open);
  const pauser = () => { try { return P; } catch (e) { return null; } };   // (the pause is made further down; a poll may come first)
  function padPoll() {
    PAD.loop = 0;
    const real = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
    touchShow(TOUCH.want && !real, !real);   // (0.0.164: the controller on the screen, while no real one is connected)
    const g = real || (TOUCH.shown ? TOUCH.pad : null);
    if (TOUCH.shown) touchLabels();
    if (!g) { padLetGo(); PAD.name = ""; PAD.mapping = ""; PAD.down = new Set(); PAD.learn = null; padSync(); return; }
    const other = (g.id || "") !== PAD.id || !PAD.name;
    if (other) { padLetGo(); padUse(g.id || ""); }
    PAD.name = (g.id || "").replace(/\s*\(.*$/, "").trim() || "a game controller"; PAD.mapping = g.mapping || "";
    if (other) padSync();
    const now = new Set(); g.buttons.forEach((b, i) => { if (b && b.pressed) now.add(i); });
    const std = PAD.mapping === "standard", arrows = std ? [12, 13, 14, 15] : [];
    const fresh = [...now].filter(i => !PAD.down.has(i) && !arrows.includes(i));
    const lit = now.size !== PAD.down.size || fresh.length > 0;
    PAD.was12 = PAD.down.has(12); PAD.was13 = PAD.down.has(13); PAD.was14 = PAD.down.has(14); PAD.was15 = PAD.down.has(15);
    PAD.down = now;
    const PZ = pauser();
    if (PAD.learn && fresh.length) {   // 🎯: the next button pressed is this action's, and no other's
      for (const [a] of PAD_ACTIONS) if (PAD.buttons[a] === fresh[0]) PAD.buttons[a] = -1;
      PAD.buttons[PAD.learn] = fresh[0]; PAD.learn = null; padKeepLayout(); padSync();
    } else if (PAD.teach && !PAD.teach.done && fresh.length) {   // 🎓: each button pressed is the next one asked for
      PAD.teach.got[PAD_TEACH[PAD.teach.step][0]] = fresh[0]; if (++PAD.teach.step >= PAD_TEACH.length) padTaught(); padSync();
    } else if (ridePopOpen()) {   // (0.0.117: the ride screen open: ◀ ▶ ▲ choose (0.0.120: ▲, was ▼), as the combos do; the ride button, B or start shut it)
      padLetGo();
      const btn = a => (PAD.buttons[a] >= 0 ? PAD.buttons[a] : -2), sx = Math.abs(g.axes[0] || 0) > 0.5 ? Math.sign(g.axes[0]) : 0, sy = Math.abs(g.axes[1] || 0) > 0.5 ? Math.sign(g.axes[1]) : 0;
      const left = (std && now.has(14) && !PAD.was14) || (sx < 0 && PAD.lastSx >= 0), right = (std && now.has(15) && !PAD.was15) || (sx > 0 && PAD.lastSx <= 0), up = (std && now.has(12) && !PAD.was12) || (sy < 0 && (PAD.lastSy || 0) >= 0);
      PAD.lastSx = sx; PAD.lastSy = sy;
      if (left) ridePick("clover"); else if (right) ridePick("carpet"); else if (up) ridePick("tail");
      else if (fresh.includes(btn("ride")) || fresh.includes(btn("jump")) || fresh.includes(btn("pause"))) ridePop(false);
    } else if (padOpen() || S.asking || S.menu || BOT.on) { padLetGo(); if (lit) padSync(); }
    else {
      const btn = a => (PAD.buttons[a] >= 0 ? PAD.buttons[a] : -2), hit = a => fresh.includes(btn(a));
      if (PZ && PZ.paused()) { padLetGo(); if (hit("pause")) PZ.set(false); else if (hit("listen") && S.note) readNote(); }
      else {
        const stick = v => (Math.abs(v || 0) > 0.5 ? Math.sign(v) : 0), sx = stick(g.axes[0]), sy = stick(g.axes[1]);
        const want = { left: (std && now.has(14)) || sx < 0, right: (std && now.has(15)) || sx > 0, up: (std && now.has(12)) || sy < 0 || now.has(btn("jump")),
                       down: (std && now.has(13)) || sy > 0, dig: now.has(btn("dig")), dash: now.has(btn("dash")) };
        for (const k in want) if (want[k] !== !!PAD.held[k]) { PAD.held[k] = want[k]; if (want[k] && k === "up" && !S.keys.up) S.jumpQueued = true; S.keys[k] = want[k]; }
        if (hit("build")) buildHere();
        if (hit("ride")) mountToggle();
        if (hit("listen")) listen();
        if (hit("map")) toggleMap();
        if (hit("pause") && PZ) { padLetGo(); PZ.set(true); }
      }
    }
    PAD.loop = requestAnimationFrame(padPoll);
  }
  const padStart = () => { if (!PAD.loop) PAD.loop = requestAnimationFrame(padPoll); };
  addEventListener("gamepadconnected", padStart);
  addEventListener("gamepaddisconnected", padStart);
  if (navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) padStart();
  // the 🎮 dialog: whether a controller is there, 🎓 teach, and each action with its button (lit while held) and 🎯 set
  function padDialog() {
    const mk = (tag, attrs, kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) if (k === "on") e.addEventListener("click", v); else e.setAttribute(k, v);
      for (const c of [].concat(kids || [])) e.append(c); return e; };
    const dlg = mk("dialog", { class: "gw-ask gw-pad-ask", "aria-labelledby": "pad-q" });
    const status = mk("p", { class: "gw-pad-status" });
    const how = mk("p", { class: "muted" }, "Its arrows, or its stick, run, jump and climb as the arrow keys do. To change a button: 🎯 set, then press the button you want.");
    const teach = mk("button", { type: "button", on: () => { PAD.learn = null; PAD.teach = { step: 0, got: {} }; padSync(); } }, "🎓 teach me your controller");
    const askText = mk("span", { class: "gw-pad-asking" });
    const skip = mk("button", { type: "button", on: () => { if (PAD.teach && !PAD.teach.done) { if (++PAD.teach.step >= PAD_TEACH.length) padTaught(); padSync(); } } }, "skip: it has none");
    const stop = mk("button", { type: "button", on: () => { PAD.teach = null; padSync(); } }, "stop");
    const ask = mk("p", { class: "gw-pad-teach" }, [askText, skip, stop]);
    const line = mk("input", { type: "text", readonly: "", class: "gw-pad-line" }); line.addEventListener("focus", () => line.select());
    const copy = mk("button", { type: "button", on: () => { line.select(); try { navigator.clipboard.writeText(line.value).then(() => { copy.textContent = "📋 copied"; }, () => document.execCommand("copy")); } catch (e) { document.execCommand("copy"); } } }, "📋 copy");
    const done = mk("p", { class: "gw-pad-teach" }, [line, copy]);
    const rows = PAD_ACTIONS.map(([a, name]) => { const which = mk("span", { class: "gw-pad-which" }), set = mk("button", { type: "button", on: () => { PAD.teach = null; PAD.learn = PAD.learn === a ? null : a; padSync(); } }, "🎯 set");
      return [a, which, set, mk("div", { class: "gw-pad-row" }, [mk("span", {}, name), which, set])]; });
    const heldNow = mk("p", { class: "muted gw-pad-held" });
    const usual = mk("button", { type: "button", on: () => { PAD.learn = null; PAD.teach = null; PAD.buttons = { ...(PAD.id === TOUCH_ID ? TOUCH_USUAL : PAD_USUAL) }; padKeepLayout(); padSync(); } }, "↺ the usual buttons");
    const after = () => { PAD.learn = null; if (PAD.teach && !PAD.teach.done) PAD.teach = null; S.asking = false; };   // (Done, Escape, or the close event: each, as one may not come)
    const close = mk("button", { type: "button", class: "gw-ask-yes", on: () => { dlg.close(); after(); } }, "Done");
    dlg.append(mk("p", { id: "pad-q", class: "gw-ask-q" }, "🎮 Game controller"), status, how, teach, ask, done, mk("div", { class: "gw-pad-rows" }, rows.map(r => r[3])), heldNow,
               mk("div", { class: "gw-ask-buttons" }, [usual, close]));
    dlg.addEventListener("keydown", e => e.stopPropagation());   // (its keys are its own: not the gnome's, nor the pause's)
    dlg.addEventListener("cancel", after); dlg.addEventListener("close", after);
    document.body.append(dlg);
    PAD.ui = { dlg, sync() {
      status.textContent = PAD.name ? `🎮 ${PAD.name}: ready${PAD.mapping === "standard" ? "." : ". Its buttons are numbered its own way: 🎓 teach it, or 🎯 set the ones not where you want them."}`
                                    : "🎮 No game controller yet: plug one in (USB) or pair it, then press one of its buttons.";
      const teaching = !!PAD.teach && !PAD.teach.done;
      teach.hidden = !PAD.name || teaching; ask.hidden = !teaching; done.hidden = !(PAD.teach && PAD.teach.done);
      if (teaching) askText.textContent = `🎓 ${PAD.teach.step + 1} of ${PAD_TEACH.length}: press ${PAD_TEACH[PAD.teach.step][1]} `;
      if (PAD.teach && PAD.teach.done) line.value = PAD.teach.line;
      for (const [a, which, set, row] of rows) { const i = PAD.buttons[a];
        which.textContent = PAD.learn === a ? "press a button…" : padButtonName(i); set.setAttribute("aria-pressed", String(PAD.learn === a)); set.disabled = !PAD.name;
        row.classList.toggle("down", i >= 0 && PAD.down.has(i)); }
      heldNow.textContent = PAD.name ? "held now: " + ([...PAD.down].map(padButtonName).join(", ") || "nothing") : "";
    } };
  }
  function padSync() { if (padOpen()) PAD.ui.sync(); }
  { const b = $("pad"); if (b) b.addEventListener("click", () => { if (!PAD.ui) padDialog(); for (const k in S.keys) S.keys[k] = false; padLetGo();
      S.asking = true; PAD.ui.dlg.showModal(); PAD.ui.sync(); padStart(); b.blur(); }); }
  function toggleMap() { S.map = !S.map; keep("map", S.map); $("map").setAttribute("aria-pressed", String(S.map)); }
  $("map").setAttribute("aria-pressed", String(S.map));
  $("map").addEventListener("click", () => { toggleMap(); $("map").blur(); });
  // (0.0.95, Matthew: "let's add a gnome picker") who you play: each button a little picture of its gnome, drawn as the game
  // draws them; the choice kept for the next visit
  function heroPicker() {
    const box = document.getElementById("heroes"); if (!box) return;
    for (const b of box.querySelectorAll("button[data-hero]")) { const who = b.dataset.hero, pc = b.querySelector("canvas");
      if (pc) { const g2 = pc.getContext("2d"); g2.clearRect(0, 0, pc.width, pc.height); gnome(g2, pc.width / 2, pc.height * 0.64, pc.height * 0.46, 2, true, false, 0, false, false, true, false, null, who); }
      b.setAttribute("aria-checked", String(who === S.hero));
      b.onclick = () => { if (!HEROES[who]) return; S.hero = who; keep("hero", who); for (const o of box.querySelectorAll("button[data-hero]")) o.setAttribute("aria-checked", String(o === b));
        S.banner = { text: `You are ${HEROES[who].name.toLowerCase()}`, t: performance.now() }; b.blur(); }; }
  }
  if (!HEROES[S.hero]) S.hero = "dad";
  heroPicker();
  // (0.0.137; Matthew: "when we are 'building the rules', post reload from an update, we should have something on the game
  // screen, turning (the 4 gnome heads rotating, each sticking out in a different direction?)") While Hazel loads and the rules
  // build, the four gnomes' heads on a wheel over the game, each looking out its own way, turning (world.css). The build holds
  // the page's thread for seconds, so nothing the page drew could move then: the wheel turns by a CSS animation, which the
  // browser runs apart from the page, and a build waits a frame or two after the wheel is shown, so it is turning when the page
  // stops. Each head is the game's own gnome, drawn front on, its head (cap to beard: 37 units of dad's 40-unit frame, a smaller
  // gnome scaled about its feet) filling a round portrait
  function buildHeads() {
    for (const pc of document.querySelectorAll("#building canvas[data-head]")) {
      const who = pc.dataset.head, sz = (HEROES[who] || HEROES.dad).size, c = pc.getContext("2d"), W = pc.width, R = W / 2;
      const u = W * 0.8 * 40 / (37 * sz), yc = 19 + (-16 - 19) * sz;
      c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(R, R, R - 2, 0, 7); c.fillStyle = "#e0f2fe"; c.fill(); c.clip();
      gnome(c, R, R - yc * u / 40, u, 2, true, false, 0, false, false, false, false, null, who);
      c.restore(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.beginPath(); c.arc(R, R, R - 2.5, 0, 7); c.stroke(); }
  }
  buildHeads();
  $("new").addEventListener("click", () => { const h = H(); if (!h) return; S.seed = 1 + Math.floor(Math.random() * 100000); keep("seed", S.seed); S.level = "1"; S.away = {}; build(h, S.seed); digButton(); keepWorld(); $("new").blur(); });

  // ---- (0.0.101; Matthew, 2026-11-24: "M wants a save/load feature, so that the game world state is preserved in a file"; "and
  // water state"; "choice of gnome family member as main char"; "position in the game world, and game world state for weather")
  // 💾 Save writes the world as it is to a file: its seed (from which Hazel's plan makes it all again), and all that play has
  // changed since: every tile (dug, built on, a gem taken, a slope cut) with its water, the roots grown, the rivers as high as
  // their dams hold them, the boulders and stones fallen, the trees the beavers felled and the logs cut from them, the beavers,
  // the things found, the hearts taken, what each villager has said, the gnome (who it is, where, its hearts, its gear) and the weather (the wind,
  // its gusts, the rain and when it comes next). 📂 Load makes the world from its seed again, then puts all that back. The birds,
  // frogs, insects and squirrels, the villagers' strolls and the dust and smoke start afresh. The tiles go packed (gzip, then
  // base64) where the browser can pack them: a world's tiles are 0.7 MB as they are.
  const SAVE_KIND = "hazeljs-examples/gnome-world", SAVE_V = 8;   // (8, 0.0.140: the level, the other levels as left, the rainbow points)   // (7, 0.0.123: one carrot on the ground, not three; 2, 0.0.102: the bigger world, Clover, the carrots; 3, 0.0.106: the magic carpet; 4, 0.0.109: the running shoes; 5, 0.0.114: the swim flippers and the super climbing gear; 6, 0.0.116: the cat tail)
  const TILES = [mat, bg, fix, gem, stone, shape, root, top, wat];
  const bytesOf = A => new Uint8Array(A.buffer, A.byteOffset, A.byteLength);
  const TILE_BYTES = TILES.reduce((n, A) => n + A.byteLength, 0);
  function tileBytes() { const out = new Uint8Array(TILE_BYTES); let o = 0; for (const A of TILES) { out.set(bytesOf(A), o); o += A.byteLength; } return out; }
  function setTileBytes(u8) { let o = 0; for (const A of TILES) { bytesOf(A).set(u8.subarray(o, o + A.byteLength)); o += A.byteLength; } wakeAll(); }
  const b64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => { const t = atob(s), u8 = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u8[i] = t.charCodeAt(i); return u8; };
  const squeeze = async (u8, how) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(how)).arrayBuffer());
  const plain = v => v === undefined ? null : JSON.parse(JSON.stringify(v, (k, x) => typeof x === "bigint" ? Number(x) : x));
  // (how many of each thing the plan made: a save fits only a world planned the same)
  const shapeOf = () => ({ rivers: S.rivers.length, trees: S.trees.length, items: S.items.length, hearts: (S.heartItems || []).length, dams: S.dams.length, beavers: S.beavers.length, villagers: S.villagers.length, roots: S.rootPlan.length });
  function snapshot() {
    return { kind: SAVE_KIND, v: SAVE_V, seed: S.seed, hero: S.hero, shape: shapeOf(), frame: S.frame, rand: seedRand, damAt: S.damAt,
      gnome: plain(S.g), hearts: S.hearts, found: S.found || 0, gemTotal: S.gemTotal || 0,
      weather: plain({ wind: S.wind || null, windNow: S.windNow, rain: S.rain, rainAt: S.rainAt, leaves: S.leaves }),
      works: [...S.works], items: S.items.map(it => it.taken ? 1 : 0), heartItems: (S.heartItems || []).map(hh => hh.taken ? 1 : 0),
      trees: S.trees.map(t => plain({ alive: t.alive, grow: t.grow, fallAt: t.fallAt, fallDir: t.fallDir || null, regrow: t.regrow })),
      fallen: S.fallen.map(f => ({ tree: S.trees.indexOf(f.t), k: f.k })), piles: plain(S.piles), dams: S.dams.map(d => d.logs),
      beavers: S.beavers.map(B => plain({ b: B.b, px: B.px, py: B.py })), boulders: plain(S.boulders), pebbles: plain(S.pebbles),
      villagers: S.villagers.map(v => ({ n: v.n, nextAt: v.nextAt })), roots: S.rootPlan.flatMap((t, k) => t.done ? [k] : []),
      ride: plain(S.ride), mount: plain(S.mount), carrots: S.carrots || 0,
      carpet: { have: !!(S.carpet && S.carpet.have), on: !!(S.carpet && S.carpet.on), face: S.carpet ? S.carpet.face : 1 },
      jelly: { have: !!(S.jelly && S.jelly.have), on: !!(S.jelly && S.jelly.on), face: S.jelly && S.jelly.face < 0 ? -1 : 1 },   // (0.0.146; 0.0.152: had)
      tail: { have: !!(S.tail && S.tail.have), on: !!(S.tail && S.tail.on) },
      ...(S.rules === "plain" ? { rules: "plain" } : {}),
      level: S.level, levelV: (levelOf(S.level) || {}).v | 0, away: S.away, points: S.points | 0, rainbows: (S.rainbows || []).map(R => [R.gone ? 1 : 0, R.back | 0]),
      coins: (S.coins || []).map(C => (C.taken ? 1 : 0)).join(""),   // (0.0.147)   // (0.0.140)   // (0.0.133: ⚡, kept in the save once chosen)
      tiles: tileBytes() };
  }
  async function saveText(snap) { return JSON.stringify(await packSave(snap)); }
  async function packSave(snap) {
    const gz = typeof CompressionStream === "function", packed = gz ? await squeeze(snap.tiles, new CompressionStream("gzip")) : snap.tiles;
    const away = {}; for (const [k, a] of Object.entries(snap.away || {})) away[k] = await packSave({ ...a, away: {} });   // (0.0.140: each other level, a save of its own inside)
    return { ...snap, away, page: "0.0.109", saved: new Date().toISOString(), tiles: { gzip: gz, bytes: snap.tiles.length, data: b64(packed) } };
  }
  async function readSave(text) {
    let d; try { d = typeof text === "string" ? JSON.parse(text) : text; } catch (e) { d = null; }
    if (!d || d.kind !== SAVE_KIND || !d.tiles) throw new Error("it is not a Gnome world save");
    if (!(d.v <= SAVE_V)) throw new Error("a newer Gnome world saved it: reload this page for the newest");
    const packed = unb64(d.tiles.data);
    if (d.tiles.gzip && typeof DecompressionStream !== "function") throw new Error("this browser cannot unpack it");
    const raw = d.tiles.gzip ? await squeeze(packed, new DecompressionStream("gzip")) : packed;
    if (raw.length !== d.tiles.bytes || raw.length !== TILE_BYTES) throw new Error("its world is not the size of this one");
    const away = {}; for (const [k, a] of Object.entries(d.away || {})) away[k] = await readSave(a);   // (0.0.140)
    return { ...d, tiles: raw, away };
  }
  // (the world made again from the save's seed, then all that play changed put back; a save that does not fit, and the world
  // as it was is put back instead)
  function restore(h, d) {
    // (0.0.147) a save made in an earlier shape of a level placed by hand (levels.json's v): its tiles and things are that shape's,
    // so the level starts fresh, as on coming to it through the vortex, from the first level as the save left it
    { const LVd = d && d.level && String(d.level) !== "1" ? levelOf(d.level) : null;
      if (LVd && (LVd.v | 0) !== (d.levelV | 0) && d.away && d.away["1"] && !d.staleDone) {
        const away = { ...d.away }; delete away["1"]; delete away[String(d.level)];
        restore(h, { ...d.away["1"], level: "1", away, staleDone: true, hearts: d.hearts, points: d.points });
        travel(String(d.level)); return; } }
    S.frame = d.frame; S.seed = d.seed; S.level = levelOf(d.level) ? String(d.level) : "1"; build(h, S.seed);   // (0.0.140: the level the save was in)
    S.away = d.away || {}; S.points = d.points | 0; digButton();
    if (Array.isArray(d.rainbows)) d.rainbows.forEach(([gone, back], k) => { const R = S.rainbows[k]; if (R) { R.gone = !!gone; R.back = back | 0; } });
    if (typeof d.coins === "string" && d.coins.length === (S.coins || []).length) S.coins.forEach((C, k) => { C.taken = d.coins[k] === "1"; });   // (0.0.147)
    // (0.0.133 to 0.0.220 a save made with ⚡ on turned the plain rules on; since 0.0.221 the balance switch alone decides them)
    // (0.0.123: a save from before, v 6 or less, has the garden's three carrots, one after another, the first of Clover's things:
    // the one carrot now in the first one's place, the other two dropped)
    if ((d.v | 0) < 7 && Array.isArray(d.items)) { const k0 = S.items.findIndex(it => it.kind === "carrot");
      if (k0 >= 0) d = { ...d, items: [...d.items.slice(0, k0 + 1), ...d.items.slice(k0 + 3)], shape: { ...d.shape, items: d.shape.items - 2 } }; }
    // (a save from before the magic carpet, 0.0.106, or the running shoes, 0.0.109, has a thing or two fewer: those, the last, lie
    // where they were put)
    const have = shapeOf(), older = k => k === "items" && d.shape.items < have.items && S.items.slice(d.shape.items).every(it => it.kind === "carpet" || it.kind === "shoes" || it.kind === "flippers" || it.kind === "climber" || it.kind === "tail" || it.kind === "finder");
    for (const k in d.shape) if (d.shape[k] !== have[k] && !older(k)) throw new Error("its world was planned by other rules (were they edited?)");
    for (const k of d.roots) { const t = S.rootPlan[k]; if (t && !t.done) { t.done = true; if (h.roots && S.built.compiled) rootSet(h, t, false); } }
    setTileBytes(d.tiles);
    seedRand = d.rand; S.damAt = d.damAt;
    const w = d.weather; S.wind = w.wind ? { ...w.wind } : undefined; S.windNow = w.windNow; S.rain = w.rain; S.rainAt = w.rainAt; S.leaves = (w.leaves || []).map(l => ({ ...l }));
    S.g = Object.fromEntries(Object.entries(d.gnome).map(([k, v]) => (k === "shoes" ? ["kit", v ? KIT.shoes : 0] : [k, v]))); if (S.g.kit === undefined) S.g.kit = 0;   /* (0.0.111: a save from before the shoes; the gnome's fields in their saved order, so a save loaded and saved again is the same file. 0.0.114: a save from 0.0.109 to 0.0.113 has the shoes as a field of their own: the kit, in its place) */ S.hearts = d.hearts > 0 ? d.hearts : 5; S.faintAt = 0; S.found = d.found; S.gemTotal = d.gemTotal;
    S.works = new Map(d.works);
    d.items.forEach((t, k) => { S.items[k].taken = !!t; });
    // (0.0.138: a save from before, both diggers taken, kept only the better one: both now)
    if ((S.g.tool | 0) < 3 && S.items.some(it => it.kind === "good" && it.taken) && S.items.some(it => it.kind === "super" && it.taken)) S.g = { ...S.g, tool: 3 };
    (d.heartItems || []).forEach((t, k) => { S.heartItems[k].taken = !!t; });
    d.trees.forEach(({ fallDir, ...t }, k) => { Object.assign(S.trees[k], t); if (fallDir != null) S.trees[k].fallDir = fallDir; });
    // (0.0.212) the piles and the fallen trees back onto their trees: a dead tree not lying is cut through; a pile's logs on the tree
    // where it lies (a save from before 0.0.212 may have two piles by one tree: their logs add up)
    treePieces();
    for (const t of S.trees) { treeFields(t); t.logs = 0; t.logsMax = 0; t.pileSeed = 0; t.cut = t.alive ? 0 : t.pieces; if (t.fl && t.fl.pic) dropCanvas(t.fl.pic.cv); t.fl = null; t.pile = null; }
    for (const f of d.fallen) { const t = S.trees[f.tree]; if (t) t.cut = f.k; }
    for (const p of d.piles) { const t = S.trees.find(t => t.x === p.x); if (t) { t.logs += p.n; t.logsMax = p.max; t.pileSeed = p.seed; } }
    fellView();
    d.dams.forEach((logs, k) => { const dm = S.dams[k]; dm.logs = logs; if (dm.river) setLevel(h, dm.river); });
    d.beavers.forEach((B, k) => Object.assign(S.beavers[k], { b: { ...B.b }, px: B.px, py: B.py }));
    S.boulders = d.boulders.map(b => ({ ...b })); S.pebbles = d.pebbles.map(p => ({ ...p, floor: p.floor ?? -1 }));
    d.villagers.forEach((v, k) => { S.villagers[k].n = v.n; S.villagers[k].nextAt = v.nextAt; });
    if (d.ride) S.ride = { ...d.ride, safe: d.ride.safe ? { ...d.ride.safe } : null }; if (d.mount) S.mount = { ...d.mount }; S.carrots = d.carrots || 0;
    S.carpet = { have: !!(d.carpet && d.carpet.have), on: !!(d.carpet && d.carpet.on), vx: 0, vy: 0, face: d.carpet && d.carpet.face < 0 ? -1 : 1, ph: 0, wisps: null };
    S.tail = { have: !!(d.tail && d.tail.have), on: !!(d.tail && d.tail.on), meter: 0, fly: 0, lift: 0, flut: 0, rep: 0 };   // (0.0.116; a save from before has none)
    S.jelly = { have: !!(d.jelly && d.jelly.have), on: !!(d.jelly && d.jelly.on && d.jelly.have), vx: 0, vy: 0, beat: 0, lean: 0, face: d.jelly && d.jelly.face < 0 ? -1 : 1, glowAt: -1e9, rings: [] };   // (0.0.146; a save from before: a gnome; 0.0.152: one from before 0.0.152 has none)
    if (HEROES[d.hero]) { S.hero = d.hero; keep("hero", S.hero); heroPicker(); }
    if (S.level === "1") keep("seed", S.seed);   // (0.0.140: the first level's seed, the one the page opens with)
    if (S.vortex) S.vortex.armed = false;
    rootChunks.clear(); S.minimapAt = -1e9; S.cam.set = false; S.party = null; S.confetti = []; S.talk = null; hushTalk(); S.parts = []; S.smoke = [];
  }
  // ---- 🧩 Load-merge (0.0.139; Matthew: "N has a save state from 12:40 and we want to load it with the current game world"; "he got
  // 333 / 333 gems, and all power ups, at the time. we want to retain that, but offer the new gems, and the new game world, overlaid
  // with the digging he's already done (including all gems)"; "Can we offer that as another load feature: 'load-merge'?"; "there's
  // now 336 gems. he wants to load-merge his state into the current game world, and get the new 3 gems"). A save from an older
  // version, into this version's world: the world made from the save's seed by today's rules (its caves, its gems, its trees,
  // dams and animals), then over it what the save's player did. Every tile the save shows dug (its background B_DUG, which only
  // digging gives) is dug here too, unless today's world has a building there; the gnome's ladders and timbers in it come too. A
  // gem of today's world counts as found where the save's tile is open and holds no gem: a gem not found would still be in the
  // save, so a gem today's world put where the save has ground (a new cave's, say) is new. The gems found stay as the save counts
  // them, and the total is those and the gems still in the ground. The gnome comes as it was (where it was, its hearts, what it
  // has), with the things it took: by their places in the save's list (things new since were put at its end), and by what the
  // gnome has, whatever the order. Clover, the carpet, the cat tail, the carrots and the hero too
  const TILE_NAMES = ["mat", "bg", "fix", "gem", "stone", "shape", "root", "top", "wat"];
  const savedTiles = u8 => { const o = {}; let off = 0; TILES.forEach((A, k) => { o[TILE_NAMES[k]] = new A.constructor(u8.slice(off, off + A.byteLength).buffer); off += A.byteLength; }); return o; };
  function mergeSave(h, d) {
    S.frame = 0; S.seed = d.seed; S.level = levelOf(d.level) ? String(d.level) : "1"; build(h, S.seed); S.away = {}; digButton();   // (0.0.140: the level the save was in)
    if ((d.v | 0) < 7 && Array.isArray(d.items)) { const k0 = S.items.findIndex(it => it.kind === "carrot");
      if (k0 >= 0) d = { ...d, items: [...d.items.slice(0, k0 + 1), ...d.items.slice(k0 + 3)] }; }
    const O = savedTiles(d.tiles); let dug = 0, found = 0;
    // the gems: as many of today's stay to be found as today's world has more than the save found (N: 333 found, today 336: 3);
    // which, those farthest from anything open in the save (what its player dug, or found in the open), since a newer version
    // may put a patch's gems a tile or two from where an older one did (0.0.127's caverns moved 203 of 336 so, in world 7); a
    // gem the save still holds, not found, stays
    const gi = []; for (let i = 0; i < NN; i++) if (gem[i]) gi.push(i);
    const leave = Math.max(0, gi.length - (d.found || 0));
    const far = i => { if (O.gem[i]) return 1e9; const c = i % WW, r = (i - c) / WW;
      for (let R = 0; R <= 12; R++) for (let dr = -R; dr <= R; dr++) for (let dc = -R; dc <= R; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== R) continue; const cc = c + dc, rr = r + dr;
        if (cc >= 0 && rr >= 0 && cc < WW && rr < WH && O.mat[rr * WW + cc] === AIR && !O.gem[rr * WW + cc]) return R; }
      return 13; };
    const ranked = gi.map(i => [far(i), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (const [, i] of ranked.slice(leave)) { gem[i] = 0; found++; }
    for (let i = 0; i < NN; i++) if (O.bg[i] === B_DUG && mat[i] >= 1 && mat[i] <= 7) { mat[i] = AIR; bg[i] = B_DUG; wat[i] = 0; shape[i] = 0; dug++; }
    for (let c = 0; c < WW; c++) top[c] = topOf(c);
    for (const [i, k] of d.works || []) if (bg[i] === B_DUG) S.works.set(i, k);
    S.g = Object.fromEntries(Object.entries(d.gnome).map(([k, v]) => (k === "shoes" ? ["kit", v ? KIT.shoes : 0] : [k, v]))); if (S.g.kit === undefined) S.g.kit = 0;
    S.hearts = d.hearts > 0 ? d.hearts : 5;
    const n = Math.min((d.items || []).length, S.items.length); for (let k = 0; k < n; k++) if (d.items[k]) S.items[k].taken = true;
    const g = S.g, tool = g.tool | 0, has = { gear: !!g.gear, climb: !!g.climbPack, shoes: kitHas(g, "shoes"), flippers: kitHas(g, "flippers"), climber: kitHas(g, "climber"),
      super: tool >= 2, good: (tool & 1) === 1, carpet: !!(d.carpet && d.carpet.have), tail: !!(d.tail && d.tail.have), jelly: !!(d.jelly && d.jelly.have) };
    for (const it of S.items) if (has[it.kind]) it.taken = true;
    if (tool < 3 && S.items.some(it => it.kind === "good" && it.taken) && S.items.some(it => it.kind === "super" && it.taken)) S.g = { ...S.g, tool: 3 };
    if (d.heartItems && d.heartItems.length === (S.heartItems || []).length) d.heartItems.forEach((t, k) => { S.heartItems[k].taken = !!t; });
    if (d.ride) S.ride = { ...d.ride, safe: null }; if (d.mount) S.mount = { ...d.mount }; S.carrots = d.carrots || 0;
    S.carpet = { have: !!(d.carpet && d.carpet.have), on: !!(d.carpet && d.carpet.on), vx: 0, vy: 0, face: d.carpet && d.carpet.face < 0 ? -1 : 1, ph: 0, wisps: null };
    S.tail = { have: !!(d.tail && d.tail.have), on: !!(d.tail && d.tail.on), meter: 0, fly: 0, lift: 0, flut: 0, rep: 0 };
    S.jelly = { have: !!(d.jelly && d.jelly.have), on: !!(d.jelly && d.jelly.on && d.jelly.have), vx: 0, vy: 0, beat: 0, lean: 0, face: d.jelly && d.jelly.face < 0 ? -1 : 1, glowAt: -1e9, rings: [] };   // (0.0.146; a save from before: a gnome; 0.0.152: one from before 0.0.152 has none)
    let left = 0; for (let i = 0; i < NN; i++) if (gem[i]) left++;
    S.found = d.found || 0; S.gemTotal = S.found + left;
    const newGems = ranked.slice(0, leave).map(([R, i]) => ({ c: i % WW, r: Math.floor(i / WW), far: R }));
    if (HEROES[d.hero]) { S.hero = d.hero; keep("hero", S.hero); heroPicker(); }
    keep("seed", S.seed); wakeAll();
    rootChunks.clear(); S.minimapAt = -1e9; S.cam.set = false; S.party = null; S.confetti = []; S.talk = null; hushTalk(); S.parts = []; S.smoke = [];
    return { dug, found, left, newGems, things: S.items.filter(it => it.taken).length, of: S.items.length };
  }
  async function mergeText(text, name) {
    const h = H(); if (!h || !S.g) throw new Error("the world is not made yet");
    const d = await readSave(text), back = snapshot(); let r;
    try { r = mergeSave(h, d); } catch (e) { restore(h, back); throw e; }
    stopBot(); keepWorld();
    S.banner = { text: `🧩 ${name || "The save"}, in today's world: 💎 ${S.found} found, ${r.left} new to find · ${r.dug} tiles dug · ${r.things} of ${r.of} things`, t: performance.now() };
    return r;
  }
  function stopBot() { BOT.on = false; $("run").setAttribute("aria-pressed", "false"); const d = $("digall"); if (d) d.setAttribute("aria-pressed", "false"); for (const k in S.keys) S.keys[k] = false; }
  const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
  async function saveFile() {
    if (!H() || !S.g) return;
    const snap = snapshot(), name = `gnome-world-${S.seed}-${stamp()}.json`;
    try { const url = URL.createObjectURL(new Blob([await saveText(snap)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      S.banner = { text: `💾 Saved: ${name}`, t: performance.now() }; }
    catch (e) { S.banner = { text: "💾 Could not save: " + (e && e.message || e), t: performance.now() }; console.error(e); }
  }
  async function loadText(text, name) {
    const h = H(); if (!h || !S.g) throw new Error("the world is not made yet");
    const d = await readSave(text), back = snapshot();
    try { restore(h, d); } catch (e) { restore(h, back); throw e; }
    stopBot(); S.banner = { text: `📂 Loaded ${name || "the saved world"}`, t: performance.now() }; keepWorld();
  }
  $("save").addEventListener("click", () => { saveFile(); $("save").blur(); });
  $("load").addEventListener("click", () => { $("load-file").click(); $("load").blur(); });
  { const b = $("merge"), f = $("merge-file"); if (b && f) { b.addEventListener("click", () => { f.click(); b.blur(); });
    f.addEventListener("change", async e => { const inp = e.target, file = inp.files && inp.files[0]; if (!file) return;
      try { const text = await file.text(); inp.value = ""; await mergeText(text, file.name); }
      catch (err) { inp.value = ""; S.banner = { text: "🧩 Could not merge it: " + (err && err.message || err), t: performance.now() }; console.error(err); } }); } }
  $("load-file").addEventListener("change", async e => { const inp = e.target, f = inp.files && inp.files[0]; if (!f) return;
    try { const text = await f.text(); inp.value = ""; await loadText(text, f.name); }
    catch (err) { inp.value = ""; S.banner = { text: "📂 Could not load it: " + (err && err.message || err), t: performance.now() }; console.error(err); } });
  // 🔄 Restart: this world again as it began, from its plan, after asking (Matthew: "let's also have a restart feature, with a
  // popup confirmation"); the world stands still while it asks
  function restartNow(h) { stopBot(); build(h, S.seed); S.banner = { text: "🔄 This world, as it began", t: performance.now() }; keepWorld(); }
  // ---- (0.0.138; Matthew: "when we reload to the next version, we should do the equiv of save and load -- currently, there's a
  // builtin reset to start state --- let's not do that by default. people can press the button for that.") The world is kept in
  // this browser as a save is (IndexedDB, the save file's own text): every ten seconds of play, when the page goes out of sight,
  // and before the 🆕 chip switches to the newer version (it waits for that); leaving the page, it tries once more, at once, but a
  // browser may drop a write begun as the page goes (the app's browser pane did), so a plain reload may lose the last seconds; and a page that opens finds it and loads it, as 📂 Load would, the
  // wheel of heads turning until it has. 🔄 Restart, 🌍 New world and 📂 Load keep what they made. A kept world that does not fit
  // the rules (they were edited, or a new version plans the world otherwise) is left, and the world begins as new, saying so.
  // The checks' pages (?test) neither keep nor find one, unless ?keep
  const KEEPS = !Q.has("test") || Q.has("keep");
  // (one handle to the browser's storage, opened once and kept, so that leaving the page can write at once)
  let keptHandle = null;
  const keptDb = () => keptHandle ? Promise.resolve(keptHandle) : new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error("this browser's storage did not answer")), 3000);
    try { const r = indexedDB.open("gnome-world", 1); r.onupgradeneeded = () => r.result.createObjectStore("kept");
      r.onsuccess = () => { clearTimeout(t); keptHandle = r.result; keptHandle.onversionchange = () => { keptHandle.close(); keptHandle = null; }; ok(keptHandle); };
      r.onerror = () => { clearTimeout(t); no(r.error); }; }
    catch (e) { clearTimeout(t); no(e); } });
  const keptDo = (mode, f) => keptDb().then(db => new Promise((ok, no) => {
    const tx = db.transaction("kept", mode), q = f(tx.objectStore("kept"));
    tx.oncomplete = () => ok(q && q.result); tx.onerror = tx.onabort = () => no(tx.error); }));
  // (a save asked for while one is being made is made again after it, from the world as it is then: one more at most)
  let keeping = null, keepNext = null;
  function keepWorld() {
    if (!KEEPS || !H() || !S.g || S.resuming) return Promise.resolve();
    if (keeping) return keepNext || (keepNext = keeping.then(() => { keepNext = null; return keepWorld(); }));
    keeping = saveText(snapshot()).then(text => keptDo("readwrite", st => st.put({ text, at: Date.now() }, "world")))
      .catch(e => console.warn("Gnome world: could not keep the world in this browser:", e)).finally(() => { keeping = null; });
    return keeping;
  }
  // (leaving the page, there is no time to pack the tiles: the save as it is, unpacked, written at once on the handle kept)
  function keepWorldNow() {
    if (!KEEPS || !keptHandle || !H() || !S.g || S.resuming) return;
    try { const raw = a => ({ ...a, away: Object.fromEntries(Object.entries(a.away || {}).map(([k, b]) => [k, raw({ ...b, away: {} })])), page: "0.0.138", saved: new Date().toISOString(), tiles: { gzip: false, bytes: a.tiles.length, data: b64(a.tiles) } });
      const text = JSON.stringify(raw(snapshot()));
      keptHandle.transaction("kept", "readwrite").objectStore("kept").put({ text, at: Date.now() }, "world"); }
    catch (e) { console.warn("Gnome world: could not keep the world in this browser:", e); }
  }
  async function resumeKept(h) {
    S.resuming = true;
    try {
      const k = await keptDo("readonly", st => st.get("world")); if (!k || !k.text) return;
      const d = await readSave(k.text), back = snapshot();
      try { restore(h, d); S.banner = { text: "↩️ Your world, as you left it (🔄 Restart begins it again)", t: performance.now() }; }
      catch (e) { restore(h, back); S.banner = { text: "🌍 Your world from before could not be carried over (" + (e && e.message || e) + "), so this one begins as new", t: performance.now() }; }
    } catch (e) { console.warn("Gnome world: no world kept in this browser:", e); }
    finally { S.resuming = false; building(false); }
  }
  if (KEEPS) {
    keptDb().catch(() => {});   // (the handle opened now, for leaving the page)
    setInterval(() => { if (document.visibilityState === "visible" && !S.asking) keepWorld(); }, 10000);   // (about 4 ms of the page's thread each, 0.0.138's laptop)
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") keepWorld(); });
    addEventListener("pagehide", keepWorldNow);
    window.HazelBeforeSwitch = () => keepWorld();   // (shared/offline.js waits for it, two seconds at most, before the 🆕 chip's switch)
  }
  function askRestart() {
    const h = H(); if (!h || !S.g || S.asking) return;
    const dlg = $("restart-ask"); for (const k in S.keys) S.keys[k] = false;
    if (!dlg || typeof dlg.showModal !== "function") { if (confirm("Restart this world? Everything dug, built and found in it goes back to how it began.")) restartNow(h); return; }
    S.asking = true; dlg.returnValue = "";
    dlg.addEventListener("close", () => { S.asking = false; if (dlg.returnValue === "yes") restartNow(h); }, { once: true });
    dlg.showModal();
  }
  { const dlg = $("restart-ask"); if (dlg) dlg.addEventListener("keydown", e => e.stopPropagation()); }   // (its keys are its own: not the gnome's, nor the pause's)
  $("restart").addEventListener("click", () => { $("restart").blur(); askRestart(); });
  // (for the test of a save and a load: the state read from the world itself, each part hashed, so that a part a save forgot shows)
  function digest() {
    const fnv = u8 => { let x = 0x811c9dc5; for (let i = 0; i < u8.length; i++) { x ^= u8[i]; x = Math.imul(x, 0x01000193); } return (x >>> 0).toString(16); };
    const arr = A => fnv(bytesOf(A)), js = v => fnv(new TextEncoder().encode(JSON.stringify(plain(v))));
    return { seed: S.seed, hero: S.hero, frame: S.frame, rand: seedRand, damAt: S.damAt, hearts: S.hearts, found: S.found || 0, gemTotal: S.gemTotal,
      ground: arr(mat), back: arr(bg), built: arr(fix), gems: arr(gem), stones: arr(stone), slopes: arr(shape), roots: arr(root), tops: arr(top), water: arr(wat),
      surface: arr(Int16Array.from(surf0)), treeMask: arr(treeMask), gnome: js(S.g), weather: js({ wind: S.wind || null, windNow: S.windNow, rain: S.rain, rainAt: S.rainAt, leaves: S.leaves }),
      rivers: js(S.rivers.map(R => R.level)), dams: js(S.dams.map(d => d.logs)), works: js([...S.works]), things: js(S.items.map(it => [it.kind, it.x, it.y, !!it.taken])), heartItems: js((S.heartItems || []).map(hh => [hh.x, hh.y, !!hh.taken])),
      trees: js(S.trees.map(t => [t.x, t.alive, t.grow, t.fallAt, t.fallDir || null, t.regrow])), fallen: js(S.fallen.map(f => [f.x, S.trees.indexOf(f.t), f.k, f.F.trunk, [...f.F.gone]])),
      piles: js(S.piles), beavers: js(S.beavers.map(B => [B.b, B.px, B.py])), boulders: js(S.boulders), pebbles: js(S.pebbles),
      villagers: js(S.villagers.map(v => [v.id, v.n, v.nextAt])),
      level: js({ level: S.level, points: S.points | 0, vortex: S.vortex ? [S.vortex.x, S.vortex.y, S.vortex.to] : null, rainbows: (S.rainbows || []).map(R => [R.x, R.y, !!R.gone, R.back | 0]), ...(S.coins && S.coins.length ? { coins: S.coins.map(C => (C.taken ? 1 : 0)).join("") } : {}),
        away: Object.entries(S.away || {}).map(([k, a]) => [k, a.seed, a.frame, fnv(a.tiles), a.items, a.gnome]) }), ride: js({ ride: S.ride, mount: S.mount, carrots: S.carrots || 0 }), tail: js({ have: !!(S.tail && S.tail.have), on: !!(S.tail && S.tail.on) }), carpet: js({ have: !!(S.carpet && S.carpet.have), on: !!(S.carpet && S.carpet.on), face: S.carpet ? S.carpet.face : 1 }), jelly: js({ have: !!(S.jelly && S.jelly.have), on: !!(S.jelly && S.jelly.on), face: S.jelly && S.jelly.face < 0 ? -1 : 1 }), rootsDone: js(S.rootPlan.map(t => t.done ? 1 : 0)), rootSets: S.rootSets.length + S.threadSets.length };
  }
  addEventListener("resize", () => draw());
  const P = window.HazelPause ? window.HazelPause.make({ into: $("gw-hud") || $("new").parentElement, over: $("world").parentElement,
    onChange: paused => { if (!SND) return; if (paused) SND.stop(); else if (SND.play) SND.play(musicNow()); else SND.tune(0); } }) : null;
  if (SND) {
    const sw = (id, get, set) => { const b = $(id); if (!b) return; b.setAttribute("aria-pressed", String(get()));
      b.addEventListener("click", () => { set(!get()); b.setAttribute("aria-pressed", String(get())); if (get()) SND.gesture(0); b.blur(); }); };
    if (SND.prefer) SND.prefer(MUSIC.land);
    sw("music", () => SND.musicOn, on => { SND.music(on); if (on) { if (SND.play) SND.play(musicNow()); else SND.tune(0); } });
    sw("sfx", () => SND.soundsOn, on => SND.sounds(on));
    if (window.HazelVolume) {
      window.HazelVolume.slider($("music"), { label: "Music volume", get: () => SND.volumeOf("music"), set: v => SND.setVolume("music", v), isOn: () => SND.musicOn });
      window.HazelVolume.slider($("sfx"), { label: "Sounds volume", get: () => SND.volumeOf("sfx"), set: v => SND.setVolume("sfx", v), isOn: () => SND.soundsOn, hear: () => SND.gem() });
    }
    for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, () => SND.gesture(0), true);
  } else for (const id of ["music", "sfx"]) { const b = $(id); if (b) b.hidden = true; }

  // ---- the rules: Hazel's library (with hazel-jit: the hazeljs branch's build; else npm's 0.0.16), the program built and,
  // where the library can, compiled; then the world made from its plan
  function drawStatus() {
    const st = $("status"), b = S.built;
    if (!window.Hazel && !(b && b.ok && b.aot)) { st.className = "status wait"; st.textContent = S.libFailed ? "Hazel did not load: check the connection, then reload." : "⏳ Loading Hazel, whose rules plan the world and move the gnome…"; return; }
    if (!b) { st.className = "status wait"; st.textContent = "⏳ Building the rules…"; return; }
    if (b.ok) { const ms = S.stepMs.length ? (S.stepMs.reduce((a, v) => a + v, 0) / S.stepMs.length).toFixed(3) : "…";
      const fly = S.flyMs && S.flyMs.length ? `; the carpet's step (${S.flyBy === "JS" ? "the page's JavaScript" : "Hazel's Fly.step"}) about ${(S.flyMs.reduce((a, v) => a + v, 0) / S.flyMs.length).toFixed(3)} ms` : "";
      if (S.rules === "plain" && window.WorldPlain) { st.className = "status ok"; st.textContent = `⚡ The game's rules in plain JavaScript (⚙️ Advanced), the world planned by Hazel's: the gnome's step about ${ms} ms.`; return; }
      if (b.aot) { st.className = "status ok"; st.textContent = `✓ Hazel's rules, compiled ahead of time by hazel-jit (${b.aot.at ? b.aot.at.slice(0, 10) : ""}, ${b.aot.lib || "a trial library"}), ready in ${b.ms.toFixed(0)} ms: the gnome's step about ${ms} ms${fly}.`; return; }
      st.className = "status ok"; st.textContent = b.compiled ? `✓ Hazel's rules, compiled by hazel-jit as the page loaded (${(b.ms / 1000).toFixed(1)} s, the hazeljs branch's build): the gnome's step about ${ms} ms${fly}.`
        : `✓ Hazel's rules, built by hazeljs ${S.lib === LIB_NPM ? "0.0.16" : ""} in ${(b.ms / 1000).toFixed(1)} s and interpreted${b.reason ? " (not compiled: " + b.reason + ")" : ""}: the gnome's step about ${ms} ms, so the world may go slowly.`; return; }
    st.className = "status no";
    st.textContent = "The rules have an error, so the world cannot be made: " + (b.threw || (b.errors || []).map(e => (e.module ? e.module + ": " : "") + String(e.message || e).replace(/\s+/g, " ")).join("; ") || "they did not build");
  }
  setInterval(() => { if (S.built && S.built.ok) drawStatus(); }, 3000);
  let L = null, timer = 0;
  const building = (on, say) => { const b = $("building"); if (b) b.hidden = !on; if (say) $("building-say").textContent = say; };
  // (two frames, so the wheel is turning before the build holds the page; or 120 ms, whichever is first: a tab out of sight gets
  // no frames, and its rules must build all the same. 0.0.137 waited for the frames alone, so a page opened behind another
  // built only once it was looked at)
  const buildSoon = then => { building(true, "🔨 Building the rules…"); let done = false; const go = () => { if (!done) { done = true; then(); } };
    requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 120); };
  // (0.0.144; ^ticket(890)) The rules kept as text. With a library that gives Hazel.jitProgramSaved (for now only the trial,
  // ?libat=trial/890-saved-program), a build is kept in this browser, its key the rules' own text; and on the next load the rules
  // are made from it at once, before the library has even loaded, so the statics, nearly all of a build (15 s the first time in
  // the browser pane), are not run again until the rules change. A call the kept converters cannot take goes the old way, which
  // builds then (it needs the library). ?nosaved: neither keeps nor uses them
  const SAVED_ON = !Q.has("nosaved");
  function keepRules(key, r) {
    if (!r || !r.saved || !r.value || (r.errors || []).length) return;
    const fns = Object.keys(r.value).filter(k => typeof r.value[k] === "function");
    if (!fns.every(k => r.saved.wrap && typeof r.saved.wrap[k] === "string")) return;   // (only a whole one: every function wrapped)
    // (the rules' fields that are data, not functions, World.styles: kept as the page has them, as the browser's storage keeps
    // plain data; the trial's saved wraps only the functions)
    const data = {}; for (const k of Object.keys(r.value)) if (typeof r.value[k] !== "function") data[k] = r.value[k];
    keptDo("readwrite", st => st.put({ key, saved: r.saved, data, build: window.Hazel.build, at: Date.now() }, "rules"))
      .catch(e => console.warn("Gnome world: could not keep the rules in this browser:", e));
  }
  function rulesFromSaved(saved, sp, data) {
    const R = (0, eval)("(" + saved.runtime + ")"), cv = new Function("$R", saved.js)(R), v = { ...(data || {}) };
    let full = null;
    const fullValue = () => { if (!full) { if (!window.Hazel) throw new Error("the kept rules could not take a call, and Hazel is not loaded yet"); full = window.Hazel.jitProgram(sp).value; } return full; };
    for (const k of Object.keys(saved.wrap)) v[k] = (0, eval)(saved.wrap[k])(cv[k], (...args) => fullValue()[k](...args));
    return v;
  }
  // (0.0.147; Matthew, 2026-11-27: "the jit has already been done, ahead of time, before loading on client machine") The rules
  // compiled ahead of time: a GitHub job (.github/workflows/world-aot.yml, node/world-aot.mjs) builds them once with a library
  // that can hand back the program as text (Hazel.jitProgramSaved, ^ticket(890)'s trial) and commits it as rules-aot.json, with
  // a hash of the very text it was built from (the page's spec: the preamble, each module as the page lists it, the tail). A
  // page whose rules are that text makes them from the file in a few milliseconds, as from rules this browser kept, and needs
  // no build; the library still loads, for the editors (an edit builds as ever) and for a call the saved program cannot take.
  // ?noaot: build as before
  const textHash = t => { let x = 0x811c9dc5; for (let i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 0x01000193); } return (x >>> 0).toString(16) + ":" + t.length; };
  // (2026-12-01; Matthew: "let's pre-JIT the 'most Hazel' option to speed up my reloads. It's worth the investment. Let's keep
  // that going forward too") Every Hazel part (the drawing's, the update's) compiled ahead of time, as the rules are: a GitHub job
  // (.github/workflows/parts-aot.yml, node/parts-aot.mjs) opens the page under 🌰 Most Hazel, takes each part's program as the page
  // builds it (WorldTest.jitSpecs), compiles each once with Hazel.jitProgramSaved and commits world/parts-aot.json: each program's
  // text by a hash of its spec. A part whose spec is in it is made from that text in milliseconds, with no library needed; one
  // that is not (a part changed since the job last ran) is compiled here as before. ?noaot: compile them all here
  const PAOT = { parts: null, runtime: null, R: null, lib: "", at: "", hits: 0, misses: 0 };
  const JIT_SPECS = {};   // (the specs this page built its parts from, by hash: for the job, under ?test)
  // (?noaotparts: the parts alone compiled here, the rules still from their file: the job takes the parts' programs so)
  if (!Q.has("noaot") && !Q.has("noaotparts") && !Q.has("libat") && !Q.has("interpreted"))
    PAOT.ready = fetch("parts-aot.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(A => {
      if (A && A.parts && A.runtime) { PAOT.parts = A.parts; PAOT.runtime = A.runtime; PAOT.lib = A.lib || ""; PAOT.at = A.at || ""; if (S.built && S.built.ok) drawPortsBuild(); } }).catch(() => {});
  function jitReady() { return !!(window.Hazel && window.Hazel.jitProgram) || !!PAOT.parts; }
  function jitPart(spec0) {
    // (a part whose program is one function, Wild.paint, made a record of one field, it: a saved program wraps a record's
    // functions for the page's values, but not a lone function; the part is handed back its function either way)
    const lone = !/^\s*\(/.test(spec0.tail), spec = lone ? { ...spec0, tail: "(it = " + spec0.tail + ")" } : spec0;
    const one = r => lone && r && r.value && typeof r.value === "object" ? { ...r, value: r.value.it } : r;
    return one(jitRecord(spec));
  }
  function jitRecord(spec) {
    const key = textHash(JSON.stringify(spec)); if (Q.has("test")) JIT_SPECS[key] = spec;
    const A = PAOT.parts && PAOT.parts[key];
    if (A) {
      try {
        if (!PAOT.R) PAOT.R = (0, eval)("(" + PAOT.runtime + ")");
        const cv = new Function("$R", A.js)(PAOT.R), v = { ...(A.data || {}) }; let full = null;
        const fullValue = () => { if (!full) { if (!window.Hazel) throw new Error("a part compiled ahead of time could not take a call, and Hazel is not loaded yet"); full = window.Hazel.jitProgram(spec).value; } return full; };
        for (const k of Object.keys(A.wrap)) v[k] = (0, eval)(A.wrap[k])(cv[k], (...args) => fullValue()[k](...args));
        PAOT.hits++; return { ok: true, compiled: true, value: v, errors: [], aot: true };
      } catch (e) { console.warn("Gnome world: a part compiled ahead of time did not run; compiling it here:", e); }
    }
    PAOT.misses++;
    if (!window.Hazel || !window.Hazel.jitProgram) throw new Error("Hazel is not loaded yet");
    return window.Hazel.jitProgram(spec);
  }
  async function useAotRules() {
    // (^ticket(909)) ?libat names a library to try: its own build of the rules, never the file another library compiled
    if (!L || Q.has("interpreted") || Q.has("noaot") || Q.has("libat")) return false;
    const sp = L.spec(PROGRAM, TAIL), key = JSON.stringify(sp), t0 = performance.now();
    let A; try { const r = await fetch("rules-aot.json", { cache: "no-cache" }); if (!r.ok) return false; A = await r.json(); } catch (e) { return false; }
    if (!A || !A.saved || A.key !== textHash(key)) { if (A && A.key) console.info("Gnome world: rules-aot.json is for other rules text; building them"); return false; }
    let v; try { v = rulesFromSaved(A.saved, sp, A.data); } catch (e) { console.warn("Gnome world: the rules compiled ahead of time did not run:", e); return false; }
    if (typeof v.step !== "function" || typeof v.plan !== "function") return false;
    S.built = { key, ok: true, compiled: true, reason: "", value: v, errors: [], threw: "", ms: performance.now() - t0, aot: A };
    S.stepMs = [];
    // (2026-12-01) the world's making in Hazel, when chosen, built first (a small part), so the first world is made by it too
    if (MKH.mode !== "js" && !MKH.fn && !MKH.building) { MKH.building = true; try { await PAOT.ready; const r = await makeBuild(); if (!r.ok) console.warn("Gnome world: the world's making in Hazel did not build: " + r.err); } catch (e) { console.warn(e); } MKH.building = false; }
    try { build(v, S.seed); } catch (e) { S.built = { ...S.built, ok: false, threw: "making the world: " + String(e && e.message || e) }; console.error(e); return false; }
    if (!resumed) { resumed = true; if (KEEPS) { building(true, "↩️ Bringing back your world…"); resumeKept(H()); } }
    drawStatus(); return true;
  }
  async function useSavedRules() {
    if (!SAVED_ON || !L || Q.has("interpreted") || (Q.has("test") && !Q.has("keep"))) return false;
    const sp = L.spec(PROGRAM, TAIL), key = JSON.stringify(sp), t0 = performance.now();
    let k; try { k = await keptDo("readonly", st => st.get("rules")); } catch (e) { return false; }
    if (!k || k.key !== key || !k.saved) return false;
    let v; try { v = rulesFromSaved(k.saved, sp, k.data); } catch (e) { console.warn("Gnome world: the kept rules did not run:", e); return false; }
    if (typeof v.step !== "function" || typeof v.plan !== "function" || !k.data) return false;   // (one kept before its data was: built again)
    S.built = { key, ok: true, compiled: true, reason: "", value: v, errors: [], threw: "", ms: performance.now() - t0, saved: k.build || true };
    S.stepMs = [];
    // (2026-12-01) the world's making in Hazel, when chosen, built first (a small part), so the first world is made by it too
    if (MKH.mode !== "js" && !MKH.fn && !MKH.building) { MKH.building = true; try { await PAOT.ready; const r = await makeBuild(); if (!r.ok) console.warn("Gnome world: the world's making in Hazel did not build: " + r.err); } catch (e) { console.warn(e); } MKH.building = false; }
    try { build(v, S.seed); } catch (e) { S.built = { ...S.built, ok: false, threw: "making the world: " + String(e && e.message || e) }; console.error(e); return false; }
    if (!resumed) { resumed = true; if (KEEPS) { building(true, "↩️ Bringing back your world…"); resumeKept(H()); } }
    drawPortsBuild();   // (the parts compiled ahead of time need no library: made now, if parts-aot.json has come)
    drawStatus(); return true;
  }
  let resumed = false;
  // (^ticket(908); 0.0.180) the drawing in Hazel, each part built when first chosen (Hazel/JS Balance, or ?sky= / ?ground=), by the
  // library the page loaded, once the rules are built; a part that does not build stays the page's JavaScript, and says so
  // (2026-12-01; Matthew: "when I chose 'most hazel' it says 'building the rules' for a long time --- why not use the JIT version
  // until this is ready?") The Hazel parts are built one at a time, the game running between them, each part its JavaScript until
  // its Hazel is built; 0.0.217 and before started all at once as the library came, and their compiling, half a second to a second
  // each, back to back, held the page for tens of seconds under the banner it showed last. The rules are not among them: compiled
  // ahead of time, they are ready in a fraction of a second
  const BQ = { q: [], running: false, done: 0, all: 0 };
  const PART_NAME = { sky: "the sky", ground: "the ground", walls: "the walls", tunnels: "the tunnels", surface: "the land's top", rooms: "the rooms", fixtures: "ladders and bridges", houses: "the houses", trees: "the trees and bushes", things: "the rooms' things", drift: "the world's drift", lodges: "the lodges", works: "the village's works", plants: "the rivers' plants", dark: "the dark", weather: "the weather", bits: "the bits", magic: "coins and rainbows", flowers: "the flowers", props: "mushrooms and piles", caves: "the caverns", wild: "frogs and bugs", birds: "the birds", critters: "squirrels and beavers", rabbits: "the rabbits", villagers: "the villagers", rides: "the carpet and jellyfish", gnome: "the gnome", gnomeSide: "the gnome from the side", wet: "the open water", pebbles: "the pebbles", boulders: "the boulders", cavesStep: "the caverns' life", drift: "the world's drift", takes: "the coins and rainbows taken", make: "the ground as the world is made" };
  const queued = f => new Promise((ok, no) => { BQ.all++; const name = PART_NAME[f.name.replace(/Build$/, "")] || f.name.replace(/Build$/, "");
    BQ.q.push(() => { bgStart("parts", `JIT-compiling the Hazel parts, ${BQ.done + 1} of ${BQ.all} (${name})`); return f().then(ok, no); }); pumpBQ(); });
  function pumpBQ() {
    if (BQ.running) return; const next = BQ.q.shift(); if (!next) { bgEnd("parts"); return; } BQ.running = true;
    setTimeout(() => next().catch(() => {}).finally(() => { BQ.running = false; BQ.done++; hazelPartsNote(); setTimeout(pumpBQ, 40); }), 0);
  }
  let partsProgress = null;   // (2026-12-01: the balance switch's pinwheel, told of each part built)
  const hazelPartsNote = () => { if (partsProgress) partsProgress(); const st = $("status"); if (!st || BQ.all === 0) return; let n = $("hazel-parts");
    if (!n) { n = document.createElement("p"); n.id = "hazel-parts"; n.className = "status"; st.after(n); }
    const left = BQ.all - BQ.done; n.textContent = left > 0 ? `🌰 Hazel parts: ${BQ.done} of ${BQ.all} built; until then, each its JavaScript` : `🌰 Hazel parts: all ${BQ.all} built`; };
  function drawPortsBuild() {
    if (!jitReady()) return;
    if (SKYH.mode !== "js" && !SKYH.fn && !SKYH.building) { SKYH.building = true; queued(skyBuild).then(r => { SKYH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the sky in Hazel did not build: " + r.err); }); }
    if (PRH.mode !== "js" && !PRH.fn && !PRH.building) { PRH.building = true; queued(propsBuild).then(r => { PRH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the mushrooms and piles in Hazel did not build: " + r.err); }); }
    if (CVH.mode !== "js" && !CVH.fn && !CVH.building) { CVH.building = true; queued(cavesBuild).then(r => { CVH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the caverns in Hazel did not build: " + r.err); }); }
    if (WDH.mode !== "js" && !WDH.fn && !WDH.building) { WDH.building = true; queued(wildBuild).then(r => { WDH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the frogs and bugs in Hazel did not build: " + r.err); }); }
    if (CSH.mode !== "js" && !CSH.fn && !CSH.building) { CSH.building = true; queued(cavesStepBuild).then(r => { CSH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the caverns' life in Hazel did not build: " + r.err); }); }   // (^ticket(920), 0.0.211)
    if (BOH.mode !== "js" && !BOH.fn && !BOH.building) { BOH.building = true; queued(bouldersBuild).then(r => { BOH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the boulders in Hazel did not build: " + r.err); }); }   // (^ticket(920), 0.0.210)
    if (PBH.mode !== "js" && !PBH.fn && !PBH.building) { PBH.building = true; queued(pebblesBuild).then(r => { PBH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the pebbles in Hazel did not build: " + r.err); }); }   // (^ticket(920), 0.0.209)
    if (KEYH.on && !KEYH.installed && !KEYH.building) { KEYH.building = true; keysInstall().then(r => { if (!r.ok) console.warn("Gnome world: the keys in Hazel (trial):", r.err); }); }   // (^ticket(922), trial: never cleared, so a failed install is not tried each frame)
    if (BDH.mode === "call" && !BDH.fnCall && !BDH.buildingCall) { BDH.buildingCall = true; queued(birdsCallBuild).then(r => { if (!r.ok) console.warn("Gnome world: the birds by Hazel's call (trial):", r.err); }); }   // (^ticket(919), trial: never cleared, so a failed build is not retried each frame)
    if (BDH.mode !== "js" && !BDH.fn && !BDH.building) { BDH.building = true; queued(birdsBuild).then(r => { BDH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the birds in Hazel did not build: " + r.err); }); }
    if (CRH.mode !== "js" && !CRH.fn && !CRH.building) { CRH.building = true; queued(crittersBuild).then(r => { CRH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the squirrels and beavers in Hazel did not build: " + r.err); }); }
    if (RBH.mode !== "js" && !RBH.fn && !RBH.building) { RBH.building = true; queued(rabbitsBuild).then(r => { RBH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the rabbits in Hazel did not build: " + r.err); }); }
    if (VLH.mode !== "js" && !VLH.fn && !VLH.building) { VLH.building = true; queued(villagersBuild).then(r => { VLH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the villagers in Hazel did not build: " + r.err); }); }
    if (RDH.mode !== "js" && !RDH.fn && !RDH.building) { RDH.building = true; queued(ridesBuild).then(r => { RDH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the carpet and jellyfish in Hazel did not build: " + r.err); }); }
    if (GNH.mode !== "js" && !GNH.fn && !GNH.building) { GNH.building = true; queued(gnomeBuild).then(r => { GNH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the gnome in Hazel did not build: " + r.err); }); }
    if (GNH.mode !== "js" && !GSH.fn && !GSH.building) { GSH.building = true; queued(gnomeSideBuild).then(r => { GSH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the gnome from the side in Hazel did not build: " + r.err); }); }
    if (FLH.mode !== "js" && !FLH.fn && !FLH.building) { FLH.building = true; queued(flowersBuild).then(r => { FLH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the flowers in Hazel did not build: " + r.err); }); }
    if (MGH.mode !== "js" && !MGH.fn && !MGH.building) { MGH.building = true; queued(magicBuild).then(r => { MGH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the magic in Hazel did not build: " + r.err); }); }
    if (BTH.mode !== "js" && !BTH.fn && !BTH.building) { BTH.building = true; queued(bitsBuild).then(r => { BTH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the bits in Hazel did not build: " + r.err); }); }
    if (WTH.mode !== "js" && !WTH.fn && !WTH.building) { WTH.building = true; queued(weatherBuild).then(r => { WTH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the weather in Hazel did not build: " + r.err); }); }
    if (DKH.mode !== "js" && !DKH.fn && !DKH.building) { DKH.building = true; queued(darkBuild).then(r => { DKH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the dark in Hazel did not build: " + r.err); }); }
    if (PLH.mode !== "js" && !PLH.fn && !PLH.building) { PLH.building = true; queued(plantsBuild).then(r => { PLH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the rivers' plants in Hazel did not build: " + r.err); }); }
    if (WKH.mode !== "js" && !WKH.fn && !WKH.building) { WKH.building = true; queued(worksBuild).then(r => { WKH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the village's works in Hazel did not build: " + r.err); }); }
    if (LDH.mode !== "js" && !LDH.fn && !LDH.building) { LDH.building = true; queued(lodgesBuild).then(r => { LDH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the lodges in Hazel did not build: " + r.err); }); }
    if (DFH.mode !== "js" && !DFH.fn && !DFH.building) { DFH.building = true; queued(driftBuild).then(r => { DFH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the drift in Hazel did not build: " + r.err); }); }
    if (TKH.mode !== "js" && !TKH.fn && !TKH.building) { TKH.building = true; queued(takesBuild).then(r => { TKH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the coins and rainbows taken in Hazel did not build: " + r.err); }); }
    if (MKH.mode !== "js" && !MKH.fn && !MKH.building) { MKH.building = true; queued(makeBuild).then(r => { MKH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the world's making in Hazel did not build: " + r.err); }); }
    if (ITH.mode !== "js" && !ITH.fn && !ITH.building) { ITH.building = true; queued(thingsBuild).then(r => { ITH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the things in Hazel did not build: " + r.err); }); }
    if (TRH.mode !== "js" && !TRH.fn && !TRH.building) { TRH.building = true; queued(treesBuild).then(r => { TRH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the trees in Hazel did not build: " + r.err); }); }
    if (HSH.mode !== "js" && !HSH.fn && !HSH.building) { HSH.building = true; queued(housesBuild).then(r => { HSH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the houses in Hazel did not build: " + r.err); }); }
    if (FXH.mode !== "js" && !FXH.fn && !FXH.building) { FXH.building = true; queued(fixturesBuild).then(r => { FXH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the fixtures in Hazel did not build: " + r.err); }); }
    if (RMH.mode !== "js" && !RMH.fn && !RMH.building) { RMH.building = true; queued(roomsBuild).then(r => { RMH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the rooms in Hazel did not build: " + r.err); }); }
    if (SFH.mode !== "js" && !SFH.fn && !SFH.building) { SFH.building = true; queued(surfaceBuild).then(r => { SFH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the surface in Hazel did not build: " + r.err); }); }
    if (TNH.mode !== "js" && !TNH.fn && !TNH.building) { TNH.building = true; queued(tunnelsBuild).then(r => { TNH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the tunnels in Hazel did not build: " + r.err); }); }
    if (WLH.mode !== "js" && !WLH.fn && !WLH.building) { WLH.building = true; queued(wallsBuild).then(r => { WLH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the walls in Hazel did not build: " + r.err); }); }
    if (WAH.mode !== "js" && !WAH.fn && !WAH.building) { WAH.building = true; queued(wetBuild).then(r => { WAH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the water in Hazel did not build: " + r.err); }); }
    if (GRH.mode !== "js" && !GRH.fn && !GRH.building) { GRH.building = true; queued(groundBuild).then(r => { GRH.building = false; drawPortsNote(); if (!r.ok) console.warn("Gnome world: the ground in Hazel did not build: " + r.err); }); }
  }
  function drawPortsNote() { const n = $("draw-ports-note"); if (!n) return; const say = (name, H) => H.mode === "js" ? "" : H.fn ? `${name} built in ${Math.round(H.ms)} ms. ` : H.err ? `${name} did not build (${H.err}), so it is the page's JavaScript. ` : `${name} is building… `;
    n.textContent = (say("Sky.hz", SKYH) + say("Ground.hz", GRH) + say("Walls.hz", WLH) + say("Tunnels.hz", TNH) + say("Surface.hz", SFH) + say("Rooms.hz", RMH) + say("Fixtures.hz", FXH) + say("Houses.hz", HSH) + say("Trees.hz", TRH) + say("Things.hz", ITH) + say("Lodges.hz", LDH) + say("Works.hz", WKH) + say("Plants.hz", PLH) + say("Dark.hz", DKH) + say("Weather.hz", WTH) + say("Bits.hz", BTH) + say("Magic.hz", MGH) + say("Flowers.hz", FLH) + say("Props.hz", PRH) + say("Caves.hz", CVH) + say("Wild.hz", WDH) + say("Birds.hz", BDH) + say("Critters.hz", CRH) + say("Rabbits.hz", RBH) + say("Villagers.hz", VLH) + say("Rides.hz", RDH) + say("Gnome.hz", GNH) + say("GnomeSide.hz", GSH) + say("OpenWater.hz", WAH)).trim() || "Each is built when first chosen, by the library the page loaded."; }
  function buildRules() { try { buildRulesNow(); } finally { if (!S.resuming) building(false); } }
  // (0.0.173) the water's action built by the library loaded (not yet loaded: tried again at the next step that wants it)
  function waterActBuild() {
    if (!window.Hazel || !L || typeof window.Hazel.jitProgram !== "function" || Q.has("interpreted")) return;
    const sp = L.spec(WATER_PROGRAM, WATER_TAIL); if (!sp) return;
    const t0 = performance.now(); let r, threw = "";
    try { r = window.Hazel.jitProgram(sp); } catch (e) { threw = String(e && e.message || e); r = { ok: false, errors: [] }; }
    const fn = r && r.value && typeof r.value.step === "function" ? r.value.step : null, errors = (r.errors || []).map(e => (e.module ? e.module + ": " : "") + String(e.message || e).replace(/\s+/g, " ")).slice(0, 5);
    WATER.built = { ok: !!fn && !errors.length && !threw, fn, compiled: !!r.compiled, reason: r.reason || "", errors, threw, ms: Math.round(performance.now() - t0), lib: S.lib || "" };
    waterNote();
  }
  function waterNote() { const n = $("water-act-note"); if (!n) return; const b = WATER.built;
    n.textContent = !b ? "WaterAct is built when it is first chosen, by the library the page loaded." : b.ok ? `WaterAct built${b.compiled ? " and compiled by hazel-jit" : ", interpreted"} in ${b.ms} ms.`
      : `WaterAct did not build (${b.threw || b.errors[0] || b.reason || "no step"}), so the water is the page's JavaScript.`; }
  function buildRulesNow() {
    if (!window.Hazel || !L) return;
    const sp = L.spec(PROGRAM, TAIL), key = JSON.stringify(sp);
    if (S.built && S.built.key === key && !(S.built.saved && !S.built.ok)) {
      // (0.0.145) kept rules made by another build of the library than the one now loaded: let go, so the next load builds
      // with this one and keeps that (built now, it would hold the game up for seconds)
      if (S.built.saved && typeof S.built.saved === "string" && window.Hazel.build && S.built.saved !== window.Hazel.build)
        keptDo("readwrite", st => st.delete("rules")).catch(() => {});
      // (0.0.197) the library now loaded: build the parts of the drawing this device keeps in Hazel. With the rules compiled ahead of
      // time, this is the first moment it can, and they were never built after a reload: the drawing stayed the JavaScript
      if (S.built.ok) drawPortsBuild();
      if (!S.resuming) building(false);   // (2026-12-01: the rules are ready; the Hazel parts build behind the game, one at a time)
      return;
    }
    bgStart("rules", "JIT-compiling the rules");
    try { return buildRulesWork(sp, key); } finally { bgEnd("rules"); }
  }
  function buildRulesWork(sp, key) {
    const t0 = performance.now(); let r, threw = "";
    const jit = typeof window.Hazel.jitProgram === "function" && !Q.has("interpreted");
    const keepIt = jit && SAVED_ON && typeof window.Hazel.jitProgramSaved === "function";
    try { r = keepIt ? window.Hazel.jitProgramSaved(sp) : jit ? window.Hazel.jitProgram(sp) : window.Hazel.runProgram(sp); } catch (e) { threw = String(e && e.message || e); r = { ok: false, errors: [] }; }
    if (keepIt) keepRules(key, r);
    const v = r.value && typeof r.value === "object" ? r.value : null;
    S.built = { key, ok: !!v && typeof v.step === "function" && typeof v.plan === "function" && !(r.errors || []).length, compiled: !!r.compiled, reason: r.reason || "", value: v, errors: r.errors || [], threw, ms: performance.now() - t0 };
    S.stepMs = [];
    if (S.built.ok) { try { build(v, S.seed); } catch (e) { S.built = { ...S.built, ok: false, threw: "making the world: " + String(e && e.message || e) }; console.error(e); } }
    // (0.0.138: the first time the rules are built, the world this browser kept, if it kept one)
    if (S.built.ok && !resumed) { resumed = true; if (KEEPS) { building(true, "↩️ Bringing back your world…"); resumeKept(H()); } }
    if (S.built.ok) drawPortsBuild();
    drawStatus();
  }
  const DRAW_MODULES = [["Sky", "the sky: its gradient, sun, clouds and far hills"], ["Ground", "the ground's tiles"], ["OpenWater", "the open water"], ["Walls", "the walls behind open tiles"],
    ["Tunnels", "the tunnels"], ["Surface", "the land's top"], ["Rooms", "the rooms"], ["Fixtures", "ladders, platforms, bridges"], ["Lodges", "the beavers' lodges and dams"], ["Works", "the village's works"],
    ["Plants", "the rivers' plants and lilies"], ["Dark", "the dark"], ["Weather", "rain and falling leaves"], ["Bits", "boulders, hearts, bits flying"], ["Magic", "coins and rainbows"], ["Flowers", "the flowers"],
    ["Props", "mushrooms and piles of logs"], ["Caves", "the caverns, bats and fish"], ["Wild", "frogs and bugs"], ["Birds", "the birds, and the flocks in the sky"], ["Critters", "squirrels and beavers"],
    ["Rabbits", "the rabbits, and Clover"], ["Villagers", "the villagers"], ["Rides", "the magic carpet and the jellyfish"], ["Gnome", "the gnome, facing us"], ["GnomeSide", "the gnome from the side"]];
  const STEP_MODULES = [["Pebbles", "the pebbles: falling, landing, lying still"], ["Boulders", "the boulders: wobbling, falling, landing"], ["Caves", "the caverns' life: the bats and the fish"]];
  async function codeListings() {
    const sec = document.querySelector("section.oracle-code"); if (!sec || sec.querySelector('pre[data-program="draw"]')) return;
    const group = async (prog, dir, title, words, mods) => {
      const [pre, ...texts] = await Promise.all([text(dir + "/preamble.hz"), ...mods.map(([m]) => text(`${dir}/${m}.hz`))]);
      const head = document.createElement("div"); head.className = "gw-code-head gw-code-more"; head.innerHTML = `<b>${title}</b>`;
      const p = document.createElement("p"); p.className = "muted"; p.textContent = words;
      const pp = document.createElement("pre"); pp.className = "code hazel"; pp.dataset.program = prog; pp.textContent = pre;
      sec.append(head, p, pp);
      mods.forEach(([m, what], i) => { const ed = document.createElement("div"); ed.className = "ed";
        ed.innerHTML = `<div class="ed-head"><b>${m}</b> <span class="muted"></span></div>`; ed.querySelector(".muted").textContent = what;
        const pm = document.createElement("pre"); pm.className = "code hazel"; pm.dataset.program = prog; pm.dataset.module = m; pm.textContent = texts[i]; ed.append(pm); sec.append(ed); }); };
    try {
      await group("draw", "draw", "🖌️ The drawing, in Hazel", `The drawing, part by part (world/draw/): each part an action that reads the world's arrays in place and writes the canvas's calls into the page's buffer, which the page replays; each a choice in ⚙️ Hazel/JS Balance, the same to the pixel as the page's JavaScript. Its types first (preamble.hz). On trial, not listed: the birds by Hazel's call (BirdsCall.hz, BirdsCallH.hz).`, DRAW_MODULES);
      await group("step", "step", "🔁 The update, in Hazel", `The update around the rules (world/step/): each an action that writes the page's own objects in place through field cells, the same to the bit as the page's JavaScript; the beavers' step is among the rules (Beavers, above). On trial, not listed: the keyboard by Hazel's callback (world/page/Keys.hz).`, STEP_MODULES);
    } catch (e) { console.warn("Gnome world: the drawing's and the update's listings:", e); }
  }
  function loadLib() {
    drawStatus();
    // (0.0.144) ?libat=<a branch>: the library built from that branch of Hazel, at build.hazel.org, to try one (^ticket(890))
    const want = Q.get("lib") === "npm" ? [LIB_NPM] : [Q.get("libat") ? `https://build.hazel.org/${Q.get("libat")}/hazel-lib.js` : LIB_JIT, LIB_NPM];
    bgStart("lib", "loading the Hazel library");
    const next = i => { if (i >= want.length) { S.libFailed = true; bgEnd("lib"); drawStatus(); building(false); return; }
      const s = document.createElement("script"); s.src = want[i]; s.async = true;
      s.onload = () => { S.lib = want[i]; bgEnd("lib"); drawStatus(); buildSoon(buildRules); }; s.onerror = () => { s.remove(); next(i + 1); };
      document.head.append(s); };
    next(0);
  }
  try {
    const [pre, ...mods] = await Promise.all([text("rules/preamble.hz"), ...MODULES.map(m => text(`rules/${m}.hz`))]);
    document.querySelector(`pre.hazel[data-program="${PROGRAM}"]:not([data-module])`).textContent = pre;
    MODULES.forEach((m, i) => { document.querySelector(`pre.hazel[data-module="${m}"]`).textContent = mods[i]; });
    // (0.0.173) the water's action, its own program
    const [wpre, wmod] = await Promise.all([text("rules/water.hz"), text("rules/WaterAct.hz")]);
    document.querySelector(`pre.hazel[data-program="${WATER_PROGRAM}"]:not([data-module])`).textContent = wpre;
    document.querySelector(`pre.hazel[data-program="${WATER_PROGRAM}"][data-module="WaterAct"]`).textContent = wmod;
    // (2026-12-01; Matthew: "has the side-by-side been updated with all of the code we've ported?") Not only the rules: the drawing
    // and the update, each its own program in the 📜 panel, as listings like the rules' (highlighted, and in Hazel's editor when
    // asked). The trials on another library (the birds by call, the keyboard by callback) are named, not listed
    await codeListings();
    window.HazelListingsOptions = { start: "request" };
    await load("../shared/hazel-listings.js?v=0.0.24");
    L = window.HazelListings; L.tail(PROGRAM, TAIL);
    L.onChange(PROGRAM, () => { clearTimeout(timer); timer = setTimeout(() => buildSoon(buildRules), 350); });
    L.tail(WATER_PROGRAM, WATER_TAIL); L.onChange(WATER_PROGRAM, () => { WATER.built = null; waterNote(); });
    WATER.build = waterActBuild;
    // (0.0.144) the rules this browser kept, if they are for these rules: the game begins at once; the library still loads, and
    // finding the rules built for this very text, does not build them again
    try { if ((await useAotRules() || await useSavedRules()) && !S.resuming) building(false); } catch (e) { console.warn("Gnome world: the rules compiled ahead of time, or kept:", e); }
    loadLib();
  } catch (e) {
    building(false);
    $("status").textContent = "Could not start: " + (e && e.message || e) + ". Serve this folder over http (python3 -m http.server) and open it from localhost.";
  }
  $("reset-rules").addEventListener("click", () => { if (L) L.reset(PROGRAM); });
  // ---- ⚙️ Advanced: this device's speed (600 of the gnome's steps through Hazel)
  // (0.0.104) In full screen, no zooming of the page: a pinch (two touches, or a broken screen's phantom two) or a double tap
  // anywhere but the picture and the pad, which never zoomed, zoomed the whole page, and in full screen that shows a corner of
  // the picture: sky and hills. iOS Safari's pinch is its gesture events; the rest is touch-action (world.css). A zoom already
  // there is put back to 1 on going full screen and whenever it appears there: the viewport's limit set to 1 for a moment.
  const FS = () => document.documentElement.classList.contains("oracle-fs") || document.documentElement.classList.contains("gw-app");   // (0.0.164: the game the whole window, as in full screen)
  for (const ev of ["gesturestart", "gesturechange"]) document.addEventListener(ev, e => { if (ev === "gesturestart") WATCH.gestures++; if (FS()) { e.preventDefault(); if (ev === "gesturestart") WATCH.gesturesBlocked++; } }, { passive: false });
  const vpMeta = document.querySelector('meta[name="viewport"]'), vpWas = vpMeta ? vpMeta.getAttribute("content") : "";
  let unzooming = false;
  function unzoom() { if (!vpMeta || unzooming || !window.visualViewport || Math.abs(visualViewport.scale - 1) < 0.01) return; unzooming = true; WATCH.zoomResets++;
    vpMeta.setAttribute("content", vpWas + ", maximum-scale=1"); setTimeout(() => { vpMeta.setAttribute("content", vpWas); unzooming = false; addEventListener("resize", () => {}, { once: true }); window.dispatchEvent(new Event("resize")); }, 400); }
  // (0.0.105; Matthew: "let's have fullscreen restore a normal unpinched view by default") And whatever the zoom, full screen
  // shows the whole view: while the page is zoomed, the picture's frame is laid over just the part of the page in sight (the
  // visual viewport, its place and size) and the view drawn into it, so a zoom left from before, or one the browser will not
  // put back, can no longer leave only a corner of the picture in sight. Unzoomed, the frame fills the screen as before.
  const fsWrap = cv.parentElement;
  let anchored = false;
  function fsAnchor() {
    const vv = window.visualViewport, zoomed = FS() && vv && (Math.abs(vv.scale - 1) > 0.01 || vv.offsetLeft > 0.5 || vv.offsetTop > 0.5);
    if (zoomed) { Object.assign(fsWrap.style, { left: vv.offsetLeft + "px", top: vv.offsetTop + "px", width: vv.width + "px", height: vv.height + "px", right: "auto", bottom: "auto" });
      Object.assign(cv.style, { width: vv.width + "px", height: vv.height + "px" }); anchored = true; WATCH.anchored = (WATCH.anchored || 0) + 1; }
    else if (anchored) { for (const k of ["left", "top", "width", "height", "right", "bottom"]) fsWrap.style[k] = ""; cv.style.width = cv.style.height = ""; anchored = false; }
    else return;
    fit(); S.dirty = true;
  }
  new MutationObserver(() => { if (FS()) unzoom(); fsAnchor(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  if (window.visualViewport) { visualViewport.addEventListener("resize", () => { if (FS()) unzoom(); fsAnchor(); }); visualViewport.addEventListener("scroll", fsAnchor); }
  // (0.0.104; Matthew: "add something I can run under advanced that produces a string to paste into the etherpad we used for
  // mess up dress up with information about the camera/view state or other state that could be buggy in some way") 🐞: what
  // the game sees, as text to paste: the page and its zoom, full screen, the canvas and its tiles, the camera and the gnome, the
  // keys held, the touches, the frames, the pictures' memory, Hazel, the last errors
  function bugReport() {
    const r = n => Math.round(n), f2 = n => n == null || !isFinite(n) ? "?" : (+n).toFixed(2), ago = t => t == null ? "never" : `${((performance.now() - t) / 1000).toFixed(0)} s ago`;
    const vv = window.visualViewport, cr = cv.getBoundingClientRect(), g = S.g || {}, med = xs => xs.length ? [...xs].sort((a, b) => a - b)[xs.length >> 1] : null;
    const held = Object.keys(S.keys || {}).filter(k => S.keys[k]), pads = [...document.querySelectorAll(".gw-pad button.held")].map(b => b.dataset.k || b.id);
    const fe = document.fullscreenElement || document.webkitFullscreenElement || null;
    const lines = [
      `🐞 Gnome world, ${(document.querySelector(".advanced-version") || {}).textContent || "version ?"} · ${new Date().toISOString()} · the page up ${((performance.now() - WATCH.t0) / 60000).toFixed(1)} min`,
      `device: ${navigator.userAgent} · touch points ${navigator.maxTouchPoints || 0} · screen ${screen.width}×${screen.height} · dpr ${f2(devicePixelRatio)} · window ${innerWidth}×${innerHeight}${screen.orientation ? " · " + screen.orientation.type : ""}`,
      `full screen: the page's ${FS() ? "on" : "off"} · the browser's ${fe ? (fe.id || fe.tagName.toLowerCase()) : "none"}`,
      vv ? `page zoom: ${f2(vv.scale)} (seen ${f2(WATCH.zoomMin)} to ${f2(WATCH.zoomMax)}, last off 1 ${ago(WATCH.zoomAt)}; put back ${WATCH.zoomResets} times; the frame laid over the part in sight ${WATCH.anchored || 0} times${anchored ? ", now" : ""}) · visible ${r(vv.width)}×${r(vv.height)} at ${r(vv.offsetLeft)},${r(vv.offsetTop)} · page scrolled ${r(scrollX)},${r(scrollY)}` : "page zoom: no visualViewport",
      `canvas: on the page ${r(cr.width)}×${r(cr.height)} at ${r(cr.left)},${r(cr.top)} · pixels ${cv.width}×${cv.height} · a tile ${f2(T)} px (cap ${TCAP}${S.tileFix ? ", fixed at " + S.tileFix : ""}) · view ${f2(VW)}×${f2(VH)} tiles${S.camFix ? " · camera FIXED at " + JSON.stringify(S.camFix) : ""}`,
      `camera: ${f2(S.cam.x)},${f2(S.cam.y)} (set ${!!S.cam.set}) · world ${WW}×${WH} tiles · the gnome at ${f2((g.x || 0) / 1000)},${f2((g.y || 0) / 1000)} moving ${r(g.vx || 0)},${r(g.vy || 0)} · ${["ground", "swim", "under", "climb"].filter(k => g[k]).join(", ") || "in the air"}${S.ride && S.ride.on ? " · riding Clover" : ""}${BOT.on ? ` · speed run on (${BOT.phase}${BOT.phase === "dig" ? `: ${BOT.digAll - BOT.digLeft} of ${BOT.digAll} dug, chunk ${BOT.chunks}, round ${BOT.digPass}` : ""})` : ""}`,
      // (0.0.118; Matthew, on 0.0.116's report of Clover stuck: "it doesn't seem like that text has enough game details") the
      // world's seed and who plays, the gnome whole, what is ridden and each ride's own state, and the tiles round the gnome
      `world: seed ${S.seed} · playing ${S.hero} · frame ${S.frame} · riding ${rideOn() || "nothing"} (last used ${S.use})`,
      `the gnome: ${JSON.stringify(S.g)}`,
      `rides: Clover ${JSON.stringify(S.mount ? { x: S.mount.x, y: S.mount.y, tame: S.mount.tame, face: S.mount.face } : null)} · riding her ${JSON.stringify(S.ride)} · carrots ${S.carrots || 0} · the carpet ${JSON.stringify(S.carpet ? { have: S.carpet.have, on: S.carpet.on, vx: S.carpet.vx, vy: S.carpet.vy } : null)} · the cat tail ${JSON.stringify(S.tail)}`,
      ...(() => { const gc = Math.floor((g.x || 0) / 1000), gr = Math.floor(((g.y || 1) - 1) / 1000), out = [`round the gnome, columns ${gc - 5} to ${gc + 5}, rows ${gr - 6} to ${gr + 3} (@ the gnome's feet; A soil, B clay, C sand, D sandstone, E shale, F limestone, G granite, M masonry, T timber; space open, . dug, ~ water, o a boulder, H a ladder or stair, = a platform or bridge, ^ a hatch):`];
        for (let r = gr - 6; r <= gr + 3; r++) { let line = String(r).padStart(4) + " ";
          for (let c = gc - 5; c <= gc + 5; c++) { if (c === gc && r === gr) { line += "@"; continue; } if (!inside(c, r)) { line += "#"; continue; } const i = at(c, r), m = mat[i];
            line += m !== AIR ? "ABCDEFGMT"[m - 1] || "?" : boulderAt(c, r) ? "o" : wat[i] >= 0.5 ? "~" : fix[i] === F_LADDER || fix[i] === F_STAIR ? "H" : fix[i] === F_PLAT || fix[i] === F_BRIDGE ? "=" : fix[i] === F_HATCH ? "^" : bg[i] === B_DUG ? "." : " "; }
          out.push(line); }
        return out; })(),
      `keys held: ${held.join(", ") || "none"} · pad buttons held: ${pads.join(", ") || "none"} · map ${S.map ? "on" : "off"} · R rides ${S.use} (next: ${nextRide()})`,
      `game controller: ${PAD.name ? `${PAD.id} · ${PAD.mapping || "its own numbers"} · held ${[...PAD.down].join(", ") || "none"}` : "none"} · its buttons ${PAD_ACTIONS.map(([a]) => `${a} ${PAD.buttons[a]}`).join(", ")}`,
      `touches: at most ${WATCH.touchMax} at once · ${WATCH.multi} starts with two or more · pinch gestures ${WATCH.gestures} (stopped ${WATCH.gesturesBlocked}) · pointers ${JSON.stringify(WATCH.pointers)} · the last touch ${WATCH.lastTouch ? `${WATCH.lastTouch.n} at ${WATCH.lastTouch.x},${WATCH.lastTouch.y}, ${ago(WATCH.lastTouch.at)}` : "none"}`,
      `frames: ${S.frame} · a frame ${f2(med(PERF.frames))} ms (median of the last ${PERF.frames.length}) · a tick ${f2(med(PERF.ticks))} ms · paused ${!!(P && P.paused())} · hidden ${document.hidden}`,
      `pictures: whole ${f2(wholePx / 1e6)} of ${WHOLE_BUDGET / 1e6} Mpx · strips ${f2(stripPx / 1e6)} of ${STRIP_BUDGET / 1e6} Mpx · ${spriteCache.size} pictures, ${strips.size} strips · painted ${SPRITES.painted}`,
      (() => { const mb = px => `${Math.round(px * 4 / 1e6)} MB`, ago = t => t ? t.slice(11, 19) + " UTC" : "never";
        const screens = [cv, ...layerCv, darkCv, mapCv, map2Cv].reduce((n, c) => n + (c ? c.width * c.height : 0), 0), fps = med(PERF.frames) ? 1000 / med(PERF.frames) : 0;
        return `canvas memory (0.0.115): ${mb(CANVAS.px)} of pictures kept now, peak ${mb(CANVAS.peak)}, the screen's own ${mb(screens)}${CANVAS.cap < Infinity ? ` · test cap ${mb(CANVAS.cap)}` : ""} · ${IOS ? "iPad/iPhone budgets" : "full budgets"} · made ${CANVAS.made}, let go ${CANVAS.freed} · could not make ${CANVAS.fails}${CANVAS.fails ? ` (first ${ago(CANVAS.firstFail)}, last ${ago(CANVAS.lastFail)}, wanting ${(CANVAS.failPx / 1e6).toFixed(2)} Mpx)` : ""} · everything let go ${CANVAS.purges} times${CANVAS.lastPurge ? `, last ${CANVAS.lastPurge}` : ""} · ${fps.toFixed(0)} fps now${fps > 26 && fps < 34 ? " (a steady 30: Safari's Low Power Mode?)" : ""}`; })(),
      `canvas trouble kept in this browser from any visit: ${JSON.stringify(kept("canvasTrouble", null))}`,
      `hazel: ${S.rules === "plain" ? "⚡ the rules in plain JavaScript · " : ""}${S.built ? `${S.built.ok ? "ready" : "NOT ready"}${S.built.compiled ? ", compiled" : ""}${S.built.threw ? ", threw: " + S.built.threw : ""}` : "not built"} · ${S.lib || "?"}`,
      WATCH.errors.length ? "errors: " + WATCH.errors.map(e => `${e.msg}${e.where ? " @ " + e.where : ""} ×${e.n} (first ${ago(e.first)}, last ${ago(e.last)})`).join(" | ") : "errors: none",
    ];
    return lines.join("\n");
  }
  const bugOut = document.createElement("textarea"); bugOut.readOnly = true; bugOut.rows = 7; bugOut.className = "bug-report"; bugOut.placeholder = "🐞 what the game sees shows here";
  const bugBtn = document.createElement("button"); bugBtn.type = "button"; bugBtn.className = "primary"; bugBtn.textContent = "🐞 write down what the game sees";
  const bugCopy = document.createElement("button"); bugCopy.type = "button"; bugCopy.textContent = "📋 copy";
  const bugPad = document.createElement("a"); bugPad.href = (window.OracleAdvanced && window.OracleAdvanced.PAD) || "https://pad.riseup.net/p/LgBrn8VRzEJxrsmMW82I"; bugPad.target = "_blank"; bugPad.rel = "noopener"; bugPad.textContent = "📝 then paste it here";
  bugBtn.addEventListener("click", () => { try { bugOut.value = bugReport(); } catch (e) { bugOut.value = "🐞 the report itself failed: " + (e && e.message || e); } bugCopy.textContent = "📋 copy"; });
  bugCopy.addEventListener("click", () => { if (!bugOut.value) bugOut.value = bugReport(); bugOut.select();
    try { navigator.clipboard.writeText(bugOut.value).then(() => { bugCopy.textContent = "📋 copied"; }, () => document.execCommand("copy")); } catch (e) { document.execCommand("copy"); } });
  const bugCap = document.createElement("h3"); bugCap.className = "advanced-cap"; bugCap.textContent = "🐞 What the game sees, for a bug report";
  const bugRow = document.createElement("div"); bugRow.className = "speed-row"; bugRow.append(bugBtn, bugCopy, bugPad);
  const bugHint = document.createElement("p"); bugHint.className = "muted speed-hint"; bugHint.textContent = "When something looks wrong, press it here before reloading: the screen, its zoom and full screen, the camera, the touches the page has felt, and its last errors, as lines to paste.";
  // ---- (0.0.130; Matthew: "on my work laptop (this one) the speedrun seemed like it was moving in 'fast forward'; on the laptop
  // that N uses, it seems like it's in slow motion. FPS is just below 60 FPS"; "I can do some measurements on the laptop, if
  // needed. Just install a special measurement tool under advanced") ⏱ The speed run, measured: the world kept aside; a fresh
  // one, the speed run's steps alone for twelve seconds, each part of a step timed (the speed run finding its way, the gnome's
  // step, the water, the boulders, the beavers, the creatures...); a frame's drawing; then six seconds of the speed run as the
  // game plays it (as many steps a frame as fit in 12 ms, and the frame drawn): frames and steps a second; the world put back
  async function timeSpeedRun(say) {
    if (!H() || !S.g) return "⏱ Hazel was not ready";
    // (0.0.133; Matthew: "when we do the timing, let's time both plain JS and hazel, and report back both") the same run twice
    // from the same fresh world, once with Hazel's rules and once with ⚡ plain JavaScript; the way chosen put back after
    const kept = await saveText(snapshot()), wasMap = S.map, wasRules = S.rules, sleep = ms => new Promise(r => setTimeout(r, ms));
    const med = xs => [...xs].sort((a, b) => a - b)[xs.length >> 1] || 0;
    const useRules = r => { S.rules = r; plainOf = null; };   // (for the measuring only: not kept)
    async function one(r, label) {
      useRules(r); const h = H();
      S.asking = true; restartNow(h); S.asking = true; BOT.on = false; $("run").click();
      say(`⏱ ${label}: the speed run's steps alone, 8 s…`); await sleep(50);
      TP.ms = {}; TP.on = true; let n = 0; const t0 = performance.now();
      while (performance.now() - t0 < 8000 && BOT.on) { const t1 = performance.now(); while (performance.now() - t1 < 40 && BOT.on) { tick(h); n++; } await sleep(0); }
      const tAll = performance.now() - t0; TP.on = false; const parts = Object.entries(TP.ms).sort((a, b) => b[1] - a[1]), sum = parts.reduce((a, [, v]) => a + v, 0);
      say(`⏱ ${label}: as the game plays it, 5 s…`); S.asking = false; const b0 = BOT.frames; let frames = 0, last = performance.now(); const gaps = [];
      await new Promise(done => { const t2 = performance.now(); let over = false; const end = () => { if (!over) { over = true; done(); } }; setTimeout(end, 5500);   // (a page out of sight has no frames: five and a half seconds at most)
        const go = t => { if (over) return; frames++; gaps.push(t - last); last = t; if (t - t2 < 5000) requestAnimationFrame(go); else end(); }; requestAnimationFrame(go); });
      S.asking = true; const steps = BOT.frames - b0; if (!gaps.length) gaps.push(0); stopBot();
      return { rules: r, steps: n, ms: +tAll.toFixed(0), stepMs: +(sum / n).toFixed(3), parts: Object.fromEntries(parts.map(([k, v]) => [k, +(v / n).toFixed(3)])), top: parts.slice(0, 6).map(([k, v]) => `${k} ${(v / n).toFixed(3)} ms (${(v / sum * 100).toFixed(0)}%)`).join(", "),
        played: { fps: +(frames / 5).toFixed(1), stepsPerSec: +(steps / 5).toFixed(0), stepsPerFrame: +(steps / Math.max(1, frames)).toFixed(2), frameMs: +med(gaps).toFixed(1), worstMs: +Math.max(...gaps).toFixed(0) } };
    }
    try {
      const A = await one("hazel", "Hazel's rules"), B = window.WorldPlain ? await one("plain", "⚡ plain JavaScript") : null;
      say("⏱ a frame's drawing…"); const d0 = performance.now(); for (let k = 0; k < 20; k++) draw(); const drawMs = +((performance.now() - d0) / 20).toFixed(1);
      // (2026-12-01; Matthew: "my fps went from 60 to 9") each part of the drawing in Hazel, what it costs over its JavaScript on
      // this computer: the drawing timed with that part turned back to its JavaScript, the median of 15 draws, then put back
      const medDraw = () => { const ms = []; for (let k = 0; k < 15; k++) { const a = performance.now(); draw(); ms.push(performance.now() - a); } return med(ms); };
      const DRAW_H = { sky: SKYH, ground: GRH, walls: WLH, tunnels: TNH, surface: SFH, rooms: RMH, fixtures: FXH, houses: HSH, trees: TRH, things: ITH, lodges: LDH, works: WKH, plants: PLH, dark: DKH, weather: WTH, bits: BTH, magic: MGH, flowers: FLH,
        props: PRH, caves: CVH, wild: WDH, birds: BDH, critters: CRH, rabbits: RBH, villagers: VLH, rides: RDH, gnome: GNH, wet: WAH };
      const drawAll = +medDraw().toFixed(1), drawParts = {};
      for (const [k, Hh] of Object.entries(DRAW_H)) { if (Hh.mode === "js" || !Hh.fn) continue; const m = Hh.mode; Hh.mode = "js"; let without; try { without = medDraw(); } finally { Hh.mode = m; } drawParts[k] = +(drawAll - without).toFixed(1); }
      const drawTop = Object.entries(drawParts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v} ms`).join(", ") || "no part of the drawing in Hazel";
      const D = { app: "Gnome world", what: "speed run", v: (document.querySelector(".advanced-version") || {}).textContent || "?", at: new Date().toISOString(), chosen: wasRules,
        device: { ua: navigator.userAgent, cores: navigator.hardwareConcurrency || null, dpr: window.devicePixelRatio, screen: `${screen.width}x${screen.height}`, canvas: `${cv.width}x${cv.height}`, tile: T },
        hazel: A, plain: B, drawMs, drawAll, drawParts };
      const way = (W, label) => W ? `${label}: a step ${W.stepMs} ms (${W.steps} steps alone in ${(W.ms / 1000).toFixed(1)} s): ${W.top} · as the game plays it: ${W.played.fps} frames a second, ${W.played.stepsPerSec} steps a second (${W.played.stepsPerFrame} a frame), a frame ${W.played.frameMs} ms, the slowest ${W.played.worstMs} ms` : `${label}: not loaded`;
      for (const W of [A, B]) if (W) delete W.top;
      return [`⏱ Gnome world speed run, measured both ways · ${D.v} · ${D.at} · ${navigator.userAgent.replace(/^Mozilla\/5\.0 /, "")} · ${D.device.cores} cores · canvas ${D.device.canvas}, a tile ${T} px · a frame's drawing ${drawMs} ms`,
        `the drawing's parts in Hazel, each one's cost over its JavaScript (a frame's drawing ${drawAll} ms): ${drawTop}`,
        way(A && { ...A, top: (A && Object.entries(A.parts).slice(0, 6).map(([k, v]) => `${k} ${v} ms`).join(", ")) }, "Hazel's rules"),
        way(B && { ...B, top: (B && Object.entries(B.parts).slice(0, 6).map(([k, v]) => `${k} ${v} ms`).join(", ")) }, "⚡ plain JavaScript"),
        `DATA ${JSON.stringify(D)}`].join("\n");
    } finally { TP.on = false; stopBot(); useRules(wasRules); S.asking = true; try { await loadText(kept); } catch (e) { /* the world as the speed run left it */ } S.map = wasMap; S.asking = false; drawStatus(); }
  }
  const tpOut = document.createElement("textarea"); tpOut.readOnly = true; tpOut.rows = 5; tpOut.className = "bug-report"; tpOut.placeholder = "⏱ the speed run's numbers show here";
  const tpBtn = document.createElement("button"); tpBtn.type = "button"; tpBtn.className = "primary"; tpBtn.textContent = "⏱ time the speed run, both ways (30 s)";
  const tpCopy = document.createElement("button"); tpCopy.type = "button"; tpCopy.textContent = "📋 copy";
  const tpPad = document.createElement("a"); tpPad.href = bugPad.href; tpPad.target = "_blank"; tpPad.rel = "noopener"; tpPad.textContent = "📝 then paste it here";
  tpBtn.addEventListener("click", async () => { if (tpBtn.disabled) return; tpBtn.disabled = true; const say = t => { tpOut.value = t; };
    try { tpOut.value = await timeSpeedRun(say); } catch (e) { tpOut.value = "⏱ the timing itself failed: " + (e && e.message || e); } tpBtn.disabled = false; tpCopy.textContent = "📋 copy"; });
  tpCopy.addEventListener("click", () => { tpOut.select(); try { navigator.clipboard.writeText(tpOut.value).then(() => { tpCopy.textContent = "📋 copied"; }, () => document.execCommand("copy")); } catch (e) { document.execCommand("copy"); } });
  const tpCap = document.createElement("h3"); tpCap.className = "advanced-cap"; tpCap.textContent = "⏱ The speed run, measured";
  const tpRow = document.createElement("div"); tpRow.className = "speed-row"; tpRow.append(tpBtn, tpCopy, tpPad);
  const tpHint = document.createElement("p"); tpHint.className = "muted speed-hint"; tpHint.textContent = "Half a minute: the speed run from a fresh world, twice, once with Hazel's rules and once with ⚡ plain JavaScript: each time its steps alone (each part of a step timed), then as the game plays it; and a frame's drawing. Your world, and your choice of rules, are kept aside and put back after. Then copy the lines into the pad.";
  // (2026-12-01) the switch: mixture, all JavaScript, the most Hazel; the page loads again in the way chosen
  const balCap = document.createElement("h3"); balCap.className = "advanced-cap";
  balCap.textContent = "⚖️ The balance, at a stroke · Gnome world " + ((document.querySelector('script[src*="app.js"]') || {}).src || "").replace(/^.*[?&]v=([^&]*).*$/, "$1");   // (2026-12-01; Matthew: "put the version on this screen for the future")
  const balRow = document.createElement("div"); balRow.className = "balance-switch"; balRow.setAttribute("role", "radiogroup");
  const balWays = [["mix", "🎛️ Mixture", "Each choice as ticked below; the rules Hazel’s"], ["js", "🟨 All JavaScript", "Every part the page’s JavaScript, the rules plain JavaScript"], ["hazel", "🌰 Most Hazel", "Every part Hazel can take today: the rules, the water as an action, the folk, every part of the drawing and of the update"]];
  // (2026-12-01; Matthew: "when I choose between 'most hazel', 'mixture', 'all JS', we get booted out of advanced settings and see the
  // opening pinwheel. Let's have a special pinwheel for this situation, and let's stay in the advanced settings to see how the
  // checkmarks change appearance") The switch no longer loads the page again: it sets every choice in place, as the boxes do, the
  // game going on; its own pinwheel turns beside it while the Hazel parts newly chosen are compiled
  let balNow = ALL || "mix";
  const balBtns = {};
  for (const [v, label, what] of balWays) { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.title = what; b.setAttribute("role", "radio");
    b.className = "balance-way"; b.addEventListener("click", () => { if (v !== balNow) applyBalance(v); }); balBtns[v] = b; balRow.append(b); }
  const balSpin = document.createElement("div"); balSpin.className = "balance-spin"; balSpin.hidden = true;
  balSpin.innerHTML = '<span class="balance-pinwheel" aria-hidden="true"></span><span class="balance-spin-words"></span>';
  const BQ0 = { all: 0, done: 0 };
  partsProgress = () => { if (balSpin.hidden) return; const n = BQ.all - BQ0.all, d = BQ.done - BQ0.done, left = BQ.q.length + (BQ.running ? 1 : 0);
    balSpin.querySelector(".balance-spin-words").textContent = left ? `⚖️ JIT-compiling the Hazel parts chosen, ${Math.min(d + 1, n)} of ${n}; the game goes on, each part its JavaScript until then` : "";
    if (!left) balSpin.hidden = true; };
  const PART_H = { sky: SKYH, ground: GRH, walls: WLH, tunnels: TNH, surface: SFH, rooms: RMH, fixtures: FXH, houses: HSH, trees: TRH, things: ITH, drift: DFH, takes: TKH, make: MKH, beavers: BVH, cavelife: CSH, boulders: BOH, pebbles: PBH, props: PRH, caves: CVH, wild: WDH,
    birds: BDH, critters: CRH, rabbits: RBH, villagers: VLH, rides: RDH, gnome: GNH, flowers: FLH, magic: MGH, bits: BTH, weather: WTH, dark: DKH, plants: PLH, works: WKH, lodges: LDH, wet: WAH };
  const PART_F = { plan: [PLAN, "hazel"], rivers: [RIVERS, "hazel"], folk: [FOLK, "hazel"], way: [WAY, "hazelOn"] };
  const waterWay = () => WATER.act ? "act" : WATER.hazel ? "hazel" : "js";
  function refreshBalance() {
    for (const [v, b] of Object.entries(balBtns)) { b.classList.toggle("on", v === balNow); b.setAttribute("aria-checked", String(v === balNow)); }
    balNote.textContent = balWords();
    const box = $("gw-hazel-js"); if (!box) return;
    const only = $("balance-only"); if (only) { only.hidden = !ALL; only.textContent = (ALL === "hazel" ? "Each part below set by 🌰 Most Hazel, the fastest Hazel for each (the water as one action)" : "Each part below set by 🟨 All JavaScript") + "; to choose part by part, the water’s ways among them, pick 🎛️ Mixture."; }
    for (const el of [...box.children]) { if ([balCap, balRow, balNote, balSpin, only].includes(el)) continue; el.style.opacity = ALL ? "0.55" : "";
      for (const i of el.tagName === "INPUT" ? [el] : el.querySelectorAll("input")) { i.disabled = !!ALL;
        if (i.type === "radio" && i.name === "water-way") i.checked = i.value === waterWay();
        else if (i.type === "checkbox" && /-hazel$/.test(i.id)) { const k = i.id.replace(/-hazel$/, ""); if (PART_H[k]) i.checked = PART_H[k].mode !== "js"; else if (PART_F[k]) i.checked = !!PART_F[k][0][PART_F[k][1]]; } } }
  }
  function applyBalance(v) {
    balNow = v; ALL = v === "mix" ? null : v; keep("balance", v);
    if (Q.has("all")) { Q.delete("all"); try { const u = new URL(location.href); u.searchParams.delete("all"); history.replaceState(history.state, "", u.toString()); } catch (e) { /* the address as it was */ } }
    for (const [k, H] of Object.entries(PART_H)) { const m = kept(k, "js"); H.mode = ALL ? (ALL === "js" ? "js" : "act") : (typeof m === "string" && m !== "js" ? m : "js"); }
    for (const [k, [o, f]] of Object.entries(PART_F)) o[f] = ALL ? ALL === "hazel" : kept(k, "js") === "hazel";
    const w = ALL ? (ALL === "js" ? "js" : "act") : kept("water", "js"); WATER.act = w === "act"; WATER.hazel = w === "hazel"; if (WATER.act) waterActOK();
    setRules(ALL === "js" ? "plain" : "hazel");
    if (!(BQ.q.length || BQ.running)) { BQ0.all = BQ.all; BQ0.done = BQ.done; }   // (counted from this switch, or from the run of builds still going)
    balSpin.hidden = ALL === "js"; drawPortsBuild(); partsProgress(); if (!BQ.q.length && !BQ.running) balSpin.hidden = true;
    S.dirty = true; refreshBalance();
  }
  const balNote = document.createElement("p"); balNote.className = "muted rules-note";
  const balWords = () => (balWays.find(w => w[0] === balNow) || balWays[0])[2] + (ALL ? (ALL === "js" ? "; the rules plain JavaScript (⚡), whatever a save says" : "; the rules Hazel’s, compiled by hazel-jit, whatever a save says") : "") + (Q.get("all") ? " (as the address says: ?all=" + Q.get("all") + ")" : "") + ".";
  balNote.textContent = balWords();
  const rlCap = document.createElement("h3"); rlCap.className = "advanced-cap"; rlCap.textContent = "⚡ Fastest: the rules in plain JavaScript";
  const rlRow = document.createElement("label"); rlRow.className = "speed-row rules-row"; const rlBox = document.createElement("input"); rlBox.type = "checkbox"; rlBox.id = "rules-plain"; rlBox.checked = S.rules === "plain";
  rlRow.append(rlBox, document.createTextNode(" the game's rules in plain JavaScript, not Hazel's"));
  rlBox.addEventListener("change", () => setRules(rlBox.checked ? "plain" : "hazel"));
  const rlHint = document.createElement("p"); rlHint.className = "muted speed-hint"; rlHint.textContent = "For a slow computer. The rules the game calls as it plays (the gnome's step, the beavers', the rivers', the magic carpet's and the cat tail's flight) in JavaScript written by hand, the same rules: the world still planned by Hazel. Kept on this computer, and in every world you 💾 save while it is on; a world loaded from such a save turns it on. Off: Hazel's rules, compiled by hazel-jit.";
  // (2026-12-01; Matthew: "why do we still have this checkbox for 'the game's rules in plain JS' ... it's redundant now") the box is not
  // shown: 🟨 All JavaScript is the plain rules, any other way Hazel's
  // (^ticket(904), ^ticket(905)) the water and the speed run's way in Hazel, for measuring: off by default, kept on this computer
  const hzCap = document.createElement("h3"); hzCap.className = "advanced-cap"; hzCap.textContent = "🎛️ Part by part (Mixture)";
  const hzBox = (id, on, words, set) => { const row = document.createElement("label"); row.className = "speed-row rules-row"; const box = document.createElement("input"); box.type = "checkbox"; box.id = id; box.checked = on;
    const w = document.createElement("span"); w.className = "rules-words"; w.textContent = words;   // (2026-12-01: the words beside the box, wrapping there, not under it)
    row.append(box, w); box.addEventListener("change", () => set(box.checked)); return row; };
  const waterKeep = () => keep("water", WATER.act ? "act" : WATER.hazel ? "hazel" : "js");
  // (2026-12-01; Matthew, of the two water boxes: "please rewrite this option and make it more clear. It's a toggle between two things
  // that makes sense for Mixture, but not otherwise") The water, one choice of three ways; under 🌰 Most Hazel the action, under 🟨 All
  // JavaScript the page's, greyed with the rest
  const hzWater = document.createElement("fieldset"); hzWater.className = "water-ways"; hzWater.innerHTML = "<legend>💧 The water</legend>";
  const WAYS = [["js", "the page’s JavaScript", "the fastest"], ["act", "Hazel, as one action (WaterAct.hz)", "the page’s own arrays read and written in place; the same water to the bit, about 6 times the JavaScript’s time"],
    ["hazel", "Hazel, step by step (Water.hz)", "the same water, about 15 times the JavaScript’s time"]];
  const waterNow = WATER.act ? "act" : WATER.hazel ? "hazel" : "js";
  for (const [v, label, what] of WAYS) { const row = document.createElement("label"); row.className = "speed-row rules-row";
    const b = document.createElement("input"); b.type = "radio"; b.name = "water-way"; b.value = v; b.checked = v === waterNow;
    const w = document.createElement("span"); w.className = "rules-words"; w.innerHTML = "<b></b> <span class=\"muted\"></span>"; w.querySelector("b").textContent = label; w.querySelector(".muted").textContent = "· " + what;
    b.addEventListener("change", () => { if (!b.checked) return; WATER.hazel = v === "hazel"; WATER.act = v === "act"; if (WATER.act) waterActOK(); waterKeep(); });
    row.append(b, w); hzWater.append(row); }
  const hzWaterAct = document.createComment("the water's ways: hzWater, above");
  // (0.0.180; Matthew, 2026-11-30: "let's keep working drawing ports --- and offering that as an option under advanced JS/Hazel
  // balance") the drawing in Hazel, a part at a time (^ticket(908), ^report(75)): each to the pixel the JavaScript's
  const drawMode = (H, key, on) => { H.mode = on ? "act" : "js"; keep(key, H.mode); if (BALANCE !== "mix") keep("balance", "mix");   /* (a box ticked by hand: a mixture again, from the next load) */ drawPortsBuild(); drawPortsNote(); S.dirty = true; };
  const hzSky = hzBox("sky-hazel", SKYH.mode !== "js", "🌤️ the sky drawn by Hazel (draw/Sky.hz): its gradient, sun, clouds and far hills, written by an action as a list of the canvas’s calls; every pixel the same, in about 1.1 times the JavaScript’s time", on => drawMode(SKYH, "sky", on));
  const hzGround = hzBox("ground-hazel", GRH.mode !== "js", "🟫 the ground drawn by Hazel (draw/Ground.hz): every tile in view, read from the world’s own arrays, written as the canvas’s calls; every pixel the same, in about 1.1 times the JavaScript’s time", on => drawMode(GRH, "ground", on));
  const hzWalls = hzBox("walls-hazel", WLH.mode !== "js", "🧱 the walls drawn by Hazel (draw/Walls.hz): masonry, timber, and the rooms’, stair’s and caves’ walls behind open tiles, each a kept picture Hazel places; every pixel the same as the JavaScript’s", on => drawMode(WLH, "walls", on));
  const hzTunnels = hzBox("tunnels-hazel", TNH.mode !== "js", "⛏️ the tunnels drawn by Hazel (draw/Tunnels.hz): each dug tile’s back wall in its depth’s colour, its edges shaded and its floor lit; every pixel the same as the JavaScript’s", on => drawMode(TNH, "tunnels", on));
  const hzSurface = hzBox("surface-hazel", SFH.mode !== "js", "🌱 the land’s top drawn by Hazel (draw/Surface.hz): its grass in the wind, topsoil, roots out of the slopes, damp ground, gems, stones and a digging’s cracks; every pixel the same as the JavaScript’s", on => drawMode(SFH, "surface", on));
  const hzRooms = hzBox("rooms-hazel", RMH.mode !== "js", "🚪 the rooms drawn by Hazel (draw/Rooms.hz): each room’s things in their places, its hanging lamp, and the doorways’ frames; every pixel the same as the JavaScript’s", on => drawMode(RMH, "rooms", on));
  const hzDrift = hzBox("drift-hazel", DFH.mode !== "js", "🌬️ the world’s drift each step by Hazel (step/Drift.hz): trees growing, beavers easing to where they are, smoke rising in the wind, sparks flying, leaves blowing, the camera easing after the gnome; every field the same as the JavaScript’s", on => drawMode(DFH, "drift", on));
  const hzTakes = hzBox("takes-hazel", TKH.mode !== "js", "🪙 the coins and rainbow clouds a step takes, by Hazel (step/Takes.hz): a coin touched taken, a rainbow touched gone, and back once it is due and out of sight, the vortex armed and touched, a heart taken back once out of sight; every field the same as the JavaScript’s", on => drawMode(TKH, "takes", on));
  const hzMake = hzBox("make-hazel", MKH.mode !== "js", "🌍 the ground as the world is made, by Hazel (make/Ground.hz): the land’s layers under its surface, the stones in the soil, the water below the table and near the rivers; every tile the same as the JavaScript’s (it takes hold the next time a world is made)", on => drawMode(MKH, "make", on));
  const hzThings = hzBox("things-hazel", ITH.mode !== "js", "🪑 the rooms’ and houses’ things drawn by Hazel (draw/Things.hz): beds, tables, the hearth and its fire, shelves, the loom, the spinning wheel, the clock, the swing, the well…; every call the same as the JavaScript’s", on => drawMode(ITH, "things", on));
  const hzTrees = hzBox("trees-hazel", TRH.mode !== "js", "🌳 the trees and bushes painted by Hazel (draw/Trees.hz): leafy trees and birches with limbs grown and lit as wood, pines in tiers, weeping willows, the tall trees by the great ones, the great trees themselves (their buttressed trunks, crowns and the limbs under each platform), bushes with berries or blossoms, into the pictures the page keeps; every call the same as the JavaScript’s", on => drawMode(TRH, "trees", on));
  const hzHouses = hzBox("houses-hazel", HSH.mode !== "js", "🏠 the houses painted by Hazel (draw/Houses.hz): walls, roofs, windows, doors and each one’s thing more, into the picture the page keeps; every call the same as the JavaScript’s", on => drawMode(HSH, "houses", on));
  const hzFixtures = hzBox("fixtures-hazel", FXH.mode !== "js", "🪜 the ladders, platforms, hatches and rope bridges drawn by Hazel (draw/Fixtures.hz); every pixel the same as the JavaScript’s", on => drawMode(FXH, "fixtures", on));
  const hzBeavers = hzBox("beavers-hazel", BVH.mode !== "js", "🦫 the beavers stepped by Hazel (rules/Beavers.hz, in the rules’ program): felling, cutting each fallen tree onto its pile, carrying logs to the dams, the rivers rising, the trees growing again; the page’s own trees, beavers, dams and rivers written in place; every one the same as the JavaScript’s, to the bit", on => drawMode(BVH, "beavers", on));
  const hzCaveLife = hzBox("cavelife-hazel", CSH.mode !== "js", "🦇 the caverns’ bats and fish moved by Hazel (step/Caves.hz): a bat taking flight as the gnome comes near, flitting, going home to hang; a fish to and fro in its pond; the page’s own bats and fish written in place, the dice from one ring shared with the JavaScript; every one the same as the JavaScript’s, to the bit", on => drawMode(CSH, "cavelife", on));
  const hzBoulders = hzBox("boulders-hazel", BOH.mode !== "js", "🪨 the boulders stepped by Hazel (step/Boulders.hz): each wobbling over open air, falling, slower in water, landing, the page’s own boulders written in place; every boulder the same as the JavaScript’s, to the bit", on => drawMode(BOH, "boulders", on));
  const hzPebbles = hzBox("pebbles-hazel", PBH.mode !== "js", "🪨 the pebbles stepped by Hazel (step/Pebbles.hz): each stone falling, through water slowly, landing on the floor or on the stones there, the page’s own pebbles written in place; every pebble the same as the JavaScript’s, to the bit", on => drawMode(PBH, "pebbles", on));
  const hzProps = hzBox("props-hazel", PRH.mode !== "js", "🍄 the mushrooms and the piles of logs drawn by Hazel (draw/Props.hz); every pixel the same as the JavaScript’s", on => drawMode(PRH, "props", on));
  const hzCaves = hzBox("caves-hazel", CVH.mode !== "js", "🦇 the caverns drawn by Hazel (draw/Caves.hz): stalactites, stalagmites, glowing mushrooms, the bats and the blind white fish; every pixel the same as the JavaScript’s", on => drawMode(CVH, "caves", on));
  const hzWild = hzBox("wild-hazel", WDH.mode !== "js", "🐸 the frogs and the bugs drawn by Hazel (draw/Wild.hz): frogs sitting, croaking, flicking their tongues and jumping; dragonflies, bumblebees and butterflies; every pixel the same as the JavaScript’s", on => drawMode(WDH, "wild", on));
  const hzBirds = hzBox("birds-hazel", BDH.mode !== "js", "🐦 the birds drawn by Hazel (draw/Birds.hz): sparrows, robins, jays and hawks perched, hopping, flying and soaring; ducks and swans on the rivers; geese and gulls passing over, up in the sky; every pixel the same as the JavaScript’s", on => drawMode(BDH, "birds", on));
  const hzCritters = hzBox("critters-hazel", CRH.mode !== "js", "🐿️ the squirrels and the beavers drawn by Hazel (draw/Critters.hz): squirrels running, sitting, scolding; beavers swimming, gnawing, carrying logs; every pixel the same as the JavaScript’s", on => drawMode(CRH, "critters", on));
  const hzRabbits = hzBox("rabbits-hazel", RBH.mode !== "js", "🐇 the rabbits drawn by Hazel (draw/Rabbits.hz): the wild rabbits sitting, nibbling, hopping, and Clover waiting in her saddle, or ridden, with the rider’s pack and kit and the reins; every pixel the same as the JavaScript’s", on => drawMode(RBH, "rabbits", on));
  const hzVillagers = hzBox("villagers-hazel", VLH.mode !== "js", "🧑‍🌾 the villagers drawn by Hazel (draw/Villagers.hz): standing, walking and busy at their rooms’ work, each with its look; every pixel the same as the JavaScript’s", on => drawMode(VLH, "villagers", on));
  const hzRides = hzBox("rides-hazel", RDH.mode !== "js", "🪼 the magic carpet and the jellyfish drawn by Hazel (draw/Rides.hz): the carpet rippling, its fringe and the wind; the jellyfish beating, its arms trailing, glowing after a rainbow; every pixel the same as the JavaScript’s", on => drawMode(RDH, "rides", on));
  const hzGnome = hzBox("gnome-hazel", GNH.mode !== "js", "🧙 the gnome drawn by Hazel (draw/Gnome.hz facing us, draw/GnomeSide.hz from the side): dad, mom, the girl or the boy, standing, climbing, cheering, running, jumping, swimming, riding, his gear and lantern; every pixel the same as the JavaScript’s", on => drawMode(GNH, "gnome", on));
  const hzFlowers = hzBox("flowers-hazel", FLH.mode !== "js", "🌼 the flowers drawn by Hazel (draw/Flowers.hz): daisies, poppies, bluebells, buttercups and lupines bending and fluttering in the wind; every pixel the same as the JavaScript’s", on => drawMode(FLH, "flowers", on));
  const hzMagic = hzBox("magic-hazel", MGH.mode !== "js", "🌈 the magic drawn by Hazel (draw/Magic.hz): the coins spinning, the rainbow clouds and the beams of light when one is taken; every pixel the same as the JavaScript’s", on => drawMode(MGH, "magic", on));
  const hzBits = hzBox("bits-hazel", BTH.mode !== "js", "🪨 the boulders, the hearts and the bits flying drawn by Hazel (draw/Bits.hz): the stones shaking before they fall, the hearts beating on their glow, the dirt and the cat tail’s fire; every pixel the same as the JavaScript’s", on => drawMode(BTH, "bits", on));
  const hzWeather = hzBox("weather-hazel", WTH.mode !== "js", "🌧️ the weather drawn by Hazel (draw/Weather.hz): the rain’s streaks in a shower, and the leaves and petals the wind tears off; every pixel the same as the JavaScript’s", on => drawMode(WTH, "weather", on));
  const hzDark = hzBox("dark-hazel", DKH.mode !== "js", "🌑 the dark under the ground worked out by Hazel (draw/Dark.hz): each tile darker the deeper it is, lit by the lantern, the lamps, the gems and the caves’ glow; every pixel the same as the JavaScript’s", on => drawMode(DKH, "dark", on));
  const hzPlants = hzBox("plants-hazel", PLH.mode !== "js", "🌿 the rivers’ plants drawn by Hazel (draw/Plants.hz): tape grass, pondweed and milfoil swaying in the current, reeds and bulrushes, the lilies’ roots and stems, and over the water their pads and the lotuses; every pixel the same as the JavaScript’s", on => drawMode(PLH, "plants", on));
  const hzWorks = hzBox("works-hazel", WKH.mode !== "js", "🏘️ the village’s works drawn by Hazel (draw/Works.hz): the porches over the hatches, the chimneys, light shafts and air shafts, their pipes and beams, and the smoke; every pixel the same as the JavaScript’s", on => drawMode(WKH, "works", on));
  const hzLodges = hzBox("lodges-hazel", LDH.mode !== "js", "🦫 the beavers’ lodges and dams drawn by Hazel (draw/Lodges.hz): the lodges placed, the dams’ logs stacked to the water and their stakes; every pixel the same as the JavaScript’s", on => drawMode(LDH, "lodges", on));
  const hzWet = hzBox("wet-hazel", WAH.mode !== "js", "🌊 the open water drawn by Hazel (draw/OpenWater.hz): the rivers, the caves’ pools and the flooded tunnels, their waves in the wind, read from the world’s own arrays; every pixel the same as the JavaScript’s", on => drawMode(WAH, "wet", on));
  const hzDrawNote = document.createElement("p"); hzDrawNote.className = "muted speed-hint"; hzDrawNote.id = "draw-ports-note";
  const hzWaterNote = document.createElement("p"); hzWaterNote.className = "muted speed-hint"; hzWaterNote.id = "water-act-note";
  const hzPlan = hzBox("plan-hazel", PLAN.hazel, "🗺️ the speed run's planning in Hazel (Plan.hz): the order of the things, the trees' parts, the nearest gem, the dig's next chunk; with the way, about 5 to 6 times", on => { PLAN.hazel = on; keep("plan", on ? "hazel" : "js"); });
  const hzRivers = hzBox("rivers-hazel", RIVERS.hazel, "🌧️ the rivers held at their level, the pumps, the rain and the drying in Hazel (Rivers.hz): about 12 times", on => { RIVERS.hazel = on; keep("rivers", on ? "hazel" : "js"); });
  const hzFolk = hzBox("folk-hazel", FOLK.hazel, "🐿️ the villagers walking, the squirrels, the insects and the hawks in Hazel (Folk.hz): the villagers and squirrels about 20 times", on => { FOLK.hazel = on; keep("folk", on ? "hazel" : "js"); });
  const hzWay = hzBox("way-hazel", WAY.hazelOn, "🧭 the speed run's way in Hazel (Path.hz): the same ways; with the planning, about 5 to 6 times", on => { WAY.hazelOn = on; keep("way", on ? "hazel" : "js"); });
  const hzHint = document.createElement("p"); hzHint.className = "muted speed-hint"; hzHint.textContent = "Each gives every tile the very same water, and the speed run the very same way, as the page's JavaScript does; they are here to profile and measure Hazel against it. Measured in the speed run from one saved world (^report(74), 2026-11-30), each part against the same part in JavaScript: the water about 15 times, the rivers about 12, the villagers and squirrels about 20, the speed run's plan and way together about 5 to 6. The water is most of a step's work, so with it in Hazel the game steps several times as slowly. ?water=hazel and ?way=hazel turn them on for one visit.";
  // (0.0.169; Matthew, 2026-11-30: "Move the Hazel vs JS flags into their own top-level sub menu") ⚡ and 🔬 in ⚙️'s own tab, ⚖️ Hazel or JavaScript
  { const box = $("gw-hazel-js"); if (box) box.append(balCap, balRow, balNote, hzCap, hzWater, hzWaterAct, hzWaterNote, hzRivers, hzFolk, hzWay, hzPlan, hzSky, hzGround, hzWalls, hzTunnels, hzSurface, hzRooms, hzFixtures, hzHouses, hzTrees, hzThings, hzDrift, hzTakes, hzMake, hzLodges, hzWorks, hzPlants, hzDark, hzWeather, hzBits, hzMagic, hzFlowers, hzProps, hzPebbles, hzBoulders, hzCaveLife, hzBeavers, hzCaves, hzWild, hzBirds, hzCritters, hzRabbits, hzVillagers, hzRides, hzGnome, hzWet, hzDrawNote, hzHint); if (box) { box.insertBefore(balSpin, balNote); const only = document.createElement("p"); only.className = "muted rules-note"; only.id = "balance-only"; balNote.after(only); refreshBalance(); } waterNote(); drawPortsNote(); }
  if (window.OracleAdvanced) window.OracleAdvanced.panel({
    extras: [...($("gw-hazel-js") ? [] : [balCap, balRow, balNote, hzCap, hzWater, hzWaterAct, hzWaterNote, hzRivers, hzFolk, hzWay, hzPlan, hzSky, hzGround, hzWalls, hzTunnels, hzSurface, hzRooms, hzFixtures, hzHouses, hzTrees, hzThings, hzDrift, hzTakes, hzMake, hzLodges, hzWorks, hzPlants, hzDark, hzWeather, hzBits, hzMagic, hzFlowers, hzProps, hzPebbles, hzBoulders, hzCaveLife, hzBeavers, hzCaves, hzWild, hzBirds, hzCritters, hzRabbits, hzVillagers, hzRides, hzGnome, hzWet, hzDrawNote, hzHint]), bugCap, bugRow, bugOut, bugHint, tpCap, tpRow, tpOut, tpHint],
    holder: $("advanced"), name: "Gnome world", built: () => S.built, libAt: () => 0, keysIn: null,
    mode: () => ({ asked: S.built && S.built.compiled ? "compiled" : "interpreted", error: null }),
    about: "600 of the gnome's steps through Hazel, running and jumping",
    work: async say => {
      const h = H(); if (!h || !S.g) return { data: { hazel: false }, text: ["Hazel was not ready, so nothing was timed in it"] };
      say("🧪 measuring: 600 steps…"); let g = S.g; const t0 = performance.now();
      for (let n = 0; n < 600; n++) g = h.step(g, near(g), { dx: n % 120 < 60 ? 1 : -1, up: n % 40 < 10, down: false, jump: n % 40 === 0 });
      const ms = (performance.now() - t0) / 600;
      return { data: { step: +ms.toFixed(4) }, text: [`a step of the gnome through Hazel: ${ms.toFixed(3)} ms`] };
    },
  });
  if (Q.has("test")) window.WorldTest = { gemFound, gem, spriteCache, SPRITES, birdBody, BIRD, bushSprite, drawSprite, strips, drawRabbit, gnomeProfile, RABBIT_FUR, cellWords, digSteps, ITEM, mat, wat, at, WH, WW, BOT, botPlan, dist, botEnter, botStand, botClimb, profile: gnomeProfile, front: gnome, map: () => { minimap(); return map2Cv; }, look: (x, y) => { S.camFix = x == null ? null : { x, y }; draw(); }, paintHouse, paintSmallHouse, squirrelBody, drawVillager, drawVillagerProfile, drawBusy, S, tick: n => { const h = H(); for (let i = 0; i < n; i++) tick(h); draw(); }, draw, near, code, at, mat, wat, fix, bg, stone, shape, surf0, treeMask, digOut, tile: () => T, drawPebbles, PERF, timedDraw: () => timedDraw(), lineCtx, lineScene, paintTall, leafyTree, drawLodge };
  if (Q.has("test")) Object.assign(window.WorldTest, { listen, voiceOf, spoken, hushTalk });
  if (Q.has("test")) Object.assign(window.WorldTest, { PAD, padPoll, padTaught, PAD_USUAL, mountToggle, rideOn, nextRide, tailJS, tailToggle, ridePop, ridePopOpen, ridePick, RIDEPOP });
  if (Q.has("test")) Object.assign(window.WorldTest, { CANVAS, newCanvas, dropCanvas, purgePictures, WATCH, bugReport, IOS });
  if (Q.has("test")) Object.assign(window.WorldTest, { SKYC, skyClouds, cloudArt, storminess });   // (0.0.125: the sky)
  if (Q.has("test")) Object.assign(window.WorldTest, { GEMAIM, gemAim, hasFinder, gemCompass, HEADTOP, draw, keepWorldNow, mergeText, saveText, snapshot });   // (0.0.126: the gem finder)
  if (Q.has("test")) Object.assign(window.WorldTest, { CAVE, CAVEFX, caveLife });
  if (Q.has("test")) Object.assign(window.WorldTest, { rideToggle, nearClover, errors: () => WATCH.errors.slice(), ALL });   // (2026-12-01: node/world-run.mjs)
  if (Q.has("test")) Object.assign(window.WorldTest, { jellyJS, jellyStep, jellyToggle, jellyGlow, drawJelly });   // (0.0.146)
  // (0.0.140: the levels: one built fresh, as the level check reads it; the vortex's journey)
  if (Q.has("test")) Object.assign(window.WorldTest, { LEVELS, levelOf, travel, vortexStep, rainbowsStep, catHeadFound, digOK,
    freshLevel: id => { S.level = String(id); S.seed = levelOf(id).seed; S.away = {}; S.points = 0; build(H(), S.seed); digButton(); return S.level; } });   // (0.0.127: the caverns)
  if (Q.has("test")) Object.assign(window.WorldTest, { waterSame, waterPasses, waterPassesRef, WATER, PORES, FLOW, CLING, root });   // (^ticket(904))
  if (Q.has("test")) Object.assign(window.WorldTest, { WAY, wayJS, wayCode, wayWindow, rockSet, botPlanOld, waySame, PLAN, planSame, RIVERS, riversSame, FOLK, folkSame });   // (^ticket(905))
  if (Q.has("test")) Object.assign(window.WorldTest, { botItemOrder, timeSpeedRun, TP, wakeTill, wakeAll, waterStep, setRules, H, rideJS, rideStep, boulderJS, bouldersStep, pickupJS, pickups, windJS, windStep, bunnyJS, bunnyStep, bunniesStep, frogJS, frogStep, wildStep, songJS, swimJS, songStep, swimStep, keepWorld });   // (0.0.130: the speed run's order of the things; ⏱)
  // (^ticket(873): the speed run's steps alone, timed, no drawing: up to n, while the run is on and not yet at its dig)
  if (Q.has("test")) Object.assign(window.WorldTest, { steps: (n, any) => { const h = H(); const t0 = performance.now(); let k = 0; for (; k < n && (any || (BOT.on && BOT.phase !== "dig")); k++) tick(h); return { k, ms: performance.now() - t0 }; } });   // (any: steps with or without the speed run)   // (0.0.115: the canvases kept, ^ticket(852))   // (0.0.112: the 🎮 controller, driven by hand where frames do not come)
  // (^ticket(908), trial) for node/sky-frames.mjs: the sky's parts (the JavaScript, the Hazel ways' calls and their replays) and
  // the drawing context swapped, so a check can draw the sky alone onto a canvas of its own, or time a part of it
  if (Q.has("test")) Object.assign(window.WorldTest, { SKYH, SKYC, skyBuild, skyLayer, skyLayerJS, skyView, skyOfSeed, skyPaintList, skyPaintBuf, storminess, cloudArt,
    getCtx: () => ctx, setCtx: g => { const k = ctx; ctx = g; return k; }, realCtx, canvas: cv, PERF,
    // (what a page carries from its own past that a save does not, set as a fresh page has it, so two pages loaded from one save draw alike)
    settle: () => { sweep = 1; wetFrom = 0; cloverLook = 0; plainOf = null; return true; }, TNOW,
    GNH, gnomeBuild, gnomeCall, gnomeJS, gnomeLook, gnome, GSH, gnomeSideBuild, gnomeSideCall, gnomeProfileJS, gnomeProfile, RDH, ridesBuild, carpetLayer, carpetLayerJS, carpetCall, carpetRipple, jellyLayer, jellyLayerJS, jellyCall, jellyRings, VLH, villagersBuild, villagersLayer, villagersLayerJS, villagersCall, RBH, rabbitsBuild, rabbitsLayer, rabbitsLayerJS, rabbitsCall, riderLayer, riderLayerJS, CRH, crittersBuild, squirrelsLayer, squirrelsLayerJS, squirrelsCall, squirrelPlaces, beaversLayer, beaversLayerJS, beaversCall, KEYH, keysInstall, keyDownJS, keyUpJS, PBH, pebblesBuild, pebblesStep, pebblesStepJS, BOH, bouldersBuild, bouldersStep, CSH, CDICE, cavesStepBuild, cavesStepJS, BVH, beaversStep, beaversStepJS, fellView, treePieces, BDH, birdsBuild, birdsCallBuild, birdsLayer, birdsLayerJS, birdsCall, skyBirdsLayer, skyBirdsLayerJS, SKYC, WDH, wildBuild, wildLayer, wildLayerJS, wildPaintCall, CVH, cavesBuild, cavesLayer, cavesLayerJS, cavesCall, cavesStep, PRH, propsBuild, shroomsLayer, shroomsLayerJS, shroomsCall, pilesLayer, pilesLayerJS, pilesCall, FLH, flowersBuild, flowersLayer, flowersLayerJS, flowersCall, MGH, magicBuild, coinsLayer, coinsCall, rainbowsLayer, rainbowsCall, drawCoins, drawRainbows, BTH, bitsBuild, bouldersLayer, bouldersLayerJS, bouldersCall, bitsLayer, bitsLayerJS, bitsCall, WTH, weatherBuild, rainLayer, rainLayerJS, rainCall, leavesLayer, leavesLayerJS, leavesCall, DKH, darkBuild, darkLayer, darkLayerJS, darkCall, darkImg, PLH, plantsBuild, plantsLayer, plantsLayerJS, plantsCall, liliesLayer, liliesLayerJS, liliesCall, WKH, worksBuild, worksLayer, worksLayerJS, worksCall, LDH, lodgesBuild, lodgesLayer, lodgesLayerJS, lodgesCall, HSH, housesBuild, housePaint, TRH, treesBuild, ITH, thingsBuild, DFH, driftBuild, TKH, takesBuild, MKH, makeBuild, landJS, stonesJS, wetJS, underJS, riversJS, gemsJS, bouldersJS, shapeSurfaceJS, cavernsJS, pondsJS, villageCarveJS, greatFixJS, handCarveJS, podJS, superSpotJS, finderJS, dryJS, gemCountJS, makeLand, makeWet, makeUnder, makeRivers, FXH, fixturesBuild, fixturesLayer, fixturesLayerJS, fixturesCall, stairTrees, RMH, roomsBuild, roomsLayer, roomsLayerJS, roomsCall, SFH, surfaceBuild, surfaceLayer, surfaceLayerJS, surfaceCall, surfaceView, topsoilCol, TNH, tunnelsBuild, tunnelsLayer, tunnelsLayerJS, tunnelsCall, WLH, wallsBuild, wallsLayer, wallsLayerJS, wallsCall, WAH, wetBuild, waterLayer, waterLayerJS, wetCall, wetView, replayCalls });
  if (Q.has("test")) Object.assign(window.WorldTest, { GRH, groundBuild, groundLayer, groundLayerJS, groundView, groundCall, replayCalls, groundCol });   // (^ticket(908), trial: the ground)
  if (Q.has("test")) Object.assign(window.WorldTest, { snapshot, saveText, readSave, loadText, restartNow: () => restartNow(H()), askRestart, stopBot, digest, bot: on => { if (on !== BOT.on) $("run").click(); return BOT.on; }, carpetToggle, carpetHits, carpetTop, flyJS });
  // ---- (0.0.164) The screen (Matthew, 2026-11-30: "Let's move the long paragraphs of text into other panels, initially hidden.
  // Like 'about'. Let's support the code-next-to-world view, each full screen with a drag bar vertically separating them as the
  // non-default (show code during tour) view. Let's have the default view be fullscreen. ... Let's also offer a more organized
  // menu system, which becomes full screen when we toggle it (settings gear?). The advanced stuff is one sub-panel of settings.")
  // html.gw-app (index.html sets it): the game is the whole window, the buttons over it top right (gw-hud: ⚙️ the menu, 📜 the
  // code, 🎮 the controller on the screen, ⏸, ⛶ full screen). ⚙️ opens the menu over everything, its parts as tabs (🌍 Play,
  // 💾 Saves, 🔊 Sound, 🎮 Controls, 📜 Code, 📖 About, ⚙️ Advanced): the page's buttons and words, moved there; the world waits
  // while it is open (S.menu). 📜: html.gw-code, the rules on the left and the game on the right, each the window's height, the
  // divider between them (shared/divider.js, its share kept as before)
  const ROOT = document.documentElement, MENU = $("gw-menu");
  S.menu = false;
  let menuLast = kept("menu-panel", "play");
  function menuPanel(name) {
    if (!MENU.querySelector(`.gw-panel[data-panel="${name}"]`)) name = "play";
    menuLast = name; keep("menu-panel", name);
    for (const t of MENU.querySelectorAll(".gw-menu-tabs [data-panel]")) t.setAttribute("aria-selected", String(t.dataset.panel === name));
    for (const x of MENU.querySelectorAll(".gw-panel")) x.hidden = x.dataset.panel !== name;
    if (name === "advanced") { const d = document.querySelector("#advanced > details"); if (d) d.open = true; }   // (a panel of its own: open)
  }
  function menuOpen(on, panel) {
    if (!MENU) return;
    if (on) { for (const k in S.keys) S.keys[k] = false; padLetGo(); S.menu = true; MENU.hidden = false; menuPanel(panel || menuLast);
      const t = MENU.querySelector('.gw-menu-tabs [aria-selected="true"]'); if (t) t.focus({ preventScroll: true }); }
    else { MENU.hidden = true; S.menu = false; }
    $("menu-btn").setAttribute("aria-expanded", String(!!on));
  }
  if (MENU) {
    $("menu-btn").addEventListener("click", () => { menuOpen(MENU.hidden); $("menu-btn").blur(); });
    $("menu-close").addEventListener("click", () => menuOpen(false));
    MENU.querySelector(".gw-menu-tabs").addEventListener("click", e => { const t = e.target.closest("[data-panel]"); if (t) menuPanel(t.dataset.panel); });
    // (what starts the world going, or brings another into it, goes back to the game first: a new world, 🔄 (its question over
    // the game), 🏃, 🕳️, 📂 and 🧩 (their file chosen over the game), and ⚙️ Advanced's ⏱, which times the game as it plays)
    MENU.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.closest("#new, #restart, #run, #digall, #load, #merge, #tour-menu") || /^⏱ time the speed run/.test(b.textContent || "")) menuOpen(false); }, true);
    addEventListener("keydown", e => { if (e.key === "Escape" && !MENU.hidden && !document.querySelector("dialog[open]")) { e.preventDefault(); e.stopPropagation(); menuOpen(false); } }, true);
  }
  // (beside the code, the buttons over the game go into the code's own head, where they cover nothing of the game; with the game
  // over the code, in a narrow window, they stay over the game)
  const HUD = $("gw-hud"), HUD_HOME = HUD && HUD.parentElement;
  function hudPlace() {
    const head = document.querySelector(".gw-code-head"); if (!HUD || !head) return;
    const side = ROOT.classList.contains("gw-code") && innerWidth > 900, into = side ? head : HUD_HOME;
    if (HUD.parentElement !== into) { if (side) head.insertBefore(HUD, $("code-close")); else HUD_HOME.insertBefore(HUD, $("gw-menu")); }
    HUD.classList.toggle("in-code", side);
    hudBox();
  }
  // (where the buttons over the game are, in the canvas's pixels, for the game's own words and map to keep clear of: none beside the code)
  function hudBox() {
    if (!HUD || HUD.classList.contains("in-code") || !ROOT.classList.contains("gw-app")) { S.hudCss = null; S.dirty = true; return; }
    const cr = cv.getBoundingClientRect(), hr = HUD.getBoundingClientRect();
    S.hudCss = hr.width ? { left: hr.left - cr.left, bottom: hr.bottom - cr.top } : null; S.dirty = true;   // (CSS pixels; fit() scales them to the canvas's)
  }
  addEventListener("resize", () => hudPlace());
  function codeView(on) {
    ROOT.classList.toggle("gw-code", on); hudPlace();
    for (const id of ["code-btn", "code-menu"]) { const x = $(id); if (x) x.setAttribute("aria-pressed", String(on)); }
    if (window.OracleDivider) window.OracleDivider.set();   // (the kept share, at the width there is now)
    setTimeout(() => { S.dirty = true; draw(); touchPlace(); }, 0);
  }
  { const b = $("code-btn"), m = $("code-menu"), c = $("code-close");
    if (b) b.addEventListener("click", () => { codeView(!ROOT.classList.contains("gw-code")); b.blur(); });
    if (m) m.addEventListener("click", () => { codeView(!ROOT.classList.contains("gw-code")); menuOpen(false); });
    if (c) c.addEventListener("click", () => codeView(false)); }
  // ⛶: the browser's own full screen, of the whole page (the code beside the world too); where a page cannot have it (an iPhone), none
  { const b = $("full-btn"), can = !!(ROOT.requestFullscreen || ROOT.webkitRequestFullscreen), now = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (b && !can) b.hidden = true;
    if (b && can) {
      const sync = () => { b.setAttribute("aria-pressed", String(now())); b.title = now() ? "Leave full screen" : "Full screen"; };
      b.addEventListener("click", () => { try { if (now()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (ROOT.requestFullscreen || ROOT.webkitRequestFullscreen).call(ROOT); } catch (e) { /* refused */ } b.blur(); });
      document.addEventListener("fullscreenchange", sync); document.addEventListener("webkitfullscreenchange", sync); sync(); } }
  // 🎮: the controller on the screen shown or hidden (kept), here and in the menu's 🎮 Controls
  function touchWant(on) {
    TOUCH.want = !!on; keep("touchpad", TOUCH.want);
    for (const id of ["touch-btn", "touch-menu"]) { const x = $(id); if (x) x.setAttribute("aria-pressed", String(TOUCH.want)); }
    padStart();
  }
  for (const id of ["touch-btn", "touch-menu"]) { const x = $(id); if (x) x.addEventListener("click", () => { touchWant(!TOUCH.want); x.blur(); }); }
  // (shown or not; and 🎮 that offers it, only while no game controller is connected)
  function touchShow(on, offer) {
    const b = $("touch-btn"); if (b && b.hidden !== !offer) b.hidden = !offer;
    if (on === TOUCH.shown) return;
    TOUCH.shown = on;
    if (!TOUCH.el) touchBuild();
    TOUCH.el.hidden = !on;
    if (!on) { for (const x of TOUCH.pad.buttons) { x.pressed = false; x.value = 0; x.tok++; } for (const x of TOUCH.el.querySelectorAll(".down")) x.classList.remove("down"); }
    touchPlace();
  }
  // (a press holds its button down until the finger, or the mouse, lets go, and for 70 ms at least, so a tap shorter than a frame is seen)
  function touchSet(i, on, x) {
    const b = TOUCH.pad.buttons[i], tok = ++b.tok;
    if (on) { b.pressed = true; b.value = 1; b.at = performance.now(); if (x) x.classList.add("down"); return; }
    if (!b.pressed) return;
    setTimeout(() => { if (b.tok !== tok) return; b.pressed = false; b.value = 0; if (x) x.classList.remove("down"); }, Math.max(0, b.at + 70 - performance.now()));
  }
  function touchBuild() {
    const el = (tag, attrs, kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); for (const c of [].concat(kids || [])) e.append(c); return e; };
    const hold = (x, i) => {
      x.addEventListener("pointerdown", e => { e.preventDefault(); try { x.setPointerCapture(e.pointerId); } catch (_) { /* a synthetic press */ } touchSet(i, true, x); });
      for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) x.addEventListener(k, () => touchSet(i, false, x));
      x.addEventListener("contextmenu", e => e.preventDefault());
      return x; };
    const btn = (cls, i, name) => { const x = hold(el("button", { type: "button", class: cls, "aria-label": name }, [name, el("small")]), i); x.dataset.b = i; return x; };
    // (the arrows: where a finger is on the cross, from its middle, is the direction, a diagonal between two arms; it slides from one to the next)
    const arm = (cls, sign) => el("div", { class: "arm " + cls }, sign);
    const arms = { 12: arm("u", "▲"), 13: arm("d", "▼"), 14: arm("l", "◀"), 15: arm("r", "▶") };
    const dpad = el("div", { class: "dpad pad", role: "group", "aria-label": "arrows" }, [el("div", { class: "hub" }), ...Object.values(arms)]);
    let held = null;
    const aim = e => {
      const r = dpad.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1;
      const far = Math.hypot(dx, dy) > 0.18, a = Math.atan2(dy, dx), c = Math.cos(a), sn = Math.sin(a);
      const on = { 12: far && sn < -0.38, 13: far && sn > 0.38, 14: far && c < -0.38, 15: far && c > 0.38 };
      for (const i in on) if (on[i] !== TOUCH.pad.buttons[i].pressed || on[i]) touchSet(+i, on[i], arms[i]);
    };
    dpad.addEventListener("pointerdown", e => { e.preventDefault(); held = e.pointerId; try { dpad.setPointerCapture(e.pointerId); } catch (_) { /* a synthetic press */ } aim(e); });
    dpad.addEventListener("pointermove", e => { if (e.pointerId === held) aim(e); });
    for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) dpad.addEventListener(k, e => { if (e.pointerId !== held) return; held = null; for (const i in arms) touchSet(+i, false, arms[i]); });
    dpad.addEventListener("contextmenu", e => e.preventDefault());
    const abxy = el("div", { class: "abxy pad", role: "group", "aria-label": "buttons" }, [btn("bx", 3, "X"), btn("by", 2, "Y"), btn("ba", 1, "A"), btn("bb", 0, "B")]);
    TOUCH.el = el("div", { class: "touchpad", id: "touchpad", hidden: "", "aria-label": "The controller on the screen" }, [
      el("div", { class: "half l" }, [btn("sh", 4, "L"), dpad, el("div", { class: "sms" }, [btn("sm", 8, "select")])]),
      el("div", { class: "half r" }, [btn("sh", 5, "R"), el("div", { class: "sms" }, [btn("sm", 9, "start")]), abxy])]);
    document.body.append(TOUCH.el);
    TOUCH.keys = ""; touchLabels();
  }
  // (each button shows what it does, as its layout says: the action's emoji under its letter; a button with none, faint)
  const TOUCH_MARK = { jump: "⬆️", dash: "💨", dig: "⛏️", build: "🪵", ride: "🐇", listen: "🔊", pause: "⏸", map: "🗺️" };
  function touchLabels() {
    if (!TOUCH.el) return;
    const k = padLayouts()[TOUCH_ID], lay = PAD.id === TOUCH_ID ? PAD.buttons : { ...TOUCH_USUAL, ...(k && typeof k === "object" ? k : {}) }, key = JSON.stringify(lay);
    if (key === TOUCH.keys) return;
    TOUCH.keys = key;
    for (const x of TOUCH.el.querySelectorAll("button[data-b]")) {
      const a = PAD_ACTIONS.find(([n]) => lay[n] === +x.dataset.b);
      x.lastChild.textContent = a ? TOUCH_MARK[a[0]] || "" : "";
      x.title = `${x.firstChild.textContent}: ${a ? a[1] : "nothing yet (⚙️ → 🎮 Controls → 🕹️ sets one)"}`;
      x.classList.toggle("idle", !a);
    }
  }
  // (beside the code, the controller is over the game's half of the window)
  function touchPlace() { if (!TOUCH.el) return; TOUCH.el.style.left = ROOT.classList.contains("gw-code") ? Math.max(0, Math.round(cv.getBoundingClientRect().left)) + "px" : ""; }
  if (window.ResizeObserver) { new ResizeObserver(() => { touchPlace(); hudBox(); }).observe(cv); if (HUD) new ResizeObserver(() => hudBox()).observe(HUD); }
  hudBox();
  for (const id of ["touch-btn", "touch-menu"]) { const x = $(id); if (x) x.setAttribute("aria-pressed", String(TOUCH.want)); }
  if (TOUCH.want) padStart();
  if (Q.has("test")) Object.assign(window.WorldTest, { TOUCH, touchWant, touchShow, touchLabels, menuOpen, menuPanel, codeView });
  // ---- (0.0.165) 🧭 The tour (Matthew, 2026-11-30: "a 'tour' report for Gnome World that's focused on touring the actual Hazel
  // code, side-by-side with doing an automated run through the world, to show each piece of code as it's relevant to what's being
  // shown on screen"). 🧭 opens the code beside the world and starts the speed run, two steps a frame (the screen's own pace,
  // twice over, so it can be followed); each step it looks at what is happening (tourWatch, from tick), and the first time a kind
  // of thing happens (a jump, a thing found, a villager's words, a climb, a dig, a gem, a boulder, the water, a beaver's tree, a
  // frog, roots, the way chosen), that stop is queued. Each stop is shown for 7 s at least: the code beside the world goes to the
  // Hazel definition behind it, lit (CSS's custom highlights), and a line over the code says what is happening and what it does
  const TOUR_STOPS = [
    { id: "plan", mod: "World", def: "plan", what: "The world, planned", say: "the land's rise and fall, the rock's layers, the rivers, the villages and the great trees, all laid out from the world's seed, once" },
    { id: "step", mod: "World", def: "step", what: "The gnome runs", say: "sixty times a second, the gnome's step: the tiles round it and the keys held in, where it goes and how fast" },
    { id: "wind", mod: "Wind", def: "step", what: "The wind", say: "the wind's wandering aim and its gusts, each step; the clouds, the grass and the trees lean with it" },
    { id: "jump", mod: "World", def: "step", what: "A jump", say: "a jump is the step's too: an upward speed, then gravity, a little each step" },
    { id: "pickup", mod: "Pickup", def: "step", what: "Something found", say: "what the gnome takes as it goes, things and hearts, from the tiles it touches" },
    { id: "greet", mod: "World", def: "greet", what: "A villager speaks", say: "what a villager says, by who they are and what the gnome has found so far" },
    { id: "bird", mod: "Bird", def: "step", what: "The birds", say: "the songbirds' minds: on the ground pecking, perched, flying between, and away from the gnome" },
    { id: "climb", mod: "World", def: "limbs", what: "Climbing a great tree", say: "a great tree's limbs, made once; the tiles they and their leaves fill let the gnome climb, in the step" },
    { id: "way", mod: "Path", def: "way", what: "The way to the next thing", say: "the speed run's way, an A* search over the world round the gnome (Hazel's when ⚙️ Advanced chooses it, the page's twin otherwise, step for step the same)" },
    { id: "dig", mod: "World", def: "finish", what: "Digging", say: "a tile dug, a timber set in it, the step finished: with dig_ahead, and dig_steps for how long each ground takes" },
    { id: "gem", mod: "World", def: "dig_steps", what: "A gem", say: "each kind of ground takes its own number of steps to dig, for each digger; a gem comes out with its tile" },
    { id: "boulder", mod: "Boulder", def: "step", what: "A boulder falls", say: "a boulder's wobble, its fall and where it lands" },
    { id: "swim", mod: "World", def: "step", what: "Swimming", say: "water in a tunnel: the step swims the gnome, slower, and counts its breath" },
    { id: "water", mod: "WaterAct", def: "down", what: "Water seeps", say: "the water's two passes, one Hazel action each step, on the page's own arrays: a tile read with let wa <- wat[a] in, written with wat[a] := v, in place" },
    { id: "beaver", mod: "World", def: "beaver", what: "A beaver fells a tree", say: "a beaver's mind: rest, go to a tree, gnaw, drag the log, lay it in the dam; each choice of its next job" },
    { id: "frog", mod: "Frog", def: "step", what: "A frog", say: "a frog's mind: pad to pad, into the water away from the gnome, its tongue out for a bug" },
    { id: "roots", mod: "World", def: "roots", what: "Roots grow", say: "a tree's roots and the threads among them, grown as the view comes near them" },
  ];
  const TOUR = { on: false, shown: new Set(), queue: [], at: 0, was: {} };
  const tourSay = document.createElement("p"); tourSay.className = "gw-tour-say"; tourSay.hidden = true; tourSay.setAttribute("aria-live", "polite");
  { const head = document.querySelector(".gw-code-head"); if (head) head.append(tourSay); }
  const tourEsc = t => String(t).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  // (the definition in its listing: from the comment lines just above its let to the comment lines above the next one, lit and scrolled to)
  function tourCode(mod, def) {
    const pre = document.querySelector(`.oracle-code pre[data-module="${mod}"]`); if (!pre) return;
    const text = pre.textContent, m = new RegExp("^let " + def + "\\b", "m").exec(text); if (!m) return;
    let a = m.index;
    while (a > 0) { const p0 = text.lastIndexOf("\n", a - 2); if (/^\s*#/.test(text.slice(p0 + 1, a - 1))) a = p0 + 1; else break; }
    const nx = text.indexOf("\nlet ", m.index + 4); let z = nx < 0 ? text.length : nx;
    while (z > a) { const p0 = text.lastIndexOf("\n", z - 1); if (p0 >= a && /^\s*#/.test(text.slice(p0 + 1, z))) z = p0; else break; }
    const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT); let off = 0, sN = null, sO = 0, eN = null, eO = 0;
    for (let nd; (nd = walker.nextNode()); ) { const L = nd.data.length; if (!sN && a < off + L) { sN = nd; sO = a - off; } if (z <= off + L) { eN = nd; eO = z - off; break; } off += L; }
    if (!sN || !eN) return;
    const r = document.createRange(); r.setStart(sN, sO); r.setEnd(eN, eO);
    if (window.CSS && CSS.highlights && window.Highlight) CSS.highlights.set("gw-tour", new Highlight(r));
    // (at once, and again as the listings settle: a listing still laying out moves what is under the scroll)
    const col = document.querySelector(".oracle-code"), head = document.querySelector(".gw-code-head"), at = TOUR.at;
    const go = () => { if (TOUR.at !== at) return; const rr = r.getBoundingClientRect(), cr = col.getBoundingClientRect(); col.scrollTop += rr.top - cr.top - (head ? head.offsetHeight : 0) - 12; };
    go(); setTimeout(go, 400); setTimeout(go, 1200);
  }
  function tourShow(id) {
    const st = TOUR_STOPS.find(x => x.id === id); if (!st) return;
    TOUR.shown.add(id); TOUR.at = performance.now();
    tourSay.innerHTML = `<b>🧭 ${tourEsc(st.what)}</b> <code>${st.mod}.${st.def}</code>: ${tourEsc(st.say)} <span class="gw-tour-n">${TOUR.shown.size} of ${TOUR_STOPS.length}</span>`;
    tourSay.hidden = false; tourCode(st.mod, st.def);
  }
  function waterInView() {
    const c0 = Math.max(0, Math.floor(S.cam.x)), c1 = Math.min(WW, Math.ceil(S.cam.x + VW)), r0 = Math.max(0, Math.floor(S.cam.y)), r1 = Math.min(WH - 1, Math.ceil(S.cam.y + VH));
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) { if (wakeTill[(r >> WSH) * WBC + (c >> WSH)] < S.frame) continue; const w = wat[r * WW + c]; if (w > 0.02 && w < 0.98) return true; }
    return false;
  }
  function tourWatch() {
    const g = S.g; if (!g || !TOUR.on) return;
    const w = TOUR.was, fire = id => { if (!TOUR.shown.has(id) && !TOUR.queue.includes(id)) TOUR.queue.push(id); };
    let items = 0; for (const it of S.items) if (it.taken) items++;
    // (0.0.166: a beaver's tree, a frog, a boulder count only in view, so the code shown is for what is on the screen)
    const inView = (x, y) => x >= S.cam.x - 1 && x <= S.cam.x + VW + 1 && y >= S.cam.y - 1 && y <= S.cam.y + VH + 1;
    let felled = 0, felledIn = 0; for (const t of S.trees) if (!t.alive) { felled++; if (inView(t.x, landY(t.x))) felledIn++; }
    const found = S.found || 0, roots = S.rootSets.length, gx = g.x / 1000, gy = g.y / 1000;
    if (g.vx) fire("step");
    if (Math.abs(S.windNow || 0) > 0.3) fire("wind");
    if (g.ev === 2) fire("jump");
    if (w.items != null && items > w.items) fire("pickup");
    if (S.talk) fire("greet");
    if (S.birds && S.birds.some(b => b.kind !== "hawk" && Math.abs(b.x - gx) < 10 && Math.abs(b.y - gy) < 6)) fire("bird");
    if (g.climb && BOT.phase === "trees") fire("climb");
    if (w.cur !== undefined && BOT.cur && BOT.cur !== w.cur) fire("way");
    if (g.ev === 1) fire("dig");
    if (w.found != null && found > w.found) fire("gem");
    if (S.boulders.some(b => b.falling && inView(b.c, b.r))) fire("boulder");
    if (g.swim) fire("swim");
    // (0.0.173: the tour's water is WaterAct's; its stop when a tile of water in view is moving: awake, neither dry nor full)
    if (S.frame % 30 === 0 && WATER.act && WATER.built && WATER.built.ok && waterInView()) fire("water");
    if (w.felledIn != null && felledIn > w.felledIn) fire("beaver");
    if (S.frogs && S.frogs.some(f => f.tongue === S.frame && inView(f.x, f.y))) fire("frog");
    if (w.roots != null && roots > w.roots) fire("roots");
    TOUR.was = { items, felled, felledIn, found, roots, cur: BOT.cur };
    if (TOUR.queue.length && performance.now() - TOUR.at > 7000) tourShow(TOUR.queue.shift());
  }
  function tourOn(on) {
    TOUR.on = !!on; S.tourWatch = TOUR.on ? tourWatch : null; S.tourSlow = TOUR.on ? 2 : 0;
    for (const id of ["tour-btn", "tour-menu"]) { const x = $(id); if (x) { x.setAttribute("aria-pressed", String(TOUR.on)); x.textContent = TOUR.on ? "🧭 Stop the tour" : id === "tour-btn" ? "🧭 Tour" : "🧭 Tour: the speed run, its Hazel beside it"; } }
    // (0.0.173: the tour's water is WaterAct's, the code it shows; the water's way put back after)
    if (TOUR.on) { TOUR.shown.clear(); TOUR.queue = ["plan", "step"]; TOUR.at = 0; TOUR.was = {}; if (!TOUR.water) TOUR.water = { act: WATER.act, hazel: WATER.hazel }; WATER.act = true; WATER.hazel = false; waterActOK(); codeView(true); if (!BOT.on) $("run").click(); }
    else { tourSay.hidden = true; if (window.CSS && CSS.highlights) CSS.highlights.delete("gw-tour"); if (TOUR.water) { WATER.act = TOUR.water.act; WATER.hazel = TOUR.water.hazel; TOUR.water = null; } }
  }
  for (const id of ["tour-btn", "tour-menu"]) { const x = $(id); if (x) x.addEventListener("click", () => { tourOn(!TOUR.on); x.blur(); }); }
  { const c = $("code-close"); if (c) c.addEventListener("click", () => { if (TOUR.on) tourOn(false); }); }
  if (Q.has("test")) Object.assign(window.WorldTest, { PAOT, JIT_SPECS, TABS, TOUR, TOUR_STOPS, tourOn, tourShow, tourWatch, tourCode, waterActOK, waterPassesAct, waterInView, LERP, frameAt: t => frameBody(t), treeMask });
  // (0.0.179; Matthew, of the link preview's picture: "Like that, but with our artwork": a scene of the game's own characters,
  // node/art-scene.mjs) the painters, and those that paint onto the game's canvas lent another, at a tile size given
  // (0.0.197; Matthew: "please extend [report 76] with code for drawing, and each drawn image") For node/draw-parts.mjs: each part
  // of the drawing ported to Hazel, its layer function (drawn into a lent canvas, the part alone) and its state (built or not)
  if (Q.has("test")) window.WorldTest.drawParts = {
    hz: { houses: HSH, trees: TRH, things: ITH, gnome: GNH, rides: RDH, villagers: VLH, rabbits: RBH, critters: CRH, birds: BDH, wild: WDH, caves: CVH, props: PRH, sky: SKYH, ground: GRH, wet: WAH, walls: WLH, tunnels: TNH, surface: SFH, rooms: RMH, fixtures: FXH, lodges: LDH, works: WKH, plants: PLH, dark: DKH, weather: WTH, bits: BTH, magic: MGH, flowers: FLH },
    layers: { skyLayer, groundLayer, waterLayer, wallsLayer, tunnelsLayer, surfaceLayer, roomsLayer, fixturesLayer, treeLaddersLayer, worksLayer, lodgesLayer, plantsLayer, liliesLayer,
              bouldersLayer, bitsLayer, coinsLayer, rainbowsLayer, flowersLayer, rainLayer, leavesLayer, darkLayer, shroomsLayer, pilesLayer, cavesLayer, wildLayer, birdsLayer, squirrelsLayer, beaversLayer, rabbitsLayer, villagersLayer, carpetLayer, jellyLayer,
              drawCaves, drawWild, drawSquirrels, beaversPlaced, drawBunnies, drawClover, villagerAway, drawCarpet, drawJelly, drawRider, gnome, gnomeProfile, skyBirds },
    storminess: () => storminess(), build: () => drawPortsBuild() };
  if (Q.has("test")) Object.assign(window.WorldTest, { art: { lend: (c, s, fn) => { const k = ctx, kT = T; ctx = c; T = s; try { return fn(); } finally { ctx = k; T = kT; } },
    gnome, gnomeProfile, drawRabbit, RABBIT_FUR, birdBody, BIRD, drawBug, drawFrog, drawJelly, drawCarpet, drawFlowers, leafyTree, cloudArt, squirrelBody, HEROES } });
  document.body.classList.add("js");
  // (0.0.108) a screen that can be touched, whatever else points at it (an iPad with its trackpad on): full screen keeps the pad (world.css)
  if (navigator.maxTouchPoints > 0) document.documentElement.classList.add("has-touch");
  draw();
})();
