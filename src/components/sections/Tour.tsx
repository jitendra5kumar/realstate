"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Moon, Sun } from "lucide-react";
import { FloorPlan } from "@/components/ui/FloorPlan";
import { SceneStage } from "@/components/ui/SceneStage";
import { tourPlan } from "@/data/plans";
import { tourStops } from "@/data/tour";
import { useDevice } from "@/hooks/useDevice";

const ApartmentScene = dynamic(() => import("@/components/scenes/ApartmentScene"), { ssr: false });
const roomOf: Record<string, string> = { living: "Living room", kitchen: "Kitchen", bedroom: "Main bedroom", bathroom: "Main bathroom", "bedroom-2": "Second bedroom", "bathroom-2": "Second bathroom" };
const stops = [{ id: "overview", label: "Overview", note: "Two-bedroom residence, 170 m². Choose a room to step inside." }, ...tourStops];

export function Tour() {
  const { ready, webgl } = useDevice();
  const [view, setView] = useState("living");
  const [mood, setMood] = useState<"day" | "dusk">("day");
  const live = !ready || webgl;
  const stop = stops.find((s) => s.id === view)!;

  return (
    <section id="tour" aria-labelledby="tour-title" className="relative h-svh min-h-[40rem] overflow-hidden bg-coal">
      <SceneStage key={live ? "live" : view} poster={`/posters/tour-${live ? "living" : view}.webp`} alt={`${stop.label} of the two-bedroom residence. ${stop.note}.`} render={(p) => <ApartmentScene {...p} view={view} mood={mood} onView={setView} />} />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(23_21_18/0.86),rgb(23_21_18/0.55)_20%,transparent_36%),linear-gradient(to_top,rgb(23_21_18/0.8),transparent_24%)]" />
      <div className="wrap pointer-events-none absolute inset-x-0 top-[5.75rem] flex flex-col items-start justify-between gap-4 md:flex-row md:gap-6">
        <div>
          <h2 id="tour-title" className="title">Step inside</h2>
          <p className="mt-2 max-w-[40ch] text-ivory-2 md:mt-3">{live ? "Pick a room and drag to look around. The overview lifts the ceiling off." : "Pick a room to see it."}</p>
        </div>
        {live && (
          <div className="glass pointer-events-auto flex shrink-0 rounded-[3px]" role="group" aria-label="Time of day">
            {([["day", "Day", Sun], ["dusk", "Dusk", Moon]] as const).map(([id, label, Icon]) => (
              <button key={id} type="button" aria-pressed={mood === id} onClick={() => setMood(id)} className={`chip flex items-center gap-2 px-3.5 ${mood === id ? "bg-gold text-coal" : ""}`}><Icon size={18} strokeWidth={1.5} aria-hidden />{label}</button>
            ))}
          </div>
        )}
      </div>
      <div className="wrap pointer-events-none absolute inset-x-0 bottom-5 z-20">
        <div className="mb-3 flex items-end justify-between gap-6">
          <div aria-live="polite"><p className="font-display text-2xl">{stop.label}</p><p className="max-w-[38ch] text-ivory-2">{stop.note}</p></div>
          <div className="glass pointer-events-auto hidden rounded-[3px] p-3 md:block" aria-hidden="true">
            <FloorPlan plan={tourPlan} compact activeRoom={roomOf[view]} onRoom={(n) => setView(Object.entries(roomOf).find(([, v]) => v === n)![0])} className="w-56 text-ivory" />
          </div>
        </div>
        <div role="group" aria-label="Rooms" className="no-bar pointer-events-auto -mx-1 flex w-fit max-w-full gap-1 overflow-x-auto px-1 py-1">
          {stops.map((s) => <button key={s.id} type="button" aria-pressed={view === s.id} onClick={() => setView(s.id)} className={`chip ${view === s.id ? "bg-gold text-coal" : "border-ivory/20 bg-coal/60 hover:border-gold"}`}>{s.label}</button>)}
        </div>
      </div>
    </section>
  );
}
