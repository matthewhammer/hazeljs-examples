// node/act-variants.js ("close the speed gap", 2026-11-30, on Hazel's trial/915-cells-speed): the compiled WaterAct's
// costs, each taken out of its text by hand, to see which matter on the real state. Evaluated in Gnome world's page by
// node/water-profile.mjs (before water-profile-page.js), and by a Node check on a made-up world; defines ActVariants on the
// global object. Each variant is the compiled program's text (Hazel.compileProgram's js) with one cost taken out, run with a
// runtime of its own (its runtime text evaluated), the step limit off (fuel 1e15, no deadline):
//   a  as compiled
//   b  reads unchecked        a[i] for (i >>> 0 < a.length ? a[i] : $R.oob()): cell reads and peeks
//   c  writes unchecked       no if (!(i >>> 0 < a.length)) $R.oob(); before a[i] = v
//   d  ints patched           $R.iadd/isub/imul/idiv as plain arithmetic, in the runtime (still a call each)
//   e  ints inline            $R.iadd(x, y) as (x + y), isub (x - y), imul (x * y), idiv (Math.trunc(x / y) + 0), in the text
//   f  float_of_int inline    ($R.b["float_of_int"])(x) as (x)
//   g  no steps               no step counted, at a function's start or every 1,024 turns of a loop
//   h  wake_near in place     its calls not through a thunk: wake_near does its action and returns (), and its callers
//                             call it, not $R.run(wake_near.$d(...)), by hand
//   i  record reads plain     w["ww"] for the record read's guard (w !== null && typeof w === "object" && ... : $R.dot(w, "ww"))
//   j  no unit values         no x = []; or []; statements (the () an action's set or loop answers, dropped)
//   k  all at once            b c e f g h i j
//   l  b e g                  the three that showed on the runner (run 46428496459)
//   pa pl ph pk               a, l, h and k with a runtime used first as a page's shared one is (the page builds every
//                             program with one runtime, its rules' too): its Int helpers on BigInts and past 2^53, its run on
//                             a dozen kinds of thunk; to see whether a cost is the helper's or the helper's shared feedback
// Each variant's text and its runtime's text start with a comment of their own (its letter), so that no two are the same
// source: V8 keeps one compiled function for a source it has seen (its compilation cache), and variants of one text, or the
// page's own build of it, shared their feedback and slowed each other (run 46428496459: a and d, the text as compiled, at
// 1.6-1.8 ms a step, every changed text 0.69-0.72)
(function (G) {
  const READ = /\(([\w$]+) >>> 0 < ([\w$]+)\.length \? \2\[\1\] : \$R\.oob\(\)\)/g;
  const WRITE = /if \(!\(([\w$]+) >>> 0 < ([\w$]+)\.length\)\) \$R\.oob\(\); /g;
  const STEP = "if (--$R.fuel < 0 || (($R.fuel & 16383) === 0 && performance.now() > $R.deadline)) $R.out(); ";
  const LOOPSTEP = /if \(\(([\w$]+) & 1023\) === 0\) \{ \} /g;
  const REC = /\(([\w$]+) !== null && typeof \1 === "object" && \1\["(\w+)"\] !== undefined && \1\.\$h === undefined \? \1\["\2"\] : \$R\.dot\(\1, "\2"\)\)/g;
  // the index of the parenthesis that closes the one at i (strings skipped)
  function closer(s, i) {
    let d = 0;
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      if (c === '"') { j++; while (j < s.length && s[j] !== '"') { if (s[j] === "\\") j++; j++; } continue; }
      if (c === "(") d++; else if (c === ")") { d--; if (d === 0) return j; }
    }
    throw new Error("no closing parenthesis for " + i);
  }
  // the arguments of the call whose parenthesis opens at i, split at its own commas
  function args(s, i) {
    const e = closer(s, i), out = []; let d = 0, from = i + 1;
    for (let j = i + 1; j < e; j++) {
      const c = s[j];
      if (c === '"') { j++; while (j < e && s[j] !== '"') { if (s[j] === "\\") j++; j++; } continue; }
      if (c === "(" || c === "[" || c === "{") d++; else if (c === ")" || c === "]" || c === "}") d--;
      else if (c === "," && d === 0) { out.push(s.slice(from, j).trim()); from = j + 1; }
    }
    out.push(s.slice(from, e).trim());
    return { args: out, end: e };
  }
  const OPS = { iadd: (x, y) => `(${x} + ${y})`, isub: (x, y) => `(${x} - ${y})`, imul: (x, y) => `(${x} * ${y})`, idiv: (x, y) => `(Math.trunc(${x} / ${y}) + 0)` };
  function intsInline(s) {
    const m = /\$R\.(iadd|isub|imul|idiv)\(/.exec(s);
    if (!m) return s;
    const open = m.index + m[0].length - 1, { args: [x, y], end } = args(s, open);
    return s.slice(0, m.index) + OPS[m[1]](intsInline(x), intsInline(y)) + intsInline(s.slice(end + 1));
  }
  // (and the read hazel-jit makes since trial/915-cells-speed d076887f74, its value tested: ((t = (a)[i]) !== undefined ? t : $R.oob()))
  const READ2 = /\(\((t\$\d+) = \(([\w$]+)\)\[([^\]]+)\]\) !== undefined \? \1 : \$R\.oob\(\)\)/g;
  const noReads = s => s.replace(READ, "$2[$1]").replace(READ2, "$2[$3]");
  // m: (since d076887f74) Int arithmetic written out with its tests, the tests taken out where its operands are names or
  // numbers: ((typeof x === "number") && ((t = x + y) <= 2^53 - 1) && (t >= -(2^53 - 1)) ? t : $R.iadd(x, y)) as (x + y)
  const FAST = /\(((?:\(typeof [\w$]+ === "number"\) && )*)\(\((t\$\d+) = ([\w$.()-]+ [-+*] [\w$.()-]+(?: \+ 0)?)\) <= 9007199254740991\) && \(\2 >= -9007199254740991\) \? \2 : \$R\.i(?:add|sub|mul)\([^()]*\)\)/g;
  const DIV = /\(\(typeof ([\w$]+) === "number"\) \? (Math\.trunc\(\1 \/ \d+\) \+ 0) : \$R\.idiv\(\1, \d+\)\)/g;
  const fastPlain = s => s.replace(FAST, "($3)").replace(DIV, "($2)");
  // the pass's locals as a function's parameters: each pass's thunk, (() => { let ...; loops }), reads the arrays and sizes its
  // function bound before it (wat, mat, ..., eps), so V8 keeps them in the closure's context, a load from memory at each use;
  // here the thunk calls a function that takes them as parameters, (() => ((wat, ...) => { let ...; loops })(wat, ...)), as the
  // page's loop holds them in consts
  function passLocals(s) {
    let out = s, from = 0;
    for (;;) {
      const t = out.indexOf("(() => { let i$", from);
      if (t < 0) return out;
      let head = -1, m; const D = /(?:\{ |; )let ([\w$]+(?:, [\w$]+)*);/g;
      while ((m = D.exec(out)) && m.index < t) head = m.index + m[0].indexOf("let ") + 4;
      if (head < 0) throw new Error("no enclosing declaration for the thunk at " + t);
      const names = out.slice(head, out.indexOf(";", head)).split(", ").filter(n => !/^let\$/.test(n));
      const e = closer(out, t), inner = out.slice(t + 1, e).replace(/^\(\) => /, "");
      const call = "(() => ((" + names.join(", ") + ") => " + inner + ")(" + names.join(", ") + "))";
      out = out.slice(0, t) + call + out.slice(e + 1);
      from = t + call.length;
    }
  }
  // s: and no copies: a let's value, or a read's, assigned to its variable at once, not through a temporary (let$12 = e; x = let$12;)
  const noCopies = s => s.replace(/(let\$\d+|x\$\d+) = ([^;]+); ([\w$]+) = \1; /g, "$3 = $2; ");
  // t: and the pass across's held test as the page's: the water under read only when the ground under holds water (WaterAct.hz
  // reads it first, a difference in the program, not in the compiling)
  const heldAsPage = s => s.replace(/([\w$]+) = ([\w$]+\[[\w$]+\]); (wbb\$\d+) = \1; if \(\(\(([\w$]+\[[\w$]+\]) > 0\) && \(\3 < /g, "if ((($4 > 0) && ($2 < ")
    .replace(/(wbb\$\d+) = ([\w$]+\[[\w$]+\]); if \(\(\(([\w$]+\[[\w$]+\]) > 0\) && \(\1 < /g, "if ((($3 > 0) && ($2 < ");
  // u: and wake_near's calls as the page's wakeNear: a function of the record, shifts and masks, called, not wake_near's own
  // direct form (whose divisions, record reads and function made and called are the compiled ones); $R.wn, set by build
  const wakeAsPage = s => s.replace(/\(wake_near\$\d+\.\$d\((w\$\d+), ([^,]+), ([^,]+(?:\([^)]*\))?), (wt\$\d+)\)\)/g, "$R.wn($1, $2, $3, $4)");
  // n: a write's place tested by reading it, as a read is since d076887f74 (a typed array reads undefined only out of range)
  const writeByValue = s => s.replace(/if \(!\(([\w$]+) >>> 0 < ([\w$]+)\.length\)\) \$R\.oob\(\); /g, "if ($2[$1] === undefined) $R.oob(); ");
  const noWrites = s => s.replace(WRITE, "").replace(/if \(!\(([\w$]+)\[([\w$]+)\] !== undefined\)\) \$R\.oob\(\); /g, "");
  const noSteps = s => s.split(STEP).join("").replace(LOOPSTEP, "");
  const foiInline = s => s.split('($R.b["float_of_int"])(').join("(");
  const recPlain = s => s.replace(REC, '$1["$2"]');
  const noUnits = s => s.replace(/([;{}] )[\w$]+ = \[\]; /g, "$1").replace(/([;{}] )\[\]; /g, "$1").replace(/([;{}] )[\w$]+ = \[\]; /g, "$1").replace(/([;{}] )\[\]; /g, "$1");
  // h: wake_near's value is its action done in place, () when done; its two thunks (the early pure(()) and the rest) become
  // the () itself and a function called at once; its callers call it as it is
  function wakeInPlace(s) {
    const m = /(wake_near\$\d+) = (let\$\d+)/.exec(s);
    if (!m) throw new Error("wake_near not found");
    const [, name, lv] = m, start = s.indexOf(lv + " = $R.fn("), stop = s.indexOf(m[0]);
    if (start < 0 || stop < start) throw new Error("wake_near's definition not found");
    let r = s.slice(start, stop);
    r = r.split("? (() => { return []; }) : (").join("? [] : (");
    const t = r.lastIndexOf("(() => { let ");
    if (t < 0) throw new Error("wake_near's thunk not found");
    const e = closer(r, t);
    r = r.slice(0, e + 1) + "()" + r.slice(e + 1);
    return (s.slice(0, start) + r + s.slice(stop)).split("$R.run(" + name + ".$d(").join("(" + name + ".$d(");
  }
  const NAMES = {
    a: "as compiled", b: "reads unchecked", c: "writes unchecked", d: "ints patched (runtime)", e: "ints inline",
    f: "float_of_int inline", g: "no steps", h: "wake_near in place", i: "record reads plain", j: "no unit values", k: "all at once (b c e f g h i j)",
    l: "b e g", m: "Int tests out (since d076887f74)", n: "writes tested by a read", o: "k and m: all of the above out",
    q: "a, the pass's locals as parameters", r: "o, the pass's locals as parameters", s: "r, no copies", t: "s, the held test as the page's", u: "t, wake_near as the page's wakeNear",
    pa: "a, runtime used first", pl: "l, runtime used first", ph: "h, runtime used first", pk: "k, runtime used first",
  };
  // a runtime used first as a page's shared one is by other programs: Int helpers on BigInts and on products past 2^53, run
  // on thunks of a dozen functions, float_of_int on a BigInt
  function pollute(R) {
    const th = []; for (let j = 0; j < 12; j++) th.push(new Function("return " + j));
    let s = 0;
    for (let i = 0; i < 20000; i++) {
      s += Number(R.iadd(2n ** 60n, i)) + Number(R.isub(i, 2n ** 60n)) + Number(R.imul(1103515245, 1103515245 + i)) + Number(R.idiv(2n ** 61n, 3 + i));
      s += R.iadd(i, 1) + R.isub(i, 2) + R.imul(i, 3) + R.idiv(i, 7) + R.run(th[i % 12]) + R.b["float_of_int"](i % 3 ? i : 2n ** 55n);
    }
    return s;
  }
  function texts(js) {
    const all = noUnits(recPlain(wakeInPlace(noSteps(foiInline(intsInline(noWrites(noReads(js))))))));
    const out = { a: js, b: noReads(js), c: noWrites(js), d: js, e: intsInline(js), f: foiInline(js), g: noSteps(js), h: wakeInPlace(js),
      i: recPlain(js), j: noUnits(js), k: all, l: noSteps(intsInline(noReads(js))), m: fastPlain(js), n: writeByValue(js), o: noUnits(recPlain(wakeInPlace(noSteps(foiInline(intsInline(fastPlain(noWrites(noReads(js))))))))) };
    out.q = passLocals(js); out.r = passLocals(out.o); out.s = noCopies(out.r); out.t = heldAsPage(out.s); out.u = wakeAsPage(out.t);
    out.pa = out.a; out.pl = out.l; out.ph = out.h; out.pk = out.k;
    return out;
  }
  // each variant's step: (w, fr, wt, sw) => (), with a runtime of its own
  function build(js, runtime, opts = {}) {
    const T = texts(js), out = {};
    for (const [k, text] of Object.entries(T)) {
      if (opts.only && !opts.only.includes(k)) continue;
      const tag = "/* " + k + (opts.lines ? " lines" : "") + " */ ";
      const R = (0, eval)("(" + tag + runtime + ")"); R.fuel = 1e15; R.deadline = Infinity;
      if (k === "d") { R.iadd = (a, b) => a + b; R.isub = (a, b) => a - b; R.imul = (a, b) => a * b; R.idiv = (a, b) => Math.trunc(a / b) + 0; }
      if (k[0] === "p") pollute(R);
      R.wn = (w, c, r, t) => { const WW = w.ww, WH = w.wh, WBC = w.wbc, K = w.wake; if (c < 0 || c >= WW || r < 0 || r >= WH) return; const k = (r >> 3) * WBC + (c >> 3), cm = c & 7, rm = r & 7; K[k] = t;
        if (cm === 0) { if (c > 0) K[k - 1] = t; } else if (cm === 7 && c + 1 < WW) K[k + 1] = t;
        if (rm === 0) { if (r > 0) K[k - WBC] = t; } else if (rm === 7 && r + 1 < WH) K[k + WBC] = t; };
      const lines = tag + (opts.lines ? text.replace(/; /g, ";\n") : text);
      const prog = new Function("$R", lines)(R), step = prog.step;
      out[k] = { name: NAMES[k], text: lines, R, f: (w, fr, wt, sw) => step.$d(w, fr, wt, sw)(), changed: k === "a" || k === "d" || k === "pa" ? 0 : (text === js ? -1 : 1) };
    }
    return out;
  }
  G.ActVariants = { texts, build, NAMES, intsInline, wakeInPlace, noSteps };
})(typeof window !== "undefined" ? window : globalThis);
