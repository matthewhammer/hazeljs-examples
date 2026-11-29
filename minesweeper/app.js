// hazeljs-examples, Minesweeper: the page. The board, the mines (laid after the first tap, never beside it), the counts, a cell
// opened and the empty region flooding open, flags and chords are Hazel (rules/*.hz), shown in Hazel's own editor
// (../shared/hazel-listings.js) and built by hazeljs from npm. The page draws the board and asks Hazel at every tap; the game
// is a value it holds and passes back in, (game, row, col) -> game. The 💡 hint is Hazel too (rules/Hint.hz): a sure move,
// worked out from the open numbers alone, and the number that shows it.
(async () => {
  "use strict";
  const LIB = "https://cdn.jsdelivr.net/npm/hazeljs@0.0.15/hazel-lib.js";
  const PROGRAM = "minesweeper", MODULES = ["Board", "Play", "Hint", "Guess"];
  const TAIL = "(fresh = Board.fresh, lay = Board.lay_mines, reveal = Play.reveal, flag = Play.flag, chord = Play.chord, flags = Play.flags, sure = Hint.sure, pick = Guess.pick)";
  const KEY = "hazeljs-examples/minesweeper/";
  // (0.0.34, ticket 794, as the oracles since 0.0.13 and Checkers in 0.0.34) the rules run compiled ahead of time to JavaScript
  // by hazel-jit (compiled.js), without loading hazeljs or building the program, unless the address asks for interpreted
  // (?interpreted=1, or ?compiled=0) or the rules are edited, when hazeljs loads and runs the edited rules
  const Q = new URLSearchParams(location.search);
  const COMPILED = !(Q.has("interpreted") || Q.get("compiled") === "0");
  const LEVELS = { beginner: [9, 9, 10], intermediate: [16, 16, 40], expert: [16, 30, 99] };
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const text = async path => { const r = await fetch(path, { cache: "no-cache" }); if (!r.ok) throw new Error(path + ": " + r.status); return (await r.text()).replace(/\s+$/, ""); };
  const load = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.body.append(s); });
  const kept = (k, dflt) => { try { const v = JSON.parse(localStorage.getItem(KEY + k)); return v === null ? dflt : v; } catch (e) { return dflt; } };
  const keep = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* kept for this visit only */ } };
  // (the next frame painted, or 60 ms, whichever comes first: a page in the background draws no frames)
  const painted = () => new Promise(r => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 60); });

  // ---- the state: Hazel's program, the level, the game (a Hazel value), whether its mines are laid, its clock
  const S = { built: null, libAt: 0, libFailed: false, level: kept("level", "beginner"), game: null, laid: false, started: 0, ended: 0, busy: false, flagMode: false, hint: null, compiledError: "", auto: false, touched: false, looping: false, guesses: 0 };
  if (!LEVELS[S.level]) S.level = "beginner";
  const saved = kept("game", null);
  if (saved && saved.game && Array.isArray(saved.game.grid) && saved.level === S.level) Object.assign(S, { game: saved.game, laid: saved.laid, started: saved.started, ended: saved.ended, touched: !!saved.touched });
  const stats = kept("stats", {});
  const H = () => S.built && S.built.ok ? S.built.value : null;
  const save = () => keep("game", S.game ? { level: S.level, game: S.game, laid: S.laid, started: S.started, ended: S.ended, touched: S.touched } : null);

  // ---- the board
  const board = $("board");
  function size() {
    const [rows, cols] = LEVELS[S.level];
    const w = (board.parentElement.clientWidth || 320) - 10;
    // (in full screen, the cells as large as the window lets them be, its height too, less the bar above the board)
    const fs = document.documentElement.classList.contains("oracle-fs");
    // (0.0.68: with the heads-up display, the whole height, the bar being over the room at the left)
    const hud = document.documentElement.classList.contains("fs-hud-on");
    const byH = fs ? Math.floor((innerHeight - (hud ? 28 : 120)) / rows) - 2 : 34;
    board.style.setProperty("--cs", Math.max(22, Math.min(fs ? (hud ? 96 : 64) : 34, Math.floor(w / cols) - 2, byH)) + "px");
  }
  function draw() {
    const g = S.game;
    $("level").value = S.level;
    if (!g) { board.replaceChildren(); $("count").textContent = "💣 " + LEVELS[S.level][2]; face(); clockDraw(); info(); hintAble(); return; }
    size();
    board.style.gridTemplateColumns = `repeat(${g.cols}, var(--cs))`;
    const cells = [];
    g.grid.forEach((row, r) => row.forEach((x, c) => {
      const b = el("button", "cell"); b.type = "button"; b.dataset.r = r; b.dataset.c = c;
      if (x.open) {
        b.classList.add("open");
        if (x.mine) { b.textContent = "💣"; if (g.boom === r * g.cols + c) b.classList.add("boom"); }
        else if (x.near) { b.textContent = x.near; b.classList.add("n" + x.near); }
        b.setAttribute("aria-label", x.mine ? "a mine" : x.near ? `${x.near} mine${x.near > 1 ? "s" : ""} near` : "open, no mine near");
      } else if (x.flag) {
        b.classList.add("flag"); b.textContent = g.over && !g.won && !x.mine ? "❌" : "🚩";
        if (g.over && !g.won && !x.mine) b.classList.add("miss");
        b.setAttribute("aria-label", "flagged");
      } else b.setAttribute("aria-label", "closed");
      cells.push(b);
    }));
    // (the hint: the cell in yellow, the number that shows it in blue, until the next move)
    if (S.hint && S.hint.at >= 0 && cells[S.hint.at]) { cells[S.hint.at].classList.add("hint"); if (cells[S.hint.why]) cells[S.hint.why].classList.add("why"); }
    board.replaceChildren(...cells);
    $("count").textContent = "💣 " + (g.mines - g.grid.reduce((n, row) => n + row.filter(x => x.flag).length, 0));
    face(); clockDraw(); info();
    if (window.OracleFs) window.OracleFs.empty(!!g.over);
    hintAble();
  }
  const face = () => { $("face").textContent = S.auto && S.game && !S.game.over ? "🤖" : S.busy ? "😮" : !S.game ? "🙂" : S.game.over ? (S.game.won ? "😎" : "😵") : "🙂"; };
  const secs = () => !S.started ? 0 : Math.floor(((S.ended || Date.now()) - S.started) / 1000);
  const clockDraw = () => { $("time").textContent = "⏱ " + Math.min(999, secs()); };
  setInterval(() => { if (S.started && !S.ended) clockDraw(); }, 500);
  function info() {
    const st = stats[S.level] || { played: 0, won: 0, best: 0 };
    const g = S.game, end = g && g.over ? (g.won ? `🎉 Cleared in ${secs()} s. ` : "💥 A mine. ") : "";
    if (S.hint && S.hint.text) { $("info").textContent = S.hint.text; return; }
    $("info").textContent = `${end}${S.level}: won ${st.won} of ${st.played} on this device` + (st.best ? `, best ${st.best} s` : "") + (S.touched ? " (boards Hazel played for you are not counted)" : "");
  }
  addEventListener("resize", () => { if (S.game) size(); });

  // ---- a tap, asked of Hazel; while it thinks, the face says so
  async function ask(f) {
    const h = H(); if (!h || S.busy) return;
    S.busy = true; S.hint = null; face(); await painted();
    let g = null;
    try { g = f(h); } catch (e) { g = null; }
    S.busy = false;
    if (g && Array.isArray(g.grid)) {
      const was = S.game; S.game = g;
      if (g.over && !(was && was.over) && !S.touched) {
        S.ended = Date.now();
        const st = stats[S.level] || { played: 0, won: 0, best: 0 };
        if (g.won) { st.won++; const t = secs(); if (!st.best || t < st.best) st.best = t; }
        stats[S.level] = st; keep("stats", stats);
      }
      save();
    }
    draw();
  }
  function newBoard() {
    const h = H(); if (!h) return;
    const [rows, cols, mines] = LEVELS[S.level];
    S.game = h.fresh(rows, cols, mines); Object.assign(S, { laid: false, started: 0, ended: 0, hint: null, touched: S.auto, guesses: 0 });
    if (S.auto) W.start(0);
    save(); draw();
    if (S.auto) autoplay();
  }
  function tapCell(r, c, flagIt) {
    const g = S.game; if (!g || g.over || S.auto) return;
    const x = g.grid[r][c];
    if (flagIt || S.flagMode) { if (!x.open) ask(h => h.flag(S.game, r, c)); return; }
    if (x.flag) return;
    if (!S.laid) {
      const [rows, cols, mines] = LEVELS[S.level];
      const st = stats[S.level] || { played: 0, won: 0, best: 0 }; st.played++; stats[S.level] = st; keep("stats", stats);
      S.laid = true; S.started = Date.now();
      ask(h => h.reveal(h.lay(rows, cols, mines, Array.from({ length: rows * cols }, Math.random), r, c), r, c));
      return;
    }
    if (x.open) { if (x.near) ask(h => h.chord(S.game, r, c)); return; }
    ask(h => h.reveal(S.game, r, c));
  }
  // a click opens; a right click, a long press, or flag mode flags
  let pressTimer = 0, pressed = null;
  board.addEventListener("pointerdown", e => {
    const b = e.target.closest(".cell"); if (!b) return;
    pressed = { r: +b.dataset.r, c: +b.dataset.c, long: false };
    clearTimeout(pressTimer);
    if (e.pointerType !== "mouse") pressTimer = setTimeout(() => { if (pressed) { pressed.long = true; tapCell(pressed.r, pressed.c, true); if (navigator.vibrate) navigator.vibrate(20); } }, 450);
  });
  board.addEventListener("pointerup", e => {
    clearTimeout(pressTimer);
    const p = pressed; pressed = null;
    if (!p || p.long || e.button === 2) return;
    const b = e.target.closest(".cell"); if (!b || +b.dataset.r !== p.r || +b.dataset.c !== p.c) return;
    tapCell(p.r, p.c, false);
  });
  board.addEventListener("pointercancel", () => { clearTimeout(pressTimer); pressed = null; });
  board.addEventListener("contextmenu", e => { e.preventDefault(); const b = e.target.closest(".cell"); if (b) tapCell(+b.dataset.r, +b.dataset.c, true); });
  $("face").addEventListener("click", newBoard);
  $("new").addEventListener("click", newBoard);
  $("level").addEventListener("change", () => { S.level = $("level").value; keep("level", S.level); newBoard(); });
  // (🚩 flag mode, from the controls or, in full screen with the controls hidden, from under ☰: fullscreen.js)
  let flagFs = null;
  const flagModeSet = on => {
    S.flagMode = on; $("flagmode").setAttribute("aria-pressed", String(on));
    if (flagFs) flagFs.setAttribute("aria-pressed", String(on));
  };
  $("flagmode").addEventListener("click", () => flagModeSet(!S.flagMode));
  // 💡 the hint: Hazel's sure move (Hint.sure), shown on the board and said under it; no move is made for you
  const HINT_TITLE = "Hint: a sure move, and the number that shows it";
  let hintFs = null;
  function hintAble() {
    const off = !H() || !S.game || !!S.game.over || S.busy || S.auto;
    $("hint").disabled = off; if (hintFs) hintFs.disabled = off;
  }
  const hintSays = (k, n) => k === 1 ? `💡 Safe to open: the ${n} beside it already has its ${n === 1 ? "mine" : n + " mines"}.`
    : k === 2 ? `💡 A mine, sure: the ${n} beside it has nowhere else for ${n === 1 ? "its mine" : "its mines"}. Flag it.`
    : k === 3 ? `💡 This flag is on a safe cell: the ${n} beside it already has its ${n === 1 ? "mine" : n + " mines"}. Take the flag off.`
    : "💡 No number shows a sure move by itself: time for a guess.";
  // (ticket 809) no number alone shows a sure move: Hazel's pick (Guess.pick), sure all the same when the numbers taken together leave
  // no way for a mine there (risk 0), else the cell least likely to be a mine
  const pickSays = (p, robot) => p.risk === 0 ? `${robot ? "🤖" : "💡"} Safe to open: no number shows it alone, but the numbers around it, taken together, leave no way for a mine here.`
    : `${robot ? "🎲" : "💡"} No number shows a sure move: ${robot ? "a guess," : "the best guess is"} the cell least likely to be a mine (${p.risk < 10 ? (p.risk / 10).toFixed(1) : Math.round(p.risk / 10)}% by the numbers' odds)`;
  async function hint() {
    const h = H(), g = S.game; if (!h || !g || g.over || S.busy || S.auto || typeof h.sure !== "function") return;
    if (!S.laid) { S.hint = { at: -1, why: -1, text: "💡 Tap any cell: the first tap is never a mine, nor beside one." }; info(); return; }
    S.busy = true; face(); hintAble(); await painted();
    let m = null, p = null;
    try { m = h.sure(g); if (m && !m.kind && typeof h.pick === "function") p = h.pick(g); } catch (e) { m = null; }
    S.busy = false;
    if (!m) { draw(); return; }
    if (p && p.at >= 0) { S.hint = { at: p.at, why: -1, text: pickSays(p, false) + (p.risk === 0 ? "" : ".") }; draw(); return; }
    const why = m.why >= 0 ? g.grid[Math.floor(m.why / g.cols)][m.why % g.cols] : null;
    S.hint = { at: m.kind ? m.at : -1, why: m.why, text: hintSays(m.kind, why ? why.near : 0) };
    draw();
    // (in full screen with the controls hidden the line under the board is away too: the 💡 there says "no sure move" itself)
    if (!m.kind && hintFs) { hintFs.textContent = "🤷"; hintFs.title = "No sure move: time for a guess"; setTimeout(() => { hintFs.textContent = "💡"; hintFs.title = HINT_TITLE; }, 2200); }
  }
  $("hint").addEventListener("click", hint);
  if (window.OracleFs) window.OracleFs.offer({ label: "💣 New board", title: "A new board, at the level chosen", cast: newBoard });
  if (window.OracleFs && window.OracleFs.tool) {
    flagFs = window.OracleFs.tool({ label: "🚩", title: "Flag mode: taps flag instead of open", click: () => flagModeSet(!S.flagMode) });
    flagFs.setAttribute("aria-pressed", "false");
    hintFs = window.OracleFs.tool({ label: "💡", title: HINT_TITLE, click: hint });
  }

  // ---- 🤖 Hazel plays for you (0.0.35, Matthew: "also do AI mode for minesweeper --- so that it runs automatically as an
  // animation with controls like the others"): the first tap in the middle (never a mine, nor beside one), then Hazel's sure
  // move (Hint.sure: a safe cell opened, a mine flagged, a wrong flag taken off) again and again; when no number shows a sure
  // move, Hazel's pick (Guess.pick, ticket 809: the cell least likely to be a mine, by the numbers' odds; a cell picked at random by
  // the page only with rules that have no Guess). The cell played
  // shows in yellow and the number that showed it in blue, at the pace chosen; the clock times the board.
  const flagsOf = g => g.grid.reduce((n, row) => n + row.filter(x => x.flag).length, 0);
  async function autoplay() {
    if (S.looping) return; S.looping = true;
    while (S.busy) await new Promise(r => setTimeout(r, 30));
    S.busy = true; face(); hintAble();
    try {
      while (S.auto && S.game && !S.game.over && H()) {
        const h = H(), g = S.game; let g2 = null, hint = null;
        const t = performance.now();
        try {
          if (!S.laid) {
            const [rows, cols, mines] = LEVELS[S.level], r = Math.floor(rows / 2), c = Math.floor(cols / 2);
            g2 = h.reveal(h.lay(rows, cols, mines, Array.from({ length: rows * cols }, Math.random), r, c), r, c);
            S.laid = true; S.started = Date.now();
            hint = { at: r * cols + c, why: -1, text: "🤖 The first tap, in the middle: never a mine, nor beside one." };
          } else {
            const m = h.sure(g);
            if (m.kind) {
              const r = Math.floor(m.at / g.cols), c = m.at % g.cols, why = m.why >= 0 ? g.grid[Math.floor(m.why / g.cols)][m.why % g.cols] : null;
              g2 = m.kind === 1 ? h.reveal(g, r, c) : h.flag(g, r, c);
              hint = { at: m.at, why: m.why, text: "🤖 " + hintSays(m.kind, why ? why.near : 0).replace(/^💡 /, "").replace(/ (Flag it|Take the flag off)\.$/, "") };
            } else {
              const q = typeof h.pick === "function" ? h.pick(g) : null;
              if (q && q.at >= 0) {
                g2 = h.reveal(g, Math.floor(q.at / g.cols), q.at % g.cols); if (q.risk > 0) S.guesses++;
                hint = { at: q.at, why: -1, text: pickSays(q, true) + (q.risk > 0 ? ` (guess ${S.guesses}).` : "") };
              } else {
                const closed = [];
                g.grid.forEach((row, r) => row.forEach((x, c) => { if (!x.open && !x.flag) closed.push(r * g.cols + c); }));
                const p = closed[Math.floor(Math.random() * closed.length)];
                g2 = h.reveal(g, Math.floor(p / g.cols), p % g.cols); S.guesses++;
                hint = { at: p, why: -1, text: `🎲 No number shows a sure move: a guess, picked at random by the page (guess ${S.guesses}).` };
              }
            }
          }
        } catch (e) { g2 = null; }
        const ms = performance.now() - t;
        if (!g2 || (!g2.over && g2.left === g.left && flagsOf(g2) === flagsOf(g) && S.laid && g.grid.some(row => row.some(x => x.open)))) { S.hint = { at: -1, why: -1, text: "Hazel's rules made no move here." }; break; }
        W.think(0, ms);
        S.game = g2; S.touched = true; S.hint = hint;
        if (g2.over) { S.ended = Date.now(); break; }
        await W.between(() => { draw(); });
      }
    } finally { S.busy = false; S.looping = false; }
    if (S.game && S.game.over) { W.end(S.game.won ? "Hazel cleared the board" : "Hazel hit a mine"); S.hint = null; }
    save(); draw();
  }
  const W = window.HazelAutoplay.make({
    into: $("new").parentElement, key: KEY, sides: ["Hazel"],
    more: () => S.guesses ? `; ${S.guesses} guess${S.guesses === 1 ? "" : "es"}, each the cell least likely to be a mine` : "; no guesses",
    onChange: on => {
      S.auto = on;
      if (!on) { W.stop(); S.hint = null; draw(); return; }
      if (!H()) { draw(); return; }
      if (!S.game || S.game.over) { newBoard(); return; }
      S.touched = true; S.guesses = 0; W.start(0); autoplay();
    },
  });

  // ---- Hazel: its library, the program built from the listings, and the status line
  function drawStatus() {
    const st = $("status"), b = S.built;
    if (COMPILED && S.compiledError && !(b && b.compiled) && !window.Hazel) { st.className = "status no"; st.textContent = `Compiled mode was asked for, but compiled.js did not run (${S.compiledError}); loading Hazel to interpret the rules instead.`; return; }
    if (b && b.compiled) { st.className = "status ok"; st.textContent = `✓ Compiled ahead of time: the rules run as JavaScript (hazel-jit, ${b.made || "a prototype"}), without loading Hazel's library or building the program` + "."; return; }
    if (!window.Hazel) { st.className = "status wait"; st.textContent = S.libFailed ? "Hazel did not load from jsDelivr, so there is nothing to sweep by: check the connection, then reload." : "⏳ Loading Hazel (hazeljs from jsDelivr), whose rules lay the mines and open the cells."; return; }
    if (!b) { st.className = "status wait"; st.textContent = "⏳ Building the rules…"; return; }
    if (b.ok) { st.className = "status ok"; st.textContent = `✓ Hazel's rules are ready, built by hazeljs in ${(b.ms / 1000).toFixed(1)} s: every tap is asked of them.`; return; }
    st.className = "status no";
    st.textContent = "The rules have an error, so no tap can be answered: " + (b.threw || (b.errors || []).map(e => (e.module ? e.module + ": " : "") + String(e.message || e).replace(/\s+/g, " ")).join("; ") || "they did not build") + ". Put them back with the button under the listings.";
  }
  let L = null, timer = 0;
  function build() {
    if (!window.Hazel || !L) return;
    const sp = L.spec(PROGRAM, TAIL), key = JSON.stringify(sp);
    if (S.built && S.built.key === key) return;
    const t0 = performance.now(); let r, threw = "";
    try { r = window.Hazel.runProgram(sp); } catch (e) { threw = String(e && e.message || e); r = { ok: false, errors: [] }; }
    const v = r.value && typeof r.value === "object" ? r.value : null;
    S.built = { key, ok: !!r.ok && !!v && typeof v.reveal === "function", value: v, errors: r.errors || [], threw, ms: performance.now() - t0, at: performance.now() };
    drawStatus();
    if (S.built.ok && !S.game) newBoard(); else draw();
  }
  function loadCompiled() {
    addEventListener("error", e => { if (/compiled\.js/.test(e.filename || "")) S.compiledError = String(e.message || e.error || "an error"); });
    const c = document.createElement("script");
    c.src = "compiled.js?v=0.0.43"; c.async = true;
    c.onload = () => {
      const v = window.MinesweeperCompiled;
      if (v && !S.built) {
        S.libAt = performance.now(); S.built = { key: "compiled", ok: true, compiled: true, made: v.made, value: v, errors: [], threw: "", ms: 0, at: performance.now() };
        drawStatus();
        if (!S.game) newBoard(); else draw();
      } else if (!v) { S.compiledError = S.compiledError || "it ran, but gave no Minesweeper"; drawStatus(); loadLib(); }
    };
    c.onerror = () => { S.compiledError = "it did not load"; drawStatus(); loadLib(); };
    document.head.append(c);
  }
  let libAsked = false;
  function loadLib() {
    if (libAsked) return; libAsked = true;
    const s = document.createElement("script"); s.src = LIB; s.async = true;
    s.onload = () => { S.libAt = performance.now(); drawStatus(); setTimeout(build, 30); }; s.onerror = () => { S.libFailed = true; drawStatus(); };
    document.head.append(s);
  }
  try {
    const [pre, ...mods] = await Promise.all([text("rules/preamble.hz"), ...MODULES.map(m => text(`rules/${m}.hz`))]);
    document.querySelector(`pre.hazel[data-program="${PROGRAM}"]:not([data-module])`).textContent = pre;
    MODULES.forEach((m, i) => { document.querySelector(`pre.hazel[data-module="${m}"]`).textContent = mods[i]; });
    window.HazelListingsOptions = { start: "request" };
    await load("../shared/hazel-listings.js?v=0.0.24");
    L = window.HazelListings; L.tail(PROGRAM, TAIL);
    L.onChange(PROGRAM, () => { if (!window.Hazel) loadLib(); clearTimeout(timer); timer = setTimeout(build, 350); });
    if (COMPILED) loadCompiled(); else loadLib();
  } catch (e) {
    $("status").textContent = "Could not start: " + (e && e.message || e) + ". Serve this folder over http (python3 -m http.server) and open it from localhost.";
  }
  $("reset-rules").addEventListener("click", () => { if (L) L.reset(PROGRAM); });

  // ---- ⚙️ Advanced: this device's speed
  if (window.OracleAdvanced) window.OracleAdvanced.panel({
    holder: $("advanced"), name: "Minesweeper", built: () => S.built, libAt: () => S.libAt, keysIn: null,
    mode: () => ({ asked: COMPILED ? "compiled" : "interpreted", error: S.compiledError || null }),
    about: "a beginner board's mines laid and its first tap, twenty taps after it, five hints, and ten drawings of the board",
    work: async say => {
      const h = H(); if (!h) return { data: { hazel: false }, text: ["Hazel was not ready, so nothing was timed in it"] };
      const time = f => { const t = performance.now(); const v = f(); return [performance.now() - t, v]; };
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const [layMs, g0] = time(() => h.lay(9, 9, 10, Array.from({ length: 81 }, rnd), 4, 4));
      const [firstMs, g1] = time(() => h.reveal(g0, 4, 4));
      const taps = []; let g = g1;
      for (let r = 0; r < 9 && taps.length < 20; r++) for (let c = 0; c < 9 && taps.length < 20; c++) if (!g.grid[r][c].open && !g.grid[r][c].mine) { const [t, g2] = time(() => h.reveal(g, r, c)); taps.push(t); g = g2; }
      const hints = [];
      if (typeof h.sure === "function") for (let i = 0; i < 5; i++) { const [t] = time(() => h.sure(g1)); hints.push(t); }
      say("🧪 measuring: drawing the board…");
      const keepState = { game: S.game, level: S.level }, draws = [];
      Object.assign(S, { game: g1, level: "beginner" });
      for (let i = 0; i < 10; i++) { const t = performance.now(); draw(); await window.OracleAdvanced.painted(); draws.push(performance.now() - t); }
      Object.assign(S, keepState); draw();
      const st = window.OracleAdvanced.stats, tp = st(taps), dr = st(draws), hn = hints.length ? st(hints) : null;
      return { data: { lay: Math.round(layMs), first: Math.round(firstMs), tap: tp, hint: hn, draw: dr },
               text: [`through Hazel: the mines laid ${Math.round(layMs)} ms, the first tap ${Math.round(firstMs)} ms, a tap ${tp.median} ms (worst ${tp.worst})` + (hn ? `, a 💡 hint ${hn.median} ms (worst ${hn.worst})` : ""),
                      `drawing the board, to the next frame: ${dr.median} ms`] };
    },
  });
  // (0.0.34) the switch, under ⚙️ Advanced: this page compiled ahead of time, or interpreted
  { const box = $("advanced") && $("advanced").querySelector("details.advanced");
    if (box && box.querySelector(".advanced-version")) {
      const u = new URL(location.href); u.searchParams.delete("compiled"); if (COMPILED) u.searchParams.set("interpreted", "1"); else u.searchParams.delete("interpreted");
      const p = document.createElement("p"); p.className = "advanced-version";
      p.textContent = COMPILED ? "⚡ This page runs its rules compiled ahead of time to JavaScript, without loading Hazel (until you edit them). " : "⚡ This page interprets its rules with hazeljs. ";
      const a = document.createElement("a"); a.textContent = COMPILED ? "Open it interpreted" : "Open it compiled"; a.href = u.href;
      p.append(a); box.querySelector(".advanced-version").after(p);
    } }
  document.body.classList.add("js");
  drawStatus(); draw();
})();
