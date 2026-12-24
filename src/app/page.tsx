import Link from "next/link";
import { Friends, Head, Label, Ribbon } from "@/components/bits";
import { projects } from "@/data/projects";

export default function Home() {
  const n = projects.reduce((a, p) => a + p.products.length, 0);
  return (
    <main className="page">
      <Head title="BRAND PLANNER" one="PHARMA BRAND PLANS YOU CAN TURN AROUND IN 3D" two={["REAL SHAPES", "REAL MATERIALS", "EXACT ARTWORK"]} />
      <Ribbon items={[`${projects.length} ${projects.length === 1 ? "PROJECT" : "PROJECTS"}`, `${n} PRODUCTS`, "DRAG TO ROTATE", "TAKE APART"]} />
      {projects.map((p) => (
        <div className="home" key={p.slug}>
          <section className="panel green intro">
            <Label side="left">PROJECT {"//"} {p.client.toUpperCase()}</Label><Label side="right" dot>APPROVED</Label>
            <Link href={`/projects/${p.slug}`} className="cover"><img src="/glyree/thumb/cover.webp" alt={`Products of ${p.name}`} /></Link>
            <h2>{p.name}</h2><p className="line">{p.brands}</p><p>{p.about}</p>
            <Link href={`/projects/${p.slug}`} className="go">Open project</Link>
          </section>
          <section className="panel blue">
            <Label side="left">PRODUCTS {"//"} OPEN ANY IN 3D</Label><Label side="right" dot>{p.products.length} MODELS · 3D READY</Label>
            <div className="cards wide">{p.products.map((x, i) => (
              <Link key={x.id} href={`/projects/${p.slug}#${x.id}`} className={`card t${i % 5}`}><img src={`/glyree/thumb/${x.id}.webp`} alt="" /><span className="bar"><b><i />{x.name.replace(/^The /, "")}</b><small>{x.tag}</small></span></Link>
            ))}</div>
          </section>
        </div>
      ))}
      <footer className="foot"><p>Sai Ashirwad Informatia</p><Friends /></footer>
    </main>
  );
}
