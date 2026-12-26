"use client";
import Link from "next/link";
import { useUi, type Enquiry } from "@/lib/store";

/** Goes to the contact form with the subject already filled in. */
export function EnquireButton({ enquiry, children, className = "btn btn-gold" }: { enquiry: Enquiry; children: React.ReactNode; className?: string }) {
  const set = useUi((s) => s.setEnquiry);
  return <Link href="/#contact" onClick={() => set(enquiry)} className={className}>{children}</Link>;
}
