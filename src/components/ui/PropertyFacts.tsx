import { Bath, BedDouble, Maximize } from "lucide-react";
import { formatArea, plural } from "@/lib/format";

export function PropertyFacts({ bedrooms, bathrooms, area, className = "" }: { bedrooms: number; bathrooms: number; area: number; className?: string }) {
  const icon = { size: 18, strokeWidth: 1.5, "aria-hidden": true } as const;
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1 ${className}`}>
      {bedrooms > 0 && <li className="flex items-center gap-2"><BedDouble {...icon} />{plural(bedrooms, "bed")}</li>}
      <li className="flex items-center gap-2"><Bath {...icon} />{plural(bathrooms, "bath")}</li>
      <li className="flex items-center gap-2"><Maximize {...icon} />{formatArea(area)}</li>
    </ul>
  );
}
