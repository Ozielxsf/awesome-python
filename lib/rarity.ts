export const RARITIES = ["common", "uncommon", "rare", "epic", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

export const RARITY_POINTS: Record<Rarity, number> = {
  common: 10,
  uncommon: 25,
  rare: 75,
  epic: 200,
  legendary: 500,
};

/** Display names. Stored values stay the same; labels speak car culture. */
export const RARITY_LABEL: Record<Rarity, string> = {
  common: "Street",
  uncommon: "Enthusiast",
  rare: "Rare",
  epic: "Exotic",
  legendary: "Grail",
};

export type Spot = {
  id: string;
  make: string;
  model: string;
  year_range: string;
  body_style: string;
  rarity: Rarity;
  points: number;
  confidence: "high" | "medium" | "low";
  fun_fact: string;
  thumbnail: string;
  created_at: string;
};

export type Me = {
  id: string;
  nickname: string;
  points: number;
  spot_count: number;
  attempts_today: number;
  build_count: number;
};

export type LeaderRow = { nickname: string; points: number; spot_count: number };
