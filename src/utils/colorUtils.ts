export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export const NEUTRAL_PREVIEW_FALLBACK = '#5A6778';
export const DARK_NEUTRAL_INK = '#202833';
export const DEEP_NAVY_INK = '#172A46';

const HEX6_RE = /^#[0-9a-fA-F]{6}$/;
const HEX8_RE = /^#[0-9a-fA-F]{8}$/;

export function isValidHexColor(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return HEX6_RE.test(trimmed) || HEX8_RE.test(trimmed);
}

export function normalizeHex(value: string): string {
  return value.trim().toUpperCase();
}

export function parseHexColor(hex: string): RgbaColor | null {
  if (!isValidHexColor(hex)) return null;
  const clean = hex.trim().slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

export function rgbaString(hex: string, alphaOverride?: number): string {
  const parsed = parseHexColor(hex);
  if (!parsed) return `rgba(90, 103, 120, ${alphaOverride ?? 1})`;
  const a = alphaOverride !== undefined ? Math.max(0, Math.min(1, alphaOverride * parsed.a)) : parsed.a;
  return `rgba(${parsed.r}, ${parsed.g}, ${parsed.b}, ${Number(a.toFixed(3))})`;
}

/**
 * Blend base color over white (#FFFFFF) strictly for soft surface tints in the UI.
 * Never alters the base color itself.
 */
export function mixWithWhite(hex: string, weightOfBase: number): string {
  const parsed = parseHexColor(hex);
  if (!parsed) return '#F2F5F8';
  const w = Math.max(0, Math.min(1, weightOfBase)) * parsed.a;
  const r = Math.round(parsed.r * w + 255 * (1 - w));
  const g = Math.round(parsed.g * w + 255 * (1 - w));
  const b = Math.round(parsed.b * w + 255 * (1 - w));
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0').toUpperCase();
}

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * WCAG relative luminance, composited over white when alpha < 1.
 */
export function relativeLuminance(hex: string): number {
  const parsed = parseHexColor(hex);
  if (!parsed) return 0.5;
  const r = parsed.r * parsed.a + 255 * (1 - parsed.a);
  const g = parsed.g * parsed.a + 255 * (1 - parsed.a);
  const b = parsed.b * parsed.a + 255 * (1 - parsed.a);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns the supplied color for text if it meets the threshold against white;
 * otherwise falls back to a dark neutral ink while preserving the supplied color for accents.
 */
export function getAccessibleTextColor(hex: string, minContrast = 3.2): {
  color: string;
  usedNeutralFallback: boolean;
  ratioAgainstWhite: number;
} {
  const ratio = contrastRatio(hex, '#FFFFFF');
  if (ratio >= minContrast) {
    return {
      color: normalizeHex(hex),
      usedNeutralFallback: false,
      ratioAgainstWhite: Number(ratio.toFixed(2)),
    };
  }
  return {
    color: DARK_NEUTRAL_INK,
    usedNeutralFallback: true,
    ratioAgainstWhite: Number(ratio.toFixed(2)),
  };
}
