export const fonts = ["Inter", "JetBrains Mono", "Fira Code", "Roboto"] as const;
export const accents = {
  Violet: "124 58 237",
  Emerald: "4 120 87",
  Rose: "190 24 93",
  Cyan: "14 116 144",
  Amber: "180 83 9",
};
export const sizes = ["Small", "Default (14px)", "Medium", "Large"];
export interface Appearance {
  avatar: number;
  theme: "dark" | "light";
  accent: keyof typeof accents;
  font: typeof fonts[number];
  size: number;
  compact: boolean;
  badges: boolean;
  contrast: boolean;
}

export const defaults: Appearance = {
  avatar: 0, theme: "dark", accent: "Violet", font: "Inter",
  size: 1, compact: false, badges: true, contrast: false,
};

export const avatars = ["Key keeper", "Shield guardian", "Cat headphones", "Detective", "Bunny headphones", "Star mage"];
