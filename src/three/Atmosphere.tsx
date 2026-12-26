"use client";
import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import type { Tier } from "@/hooks/useDevice";

export type Mood = "dusk" | "day";

/** Photographic sky dome. The lower half fades to the fog colour. */
export function Sky({ mood, rotation = 0, exposure = 1, radius = 3000, horizon }: { mood: Mood; rotation?: number; exposure?: number; radius?: number; horizon: string }) {
  const map = useTexture(`/hdri/${mood}-sky.webp`, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
  });
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { map: { value: map }, uE: { value: exposure }, uH: { value: new THREE.Color(horizon) } },
        vertexShader: "varying vec2 vUv; varying float vY; void main(){ vUv = uv; vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform sampler2D map; uniform float uE; uniform vec3 uH; varying vec2 vUv; varying float vY;
          void main(){ vec3 c = texture2D(map, vec2(vUv.x, max(vUv.y, 0.502))).rgb * uE;
          gl_FragColor = vec4(mix(uH, c, smoothstep(-0.01, 0.11, vY)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }`,
      }),
    [map, exposure, horizon],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} rotation-y={rotation} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[radius, 48, 32]} />
    </mesh>
  );
}

export function SkyLight({ mood, intensity = 1, rotation = 0 }: { mood: Mood; intensity?: number; rotation?: number }) {
  return <Environment files={`/hdri/${mood}.hdr`} environmentIntensity={intensity} environmentRotation={[0, rotation, 0]} />;
}

/** Lit swimming pool with a stone coping, y at the water line. */
export function Pool({ w, d, ...props }: { w: number; d: number } & React.ComponentProps<"group">) {
  const waves = useTexture("/textures/waternormals.webp", (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const normal = useMemo(() => {
    const t = waves.clone();
    t.repeat.set(w / 7, d / 7);
    t.needsUpdate = true;
    return t;
  }, [waves, w, d]);
  useFrame((_, dt) => { normal.offset.x += Math.min(dt, 0.05) * 0.02; });
  return (
    <group {...props}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#073f4a" emissive="#0f7f8c" emissiveIntensity={0.42} roughness={0.05} metalness={0.25} normalMap={normal} normalScale={[0.3, 0.3]} />
      </mesh>
      {([[0, d / 2 + 0.3, w + 1.2, 0.6], [0, -d / 2 - 0.3, w + 1.2, 0.6], [w / 2 + 0.3, 0, 0.6, d], [-w / 2 - 0.3, 0, 0.6, d]] as const).map(([x, z, a, b]) => (
        <mesh key={`${x}${z}`} position={[x, 0, z]} receiveShadow castShadow>
          <boxGeometry args={[a, 0.24, b]} />
          <meshStandardMaterial color="#b3a692" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/** Soft studio backdrop for scenes shown as models. */
export function Backdrop({ inner = "#4a4038", outer = "#171512" }: { inner?: string; outer?: string }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(140, 118, 0, 140, 118, 190);
    r.addColorStop(0, inner);
    r.addColorStop(1, outer);
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    scene.background = t;
    return () => { scene.background = null; t.dispose(); };
  }, [scene, inner, outer]);
  return null;
}

/** Planar-reflecting water on capable devices, environment-lit water elsewhere. */
export function Sea({ size = 4000, y = 0, z = 0, tier, sun, color = "#0c1a22", still = false }: { size?: number; y?: number; z?: number; tier: Tier; sun: [number, number, number]; color?: string; still?: boolean }) {
  const normals = useTexture("/textures/waternormals.webp", (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  });
  const mirror = tier === "high";
  const fog = useThree((s) => s.scene.fog !== null);
  const water = useMemo(() => {
    if (!mirror) return null;
    const w = new Water(new THREE.PlaneGeometry(size, size), {
      textureWidth: 768,
      textureHeight: 768,
      waterNormals: normals,
      sunDirection: new THREE.Vector3(...sun).normalize(),
      sunColor: "#ffd2a0",
      waterColor: color,
      distortionScale: 2.2,
      fog,
    });
    w.material.uniforms.size.value = 3.2;
    w.rotation.x = -Math.PI / 2;
    return w;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mirror, normals, size]);
  const flat = useMemo(() => {
    if (mirror) return null;
    const map = normals.clone();
    map.repeat.set(size / 60, size / 60);
    map.needsUpdate = true;
    return map;
  }, [mirror, normals, size]);
  useEffect(() => () => { water?.material.dispose(); water?.geometry.dispose(); flat?.dispose(); }, [water, flat]);
  useFrame((_, dt) => {
    if (still) return;
    const d = Math.min(dt, 0.05);
    if (water) water.material.uniforms.time.value += d * 0.35;
    if (flat) flat.offset.addScalar(d * 0.008);
  });
  if (water) return <primitive object={water} position={[0, y, z]} />;
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, y, z]}>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial color={color} roughness={0.16} metalness={0.6} normalMap={flat} normalScale={[0.35, 0.35]} />
    </mesh>
  );
}
