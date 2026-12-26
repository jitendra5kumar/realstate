"use client";
import { useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import type { CityApi } from "@/components/scenes/CityScene";
import { PropertyFacts } from "@/components/ui/PropertyFacts";
import { SceneStage } from "@/components/ui/SceneStage";
import { landmarks } from "@/data/city";
import { getProperty } from "@/data/properties";
import { useDevice } from "@/hooks/useDevice";
import { formatPrice } from "@/lib/format";
import { useUi } from "@/lib/store";

const CityScene = dynamic(() => import("@/components/scenes/CityScene"), { ssr: false });

export function City() {
  const api = useRef<CityApi>(null);
  const { ready, webgl, touch } = useDevice();
  const slug = useUi((s) => s.citySlug);
  const select = useUi((s) => s.selectInCity);
  const property = slug ? getProperty(slug) : undefined;
  const landmark = slug ? landmarks.find((l) => l.slugs.includes(slug)) : undefined;
  const live = !ready || webgl;

  return (
    <section id="city" aria-labelledby="city-title" className="relative h-svh min-h-[42rem] overflow-hidden bg-coal">
      <SceneStage poster="/posters/city.webp" alt="Scale model of Solenne Bay with a marina, a central park, towers and an island of villas" render={(p) => <CityScene {...p} api={api} />} />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(23_21_18/0.85),transparent_30%),linear-gradient(to_top,rgb(23_21_18/0.85),transparent_24%)]" />

      <div className="wrap pointer-events-none absolute inset-x-0 top-[5.75rem] z-[25]">
        <h2 id="city-title" className="title">Explore Solenne Bay</h2>
        <p className="mt-3 max-w-[42ch] text-ivory-2">
          {!live ? "Choose a building to see what is for sale there." : touch ? "Drag sideways to turn the model, pinch to zoom, and tap a building to see inside the listing." : "Drag to turn the model and click a building to see the listing."}
        </p>
      </div>

      <AnimatePresence>
        {property && landmark && (
          <motion.aside
            key="panel" aria-live="polite" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="glass absolute inset-x-4 bottom-[5.5rem] z-30 overflow-hidden rounded-[3px] md:inset-x-auto md:bottom-auto md:right-[clamp(1.25rem,4vw,3.5rem)] md:top-[6.5rem] md:w-[23rem]"
          >
            <button type="button" className="icon-btn absolute right-2 top-2 z-10 bg-coal/75" aria-label="Close listing" onClick={() => select(null)}><X size={20} strokeWidth={1.5} /></button>
            <div className="relative hidden aspect-[16/10] sm:block"><Image key={property.slug} src={property.images[0].src} alt={property.images[0].alt} fill sizes="(min-width: 768px) 23rem, 92vw" className="object-cover" /></div>
            <div className="p-5">
              {landmark.slugs.length > 1 && (
                <div className="mb-4 flex gap-1 pr-10 sm:pr-0" role="group" aria-label={`Homes in ${landmark.label}`}>
                  {landmark.slugs.map((s) => <button key={s} type="button" aria-pressed={s === slug} onClick={() => select(s)} className={`chip flex-1 px-2 ${s === slug ? "bg-gold text-coal" : "border-ivory/25"}`}>{getProperty(s)!.category}</button>)}
                </div>
              )}
              <h3 className="pr-10 text-2xl leading-tight sm:pr-0">{property.name}</h3>
              <p className="text-smoke">{property.district}</p>
              <p className="mt-3 text-xl text-gold">From {formatPrice(property.price)}</p>
              <PropertyFacts {...property} className="mt-2 text-ivory-2" />
              <p className="mt-3 hidden text-ivory-2 sm:block">{property.summary}</p>
              <Link href={`/properties/${property.slug}`} className="btn btn-gold mt-5 w-full">View property</Link>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <div className="wrap absolute inset-x-0 bottom-5 z-20 flex items-center gap-4">
        <ul className="no-bar -mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1 py-1" aria-label="Buildings">
          {landmarks.map((l) => {
            const on = l === landmark;
            return <li key={l.label}><button type="button" aria-pressed={on} onClick={() => select(on ? null : l.slugs[0])} className={`chip ${on ? "bg-gold text-coal" : "border-ivory/20 bg-coal/55 hover:border-gold"}`}>{l.label}</button></li>;
          })}
        </ul>
        {live && (
          <div className="glass flex shrink-0 rounded-[3px]" role="group" aria-label="Model controls">
            <button type="button" className="icon-btn" aria-label="Zoom in" onClick={() => api.current?.zoom(1)}><Plus size={20} strokeWidth={1.5} /></button>
            <button type="button" className="icon-btn" aria-label="Zoom out" onClick={() => api.current?.zoom(-1)}><Minus size={20} strokeWidth={1.5} /></button>
            <button type="button" className="icon-btn hidden sm:grid" aria-label="Reset view" onClick={() => api.current?.reset()}><RotateCcw size={19} strokeWidth={1.5} /></button>
          </div>
        )}
      </div>
    </section>
  );
}
