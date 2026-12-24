import { glyree } from "./glyree";
import type { Project } from "./types";
/** Add a new brand plan here and it gets its own page. */
export const projects: Project[] = [glyree];
export const findProject = (slug: string) => projects.find((p) => p.slug === slug.toLowerCase());
