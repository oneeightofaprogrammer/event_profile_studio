import type {
  DirectionOverrideMode,
  EventPalette,
  PaletteKey,
  ParsedEventProfile,
  TextDirection,
} from '../types/eventProfile';
import { isValidHexColor, normalizeHex } from './colorUtils';

/**
 * Applies optional UI palette overrides for preview/export ONLY.
 * Never mutates the source ParsedEventProfile or source JSON text.
 */
export function resolveEffectivePalette(
  profile: ParsedEventProfile,
  overrides: Partial<EventPalette>,
): { palette: EventPalette; hasOverrides: boolean } {
  const keys: PaletteKey[] = ['potential', 'requirements', 'particulars'];
  const palette: EventPalette = { ...profile.palette };
  let hasOverrides = false;

  for (const key of keys) {
    const candidate = overrides[key];
    if (candidate && isValidHexColor(candidate)) {
      const normalized = normalizeHex(candidate);
      if (normalized !== normalizeHex(profile.palette[key])) {
        palette[key] = normalized;
        hasOverrides = true;
      }
    }
  }

  return { palette, hasOverrides };
}

/**
 * Resolves effective preview/export direction without mutating the source JSON.
 */
export function resolveEffectiveDirection(
  sourceDirection: TextDirection,
  mode: DirectionOverrideMode,
): TextDirection {
  if (mode === 'ltr' || mode === 'rtl') return mode;
  return sourceDirection;
}

/**
 * Produces a new JSON string reflecting explicit palette overrides when the user
 * chooses to apply/export their overridden colors back to JSON.
 */
export function applyPaletteToJsonText(
  rawJson: Record<string, unknown>,
  palette: EventPalette,
): string {
  const existingPalette =
    typeof rawJson.palette === 'object' && rawJson.palette !== null && !Array.isArray(rawJson.palette)
      ? (rawJson.palette as Record<string, unknown>)
      : {};

  const next = {
    ...rawJson,
    palette: {
      ...existingPalette,
      potential: normalizeHex(palette.potential),
      requirements: normalizeHex(palette.requirements),
      particulars: normalizeHex(palette.particulars),
    },
  };
  return JSON.stringify(next, null, 2);
}

export function prettyPrintJson(rawText: string): { formatted: string; error?: string } {
  try {
    const parsed = JSON.parse(rawText);
    return { formatted: JSON.stringify(parsed, null, 2) };
  } catch (err) {
    return {
      formatted: rawText,
      error: err instanceof Error ? err.message : 'Unable to format invalid JSON.',
    };
  }
}

export interface JsonToken {
  type: 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punct' | 'plain';
  value: string;
}

const JSON_TOKEN_RE =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}\[\],:])/g;

/**
 * Lightweight, safe JSON tokenizer for syntax-highlighted display overlay.
 * Outputs React nodes (never innerHTML / raw HTML).
 */
export function tokenizeJson(source: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let lastIndex = 0;
  JSON_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = JSON_TOKEN_RE.exec(source)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'plain', value: source.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (/^"/.test(raw)) {
      if (/:$/.test(raw)) {
        const colonIdx = raw.lastIndexOf(':');
        tokens.push({ type: 'key', value: raw.slice(0, colonIdx) });
        tokens.push({ type: 'punct', value: raw.slice(colonIdx) });
      } else {
        tokens.push({ type: 'string', value: raw });
      }
    } else if (raw === 'true' || raw === 'false') {
      tokens.push({ type: 'boolean', value: raw });
    } else if (raw === 'null') {
      tokens.push({ type: 'null', value: raw });
    } else if (/^[{}\[\],:]$/.test(raw)) {
      tokens.push({ type: 'punct', value: raw });
    } else {
      tokens.push({ type: 'number', value: raw });
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < source.length) {
    tokens.push({ type: 'plain', value: source.slice(lastIndex) });
  }

  return tokens;
}
