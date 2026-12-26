/**
 * Apartment layouts in metres. Plan type B drives both the SVG floor plan and
 * the walkable 3D interior, so the two can never disagree.
 * x runs west to east, z runs north (0) to south (the bay).
 */
export type Opening = { from: number; to: number; kind: "door" | "open" | "window" };
export type Wall = {
  /** "x" walls run along x at a fixed z. "z" walls run along z at a fixed x. */
  axis: "x" | "z";
  at: number;
  from: number;
  to: number;
  thick?: number;
  openings?: Opening[];
};
export type Room = { name: string; x: number; z: number; w: number; d: number };
export type Plan = {
  id: "A" | "B" | "C";
  title: string;
  area: number;
  bedrooms: number;
  bathrooms: number;
  w: number;
  d: number;
  terrace: number;
  rooms: Room[];
  walls: Wall[];
};

const outer = 0.26;

export const plans: Plan[] = [
  {
    id: "A",
    title: "One bedroom",
    area: 96,
    bedrooms: 1,
    bathrooms: 1,
    w: 11.3,
    d: 8.5,
    terrace: 1.8,
    rooms: [
      { name: "Living and kitchen", x: 0, z: 0, w: 6.8, d: 8.5 },
      { name: "Bedroom", x: 6.8, z: 3.4, w: 4.5, d: 5.1 },
      { name: "Bathroom", x: 8.2, z: 0, w: 3.1, d: 3.4 },
    ],
    walls: [
      { axis: "x", at: 0, from: 0, to: 11.3, thick: outer, openings: [{ from: 0.5, to: 1.5, kind: "door" }] },
      { axis: "x", at: 8.5, from: 0, to: 11.3, thick: outer, openings: [{ from: 0.4, to: 6.4, kind: "window" }, { from: 7.2, to: 10.9, kind: "window" }] },
      { axis: "z", at: 0, from: 0, to: 8.5, thick: outer },
      { axis: "z", at: 11.3, from: 0, to: 8.5, thick: outer },
      { axis: "z", at: 6.8, from: 0, to: 8.5, openings: [{ from: 1.4, to: 2.8, kind: "open" }] },
      { axis: "x", at: 3.4, from: 6.8, to: 11.3, openings: [{ from: 7, to: 7.9, kind: "door" }] },
      { axis: "z", at: 8.2, from: 0, to: 3.4, openings: [{ from: 1.8, to: 2.7, kind: "door" }] },
    ],
  },
  {
    id: "B",
    title: "Two bedroom",
    area: 170,
    bedrooms: 2,
    bathrooms: 2,
    w: 17,
    d: 10,
    terrace: 2.4,
    rooms: [
      { name: "Living room", x: 4.8, z: 4.2, w: 7.4, d: 5.8 },
      { name: "Kitchen", x: 4.8, z: 0, w: 7.4, d: 4.2 },
      { name: "Main bedroom", x: 0, z: 4, w: 4.8, d: 6 },
      { name: "Main bathroom", x: 0, z: 0, w: 3.3, d: 4 },
      { name: "Second bedroom", x: 12.2, z: 4.2, w: 4.8, d: 5.8 },
      { name: "Second bathroom", x: 13.7, z: 0, w: 3.3, d: 4.2 },
    ],
    walls: [
      { axis: "x", at: 0, from: 0, to: 17, thick: outer, openings: [{ from: 5, to: 6.1, kind: "door" }] },
      { axis: "x", at: 10, from: 0, to: 17, thick: outer, openings: [{ from: 0.4, to: 4.5, kind: "window" }, { from: 5.1, to: 11.9, kind: "window" }, { from: 12.5, to: 16.6, kind: "window" }] },
      { axis: "z", at: 0, from: 0, to: 10, thick: outer, openings: [{ from: 5.4, to: 8.8, kind: "window" }] },
      { axis: "z", at: 17, from: 0, to: 10, thick: outer, openings: [{ from: 5.4, to: 8.8, kind: "window" }] },
      { axis: "z", at: 4.8, from: 0, to: 10, openings: [{ from: 1.6, to: 3.4, kind: "open" }] },
      { axis: "z", at: 12.2, from: 0, to: 10, openings: [{ from: 1.6, to: 3.6, kind: "open" }] },
      { axis: "x", at: 4, from: 0, to: 4.8, openings: [{ from: 3.55, to: 4.5, kind: "door" }] },
      { axis: "z", at: 3.3, from: 0, to: 4, openings: [{ from: 2.1, to: 3, kind: "door" }] },
      { axis: "x", at: 4.2, from: 12.2, to: 17, openings: [{ from: 12.5, to: 13.45, kind: "door" }] },
      { axis: "z", at: 13.7, from: 0, to: 4.2, openings: [{ from: 2.1, to: 3, kind: "door" }] },
    ],
  },
  {
    id: "C",
    title: "Three bedroom",
    area: 214,
    bedrooms: 3,
    bathrooms: 3,
    w: 19.5,
    d: 11,
    terrace: 2.4,
    rooms: [
      { name: "Living and dining", x: 5.2, z: 4.4, w: 8.3, d: 6.6 },
      { name: "Kitchen", x: 8, z: 0, w: 5.5, d: 4.4 },
      { name: "Main bedroom", x: 0, z: 4.8, w: 5.2, d: 6.2 },
      { name: "Bathroom", x: 0, z: 0, w: 3.6, d: 4.8 },
      { name: "Second bedroom", x: 13.5, z: 5.6, w: 6, d: 5.4 },
      { name: "Third bedroom", x: 15.2, z: 0, w: 4.3, d: 5.6 },
    ],
    walls: [
      { axis: "x", at: 0, from: 0, to: 19.5, thick: outer, openings: [{ from: 6, to: 7.1, kind: "door" }, { from: 15.8, to: 19, kind: "window" }] },
      { axis: "x", at: 11, from: 0, to: 19.5, thick: outer, openings: [{ from: 0.5, to: 4.8, kind: "window" }, { from: 5.6, to: 13.1, kind: "window" }, { from: 14, to: 19, kind: "window" }] },
      { axis: "z", at: 0, from: 0, to: 11, thick: outer, openings: [{ from: 6, to: 9.8, kind: "window" }] },
      { axis: "z", at: 19.5, from: 0, to: 11, thick: outer, openings: [{ from: 6.4, to: 9.8, kind: "window" }] },
      { axis: "z", at: 5.2, from: 0, to: 11, openings: [{ from: 1.8, to: 3.6, kind: "open" }] },
      { axis: "z", at: 3.6, from: 0, to: 4.8, openings: [{ from: 2.4, to: 3.3, kind: "door" }] },
      { axis: "x", at: 4.8, from: 0, to: 5.2, openings: [{ from: 3.9, to: 4.9, kind: "door" }] },
      { axis: "z", at: 8, from: 0, to: 2.6 },
      { axis: "z", at: 13.5, from: 0, to: 11, openings: [{ from: 2.4, to: 4, kind: "open" }] },
      { axis: "x", at: 5.6, from: 13.5, to: 19.5, openings: [{ from: 13.8, to: 14.8, kind: "door" }] },
      { axis: "z", at: 15.2, from: 0, to: 5.6, openings: [{ from: 3, to: 3.9, kind: "door" }] },
    ],
  },
];

export const tourPlan = plans[1];
export const WALL_HEIGHT = 2.9;

/** Split a wall into solid runs between its openings. */
export function solidRuns(w: Wall): [number, number][] {
  const runs: [number, number][] = [];
  let c = w.from;
  for (const o of [...(w.openings ?? [])].sort((a, b) => a.from - b.from)) {
    if (o.from > c) runs.push([c, o.from]);
    c = o.to;
  }
  if (c < w.to) runs.push([c, w.to]);
  return runs;
}
