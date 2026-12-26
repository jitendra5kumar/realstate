"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CameraControls } from "@react-three/drei";
import * as THREE from "three";
import { CITY, coast, landmarks, roadsX, roadsZ, rng, type Landmark } from "@/data/city";
import { useDevice } from "@/hooks/useDevice";
import { useUi } from "@/lib/store";
import { Building, useBuildingMaterials } from "@/three/Building";
import { cityFabric, landmarkBuilding } from "@/three/buildings";
import { cityGround, cityPlanting } from "@/three/cityGround";
import { Effects } from "@/three/Effects";
import { Backdrop, SkyLight } from "@/three/Atmosphere";
import SceneCanvas, { Label, type SceneProps } from "@/three/SceneCanvas";
import { Trees } from "@/three/Trees";
import { useStageControls } from "@/three/useStageControls";
import { useTexture } from "@react-three/drei";

export type CityApi = { zoom: (dir: 1 | -1) => void; reset: () => void };

const GOLD = new THREE.Color("#e2b873");

function Terrain() {
  const geo = useMemo(() => cityGround(), []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  const waves = useTexture("/textures/waternormals.webp", (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const w = CITY.halfW * 2 + 24;
  const d = CITY.south - CITY.north + 20;
  const cz = (CITY.south + CITY.north) / 2;
  const normal = useMemo(() => { const t = waves.clone(); t.repeat.set(9, 6.5); t.needsUpdate = true; return t; }, [waves]);
  useFrame((_, dt) => { normal.offset.y += Math.min(dt, 0.05) * 0.006; });
  return (
    <group>
      <mesh position={[0, -14, cz]} receiveShadow>
        <boxGeometry args={[w, 24, d]} />
        <meshStandardMaterial color="#0f2c37" roughness={0.12} metalness={0.45} normalMap={normal} normalScale={[0.22, 0.22]} envMapIntensity={1.1} />
      </mesh>
      <mesh position={[0, -28, cz]} receiveShadow castShadow>
        <boxGeometry args={[w + 14, 10, d + 14]} />
        <meshStandardMaterial color="#1b1815" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, -22.6, cz]}>
        <boxGeometry args={[w + 6, 0.9, d + 6]} />
        <meshStandardMaterial color="#b08a58" roughness={0.3} metalness={1} />
      </mesh>
      <mesh geometry={geo.land} receiveShadow><meshStandardMaterial color="#4d4741" roughness={0.9} /></mesh>
      <mesh geometry={geo.quay} receiveShadow><meshStandardMaterial color="#a39786" roughness={0.8} /></mesh>
      <mesh geometry={geo.beach} receiveShadow><meshStandardMaterial color="#c0a987" roughness={1} /></mesh>
      <mesh geometry={geo.island} receiveShadow><meshStandardMaterial color="#4b5936" roughness={1} /></mesh>
      <mesh geometry={geo.pads} receiveShadow><meshStandardMaterial color="#6b635a" roughness={0.85} /></mesh>
      <mesh geometry={geo.parks} receiveShadow><meshStandardMaterial color="#44552f" roughness={1} /></mesh>
      <mesh geometry={geo.roads} receiveShadow><meshStandardMaterial color="#25241f" roughness={0.8} /></mesh>
      <mesh geometry={geo.dash}><meshStandardMaterial color="#b8a988" roughness={0.9} /></mesh>
      <mesh geometry={geo.pools}><meshStandardMaterial color="#0d6672" emissive="#24a3ad" emissiveIntensity={0.7} roughness={0.06} /></mesh>
      <mesh geometry={geo.jetty} castShadow><meshStandardMaterial color="#7a6248" roughness={0.9} /></mesh>
      <mesh geometry={geo.boats} castShadow><meshStandardMaterial color="#ece6da" roughness={0.35} /></mesh>
    </group>
  );
}

function Planting({ low }: { low: boolean }) {
  const { trees, palms } = useMemo(() => cityPlanting(), []);
  return (
    <>
      <Trees kind="broadleaf" plants={trees} detail={low ? 0.16 : 0.32} shadows={!low} />
      <Trees kind="palm" plants={palms} shadows={!low} />
    </>
  );
}

/** Headlights and tail lights moving along the street grid. */
function Traffic({ still }: { still: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cars = useMemo(() => {
    const r = rng(3);
    return Array.from({ length: 90 }, () => {
      const alongX = r() < 0.55;
      const list = alongX ? roadsZ : roadsX;
      const line = list[Math.floor(r() * list.length)];
      const dir = r() < 0.5 ? 1 : -1;
      return { alongX, line: line + dir * (alongX ? 3 : -3), end: alongX ? CITY.halfW : coast(line) - 16, start: alongX ? -CITY.halfW : CITY.north, dir, t: r(), v: 9 + r() * 7 };
    });
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    cars.forEach((c, i) => ref.current!.setColorAt(i, new THREE.Color(c.dir > 0 ? "#ffe9c4" : "#ff5a3a").multiplyScalar(2.4)));
    ref.current!.instanceColor!.needsUpdate = true;
  }, [cars]);
  useFrame((_, dt) => {
    cars.forEach((c, i) => {
      const len = c.end - c.start;
      if (!still) c.t = (c.t + (Math.min(dt, 0.05) * c.v * c.dir) / len + 1) % 1;
      const p = c.start + c.t * len;
      if (c.alongX) o.position.set(p, 0.8, c.line);
      else o.position.set(c.line, 0.8, p);
      o.rotation.y = c.alongX ? 0 : Math.PI / 2;
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cars.length]} frustumCulled={false}>
      <boxGeometry args={[3.6, 0.7, 1.5]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

function LandmarkMesh({ l, selected, dim, hovered, onHover, onSelect }: { l: Landmark; selected: boolean; dim: boolean; hovered: boolean; onHover: (h: boolean) => void; onSelect: () => void }) {
  const mats = useBuildingMaterials({ roomWidth: 3.8, lit: 0.6, glow: 1.15, yOffset: l.style === "solenne" ? 1.2 : 0.6 }, { color: "#dccfb9", soffit: 0.1 });
  const ring = useRef<THREE.Mesh>(null);
  const radius = Math.hypot(l.w, l.d) / 2 + (l.style === "solenne" ? 22 : 7);
  const h = l.floors * 3.4 + 12;
  useFrame((s, dt) => {
    const k = selected ? 1 : hovered ? 0.6 : 0;
    const st = mats.stone;
    st.emissive.copy(GOLD);
    st.emissiveIntensity = THREE.MathUtils.damp(st.emissiveIntensity, k * 0.55, 6, dt);
    mats.glass.facade.uGlow.value = THREE.MathUtils.damp(mats.glass.facade.uGlow.value, dim ? 0.35 : 1.15 + k * 0.7, 6, dt);
    if (ring.current) {
      const m = ring.current.material as THREE.MeshBasicMaterial;
      m.opacity = THREE.MathUtils.damp(m.opacity, k, 6, dt);
      ring.current.visible = m.opacity > 0.01;
      ring.current.scale.setScalar(1 + (selected ? Math.sin(s.clock.elapsedTime * 2) * 0.015 : 0));
    }
  });
  useEffect(() => { mats.stone.emissiveIntensity = 0; }, [mats]);
  return (
    <group>
      <Building make={() => landmarkBuilding(l)} mats={mats} />
      <mesh ref={ring} position={[l.x, 0.9, l.z]} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[radius, radius + 1.6, 96]} />
        <meshBasicMaterial color={[1.5, 1.05, 0.5]} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* A simple volume catches the pointer so thin façades are easy to hit. */}
      <mesh
        position={[l.x, h / 2, l.z]}
        onPointerOver={(e) => { e.stopPropagation(); onHover(true); }}
        onPointerOut={() => onHover(false)}
        onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onSelect(); }}
      >
        <boxGeometry args={[l.w + 8, h, l.d + 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      <Label position={[l.x, h + (l.style === "villa" ? 4 : 10), l.z]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={onSelect} onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)} className="city-pin" data-on={selected || hovered} data-dim={dim}>
          <i />
          <span>{l.label}</span>
        </button>
      </Label>
    </group>
  );
}

function World({ api }: { api: React.RefObject<CityApi | null> }) {
  const { tier, reducedMotion } = useDevice();
  const slug = useUi((s) => s.citySlug);
  const select = useUi((s) => s.selectInCity);
  const [hover, setHover] = useState<string | null>(null);
  const controls = useRef<CameraControls>(null);
  const size = useThree((s) => s.size);
  const portrait = size.width / size.height < 0.95;
  const touched = useRef(false);
  const fabric = useBuildingMaterials({ roomWidth: 3.6, lit: 0.4, glow: 0.8, yOffset: 0.5 }, { color: "#665f58", soffit: 0 });
  useStageControls(controls);
  const current = slug ? landmarks.find((l) => l.slugs.includes(slug)) : undefined;

  useEffect(() => {
    document.body.style.cursor = hover ? "pointer" : "";
    return () => { document.body.style.cursor = ""; };
  }, [hover]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const smooth = !reducedMotion;
    const home = () => {
      void c.setFocalOffset(0, 0, 0, smooth);
      return portrait ? c.setLookAt(210, 470, 640, 10, 0, 10, smooth) : c.setLookAt(250, 330, 610, 14, 0, 34, smooth);
    };
    if (current) {
      const h = current.floors * 3.4;
      const dist = Math.max(85, h * 1.55 + 60) * (portrait ? 1.35 : 1);
      const side = current.style === "villa" ? 0.25 : 0.55;
      void c.setLookAt(current.x + Math.sin(side) * dist, h * 0.55 + dist * 0.42, current.z + Math.cos(side) * dist, current.x, h * 0.42, current.z, smooth);
      // Keep the subject clear of the details panel.
      void c.setFocalOffset(portrait ? 0 : dist * 0.13, portrait ? dist * 0.16 : 0, 0, smooth);
    } else void home();
    api.current = {
      zoom: (dir) => { touched.current = true; void c.dolly(dir * c.distance * 0.28, smooth); },
      reset: () => { touched.current = false; select(null); void home(); },
    };
  }, [current, portrait, reducedMotion, api, select]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (c && !current && !touched.current && !reducedMotion && !hover) c.azimuthAngle += Math.min(dt, 0.05) * 0.025;
    const g = fabric.glass.facade.uGlow;
    g.value = THREE.MathUtils.damp(g.value, current ? 0.25 : 0.8, 5, dt);
  });

  return (
    <>
      <Backdrop />
      <SkyLight mood="dusk" intensity={0.4} rotation={0.4} />
      <directionalLight
        position={[-330, 300, 190]} color="#ffbd85" intensity={2.1} castShadow shadow-mapSize={tier === "high" ? [4096, 4096] : [2048, 2048]}
        shadow-camera-left={-430} shadow-camera-right={430} shadow-camera-top={380} shadow-camera-bottom={-380} shadow-camera-far={1100} shadow-bias={-0.0004} shadow-normalBias={0.8}
      />
      <CameraControls ref={controls} makeDefault smoothTime={0.55} draggingSmoothTime={0.12} minDistance={70} maxDistance={portrait ? 1100 : 900} minPolarAngle={0.25} maxPolarAngle={1.45} onControlStart={() => { touched.current = true; }} />
      <Terrain />
      <Building make={cityFabric} mats={fabric} />
      <Planting low={tier !== "high"} />
      <Traffic still={reducedMotion} />
      {landmarks.map((l) => (
        <LandmarkMesh
          key={l.label} l={l} selected={current === l} dim={!!current && current !== l} hovered={hover === l.label}
          onHover={(h) => setHover((p) => (h ? l.label : p === l.label ? null : p))}
          onSelect={() => select(l.slugs[0])}
        />
      ))}
      <Effects tier={tier} bloom={0.4} />
    </>
  );
}

export default function CityScene({ api, ...props }: SceneProps & { api: React.RefObject<CityApi | null> }) {
  const select = useUi((s) => s.selectInCity);
  return (
    <SceneCanvas {...props} exposure={1.1} camera={{ fov: 32, near: 5, far: 4000, position: [300, 420, 700] }} onPointerMissed={(e) => { if (e.type === "click") select(null); }}>
      <World api={api} />
    </SceneCanvas>
  );
}
