"use client";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { BuildingGeo } from "./tower";
import { bronze, facadeMaterial, railGlass, stoneMaterial, type FacadeOptions, type StoneOptions } from "./materials";

export type BuildingMaterials = ReturnType<typeof createBuildingMaterials>;

export function createBuildingMaterials(facade: FacadeOptions = {}, stone: StoneOptions = {}, clip?: THREE.Plane[]) {
  return {
    glass: facadeMaterial({ ...facade, clip }),
    stone: stoneMaterial({ ...stone, clip }),
    metal: bronze(clip),
    rail: railGlass(clip),
  };
}

export function useBuildingMaterials(facade?: FacadeOptions, stone?: StoneOptions, clip?: THREE.Plane[]) {
  // Options are read once: scenes animate the uniforms instead of rebuilding.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mats = useMemo(() => createBuildingMaterials(facade, stone, clip), []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

/** Renders merged building geometry with one mesh per material. */
export function Building({ make, mats, shadows = true, ...props }: { make: () => BuildingGeo; mats: BuildingMaterials; shadows?: boolean } & React.ComponentProps<"group">) {
  const parts = useMemo(() => {
    const g = make();
    return (Object.keys(g) as (keyof BuildingGeo)[]).filter((k) => !g[k].empty).map((k) => ({ k, geometry: g[k].build() }));
    // Geometry is built once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => parts.forEach((p) => p.geometry.dispose()), [parts]);
  return (
    <group {...props}>
      {parts.map(({ k, geometry }) => (
        <mesh key={k} geometry={geometry} material={mats[k]} castShadow={shadows && k !== "rail"} receiveShadow={shadows && k !== "rail"} />
      ))}
    </group>
  );
}
