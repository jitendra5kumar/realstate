"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/data/site";
import { useDevice } from "@/hooks/useDevice";
import { boot } from "@/lib/boot";
import { TowerMark } from "./TowerMark";

/** Give up waiting on very slow connections and let people read the page; scenes keep loading behind it. */
const MAX_WAIT = 30000;

/** Opening screen: the tower rises floor by floor as the first 3D scene really loads. The others follow after it lifts. */
export function SiteLoader() {
  const { ready: known, webgl, reducedMotion } = useDevice();
  const ready = useSyncExternalStore(boot.subscribe, () => boot.get().ready, () => false);
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!known || ready) return;
    // Links such as /#contact open further down, where the first scene never loads.
    const hero = document.getElementById("hero")?.getBoundingClientRect();
    if (!webgl || location.hash.length > 1 || (hero && hero.bottom < 0)) {
      boot.finish();
      return;
    }
    const html = document.documentElement;
    html.style.overflow = "hidden";
    const timer = setTimeout(boot.finish, MAX_WAIT);
    return () => {
      clearTimeout(timer);
      html.style.overflow = "";
    };
  }, [known, webgl, ready]);

  useEffect(() => {
    if (ready) return;
    const floors = [...(root.current?.querySelectorAll<SVGPathElement>("[data-floor]") ?? [])];
    const label = count.current;
    let shown = 0;
    let raf = 0;
    const paint = () => {
      const { progress } = boot.get();
      shown += (progress - shown) * 0.09;
      const lit = Math.round(shown * floors.length);
      floors.forEach((f, i) => f.toggleAttribute("data-lit", i < lit));
      const pct = Math.round(shown * 100);
      if (label) label.textContent = `${pct}%`;
      root.current?.setAttribute("aria-valuenow", String(pct));
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(raf);
      floors.forEach((f) => f.toggleAttribute("data-lit", true));
      if (label) label.textContent = "100%";
    };
  }, [ready]);

  return (
    <AnimatePresence>
      {!ready && (
        <motion.div
          ref={root} key="loader" data-site-loader data-lenis-prevent role="progressbar" aria-label={`Loading ${site.development} in 3D`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}
          initial={false} exit={reducedMotion ? { opacity: 0 } : { clipPath: "inset(0% 0% 100% 0%)" }} style={{ clipPath: "inset(0% 0% 0% 0%)" }}
          transition={{ duration: reducedMotion ? 0.3 : 1.15, delay: reducedMotion ? 0 : 0.35, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[90] grid place-items-center bg-coal"
        >
          <div className="flex flex-col items-center">
            <TowerMark className="h-[min(38svh,19rem)]" />
            <p className="mt-9 font-display text-[clamp(2rem,4vw,2.75rem)] leading-none">{site.name}</p>
            <p className="mt-4 text-smoke"><span ref={count} className="inline-block min-w-[3ch] text-center tabular-nums text-gold">0%</span></p>
          </div>
          <noscript><style>{"[data-site-loader]{display:none!important}"}</style></noscript>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
