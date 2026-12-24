"""Reads the approved PowerPoint file and writes its slides for the site: places and words to src/data, pictures to public/glyree/deck.
python models/glyree/build_slides.py"""
import hashlib, io, json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
from pptx import Presentation

ROOT = Path(__file__).resolve().parents[2]
PPT = ROOT.parent / "glyree" / "Glyree Brand Plan.pptx"
OUT = ROOT / "public/glyree/deck"
A, P, R = (f"{{http://schemas.openxmlformats.org/{x}}}" for x in ("drawingml/2006/main", "presentationml/2006/main", "officeDocument/2006/relationships"))
IN, PX = 914400, 288                                                       # slide units per inch; picture sharpness: 2880 px across a slide
jobs = {}


def picture(part, crop, w):
    """Name of the web picture for this slide picture; made once, cropped as in PowerPoint and never enlarged."""
    key = hashlib.md5(part.blob + repr((crop, round(w, 2))).encode()).hexdigest()[:10]
    jobs[key] = (part.blob, crop, w)
    return key


def save(item):
    key, (blob, (l, t, r, b), w) = item
    im = Image.open(io.BytesIO(blob)); im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB"); W, H = im.size
    im = im.crop((round(W * l), round(H * t), round(W * (1 - r)), round(H * (1 - b)))); k = min(1, w * PX / im.width)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(OUT / f"{key}.webp", quality=90, alpha_quality=100, method=6)


def colour(e):
    c = None if e is None else e.find(f"{A}solidFill/{A}srgbClr"); return None if c is None else "#" + c.get("val").lower()


def text(e):
    body = e.find(f"{P}txBody"); ps = []
    for p in body.findall(f"{A}p"):
        q = p.find(f"{A}pPr"); d = {} if q is None else q.attrib; runs = []
        for r in p.findall(f"{A}r"):
            f = r.find(f"{A}rPr"); run = {"t": r.find(f"{A}t").text or "", "size": int(f.get("sz")) / 100, "color": colour(f) or "#000000"}
            if f.get("b") == "1": run["bold"] = True
            if f.get("i") == "1": run["italic"] = True
            if f.find(f"{A}latin").get("typeface") != "Calibri": run["font"] = f.find(f"{A}latin").get("typeface")
            runs.append(run)
        if not runs: continue
        o = {"runs": runs}
        if d.get("algn", "l") != "l": o["align"] = {"ctr": "center", "r": "right"}[d["algn"]]
        if q is not None and q.find(f"{A}buChar") is not None: o["bullet"] = [q.find(f"{A}buChar").get("char"), int(d["marL"]) / 12700]
        s = None if q is None else q.find(f"{A}lnSpc/{A}spcPts")
        if s is not None: o["leading"] = int(s.get("val")) / 100
        ps.append(o)
    return ps, body.find(f"{A}bodyPr").get("anchor", "t")


def slide(s):
    b = s._element.find(f"{P}cSld/{P}bg").find(f".//{A}blip"); items = []
    for x in s.shapes:
        e = x._element; o = {"box": [round(v / IN, 4) for v in (x.left, x.top, x.width, x.height)]}; sp = e.find(f"{P}spPr"); ln = sp.find(f"{A}ln")
        if x.shape_type == 13:
            part = s.part.related_part(e.find(f".//{A}blip").get(f"{R}embed")); o["img"] = picture(part, tuple(max(0, round(v, 5)) for v in (x.crop_left, x.crop_top, x.crop_right, x.crop_bottom)), x.width / IN)
            o["alt"] = {"Image 7": "Sai Ashirwad Informatia", "Image 4": "Informatia Pvt Ltd"}.get(x.name, "" if x.name.startswith("Image ") else x.name)
        else:
            if sp.find(f"{A}solidFill") is not None: o["fill"] = colour(sp)
            if sp.find(f"{A}prstGeom").get("prst") == "roundRect": o["round"] = round(int(sp.find(f"{A}prstGeom/{A}avLst/{A}gd").get("fmla")[4:]) / 1e5 * min(o["box"][2:]), 4)
            if e.find(f"{P}txBody") is not None:
                o["text"], o["anchor"] = text(e)
                if not o["text"]: del o["text"], o["anchor"]
                elif x.name == "Title": o["title"] = True
        if colour(ln): o["line"] = [colour(ln), int(ln.get("w", 9525)) / 12700]
        if len(o) > 1: items.append(o)
    return {"bg": picture(s.part.related_part(b.get(f"{R}embed")), (0, 0, 0, 0), 10), "items": items}


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True); p = Presentation(PPT); deck = [slide(s) for s in p.slides]
    with ThreadPoolExecutor(6) as ex: list(ex.map(save, jobs.items()))
    for f in OUT.glob("*.webp"):
        if f.stem not in jobs: f.unlink()
    (ROOT / "src/data/glyree-slides.json").write_text(json.dumps(deck, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(deck), "slides,", len(jobs), "pictures,", sum(f.stat().st_size for f in OUT.glob("*.webp")) // 1000, "KB")
