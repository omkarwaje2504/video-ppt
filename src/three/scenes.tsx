"use client";
import type { ComponentType } from "react";
import type { Values } from "@/data/types";
import type { ProductProps } from "./kit";
import { SugarLamp, Spinner } from "./products/desk";
import { DaysFrame, FirstDream, MagicMug, TentCard } from "./products/gifts";
import { CardHolder, QuestionCard, TalkingTablet } from "./products/tablets";
import type { Frame } from "./Stage";

type Scene = { C: ComponentType<ProductProps>; frame: (v: Values) => Frame };
const f = (mid: [number, number, number], size: [number, number], az = 0, el = 9, back = 0): Frame => ({ mid, size, hero: { az, el }, back });

/** What to draw and how to frame it (mm). The middle is also the point it turns around. */
export const SCENES: Record<string, Scene> = {
  "talking-tablet": {
    C: TalkingTablet,
    frame: (v) => (v.design === "doctor" ? f([0, 92, 10], [214, 224], 0, 8, 0.12) : v.design === "bell" ? f([0, 58, 10], [246, 176], 0, 10, 0.16) : f([0, 73, 10], [214, 192], 0, 8, 0.12)),
  },
  "card-holder": { C: CardHolder, frame: (v) => (v.turn ? f([4, 72, 10], [214, 152], 0, 9) : f([0, 58, 8], [212, 126], 0, 10, 0.2)) },
  "question-card": { C: QuestionCard, frame: () => f([0, 27.2, 0], [90, 60], 0, 0) },
  "sugar-lamp": { C: SugarLamp, frame: () => f([4, 64, 8], [160, 152], 14, 9, 0.16) },
  spinner: { C: Spinner, frame: () => f([0, 147, 0], [190, 302], 0, 2) },
  "magic-mug": { C: MagicMug, frame: (v) => (v.show === "two" ? f([0, 56, 0], [250, 118], 0, 13) : f([0, 56, 0], [152, 122], 0, 13)) },
  "tent-card": { C: TentCard, frame: () => f([4, 62, 6], [262, 146], 24, 9) },
  "first-dream": { C: FirstDream, frame: () => f([0, 105, 0], [206, 216], 0, 6) },
  "special-days": { C: DaysFrame, frame: (v) => (v.day === "diabetes" ? f([0, 134, 20], [410, 270], 0, 4) : f([0, 166, -20], [224, 342], 0, 3)) },
};
