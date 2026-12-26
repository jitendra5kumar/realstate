"use client";
import { useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { CameraControls, useTexture } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { solidRuns, tourPlan as plan, WALL_HEIGHT as H, type Wall } from "@/data/plans";
import { HUB, tourStops, type TourStop, type V3 } from "@/data/tour";
import { useDevice } from "@/hooks/useDevice";
import { Building, useBuildingMaterials } from "@/three/Building";
import { farShore } from "@/three/buildings";
import { Effects } from "@/three/Effects";
import { Geo } from "@/three/geo";
import { bronze, railGlass } from "@/three/materials";
import { Sky, SkyLight, type Mood } from "@/three/Atmosphere";
import SceneCanvas, { Label, type SceneProps } from "@/three/SceneCanvas";
import { useStageControls } from "@/three/useStageControls";
import { Artwork, Basin, Bathtub, Bed, Box, Curtain, FloorLamp, Model, Sofa, TableLamp, Tap, Toilet, DiningChair, useCloth, usePbr, useStone } from "./Furniture";

export type TourView = "overview" | (string & {});
export type ApartmentSceneProps = SceneProps & { view: TourView; mood: Mood; onView: (v: TourView) => void };

const OX = -plan.w / 2;
const OZ = -plan.d / 2;
const world = ([x, y, z]: V3) => new THREE.Vector3(x + OX, y, z + OZ);

RectAreaLightUniformsLib.init();

function useShell() {
  const g = useMemo(() => {
    const walls = new Geo();
    const frames = new Geo();
    const glass = new Geo();
    const doors = new Geo();
    const skirting = new Geo();
    const seg = (g: Geo, w: Wall, a: number, b: number, y0: number, h: number, t: number) =>
      w.axis === "x" ? g.box((a + b) / 2, y0, w.at, b - a, h, t) : g.box(w.at, y0, (a + b) / 2, t, h, b - a);
    for (const w of plan.walls) {
      const t = w.thick ?? 0.12;
      const ext = t / 2;
      for (const [a, b] of solidRuns(w)) {
        // External corners run past the centre line so the shell closes.
        const a0 = w.thick && a === w.from && w.axis === "x" ? a - ext : a;
        const b0 = w.thick && b === w.to && w.axis === "x" ? b + ext : b;
        seg(walls, w, a0, b0, 0, H, t);
        seg(skirting, w, a0, b0, 0, 0.09, t + 0.024);
      }
      for (const o of w.openings ?? []) {
        const top = o.kind === "window" ? H - 0.14 : 2.3;
        seg(walls, w, o.from, o.to, top, H - top, t);
        if (o.kind === "window") {
          seg(glass, w, o.from, o.to, 0.05, top - 0.05, 0.02);
          seg(frames, w, o.from, o.to, 0, 0.05, 0.12);
          seg(frames, w, o.from, o.to, top - 0.05, 0.05, 0.12);
          const n = Math.max(1, Math.round((o.to - o.from) / 1.7));
          for (let i = 0; i <= n; i++) {
            const c = o.from + ((o.to - o.from) * i) / n;
            seg(frames, w, c - 0.025, c + 0.025, 0.05, top - 0.1, 0.12);
          }
        } else {
          seg(frames, w, o.from, o.from + 0.035, 0, top, t + 0.03);
          seg(frames, w, o.to - 0.035, o.to, 0, top, t + 0.03);
          seg(frames, w, o.from, o.to, top - 0.035, 0.035, t + 0.03);
        }
      }
    }
    // Entrance door is closed. Interior doors stand open against the wall.
    doors.box(5.55, 0, 0, 1.02, 2.26, 0.06);
    doors.box(3.57, 0, 4.5, 0.045, 2.24, 0.88);
    doors.box(13.43, 0, 4.72, 0.045, 2.24, 0.88);
    return { walls: walls.build(), frames: frames.build(), glass: glass.build(), doors: doors.build(), skirting: skirting.build() };
  }, []);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
  return g;
}

function useMats() {
  const oak = usePbr("herringbone_parquet", 0.62, { roughness: 0.8 });
  const walnut = usePbr("walnut", 0.8, { roughness: 0.8 });
  const marble = useStone("marble", 0.42, { roughness: 0.16, clearcoat: 0.3 });
  const terrazzo = useStone("terrazzo", 0.6, { roughness: 0.3 });
  const boucle = useCloth("#e9dfcf", 2.6);
  const rug = useCloth("#b9aa94", 1.6);
  const seat = useCloth("#a08a70", 3);
  const plain = useMemo(
    () => ({
      plaster: new THREE.MeshStandardMaterial({ color: "#e6dccb", roughness: 0.95 }),
      window: new THREE.MeshBasicMaterial({ color: "#dfeaf0", transparent: true, opacity: 0.035, depthWrite: false }),
      ceiling: new THREE.MeshStandardMaterial({ color: "#f4eee4", roughness: 1 }),
      linen: new THREE.MeshStandardMaterial({ color: "#f1ebe0", roughness: 0.95 }),
      rust: new THREE.MeshStandardMaterial({ color: "#9a6440", roughness: 0.95 }),
      slate: new THREE.MeshStandardMaterial({ color: "#5b6264", roughness: 0.95 }),
      charcoal: new THREE.MeshStandardMaterial({ color: "#24211e", roughness: 0.55 }),
      ceramic: new THREE.MeshPhysicalMaterial({ color: "#f7f4ee", roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
      screen: new THREE.MeshStandardMaterial({ color: "#08090a", roughness: 0.42, metalness: 0 }),
      
      curtain: new THREE.MeshStandardMaterial({ color: "#e9dfcd", roughness: 1, side: THREE.DoubleSide }),
      sheet: new THREE.MeshStandardMaterial({ color: "#d9e6e6", roughness: 0.04, transparent: true, opacity: 0.13, depthWrite: false }),
      bronze: bronze(),
      frame: new THREE.MeshStandardMaterial({ color: "#2e2823", roughness: 0.42, metalness: 0.7 }),
      rail: railGlass(),
    }),
    [],
  );
  useEffect(() => () => Object.values(plain).forEach((m) => m.dispose()), [plain]);
  return { oak, marble, walnut, boucle, rug, seat, terrazzo, ...plain };
}
type Mats = ReturnType<typeof useMats>;

function Floors({ m }: { m: Mats }) {
  return (
    <>
      <Box p={[8.5, -0.1, 5]} s={[17.26, 0.2, 10.26]} m={m.oak} />
      <Box p={[1.62, 0.004, 1.98]} s={[3.2, 0.012, 3.9]} m={m.terrazzo} shadow={false} />
      <Box p={[15.38, 0.004, 2.08]} s={[3.2, 0.012, 4.1]} m={m.terrazzo} shadow={false} />
      <Box p={[8.5, -0.14, 11.4]} s={[17.26, 0.2, 2.5]} m={m.terrazzo} />
      <Box p={[8.5, 0.5, 12.58]} s={[17, 1.15, 0.02]} m={m.rail} shadow={false} />
      <Box p={[8.5, 1.09, 12.58]} s={[17.1, 0.05, 0.07]} m={m.bronze} />
    </>
  );
}

function Living({ m, on }: { m: Mats; on: number }) {
  return (
    <group>
      <Box p={[7.75, 0.012, 7.75]} s={[3.9, 0.024, 3.3]} m={m.rug} shadow={false} />
      <Sofa fabric={m.boucle} accent={m.rust} base={m.charcoal} position={[9.5, 0, 7.75]} />
      <Model name="coffee_table_round_01" position={[7.6, 0.02, 7.2]} />
      <Model name="ceramic_vase_04" position={[7.5, 0.46, 7.3]} scale={0.6} />
      <Model name="mid_century_lounge_chair" position={[7.15, 0.02, 9.05]} rotation-y={2.75} />
      <Model name="modern_wooden_cabinet" position={[5.12, 0, 7.6]} rotation-y={Math.PI / 2} />
      {/* Slatted walnut media wall. */}
      {Array.from({ length: 40 }, (_, i) => <Box key={i} p={[4.885, 1.45, 5.72 + i * 0.1]} s={[0.05, 2.9, 0.055]} m={m.walnut} />)}
      <Box p={[4.935, 1.62, 7.65]} s={[0.05, 0.92, 1.62]} m={m.screen} />
      <Model name="ceramic_vase_01" position={[5.12, 0.62, 8.75]} scale={0.85} />
      <Model name="potted_plant_02" position={[5.5, 0, 9.35]} scale={1.25} />
      <FloorLamp metal={m.bronze} on={on} position={[10.35, 0, 9.35]} />
      <Model name="side_table_01" position={[10.3, 0, 5.98]} scale={0.8} />
      <Artwork w={1.5} h={1.05} seed={5} frame={m.bronze} position={[12.13, 1.65, 7.8]} rotation-y={-Math.PI / 2} />
      <Curtain width={0.75} height={2.72} mat={m.curtain} position={[5.42, 1.4, 9.7]} />
      <Curtain width={0.75} height={2.72} mat={m.curtain} position={[11.62, 1.4, 9.7]} />
      {/* Dining. */}
      <group position={[10.75, 0, 4.75]}>
        <Box p={[0, 0.735, 0]} s={[1.9, 0.035, 0.95]} m={m.marble} />
        <mesh material={m.bronze} position={[0, 0.36, 0]} castShadow><cylinderGeometry args={[0.09, 0.3, 0.72, 40]} /></mesh>
        {[-0.48, 0.48].map((x) => (
          <group key={x}>
            <DiningChair fabric={m.seat} metal={m.bronze} position={[x, 0, -0.62]} />
            <DiningChair fabric={m.seat} metal={m.bronze} position={[x, 0, 0.62]} rotation-y={Math.PI} />
          </group>
        ))}
        <Model name="potted_plant_04" position={[0, 0.755, 0]} scale={0.8} />
        <Model name="modern_ceiling_lamp_01" position={[0, H, 0]} />
      </group>
    </group>
  );
}

function Kitchen({ m, on }: { m: Mats; on: number }) {
  const strip = useMemo(() => new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffd19a" }), []);
  useEffect(() => { strip.emissiveIntensity = 0.6 + on * 2.2; }, [strip, on]);
  return (
    <group>
      {/* Base run with recessed plinth, marble top and upstand. */}
      <Box p={[8.55, 0.05, 0.42]} s={[3.9, 0.1, 0.5]} m={m.charcoal} />
      {Array.from({ length: 6 }, (_, i) => <Box key={i} p={[6.925 + i * 0.65, 0.49, 0.44]} s={[0.642, 0.76, 0.6]} m={m.walnut} />)}
      <Box p={[8.55, 0.9, 0.45]} s={[3.92, 0.04, 0.66]} m={m.marble} />
      <Box p={[8.55, 1.21, 0.145]} s={[3.92, 0.58, 0.02]} m={m.marble} />
      <Box p={[8.55, 1.5, 0.27]} s={[3.9, 0.02, 0.24]} m={strip} shadow={false} />
      {Array.from({ length: 6 }, (_, i) => <Box key={i} p={[6.925 + i * 0.65, 2.02, 0.31]} s={[0.642, 1, 0.36]} m={m.walnut} />)}
      {/* Tall units with built-in oven. */}
      {[10.85, 11.5].map((x) => <Box key={x} p={[x, 1.26, 0.46]} s={[0.642, 2.52, 0.64]} m={m.walnut} />)}
      <Box p={[10.85, 1.35, 0.785]} s={[0.56, 0.52, 0.02]} m={m.screen} />
      <Box p={[10.85, 1.92, 0.785]} s={[0.56, 0.38, 0.02]} m={m.screen} />
      <Box p={[10.85, 1.57, 0.815]} s={[0.46, 0.018, 0.018]} m={m.bronze} />
      <Box p={[11.2, 1.3, 0.8]} s={[0.018, 0.9, 0.018]} m={m.bronze} />
      <Box p={[7.6, 0.925, 0.44]} s={[0.62, 0.008, 0.5]} m={m.screen} shadow={false} />
      {/* Island. */}
      <Box p={[8.8, 0.44, 2.45]} s={[2.7, 0.88, 0.8]} m={m.walnut} />
      <Box p={[8.8, 0.905, 2.52]} s={[2.9, 0.05, 1.08]} m={m.marble} />
      {[7.37, 10.23].map((x) => <Box key={x} p={[x, 0.44, 2.52]} s={[0.05, 0.88, 1.08]} m={m.marble} />)}
      <Box p={[8.3, 0.932, 2.3]} s={[0.7, 0.006, 0.4]} m={m.charcoal} shadow={false} />
      <Tap metal={m.bronze} height={0.34} reach={0.2} position={[8.3, 0.93, 2.06]} />
      <Model name="ceramic_vase_01" position={[9.7, 0.93, 2.45]} scale={0.9} />
      {[7.95, 8.65, 9.35].map((x) => (
        <group key={x} position={[x, 0, 3.32]}>
          <mesh material={m.boucle} position-y={0.66} castShadow><cylinderGeometry args={[0.19, 0.18, 0.09, 32]} /></mesh>
          <mesh material={m.bronze} position-y={0.31} castShadow><cylinderGeometry args={[0.02, 0.02, 0.62, 12]} /></mesh>
          <mesh material={m.bronze} position-y={0.012}><cylinderGeometry args={[0.2, 0.2, 0.024, 32]} /></mesh>
        </group>
      ))}
      {[8, 8.8, 9.6].map((x) => (
        <group key={x} position={[x, 0, 2.5]}>
          <mesh material={m.bronze} position-y={2.42}><cylinderGeometry args={[0.005, 0.005, 0.96, 6]} /></mesh>
          <mesh position-y={1.86} material={m.bronze}><cylinderGeometry args={[0.045, 0.045, 0.2, 24]} /></mesh>
          <mesh position-y={1.7}>
            <sphereGeometry args={[0.09, 24, 18]} />
            <meshStandardMaterial color="#f6ead6" emissive="#ffc98c" emissiveIntensity={0.35 + on * 2.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Bedrooms({ m, on }: { m: Mats; on: number }) {
  return (
    <group>
      <Box p={[3.1, 0.012, 7.6]} s={[2.9, 0.024, 3]} m={m.rug} shadow={false} />
      <Bed fabric={m.boucle} linen={m.linen} accent={m.rust} wood={m.walnut} position={[4.62, 0, 7.6]} />
      {[6.32, 8.88].map((z) => (
        <group key={z} position={[4.46, 0, z]}>
          <Box p={[0, 0.3, 0]} s={[0.42, 0.36, 0.5]} m={m.walnut} />
          <Box p={[0, 0.49, 0]} s={[0.44, 0.02, 0.52]} m={m.marble} />
          <TableLamp metal={m.bronze} on={on} position={[0.02, 0.5, 0]} />
        </group>
      ))}
      {[0.55, 1.2, 1.85, 2.5, 3.1].map((x) => <Box key={x} p={[x + 0.05, 1.3, 4.36]} s={[0.59, 2.6, 0.56]} m={m.walnut} />)}
      <Artwork w={1.3} h={0.8} seed={11} frame={m.bronze} position={[4.73, 1.85, 7.6]} rotation-y={-Math.PI / 2} />
      <Curtain width={0.7} height={2.72} mat={m.curtain} position={[0.72, 1.4, 9.7]} />
      <Curtain width={0.7} height={2.72} mat={m.curtain} position={[4.15, 1.4, 9.7]} />
      <Model name="modern_arm_chair_01" position={[0.95, 0, 8.95]} rotation-y={2.3} />

      <Box p={[14, 0.012, 7.6]} s={[2.9, 0.024, 3]} m={m.rug} shadow={false} />
      <Bed fabric={m.boucle} linen={m.linen} accent={m.slate} wood={m.walnut} position={[12.38, 0, 7.6]} rotation-y={Math.PI} />
      {[6.32, 8.88].map((z) => (
        <group key={z} position={[12.54, 0, z]}>
          <Box p={[0, 0.3, 0]} s={[0.42, 0.36, 0.5]} m={m.walnut} />
          <Box p={[0, 0.49, 0]} s={[0.44, 0.02, 0.52]} m={m.marble} />
          <TableLamp metal={m.bronze} on={on} position={[-0.02, 0.5, 0]} />
        </group>
      ))}
      {[14.4, 15, 15.6, 16.2].map((x) => <Box key={x} p={[x + 0.4, 1.3, 4.56]} s={[0.59, 2.6, 0.56]} m={m.walnut} />)}
      <Artwork w={1.3} h={0.8} seed={23} frame={m.bronze} position={[12.27, 1.85, 7.6]} rotation-y={Math.PI / 2} />
      <Curtain width={0.7} height={2.72} mat={m.curtain} position={[12.85, 1.4, 9.7]} />
      <Curtain width={0.7} height={2.72} mat={m.curtain} position={[16.28, 1.4, 9.7]} />
      <Model name="potted_plant_01" position={[16.45, 0, 9.3]} scale={1.3} />
    </group>
  );
}

/** Mirror lit by a one-off capture of its own room. */
function Mirror({ w, h, mood, ...props }: { w: number; h: number; mood: number } & React.ComponentProps<"mesh">) {
  const ref = useRef<THREE.Mesh>(null);
  const { gl, scene } = useThree();
  const { target, cam, mat } = useMemo(() => {
    const target = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    return { target, cam: new THREE.CubeCamera(0.1, 60, target), mat: new THREE.MeshStandardMaterial({ color: "#e4e7e6", roughness: 0.03, metalness: 1 }) };
  }, []);
  useEffect(() => {
    // Waits for the lamps to settle on the new time of day.
    const t = setTimeout(() => {
      const mesh = ref.current;
      if (!mesh) return;
      mesh.getWorldPosition(cam.position);
      cam.position.addScaledVector(mesh.getWorldDirection(new THREE.Vector3()), 0.7);
      mesh.visible = false;
      cam.update(gl, scene);
      mesh.visible = true;
      mat.envMap = target.texture;
      mat.needsUpdate = true;
    }, 500);
    return () => clearTimeout(t);
  }, [mood, cam, gl, scene, mat, target]);
  useEffect(() => () => { target.dispose(); mat.dispose(); }, [target, mat]);
  return <mesh ref={ref} material={mat} {...props}><planeGeometry args={[w, h]} /></mesh>;
}

function Vanity({ m, on, w, ...props }: { m: Mats; on: number; w: number } & React.ComponentProps<"group">) {
  return (
    <group {...props}>
      <Box p={[0, 0.62, 0.25]} s={[w, 0.4, 0.48]} m={m.walnut} />
      <Box p={[0, 0.84, 0.26]} s={[w + 0.02, 0.04, 0.52]} m={m.marble} />
      <Basin mat={m.ceramic} position={[0, 0.86, 0.28]} />
      <Tap metal={m.bronze} height={0.26} reach={0.15} position={[0, 0.86, 0.06]} />
      <mesh position={[0, 1.62, 0.02]} material={m.bronze}><boxGeometry args={[w * 0.82, 1.02, 0.03]} /></mesh>
      <Mirror w={w * 0.82 - 0.03} h={0.99} position={[0, 1.62, 0.037]} mood={on} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * w * 0.82) / 2 + s * 0.09, 1.65, 0.07]}>
          <capsuleGeometry args={[0.028, 0.42, 6, 16]} />
          <meshStandardMaterial color="#f6ead6" emissive="#ffd3a0" emissiveIntensity={0.4 + on * 2.2} />
        </mesh>
      ))}
    </group>
  );
}

function Shower({ m, w, d, ...props }: { m: Mats; w: number; d: number } & React.ComponentProps<"group">) {
  return (
    <group {...props}>
      <Box p={[0, 1.45, -d / 2 + 0.01]} s={[w, 2.9, 0.02]} m={m.marble} />
      <Box p={[0, 1.1, d / 2]} s={[w, 2.2, 0.012]} m={m.sheet} shadow={false} />
      <Box p={[0, 2.2, d / 2]} s={[w, 0.025, 0.025]} m={m.bronze} />
      <Box p={[-w / 2, 1.1, d / 2]} s={[0.025, 2.2, 0.025]} m={m.bronze} />
      <mesh material={m.bronze} position={[0, 2.25, -0.05]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.015, 40]} /></mesh>
      <mesh material={m.bronze} position={[0, 2.27, -d / 4 - 0.03]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.011, 0.011, d / 2 - 0.02, 10]} /></mesh>
      <Box p={[0, 1.15, -d / 2 + 0.035]} s={[0.24, 0.07, 0.04]} m={m.bronze} />
    </group>
  );
}

function Bathrooms({ m, on }: { m: Mats; on: number }) {
  return (
    <group>
      <Box p={[1.05, 1.45, 0.142]} s={[2.1, 2.9, 0.02]} m={m.marble} />
      <Bathtub mat={m.ceramic} metal={m.bronze} position={[1.12, 0.01, 0.82]} />
      <Model name="potted_plant_02" position={[0.4, 0, 1.75]} scale={0.75} />
      <Shower m={m} w={1.05} d={1.2} position={[2.7, 0, 0.74]} />
      <Toilet mat={m.ceramic} metal={m.bronze} position={[0.13, 0, 2.55]} rotation-y={Math.PI / 2} />
      <Vanity m={m} on={on} w={1.5} position={[1.5, 0, 3.94]} rotation-y={Math.PI} />

      <Shower m={m} w={2} d={1.15} position={[15.86, 0, 0.72]} />
      <Vanity m={m} on={on} w={1.35} position={[16.87, 0, 2.95]} rotation-y={-Math.PI / 2} />
      <Toilet mat={m.ceramic} metal={m.bronze} position={[14.3, 0, 0.13]} />
      <Artwork w={0.6} h={0.8} seed={31} frame={m.bronze} position={[15.3, 1.6, 4.13]} rotation-y={Math.PI} />
    </group>
  );
}

function Terrace({ m }: { m: Mats }) {
  return (
    <group>
      <group position={[9.9, -0.04, 11.55]}>
        <Model name="modern_arm_chair_01" position={[-0.95, 0, 0]} rotation-y={0.45} />
        <Model name="modern_arm_chair_01" position={[0.95, 0, 0]} rotation-y={-0.35} />
        <Model name="coffee_table_round_01" position={[0, 0, 0.25]} scale={0.62} />
      </group>
      {[4.8, 12.3].map((x) => (
        <group key={x} position={[x, -0.04, 12]}>
          <Box p={[0, 0.27, 0]} s={[1.3, 0.54, 0.45]} m={m.charcoal} />
          {[-0.42, 0, 0.42].map((d) => <Model key={d} name="potted_plant_01" position={[d, 0.3, 0]} scale={0.95} />)}
        </group>
      ))}
    </group>
  );
}

const spots: [number, number][] = [[6.2, 6], [6.2, 8.6], [8.6, 6], [8.6, 8.6], [11, 6.6], [11, 8.8], [7, 1.4], [8.8, 1.4], [10.6, 1.4], [4.05, 1.2], [4.05, 3], [12.95, 1.2], [12.95, 3], [1.2, 5.6], [1.2, 8.8], [3.4, 5.6], [3.4, 9.2], [13.8, 5.8], [13.8, 9.2], [16, 5.8], [16, 9.2], [1, 1.2], [2.4, 2.6], [15, 1.4], [15.6, 2.8]];

function Ceiling({ m, on }: { m: Mats; on: number }) {
  const lamp = useMemo(() => new THREE.MeshStandardMaterial({ color: "#fff4e2", emissive: "#ffdcae" }), []);
  useEffect(() => { lamp.emissiveIntensity = 0.5 + on * 5; }, [lamp, on]);
  return (
    <group>
      <Box p={[8.5, H + 0.11, 6.1]} s={[17.26, 0.22, 12.5]} m={m.ceiling} />
      {spots.map(([x, z], i) => (
        <group key={i} position={[x, H - 0.004, z]}>
          <mesh material={lamp} rotation-x={Math.PI / 2}><circleGeometry args={[0.038, 20]} /></mesh>
          <mesh material={m.bronze} rotation-x={Math.PI / 2}><ringGeometry args={[0.038, 0.052, 24]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function Lights({ mood, inside, tier }: { mood: Mood; inside: boolean; tier: string }) {
  const day = mood === "day";
  const windows: { p: V3; to: V3; w: number }[] = [
    { p: [8.5, 1.45, 9.85], to: [8.5, 1, 0], w: 6.6 },
    { p: [2.45, 1.45, 9.85], to: [2.45, 1, 0], w: 4 },
    { p: [14.55, 1.45, 9.85], to: [14.55, 1, 0], w: 4 },
  ];
  const bulbs: [V3, number, number][] = [
    [[8.5, 2.5, 7.4], 9, 7], [[10.75, 1.9, 4.75], 5, 5], [[8.8, 1.75, 2.6], 7, 6], [[10.35, 1.7, 9.2], 4, 5],
    [[4.2, 0.95, 6.3], 2.2, 4], [[4.2, 0.95, 8.9], 2.2, 4], [[2.2, 2.4, 6.4], 5, 6],
    [[12.8, 0.95, 6.3], 2.2, 4], [[12.8, 0.95, 8.9], 2.2, 4], [[14.9, 2.4, 6.6], 5, 6],
    [[1.6, 2.3, 2.2], 7, 5], [[15.4, 2.3, 2.3], 7, 5], [[4.05, 2.4, 2.2], 3, 4], [[12.95, 2.4, 2.2], 3, 4],
  ];
  return (
    <>
      <directionalLight
        position={[-2.5, 6.2, 24]} color={day ? "#ffe6c2" : "#ff9a62"} intensity={day ? 4.6 : 0.6} castShadow
        shadow-mapSize={tier === "high" ? [4096, 4096] : [2048, 2048]} shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-far={45} shadow-bias={-0.0003} shadow-normalBias={0.02}
      />
      <hemisphereLight args={day ? ["#fffaf0", "#b9977a", inside ? 0.62 : 0.9] : ["#ffd9ae", "#5c4434", inside ? 0.34 : 0.7]} />
      {inside && windows.map((w, i) => (
        <rectAreaLight key={i} position={w.p} width={w.w} height={2.6} color={day ? "#eaf2ff" : "#8f8fc4"} intensity={day ? 3.4 : 0.9} onUpdate={(l) => l.lookAt(w.to[0] + OX, w.to[1], w.to[2] + OZ)} />
      ))}
      {bulbs.map(([p, i, d], k) => <pointLight key={k} position={p} intensity={i * (day ? 0.3 : 0.95)} distance={d} decay={1.8} color="#ffc48a" />)}
    </>
  );
}

function View({ mood }: { mood: Mood }) {
  const src = useTexture("/textures/waternormals.webp");
  const waves = useMemo(() => {
    const t = src.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(70);
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }, [src]);
  useEffect(() => () => waves.dispose(), [waves]);
  const mats = useBuildingMaterials({ roomWidth: 3.6, lit: mood === "day" ? 0.04 : 0.45, glow: 1, yOffset: 0.5 }, { color: "#b9b1a6", soffit: 0 });
  useEffect(() => {
    mats.glass.facade.uLit.value = mood === "day" ? 0.04 : 0.45;
  }, [mood, mats]);
  return (
    <group position-y={-62}>
      <Building make={() => farShore(150, 900, 430, 900)} mats={mats} shadows={false} />
      <mesh rotation-x={-Math.PI / 2} position={[0, -1, 0]}>
        <circleGeometry args={[3000, 48]} />
        <meshStandardMaterial color={mood === "day" ? "#2b5a70" : "#2a3440"} roughness={0.24} metalness={0.35} normalMap={waves} normalScale={[0.5, 0.5]} />
      </mesh>
      <mesh position={[0, -2, 710]}>
        <boxGeometry args={[2600, 5, 640]} />
        <meshStandardMaterial color={mood === "day" ? "#5f6b4c" : "#37322f"} roughness={1} />
      </mesh>
    </group>
  );
}

function World({ view, mood, onView }: Omit<ApartmentSceneProps, keyof SceneProps>) {
  const { tier, reducedMotion } = useDevice();
  const { size, camera, scene } = useThree();
  const portrait = size.width / size.height < 0.95;
  const controls = useRef<CameraControls>(null);
  const shell = useShell();
  const m = useMats();
  const inside = view !== "overview";
  const on = mood === "day" ? 0.15 : 1;
  const prev = useRef<TourView | null>(null);
  const horizon = mood === "day" ? "#bfd0da" : "#94808a";
  const overviewBg = useMemo(() => new THREE.Color("#1a1714"), []);
  useStageControls(controls, !inside);

  useEffect(() => {
     
    scene.background = overviewBg;
  }, [scene, overviewBg]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const cam = camera as THREE.PerspectiveCamera;
    const from = prev.current;
    prev.current = view;
    const setFov = (f: number) => {
      cam.fov = f;
      cam.updateProjectionMatrix();
    };
    const roomFov = portrait ? 74 : 58;
    if (view === "overview") {
      setFov(36);
      c.minDistance = 8;
      c.maxDistance = portrait ? 48 : 32;
      c.minPolarAngle = 0.05;
      c.maxPolarAngle = 1.25;
      void c.setLookAt(portrait ? 6 : 4, portrait ? 34 : 20, portrait ? 22 : 18.5, portrait ? 0 : -1.2, 0, portrait ? 0 : -0.9, from !== null && !reducedMotion);
      return;
    }
    const stop = tourStops.find((s) => s.id === view) as TourStop;
    const eye = world(stop.eye);
    const dir = world(stop.look).sub(eye).normalize();
    // Orbiting a target a hand's width ahead behaves like turning your head.
    const place = (p: THREE.Vector3, d: THREE.Vector3) => void c.setLookAt(p.x, p.y, p.z, p.x + d.x * 0.12, p.y + d.y * 0.12, p.z + d.z * 0.12, false);
    const arrive = () => {
      c.minDistance = c.maxDistance = 0.12;
      c.minPolarAngle = 0.9;
      c.maxPolarAngle = 2.1;
      place(eye, dir);
    };
    c.minDistance = 0.01;
    c.maxDistance = Infinity;
    c.minPolarAngle = 0;
    c.maxPolarAngle = Math.PI;
    if (reducedMotion || from === null) {
      setFov(roomFov);
      arrive();
      return;
    }
    const start = c.getPosition(new THREE.Vector3());
    const d0 = c.getTarget(new THREE.Vector3()).sub(start).normalize();
    const old = tourStops.find((s) => s.id === from);
    // Walk out through the doors of one room and in through those of the next.
    const pts = old ? [start, ...old.route.map(world), world(HUB), ...[...stop.route].reverse().map(world), eye] : [start, eye.clone().add(new THREE.Vector3(0, 2.6, 0)), eye];
    const path = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const f0 = cam.fov;
    const s = { t: 0 };
    const p = new THREE.Vector3();
    const d = new THREE.Vector3();
    const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), d0, THREE.Object3D.DEFAULT_UP));
    const q1 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, THREE.Object3D.DEFAULT_UP));
    const q = new THREE.Quaternion();
     
    c.enabled = false;
    const tween = gsap.to(s, {
      t: 1,
      duration: old ? Math.min(3.6, 1.1 + path.getLength() * 0.2) : 2.4,
      ease: "power2.inOut",
      onUpdate: () => {
        path.getPointAt(s.t, p);
        d.set(0, 0, -1).applyQuaternion(q.slerpQuaternions(q0, q1, THREE.MathUtils.smootherstep(s.t, 0.05, 1)));
        setFov(THREE.MathUtils.lerp(f0, roomFov, s.t));
        place(p, d);
      },
      onComplete: () => { c.enabled = true; arrive(); },
    });
    return () => { tween.kill(); c.enabled = true; };
  }, [view, portrait, reducedMotion, camera]);

  return (
    <>
      <SkyLight mood={mood} intensity={inside ? (mood === "day" ? 0.3 : 0.26) : mood === "day" ? 0.5 : 0.42} rotation={0.6} />
      {inside && <fog attach="fog" args={[horizon, 380, 1700]} />}
      {inside && <Sky mood={mood} rotation={mood === "dusk" ? 2.9 : 0.6} horizon={horizon} exposure={mood === "day" ? 1.25 : 0.95} radius={1700} />}
      {inside && <View mood={mood} />}
      <CameraControls ref={controls} makeDefault smoothTime={0.5} draggingSmoothTime={0.1} azimuthRotateSpeed={inside ? -0.35 : 1} polarRotateSpeed={inside ? -0.35 : 1} />
      <group position={[OX, 0, OZ]}>
        <Lights mood={mood} inside={inside} tier={tier} />
        <mesh geometry={shell.walls} material={m.plaster} castShadow receiveShadow />
        <mesh geometry={shell.skirting} material={m.linen} receiveShadow />
        <mesh geometry={shell.frames} material={m.frame} castShadow receiveShadow />
        <mesh geometry={shell.glass} material={m.window} />
        <mesh geometry={shell.doors} material={m.walnut} castShadow receiveShadow />
        <Floors m={m} />
        <Living m={m} on={on} />
        <Kitchen m={m} on={on} />
        <Bedrooms m={m} on={on} />
        <Bathrooms m={m} on={on} />
        <Terrace m={m} />
        {inside && <Ceiling m={m} on={on} />}
        {!inside && tourStops.map((s) => (
          <Label key={s.id} position={[s.look[0], 2.2, s.id === "terrace" ? 11.5 : s.look[2]]} center zIndexRange={[20, 0]}>
            <button type="button" tabIndex={-1} aria-hidden="true" className="unit-pin" data-status="available" onClick={() => onView(s.id)}><b>{s.label}</b></button>
          </Label>
        ))}
      </group>
      {!inside && (
        <mesh position-y={-0.5} receiveShadow>
          <boxGeometry args={[23, 0.5, 18]} />
          <meshStandardMaterial color="#2a2622" roughness={0.5} />
        </mesh>
      )}
      <Effects tier={tier} ao={0.55} bloom={0.28} />
    </>
  );
}

export default function ApartmentScene({ active, onReady, ...rest }: ApartmentSceneProps) {
  return (
    <SceneCanvas active={active} onReady={onReady} exposure={rest.mood === "day" ? 1 : 1.05} camera={{ fov: 36, near: 0.08, far: 2400, position: [5, 17.5, 16.5] }}>
      <World {...rest} />
    </SceneCanvas>
  );
}
