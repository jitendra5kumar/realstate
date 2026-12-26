"use client";
import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useDevice } from "@/hooks/useDevice";

gsap.registerPlugin(ScrollTrigger);

/** Smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in step. */
export function Providers({ children }: { children: React.ReactNode }) {
  const { ready, reducedMotion } = useDevice();
  useEffect(() => {
    if (!ready || reducedMotion) return;
    const lenis = new Lenis({ lerp: 0.11 });
    window.__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    // Same-page section links glide. Next skips its own jump once the click is
    // marked as handled, so the two never compete over the scroll position.
    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || !a.hash || a.origin !== location.origin || a.pathname !== location.pathname) return;
      const el = document.getElementById(a.hash.slice(1));
      if (!el || el.id === "main") return;
      e.preventDefault();
      history.pushState(null, "", a.hash);
      // Lets the mobile menu close and release its scroll lock first.
      requestAnimationFrame(() => lenis.scrollTo(el, { duration: 1.4, force: true }));
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      gsap.ticker.remove(raf);
      lenis.destroy();
      delete window.__lenis;
    };
  }, [ready, reducedMotion]);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
