"use client";
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Car, Footprints, Rotate3d, TramFront } from "lucide-react";
import { LocationMap } from "@/components/ui/LocationMap";
import { SceneStage } from "@/components/ui/SceneStage";
import { travel, type TravelMode } from "@/data/project";
import { useDevice } from "@/hooks/useDevice";

const LocationScene = dynamic(() => import("@/components/scenes/LocationScene"), { ssr: false });

const icons: Record<TravelMode, typeof Car> = { walk: Footprints, tram: TramFront, drive: Car };

/** Location: a 3D site model with each journey from the tower drawn on it. */
export function LocationExplorer() {
  const [selected, setSelected] = useState<number | null>(null);
  const { ready, webgl, touch } = useDevice();
  const live = !ready || webgl;
  const stage = useRef<HTMLDivElement>(null);

  // Below the desktop layout the list sits under the model, so bring the model back into view.
  const choose = (i: number | null) => {
    setSelected(i);
    const el = stage.current;
    if (i === null || !el || !webgl || matchMedia("(min-width: 1024px)").matches) return;
    const r = el.getBoundingClientRect();
    if (r.top >= 64 && r.bottom <= innerHeight) return;
    if (window.__lenis) window.__lenis.scrollTo(el, { offset: -76, duration: 0.9 });
    else el.scrollIntoView({ block: "start" });
  };

  return (
    <div className="wrap grid gap-10 lg:grid-cols-[1fr_21rem] lg:gap-14">
      <div ref={stage} className="relative aspect-[4/5] min-h-[24rem] overflow-hidden rounded-[3px] bg-[#efe8dc] sm:aspect-[16/11] lg:aspect-auto lg:min-h-[34rem]">
        <SceneStage
          poster="/posters/location.webp"
          alt="Site model of Solenne Bay with Solenne Tower on the harbour promenade and routes to the marina, park, tram, school and airport"
          className="tone-light cursor-grab active:cursor-grabbing"
          fallback={<div className="absolute inset-0 grid place-items-center bg-ivory-2"><LocationMap className="w-full" /></div>}
          render={(p) => <LocationScene {...p} selected={selected} onSelect={setSelected} />}
        />
        {live && (
          <p className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-[2px] bg-ivory/85 px-3 py-1.5 text-sm text-ink-2">
            <Rotate3d size={16} strokeWidth={1.5} aria-hidden />
            {touch ? "Swipe sideways to turn · pinch to zoom" : "Drag to turn the model"}
          </p>
        )}
      </div>
      <div>
        <h3 className="text-3xl">Location</h3>
        <p className="mt-3 text-ink-2">On the harbour promenade, with the marina, the park and the tram on foot. Choose a journey to see the route.</p>
        <ul className="mt-6 divide-y divide-coal/15 border-y border-coal/15" aria-label="Journeys from Solenne Tower">
          {travel.map((t, i) => {
            const Icon = icons[t.mode];
            const on = selected === i;
            return (
              <li key={t.place}>
                <button
                  type="button" aria-pressed={on} onClick={() => choose(on ? null : i)}
                  className={`group flex w-full items-center gap-3 py-3.5 text-left transition-colors ${on ? "text-coal" : "text-coal/80 hover:text-coal"}`}
                >
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full border transition-colors ${on ? "border-bronze bg-bronze text-ivory" : "border-coal/20 group-hover:border-bronze"}`}>
                    <Icon size={16} strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="flex-1">{t.place}</span>
                  <span className="shrink-0 text-ink-2">{t.time}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {selected !== null && (
          <button type="button" className="mt-4 text-sm text-ink-2 underline underline-offset-4 hover:text-coal" onClick={() => setSelected(null)}>Show the whole bay</button>
        )}
      </div>
    </div>
  );
}
