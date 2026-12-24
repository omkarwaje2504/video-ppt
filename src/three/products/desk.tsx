"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Acrylic, boxUV, flatUV, Gloss, M, Piece, Plastic, Print, RED, Relief, STILL, useArt, useEase, useGradient, useParts, type ProductProps } from "../kit";

const repeat = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; };

/** Handwriting for the lamp, drawn live so any reminder can be typed. */
function useWriting(text: string) {
  const [ink, halo] = useMemo(() => [0, 1].map(() => { const c = document.createElement("canvas"); c.width = 1280; c.height = 1000; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }), []);
  useEffect(() => {
    let live = true;
    const draw = () => {
      if (!live) return;
      const words = text.trim().split(/\s+/), W = 1280, H = 1000;
      const g = (ink.image as HTMLCanvasElement).getContext("2d")!, font = (s: number) => `400 ${s}px Handlee`;
      let size = 236, lines: string[] = [];
      for (; size > 60; size -= 6) {
        g.font = font(size); lines = [""];
        for (const w of words) { const l = lines.length - 1, n = lines[l] ? `${lines[l]} ${w}` : w; if (g.measureText(n).width < W - 60 || !lines[l]) lines[l] = n; else lines.push(w); }
        if (lines.length * size * 1.14 < H - 40 && lines.every((l) => g.measureText(l).width < W - 40)) break;
      }
      if (text.trim() === "Check HbA1c every 3 months") lines = ["Check HbA1c", "every", "3 months"];
      for (const [t, blur] of [[ink, 0], [halo, 1]] as const) {
        const x = (t.image as HTMLCanvasElement).getContext("2d")!; x.clearRect(0, 0, W, H); x.font = font(size); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
        lines.forEach((l, i) => {
          x.font = font(size); const big = Math.min(1.2, (W - 60) / Math.max(1, x.measureText(l).width)); x.font = font(size * big);   // short lines are written a little larger
          const y = H / 2 + (i - (lines.length - 1) / 2) * size * 1.28 + size * 0.06;
          if (blur) for (const [b, a] of [[48, 0.3], [20, 0.42], [7, 0.5]]) { x.filter = `blur(${b}px)`; x.globalAlpha = a; x.strokeStyle = x.fillStyle = "#ffb04a"; x.lineWidth = 20; x.strokeText(l, W / 2, y); x.fillText(l, W / 2, y); }
          else { x.strokeStyle = x.fillStyle = "#fffaf0"; x.lineWidth = size * 0.036; x.strokeText(l, W / 2, y); x.fillText(l, W / 2, y); }
          x.filter = "none"; x.globalAlpha = 1;
        });
        t.needsUpdate = true;
      }
    };
    draw(); document.fonts.load("400 100px Handlee").then(draw);
    return () => { live = false; };
  }, [text, ink, halo]);
  return { ink, halo };
}

const WARM = new THREE.Color("#ffe9d6");
/** The sugar crust itself: same shape as the cube, only drawn on the top and along the edges, rough and sparkling. */
function Crust({ g, on }: { g: THREE.BufferGeometry; on: number }) {
  const m = useMemo(() => {
    const q = new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1, transparent: false });
    q.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
          varying vec3 vP; vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1,311.7,74.7)), dot(p, vec3(269.5,183.3,246.1)), dot(p, vec3(113.5,271.9,124.6))); return fract(sin(p) * 43758.5453); } vec3 cell;
          vec3 crystal(vec3 p){ vec3 i = floor(p), f = fract(p), id = vec3(0.); float best = 9.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), o = h3(i + g), r = g + o - f; float d = dot(r, r); if (d < best) { best = d; id = h3(i + g + 17.); } } return id; }`)
        .replace("#include <map_fragment>", `vec2 e = 47.5 - abs(vP.xz); if ((vP.y < 132.6 && max(e.x, e.y) > 5.6) || vP.y < 42.2) discard;
          cell = crystal(vP * 1.15); float j = (cell.x - .5) * 2.4; if (vP.y < 134. + j && max(e.x, e.y) > 4.2 + j) discard; diffuseColor.rgb *= mix(vec3(.50, .335, .235), vec3(1.12, 1.08, 1.02), pow(cell.y, 1.5));`)
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + (cell - .5) * 1.35);");
    };
    return q;
  }, []);
  useFrame(() => { m.color.set("#f4f2f0").lerp(WARM, on); });
  return <mesh geometry={g} material={m} scale={[1.002, 1, 1.002]} castShadow />;
}

/** Sugar grains: thousands of small clear crystals over the top and all the edges of the cube. */
function Sugar({ on }: { on: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), N = 26000, mat = useRef<THREE.MeshPhysicalMaterial>(null);
  useEffect(() => {
    let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const o = new THREE.Object3D(), c = new THREE.Color(), H = 47.5, R = 5.6, y0 = 42, y1 = 137.6;
    for (let i = 0; i < N; i++) {
      let x = 0, y = 0, z = 0; const k = r();
      if (k < 0.4) { x = (r() * 2 - 1) * (H - 4); z = (r() * 2 - 1) * (H - 4); y = y1; }                              // top
      else if (k < 0.68) {                                                                                             // rounded top edges
        const a = r() ** 0.8 * Math.PI / 2, t = (r() * 2 - 1) * (H - 5), e = H - 5.2 + 5.2 * Math.cos(a), up = y1 - 5.2 + 5.2 * Math.sin(a), side = Math.floor(r() * 4), drop = r() < 0.18 ? r() ** 2 * 3.4 : 0;
        const q = drop ? H : e; y = drop ? y1 - 5.2 - drop : up; if (side === 0) { x = t; z = q; } else if (side === 1) { x = t; z = -q; } else if (side === 2) { x = q; z = t; } else { x = -q; z = t; }
      } else {                                                                                                         // four upright edges, a little onto the faces
        const a = r() * Math.PI / 2, sx = r() < 0.5 ? -1 : 1, sz = r() < 0.5 ? -1 : 1, over = r() < 0.2 ? r() ** 2 * 2 : 0; y = y0 + r() * (y1 - y0 - 4);
        let px = H - R + R * Math.cos(a), pz = H - R + R * Math.sin(a); if (over) { if (a < Math.PI / 4) { px = H; pz = H - R - over; } else { pz = H; px = H - R - over; } } x = px * sx; z = pz * sz;
      }
      const q = 0.28 + r() ** 2 * 0.42; o.position.set(x + (r() - 0.5) * 0.7, y + (r() - 0.35) * 0.9, z + (r() - 0.5) * 0.7); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.set(q * (0.75 + r() * 0.6), q, q * (0.75 + r() * 0.5)); o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix); const w = r() ** 1.1; ref.current!.setColorAt(i, c.setRGB(0.52 + w * 0.62, 0.36 + w * 0.74, 0.26 + w * 0.8));
    }
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.instanceColor!.needsUpdate = true; ref.current!.computeBoundingSphere();
  }, []);
  useFrame(() => { if (mat.current) { mat.current.emissiveIntensity = 0.05 * on; mat.current.color.set("#f4f2f0").lerp(WARM, on); } });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]}>
      <boxGeometry args={[1.25, 1.25, 1.25]} />
      <meshPhysicalMaterial ref={mat} flatShading roughness={0.16} clearcoat={1} clearcoatRoughness={0.03} emissive="#ff8a3c" envMapIntensity={1.1} />
    </instancedMesh>
  );
}

function glowTexture(stops: [number, string][]) {
  const c = document.createElement("canvas"); c.width = 8; c.height = 256; const g = c.getContext("2d")!, l = g.createLinearGradient(0, 256, 0, 0);
  stops.forEach(([p, s]) => l.addColorStop(p, s)); g.fillStyle = l; g.fillRect(0, 0, 8, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Product 3: beech base, clear cube with sugar-grain edges, warm LED and glowing handwriting. */
export function SugarLamp({ v }: ProductProps) {
  const p = useParts("lamp"), logo = useParts("lamp_logo"), wood = useArt("wood_beech", repeat), felt = useArt("grain", repeat);
  const wg = useMemo(() => boxUV(p.wood, 78), [p]), { ink, halo } = useWriting(String(v.text)), on = v.light ? 1 : 0, k = useEase(on, 5);
  const haze = useMemo(() => glowTexture([[0, "rgba(255,196,110,.95)"], [0.04, "rgba(246,176,96,.7)"], [0.13, "rgba(204,152,104,.62)"], [0.4, "rgba(168,130,102,.56)"], [0.8, "rgba(162,130,106,.54)"], [1, "rgba(184,150,122,.55)"]]), []);
  const r = useRef<Record<string, THREE.Material | THREE.Light | null>>({});
  useFrame(() => {
    const a = k.current, m = r.current, set = (n: string, o: number) => { const q = m[n] as THREE.Material | null; if (q) q.opacity = o; };
    for (const n of ["h0", "h1", "h2", "h3"]) set(n, 0.1 + 0.9 * a); set("halo", a); set("ink", 0.82 + 0.18 * a); set("line", a); set("spill", 0.55 * a);
    const l = m.lamp as THREE.PointLight | null; if (l) l.intensity = 5.5 * a; const gl = m.glow as THREE.MeshBasicMaterial | null; if (gl) gl.color.set("#ffffff").lerpColors(new THREE.Color("#b9a68f"), new THREE.Color("#c99d70"), a);
  });
  const face = (i: number) => <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0]} renderOrder={2}><planeGeometry args={[88, 95]} /><meshBasicMaterial ref={(m) => { r.current[`h${i}`] = m; }} map={haze} transparent depthWrite={false} side={THREE.DoubleSide} /></mesh>;
  return (
    <group>
      <mesh geometry={wg} castShadow receiveShadow><meshPhysicalMaterial map={wood} color="#fdeee0" roughness={0.6} specularIntensity={0.4} clearcoat={0.2} clearcoatRoughness={0.4} /></mesh>
      <Relief g={logo.logo} art="sm_logo" at={[0, 27.6, 49.95]} mat={{ roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05 }} />
      <Relief g={logo.tag} art="sm_tag" at={[0, 13, 49.95]} mat={{ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }} />
      <Piece by={[0, 46, 0]}>
        <mesh geometry={p.glow}><meshBasicMaterial ref={(m) => { r.current.glow = m; }} toneMapped={false} /></mesh>
        <group position={[0, 89.4, 0]}>{[0, 1, 2, 3].map((i) => <group key={i} position={[[0, 0, 46.2], [46.2, 0, 0], [0, 0, -46.2], [-46.2, 0, 0]][i] as [number, number, number]}>{face(i)}</group>)}</group>
        <mesh geometry={p.cube} renderOrder={1}><Acrylic thickness={6} attenuationColor="#ffe3c2" attenuationDistance={260} depthWrite={false} envMapIntensity={0.7} /></mesh>
        <Crust g={p.cube} on={on} /><Sugar on={on} />
        {[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0]} renderOrder={5}><mesh position={[0, 43.6, 47.75]}><planeGeometry args={[82, 7]} /><meshBasicMaterial ref={i ? undefined : (m) => { r.current.line = m; }} map={lineMap()} transparent opacity={on} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh></mesh>)}
        <mesh position={[0, 89, 47.8]} renderOrder={6}><planeGeometry args={[74, 67]} /><meshBasicMaterial ref={(m) => { r.current.halo = m; }} map={halo} transparent depthWrite={false} toneMapped={false} /></mesh>
        <mesh position={[0, 89, 47.95]} renderOrder={7}><planeGeometry args={[74, 67]} /><meshBasicMaterial ref={(m) => { r.current.ink = m; }} map={ink} transparent depthWrite={false} toneMapped={false} /></mesh>
        <pointLight ref={(l) => { r.current.lamp = l; }} position={[0, 60, 0]} color="#ffab4d" distance={6} decay={1.6} />
      </Piece>
      <group rotation={[0, 0.245, 0]}><group position={[-66, 5.4, 80]} rotation={[0, 0, -Math.PI / 2]}><group rotation={[0, -1.1, 0]}>
        <M g={p.marker_body}><Plastic color="#dfdfe4" roughness={0.3} /></M><M g={p.marker_cap}><Plastic color="#dfdfe4" roughness={0.3} /></M><M g={p.marker_clip}><Plastic color="#dfdfe4" roughness={0.3} /></M>
        <M g={p.marker_eraser}><meshStandardMaterial color="#8d8d90" roughness={1} bumpMap={felt} bumpScale={4} /></M>
      </group></group></group>
    </group>
  );
}
let lineTex: THREE.Texture | null = null;
const lineMap = () => (lineTex ??= glowTexture([[0, "rgba(255,214,140,1)"], [0.16, "rgba(255,190,96,.95)"], [0.4, "rgba(255,160,60,.35)"], [1, "rgba(255,150,50,0)"]]));

/** Going clockwise from the top: what each 30-degree area says. */
export const WHEEL: Record<number, [string, string]> = {
  15: ["Skipping Meals", "can cause low sugar"], 45: ["Not Testing", "hides high sugar"], 75: ["Going Barefoot", "can hurt feet"], 105: ["Sitting All Day", "raises sugar"], 135: ["Junk Food", "raises sugar"], 165: ["Skipping Doses", "raises sugar"],
  195: ["Eat on Time", "avoids low sugar"], 225: ["Check Sugar", "shows your level"], 255: ["Foot Care", "finds wounds early"], 285: ["Walk Daily", "helps lower sugar"], 315: ["Eat Right", "keeps sugar steady"], 345: ["Medicine on Time", "controls sugar"],
};

/** Product 4: twelve raised pieces, a red ring with two opposite pointers that really spins. */
export function Spinner({ v, report }: ProductProps) {
  const p = useParts("spinner"), wheel = useArt("spinner_wheel"), photo = useArt("doctor"), C = 146;
  const segs = useMemo(() => Array.from({ length: 12 }, (_, i) => flatUV(p[`seg_${i}`], [-86.87, C - 86.87, 86.87, C + 86.87])), [p]);
  const pic = useMemo(() => flatUV(p.photo, [-26.8, C - 26.2, 26.8, C + 26.2]), [p]);
  const rim = useGradient([[0.44, "#058743"], [0.56, "#0a84d2"]], [0.4, 0], [0.6, 1]), hr = useMemo(() => flatUV(p.header_rim, [-88, C + 96, 88, C + 148]), [p]);
  const strip = useGradient([[0.42, "#07953f"], [0.58, "#0a86d6"]]);
  const ring = useRef<THREE.Group>(null), s = useRef({ seen: 0, from: 0, to: 0, t: 1 });
  useFrame((_, dt) => {
    const q = s.current, n = Number(v.spin);
    if (n !== q.seen) { q.seen = n; q.from = q.to; const step = STILL.on ? 1 : Math.floor(Math.random() * 12); q.to = q.from + 360 * 5 + step * 30; q.t = 0; report?.([]); }
    if (q.t < 1) {
      q.t = Math.min(1, q.t + dt / 4.4); const e = 1 - (1 - q.t) ** 3.4;
      ring.current!.rotation.z = -THREE.MathUtils.degToRad(q.from + (q.to - q.from) * e);
      if (q.t >= 1) { const a = (((315 + q.to) % 360) + 360) % 360, b = (a + 180) % 360, [d, x] = a > 180 ? [a, b] : [b, a]; report?.(["Do", ...WHEEL[d], "Don't", ...WHEEL[x]]); }
    }
  });
  return (
    <group>
      <M g={p.base}><Plastic /></M><M g={p.feet}><meshStandardMaterial color="#d9d9de" roughness={0.7} /></M><M g={p.neck_low}><Plastic /></M>
      <Print art="m_logo" w={71} at={[-38.6, 27.4, 34.05]} /><Print art="m_tag" w={78} at={[39.5, 28.6, 34.05]} />
      <mesh position={[0, 11.2, 34.06]}><planeGeometry args={[163, 4.8]} /><meshPhysicalMaterial map={strip} roughness={0.35} clearcoat={0.7} /></mesh>
      <M g={p.rim}><Plastic /></M>
      <Print art="spinner_rim" w={193.1} at={[0, C, 7.12]} />
      {segs.map((g, i) => { const a = THREE.MathUtils.degToRad(i * 30 + 15); return <Piece key={i} by={[Math.cos(a) * 15, Math.sin(a) * 15, 22]}><mesh geometry={g} castShadow receiveShadow><Gloss map={wheel} color="#ffffff" roughness={0.3} /></mesh></Piece>; })}
      <Piece by={[0, 0, 58]}>
        <mesh geometry={pic} receiveShadow><Gloss map={photo} color="#ffffff" clearcoat={0.5} /></mesh>
        <group position={[0, C, 0]}><group ref={ring}><group position={[0, -C, 0]}>
          <M g={p.hub}><Gloss color={RED} /></M><M g={p.pointer_0}><Gloss color={RED} /></M><M g={p.pointer_1}><Gloss color={RED} /></M>
        </group></group></group>
      </Piece>
      <Piece by={[0, 26, 0]}>
        <M g={p.neck_top}><Plastic /></M><M g={p.header}><Plastic /></M><mesh geometry={hr} castShadow receiveShadow><Gloss map={rim} color="#ffffff" /></mesh>
        <Print art="spinner_header" w={166} at={[0, C + 121.6, 5.26]} />
      </Piece>
    </group>
  );
}
