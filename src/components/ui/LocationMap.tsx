import { CITY, coast, blocks, fillers, ISLAND, islandHomes, landmarks, roadsX, roadsZ, ROAD, districts } from "@/data/city";

/** Location plan drawn from the same data as the 3D city. */
export function LocationMap({ className = "" }: { className?: string }) {
  const xs = Array.from({ length: 77 }, (_, i) => -CITY.halfW + i * 10);
  const shore = xs.map((x) => `${x},${coast(x).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`${-CITY.halfW} ${CITY.north} ${CITY.halfW * 2} 520`} className={className} role="img" aria-label="Map of Solenne Bay showing Solenne Tower on the harbour promenade, the marina to the west and Lagoon Island to the south-east">
      <rect x={-CITY.halfW} y={CITY.north} width={CITY.halfW * 2} height={520} fill="#cbd4d2" />
      <polygon points={`${-CITY.halfW},${CITY.north} ${shore} ${CITY.halfW},${CITY.north}`} fill="#efe7d8" />
      <ellipse cx={ISLAND.x} cy={ISLAND.z} rx={ISLAND.rx} ry={ISLAND.rz} fill="#efe7d8" />
      <rect x={174} y={70} width={8} height={76} fill="#fffdf8" />
      {blocks.filter((b) => b.kind === "park").map((b) => <rect key={`${b.x}${b.z}`} x={b.x - b.w / 2} y={b.z - b.d / 2} width={b.w} height={b.d} fill="#b9c3a0" />)}
      {roadsZ.map((z) => <rect key={z} x={-CITY.halfW} y={z - ROAD / 2} width={CITY.halfW * 2} height={ROAD} fill="#fffdf8" />)}
      {roadsX.map((x) => <rect key={x} x={x - ROAD / 2} y={CITY.north} width={ROAD} height={coast(x) - 12 - CITY.north} fill="#fffdf8" />)}
      {[...fillers, ...islandHomes].map((f) => <rect key={`${f.x}|${f.z}`} x={(f.x - f.w / 2).toFixed(1)} y={(f.z - f.d / 2).toFixed(1)} width={f.w.toFixed(1)} height={f.d.toFixed(1)} fill="#d5cab6" />)}
      {landmarks.map((l) => <rect key={l.label} x={l.x - l.w / 2} y={l.z - l.d / 2} width={l.w} height={l.d} fill={l.style === "solenne" ? "#171512" : "#8a6440"} />)}
      <g fontSize={13} fill="#171512" textAnchor="middle" style={{ fontFamily: "var(--font-hanken)" }}>
        {districts.map((d) => {
          const w = d.name.length * 6.9 + 16;
          return <g key={d.name}><rect x={d.x - w / 2} y={d.z - 13} width={w} height={20} fill="#f4eee3" opacity={0.93} /><text x={d.x} y={d.z + 2}>{d.name}</text></g>;
        })}
      </g>
      <g fontSize={15} fontWeight={600} textAnchor="middle" style={{ fontFamily: "var(--font-hanken)" }}>
        <rect x={-14} y={0} width={120} height={24} fill="#171512" /><text x={46} y={17} fill="#f4eee3">Solenne Tower</text>
      </g>
    </svg>
  );
}
