import { CITY, coast, fillers, islandHomes, type Filler, type Landmark } from "@/data/city";
import { alongRing, offsetRing, roundedRect, translateRing } from "./geo";
import { emptyBuilding, solenneTower, type BuildingGeo } from "./tower";

const FH = 3.4;

/** A generic city building: glazed volume, slab lines, corner piers, roof plant. */
export function fillerBuilding(g: BuildingGeo, f: Filler) {
  const { x, z, w, d, seed } = f;
  const h = f.floors * FH;
  const kind = seed % 4;
  g.glass.s = seed % 97;
  g.stone.box(x, 0, z, w + 1.6, 0.5, d + 1.6);
  g.glass.box(x, 0.5, z, w, h, d);
  const step = kind === 1 ? 2 : 1;
  for (let i = 1; i <= f.floors; i += step) g.stone.box(x, 0.5 + i * FH - 0.35, z, w + (kind === 2 ? 1.5 : 0.5), 0.45, d + (kind === 2 ? 1.5 : 0.5));
  if (kind !== 2) {
    const nx = Math.max(2, Math.round(w / (kind === 3 ? 3 : 5)));
    const nz = Math.max(2, Math.round(d / (kind === 3 ? 3 : 5)));
    for (let i = 0; i <= nx; i++) {
      const px = x - w / 2 + (w * i) / nx;
      g.stone.box(px, 0.5, z + d / 2, 0.6, h, 0.6).box(px, 0.5, z - d / 2, 0.6, h, 0.6);
    }
    for (let i = 1; i < nz; i++) {
      const pz = z - d / 2 + (d * i) / nz;
      g.stone.box(x + w / 2, 0.5, pz, 0.6, h, 0.6).box(x - w / 2, 0.5, pz, 0.6, h, 0.6);
    }
  }
  g.stone.box(x, h + 0.5, z, w + 0.5, 1, d + 0.5);
  g.stone.box(x + ((seed % 5) - 2), h + 1.5, z, w * 0.4, 2.6, d * 0.4);
  if (f.floors > 14) g.metal.box(x, h + 4, z, 0.4, 7 + (seed % 8), 0.4);
}

export function villa(g: BuildingGeo, x: number, z: number, w: number, d: number, seed: number) {
  g.glass.s = seed;
  const flip = seed % 2 ? 1 : -1;
  g.stone.box(x, 0, z + 2, w + 10, 0.35, d + 16);
  // Ground floor: glass pavilion with stone end walls.
  g.glass.box(x, 0.35, z, w * 0.8, 3.1, d * 0.8);
  g.stone.box(x - flip * w * 0.38, 0.35, z, w * 0.2, 3.1, d * 0.86);
  g.stone.box(x, 3.45, z + 1, w * 0.98, 0.45, d + 2.5);
  // Cantilevered upper floor.
  g.glass.box(x + flip * w * 0.12, 3.9, z + 0.6, w * 0.7, 3, d * 0.72);
  g.stone.box(x + flip * w * 0.12, 6.9, z + 0.8, w * 0.8, 0.5, d * 0.95);
  g.stone.box(x + flip * (w * 0.12 + w * 0.37), 3.9, z + 0.6, 0.5, 3, d * 0.86);
  for (let i = 0; i < 9; i++) g.metal.box(x - flip * (w * 0.2 - i * 0.55), 3.9, z + d * 0.4, 0.12, 3, 0.4);
  for (const s of [-1, 1]) g.metal.box(x + s * w * 0.42, 0.35, z + d / 2 + 1.6, 0.18, 3.1, 0.18);
}
export const villaPool = (x: number, z: number, w: number, d: number) => ({ x, z: z + d / 2 + 5.6, w: w * 0.62, d: 4.2 });

export function landmarkBuilding(l: Landmark): BuildingGeo {
  const g = emptyBuilding();
  const { x, z, w, d, floors } = l;
  const H = floors * FH;
  g.glass.s = Math.abs(Math.round(x + z)) % 89;
  switch (l.style) {
    case "solenne":
      return solenneTower(g, x, z, "city");
    case "midrise": {
      g.stone.box(x, 0, z, w + 4, 0.6, d + 4);
      g.glass.box(x, 0.6, z, w, H, d);
      for (let i = 1; i <= floors; i++) {
        const y = 0.6 + i * FH - 0.4;
        g.stone.box(x, y, z, w + 0.8, 0.5, d + 0.8);
        for (let b = 0; b < 6; b++) if ((b + i) % 2) g.stone.box(x - w / 2 + (w * (b + 0.5)) / 6, y, z + d / 2 + 1, w / 7, 0.4, 2.4);
      }
      for (let i = 0; i <= 12; i++) g.stone.box(x - w / 2 + (w * i) / 12, 0.6, z + d / 2, 0.8, H, 0.8).box(x - w / 2 + (w * i) / 12, 0.6, z - d / 2, 0.8, H, 0.8);
      g.glass.box(x, H + 0.6, z, w * 0.8, 3.2, d * 0.7);
      g.metal.box(x, H + 3.8, z, w * 0.86, 0.4, d * 0.86);
      return g;
    }
    case "stepped": {
      let y = 0.6;
      const tiers = [[1, 0.45], [0.84, 0.35], [0.66, 0.2]];
      g.stone.box(x, 0, z, w + 5, 0.6, d + 5);
      for (const [k, share] of tiers) {
        const n = Math.max(2, Math.round(floors * share));
        const tw = w * k;
        const td = d * k;
        g.glass.box(x, y, z, tw, n * FH, td);
        for (let i = 1; i <= n; i++) g.stone.box(x, y + i * FH - 0.4, z, tw + 1.6, 0.42, td + 1.6);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.stone.box(x + (sx * tw) / 2, y, z + (sz * td) / 2, 1.6, n * FH, 1.6);
        for (let i = 1; i < 6; i++) for (const s of [-1, 1]) {
          g.metal.box(x - tw / 2 + (tw * i) / 6, y, z + (s * td) / 2, 0.25, n * FH, 0.7);
          g.metal.box(x + (s * tw) / 2, y, z - td / 2 + (td * i) / 6, 0.7, n * FH, 0.25);
        }
        y += n * FH;
        g.stone.box(x, y, z, tw + 0.8, 0.9, td + 0.8);
        y += 0.9;
      }
      return g;
    }
    case "office": {
      const ring = translateRing(roundedRect(w, d, 3.2, 64), x, z);
      g.stone.prism(offsetRing(ring, 4), 0, 0.6);
      for (let i = 0; i < floors; i++) {
        const taper = -Math.pow(i / floors, 3) * 6;
        const y = 0.6 + i * FH;
        g.glass.prism(offsetRing(ring, taper), y, y + FH, { top: false, bottom: false });
        if (i % 2 === 0) g.metal.prism(offsetRing(ring, taper + 0.35), y, y + 0.35);
      }
      for (const p of alongRing(offsetRing(ring, 0.2), 4)) g.metal.box(p.x, 0.6, p.z, 0.3, H * 0.62, 0.9, p.rot);
      g.metal.prism(offsetRing(ring, -6), H + 0.6, H + 9);
      g.metal.box(x, H + 9, z, 0.7, 20, 0.7);
      return g;
    }
    case "loft": {
      for (const [ox, k] of [[-w / 4, 1], [w / 4, 0.8]] as const) {
        const n = Math.round(floors * k);
        g.stone.box(x + ox, 0, z, w / 2 - 2, 0.5, d + 2);
        g.glass.box(x + ox, 0.5, z, w / 2 - 3, n * 4.2, d);
        for (let i = 0; i <= n; i++) g.stone.box(x + ox, 0.5 + i * 4.2 - 0.4, z, w / 2 - 2.4, 0.8, d + 0.6);
        for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) g.stone.box(x + ox - (w / 2 - 3) / 2 + ((w / 2 - 3) * i) / 5, 0.5, z + (s * d) / 2, 1.1, n * 4.2, 0.9);
        for (let i = 0; i < 3; i++) g.glass.box(x + ox, 0.9 + n * 4.2, z - d / 3 + (d * i) / 3, w / 2 - 6, 2.2, d / 6);
      }
      return g;
    }
    case "pavilion": {
      g.stone.box(x, 0, z, w + 6, 0.5, d + 8);
      g.glass.box(x, 0.5, z, w, 5.6, d);
      g.stone.box(x, 6.1, z + 1, w + 7, 0.6, d + 8);
      g.glass.box(x - w * 0.18, 6.7, z, w * 0.5, 3.2, d * 0.7);
      g.metal.box(x - w * 0.18, 9.9, z, w * 0.58, 0.4, d * 0.9);
      for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) g.metal.box(x - w / 2 - 2 + ((w + 4) * i) / 8, 0.5, z + 1 + s * (d / 2 + 3), 0.4, 5.6, 0.4);
      return g;
    }
    case "villa":
      villa(g, x, z, w, d, Math.round(x));
      return g;
    default:
      return g;
  }
}

/** Every unlisted building in the city, merged into four geometries. */
export function cityFabric() {
  const g = emptyBuilding();
  for (const f of fillers) fillerBuilding(g, f);
  for (const h of islandHomes) villa(g, h.x, h.z, h.w, h.d, h.seed);
  return g;
}

/**
 * Distant skyline for the hero and the view from the apartment, set out on an
 * arc so there is depth at every angle.
 */
export function skyline(count: number, r0: number, r1: number, from: number, to: number, seed = 5) {
  const g = emptyBuilding();
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 12; i++) r();
  for (let i = 0; i < count; i++) {
    const a = from + (to - from) * ((i + r() * 0.8) / count);
    const rad = r0 + (r1 - r0) * Math.pow(r(), 0.8);
    const tall = r() < 0.22 && rad > r0 + 130;
    fillerBuilding(g, {
      x: Math.sin(a) * rad, z: Math.cos(a) * rad,
      w: 18 + r() * 16, d: 16 + r() * 14,
      floors: Math.floor(tall ? 24 + r() * 24 : 7 + r() * 16),
      seed: Math.floor(r() * 9999),
    });
  }
  return g;
}

/** A far shore laid out in rows, low buildings in front of tall ones. */
export function farShore(count: number, halfX: number, z0: number, z1: number) {
  const g = emptyBuilding();
  let s = 4242;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 12; i++) r();
  for (let i = 0; i < count; i++) {
    const row = i % 4;
    const x = -halfX + (2 * halfX * (i + r())) / count;
    const centre = 1 - Math.min(1, Math.abs(x + 90) / halfX);
    fillerBuilding(g, {
      x, z: z0 + ((z1 - z0) * (row + r() * 0.7)) / 4, w: 20 + r() * 18, d: 18 + r() * 12,
      floors: Math.floor(3 + r() * 5 + row * (3 + centre * 9 * (0.4 + r()))), seed: Math.floor(r() * 9999),
    });
  }
  return g;
}

export function landOutline(step = 10): [number, number][] {
  const out: [number, number][] = [];
  for (let x = -CITY.halfW; x <= CITY.halfW; x += step) out.push([x, coast(x)]);
  out.push([CITY.halfW, CITY.north], [-CITY.halfW, CITY.north]);
  return out;
}
export function ellipseRing(cx: number, cz: number, rx: number, rz: number, n = 72, wobble = 0.05): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    const k = 1 + wobble * Math.sin(t * 3 + 1) + wobble * 0.6 * Math.sin(t * 5);
    return [cx + Math.sin(t) * rx * k, cz + Math.cos(t) * rz * k];
  });
}
