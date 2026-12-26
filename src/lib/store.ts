import { create } from "zustand";
import type { Category } from "@/data/properties";

export type Enquiry = { slug?: string; label: string };

type UiState = {
  /** Property selected in the 3D city. */
  citySlug: string | null;
  selectInCity: (slug: string | null) => void;
  category: Category | "All";
  setCategory: (c: Category | "All") => void;
  /** Prefills the contact form. */
  enquiry: Enquiry | null;
  setEnquiry: (e: Enquiry | null) => void;
};

export const useUi = create<UiState>((set) => ({
  citySlug: null,
  selectInCity: (citySlug) => set({ citySlug }),
  category: "All",
  setCategory: (category) => set({ category }),
  enquiry: null,
  setEnquiry: (enquiry) => set({ enquiry }),
}));

/** Scroll to a section, through Lenis when smooth scrolling is running. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.4 });
  else el.scrollIntoView();
}

declare global {
  interface Window {
    __lenis?: import("lenis").default;
  }
}
