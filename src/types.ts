export type DogAction = "idle" | "sit" | "stand" | "shake" | "bark" | "backflip" | "spin" | "sleep" | "fail" | "laser";

export interface Trick {
  id: string;
  name: string;
  description: string;
  comprehension: number; // 0 to 100
  isCustom: boolean;
  sequence: DogAction[];
  dialogue?: string;
}

export interface DogStats {
  bondLevel: number; // 0 to 100
  trainingPoints: number;
  treatsCount: number;
  premiumTreatsCount?: number;
  superTreatsCount?: number;
  customTricksCount: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "coach";
  text: string;
  timestamp: Date;
}

export interface DogDesign {
  id: string; // "classic" | "crimson" | "gold" | "emerald" | "plasma" | "vaporwave"
  name: string;
  primaryColor: string; // e.g. "#475569" (starting color stop for cyberMetal)
  secondaryColor: string; // e.g. "#64748b" (middle color stop)
  darkColor: string; // e.g. "#334155" (end color stop)
  glowColor: string; // e.g. "#0284c7"
  glowColorHex: string; // e.g. "#38bdf8"
  eyeShape: "circle" | "line" | "cross" | "star" | "glow";
  accessory: "none" | "goggles" | "halo" | "ribbon" | "horns" | "crown";
}

