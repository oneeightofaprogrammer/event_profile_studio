import { useState } from 'react';
import { RotateCcw, ArrowUpRight } from 'lucide-react';
import type { EventPalette, PaletteKey } from '../types/eventProfile';
import { getAccessibleTextColor, isValidHexColor, normalizeHex } from '../utils/colorUtils';

interface PaletteEditorProps {
  sourcePalette: EventPalette;
  effectivePalette: EventPalette;
  fallbackUsed: Record<PaletteKey, boolean>;
  hasOverrides: boolean;
  onOverrideChange: (key: PaletteKey, hex: string) => void;
  onResetOverrides: () => void;
  onApplyToJson: () => void;
}

const PALETTE_META: Array<{ key: PaletteKey; label: string; role: string }> = [
  { key: 'potential', label: 'Potential', role: 'Chart A' },
  { key: 'requirements', label: 'Requirements', role: 'Chart B' },
  { key: 'particulars', label: 'Particulars', role: 'Document' },
];

export function PaletteEditor({
  sourcePalette,
  effectivePalette,
  fallbackUsed,
  hasOverrides,
  onOverrideChange,
  onResetOverrides,
  onApplyToJson,
}: PaletteEditorProps) {
  const [drafts, setDrafts] = useState<Partial<Record<PaletteKey, string>>>({});

  const handleHexInput = (key: PaletteKey, raw: string) => {
    setDrafts((prev) => ({ ...prev, [key]: raw }));
    const trimmed = raw.trim();
    if (isValidHexColor(trimmed)) {
      onOverrideChange(key, normalizeHex(trimmed));
    }
  };

  const handleBlur = (key: PaletteKey) => {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  return (
    <section
      aria-label="Event Palette Preview and Override"
      className="bg-white border border-daxsara-border rounded-sm p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-daxsara-border">
        <div>
          <h2 className="text-sm font-semibold text-daxsara-navy">
            Semantic Palette
          </h2>
          <p className="text-xs text-daxsara-muted mt-0.5">
            {hasOverrides
              ? 'Preview override active — JSON remains unchanged unless applied.'
              : 'Driven directly by the supplied JSON palette.'}
          </p>
        </div>

        {hasOverrides && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onApplyToJson}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-daxsara-navy bg-daxsara-surface border border-daxsara-border rounded-sm hover:border-daxsara-navy/40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Write to JSON</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDrafts({});
                onResetOverrides();
              }}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-daxsara-muted hover:text-daxsara-navy transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
        {PALETTE_META.map(({ key, label, role }) => {
          const currentHex = effectivePalette[key];
          const sourceHex = sourcePalette[key];
          const draft = drafts[key];
          const displayVal = draft !== undefined ? draft : currentHex;
          const draftInvalid = draft !== undefined && !isValidHexColor(draft.trim());
          const contrast = getAccessibleTextColor(currentHex, 3.2);
          const isOverridden = normalizeHex(currentHex) !== normalizeHex(sourceHex);

          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <label
                  htmlFor={`palette-hex-${key}`}
                  className="text-xs font-semibold text-daxsara-ink"
                >
                  {label}
                </label>
                <span className="text-[11px] text-daxsara-muted">{role}</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={`${label} color picker`}
                  value={currentHex.slice(0, 7)}
                  onChange={(e) => {
                    const nextHex = normalizeHex(e.target.value);
                    setDrafts((prev) => {
                      const next = { ...prev };
                      delete next[key];
                      return next;
                    });
                    onOverrideChange(key, nextHex);
                  }}
                  className="w-9 h-8 p-0.5 bg-white border border-daxsara-border rounded-sm cursor-pointer shrink-0"
                />
                <input
                  id={`palette-hex-${key}`}
                  type="text"
                  value={displayVal}
                  onChange={(e) => handleHexInput(key, e.target.value)}
                  onBlur={() => handleBlur(key)}
                  spellCheck={false}
                  dir="ltr"
                  className={`w-full min-w-0 px-2 py-1.5 text-xs font-mono bg-white border rounded-sm text-daxsara-ink ${
                    draftInvalid
                      ? 'border-daxsara-burgundy'
                      : 'border-daxsara-border focus:border-daxsara-navy'
                  }`}
                />
              </div>

              <div className="text-[11px] text-daxsara-muted leading-tight">
                {draftInvalid ? (
                  <span className="text-daxsara-burgundy">Use #RRGGBB or #RRGGBBAA</span>
                ) : fallbackUsed[key] && !isOverridden ? (
                  <span className="text-daxsara-burgundy">Neutral fallback active</span>
                ) : contrast.usedNeutralFallback ? (
                  <span>Low contrast · neutral text ink used</span>
                ) : isOverridden ? (
                  <span>Source: {sourceHex}</span>
                ) : (
                  <span className="tabular-nums">Contrast {contrast.ratioAgainstWhite}:1 on white</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
