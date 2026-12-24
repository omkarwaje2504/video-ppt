"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Grid, Lightformer, OrbitControls } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import type { OrbitControls as Controls } from "three-stdlib";
import { Apart, STILL, type V3 } from "./kit";

export type View = { az: number; el: number; zoom?: number };
/** Camera framing: middle of the product and the width/height that must fit, in mm. */
export type Frame = { mid: V3; size: [number, number]; hero: View };
const S = 0.01, FOV = 17;

function backdrop(light: boolean, brand: "sm" | "m" | "both") {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 640; const g = c.getContext("2d")!;
  const glow = (x: number, y: number, r: number, s: string) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, s); q.addColorStop(1, s.slice(0, 7) + "00"); g.fillStyle = q; g.fillRect(0, 0, 1024, 640); };
  if (light) {                                                      // same soft colours as the PPT pages
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 640);
    glow(40, 640, 620, "#bfe3cdff"); glow(1000, 620, 640, brand === "sm" ? "#fbd3b0ff" : "#b5def5ff");
    if (brand === "both") glow(520, 700, 420, "#fbe0c8ff");
  } else {
    g.fillStyle = "#07090f"; g.fillRect(0, 0, 1024, 640); glow(512, 330, 560, "#1c2740ff"); glow(512, 300, 300, "#24314fbb");
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function Backdrop({ light, brand }: { light: boolean; brand: "sm" | "m" | "both" }) {
  const scene = useThree((s) => s.scene), t = useMemo(() => backdrop(light, brand), [light, brand]);
  useEffect(() => { scene.background = t; return () => { scene.background = null; t.dispose(); }; }, [scene, t]);
  return null;
}

/** Photo-studio light: big soft boxes give the long clean reflections seen in the design pictures. */
function Studio({ power, light }: { power: number; light: boolean }) {
  const key = useRef<THREE.DirectionalLight>(null);
  useFrame(({ camera, controls, scene }) => {                        // like a turntable: the lights stay with the viewer, so every side is well lit
    const c = (controls as unknown as Controls | null)?.target, a = Math.atan2(camera.position.x - (c?.x ?? 0), camera.position.z - (c?.z ?? 0));
    scene.environmentRotation.y = a; key.current?.position.set(-2.6 * Math.cos(a) + 6.8 * Math.sin(a), 4.2, 2.6 * Math.sin(a) + 6.8 * Math.cos(a));
  });
  return (
    <>
      <Environment resolution={512} frames={1} key={light ? "l" : "d"} environmentIntensity={0.88 * power}>
        <color attach="background" args={[light ? "#8a8c93" : "#6c6f77"]} />
        <mesh scale={40} rotation={[Math.PI / 2, 0, 0]} position={[0, -6, 0]}><planeGeometry /><meshBasicMaterial color={light ? "#a6a8ad" : "#62656d"} side={THREE.DoubleSide} /></mesh>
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
      <directionalLight ref={key} position={[-2.6, 4.2, 6.8]} intensity={1.95 * power} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.012} shadow-radius={7}
        shadow-camera-left={-2.6} shadow-camera-right={2.6} shadow-camera-top={3.4} shadow-camera-bottom={-1.6} shadow-camera-near={1} shadow-camera-far={16} />
    </>
  );
}

function Rig({ frame, view, spin, still, apart }: { frame: Frame; view: { v: View; n: number }; spin: boolean; still: boolean; apart: RefObject<number> }) {
  const { camera, size } = useThree(), ctl = useRef<Controls>(null), anim = useRef<{ t: number; a: THREE.Vector3; b: THREE.Vector3; m0: THREE.Vector3; m1: THREE.Vector3 } | null>(null), first = useRef(true);
  const was = useRef(0), wide = (a: number) => 1 + 0.5 * a, lift = frame.size[1] * 0.16 * S;     // room for the parts when it is taken apart
  const key = `${frame.mid}|${frame.size}|${view.n}|${size.width}x${size.height}`;
  useEffect(() => {
    const { az, el, zoom = 1 } = view.v, asp = size.width / size.height, t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const [w, h] = frame.size, d = (Math.max(h / 2 / t, w / 2 / t / asp) * 1.1 * S) / zoom * wide(apart.current) + 0.35; was.current = apart.current;
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el), m = new THREE.Vector3(...frame.mid).multiplyScalar(S); m.y += lift * apart.current;
    const p = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d).add(m);
    if (first.current || still) { camera.position.copy(p); ctl.current?.target.copy(m); ctl.current?.update(); first.current = false; }
    else anim.current = { t: 0, a: camera.position.clone(), b: p, m0: ctl.current!.target.clone(), m1: m };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useFrame((_, dt) => {
    const q = anim.current, c = ctl.current; if (!c) return;
    if (!q && Math.abs(apart.current - was.current) > 0.0005) {     // step back while the parts slide out, keep the angle the user chose
      const k = wide(apart.current) / wide(was.current), dy = lift * (apart.current - was.current), o = camera.position.clone().sub(c.target).multiplyScalar(k);
      c.target.y += dy; camera.position.copy(c.target).add(o); was.current = apart.current;
    }
    if (!q) return;
    q.t = Math.min(1, q.t + Math.min(dt, 0.05) / 0.9); const k = 1 - (1 - q.t) ** 3;
    c.target.lerpVectors(q.m0, q.m1, k);                            // swing around the product instead of cutting through it
    const s0 = new THREE.Spherical().setFromVector3(q.a.clone().sub(q.m0)), s1 = new THREE.Spherical().setFromVector3(q.b.clone().sub(q.m1));
    let dth = s1.theta - s0.theta; dth -= Math.round(dth / (2 * Math.PI)) * 2 * Math.PI;
    camera.position.setFromSphericalCoords(s0.radius + (s1.radius - s0.radius) * k, s0.phi + (s1.phi - s0.phi) * k, s0.theta + dth * k).add(c.target);
    if (q.t >= 1) anim.current = null;
  });
  const reach = Math.max(...frame.size) * S;
  return <OrbitControls ref={ctl as never} makeDefault enableDamping dampingFactor={0.07} rotateSpeed={0.85} minDistance={reach * 0.7} maxDistance={reach * 8} maxPolarAngle={Math.PI * 0.53}
    autoRotate={spin} autoRotateSpeed={1.3} onStart={() => { anim.current = null; }} />;
}

/** Tells the page (and the picture checker) when everything is loaded and drawn. */
function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => { if (n.current < 9 && ++n.current === 8) onReady(); });
  return null;
}

export default function Stage(p: { children: ReactNode; frame: Frame; view: { v: View; n: number }; spin: boolean; light: boolean; brand: "sm" | "m" | "both"; power: number; apart: RefObject<number>; still?: boolean; id: string; clear?: boolean; onReady: () => void }) {
  STILL.on = !!p.still;
  return (
    <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 2]} camera={{ fov: FOV, near: 0.05, far: 80, position: [0, 2, 9] }}
      gl={{ antialias: true, toneMapping: THREE.CustomToneMapping, powerPreference: "high-performance", preserveDrawingBuffer: !!p.still }}>
      {!p.clear && <Backdrop light={p.light} brand={p.brand} />}
      <Studio power={p.power} light={p.light} />
      <Rig frame={p.frame} view={p.view} spin={p.spin} still={!!p.still} apart={p.apart} />
      {!p.light && !p.clear && <Grid position={[0, -0.012, 0]} args={[10, 10]} infiniteGrid cellSize={0.5} sectionSize={2.5} cellThickness={0.6} sectionThickness={1} cellColor="#1d2a44" sectionColor="#2f466f" fadeDistance={15} fadeStrength={2.4} />}
      <Suspense fallback={null}>
        <Apart.Provider value={p.apart}>
          <group scale={S} key={p.id}>{p.children}</group>
        </Apart.Provider>
        <ContactShadows key={"s" + p.id + p.light} position={[0, -0.004, 0]} scale={7} far={1.6} blur={1.9} resolution={1024} opacity={p.light ? 0.42 : 0.85} color={p.light ? "#3a4650" : "#000000"} />
        <Ready key={"r" + p.id} onReady={p.onReady} />
      </Suspense>
    </Canvas>
  );
}
