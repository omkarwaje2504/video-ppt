#!/bin/bash
# Product cards and the project cover, photographed from the 3D models. bash tools/thumbs.sh <tmpDir>
W=":none:900x900"
timeout 100 node tools/shoot.mjs "$1" "talking-tablet::-18,12$W" "card-holder::16,14$W" "sugar-lamp::18,12$W" "spinner::14,5$W" "magic-mug:show=one:-12,14$W" "tent-card::24,10$W" "first-dream::-16,7$W" "special-days:day=doctors:-20,6$W" "talking-tablet@bell:design=bell:-14,13$W" | grep -v Clock
python - "$1" <<'P'
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
S=Path(sys.argv[1]); O=Path("public/glyree/thumb"); O.mkdir(exist_ok=True); cut={}
for n in "talking-tablet card-holder sugar-lamp spinner magic-mug tent-card first-dream special-days".split():
    im=Image.open(S/f"{n}.png").convert("RGBA"); b=im.getchannel("A").point(lambda v:255*(v>90)).getbbox(); p=26; im=im.crop((max(0,b[0]-p),max(0,b[1]-p),min(900,b[2]+p),min(900,b[3]+p)))
    if n=="magic-mug":                                   # let the steam fade out instead of ending in a line
        a=im.getchannel("A"); f=Image.linear_gradient("L").resize((im.width,60)); m=Image.new("L",im.size,255); m.paste(f,(0,0)); im.putalpha(Image.composite(a,Image.new("L",im.size,0),m))
    cut[n]=im
    k=min(540/im.width,540/im.height); t=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); c=Image.new("RGBA",(560,560)); c.alpha_composite(t,((560-t.width)//2,548-t.height)); c.save(O/f"{n}.webp",quality=88)
W,H=1200,1000; bg=Image.new("RGB",(W,H),"#07090f"); g=Image.new("L",(W,H),0); ImageDraw.Draw(g).ellipse((100,120,1100,900),fill=210); bg.paste(Image.new("RGB",(W,H),"#22304f"),(0,0),g.filter(ImageFilter.GaussianBlur(150)))
bg=bg.convert("RGBA"); d=ImageDraw.Draw(bg)
for n,h,x,y in (("special-days",430,215,560),("spinner",500,600,590),("first-dream",430,985,560),("sugar-lamp",300,190,905),("talking-tablet",400,600,930),("magic-mug",285,1010,905)):
    im=cut[n]; k=h/im.height; t=im.resize((round(im.width*k),h),Image.LANCZOS); bg.alpha_composite(t,(x-t.width//2,y-h))
bg.convert("RGB").save(O/"cover.webp",quality=88); print("cards and cover saved")
P
