/** Sample project facts. Replace with the client's approved figures. */
import { coast } from "./city";
export const projectFacts = [
  { label: "Homes in the tower", value: "113" },
  { label: "Levels", value: "32" },
  { label: "Waterfront", value: "1.2 km" },
  { label: "Planned handover", value: "Q4 2028" },
];

export const amenities = [
  { title: "Horizon pool", text: "A 25-metre pool on the podium roof, heated through winter and facing the bay.", image: "/images/pool.webp", alt: "Outdoor pool reflecting warm terrace lights at dusk" },
  { title: "Training rooms", text: "Free weights, reformer studio and a recovery suite, open from five in the morning.", image: "/images/gym.webp", alt: "Rack of dumbbells in a bright training room" },
  { title: "Bathhouse", text: "Steam, sauna, cold plunge and two treatment rooms on level two.", image: "/images/spa.webp", alt: "Rolled towel, white bottle and pink tulips" },
];

export const services = ["24-hour concierge", "Residents' library", "Children's garden", "Private cinema", "Guest suites", "EV charging in every bay"];

export const timeline = [
  { stage: "Groundworks and marine piling", when: "Completed March 2026", progress: 100 },
  { stage: "Podium structure", when: "Completed October 2026", progress: 100 },
  { stage: "Tower structure", when: "Level 14 of 32", progress: 44 },
  { stage: "Façade and terraces", when: "Starts April 2027", progress: 0 },
  { stage: "Interiors and landscape", when: "Starts January 2028", progress: 0 },
];

/** Along the harbour promenade, just inside the quay, to the last ferry jetty. */
function promenade(): [number, number][] {
  const pts: [number, number][] = [[46, 60]];
  for (let x = 46; x >= -226; x -= 17) pts.push([x, +(coast(x) - 7).toFixed(1)]);
  pts.push([-226, +(coast(-226) - 7).toFixed(1)], [-226, +(coast(-226) + 40).toFixed(1)]);
  return pts;
}

export type TravelMode = "walk" | "tram" | "drive";
/**
 * Journeys from the Solenne Tower lobby, drawn on the 3D location model.
 * Route points are plan coordinates in metres (x east, z south) from data/city.
 * `off` marks a route that leaves the model; its arrow points beyond the edge.
 */
export const travel: { place: string; time: string; mode: TravelMode; route: [number, number][]; off?: boolean }[] = [
  { place: "Marina and ferry pier", time: "4 min walk", mode: "walk", route: promenade() },
  { place: "Central park", time: "6 min walk", mode: "walk", route: [[46, 60], [2, 60], [2, -45], [-30, -45]] },
  { place: "Business Quarter tram", time: "9 min walk", mode: "tram", route: [[46, 60], [90, 60], [90, -150]] },
  { place: "International school", time: "8 min drive", mode: "drive", route: [[46, 60], [2, 60], [2, -82], [-174, -82], [-174, -262]], off: true },
  { place: "Airport", time: "25 min drive", mode: "drive", route: [[46, 60], [90, 60], [90, -82], [392, -82]], off: true },
];

export const paymentPlan = [
  { step: "Reservation", share: 10 },
  { step: "During construction", share: 40 },
  { step: "On handover", share: 50 },
];
