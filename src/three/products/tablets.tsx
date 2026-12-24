"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Chrome, Clear, flatUV, Gloss, M, Paper, Piece, Plastic, Print, Relief, splitFaces, useArt, useEase, useGradient, useParts, type Geo, type ProductProps, type V3 } from "../kit";

const DARK_GREEN = "#04793a", DEEP_ORANGE = "#fb7207";

/** Glyree-SM tablet: three jigsaw pieces, raised letters, bubbles and moulded organs. Centre at 0,0,0. */
export function TabletSM() {
  const p = useParts("tablet_sm"), o = useParts("organs");
  const piece = (k: string, color: string, by: V3, organ: string, og: Geo, at: V3) => (
    <Piece by={by}>
      <M g={p[`piece_${k}`]}><Gloss color={color} /></M>
      <M g={p[`letter_${k}`]}><Plastic color="#f3f3f5" roughness={0.42} /></M>
      <Relief g={og} art={organ} at={at} />
      <M g={p[`bubble_${k}`]}><Plastic color="#f0f0f2" roughness={0.45} clearcoat={0.35} /></M>
    </Piece>
  );
  return (
    <group>
      <M g={p.core}><Plastic color="#f8f8fa" /></M>
      {piece("g", DARK_GREEN, [-26, 0, 6], "organ_pancreas", o.pancreas, [-46.6, 32, 9])}
      {piece("s", DEEP_ORANGE, [0, 0, 26], "organ_gut", o.gut, [4.1, 34.6, 9])}
      {piece("m", DEEP_ORANGE, [26, 0, 6], "organ_liver", o.liver, [54.4, 30.4, 9])}
      <Texts art="sm_names" w={180.9} z={9.06} cuts={[-23, 27.8]} by={[[-26, 0, 6], [0, 0, 26], [26, 0, 6]]} />
      <Texts art="sm_bubbles" w={180.9} z={10.68} cuts={[-23.2, 27.6]} by={[[-26, 0, 6], [0, 0, 26], [26, 0, 6]]} />
    </group>
  );
}

/** One print sheet cut at the joints, so each strip of text moves with its own piece. */
function Texts({ art, w, z, cuts, by }: { art: string; w: number; z: number; cuts: number[]; by: V3[] }) {
  const t = useArt(art), img = t.image as { width: number; height: number }, h = (w * img.height) / img.width;
  const gs = useMemo(() => {
    const e = [-w / 2, ...cuts, w / 2];
    return e.slice(1).map((x1, i) => { const x0 = e[i], g = new THREE.PlaneGeometry(x1 - x0, h); g.translate((x0 + x1) / 2, 0, 0); return flatUV(g, [-w / 2, -h / 2, w / 2, h / 2]); });
  }, [w, h, cuts]);
  return gs.map((g, i) => (
    <Piece key={i} by={by[i]}>
      <mesh geometry={g} position={[0, 0, z]}><meshStandardMaterial map={t} transparent depthWrite={false} roughness={0.5} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>
    </Piece>
  ));
}

export function TabletM() {
  const p = useParts("tablet_m"), o = useParts("organs"), L: V3 = [-18, 0, 5], R: V3 = [18, 0, 5];
  return (
    <group>
      <M g={p.core}><Plastic color="#f8f8fa" /></M>
      <Piece by={L}><M g={p.piece_g}><Gloss color="#067f3d" /></M><M g={p.letter_g}><Plastic color="#f3f3f5" roughness={0.42} /></M><Relief g={o.pancreas2} art="organ_pancreas2" at={[-17.8, 11.9, 6.5]} scale={0.99} /></Piece>
      <Piece by={R}><M g={p.piece_m}><Gloss color="#0a7fd0" /></M><M g={p.letter_m}><Plastic color="#f3f3f5" roughness={0.42} /></M><Relief g={o.liver} art="organ_liver" at={[21, 12.3, 6.5]} scale={0.86} /></Piece>
      <Texts art="m_names" w={90.6} z={6.56} cuts={[1.4]} by={[L, R]} />
    </group>
  );
}

function Pen({ at, lean = -7, scale = 1 }: { at: V3; lean?: number; scale?: number }) {
  const p = useParts("pen");
  return (
    <Piece by={[10, 60, 0]}>
      <group position={at} rotation={[0, 0, THREE.MathUtils.degToRad(lean)]} scale={[0.86 * scale, scale, 0.86 * scale]}><group rotation={[0, 0.95, 0]}>
        <M g={p.lower}><Gloss color={DEEP_ORANGE} /></M><M g={p.upper}><Gloss color={DARK_GREEN} /></M>
        <M g={p.band}><Chrome /></M><M g={p.cap}><Chrome /></M><M g={p.clip}><Chrome /></M>
      </group></group>
    </Piece>
  );
}

function Bell({ at, scale, hits }: { at: V3; scale: number; hits: number }) {
  const p = useParts("bell"), button = useRef<THREE.Group>(null), dome = useRef<THREE.Group>(null), t = useRef(9), seen = useRef(hits);
  useFrame((_, dt) => {
    if (seen.current !== hits) { seen.current = hits; t.current = 0; ding(); }
    t.current += dt; const q = t.current;
    if (button.current) button.current.position.y = q < 0.28 ? -2.4 * Math.sin((q / 0.28) * Math.PI) : 0;
    if (dome.current) dome.current.rotation.z = q < 1.4 ? 0.012 * Math.sin(q * 70) * Math.exp(-q * 3.2) : 0;
  });
  return (
    <group position={at} scale={scale}>
      <M g={p.foot}><Gloss color="#067a3a" /></M>
      <Piece by={[0, 10, 0]}><M g={p.ring}><Gloss color={DEEP_ORANGE} /></M></Piece>
      <Piece by={[0, 24, 0]}><group ref={dome}><M g={p.dome}><Chrome roughness={0.045} /></M></group></Piece>
      <Piece by={[0, 42, 0]}><group ref={button}><M g={p.button}><Chrome roughness={0.06} /></M></group></Piece>
    </group>
  );
}
function ding() {
  try {
    const A = new AudioContext(), now = A.currentTime;
    [2093, 4186, 5620, 7902].forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime([0.16, 0.07, 0.05, 0.02][i], now); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2 / (1 + i * 0.5)); o.connect(g).connect(A.destination); o.start(); o.stop(now + 2.3); });
    setTimeout(() => A.close(), 2600);
  } catch { /* no sound device */ }
}

const STAND = {
  pen: { file: "chitpad", w: 200, h: 48, front: 50, out: 40, dh: 22.5, open: 26, cap: 19, clip: 48, s: 1, tx: -9.1, tz: -6, logo: [-46.4, 70], tag: [42, 85] },
  doctor: { file: "chitpad_a", w: 200, h: 45.5, front: 50, out: 36, dh: 21, open: 24.5, cap: 18, clip: 45.5, s: 0.615, tx: 9.4, tz: -8, logo: [-46, 66], tag: [40, 93] },
  bell: { file: "chitpad_b", w: 230, h: 53, front: 56, out: 42, dh: 25, open: 30, cap: 20, clip: 53, s: 0.694, tx: -31.6, tz: -8, logo: [-72, 60], tag: [6, 74] },
} as const;

/** Product 1: the cabinet, drawer and chits, with the pen, the 6-inch doctor or the bell. */
export function TalkingTablet({ v }: ProductProps) {
  const kind = v.design as keyof typeof STAND, c = STAND[kind], p = useParts(c.file);
  const grad = useGradient([[0.3, "#067a3a"], [0.42, "#3c9a2c"], [0.52, "#a8b81c"], [0.62, "#ef8a16"], [0.7, "#f0700f"]]);
  const drawer = useRef<THREE.Group>(null), pull = useEase(Number(v.drawer) - 1, 6);
  useFrame(() => { if (drawer.current) drawer.current.position.z = pull.current * c.out; });
  const front = useMemo(() => flatUV(p.drawer_front, [-c.w / 2, 0, c.w / 2, c.dh]), [p, c]);
  const z = c.front + c.out, sheet = useMemo(() => { const b = new THREE.Box3().setFromBufferAttribute(p.sheet.attributes.position as THREE.BufferAttribute); return b; }, [p]);
  const chit = useArt("chit"), idw = 74 * (c.dh / 22.5), capY = c.h - c.cap / 2 - 0.3, lift = c.h - c.cap;
  return (
    <group>
      <M g={p.carcass}><Plastic /></M>
      <mesh position={[0, (c.dh + 1.4 + lift) / 2, c.front - 4.2]} castShadow receiveShadow><boxGeometry args={[c.w - 11, lift - c.dh - 1.4, 3]} /><Plastic /></mesh>
      <Piece by={[0, 34, 0]}>
        <M g={p.cap}><Plastic /></M>
        <Print art="sm_logo" w={c.logo[1]} at={[c.logo[0], capY, c.front + 0.04]} />
        <Print art="sm_tag" w={c.tag[1]} at={[c.tag[0], capY - 0.4, c.front + 0.04]} />
        {kind === "bell" && <Print art="next_patient" w={42} at={[82, capY, c.front + 0.04]} />}
        <Clear g={p.clip} />
        <group position={[c.tx, c.clip + 3.3 + 55.8 * c.s, c.tz]} scale={c.s}><Piece by={[0, 26, 0]}><TabletSM /></Piece></group>
        {kind === "pen" && <><M g={p.ring}><Plastic /></M><Pen at={[80.2, 46.6, 24]} /></>}
        {kind === "doctor" && <><M g={p.ring}><Plastic /></M><Pen at={[74.9, 44.4, 22]} scale={0.8} lean={-4} /><Doctor at={[-61, 45.5, 14]} /></>}
        {kind === "bell" && <Bell at={[73, 53, 6]} scale={1} hits={Number(v.ring)} />}
      </Piece>
      <group ref={drawer}>
        <Piece by={[0, 0, 34]}>
          <mesh geometry={front} castShadow receiveShadow><Gloss map={grad} color="#ffffff" /></mesh>
          <M g={p.drawer_tray}><Plastic /></M>
          <Print art="doctor_id" w={idw} at={[-c.w / 2 + 17 + idw / 2, 0.8 + c.dh / 2, z + 0.05]} mat={{ roughness: 0.4 }} />
          <Piece by={[0, 16, 0]}>
            <group position={[0, sheet.max.y, sheet.max.z]} rotation={[0.13, 0, 0]}><group position={[0, -sheet.max.y, -sheet.max.z]}>
              <M g={p.pad}><Paper /></M><M g={p.sheet}><Paper /></M>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sheet.max.y + 0.05, (sheet.min.z + sheet.max.z) / 2]} receiveShadow>
                <planeGeometry args={[sheet.max.x - sheet.min.x, sheet.max.z - sheet.min.z]} /><Paper map={chit} color="#ffffff" />
              </mesh>
            </group></group>
          </Piece>
        </Piece>
      </group>
      <mesh position={[0, lift - 0.2, 0]}><boxGeometry args={[c.w - 14, 0.2, 2 * c.front - 14]} /><meshStandardMaterial color="#c9c8ce" roughness={0.8} /></mesh>
    </group>
  );
}

function Doctor({ at }: { at: V3 }) {
  const p = useParts("standee"), t = useArt("doctor_standee"), w = (152 * 469) / 910;
  const [f, rest] = useMemo(() => splitFaces(flatUV(p.figure, [-w / 2, 0, w / 2, 152]), 1, 0.35), [p, w]);
  return (
    <group position={at}>
      <group position={[0, 2.5, 0]}><Piece by={[-22, 22, 0]}>
        <mesh geometry={f} castShadow receiveShadow><Gloss map={t} roughness={0.3} /></mesh>
        <mesh geometry={rest} castShadow><Plastic color="#f6f7fa" roughness={0.18} /></mesh>
      </Piece></group>
      <Clear g={p.slot} thickness={2} />
    </group>
  );
}

/** The cards behind the first one: only their top edges show, each with a light cut edge. */
function useStack() {
  return useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 2048; const g = c.getContext("2d")!, l = g.createLinearGradient(0, 0, 512, 0);
    l.addColorStop(0.56, "#067f3d"); l.addColorStop(0.64, "#0a7fd0"); g.fillStyle = l; g.fillRect(0, 0, 512, 2048);
    g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(0, 0, 512, 9); g.fillStyle = "rgba(0,25,30,.26)"; g.fillRect(0, 26, 512, 60);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
  }, []);
}

export const QUESTIONS = ["thirst", "urine", "tired", "vision", "wound"] as const;
/** Product 2: tablet, clear tray and the question cards. The front card lifts out and turns over. */
export function CardHolder({ v }: ProductProps) {
  const p = useParts("cardholder"), q = v.card as string;
  const grad = useGradient([[0.3, "#067f3d"], [0.44, "#07886f"], [0.6, "#0a83c4"], [0.7, "#0a86d6"]]);
  const band = useStack();
  const low = useMemo(() => flatUV(p.base_low, [-100, 0, 100, 22]), [p]);
  const card = useMemo(() => flatUV(p.card, [-42.8, 0, 42.8, 54.4]), [p]);
  const n = 14, lean = -0.12;
  return (
    <group>
      <mesh geometry={low} castShadow receiveShadow><Gloss map={grad} color="#ffffff" /></mesh>
      <Print art="doctor_id" w={70} at={[-50, 11.6, 46.06]} />
      <Piece by={[0, 26, 0]}>
        <M g={p.base_top}><Plastic /></M>
        <Print art="m_logo" w={55} at={[-57, 29.2, 45.57]} />
        <Print art="m_tag" w={96} at={[36.5, 28.6, 45.57]} />
        <Clear g={p.clip} thickness={2.4} />
        <group position={[-50, 80.1, -4]}><Piece by={[0, 24, 0]}><TabletM /></Piece></group>
        <Piece by={[14, 22, 0]}>
          {Array.from({ length: n }, (_, i) => (
            <mesh key={i} geometry={card} position={[47.5, 43 + (i + 1) * 0.86, 10.6 - (i + 1) * 1.7]} rotation={[lean, 0, 0]} castShadow receiveShadow><meshPhysicalMaterial map={band} roughness={0.4} specularIntensity={0.25} clearcoat={0.8} clearcoatRoughness={0.1} /></mesh>
          ))}
          <FrontCard q={q} turned={!!v.turn} g={p.card} at={[47.5, 43, 10.6]} lean={lean} />
        </Piece>
        <Clear g={p.tray} thickness={2.4} /><Clear g={p.tray_foot} thickness={2.4} />
      </Piece>
    </group>
  );
}

/** One printed card: question in front, answer and QR code behind. */
function Card({ q, g }: { q: string; g: Geo }) {
  const front = useArt(`card_${q}_front`), back = useArt(`card_${q}_back`);
  const [f, b, side] = useMemo(() => {
    const [f, r] = splitFaces(flatUV(g, [-42.8, 0, 42.8, 54.4]), 1), [b, s] = splitFaces(flatUV(r, [-42.8, 0, 42.8, 54.4], "-z"), -1); return [f, b, s];
  }, [g]);
  const lac = { roughness: 0.4, specularIntensity: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.1 };
  return (
    <>
      <mesh geometry={f} castShadow receiveShadow><meshPhysicalMaterial map={front} {...lac} /></mesh>
      <mesh geometry={b} castShadow><meshPhysicalMaterial map={back} {...lac} /></mesh>
      <mesh geometry={side}><meshStandardMaterial color="#e9f3f6" roughness={0.5} /></mesh>
    </>
  );
}

/** Slide 5: a single card to turn over, with the same corners as the flat card in the PPT. */
export function QuestionCard() {
  const g = useMemo(() => {
    const w = 42.8, h = 54.4, r = 3.4, s = new THREE.Shape(); s.moveTo(r - w, 0); s.absarc(w - r, r, r, -Math.PI / 2, 0); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.absarc(r - w, h - r, r, Math.PI / 2, Math.PI); s.absarc(r - w, r, r, Math.PI, 1.5 * Math.PI);
    return new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -0.4);
  }, []);
  return <Card q="thirst" g={g} />;
}

function FrontCard({ q, turned, g, at, lean }: { q: string; turned: boolean; g: Geo; at: V3; lean: number }) {
  const ref = useRef<THREE.Group>(null), k = useEase(turned ? 1 : 0, 4.2);
  useFrame(() => {
    const o = ref.current; if (!o) return; const t = k.current, up = Math.min(1, t * 1.6), turn = THREE.MathUtils.smoothstep(t, 0.3, 1);
    o.position.set(at[0], at[1] + up * 32, at[2] + Math.sin(turn * Math.PI) * 24 + turn * 18); o.rotation.set(lean * (1 - up), turn * Math.PI, 0);
  });
  return <group ref={ref}><Card q={q} g={g} /></group>;
}
