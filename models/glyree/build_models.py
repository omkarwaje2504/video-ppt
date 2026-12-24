"""Builds every Glyree product as real geometry. Sizes are measured from the approved pictures used in the PPT."""
import sys
from concurrent.futures import ThreadPoolExecutor
from math import atan2, cos, degrees, pi, radians, sin
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from shapes import *

BIG = 200
UP = "| rot(90,0,0)"                       # face drawn in XY, front = +Z, then stood upright (front = -Y)
SMOOTH = "| smooth(angle=50, weighted=true)"
FONT = "seguibli.ttf"
SM_SHAPE = (55.4, 55.8, 24.5, 2.10, 2.36)          # traced from the approved picture


def union(shapes, z0, z1):
    e = [ext(o, z0, z1, h) for o, h in shapes]
    return e[0] + "".join(f" | add({q})" for q in e[1:])


def tablet(name, shape, W, D, seams, gap=.9, rim=4.4, letters=(), bubbles=()):
    """Jigsaw tablet: a big soft outer edge, small edges at the joints, a white core that shows in the gaps."""
    s = Scene(name)
    s["_body"] = rolled(name, even(shape, W / 80, W / 60), -D / 2, D / 2, rim)
    lines = [lambda d: [(-BIG, -BIG), (-BIG, BIG)]] + [lambda d, q=q: seam(*q, d, -BIG, BIG) for q in seams] + [lambda d: [(BIG, -BIG), (BIG, BIG)]]
    for i, k in enumerate("gsm" if len(seams) == 2 else "gm"):
        reg = lines[i](gap / 2) + lines[i + 1](-gap / 2)[::-1]
        s[f"_cut{i}"] = ext(reg, -D, D / 2) + " | bevel(top_rim, .8, segs=3)"
        s[f"piece_{k}"] = f"_body | intersect(_cut{i}) {UP} {SMOOTH}"
    k = 1 - 3.4 / W; s["core"] = rolled(name + "_core", [(x * k, y * k) for x, y in even(shape, W / 80, W / 60)], -D / 2 + 1.2, D / 2 - 1.4, rim) + " " + UP
    for k, word, cap, x, y in letters:
        soft = lambda q: [(a, b if b > y else y + (b - y) * .55) for a, b in q]      # shorter tail on the "y", as in the approved picture
        s[f"letter_{k}"] = union([(soft(o), [soft(i) for i in hs]) for o, hs in glyphs(word, FONT, cap, x, y + 1.2)], D / 2 - .5, D / 2 + 1.9) + " | bevel(top_rim, .3, segs=2) " + UP
    for k, x, y, w, h in bubbles:
        q = rrect(w, h, 6.6, x, y, n=8); top = y + h / 2
        i = next(i for i, p in enumerate(q) if abs(p[1] - top) < .01 and p[0] > x and abs(q[(i + 1) % len(q)][1] - top) < .01 and q[(i + 1) % len(q)][0] < x)
        q = q[:i + 1] + [(x + 3.6, top), (x + .5, top + 4.4), (x - .5, top + 4.4), (x - 3.6, top)] + q[i + 1:]
        s[f"bubble_{k}"] = ext(q, D / 2 - 3.5, D / 2 + 1.6) + " | bevel(top_rim, .7, segs=3) " + UP
    return s


def clear_stand(s, W, depth, x, y, z, tab=13, t=3.2, tabx=None):
    """Clear acrylic foot: a bar with two front tabs and two back supports."""
    tabx = tabx or W / 2 - 9.5
    s["clip"] = (f"box({W},{depth},{t}, z0={z}) | bevel(vertical, 1.2, segs=3)" + "".join(
        f" | add(box(6.2,{t},{tab + t}, at=({q},{-depth / 2 + t / 2},0), z0={z}) | bevel(vertical, .9, segs=2) | bevel(top_rim, .9, segs=2))"
        f" | add(box(6.2,{t},{tab * 2}, at=({q},{depth / 2 - t / 2},0), z0={z}) | bevel(vertical, .9, segs=2) | bevel(top_rim, .9, segs=2))" for q in (-tabx, tabx)) + f" | move({x},{y},0)")


def chitpad(name, W, D, cap, opening, out, drawer_h):
    """Cabinet in two joined parts, an open drawer with a thumb notch, and the paper pad inside."""
    s, base = Scene(name), opening + 3
    s["cap"] = f"box({W},{D},{cap}, z0={base}) | bevel(vertical, 5, segs=6) | bevel(top_rim, 2.6, segs=6) | bevel(bottom_rim, .8, segs=2) {SMOOTH}"
    s["carcass"] = (f"box({W - 1.6},{D - 1.6},{base}, z0=0) | bevel(vertical, 4.4, segs=5) | bevel(bottom_rim, 1, segs=2)"
                    f" | cut(box({W - 11},{D},{opening}, at=(0,-6,0), z0=2.4)) {SMOOTH}")
    n = 9.5; dip = 5.6; h = drawer_h                                        # drawer front with a soft notch
    notch = [(x, h - dip * .5 * (1 + cos(pi * min(1, abs(x) / n) ** 1.6))) for x in [n - i * n / 14 for i in range(29)]]
    p = [(-W / 2, 0), (W / 2, 0), (W / 2, h)] + notch + [(-W / 2, h)]
    r = 3.2
    p = arc(-W / 2 + r, r, r, 180, 270, 6) + arc(W / 2 - r, r, r, 270, 360, 6) + arc(W / 2 - r, h - r, r, 0, 90, 6) + notch + arc(-W / 2 + r, h - r, r, 90, 180, 6)
    y = -D / 2 - out
    s["drawer_front"] = ext(p, 0, 8) + f" | bevel(top_rim, 1.7, segs=5) | bevel(bottom_rim, .8, segs=2) {UP} | move(0,{y + 8},.8) {SMOOTH}"
    L = D - 8
    s["drawer_tray"] = f"box({W - 13},{L},{h - 6}, at=(0,{y + 8 + L / 2 - .2},0), z0=2.8) | shell(2.4, open_top=true)"
    s["pad"] = f"box({W - 22},42,{h - 9.5}, at=(0,{y + 32.4},0), z0=5.4) | bevel(top_rim, .2, segs=1)"
    s["sheet"] = f"box({W - 22.6},41.6,.22, at=(.3,{y + 32.2},0), z0={h - 4.05})"
    return s, base + cap


def pen():
    s = Scene("pen")                                                         # along +Z, tip at 0
    s["lower"] = f"revolve([(0,0),(1.4,0),(2.9,2.4),(4.9,8),(5.6,15),(5.9,25),(5.9,46)], segs=64) {SMOOTH}"
    s["band"] = f"revolve([(0,45.6),(6.25,45.6),(6.45,46.1),(6.45,47),(6.1,47.3),(6.1,48.4),(6.45,48.7),(6.45,49.7),(6.25,50.2),(0,50.2)], segs=64) {SMOOTH}"
    s["upper"] = f"revolve([(0,49.8),(5.9,49.8),(5.9,60),(5.4,84),(5.2,88),(0,88)], segs=64) {SMOOTH}"
    s["cap"] = f"revolve([(0,87.6),(5.5,87.6),(5.6,88.2),(5.6,89.6),(5.2,90.2),(5.1,91),(4.9,93),(4.1,95),(2.6,96.4),(0,97)], segs=64) {SMOOTH}"
    s["clip"] = (f"box(3.2,1.4,34, at=(0,-7.9,0), z0=57) | bevel(vertical, .5, segs=2) | add(box(3.2,4.4,2.4, at=(0,-6.4,0), z0=88.2))"
                 f" | add(sphere(1.9, segs=24, at=(0,-7.2,59))) {SMOOTH}")
    return s


def bell():
    s = Scene("bell")
    s["foot"] = f"revolve([(0,0),(26.4,0),(27.6,.8),(27.7,2),(26.2,10.4),(25.4,11.4),(24,11.8),(0,11.8)], segs=96) {SMOOTH}"
    s["ring"] = f"revolve([(0,11.4),(23.4,11.4),(24.4,12),(24.7,13),(24.2,14),(23,14.4),(0,14.4)], segs=96) {SMOOTH}"
    dome = [(23.4, 15.2), (23.9, 15.6), (24, 16.6), (23.9, 17.8), (23.2, 18.6)] + [(22.6 * cos(radians(a)) ** .86, 19.2 + 20.2 * sin(radians(a))) for a in range(0, 86, 5)]
    s["dome"] = "revolve([(0,15.2)," + ",".join(f"({a:.2f},{b:.2f})" for a, b in dome) + f",(0,39.5)], segs=96) {SMOOTH}"
    s["button"] = ("revolve([(0,38.8),(4.4,38.8),(4.6,39.4),(4.6,41),(4,41.6),(3.3,41.8),(3.3,46.5),(2.9,47),(2.5,47.2),(2.5,49.2),(5.4,49.7),(5.9,50.6),(5.9,51.8),(5.2,53),(3.4,53.8),(0,54.1)], segs=64) " + SMOOTH)
    return s


def cardholder():
    s, W, D = Scene("cardholder"), 200, 92
    s["base_low"] = f"box({W},{D},21.4, z0=0) | bevel(vertical, 13, segs=10) | bevel(bottom_rim, 2.6, segs=4) | bevel(top_rim, .5, segs=2) {SMOOTH}"
    s["base_top"] = f"box({W - 1},{D - 1},18.6, z0=21.6) | bevel(vertical, 12.6, segs=10) | bevel(top_rim, 4.2, segs=7) | bevel(bottom_rim, .5, segs=2) {SMOOTH}"
    clear_stand(s, 54, 18.9, -50, 4, 40.2, 8.5, 2.6, 22.5)
    w, d, t = 99, 37, 2.6                                                     # clear tray with a scooped front
    lip = [(-w / 2 - 1, 60), (-w / 2 - 1, 34)] + [(-w / 2 + 6.6 - 6.6 * 0, 34)] + arc(-w / 2 + 6.6, 29, 5, 90, 0, 6) + arc(-w / 2 + 18.6, 13, 7, 180, 270, 8)
    lip += [(-x, y) for x, y in lip[::-1]]
    s["_scoop"] = ext(ccw(lip), d / 2 - 5, d / 2 + 5) + " | rot(90,0,0)"
    side = ext([(-d / 2 - 2, 60), (-d / 2 - 2, 34.2), (-4, 36), (4, 42), (d / 2 + 2, 42), (d / 2 + 2, 60)], -90, 90) + " | rot(90,0,0) | rot(0,0,90)"
    s["_side"] = side
    s["tray"] = f"box({w},{d},42, z0=0) | bevel(vertical, 4, segs=5) | shell({t}, open_top=true) | cut(_scoop) | cut(_side) | move(47.5,2,40.2) | smooth(angle=35, weighted=true)"
    s["tray_foot"] = f"box({w + 3},{d + 5},2.4, z0=40.1) | bevel(vertical, 4, segs=5) | bevel(top_rim, .7, segs=2) | move(47.5,1.4,0)"
    s["card"] = ext(rrect(85.6, 54.4, 5.4, 0, 27.2, n=8), -.38, .38) + " " + UP
    return s


def lamp():
    s = Scene("lamp")
    s["wood"] = f"box(100,100,41, z0=0) | bevel(vertical, 6.5, segs=8) | bevel(top_rim, 2.6, segs=5) | bevel(bottom_rim, 2, segs=4) {SMOOTH}"
    s["cube"] = f"box(95,95,96, z0=41.6) | bevel(vertical, 5.6, segs=8) | bevel(top_rim, 5.2, segs=7) | bevel(bottom_rim, .8, segs=2) {SMOOTH}"
    s["glow"] = f"box(93.6,93.6,.8, z0=40.8) | bevel(vertical, 5, segs=8)"
    s["marker_cap"] = f"revolve([(0,5.4),(4.9,5.4),(5.2,6),(5.3,8),(5.3,41.6),(5.1,42),(0,42)], segs=64) {SMOOTH}"
    s["marker_body"] = f"revolve([(0,41.6),(4.9,41.6),(4.9,130),(4.6,132.4),(3.5,134.6),(1.8,135.8),(0,136)], segs=64) {SMOOTH}"
    s["marker_eraser"] = f"revolve([(0,0),(3.6,0),(4.6,.6),(5,1.8),(5,5.6),(0,5.6)], segs=48) {SMOOTH}"
    s["marker_clip"] = f"box(3.4,1.3,29, at=(0,-6.6,0), z0=6.6) | bevel(vertical, .5, segs=2) | bevel(top_rim, .5, segs=2) | add(box(3.4,3,3, at=(0,-5.4,0), z0=6.6)) {SMOOTH}"
    return s


def spinner():
    s, C = Scene("spinner"), 146
    at = f"{UP} | move(0,0,{C})"
    s["rim"] = f"cyl(93.3, 17, segs=128, at=(0,0,-1.5)) | bevel(top_rim, 5.5, segs=8) | bevel(bottom_rim, 5.5, segs=5) | cut(cyl(84.4, 6, segs=128, at=(0,0,7))) {at} {SMOOTH}"
    for i in range(12):                                                      # 12 raised glossy pieces with white gaps
        a0, a1, r0, r1, g = i * 30, i * 30 + 30, 26, 83.4, .85
        q = arc(0, 0, r1, a0 + degrees(g / r1), a1 - degrees(g / r1), 14) + arc(0, 0, r0, a1 - degrees(g / r0), a0 + degrees(g / r0), 6)
        s[f"seg_{i}"] = ext(q, 3.6, 8.2) + f" | bevel(top_rim, 1.1, segs=4) {at} {SMOOTH}"
    tri = lambda a: [(46.5 * cos(radians(a)), 46.5 * sin(radians(a)))] + [(27 * cos(radians(a + d)), 27 * sin(radians(a + d))) for d in (22, -22)]
    s["hub"] = "revolve([" + ",".join(f"({x:.2f},{z:.2f})" for x, z in [(25.8, 6), (31, 6)] + [(28.4 + 2.6 * cos(radians(b)), 12.2 + 2.6 * sin(radians(b))) for b in range(0, 181, 15)]) + f",(25.8,6)], segs=128) {at} {SMOOTH}"
    for i, a in enumerate((135, 315)):
        s[f"pointer_{i}"] = ext(tri(a), 8.8, 12.6) + f" | bevel(top_rim, 1, segs=3) {at}"
    s["photo"] = f"cyl(26.2, 5, segs=96, at=(0,0,10)) {at}"
    y = 122
    s["header"] = ext(rrect(169, 45, 13, 0, y, n=14), -5, 5.2) + f" | bevel(top_rim, 1, segs=2) {at} {SMOOTH}"
    ring = rrect(170.4, 46.4, 14, 0, y, n=14)
    s["header_rim"] = f"sweep([{','.join(f'({3.3 * cos(radians(b)):.3f},{3.3 * 1.35 * sin(radians(b)):.3f})' for b in range(0, 360, 24))}], [{','.join(f'({a:.3f},{b:.3f},2)' for a, b in ring)}], closed=true) {at} {SMOOTH}"
    neck = lambda b0, b1, y0, y1: [(-b0, y0), (b0, y0), (b1, y1), (-b1, y1)]
    s["neck_top"] = ext(neck(24, 25.6, 88, 101), -6, 4) + f" | bevel(top_rim, 1.6, segs=4) {at} {SMOOTH}"
    s["neck_low"] = ext(neck(46, 40, -104, -76), -7, 5) + f" | bevel(top_rim, 2.4, segs=4) {at} {SMOOTH}"
    p = even(round_poly([(-93.5, 3), (93.5, 3), (82, 50.6), (-82, 50.6)], (7, 7, 14, 14)), 1.6, 1.2)
    s["base"] = rolled("spinner_base", p, -34, 34, 4.6) + f" {UP} {SMOOTH}"
    s["feet"] = "cyl(7, 3.4, segs=40, at=(-68,-20,1.7)) | add(cyl(7, 3.4, segs=40, at=(68,-20,1.7))) | add(cyl(7, 3.4, segs=40, at=(-68,20,1.7))) | add(cyl(7, 3.4, segs=40, at=(68,20,1.7)))"
    return s


def mug():
    s, R, H = Scene("mug"), 41, 111
    prof = [(0, 1.4), (33, 1.4), (34, 0), (36.4, 0)] + [(R - 5 + 5 * cos(radians(a)), 5 + 5 * sin(radians(a))) for a in range(-80, 1, 10)]
    s["outer"] = "revolve([" + ",".join(f"({a:.3f},{b:.3f})" for a, b in prof + [(R, 30), (R, 60), (R, 90), (R, H - 1.6), (R - .5, H - .6), (R - 1.6, H), (R - 2.8, H - .4), (R - 3.4, H - 1.6), (R - 3.5, 60), (R - 3.6, 12), (R - 6, 7), (R - 10, 5.4), (0, 5.2)]) + f"], segs=128) {SMOOTH}"
    pts = [(-37.6, 83.6), (-41, 83.6), (-45.5, 84.2), (-49.6, 82.6), (-52.4, 77.6), (-54.8, 73.2), (-58.4, 73.4), (-62.8, 74.6), (-67.6, 72.6), (-71, 66.6), (-71.4, 59.6), (-68.8, 51.6), (-63.2, 43.4), (-55.6, 35.6), (-47.4, 29.6), (-41, 26.6), (-37.6, 25.4)]
    def curve(q, step=1.7):                                                  # Catmull-Rom through the traced centre line, evenly spaced
        c = []
        for i in range(len(q) - 1):
            a, b, d, e = q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)]
            c += [tuple(.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (-a[k] + 3 * b[k] - 3 * d[k] + e[k]) * t ** 3) for k in (0, 1)) for t in np.linspace(0, 1, 30, endpoint=False)]
        c = np.array(c + [q[-1]]); L = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; u = np.linspace(0, L[-1], round(L[-1] / step) + 1)
        return list(zip(np.interp(u, L, c[:, 0]), np.interp(u, L, c[:, 1])))
    dip = 6                                                                  # the two lobes of the heart meet at the dip
    tube = lambda q: f"tube([{','.join(f'({x:.3f},0,{z:.3f})' for x, z in curve(q))}], r=5.1)"
    flare = "add(revolve([(0,0),(7.3,0),(6.6,.8),(5.9,2.2),(5.4,4),(5.1,6),(0,7)], segs=64)"      # the handle widens softly where it meets the cup
    s["handle"] = f"{tube(pts[:dip])} | add({tube(pts[dip - 1:])}) | add(sphere(5.12, segs=40, rings=24, at=({pts[dip - 1][0]},0,{pts[dip - 1][1]})))" + f" | {flare} | rot(0,-90,0) | move(-39.2,0,83.7)) | {flare} | rot(0,-65,0) | move(-39,0,25.8)) {SMOOTH}"
    s["coffee"] = f"cyl({R - 3.55}, 1, segs=96, at=(0,0,0))"
    return s


TENT_W, TENT_H, LEAN = 250, 137.5, 17


def tent():
    s = Scene("tent")                                                        # one panel, hanging from the fold at y=0
    s["panel"] = ext(rrect(TENT_W, TENT_H, (.4, .4, 7, 7), 0, -TENT_H / 2, n=8), -1, 0) + " " + UP
    s["fold"] = f"cyl(1.0, {TENT_W}, segs=24, axis=x)"
    w, k = 72, 5.4                                                           # die-cut pocket: front, two sides, floor
    front = [(0, 0), (w, 0), (w, 46), (w - 6, 46), (w - 22, 30), (22, 30), (6, 46), (0, 46)]
    s["pocket_front"] = ext(front, k - .7, k) + " | bevel(top_rim, .18, segs=1) " + UP
    s["pocket_sides"] = f"box(.7,51,{k}, at=(.35,25.5,{k / 2})) | add(box(.7,51,{k}, at=({w - .35},25.5,{k / 2}))) | add(box({w},.7,{k}, at=({w / 2},.35,{k / 2}))) {UP}"
    return s


def outline(im, blur=1.6, level=.5):
    from skimage import measure
    a = nd.gaussian_filter(np.pad(np.asarray(im.getchannel("A")).astype(float) / 255, 6), blur)
    c = max(measure.find_contours(a, level), key=len) - 6
    return ccw([(float(p[1]), float(-p[0])) for p in c[:-1]])


def cutouts():
    """Acrylic cut-outs traced from the approved pictures: the pilot stand (P7) and the 6-inch doctor (P1 option A)."""
    tex = HERE / "glyree/art"
    s = Scene("dream"); im = Image.open(tex / "dream_front.png"); k = 200 / im.height
    p = even([((x - im.width / 2) * k, y * k + 200 + 13) for x, y in outline(im)], .5, 1.5)
    s["panel"] = rolled("dream", p, -4.2, 4.2, 1.0, n=5) + f" {UP} {SMOOTH}"
    s["slab"] = f"box(202,62,10.5, z0=0) | bevel(vertical, 9, segs=8) | bevel(top_rim, 2.6, segs=6) | bevel(bottom_rim, 1, segs=2) | cut(box(181.4,9.2,4, at=(0,0,9.5))) {SMOOTH}"
    d = Scene("standee"); im = Image.open(tex / "doctor_standee.png"); k = 152 / im.height
    p = even([((x - im.width / 2) * k, y * k + 152) for x, y in outline(im)], .45, 1.0)
    d["figure"] = rolled("standee", p, -1.6, 1.6, .55, n=3) + f" {UP}"
    d["slot"] = ext(rrect(36, 8.4, 4.19, n=10), 0, 2.6) + " | bevel(top_rim, .7, segs=3)"
    return s, d


def frame():
    s, w, h, m, d = Scene("frame"), 200, 320, 10.4, 17
    X, Y = w / 2 + m - 1.2, h / 2 + m - 1.2; x, y = X - m, Y - m; g = .1
    sides = {"top": [(-X + g, Y), (X - g, Y), (x - g, y), (-x + g, y)], "right": [(X, Y - g), (X, -Y + g), (x, -y + g), (x, y - g)]}
    sides["bottom"] = [(a, -b) for a, b in sides["top"]]; sides["left"] = [(-a, b) for a, b in sides["right"]]
    for k, q in sides.items():
        s[f"mould_{k}"] = ext(q, -d, 0) + f" | bevel(top_rim, 2.2, segs=4) {UP}"
    s["glass"] = ext(rrect(w, h, 0), -5.2, -4.2) + " " + UP
    s["back"] = ext(rrect(w + 14, h + 14, 1), -d + .4, -d + 3) + " " + UP
    s["leg"] = ext([(-24, 0), (24, 0), (15, 214), (-15, 214)], 0, 2.6) + " " + UP
    s["plate"] = ext(rrect(w, h, 8, n=10), -3, 0) + f" | bevel(top_rim, .6, segs=3) {UP}"
    return s


def plaque():
    s, W, H, D, f = Scene("plaque"), 200, 266, 21, 17
    X, Y = W / 2, H / 2; x, y = X - f, Y - f; g = .1
    sides = {"top": [(-X + g, Y), (X - g, Y), (x - g, y), (-x + g, y)], "right": [(X, Y - g), (X, -Y + g), (x, -y + g), (x, y - g)]}
    sides["bottom"] = [(a, -b) for a, b in sides["top"]]; sides["left"] = [(-a, b) for a, b in sides["right"]]
    for k, q in sides.items():
        s[f"wood_{k}"] = ext(q, -D, 0) + f" | bevel(top_rim, 3, segs=5) {UP} {SMOOTH}"
    s["velvet"] = ext(rrect(W - 2 * f + 2, H - 2 * f + 2, 0), -D + 2, -7) + " " + UP
    s["back"] = ext(rrect(W - 4, H - 4, 1), -D - .6, -D + 2) + " " + UP
    s["gold"] = ext(rrect(150, 211, 1.2, n=4), -7.4, -5) + f" | bevel(top_rim, .6, segs=2) {UP}"
    leaf = "box(6.4,1.2,25, at=(-4.1,-.7,0)) | bevel(vertical, .3, segs=1) | add(box(6.4,1.2,25, at=(4.1,-.7,0)) | bevel(vertical, .3, segs=1))"
    s["hinge"] = f"{leaf} | add(cyl(1.7, 25, segs=32, at=(0,-1.2,0)) | bevel(top_rim, .4, segs=2)) | cut(cyl(2.6,.3, segs=32, at=[(0,-1.2,-7.5),(0,-1.2,-2.5),(0,-1.2,2.5),(0,-1.2,7.5)]))"
    s["screw"] = "sphere(1.15, segs=20) | cut(box(3,.4,.4, at=(0,-1.05,0)))"
    s["latch"] = "box(1.4,9,30) | bevel(horizontal, .4, segs=2)"
    s["knob"] = f"revolve([(0,0),(2.4,0),(2.4,1.4),(1.5,2.2),(1.5,4),(3.4,5),(4.6,6.8),(4.8,8.6),(4,10.6),(2.2,11.8),(0,12.1)], segs=48) {SMOOTH}"
    return s


def main(only=None, prev=None):
    S = 5.825; px = lambda x: (x - 714.5) / S; py = lambda y: (336 - y) / S
    seams = [(px(580), py(290), 6.0, 2.6, 1.5), (px(876), py(290), 6.0, 2.6, 1.5)]
    jobs = [tablet("tablet_sm", caplet(181, *SM_SHAPE), 181, 18, seams,
                   letters=[("g", "Gly", 16.6, px(310), py(332)), ("s", "S", 17.0, px(684), py(333)), ("m", "M", 16.8, px(993), py(334))],
                   bubbles=[("g", px(421.5), py(499), 48, 27.8), ("s", px(730), py(501), 45.6, 28.4), ("m", px(1028), py(499), 45.4, 27.8)])]
    q = 4.78; mx = lambda x: (x - 1260.5) / q; my = lambda y: (897.5 - y) / q
    jobs.append(tablet("tablet_m", caplet(90.6, 37.15, 37.15, 3.6, 2.0, 2.0), 90.6, 13, [(mx(1267), my(938), 3.9, 1.7, 1.0)], gap=.6, rim=3.8,
                       letters=[("g", "Gly", 13.4, mx(1092), my(972)), ("m", "M", 13.6, mx(1321), my(973))]))
    a, _ = chitpad("chitpad", 200, 100, 19, 26, 40, 22.5); clear_stand(a, 101, 25.4, -9.1, 6, 48, 11.5); jobs.append(a)
    a["ring"] = f"revolve([(7.4,0),(11.4,0),(12,.6),(12,9.4),(11.2,10.8),(9.8,11.2),(8.2,10.8),(7.4,9.6)], segs=96) | move(81,-24,47.9) {SMOOTH}"
    b, _ = chitpad("chitpad_a", 200, 100, 18, 24.5, 36, 21); clear_stand(b, 75, 18.2, 9.4, 8, 45.5, 9.5); jobs.append(b)
    b["ring"] = f"revolve([(6.6,0),(10.9,0),(11.5,.6),(11.5,8.4),(10.8,9.8),(9.4,10.2),(7.4,9.8),(6.6,8.6)], segs=96) | move(75.5,-22,45.4) {SMOOTH}"
    c, _ = chitpad("chitpad_b", 230, 112, 20, 30, 42, 25); clear_stand(c, 77, 19.6, -31.6, 8, 53, 9.5); jobs.append(c)
    jobs += [pen(), bell(), cardholder(), lamp(), spinner(), mug(), tent(), frame(), plaque(), *cutouts()]
    jobs = [j for j in jobs if not only or j.name in only]
    with ThreadPoolExecutor(6) as ex:
        ok = list(ex.map(lambda j: j.build(prev and f"{prev}/{j.name}.png"), jobs))
    print("all good" if all(ok) else "SOME FAILED")


if __name__ == "__main__":
    a = sys.argv[1:]; prev = a.pop(0)[7:] if a and a[0].startswith("--prev=") else None
    main(a, prev)
