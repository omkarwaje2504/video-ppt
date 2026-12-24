"use client";
import dynamic from "next/dynamic";
/** The 3D view draws with the graphics card, so it is loaded in the browser only. */
export default dynamic(() => import("./Studio"), { ssr: false, loading: () => <div className="panel blue boot"><b>Opening the 3D studio</b></div> });
