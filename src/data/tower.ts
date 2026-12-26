/** Solenne Tower: dimensions shared by every 3D scene, plus unit inventory. */
export const TOWER = {
  width: 32,
  depth: 23,
  floorHeight: 3.4,
  /** Levels 1 to 3 are the podium: lobby, pool, gym. */
  podiumLevels: 3,
  levels: 32,
} as const;

export const podiumTop = TOWER.podiumLevels * TOWER.floorHeight + 1.2;
/** Y of the finished floor for a residential level. */
export const levelY = (level: number) =>
  podiumTop + (level - TOWER.podiumLevels - 1) * TOWER.floorHeight;

export type UnitStatus = "available" | "reserved" | "sold";
export type UnitLetter = "A" | "B" | "C" | "D";
export type Unit = {
  id: string;
  level: number;
  letter: UnitLetter;
  status: UnitStatus;
  bedrooms: number;
  bathrooms: number;
  area: number;
  aspect: string;
  price: number;
};

const base: Record<UnitLetter, Pick<Unit, "bedrooms" | "bathrooms" | "area" | "aspect">> = {
  A: { bedrooms: 2, bathrooms: 2, area: 170, aspect: "South-west, bay" },
  B: { bedrooms: 2, bathrooms: 2, area: 170, aspect: "South-east, bay" },
  C: { bedrooms: 1, bathrooms: 1, area: 96, aspect: "North-east, city" },
  D: { bedrooms: 3, bathrooms: 3, area: 214, aspect: "North-west, city and park" },
};

/** Deterministic so the server and client agree. Swap for real availability. */
function statusFor(level: number, i: number): UnitStatus {
  const h = Math.abs(Math.sin(level * 12.9898 + i * 78.233) * 43758.5453) % 1;
  if (h < 0.46) return "sold";
  if (h < 0.58) return "reserved";
  return "available";
}

export type Floor = { level: number; units: Unit[]; available: number };

export const floors: Floor[] = Array.from(
  { length: TOWER.levels - TOWER.podiumLevels - 1 },
  (_, k) => {
    const level = TOWER.podiumLevels + 1 + k;
    const units = (Object.keys(base) as UnitLetter[]).map((letter, i): Unit => {
      const b = base[letter];
      const bay = letter === "A" || letter === "B" ? 1.12 : 1;
      const price = Math.round((b.area * 7000 * bay * (1 + (level - 4) * 0.014)) / 5000) * 5000;
      return { id: `${level}${letter}`, level, letter, status: statusFor(level, i), price, ...b };
    });
    return { level, units, available: units.filter((u) => u.status === "available").length };
  },
);

export const getFloor = (level: number) => floors.find((f) => f.level === level);
export const statusLabel: Record<UnitStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
};
