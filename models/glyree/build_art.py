"""Exact printed artwork for the 3D models. Reuses the approved artwork files of the PPT; adds only the separate layers."""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
H = Path(__file__).resolve().parent
G = H.parents[2] / "glyree"
sys.path[:0] = [str(H.parent), str(G / "cards"), str(G / "tentcard"), str(G / "spinner")]
from build_cards import shot, PHOTO, DOC, SPEC
from shapes import relief, height_mesh, write_glb, OUT
ART, TEX, IMG = H / "art", H.parents[1] / "public/glyree/tex", G / "mockups/images"
F = "font-family:'Segoe UI',sans-serif"
GREEN, ORANGE = "#098748", "#EF7F22"


def save(im, name, q=90):
    TEX.mkdir(parents=True, exist_ok=True); im.save(TEX / f"{name}.webp", quality=q, method=5, exact=True)


def html(name, body, w, h, k):
    shot(f"<style>*{{margin:0;padding:0;box-sizing:border-box}}body{{width:{w}px;height:{h}px;overflow:hidden;position:relative;{F}}}.a{{position:absolute}}</style>{body}", ART / f"{name}.png", max(w, 640), max(h, 400), k)
    save(Image.open(ART / f"{name}.png").convert("RGBA").crop((0, 0, round(w * k), round(h * k))), name)


def tablet_text():
    # same pixel frame as the approved picture: tablet x 188-1241, y 12-660
    t = lambda x, y, s, c, txt, w=700: f'<text x="{x}" y="{y}" text-anchor="middle" font-size="{s}" font-weight="{w}" fill="{c}">{txt}</text>'
    svg = lambda b: f'<svg class=a width=1054 height=648 viewBox="188 12 1054 648" font-family="Segoe UI" font-style="italic">{b}</svg>'
    html("sm_names", svg(t(418, 378, 36, "#fff", "Glimepiride") + t(735, 378, 36, "#fff", "Sitagliptin") + t(1048, 378, 36, "#fff", "Metformin")), 1054, 648, 2)
    D, O = "#2f3133", "#E8640F"
    n = lambda x, y, txt: f'<text x="{x}" y="{y}" text-anchor="middle" font-size="33" font-weight="700" fill="{D}" font-style="normal">{txt}</text>'
    html("sm_bubbles", svg(t(423, 476, 39.5, GREEN, "Low insulin?", 800) + n(421, 523, "I help release") + n(421, 557, "more")
                           + t(732, 461, 34, O, "High sugar", 800) + t(734, 497, 34, O, "after meals?", 800) + n(734, 536, "I help bring") + n(731, 568, "it down")
                           + t(1035, 461, 34, O, "Liver making", 800) + t(1036, 497, 34, O, "extra sugar?", 800) + n(1034, 536, "I help reduce") + n(1031, 568, "it")), 1054, 648, 2)
    w = lambda x, s: f'<text x="{x}" y="1006" text-anchor="middle" font-size="24" font-weight="700" fill="#fff" font-style="normal">{s}</text>'
    html("m_names", f'<svg class=a width=433 height=355 viewBox="1044 720 433 355" font-family="Segoe UI">{w(1172, "Glimepiride")}{w(1356, "Metformin")}</svg>', 433, 355, 4)


def labels():
    html("doctor_id", f'<img class=a src="{PHOTO}" style="left:4px;top:4px;width:152px;height:152px;border-radius:50%;border:5px solid #fff;object-fit:cover;background:#fff">'
         f'<b class=a style="left:186px;top:22px;font-size:47px;color:#fff;white-space:nowrap">{DOC}</b><span class=a style="left:187px;top:84px;font-size:35px;color:#fff;font-weight:500">{SPEC}</span>', 620, 160, 2)
    html("next_patient", f'<b class=a style="left:0;width:400px;text-align:center;top:0;font-size:54px;font-style:italic;color:{GREEN};white-space:nowrap">Next Patient</b>', 400, 80, 2)
    dots = "".join(f'<span class=a style="left:{x}px;top:158px;font-size:33px;font-weight:600;color:#3a3f3c">{w}</span><i class=a style="left:{x + n}px;width:{l}px;top:200px;border-bottom:3px dotted #9aa8a1"></i>'
                   for w, x, n, l in (("Fasting", 70, 128, 200), ("After food", 600, 172, 158)))
    html("chit", f'<div class=a style="inset:0;background:#fff"></div><b class=a style="left:0;width:1000px;text-align:center;top:22px;font-size:52px;line-height:60px;font-style:italic;font-weight:800;letter-spacing:1px;color:{GREEN};transform:scaleX(1.12)">My Sugar Today</b>'
         f'<i class=a style="left:70px;right:70px;top:104px;height:4px;background:{GREEN}"></i>' + dots + '<span class=a style="left:772px;top:42px;font-size:30px;font-weight:600;color:#3a3f3c">Date</span><i class=a style="left:846px;width:84px;top:82px;border-bottom:3px dotted #9aa8a1"></i>', 1000, 236, 2)
    html("tent_pocket", '<div class=a style="inset:0;background:linear-gradient(90deg,#00853F 0,#00853F 49.7%,#fff 49.7% 50.3%,#0083CB 50.3%)"></div>'
         '<div class=a style="left:0;right:0;top:282px;text-align:center;color:#fff"><b style="display:block;font-size:112px;line-height:1;font-weight:700;letter-spacing:-1px">Test strips</b><b style="font-size:56px;font-weight:600">Sealed. Take one.</b></div>', 900, 575, 1.4)
    for n in ("sm_logo", "sm_tag", "m_logo", "m_tag"):
        save(Image.open(G / f"ppt/art/{n}.png").convert("RGBA"), n, 94)


def tent():
    import build_tent as t
    real = t.shot
    t.shot = lambda h, o, w, hh, k: real(h[:h.rfind("<img class=p")], ART / "tent_front.png", w, hh, k)
    t.front(); t.shot = real
    save(Image.open(ART / "tent_front.png").convert("RGB"), "tent_front"); save(Image.open(G / "tentcard/back.png").convert("RGB"), "tent_back")


def spinner():
    import build_spinner as s
    from math import cos, radians
    R, CX, CY = s.R, s.CX, s.CY; g = ""
    for _, a, col, lab, why, ic in s.TOPICS:                                  # same layout as the approved front, drawn on its own
        (x1, y1), (x2, y2) = s.at(a - 15, R + 30), s.at(a + 15, R + 30)
        g += f'<path d="M{CX} {CY}L{x1} {y1}A{R + 30} {R + 30} 0 0 1 {x2} {y2}z" fill="{col}" stroke="{col}"/>'
    for _, a, col, lab, why, ic in s.TOPICS:
        x, y = s.at(a, 318 if abs(cos(radians(a))) < .5 else 336); top = y - (58 + 27 * len(lab) + 22 * len(why)) / 2
        g += s.svg(ic, (x - 26, top, 52)) + "".join(f'<text x="{x}" y="{top+80+i*27}" text-anchor="middle" font-size="26" font-weight="800" fill="#fff">{w}</text>' for i, w in enumerate(lab))
        g += "".join(f'<text x="{x}" y="{top+78+len(lab)*27+i*22}" text-anchor="middle" font-size="20.5" font-weight="600" fill="#fff">{w}</text>' for i, w in enumerate(why))
    html("spinner_wheel", f'<svg class=a width=900 height=900 viewBox="{CX-450} {CY-450} 900 900" font-family="Segoe UI">{g}</svg>', 900, 900, 2.4)
    rim = ""
    for word, a, col in (("DO", 300, "#008C4A"), ("DON\u2019T", 60, "#0079B0")):
        x, y = s.at(a, R + 11); rim += f'<text transform="translate({x} {y}) rotate({a if a < 90 else a - 360})" text-anchor="middle" font-size="36" font-weight="800" fill="{col}">{word}</text>'
    html("spinner_rim", f'<svg class=a width=1000 height=1000 viewBox="{CX-500} {CY-500} 1000 1000" font-family="Segoe UI">{rim}</svg>', 1000, 1000, 1.6)
    html("spinner_header", f'<div class=a style="left:0;top:4px;width:820px;text-align:center;color:#0079B0"><p style="font-size:35px;font-weight:600">Spin and learn with</p><b style="display:block;font-size:68px;line-height:1.12;color:#008C4A;font-weight:800">{DOC}</b><p style="font-size:35px;font-weight:600">{SPEC}</p></div>', 820, 190, 2)


def ink(im):
    """Print on metal: white paper becomes clear, colours stay true."""
    a = np.asarray(im.convert("RGB")).astype(float) / 255; al = 1 - a.min(-1)
    rgb = np.where(al[..., None] > .004, (a - (1 - al[..., None])) / np.maximum(al[..., None], .004), 0)
    return Image.fromarray((np.dstack([rgb, al]).clip(0, 1) * 255).round().astype(np.uint8), "RGBA")


def frames():
    for n in ("1-obesity", "2-kidney", "4-bp", "5-doctors", "6-heart", "7-sight"):
        save(Image.open(G / f"frames/{n}.png").convert("RGB"), f"frame_{n[2:]}")
    for n, o in (("3-health", "frame_health"), ("8-diabetes-left", "plaque_left"), ("8-diabetes-right", "plaque_right")):
        save(ink(Image.open(G / f"frames/{n}.png")), o)


def pictures():
    for q in ("thirst", "urine", "tired", "vision", "wound"):
        for side in ("front", "back"): save(Image.open(G / f"cards/{q}_{side}.png").convert("RGBA"), f"card_{q}_{side}", 92)
    save(Image.open(G / "cards/doctor.png").convert("RGB"), "doctor"); save(Image.open(G / "mug/wrap.png").convert("RGB"), "mug_wrap", 92)
    # P7: the upright part of the approved stand, front and back
    for n, o in (("sm-first-dream_v4", "dream_front"), ("sm-first-dream-back_v3", "dream_back")):
        im = Image.open(IMG / f"{n}.png").convert("RGBA"); a = np.array(im)
        a[964:, :, 3] = 0; a[925:, :84, 3] = 0; a[925:, 940:, 3] = 0; a[..., 3] = np.where(a[..., 3] > 140, 255, 0)
        lab, k = nd.label(a[..., 3] > 0); a[..., 3] *= (lab == 1 + np.argmax(nd.sum(a[..., 3] > 0, lab, range(1, k + 1))))
        im = Image.fromarray(a); im = im.crop(im.getchannel("A").getbbox()); print(o, im.size); im.save(ART / f"{o}.png"); save(bleed(trim(im, 3)), o, 95)
    im = Image.open(IMG / "sm-tablet-caricature_v3.png").convert("RGBA"); a = np.array(im)     # P1 option A: the 6-inch doctor
    a[938:, :, 3] = 0; a[:, 622:, 3] = 0; a[480:, 486:, 3] = 0
    rgb = a[..., :3].astype(int); base = np.zeros(a.shape[:2], bool); base[890:] = True          # remove the white cabinet top around the shoes
    a[..., 3] = np.where(base & (rgb.min(-1) > 150), 0, np.where(a[..., 3] > 140, 255, 0))
    lab, k = nd.label(nd.binary_opening(a[..., 3] > 0, iterations=1)); a[..., 3] *= (lab == 1 + np.argmax(nd.sum(lab > 0, lab, range(1, k + 1))))
    im = Image.fromarray(a); im = im.crop(im.getchannel("A").getbbox()); print("standee", im.size); im.save(ART / "doctor_standee.png"); save(bleed(trim(im, 3)), "doctor_standee", 95)


def trim(im, n):
    """Drop the ragged outer pixels, so the clean white border inside them is used up to the edge."""
    a = np.array(im); a[..., 3] = 255 * nd.binary_erosion(np.pad(a[..., 3] > 0, 1), iterations=n)[1:-1, 1:-1]; return Image.fromarray(a)


def bleed(im, n=26):
    """Spread the edge colours outward so no dark line shows at the cut edge."""
    a = np.array(im); m = a[..., 3] > 0; i = nd.distance_transform_edt(~nd.binary_erosion(m, iterations=4), return_distances=False, return_indices=True)
    a[..., :3] = a[i[0], i[1], :3]; a[..., 3] = 255
    return Image.fromarray(a).convert("RGB")


def reliefs():
    sheet = Image.open(IMG / "organs-relief_v1.png").convert("RGBA"); m, w, h = {}, sheet.width // 2, sheet.height // 2
    for n, x, y, mm, top in (("pancreas", 0, 0, 36.6, 5), ("gut", 1, 0, 32.4, 5), ("liver", 0, 1, 35.2, 6), ("pancreas2", 1, 1, 33.4, 4.4)):
        im = sheet.crop((x * w, y * h, (x + 1) * w, (y + 1) * h)); im = im.crop(im.getchannel("A").point(lambda v: 255 * (v > 100)).getbbox())
        m[n] = relief(im, mm, top, mm * .16, 3.2, 180); save(im, f"organ_{n}", 94); print(n, im.size)
    write_glb(OUT / "organs.glb", m)
    logo, tag = (Image.open(G / f"ppt/art/{n}.png").convert("RGBA") for n in ("sm_logo", "sm_tag"))
    write_glb(OUT / "lamp_logo.glb", {"logo": relief(logo, 81, 2.1, 1.0, 0, 560, .8, 4), "tag": relief(tag, 82, 1.2, .55, 0, 760, .7, 4)})
    # sealed foil strip pouch: soft pillow, flat ribbed edges, creases
    rng = np.random.default_rng(4); ny, nx = 300, 100; Y, X = np.mgrid[0:ny, 0:nx]; u, v = X / (nx - 1) * 2 - 1, Y / (ny - 1) * 2 - 1
    inside = np.clip((.84 - abs(u)) / .5, 0, 1) * np.clip((.93 - abs(v)) / .16, 0, 1)
    cre = sum(abs(np.sin((X * np.cos(t) + Y * np.sin(t)) / l + p)) * k for t, l, p, k in zip(rng.uniform(-.5, .9, 9), rng.uniform(5, 17, 9), rng.uniform(0, 6, 9), rng.uniform(.05, .2, 9)))
    n = nd.gaussian_filter(rng.normal(size=(ny, nx)), (17, 8)); n /= abs(n).max(); n = np.abs(n) ** .7 * np.sign(n)
    hgt = 1.5 * np.sqrt(inside) + (cre * .06 + n * .3) * np.sqrt(inside) + .07 * (inside == 0) * (np.sin(X * 1.9) + np.sin(Y * 1.9))
    write_glb(OUT / "foil.glb", {"foil": height_mesh(nd.gaussian_filter(hgt, .7) + .3, np.ones((ny, nx), bool), 15.6, 47)})


def grains():
    """Wood and metal surfaces, made here (no stock pictures)."""
    rng = np.random.default_rng(7); n = 1024
    def lines(sx, sy, s=0): return nd.zoom(nd.gaussian_filter(rng.normal(size=(n, n)), (sy, sx), mode="wrap"), 1)
    norm = lambda a: (a - a.mean()) / a.std()
    broad, fine = norm(lines(150, 9)), norm(lines(40, 1.0)); fleck = np.clip(norm(lines(9, .8)) - 1.75, 0, 1.4)
    c = np.array([222, 184, 138.]) + broad[..., None] * [5, 6, 7] + fine[..., None] * [3.4, 4, 4.4] - fleck[..., None] * [46, 48, 46]
    save(Image.fromarray(c.clip(0, 255).astype(np.uint8)), "wood_beech", 92)
    broad, fine, dark = norm(lines(120, 14)), norm(lines(70, 1.3)), np.clip(norm(lines(30, 1.1)) - 1, 0, 2)
    c = np.array([92, 26, 24.]) + broad[..., None] * [13, 5, 4] + fine[..., None] * [9, 3.4, 3] - dark[..., None] * [20, 6, 6]
    save(Image.fromarray(c.clip(0, 255).astype(np.uint8)), "wood_mahogany", 92)
    b = norm(lines(90, .6)); save(Image.fromarray((128 + b * 24).clip(0, 255).astype(np.uint8)), "brushed", 92)
    # the health plate: tones read off the PPT plate, with horizontal brush lines
    tone = nd.zoom(np.array([[219, 231, 219, 188, 187], [229, 207, 186, 169, 179], [207, 194, 180, 179, 195], [190, 174, 183, 201, 210], [172, 182, 205, 223, 230.]]), (320, 200), order=1)
    tone = nd.gaussian_filter(tone, 90, mode="nearest"); k = np.random.default_rng(11).normal(size=tone.shape)
    streak = norm(nd.gaussian_filter(k, (.7, 120), mode="wrap")) * 7 + norm(nd.gaussian_filter(k[::-1], (1.6, 260), mode="wrap")) * 5
    lin = (((tone + streak).clip(0, 255) / 255 + .055) / 1.055) ** 2.4 / 1.73                             # 1.73 = how much the room light lifts it
    save(Image.fromarray(((1.055 * lin ** (1 / 2.4) - .055) * 255).clip(0, 255).astype(np.uint8)), "silver", 90)
    s = norm(nd.gaussian_filter(rng.normal(size=(512, 512)), 1, mode="wrap")); save(Image.fromarray((128 + s * 34).clip(0, 255).astype(np.uint8)), "grain", 92)


if __name__ == "__main__":
    ART.mkdir(exist_ok=True)
    jobs = [tablet_text, labels, tent, spinner, frames, pictures, reliefs, grains]
    jobs = [j for j in jobs if not sys.argv[1:] or j.__name__ in sys.argv[1:]]
    with ThreadPoolExecutor(4) as ex:
        for j, f in [(j, ex.submit(j)) for j in jobs]: f.result(); print("done", j.__name__)
