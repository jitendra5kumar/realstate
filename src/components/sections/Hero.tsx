"use client";
import { useEffect, useRef } from "react";
import { Rotate3d } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SceneStage } from "@/components/ui/SceneStage";
import { heroProgress } from "@/components/scenes/heroState";
import { SiteLoader } from "@/components/ui/SiteLoader";
import { useDevice } from "@/hooks/useDevice";
import { site } from "@/data/site";

gsap.registerPlugin(ScrollTrigger);
const HeroScene = dynamic(() => import("@/components/scenes/HeroScene"), { ssr: false });

const chapters = [
  { title: "Terraces that move", text: "No two floors share an outline. Each terrace deepens where the view opens up.", side: "left" },
  { title: "One home at the top", text: "Level 32 is a single residence with its own lift and a pool above the bay.", side: "right" },
  { title: "Arrive by the water", text: "Palms, a reflecting pool and a two-storey lobby lead in from the promenade.", side: "left" },
] as const;

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { ready, webgl, reducedMotion, touch } = useDevice();
  // Without motion or WebGL the chapters read as ordinary text below the still.
  const flat = ready && (!webgl || reducedMotion);

  useEffect(() => {
    if (!ready || flat) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: true, onUpdate: (s) => { heroProgress.current = s.progress; } },
      });
      tl.to("[data-intro]", { autoAlpha: 0, y: -60, duration: 0.12 }, 0.04);
      gsap.utils.toArray<HTMLElement>("[data-chapter]").forEach((el, i) => {
        const at = [0.24, 0.54, 0.86][i];
        tl.fromTo(el, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.07 }, at);
        if (i < 2) tl.to(el, { autoAlpha: 0, y: -50, duration: 0.06 }, at + 0.19);
      });
      tl.to({}, { duration: 0.001 }, 1);
    }, root);
    return () => {
      ctx.revert();
      heroProgress.current = 0;
    };
  }, [ready, flat]);

  return (
    <>
    <SiteLoader />
    <section id="hero" ref={root} aria-label={`${site.development} introduction`} className={flat ? "" : "h-[480svh]"}>
      <div ref={stage} className={`sticky top-0 h-svh min-h-[34rem] overflow-hidden ${webgl ? "cursor-grab select-none touch-pan-y data-[dragging]:cursor-grabbing" : ""}`} style={flat ? { position: "relative" } : undefined}>
        <SceneStage poster="/posters/hero.webp" alt={`${site.tower} seen across the bay at dusk, with lit apartments and curved terraces`} first render={(p) => <HeroScene {...p} surface={stage} />} />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(23_21_18/0.82),transparent_46%),linear-gradient(to_bottom,rgb(23_21_18/0.5),transparent_22%)]" />
        {ready && webgl && (
          <p data-intro className="pointer-events-none absolute right-[clamp(1.25rem,4vw,3.5rem)] top-[5.75rem] hidden items-center gap-2 text-[0.95rem] text-ivory-2 sm:flex">
            <Rotate3d size={18} strokeWidth={1.5} aria-hidden />{touch ? "Swipe sideways to turn the tower" : "Drag to turn the tower"}
          </p>
        )}
        <div data-intro className="wrap absolute inset-x-0 bottom-0 pb-[clamp(2rem,6vh,4.5rem)]">
          <h1 className="max-w-[13ch] text-[clamp(2.75rem,7.4vw,6.4rem)] leading-[0.98] tracking-[-0.025em]">Walk through it before it is built</h1>
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="max-w-[46ch] text-[1.125rem] text-ivory-2">{site.development} is a new waterfront district by {site.name}. Explore the city, the tower and the rooms in 3D, then come and see it in person.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/#contact" className="btn btn-gold">Schedule a visit</Link>
              <Link href="/#city" className="btn btn-line">Explore the city</Link>
            </div>
          </div>
        </div>
        {!flat && chapters.map((c) => (
          <div key={c.title} data-chapter className={`wrap pointer-events-none invisible absolute inset-x-0 bottom-[clamp(3rem,12vh,8rem)] flex opacity-0 ${c.side === "right" ? "md:justify-end" : ""}`}>
            <div className="max-w-md">
              <h2 className="title">{c.title}</h2>
              <p className="mt-4 text-[1.125rem] text-ivory-2">{c.text}</p>
            </div>
          </div>
        ))}
      </div>
      {flat && (
        <div className="wrap grid gap-10 py-16 md:grid-cols-3">
          {chapters.map((c) => <div key={c.title}><h2 className="text-3xl">{c.title}</h2><p className="mt-3 text-ivory-2">{c.text}</p></div>)}
        </div>
      )}
    </section>
    </>
  );
}
