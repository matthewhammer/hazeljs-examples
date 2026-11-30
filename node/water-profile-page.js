// node/water-profile-page.js (^ticket(914)): evaluated in Gnome world's page (world/?test) by node/water-profile.mjs, on a GitHub
// runner, never the laptop. The water's two passes, a step, four ways, from one state, each timed by the page's own
// WorldTest.waterSame (20 steps, the state put back after each, every tile's water and every block's waking compared to the bit
// with the passes of 0.0.149):
//   js       the page's passes (waterPasses): the world's typed arrays, read and written in place;
//   plain    the page's Hazel path (waterPassesHazel: each awake block's row handed over as fresh objects, a call for each, the
//            answers written back), with plain JavaScript behind the two calls: each tile's arithmetic as the page's, on the
//            objects handed over, answers in fresh objects; what the per-block interface costs with nothing else behind it;
//   shaped   the same path, behind it Water.hz written by hand in JavaScript, shape for shape: a record made for each tile
//            (and its "still" answer made before the tests), across's row as a linked list walked with two lists, a new
//            record and a new cell for each tile changed, reversed at the end; f32 by Veltkamp's split; no checks, no fuel;
//   hazel    the same path, behind it Water.hz compiled by hazel-jit ahead of time (world/rules-aot.json), the page's own.
// Each variant goes in as S.built.value's water_down and water_across, which the path reads through H().
(() => {
  const T = WorldTest, S = T.S, real = S.built.value;
  const fr = Math.fround;
  const f32v = x => { const t = x * 536870913; return t - (t - x); };
  const lesser = (a, b) => a < b ? a : b;

  // ---- plain: each tile's arithmetic as waterPasses's, on the objects the page hands over
  function downPlain(ts) {
    const out = new Array(ts.length);
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i]; let wa = t.wa, wb = t.wb, moved = false;
      if (!(wa <= 0.0005 || t.pa <= 0 || t.pb <= 0)) {
        const free = (wa - t.cl) * t.pa;
        if (free > 0) { const room = (1 - wb) * t.pb;
          if (room > 0.0001) { const kk = (t.fa < t.fb ? t.fa : t.fb) * (t.root > 0 ? 1 + t.root * 1.5 : 1), k = kk < 1 ? kk : 1, fk = free * k, qv = fk < room ? fk : room;
            wa = fr(wa - qv / t.pa); wb = fr(wb + qv / t.pb); moved = qv > 0.001; } } }
      out[i] = { wa, wb, moved };
    }
    return out;
  }
  function acrossPlain(cells) {
    const n = cells.length, w = new Array(n), mv = new Array(n);
    for (let i = 0; i < n; i++) { w[i] = cells[i].w; mv[i] = false; }
    const giveTo = (i, j) => {
      const x = cells[i], y = cells[j], wa = w[i], wn = w[j];
      if (y.p <= 0 || wn >= wa - 0.01 || (y.air && !x.air && wa < 0.9)) return;
      const kk = (x.f < y.f ? x.f : y.f) * 0.5 * (x.root > 0 ? 2 : 1), k = kk < 1 ? kk : 1, qv = (wa - wn) * (x.p < y.p ? x.p : y.p) * 0.5 * k;
      w[i] = fr(wa - qv / x.p); w[j] = fr(wn + qv / y.p); if (qv > 0.001) mv[i] = true;
    };
    for (let i = 0; i < n; i++) {
      const x = cells[i]; if (!x.gives || w[i] <= 0.002 || x.p <= 0 || x.held) continue;
      if (i + 1 < n) giveTo(i, i + 1);
      if (i > 0) giveTo(i, i - 1);
    }
    const out = new Array(n); for (let i = 0; i < n; i++) out[i] = { w: w[i], moved: mv[i] };
    return out;
  }

  // ---- shaped: Water.hz, shape for shape, in JavaScript
  function downShaped(ts) {
    return ts.map(t => {
      const still = { wa: t.wa, wb: t.wb, moved: false };
      if (t.wa <= 0.0005 || t.pa <= 0 || t.pb <= 0) return still;
      const free = (t.wa - t.cl) * t.pa; if (free <= 0) return still;
      const room = (1 - t.wb) * t.pb; if (room <= 0.0001) return still;
      const kk = lesser(t.fa, t.fb) * (t.root > 0 ? 1 + t.root * 1.5 : 1), k = kk < 1 ? kk : 1, fk = free * k, qv = fk < room ? fk : room;
      return { wa: f32v(t.wa - qv / t.pa), wb: f32v(t.wb + qv / t.pb), moved: qv > 0.001 };
    });
  }
  function give(a, wa, n, wn) {
    if (n.p <= 0 || wn >= wa - 0.01 || (n.air && !a.air && wa < 0.9)) return { wa, wn, moved: false };
    const kk = lesser(a.f, n.f) * 0.5 * (a.root > 0 ? 2 : 1), k = kk < 1 ? kk : 1, qv = (wa - wn) * lesser(a.p, n.p) * 0.5 * k;
    return { wa: f32v(wa - qv / a.p), wn: f32v(wn + qv / n.p), moved: qv > 0.001 };
  }
  function acrossShaped(cells) {
    const recs = cells.map(c => ({ w: c.w, air: c.air, p: c.p, f: c.f, root: c.root, gives: c.gives, held: c.held, moved: false }));
    let rest = null; for (let i = recs.length - 1; i >= 0; i--) rest = { h: recs[i], n: rest };
    let done = null;
    while (rest !== null) {
      const x = rest.h, more = rest.n;
      if (!x.gives || x.w <= 0.002 || x.p <= 0 || x.held) { done = { h: x, n: done }; rest = more; continue; }
      const a = { p: x.p, f: x.f, root: x.root, air: x.air };
      let fwd;
      if (more === null) fwd = { w: x.w, cells: more, moved: false };
      else { const y = more.h, g = give(a, x.w, { p: y.p, air: y.air, f: y.f }, y.w);
        fwd = { w: g.wa, cells: { h: { w: g.wn, air: y.air, p: y.p, f: y.f, root: y.root, gives: y.gives, held: y.held, moved: y.moved }, n: more.n }, moved: g.moved }; }
      let back;
      if (done === null) back = { w: fwd.w, cells: done, moved: false };
      else { const z = done.h, g = give(a, fwd.w, { p: z.p, air: z.air, f: z.f }, z.w);
        back = { w: g.wa, cells: { h: { w: g.wn, air: z.air, p: z.p, f: z.f, root: z.root, gives: z.gives, held: z.held, moved: z.moved }, n: done.n }, moved: g.moved }; }
      done = { h: { w: back.w, air: x.air, p: x.p, f: x.f, root: x.root, gives: x.gives, held: x.held, moved: x.moved || fwd.moved || back.moved }, n: back.cells };
      rest = fwd.cells;
    }
    let acc = null; for (let xs = done; xs !== null; xs = xs.n) acc = { h: { w: xs.h.w, moved: xs.h.moved }, n: acc };
    const out = []; for (let p = acc; p !== null; p = p.n) out.push(p.h);
    return out;
  }

  // ---- (^ticket(915), trial/915-cells) rung 5: the water's passes as one action (node/WaterAct.hz), compiled in the page by the
  // library it loaded (?libat=trial/915-cells), called once a step with the page's own arrays
  let ACT = null;
  const W_TYPE = "type W = (wat = Floats32, mat = Bytes, root = Bytes, wake = Ints32, pores = Floats32, flow = Floats32, cling = Floats32, ww = Int, wh = Int, wbc = Int, from = Int, eps = Float) in";
  function actBuild(src) {
    const spec = { preamble: W_TYPE, modules: [{ name: "WaterAct", text: src }], tail: "(step = WaterAct.step)" };
    const t0 = performance.now(); let J;
    try { J = window.Hazel.jitProgram(spec); } catch (e) { return { ok: false, threw: String(e && e.message || e) }; }
    ACT = J.ok && J.value && typeof J.value.step === "function" ? J.value.step : null;
    return { ok: !!J.ok, compiled: J.compiled, ms: Math.round(performance.now() - t0), errors: (J.errors || []).map(e => e.message).slice(0, 5) };
  }
  const world = () => ({ wat: T.wat, mat: T.mat, root: T.root, wake: T.wakeTill, pores: T.PORES, flow: T.FLOW, cling: T.CLING,
    ww: T.WW, wh: T.WH, wbc: T.WBC, from: T.wetFrom(), eps: T.WATER.eps });
  function waterAct(fr, wt, sw) { ACT(world(), fr, wt, sw); }

  const VARIANTS = {
    plain: { water_down: downPlain, water_across: acrossPlain },
    shaped: { water_down: downShaped, water_across: acrossShaped },
    hazel: { water_down: real.water_down, water_across: real.water_across },
  };
  const use = name => { S.built.value = name === "hazel" ? real : { ...real, ...VARIANTS[name] }; };
  const put = () => { S.built.value = real; };

  // the ladder: R rounds, the variants in turn in each, the median of each; every run's differences kept
  function ladder(R = 7, n = 20) {
    const ms = { js: [], ref: [], plain: [], shaped: [], hazel: [], act: [] }, differ = {};
    for (let r = 0; r < R; r++) {
      for (const v of ["plain", "shaped", "hazel"]) {
        use(v); const o = T.waterSame(n); put();
        ms[v].push(o.hazelMs); ms.js.push(o.jsMs); ms.ref.push(o.refMs);
        const d = (o.hazelWaterDiffers || 0) + (o.hazelWakeDiffers || 0) + (o.jsWaterDiffers || 0) + (o.jsWakeDiffers || 0);
        differ[v] = (differ[v] || 0) + d;
      }
      if (ACT && T.waterSameWith) { const o = T.waterSameWith(waterAct, n); ms.act.push(o.ms); ms.js.push(o.jsMs); differ.act = (differ.act || 0) + o.waterDiffers + o.wakeDiffers + o.jsDiffers; }
    }
    if (!ms.act.length) delete ms.act;
    const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
    const out = { rounds: R, steps: n, differ };
    for (const k of Object.keys(ms)) out[k] = { median: med(ms[k]), min: Math.min(...ms[k]), max: Math.max(...ms[k]), all: ms[k] };
    return out;
  }

  // what the path hands over in 20 steps: calls, tiles, and the tiles where the page's own pass does more than look; and the
  // inputs themselves, kept for the direct calls below
  let kept = null;
  function census(n = 20) {
    const c = { downCalls: 0, downTiles: 0, downDry: 0, downWork: 0, downMoved: 0, acrossCalls: 0, acrossCells: 0, acrossGivers: 0, acrossSkip: 0, acrossMoves: 0, acrossMoved: 0 };
    const ins = { down: [], across: [] };
    const d = ts => { c.downCalls++; c.downTiles += ts.length; ins.down.push(ts);
      for (const t of ts) { if (t.wa <= 0.0005) { c.downDry++; continue; } if (t.pa <= 0 || t.pb <= 0) continue;
        const free = (t.wa - t.cl) * t.pa; if (free <= 0) continue; const room = (1 - t.wb) * t.pb; if (room <= 0.0001) continue; c.downWork++; }
      const o = downPlain(ts); for (const x of o) if (x.moved) c.downMoved++; return o; };
    const a = cells => { c.acrossCalls++; c.acrossCells += cells.length; ins.across.push(cells);
      for (const x of cells) if (x.gives) { if (x.w <= 0.002 || x.p <= 0 || x.held) c.acrossSkip++; else c.acrossGivers++; }
      const o = acrossPlain(cells); for (const x of o) if (x.moved) c.acrossMoved++; return o; };
    S.built.value = { ...real, water_down: d, water_across: a };
    const o = T.waterSame(n); put();
    kept = ins; kept.n = n;
    const per = {}; for (const k of Object.keys(c)) per[k] = +(c[k] / n).toFixed(1);
    return { steps: n, perStep: per, differ: o.hazelWaterDiffers + o.hazelWakeDiffers, blocks: { WW: T.WW, WH: T.WH } };
  }

  // the calls alone, on the inputs the census kept (no handing over, no writing back): each way over all of them, K times
  function direct(K = 5) {
    if (!kept) census();
    const ways = { plain: VARIANTS.plain, shaped: VARIANTS.shaped, hazel: VARIANTS.hazel };
    const out = {};
    for (const [name, v] of Object.entries(ways)) {
      for (let w = 0; w < 2; w++) { for (const ts of kept.down) v.water_down(ts); for (const cs of kept.across) v.water_across(cs); }   // (warm)
      const runs = [];
      for (let k = 0; k < K; k++) { const t0 = performance.now();
        for (const ts of kept.down) v.water_down(ts); const t1 = performance.now();
        for (const cs of kept.across) v.water_across(cs); const t2 = performance.now();
        runs.push({ down: (t1 - t0) / kept.n, across: (t2 - t1) / kept.n }); }
      runs.sort((p, q) => (p.down + p.across) - (q.down + q.across));
      const m = runs[runs.length >> 1];
      out[name] = { downMsStep: +m.down.toFixed(4), acrossMsStep: +m.across.toFixed(4), msStep: +(m.down + m.across).toFixed(4),
        perDownCallUs: +(1000 * m.down * kept.n / kept.down.length).toFixed(3), perAcrossCallUs: +(1000 * m.across * kept.n / kept.across.length).toFixed(3) };
    }
    return out;
  }

  // (for the profile) the Hazel path alone, R times 20 steps, through waterSame (its JS and 0.0.149 passes run too, apart)
  function profiled(R = 8) { use("hazel"); let o = null; for (let r = 0; r < R; r++) o = T.waterSame(20); put(); return o; }
  // (^ticket(915)) the action's path alone, for its profile
  function profiledAct(R = 8) { let o = null; for (let r = 0; r < R; r++) o = T.waterSameWith(waterAct, 20); return o; }

  // ("close the speed gap", 2026-11-30) the water's state, to carry from one page to another: its arrays (base64), the frame,
  // the row it starts at; and put back
  const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const unb64 = (s, A) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new A(u.buffer); };
  function waterState() { return { wat: b64(T.wat), mat: b64(T.mat), root: b64(T.root), wake: b64(T.wakeTill), frame: S.frame, wetFrom: T.wetFrom(), rules: S.rules }; }
  // (in the all-JS page, after the save is loaded: wetFrom made from its tiles by one water step at a frame that is a multiple of
  // 60, then the water and the wakings put back as the other page had them, and its frame; how many tiles differed first)
  function setWaterState(o) {
    const W = unb64(o.wat, Float32Array), M = unb64(o.mat, Uint8Array), Rt = unb64(o.root, Uint8Array), K = unb64(o.wake, Int32Array);
    const diff = (A, B) => { let d = 0; for (let i = 0; i < A.length; i++) if (!Object.is(A[i], B[i])) d++; return d; };
    const before = { wat: diff(T.wat, W), mat: diff(T.mat, M), root: diff(T.root, Rt), wake: diff(T.wakeTill, K) };
    S.frame = Math.ceil((o.frame + 1) / 60) * 60; T.waterStep();
    T.wat.set(W); T.mat.set(M); T.root.set(Rt); T.wakeTill.set(K); S.frame = o.frame;
    return { before, wetFrom: T.wetFrom(), wetFromThere: o.wetFrom, frame: S.frame, rules: S.rules, plainRules: !!(window.WorldPlain && T.H() && T.H().step === window.WorldPlain.step),
      water: T.WATER.hazel ? "hazel" : "js", rivers: T.RIVERS.hazel ? "hazel" : "js" };
  }

  // ("close the speed gap", step 1) the compiled action's costs, each taken out of its text by hand (node/act-variants.js), on
  // this state: each variant's passes run by T.waterSameWith (20 steps from one state, every tile and waking compared to the bit
  // with the passes of 0.0.149), each call a round of its own (no Water.hz between), the variants in a turning order, R rounds;
  // the page's own waterPasses (the all-JS app's water step, in an all-JS page) timed in every call too. "page" is the action as
  // the page builds it (Hazel.jitProgram), the rest from Hazel.compileProgram's text
  let VARS = null;
  function costsBuild(src, only) {
    const spec = { preamble: W_TYPE, modules: [{ name: "WaterAct", text: src }], tail: "(step = WaterAct.step)" };
    const t0 = performance.now(), C = window.Hazel.compileProgram(spec), ms = Math.round(performance.now() - t0);
    if (!C.ok) return { ok: false, ms, errors: (C.errors || []).map(e => e.message).slice(0, 5) };
    VARS = window.ActVariants.build(C.js, C.runtime, { only });
    VARS.L = window.ActVariants.build(C.js, C.runtime, { only: ["a"], lines: true }).a;   // (a, a statement a line, for the profile's lines)
    VARS.L.name = "as compiled, a statement a line";
    return { ok: true, ms, js: C.js.length, variants: Object.fromEntries(Object.entries(VARS).map(([k, v]) => [k, { name: v.name, changed: v.changed, len: v.text.length }])) };
  }
  const passesOf = v => (fr, wt, sw) => v.f(world(), fr, wt, sw);
  // ("close the speed gap": the code the jit writes, against the all-JS app's) the all-JS app's own loop, its source as it is
  // (T.waterPasses), given its arrays and sizes as the action is: read from the step's record into locals at the start of each
  // step, and its wakeNear a function of the record, not the page's closure over its own arrays and constants
  function jsFromRecord() {
    const src = T.waterPasses.toString(), body = src.slice(src.indexOf("{") + 1, src.lastIndexOf("}"));
    const wn = new Function("w", "c", "r", "t", "const WW = w.ww, WH = w.wh, WBC = w.wbc, wakeTill = w.wake, WSH = 3, WM = 7; " +
      "if (c < 0 || c >= WW || r < 0 || r >= WH) return; const k = (r >> WSH) * WBC + (c >> WSH), cm = c & WM, rm = r & WM; wakeTill[k] = t; " +
      "if (cm === 0) { if (c > 0) wakeTill[k - 1] = t; } else if (cm === WM && c + 1 < WW) wakeTill[k + 1] = t; " +
      "if (rm === 0) { if (r > 0) wakeTill[k - WBC] = t; } else if (rm === WM && r + 1 < WH) wakeTill[k + WBC] = t;");
    const f = new Function("w", "wn", "fr", "wt", "sw", "/* jsW */ const wat = w.wat, mat = w.mat, root = w.root, wakeTill = w.wake, PORES = w.pores, FLOW = w.flow, CLING = w.cling, " +
      "WW = w.ww, WH = w.wh, WBC = w.wbc, wetFrom = w.from, WATER = w, WSH = 3, WM = 7, AIR = 0; const wakeNear = (c, r, t) => wn(w, c, r, t);\n" + body);
    return (fr, wt, sw) => f(world(), wn, fr, wt, sw);
  }
  // (Matthew, 2026-11-30, on jsW: "Because each access requires more indirection steps?") the same loop with its arrays and its
  // sizes each either constants of the enclosing scope (consts of a function run once that returns the loop, as the page's are
  // consts of the page's own function) or read from the step's record: jsC both constants (the page's way, made the same way as
  // the others, a control), jsWa the arrays from the record and the sizes constants, jsWs the sizes from the record and the
  // arrays constants; jsWk as jsW but the record the same object every step. wetFrom and eps come from the record in each, as
  // on the page they are read each step from its state. wakeNear, in each, takes what it needs as the loop has it
  const WN = "if (c < 0 || c >= WW || r < 0 || r >= WH) return; const k = (r >> WSH) * WBC + (c >> WSH), cm = c & WM, rm = r & WM; K[k] = t; " +
    "if (cm === 0) { if (c > 0) K[k - 1] = t; } else if (cm === WM && c + 1 < WW) K[k + 1] = t; " +
    "if (rm === 0) { if (r > 0) K[k - WBC] = t; } else if (rm === WM && r + 1 < WH) K[k + WBC] = t;";
  function jsKinds() {
    const src = T.waterPasses.toString(), body = src.slice(src.indexOf("{") + 1, src.lastIndexOf("}"));
    const V = world();
    const ARR = "wat = V.wat, mat = V.mat, root = V.root, wakeTill = V.wake, PORES = V.pores, FLOW = V.flow, CLING = V.cling";
    const SIZ = "WW = V.ww, WH = V.wh, WBC = V.wbc";
    const mk = (tag, code) => new Function("V", "/* " + tag + " */ " + code)(V);
    const jsC = mk("jsC", `const ${ARR}, ${SIZ}, WSH = 3, WM = 7, AIR = 0; const wakeNear = (c, r, t) => { const K = wakeTill; ${WN} };
      return function jsC(w, fr, wt, sw) { const wetFrom = w.from, WATER = w;\n${body} };`);
    const jsWa = mk("jsWa", `const ${SIZ}, WSH = 3, WM = 7, AIR = 0; const wnA = (K, c, r, t) => { ${WN} };
      return function jsWa(w, fr, wt, sw) { const ${ARR.replace(/V\./g, "w.")}, wetFrom = w.from, WATER = w; const wakeNear = (c, r, t) => wnA(w.wake, c, r, t);\n${body} };`);
    const jsWs = mk("jsWs", `const ${ARR}, WSH = 3, WM = 7, AIR = 0; const wnS = (w, c, r, t) => { const WW = w.ww, WH = w.wh, WBC = w.wbc, K = wakeTill; ${WN} };
      return function jsWs(w, fr, wt, sw) { const ${SIZ.replace(/V\./g, "w.")}, wetFrom = w.from, WATER = w; const wakeNear = (c, r, t) => wnS(w, c, r, t);\n${body} };`);
    const wn = new Function("w", "c", "r", "t", "/* jsWk */ const WW = w.ww, WH = w.wh, WBC = w.wbc, K = w.wake, WSH = 3, WM = 7; " + WN);
    const fk = new Function("w", "wn", "fr", "wt", "sw", "/* jsWk */ const wat = w.wat, mat = w.mat, root = w.root, wakeTill = w.wake, PORES = w.pores, FLOW = w.flow, CLING = w.cling, " +
      "WW = w.ww, WH = w.wh, WBC = w.wbc, wetFrom = w.from, WATER = w, WSH = 3, WM = 7, AIR = 0; const wakeNear = (c, r, t) => wn(w, c, r, t);\n" + body);
    const one = world();
    return { jsC: (fr, wt, sw) => jsC(world(), fr, wt, sw), jsWa: (fr, wt, sw) => jsWa(world(), fr, wt, sw), jsWs: (fr, wt, sw) => jsWs(world(), fr, wt, sw),
      jsWk: (fr, wt, sw) => fk(one, wn, fr, wt, sw) };
  }
  const JS_NAMES = { jsW: "the all-JS loop, arrays and sizes from a record", jsC: "the all-JS loop, arrays and sizes constants (control)",
    jsWa: "the all-JS loop, arrays from a record, sizes constants", jsWs: "the all-JS loop, sizes from a record, arrays constants", jsWk: "jsW, the record the same object each step" };
  function costs(R = 15, n = 20) {
    const ways = {}; if (ACT) ways.page = waterAct; for (const [k, v] of Object.entries(VARS)) if (k !== "L") ways[k] = passesOf(v);
    if (Object.keys(VARS).length > 2) { ways.jsW = jsFromRecord(); Object.assign(ways, jsKinds()); }
    const keys = Object.keys(ways), out = { rounds: R, steps: n, ways: {} };
    for (const k of keys) { let d = 0; for (let w = 0; w < 3; w++) { const o = T.waterSameWith(ways[k], n); d += o.waterDiffers + o.wakeDiffers + o.jsDiffers; } out.ways[k] = { name: k === "page" ? "as the page builds it (jitProgram)" : JS_NAMES[k] || VARS[k].name, differs: d, ms: [], jsMs: [] }; }
    for (let r = 0; r < R; r++) for (let q = 0; q < keys.length; q++) { const k = keys[(q + r) % keys.length], o = T.waterSameWith(ways[k], n);
      out.ways[k].ms.push(o.ms); out.ways[k].jsMs.push(o.jsMs); out.ways[k].differs += o.waterDiffers + o.wakeDiffers + o.jsDiffers; }
    const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
    const js = med(keys.flatMap(k => out.ways[k].jsMs));
    out.jsMedian = js;
    for (const k of keys) { const w = out.ways[k]; w.median = med(w.ms); w.min = Math.min(...w.ms); w.jsMedian = med(w.jsMs); w.ratio = +(w.median / js).toFixed(2); w.ratioOwn = +(w.median / w.jsMedian).toFixed(2); }
    return out;
  }
  // (for the profile) one way alone, R times 20 steps; "L" is a, a statement a line
  function profiledWay(k, R = 8) { const f = k === "page" ? waterAct : passesOf(VARS[k]); let o = null; for (let r = 0; r < R; r++) o = T.waterSameWith(f, 20); return o; }
  const wayText = k => VARS[k].text;

  window.__WP = { ladder, census, direct, profiled, profiledAct, actBuild, waterState, setWaterState, costsBuild, costs, profiledWay, wayText, aot: !!(S.built && S.built.aot), compiled: !!(S.built && S.built.compiled),
    lib: S.built && S.built.aot ? { lib: S.built.aot.lib, build: S.built.aot.build, at: S.built.aot.at } : null };
  return true;
})()
