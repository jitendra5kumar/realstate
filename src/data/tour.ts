/** Viewpoints for the walkthrough, in plan coordinates (metres). */
export type V3 = [number, number, number];
export type TourStop = {
  id: string;
  label: string;
  note: string;
  eye: V3;
  look: V3;
  /** Doorways walked through on the way back to the hall. */
  route: V3[];
};

const westHall: V3 = [4.05, 1.62, 2.55];
const westGate: V3 = [5.6, 1.62, 2.6];
const eastHall: V3 = [12.95, 1.62, 2.6];
const eastGate: V3 = [11.2, 1.62, 3.75];

export const HUB: V3 = [6.1, 1.62, 3.9];

export const tourStops: TourStop[] = [
  { id: "living", label: "Living room", note: "7.4 m wide, with full-height glazing to the bay", eye: [5.5, 1.62, 4.75], look: [9.3, 1.1, 8.7], route: [] },
  { id: "kitchen", label: "Kitchen", note: "Walnut joinery and a honed marble island", eye: [6, 1.62, 5.6], look: [9.6, 1.05, 1.2], route: [] },
  { id: "bedroom", label: "Main bedroom", note: "Two aspects, fitted wardrobes, adjoining bathroom", eye: [0.75, 1.62, 5.25], look: [3.6, 0.75, 8.1], route: [[4.02, 1.62, 4.7], westHall, westGate] },
  { id: "bathroom", label: "Main bathroom", note: "Freestanding bath and a walk-in shower", eye: [2.95, 1.62, 3.3], look: [1.1, 0.85, 0.9], route: [[3.2, 1.62, 2.55], westHall, westGate] },
  { id: "bedroom-2", label: "Second bedroom", note: "East-facing, for the morning light", eye: [16.35, 1.62, 5.45], look: [13.5, 0.75, 8.1], route: [[12.97, 1.62, 4.8], eastHall, eastGate] },
  { id: "bathroom-2", label: "Second bathroom", note: "Terrazzo floor and a full-width shower", eye: [14.15, 1.62, 3.55], look: [15.9, 0.95, 0.9], route: [[13.8, 1.62, 2.55], eastHall, eastGate] },
  { id: "terrace", label: "Terrace", note: "2.4 m deep, across the full width of the home", eye: [5.4, 1.65, 11.35], look: [10.2, 1.25, 14.2], route: [[6.4, 1.62, 9.4]] },
];
