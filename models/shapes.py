"""Outline helpers, a Sculta scene writer and a relief-mesh writer for the Brand Planner models (millimetres)."""
import json, struct, subprocess, sys
from math import acos, atan2, cos, degrees, hypot, pi, radians, sin, sqrt
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SCULTA = Path(r"F:\Coding\3dmodel\sculta\target\release\sculta.exe")
HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "public/glyree/models"
FONTS = Path(r"C:\Windows\Fonts")


def arc(cx, cy, r, a0, a1, n):
    return [(cx + r * cos(radians(a0 + (a1 - a0) * i / n)), cy + r * sin(radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def rrect(w, h, r, cx=0, cy=0, n=10):
    """Rounded rectangle, counter-clockwise. r is one radius or (top right, top left, bottom left, bottom right)."""
    r = r if isinstance(r, tuple) else (r,) * 4
    p = []
    for (sx, sy, a), q in zip(((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)), r):
        x, y = cx + sx * w / 2, cy + sy * h / 2
        p += arc(x - sx * q, y - sy * q, q, a, a + 90, n) if q > 0.01 else [(x, y)]
    return clean(p)


def clean(p, e=1e-3):
    q = [p[0]]
    for a in p[1:]:
        if hypot(a[0] - q[-1][0], a[1] - q[-1][1]) > e:
            q.append(a)
    if hypot(q[0][0] - q[-1][0], q[0][1] - q[-1][1]) <= e:
        q.pop()
    return q


def area(p):
    return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2


def ccw(p):
    p = clean(p)
    return p if area(p) > 0 else p[::-1]


def seam(x0, yc, r, c, f, d, lo, hi, n=22):
    """Jigsaw joint, bottom to top: a straight line at x0 with one round tab to the right; d shifts it sideways for the gap."""
    h = sqrt((r + f) ** 2 - (c - f) ** 2)
    t = degrees(atan2(h, c - f))
    R, F = r + d, f - d
    low = arc(x0 + f, yc - h, F, 180, t, 8)
    top = [(x, 2 * yc - y) for x, y in low[::-1]]
    return clean([(x0 + d, lo)] + low + arc(x0 + c, yc, R, t - 180, 180 - t, n) + top + [(x0 + d, hi)])


def glyphs(text, font, size, x=0, y=0, track=0):
    """Outlines of a word as [(outer, [holes])], size = capital height in mm, x/y = left end of the baseline."""
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    from fontTools.ttLib import TTFont
    f = TTFont(FONTS / font); gs, cm, up = f.getGlyphSet(), f.getBestCmap(), f["OS/2"].sCapHeight
    k, out = size / up, []
    for ch in text:
        pen = DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(pen); cs, cur = [], []
        for op, a in pen.value:
            if op == "moveTo": cur = [a[0]]
            elif op == "lineTo": cur.append(a[0])
            elif op == "qCurveTo":
                pts = list(a); p0 = cur[-1]
                for i, q in enumerate(pts[:-1]):
                    e = pts[-1] if i == len(pts) - 2 else ((q[0] + pts[i + 1][0]) / 2, (q[1] + pts[i + 1][1]) / 2)
                    cur += [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * q[0] + t * t * e[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * q[1] + t * t * e[1]) for t in (.2, .4, .6, .8, 1)]
                    p0 = e
            elif op == "closePath": cs.append(clean([(x + p[0] * k, y + p[1] * k) for p in cur], .02))
        big = max(cs, key=lambda q: abs(area(q))); s = area(big) > 0
        outs = [c for c in cs if (area(c) > 0) == s]; holes = [c for c in cs if (area(c) > 0) != s]
        out += [(ccw(o), [ccw(h) for h in holes] if o is big else []) for o in outs]
        x += (gs[cm[ord(ch)]].width) * k + track
    return out


fmt = lambda p: "[" + ",".join(f"({a:.3f},{b:.3f})" for a, b in p) + "]"


def ext(p, z0, z1, holes=()):
    h = f", holes=[{','.join(fmt(ccw(q)) for q in holes)}]" if holes else ""
    return f"extrude2d({fmt(ccw(p))}, {z0:.3f}, {z1:.3f}{h})"


def even(p, step, blur=0):
    """Same closed outline with evenly spaced points (needed for clean rolled edges); blur rounds tiny kinks, in mm."""
    p = np.array(ccw(p) + [ccw(p)[0]]); L = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; m = max(12, round(L[-1] / step))
    u = np.linspace(0, L[-1], m, endpoint=False); q = np.stack([np.interp(u, L, p[:, i]) for i in (0, 1)], 1)
    return [tuple(v) for v in (nd.gaussian_filter1d(q, blur / step, axis=0, mode="wrap") if blur else q)]


def caplet(W, up, down, flat, eu, ed, n=60):
    """Tablet outline: fuller than an oval. up/down = height above/below the widest line, eu/ed = how full each half is."""
    f = lambda a: max(a, 0.0)
    def pt(t):
        c, s = cos(t), sin(t); h, e = (up, eu) if s >= 0 else (down, ed)
        return ((flat + (W / 2 - flat) * f(abs(c)) ** (2 / e)) * (1 if c >= 0 else -1), h * f(abs(s)) ** (2 / e) * (1 if s >= 0 else -1))
    return clean([pt(2 * pi * i / (4 * n)) for i in range(4 * n)])


def round_poly(p, radii, n=10):
    """Polygon with tangent round corners."""
    p, o = ccw(p), []
    for i, q in enumerate(p):
        a, b = np.array(p[i - 1]) - q, np.array(p[(i + 1) % len(p)]) - q; a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
        h = acos(np.clip(a @ b, -1, 1)) / 2; r = radii[i]; c = np.array(q) + (a + b) / np.linalg.norm(a + b) * r / sin(h)
        s, e = np.array(q) + a * r / np.tan(h) - c, np.array(q) + b * r / np.tan(h) - c; s0, e0 = degrees(atan2(s[1], s[0])), degrees(atan2(e[1], e[0]))
        o += arc(c[0], c[1], r, s0, s0 + (e0 - s0) % 360, n)
    return clean(o)


def rolled(name, p, z0, z1, front, back=None, n=8):
    """Solid with a truly round rolled edge (front/back radius in mm), written as a mesh for Sculta to load and cut."""
    p = np.array(p); back = front if back is None else back
    d = np.roll(p, -1, 0) - p; d /= np.linalg.norm(d, axis=1, keepdims=True); nrm = np.stack([d[:, 1], -d[:, 0]], 1)
    m = nrm + np.roll(nrm, 1, 0); m /= np.maximum((m * nrm).sum(1, keepdims=True), .5)
    ang = np.linspace(0, pi / 2, n + 1)
    rings = [(back * (1 - np.sin(a)), z0 + back * (1 - np.cos(a))) for a in ang] + [(front * (1 - np.cos(a)), z1 - front * (1 - np.sin(a))) for a in ang]
    k, f = len(p), []
    v = [(x, y, z) for i, z in rings for x, y in p - m * i]
    for r in range(len(rings) - 1):
        f += [(r * k + i, r * k + (i + 1) % k, (r + 1) * k + (i + 1) % k, (r + 1) * k + i) for i in range(k)]
    f += [tuple(range(k))[::-1], tuple((len(rings) - 1) * k + i for i in range(k))]
    (HERE / "glyree/mesh").mkdir(exist_ok=True)
    (HERE / f"glyree/mesh/{name}.obj").write_text("".join("v %.4f %.4f %.4f\n" % q for q in v) + "".join("f " + " ".join(str(i + 1) for i in q) + "\n" for q in f))
    return f'load("mesh/{name}.obj", yup=false)'


class Scene:
    """Collects named parts, writes <name>.sculta and lets Sculta build <name>.glb (strict: every part must be watertight)."""

    def __init__(self, name):
        self.name, self.lines = name, ['units("mm")']

    def __setitem__(self, k, v):
        self.lines.append(f"{k} = {v}" + ("" if k.startswith("_") or "smooth(" in v else " | smooth(angle=40, weighted=true)"))

    def build(self, preview=False):
        OUT.mkdir(parents=True, exist_ok=True)
        src = HERE / "glyree" / f"{self.name}.sculta"; src.write_text("\n".join(self.lines) + "\n", encoding="utf-8")
        cmd = [str(SCULTA), "eval", "--strict", "--scene", "--allow-import-dir", "mesh", "--out", str(OUT / f"{self.name}.glb")]
        if preview: cmd += ["--render", str(preview), "--size", "900"]
        r = subprocess.run(cmd + [str(src)], capture_output=True, text=True, encoding="utf-8", cwd=HERE / "glyree")
        parts = [l for l in r.stdout.splitlines() if l.startswith("- ")]
        bad = [l for l in parts if "WT=ok NM=0" not in l]
        print(f"{'OK ' if r.returncode == 0 and not bad else 'BAD'} {self.name}: {len(parts)} parts", "" if r.returncode == 0 and not bad else (r.stdout + r.stderr)[-1500:])
        return r.returncode == 0 and not bad


def write_glb(path, meshes):
    """meshes: {name: (positions mm Y-up, normals, uvs, triangles)}"""
    blob, views, acc, ms, nodes = b"", [], [], [], []

    def put(a, target, typ, comp):
        nonlocal blob
        blob += b"\0" * (-len(blob) % 4); views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": a.nbytes, "target": target})
        d = {"bufferView": len(views) - 1, "componentType": comp, "count": len(a) if a.ndim > 1 else a.size, "type": typ}
        if typ == "VEC3" and not acc_min: d["min"], d["max"] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(d); blob += a.tobytes(); return len(acc) - 1

    for n, (p, nn, uv, t) in meshes.items():
        acc_min = False; ip = put((p / 1000).astype("<f4"), 34962, "VEC3", 5126)
        acc_min = True; i_n = put(nn.astype("<f4"), 34962, "VEC3", 5126); iu = put(uv.astype("<f4"), 34962, "VEC2", 5126)
        ms.append({"name": n, "primitives": [{"attributes": {"POSITION": ip, "NORMAL": i_n, "TEXCOORD_0": iu}, "indices": put(t.astype("<u4").ravel(), 34963, "SCALAR", 5125)}]})
        nodes.append({"name": n, "mesh": len(ms) - 1})
    j = json.dumps({"asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": ms, "accessors": acc,
                    "bufferViews": views, "buffers": [{"byteLength": len(blob) + (-len(blob) % 4)}]}).encode()
    j += b" " * (-len(j) % 4); blob += b"\0" * (-len(blob) % 4)
    OUT.mkdir(parents=True, exist_ok=True)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(blob)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(blob), b"BIN\0") + blob)


def height_mesh(h, mask, w, hh):
    """Grid of heights (mm) -> mesh facing +Z, centred, w x hh mm; cells outside mask are dropped."""
    ny, nx = h.shape
    x = (np.arange(nx) / (nx - 1) - .5) * w; y = (.5 - np.arange(ny) / (ny - 1)) * hh
    gx, gy = np.gradient(h, x[1] - x[0], axis=1), np.gradient(h, y[0] - y[1], axis=0) * -1
    X, Y = np.meshgrid(x, y); P = np.stack([X, Y, h], -1).reshape(-1, 3)
    N = np.stack([-gx, -gy, np.ones_like(h)], -1); N = (N / np.linalg.norm(N, axis=-1, keepdims=True)).reshape(-1, 3)
    U = np.stack([X / w + .5, Y / hh + .5], -1).reshape(-1, 2)
    i = np.arange(nx * ny).reshape(ny, nx); a, b, c, d = i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]
    keep = nd.maximum_filter(mask, 3)[:-1, :-1]
    T = np.concatenate([np.stack([a, c, b], -1)[keep], np.stack([b, c, d], -1)[keep]])
    used = np.unique(T); m = np.zeros(nx * ny, int); m[used] = np.arange(len(used))
    return P[used], N[used], U[used], m[T]


def relief(im, w, top, edge, detail=0, n=220, blur=1.0, fine=1):
    """Moulded relief from a cut-out picture: rounds up from its outline to `top` mm over `edge` mm, plus light/dark detail."""
    ny = max(8, round(n * im.height / im.width)); hh = w * im.height / im.width
    a = np.asarray(im.getchannel("A").resize((n, ny), Image.LANCZOS)).astype(float) / 255
    lum = np.asarray(im.convert("L").resize((n, ny), Image.LANCZOS)).astype(float) / 255
    mask = a > .45
    d = nd.distance_transform_edt(np.pad(mask, 1))[1:-1, 1:-1] * w / n
    if fine > 1:                                                             # measure on a finer grid: smooth slopes on lettering
        A = np.asarray(im.getchannel("A").resize((n * fine, ny * fine), Image.LANCZOS)) > 115
        D = nd.gaussian_filter(nd.distance_transform_edt(np.pad(A, 1))[1:-1, 1:-1] * w / (n * fine), fine * .8); d = D.reshape(ny, fine, n, fine).mean((1, 3))
    t = np.clip(d / edge, 0, 1); h = top * np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
    if detail:
        f = nd.gaussian_filter(lum * mask, 1.2) / np.maximum(nd.gaussian_filter(mask * 1., 1.2), .05)
        g = nd.gaussian_filter(lum * mask, n / 22) / np.maximum(nd.gaussian_filter(mask * 1., n / 22), .05)
        h += detail * (f - g) * t
    return height_mesh(nd.gaussian_filter(h, blur) * nd.gaussian_filter(mask * 1., .5), mask, w, hh)
