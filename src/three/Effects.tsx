"use client";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useThree } from "@react-three/fiber";
import type { Tier } from "@/hooks/useDevice";

/** Film-style finish. Skipped below the high tier, where the renderer tone maps directly. */
export function Effects({ tier, ao = 0, bloom = 0.55 }: { tier: Tier; ao?: number; bloom?: number }) {
  const scene = useThree((s) => s.scene);
  if (tier !== "high") return null;
  return (
    <EffectComposer ref={(c) => { scene.userData.composer = c; }} multisampling={ao ? 0 : 4} enableNormalPass={false}>
      {ao ? <N8AO halfRes aoRadius={ao} distanceFalloff={0.6} intensity={2.6} quality="medium" /> : <></>}
      <Bloom mipmapBlur intensity={bloom} luminanceThreshold={0.95} luminanceSmoothing={0.25} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {ao ? <SMAA /> : <></>}
      <Vignette offset={0.28} darkness={0.5} />
    </EffectComposer>
  );
}
