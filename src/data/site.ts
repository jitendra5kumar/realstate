/**
 * Brand and contact details. Everything in this file is placeholder content:
 * replace it with the client's real details before launch.
 */
export const site = {
  name: "Homevilla",
  development: "Solenne Bay",
  tower: "Solenne Tower",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description:
    "Explore Solenne Bay in real-time 3D: waterfront residences, villas, penthouses and commercial space by Homevilla.",
  email: "sales@homevilla.example",
  phoneDisplay: "+1 (555) 010-0142",
  /** Digits only, international format, as wa.me expects. */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "15550100142",
  address: "Solenne Bay Sales Pavilion, 1 Harbour Promenade",
  hours: "Every day, 10:00 to 19:00",
  currency: "USD",
} as const;

export const navLinks = [
  { href: "/#city", label: "The city" },
  { href: "/#collection", label: "Properties" },
  { href: "/#building", label: "The tower" },
  { href: "/#tour", label: "Virtual tour" },
  { href: "/#project", label: "Project" },
] as const;

export function whatsappLink(message: string) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}
