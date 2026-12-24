"use client";
import dynamic from "next/dynamic";
/** 3D draws with the graphics card, so these load in the browser only, and only when needed. */
export const loadModel = () => import("./Model");
export const Model = dynamic(loadModel, { ssr: false });
export const Shot = dynamic(() => import("./Shot"), { ssr: false });
