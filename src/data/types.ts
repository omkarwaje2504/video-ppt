export type Values = Record<string, number | string | boolean>;
export type Brand = "sm" | "m" | "both";
export type Product = { id: string; slide: number; brand: Brand; name: string; tag: string; start: Values };

/** left, top, width, height in inches on a 10 x 5.625 slide, as in PowerPoint. */
export type Box = [number, number, number, number];
export type Run = { t: string; size: number; color: string; bold?: boolean; italic?: boolean; font?: string };
export type Para = { runs: Run[]; align?: "center" | "right"; bullet?: [string, number]; leading?: number };
export type Item = { box: Box; img?: string; alt?: string; fill?: string; round?: number; line?: [string, number]; text?: Para[]; anchor?: string; title?: boolean };
export type Slide = { bg: string; items: Item[] };

/** A product picture on a slide that opens in 3D. `fit` is measured by tools/fit.py, so the model sits exactly on the picture. */
export type Spot = { key: string; slide: number; pic: string; id: string; set?: Values; view?: [number, number]; then?: Values; area?: Box };
export type Fit = { frame: Box; canvas: Box; hit: Box };
export type Project = { slug: string; name: string; client: string; brands: string; about: string; folder: string; products: Product[]; slides: Slide[]; spots: (Spot & Fit)[] };
