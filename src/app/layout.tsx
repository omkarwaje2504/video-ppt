import type { Metadata } from "next";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/handlee/latin-400.css";
import "@fontsource/poppins/latin-400.css";
import "./globals.css";

export const metadata: Metadata = { title: { default: "Brand Planner", template: "%s | Brand Planner" }, description: "Pharma brand plans you can turn around in 3D" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
