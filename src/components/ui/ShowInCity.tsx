"use client";
import Link from "next/link";
import { useUi } from "@/lib/store";

export function ShowInCity({ slug }: { slug: string }) {
  const select = useUi((s) => s.selectInCity);
  return <Link href="/#city" onClick={() => select(slug)} className="btn btn-line">Show in the 3D city</Link>;
}
