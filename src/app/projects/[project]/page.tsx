import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Friends, Head, Ribbon } from "@/components/bits";
import Studio from "@/components/StudioLoader";
import { findProject, projects } from "@/data/projects";

export const generateStaticParams = () => projects.map((p) => ({ project: p.slug }));

export async function generateMetadata({ params }: PageProps<"/projects/[project]">): Promise<Metadata> {
  return { title: findProject((await params).project)?.name ?? "Not found" };
}

export default function ProjectPage({ params }: PageProps<"/projects/[project]">) {
  return <main className="page"><Suspense fallback={<div className="panel blue boot"><b>Opening the project</b></div>}>{params.then((q) => <Plan slug={q.project} />)}</Suspense></main>;
}

function Plan({ slug }: { slug: string }) {
  const p = findProject(slug);
  if (!p) notFound();
  return (
    <>
      <Link href="/" className="crumb">Brand Planner /</Link>
      <Head title={p.name} one={`${p.brands.toUpperCase()} · ${p.client.toUpperCase()}`} two={["DRAG TO ROTATE", "SCROLL TO ZOOM", "RIGHT-DRAG TO MOVE"]} touch="DRAG TO ROTATE, PINCH TO ZOOM" />
      <Ribbon items={[`${p.products.length} PRODUCTS`, "2 BRANDS", "REAL JOINTS", "EXACT ARTWORK"]} />
      <Studio project={p} />
      <footer className="foot"><p>Sai Ashirwad Informatia</p><Friends /></footer>
    </>
  );
}
