"use client";
import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

const breathe = () => new Promise<void>((r) => setTimeout(r, 0));
const first = (m: THREE.Material | THREE.Material[]) => [m].flat()[0] as THREE.MeshStandardMaterial;

/** One mesh per distinct shader: same material, instancing and shadow use share a program. */
function sceneMeshes(scene: THREE.Scene) {
  const jobs = new Map<string, THREE.Object3D>();
  scene.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (m.isMesh) jobs.set(`${[m.material].flat().map((x) => x.uuid)}|${m.isInstancedMesh}|${m.receiveShadow}`, m);
  });
  return [...jobs.values()];
}

/** Stand-ins for the depth materials three creates internally while drawing shadow maps. */
function shadowMeshes(scene: THREE.Scene) {
  const flip = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
  const jobs = new Map<string, THREE.Mesh>();
  scene.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isMesh || !m.castShadow) return;
    const src = first(m.material);
    const cut = src.alphaTest > 0;
    const side = src.shadowSide ?? flip[src.side];
    const key = `${m.isInstancedMesh}|${cut}|${side}`;
    if (jobs.has(key)) return;
    const depth = new THREE.MeshDepthMaterial({ side, alphaTest: src.alphaTest, map: cut ? src.map : null, alphaMap: cut ? src.alphaMap : null });
    if (m.isInstancedMesh) {
      const copy = new THREE.InstancedMesh(m.geometry, depth, 1);
      copy.instanceColor = m.instanceColor;
      jobs.set(key, copy);
    } else jobs.set(key, new THREE.Mesh(m.geometry, depth));
  });
  return [...jobs.values()];
}

type Pass = { renderToScreen?: boolean; fullscreenMaterial?: THREE.Material };

/** Full-screen materials of the effect passes, wherever each pass keeps them. The last pass draws to the screen itself. */
function effectMeshes(composer: unknown) {
  const passes = (composer as { passes?: Pass[] } | null)?.passes ?? [];
  const mats = new Set<THREE.Material>();
  const seen = new Set<object>();
  const visit = (v: unknown, depth: number) => {
    if (!v || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    if ((v as THREE.Material).isMaterial) return void mats.add(v as THREE.Material);
    const skip = v as Partial<Record<"isObject3D" | "isTexture" | "isRenderTarget" | "isWebGLRenderer" | "isBufferGeometry", boolean>>;
    if (skip.isTexture || skip.isRenderTarget || skip.isWebGLRenderer || skip.isBufferGeometry || ArrayBuffer.isView(v)) return;
    if (skip.isObject3D && !(v as THREE.Mesh).isMesh) return;
    if (skip.isObject3D) return visit((v as THREE.Mesh).material, depth);
    if (depth > 0) for (const x of Object.values(v)) visit(x, depth - 1);
  };
  for (const pass of passes) {
    seen.clear();
    visit(pass, 5);
  }
  // Position and uv only, like the passes' own triangle: other attributes would select another variant.
  const plane = new THREE.PlaneGeometry(2, 2).deleteAttribute("normal");
  const last = passes.find((q) => q.renderToScreen)?.fullscreenMaterial;
  const mesh = (m: THREE.Material) => new THREE.Mesh(plane, m);
  return { screen: last ? [mesh(last)] : [], buffered: [...mats].filter((m) => m !== last).map(mesh) };
}

/**
 * Compiles every shader before the first draw, in short slices and on the
 * driver's own threads. Drawing straight away would freeze the page while it
 * waits, which shows when a scene loads behind one that is already on screen.
 */
export function Compile({ offscreen, onDone }: { offscreen: boolean; onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let stop = false;
    const buffer = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const empty = new THREE.Scene();
    let depths: THREE.Mesh[] = [];
    const run = async () => {
      await breathe();
      const pending: Promise<unknown>[] = [];
      let slice = performance.now();
      const pause = async () => {
        if (performance.now() - slice < 10) return;
        await breathe();
        slice = performance.now();
      };
      const compile = async (list: THREE.Object3D[], lit: THREE.Scene, target: THREE.WebGLRenderTarget | null, fog = true) => {
        for (const mesh of list) {
          if (stop) return;
          const before = { target: gl.getRenderTarget(), fog: lit.fog };
          if (!fog) lit.fog = null;
          gl.setRenderTarget(target);
          pending.push(gl.compileAsync(mesh, camera, lit));
          gl.setRenderTarget(before.target);
          lit.fog = before.fog;
          await pause();
        }
      };
      // With effects on, the scene draws into a buffer, and that changes the shader variant.
      await compile(sceneMeshes(scene), scene, offscreen ? buffer : null);
      if (gl.shadowMap.enabled) await compile((depths = shadowMeshes(scene)), scene, buffer, false);
      if (offscreen) {
        const fx = effectMeshes(scene.userData.composer);
        await compile(fx.buffered, empty, buffer);
        await compile(fx.screen, empty, null);
      }
      await Promise.all(pending);
      // Reading back a program's uniforms is the part that blocks, so take them one at a time.
      for (const program of [...((gl.info.programs ?? []) as unknown as { getUniforms: () => unknown }[])]) {
        if (stop) return;
        program.getUniforms();
        await pause();
      }
    };
    // A failed warm-up only costs smoothness: the scene still draws.
    run().catch(() => {}).then(() => { if (!stop) onDone(); });
    return () => {
      stop = true;
      buffer.dispose();
      depths.forEach((d) => (d.material as THREE.Material).dispose());
    };
  }, [gl, scene, camera, offscreen, onDone]);
  return null;
}
