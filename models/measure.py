"""Edge check: how far the front/top/back/bottom flat face is really set in from the outline of each part (mm)."""
import json, struct, sys
from pathlib import Path
import numpy as np
D = Path(__file__).resolve().parents[1] / "public/glyree/models"
def parts(f):
    b = f.read_bytes(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); bb = b[28 + n:]
    for nd in j["nodes"]:
        if "mesh" not in nd: continue
        pr = j["meshes"][nd["mesh"]]["primitives"][0]; a = j["accessors"][pr["attributes"]["POSITION"]]; v = j["bufferViews"][a["bufferView"]]
        P = np.frombuffer(bb, "<f4", a["count"] * 3, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, 3) * 1000.
        yield nd["name"], P + np.array(nd.get("translation", [0, 0, 0])) * 1000
if __name__ == "__main__":
    for n in sys.argv[1:]:
        for k, P in parts(D / f"{n}.glb"):
            lo, hi = P.min(0), P.max(0); o = []
            for ax, nm in ((1, "top"), (2, "front")):
                T = P[abs(P[:, ax] - hi[ax]) < .02]; oth = [q for q in range(3) if q != ax]
                o.append(f"{nm} " + "/".join(f"{hi[q] - T[:, q].max():.1f}" for q in oth))
            print(f"{n}.{k:14s} size {(hi - lo).round(1)}  edge {'  '.join(o)}")
