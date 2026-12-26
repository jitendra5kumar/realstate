import { blocks, CITY, coast, ISLAND, islandHomes, landmarks, ROAD, roadsX, roadsZ, rng, type Landmark } from "@/data/city";
import { ellipseRing, landOutline, villaPool } from "./buildings";
import { Geo, offsetRing } from "./geo";
import type { Plant } from "./Trees";

const isIsland = (l: Landmark) => l.style === "villa";

/** Land, streets, parks, pools, jetties and boats of Solenne Bay. Shared by the city and location models. */
export function cityGround() {
  const land = new Geo().prism(landOutline(), -6, 0).build();
  const quay = new Geo().prism(offsetRing(landOutline(), 2.2), -6, -0.5).build();
  const island = new Geo().prism(ellipseRing(ISLAND.x, ISLAND.z, ISLAND.rx, ISLAND.rz), -6, 0).build();
  const beach = new Geo().prism(ellipseRing(ISLAND.x, ISLAND.z, ISLAND.rx + 7, ISLAND.rz + 7), -6, -1.3).build();
  const roads = new Geo();
  const depth = (x: number) => coast(x) - 12;
  for (const x of roadsX) roads.box(x, 0, (CITY.north + depth(x)) / 2, ROAD, 0.12, depth(x) - CITY.north);
  for (const z of roadsZ) roads.box(0, 0, z, CITY.halfW * 2, 0.14, ROAD);
  // Bridge and island loop road.
  roads.box(178, 0.2, 108, 9, 0.8, 74);
  roads.box(ISLAND.x, 0, 190, 176, 0.12, 6);
  const dash = new Geo();
  for (const z of roadsZ) for (let x = -CITY.halfW + 8; x < CITY.halfW; x += 12) dash.box(x, 0.12, z, 4, 0.06, 0.4);
  for (const x of roadsX) for (let z = CITY.north + 8; z < depth(x); z += 12) dash.box(x, 0.12, z, 0.4, 0.06, 4);
  const pads = new Geo();
  const parks = new Geo();
  for (const b of blocks) (b.kind === "park" ? parks : pads).box(b.x, 0, b.z, b.w, b.kind === "park" ? 0.5 : 0.35, b.d);
  const pools = new Geo();
  for (const l of landmarks.filter(isIsland)) { const p = villaPool(l.x, l.z, l.w, l.d); pools.box(p.x, 0.3, p.z, p.w, 0.25, p.d); }
  for (const h of islandHomes) { const p = villaPool(h.x, h.z, h.w, h.d); pools.box(p.x, 0.3, p.z, p.w, 0.25, p.d); }
  pools.box(-42, 0.5, -119, 26, 0.12, 16);
  const jetty = new Geo();
  for (let i = 0; i < 5; i++) {
    const x = -330 + i * 26;
    jetty.box(x, -1.6, coast(x) + 24, 3, 0.7, 50);
    for (let k = 0; k < 4; k++) jetty.box(x + 5, -1.6, coast(x) + 10 + k * 11, 8, 0.6, 1);
  }
  const boats = new Geo();
  const r = rng(8);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) {
    if (r() < 0.25) continue;
    const x = -330 + i * 26 + 6.5;
    const z = coast(x) + 14.5 + k * 11;
    const l = 7 + r() * 4;
    boats.prism([[x - l / 2, z + 1.4], [x + l * 0.2, z + 1.4], [x + l / 2, z], [x + l * 0.2, z - 1.4], [x - l / 2, z - 1.4]], -2.2, -0.6, { sharp: true });
    boats.box(x - 1, -0.6, z, l * 0.35, 1.1, 1.7);
  }
  return { land, quay, island, beach, roads: roads.build(), dash: dash.build(), pads: pads.build(), parks: parks.build(), pools: pools.build(), jetty: jetty.build(), boats: boats.build() };
}

/** Where the trees and palms stand in the city model. */
export function cityPlanting() {
  const r = rng(77);
  const trees: Plant[] = [];
  const palms: Plant[] = [];
  for (const b of blocks) if (b.kind === "park") for (let i = 0; i < 34; i++) {
    const x = b.x + (r() - 0.5) * (b.w - 8);
    const z = b.z + (r() - 0.5) * (b.d - 8);
    if (Math.abs(x + 42) < 18 && Math.abs(z + 119) < 13) continue;
    trees.push({ x, z, s: 1.2 + r() * 0.5 });
  }
  for (const z of roadsZ) for (let x = -CITY.halfW + 10; x < CITY.halfW; x += 22) if (!roadsX.some((rx) => Math.abs(rx - x) < 11)) trees.push({ x, z: z + ROAD / 2 + 2, s: 0.95 });
  for (let x = -365; x < 375; x += 13) palms.push({ x, z: coast(x) - 5, s: 1.05 });
  const homes = [...islandHomes, ...landmarks.filter(isIsland)];
  for (let i = 0; i < 150; i++) {
    const a = r() * 6.28;
    const k = Math.sqrt(r()) * 0.9;
    const x = ISLAND.x + Math.sin(a) * ISLAND.rx * k;
    const z = ISLAND.z + Math.cos(a) * ISLAND.rz * k;
    if (Math.abs(z - 190) < 5 || homes.some((h) => Math.abs(h.x - x) < h.w / 2 + 6 && z > h.z - h.d / 2 - 3 && z < h.z + h.d / 2 + 11)) continue;
    (r() < 0.4 ? palms : trees).push({ x, z, s: 0.95 });
  }
  return { trees, palms };
}
