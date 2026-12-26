"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CameraControls } from "@react-three/drei";
import * as THREE from "three";
import { CITY, landmarks } from "@/data/city";
import { travel } from "@/data/project";
import { useDevice } from "@/hooks/useDevice";
import { SkyLight, Backdrop } from "@/three/Atmosphere";
import { Building, type BuildingMaterials } from "@/three/Building";
import { cityFabric, landmarkBuilding } from "@/three/buildings";
import { cityGround, cityPlanting } from "@/three/cityGround";
import { Effects } from "@/three/Effects";
import SceneCanvas, { Label, type SceneProps } from "@/three/SceneCanvas";
import { Trees } from "@/three/Trees";
import { useStageControls } from "@/three/useStageControls";

/** Route lines float just above the streets. */
const LIFT = 1.8;
const TRAM_Z = -150;
const TOWER = landmarks.find((l) => l.style === "solenne")!;

/** Matte card-and-resin finish of an architect's presentation model. */
function useModelMaterials(tone: "white" | "gold") {
  const mats = useMemo(() => {
    const gold = tone === "gold";
    const body = new THREE.MeshStandardMaterial({ color: gold ? "#c99d5a" : "#f3efe7", roughness: gold ? 0.38 : 0.82, metalness: gold ? 0.75 : 0 });
    return {
      glass: gold ? new THREE.MeshStandardMaterial({ color: "#b5894a", roughness: 0.3, metalness: 0.85 }) : new THREE.MeshStandardMaterial({ color: "#e2e0da", roughness: 0.55 }),
      stone: body,
      metal: new THREE.MeshStandardMaterial({ color: gold ? "#e0bd82" : "#d4c8b4", roughness: 0.4, metalness: gold ? 0.9 : 0.1 }),
      rail: new THREE.MeshStandardMaterial({ color: gold ? "#e8c88e" : "#ffffff", roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false }),
    };
  }, [tone]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  // Building only reads one material per geometry group, so plain materials stand in for the façade shader.
  return mats as unknown as BuildingMaterials;
}

function Ground() {
  const geo = useMemo(() => cityGround(), []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  const w = CITY.halfW * 2 + 24;
  const d = CITY.south - CITY.north + 20;
  const cz = (CITY.south + CITY.north) / 2;
  return (
    <group>
      <mesh position={[0, -4.5, cz]} receiveShadow>
        <boxGeometry args={[w, 6, d]} />
        <meshStandardMaterial color="#b4c4c3" roughness={0.3} metalness={0.05} />
      </mesh>
      <mesh position={[0, -14, cz]} receiveShadow castShadow>
        <boxGeometry args={[w + 14, 14, d + 14]} />
        <meshStandardMaterial color="#d9cdb7" roughness={0.75} />
      </mesh>
      <mesh position={[0, -7.2, cz]}>
        <boxGeometry args={[w + 15, 0.8, d + 15]} />
        <meshStandardMaterial color="#b08a58" roughness={0.3} metalness={1} />
      </mesh>
      <mesh geometry={geo.land} receiveShadow><meshStandardMaterial color="#ebe4d6" roughness={0.95} /></mesh>
      <mesh geometry={geo.quay} receiveShadow><meshStandardMaterial color="#d9cfbe" roughness={0.9} /></mesh>
      <mesh geometry={geo.beach} receiveShadow><meshStandardMaterial color="#e4d3b4" roughness={1} /></mesh>
      <mesh geometry={geo.island} receiveShadow><meshStandardMaterial color="#d5d6ba" roughness={1} /></mesh>
      <mesh geometry={geo.pads} receiveShadow><meshStandardMaterial color="#e2d9c9" roughness={0.9} /></mesh>
      <mesh geometry={geo.parks} receiveShadow><meshStandardMaterial color="#b4bf96" roughness={1} /></mesh>
      <mesh geometry={geo.roads} receiveShadow><meshStandardMaterial color="#f9f6f0" roughness={0.9} /></mesh>
      <mesh geometry={geo.pools}><meshStandardMaterial color="#9fc9cb" roughness={0.2} /></mesh>
      <mesh geometry={geo.jetty} castShadow receiveShadow><meshStandardMaterial color="#c7b69a" roughness={0.9} /></mesh>
      <mesh geometry={geo.boats} castShadow><meshStandardMaterial color="#ffffff" roughness={0.5} /></mesh>
    </group>
  );
}

function Planting({ low }: { low: boolean }) {
  const { trees, palms } = useMemo(() => cityPlanting(), []);
  return (
    <>
      <Trees kind="broadleaf" plants={trees} detail={low ? 0.16 : 0.3} shadows={!low} />
      <Trees kind="palm" plants={palms} shadows={!low} />
    </>
  );
}

/** Tram line along the Business Quarter avenue, with a stop by the tower's street. */
function Tram({ still }: { still: boolean }) {
  const car = useRef<THREE.Group>(null);
  const span = CITY.halfW * 2;
  const t = useRef(0.62);
  useFrame((_, dt) => {
    if (!still) t.current = (t.current + Math.min(dt, 0.05) * 0.018) % 1;
    if (car.current) car.current.position.x = -CITY.halfW + t.current * span;
  });
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.35, TRAM_Z + s * 0.9]}>
          <boxGeometry args={[span, 0.3, 0.35]} />
          <meshStandardMaterial color="#8a6440" roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
      <group position={[96, 0, TRAM_Z - 8]}>
        <mesh position={[0, 1.8, 0]} castShadow><boxGeometry args={[12, 3.6, 0.3]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.6} /></mesh>
        <mesh position={[0, 3.8, 0.8]} castShadow><boxGeometry args={[13, 0.4, 3]} /><meshStandardMaterial color="#b08a58" metalness={0.8} roughness={0.35} /></mesh>
      </group>
      <group ref={car} position={[0, 0, TRAM_Z]}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[-i * 13.2, 0, 0]}>
            <mesh position={[0, 2.1, 0]} castShadow><boxGeometry args={[12.4, 3.4, 2.7]} /><meshStandardMaterial color="#fbf9f4" roughness={0.6} /></mesh>
            <mesh position={[0, 2.5, 0]}><boxGeometry args={[12.5, 0.9, 2.8]} /><meshStandardMaterial color="#c99d5a" metalness={0.6} roughness={0.4} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

type Trip = (typeof travel)[number];

function Route({ trip, index, on, dim, still, onSelect }: { trip: Trip; index: number; on: boolean; dim: boolean; still: boolean; onSelect: (i: number) => void }) {
  const tube = useRef<THREE.Mesh>(null);
  const dot = useRef<THREE.Mesh>(null);
  const draw = useRef(1);
  const radial = 8;
  const { path, geo, segs, end, dir } = useMemo(() => {
    const pts = trip.route.map(([x, z]) => new THREE.Vector3(x, LIFT, z));
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    const segs = Math.ceil(path.getLength() / 1.5);
    const geo = new THREE.TubeGeometry(path, segs, 1.15, radial, false);
    const end = pts[pts.length - 1];
    const dir = end.clone().sub(pts[pts.length - 2]).normalize();
    return { path, geo, segs, end, dir };
  }, [trip]);
  useEffect(() => () => geo.dispose(), [geo]);
  // A newly chosen journey draws itself from the lobby outwards.
  useEffect(() => { if (on && !still) draw.current = 0; }, [on, still]);
  const arrow = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), [dir]);

  useFrame((s, dt) => {
    const step = Math.min(dt, 0.05);
    draw.current = Math.min(1, draw.current + step * 0.75);
    geo.setDrawRange(0, Math.round(THREE.MathUtils.smootherstep(draw.current, 0, 1) * segs) * radial * 6);
    if (tube.current) {
      const m = tube.current.material as THREE.MeshStandardMaterial;
      m.opacity = THREE.MathUtils.damp(m.opacity, on ? 1 : dim ? 0.12 : 0.6, 6, step);
    }
    if (dot.current) {
      dot.current.visible = on;
      const k = still ? 1 : draw.current < 1 ? draw.current : (s.clock.elapsedTime * 0.12) % 1;
      dot.current.position.copy(path.getPointAt(THREE.MathUtils.smootherstep(k, 0, 1)));
      dot.current.position.y += 1.2;
    }
  });

  return (
    <group>
      <mesh ref={tube} geometry={geo} renderOrder={2}>
        <meshStandardMaterial color={trip.mode === "walk" ? "#c38a35" : trip.mode === "tram" ? "#8a6440" : "#a8742c"} emissive="#d79a3a" emissiveIntensity={on ? 0.55 : 0.2} roughness={0.4} metalness={0.3} transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <mesh ref={dot} visible={false}>
        <sphereGeometry args={[2.6, 20, 14]} />
        <meshBasicMaterial color={[1.6, 1.05, 0.45]} toneMapped={false} />
      </mesh>
      {trip.off ? (
        <mesh position={end.clone().addScaledVector(dir, 4)} quaternion={arrow} visible={on || !dim}>
          <coneGeometry args={[5, 12, 4]} />
          <meshStandardMaterial color="#a8742c" emissive="#d79a3a" emissiveIntensity={0.5} />
        </mesh>
      ) : (
        <mesh position={[end.x, 0.6, end.z]} rotation-x={-Math.PI / 2} visible={on || !dim}>
          <ringGeometry args={[4, 6, 40]} />
          <meshBasicMaterial color="#b98236" />
        </mesh>
      )}
      {!dim && <Label position={[end.x, 10, end.z]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => onSelect(index)} className="city-pin" data-on={on} data-dim={dim}>
          <i />
          <span>{on ? `${trip.place} · ${trip.time}` : trip.place}</span>
        </button>
      </Label>}
    </group>
  );
}

function World({ selected, onSelect }: { selected: number | null; onSelect: (i: number | null) => void }) {
  const { tier, reducedMotion } = useDevice();
  const controls = useRef<CameraControls>(null);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const aspect = size.width / size.height;
  const portrait = aspect < 0.95;
  const [touched, setTouched] = useState(false);
  const white = useModelMaterials("white");
  const gold = useModelMaterials("gold");
  useStageControls(controls);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const smooth = !reducedMotion;
    const trip = selected === null ? null : travel[selected];
    if (!trip) {
      void (portrait ? c.setLookAt(150, 640, 760, 0, 0, -40, smooth) : c.setLookAt(190, 420, 620, 6, 0, -50, smooth));
      return;
    }
    // Frame the journey from its current side, at a steady model-viewing angle.
    const box = new THREE.Box3();
    for (const [x, z] of trip.route) box.expandByPoint(new THREE.Vector3(x, 0, z));
    box.expandByPoint(new THREE.Vector3(TOWER.x, TOWER.floors * 3.4, TOWER.z));
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const fov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const dist = Math.max(250, ((sphere.radius + 20) / Math.sin(fov)) * Math.max(1, 1.15 / aspect) * 0.92);
    const polar = 0.88;
    const az = c.azimuthAngle;
    const { x, z } = sphere.center;
    void c.setLookAt(x + dist * Math.sin(polar) * Math.sin(az), dist * Math.cos(polar), z + dist * Math.sin(polar) * Math.cos(az), x, 0, z, smooth);
  }, [selected, portrait, aspect, reducedMotion, camera]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (c && selected === null && !touched && !reducedMotion) c.azimuthAngle += Math.min(dt, 0.05) * 0.02;
  });

  return (
    <>
      <Backdrop inner="#fbf7ef" outer="#e3d8c6" />
      <SkyLight mood="day" intensity={0.75} rotation={1.2} />
      <directionalLight
        position={[-280, 360, 240]} color="#fff1dc" intensity={2.3} castShadow shadow-mapSize={tier === "high" ? [4096, 4096] : [2048, 2048]}
        shadow-camera-left={-440} shadow-camera-right={440} shadow-camera-top={380} shadow-camera-bottom={-380} shadow-camera-far={1200} shadow-bias={-0.0004} shadow-normalBias={0.8}
      />
      <CameraControls
        ref={controls} makeDefault smoothTime={0.6} draggingSmoothTime={0.12}
        minDistance={110} maxDistance={portrait ? 1300 : 1000} minPolarAngle={0.2} maxPolarAngle={1.32}
        onControlStart={() => setTouched(true)}
      />
      <Ground />
      <Building make={cityFabric} mats={white} />
      {landmarks.map((l) => <Building key={l.label} make={() => landmarkBuilding(l)} mats={l === TOWER ? gold : white} />)}
      <Planting low={tier !== "high"} />
      <Tram still={reducedMotion} />
      {travel.map((t, i) => (
        <Route key={t.place} trip={t} index={i} on={selected === i} dim={selected !== null && selected !== i} still={reducedMotion} onSelect={onSelect} />
      ))}
      <Label position={[TOWER.x, TOWER.floors * 3.4 + 22, TOWER.z]} center zIndexRange={[21, 0]} style={{ pointerEvents: "none" }}>
        <div className="city-pin" data-on="true" aria-hidden="true"><i /><span>Solenne Tower</span></div>
      </Label>
      <Effects tier={tier} bloom={0.25} />
    </>
  );
}

export default function LocationScene({ selected, onSelect, ...props }: SceneProps & { selected: number | null; onSelect: (i: number | null) => void }) {
  return (
    <SceneCanvas {...props} exposure={1.05} camera={{ fov: 30, near: 5, far: 4000, position: [190, 420, 620] }} onPointerMissed={(e) => { if (e.type === "click") onSelect(null); }}>
      <World selected={selected} onSelect={onSelect} />
    </SceneCanvas>
  );
}
