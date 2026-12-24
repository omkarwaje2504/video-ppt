"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { boxUV, Brass, flatUV, Gloss, M, metalRoom, Paper, Piece, Plastic, Print, splitFaces, useArt, useEase, useParts, type Geo, type ProductProps, type V3 } from "../kit";

const repeat = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; };
const deg = THREE.MathUtils.degToRad;

/** Product 5: ceramic mug with the full wrap print under a black coat that clears as hot coffee rises. */
export function MagicMug({ v }: ProductProps) {
  const p = useParts("mug"), art = useArt("mug_wrap", (t) => { t.wrapS = THREE.RepeatWrapping; });
  const hot = useEase(v.hot ? 1 : 0, 1.5), coffee = useRef<THREE.Group>(null), steam = useRef<THREE.Group>(null), coffee2 = useRef<THREE.Group>(null), steam2 = useRef<THREE.Group>(null);
  const uni = useMemo(() => ({ art: { value: art }, heat: { value: 1 } }), [art]);
  const mat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.4, specularIntensity: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
    m.onBeforeCompile = (s) => {
      s.uniforms.art = uni.art; s.uniforms.heat = uni.heat;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vP; uniform sampler2D art; uniform float heat; float cold;")
        .replace("#include <map_fragment>", `
          float rr = length(vP.xz); float outside = smoothstep(40.2, 40.7, rr) + (1. - step(6., vP.y)) * step(30., rr); outside = clamp(outside, 0., 1.);
          float raw = atan(vP.x, vP.z) / 6.2831853; vec2 a = vec2(.25 + raw, vP.y / 103.);
          vec2 dx = dFdx(a), dy = dFdy(a); vec2 b = vec2(.25 + fract(raw + .5) - .5, a.y); if (abs(dx.x) + abs(dy.x) > .5) { dx = dFdx(b); dy = dFdy(b); }
          if (abs(dx.x) + abs(dy.x) > .5) { dx = vec2(.0002, 0.); dy = vec2(0., .0004); }
          vec3 pr = textureGrad(art, vec2(a.x, clamp(a.y, .003, .997)), dx, dy).rgb; pr = mix(pr, vec3(.95, .945, .95), smoothstep(.985, .999, a.y)); pr *= vec3(.965, .96, .965);
          float level = mix(-.3, 1.32, heat); cold = outside * smoothstep(level - .16, level + .1, vP.y / 111.);
          diffuseColor.rgb = mix(mix(vec3(.93, .925, .93), pr, outside), vec3(.0125, .0125, .0135), cold);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .46, cold);")
        .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= 1. - cold * .82;");
    };
    return m;
  }, [uni]);
  const top = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; g.fillStyle = "#170a04"; g.fillRect(0, 0, 512, 512);
    const q = g.createRadialGradient(256, 256, 150, 256, 256, 256); q.addColorStop(0, "rgba(40,18,6,0)"); q.addColorStop(0.8, "rgba(74,38,12,.55)"); q.addColorStop(0.93, "rgba(168,108,44,.95)"); q.addColorStop(1, "rgba(214,160,84,1)"); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
    let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 900; i++) { const a = r() * 7, d = 256 - r() ** 1.7 * 34, z = 1 + r() * 4; g.beginPath(); g.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, z, 0, 7); g.fillStyle = `rgba(${200 + r() * 50},${150 + r() * 50},${80 + r() * 50},${0.25 + r() * 0.45})`; g.fill(); g.strokeStyle = "rgba(80,40,10,.5)"; g.lineWidth = 0.7; g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const smoke = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 1 } }, vertexShader: "varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 q; uniform float t, a; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec2 p = q; p.x += (n(vec2(q.y*3. - t*.5, t*.15)) - .5) * .5 * q.y; float w = n(vec2(p.x*7., p.y*2.2 - t*.55)) * n(vec2(p.x*3.+4., p.y*3. - t*.8)); float e = smoothstep(0., .3, p.x) * smoothstep(1., .7, p.x) * smoothstep(0., .12, q.y) * smoothstep(1., .35, q.y); gl_FragColor = vec4(vec3(.95), w * e * .55 * a); }`,
  }), []);
  useFrame(({ clock, camera }) => {
    uni.heat.value = hot.current; smoke.uniforms.t.value = clock.elapsedTime; smoke.uniforms.a.value = THREE.MathUtils.smoothstep(hot.current, 0.6, 1);
    for (const c of [coffee.current, coffee2.current]) if (c) { c.position.y = 8 + 99 * hot.current; c.visible = hot.current > 0.02; }
    const face = Math.atan2(camera.position.x, camera.position.z); if (steam.current) { steam.current.rotation.y = face; steam.current.visible = hot.current > 0.5; } if (steam2.current) { steam2.current.rotation.y = face - Math.PI; steam2.current.visible = hot.current > 0.5; }
  });
  const two = v.show === "two";
  const one = (x: number, back: boolean, refs: boolean) => (
    <group key={x} position={[x, 0, 0]} rotation={[0, back ? Math.PI : 0, 0]}>
      <mesh geometry={p.outer} material={mat} castShadow receiveShadow />
      <M g={p.handle}><meshPhysicalMaterial color="#1f1f21" roughness={0.42} clearcoat={0.3} clearcoatRoughness={0.3} /></M>
      <group ref={refs ? coffee : coffee2}><mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[37.5, 96]} /><meshPhysicalMaterial map={top} roughness={0.22} specularIntensity={0.05} /></mesh></group>
      <group ref={refs ? steam : steam2} position={[0, 150, 0]}><mesh material={smoke} renderOrder={9}><planeGeometry args={[66, 92]} /></mesh></group>
    </group>
  );
  return <group>{one(two ? -46 : 0, false, true)}{two && one(46, true, false)}</group>;
}

const LEAN = deg(17), TOP = 137.5 * Math.cos(LEAN) + 1.2;
/** Product 6: folded card, printed both sides, with a real die-cut pocket and sealed foil strips. */
export function TentCard({ v }: ProductProps) {
  const p = useParts("tent"), foil = useParts("foil").foil, grain = useArt("grain", repeat), front = useArt("tent_front"), back = useArt("tent_back"), pocket = useArt("tent_pocket");
  const [face, rest] = useMemo(() => splitFaces(flatUV(p.panel, [-125, -137.5, 125, 0]), 1, 0.9), [p]);
  const [pf, pr] = useMemo(() => splitFaces(flatUV(p.pocket_front, [0, 0, 72, 46]), 1, 0.6), [p]);
  const card = { color: "#dcdcdc", roughness: 0.6, specularIntensity: 0.2 }, take = useEase(v.take ? 1 : 0, 4), strip = useRef<THREE.Group>(null);
  useFrame(() => { const k = take.current; strip.current?.position.set(0, 26 * k, 4 * Math.min(1, k * 2)); if (strip.current) strip.current.rotation.z = -0.1 * k; });
  const white = <Paper color="#e6e6e9" roughness={0.6} side={THREE.DoubleSide} />;
  const pouch = (i: number, x: number, y: number, r: number, z: number) => {
    const m = <group key={i} position={[36 + x, y, z]} rotation={[0, 0, deg(r)]}><mesh geometry={foil} castShadow receiveShadow scale={[1, 1, 0.8]}><meshPhysicalMaterial color="#a6a8ad" metalness={0.9} roughness={0.4} bumpMap={grain} bumpScale={0.15} side={THREE.DoubleSide} /></mesh></group>;
    return i === 2 ? <group key={i} ref={strip}>{m}</group> : m;
  };
  const panel = (t: THREE.Texture) => <><mesh geometry={face} castShadow receiveShadow><meshPhysicalMaterial map={t} {...card} /></mesh><mesh geometry={rest} castShadow receiveShadow>{white}</mesh></>;
  return (
    <group position={[0, TOP, 0]}>
      <mesh geometry={p.fold} position={[0, -0.6, 0]}><Paper color="#ffffff" roughness={0.5} /></mesh>
      <group rotation={[-LEAN, 0, 0]}>
        {panel(front)}
        <group position={[47.8, -115.6, 0]}>
          <Piece by={[0, 34, 10]}>{[[0, -26.5, 45, 10, 0.5], [4, 26.5, 45, -10, 0.6], [1, -13.6, 48.4, 4.2, 1.5], [3, 13.6, 48.4, -4.2, 1.6], [2, 0, 50, 0, 2.5]].map((q) => pouch(q[0], q[1], q[2], q[3], q[4]))}</Piece>
          <Piece by={[0, 0, 34]}>
            <mesh geometry={pf} castShadow receiveShadow><meshPhysicalMaterial map={pocket} {...card} /></mesh><mesh geometry={pr} castShadow receiveShadow>{white}</mesh>
            <mesh geometry={p.pocket_sides} position={[0.25, 0.25, 0]} scale={[0.993, 0.989, 0.96]} castShadow receiveShadow>{white}</mesh>
          </Piece>
        </group>
      </group>
      <group rotation={[0, Math.PI, 0]}><group rotation={[-LEAN, 0, 0]}>{panel(back)}</group></group>
    </group>
  );
}

/** Product 7: 8-inch printed acrylic cut-out in a slotted base; logo and tagline on the back. */
export function FirstDream() {
  const p = useParts("dream"), front = useArt("dream_front"), back = useArt("dream_back"), w = 180.4;
  const [f, b, side] = useMemo(() => {
    const [f, r] = splitFaces(flatUV(p.panel, [-w / 2, 13, w / 2, 213]), 1, 0.8), [b, s] = splitFaces(flatUV(r, [-w / 2, 13, w / 2, 213], "-z"), -1, 0.8); return [f, b, s];
  }, [p]);
  return (
    <group>
      <group position={[0, -4, 0]}><Piece by={[0, 44, 0]}>
        <mesh geometry={f} castShadow receiveShadow><Gloss map={front} color="#ffffff" clearcoatRoughness={0.04} /></mesh>
        <mesh geometry={b} castShadow receiveShadow><Gloss map={back} color="#ffffff" clearcoatRoughness={0.04} /></mesh>
        <mesh geometry={side} castShadow receiveShadow><meshPhysicalMaterial color="#eef1f6" roughness={0.1} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={1.3} /></mesh>
      </Piece></group>
      <M g={p.slab}><Plastic roughness={0.28} /></M>
    </group>
  );
}

export const DAYS = ["obesity", "kidney", "health", "bp", "doctors", "heart", "sight", "diabetes"] as const;
function Brushed({ color, along = "x", grain = 0.16 }: { color: string; along?: "x" | "y"; grain?: number }) {
  const t = useArt("brushed", (q) => { repeat(q); q.colorSpace = THREE.NoColorSpace; q.repeat.set(2, 3); });
  return <meshPhysicalMaterial color={color} metalness={1} roughness={0.42} bumpMap={t} bumpScale={grain} anisotropy={0.6} anisotropyRotation={along === "x" ? 0 : Math.PI / 2} envMap={metalRoom()} envMapIntensity={1.02} />;
}

function Silver() {
  const m = useArt("silver"), t = useArt("brushed", (q) => { repeat(q); q.colorSpace = THREE.NoColorSpace; q.repeat.set(2, 3); });
  return <meshPhysicalMaterial map={m} metalness={1} roughness={0.4} bumpMap={t} bumpScale={0.2} anisotropy={0.6} envMap={metalRoom()} envMapIntensity={1.02} />;
}

/** Product 8: photo frame, brushed metal plate or folding gold plaque, by day. */
export function DaysFrame({ v }: ProductProps) {
  return v.day === "diabetes" ? <Plaque fold={Number(v.fold)} /> : <Framed day={String(v.day)} />;
}

const TILT = deg(9);
function Framed({ day }: { day: string }) {
  const p = useParts("frame"), metal = day === "health", cy = metal ? 160 : 169.2, plate = useMemo(() => flatUV(p.plate, [-100, -160, 100, 160]), [p]);
  const h = 205, d = metal ? 3 : 17, py = h * Math.cos(TILT) - d * Math.sin(TILT), pz = -h * Math.sin(TILT) - d * Math.cos(TILT), leg = Math.asin(Math.min(0.6, py / 214 > 1 ? 0 : Math.sqrt(1 - (py / 214) ** 2)));
  return (
    <group>
      <group rotation={[-TILT, 0, 0]}><group position={[0, cy, 0]}>
        {metal ? (
          <><mesh geometry={plate} castShadow receiveShadow><Silver /></mesh><Print art="frame_health" w={200} at={[0, 0, 0.05]} mat={{ clearcoat: 0, roughness: 0.55 }} /></>
        ) : (
          <>
            {(["top", "bottom", "left", "right"] as const).map((s) => <Piece key={s} by={({ top: [0, 26, 0], bottom: [0, -9, 12], left: [-26, 0, 0], right: [26, 0, 0] } as Record<string, V3>)[s]}><M g={p[`mould_${s}`]}><meshPhysicalMaterial color="#111213" roughness={0.45} specularIntensity={0.5} clearcoat={0.3} clearcoatRoughness={0.28} /></M></Piece>)}
            <Poster art={`frame_${day}`} />
            <Piece by={[0, 0, 46]}><mesh geometry={p.glass} renderOrder={4}><meshPhysicalMaterial color="#ffffff" transparent opacity={0.04} roughness={0.02} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={0.35} depthWrite={false} /></mesh></Piece>
            <Piece by={[0, 0, -26]}><M g={p.back}><meshStandardMaterial color="#2b2926" roughness={0.9} /></M></Piece>
          </>
        )}
      </group></group>
      <Piece by={[0, 0, -40]}><group position={[0, py, pz - 0.6]} rotation={[leg, 0, 0]}><group position={[0, -214, -2.8]}><M g={p.leg}><meshStandardMaterial color={metal ? "#b9bcc0" : "#1d1c1b"} metalness={metal ? 1 : 0} roughness={metal ? 0.4 : 0.85} /></M></group></group></Piece>
    </group>
  );
}
function Poster({ art }: { art: string }) {
  const t = useArt(art);
  return <Piece by={[0, 0, 18]}><mesh position={[0, 0, -6]} receiveShadow><planeGeometry args={[200, 320]} /><meshPhysicalMaterial map={t} color="#e2e2e2" roughness={0.7} specularIntensity={0.2} /></mesh><mesh position={[0, 0, -6.6]}><boxGeometry args={[200, 320, 1]} /><Paper /></mesh></Piece>;
}

function Plaque({ fold }: { fold: number }) {
  const p = useParts("plaque"), wood = useArt("wood_mahogany", repeat), L = useRef<THREE.Group>(null), R = useRef<THREE.Group>(null), k = useEase(fold, 5);
  const g = useMemo(() => ({ top: boxUV(p.wood_top, 120, "x", 0.1), bottom: boxUV(p.wood_bottom, 120, "x", 0.43), left: boxUV(p.wood_left, 120, "y", 0.27), right: boxUV(p.wood_right, 120, "y", 0.71), gold: flatUV(p.gold, [-75, -105.5, 75, 105.5]) }), [p]);
  useFrame(() => { const a = deg(6 + 83.4 * k.current); if (L.current) L.current.rotation.y = a; if (R.current) R.current.rotation.y = -a; });
  const half = (art: string, s: number) => (
    <group position={[s * 100.6, 133, 0]}>
      {(["top", "bottom", "left", "right"] as const).map((n) => <Piece key={n} by={({ top: [0, 16, 0], bottom: [0, -3, 9], left: [-16, 0, 0], right: [16, 0, 0] } as Record<string, V3>)[n]}><mesh geometry={g[n]} castShadow receiveShadow><meshPhysicalMaterial map={wood} roughness={0.34} clearcoat={0.85} clearcoatRoughness={0.12} /></mesh></Piece>)}
      <M g={p.velvet}><meshPhysicalMaterial color="#0b0b0d" roughness={1} sheen={0.7} sheenRoughness={0.5} sheenColor="#3a3a44" /></M>
      <mesh geometry={p.back} castShadow receiveShadow><meshStandardMaterial color="#3a1210" roughness={0.7} /></mesh>
      <Piece by={[0, 0, 36]}><mesh geometry={g.gold} castShadow receiveShadow><Brushed color="#e7bd62" /></mesh><Print art={art} w={150} at={[0, 0, -4.95]} mat={{ clearcoat: 0, roughness: 0.6 }} /></Piece>
      <group position={[s * 100.4, 0, -10]}><group rotation={[0, s > 0 ? 0 : Math.PI, 0]}><M g={p.latch}><Brass /></M><group rotation={[0, 0, -Math.PI / 2]}><M g={p.knob}><Brass roughness={0.16} /></M></group>{[-11, 11].map((y) => <group key={y} position={[0.8, y, 0]} rotation={[0, Math.PI / 2, 0]}><M g={p.screw}><Brass /></M></group>)}</group></group>
    </group>
  );
  return (
    <group position={[0, 0, 0]}>
      <group ref={L}>{half("plaque_left", -1)}</group><group ref={R}>{half("plaque_right", 1)}</group>
      {[51, 215].map((y) => <group key={y} position={[0, y, 0.7]}><Hinge p={p} /></group>)}
    </group>
  );
}
function Hinge({ p }: { p: Record<string, Geo> }) {
  return <><M g={p.hinge}><Brass /></M>{[-4.6, 4.6].map((x) => [-7.4, 7.4].map((y) => <group key={`${x}${y}`} position={[x, y, 1.4]}><M g={p.screw}><Brass roughness={0.3} /></M></group>))}</>;
}
