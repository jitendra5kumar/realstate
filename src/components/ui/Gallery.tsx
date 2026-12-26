"use client";
import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type Shot = { src: string | StaticImageData; alt: string };
const keyOf = (s: Shot) => (typeof s.src === "string" ? s.src : s.src.src);

/** Image grid with a native dialog viewer: arrow keys, Escape and focus return come free or are handled here. */
export function Gallery({ shots, layout }: { shots: Shot[]; layout: string[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState<number | null>(null);
  const open = i !== null;
  useEffect(() => {
    if (!open) return;
    ref.current?.showModal();
    window.__lenis?.stop();
    return () => window.__lenis?.start();
  }, [open]);
  const step = (d: number) => setI((n) => (n === null ? n : (n + d + shots.length) % shots.length));
  return (
    <>
      <ul className="grid auto-rows-[clamp(9rem,17vw,16rem)] grid-cols-2 gap-2 md:grid-cols-6 md:gap-3">
        {shots.map((s, k) => (
          <li key={keyOf(s)} className={layout[k % layout.length]}>
            <button type="button" onClick={() => setI(k)} className="group relative block size-full overflow-hidden bg-ivory-2" aria-label={`Open image: ${s.alt}`}>
              <Image src={s.src} alt="" fill placeholder={typeof s.src === "string" ? "empty" : "blur"} sizes="(min-width: 768px) 50vw, 92vw" className="object-cover transition-transform duration-[1.1s] ease-out-soft group-hover:scale-[1.04]" />
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={ref} aria-label="Image viewer" onClose={() => setI(null)} onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-coal/95 p-4 text-ivory [color-scheme:dark] md:p-10"
      >
        {open && (
          <div className="pointer-events-none flex h-full flex-col">
            <div className="relative min-h-0 flex-1"><Image key={keyOf(shots[i])} src={shots[i].src} alt={shots[i].alt} fill sizes="100vw" quality={85} className="object-contain" /></div>
            <div className="pointer-events-auto flex items-center justify-between gap-4 pt-4">
              <p className="text-ivory-2">{shots[i].alt}</p>
              <div className="flex shrink-0">
                <button type="button" className="icon-btn" aria-label="Previous image" onClick={() => step(-1)}><ChevronLeft size={24} strokeWidth={1.5} /></button>
                <button type="button" className="icon-btn" aria-label="Next image" onClick={() => step(1)}><ChevronRight size={24} strokeWidth={1.5} /></button>
                <button type="button" className="icon-btn" aria-label="Close viewer" onClick={() => ref.current?.close()}><X size={24} strokeWidth={1.5} /></button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
