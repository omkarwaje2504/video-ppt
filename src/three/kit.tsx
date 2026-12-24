"use client";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { createContext, useContext, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";

export type Geo = THREE.BufferGeometry;
export type V3 = [number, number, number];
export type Values = Record<string, number | string | boolean>;
/** Every product draws in millimetres: Y up, floor at 0, front towards +Z. */
export type ProductProps = { v: Values; report?: (text: string[]) => void };

/* Print-true colours: nothing changes up to 90% brightness, then each channel rolls off softly, so highlights turn clean white like in the design pictures. */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }",
  "vec3 CustomToneMapping( vec3 color ) { color = max( ( color * toneMappingExposure - .006 ) / .994, 0. ); return mix( color, 1. - .01 / max( color - .8, .1 ), step( .9, color ) ); }");
/* Lacquer at a very flat angle would turn the outermost pixel dark; keep it from going fully edge-on. */
THREE.ShaderLib.physical.fragmentShader = THREE.ShaderLib.physical.fragmentShader.replace("saturate( dot( geometryClearcoatNormal, geometryViewDir ) )", "clamp( dot( geometryClearcoatNormal, geometryViewDir ), .16, 1. )");

/* A little stronger lacquer reflection than plain varnish: gives the crisp white shine lines along the rounded edges. */
THREE.ShaderChunk.lights_physical_fragment = THREE.ShaderChunk.lights_physical_fragment.replace("material.clearcoatF0 = vec3( 0.04 );", "material.clearcoatF0 = vec3( 0.07 );");

const BASE = "/glyree";
export const GREEN = "#078a43", ORANGE = "#f47813", BLUE = "#0a86d6", WHITE = "#e7e6eb", RED = "#d3141c";

/** Parts of a Sculta model, by name, in millimetres. */
export function useParts(name: string) {
  const { scene } = useGLTF(`${BASE}/models/${name}.glb`);
  return useMemo(() => {
    const out: Record<string, Geo> = {};
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) out[m.name] = m.geometry.clone().applyMatrix4(m.matrixWorld).scale(1000, 1000, 1000);
    });
    return out;
  }, [scene]);
}

export function useArt(name: string, set?: (t: THREE.Texture) => void) {
  return useTexture(`${BASE}/tex/${name}.webp`, (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; set?.(t); t.needsUpdate = true;
  });
}

/** Lay artwork flat on a part: rect = left, bottom, right, top in mm. axis "z" = front view, "-z" = back view, "y" = from above. */
export function flatUV(g: Geo, [x0, y0, x1, y1]: number[], axis: "z" | "-z" | "y" = "z") {
  const c = g.clone(), p = c.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const a = axis === "-z" ? -p.getX(i) : p.getX(i), b = axis === "y" ? -p.getZ(i) : p.getY(i);
    uv[i * 2] = (a - x0) / (x1 - x0); uv[i * 2 + 1] = (b - y0) / (y1 - y0);
  }
  c.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return c;
}

/** Surface pattern (wood, metal) from all sides, `size` mm per repeat; grain runs along `along`. */
export function boxUV(g: Geo, size: number, along: "x" | "y" = "x", shift = 0) {
  const c = g.index ? g.toNonIndexed() : g.clone(), p = c.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); d.fromBufferAttribute(p, i + 2).sub(a); b.cross(d);
    const nx = Math.abs(b.x), ny = Math.abs(b.y), nz = Math.abs(b.z);
    for (let k = i; k < i + 3; k++) {
      const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k);
      let u = X, v = Y;
      if (nx > ny && nx > nz) u = Z; else if (ny > nz) v = Z;
      if (along === "y") [u, v] = [v, u];
      uv[k * 2] = u / size + shift; uv[k * 2 + 1] = v / size + shift * 0.37;
    }
  }
  c.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return c;
}

/** Split a part into the faces that look along +Z / -Z and the rest, so only the printed side carries the print. */
export function splitFaces(g: Geo, dir: 1 | -1 = 1, limit = 0.5): [Geo, Geo] {
  const c = g.index ? g.toNonIndexed() : g.clone(), p = c.attributes.position, hit: number[] = [], rest: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); d.fromBufferAttribute(p, i + 2).sub(a); b.cross(d).normalize();
    (b.z * dir > limit ? hit : rest).push(i, i + 1, i + 2);
  }
  const pick = (l: number[]) => {
    const o = new THREE.BufferGeometry();
    for (const k of Object.keys(c.attributes)) {
      const s = c.attributes[k] as THREE.BufferAttribute, n = s.itemSize, arr = new Float32Array(l.length * n);
      l.forEach((j, i) => { for (let q = 0; q < n; q++) arr[i * n + q] = s.array[j * n + q]; });
      o.setAttribute(k, new THREE.BufferAttribute(arr, n));
    }
    return o;
  };
  return [pick(hit), pick(rest)];
}

/** Colour blend printed across a part. stops: [position 0-1, colour]. */
export function useGradient(stops: [number, string][], from = [0, 0], to = [1, 0]) {
  const key = JSON.stringify([stops, from, to]);
  return useMemo(() => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 256;
    const g = c.getContext("2d")!, l = g.createLinearGradient(from[0] * 1024, from[1] * 256, to[0] * 1024, to[1] * 256);
    stops.forEach(([p, s]) => l.addColorStop(p, s)); g.fillStyle = l; g.fillRect(0, 0, 1024, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

type Mat = { color?: string; map?: THREE.Texture | null; [k: string]: unknown };
/** Glossy moulded plastic with a clear lacquer. */
export const Gloss = (p: Mat) => <meshPhysicalMaterial roughness={0.4} specularIntensity={0.25} clearcoat={1} clearcoatRoughness={0.05} {...p} />;
export const Plastic = (p: Mat) => <meshPhysicalMaterial color={WHITE} roughness={0.42} specularIntensity={0.3} clearcoat={0.85} clearcoatRoughness={0.1} {...p} />;
export const Paper = (p: Mat) => <meshStandardMaterial color="#fbfaf7" roughness={0.88} {...p} />;
/** Dark photo studio with a few bright soft boxes: this is what makes polished chrome look like chrome. */
let room: THREE.Texture | null = null;
function chromeRoom() {
  if (room) return room;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!, l = g.createLinearGradient(0, 0, 0, 512);
  ([[0, "#ffffff"], [0.13, "#e9ebee"], [0.2, "#8a8d92"], [0.34, "#45484d"], [0.46, "#62656b"], [0.5, "#c9ccd1"], [0.56, "#8d9095"], [0.75, "#d6d8dc"], [1, "#f2f2f4"]] as [number, string][]).forEach(([p, s]) => l.addColorStop(p, s));
  g.fillStyle = l; g.fillRect(0, 0, 1024, 512); g.filter = "blur(5px)"; g.fillStyle = "#ffffff";
  for (const [x, w] of [[90, 58], [330, 30], [610, 64], [820, 34]]) g.fillRect(x, 84, w, 158);
  g.fillStyle = "#0d0e10"; for (const x of [170, 400, 700, 900]) g.fillRect(x, 96, 46, 150);
  room = new THREE.CanvasTexture(c); room.mapping = THREE.EquirectangularReflectionMapping; room.colorSpace = THREE.SRGBColorSpace; return room;
}
/** Bright, even room for flat brushed metal: soft light bands, so gold looks gold from every side. */
let bright: THREE.Texture | null = null;
export function metalRoom() {
  if (bright) return bright;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!, l = g.createLinearGradient(0, 0, 0, 512);
  ([[0, "#ffffff"], [0.3, "#dcdcdc"], [0.44, "#ffffff"], [0.56, "#f1f1f1"], [0.75, "#bdbdbd"], [1, "#9a9a9a"]] as [number, string][]).forEach(([p, s]) => l.addColorStop(p, s));
  g.fillStyle = l; g.fillRect(0, 0, 1024, 512); g.filter = "blur(26px)"; g.fillStyle = "rgba(70,70,76,.5)"; for (let x = 60; x < 1024; x += 256) g.fillRect(x, -40, 74, 600);
  bright = new THREE.CanvasTexture(c); bright.mapping = THREE.EquirectangularReflectionMapping; bright.colorSpace = THREE.SRGBColorSpace; return bright;
}
export const Chrome = (p: Mat) => <meshStandardMaterial color="#eceef2" metalness={1} roughness={0.05} envMap={chromeRoom()} envMapIntensity={1.15} {...p} />;
export const Brass = (p: Mat) => <meshStandardMaterial color="#d8a540" metalness={1} roughness={0.24} envMapIntensity={1.2} {...p} />;
/** Clear acrylic part: refracting body plus the grey-white lines that real cut acrylic shows on its edges. */
export function Clear({ g, thickness = 3, tint = "#9aa7b2", order = 3 }: { g: Geo; thickness?: number; tint?: string; order?: number }) {
  const edge = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(tint) } },
    vertexShader: "varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "varying vec3 n, v; uniform vec3 c; void main(){ float f = 1. - abs(dot(normalize(n), normalize(v))); float dark = smoothstep(.35, .95, f); float lite = smoothstep(.62, .72, f) * smoothstep(.86, .76, f); gl_FragColor = vec4(mix(c, vec3(1.), lite), .03 + dark * .5 + lite * .45); }",
  }), [tint]);
  const lines = useMemo(() => new THREE.EdgesGeometry(g, 24), [g]);
  return (
    <>
      <mesh geometry={g} renderOrder={order} castShadow><Acrylic thickness={thickness} /></mesh><mesh geometry={g} renderOrder={order + 1} material={edge} />
      <lineSegments geometry={lines} renderOrder={order + 2}><lineBasicMaterial color="#8b9aa8" transparent opacity={0.42} depthWrite={false} /></lineSegments>
    </>
  );
}
export const Acrylic = (p: Mat) => (
  <meshPhysicalMaterial color="#ffffff" transmission={1} roughness={0.03} ior={1.45} thickness={2} attenuationColor="#eef3f6" attenuationDistance={160}
    specularIntensity={1} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={1.15} {...p} />
);

/** Flat print laid on a surface (logo, name, photo). */
export function Print({ art, w, h, at, rot, mat, order = 0 }: { art: string; w: number; h?: number; at: V3; rot?: V3; mat?: Mat; order?: number }) {
  const t = useArt(art), img = t.image as { width: number; height: number };
  return (
    <mesh position={at} rotation={rot} renderOrder={order} receiveShadow>
      <planeGeometry args={[w, h ?? (w * img.height) / img.width]} />
      <meshPhysicalMaterial map={t} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} roughness={0.42} specularIntensity={0.25} clearcoat={0.85} clearcoatRoughness={0.1} {...mat} />
    </mesh>
  );
}

/** Moulded organ or raised logo from the relief files. */
export function Relief({ g, art, at, scale = 1, mat }: { g: Geo; art: string; at: V3; scale?: number; mat?: Mat }) {
  const t = useArt(art);
  return (
    <mesh geometry={g} position={at} scale={scale} castShadow receiveShadow>
      <meshPhysicalMaterial map={t} alphaTest={0.5} roughness={0.42} specularIntensity={0.25} clearcoat={0.9} clearcoatRoughness={0.12} {...mat} />
    </mesh>
  );
}

export const Apart = createContext<RefObject<number> | null>(null);
/** A piece that slides out along `by` (mm) when the user takes the product apart, so the joints can be seen. */
export function Piece({ by, children, ...p }: { by: V3; children: ReactNode; position?: V3; rotation?: V3; scale?: number }) {
  const ref = useRef<THREE.Group>(null), amount = useContext(Apart);
  useFrame(() => { const k = amount?.current ?? 0; ref.current?.position.set(by[0] * k, by[1] * k, by[2] * k); });
  return <group {...p}><group ref={ref}>{children}</group></group>;
}

/** Smoothly follows a target value; returns the live number. */
export function useEase(target: number, speed = 5) {
  const r = useRef(target);
  useFrame((_, dt) => { r.current = STILL.on ? target : THREE.MathUtils.damp(r.current, target, speed, Math.min(dt, 0.05)); });
  return r;
}
/** Used by the picture checker: no movement, everything at its end position. */
export const STILL = { on: false };

export const M = ({ g, children, ...p }: { g: Geo; children: ReactNode; [k: string]: unknown }) => <mesh geometry={g} castShadow receiveShadow {...p}>{children}</mesh>;
