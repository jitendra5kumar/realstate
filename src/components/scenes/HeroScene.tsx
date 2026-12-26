"use client";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useDevice } from "@/hooks/useDevice";
import SceneCanvas, { Label, type SceneProps } from "@/three/SceneCanvas";
import { Building, useBuildingMaterials } from "@/three/Building";
import { podiumPlants, ROOF_Y, solenneTower } from "@/three/tower";
import { skyline } from "@/three/buildings";
import { Pool, Sea, Sky, SkyLight } from "@/three/Atmosphere";
import { Trees, type Plant } from "@/three/Trees";
import { Effects } from "@/three/Effects";
import { Geo } from "@/three/geo";
import { glow, stoneMaterial } from "@/three/materials";
import { getProperty } from "@/data/properties";
import { floors, levelY } from "@/data/tower";
import { formatPriceShort } from "@/lib/format";
import { heroProgress } from "./heroState";

const HORIZON = "#5d4d57";
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Camera path: across the water, up the terraces, over the roof, down to the door. */
const eye = new THREE.CatmullRomCurve3([v(-96, 8, 252), v(-20, 26, 150), v(58, 56, 62), v(46, 112, 58), v(8, 128, 44), v(-40, 66, 82), v(-5, 4.4, 70)], false, "centripetal");
const aim = new THREE.CatmullRomCurve3([v(-34, 57, 0), v(-8, 50, 0), v(-4, 60, 0), v(0, 100, 0), v(-2, 110, 0), v(0, 46, 4), v(1, 11.5, 0)], false, "centripetal");

export type Surface = RefObject<HTMLElement | null>;
const UP = THREE.Object3D.DEFAULT_UP;
const PITCH = { min: -0.3, max: 0.7 };

/**
 * Drag anywhere on the hero to turn round the tower, as in the city model.
 * Listens on the whole hero because its text sits above the canvas. A drag
 * that starts on a link or button is left alone so they keep working.
 */
function useOrbitDrag(surface: Surface) {
  const orbit = useRef({ yaw: 0, pitch: 0, toYaw: 0, toPitch: 0, at: 0 });
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    const o = orbit.current;
    let id: number | null = null;
    let moved = false;
    let x0 = 0;
    let y0 = 0;
    let yaw0 = 0;
    let pitch0 = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("a, button, input, select, textarea, label")) return;
      id = e.pointerId;
      moved = false;
      x0 = e.clientX;
      y0 = e.clientY;
      yaw0 = o.toYaw;
      pitch0 = o.toPitch;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!moved) {
        if (Math.hypot(dx, dy) < 5) return;
        moved = true;
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = "";
      }
      // A drag across the full width turns the view about 300 degrees.
      o.toYaw = yaw0 - (dx / el.clientWidth) * Math.PI * 1.7;
      o.at = heroProgress.current;
      // On touch, vertical swipes scroll the page, so only mice tilt the view.
      if (e.pointerType === "mouse") o.toPitch = THREE.MathUtils.clamp(pitch0 + (dy / el.clientHeight) * 1.4, PITCH.min, PITCH.max);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      delete el.dataset.dragging;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      delete el.dataset.dragging;
    };
  }, [surface]);
  return orbit;
}

function Rig({ still, surface }: { still: boolean; surface: Surface }) {
  const orbit = useOrbitDrag(surface);
  const { camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const mouse = useRef({ x: 0, y: 0 });
  const p = useRef(0);
  useEffect(() => {
    // Listens on the window because the hero text sits above the canvas.
    const on = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, []);
  const tmp = useMemo(() => ({ e: v(0, 0, 0), a: v(0, 0, 0), r: v(0, 0, 0), side: v(0, 0, 0) }), []);
  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const portrait = size.width / size.height < 0.9;
    const fov = portrait ? 56 : 36;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    p.current = still ? 0 : THREE.MathUtils.damp(p.current, heroProgress.current, 5, dt);
    pointer.current.x = still ? 0 : THREE.MathUtils.damp(pointer.current.x, mouse.current.x, 2.5, dt);
    pointer.current.y = still ? 0 : THREE.MathUtils.damp(pointer.current.y, mouse.current.y, 2.5, dt);
    const o = orbit.current;
    if (Math.abs(heroProgress.current - o.at) > 0.015 && !surface.current?.hasAttribute("data-dragging")) {
      o.toYaw = Math.round(o.toYaw / (Math.PI * 2)) * Math.PI * 2;
      o.toPitch = 0;
      o.at = heroProgress.current;
    }
    o.yaw = still ? o.toYaw : THREE.MathUtils.damp(o.yaw, o.toYaw, 7, dt);
    o.pitch = still ? o.toPitch : THREE.MathUtils.damp(o.pitch, o.toPitch, 7, dt);
    const t = THREE.MathUtils.clamp(p.current, 0, 1);
    eye.getPoint(t, tmp.e);
    aim.getPoint(t, tmp.a);
    if (portrait) tmp.a.x *= 0.05;
    // The pointer swings the camera around the subject, and pulls in slightly.
    const dist = tmp.e.distanceTo(tmp.a);
    tmp.r.subVectors(tmp.e, tmp.a).applyAxisAngle(UP, o.yaw - pointer.current.x * 0.11);
    // Tilt over the top or down towards the ground, keeping clear of straight down.
    tmp.side.crossVectors(tmp.r, UP).normalize();
    const lift = Math.asin(THREE.MathUtils.clamp(tmp.r.y / dist, -1, 1));
    tmp.r.applyAxisAngle(tmp.side, THREE.MathUtils.clamp(o.pitch, PITCH.min, 1.35 - lift));
    cam.position.copy(tmp.a).add(tmp.r);
    cam.position.y = Math.max(3, cam.position.y + pointer.current.y * dist * 0.035);
    cam.lookAt(tmp.a);
  });
  return null;
}

function Tag({ at, show, title, children }: { at: [number, number, number]; show: [number, number]; title: string; children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useFrame(({ camera }) => {
    const p = heroProgress.current;
    const front = THREE.MathUtils.smoothstep(camera.position.z - at[2], 0, 25);
    const o = front * THREE.MathUtils.smoothstep(p, show[0], show[0] + 0.05) * (1 - THREE.MathUtils.smoothstep(p, show[1] - 0.05, show[1]));
    if (el.current) {
      el.current.style.opacity = String(o);
      el.current.style.visibility = o < 0.02 ? "hidden" : "visible";
    }
  });
  return (
    <Label position={at} zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
      <div ref={el} className="scene-tag" aria-hidden="true">
        <span className="scene-tag-line" />
        <div className="glass scene-tag-card">
          <strong>{title}</strong>
          <span>{children}</span>
        </div>
      </div>
    </Label>
  );
}

/** Street and window lights scattered through the ground plane behind the tower. */
/** Street grid behind the tower. Lamps line the same roads. */
const LANES = Array.from({ length: 17 }, (_, i) => (i - 8) * 78);
const ROWS = Array.from({ length: 8 }, (_, i) => -110 - i * 84);
const BACK = -1500;
const onRoad = (x: number, z: number, gap: number) =>
  (z < -95 && LANES.some((l) => Math.abs(x - l) < gap)) || ROWS.some((r) => Math.abs(z - r) < gap);

function CityLights() {
  const { lamps, roads } = useMemo(() => {
    const p: number[] = [];
    let s = 91;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1100; i++) {
      const side = r() < 0.5 ? -5.5 : 5.5;
      if (r() < 0.5) p.push(-700 + r() * 1400, 2.5 + r() * 2, ROWS[Math.floor(r() * ROWS.length)] + side);
      else p.push(LANES[Math.floor(r() * LANES.length)] + side, 2.5 + r() * 2, -100 - r() * 640);
    }
    const g = new Geo();
    for (const x of LANES) g.box(x, 0, (-95 + BACK) / 2, 9, 0.06, -95 - BACK);
    for (const z of ROWS) g.box(0, 0, z, 3000, 0.07, 9);
    return { lamps: new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3)), roads: g.build() };
  }, []);
  useEffect(() => () => { lamps.dispose(); roads.dispose(); }, [lamps, roads]);
  return (
    <>
      <mesh geometry={roads} receiveShadow>
        <meshStandardMaterial color="#1f1d1b" roughness={0.75} />
      </mesh>
      <points geometry={lamps}>
        <pointsMaterial color={[2.6, 1.5, 0.7]} size={1.9} sizeAttenuation transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </points>
    </>
  );
}

/** Lawns between the tower and the first street. */
const LAWNS = [
  { x: 0, z: -68, w: 300, d: 52 },
  { x: -39, z: -152, w: 64, d: 70 },
  { x: 39, z: -152, w: 64, d: 70 },
  { x: -117, z: -152, w: 64, d: 70 },
  { x: 117, z: -152, w: 64, d: 70 },
];

function Grounds({ low }: { low: boolean }) {
  const mats = useMemo(
    () => ({
      paving: stoneMaterial({ color: "#6f665c", roughness: 0.8, soffit: 0 }),
      lawn: new THREE.MeshStandardMaterial({ color: "#3c4a2c", roughness: 1 }),
      lamp: glow("#ffbf7a", 5),
    }),
    [],
  );
  const palms = useMemo<Plant[]>(() => {
    const out: Plant[] = [];
    for (let x = -150; x <= 150; x += 11.5) if (Math.abs(x) > 6) out.push({ x, z: 47, s: 1.15 });
    for (const x of [-9, 9]) for (const z of [30, 39]) out.push({ x, z, s: 1 });
    return out;
  }, []);
  const trees = useMemo<Plant[]>(() => {
    const out: Plant[] = [];
    for (let i = 0; i < 46; i++) {
      const s = i % 2 ? 1 : -1;
      out.push({ x: s * (38 + ((i * 37) % 100)), z: -8 + ((i * 53) % 46), s: 1.1 + ((i * 7) % 5) * 0.12 });
    }
    // The low arrival shot can be turned all the way round, so keep its path clear.
    const clear = out.filter((t) => { const d = Math.hypot(t.x, t.z); return d > 94; });
    let k = 7;
    const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (const l of LAWNS) for (let i = 0; i < 16; i++) {
      const x = l.x + (rnd() - 0.5) * (l.w - 6);
      const z = l.z + (rnd() - 0.5) * (l.d - 6);
      const d = Math.hypot(x, z);
      if (d > 96 && d < 190 && !onRoad(x, z, 8)) clear.push({ x, z, s: 0.9 + rnd() * 0.3 });
    }
    clear.push(...podiumPlants);
    return clear;
  }, []);
  const lamps = useMemo(() => Array.from({ length: 34 }, (_, i) => -140 + i * 8.5), []);
  return (
    <group>
      <mesh material={mats.paving} position={[0, -3, (52 + BACK) / 2]} receiveShadow>
        <boxGeometry args={[6000, 6, 52 - BACK]} />
      </mesh>
      {LAWNS.map((l) => (
        <mesh key={`${l.x}${l.z}`} material={mats.lawn} position={[l.x, 0.1, l.z]} receiveShadow>
          <boxGeometry args={[l.w, 0.2, l.d]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.lawn} position={[s * 90, 0.12, 15]} receiveShadow>
          <boxGeometry args={[108, 0.3, 48]} />
        </mesh>
      ))}
      <Pool w={11} d={15} position={[0, 0.12, 34]} />
      <Pool w={17} d={4.6} position={[0, ROOF_Y + 0.22, 7.2]} />
      <CityLights />
      {lamps.map((x) => (
        <group key={x} position={[x, 0, 50.6]}>
          <mesh material={mats.lamp} position-y={0.75}>
            <boxGeometry args={[0.22, 0.16, 0.22]} />
          </mesh>
          <mesh position-y={0.34}>
            <boxGeometry args={[0.2, 0.68, 0.2]} />
            <meshStandardMaterial color="#2a2622" roughness={0.6} />
          </mesh>
        </group>
      ))}
      <Trees kind="palm" plants={palms} shadows={!low} />
      <Trees kind="broadleaf" plants={trees} detail={low ? 0.5 : 1} shadows={!low} />
      <pointLight position={[0, 6, 14]} color="#ffae62" intensity={700} distance={60} decay={2} />
      <pointLight position={[0, ROOF_Y + 2, -3]} color="#ffb870" intensity={120} distance={30} decay={2} />
    </group>
  );
}

function World({ surface }: { surface: Surface }) {
  const { tier, reducedMotion } = useDevice();
  const tower = useBuildingMaterials({ roomWidth: 4.2, lit: 0.66, glow: 1.15, yOffset: 1.2 }, { color: "#c9bca8", soffit: 0.13 });
  const city = useBuildingMaterials({ roomWidth: 3.6, lit: 0.36, glow: 0.8, yOffset: 0.5 }, { color: "#4b4547", soffit: 0 });
  const low = tier === "low";
  const sun: [number, number, number] = [-240, 74, -220];
  const pent = getProperty("solenne-sky-penthouse")!;
  const mid = floors[14];
  return (
    <>
      <Rig still={reducedMotion} surface={surface} />
      <fog attach="fog" args={[HORIZON, 220, 1500]} />
      <Sky mood="dusk" rotation={0.7} horizon={HORIZON} exposure={0.55} />
      <SkyLight mood="dusk" intensity={0.42} rotation={0.7} />
      <directionalLight
        position={sun} color="#ff9d63" intensity={2.6} castShadow shadow-mapSize={tier === "high" ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-130} shadow-camera-right={130} shadow-camera-top={130} shadow-camera-bottom={-60} shadow-camera-far={700} shadow-bias={-0.0006} shadow-normalBias={0.5}
      />
      <directionalLight position={[120, 90, 200]} color="#8fa3d6" intensity={0.34} />
      <Building make={() => solenneTower()} mats={tower} />
      <Building make={() => skyline(low ? 80 : 170, 330, 950, Math.PI * 0.6, Math.PI * 1.4)} mats={city} shadows={false} />
      <Grounds low={low} />
      <Sea tier={tier} size={8000} y={-2.2} z={3950} sun={sun} still={reducedMotion} />
      <Tag at={[17, levelY(18) + 1.4, 8]} show={[0.22, 0.46]} title="Tower residences">
        Level 18, from {formatPriceShort(Math.min(...mid.units.map((u) => u.price)))}
      </Tag>
      <Tag at={[7, ROOF_Y + 1.5, 8]} show={[0.5, 0.76]} title={pent.name}>
        {pent.area} m², {formatPriceShort(pent.price)}
      </Tag>
      <Effects tier={tier} bloom={0.6} />
    </>
  );
}

export default function HeroScene({ surface, ...props }: SceneProps & { surface: Surface }) {
  return (
    <SceneCanvas {...props} exposure={1.05} camera={{ fov: 36, near: 1, far: 6000, position: [-96, 8, 252] }}>
      <World surface={surface} />
    </SceneCanvas>
  );
}
