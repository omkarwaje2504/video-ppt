import fit from "./glyree-fit.json";
import slides from "./glyree-slides.json";
import { spots } from "./glyree-spots";
import type { Fit, Product, Project, Slide } from "./types";

const products: Product[] = [
  { id: "talking-tablet", slide: 2, brand: "sm", name: "The Talking Tablet Chit Pad", tag: "Tablet, drawer, chits", start: { design: "pen", drawer: 1, ring: 0 } },
  { id: "card-holder", slide: 4, brand: "m", name: "The Question Card Holder", tag: "Tablet, tray, 5 cards", start: { card: "thirst", turn: false } },
  { id: "sugar-lamp", slide: 7, brand: "sm", name: "The Sugar Cube Note Lamp", tag: "Beech, acrylic, LED", start: { text: "Check HbA1c every 3 months", light: true } },
  { id: "spinner", slide: 8, brand: "m", name: "The Double Action Spinner", tag: "12 areas, 2 pointers", start: { spin: 0 } },
  { id: "magic-mug", slide: 9, brand: "sm", name: "The Family Magic Mug", tag: "Ceramic, heat reveal", start: { show: "two", hot: true } },
  { id: "tent-card", slide: 11, brand: "m", name: "The Sugar Test Tent Card", tag: "Card, strip pocket", start: { take: false } },
  { id: "first-dream", slide: 13, brand: "sm", name: "My First Dream", tag: "8-inch acrylic cut-out", start: {} },
  { id: "special-days", slide: 14, brand: "both", name: "The Special Days Frame", tag: "Frame, metal, gold", start: { day: "doctors", fold: 0 } },
];

export const glyree: Project = {
  slug: "glyreebrandplan", name: "GlyreeBrandPlan", client: "Ipca", brands: "Glyree-SM and Glyree-M", about: "Eight personalised products that keep the two diabetes brands on the doctor's desk every day.",
  folder: "/glyree/deck", products, slides: slides as Slide[], spots: spots.map((s) => ({ ...s, ...(fit as unknown as Record<string, Fit>)[s.key] })),
};
