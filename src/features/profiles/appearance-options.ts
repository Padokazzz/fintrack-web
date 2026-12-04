import type { CSSProperties } from "react";
import type { Appearance } from "./profile-data";

export const avatars = [
  { key: "grao", name: "Grão", sprite: "fintrack-colecao", position: "0% 0%", color: "#174833" },
  { key: "mare", name: "Maré", sprite: "fintrack-colecao", position: "50% 0%", color: "#133854" },
  { key: "farol", name: "Farol", sprite: "fintrack-colecao", position: "100% 0%", color: "#452949" },
  { key: "capivara", name: "Capivara", sprite: "fintrack-colecao", position: "0% 100%", color: "#705231" },
  { key: "cometa", name: "Cometa", sprite: "fintrack-colecao", position: "50% 100%", color: "#352454" },
  { key: "mandacaru", name: "Mandacaru", sprite: "fintrack-colecao", position: "100% 100%", color: "#1b5054" },
  { key: "panda", name: "Panda", sprite: "fintrack-animais", position: "0% 0%", color: "#174833" },
  { key: "panda-vermelho", name: "Panda-vermelho", sprite: "fintrack-animais", position: "50% 0%", color: "#452949" },
  { key: "raposa", name: "Raposa", sprite: "fintrack-animais", position: "100% 0%", color: "#25264d" },
  { key: "canguru", name: "Canguru", sprite: "fintrack-animais", position: "0% 100%", color: "#216059" },
  { key: "arara", name: "Arara", sprite: "fintrack-animais", position: "50% 100%", color: "#52233c" },
  { key: "lontra", name: "Lontra", sprite: "fintrack-animais", position: "100% 100%", color: "#1b5054" },
] as const;

export const palettes = [
  { key: "mata", name: "Mata", dark: "#0a3526", light: "#21785a", accent: "#a6ebc0", page: "#e8f5ed" },
  { key: "marinho", name: "Marinho", dark: "#102b47", light: "#376da5", accent: "#bbd9ff", page: "#e9f2fb" },
  { key: "terracota", name: "Terracota", dark: "#4d251e", light: "#a65338", accent: "#ffd3b3", page: "#f9eee6" },
  { key: "ameixa", name: "Ameixa", dark: "#352448", light: "#775394", accent: "#f0ccff", page: "#f3eaf8" },
  { key: "dourado", name: "Dourado", dark: "#483116", light: "#96702a", accent: "#ffe2a0", page: "#fbf3e1" },
] as const;

export const covers = [
  { key: "horizonte", name: "Horizonte", pattern: "radial-gradient(ellipse at 75% 135%, var(--cover-glow) 0 34%, transparent 35%), radial-gradient(ellipse at 94% 125%, var(--cover-glow) 0 45%, transparent 46%)" },
  { key: "atlas", name: "Atlas", pattern: "repeating-linear-gradient(90deg, var(--cover-glow) 0 1px, transparent 1px 24px), repeating-linear-gradient(0deg, var(--cover-glow) 0 1px, transparent 1px 24px)" },
  { key: "orbita", name: "Órbita", pattern: "repeating-radial-gradient(circle at 78% 52%, transparent 0 17px, var(--cover-glow) 18px 19px, transparent 20px 35px)" },
  { key: "aurora", name: "Aurora", pattern: "radial-gradient(ellipse at 25% 5%, var(--cover-glow) 0 10%, transparent 61%), radial-gradient(ellipse at 65% 100%, var(--cover-glow) 0 18%, transparent 72%)" },
  { key: "mosaico", name: "Mosaico", pattern: "repeating-conic-gradient(from 45deg, var(--cover-glow) 0% 25%, transparent 25% 50%)", size: "52px 52px, auto" },
  { key: "relevo", name: "Relevo", pattern: "repeating-radial-gradient(ellipse at 28% 118%, var(--cover-glow) 0 1px, transparent 2px 18px), repeating-radial-gradient(ellipse at 92% -15%, transparent 0 12px, var(--cover-glow) 13px 14px, transparent 15px 30px)" },
  { key: "sol", name: "Sol poente", pattern: "radial-gradient(circle at 72% 60%, var(--cover-sun) 0 21%, transparent 21.5%), linear-gradient(14deg, var(--cover-glow) 0 23%, transparent 23.5%)" },
  { key: "liso", name: "Liso", pattern: "" },
] as const;

export const defaultAppearance: Appearance = { avatarStyle: "grao", palette: "mata", cover: "horizonte" };

const hex = /^#[0-9a-f]{6}$/i;

export function profileColors(paletteKey: string, pageColor?: string | null, accentColor?: string | null) {
  const palette = palettes.find((item) => item.key === paletteKey) ?? palettes[0];
  return {
    page: pageColor && hex.test(pageColor) ? pageColor : palette.page,
    accent: accentColor && hex.test(accentColor) ? accentColor : palette.dark,
  };
}

function textColor(color: string) {
  const rgb = [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] > 0.179 ? "#000000" : "#ffffff";
}

export function profileThemeStyle({ palette, pageColor, accentColor }: Appearance): CSSProperties {
  const colors = profileColors(palette, pageColor, accentColor);
  const ink = textColor(colors.page);
  return {
    "--profile-page": colors.page,
    "--profile-ink": ink,
    "--profile-accent": colors.accent,
    "--profile-accent-ink": textColor(colors.accent),
    "--profile-surface": `color-mix(in srgb, ${colors.page}, ${ink === "#000000" ? "#ffffff" : "#000000"} 15%)`,
    "--profile-border": `color-mix(in srgb, ${colors.page}, ${ink} 24%)`,
  } as CSSProperties;
}

export function coverStyle(paletteKey: string, coverKey: string, accentColor?: string | null): CSSProperties {
  const palette = palettes.find((item) => item.key === paletteKey) ?? palettes[0];
  const cover = covers.find((item) => item.key === coverKey) ?? covers[0];
  const accent = accentColor && hex.test(accentColor) ? accentColor : palette.dark;
  const base = `linear-gradient(118deg, ${accent}, ${palette.light})`;
  return {
    "--cover-glow": `${palette.accent}42`,
    "--cover-sun": palette.accent,
    backgroundColor: accent,
    backgroundImage: cover.pattern ? `${cover.pattern}, ${base}` : base,
    backgroundSize: "size" in cover ? cover.size : undefined,
  } as CSSProperties;
}
