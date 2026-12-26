import { BuildingExplorer } from "@/components/sections/BuildingExplorer";
import { City } from "@/components/sections/City";
import { Collection } from "@/components/sections/Collection";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { Project } from "@/components/sections/Project";
import { Tour } from "@/components/sections/Tour";
import { site } from "@/data/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  name: site.name,
  url: site.url,
  description: site.description,
  email: site.email,
  telephone: site.phoneDisplay,
  address: site.address,
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero />
      <City />
      <Collection />
      <BuildingExplorer />
      <Tour />
      <Project />
      <Contact />
    </>
  );
}
