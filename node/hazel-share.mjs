// node/hazel-share.mjs (2026-12-01; Matthew: "can you put a very slim progress bar at the bottom of the FPS metrics part of the
// HUD that says what percent of all code is Hazel in the current selection", and "as a rule, we will re-estimate as we go, and
// update this bar for each release"). Writes world/hazel-share.json: Gnome world's code by component, each with its Hazel (the
// .hz files it runs) and the JavaScript it replaces (world/app.js's functions, by name), in characters with comments left out,
// as ^report(77)'s survey counts them; and the JavaScript with no Hazel counterpart, which runs whatever is chosen. The page
// (world/app.js hazelShare) adds up, for what is chosen now, the Hazel running against the JavaScript running. The parts aot job
// runs this on every change, so the bar is re-estimated each release.
//   node node/hazel-share.mjs [out.json]
import fs from "node:fs";
const ROOT = new URL("../world/", import.meta.url), OUT = process.argv[2] || new URL("hazel-share.json", ROOT);
const app = fs.readFileSync(new URL("app.js", ROOT), "utf8"), version = JSON.parse(fs.readFileSync(new URL("../version.json", ROOT), "utf8")).number;
const jsCode = t => t.replace(/(^|[ \t])\/\/[^\n]*/gm, "$1").replace(/\n\n/g, "\n").length;
const hzCode = f => fs.readFileSync(new URL(f, ROOT), "utf8").replace(/#[^#]*#/g, "").length;
// (world/app.js's top-level functions and consts, each up to the next)
const lines = app.split("\n"), items = [];
// (2026-12-02: every top-level const starts its own piece, a table too: before, a table such as ITEM was counted with the function above it, hurt's 3.2k mostly the items' table)
lines.forEach((l, i) => { const m = l.match(/^  (?:async )?function (\w+)\(|^  const (\w+) = /); if (m) items.push([i, m[1] || m[2]]); });
const fns = items.map(([i, n], k) => [n, jsCode(lines.slice(i, k + 1 < items.length ? items[k + 1][0] : lines.length).join("\n"))]);
const fnText = new Map(items.map(([i, n], k) => [n, lines.slice(i, k + 1 < items.length ? items[k + 1][0] : lines.length).join("\n")]));
// (the JavaScript kept only as the other choice or as a check's reference, with no part of its own below: not counted at all)
const ALTS = /(JS$|Same$|Ref$|^bouldersStep$|LayerJS$)/;
// each component: its key (what the page asks to know whether it is Hazel now), its Hazel files, the JavaScript it replaces
const C = [
  ["rules", "the gnome's step, the world's plan, the cat tail, jellyfish, boulders, picking up, the wind, the creatures' minds", ["rules/World.hz", "rules/Ride.hz", "rules/Tail.hz", "rules/Jelly.hz", "rules/Boulder.hz", "rules/Pickup.hz", "rules/Wind.hz", "rules/Frog.hz", "rules/Fly.hz", "rules/Bird.hz", "rules/Bunny.hz", "rules/preamble.hz"],
    /^(swimJS|tailJS|jellyJS|boulderJS|pickupJS|windJS|frogJS|flyJS|bunnyJS)$/],
  ["water:act", "the water, as one action", ["rules/WaterAct.hz"], null], ["water:hazel", "the water, step by step", ["rules/Water.hz", "rules/water.hz"], null],
  ["water", "the water's JavaScript", [], /^(waterPasses|waterPassesRef|waterSame)$/],
  ["rivers", "the rivers and rain", ["rules/Rivers.hz"], /^(riversSame|waterTail)$/]   /* (2026-12-02: waterTail is the rivers' JavaScript twin: holding, pumps, rain, drying) */, ["plan", "the speed run's plan", ["rules/Plan.hz"], /^(planSame|botItemOrder|botTreeTargetsJS)$/]   /* (2026-12-02: botItemOrder is plan_order's JavaScript twin, planOrder's fallback) */, ["way", "the speed run's way", ["rules/Path.hz"], /^(wayJS|waySame)$/],
  ["folk", "villagers, squirrels, insects, hawks", ["rules/Folk.hz"], /^(folkSame|squirrelsJS|bugsJS|hawkJS|stepFlight|angle|flyTo)$/],
  ["pebbles", "the pebbles", ["step/Pebbles.hz"], /^pebblesStepJS$/], ["boulders", "the boulders' step", ["step/Boulders.hz"], /^bouldersStep$/],
  ["cavelife", "the caverns' bats and fish", ["step/Caves.hz"], /^cavesStepJS$/], ["beavers", "the beavers' step", ["rules/Beavers.hz"], /^(beaversStepJS|fellView|treePieces)$/],
  ["drift", "the world's drift: trees growing, beavers easing, smoke, sparks, leaves, the camera", ["step/Drift.hz"], /^(camStep|camStepJS|leavesStepJS|houseSmokeJS|leafGoJS)$/],
  ["make", "the ground as the world is made: land, places under it, rivers, stones, gems, boulders, slopes, caverns, water, villages' tiles, where the trees can be climbed, the coins, cat head gems and rainbow clouds a level places, the power ups and hearts in the villages and tree houses", ["make/Ground.hz", "make/Caverns.hz", "make/Village.hz", "make/Finish.hz", "make/Plants.hz", "make/Wild.hz", "make/Crowns.hz", "make/Placed.hz", "make/Roots.hz", "make/Greats.hz", "make/Dreamland.hz", "make/Dreamstars.hz", "make/dreamland-preamble.hz"], /^(placeRings|ringGroupsJS|halloweenHere|catTreeMask|bedsHere|starsOf|podsJS|villageJS|greatTreeJS|rootSetJS|greatCrown|tallCrown|crownBox|tallBoxJS|greatBoxJS|placeHandJS|placeGearJS|placeHeartsJS|placeGoodJS|planSmallJS|rootPlanJS|growLimbs|buildTreeMask|treeGraph|makeSquirrels|vortexOf|makeWild|wildPerches|makeVillagers|plantRiver|makeBunnies|superSpotJS|finderJS|dryJS|gemCountJS|villageCarveJS|greatFixJS|handCarveJS|podJS|handCarve|handAcross|landJS|planLerp|stonesJS|wetJS|underJS|blobJS|riversJS|slopeBanks|riverName|gemsJS|bouldersJS|shapeSurfaceJS|diggable|cavernsJS|pondsJS|caveBusy)$/],
  ["frogs", "the frogs', wild bunnies', villagers' and water birds' minds, writing them in place", ["step/Frogs.hz", "step/frog-preamble.hz", "step/Bunnies.hz", "step/bunny-preamble.hz", "step/Villagers.hz", "step/villager-preamble.hz", "step/Birds.hz", "step/bird-preamble.hz"], /^(frogStep|frogsStep|bunnyStep|villagerMoveHazel|swimStep|FROG_MODE|birdsStepJS)$/],
  ["effects", "the update's steps with effects, by call: a tile dug, things picked up", ["step/Dig.hz", "step/Pickups.hz", "step/dig-preamble.hz"], /^(digOut|pickupsNow|gemFound|catHeadFound|gemAim)$/],
  ["bot", "the speed run's bot: its headway, its steering, the dig's count and its chunks, its search over the whole world", ["step/Bot.hz", "step/bot-preamble.hz"], /^(botHands|digCount|digChunk|botPlanSearch|botEnter|botStand|botClimb|digRand)$/],
  ["minimap", "the map of the whole world", ["draw/Minimap.hz"], /^(minimap)$/],
  ["talk", "a villager's words, and its voice's pitch and rate", ["draw/Talk.hz"], /^(drawTalk|voiceToneJS)$/],
  ["items", "the things to find and the finder's aim", ["draw/Items.hz"], /^(drawItemsJS|drawAimJS)$/],
  ["hollow", "the stair tree's hollow", ["draw/Hollow.hz"], /^drawHollowJS$/],
  ["pointers", "the pointers at the edge of the view, the words floating up, the gnome's swimming marks and the beavers asleep in their lodges", ["draw/Pointers.hz"], /^(edgePointerJS|drawPointersJS|drawWordsJS|drawSwimMarksJS|lodgeBeaversJS)$/],
  ["hud", "the HUD: the overview map and its marks, the banner, the status lines, the cell's words, the air bar, the notes and the 📊 Developer box; the cell's words", ["draw/Hud.hz", "draw/HudText.hz", "draw/HudShare.hz", "draw/HudPerf.hz", "draw/HudMain.hz"], /^(hudMapMarksJS|hudMapJS|hudBannerJS|hudStatusJS|hudCellJS|hudAirJS|hudNotesJS|perfBoxJS|cellWordsJS|hudWordsJS|gemWords|statusWordsJS|shareBubbleJS|drawPerfJS|hazelShareByJS|hazelShareJS|hudJS|popWordJS|toggleMapJS|powerNoteJS)$/],
  ["tour", "the tour and the speed run's agenda: the tour's eye (each step, the stops it sees) and the agenda above the 📊 box (built with the HUD's part)", ["draw/HudTour.hz", "draw/HudAgenda.hz"], /^(tourWatchJS|tourResetJS|waterInView|agendaDrawJS)$/],
  ["pick", "the diggers' picture", ["draw/Pick.hz"], /^pickJS$/],
  ["clover", "Clover's way to dry land", ["step/Clover.hz"], /^dryLandJS$/],
  ["sprites", "placing the pictures: the trees swaying, opening and falling, the houses opening, the roots, every picture in its bands", ["draw/Sprites.hz"], /^(drawTreeJS|drawHouseJS|drawRootChunksJS|drawSwayingJS|drawSpriteJS|underTree)$/],
  ["tick", "the step: what happens each step and in what order, a faint and its waking, a chimney's smoke", ["step/Tick.hz"], /^(tickJS|driftEarlyJS|driftLateJS)$/],
  ["drive", "the gnome's step: the keys as a pad, the rules run for the gnome, the jellyfish, the carpet and Clover, the answer put back", ["step/Drive.hz", "step/Ride.hz"], /^(gnomeStepJS|jellyStepJS|carpetStepJS|rideStepJS|rideNear|rideWall|gnomeStepBoostJS|clearRun)$/],
  ["mount", "Clover not ridden (her hop out of the water, settling, nibbling, her ears) and the wild bunnies each step", ["step/Mount.hz"], /^(bunniesStepJS)$/],
  ["village", "the villagers each step: their walks and reach, turning to the gnome, the greeting", ["step/Village.hz"], /^(villagersStepJS|villagerMoveJS|villagerReachJS|villagerInitJS)$/],
  ["travel", "through the vortex: what the gnome carries, the level left kept, the level gone to made again or fresh, the gnome at the way out", ["step/Travel.hz"], /^(travelJS|arriveByJS)$/],
  ["watertail", "the water's hand-over to the rivers' rules: the rivers' cells, the drying tiles, the rain's drops, the land's top tiles", ["step/WaterTail.hz"], /^(waterTailHazelJS)$/],
  ["squirrels", "the squirrels: each step's hand-over to the folk's squirrel rule, and where each is drawn", ["step/Squirrels.hz"], /^(squirrelsStepJS|squirrelsHazelJS|squirrelPlacesJS)$/],
  ["steps", "the world's steps round their parts: the wind and the leaves, the wild ones, the beavers, the caverns", ["step/Steps.hz"], /^(windStepJS|wildDriveJS|beaversDriveJS|cavesDriveJS)$/],
  ["odds", "the update's small ones: the water's step and surface, the carpet's ripple, the beavers placed, the birds' rivers, a frog's lean, the jellyfish's glow and rings, digging's steps, a boulder there, the land's height, digging here", ["step/Odds.hz"], /^(waterStepJS|waterYJS|carpetRippleJS|beaversPlacedJS|birdRiversJS|frogLeanJS|jellyGlowJS|jellyRingsJS|digStepsJS|boulderAtJS|landYJS|digOKJS)$/],
  ["build", "the world's making in its order: the plan, the ground's kinds, each stage made in turn, the rides, the start, the world fresh", ["make/Build.hz"], /^(buildJS|lowered|buriedOut|portalsOf)$/],
  ["hands", "the making's hand-overs: the plan's rows packed for Hazel's making, its answers unpacked; a level made by hand, the land's slopes, the river at a column, a river's level, a villager in the water, the roots grown as the gnome goes", ["make/Hands.hz"], /^(makeLandJS|makeUnderJS|makeRiversJS|makeGemsJS|makeBouldersJS|makeWetJS|makeCavernsJS|makePondsJS|makeFinderJS|makeDryJS|makeHandJS|shapeSurfaceAllJS|riverAtJS|setLevelJS|villagerAwayJS|ensureRootsJS)$/],
  ["runbot", "the speed run's bot round its steps: its step, its next target, its targets and the rules' planning, its way, its report and its end", ["step/Run.hz", "step/RunEnd.hz", "step/RunPlan.hz", "step/RunWay.hz", "step/LevelRun.hz", "step/LevelWalk.hz"], /^(levelRunTargetsJS|levelRunStartJS|levelRunStopJS|levelRunStepJS|runCarpetOnJS|levelRunWalk|levelRunOut|levelRunWalkStep|botStepJS|botNextJS|botTargetsJS|botSkipJS|botReportJS|botRunDoneJS|botFinishJS|botPlanJS|botPlanOldJS|planOrderJS|planTreesOfJS|digCan|wayCode|rockSet|wayWindow)$/],
  ["misc", "the small game helpers: a cavern's bats and fish, a river held at its level, a dug tile's stones, the frame between two steps, the cat tail on or off, the storm's lightning, the sky's clouds; the tail's wag, the storm's strength, a great tree's lean and its ladder's, a house's door, a tree's reach, the tile size, a bird's perch; a tree's fields, a patch of roots letting its pictures go, the roots' patches to paint again, the works' grid, the gem finder had", ["step/Misc.hz", "draw/Misc.hz"], /^(caveLifeJS|holdRiverJS|dropStonesJS|lerpOnJS|lerpOffJS|tailToggleJS|skyLightningJS|skyCloudsJS|tailWagJS|storminessJS|treePushJS|ladderPushJS|insideHouseJS|treeReachJS|tileForJS|perchAtJS|perchIndexJS|treeFieldsJS|dropChunkJS|dirtyRootsXJS|dirtyRootsAtJS|worksGridFromJS|workSetJS|hasFinderJS)$/],
  ["input", "the game's input: its type (a control held or let go, a command, all let go), each device's events turned into it, and the router doing what each means to the game; the controller's other modes (🎯 set, 🎓 teach, the ride screen, paused); the controller on the screen; the controller's dialog", ["page/Input.hz", "page/PadModes.hz", "page/Touch.hz", "page/PadDialog.hz", "page/preamble.hz", "page/PadState.hz"], /^(keyDownJS|keyUpJS|padLearnJS|padTeachJS|padRideJS|padPausedJS|touchBuildJS|padDialogJS|padTaughtJS|padPlayJS|padUseJS|padLetGoJS|padButtonNameJS)$/],
  ["toggles", "the rides' toggles: the carpet and the jellyfish on or off, Clover ridden or not (her carrot first), a ride taken by name, the mount button choosing what to ride or getting off, the rides' menu", ["page/Toggles.hz", "page/RideMenu.hz", "page/RideState.hz"], /^(carpetToggleJS|jellyToggleJS|rideOntoJS|mountToggleJS|rideToggleJS|ridePopJS|nextRideJS|carpetHitsJS|jellyHitsJS|carpetAfterTripJS|rideHaveJS|ridesCanJS|rideWantedJS|rideOnJS|ridePickJS|nearCloverJS)$/],
  ["menus", "the ⚙️ menu: its panels, one shown and its tab selected; opening it (the keys let go, the last panel, its tab focused) and closing it; the heroes to be, painted, marked and chosen", ["page/Menus.hz"], /^(menuOpenJS|menuPanelJS|heroPickerJS|codeViewJS|hudPlaceJS|hudBoxJS|fitJS)$/],
  ["data", "the 📋 constant tables: the items, the birds, the bubble's parts and the rest, each of the page's tables filled again from Hazel's (^ticket(937))", ["data/Tables.hz"], /^(ITEM|BIRD|SHARE_CATS|STAY_JS|TREE_LOOK|CAT_TAIL|BOTH_DIGGERS|ACT|RIDES|CLOUD_DEPTHS|CLOUD_SIZES|NO_BHOP|NO_FLIGHT|RABBIT_FUR|HAWK_MODE|HAWK_NAME|ACT_CODE|NO_RIVER|BIRD_KIND|BIRD_MODE|BIRD_MODES|GEMS|HOUSE_ROOM|PETAL|RABBIT_POSE|FLY_KIND|BUG_KIND|CARPET|TOUR_STOPS|HEROES|ABOUT|CONSTELLATIONS|LEVEL_RUNS|CAT_COATS|OLD_BEARDS|FAST_FALL|PAD_ACTIONS|PAD_TEACH|PAD_PLACES|TOUCH_MARK|PAD_FROM_TEACH|PAD_USUAL|MUSIC|OWL_TONES)$/],
  ["music", "the music: the world's tunes as Hazel values, each played as Notes (a voice, MIDI keys, how long, how loud, the echo) on every sixteenth, in its band's style; and which plays where (the DJ: a state and its pure update, its cues mixed in); and the sound effects as data (Tones, Hisses, Runs of MIDI notes); it replaces shared/chip.js's stepsOf for them (not counted here: this counts world/app.js)", ["sound/preamble.hz", "sound/Tunes.hz", "sound/Music.hz", "sound/Dj.hz", "sound/Play.hz", "sound/Sfx.hz"], /^(placeOfGnomeJS|musicStepJS|dreamMusic|catMusic)$/],
  ["cache", "the picture cache: which pictures are kept, painted afresh or let go; a tree's picture's key, size and anchor", ["draw/Cache.hz"], /^(spriteJS|treeSpriteJS|stripOfJS|blitRowsJS)$/],
  ["canvas", "the canvases: each made, given again from the pool, let go of and counted, and every picture let go of when one cannot be made", ["draw/Canvas.hz"], /^(newCanvasJS|dropCanvasJS|emptyPoolJS|purgePicturesJS)$/],
  ["line", "line art: the booklet's and the zine's line canvas, each shape outlined and the shading left out, and its colors' tests", ["draw/Line.hz"], /^(lineCtxJS|faintColJS|darkColJS|lineSceneJS)$/],
  ["small", "the drawing's small helpers: a tile's stones, the ground's colors, the wind's sway, the carpet's bob, the ladder's tree, the painting budget", ["draw/Small.hz"], /^(stonesInJS|hexRGBJS|groundColJS|swayJS|carpetBobJS|ladderTreeJS|paintOKJS)$/],
  ["frame", "the frame: the camera, the sky's drift, what is in view, the stair tree's opening, the gnome's pose and its sparks, the order of every layer", ["draw/Frame.hz"], /^drawJS$/],
  ["takes", "the coins, rainbow clouds, vortex and hearts a step takes, a fallen tree's limbs, and the party", ["step/Takes.hz", "step/Fall.hz", "step/fall-preamble.hz", "step/Party.hz", "step/party-preamble.hz", "step/Dreams.hz", "step/dreams-preamble.hz", "step/Trophies.hz"], /^(trophyWatchJS|checkersStep|celebrate|ringsStep|sleepStep|sleepTry|wokeUp|dreamWayJS|forgetDreamsJS|coinsStep|rainbowsStep|vortexStepJS|hurt|fallenOf|coinsStepJS|rainbowsStepJS|vortexStepJS|portalsStepJS|heartsBackJS|rainbowBurst|jellyPoof|jellyPulsed|partyMoveJS|spray|PARTY)$/],
  ["sky", "the sky", ["draw/Sky.hz"], /^(skyLayerJS|skyPaintBuf|skyPaintList|cloudArt|skyFlashJS|drawSkyClouds|drawTentJS|drawSleepSignJS|drawRingJS|drawRingPopJS|hslPacked|hueWrap|starLinesJS|starPathJS|drawStarJS|drawStarPopJS|catNightJS|catHillJS|batSilJS|catCloudPaintJS|catCloudShapeJS|dreamLayerJS|celebrateSkyJS|dreamSkyJS|bedsLayerJS|moodLayerJS|catSkyJS)$/], ["ground", "the ground", ["draw/Ground.hz"], /^(groundLayerJS|slopeTri)$/],
  ["wet", "the open water", ["draw/OpenWater.hz"], /^waterLayerJS$/], ["walls", "the walls", ["draw/Walls.hz"], /^wallsLayerJS$/], ["tunnels", "the tunnels and the works in them", ["draw/Tunnels.hz"], /^(tunnelsLayerJS|drawWorks|backCol)$/],
  ["surface", "the land's top", ["draw/Surface.hz"], /^(surfaceLayerJS|topsoilCol)$/], ["dark", "the dark", ["draw/Dark.hz"], /^(darkLayerJS|darkImg)$/],
  ["rooms", "the rooms", ["draw/Rooms.hz"], /^roomsLayerJS$/], ["fixtures", "ladders, platforms, bridges", ["draw/Fixtures.hz"], /^(fixturesLayerJS|drawTreeLadders)$/],
  ["lodges", "lodges and dams", ["draw/Lodges.hz"], /^(lodgesLayerJS|drawLodge)$/], ["works", "the village's works", ["draw/Works.hz"], /^worksLayerJS$/],
  ["plants", "the rivers' plants and lilies", ["draw/Plants.hz"], /^(plantsLayerJS|liliesLayerJS|drawRiverUnder|drawRiverOver|lotus|taper|plantsRivers)$/],
  ["flowers", "the flowers", ["draw/Flowers.hz"], /^(flowersLayerJS|drawFlowers)$/], ["props", "mushrooms and piles", ["draw/Props.hz"], /^(shroomsLayerJS|pilesLayerJS|drawShroom|drawPile)$/],
  ["weather", "rain and falling leaves", ["draw/Weather.hz"], /^(rainLayerJS|leavesLayerJS)$/], ["bits", "boulders, hearts, bits", ["draw/Bits.hz"], /^(bouldersLayerJS|bitsLayerJS|confettiJS|drawPebblesJS|stoneTile|edges|tex|rootChunk|strokeLines|drawStone|stonePath|stoneShape|STONE_COLS)$/],
  ["magic", "coins and rainbows", ["draw/Magic.hz"], /^(drawCoins|drawRainbows|gemCompassJS|catHeadGemJS|drawVortexJS|drawVortex|drawLanternJS|drawCatFaceJS|checkerPaintJS|drawOwlJS|drawWebJS|catEarJS|halloweenLayerJS|catTreeEarsJS|catTreeLayerJS|catHouseLayerJS|catFolkJS|catBushMarksJS|catBushJS)$/],
  ["caves", "the caverns, bats, fish", ["draw/Caves.hz"], /^(cavesLayerJS|drawCaves|drawBat|drawCaveFish|caveShrooms|stalactite|stalagmite)$/],
  ["wild", "frogs and bugs", ["draw/Wild.hz"], /^(wildLayerJS|drawWild|drawFrog|drawBug)$/], ["birds", "the birds", ["draw/Birds.hz"], /^(birdsLayerJS|skyBirdsLayerJS|birdBody|drawBird|skyBirds)$/],
  ["critters", "squirrels and beavers", ["draw/Critters.hz"], /^(squirrelsLayerJS|beaversLayerJS|squirrelBody|drawBeaver|drawSquirrels)$/],
  ["rabbits", "the rabbits, Clover", ["draw/Rabbits.hz"], /^(rabbitsLayerJS|riderLayerJS|drawRabbit|drawBunnies|drawClover|drawRider)$/],
  ["villagers", "the villagers", ["draw/Villagers.hz"], /^(villagersLayerJS|drawVillager|drawVillagerProfile|drawBusy)$/],
  ["rides", "the carpet and the jellyfish", ["draw/Rides.hz"], /^(carpetLayerJS|jellyLayerJS|carpetTop|drawCarpet|drawJelly)$/],
  ["gnome", "the gnome", ["draw/Gnome.hz", "draw/GnomeSide.hz"], /^(gnomeJS|gnomeProfileJS|gnome|gnomeProfile|gnomeLook|catTail)$/],
  ["houses", "the houses' pictures", ["draw/Houses.hz"], /^(paintHouse|paintSmallHouse|roofPath|houseGeom|houseFrontJS|CURTAIN|SHUTTER|BLOOM|hexOf)$/],
  ["trees", "the trees’ and bushes’ pictures, the great trees’ among them", ["draw/Trees.hz", "draw/PinesWillows.hz"], /^(pad|PADS|paintTreeJS|bushSpriteJS|leafyTree|leafyFrame|pineTree|weepingWillow|taper3|tallCrown|paintTall|greatSprite|paintFallen|paintPropRoots|drawLimbs|layer|layerCv|subCubic|BUSH_GREENS|mixHex)$/],
  ["things", "the rooms’ and houses’ things", ["draw/Things.hz"], /^(drawThingJS|drawRoomJS)$/],
  ["draw:types", "the drawing's types (with any part of the drawing in Hazel)", ["draw/preamble.hz"], null], ["step:types", "the update's types (with any part of the update in Hazel)", ["step/preamble.hz"], null], ["make:types", "the making's types (with any of the making in Hazel)", ["make/preamble.hz"], null],
];
const taken = new Set(), parts = {}, COMP_NAMES = new Map();
for (const [key, label, files, pat] of C) {
  const hz = files.filter(f => fs.existsSync(new URL(f, ROOT))).reduce((a, f) => a + hzCode(f), 0);
  const names = pat ? fns.filter(([n]) => !taken.has(n) && pat.test(n)) : [];
  names.forEach(([n]) => taken.add(n));
  COMP_NAMES.set(key, names);
  parts[key] = { label, hazel: hz, js: names.reduce((a, [, c]) => a + c, 0) };
}
const rest = fns.filter(([n]) => !taken.has(n) && !ALTS.test(n)); let base = rest.reduce((a, [, c]) => a + c, 0);
// (2026-12-01; Matthew: "when we hover over the bar ... another bubble next to its FPS bubble ... that breaks down each category for
// Hazel vs JS ... Drawing, State handling, Event handling, Or whatever categories make sense and line up with the code itself") the
// JavaScript with no counterpart, by ^report(77)'s groups (077/survey.py's patterns on the functions' names, in its order): the page
// (HUD, menus, input, sound: the events), saves and checks, calling Hazel (with the ported drawing's glue), making the world, the
// update, the drawing; what no pattern takes is helpers
const BASE_CATS = [
  // (2026-12-05, ^ticket(974); Matthew: "Are there any limits to getting to 100%, for any of them that have partial Hazel? If so, we
  // should consider sub-dividing those categories along the lines of those limits"; "Yes, split them") the browser's half of each
  // category with such a limit: what is the browser's own interfaces, which Hazel cannot reach (the page's elements and their events,
  // reading the gamepad and touches, speaking, full screen and the viewport, the frame loop and its clock), a row of its own meant to
  // stay JavaScript; the game's half, what a press means, what to say, the tour's script, a row that can reach 100%. A function that
  // mixes the two (padPoll, tourOn, voiceOf) stays in the game's row: its browser call to be split out as it is ported
  ["input:browser", /^(touchPlace|touchLabels|TOUCH|touchShow|touchSet|touchWant|padSync|padStart|IOS|digButton)$/],
  ["sound:browser", /^(readNote|listen|SPEECH|SND|SAYS_FEMALE|SAYS_MALE)$/], ["files", /^(KEY)$/], ["page", /^(PAGE_VERSION)$/],   // (2026-12-05: the voices' names to choose among the browser's; this browser's storage's prefix)
  ["menus:browser", /^(P|fsAnchor|unzoom|FS|vpMeta|devCap)$/],
  // (2026-12-05, ^ticket(980): the controller's frame reads the browser's gamepads and the screen's and routes each mode (the mapping is Input.hz padPlay and PadModes.hz); a key in a text field, the dialog's open test and the layouts kept in this browser the browser's; the layout taken up, the held keys let go, a button's name and the touch pad's id the glue round them)
  ["tour:browser", /^(tourCode|tourShow|tourSay|AGENDA|tourButtons|tourEsc)$/], ["checks", /^(testHooks)$/], ["files", /^(stamp)$/], ["glue", /^(heroLook|partSpec|partTail|partFile|heroPicker|codeView|hudPlace|hudBox|fit|FIT_HZ)$/], ["state", /^(TOUR|PAD|DJ)$/], ["glue", /^(musicStep)$/], ["glue", /^(tourReset|restartNow|pauser|talkBuild|musicNow)$/], ["sound:browser", /^(voiceOf|hushTalk|spoken|owlHoot|hornStab)$/], ["switches", /^(waterKeep|waterWay)$/], ["input:browser", /^(padPoll|typing|padOpen|padLayouts|padKeepLayout)$/], ["glue", /^(padUse|padLetGo|padButtonName|TOUCH_ID|TOUCH_USUAL|psHz|PS_TAIL|padsState|PADST)$/], ["glue", /^(greatTreeOf|tallTreeOf|graphOf|planH|botSkip|effectsHz|minimapHz|talkHz|lilyPadsOf|catCloudPaint)$/], ["machinery", /^(reuseCanvas)$/], ["state", /^(NEW_JUMP)$/], ["glue", /^(trophyWatch|near|nearWide|catTreesCheck|catHero|catRider|isCatStyle|catCoat|catFours|trophy)$/], ["machinery", /^(floorAt|topOf|treeAt|openSky|viewNear|camTop|inside|at|hyp|rnd|seededR|bytesOf|rand)$/], ["switches", /^(lerpKeep)$/], ["tour:browser", /^(tourOn)$/], ["menus:browser", /^(fsWrap)$/],   // (2026-12-05: each where it belongs: the tour's buttons and its HTML escaping the browser's, the test hooks the checks', a save's time stamp the files', a hero's look handed to the drawing)
  ["update:browser", /^(frameBody|timedDraw)$/],
  // (the same day, ^ticket(974): what had fallen to helpers, by what it is: the cat level's and dreams' drawing (^ticket(975)), their
  // sleeping and waking (^ticket(976)), placing their things (^ticket(977)), the speed run's level runs (^ticket(978)), their music;
  // the birds' hand-over, songStep, glue (not sound: its name began "song"), as is the sky's picture buffer; Hazel stopping, machinery)
  ["glue", /^(catBushMarks|catBushSprite|catSky)$/],
  // (^ticket(975), the same day: those that are not drawing, by what they do: the sparks of a thing taken made (update), the dream's
  // rainbow wash a page element over the canvas (the browser's), the trees' tiles marked (making), the sprites painted ahead and a
  // confetto's colour handed over (glue), the darkness's canvas (state), the gnome's step chosen (update), the carpet after a trip (rides))
  ["glue", /^(gnomeStep0|catStep|travelHzSafe)$/], ["menus:browser", /^(dreamWash)$/], ["glue", /^(prepaintNear|confettoCol|dreamSkyRs|checkerArt|drawWeb|fireflySprite)$/], ["state", /^(MOOD_FS|MOOD_NS|FIREFLY)$/], ["state", /^(darkCv|DREAM_RS)$/],
  ["update", /^(sleepTry|wokeUp)$/],
  // (2026-12-05, ^ticket(978): the level runs in Hazel; their dispatchers glue, the buttons' pressed look the browser's, clearRun the gnome's fast flight's, gnomeStep's)
  ["glue", /^(levelRunTargets|levelRunStart|levelRunStop|levelRunStep|runCarpetOn|lrHz|arriveBy|portalsStep|rideStep)$/], ["menus:browser", /^(levelRunButtons)$/],
  ["sound", /^(catMusic|dreamMusic|owlHoot|hornStab|bandAt)$/],
  ["glue", /^(songStep|skyPic)$/], ["machinery", /^(hazelStopped)$/],
  // (2026-12-02: the speed run's bot's dispatchers, its part's builder and switch and its hand-over: glue, as every part's; the ⏱ measuring, which drives the page's buttons and
  // times the run, with the checks)
  ["glue", /^(vortexStep|ringsHere|dreamWay|forgetDreams|bedNear|sleeping|lying|botStep|botNext|botTargets|botSkip|botReport|botRunDone|botFinish|botPlan|botPlanOld|planOrder|planTreesOf|runsOf|RUNS|runHz|RUH|runBuild|botBuild|botHz|caveLife|holdRiver|dropStones|lerpOn|lerpOff|tailToggle|skyLightning|skyClouds|miscOf|MISC|miscHz|MSH|miscBuild|keysInstall|keysHost|KEYH|musicApply|musicRestore|musicBuild|MUH|placeOfGnome|musicStep|musicOf|MUSICS|musicHz|housePaint|treesPaint|partyDraw|magicPic|skyOfSeed|surfaceView|skyView|wetView|groundView|stairTrees|tailWag|storminess|treePush|ladderPush|insideHouse|treeReach|tileFor|perchAt|perchIndex|stripOf|blitRows|treeFields|dropChunk|dirtyRootsX|dirtyRootsAt|worksGridFrom|workSet|hasFinder|carpetToggle|jellyToggle|rideOnto|mountToggle|ridesHz|ridesOf|RIDETBL|rideToggle|ridePop|padModesHz|padsOf|PADTBL|touchHz|touchOf|TOUCHTBL|touchBuild|padDialogHz|padDialogOf|PADDLG|padDialog|padTaught|hudTextOf|HUDTXT|cellWords|hudWords|HWO|NO_G|diceRefill|drawStatus|SWO|shareBubble|SHT|drawPerf|PFT|hazelShareBy|hazelShare|shareHolders|SHARE_H|hudMap|hudStatus|hudCell|hudNotes|hudBanner|hudAir|hudBuild|minimapBuild|hudHz|HDH|hud|HMT|popWord|toggleMap|powerNote|menuOpen|menuPanel|MNT|menusHz|DTH|DATA_T|dataTables|dataBuild|agendaDraw|AGT|tourWatch|TWT)$/], ["machinery", /^(blockedSpec|letsIn|wakeNear|wakeAll)$/], ["rides", /^(mountToggle)$/], ["glue", /^(ridesCan|nearClover)$/], ["menus:browser", /^(useRide)$/], ["checks", /^timeSpeedRun$/],
  // (2026-12-03, ^ticket(947): the HUD row's JavaScript sorted where it belongs, ahead of the patterns that would take it) the HUD's records and
  // canvases are state; the part boxes' notes, the 📊 box's switch and the ⚙️ Balance notes are the switches'; the parts' build count is starting
  // Hazel's; the bubble's list of parts is a constant table
  ["state", /^(HUD|HUDB|PERF|SHARE|mapCv|map2Cv)$/], ["switches", /^(waterNote|devPerf|hzWaterNote|hzDrawNote|balNote|drawPortsNote)$/], ["machinery", /^(hazelPartsNote)$/], ["data", /^(SHARE_CATS|STAY_JS)$/],
  ["sound", /^(readNote)$/],
  // (the game's loop, each frame's steps then its drawing: the updates'; where the HUD's element sits, in the page or the code's panel: the window's)
  ["update", /^(frameBody|timedDraw)$/], ["menus", /^(hudPlace|hudBox)$/],
  // (the 🐞 report and the ⏱ parts' panel, under Advanced: diagnostics, the checks'; the tabs, the canvas's and full screen's records: state;
  // a part box's setter: the switches'; the builds in the background: starting Hazel's)
  ["checks", /^(bugReport|bug[A-Z]\w*|tp[A-Z]\w*)$/],
  // (^ticket(937), 2026-12-03: the 📋 constants row kept to the tables Hazel can hold. The rules' program tail: starting Hazel's. The save's kind and
  // its tiles' names: the saves'. The world's size, the materials' and fixtures' codes, the drawing's budgets, the typed tables filled as the page
  // loads, the colours worked out from others: the page's settings, needed before Hazel is up: state. The rides' toggles by name: functions, glue)
  ["machinery", /^(TAIL)$/], ["checks", /^(SAVE_KIND|TILE_NAMES)$/], ["state", /^(AIR|F_LADDER|WW|TCAP|WAKE_FOR|STRIP_T|DIGT|PORES|BANDS|HUE|KIT|NEW_HOP|BG)$/], ["glue", /^(RIDE_TOGGLE)$/], ["state", /^(TABS|CANVAS)$/], ["switches", /^(drawMode)$/], ["machinery", /^(bgStart|bgEnd)$/],
  ["bot", new RegExp("(^planOrder$|^planTreesOf$|^bot|^timeSpeedRun$|^digChunk$|^digCount$|^digRand$|^digCan$)")],   // (2026-12-02; Matthew: "let's move the speedrun bot to Hazel too, and have its own bar to track it")
  // (2026-12-02, ^ticket(941); Matthew: "I would like to break apart 'the page: HUD, ...' into separate things, especially if some things can
  // easily be ported to Hazel or already are, and some things cannot --- like some aspects of handling raw input, or sound") the page by what it is
  ["tour", /^(tour[A-Z]\w*|tourOn)$/],
  ["input", /^(keys[A-Z]\w*|KEYS?|pad[A-Z]\w*|pad|PADS?|PAD_\w+|touch[A-Z]\w*|TOUCH\w*|typing|IOS|digButton)$/],
  // (2026-12-05, ^ticket(979): the rides' state in Hazel, page/RideState.hz: its dispatchers glue; the menu's open test, the run button's look and
  // the ride kept for next time (this browser's storage) the browser's; the restart a menu's)
  ["glue", /^(nextRide|carpetHits|jellyHits|carpetAfterTrip|rideHave|ridesCan|rideWanted|rideOn|ridePick|nearClover|rsHz|RS_TAIL)$/], ["menus:browser", /^(ridePopOpen|stopBot|useRide)$/], ["menus", /^(restartNow)$/],
  ["rides", /^(ride[A-Z]\w*|rideOn|nextRide|jellyToggle|jellyHits|carpetToggle|carpetHits|restartNow|stopBot)$/],
  ["sound", /^(song[A-Z]\w*|music[A-Z]\w*|MUSIC|DJ|SND|voiceOf|SAYS_\w+|SPEECH|spoken|hushTalk|talkBuild|listen|placeOfGnome|waterInView|waterKeep|waterWay)$/],
  ["hud", /^(hud[A-Z]?\w*|HUDB?|drawStatus|cellWords|minimapBuild|mapCv|map2Cv|gemWords|powerNote|waterNote|readNote|toggleMap|popWord|drawPerf|devPerf|PERF|timedDraw|frameBody|shareBubble|hazelShare\w*|SHARE\w*|shareText|hazelPartsNote|drawPortsNote|hzWaterNote|hzDrawNote|balNote)$/],
  ["files", /^(loadLib|useAotRules|useSavedRules|loadText|buildHeads|buildRulesNow|load|text|b64|unb64|tileBytes|setTileBytes|chunk32|squeeze|SAVED_ON|building|levelOf)$/],
  ["menus", /^(P|menu[A-Z]\w*|TABS|fs[A-Z]\w*|FS|unzoom|vpMeta|CANVAS|bg(Start|End)|pauser|bug[A-Z]\w*|tp[A-Z]\w*|dev[A-Z]\w*|drawMode)$/],
  ["page", new RegExp("(^placeOfGnome$|^waterInView$|^waterKeep$|^waterWay$|^gemWords$|^digButton$|^jellyToggle$|^jellyHits$|^nextRide$|^drawPerf$|^carpetToggle$|^carpetHits$|^drawMode$|^touch|^hud|^minimap|map2|[Pp]ad|^typing|^tour|^song|^music|^sound|^status|^drawStatus|^building|^loadLib|^say|^menu|[Dd]ialog|^ride[A-Z]|Pop$|^fit$|^text$|^load$|^frameBody|^drawTalk|^talk|^hush|^speak|^voice|^key|^button|^show|^hide|^banner|^toast|^help|^zine|^volume|^levelOf|^heroPicker|^codeView|^fsAnchor|^buildRulesNow$|^useAotRules$|^restartNow$|^readNote|^loadText|^cellWords|^buildHeads|Note$)")],
  ["checks", new RegExp("(^restore|^canvasTrace$|[Ss]ave|^digest|^timeSpeedRun|^bot|^snapshot|^bugReport|^noteError|^plain$|^shapeOf|^keep|^kept|^resume|^tmark|^pmark|^TP|^perf)")],
  // (2026-12-02; Matthew: "let's push draw category to 100%") the drawing's dispatchers, each only choosing Hazel's part or its JavaScript twin
  // (and handing over the page's buffer or picture cache), as the ...Layer ones before them: glue, gone with the twins
  ["glue", new RegExp("(^(drawHouseFront|drawRoom|drawPointers|drawPebbles|drawThing|skyFlash|drawAim|drawParty|drawSwimMarks|catHeadGem|drawHollow|bushSprite|drawItems|pick|drawWords|lodgeBeavers|drawFallen|drawPropRoots|drawLodgeCached|draw|frameState|drawsOf|DRAWS|drawTree|drawHouse|drawRootChunks|drawSwaying|drawSprite|spriteView|tallBox|greatBox|spritesHz|frameHz|tick|tickState|ticksOf|TICKS|tickHz|driftEarly|driftLate|heartsBack|waterPassesHazel|houseSmoke|gemCompass|takesHz|frogsHz|driftHz|waterPassesAct|placeHand|placeGear|placeHearts|placeGood|planSmall|rootPlan|dryLand|makeHz|sprite|treeSprite|treePainter|cachesOf|CACHES|cacheHz|newCanvas|dropCanvas|purgePictures|canvasesOf|CANVASES|canvasHz|NO_CANVAS|lineCtx|lineHz|stonesIn|hexRGB|groundCol|sway|carpetBob|ladderTree|paintOK|smallHz|colsOf|COLS|lineScene|scenesOf|SCENES|gnomeStep|jellyStep|carpetStep|drivesOf|DRIVES|driveHz|bunniesStep|mountsOf|MOUNTS|mountHz|villagersStep|villagerMove|villagerReach|villagerInit|villagesOf|VILLAGES|villageHz|travel|travelsOf|TRAVELS|travelHz|waterTailHazel|wtailsOf|WTAILS|watertailHz|squirrelsStep|squirrelsHazel|squirrelPlaces|squirrelsOf|SQUIRRELS|squirrelsHz|windStep|wildStep|beaversStep|cavesStep|birdsStep|pebblesStep|stepsOf|STEPS|stepsHz|waterStep|waterY|carpetRipple|beaversPlaced|birdRivers|frogLean|jellyGlow|jellyRings|digSteps|boulderAt|landY|digOK|oddsOf|ODDS|oddsHz|ODH|build|buildsOf|BUILDS|buildHz|BLD|planH|makeLand|makeUnder|makeRivers|makeGems|makeBoulders|makeWet|makeCaverns|makePonds|makeFinder|makeDry|makeHand|shapeSurface|riverAt|setLevel|villagerAway|ensureRoots|handsOf|HANDS|handsHz|HNH|waterWorld|waterActOK|folkH|pickups|rootSet|rootsOf|ROOTD|waterNow|greatTree|GROOM|village|VROOMS|pods|PODH|handMade)$)|(Build$|Call$|^replayCalls$|^preambleFor$|^drawPorts|^rgba?Text$|^hzBox$|Layer$)|(LayerJS$|^replayCalls$|^preambleFor$|Build$|Call$|Layer$|^drawPorts|^rgba?Text|^drawRiverUnder$|^drawRiverOver$|^lotus$|^drawCoins$|^drawRainbows$|^drawFlowers$|^drawShroom$|^drawPile$|^drawTreeLadders$|^paintHouse$|^paintSmallHouse$|^roofPath$|^houseGeom$|^leafyTree$|^leafyFrame$|^pineTree$|^weepingWillow$|^taper3$|^tallCrown$|^paintTall$|^taper$|^poly$|^plantsRivers$|^darkImg$|^skyPaint|^(drawVillager|drawVillagerProfile|drawBusy|drawRabbit|drawBunnies|drawClover|drawRider|birdBody|drawBird|skyBirds|drawFrog|drawBug|drawWild|squirrelBody|drawSquirrels|drawBeaver|drawBat|drawCaveFish|drawCaves|caveShrooms|stalactite|stalagmite|carpetTop|drawCarpet|drawJelly|gnome|gnomeProfile|gnomeLook|catTail)$)")],
  ["update", new RegExp("(^villagersStep$|^villagerMove$|^villagerReach$|^villagerInit$)")],   // (2026-12-02: the villagers' own step, not the making's: ^village caught it)
  ["making", new RegExp("(^greatTree$|^shapeSurface$|^rootSet$|^build$|^handMade|^village|^make|^plan|^plant|^grow|^carve|^place|^byKind|^furnish|^ensureRoots|^setLevel|^riverAt|^natural|^slopeBanks|^buildTreeMask|^dryLand|^lodgeBeavers|^vortexOf)")],
  ["update", new RegExp("(?!fallenLRU$)(^carpetRipple$|^tick$|Step$|^hurt|^travel|^dig|^move|^fall|^jump|^climb|^swim|^pickup|^take|^gem|^wind|^water|^wild|^frog|^bird|^bunn|^beaver|^squirrel|^villager|^folk|^boulder|^jelly|^ride$|^land|^camStep|^houseSmoke|^pebbles|^stepFlight|^nextRide|^fallen)")],
  // (2026-12-02: spriteCache and stoneTiles, declarations of the drawing's caches, with their siblings strips, colCache and texCache: helpers)
  ["drawing", new RegExp("(?!.*Step$)(?!spriteCache$|stoneTiles$|fallenLRU$)(^draw|^paint|Body$|Sprite$|^gnome|Profile$|Tree$|^pineTree|^weepingWillow|^tex$|Art$|^cloud|^carpet|^line|^rootChunk|^dropCanvas|^newCanvas|^stone|^edges|Crown|Box$|^sway|^pick$|^catTail|^catHead|^gemCompass|^skyFlash|^lend|^mixHex|^hexRGB|^groundCol|^backCol|^sprite|^leafy|^roofPath|^stalactite|^stalagmite|^caveShrooms|^purgePictures|^skyBirds|^treeGraph|^shapeSurface|^rootSet)")]];
// (2026-12-02; Matthew: "what is the category 'helpers'?", "please make new categories in our bar chart") what no pattern above took, by what it is:
// the parts' holders and hand-overs (glue); the Hazel/JS switches (⚙️ Balance, each part's box); starting Hazel (loading, compiling: stays
// JavaScript); the tour, agenda and about; the page's own odds; data and state (tables, constants, the world's arrays); and the small game
// helpers left. And the pieces only the JavaScript twins call (what only replaced pieces call, and so on): not counted, as the twins are not
// (2026-12-05, ^ticket(984): pieces a dispatcher calls whichever way it goes, so never a twin's alone though only rows' functions call them:
// the converters handed to Hazel's calls, the checks of a part's mode, the canvas kept for reuse, the lilies' pads indexed for the frogs, a frog's
// first jump, the cat level's clouds' shapes; SHARE_HIDDEN found them)
const NOT_TWIN = new Set(["greatTreeOf", "tallTreeOf", "graphOf", "planH", "botSkip", "effectsHz", "minimapHz", "talkHz", "reuseCanvas", "lilyPadsOf", "NEW_JUMP", "catCloudPaint"]);
const TWIN_ONLY = (() => { const T = new Set(taken), names = rest.map(([n]) => n).filter(n => !NOT_TWIN.has(n)); let grew = true;
  const callers = n => { const re = new RegExp("(^|[^A-Za-z0-9_$.])" + n.replace(/\$/g, "\\$") + "\\b"); const out = []; for (const [m, t] of fnText) if (m !== n && re.test(t.replace(/\/\/[^\n]*/g, ""))) out.push(m); return out; };
  const by = new Map(names.map(n => [n, callers(n)]));
  while (grew) { grew = false; for (const n of names) { if (T.has(n)) continue; const cs = by.get(n); if (cs.length && cs.every(m => T.has(m))) { T.add(n); grew = true; } } }
  return new Set(names.filter(n => T.has(n) && !taken.has(n))); })();
// (2026-12-05) SHARE_HIDDEN=1: the twin-only pieces a row's DISPATCHER calls (a taken function that also calls Hazel, so it runs
// whichever way): such a piece runs either way and is not a twin. Listed to stderr by size, with the dispatchers that call it
if (process.env.SHARE_HIDDEN) { const disp = [...taken].filter(n => /Hz\(\)|\.fn\.|hzPaint/.test((fnText.get(n) || "").replace(/\/\/[^\n]*/g, "")));
  const re = n => new RegExp("(^|[^A-Za-z0-9_$.])" + n.replace(/\$/g, "\\$") + "\\(");
  const L = rest.filter(([n]) => TWIN_ONLY.has(n) && !/JS$/.test(n)).map(([n, c]) => [n, c, disp.filter(d => re(n).test((fnText.get(d) || "").replace(/\/\/[^\n]*/g, "")))]).filter(([, , ds]) => ds.length).sort((a, b) => b[1] - a[1]);
  let tot = 0; for (const [n, c, ds] of L) { tot += c; console.error(String(c).padStart(6), n, "<-", ds.slice(0, 4).join(", ")); } console.error("hidden total", tot); }
// (2026-12-05, ^ticket(984)) SHARE_DISPATCH=1: the functions a component row takes whole as replaced JavaScript that call Hazel themselves
// (a dispatcher with its JavaScript inline): their dispatch line runs whichever way; listed to stderr by size, for splitting into a dispatcher and its twin
if (process.env.SHARE_DISPATCH) { const L = fns.filter(([n]) => taken.has(n) && !/JS$/.test(n) && /Hz\(\)|\.fn\.|hzPaint/.test((fnText.get(n) || "").replace(/\/\/[^\n]*/g, ""))).sort((a, b) => b[1] - a[1]);
  let tot = 0; for (const [n, c] of L) { tot += c; console.error(String(c).padStart(6), n); } console.error("taken dispatchers:", L.length, "total", tot); }
const HELPER_CATS = [
  ["glue", /^(FX|bugsHazel|hawkHazel|riversH|cloverHz|treesHz|houseHz|thingsHz|pointersHz|hollowHz|itemsHz|pickHz|modeOf|[A-Z]{2,4}H|ITM|HLW|PTR|FRM|TKS|WLT|BLD|ODH|SEARCH|PAOT|CNV)$/],
  ["switches", /^(hz[A-Z]\w*|bal[A-Z]\w*|BALANCE|applyBalance|refreshBalance|PART_\w+|rl[A-Z]\w*|tp[A-Z]\w*|askRestart|setRules|WAYS)$/],
  ["machinery", /^(LIB_JIT|jit\w*|JIT\w*|build[A-Z]\w*|inBlocks|codeListings|code|DRAW_MODULES|STEP_MODULES|MAKE_MODULES|H|mergeText|textHash|pumpBQ|BQ\w*|queued|forget|DEFERRED|PROGRAM|WATER_PROGRAM|TNOW)$/],
  ["tour", /^(TOUR\w*|tour\w*|agenda\w*|AGENDA|HEROES|ABOUT|flyTo|WATCH|stamp|heroLook)$/],
  ["page", /^(hazelShare\w*|shareBubble|SHARE\w*|shareText|devPerf|timedDraw|PERF|bug(Hint|Out|Btn|Cap|Row|Copy|Pad)|dev[A-Z]\w*|vp[A-Z]\w*|toggleMap|listen|unzoom|fsWrap|pauser|popWord|spoken|bgStart|bgEnd|mapCv|stopBot|diceRefill|squeeze|b64|unb64|chunk32|tileBytes|setTileBytes|caveHash|P|PADS?|PAD_\w+|TABS|TOUCH\w*|KEYS?|IOS|FS|CANVAS|SPEECH|SAYS_\w+|MUSIC|SND|DJ|HUD\w*|SAVED_ON)$/],
  // (Matthew, 2026-12-03, of "constants to Hazel; the state stays": "divide this row into two, so that we can get to 100% on one of them, and
  // leave the other as 0") the page's live state and its settings, which stay JavaScript: the world's and the run's records, the tile
  // arrays, the caches, the parts' switches read from the address and the browser, the levels file, the DOM's root; before the constants
  ["state", /^(S|BOT|mat|surf0|dist|cv|frame|spriteCache|colCache|stoneTiles|texCache|fallenLRU|propLRU|words|WATER|WATER_WAY|RIVERS|PLAN|FOLK|WAY|CDICE|POOL|Q|KEEPS|LERP|TILES|TILE_BYTES|CAVE|WK|GEMAIM|VIEW|PAINT|WILD|DIGS|CAVEFX|SKYC|RIDEPOP|ROOT|LEVELS|NUMF|HW|LRUN|TW|OWL|DREAM_WASH|CHK_ART|TRAVEL_HZ_OK|PAD|DJ|TOUR)$/],
  // the constant tables (^ticket(937): to Hazel, one precompiled data part): every other name in capitals
  ["data", /^([A-Z][A-Z0-9_]*)$/],
];
// the browser's own interfaces, which Hazel cannot reach: the page's elements and their events, the devices (gamepads, touch,
// keys), sound and speech, full screen and the viewport, the clock and the frame loop, storage
const BROWSER_API = /\b(document|navigator|addEventListener|removeEventListener|AudioContext|createOscillator|createGain|speechSynthesis|SpeechSynthesisUtterance|SpeechRecognition|webkitSpeechRecognition|requestAnimationFrame|setTimeout|setInterval|clearTimeout|performance\.now|requestFullscreen|exitFullscreen|fullscreenElement|matchMedia|innerWidth|innerHeight|visualViewport|getBoundingClientRect|classList|innerHTML|textContent|appendChild|createElement|style|localStorage|getGamepads|vibrationActuator|location|history)\b/g;
const catOf = n => TWIN_ONLY.has(n) ? "twins" : ((BASE_CATS.find(([, re]) => re.test(n)) || HELPER_CATS.find(([, re]) => re.test(n)) || ["helpers"])[0]);
// (2026-12-05) SHARE_WHO=a,b,c: each name's category (or the component that takes it), to stderr
if (process.env.SHARE_WHO) for (const n of process.env.SHARE_WHO.split(",")) console.error(n, "->", taken.has(n) ? "taken by a component" : TWIN_ONLY.has(n) ? "twin only" : rest.some(([m]) => m === n) ? "base: " + (catOf(n)) : "not a top-level name");
const baseBy = {}; for (const [n, c] of rest) { const k = catOf(n); baseBy[k] = (baseBy[k] || 0) + c; }
const twins = baseBy.twins || 0; delete baseBy.twins; base -= twins;
// (2026-12-05, ^ticket(984)) a dispatcher a component takes whole as its replaced JavaScript (its JavaScript inline after a call of Hazel): its lines
// up to and through its first call of Hazel (or its check of a part's mode), which run whichever way, counted as glue and out of its component's
// replaced JavaScript; SHARE_DISPATCH lists them
const DISPATCH = /Hz\(\)|\.fn\.|hzPaint/; let dispatchGlue = 0;
for (const [key, ns] of COMP_NAMES) for (const [n] of ns) { if (/JS$/.test(n)) continue;
  const ls = (fnText.get(n) || "").split("\n"), k = ls.findIndex(l => DISPATCH.test(l.replace(/\/\/[^\n]*/, ""))); if (k < 0) continue;
  const hc = Math.min(jsCode(ls.slice(0, k + 1).join("\n")), parts[key].js); parts[key].js -= hc; dispatchGlue += hc; }
baseBy.glue = (baseBy.glue || 0) + dispatchGlue; base += dispatchGlue;
// (2026-12-02: the helpers only the all-JavaScript twins call, checked by hand, put in their rows above: the limbs, the trees' layers
// and colours, the sky's clouds, the stones, the slopes, the back walls' colour, the houses' details, the hawk's flight, the frogs'
// modes. Not those a part still running in Hazel's way calls, which this list also shows: rootChunk's reuseCanvas, the map's MC,
// the villagers' MODE_OF and V_*, the sky's skyHex) SHARE_ORPHANS=1: the pieces left in base that only replaced pieces (or other such) call: twins' helpers, there for
// the all-JavaScript app alone. Listed to stderr, by size, for a row's pattern to take them
if (process.env.SHARE_ORPHANS) { const T = new Set(taken), names = rest.map(([n]) => n); let grew = true;
  const callers = n => { const re = new RegExp("(^|[^A-Za-z0-9_$.])" + n.replace(/\$/g, "\\$") + "\\b"); const out = []; for (const [m, t] of fnText) if (m !== n && re.test(t.replace(/\/\/[^\n]*/g, ""))) out.push(m); return out; };
  const by = new Map(names.map(n => [n, callers(n)]));
  while (grew) { grew = false; for (const n of names) { if (T.has(n)) continue; const cs = by.get(n); if (cs.length && cs.every(m => T.has(m))) { T.add(n); grew = true; } } }
  const L = rest.filter(([n]) => T.has(n) && !taken.has(n)).sort((a, b) => b[1] - a[1]); for (const [n, c] of L) console.error(String(c).padStart(6), n, "<-", by.get(n).slice(0, 4).join(", ")); }
if (process.env.SHARE_LIST) { const want = process.env.SHARE_LIST; const L = rest.filter(([n]) => catOf(n) === want).sort((a, b) => b[1] - a[1]); for (const [n, c] of L) console.error(String(c).padStart(6), n, process.env.SHARE_API ? (fnText.get(n) || "").replace(/\/\/[^\n]*/g, "").match(BROWSER_API) || [] : ""); }
// and each component's category: the rules (the game's logic each step), the update around them, the drawing
const CAT_OF = k => ["minimap", "talk", "hud"].includes(k) ? "hud" : k === "input" ? "input" : k === "toggles" ? "rides" : k === "menus" ? "menus" : k === "tour" ? "tour" : k === "data" ? "data" : k === "music" ? "sound" : ["make", "make:types", "build", "hands"].includes(k) ? "making" : ["pebbles", "boulders", "cavelife", "beavers", "drift", "takes", "frogs", "effects", "clover", "tick", "drive", "mount", "village", "travel", "watertail", "squirrels", "steps", "odds", "step:types"].includes(k) ? "update" : ["plan", "way", "bot", "runbot"].includes(k) ? "bot" : k === "misc" ? "helpers" : ["rules", "water:act", "water:hazel", "water", "rivers", "folk"].includes(k) ? "rules" : "drawing";
for (const k of Object.keys(parts)) parts[k].cat = CAT_OF(k);
const doc = { about: "Gnome world's code by component (node/hazel-share.mjs): each with its Hazel and the JavaScript it replaces, in characters with comments left out, and its category (cat); base, the JavaScript with no Hazel counterpart, and baseBy, the same by category. The HUD's 🌰 bar adds up what is chosen now (world/app.js hazelShare)",
  version, base, baseBy, parts };
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + "\n");
const all = Object.values(parts), hzAll = all.reduce((a, p) => a + p.hazel, 0) - parts["water:hazel"].hazel, jsMost = 0;
console.log(`${version}: base JavaScript ${(base / 1000).toFixed(0)}k; ${Object.keys(parts).length} components, Hazel ${(hzAll / 1000).toFixed(0)}k (WaterAct way), the JavaScript they replace ${(all.reduce((a, p) => a + p.js, 0) / 1000).toFixed(0)}k; all Hazel but the base: ${(100 * hzAll / (hzAll + base)).toFixed(0)}%`);
