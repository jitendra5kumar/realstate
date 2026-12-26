export const categories = ["Apartments", "Villas", "Penthouses", "Commercial"] as const;
export type Category = (typeof categories)[number];

export type Property = {
  slug: string;
  name: string;
  category: Category;
  district: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  /** Internal area in square metres. */
  area: number;
  images: { src: string; alt: string }[];
  summary: string;
  description: string;
  features: string[];
};

const img = (id: string, alt: string) => ({ src: `/images/${id}.webp`, alt });

/** Sample inventory. Replace with the client's real listings. */
export const properties: Property[] = [
  {
    slug: "solenne-tower-residences",
    name: "Solenne Tower Residences",
    category: "Apartments",
    district: "Harbour Promenade",
    price: 1480000,
    bedrooms: 2,
    bathrooms: 2,
    area: 170,
    images: [
      img("residence-1", "Low sofa and timber coffee table beneath a long clerestory window"),
      img("residence-1b", "Bedroom with layered linen and trailing plants"),
      img("residence-1c", "Entry console with round mirror and woven pendant"),
    ],
    summary: "Corner homes in the flagship tower, each wrapped by its own curved terrace.",
    description:
      "Two-bedroom homes set around a full-width living room that opens to the bay. Terraces deepen and narrow as the tower rises, so no two floors share quite the same outline.",
    features: ["Wraparound terrace", "Full-height glazing", "Marble kitchen island", "Two parking bays"],
  },
  {
    slug: "marina-row",
    name: "Marina Row",
    category: "Apartments",
    district: "Marina Quarter",
    price: 890000,
    bedrooms: 2,
    bathrooms: 1,
    area: 112,
    images: [
      img("residence-2", "Living room with woven pendants, pale curtains and a round marble table"),
      img("residence-2b", "Sectional sofa and timber coffee table in a bright sitting room"),
      img("residence-2c", "Dining table with green velvet chairs under a round mirror"),
    ],
    summary: "Mid-rise apartments a short walk from the moorings.",
    description:
      "Nine storeys of stone-framed apartments between the marina and the central park. Living rooms face west for the evening light.",
    features: ["West-facing living rooms", "Residents' garden", "Bicycle store", "Concierge"],
  },
  {
    slug: "linden-court",
    name: "Linden Court",
    category: "Apartments",
    district: "Park District",
    price: 640000,
    bedrooms: 1,
    bathrooms: 1,
    area: 78,
    images: [
      img("residence-3", "Sitting room with a grey sofa and large monochrome painting"),
      img("residence-3b", "Bright bedroom with an upholstered headboard"),
      img("residence-3c", "Kitchen with dark cabinetry and open timber shelving"),
    ],
    summary: "One-bedroom homes overlooking the central park.",
    description:
      "Compact, carefully planned apartments with the park across the street. Every home has a balcony deep enough for a table and two chairs.",
    features: ["Park outlook", "Private balcony", "Integrated storage", "Shared workspace"],
  },
  {
    slug: "villa-corallo",
    name: "Villa Corallo",
    category: "Villas",
    district: "Lagoon Island",
    price: 5200000,
    bedrooms: 5,
    bathrooms: 6,
    area: 620,
    images: [
      img("villa-1", "White villa with timber soffits reflected in a long pool"),
      img("villa-1b", "Double-height living room with a stone fireplace"),
      img("villa-1c", "Sitting room with arched steel windows"),
    ],
    summary: "Two storeys of pale stone and warm timber around a lap pool.",
    description:
      "The largest plot on Lagoon Island. A covered terrace links the double-height living room to the pool, and the upper floor cantilevers over it for shade.",
    features: ["18 m lap pool", "Double-height living room", "Private jetty", "Staff suite"],
  },
  {
    slug: "villa-bianca",
    name: "Villa Bianca",
    category: "Villas",
    district: "Lagoon Island",
    price: 3950000,
    bedrooms: 4,
    bathrooms: 4,
    area: 440,
    images: [
      img("villa-2", "White cubic villa behind a bright blue swimming pool"),
      img("villa-2b", "Quiet bedroom with grey linen and folding doors"),
      img("villa-2c", "Open sitting room leading to the kitchen"),
    ],
    summary: "Stacked white volumes with a roof terrace facing the open water.",
    description:
      "A family villa arranged over two floors and a roof terrace. Bedrooms open to the garden side, away from the promenade.",
    features: ["Roof terrace", "Heated pool", "Garden bedrooms", "Two-car garage"],
  },
  {
    slug: "villa-eucalia",
    name: "Villa Eucalia",
    category: "Villas",
    district: "Lagoon Island",
    price: 4400000,
    bedrooms: 4,
    bathrooms: 5,
    area: 510,
    images: [
      img("villa-3", "Timber and black metal villa glowing at dusk under a large tree"),
      img("villa-3b", "The same villa by day across a green lawn"),
      img("villa-3c", "Open-plan living room with a floating timber stair"),
    ],
    summary: "Dark timber and glass, planned around a mature tree.",
    description:
      "Set back from the water behind planting, with a ground floor that opens completely on two sides. The upper level is screened with vertical blades.",
    features: ["Screened upper floor", "Mature garden", "Outdoor kitchen", "Home office"],
  },
  {
    slug: "solenne-sky-penthouse",
    name: "Solenne Sky Penthouse",
    category: "Penthouses",
    district: "Harbour Promenade",
    price: 9800000,
    bedrooms: 4,
    bathrooms: 5,
    area: 580,
    images: [
      img("penthouse-1", "Open living room with pale sofa, fireplace and timber wall"),
      img("penthouse-1b", "Dining table beside sliding timber screens"),
      img("penthouse-1c", "White kitchen island with timber stools"),
    ],
    summary: "The full top floor of Solenne Tower, with a private roof pool.",
    description:
      "One home on level 32, reached by its own lift. Living spaces look out in every direction and a stair leads up to the roof pool.",
    features: ["Private roof pool", "Dedicated lift", "360° outlook", "Four parking bays"],
  },
  {
    slug: "meridian-penthouse",
    name: "Meridian Penthouse",
    category: "Penthouses",
    district: "Marina Quarter",
    price: 4250000,
    bedrooms: 3,
    bathrooms: 3,
    area: 310,
    images: [
      img("penthouse-2", "Wide bedroom suite with corner glazing and a glass-walled bathroom"),
      img("penthouse-2b", "Dark stone bathroom with a freestanding tub"),
      img("penthouse-2c", "Pale living room with tall windows"),
    ],
    summary: "A stepped crown with a terrace on three sides.",
    description:
      "The top two floors of Meridian step back to make room for deep terraces. The main suite takes the whole marina-facing corner.",
    features: ["Three-sided terrace", "Corner main suite", "Fireplace", "Wine room"],
  },
  {
    slug: "atrium-penthouse",
    name: "Atrium Penthouse",
    category: "Penthouses",
    district: "Park District",
    price: 3600000,
    bedrooms: 3,
    bathrooms: 3,
    area: 265,
    images: [
      img("penthouse-3", "Bedroom with a channelled headboard against a charcoal wall"),
      img("penthouse-3b", "Sunlit sitting room with leather sofa and tall plants"),
      img("penthouse-3c", "Kitchen with black pendants and a marble island"),
    ],
    summary: "A quiet top-floor home above the treeline.",
    description:
      "Rooms are gathered around a planted, glass-roofed atrium that brings daylight into the centre of the plan.",
    features: ["Planted atrium", "Park outlook", "Dressing room", "Library"],
  },
  {
    slug: "harbour-exchange",
    name: "Harbour Exchange",
    category: "Commercial",
    district: "Business Quarter",
    price: 7600000,
    bedrooms: 0,
    bathrooms: 8,
    area: 1240,
    images: [
      img("commercial-1", "Boardroom with a long table and full-width windows"),
      img("commercial-1b", "Dark glass office towers seen from the street"),
    ],
    summary: "Full office floors in the tallest building of the business quarter.",
    description:
      "Column-free floorplates with three-metre ceilings, available whole or in halves. The lobby connects directly to the tram stop.",
    features: ["Column-free floors", "Raised access flooring", "Direct tram access", "Conference centre"],
  },
  {
    slug: "foundry-works",
    name: "Foundry Works",
    category: "Commercial",
    district: "Business Quarter",
    price: 2900000,
    bedrooms: 0,
    bathrooms: 4,
    area: 560,
    images: [
      img("commercial-2", "Loft meeting space with steel windows and a long table"),
      img("commercial-2b", "Dark-walled studio with a polished concrete floor"),
    ],
    summary: "Loft-style studios with steel windows and exposed structure.",
    description:
      "Low-rise workspace for studios and small headquarters, with generous ceiling heights and a shared courtyard.",
    features: ["Exposed structure", "Shared courtyard", "Goods lift", "End-of-trip facilities"],
  },
  {
    slug: "promenade-pavilion",
    name: "Promenade Pavilion",
    category: "Commercial",
    district: "Marina Quarter",
    price: 1950000,
    bedrooms: 0,
    bathrooms: 2,
    area: 340,
    images: [
      img("commercial-3", "Bright glazed workspace with planting and green chairs"),
      img("commercial-3b", "Corridor of black-framed glass meeting rooms"),
    ],
    summary: "Ground-floor retail and hospitality on the water's edge.",
    description:
      "A glazed pavilion with outdoor seating rights along the promenade, suited to a restaurant, gallery or showroom.",
    features: ["Promenade frontage", "Outdoor seating", "Kitchen extract", "Evening trading"],
  },
];

export const getProperty = (slug: string) => properties.find((p) => p.slug === slug);
