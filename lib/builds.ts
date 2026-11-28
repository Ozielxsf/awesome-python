export const MOD_CATEGORIES = [
  "Engine",
  "Forced Induction",
  "Exhaust",
  "Drivetrain",
  "Suspension",
  "Brakes",
  "Wheels & Tires",
  "Aero & Exterior",
  "Paint & Wrap",
  "Interior",
  "Audio & Tech",
  "Tuning",
  "Other",
] as const;
export type ModCategory = (typeof MOD_CATEGORIES)[number];

/** Short diagnostic-style codes shown on the build sheet, e.g. ENG-01. */
export const MOD_CODE: Record<ModCategory, string> = {
  Engine: "ENG",
  "Forced Induction": "FI",
  Exhaust: "EXH",
  Drivetrain: "DRV",
  Suspension: "SUS",
  Brakes: "BRK",
  "Wheels & Tires": "WHL",
  "Aero & Exterior": "AERO",
  "Paint & Wrap": "PNT",
  Interior: "INT",
  "Audio & Tech": "AV",
  Tuning: "ECU",
  Other: "OTH",
};

export type Mod = { category: ModCategory; part: string; note: string };

export type BuildSummary = {
  id: string;
  title: string;
  year: number | null;
  make: string;
  model: string;
  power: string;
  cover_thumb: string;
  owner: string;
  mod_count: number;
  respect_count: number;
  is_mine: boolean;
};

export type Build = {
  id: string;
  title: string;
  year: number | null;
  make: string;
  model: string;
  power: string;
  story: string;
  mods: Mod[];
  owner: string;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
  respect_count: number;
  respected: boolean;
  photos: { id: string; data: string }[];
};

export const LIMITS = {
  photos: 6,
  mods: 40,
  title: 60,
  make: 40,
  model: 60,
  power: 40,
  story: 1500,
  part: 60,
  note: 120,
};

export const carLine = (b: { year: number | null; make: string; model: string }) =>
  [b.year, b.make, b.model].filter(Boolean).join(" ");
