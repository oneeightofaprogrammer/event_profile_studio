export type TextDirection = 'ltr' | 'rtl';

export type PaletteKey = 'potential' | 'requirements' | 'particulars';

export interface EventPalette {
  potential: string;
  requirements: string;
  particulars: string;
}

export interface EventInfo {
  title: string;
  subtitle?: string;
  event_type?: string;
  language: string;
  direction: TextDirection;
  date?: string;
  duration?: string;
  venue?: string;
  location?: string;
  extraFields: Array<{ key: string; value: string }>;
}

export interface RadarDimension {
  id?: string;
  name: string;
  score: number;
  level?: string;
  description?: string;
}

export interface RadarChartData {
  key: 'potential' | 'requirements';
  title: string;
  subtitle?: string;
  scale_min: number;
  scale_max: number;
  dimensions: RadarDimension[];
  language: string;
  direction: TextDirection;
}

export interface KeyValueItem {
  label: string;
  value: string;
}

export interface ListEntry {
  text: string;
  label?: string;
}

export type RichContentBlock =
  | { type: 'heading'; text: string; level?: 2 | 3 }
  | { type: 'paragraph'; text: string }
  | { type: 'bullet_list'; items: ListEntry[] }
  | { type: 'numbered_list'; items: ListEntry[] }
  | { type: 'key_value'; items: KeyValueItem[] }
  | { type: 'callout'; title?: string; text: string; tone?: 'neutral' | 'accent' | 'note' }
  | { type: 'divider' }
  | { type: 'table'; caption?: string; headers: string[]; rows: string[][] };

export interface ParticularsSection {
  heading?: string;
  blocks: RichContentBlock[];
}

export interface EventParticulars {
  title: string;
  language: string;
  direction: TextDirection;
  sections: ParticularsSection[];
}

export interface ProfileMetadata {
  profile_version?: string;
  assessment_date?: string;
  notes?: string;
}

export interface ParsedEventProfile {
  event: EventInfo;
  palette: EventPalette;
  paletteFallbackUsed: Record<PaletteKey, boolean>;
  charts: {
    potential: RadarChartData;
    requirements: RadarChartData;
  };
  particulars: EventParticulars;
  metadata: ProfileMetadata;
  rawJson: Record<string, unknown>;
}

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationIssue {
  severity: ValidationSeverity;
  path: string;
  message: string;
  code: string;
  line?: number;
}

export interface ValidationResult {
  valid: boolean;
  canPreviewWithPaletteFallback: boolean;
  issues: ValidationIssue[];
  parsedObject?: Record<string, unknown>;
  profile?: ParsedEventProfile;
}

export type DirectionOverrideMode = 'auto' | 'ltr' | 'rtl';

export type ExportScale = 2 | 3 | 4;

export interface ExportVerificationResult {
  fileName: string;
  width: number;
  height: number;
  scale: ExportScale;
  pageCount: number;
  hasTransparentBackground: boolean;
  transparentPixelRatio: number;
  timestamp: string;
}
