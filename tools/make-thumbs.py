"""hazeljs-examples: each activity's card thumbnail, <app>/icons/card-light.svg and card-dark.svg, 320 by 200 as the Hazel
reports' thumbnails are (matthewhammer.org/hazel/reports/), for the list of activities on matthewhammer.org/hazel/: the
app's icon (<app>/icons/icon.svg), drawn in, beside its name and what it does. Run it again when an icon or a line changes:

  python3 tools/make-thumbs.py
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
APPS = {
  "i-ching": ("I Ching", "an ancient oracle, cast in Hazel", ["six lines, by three coins", "or the yarrow stalks;", "the hexagram, its changing", "lines, and the one they make"]),
  "tarot": ("Tarot", "an ancient oracle, dealt in Hazel", ["78 cards, shuffled and", "dealt into a spread,", "turned one at a time,", "simple or woodcut faces"]),
  "astrology": ("Astrology", "an ancient oracle, charted in Hazel", ["a birth chart: the Sun,", "the Moon and the planets,", "the rising sign, the houses;", "today's sky against it"]),
  "solitaire": ("Solitaire", "a one-player game, its rules in Hazel", ["Klondike: the deal,", "every legal move, and", "the win, all in Hazel;", "drag or tap to play"]),
  "minesweeper": ("Minesweeper", "a one-player game, its rules in Hazel", ["the mines laid after", "the first tap, the counts,", "the empty cells flooding", "open, flags and chords"]),
  "go": ("Go", "against an opponent written in Hazel", ["7 by 7 or 9 by 9: the", "captures, the ko and", "the score in Hazel, and", "Hazel's choice of move"]),
  "mahjong": ("Mahjong", "against three players written in Hazel", ["Hong Kong rules: the", "claims, the winning hands,", "the faan, and what each", "Hazel player discards"]),
  "petri-net": ("Petri nets", "an automaton, its rules in Hazel", ["places, tokens and", "transitions; the firing", "rule and the net in Hazel,", "edited while it runs"]),
  "checkers": ("Checkers", "against an opponent written in Hazel", ["the moves, the jumps", "(compulsory, and on while", "they can), the kings, and", "Hazel's look-ahead"]),
  "mahjong-solitaire": ("Mahjong solitaire", "a one-player game, its rules in Hazel", ["144 tiles in layers:", "which are free, a deal", "that can be won, a clue,", "and Hazel's own play"]),
  "pinball": ("Pinball", "a physics simulation in Hazel", ["ten tables as Hazel data,", "chambers and flippers,", "bumpers on tracks; every", "frame's physics in Hazel"]),
  # (0.0.62: the games of 2026-11-22)
  "downhill": ("Downhill", "a physics simulation in Hazel", ["a ski slope made by Hazel", "a stretch at a time: pines,", "ramps, gates, a snowball;", "every step's physics"]),
  "bricks": ("Bricks", "a physics simulation in Hazel", ["a paddle, a ball, and six", "walls of bricks as Hazel", "data; every bounce is", "a step of Hazel's"]),
  "snake": ("Snake", "a one-player game, its rules in Hazel", ["steer to the apple, three", "cells longer a meal; the", "walls may wrap; Hazel's", "robot floods for room"]),
  "starwave": ("Star wave", "a one-player game, its rules in Hazel", ["send hearts up to visitors", "who turn the town rainbow;", "the last heart just as", "it is all rainbow"]),
  "trails": ("Light trails", "against an opponent written in Hazel", ["two riders leaving walls", "of light; the first to", "crash loses; Hazel rides", "at three skills"]),
  "bugs": ("Butterfly garden", "a one-player game, its rules in Hazel", ["feed caterpillars nectar:", "they turn to butterflies", "that open the buds, till", "the garden is in bloom"]),
  "dig": ("Gnome dig", "a one-player game, its rules in Hazel", ["a gnome with a lantern", "digs for gems while", "monsters follow; boulders", "wobble, then fall"]),
  # (0.0.178; Matthew, 2026-11-30, of its link preview: "let's refine that, and use that": the world as it is now, and
  # the same card drawn as its og.png)
  "world": ("Gnome world", "a platform world, its rules in Hazel", ["thirty-two screens wide:", "dig, climb, swim and fly;", "rivers, beavers' dams,", "great trees, villages"]),
}
LIGHT = ".h{fill:#1f2328;font:700 15px system-ui,sans-serif}.m{fill:#5b6470;font:10px system-ui,sans-serif}.k{fill:#1f2328;font:11px system-ui,sans-serif}"
DARK = ".h{fill:#e8e6e3}.m{fill:#a2a9b3}.k{fill:#e8e6e3}"

def card(app, dark):
    name, sub, lines = APPS[app]
    icon = (ROOT / app / "icons" / "icon.svg").read_text()
    inner = re.sub(r"<title>.*?</title>", "", icon[icon.index(">", icon.index("<svg")) + 1:icon.rindex("</svg>")], flags=re.S)
    vb = re.search(r'viewBox="([^"]+)"', icon[:icon.index(">", icon.index("<svg"))]).group(1)  # an icon's own size (most 512, Pinball's 120)
    side = float(vb.split()[2]); rx = round(88 * side / 512, 2)
    text = "\n".join(f'<text class="k" x="164" y="{84 + 22 * i}">{t}</text>' for i, t in enumerate(lines))
    # (0.0.179; Matthew: "instead of the RHS text in the thumbnail -- do a collage of the artwork", "Like that, but with our
    # artwork") an app with a scene of its characters (<app>/icons/scene.png, Gnome world's by node/art-scene.mjs) shows it in
    # place of the lines, rounded as the icon is, a JPEG inside the SVG (an SVG shown as an image loads nothing outside it)
    scene = ROOT / app / "icons" / "scene.png"
    if scene.exists():
        import subprocess, base64
        jpg = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(scene), "-vf", "scale=600:-2", "-q:v", "4", "-f", "mjpeg", "-"],
                             capture_output=True, check=True).stdout
        b64 = base64.b64encode(jpg).decode()
        text = (f'<clipPath id="scene"><rect x="164" y="56" width="146" height="132" rx="22.7"/></clipPath>'
                f'<image x="164" y="56" width="146" height="132" preserveAspectRatio="xMidYMid slice" clip-path="url(#scene)" '
                f'href="data:image/jpeg;base64,{b64}"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">
<style>{LIGHT}{chr(10) + DARK if dark else ""}
</style>
<text class="h" x="16" y="26">{name}</text>
<text class="m" x="16" y="42">{sub}</text>
<svg x="16" y="56" width="132" height="132" viewBox="{vb}"><clipPath id="round"><rect width="{side:g}" height="{side:g}" rx="{rx:g}"/></clipPath><g clip-path="url(#round)">{inner}</g></svg>
{text}
</svg>
'''

# (0.0.178) an app's link preview: its light card drawn on white, 1200 by 630, as the Hazel reports' og.png are drawn
# (tools/og_previews.py in matthewhammer.github.io: Slack shows no SVG), for the Open Graph tags in its index.html
OG = {"world"}
W, H = 1200, 630

def og_png(app):
    import subprocess
    import tempfile, os
    out = ROOT / app / "icons" / "og.png"
    # (the card drawn at its size in the picture, 896 by 560, not drawn at 320 by 200 and enlarged, which blurs it)
    svg = (ROOT / app / "icons" / "card-light.svg").read_text().replace('width="320" height="200"', 'width="896" height="560"', 1)
    with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False) as f:
        f.write(svg); src = f.name
    fil = (f"color=white:s={W}x{H}[bg];[0:v]scale={W - 100}:{H - 70}:force_original_aspect_ratio=decrease[fg];"
           f"[bg][fg]overlay=(W-w)/2:(H-h)/2:format=auto,format=rgb24")
    try:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-filter_complex", fil, "-frames:v", "1", str(out)], check=True)
    finally:
        os.unlink(src)

for app in APPS:
    if not (ROOT / app / "icons" / "icon.svg").exists():
        continue
    for dark in (False, True):
        (ROOT / app / "icons" / f"card-{'dark' if dark else 'light'}.svg").write_text(card(app, dark))
    if app in OG:
        og_png(app)
    print(app)
