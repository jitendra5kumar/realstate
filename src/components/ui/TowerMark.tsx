const FLOORS = 22;
const n = (v: number) => v.toFixed(2);

/** Solenne Tower as stacked terrace lines, following the same slow wave as the 3D model. */
const lines = Array.from({ length: FLOORS }, (_, i) => {
  const y = 150 - i * 6.2;
  const shift = Math.sin(i * 0.5) * 1.3;
  const half = 27 + Math.sin(i * 0.5 + 1.2) * 1.5 - (i > FLOORS - 3 ? 5 : 0);
  return `M${n(50 - half + shift)} ${n(y)} Q${n(50 + shift * 0.4)} ${n(y + 5.4)} ${n(50 + half + shift)} ${n(y)}`;
});

/**
 * Loader drawing. With `looping` the floors light in a wave. Without it, a
 * parent lights them one by one through the [data-floor] paths.
 */
export function TowerMark({ looping = false, className = "" }: { looping?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 100 166" fill="none" className={`tower-mark ${className}`} data-looping={looping} aria-hidden="true">
      <path d="M12 158 Q50 165 88 158" className="tower-base" />
      {lines.map((d, i) => <path key={d} d={d} data-floor={i} style={looping ? { animationDelay: `${i * 0.055}s` } : undefined} />)}
    </svg>
  );
}
