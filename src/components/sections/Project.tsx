import Image from "next/image";
import { Check } from "lucide-react";
import { Gallery, type Shot } from "@/components/ui/Gallery";
import imgHero from "../../../public/posters/hero.webp";
import imgLiving from "../../../public/posters/tour-living.webp";
import imgKitchen from "../../../public/posters/tour-kitchen.webp";
import imgCity from "../../../public/posters/city.webp";
import imgBedroom from "../../../public/posters/tour-bedroom.webp";
import imgTerrace from "../../../public/posters/tour-terrace.webp";

import { LocationExplorer } from "@/components/sections/LocationExplorer";
import { amenities, paymentPlan, projectFacts, services, timeline } from "@/data/project";
import { site } from "@/data/site";
import { floors } from "@/data/tower";
import { getProperty } from "@/data/properties";
import { formatPrice } from "@/lib/format";
import { PlanExplorer } from "./PlanExplorer";

// Imported so each file gets a content-hashed URL: a re-rendered still never shows a stale cached copy.
const shots: Shot[] = [
  { src: imgHero, alt: "Solenne Tower across the bay at dusk" },
  { src: imgLiving, alt: "Living room of the two-bedroom residence" },
  { src: imgKitchen, alt: "Kitchen with a marble island" },
  { src: imgCity, alt: "Solenne Bay masterplan model" },
  { src: imgBedroom, alt: "Main bedroom with windows on two sides" },
  { src: imgTerrace, alt: "Terrace overlooking the water" },
];
const spans = ["col-span-2 row-span-2 md:col-span-4", "md:col-span-2", "md:col-span-2", "col-span-2 md:col-span-2", "md:col-span-2", "md:col-span-2"];

const units = floors.flatMap((f) => f.units);
const rows = [
  { type: "One bedroom", bedrooms: 1, area: 96 },
  { type: "Two bedroom", bedrooms: 2, area: 170 },
  { type: "Three bedroom", bedrooms: 3, area: 214 },
].map((r) => {
  const open = units.filter((u) => u.area === r.area && u.status === "available");
  return { ...r, open: open.length, from: Math.min(...open.map((u) => u.price)) };
});
const pent = getProperty("solenne-sky-penthouse")!;

export function Project() {
  return (
    <section id="project" aria-labelledby="project-title" className="light">
      <div className="wrap py-[clamp(5rem,11vw,9rem)]">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-20">
          <h2 id="project-title" className="title max-w-[14ch]">A new district on the harbour</h2>
          <div>
            <p className="text-[1.25rem] leading-relaxed">{site.development} joins a working marina, a central park and an island of villas along one continuous promenade. {site.tower} stands at its centre, with four homes on each floor and a full level of shared rooms below them.</p>
            <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6">
              {projectFacts.map((f) => <div key={f.label} className="flex flex-col-reverse border-t border-coal/15 pt-3"><dt className="text-ink-2">{f.label}</dt><dd className="font-display text-3xl">{f.value}</dd></div>)}
            </dl>
          </div>
        </div>

        <div className="mt-[clamp(5rem,10vw,8rem)]">
          <h3 className="text-3xl">Amenities</h3>
          <div className="mt-8 grid gap-x-8 gap-y-12 md:grid-cols-[1.5fr_1fr_1fr]">
            {amenities.map((a) => (
              <article key={a.title}>
                <div className="relative h-[clamp(15rem,26vw,24rem)] overflow-hidden bg-ivory-2"><Image src={a.image} alt={a.alt} fill sizes="(min-width: 768px) 40vw, 92vw" className="object-cover" /></div>
                <h4 className="mt-4 font-display text-2xl">{a.title}</h4>
                <p className="mt-1 max-w-[42ch] text-ink-2">{a.text}</p>
              </article>
            ))}
          </div>
          <ul className="mt-12 grid gap-x-8 gap-y-3 border-t border-coal/15 pt-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => <li key={s} className="flex items-center gap-3"><Check size={18} strokeWidth={1.5} className="text-bronze" aria-hidden />{s}</li>)}
          </ul>
        </div>

        <div className="mt-[clamp(5rem,10vw,8rem)]"><PlanExplorer /></div>
      </div>

      <div id="location" className="bg-ivory-2 py-[clamp(4rem,9vw,7rem)]">
        <LocationExplorer />
      </div>

      <div className="wrap py-[clamp(5rem,10vw,8rem)]">
        <h3 className="mb-8 text-3xl">Gallery</h3>
        <Gallery shots={shots} layout={spans} />

        <div className="mt-[clamp(5rem,10vw,8rem)] grid gap-16 lg:grid-cols-2 lg:gap-20">
          <div>
            <h3 className="text-3xl">Construction status</h3>
            <ol className="mt-8 grid gap-6">
              {timeline.map((t) => (
                <li key={t.stage}>
                  <div className="flex flex-wrap justify-between gap-x-4"><span className="text-[1.125rem]">{t.stage}</span><span className="text-ink-2">{t.when}</span></div>
                  <div className="mt-2 h-[3px] bg-coal/12" role="progressbar" aria-label={t.stage} aria-valuenow={t.progress} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-bronze" style={{ width: `${t.progress}%` }} /></div>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="text-3xl">Pricing in {site.tower}</h3>
            <table className="mt-6 w-full text-left">
              <thead className="text-ink-2"><tr className="border-b border-coal/15"><th scope="col" className="py-3 font-normal">Home</th><th scope="col" className="py-3 font-normal">Area</th><th scope="col" className="hidden py-3 font-normal sm:table-cell">Available</th><th scope="col" className="py-3 text-right font-normal">From</th></tr></thead>
              <tbody>
                {rows.map((r) => <tr key={r.type} className="border-b border-coal/15"><th scope="row" className="py-4 font-normal">{r.type}</th><td>{r.area} m²</td><td className="hidden sm:table-cell">{r.open}</td><td className="text-right tabular-nums">{formatPrice(r.from)}</td></tr>)}
                <tr className="border-b border-coal/15"><th scope="row" className="py-4 font-normal">Penthouse</th><td>{pent.area} m²</td><td className="hidden sm:table-cell">1</td><td className="text-right tabular-nums">{formatPrice(pent.price)}</td></tr>
              </tbody>
            </table>
            <h4 className="mt-10 font-display text-xl">Payment plan</h4>
            <div className="mt-4 flex gap-1">
              {paymentPlan.map((p, i) => <div key={p.step} style={{ flexGrow: p.share, flexBasis: 0 }} className="min-w-[5.5rem]"><div className={`h-2 ${["bg-gold", "bg-bronze", "bg-coal"][i]}`} /><p className="mt-2 font-display text-xl">{p.share}%</p><p className="text-[0.95rem] leading-snug text-ink-2">{p.step}</p></div>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
