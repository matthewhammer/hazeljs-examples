// node/ground-frames-page.js (^ticket(908), trial): run in Gnome world's page by node/ground-frames.mjs, after the save is loaded and
// the ground's Hazel (and the sky's) is built (WorldTest.groundBuild, WorldTest.skyBuild). Its parts:
//   scenes()           the views measured: on the land, under the land, deep down (cameras fixed, from the gnome's column)
//   pixComponent(...)  the ground alone, drawn two ways (groundLayerJS, Hazel's command buffer) onto two canvases of its own, the
//                      same view; every pixel compared
//   pixFrame(...)      the whole frame drawn all JavaScript, with the ground in Hazel, and with the ground and the sky in Hazel, from
//                      the same state, the same clock and the same random numbers; every pixel compared, and the all-JavaScript
//                      frame drawn twice, to show what a frame alone varies by
//   compRound(...)     a round of the ground alone, N frames: its parts timed (Hazel's call; the page's replay; JavaScript with its
//                      canvas and its paths stubs), each frame's drawing finished (getImageData of a pixel) inside the time
//   computeRound(...)  the computing alone, N frames: Hazel's call, or the JavaScript ground with its canvas and paths stubs
//   frameRound(...)    a round of whole frames, N frames: draw() and its finishing, all JavaScript or with the Hazel components
window.__GROUND = (() => {
  const T = WorldTest, S = T.S, NOW = T.TNOW, real = T.realCtx, cv = T.canvas, G = T.GRH;
  const flush = () => real.getImageData(0, 0, 1, 1);
  const realRandom = Math.random, RealPath2D = window.Path2D;
  const lcg = s0 => { let s = s0 >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  const F0 = S.frame, D0 = 137.5;
  // (a canvas and paths that do nothing: the JavaScript ground's own computing, its calls to the canvas all but free)
  const stub = (() => { const g = { globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, plain: false };
    for (const k of ["fillRect", "beginPath", "moveTo", "lineTo", "closePath", "fill", "stroke", "rect"]) g[k] = () => {}; return g; })();
  class StubPath { rect() {} }
  const stubbed = f => { const keep = T.setCtx(stub); window.Path2D = StubPath; try { return f(); } finally { window.Path2D = RealPath2D; T.setCtx(keep); } };
  function scenes() {
    const s = T.tile(), VW = cv.width / s, VH = cv.height / s, gx = S.g.x / 1000;
    const camX = Math.round(Math.max(0, Math.min(T.WW - VW, gx - VW / 2)) * s) / s;
    const land = T.surf0[Math.max(0, Math.min(T.WW - 1, Math.floor(gx)))];
    const at = y => Math.round(Math.max(0, Math.min(T.WH - VH, y)) * s) / s;
    return {
      land: { name: "on the land", camX, camY: at(land - VH * 0.6) },
      under: { name: "under the land", camX, camY: at(land + 3) },
      deep: { name: "deep down", camX, camY: at(T.WH - VH) },
    };
  }
  const setScene = sc => { S.rain = 0; S.camFix = { x: sc.camX, y: sc.camY }; };
  // (the tiles in view, as draw() works them out: a tile more each side)
  const tilesOf = sc => { const s = T.tile(), VW = cv.width / s, VH = cv.height / s;
    return { s, c0: Math.max(0, Math.floor(sc.camX) - 1), c1: Math.min(T.WW - 1, Math.ceil(sc.camX + VW) + 1), r0: Math.max(0, Math.floor(sc.camY) - 1), r1: Math.min(T.WH - 1, Math.ceil(sc.camY + VH) + 1) }; };
  const place = (g, sc, s) => g.setTransform(1, 0, 0, 1, -sc.camX * s, -sc.camY * s);
  // ---- the ground alone, two ways, onto canvases of its own
  const mk = () => { const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; return c.getContext("2d"); };
  function compare(a, b) { let n = 0, max = 0, first = -1; for (let i = 0; i < a.length; i += 4) { let d = 0; for (let k = 0; k < 4; k++) { const e = Math.abs(a[i + k] - b[i + k]); if (e > d) d = e; }
      if (d) { n++; if (d > max) max = d; if (first < 0) first = i / 4; } } return { pixels: a.length / 4, differ: n, maxDiff: max, first }; }
  const colours = a => { const s = new Set(); for (let i = 0; i < a.length; i += 4 * 7) s.add((a[i] << 16) | (a[i + 1] << 8) | a[i + 2]); return s.size; };
  function groundOnto(g, mode, sc, v) { const keep = T.setCtx(g); try { place(g, sc, v.s); T.groundLayer(v.s, v.c0, v.c1, v.r0, v.r1, mode); } finally { T.setCtx(keep); } }
  function pixComponent(sc, pngs) {
    setScene(sc); const v = tilesOf(sc), img = {}, canv = {};
    for (const mode of ["js", "act"]) { const g = mk(); groundOnto(g, mode, sc, v); img[mode] = g.getImageData(0, 0, cv.width, cv.height).data; canv[mode] = g.canvas; }
    const r = { ...v, colours: colours(img.js), act: compare(img.js, img.act) };
    if (pngs) r.png = canv.js.toDataURL("image/png");
    return r;
  }
  // ---- the whole frame, from the same state, clock and random numbers: all JavaScript; the ground in Hazel; the ground and the sky
  const MODES = { js: ["js", "js"], ground: ["act", "js"], both: ["act", "act"] };
  const setModes = m => { const [gr, sk] = MODES[m]; G.mode = gr; T.SKYH.mode = sk; };
  function resetFrame(seed) { S.frame = F0; const now = performance.now(); T.SKYC.drift = D0; T.SKYC.at = now; T.SKYC.flock = null; T.SKYC.flockAt = now + 1e9; T.SKYC.bolt = null; Math.random = lcg(seed); }
  function pixFrame(sc, pngs) {
    setScene(sc); const img = {}; let png = null;
    // (settled first, as the sky's check found it needed: the pictures near the view painted, the roots grown, a great tree's hollow at rest)
    for (let k = 0; k < 160; k++) { setModes("js"); resetFrame(11); T.draw(); }
    for (const mode of ["js", "ground", "both", "js2"]) { setModes(mode === "js2" ? "js" : mode); resetFrame(11); T.draw(); img[mode] = real.getImageData(0, 0, cv.width, cv.height).data; if (pngs && mode === "js") png = cv.toDataURL("image/png"); }
    setModes("js"); Math.random = realRandom;
    return { colours: colours(img.js), jsAgain: compare(img.js, img.js2), ground: compare(img.js, img.ground), both: compare(img.js, img.both), groundAgain: compare(img.js2, img.ground), bothAgain: compare(img.js2, img.both), png };
  }
  // ---- the ground alone, timed: a round of n frames of one way, its parts each in a loop of their own
  function compRound(sc, way, n) {
    setScene(sc); const v = tilesOf(sc), r = { way };
    place(real, sc, v.s);
    if (way === "js") {
      let t = NOW(); for (let f = 0; f < n; f++) { T.groundLayerJS(v.s, v.c0, v.c1, v.r0, v.r1); flush(); } r.whole = (NOW() - t) / n;
      r.compute = stubbed(() => { const t1 = NOW(); for (let f = 0; f < n; f++) T.groundLayerJS(v.s, v.c0, v.c1, v.r0, v.r1); return (NOW() - t1) / n; });
    } else {
      let t = NOW(); for (let f = 0; f < n; f++) T.groundCall(v.s, v.c0, v.c1, v.r0, v.r1); r.compute = (NOW() - t) / n;
      const m = T.groundCall(v.s, v.c0, v.c1, v.r0, v.r1), B = G.buf.slice(0, m);
      t = NOW(); for (let f = 0; f < n; f++) { T.replayCalls(B, m); flush(); } r.paint = (NOW() - t) / n;
      r.numbers = m;
      t = NOW(); for (let f = 0; f < n; f++) { const k = T.groundCall(v.s, v.c0, v.c1, v.r0, v.r1); T.replayCalls(G.buf, k); flush(); } r.whole = (NOW() - t) / n;
    }
    real.setTransform(1, 0, 0, 1, 0, 0);
    return r;
  }
  // ---- the computing alone (Hazel's call; the JavaScript ground with its canvas and paths stubs), for a profile of it
  function computeRound(sc, way, n) {
    setScene(sc); const v = tilesOf(sc); let t, ms;
    if (way === "js") ms = stubbed(() => { t = NOW(); for (let f = 0; f < n; f++) T.groundLayerJS(v.s, v.c0, v.c1, v.r0, v.r1); return (NOW() - t) / n; });
    else { t = NOW(); for (let f = 0; f < n; f++) T.groundCall(v.s, v.c0, v.c1, v.r0, v.r1); ms = (NOW() - t) / n; }
    return { way, compute: ms };
  }
  // ---- whole frames, timed: n frames, the clock a sixtieth of a second on each; draw() and its finishing
  function frameRound(sc, mode, n) {
    setScene(sc); setModes(mode); resetFrame(29);
    let draw = 0; const t = NOW();
    for (let f = 0; f < n; f++) { S.frame = F0 + f; const a = NOW(); T.draw(); draw += NOW() - a; flush(); }
    const all = (NOW() - t) / n; Math.random = realRandom; setModes("js");
    return { mode, frame: all, draw: draw / n };
  }
  function block(kind, sc, way, rounds, n, warm = 3) {
    const f = kind === "comp" ? () => compRound(sc, way, n) : kind === "compute" ? () => computeRound(sc, way, n) : () => frameRound(sc, way, n);
    for (let i = 0; i < warm; i++) f();
    const out = []; for (let i = 0; i < rounds; i++) out.push(f());
    return out;
  }
  // (what a frame of the ground hands over and gets back, for the report: the tiles in view, of each kind, on slopes; the numbers written)
  function census(sc) { setScene(sc); const v = tilesOf(sc), by = {}; let ground = 0, slopes = 0, air = 0, other = 0;
    for (let r = v.r0; r <= v.r1; r++) for (let c = v.c0; c <= v.c1; c++) { const i = r * T.WW + c, m = T.mat[i];
      if (m >= 1 && m <= 7) { ground++; by[m] = (by[m] || 0) + 1; if (T.shape[i]) slopes++; } else if (m === 0) air++; else other++; }
    const n = T.groundCall(v.s, v.c0, v.c1, v.r0, v.r1), ops = {}; for (let i = 0; i < n;) { const op = G.buf[i]; ops[op] = (ops[op] || 0) + 1; i += [0, 2, 5, 5, 2, 5, 1, 3, 3, 1, 1, 1, 6, 2][op] || n; }
    return { ...v, tiles: (v.c1 - v.c0 + 1) * (v.r1 - v.r0 + 1), ground, slopes, air, other, byKind: by, numbers: n, calls: ops }; }
  return { scenes, tilesOf, pixComponent, pixFrame, compRound, computeRound, frameRound, block, census, F0 };
})();
true;
