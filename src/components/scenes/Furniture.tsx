"use client";
import { useEffect, useMemo } from "react";
import { Clone, RoundedBox, useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { Geo } from "@/three/geo";

export type V3 = [number, number, number];

/** Loads a colour, normal and roughness set and tiles it per metre. */
export function usePbr(name: string, tilesPerMetre: number, props: THREE.MeshStandardMaterialParameters = {}) {
  const src = useTexture([`/textures/${name}_diff.webp`, `/textures/${name}_nor_gl.webp`, `/textures/${name}_rough.webp`]);
  const mat = useMemo(() => {
    const [map, normalMap, roughnessMap] = src.map((t) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.setScalar(tilesPerMetre);
      c.anisotropy = 8;
      c.needsUpdate = true;
      return c;
    });
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, ...props });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, tilesPerMetre]);
  useEffect(() => () => { mat.map?.dispose(); mat.normalMap?.dispose(); mat.roughnessMap?.dispose(); mat.dispose(); }, [mat]);
  return mat;
}

/** Colour-only texture tiled per metre, for surfaces drawn in-house. */
export function useStone(file: string, tilesPerMetre: number, props: THREE.MeshPhysicalMaterialParameters) {
  const src = useTexture(`/textures/${file}.webp`);
  const mat = useMemo(() => {
    const map = src.clone();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.setScalar(tilesPerMetre);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({ map, ...props });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, tilesPerMetre]);
  useEffect(() => () => { mat.map?.dispose(); mat.dispose(); }, [mat]);
  return mat;
}

/** Woven cloth in a plain colour: weave from the normal map, no printed pattern. */
export function useCloth(color: string, tilesPerMetre: number) {
  const src = useTexture("/textures/poly_wool_herringbone_nor_gl.webp");
  const mat = useMemo(() => {
    const normalMap = src.clone();
    normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.setScalar(tilesPerMetre);
    normalMap.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({ color, normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.95, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color("#fff3df") });
  }, [src, color, tilesPerMetre]);
  useEffect(() => () => { mat.normalMap?.dispose(); mat.dispose(); }, [mat]);
  return mat;
}

export type ModelName = "mid_century_lounge_chair" | "modern_arm_chair_01" | "coffee_table_round_01" | "modern_wooden_cabinet" | "modern_ceiling_lamp_01" | "potted_plant_01" | "potted_plant_02" | "potted_plant_04" | "ceramic_vase_01" | "ceramic_vase_04"  | "side_table_01";
const url = (n: ModelName) => `/models/${n}.glb`;

export function Model({ name, ...props }: { name: ModelName } & Omit<React.ComponentProps<"group">, "ref">) {
  const { scene } = useGLTF(url(name));
  return <Clone object={scene} castShadow receiveShadow {...props} />;
}

type Mat = THREE.Material;
const Soft = ({ p, s, m, r = 0.08 }: { p: V3; s: V3; m: Mat; r?: number }) => (
  <RoundedBox args={s} radius={Math.min(r, Math.min(...s) / 2.05)} smoothness={4} position={p} material={m} castShadow receiveShadow />
);
export const Box = ({ p, s, m, shadow = true }: { p: V3; s: V3; m: Mat; shadow?: boolean }) => {
  const g = useMemo(() => new Geo().box(0, -s[1] / 2, 0, s[0], s[1], s[2]).build(), [s[0], s[1], s[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} position={p} material={m} castShadow={shadow} receiveShadow />;
};

/** Three-seat sofa with a chaise, facing -x. */
export function Sofa({ fabric, accent, base, ...props }: { fabric: Mat; accent: Mat; base: Mat } & React.ComponentProps<"group">) {
  return (
    <group {...props}>
      <Box p={[0, 0.07, 0]} s={[0.8, 0.08, 2.9]} m={base} />
      <Soft p={[0, 0.24, 0]} s={[1, 0.26, 3.1]} m={fabric} />
      <Soft p={[-0.75, 0.24, 1.05]} s={[1.5, 0.26, 1]} m={fabric} />
      {[-1.02, 0, 1.02].map((z) => <Soft key={z} p={[z === 1.02 ? -0.82 : -0.1, 0.45, z]} s={[z === 1.02 ? 1.5 : 0.84, 0.2, 0.99]} m={fabric} r={0.09} />)}
      <Soft p={[0.42, 0.52, 0]} s={[0.24, 0.62, 3.1]} m={fabric} r={0.1} />
      {[-1.02, 0, 1.02].map((z) => <group key={z} position={[0.2, 0.72, z]} rotation-z={-0.16}><Soft p={[0, 0, 0]} s={[0.24, 0.46, 0.96]} m={fabric} r={0.11} /></group>)}
      <Soft p={[-0.02, 0.44, -1.58]} s={[1.04, 0.44, 0.2]} m={fabric} r={0.09} />
      <group position={[-0.02, 0.76, -1.2]} rotation={[0.25, 0, -0.32]}><Soft p={[0, 0, 0]} s={[0.17, 0.46, 0.46]} m={accent} r={0.08} /></group>
      <group position={[0.02, 0.74, 0.5]} rotation={[-0.15, 0.1, -0.3]}><Soft p={[0, 0, 0]} s={[0.15, 0.4, 0.56]} m={accent} r={0.07} /></group>
    </group>
  );
}

/** Dining chair: padded shell on slim bronze legs, facing +z. */
export function DiningChair({ fabric, metal, ...props }: { fabric: Mat; metal: Mat } & React.ComponentProps<"group">) {
  const back = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 0.27, Math.PI * 1.08, Math.PI * 1.92, false);
    shape.absarc(0, 0, 0.215, Math.PI * 1.92, Math.PI * 1.08, true);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 4, curveSegments: 28 }).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.5, 0.02);
  }, []);
  useEffect(() => () => back.dispose(), [back]);
  return (
    <group {...props}>
      <mesh geometry={back} material={fabric} castShadow receiveShadow />
      <Soft p={[0, 0.45, 0.02]} s={[0.47, 0.09, 0.46]} m={fabric} r={0.043} />
      {[[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.2], [0.19, 0.2]].map(([x, z]) => <mesh key={`${x}${z}`} material={metal} position={[x, 0.205, z]} castShadow><cylinderGeometry args={[0.011, 0.008, 0.41, 10]} /></mesh>)}
    </group>
  );
}

/** Upholstered bed. Head at x = 0, foot towards -x. */
export function Bed({ fabric, linen, accent, wood, ...props }: { fabric: Mat; linen: Mat; accent: Mat; wood: Mat } & React.ComponentProps<"group">) {
  return (
    <group {...props}>
      <Box p={[-1.02, 0.08, 0]} s={[1.9, 0.1, 1.7]} m={wood} />
      <Soft p={[-1.05, 0.24, 0]} s={[2.14, 0.26, 1.94]} m={fabric} r={0.06} />
      <Soft p={[-1.05, 0.46, 0]} s={[2.02, 0.24, 1.84]} m={linen} r={0.1} />
      <Soft p={[-1.32, 0.545, 0]} s={[1.52, 0.16, 1.98]} m={linen} r={0.075} />
      <Soft p={[-1.72, 0.6, 0]} s={[0.62, 0.1, 2.02]} m={accent} r={0.045} />
      {[-0.84, -0.42, 0, 0.42, 0.84].map((z) => <Soft key={z} p={[-0.02, 0.72, z]} s={[0.14, 0.98, 0.42]} m={fabric} r={0.06} />)}
      {[-0.46, 0.46].map((z) => (
        <group key={z}>
          <group position={[-0.25, 0.72, z]} rotation-z={-0.42}><Soft p={[0, 0, 0]} s={[0.2, 0.46, 0.74]} m={linen} r={0.095} /></group>
          <group position={[-0.44, 0.69, z]} rotation-z={-0.55}><Soft p={[0, 0, 0]} s={[0.17, 0.4, 0.66]} m={linen} r={0.08} /></group>
        </group>
      ))}
      <group position={[-0.62, 0.68, 0]} rotation-z={-0.6}><Soft p={[0, 0, 0]} s={[0.14, 0.3, 0.6]} m={accent} r={0.065} /></group>
    </group>
  );
}

/** Pleated curtain hanging along x. */
export function Curtain({ width, height, mat, ...props }: { width: number; height: number; mat: Mat } & React.ComponentProps<"mesh">) {
  const g = useMemo(() => {
    const n = Math.round(width * 60);
    const geo = new THREE.PlaneGeometry(width, height, n, 6);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const drop = 0.5 - p.getY(i) / height;
      p.setZ(i, Math.sin(x * 44 + Math.sin(x * 9) * 1.1) * (0.03 + drop * 0.026));
    }
    geo.computeVertexNormals();
    return geo;
  }, [width, height]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={mat} castShadow receiveShadow {...props} />;
}

const profile = (pts: [number, number][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));

export function Bathtub({ mat, metal, ...props }: { mat: Mat; metal: Mat } & React.ComponentProps<"group">) {
  const pts = useMemo(() => profile([[0, 0.02], [0.3, 0.02], [0.345, 0.05], [0.385, 0.3], [0.425, 0.56], [0.44, 0.585], [0.42, 0.6], [0.395, 0.585], [0.36, 0.36], [0.31, 0.17], [0.22, 0.13], [0, 0.125]]), []);
  return (
    <group {...props}>
      <mesh material={mat} scale={[1.95, 1, 0.95]} castShadow receiveShadow><latheGeometry args={[pts, 64]} /></mesh>
      <mesh position={[0, 0.42, 0]} rotation-x={-Math.PI / 2} scale={[1.95, 0.95, 1]}>
        <circleGeometry args={[0.366, 48]} />
        <meshStandardMaterial color="#9db8bb" roughness={0.03} metalness={0.1} transparent opacity={0.55} />
      </mesh>
      <Tap metal={metal} position={[0.55, 0, -0.5]} height={1.02} reach={0.3} />
    </group>
  );
}

export function Tap({ metal, height, reach, ...props }: { metal: Mat; height: number; reach: number } & React.ComponentProps<"group">) {
  const g = useMemo(() => {
    const r = Math.min(0.08, reach / 2);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, height - r, 0), new THREE.Vector3(0, height, r), new THREE.Vector3(0, height, reach - r / 2), new THREE.Vector3(0, height - r, reach)], false, "catmullrom", 0.12);
    return new THREE.TubeGeometry(c, 40, 0.016, 10);
  }, [height, reach]);
  useEffect(() => () => g.dispose(), [g]);
  return (
    <group {...props}>
      <mesh geometry={g} material={metal} castShadow />
      <mesh material={metal} position-y={0.012}><cylinderGeometry args={[0.035, 0.035, 0.024, 20]} /></mesh>
      <mesh material={metal} position={[0.05, height * 0.5, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.012, 0.012, 0.08, 10]} /></mesh>
    </group>
  );
}

export function Toilet({ mat, metal, ...props }: { mat: Mat; metal: Mat } & React.ComponentProps<"group">) {
  const pts = useMemo(() => profile([[0, 0], [0.12, 0], [0.16, 0.1], [0.195, 0.24], [0.2, 0.3], [0.19, 0.315], [0, 0.315]]), []);
  return (
    <group {...props}>
      <mesh material={mat} position={[0, 0.12, 0.3]} scale={[0.95, 1, 1.35]} castShadow><latheGeometry args={[pts, 40]} /></mesh>
      <Soft p={[0, 0.28, 0.1]} s={[0.36, 0.3, 0.2]} m={mat} r={0.05} />
      <mesh material={mat} position={[0, 0.45, 0.3]} scale={[0.98, 1, 1.38]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.035, 40]} /></mesh>
      <Box p={[0, 1.05, 0.012]} s={[0.24, 0.15, 0.015]} m={metal} />
    </group>
  );
}

export function Basin({ mat, ...props }: { mat: Mat } & React.ComponentProps<"mesh">) {
  const pts = useMemo(() => profile([[0, 0.01], [0.13, 0.01], [0.17, 0.05], [0.21, 0.12], [0.215, 0.13], [0.2, 0.13], [0.16, 0.06], [0.1, 0.03], [0, 0.028]]), []);
  return <mesh material={mat} castShadow {...props}><latheGeometry args={[pts, 40]} /></mesh>;
}

/** Slim floor lamp with a linen drum shade. */
export function FloorLamp({ metal, on, ...props }: { metal: Mat; on: number } & React.ComponentProps<"group">) {
  return (
    <group {...props}>
      <mesh material={metal} position-y={0.015}><cylinderGeometry args={[0.15, 0.15, 0.03, 32]} /></mesh>
      <mesh material={metal} position-y={0.75} castShadow><cylinderGeometry args={[0.011, 0.011, 1.5, 10]} /></mesh>
      <mesh position-y={1.55}>
        <cylinderGeometry args={[0.17, 0.2, 0.3, 40, 1, true]} />
        <meshStandardMaterial color="#efe2cb" emissive="#ffc37d" emissiveIntensity={on * 1.6} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function TableLamp({ metal, on, ...props }: { metal: Mat; on: number } & React.ComponentProps<"group">) {
  return (
    <group {...props}>
      <mesh material={metal} position-y={0.12} castShadow><sphereGeometry args={[0.075, 24, 18]} /></mesh>
      <mesh material={metal} position-y={0.02}><cylinderGeometry args={[0.06, 0.06, 0.04, 24]} /></mesh>
      <mesh position-y={0.32}>
        <cylinderGeometry args={[0.1, 0.15, 0.2, 32, 1, true]} />
        <meshStandardMaterial color="#efe2cb" emissive="#ffc37d" emissiveIntensity={on * 1.7} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Abstract canvas drawn at runtime, framed in bronze. */
export function Artwork({ w, h, seed, frame, ...props }: { w: number; h: number; seed: number; frame: Mat } & React.ComponentProps<"group">) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 384;
    c.height = Math.round((384 * h) / w);
    const g = c.getContext("2d")!;
    let s = seed * 7919;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = "#e6dccb";
    g.fillRect(0, 0, c.width, c.height);
    const tones = ["#2c2925", "#a77f52", "#c9b79b", "#5d6a6c", "#8a5f42"];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = tones[Math.floor(r() * tones.length)];
      g.globalAlpha = 0.86;
      g.beginPath();
      const x = r() * c.width;
      const y = (0.2 + r() * 0.7) * c.height;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) g.bezierCurveTo(r() * c.width, r() * c.height, r() * c.width, r() * c.height, r() * c.width, (0.2 + r() * 0.8) * c.height);
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 0.05;
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "#000" : "#fff"; g.fillRect(r() * c.width, r() * c.height, 2, 1); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [w, h, seed]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <group {...props}>
      <Box p={[0, 0, 0.015]} s={[w + 0.05, h + 0.05, 0.03]} m={frame} />
      <mesh position-z={0.032}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
    </group>
  );
}
