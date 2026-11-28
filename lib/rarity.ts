export const RARITIES = ["common", "uncommon", "rare", "epic", "legendary"] as const;
export type Rarity = (typeof RARITIES)[number];

export const RARITY_POINTS: Record<Rarity, number> = {
  common: 10,
  uncommon: 25,
  rare: 75,
  epic: 200,
  legendary: 500,
};

export const RARITY_LABEL: Record<Rarity, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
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
};

export type LeaderRow = { nickname: string; points: number; spot_count: number };
