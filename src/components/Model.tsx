"use client";
import { invalidate } from "@react-three/fiber";
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Fit, Spot, Values } from "@/data/types";
import { SCENES } from "@/three/scenes";
import Stage from "@/three/Stage";

/** The 3D product, drawn exactly over its slide picture. Dragging left or right turns it; nothing else moves it. */
export default function Model({ spot, start, at, hint, onReady }: { spot: Spot & Fit; start: Values; at: (b: number[]) => CSSProperties; hint: boolean; onReady: () => void }) {
  const [ready, setReady] = useState(false), [used, setUsed] = useState(false), turn = useRef(0), last = useRef<number | null>(null), scene = SCENES[spot.id];
  const v = useMemo(() => ({ ...start, ...spot.set, ...(ready ? spot.then : null) }), [start, spot, ready]), live = spot.id === "magic-mug";
  const place = useMemo(() => ({ frame: spot.frame, canvas: spot.canvas }), [spot]);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (last.current === null) return;
    turn.current -= ((e.clientX - last.current) / e.currentTarget.clientWidth) * Math.PI * 1.25; last.current = e.clientX; invalidate();
  };
  const down = (e: PointerEvent<HTMLDivElement>) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); last.current = e.clientX; setUsed(true); };
  const up = () => { last.current = null; };
  return (
    <>
      <div className={live ? "model steam" : "model"} style={at(spot.canvas)} data-ready={ready || undefined}>
        <Stage frame={scene.frame(v)} view={spot.view && { az: spot.view[0], el: spot.view[1] }} turn={turn} place={place} moving={!ready || live} onReady={() => { setReady(true); onReady(); }}><scene.C v={v} /></Stage>
      </div>
      {ready && <div className="grab" style={at(spot.hit)} role="img" aria-label="3D model. Drag left or right to turn it." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>{hint && !used && <span>Drag to turn</span>}</div>}
    </>
  );
}
