"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import { EnquireButton } from "@/components/ui/EnquireButton";
import { PropertyFacts } from "@/components/ui/PropertyFacts";
import { SceneStage } from "@/components/ui/SceneStage";
import { floors, getFloor, statusLabel, type UnitStatus } from "@/data/tower";
import { useDevice } from "@/hooks/useDevice";
import { formatPrice, formatPriceShort } from "@/lib/format";
import { scrollToId } from "@/lib/store";

const TowerScene = dynamic(() => import("@/components/scenes/TowerScene"), { ssr: false });

const dot: Record<UnitStatus, string> = { available: "bg-gold", reserved: "bg-[#a5784f]", sold: "bg-[#6f6a63]" };
const total = floors.reduce((n, f) => n + f.available, 0);

export function BuildingExplorer() {
  const { ready, webgl } = useDevice();
  const [level, setLevel] = useState<number | null>(null);
  const [unitId, setUnit] = useState<string | null>(null);
  const floor = level ? getFloor(level) : undefined;
  const unit = floor?.units.find((u) => u.id === unitId);
  const go = (l: number | null) => { setLevel(l); setUnit(null); };
  const min = floors[0].level;
  const max = floors[floors.length - 1].level;

  return (
    <section id="building" aria-labelledby="building-title" className="relative h-svh min-h-[46rem] overflow-hidden bg-coal">
      <SceneStage
        poster="/posters/tower.webp" alt="Solenne Tower standing on a circular plinth, terraces lit from within"
        render={(p) => <TowerScene {...p} level={level} unitId={unitId} onLevel={go} onUnit={setUnit} />}
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(23_21_18/0.8),transparent_28%)] md:bg-[linear-gradient(to_right,rgb(23_21_18/0.82),transparent_45%)]" />

      <div className="wrap pointer-events-none absolute inset-x-0 top-[5.75rem] z-[25]">
        <h2 id="building-title" className="title">Choose your floor</h2>
        <p className="mt-3 max-w-[38ch] text-ivory-2">{total} of {floors.length * 4} residences are available. {!ready || webgl ? "Select a floor on the tower to open it up." : "Select a floor to see its four homes."}</p>
      </div>

      {/* Floor rail: one bar per storey, longer where more homes are available. */}
      <div className="wrap pointer-events-none absolute inset-x-0 bottom-8 top-[17rem] hidden md:block">
        <ol className="pointer-events-auto flex h-full w-44 flex-col-reverse" aria-label="Floors">
          {floors.map((f) => {
            const on = f.level === level;
            return (
              <li key={f.level} className="min-h-0 flex-1">
                <button type="button" aria-pressed={on} aria-label={`Level ${f.level}, ${f.available} available`} onClick={() => go(on ? null : f.level)} className="group flex h-full w-full items-center gap-3">
                  <span className={`w-6 text-right text-[0.875rem] leading-none tabular-nums transition-colors ${on ? "text-gold" : f.level % 5 === 0 ? "text-smoke" : "text-transparent group-hover:text-ivory"}`}>{f.level}</span>
                  <span className={`h-[5px] transition-all duration-300 ${on ? "bg-gold" : f.available ? "bg-gold/45 group-hover:bg-gold" : "bg-ivory/20 group-hover:bg-ivory/60"}`} style={{ width: `${1 + f.available * 1.1 + (on ? 1.4 : 0)}rem` }} />
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="absolute inset-x-4 bottom-4 z-30 md:inset-x-auto md:bottom-10 md:right-[clamp(1.25rem,4vw,3.5rem)] md:w-[23rem]">
        <div className="glass rounded-[3px] p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {floor && <button type="button" className="icon-btn -ml-2" aria-label={unit ? "Back to floor" : "Back to tower"} onClick={() => (unit ? setUnit(null) : go(null))}><ArrowLeft size={20} strokeWidth={1.5} /></button>}
              <h3 className="text-2xl">{unit ? `Residence ${unit.id}` : floor ? `Level ${floor.level}` : "The whole tower"}</h3>
            </div>
            <div className="flex">
              <button type="button" className="icon-btn" aria-label="Floor up" disabled={level === max} onClick={() => go(Math.min(max, (level ?? 17) + 1))}><ChevronUp size={22} strokeWidth={1.5} /></button>
              <button type="button" className="icon-btn" aria-label="Floor down" disabled={level === min} onClick={() => go(Math.max(min, (level ?? 19) - 1))}><ChevronDown size={22} strokeWidth={1.5} /></button>
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={unit?.id ?? floor?.level ?? "all"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} aria-live="polite">
              {unit ? (
                <div className="pt-3">
                  <p className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${dot[unit.status]}`} />{statusLabel[unit.status]}</p>
                  {unit.status === "available" && <p className="mt-2 text-2xl text-gold">{formatPrice(unit.price)}</p>}
                  <PropertyFacts {...unit} className="mt-2 text-ivory-2" />
                  <p className="mt-2 text-ivory-2">Faces {unit.aspect.charAt(0).toLowerCase() + unit.aspect.slice(1)}</p>
                  <div className="mt-5 grid gap-2">
                    {unit.status === "sold" ? <button type="button" className="btn btn-line" onClick={() => setUnit(null)}>See other homes on level {unit.level}</button>
                      : <EnquireButton enquiry={{ slug: "solenne-tower-residences", label: `Residence ${unit.id}, Solenne Tower` }}>{unit.status === "reserved" ? "Join the waiting list" : "Enquire about this home"}</EnquireButton>}
                    {unit.area === 170 && <button type="button" className="btn btn-line" onClick={() => scrollToId("tour")}>Walk through this layout</button>}
                  </div>
                </div>
              ) : floor ? (
                <ul className="mt-3 divide-y divide-ivory/12">
                  {floor.units.map((u) => (
                    <li key={u.id}>
                      <button type="button" onClick={() => setUnit(u.id)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left hover:text-gold">
                        <span className={`size-2.5 shrink-0 rounded-full ${dot[u.status]}`} />
                        <span className="w-10">{u.id}</span>
                        <span className="flex-1 text-ivory-2">{u.bedrooms} bed, {u.area} m²</span>
                        <span className={u.status === "available" ? "text-gold" : "text-smoke"}>{u.status === "available" ? formatPriceShort(u.price) : statusLabel[u.status]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="pt-3">
                  <p className="text-ivory-2">Four homes on each level, set around a central lift core.</p>
                  <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
                    {(Object.keys(dot) as UnitStatus[]).map((s) => <li key={s} className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${dot[s]}`} />{statusLabel[s]}</li>)}
                  </ul>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
