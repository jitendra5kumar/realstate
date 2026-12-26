"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { navLinks, site } from "@/data/site";

export function Nav() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    const button = toggle.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button?.focus();
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.__lenis?.start();
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className={`absolute inset-0 -z-10 border-0 border-b transition-opacity duration-500 glass ${solid && !open ? "opacity-100" : "opacity-0"}`} />
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <Link href="/" className="font-display text-[1.45rem] leading-none" onClick={() => setOpen(false)}>{site.name}</Link>
        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="py-2 text-ivory/85 underline decoration-transparent underline-offset-8 transition-colors hover:text-ivory hover:decoration-gold">{l.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/#contact" className="btn btn-gold hidden sm:inline-flex">Schedule a visit</Link>
          <button ref={toggle} type="button" className="icon-btn lg:hidden" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
            {open ? <X size={24} strokeWidth={1.5} /> : <Menu size={24} strokeWidth={1.5} />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label="Mobile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="fixed inset-0 -z-20 flex flex-col justify-between overflow-y-auto bg-coal px-5 pb-8 pt-28 lg:hidden">
            <ul className="grid gap-1">
              {navLinks.map((l) => (
                <li key={l.href}><Link href={l.href} onClick={() => setOpen(false)} className="block py-2.5 font-display text-[2.1rem] leading-tight">{l.label}</Link></li>
              ))}
            </ul>
            <Link href="/#contact" onClick={() => setOpen(false)} className="btn btn-gold mt-8 w-full">Schedule a visit</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
