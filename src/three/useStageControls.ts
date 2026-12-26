"use client";
import { useEffect, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import type { CameraControls } from "@react-three/drei";

/**
 * Lets orbit controls live inside a scrolling page: a plain wheel scrolls the
 * page, pinch or ctrl+wheel zooms, and vertical swipes still scroll on touch.
 */
export function useStageControls(ref: RefObject<CameraControls | null>, zoom = true) {
  const el = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.mouseButtons.wheel = 0;
    c.mouseButtons.right = 0;
    c.mouseButtons.middle = 0;
    c.touches.two = zoom ? 1024 : 0; // TOUCH_DOLLY
    c.touches.three = 0;
    const onWheel = (e: WheelEvent) => {
      c.mouseButtons.wheel = zoom && e.ctrlKey ? 16 : 0; // DOLLY
    };
    el.addEventListener("wheel", onWheel, { capture: true, passive: true });
    return () => el.removeEventListener("wheel", onWheel, { capture: true });
  }, [ref, el, zoom]);
}
