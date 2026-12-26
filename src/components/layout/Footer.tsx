import Link from "next/link";
import { navLinks, site } from "@/data/site";

export function Footer() {
  return (
    <footer className="border-t border-ivory/12 bg-coal">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-3xl">{site.name}</p>
          <p className="mt-3 max-w-sm text-smoke">{site.address}. Open {site.hours.toLowerCase()}.</p>
        </div>
        <ul className="grid content-start gap-1">
          {navLinks.map((l) => <li key={l.href}><Link href={l.href} className="inline-block py-1 text-ivory/85 hover:text-gold">{l.label}</Link></li>)}
        </ul>
        <ul className="grid content-start gap-1">
          <li><a href={`mailto:${site.email}`} className="inline-block py-1 text-ivory/85 hover:text-gold">{site.email}</a></li>
          <li><a href={`tel:${site.phoneDisplay.replace(/[^+\d]/g, "")}`} className="inline-block py-1 text-ivory/85 hover:text-gold">{site.phoneDisplay}</a></li>
        </ul>
      </div>
      <div className="wrap pb-10 text-[0.95rem] text-smoke">
        <p className="max-w-3xl">Images and 3D models are illustrative. Areas, prices and availability may change and do not form part of any contract.</p>
      </div>
    </footer>
  );
}
