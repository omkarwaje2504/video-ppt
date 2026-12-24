export type Control =
  | { key: string; kind: "choice"; label: string; options: { value: string; label: string }[]; when?: [string, string] }
  | { key: string; kind: "toggle"; label: string; on: string; off: string; when?: [string, string] }
  | { key: string; kind: "press"; label: string; button: string; when?: [string, string] }
  | { key: string; kind: "range"; label: string; when?: [string, string] }
  | { key: string; kind: "text"; label: string; max: number; when?: [string, string] };
export type Values = Record<string, number | string | boolean>;
export type Product = {
  id: string; no: number; brand: "sm" | "m" | "both"; name: string; line: string; tag: string;
  use: string; features: string[]; special: [string, string]; cabin: [string, string];
  controls: Control[]; start: Values;
};
export type Project = { slug: string; name: string; client: string; brands: string; about: string; products: Product[] };
