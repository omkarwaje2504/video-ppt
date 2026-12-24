import type { Metadata } from "next";
import { Shot } from "@/components/lazy";
export const metadata: Metadata = { title: "Picture check", robots: { index: false } };
export default function ShotPage() { return <Shot />; }
