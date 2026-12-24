import type { Spot } from "./types";

const day = (slide: number, key: string, pic: string): Spot => ({ key, slide, pic, id: "special-days", set: { day: key } });
/** Which picture on which slide becomes which 3D model. After a change here run: python tools/fit.py */
export const spots: Spot[] = [
  { key: "pen", slide: 2, pic: "Glyree-SM talking tablet", id: "talking-tablet" },
  { key: "doctor", slide: 3, pic: "A. Doctor Caricature", id: "talking-tablet", set: { design: "doctor" } },
  { key: "bell", slide: 3, pic: "B. Next-Patient Bell", id: "talking-tablet", set: { design: "bell" } },
  { key: "holder", slide: 4, pic: "Glyree-M question card holder", id: "card-holder" },
  { key: "card", slide: 5, pic: "Card back", id: "question-card", view: [180, 0] },
  { key: "lamp", slide: 7, pic: "Sugar cube note lamp", id: "sugar-lamp" },
  { key: "spinner", slide: 8, pic: "Glyree-M spinner", id: "spinner" },
  { key: "mug-left", slide: 9, pic: "Both sides of the mug", id: "magic-mug", set: { show: "one" }, area: [0, 0, 0.5, 1] },
  { key: "mug-right", slide: 9, pic: "Both sides of the mug", id: "magic-mug", set: { show: "one" }, view: [180, 13], area: [0.5, 0, 0.5, 1] },
  { key: "mug-hot", slide: 10, pic: "Hot water is poured", id: "magic-mug", set: { show: "one", hot: false }, then: { hot: true } },
  { key: "tent-front", slide: 11, pic: "Tent card with", id: "tent-card" },
  { key: "tent-back", slide: 12, pic: "Tent card back", id: "tent-card", view: [156, 9] },
  { key: "dream-front", slide: 13, pic: "Front: the doctor", id: "first-dream" },
  { key: "dream-back", slide: 13, pic: "Back: Glyree-SM", id: "first-dream", view: [180, 6] },
  { ...day(14, "doctors", "Doctors' Day frame"), key: "desk-frame" },
  { ...day(14, "diabetes", "Folding gold plaque"), key: "desk-plaque" },
  day(15, "obesity", "World Obesity"), day(15, "kidney", "World Kidney"), day(15, "health", "World Health"), day(15, "bp", "World Hypertension"),
  day(16, "doctors", "National Doctors"), day(16, "heart", "World Heart"), day(16, "sight", "World Sight"), day(16, "diabetes", "World Diabetes"),
];
