#!/bin/bash
# Photograph every version of every product and pair it with the approved picture. bash tools/check.sh <outDir>
O="$1"; for i in $(seq 40); do curl -s -o /dev/null --max-time 2 http://localhost:3040/ && break; sleep .5; done
timeout 150 node tools/shoot.mjs "$O" talking-tablet talking-tablet@doctor:design=doctor talking-tablet@bell:design=bell card-holder sugar-lamp spinner magic-mug tent-card tent-card@back::156,9 first-dream first-dream@back::180,6 special-days 2>&1 | grep -v "^$\|Ways to\|stream\]\|params"
python - "$O" <<'P'
import subprocess,sys
S=sys.argv[1]
J=[("d1",["p1-pen=talking-tablet","p2=card-holder"]),("d2",["p3=sugar-lamp","p4=spinner"]),("d3",["p5=magic-mug","p6=tent-card"]),("d4",["p1-doctor=talking-tablet@doctor","p1-bell=talking-tablet@bell"]),("d5",["p7=first-dream","p7-back=first-dream@back"]),("d6",["p6-back=tent-card@back","p8-doctors=special-days"])]
P=[subprocess.Popen([sys.executable,"tools/pair.py",S,f"{S}/{n}.png",*j]) for n,j in J]
print([p.wait() for p in P])
P
