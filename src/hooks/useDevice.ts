"use client";
import { useSyncExternalStore } from "react";

export type Tier = "high" | "medium" | "low";
export type Device = {
  /** False during server rendering and the first client render. */
  ready: boolean;
  webgl: boolean;
  reducedMotion: boolean;
  touch: boolean;
  tier: Tier;
};

const server: Device = { ready: false, webgl: false, reducedMotion: false, touch: false, tier: "medium" };
let cached: Device | null = null;

function detectWebGL(): { ok: boolean; software: boolean } {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return { ok: false, software: false };
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { ok: true, software: /swiftshader|llvmpipe|software|basic render/i.test(name) };
  } catch {
    return { ok: false, software: false };
  }
}

function read(): Device {
  if (cached) return cached;
  const gl = detectWebGL();
  const touch = matchMedia("(pointer: coarse)").matches;
  const narrow = Math.min(innerWidth, innerHeight) < 600;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const tier: Tier = gl.software || cores <= 2 || memory <= 2 ? "low" : touch || narrow || cores <= 4 || memory <= 4 ? "medium" : "high";
  cached = { ready: true, webgl: gl.ok, reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, touch, tier };
  return cached;
}

function subscribe(cb: () => void) {
  const mq = matchMedia("(prefers-reduced-motion: reduce)");
  const on = () => {
    if (cached) cached = { ...cached, reducedMotion: mq.matches };
    cb();
  };
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
}

export const useDevice = () => useSyncExternalStore(subscribe, read, () => server);
