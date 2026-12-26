"use client";
import { createContext, Suspense, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, type CanvasProps } from "@react-three/fiber";
import { AdaptiveDpr, Html, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { useDevice } from "@/hooks/useDevice";
import { warmup } from "@/lib/warmup";
import { Compile } from "./Compile";

// Every scene's models, textures and skies go through three's default manager,
// so the opening loader can show real download progress for the scene being preloaded.
if (typeof window !== "undefined") {
  const m = THREE.DefaultLoadingManager;
  const before = m.onProgress;
  m.onProgress = (url, loaded, total) => {
    before?.(url, loaded, total);
    warmup.assets(loaded / Math.max(total, 3));
  };
}

/** Calls back once a few frames have actually been drawn. */
function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 4) onReady();
  });
  return null;
}

const LabelLayer = createContext<React.RefObject<HTMLDivElement | null> | null>(null);

/**
 * Html label in a layer this component owns. Drei's default parent changes
 * while a canvas unmounts, which throws when a scene is released on phones.
 */
export function Label(props: React.ComponentProps<typeof Html>) {
  const layer = useContext(LabelLayer);
  return <Html {...props} portal={(layer ?? undefined) as React.ComponentProps<typeof Html>["portal"]} />;
}

export type SceneProps = { active: boolean; onReady: () => void };

export default function SceneCanvas({ active, onReady, children, shadows = true, exposure = 1, ...props }: SceneProps & { exposure?: number } & CanvasProps) {
  const { tier } = useDevice();
  const max = tier === "high" ? 1.75 : tier === "medium" ? 1.5 : 1;
  const [dpr, setDpr] = useState(Math.min(max, typeof window === "undefined" ? 1 : devicePixelRatio));
  const [lost, setLost] = useState(false);
  const [compiled, setCompiled] = useState(false);
  const onCompiled = useCallback(() => setCompiled(true), []);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setLost(true);
    };
    const onBack = () => setLost(false);
    el.addEventListener("webglcontextlost", onLost);
    el.addEventListener("webglcontextrestored", onBack);
    return () => {
      el.removeEventListener("webglcontextlost", onLost);
      el.removeEventListener("webglcontextrestored", onBack);
    };
  }, []);

  return (
    <LabelLayer.Provider value={layer}>
    <Canvas
      ref={canvas}
      dpr={dpr}
      shadows={shadows && tier !== "low" ? { type: THREE.PCFShadowMap } : false}
      frameloop={active && compiled && !lost ? "always" : "never"}
      gl={{ antialias: tier !== "high", powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure, stencil: false }}
      {...props}
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.75, d - 0.35))} flipflops={2}>
        <AdaptiveDpr pixelated={false} />
        <Suspense fallback={null}>
          {children}
          <Compile offscreen={tier === "high"} onDone={onCompiled} />
          <Ready onReady={onReady} />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
    <div ref={layer} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </LabelLayer.Provider>
  );
}
