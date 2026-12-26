import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Tenor_Sans } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import { Providers } from "@/components/layout/Providers";
import { site } from "@/data/site";
import "./globals.css";

const tenor = Tenor_Sans({ weight: "400", subsets: ["latin"], variable: "--font-tenor", display: "swap" });
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.development}, a waterfront district in 3D`, template: `%s | ${site.name}` },
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: site.name, title: `${site.development} by ${site.name}`, description: site.description, images: [{ url: "/posters/hero.webp", width: 1920, height: 1080, alt: `${site.tower} at dusk` }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#171512", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${tenor.variable} ${hanken.variable}`}>
      <body>
        <a href="#main" className="btn btn-gold fixed left-4 top-4 z-[100] -translate-y-24 focus:translate-y-0">Skip to content</a>
        <Providers>
          <Nav />
          <main id="main">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
