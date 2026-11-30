// node/sky-frames-page.js (^ticket(908), trial): run in Gnome world's page by node/sky-frames.mjs, after the save is loaded and the
// sky's Hazel is built (WorldTest.skyBuild). Its parts:
//   scenes()           the views measured: up in the sky, on the land, a storm up in the sky (cameras fixed, from the gnome's column)
//   pixComponent(...)  the sky alone, drawn three ways (skyLayerJS, Hazel's display list, Hazel's command buffer) onto three
//                      canvases of its own, the same frame (camera, storm, drift); every pixel compared
//   pixFrame(...)      the whole frame drawn with the sky each way, from the same state, the same clock and the same random
//                      numbers; every pixel compared, and the all-JavaScript frame drawn twice, to show what a frame alone varies by
//   compRound(...)     a round of the sky alone, N frames: its parts timed (Hazel's call; the page's replay; JavaScript with its
//                      canvas a stub), each frame's drawing finished (getImageData of a pixel) inside the time
//   computeRound(...)  Hazel's part alone, N frames (or the JavaScript sky with its canvas a stub), for a profile of it
//   frameRound(...)    a round of whole frames, N frames: draw() and its finishing, the sky each way
window.__SKY = (() => {
  const T = WorldTest, S = T.S, NOW = T.TNOW, real = T.realCtx, cv = T.canvas;
  const flush = () => real.getImageData(0, 0, 1, 1);
  const realRandom = Math.random;
  // (the same random numbers each time: lightning, the birds up high, a fish turning, all the page's own)
  const lcg = s0 => { let s = s0 >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  const F0 = S.frame, D0 = 137.5, DRIFT = 0.023;   // (the frames measured start at the save's frame; the clouds' drift a frame)
  // (a canvas that does nothing: the JavaScript sky's own computing, its calls to the canvas all but free)
  const stub = (() => { const g = { globalAlpha: 1, fillStyle: "#000", createLinearGradient: () => ({ addColorStop() {} }) };
    for (const k of ["fillRect", "beginPath", "moveTo", "lineTo", "arc", "fill", "drawImage", "save", "restore"]) g[k] = () => {}; return g; })();
  function scenes() {
    const s = T.tile(), VW = cv.width / s, VH = cv.height / s, gx = S.g.x / 1000;
    const camX = Math.round(Math.max(0, Math.min(T.WW - VW, gx - VW / 2)) * s) / s;
    const land = T.surf0[Math.max(0, Math.min(T.WW - 1, Math.floor(gx)))];
    return {
      sky: { name: "up in the sky", camX, camY: 60, rain: 0 },
      land: { name: "on the land", camX, camY: Math.round((land - VH * 0.6) * s) / s, rain: 0 },
      storm: { name: "a storm, up in the sky", camX, camY: 60, rain: 45 },   // (storminess 0.5: every fair cloud twice, fair and stormy, and the storm's deck)
    };
  }
  const setScene = sc => { S.rain = sc.rain; S.camFix = { x: sc.camX, y: sc.camY }; };
  const frameView = (sc, f) => ({ s: T.tile(), W: cv.width, Hh: cv.height, camX: sc.camX, camY: sc.camY, st: T.storminess(), drift: D0 + f * DRIFT });
  // ---- the sky alone, three ways, onto canvases of its own
  const mk = () => { const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; return c.getContext("2d"); };
  function compare(a, b) { let n = 0, max = 0, first = -1; for (let i = 0; i < a.length; i += 4) { let d = 0; for (let k = 0; k < 4; k++) { const e = Math.abs(a[i + k] - b[i + k]); if (e > d) d = e; }
      if (d) { n++; if (d > max) max = d; if (first < 0) first = i / 4; } } return { pixels: a.length / 4, differ: n, maxDiff: max, first }; }
  const colours = a => { const s = new Set(); for (let i = 0; i < a.length; i += 4 * 7) s.add((a[i] << 16) | (a[i + 1] << 8) | a[i + 2]); return s.size; };
  function skyOnto(g, mode, v) { const keep = T.setCtx(g); T.SKYC.drift = v.drift; try { T.skyLayer(0, v.s, v.W, v.Hh, v.camX, v.camY, v.st, mode); } finally { T.setCtx(keep); } }
  function pixComponent(sc, frames, pngs) {
    setScene(sc); const out = [];
    for (let f = 0; f < frames; f++) { const v = frameView(sc, f * 97), img = {}, canv = {};
      for (const mode of ["js", "list", "act"]) { const g = mk(); skyOnto(g, mode, v); img[mode] = g.getImageData(0, 0, v.W, v.Hh).data; canv[mode] = g.canvas; }
      const r = { drift: v.drift, st: v.st, colours: colours(img.js), list: compare(img.js, img.list), act: compare(img.js, img.act) };
      if (pngs && f === 0) r.png = canv.js.toDataURL("image/png");
      out.push(r); }
    return out;
  }
  // ---- the whole frame, the sky each way, from the same state, clock and random numbers
  function resetFrame(seed) { S.frame = F0; const now = performance.now(); T.SKYC.drift = D0; T.SKYC.at = now; T.SKYC.flock = null; T.SKYC.flockAt = now + 1e9; T.SKYC.bolt = null; Math.random = lcg(seed); }
  function pixFrame(sc, pngs) {
    setScene(sc); const img = {}; let png = null;
    // (settled: the pictures near the view painted, the roots grown, and what a frame eases toward each time it is drawn, a great
    // tree's hollow opening or closing by 15% a frame, come to rest: run 46446339561 compared after a dozen and found 18 pixels
    // that differed by up to 3 between two all-JavaScript frames on the land)
    for (let k = 0; k < 160; k++) { T.SKYH.mode = "js"; resetFrame(11); T.draw(); }
    for (const mode of ["js", "list", "act", "js2"]) { T.SKYH.mode = mode === "js2" ? "js" : mode; resetFrame(11); T.draw(); img[mode] = real.getImageData(0, 0, cv.width, cv.height).data; if (pngs && mode === "js") png = cv.toDataURL("image/png"); }
    T.SKYH.mode = "js"; Math.random = realRandom;
    return { colours: colours(img.js), jsAgain: compare(img.js, img.js2), list: compare(img.js, img.list), act: compare(img.js, img.act), listAgain: compare(img.js2, img.list), actAgain: compare(img.js2, img.act), png };
  }
  // ---- the sky alone, timed: a round of n frames of one way, its parts each in a loop of their own
  function compRound(sc, way, n) {
    setScene(sc); const H = T.SKYH, k = way === "js" ? null : T.skyOfSeed(), r = { way };
    const v = f => frameView(sc, f);
    if (way === "js") {
      let t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; T.skyLayerJS(0, x.s, x.W, x.Hh, x.camX, x.camY, x.st); flush(); } r.whole = (NOW() - t) / n;
      const keep = T.setCtx(stub); t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; T.skyLayerJS(0, x.s, x.W, x.Hh, x.camX, x.camY, x.st); } r.compute = (NOW() - t) / n; T.setCtx(keep);
    } else if (way === "list") {
      const L = new Array(n);
      let t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; L[f] = H.fn.shapes(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k); } r.compute = (NOW() - t) / n;
      const x0 = v(0); t = NOW(); for (let f = 0; f < n; f++) { T.skyPaintList(L[f], x0.W, x0.Hh); flush(); } r.paint = (NOW() - t) / n;
      r.shapes = L[0].length;
      t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; T.skyPaintList(H.fn.shapes(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k), x.W, x.Hh); flush(); } r.whole = (NOW() - t) / n;
    } else {
      let t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; H.at[0] = 0; H.fn.paint(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k, H.buf, H.at); } r.compute = (NOW() - t) / n;
      const B = new Array(n), N = new Array(n);
      for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; H.at[0] = 0; H.fn.paint(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k, H.buf, H.at); N[f] = H.at[0]; B[f] = H.buf.slice(0, N[f]); }
      const x0 = v(0); t = NOW(); for (let f = 0; f < n; f++) { T.skyPaintBuf(B[f], N[f], x0.W, x0.Hh); flush(); } r.paint = (NOW() - t) / n;
      r.numbers = N[0];
      t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; H.at[0] = 0; H.fn.paint(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k, H.buf, H.at); T.skyPaintBuf(H.buf, H.at[0], x.W, x.Hh); flush(); } r.whole = (NOW() - t) / n;
    }
    return r;
  }
  // ---- Hazel's part alone (and the JavaScript sky's own computing, its canvas a stub): only the loop that computes, for a profile of it
  function computeRound(sc, way, n) {
    setScene(sc); const H = T.SKYH, k = way === "js" ? null : T.skyOfSeed(), v = f => frameView(sc, f); let t;
    if (way === "js") { const keep = T.setCtx(stub); t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; T.skyLayerJS(0, x.s, x.W, x.Hh, x.camX, x.camY, x.st); } T.setCtx(keep); }
    else if (way === "list") { t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; H.fn.shapes(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k); } }
    else { t = NOW(); for (let f = 0; f < n; f++) { const x = v(f); T.SKYC.drift = x.drift; H.at[0] = 0; H.fn.paint(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k, H.buf, H.at); } }
    return { way, compute: (NOW() - t) / n };
  }
  // ---- whole frames, timed: n frames, the clock a sixtieth of a second on each, the sky each way; draw() and its finishing
  function frameRound(sc, mode, n) {
    setScene(sc); T.SKYH.mode = mode; resetFrame(29);
    let draw = 0; const t = NOW();
    for (let f = 0; f < n; f++) { S.frame = F0 + f; const a = NOW(); T.draw(); draw += NOW() - a; flush(); }
    const all = (NOW() - t) / n; Math.random = realRandom; T.SKYH.mode = "js";
    return { mode, frame: all, draw: draw / n };
  }
  // (a block of rounds of one way, after warming it: each round's numbers)
  function block(kind, sc, way, rounds, n, warm = 3) {
    const f = kind === "comp" ? () => compRound(sc, way, n) : kind === "compute" ? () => computeRound(sc, way, n) : () => frameRound(sc, way, n);
    for (let i = 0; i < warm; i++) f();
    const out = []; for (let i = 0; i < rounds; i++) out.push(f());
    return out;
  }
  // (what a frame of the sky hands over and gets back, for the report: the shapes, the numbers, the clouds looked at)
  function census(sc) { setScene(sc); const x = frameView(sc, 0), k = T.skyOfSeed(); T.SKYC.drift = x.drift;
    const L = T.SKYH.fn.shapes(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k); const by = {}; for (const s of L) by[s.tag] = (by[s.tag] || 0) + 1;
    T.SKYH.at[0] = 0; T.SKYH.fn.paint(T.skyView(x.s, x.W, x.Hh, x.camX, x.camY, x.st), k, T.SKYH.buf, T.SKYH.at);
    const pts = L.filter(s => s.tag === "Polygon").map(s => s.value.pts.length / 2);
    return { st: x.st, shapes: L.length, byKind: by, polygonCorners: pts, numbers: T.SKYH.at[0], clouds: k.fair.length + k.storm.length }; }
  return { scenes, pixComponent, pixFrame, compRound, computeRound, frameRound, block, census, F0 };
})();
true;
