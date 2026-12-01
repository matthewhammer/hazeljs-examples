#!/usr/bin/env python3
"""(^ticket(919), Matthew 2026-12-01: "We may need a monadic/effectful way to issue method calls on an object"; "Yes, trial
call") Make a drawing module that calls the canvas itself, from one that writes the buffer:

  python3 world/draw/make_call.py Birds        writes world/draw/BirdsCall.hz from world/draw/Birds.hz

Each write of numbered calls (w1 ... w8, the call's number first) becomes the canvas's own method or property, called as an
action with Hazel's call(o, "m", args) or set through a field cell (o.fillStyle and the like): the same calls, in the same
order, with the same numbers, so the two modules draw the same thing by construction. A transform's numbers go as they are, a
double each (the buffer needed a pair of 32-bit floats). Colours become the text the page's replay would set (rgb(r,g,b), or
rgba(r,g,b,a) with the opacity written as JavaScript writes a / 1000). Needs Hazel's call, on trial/908-call."""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
name = sys.argv[1]
# (^ticket(922), an experiment) --host-colours: a colour's text asked of the page's table, through call (the page's rgbText), not built
# by Hazel at each write; writes {name}CallH.hz
HOST = "--host-colours" in sys.argv
SUFFIX = "CallH" if HOST else "Call"
src = open(os.path.join(HERE, f"{name}.hz")).read()

# a call's number: (its argument count, how it is made)
SET = lambda prop, val: f'(field(buf, "{prop}") := {val})'
HSET = lambda prop, m, args: f'(let t <- {CALL(m, args)} in field(buf, "{prop}") := t)'
CALL = lambda m, args: f'call(buf, "{m}", ({", ".join(args)}))' if len(args) != 1 else f'call(buf, "{m}", {args[0]})'
OPS = {
    1: (1, lambda a: HSET("fillStyle", "hzRgb", [a[0]]) if HOST else SET("fillStyle", f"rgbS({a[0]})")),
    2: (4, lambda a: HSET("fillStyle", "hzRgba", a) if HOST else SET("fillStyle", f"rgbaS({a[0]}, {a[1]}, {a[2]}, {a[3]})")),
    3: (4, lambda a: HSET("strokeStyle", "hzRgba", a) if HOST else SET("strokeStyle", f"rgbaS({a[0]}, {a[1]}, {a[2]}, {a[3]})")),
    4: (1, lambda a: SET("lineWidth", a[0])),
    5: (4, lambda a: CALL("fillRect", a)),
    6: (0, lambda a: CALL("beginPath", [])), 7: (2, lambda a: CALL("moveTo", a)), 8: (2, lambda a: CALL("lineTo", a)),
    9: (0, lambda a: CALL("closePath", [])), 10: (0, lambda a: CALL("fill", [])), 11: (0, lambda a: CALL("stroke", [])),
    14: (0, lambda a: CALL("save", [])), 15: (0, lambda a: CALL("clip", [])), 16: (0, lambda a: CALL("restore", [])),
    19: (4, lambda a: CALL("quadraticCurveTo", a)), 20: (1, lambda a: SET("globalAlpha", a[0])),
    24: (1, lambda a: HSET("strokeStyle", "hzRgb", [a[0]]) if HOST else SET("strokeStyle", f"rgbS({a[0]})")),
    28: (5, lambda a: CALL("arc", a)), 29: (7, lambda a: CALL("ellipse", a)),
    32: (1, lambda a: SET("lineCap", '"round"' if float(a[0]) else '"butt"')),
    33: (6, lambda a: CALL("bezierCurveTo", a)), 47: (4, lambda a: CALL("rect", a)),
}

def split_args(s):
    out, depth, cur = [], 0, ""
    for ch in s:
        if ch in "([": depth += 1
        if ch in ")]": depth -= 1
        if ch == "," and depth == 0: out.append(cur.strip()); cur = ""
        else: cur += ch
    if cur.strip(): out.append(cur.strip())
    return out

def translate(args):
    acts, i = [], 0
    while i < len(args):
        op = int(float(args[i])); n, mk = OPS[op]
        acts.append(mk(args[i + 1: i + 1 + n])); i += 1 + n
    return acts[0] if len(acts) == 1 else "(" + " in ".join(f"let _ <- {a}" for a in acts[:-1]) + f" in {acts[-1]})"

# the writers and the pair, gone; the transforms, the canvas's own
lines, keep, skip = src.split("\n"), [], False
for ln in lines:
    if re.match(r"^let (w\d|wp) :", ln): skip = True; continue
    if ln.startswith("# a number as two 32-bit floats"): continue
    if skip and (ln.startswith("let ") or ln.startswith("#")): skip = False
    if skip: continue
    keep.append(ln)
src = "\n".join(keep)
HELP = '''# (^ticket(919)) the transforms as the canvas's own calls, each number as it is; a colour as the text the page's replay sets #
let move : (Canvas, Ints32, Float, Float) -> Act(()) = fun (buf, at, x, y) -> call(buf, "translate", (x, y));
let turn : (Canvas, Ints32, Float) -> Act(()) = fun (buf, at, a) -> call(buf, "rotate", a);
let scaleBy : (Canvas, Ints32, Float, Float) -> Act(()) = fun (buf, at, sx, sy) -> call(buf, "scale", (sx, sy));
# (^ticket(922); Matthew: "we are using Int on the Hazel side for numbers that could be just as well implemented as Float") the parts worked out in Floats, which the jit writes as JavaScript's own arithmetic, not Int's checked runtime calls; one let each, not a tuple taken apart; an Int only to write it out #
let (rgbS, rgbaS) : (Float -> String, (Float, Float, Float, Float) -> String) =
  ((fun c ->
     let r = (use Float in floor(c / 65536)) in
     let g = (use Float in floor(c / 256) - floor(c / 65536) * 256) in
     let b = (use Float in c - floor(c / 256) * 256) in
     "rgb(" ++ string_of_int(int_of_float(r)) ++ "," ++ string_of_int(int_of_float(g)) ++ "," ++ string_of_int(int_of_float(b)) ++ ")"),
   (fun (r, g, b, a) ->
     let w = (use Float in floor(a / 1000)) in
     let f = (use Float in a - w * 1000) in
     let frac = (if (use Float in f == 0) then ""
       else if (use Float in f - floor(f / 100) * 100 == 0) then "." ++ string_of_int(int_of_float((use Float in f / 100)))
       else if (use Float in f - floor(f / 10) * 10 == 0) then "." ++ (if (use Float in f < 100) then "0" else "") ++ string_of_int(int_of_float((use Float in f / 10)))
       else "." ++ (if (use Float in f < 10) then "00" else if (use Float in f < 100) then "0" else "") ++ string_of_int(int_of_float(f))) in
     "rgba(" ++ string_of_int(int_of_float(r)) ++ "," ++ string_of_int(int_of_float(g)) ++ "," ++ string_of_int(int_of_float(b)) ++ "," ++ string_of_int(int_of_float(w)) ++ frac ++ ")"));'''
src = re.sub(r"^let move : .*\n", "", src, flags=re.M)
src = re.sub(r"^let turn : .*\n", "", src, flags=re.M)
src = re.sub(r"^let scaleBy : .*\n", HELP + "\n", src, count=1, flags=re.M)

# every write, translated
out, i = "", 0
for m in re.finditer(r"\bw[1-8]\(buf, at, ", src):
    if m.start() < i: continue
    j, depth = m.end(), 1
    while depth:
        depth += {"(": 1, ")": -1}.get(src[j], 0); j += 1
    out += src[i:m.start()] + translate(split_args(src[m.end(): j - 1])); i = j
src = out + src[i:]
assert not re.search(r"\bw[1-8p]\(", src), "a write left"
src = src.replace("Floats32", "Canvas")
head = (f"# {name}{SUFFIX}.hz: made by world/draw/make_call.py from {name}.hz (^ticket(919)), the same drawing with the canvas's own "
        "methods called directly (Hazel's call, on trial/908-call), not a buffer the page replays. Do not edit: edit "
        f"{name}.hz and make it again. #\n")
open(os.path.join(HERE, f"{name}{SUFFIX}.hz"), "w").write(head + src.split("\n", 1)[1] if src.startswith("#") else head + src)
print(f"wrote {name}{SUFFIX}.hz: {len(re.findall(r'call[(]buf', src))} calls, {len(re.findall(r'field[(]buf', src))} property sets written")
