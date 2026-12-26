"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CameraControls, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { floors, levelY, podiumTop, statusLabel, TOWER, type Floor, type Unit, type UnitLetter } from "@/data/tower";
import { useDevice } from "@/hooks/useDevice";
import { Building, useBuildingMaterials } from "@/three/Building";
import { Effects } from "@/three/Effects";
import { alongRing, Geo, offsetRing, type P2 } from "@/three/geo";
import { Backdrop, Pool, SkyLight } from "@/three/Atmosphere";
import SceneCanvas, { Label, type SceneProps } from "@/three/SceneCanvas";
import { coreRing, podiumPlants, ROOF_Y, solenneTower, terraceRing } from "@/three/tower";
import { Trees, type Plant } from "@/three/Trees";
import { useStageControls } from "@/three/useStageControls";

export type TowerSceneProps = SceneProps & {
  level: number | null;
  unitId: string | null;
  onLevel: (l: number | null) => void;
  onUnit: (id: string | null) => void;
};

const CORE = { w: 10, d: 7 };
/** Quadrant of each home: sign of x and z. */
const quadrant: Record<UnitLetter, [number, number]> = { A: [-1, 1], B: [1, 1], C: [1, -1], D: [-1, -1] };

function unitOutline(letter: UnitLetter): P2[] {
  const [sx, sz] = quadrant[letter];
  const gap = 0.14;
  const edge = offsetRing(coreRing, -0.25).filter(([x, z]) => x * sx > gap && z * sz > gap);
  // The first quadrant that wraps past index 0 must be re-ordered.
  const start = edge.findIndex((p, i) => { const q = edge[(i + edge.length - 1) % edge.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 4; });
  const arc = [...edge.slice(start), ...edge.slice(0, start)];
  const cx = (sx * CORE.w) / 2;
  const cz = (sz * CORE.d) / 2;
  const onZ: P2[] = [[sx * gap, arc[0][1]], [sx * gap, cz], [cx, cz], [cx, sz * gap]];
  const lastNearX = Math.abs(arc[arc.length - 1][1]) < Math.abs(arc[0][1]);
  // Close the shape round the lift core, joining from whichever end the arc finishes.
  const tail: P2[] = lastNearX
    ? [[arc[arc.length - 1][0], sz * gap], [cx, sz * gap], [cx, cz], [sx * gap, cz], [sx * gap, arc[0][1]]]
    : [[sx * gap, arc[arc.length - 1][1]], ...onZ.slice(1), [arc[0][0], sz * gap]];
  return [...arc, ...tail];
}

const unitColor = { available: "#d8b77c", reserved: "#8a6544", sold: "#4d4a46" } as const;

function UnitPad({ unit, selected, anySelected, onSelect }: { unit: Unit; selected: boolean; anySelected: boolean; onSelect: () => void }) {
  const geo = useMemo(() => new Geo().prism(unitOutline(unit.letter), 0, 0.12, { sharp: true }).build(), [unit.letter]);
  useEffect(() => () => geo.dispose(), [geo]);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const [hover, setHover] = useState(false);
  const [sx, sz] = quadrant[unit.letter];
  useFrame((_, dt) => {
    if (!mat.current) return;
    const base = unit.status === "available" ? 0.28 : 0.05;
    mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, selected ? 0.85 : hover ? 0.55 : anySelected ? base * 0.4 : base, 8, dt);
  });
  return (
    <group>
      <mesh
        geometry={geo} receiveShadow
        onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onSelect(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}
      >
        <meshStandardMaterial ref={mat} color={unitColor[unit.status]} emissive={unitColor[unit.status]} emissiveIntensity={0} roughness={0.55} />
      </mesh>
      <Label position={[sx * 10.6, 1.6, sz * 7]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={onSelect} className="unit-pin" data-status={unit.status} data-on={selected}>
          <b>{unit.id}</b>
          <span>{statusLabel[unit.status]}</span>
        </button>
      </Label>
    </group>
  );
}

/** Partitions, glazing and furniture for one storey, seen with the tower cut open. */
function useFloorGeometry() {
  return useMemo(() => {
    const wall = new Geo();
    const wood = new Geo();
    const soft = new Geo();
    const metal = new Geo();
    const H = 2.7;
    const W = TOWER.width / 2;
    const D = TOWER.depth / 2;
    wall.box(0, 0, 0, CORE.w, H + 0.2, CORE.d);
    for (const s of [-1, 1]) {
      wall.box(s * (CORE.w / 2 + (W - CORE.w / 2) / 2), 0.1, 0, W - CORE.w / 2 - 0.3, H, 0.24);
      wall.box(0, 0.1, s * (CORE.d / 2 + (D - CORE.d / 2) / 2), 0.24, H, D - CORE.d / 2 - 0.3);
      metal.box(s * 1.4, 0.2, CORE.d / 2 + 0.02, 1.9, 2.3, 0.08);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = (x: number, z: number, w: number, d: number, g: Geo, h: number, y = 0.12) => g.box(sx * x, y, sz * z, w, h, d);
      // Bedroom wing against the side elevation, living space at the corner.
      p(10.4, 2.9, 0.12, 5.2, wall, H - 0.2);
      p(13, 5.5, 5, 0.12, wall, H - 0.2);
      p(7.7, 3.6, 5.2, 0.12, wall, H - 0.2);
      // Bed, headboard and nightstands.
      p(13.6, 2.7, 1.9, 1.8, wood, 0.28);
      p(13.5, 2.7, 1.8, 1.7, soft, 0.28, 0.4);
      p(14.55, 2.7, 0.12, 2.4, wood, 1);
      p(14.1, 2.25, 0.45, 0.65, soft, 0.16, 0.68);
      p(14.1, 3.15, 0.45, 0.65, soft, 0.16, 0.68);
      // Sofa, rug, low table.
      p(9.6, 7.9, 3, 0.95, soft, 0.42);
      p(9.6, 8.33, 3, 0.24, soft, 0.78);
      p(8.2, 7.4, 0.9, 1.7, soft, 0.42);
      p(10, 6.6, 1.2, 0.7, wood, 0.34);
      // Dining table with chairs.
      p(4.2, 8.3, 2.2, 1, wood, 0.05, 0.82);
      p(4.2, 8.3, 0.25, 0.25, metal, 0.7);
      for (const cx of [3.5, 4.2, 4.9]) for (const cz of [7.5, 9.1]) p(cx, cz, 0.45, 0.45, soft, 0.5);
      // Kitchen run and island.
      p(3.4, 4.05, 5.2, 0.65, wood, 0.92);
      p(3.6, 5.7, 2.6, 0.9, wall, 0.92);
      // Bathroom.
      p(7, 1.4, 1.7, 0.8, soft, 0.52);
      p(9.7, 2, 0.6, 1.4, wood, 0.8);
    }
    const inner = offsetRing(coreRing, -0.05);
    const glass = new Geo().shell(inner, 0, H);
    for (const p of alongRing(inner, 2.1)) metal.box(p.x, 0, p.z, 0.07, H, 0.16, p.rot);
    return { wall: wall.build(), wood: wood.build(), soft: soft.build(), metal: metal.build(), glass: glass.build() };
  }, []);
}

function FloorPlate({ floor, unitId, onUnit }: { floor: Floor; unitId: string | null; onUnit: (id: string | null) => void }) {
  const g = useFloorGeometry();
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
  return (
    <group position-y={levelY(floor.level)}>
      {floor.units.map((u) => (
        <UnitPad key={u.id} unit={u} selected={u.id === unitId} anySelected={!!unitId} onSelect={() => onUnit(u.id)} />
      ))}
      <mesh geometry={g.wall} castShadow receiveShadow><meshStandardMaterial color="#efe7d9" roughness={0.8} /></mesh>
      <mesh geometry={g.wood} castShadow receiveShadow><meshStandardMaterial color="#6b4a30" roughness={0.5} /></mesh>
      <mesh geometry={g.soft} castShadow receiveShadow><meshStandardMaterial color="#e9e0d0" roughness={0.95} /></mesh>
      <mesh geometry={g.metal} castShadow><meshStandardMaterial color="#a37b4e" roughness={0.35} metalness={0.95} /></mesh>
      <mesh geometry={g.glass}><meshStandardMaterial color="#c9dadd" transparent opacity={0.14} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <pointLight position={[-9, 5, 8]} intensity={90} color="#ffd9a8" distance={26} />
      <pointLight position={[9, 5, 8]} intensity={90} color="#ffd9a8" distance={26} />
    </group>
  );
}

function World({ level, unitId, onLevel, onUnit }: Omit<TowerSceneProps, keyof SceneProps>) {
  const { tier, reducedMotion } = useDevice();
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const portrait = size.width / size.height < 0.95;
  const controls = useRef<CameraControls>(null);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), ROOF_Y + 14), []);
  const mats = useBuildingMaterials({ roomWidth: 4.2, lit: 0.6, glow: 1.1, yOffset: 1.2 }, { color: "#cfc2ae", soffit: 0.13 }, [plane]);
  const [hover, setHover] = useState<number | null>(null);
  const band = useRef<THREE.Mesh>(null);
  const idle = useRef(true);
  const [cut, setCut] = useState(false);
  useStageControls(controls);

  useEffect(() => {
    // Section cuts are made by the renderer, so nothing is rebuilt per floor.
     
    gl.localClippingEnabled = true;
  }, [gl]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const smooth = !reducedMotion;
    if (level) {
      const y = levelY(level);
      const unit = unitId ? quadrant[unitId.slice(-1) as UnitLetter] : null;
      const k = portrait ? 1.75 : 1;
      if (unit) void c.setLookAt(unit[0] * 16 * k, y + 27 * k, unit[1] * 27 * k, unit[0] * 6, y, unit[1] * 4.5, smooth);
      else void c.setLookAt(14 * k, y + 50 * k, 40 * k, 0, y, portrait ? 0 : -2, smooth);
      void c.setFocalOffset(portrait ? 0 : 3.5, portrait ? 9 : 0, 0, smooth);
    } else {
      void c.setLookAt(portrait ? 150 : 118, 84, portrait ? 300 : 208, 0, 56, 0, smooth);
      void c.setFocalOffset(portrait ? 0 : -9, portrait ? 14 : 0, 0, smooth);
    }
  }, [level, unitId, portrait, reducedMotion]);

  useFrame((_, dt) => {
    const target = level ? levelY(level) + 0.03 : ROOF_Y + 14;
    plane.constant = reducedMotion ? target : THREE.MathUtils.damp(plane.constant, target, 4.5, dt);
    const open = !!level && plane.constant < target + 3;
    if (open !== cut) setCut(open);
    const c = controls.current;
    if (c && !level && idle.current && !reducedMotion && hover === null) c.azimuthAngle += Math.min(dt, 0.05) * 0.05;
    if (band.current) {
      band.current.visible = hover !== null && !level;
      if (hover !== null) band.current.position.y = levelY(hover);
    }
  });

  const hit = useMemo(() => new Geo().prism(offsetRing(coreRing, 3.6), podiumTop, levelY(TOWER.levels), { top: true, bottom: false }).build(), []);
  const bandGeo = useMemo(() => new Geo().prism(offsetRing(terraceRing(12), 1), -0.4, TOWER.floorHeight - 0.3).build(), []);
  const plants = useMemo<Plant[]>(() => Array.from({ length: 30 }, (_, i): Plant => {
    const a = (i / 30) * Math.PI * 2;
    return { x: Math.sin(a) * 47, z: Math.cos(a) * 37, s: 1.05 };
  }).concat(podiumPlants), []);
  const levelAt = (y: number) => THREE.MathUtils.clamp(Math.floor((y - podiumTop + 0.35) / TOWER.floorHeight) + TOWER.podiumLevels + 1, floors[0].level, floors[floors.length - 1].level);
  const floor = floors.find((f) => f.level === level);

  return (
    <>
      <Backdrop />
      <SkyLight mood="dusk" intensity={0.42} rotation={2.4} />
      <directionalLight
        position={[-90, 150, 110]} color="#ffc48f" intensity={2.2} castShadow shadow-mapSize={tier === "high" ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-80} shadow-camera-right={80} shadow-camera-top={90} shadow-camera-bottom={-90} shadow-camera-far={420} shadow-bias={-0.0005} shadow-normalBias={0.4}
      />
      <CameraControls ref={controls} makeDefault smoothTime={0.6} draggingSmoothTime={0.12} minDistance={22} maxDistance={portrait ? 400 : 300} minPolarAngle={0.12} maxPolarAngle={1.52} onControlStart={() => { idle.current = false; }} />
      <Building make={() => solenneTower()} mats={mats} />
      <mesh position-y={-0.6} receiveShadow>
        <cylinderGeometry args={[62, 63, 1.2, 128]} />
        <meshStandardMaterial color="#2b2723" roughness={0.42} metalness={0.25} />
      </mesh>
      <mesh position-y={-1.4}>
        <cylinderGeometry args={[63.4, 63.4, 0.5, 128]} />
        <meshStandardMaterial color="#b08a58" roughness={0.3} metalness={1} />
      </mesh>
      <Trees kind="broadleaf" plants={plants} detail={0.7} />
      <Pool w={17} d={4.6} position={[0, ROOF_Y + 0.22, 7.2]} visible={!level} />
      <ContactShadows position-y={-1.8} scale={190} blur={2.4} opacity={0.6} far={20} resolution={256} frames={1} />
      {!level && (
        <mesh
          geometry={hit}
          onPointerMove={(e) => { e.stopPropagation(); setHover(levelAt(e.point.y)); document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { setHover(null); document.body.style.cursor = ""; }}
          onClick={(e) => { e.stopPropagation(); if (e.delta < 8) { document.body.style.cursor = ""; setHover(null); onLevel(levelAt(e.point.y)); } }}
        >
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      )}
      <mesh ref={band} geometry={bandGeo} visible={false} raycast={() => null}>
        <meshBasicMaterial color={[1.5, 1.1, 0.55]} transparent opacity={0.34} depthWrite={false} toneMapped={false} />
      </mesh>
      {hover !== null && !level && (
        <Label position={[TOWER.width / 2 + 5, levelY(hover) + 1.5, 6]} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div className="glass floor-tip">Level {hover}: {floors.find((f) => f.level === hover)?.available} available</div>
        </Label>
      )}
      {floor && cut && <FloorPlate floor={floor} unitId={unitId} onUnit={onUnit} />}
      <Effects tier={tier} bloom={0.4} />
    </>
  );
}

export default function TowerScene({ active, onReady, ...rest }: TowerSceneProps) {
  return (
    <SceneCanvas active={active} onReady={onReady} exposure={1.1} camera={{ fov: 34, near: 1, far: 1200, position: [120, 90, 200] }}>
      <World {...rest} />
    </SceneCanvas>
  );
}
