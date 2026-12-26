import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, MessageCircle } from "lucide-react";
import { EnquireButton } from "@/components/ui/EnquireButton";
import { Gallery } from "@/components/ui/Gallery";
import { PropertyFacts } from "@/components/ui/PropertyFacts";
import { ShowInCity } from "@/components/ui/ShowInCity";
import { getProperty, properties } from "@/data/properties";
import { site, whatsappLink } from "@/data/site";
import { formatPrice } from "@/lib/format";

export const dynamicParams = false;
export const generateStaticParams = () => properties.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProperty((await params).slug);
  if (!p) return {};
  return { title: `${p.name}, ${p.district}`, description: p.summary, alternates: { canonical: `/properties/${p.slug}` }, openGraph: { title: p.name, description: p.summary, images: [{ url: p.images[0].src, alt: p.images[0].alt }] } };
}

const layouts: Record<number, string[]> = { 2: ["col-span-2 row-span-2 md:col-span-4", "col-span-2 row-span-1 md:row-span-2"], 3: ["col-span-2 row-span-2 md:col-span-4", "md:col-span-2", "md:col-span-2"] };

export default async function PropertyPage({ params }: Props) {
  const p = getProperty((await params).slug);
  if (!p) notFound();
  const more = properties.filter((x) => x.slug !== p.slug && (x.category === p.category || x.district === p.district)).slice(0, 3);
  const tower = p.slug === "solenne-tower-residences";
  return (
    <div className="light pb-24 pt-28">
      <div className="wrap">
        <Link href="/#collection" className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"><ArrowLeft size={18} strokeWidth={1.5} aria-hidden />All properties</Link>
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div><h1 className="title">{p.name}</h1><p className="mt-2 text-[1.125rem] text-ink-2">{p.category} in {p.district}</p></div>
          <p className="font-display text-3xl">From {formatPrice(p.price)}</p>
        </div>
        <div className="mt-8"><Gallery shots={p.images} layout={layouts[p.images.length]} /></div>
        <div className="mt-14 grid gap-14 lg:grid-cols-[1fr_22rem]">
          <div>
            <PropertyFacts {...p} className="text-[1.125rem]" />
            <p className="mt-8 max-w-[58ch] text-[1.25rem] leading-relaxed">{p.description}</p>
            <ul className="mt-10 grid gap-3 border-t border-coal/15 pt-6 sm:grid-cols-2">{p.features.map((f) => <li key={f} className="flex items-center gap-3"><Check size={18} strokeWidth={1.5} className="text-bronze" aria-hidden />{f}</li>)}</ul>
          </div>
          <div className="grid content-start gap-2 bg-ivory-2 p-6">
            <h2 className="mb-2 text-2xl">See {p.name}</h2>
            <EnquireButton enquiry={{ slug: p.slug, label: p.name }} className="btn btn-dark">Schedule a visit</EnquireButton>
            <a href={whatsappLink(`Hello, I would like to know more about ${p.name} at ${site.development}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-line"><MessageCircle size={18} strokeWidth={1.5} aria-hidden />Ask on WhatsApp</a>
            <ShowInCity slug={p.slug} />
            {tower && <Link href="/#building" className="btn btn-line">Choose a floor</Link>}
          </div>
        </div>
        <h2 className="mt-24 text-3xl">You may also like</h2>
        <ul className="mt-6 grid gap-x-8 divide-y divide-coal/15 border-y border-coal/15">
          {more.map((m) => <li key={m.slug}><Link href={`/properties/${m.slug}`} className="flex flex-wrap items-baseline justify-between gap-x-6 py-4 hover:text-bronze"><span className="font-display text-xl">{m.name}</span><span className="text-ink-2">{m.district}</span><span>From {formatPrice(m.price)}</span></Link></li>)}
        </ul>
      </div>
    </div>
  );
}
