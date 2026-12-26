"use client";
import { useDeferredValue, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, Search } from "lucide-react";
import { PropertyFacts } from "@/components/ui/PropertyFacts";
import { categories, properties, type Property } from "@/data/properties";
import { formatPrice, plural } from "@/lib/format";
import { scrollToId, useUi } from "@/lib/store";

const budgets = [
  { label: "Any price", max: Infinity },
  { label: "Up to $1.5M", max: 1500000 },
  { label: "Up to $3M", max: 3000000 },
  { label: "Up to $5M", max: 5000000 },
];
const sorts = {
  featured: { label: "Featured", fn: () => 0 },
  low: { label: "Price, low to high", fn: (a: Property, b: Property) => a.price - b.price },
  high: { label: "Price, high to low", fn: (a: Property, b: Property) => b.price - a.price },
  area: { label: "Largest first", fn: (a: Property, b: Property) => b.area - a.area },
};

function Card({ p }: { p: Property }) {
  const select = useUi((s) => s.selectInCity);
  return (
    <article className="group relative">
      <div className="relative aspect-[4/3] overflow-hidden bg-ivory-2">
        <Image src={p.images[0].src} alt={p.images[0].alt} fill sizes="(min-width: 1100px) 30vw, (min-width: 640px) 46vw, 92vw" className="object-cover transition-transform duration-[1.1s] ease-out-soft group-hover:scale-[1.045]" />
      </div>
      <div className="flex items-baseline justify-between gap-4 pt-4">
        <h3 className="text-2xl leading-tight"><Link href={`/properties/${p.slug}`} className="after:absolute after:inset-0 after:content-['']">{p.name}</Link></h3>
      </div>
      <p className="mt-1 text-ink-2">{p.category} in {p.district}</p>
      <p className="mt-2 text-xl">From {formatPrice(p.price)}</p>
      <PropertyFacts {...p} className="mt-2 text-ink-2" />
      <button type="button" onClick={() => { select(p.slug); scrollToId("city"); }} className="relative z-10 mt-2 inline-flex min-h-11 items-center gap-2 underline decoration-bronze/50 underline-offset-4 hover:decoration-bronze"><MapPin size={17} strokeWidth={1.5} aria-hidden /> Show in the city<span className="sr-only">: {p.name}</span></button>
    </article>
  );
}

export function Collection() {
  const category = useUi((s) => s.category);
  const setCategory = useUi((s) => s.setCategory);
  const [query, setQuery] = useState("");
  const [beds, setBeds] = useState(0);
  const [budget, setBudget] = useState(0);
  const [sort, setSort] = useState<keyof typeof sorts>("featured");
  const q = useDeferredValue(query.trim().toLowerCase());

  const list = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    return properties
      .filter((p) => category === "All" || p.category === category)
      .filter((p) => p.bedrooms >= beds && p.price <= budgets[budget].max)
      .filter((p) => {
        const hay = `${p.name} ${p.district} ${p.category} ${p.summary} ${p.features.join(" ")}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .sort(sorts[sort].fn);
  }, [q, category, beds, budget, sort]);

  const reset = () => { setQuery(""); setBeds(0); setBudget(0); setCategory("All"); };

  return (
    <section id="collection" aria-labelledby="collection-title" className="light py-[clamp(5rem,11vw,9rem)]">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-end">
          <h2 id="collection-title" className="title max-w-[16ch]">Homes and workplaces for sale</h2>
          <label className="relative block">
            <span className="sr-only">Search properties</span>
            <Search size={19} strokeWidth={1.5} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, district or feature" className="field pl-11" />
          </label>
        </div>
        <div className="mt-8 flex flex-col gap-4 border-y border-coal/15 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Category" className="no-bar -mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:px-0">
            {(["All", ...categories] as const).map((c) => <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={`chip ${category === c ? "bg-coal text-ivory" : "hover:bg-ivory-2"}`}>{c}</button>)}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
            <label><span className="sr-only">Minimum bedrooms</span><select value={beds} onChange={(e) => setBeds(+e.target.value)} className="field">{[0, 1, 2, 3, 4].map((b) => <option key={b} value={b}>{b ? `${b}+ bedrooms` : "Any bedrooms"}</option>)}</select></label>
            <label><span className="sr-only">Budget</span><select value={budget} onChange={(e) => setBudget(+e.target.value)} className="field">{budgets.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}</select></label>
            <label className="col-span-2 sm:col-span-1"><span className="sr-only">Sort by</span><select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)} className="field">{Object.entries(sorts).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></label>
          </div>
        </div>
        <p role="status" className="mt-5 text-ink-2">{plural(list.length, "property", "properties")}</p>
        {list.length ? (
          <ul className="mt-6 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((p) => (
                <motion.li key={p.slug} layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}><Card p={p} /></motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <div className="py-20 text-center">
            <p className="font-display text-2xl">Nothing matches those filters</p>
            <p className="mt-2 text-ink-2">Try a wider budget or a different category.</p>
            <button type="button" onClick={reset} className="btn btn-dark mt-6">Clear filters</button>
          </div>
        )}
      </div>
    </section>
  );
}
