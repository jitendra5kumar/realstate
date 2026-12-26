/**
 * Solenne Bay masterplan, in metres. Used by the 3D city, the hero skyline and
 * the SVG location map. South (positive z) is the bay.
 */
export type BuildingStyle = "solenne" | "fins" | "stepped" | "midrise" | "office" | "loft" | "pavilion" | "villa";
export type Landmark = {
  slugs: string[];
  label: string;
  x: number;
  z: number;
  w: number;
  d: number;
  floors: number;
  style: BuildingStyle;
  rot?: number;
};
export type Block = { x: number; z: number; w: number; d: number; kind: "built" | "park" };
export type Filler = { x: number; z: number; w: number; d: number; floors: number; seed: number };

export const CITY = { halfW: 380, north: -250, south: 300 };
export const ISLAND = { x: 215, z: 195, rx: 118, rz: 62 };

/** Coastline: z of the shore at a given x. */
export const coast = (x: number) => 78 + 16 * Math.sin(x / 95 + 0.6) + 8 * Math.sin(x / 41);

export const roadsX = [-350, -262, -174, -86, 2, 90, 178, 266, 350];
export const roadsZ = [-230, -156, -82, -8];
export const ROAD = 13;

export const landmarks: Landmark[] = [
  { slugs: ["solenne-tower-residences", "solenne-sky-penthouse"], label: "Solenne Tower", x: 46, z: 42, w: 32, d: 23, floors: 32, style: "solenne" },
  { slugs: ["marina-row"], label: "Marina Row", x: -130, z: 34, w: 58, d: 20, floors: 9, style: "midrise" },
  { slugs: ["meridian-penthouse"], label: "Meridian", x: -42, z: 36, w: 27, d: 27, floors: 21, style: "stepped" },
  { slugs: ["promenade-pavilion"], label: "Promenade Pavilion", x: -218, z: 50, w: 40, d: 18, floors: 2, style: "pavilion" },
  { slugs: ["linden-court"], label: "Linden Court", x: -130, z: -45, w: 54, d: 24, floors: 8, style: "midrise" },
  { slugs: ["atrium-penthouse"], label: "Atrium House", x: 46, z: -45, w: 34, d: 34, floors: 13, style: "stepped" },
  { slugs: ["harbour-exchange"], label: "Harbour Exchange", x: 134, z: -119, w: 34, d: 34, floors: 40, style: "office" },
  { slugs: ["foundry-works"], label: "Foundry Works", x: 222, z: -45, w: 56, d: 30, floors: 5, style: "loft" },
  { slugs: ["villa-corallo"], label: "Villa Corallo", x: 160, z: 200, w: 26, d: 15, floors: 2, style: "villa" },
  { slugs: ["villa-bianca"], label: "Villa Bianca", x: 222, z: 216, w: 22, d: 14, floors: 2, style: "villa" },
  { slugs: ["villa-eucalia"], label: "Villa Eucalia", x: 282, z: 200, w: 23, d: 14, floors: 2, style: "villa" },
];

export const landmarkFor = (slug: string) => landmarks.find((l) => l.slugs.includes(slug));

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const parks = new Set(["3:2", "1:0", "6:1"]);

export const blocks: Block[] = [];
export const fillers: Filler[] = [];
(() => {
  const r = rng(11);
  for (let i = 0; i < roadsX.length - 1; i++) {
    for (let j = 0; j < roadsZ.length; j++) {
      const x0 = roadsX[i] + ROAD / 2 + 2;
      const x1 = roadsX[i + 1] - ROAD / 2 - 2;
      const z0 = roadsZ[j] + ROAD / 2 + 2;
      const cx = (x0 + x1) / 2;
      const last = j === roadsZ.length - 1;
      const z1 = last ? Math.min(coast(x0), coast(cx), coast(x1)) - 14 : roadsZ[j + 1] - ROAD / 2 - 2;
      const b: Block = { x: cx, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, kind: parks.has(`${i}:${j}`) ? "park" : "built" };
      blocks.push(b);
      const taken = landmarks.some((l) => Math.abs(l.x - b.x) < b.w / 2 && Math.abs(l.z - b.z) < b.d / 2 + 6);
      if (b.kind === "park" || taken) continue;
      const nx = r() < 0.45 ? 3 : 2;
      const nz = b.d > 50 ? 2 : 1;
      for (let u = 0; u < nx; u++)
        for (let v = 0; v < nz; v++) {
          const lw = b.w / nx;
          const ld = b.d / nz;
          const core = 1 - Math.min(1, Math.hypot(b.x - 120, b.z + 130) / 330);
          const f = last ? 4 + Math.floor(r() * 5) : 5 + Math.floor(r() * 8 + core * core * 26 * r());
          fillers.push({
            x: b.x - b.w / 2 + lw * (u + 0.5),
            z: b.z - b.d / 2 + ld * (v + 0.5),
            w: Math.min(lw - 5, 17 + r() * 11),
            d: Math.min(ld - 5, 15 + r() * 9),
            floors: f,
            seed: Math.floor(r() * 1e4),
          });
        }
    }
  }
})();

/** Smaller homes on the island around the three listed villas. */
export const islandHomes: Filler[] = (
  [
    [128, 178], [192, 176], [250, 178], [304, 182], [190, 222], [252, 226], [132, 210],
  ] as const
).map(([x, z], i) => ({ x, z, w: 15 + (i % 3) * 2, d: 10 + (i % 2) * 2, floors: 2, seed: i * 37 + 5 }));

export const districts = [
  { name: "Business Quarter", x: 178, z: -190 },
  { name: "Park District", x: -130, z: -118 },
  { name: "Marina Quarter", x: -250, z: 12 },
  { name: "Harbour Promenade", x: 60, z: 96 },
  { name: "Lagoon Island", x: 215, z: 150 },
];
