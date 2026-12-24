"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { Item, Project } from "@/data/types";
import { loadModel, Model } from "./lazy";

const W = 10, H = 5.625, pt = (n: number) => `${(n / 720) * 100}cqw`, inch = (n: number) => `${n * 10}cqw`;
const at = ([x, y, w, h]: number[]): CSSProperties => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });
const watch = (f: () => void) => { window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); };

/** The PowerPoint deck, slide by slide, with the product pictures opening in 3D where they stand. */
export default function Deck({ project }: { project: Project }) {
  const { slides, spots, products, folder } = project, count = slides.length;
  const page = useSyncExternalStore(watch, () => Math.min(count, Math.max(1, parseInt(window.location.hash.slice(1)) || 1)), () => 1);
  const [seen, setSeen] = useState(page), [open, setOpen] = useState(false), [ready, setReady] = useState<string[]>([]), touch = useRef<number | null>(null);
  if (seen !== page) { setSeen(page); setOpen(false); setReady([]); }                                     // leaving a slide always closes its 3D models
  const here = spots.filter((s) => s.slide === page), loading = open && ready.length < here.length;

  const go = useCallback((n: number) => {
    if (n < 1 || n > count) return;
    window.history.replaceState(null, "", `#${n}`); window.dispatchEvent(new Event("hashchange"));
  }, [count]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || ((e.key === " " || e.key === "Enter") && (e.target as HTMLElement).closest("button"))) return;
      const n = { ArrowRight: page + 1, ArrowDown: page + 1, PageDown: page + 1, " ": page + 1, Enter: page + 1, ArrowLeft: page - 1, ArrowUp: page - 1, PageUp: page - 1, Backspace: page - 1, Home: 1, End: count }[e.key];
      if (n !== undefined) { e.preventDefault(); go(n); }
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [page, count, go]);
  useEffect(() => { if (here.length) void loadModel(); }, [here.length]);                                  // fetch the 3D viewer early, so the button answers quickly

  return (
    <main className="deck" onPointerDown={(e) => { touch.current = e.pointerType === "touch" ? e.clientX : null; }}
      onPointerUp={(e) => { const d = touch.current === null ? 0 : e.clientX - touch.current; touch.current = null; if (Math.abs(d) > 45) go(page - Math.sign(d)); }}>
      <div className="frame">
        {slides.map((s, i) => Math.abs(i + 1 - page) < 2 && (
          <section key={i} className="slide" hidden={i + 1 !== page} aria-label={`Slide ${i + 1} of ${count}`}>
            <img className="bg" src={`${folder}/${s.bg}.webp`} alt="" draggable={false} />
            {s.items.map((x, k) => {
              const mine = i + 1 === page && open && x.alt ? here.filter((q) => x.alt!.startsWith(q.pic)) : [];
              return <Shape key={k} x={x} folder={folder} gone={mine.length > 0 && mine.every((q) => ready.includes(q.key))} />;
            })}
            {i + 1 === page && open && here.map((q, k) => <Model key={q.key} hint={k === 0} spot={q} start={products.find((p) => p.id === q.id)?.start ?? {}} at={at} onReady={() => setReady((r) => [...r, q.key])} />)}
          </section>
        ))}
        {here.length > 0 && <button className="open3d" aria-pressed={open} aria-busy={loading} onClick={() => { setOpen(!open); setReady([]); }}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M12 2.6 20.4 7.3v9.4L12 21.4 3.6 16.7V7.3zM3.8 7.4 12 12l8.2-4.6M12 12v9.2" /></svg>{loading ? "Opening 3D" : open ? "Close 3D" : "Open in 3D"}
        </button>}
        <nav className="pages" aria-label="Slides">
          <button disabled={page === 1} onClick={() => go(page - 1)}><svg viewBox="0 0 24 24" aria-hidden><path d="m15 5-7 7 7 7" /></svg>Back</button>
          <span aria-live="polite">{page} / {count}</span>
          <button disabled={page === count} onClick={() => go(page + 1)}>Next<svg viewBox="0 0 24 24" aria-hidden><path d="m9 5 7 7-7 7" /></svg></button>
        </nav>
      </div>
    </main>
  );
}

/** One PowerPoint object: picture, line, coloured panel or text box. */
function Shape({ x, folder, gone }: { x: Item; folder: string; gone: boolean }) {
  const [l, t, w, h] = x.box, rim = x.line && `${pt(x.line[1])} solid ${x.line[0]}`;
  if (x.img) return <img className={gone ? "gone" : undefined} src={`${folder}/${x.img}.webp`} alt={x.alt} draggable={false} style={{ ...at(x.box), outline: rim }} />;
  if (x.line && (!w || !h)) return <i style={{ left: inch(l), top: inch(t), width: w ? inch(w) : pt(x.line[1]), height: h ? inch(h) : pt(x.line[1]), background: x.line[0], translate: w ? "0 -50%" : "-50% 0" }} />;
  const box: CSSProperties = { ...at(x.box), background: x.fill, borderRadius: x.round && inch(x.round), outline: rim && x.line![0] !== x.fill ? rim : undefined };
  if (!x.text) return <i style={box} />;
  const Line = x.title ? "h1" : "p";
  return (
    <div className="text" style={{ ...box, justifyContent: x.anchor === "ctr" ? "center" : "flex-start" }}>
      {x.text.map((p, i) => (
        <Line key={i} style={{ textAlign: p.align, fontSize: pt(Math.max(...p.runs.map((r) => r.size))), lineHeight: p.leading && pt(p.leading), paddingLeft: p.bullet && pt(p.bullet[1]) }}>
          {p.bullet && <b>{p.bullet[0]}</b>}
          {p.runs.map((r, k) => <span key={k} style={{ color: r.color, fontSize: r.size === p.runs[0].size && p.runs.every((q) => q.size === r.size) ? undefined : pt(r.size), fontWeight: r.bold ? 700 : undefined, fontStyle: r.italic ? "italic" : undefined, fontFamily: r.font && `${r.font}, sans-serif` }}>{r.t}</span>)}
        </Line>
      ))}
    </div>
  );
}
