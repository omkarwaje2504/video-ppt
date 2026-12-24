"use client";
import { useProgress } from "@react-three/drei";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Control, Project, Values } from "@/data/types";
import { SCENES } from "@/three/scenes";
import Stage, { type View } from "@/three/Stage";
import { Label } from "./bits";

const VIEWS: Record<string, View> = { Front: { az: 0, el: 6 }, Side: { az: 62, el: 9 }, Back: { az: 180, el: 9 }, Top: { az: 0, el: 62 } };

export default function Studio({ project }: { project: Project }) {
  const [q] = useState(() => new URLSearchParams(window.location.search)), still = q.has("still");
  const find = useCallback((id: string | null) => project.products.find((p) => p.id === id), [project]);
  const [id, setId] = useState(() => find(q.get("product"))?.id ?? find(window.location.hash.slice(1))?.id ?? project.products[0].id);
  const p = find(id)!, scene = SCENES[id];
  const [all, setAll] = useState<Record<string, Values>>(() => {
    const s = Object.fromEntries(project.products.map((x) => [x.id, { ...x.start }]));
    (q.get("set") ?? "").split("|").filter(Boolean).forEach((kv) => { const [k, v] = kv.split("="); s[id][k] = v === "true" ? true : v === "false" ? false : v !== "" && !isNaN(+v) ? +v : v; });
    return s;
  });
  const v = all[id], frame = scene.frame(v);
  const [view, setView] = useState<{ v: View; n: number }>(() => { const a = q.get("view")?.split(",").map(Number); return { v: a ? { az: a[0], el: a[1], zoom: a[2] ?? 1 } : frame.hero, n: 0 }; });
  const [active, setActive] = useState("PPT view"), [spin, setSpin] = useState(!still), [light, setLight] = useState(q.get("bg") === "light"), [power, setPower] = useState(1), [compare, setCompare] = useState(false);
  const [open, setOpen] = useState(0), apart = useRef(Number(q.get("apart") ?? 0)), goal = useRef(Number(q.get("apart") ?? 0)), [said, setSaid] = useState<string[]>([]), [ready, setReady] = useState(false), box = useRef<HTMLDivElement>(null);
  const { progress } = useProgress(), design = `/glyree/ref/${scene.design(v)}.webp`;

  useEffect(() => { let r = 0; const f = () => { apart.current += (goal.current - apart.current) * 0.14; r = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(r); }, []);
  useEffect(() => { const f = () => { const x = find(window.location.hash.slice(1)); if (x) pick(x.id); }; window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); });

  function pick(n: string) {
    if (n === id) return;
    setReady(false); setSaid([]); setId(n); setOpen(0); goal.current = apart.current = 0; setActive("PPT view"); setSpin(true);
    setView((o) => ({ v: SCENES[n].frame(all[n]).hero, n: o.n + 1 })); window.history.replaceState(null, "", `#${n}`);
  }
  const look = (n: string, to: View) => { setActive(n); setSpin(false); setView((o) => ({ v: to, n: o.n + 1 })); };
  function set(k: string, x: number | string | boolean) {
    const next = { ...v, [k]: x }; setAll({ ...all, [id]: next });
    if (["design", "turn", "day", "show"].includes(k)) look("PPT view", scene.frame(next).hero);
  }
  const stage = (
    <Stage id={id + String(v.design ?? "")} frame={frame} view={view} spin={spin && !compare} light={light} brand={p.brand} power={power} apart={apart} still={still} clear={q.get("bg") === "none"} onReady={() => setReady(true)}>
      <scene.C v={v} report={setSaid} />
    </Stage>
  );
  if (still) return <div className={q.get("bg") === "none" ? "still clear" : "still"} data-ready={ready || undefined}>{stage}</div>;

  return (
    <>
      <div className="work">
        <section className={`panel blue viewer${light ? " lit" : ""}`} ref={box} aria-label={`3D view of ${p.name}`}>
          <Label side="left">PRODUCT {p.no} {"//"} 3D VIEW</Label>
          <Label side="right" dot>{p.brand === "both" ? "GLYREE-SM · GLYREE-M" : p.brand === "sm" ? "GLYREE-SM" : "GLYREE-M"} · APPROVED</Label>
          <div className={`screen${compare ? " two" : ""}`}>
            {compare && <figure className={`design ${p.brand}`}><img src={design} alt={`Approved PPT design of ${p.name}`} /><figcaption>PPT design</figcaption></figure>}
            <div className="canvas" data-ready={ready || undefined} onPointerDown={() => setSpin(false)}>
              {stage}
              {!ready && <div className="wait"><b>Loading 3D model</b><i><span style={{ width: `${Math.max(6, progress)}%` }} /></i></div>}
              {compare && <span className="cap">3D model</span>}
              {said.length === 6 && <div className="pair" role="status"><p className="do"><b>{said[0]}</b>{said[1]}<small>{said[2]}</small></p><p className="dont"><b>{said[3]}</b>{said[4]}<small>{said[5]}</small></p></div>}
            </div>
          </div>
          <div className="tools">
            <div className="set">{["PPT view", ...Object.keys(VIEWS)].map((n) => <button key={n} className={active === n && !spin ? "on" : ""} onClick={() => look(n, n === "PPT view" ? frame.hero : n === "Back" && scene.back ? scene.back : VIEWS[n])}>{n}</button>)}</div>
            <div className="set">
              <button className={spin ? "on" : ""} onClick={() => setSpin(!spin)} aria-pressed={spin}>Auto-rotate</button>
              <button className={compare ? "on" : ""} onClick={() => { setCompare(!compare); if (!compare) { setLight(true); look("PPT view", frame.hero); } }} aria-pressed={compare}>Compare with PPT</button>
              <button className={light ? "on" : ""} onClick={() => setLight(!light)} aria-pressed={light}>PPT background</button>
              <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen())}>Full screen</button>
            </div>
            <div className="set slides">
              <label>Take apart<input type="range" min={0} max={1} step={0.01} value={open} onChange={(e) => { setOpen(+e.target.value); goal.current = +e.target.value; }} /></label>
              <label>Light<input type="range" min={0.4} max={1.7} step={0.05} value={power} onChange={(e) => setPower(+e.target.value)} /></label>
            </div>
          </div>
        </section>

        <section className="panel green about" aria-label="Product details">
          <Label side="left">{p.controls.length ? "TRY IT" : "ABOUT IT"}</Label>
          <div className="scroll">
            <h2>{p.name}</h2><p className="line">{p.line}</p>
            {p.controls.filter((c) => !c.when || v[c.when[0]] === c.when[1]).map((c) => <Field key={c.key} c={c} value={v[c.key]} set={(x) => set(c.key, x)} />)}
            <h3 className="c-mint">Use</h3><p>{p.use}</p>
            <h3 className="c-cyan">Features</h3><ul>{p.features.map((t) => <li key={t}>{t}</li>)}</ul>
            <h3 className="c-blue">Special feature: {p.special[0].toLowerCase()}</h3><p>{p.special[1]}</p>
            <h3 className="c-violet">{p.cabin[0]}</h3><p>{p.cabin[1]}</p>
          </div>
        </section>
      </div>

      <section className="panel violet shelf" aria-label="All products">
        <Label side="left">ALL PRODUCTS</Label><Label side="right" dot>{project.products.length} MODELS · 3D READY</Label>
        <div className="cards">{project.products.map((x, i) => (
          <button key={x.id} className={`card t${i % 5}${x.id === id ? " on" : ""}`} onClick={() => pick(x.id)} aria-pressed={x.id === id}>
            <img src={`/glyree/thumb/${x.id}.webp`} alt="" loading="lazy" /><span className="bar"><b><i />{x.name.replace(/^The /, "")}</b><small>{x.tag}</small></span>
          </button>
        ))}</div>
      </section>
    </>
  );
}

function Field({ c, value, set }: { c: Control; value: Values[string]; set: (v: Values[string]) => void }) {
  if (c.kind === "choice") return <div className="field"><span>{c.label}</span><div className="opts">{c.options.map((o) => <button key={o.value} className={value === o.value ? "on" : ""} aria-pressed={value === o.value} onClick={() => set(o.value)}>{o.label}</button>)}</div></div>;
  if (c.kind === "toggle") return <div className="field"><span>{c.label}</span><button className="go" onClick={() => set(!value)}>{value ? c.on : c.off}</button></div>;
  if (c.kind === "press") return <div className="field"><span>{c.label}</span><button className="go" onClick={() => set(Number(value) + 1)}>{c.button}</button></div>;
  if (c.kind === "text") return <label className="field"><span>{c.label}</span><input type="text" maxLength={c.max} value={String(value)} onChange={(e) => set(e.target.value)} /></label>;
  return <label className="field"><span>{c.label}</span><input type="range" min={0} max={1} step={0.01} value={Number(value)} onChange={(e) => set(+e.target.value)} /></label>;
}
