"use client";
import { useState } from "react";
import { projects } from "@/data/projects";
import type { Values } from "@/data/types";
import { SCENES } from "@/three/scenes";
import Stage from "@/three/Stage";

/** One product, one fixed view, nothing else: used by the scripts in tools/ to compare the models with the PPT.
 *  /shot?product=id&set=key=value|key=value&view=az,el&bg=light&apart=1 */
export default function Shot() {
  const [q] = useState(() => new URLSearchParams(window.location.search)), [ready, setReady] = useState(false), id = q.get("product") ?? "talking-tablet";
  const p = projects.flatMap((x) => x.products).find((x) => x.id === id), v: Values = { ...p?.start }, scene = SCENES[id], a = q.get("view")?.split(",").map(Number);
  (q.get("set") ?? "").split("|").filter(Boolean).forEach((kv) => { const [k, x] = kv.split("="); v[k] = x === "true" ? true : x === "false" ? false : x !== "" && !isNaN(+x) ? +x : x; });
  return (
    <div className="still" data-ready={ready || undefined}>
      <Stage still moving frame={scene.frame(v)} view={a && { az: a[0], el: a[1] }} brand={q.get("bg") === "light" ? p?.brand ?? "m" : undefined} apart={Number(q.get("apart") ?? 0)} onReady={() => setReady(true)}><scene.C v={v} /></Stage>
    </div>
  );
}
