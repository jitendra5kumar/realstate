"use client";
import { useState } from "react";
import { FloorPlan } from "@/components/ui/FloorPlan";
import { plans } from "@/data/plans";
import { floors } from "@/data/tower";
import { formatArea, formatPrice } from "@/lib/format";
import { scrollToId } from "@/lib/store";

const from = (area: number) => Math.min(...floors.flatMap((f) => f.units).filter((u) => u.area === area && u.status === "available").map((u) => u.price));

export function PlanExplorer() {
  const [id, setId] = useState<(typeof plans)[number]["id"]>("B");
  const plan = plans.find((p) => p.id === id)!;
  return (
    <div className="grid gap-10 lg:grid-cols-[20rem_1fr] lg:gap-16">
      <div>
        <h3 className="text-3xl">Floor plans</h3>
        <div role="group" aria-label="Plan type" className="mt-6 divide-y divide-coal/15 border-y border-coal/15">
          {plans.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => setId(p.id)} className={`flex min-h-16 w-full items-center justify-between gap-4 text-left transition-colors ${p.id === id ? "text-bronze" : "hover:text-bronze"}`}>
              <span className="font-display text-xl">{p.title}</span><span>{formatArea(p.area)}</span>
            </button>
          ))}
        </div>
        <p className="mt-6 text-ink-2">Available from {formatPrice(from(plan.area))}</p>
        {id === "B" && <button type="button" onClick={() => scrollToId("tour")} className="btn btn-dark mt-4">Walk through this plan</button>}
      </div>
      <FloorPlan plan={plan} className="max-h-[34rem] w-full" />
    </div>
  );
}
