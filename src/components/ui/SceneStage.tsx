"use client";
import { Component, useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useDevice } from "@/hooks/useDevice";
import { warmup } from "@/lib/warmup";
import { TowerMark } from "./TowerMark";
import type { SceneProps } from "@/three/SceneCanvas";

class Boundary extends Component<{ onError: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.error("3D scene failed, showing the still image instead.", e);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Hosts a WebGL scene. Visitors see a loader and then the live model. The still
 * image is only used where 3D cannot run (no WebGL, a crash, or no JavaScript).
 * The first scene loads behind the opening loader and the others one by one
 * after it (see lib/warmup). They stay mounted and pause off screen. On low-end
 * devices only `first` is preloaded: the others mount shortly before they
 * scroll into view and are released after.
 */
export function SceneStage({ poster, alt, onLive, first = false, className = "", posterClassName = "", fallback, render }: { poster: string; alt: string; onLive?: () => void; first?: boolean; className?: string; posterClassName?: string; fallback?: ReactNode; render: (p: SceneProps) => ReactNode }) {
  const { ready, webgl, tier } = useDevice();
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(false);
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(false);
  const keep = tier !== "low";
  const preload = webgl && (keep || first);
  const id = useId();

  useEffect(() => {
    const el = box.current;
    if (!el || !preload) return;
    warmup.add(id, el, () => setTurn(true));
    return () => warmup.remove(id);
  }, [preload, id]);

  useEffect(() => {
    const el = box.current;
    if (!el || !webgl) return;
    const a = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "10%" });
    const b = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setNear(true);
        warmup.begin(id);
      } else if (!keep) {
        // Weak devices have little GPU memory, so distant scenes are released.
        setNear(false);
        setTurn(false);
        setShown(false);
      }
    }, { rootMargin: "45% 0px" });
    a.observe(el);
    b.observe(el);
    return () => {
      a.disconnect();
      b.disconnect();
    };
  }, [webgl, keep, id]);

  const onReady = useCallback(() => {
    setShown(true);
    warmup.done(id);
    onLive?.();
  }, [onLive, id]);
  const onFail = useCallback(() => {
    setFailed(true);
    warmup.done(id);
    onLive?.();
  }, [onLive, id]);
  const still = ready && (!webgl || failed);
  const live = webgl && (near || turn) && !failed;
  return (
    <div ref={box} className={`absolute inset-0 overflow-hidden ${className}`} data-scene={still ? "still" : shown ? "live" : "loading"}>
      {still && fallback}
      {still && !fallback && <Image src={poster} alt={alt} fill sizes="100vw" loading="eager" className={`object-cover ${posterClassName}`} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <noscript><img src={poster} alt={alt} className="absolute inset-0 size-full object-cover" /></noscript>
      {live && (
        <div className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: shown ? 1 : 0 }}>
          <Boundary onError={onFail}>{render({ active: active || !shown, onReady })}</Boundary>
        </div>
      )}
      {!still && !shown && <div className="absolute inset-0 grid place-items-center" role="status"><TowerMark looping className="h-32" /><span className="sr-only">Loading 3D view</span></div>}
    </div>
  );
}
