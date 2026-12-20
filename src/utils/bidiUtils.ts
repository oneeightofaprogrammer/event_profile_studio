import type { TextDirection } from '../types/eventProfile';

const RTL_LANG_PREFIXES = ['fa', 'ar', 'ur', 'he', 'ps', 'ku', 'sd', 'yi', 'ckb', 'prs'];
const RTL_SCRIPT_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LTR_SCRIPT_RE = /[A-Za-z]/;

// Unicode directional isolate controls (preferred over deprecated LRE/PDF)
export const LRI = '\u2066';
export const RLI = '\u2067';
export const FSI = '\u2068';
export const PDI = '\u2069';

export function hasRtlScript(text: string): boolean {
  return RTL_SCRIPT_RE.test(text);
}

export function hasLtrScript(text: string): boolean {
  return LTR_SCRIPT_RE.test(text);
}

export function inferDirectionFromLanguage(language?: string): TextDirection | null {
  if (!language || typeof language !== 'string') return null;
  const normalized = language.trim().toLowerCase().split(/[-_]/)[0];
  if (!normalized) return null;
  if (RTL_LANG_PREFIXES.includes(normalized)) return 'rtl';
  return 'ltr';
}

export function inferDirectionFromText(text?: string): TextDirection {
  if (!text) return 'ltr';
  const rtlMatches = text.match(/[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g);
  const ltrMatches = text.match(/[A-Za-z]/g);
  const rtlCount = rtlMatches ? rtlMatches.length : 0;
  const ltrCount = ltrMatches ? ltrMatches.length : 0;
  if (rtlCount > 0 && rtlCount >= ltrCount) return 'rtl';
  return 'ltr';
}

/**
 * Resolves effective direction without EVER overriding an explicit direction.
 */
export function resolveDirection(
  explicitDirection: TextDirection | undefined,
  language?: string,
  fallbackDirection: TextDirection = 'ltr',
  sampleText?: string,
): TextDirection {
  if (explicitDirection === 'ltr' || explicitDirection === 'rtl') {
    return explicitDirection;
  }
  const byLang = inferDirectionFromLanguage(language);
  if (byLang) return byLang;
  if (sampleText && hasRtlScript(sampleText)) return 'rtl';
  return fallbackDirection;
}

export interface BidiSegment {
  text: string;
  isolateDir?: 'ltr' | 'rtl';
}

/**
 * Matches URLs, emails, ISO dates, numeric/currency/percentage tokens, or Latin runs
 * inside RTL prose so they can be wrapped in directional isolates without reordering
 * surrounding Persian punctuation or parentheses.
 */
const LTR_TOKEN_RE =
  /(https?:\/\/[^\s)»>]+|www\.[^\s)»>]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|[$€£¥]\s?[\d,]+(?:\.\d+)?(?:\s?[A-Za-z]{2,4})?|[+\-−]?\d[\d,.\u066C\u066B]*(?:\s?[°]?(?:[A-Za-z²³µ/]+|\([A-Za-z]\)))?(?:\s?[×x–—-]\s?\d[\d,.\u066C\u066B]*(?:\s?[°]?(?:[A-Za-z²³µ/]+))?)*\s?(?:%|٪|USD|EUR|GBP|IRR|IRT|dB\(A\))?|[A-Za-z][A-Za-z0-9&+./'’<>=-]*(?:\s+[A-Za-z0-9&+./'’<>=-]+)*)/g;

const RTL_RUN_RE =
  /([\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g;

/**
 * Splits text into safe segments for React <bdi> isolation.
 * Never reverses strings or alters characters.
 */
export function splitBidiSegments(text: string, containerDir: TextDirection): BidiSegment[] {
  if (!text) return [];
  // Pure LTR text inside an RTL container (e.g. "Brand & Design <2027>") should stay a single
  // intact LTR isolate so brackets, quotes, and hyphens never mirror or jump around.
  if (containerDir === 'rtl' && !hasRtlScript(text)) {
    return [{ text, isolateDir: 'ltr' }];
  }
  if (containerDir === 'ltr' && !hasRtlScript(text)) {
    return [{ text }];
  }

  const regex = containerDir === 'rtl' ? LTR_TOKEN_RE : RTL_RUN_RE;
  regex.lastIndex = 0;

  const segments: BidiSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const rawToken = match[0];
    if (!rawToken) continue;
    const token = rawToken.trimEnd();
    if (!token) continue;
    // Avoid isolating bare spaces or pure punctuation
    if (!/[A-Za-z0-9\u06F0-\u06F9\u0660-\u0669\u0590-\u05FF\u0600-\u06FF]/.test(token)) {
      continue;
    }
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index) });
    }
    segments.push({
      text: token,
      isolateDir: containerDir === 'rtl' ? 'ltr' : 'rtl',
    });
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ text }];
}

/**
 * Inserts Unicode isolate characters (LRI/RLI ... PDI) for SVG <text> and Canvas2D fillText.
 * Keeps original characters intact without reversing anything.
 */
export function isolateBidiPlainText(text: string, containerDir: TextDirection): string {
  if (!text) return '';
  if (containerDir === 'rtl' && !hasLtrScript(text) && !/\d|https?:|[$€£]/.test(text)) {
    return text;
  }
  if (containerDir === 'ltr' && !hasRtlScript(text)) {
    return text;
  }
  const segments = splitBidiSegments(text, containerDir);
  return segments
    .map((seg) => {
      if (seg.isolateDir === 'ltr') return `${LRI}${seg.text}${PDI}`;
      if (seg.isolateDir === 'rtl') return `${RLI}${seg.text}${PDI}`;
      return seg.text;
    })
    .join('');
}

export function getFontFamilyForDirection(dir: TextDirection): string {
  return dir === 'rtl'
    ? '"Vazirmatn", "Inter", "Noto Sans Arabic", Tahoma, "Helvetica Neue", Arial, sans-serif'
    : '"Inter", "Vazirmatn", "Helvetica Neue", Arial, "Noto Sans Arabic", Tahoma, sans-serif';
}

export function slugifyFilename(title: string, fallback = 'event-profile'): string {
  if (!title || !title.trim()) return fallback;
  const cleaned = title
    .trim()
    .toLowerCase()
    // Keep Latin, digits, Persian/Arabic letters, replace other runs with hyphens
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || fallback;
}

export function formatScore(score: number): string {
  if (!Number.isFinite(score)) return '';
  return Number.isInteger(score) ? String(score) : String(Number(score.toFixed(2)));
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
