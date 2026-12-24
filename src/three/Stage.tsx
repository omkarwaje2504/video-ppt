"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import type { Box, Brand } from "@/data/types";
import { Apart, STILL, type V3 } from "./kit";

/** Camera direction in degrees: az = round the product, el = height above it. */
export type View = { az: number; el: number };
/** Camera framing: middle of the product (it turns around this point) and the width/height that must fit, in mm. `back` = how far the view eases back at a quarter turn, for deep products. */
export type Frame = { mid: V3; size: [number, number]; hero: View; back?: number };
const S = 0.01, FOV = 17, RAD = Math.PI / 180;

function backdrop(brand: Brand) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 640; const g = c.getContext("2d")!;
  const glow = (x: number, y: number, r: number, s: string) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, s); q.addColorStop(1, s.slice(0, 7) + "00"); g.fillStyle = q; g.fillRect(0, 0, 1024, 640); };
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 640);              // same soft colours as the PPT pages
  glow(40, 640, 620, "#bfe3cdff"); glow(1000, 620, 640, brand === "sm" ? "#fbd3b0ff" : "#b5def5ff");
  if (brand === "both") glow(520, 700, 420, "#fbe0c8ff");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function Backdrop({ brand }: { brand: Brand }) {
  const scene = useThree((s) => s.scene), t = useMemo(() => backdrop(brand), [brand]);
  useEffect(() => { scene.background = t; return () => { scene.background = null; t.dispose(); }; }, [scene, t]);
  return null;
}

/** Photo-studio light: big soft boxes give the long clean reflections seen in the design pictures. */
function Studio({ angle }: { angle: RefObject<number> }) {
  const key = useRef<THREE.DirectionalLight>(null);
  useFrame(({ scene }) => {                                          // like a turntable: the lights stay with the viewer, so every side is well lit
    const a = angle.current; scene.environmentRotation.y = a; key.current?.position.set(-2.6 * Math.cos(a) + 6.8 * Math.sin(a), 4.2, 2.6 * Math.sin(a) + 6.8 * Math.cos(a));
  });
  return (
    <>
      <Environment resolution={512} frames={1} environmentIntensity={0.88}>
        <color attach="background" args={["#8a8c93"]} />
        <mesh scale={40} rotation={[Math.PI / 2, 0, 0]} position={[0, -6, 0]}><planeGeometry /><meshBasicMaterial color="#a6a8ad" side={THREE.DoubleSide} /></mesh>
        <Lightformer form="rect" intensity={0.9} position={[0, 9, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 8, 1]} />
        <Lightformer form="rect" intensity={7.4} position={[-0.8, 7.6, 6.4]} target={[0, 0.6, 0]} scale={[8.5, 1.7, 1]} />
        <Lightformer form="rect" intensity={6.5} position={[-8, 3.4, 5]} target={[0, 0.8, 0]} scale={[1.5, 8, 1]} />
        <Lightformer form="rect" intensity={4.5} position={[8, 3.2, 4.4]} target={[0, 0.8, 0]} scale={[1.2, 8, 1]} />
        <Lightformer form="rect" intensity={0.9} position={[0, 5, 11]} rotation={[0, Math.PI, 0]} scale={[11, 6, 1]} />
        <Lightformer form="rect" intensity={1.7} position={[0, 4, -10]} scale={[14, 5, 1]} />
        <Lightformer form="rect" intensity={1} color="#1b1d21" position={[0, -3.1, 12]} rotation={[0, Math.PI, 0]} scale={[16, 9, 1]} />
        <Lightformer form="rect" intensity={0.02} color="#101114" position={[-4.6, 2, 9]} rotation={[0, Math.PI, 0]} scale={[1.6, 8, 1]} />
        <Lightformer form="rect" intensity={0.02} color="#101114" position={[4.6, 2, 9]} rotation={[0, Math.PI, 0]} scale={[1.6, 8, 1]} />
      </Environment>
      <directionalLight ref={key} position={[-2.6, 4.2, 6.8]} intensity={1.95} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.012} shadow-radius={7}
        shadow-camera-left={-2.6} shadow-camera-right={2.6} shadow-camera-top={3.4} shadow-camera-bottom={-1.6} shadow-camera-near={1} shadow-camera-far={16} />
    </>
  );
}

/** Fixed camera height and distance; `turn` (radians) is the only thing that moves, always round the upright axis. */
function Rig({ frame, view, turn, angle, place }: { frame: Frame; view: View; turn?: RefObject<number>; angle: RefObject<number>; place?: { frame: Box; canvas: Box } }) {
  const { camera, size, invalidate } = useThree(), now = useRef(0);
  useLayoutEffect(() => {                                             // the picture area can be smaller than the drawing area, so a turning corner is never cut off
    if (!place) return;
    const c = camera as THREE.PerspectiveCamera, f = place.frame, b = place.canvas;
    c.aspect = f[2] / f[3]; c.setViewOffset(f[2], f[3], b[0] - f[0], b[1] - f[1], b[2], b[3]);
  }, [camera, place, size]);
  useFrame((_, dt) => {
    const to = turn?.current ?? 0; now.current = STILL.on ? to : THREE.MathUtils.damp(now.current, to, 9, Math.min(dt, 0.05));
    if (Math.abs(to - now.current) > 0.0005) invalidate();
    const a = view.az * RAD + now.current, e = view.el * RAD, t = Math.tan((FOV / 2) * RAD), [w, h] = frame.size, asp = place ? place.frame[2] / place.frame[3] : size.width / size.height;
    const d = Math.max(h / 2 / t, w / 2 / t / asp) * 1.1 * S * (1 + (frame.back ?? 0) * Math.sin(now.current) ** 2) + 0.35, [x, y, z] = frame.mid; angle.current = a;
    camera.position.set(x * S + Math.sin(a) * Math.cos(e) * d, y * S + Math.sin(e) * d, z * S + Math.cos(a) * Math.cos(e) * d); camera.lookAt(x * S, y * S, z * S);
  });
  return null;
}

/** Tells the page (and the picture checker) when everything is loaded and drawn. */
function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => { if (n.current < 9 && ++n.current === 8) onReady(); });
  return null;
}

type Props = { children: ReactNode; frame: Frame; view?: View; turn?: RefObject<number>; place?: { frame: Box; canvas: Box }; brand?: Brand; still?: boolean; apart?: number; moving?: boolean; onReady: () => void };
/** One product on a clear background; give a `brand` to get the PPT page colours behind it. */
export default function Stage(p: Props) {
  STILL.on = !!p.still;
  const angle = useRef(0), apart = useRef(p.apart ?? 0);
  return (
    <Canvas style={{ pointerEvents: "none" }} shadows={{ type: THREE.PCFShadowMap }} dpr={p.still ? 1 : [1.5, 2]} frameloop={p.moving ? "always" : "demand"} camera={{ fov: FOV, near: 0.05, far: 80, position: [0, 2, 9], manual: !!p.place }}
      gl={{ antialias: true, toneMapping: THREE.CustomToneMapping, powerPreference: "high-performance", preserveDrawingBuffer: !!p.still }}>
      {p.brand && <Backdrop brand={p.brand} />}
      <Rig frame={p.frame} view={p.view ?? p.frame.hero} turn={p.turn} angle={angle} place={p.place} />
      <Studio angle={angle} />
      <Suspense fallback={null}>
        <Apart.Provider value={apart}><group scale={S}>{p.children}</group></Apart.Provider>
        <ContactShadows position={[0, -0.004, 0]} scale={7} far={1.6} blur={1.9} resolution={1024} opacity={0.42} color="#3a4650" />
        <Ready onReady={p.onReady} />
      </Suspense>
    </Canvas>
  );
}
