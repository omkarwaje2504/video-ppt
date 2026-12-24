"""PPT picture beside the 3D render. pair.py <shotDir> <out.png> ref=shot ..."""
import sys
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[1] / "models/glyree/ref"; d, out, jobs = Path(sys.argv[1]), sys.argv[2], sys.argv[3:]
W, H = 900, 740; o = Image.new("RGB", (2 * W, H * len(jobs)), "#fff")
for i, j in enumerate(jobs):
    r, s = j.split("="); a = Image.open(R / f"{r}.webp").convert("RGBA"); a.thumbnail((W - 60, H - 60)); o.paste(a, ((W - a.width) // 2, i * H + (H - a.height) // 2), a)
    b = Image.open(d / f"{s}.png").convert("RGB"); k = max(W / b.width, H / b.height); b = b.resize((round(b.width * k), round(b.height * k)), Image.LANCZOS)
    x, y = (b.width - W) // 2, (b.height - H) // 2; o.paste(b.crop((x, y, x + W, y + H)), (W, i * H))
o.save(out)
