import { TOWER, levelY, podiumTop } from "@/data/tower";
import { alongRing, Geo, offsetRing, roundedRect, type P2 } from "./geo";

const N = 120;
/** Glass line of the residential floors. */
export const coreRing = roundedRect(TOWER.width, TOWER.depth, 4.5, N);

/** Terrace edge: a slow wave that turns as the tower rises. */
export function terraceRing(level: number): P2[] {
  const k = level * 0.2;
  return offsetRing(coreRing, (i) => {
    const t = (i / N) * Math.PI * 2;
    return 2.5 + 1.15 * Math.sin(t * 3 + k) + 0.5 * Math.sin(t * 5 - k * 1.7);
  });
}

export type BuildingGeo = { glass: Geo; stone: Geo; metal: Geo; rail: Geo };
export const emptyBuilding = (): BuildingGeo => ({ glass: new Geo(), stone: new Geo(), metal: new Geo(), rail: new Geo() });

/** Planting on the podium deck. */
export const podiumPlants = [-26, -22.5, 22.5, 26].flatMap((x) => [-15, -9, -3, 3, 9, 15].map((z) => ({ x, z, y: podiumTop - 0.4, s: 0.62 })));

export const ROOF_Y = levelY(TOWER.levels + 1);

/** Solenne Tower at real scale, base on y = 0. */
export function solenneTower(g: BuildingGeo = emptyBuilding(), ox = 0, oz = 0, detail: "full" | "city" = "full") {
  const move = (r: readonly P2[]): P2[] => (ox || oz ? r.map((p) => [p[0] + ox, p[1] + oz] as const) : [...r]);
  const full = detail === "full";
  g.glass.s = 3;

  // Podium: a colonnade, a tall glazed lobby and a pool deck above it.
  const pod = roundedRect(60, 42, 7, N);
  const inner = roundedRect(53, 35, 7, N);
  const fh = TOWER.floorHeight;
  g.glass.prism(move(inner), 0.4, podiumTop - 1.2, { top: false, bottom: false });
  g.stone.prism(move(offsetRing(pod, 2)), 0, 0.4);
  g.stone.prism(move(offsetRing(pod, 0.6)), 2 * fh, 2 * fh + 0.5);
  g.stone.prism(move(offsetRing(pod, 1.4)), podiumTop - 1.2, podiumTop - 0.35);
  if (full) {
    g.rail.shell(move(offsetRing(pod, 1.1)), podiumTop - 0.35, podiumTop + 0.8);
    for (const p of alongRing(pod, 5.4)) g.stone.box(p.x + ox, 0.4, p.z + oz, 0.75, 2 * fh, 0.9, p.rot);
    for (const p of alongRing(offsetRing(inner, 0.1), 1.35)) g.metal.box(p.x + ox, 0.4, p.z + oz, 0.09, podiumTop - 1.6, 0.3, p.rot);
  }

  for (let l = TOWER.podiumLevels + 1; l <= TOWER.levels; l++) {
    const y = levelY(l);
    const crown = l >= TOWER.levels - 1;
    const wall = crown ? offsetRing(coreRing, -1.6) : coreRing;
    const edge = crown ? offsetRing(terraceRing(l), -0.4) : terraceRing(l);
    g.stone.prism(move(edge), y - 0.34, y);
    g.glass.prism(move(wall), y, y + fh - 0.34, { top: false, bottom: false });
    if (full) {
      g.rail.shell(move(offsetRing(edge, -0.14)), y, y + 1.1);
      g.metal.prism(move(offsetRing(edge, -0.09)), y + 1.1, y + 1.15, { bottom: false });
      for (const p of alongRing(offsetRing(wall, 0.05), 2.1)) g.metal.box(p.x + ox, y, p.z + oz, 0.07, fh - 0.34, 0.2, p.rot);
      // Deep blades at every party wall give the façade its vertical rhythm.
      if (!crown) for (const p of alongRing(offsetRing(wall, 0.85), 10.4)) g.stone.box(p.x + ox, y, p.z + oz, 0.28, fh - 0.34, 1.7, p.rot);
    }
  }

  // Crown: roof slab, pool terrace and a bronze pergola.
  const roof = offsetRing(coreRing, 1.5);
  g.stone.prism(move(roof), ROOF_Y - 0.34, ROOF_Y + 0.1);
  g.rail.shell(move(offsetRing(roof, -0.2)), ROOF_Y + 0.1, ROOF_Y + 1.25);
  const canopy = offsetRing(coreRing, -1.4);
  // The pergola covers the rear half, leaving the pool open to the sky.
  for (const p of alongRing(canopy, full ? 1.5 : 4)) if (p.z < 1.5) g.metal.box(p.x + ox, ROOF_Y + 0.1, p.z + oz, full ? 0.16 : 0.5, 6.2, 0.55, p.rot);
  g.metal.box(ox, ROOF_Y + 6.3, oz + 1.3, TOWER.width - 3, 0.5, 0.5);
  for (let x = -13.5; x <= 13.5; x += full ? 1.5 : 3) g.metal.box(x + ox, ROOF_Y + 6.3, oz - 4, 0.22, 0.4, 11);
  // Glazed lounge at the head of the stair.
  g.glass.box(ox, ROOF_Y + 0.1, oz - 4.5, 13, 3.4, 6);
  g.stone.box(ox, ROOF_Y + 3.5, oz - 4.3, 14.4, 0.4, 7.6);
  if (full) for (const x of [-11, -9, -7, 7, 9, 11]) g.stone.box(ox + x, ROOF_Y + 0.1, oz + 3.2, 0.8, 0.35, 2.1).box(ox + x, ROOF_Y + 0.45, oz + 2.4, 0.8, 0.45, 0.25);
  return g;
}
