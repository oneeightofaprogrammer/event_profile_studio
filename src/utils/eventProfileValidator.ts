import type {
  EventPalette,
  KeyValueItem,
  ListEntry,
  PaletteKey,
  ParsedEventProfile,
  ParticularsSection,
  RadarChartData,
  RadarDimension,
  RichContentBlock,
  TextDirection,
  ValidationIssue,
  ValidationResult,
} from '../types/eventProfile';
import {
  contrastRatio,
  isValidHexColor,
  NEUTRAL_PREVIEW_FALLBACK,
  normalizeHex,
} from './colorUtils';
import { resolveDirection } from './bidiUtils';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNonEmptyString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function asTextValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function estimateJsonLineNumber(rawText: string, path: string): number | undefined {
  if (!rawText) return undefined;
  const segments = path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .filter(Boolean);
  if (segments.length === 0) return 1;

  const lines = rawText.split('\n');
  let startIdx = 0;

  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    if (/^\d+$/.test(seg)) {
      continue;
    }
    const escaped = seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const keyRe = new RegExp(`"${escaped}"\\s*:`);
    let found = -1;
    for (let i = startIdx; i < lines.length; i++) {
      if (keyRe.test(lines[i])) {
        found = i;
        break;
      }
    }
    if (found !== -1) {
      startIdx = found;
    }
  }
  return startIdx + 1;
}

function parseJsonSyntaxErrorLine(rawText: string, message: string): number | undefined {
  const lineMatch = /line\s+(\d+)/i.exec(message);
  if (lineMatch) return parseInt(lineMatch[1], 10);
  const posMatch = /position\s+(\d+)/i.exec(message);
  if (posMatch) {
    const pos = parseInt(posMatch[1], 10);
    return rawText.slice(0, pos).split('\n').length;
  }
  return undefined;
}

function parseDirection(
  rawDir: unknown,
  path: string,
  issues: ValidationIssue[],
  rawText: string,
): TextDirection | undefined {
  if (rawDir === undefined || rawDir === null || rawDir === '') return undefined;
  if (typeof rawDir === 'string') {
    const lower = rawDir.trim().toLowerCase();
    if (lower === 'ltr' || lower === 'rtl') return lower;
  }
  issues.push({
    severity: 'error',
    path,
    code: 'INVALID_DIRECTION',
    message: `Direction must be "ltr" or "rtl".`,
    line: estimateJsonLineNumber(rawText, path),
  });
  return undefined;
}

function validatePaletteKey(
  rawPalette: Record<string, unknown> | null,
  key: PaletteKey,
  allowFallback: boolean,
  issues: ValidationIssue[],
  rawText: string,
): { color: string; fallbackUsed: boolean } {
  const path = `palette.${key}`;
  const rawValue = rawPalette ? rawPalette[key] : undefined;

  if (rawValue === undefined || rawValue === null || (typeof rawValue === 'string' && !rawValue.trim())) {
    issues.push({
      severity: 'error',
      path,
      code: 'MISSING_PALETTE_COLOR',
      message: `Missing required palette color "${key}". Supply a HEX value such as #RRGGBB.`,
      line: estimateJsonLineNumber(rawText, rawPalette ? 'palette' : ''),
    });
    return { color: NEUTRAL_PREVIEW_FALLBACK, fallbackUsed: true };
  }

  if (!isValidHexColor(rawValue)) {
    issues.push({
      severity: 'error',
      path,
      code: 'INVALID_HEX_COLOR',
      message: `Invalid color "${String(rawValue)}". Use #RRGGBB or #RRGGBBAA format.`,
      line: estimateJsonLineNumber(rawText, path),
    });
    return { color: allowFallback ? NEUTRAL_PREVIEW_FALLBACK : NEUTRAL_PREVIEW_FALLBACK, fallbackUsed: true };
  }

  const normalized = normalizeHex(rawValue);
  const ratio = contrastRatio(normalized, '#FFFFFF');
  if (ratio < 2.2) {
    issues.push({
      severity: 'warning',
      path,
      code: 'LOW_CONTRAST_COLOR',
      message: `Color ${normalized} is very light against white (contrast ${ratio.toFixed(1)}:1). Dark neutral ink will be used for text legibility while preserving this color for accents.`,
      line: estimateJsonLineNumber(rawText, path),
    });
  }

  return { color: normalized, fallbackUsed: false };
}

function parseChart(
  rawCharts: Record<string, unknown> | null,
  key: 'potential' | 'requirements',
  eventLang: string,
  eventDir: TextDirection,
  issues: ValidationIssue[],
  rawText: string,
): RadarChartData | null {
  const basePath = `charts.${key}`;
  const rawChart = rawCharts && isPlainObject(rawCharts[key]) ? (rawCharts[key] as Record<string, unknown>) : null;

  if (!rawChart) {
    issues.push({
      severity: 'error',
      path: basePath,
      code: 'MISSING_CHART',
      message: `Missing required chart object "${basePath}".`,
      line: estimateJsonLineNumber(rawText, 'charts'),
    });
    return null;
  }

  // Scale validation
  let scaleMin = 1;
  let scaleMax = 5;

  if (rawChart.scale_min !== undefined) {
    if (typeof rawChart.scale_min !== 'number' || !Number.isFinite(rawChart.scale_min)) {
      issues.push({
        severity: 'error',
        path: `${basePath}.scale_min`,
        code: 'INVALID_SCALE',
        message: 'scale_min must be a finite number.',
        line: estimateJsonLineNumber(rawText, `${basePath}.scale_min`),
      });
    } else {
      scaleMin = rawChart.scale_min;
    }
  }

  if (rawChart.scale_max !== undefined) {
    if (typeof rawChart.scale_max !== 'number' || !Number.isFinite(rawChart.scale_max)) {
      issues.push({
        severity: 'error',
        path: `${basePath}.scale_max`,
        code: 'INVALID_SCALE',
        message: 'scale_max must be a finite number.',
        line: estimateJsonLineNumber(rawText, `${basePath}.scale_max`),
      });
    } else {
      scaleMax = rawChart.scale_max;
    }
  }

  if (scaleMax <= scaleMin) {
    issues.push({
      severity: 'error',
      path: `${basePath}.scale_max`,
      code: 'INVALID_SCALE_RANGE',
      message: `scale_max (${scaleMax}) must be greater than scale_min (${scaleMin}).`,
      line: estimateJsonLineNumber(rawText, `${basePath}.scale_max`),
    });
    return null;
  }

  const rawDims = rawChart.dimensions;
  if (!Array.isArray(rawDims) || rawDims.length === 0) {
    issues.push({
      severity: 'error',
      path: `${basePath}.dimensions`,
      code: 'EMPTY_DIMENSIONS',
      message: `Chart "${key}" must include a non-empty "dimensions" array.`,
      line: estimateJsonLineNumber(rawText, `${basePath}.dimensions`),
    });
    return null;
  }

  if (rawDims.length < 3) {
    issues.push({
      severity: 'warning',
      path: `${basePath}.dimensions`,
      code: 'FEW_DIMENSIONS',
      message: `Chart "${key}" has ${rawDims.length} dimension(s). A radar chart normally needs at least 3 dimensions (standard Daxsara profiles use 9).`,
      line: estimateJsonLineNumber(rawText, `${basePath}.dimensions`),
    });
  } else if (rawDims.length !== 9) {
    issues.push({
      severity: 'warning',
      path: `${basePath}.dimensions`,
      code: 'NON_STANDARD_DIMENSION_COUNT',
      message: `Chart "${key}" has ${rawDims.length} dimensions instead of the standard 9. All supplied dimensions will be rendered in exact JSON order.`,
      line: estimateJsonLineNumber(rawText, `${basePath}.dimensions`),
    });
  }

  const dimensions: RadarDimension[] = [];
  rawDims.forEach((entry, idx) => {
    const dimPath = `${basePath}.dimensions[${idx}]`;
    if (!isPlainObject(entry)) {
      issues.push({
        severity: 'error',
        path: dimPath,
        code: 'INVALID_DIMENSION',
        message: 'Each dimension must be an object with "name" and numeric "score".',
        line: estimateJsonLineNumber(rawText, `${basePath}.dimensions`),
      });
      return;
    }

    const name = asNonEmptyString(entry.name);
    if (!name) {
      issues.push({
        severity: 'error',
        path: `${dimPath}.name`,
        code: 'MISSING_DIMENSION_NAME',
        message: 'Dimension "name" must be a non-empty string.',
        line: estimateJsonLineNumber(rawText, `${basePath}.dimensions`),
      });
    }

    const score = entry.score;
    if (typeof score !== 'number' || !Number.isFinite(score)) {
      issues.push({
        severity: 'error',
        path: `${dimPath}.score`,
        code: 'INVALID_SCORE_TYPE',
        message: `Dimension score must be a finite number between ${scaleMin} and ${scaleMax}.`,
        line: estimateJsonLineNumber(rawText, `${basePath}.dimensions`),
      });
    } else if (score < scaleMin || score > scaleMax) {
      issues.push({
        severity: 'error',
        path: `${dimPath}.score`,
        code: 'SCORE_OUT_OF_RANGE',
        message: `Score ${score} is outside the chart scale (${scaleMin}–${scaleMax}).`,
        line: estimateJsonLineNumber(rawText, `${basePath}.dimensions`),
      });
    }

    if (name && typeof score === 'number' && Number.isFinite(score) && score >= scaleMin && score <= scaleMax) {
      dimensions.push({
        id: asNonEmptyString(entry.id),
        name,
        score,
        level: asNonEmptyString(entry.level),
        description: asNonEmptyString(entry.description),
      });
    }
  });

  const explicitLang = asNonEmptyString(rawChart.language) ?? eventLang;
  const explicitDir = parseDirection(rawChart.direction, `${basePath}.direction`, issues, rawText);
  const direction = resolveDirection(explicitDir, explicitLang, eventDir, dimensions.map((d) => d.name).join(' '));

  const defaultTitles = {
    potential: direction === 'rtl' ? 'پتانسیل' : 'Potential',
    requirements: direction === 'rtl' ? 'الزامات عملیاتی' : 'Operational Requirements',
  };
  const defaultSubtitles = {
    potential: direction === 'rtl' ? 'آنچه رویداد می‌تواند ارائه دهد' : 'What the event can deliver',
    requirements: direction === 'rtl' ? 'آنچه رویداد به آن نیاز دارد' : 'What the event requires',
  };

  return {
    key,
    title: asNonEmptyString(rawChart.title) ?? defaultTitles[key],
    subtitle: asNonEmptyString(rawChart.subtitle) ?? defaultSubtitles[key],
    scale_min: scaleMin,
    scale_max: scaleMax,
    dimensions,
    language: explicitLang,
    direction,
  };
}

function normalizeListEntries(rawItems: unknown): ListEntry[] {
  if (!Array.isArray(rawItems)) return [];
  const result: ListEntry[] = [];
  for (const item of rawItems) {
    if (typeof item === 'string' && item.trim()) {
      result.push({ text: item });
    } else if (typeof item === 'number') {
      result.push({ text: String(item) });
    } else if (isPlainObject(item)) {
      const label = asNonEmptyString(item.label) ?? asNonEmptyString(item.title);
      const value = asTextValue(item.text ?? item.value ?? item.body);
      if (value || label) {
        result.push({ label, text: value });
      }
    }
  }
  return result;
}

function normalizeKeyValues(rawItems: unknown): KeyValueItem[] {
  if (!Array.isArray(rawItems)) return [];
  const result: KeyValueItem[] = [];
  for (const item of rawItems) {
    if (isPlainObject(item)) {
      const label = asTextValue(item.label ?? item.key ?? item.name).trim();
      const value = asTextValue(item.value ?? item.text ?? '').trim();
      if (label || value) {
        result.push({ label, value });
      }
    } else if (typeof item === 'string' && item.trim()) {
      const colonIdx = item.indexOf(':');
      if (colonIdx > 0) {
        result.push({
          label: item.slice(0, colonIdx).trim(),
          value: item.slice(colonIdx + 1).trim(),
        });
      } else {
        result.push({ label: '', value: item.trim() });
      }
    }
  }
  return result;
}

function normalizeBlock(rawBlock: unknown): RichContentBlock | null {
  if (!isPlainObject(rawBlock)) {
    if (typeof rawBlock === 'string' && rawBlock.trim()) {
      return { type: 'paragraph', text: rawBlock };
    }
    return null;
  }

  const rawType = typeof rawBlock.type === 'string' ? rawBlock.type.trim().toLowerCase() : '';

  switch (rawType) {
    case 'heading': {
      const text = asTextValue(rawBlock.text ?? rawBlock.heading ?? rawBlock.title).trim();
      if (!text) return null;
      return { type: 'heading', text, level: rawBlock.level === 2 ? 2 : 3 };
    }
    case 'paragraph': {
      const text = asTextValue(rawBlock.text ?? rawBlock.body ?? rawBlock.content).trim();
      if (!text) return null;
      return { type: 'paragraph', text };
    }
    case 'bullet_list':
    case 'bullets':
    case 'list': {
      const items = normalizeListEntries(rawBlock.items ?? rawBlock.list);
      return items.length > 0 ? { type: 'bullet_list', items } : null;
    }
    case 'numbered_list':
    case 'ordered_list': {
      const items = normalizeListEntries(rawBlock.items ?? rawBlock.list);
      return items.length > 0 ? { type: 'numbered_list', items } : null;
    }
    case 'key_value':
    case 'kv':
    case 'facts': {
      const items = normalizeKeyValues(rawBlock.items ?? rawBlock.entries ?? rawBlock.pairs);
      return items.length > 0 ? { type: 'key_value', items } : null;
    }
    case 'callout':
    case 'note': {
      const text = asTextValue(rawBlock.text ?? rawBlock.body ?? rawBlock.content).trim();
      const title = asNonEmptyString(rawBlock.title ?? rawBlock.heading);
      if (!text && !title) return null;
      const tone =
        rawBlock.tone === 'accent' || rawBlock.tone === 'note' ? rawBlock.tone : 'neutral';
      return { type: 'callout', title, text, tone };
    }
    case 'divider':
    case 'hr': {
      return { type: 'divider' };
    }
    case 'table': {
      const rawHeaders = Array.isArray(rawBlock.headers)
        ? rawBlock.headers
        : Array.isArray(rawBlock.columns)
          ? rawBlock.columns
          : [];
      const headers = rawHeaders.map((h) => asTextValue(h));
      const rawRows = Array.isArray(rawBlock.rows) ? rawBlock.rows : [];
      const rows: string[][] = rawRows
        .map((row) => {
          if (Array.isArray(row)) {
            return row.map((cell) => asTextValue(cell));
          }
          if (isPlainObject(row) && headers.length > 0) {
            return headers.map((h) => asTextValue(row[h]));
          }
          return [];
        })
        .filter((r) => r.length > 0);
      if (headers.length === 0 && rows.length === 0) return null;
      return {
        type: 'table',
        caption: asNonEmptyString(rawBlock.caption ?? rawBlock.title),
        headers,
        rows,
      };
    }
    default: {
      // Graceful fallback for untyped block-like objects
      if (rawBlock.text || rawBlock.body) {
        return { type: 'paragraph', text: asTextValue(rawBlock.text ?? rawBlock.body) };
      }
      if (Array.isArray(rawBlock.items)) {
        const kv = normalizeKeyValues(rawBlock.items);
        if (kv.length > 0 && kv.some((k) => k.label)) {
          return { type: 'key_value', items: kv };
        }
        const li = normalizeListEntries(rawBlock.items);
        if (li.length > 0) return { type: 'bullet_list', items: li };
      }
      return null;
    }
  }
}

function splitParagraphs(text: string): RichContentBlock[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({ type: 'paragraph' as const, text: p }));
}

function normalizeSection(rawSection: unknown): ParticularsSection | null {
  if (!isPlainObject(rawSection)) return null;
  const heading = asNonEmptyString(rawSection.heading ?? rawSection.title);
  const blocks: RichContentBlock[] = [];

  if (typeof rawSection.body === 'string' && rawSection.body.trim()) {
    blocks.push(...splitParagraphs(rawSection.body));
  } else if (Array.isArray(rawSection.body)) {
    for (const item of rawSection.body) {
      if (typeof item === 'string' && item.trim()) {
        blocks.push({ type: 'paragraph', text: item.trim() });
      }
    }
  }

  if (Array.isArray(rawSection.items) && rawSection.items.length > 0) {
    const first = rawSection.items[0];
    if (isPlainObject(first) && ('label' in first || 'key' in first)) {
      const kv = normalizeKeyValues(rawSection.items);
      if (kv.length > 0) blocks.push({ type: 'key_value', items: kv });
    } else {
      const li = normalizeListEntries(rawSection.items);
      if (li.length > 0) blocks.push({ type: 'bullet_list', items: li });
    }
  }

  if (Array.isArray(rawSection.bullets) && rawSection.bullets.length > 0) {
    blocks.push({ type: 'bullet_list', items: normalizeListEntries(rawSection.bullets) });
  }

  if (Array.isArray(rawSection.numbered_items) && rawSection.numbered_items.length > 0) {
    blocks.push({ type: 'numbered_list', items: normalizeListEntries(rawSection.numbered_items) });
  }

  if (isPlainObject(rawSection.table)) {
    const tableBlock = normalizeBlock({ type: 'table', ...rawSection.table });
    if (tableBlock) blocks.push(tableBlock);
  }

  if (isPlainObject(rawSection.callout)) {
    const calloutBlock = normalizeBlock({ type: 'callout', ...rawSection.callout });
    if (calloutBlock) blocks.push(calloutBlock);
  }

  if (Array.isArray(rawSection.blocks)) {
    for (const b of rawSection.blocks) {
      const normalized = normalizeBlock(b);
      if (normalized) blocks.push(normalized);
    }
  }

  if (!heading && blocks.length === 0) return null;
  return { heading, blocks };
}

const KNOWN_EVENT_KEYS = new Set([
  'title',
  'subtitle',
  'event_type',
  'language',
  'direction',
  'date',
  'duration',
  'venue',
  'location',
]);

export function validateAndParseEventProfile(
  rawText: string,
  options: { allowPaletteFallbackForPreview?: boolean } = {},
): ValidationResult {
  const issues: ValidationIssue[] = [];
  const trimmed = rawText.trim();

  if (!trimmed) {
    return {
      valid: false,
      canPreviewWithPaletteFallback: false,
      issues: [
        {
          severity: 'error',
          path: '$',
          code: 'EMPTY_INPUT',
          message: 'JSON input is empty. Paste an event profile JSON or load an example.',
          line: 1,
        },
      ],
    };
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(trimmed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error in JSON.';
    return {
      valid: false,
      canPreviewWithPaletteFallback: false,
      issues: [
        {
          severity: 'error',
          path: '$',
          code: 'JSON_SYNTAX_ERROR',
          message: msg,
          line: parseJsonSyntaxErrorLine(rawText, msg),
        },
      ],
    };
  }

  if (!isPlainObject(parsedUnknown)) {
    return {
      valid: false,
      canPreviewWithPaletteFallback: false,
      issues: [
        {
          severity: 'error',
          path: '$',
          code: 'ROOT_NOT_OBJECT',
          message: 'Root JSON value must be an object ({ ... }).',
          line: 1,
        },
      ],
    };
  }

  const root = parsedUnknown;

  // Event info
  const rawEvent = isPlainObject(root.event) ? root.event : null;
  if (!rawEvent) {
    issues.push({
      severity: 'error',
      path: 'event',
      code: 'MISSING_EVENT',
      message: 'Missing required "event" object.',
      line: 1,
    });
  }

  const eventTitle = rawEvent ? asNonEmptyString(rawEvent.title) : undefined;
  if (!eventTitle) {
    issues.push({
      severity: 'error',
      path: 'event.title',
      code: 'MISSING_EVENT_TITLE',
      message: 'event.title is required and must be a non-empty string.',
      line: estimateJsonLineNumber(rawText, 'event.title'),
    });
  }

  const eventLanguage = (rawEvent && asNonEmptyString(rawEvent.language)) ?? 'en';
  const explicitEventDir = rawEvent
    ? parseDirection(rawEvent.direction, 'event.direction', issues, rawText)
    : undefined;
  const eventDirection = resolveDirection(
    explicitEventDir,
    rawEvent ? asNonEmptyString(rawEvent.language) : undefined,
    'ltr',
    eventTitle,
  );

  const extraFields: Array<{ key: string; value: string }> = [];
  if (rawEvent) {
    for (const [k, v] of Object.entries(rawEvent)) {
      if (!KNOWN_EVENT_KEYS.has(k) && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) {
        extraFields.push({ key: k, value: String(v) });
      }
    }
  }

  // Palette validation
  const rawPalette = isPlainObject(root.palette) ? root.palette : null;
  if (!rawPalette) {
    issues.push({
      severity: 'error',
      path: 'palette',
      code: 'MISSING_PALETTE',
      message: 'Missing required "palette" object with keys: potential, requirements, particulars.',
      line: 1,
    });
  }

  const allowFallback = Boolean(options.allowPaletteFallbackForPreview);
  const potentialColor = validatePaletteKey(rawPalette, 'potential', allowFallback, issues, rawText);
  const requirementsColor = validatePaletteKey(rawPalette, 'requirements', allowFallback, issues, rawText);
  const particularsColor = validatePaletteKey(rawPalette, 'particulars', allowFallback, issues, rawText);

  const palette: EventPalette = {
    potential: potentialColor.color,
    requirements: requirementsColor.color,
    particulars: particularsColor.color,
  };

  const paletteFallbackUsed: Record<PaletteKey, boolean> = {
    potential: potentialColor.fallbackUsed,
    requirements: requirementsColor.fallbackUsed,
    particulars: particularsColor.fallbackUsed,
  };

  // Charts validation
  const rawCharts = isPlainObject(root.charts) ? root.charts : null;
  if (!rawCharts) {
    issues.push({
      severity: 'error',
      path: 'charts',
      code: 'MISSING_CHARTS',
      message: 'Missing required "charts" object containing "potential" and "requirements".',
      line: 1,
    });
  }

  const potentialChart = parseChart(rawCharts, 'potential', eventLanguage, eventDirection, issues, rawText);
  const requirementsChart = parseChart(rawCharts, 'requirements', eventLanguage, eventDirection, issues, rawText);

  // Particulars parsing (optional — never fabricates content if absent/empty)
  const rawParticulars = isPlainObject(root.particulars) ? root.particulars : null;
  const particularsLang = (rawParticulars && asNonEmptyString(rawParticulars.language)) ?? eventLanguage;
  const explicitPartDir = rawParticulars
    ? parseDirection(rawParticulars.direction, 'particulars.direction', issues, rawText)
    : undefined;
  const samplePartText = rawParticulars ? JSON.stringify(rawParticulars).slice(0, 400) : '';
  const particularsDirection = resolveDirection(
    explicitPartDir,
    rawParticulars ? asNonEmptyString(rawParticulars.language) : undefined,
    eventDirection,
    samplePartText,
  );

  const sections: ParticularsSection[] = [];
  if (rawParticulars) {
    if (Array.isArray(rawParticulars.sections)) {
      for (const s of rawParticulars.sections) {
        const normalized = normalizeSection(s);
        if (normalized) sections.push(normalized);
      }
    }
    if (Array.isArray(rawParticulars.blocks) && rawParticulars.blocks.length > 0) {
      const topBlocks: RichContentBlock[] = [];
      for (const b of rawParticulars.blocks) {
        const normalized = normalizeBlock(b);
        if (normalized) topBlocks.push(normalized);
      }
      if (topBlocks.length > 0) {
        sections.push({ blocks: topBlocks });
      }
    }
  }

  if (sections.length === 0) {
    issues.push({
      severity: 'warning',
      path: 'particulars.sections',
      code: 'NO_PARTICULARS_SECTIONS',
      message: 'No Event Particulars sections supplied. Charts will render normally and Particulars will show a concise empty notice.',
      line: estimateJsonLineNumber(rawText, 'particulars'),
    });
  }

  // Metadata
  const rawMeta = isPlainObject(root.metadata) ? root.metadata : null;
  const metadata = {
    profile_version: rawMeta ? asNonEmptyString(rawMeta.profile_version) : undefined,
    assessment_date: rawMeta ? asNonEmptyString(rawMeta.assessment_date) : undefined,
    notes: rawMeta ? asNonEmptyString(rawMeta.notes) : undefined,
  };

  const errorIssues = issues.filter((i) => i.severity === 'error');
  const onlyPaletteErrors =
    errorIssues.length > 0 &&
    errorIssues.every(
      (i) => i.code === 'MISSING_PALETTE' || i.code === 'MISSING_PALETTE_COLOR' || i.code === 'INVALID_HEX_COLOR',
    );

  const structuralValid = Boolean(eventTitle && potentialChart && requirementsChart);
  const canPreview =
    structuralValid &&
    (errorIssues.length === 0 || (allowFallback && onlyPaletteErrors));

  const profile: ParsedEventProfile | undefined = canPreview
    ? {
        event: {
          title: eventTitle!,
          subtitle: rawEvent ? asNonEmptyString(rawEvent.subtitle) : undefined,
          event_type: rawEvent ? asNonEmptyString(rawEvent.event_type) : undefined,
          language: eventLanguage,
          direction: eventDirection,
          date: rawEvent ? asNonEmptyString(rawEvent.date) : undefined,
          duration: rawEvent ? asNonEmptyString(rawEvent.duration) : undefined,
          venue: rawEvent ? asNonEmptyString(rawEvent.venue) : undefined,
          location: rawEvent ? asNonEmptyString(rawEvent.location) : undefined,
          extraFields,
        },
        palette,
        paletteFallbackUsed,
        charts: {
          potential: potentialChart!,
          requirements: requirementsChart!,
        },
        particulars: {
          title:
            (rawParticulars && asNonEmptyString(rawParticulars.title)) ??
            (particularsDirection === 'rtl' ? 'مشخصات رویداد' : 'Event Particulars'),
          language: particularsLang,
          direction: particularsDirection,
          sections,
        },
        metadata,
        rawJson: root,
      }
    : undefined;

  return {
    valid: errorIssues.length === 0,
    canPreviewWithPaletteFallback: structuralValid && onlyPaletteErrors,
    issues,
    parsedObject: root,
    profile,
  };
}
