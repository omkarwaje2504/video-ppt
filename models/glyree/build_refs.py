"""Approved PPT pictures, small copies for the Compare button."""
from pathlib import Path
from PIL import Image
G = Path(__file__).resolve().parents[3] / "glyree"; O = Path(__file__).resolve().parents[2] / "models/glyree/ref"; O.mkdir(parents=True, exist_ok=True)
I = "mockups/images/"
P = {"p1-pen": I + "sm-puzzle-stand_v3-clean", "p1-doctor": I + "sm-tablet-caricature_v3", "p1-bell": I + "sm-tablet-bell_v2", "p2": I + "m-card-holder_v1", "p3": I + "sm-sugar-lamp_v2", "p4": I + "m-spinner_v3", "p5": I + "sm-magic-mug_v3",
     "p6": I + "m-tent-blank_v5", "p6-back": I + "m-tent-blank_v3", "p7": I + "sm-first-dream_v4", "p7-back": I + "sm-first-dream-back_v3",
     **{f"p8-{n}": f"frames/mock/{i}-{n}" for i, n in enumerate(("obesity", "kidney", "health", "bp", "doctors", "heart", "sight", "diabetes"), 1)}}
for k, f in P.items():
    im = Image.open(G / f"{f}.png").convert("RGBA"); im = im.crop(im.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox()); im.thumbnail((1200, 1200)); im.save(O / f"{k}.webp", quality=90)
print(len(P), "pictures")
