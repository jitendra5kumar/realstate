import { solidRuns, type Plan } from "@/data/plans";
import { formatArea } from "@/lib/format";

/** Vector plan drawn from the same wall data as the 3D interior. */
export function FloorPlan({ plan, activeRoom, onRoom, compact = false, className = "" }: { plan: Plan; activeRoom?: string; onRoom?: (name: string) => void; compact?: boolean; className?: string }) {
  const pad = compact ? 0.4 : 1.5;
  const { w, d, terrace } = plan;
  return (
    <svg viewBox={`${-pad} ${-pad} ${w + pad * 2} ${d + terrace + pad * 2}`} className={className} role={onRoom ? "group" : "img"} aria-label={`${plan.title} floor plan, ${formatArea(plan.area)}`}>
      <rect x={0} y={d} width={w} height={terrace} fill="currentColor" opacity={0.07} />
      <rect x={0} y={d} width={w} height={terrace} fill="none" stroke="currentColor" strokeWidth={0.05} strokeDasharray="0.25 0.18" opacity={0.6} />
      {plan.rooms.map((r) => {
        const on = activeRoom === r.name;
        return (
          <g key={r.name} onClick={onRoom ? () => onRoom(r.name) : undefined} className={onRoom ? "cursor-pointer" : undefined}>
            <rect x={r.x} y={r.z} width={r.w} height={r.d} fill={on ? "#dcbf8c" : "currentColor"} opacity={on ? 0.85 : onRoom ? 0.06 : 0} className="transition-opacity" />
            {!compact && (
              <text x={r.x + r.w / 2} y={r.z + r.d / 2} textAnchor="middle" fontSize={0.46} fill="currentColor">
                {r.name.split(" ").length > 2 ? r.name.split(" and ").map((t, i) => <tspan key={t} x={r.x + r.w / 2} dy={i ? 0.56 : -0.28}>{i ? `and ${t}` : t}</tspan>) : r.name.split(" ").map((t, i) => <tspan key={t} x={r.x + r.w / 2} dy={i ? 0.56 : -0.28}>{t}</tspan>)}
                <tspan x={r.x + r.w / 2} dy={0.62} opacity={0.72} fontSize={0.42}>{(r.w * r.d).toFixed(0)} m²</tspan>
              </text>
            )}
          </g>
        );
      })}
      {plan.walls.flatMap((wall, i) => {
        const t = wall.thick ?? 0.13;
        const parts = solidRuns(wall).map(([a, b], k) =>
          wall.axis === "x"
            ? <rect key={`${i}s${k}`} x={a - t / 2} y={wall.at - t / 2} width={b - a + t} height={t} fill="currentColor" />
            : <rect key={`${i}s${k}`} x={wall.at - t / 2} y={a - t / 2} width={t} height={b - a + t} fill="currentColor" />);
        for (const [k, o] of (wall.openings ?? []).entries()) {
          const len = o.to - o.from;
          if (o.kind === "window") {
            for (const off of [-t / 2, t / 2]) parts.push(wall.axis === "x"
              ? <line key={`${i}w${k}${off}`} x1={o.from} x2={o.to} y1={wall.at + off} y2={wall.at + off} stroke="currentColor" strokeWidth={0.04} />
              : <line key={`${i}w${k}${off}`} y1={o.from} y2={o.to} x1={wall.at + off} x2={wall.at + off} stroke="currentColor" strokeWidth={0.04} />);
          } else if (o.kind === "door" && !compact) {
            parts.push(wall.axis === "x"
              ? <path key={`${i}d${k}`} d={`M${o.from} ${wall.at} v${len} A${len} ${len} 0 0 0 ${o.to} ${wall.at}`} fill="none" stroke="currentColor" strokeWidth={0.035} opacity={0.7} />
              : <path key={`${i}d${k}`} d={`M${wall.at} ${o.from} h${-len} A${len} ${len} 0 0 0 ${wall.at} ${o.to}`} fill="none" stroke="currentColor" strokeWidth={0.035} opacity={0.7} />);
          }
        }
        return parts;
      })}
      {!compact && (
        <>
          <text x={w / 2} y={d + terrace / 2 + 0.15} textAnchor="middle" fontSize={0.46} fill="currentColor">Terrace</text>
          <g fontSize={0.42} fill="currentColor" stroke="none" opacity={0.75}>
            <text x={w / 2} y={-0.7} textAnchor="middle">{w.toFixed(1)} m</text>
            <text x={-0.75} y={d / 2} textAnchor="middle" transform={`rotate(-90 ${-0.75} ${d / 2})`}>{d.toFixed(1)} m</text>
          </g>
        </>
      )}
    </svg>
  );
}
