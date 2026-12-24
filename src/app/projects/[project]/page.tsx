import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Deck from "@/components/Deck";
import { findProject, projects } from "@/data/projects";

export const generateStaticParams = () => projects.map((p) => ({ project: p.slug }));

export async function generateMetadata({ params }: PageProps<"/projects/[project]">): Promise<Metadata> {
  return { title: findProject((await params).project)?.name ?? "Not found" };
}

export default function ProjectPage({ params }: PageProps<"/projects/[project]">) {
  return <Suspense fallback={<main className="deck" />}>{params.then((q) => <Plan slug={q.project} />)}</Suspense>;
}

function Plan({ slug }: { slug: string }) {
  const p = findProject(slug);
  if (!p) notFound();
  return <Deck project={p} />;
}
