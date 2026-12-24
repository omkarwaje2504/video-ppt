"""Measures where each 3D product must stand so it covers its slide picture exactly. python tools/fit.py <tmpDir>
Photographs every spot of src/data/glyree-spots.ts on a clear background, compares its outline with the picture's and writes src/data/glyree-fit.json."""
import json, subprocess, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]; tmp = Path(sys.argv[1]); W, H = 1100, 900; A = W / H
deck = json.loads((ROOT / "src/data/glyree-slides.json").read_text(encoding="utf-8"))
spots = json.loads(subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", "import('./src/data/glyree-spots.ts').then(m=>console.log(JSON.stringify(m.spots)))"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
PHOTO = {"mug-hot": [.34, 1.7, 2.36, 2.36], "desk-frame": [.36, 1.28, 2.0, 3.2]}                    # photographs have no outline: place the product here


def outline(im, level):
    return im.getchannel("A").point(lambda v: 255 * (v > level)).getbbox()


def shots():
    val = lambda v: str(v).lower() if isinstance(v, bool) else str(v)
    jobs = [f"{s['id']}@{s['key']}:{'|'.join(f'{k}={val(v)}' for k, v in {**s.get('set', {}), **s.get('then', {})}.items())}:{','.join(map(str, s.get('view', [])))}:none:{W}x{H}" for s in spots]
    subprocess.run(["node", "tools/shoot.mjs", str(tmp), *jobs], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)


def place(s):
    x = next(i for i in deck[s["slide"] - 1]["items"] if i.get("alt", "").startswith(s["pic"])); bx, by, bw, bh = x["box"]
    im = Image.open(tmp / f"{s['id']}@{s['key']}.png").convert("RGBA"); l, t, r, b = outline(im, 225); l, t, r, b = l / W, t / H, r / W, b / H
    if s["key"] in PHOTO: px, py, pw, ph = PHOTO[s["key"]]; k = min(ph / (b - t), pw / ((r - l) * A))
    else:
        p = Image.open(ROOT / f"public/glyree/deck/{x['img']}.webp").convert("RGBA"); u = s.get("area", [0, 0, 1, 1])
        p = p.crop((round(u[0] * p.width), round(u[1] * p.height), round((u[0] + u[2]) * p.width), round((u[1] + u[3]) * p.height)))
        c = outline(p, 225); sx, sy = bw * u[2] / p.width, bh * u[3] / p.height; px, py, pw, ph = bx + u[0] * bw + c[0] * sx, by + u[1] * bh + c[1] * sy, (c[2] - c[0]) * sx, (c[3] - c[1]) * sy
        k = (ph / (b - t) + pw / ((r - l) * A)) / 2                                                   # height of the camera frame on the slide, inches
    f = [px + pw / 2 - (l + r) / 2 * k * A, py + ph / 2 - (t + b) / 2 * k, k * A, k]
    x0, y0, x1, y1 = max(0, px - .3 * pw), max(0, py - (.3 if s["id"] == "magic-mug" else .22) * ph), min(10, px + 1.3 * pw), min(5.625, py + 1.2 * ph)
    print(f"{s['key']:12} height/width match {ph / (b - t) / (pw / ((r - l) * A)):.3f}")
    q = lambda v: [round(n, 4) for n in v]
    return {"frame": q(f), "canvas": q([x0, y0, x1 - x0, y1 - y0]), "hit": q([px, py, pw, ph])}


if "--keep" not in sys.argv: shots()
(ROOT / "src/data/glyree-fit.json").write_text(json.dumps({s["key"]: place(s) for s in spots}, indent=1).replace("[\n   ", "[").replace(",\n   ", ", ").replace("\n  ]", "]") + "\n", encoding="utf-8", newline="\n")
