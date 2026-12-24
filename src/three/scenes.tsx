"use client";
import type { ComponentType } from "react";
import type { Values } from "@/data/types";
import type { ProductProps } from "./kit";
import { SugarLamp, Spinner } from "./products/desk";
import { DaysFrame, FirstDream, MagicMug, TentCard } from "./products/gifts";
import { CardHolder, TalkingTablet } from "./products/tablets";
import type { Frame, View } from "./Stage";

type Scene = { C: ComponentType<ProductProps>; frame: (v: Values) => Frame; design: (v: Values) => string; back?: View };
const f = (mid: [number, number, number], size: [number, number], az = 0, el = 9, zoom = 1): Frame => ({ mid, size, hero: { az, el, zoom } });

/** What to draw, how to frame it (mm) and which approved PPT picture it must match. */
export const SCENES: Record<string, Scene> = {
  "talking-tablet": {
    C: TalkingTablet, design: (v) => ({ pen: "p1-pen", doctor: "p1-doctor", bell: "p1-bell" })[String(v.design)]!,
    frame: (v) => (v.design === "doctor" ? f([0, 92, 10], [214, 224], 0, 8) : v.design === "bell" ? f([0, 58, 10], [246, 176], 0, 10) : f([0, 73, 10], [214, 192], 0, 8)),
  },
  "card-holder": { C: CardHolder, design: () => "p2", frame: (v) => (v.turn ? f([4, 72, 10], [214, 152], 0, 9) : f([0, 58, 8], [212, 126], 0, 10)) },
  "sugar-lamp": { C: SugarLamp, design: () => "p3", frame: () => f([4, 64, 8], [160, 152], 14, 9) },
  spinner: { C: Spinner, design: () => "p4", frame: () => f([0, 147, 0], [190, 302], 0, 2) },
  "magic-mug": { C: MagicMug, design: () => "p5", frame: (v) => (v.show === "two" ? f([0, 56, 0], [250, 118], 0, 13) : f([-14, 56, 0], [124, 122], 0, 13)) },
  "tent-card": { C: TentCard, design: () => "p6", back: { az: 156, el: 9 }, frame: () => f([4, 62, 6], [262, 146], 24, 9) },
  "first-dream": { C: FirstDream, design: () => "p7", frame: () => f([0, 105, 0], [206, 216], 0, 6) },
  "special-days": { C: DaysFrame, design: (v) => `p8-${v.day}`, frame: (v) => (v.day === "diabetes" ? f([0, 134, 20], [410, 270], 0, 4) : f([0, 166, -20], [224, 342], 0, 3)) },
};
