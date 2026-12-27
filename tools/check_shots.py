"""Checks the emulator screenshots: the menu appears, the start button works, and holding the pad drives the truck."""
import sys
from PIL import Image, ImageChops, ImageStat
def shot(n): return Image.open(f"shots/{n}.png").convert("RGB")
def stats(i):
    px = [p for row in [i.resize((108, 108))] for p in (row.get_flattened_data() if hasattr(row, "get_flattened_data") else row.getdata())]
    return (sum(r > g + 30 and g > b + 8 and r > 70 for r, g, b in px) / len(px),  # dirt
            len(set((r // 16, g // 16, b // 16) for r, g, b in px)))
def button(i):  # the start button is the biggest solid patch of its red-orange
    w, h = i.size; s = i.resize((w // 4, h // 4)); p = s.load(); rows = {}
    for y in range(s.height):
        run = best = end = 0
        for x in range(s.width):
            r, g, b = p[x, y]; run = run + 1 if r > 235 and 50 < g < 105 and 20 < b < 75 else 0
            if run > best: best, end = run, x
        if best * 4 > min(w, h) * .05: rows[y] = (best, end - best // 2)
    if len(rows) < 5: return None
    ys = sorted(rows); mid = ys[len(ys) // 2]; return rows[mid][1] * 4, mid * 4
def menu(i):  # is the start button still where the menu shows it?
    x, y = button(shot("1-menu")); r = i.size[1] // 100; px = i.crop((x - 5 * r, y - r, x + 5 * r, y + r)).resize((60, 12)).load()
    return sum(px[a, b][0] > 225 and 45 < px[a, b][1] < 115 and px[a, b][2] < 85 for a in range(60) for b in range(12)) > 250
mode = sys.argv[1] if len(sys.argv) > 1 else "all"
if mode == "ready":
    i = shot(sys.argv[2]); dirt, colours = stats(i); b = button(i); print(f"dirt {dirt:.0%}, {colours} colours, button {b}"); sys.exit(not (colours > 40 and dirt > .1 and b))
if mode == "gone":
    b = menu(shot(sys.argv[2])); print("start button", "still there" if b else "gone"); sys.exit(b)
if mode == "button":
    print(*button(shot(sys.argv[2]))); sys.exit()
bad = []
for n in ("1-menu", "2-round", "3-driving", "4-resumed"):
    i = shot(n); dirt, colours = stats(i); print(f"{n}: {i.size[0]}x{i.size[1]} dirt {dirt:.0%}, {colours} colours")
    if colours < 40 or dirt < .1: bad.append(n + " looks wrong")
    if n != "1-menu" and menu(i): bad.append(n + " still shows the menu")
def diff(a, b): return sum(ImageStat.Stat(ImageChops.difference(shot(a), shot(b))).mean) / 3
for a, b, least, why in (("1-menu", "2-round", 5, "the start button did nothing"), ("2-round", "3-driving", 4, "holding the pad did not drive the truck")):
    d = diff(a, b); print(f"{a} to {b}: {d:.1f}")
    if d < least: bad.append(why)
print("FAIL: " + "; ".join(bad) if bad else "PASS"); sys.exit(bool(bad))
