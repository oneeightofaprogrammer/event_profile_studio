import { useCallback, useMemo, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import type {
  DirectionOverrideMode,
  EventPalette,
  PaletteKey,
  ParsedEventProfile,
  ValidationIssue,
} from './types/eventProfile';
import { DEFAULT_EXAMPLE_JSON, type ExamplePreset } from './data/examples';
import { validateAndParseEventProfile } from './utils/eventProfileValidator';
import {
  applyPaletteToJsonText,
  prettyPrintJson,
  resolveEffectiveDirection,
  resolveEffectivePalette,
} from './utils/eventProfileParser';
import { JsonInputPanel } from './components/JsonInputPanel';
import { ValidationSummary } from './components/ValidationSummary';
import { PaletteEditor } from './components/PaletteEditor';
import { RadarChart } from './components/RadarChart';
import { ParticularsRenderer } from './components/ParticularsRenderer';
import { ExportManager } from './components/ExportManager';
import { AboutHelpDialog } from './components/AboutHelpDialog';
import { BidiText } from './components/BidiText';

function computeInitialState() {
  const initial = validateAndParseEventProfile(DEFAULT_EXAMPLE_JSON);
  return {
    rawJson: DEFAULT_EXAMPLE_JSON,
    profile: initial.profile ?? null,
    issues: initial.issues,
    status: initial.valid ? ('valid' as const) : ('error' as const),
  };
}

export default function App() {
  const [initial] = useState(computeInitialState);

  const [jsonText, setJsonText] = useState<string>(initial.rawJson);
  const [undoJsonSnapshot, setUndoJsonSnapshot] = useState<string | null>(null);
  const [activeProfile, setActiveProfile] = useState<ParsedEventProfile | null>(initial.profile);
  const [lastGeneratedSource, setLastGeneratedSource] = useState<string>(initial.rawJson);

  const [validationIssues, setValidationIssues] = useState<ValidationIssue[]>(initial.issues);
  const [validationStatus, setValidationStatus] = useState<'idle' | 'valid' | 'error'>(initial.status);
  const [preservedPriorPreview, setPreservedPriorPreview] = useState<boolean>(false);
  const [canPaletteFallback, setCanPaletteFallback] = useState<boolean>(false);
  const [usingPaletteFallback, setUsingPaletteFallback] = useState<boolean>(false);

  const [paletteOverrides, setPaletteOverrides] = useState<Partial<EventPalette>>({});
  const [directionMode, setDirectionMode] = useState<DirectionOverrideMode>('auto');
  const [showTransparencyGrid, setShowTransparencyGrid] = useState<boolean>(false);
  const [focusLine, setFocusLine] = useState<number | null>(null);
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);

  const isDirty = jsonText !== lastGeneratedSource;

  const errorLines = useMemo(() => {
    const set = new Set<number>();
    validationIssues.forEach((i) => {
      if (i.severity === 'error' && i.line) set.add(i.line);
    });
    return set;
  }, [validationIssues]);

  const effectivePaletteState = useMemo(() => {
    if (!activeProfile) return null;
    return resolveEffectivePalette(activeProfile, paletteOverrides);
  }, [activeProfile, paletteOverrides]);

  const effectiveDir = useMemo(() => {
    if (!activeProfile) return 'ltr';
    return resolveEffectiveDirection(activeProfile.event.direction, directionMode);
  }, [activeProfile, directionMode]);

  const runGenerate = useCallback(
    (source: string, allowFallback = false) => {
      const result = validateAndParseEventProfile(source, {
        allowPaletteFallbackForPreview: allowFallback,
      });

      setValidationIssues(result.issues);
      setCanPaletteFallback(result.canPreviewWithPaletteFallback);

      if (result.profile) {
        setActiveProfile(result.profile);
        setLastGeneratedSource(source);
        setValidationStatus(result.valid ? 'valid' : 'error');
        setPreservedPriorPreview(false);
        setUsingPaletteFallback(allowFallback && !result.valid);
        // Reset palette overrides when a new JSON profile is generated
        setPaletteOverrides({});
      } else {
        setValidationStatus('error');
        setPreservedPriorPreview(activeProfile !== null);
        setUsingPaletteFallback(false);
      }
    },
    [activeProfile],
  );

  const handleValidateOnly = useCallback(() => {
    const result = validateAndParseEventProfile(jsonText, {
      allowPaletteFallbackForPreview: usingPaletteFallback,
    });
    setValidationIssues(result.issues);
    setCanPaletteFallback(result.canPreviewWithPaletteFallback);
    setValidationStatus(result.valid ? 'valid' : 'error');
    setPreservedPriorPreview(!result.valid && activeProfile !== null);
  }, [jsonText, usingPaletteFallback, activeProfile]);

  const handleFormat = useCallback(() => {
    const { formatted, error } = prettyPrintJson(jsonText);
    if (error) {
      setValidationIssues([
        {
          severity: 'error',
          path: '$',
          code: 'JSON_SYNTAX_ERROR',
          message: error,
          line: 1,
        },
      ]);
      setValidationStatus('error');
      setPreservedPriorPreview(activeProfile !== null);
      return;
    }
    setJsonText(formatted);
  }, [jsonText, activeProfile]);

  const handleClear = useCallback(() => {
    setUndoJsonSnapshot(jsonText);
    setJsonText('');
    setValidationIssues([]);
    setValidationStatus('idle');
    setPreservedPriorPreview(false);
    setCanPaletteFallback(false);
    setUsingPaletteFallback(false);
  }, [jsonText]);

  const handleUndoClear = useCallback(() => {
    if (undoJsonSnapshot === null) return;
    setJsonText(undoJsonSnapshot);
    setUndoJsonSnapshot(null);
  }, [undoJsonSnapshot]);

  const handleLoadPreset = useCallback(
    (preset: ExamplePreset) => {
      const formatted = JSON.stringify(preset.data, null, 2);
      setJsonText(formatted);
      setUndoJsonSnapshot(null);
      setDirectionMode('auto');
      runGenerate(formatted, false);
    },
    [runGenerate],
  );

  const handleTogglePaletteFallback = useCallback(() => {
    const next = !usingPaletteFallback;
    runGenerate(jsonText, next);
  }, [usingPaletteFallback, jsonText, runGenerate]);

  const handleOverrideChange = useCallback((key: PaletteKey, hex: string) => {
    setPaletteOverrides((prev) => ({ ...prev, [key]: hex }));
  }, []);

  const handleResetOverrides = useCallback(() => {
    setPaletteOverrides({});
  }, []);

  const handleApplyPaletteToJson = useCallback(() => {
    if (!activeProfile || !effectivePaletteState) return;
    const updated = applyPaletteToJsonText(activeProfile.rawJson, effectivePaletteState.palette);
    setJsonText(updated);
    runGenerate(updated, false);
  }, [activeProfile, effectivePaletteState, runGenerate]);

  const effectivePalette = effectivePaletteState?.palette ?? {
    potential: '#009E9A',
    requirements: '#9E1734',
    particulars: '#172A46',
  };

  return (
    <div className="min-h-screen flex flex-col bg-daxsara-bg text-daxsara-ink">
      {/* Compact Three-Zone Daxsara Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-daxsara-border">
        <div className="max-w-[1680px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Identity */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect x="2" y="2" width="20" height="20" rx="2" fill="#172A46" />
              <polygon points="12,5.5 18,12 12,18.5 6,12" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
              <circle cx="12" cy="12" r="2" fill="#009E9A" />
            </svg>
            <div className="flex items-baseline gap-1.5 sm:gap-2.5 min-w-0 whitespace-nowrap">
              <span className="text-[14px] sm:text-[15px] font-bold tracking-tight text-daxsara-navy shrink-0">
                Daxsara
              </span>
              <span className="text-daxsara-border shrink-0" aria-hidden="true">|</span>
              <h1 className="text-[13px] sm:text-[14px] font-medium text-daxsara-ink truncate">
                Event Profile Studio
              </h1>
            </div>
          </div>

          {/* Zone 2: Quiet Status / Version Info (single-line unboxed text) */}
          <div className="hidden md:flex items-center gap-2 text-xs text-daxsara-muted whitespace-nowrap">
            <span>Local deterministic renderer</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Schema v1.0</span>
          </div>

          {/* Zone 3: Help / Schema Documentation Action */}
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            aria-label="Schema and Help"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-daxsara-navy bg-white border border-daxsara-border rounded-sm hover:border-daxsara-navy/40 hover:bg-daxsara-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Schema &amp; </span>
            <span>Help</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-[1680px] w-full mx-auto px-4 sm:px-6 py-5 lg:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(360px,430px)_minmax(0,1fr)] gap-6 items-start">
          {/* Left Column: Tool Controls (Editor, Validation, Palette Override) */}
          <div className="space-y-4 lg:sticky lg:top-[76px]">
            <JsonInputPanel
              value={jsonText}
              onChange={(next) => {
                setJsonText(next);
                if (undoJsonSnapshot !== null && next.trim().length > 0) {
                  setUndoJsonSnapshot(null);
                }
              }}
              onGenerate={() => runGenerate(jsonText, usingPaletteFallback)}
              onValidate={handleValidateOnly}
              onFormat={handleFormat}
              onClear={handleClear}
              onUndoClear={handleUndoClear}
              canUndoClear={undoJsonSnapshot !== null && !jsonText.trim()}
              onLoadPreset={handleLoadPreset}
              errorLines={errorLines}
              focusLine={focusLine}
              onFocusLineHandled={() => setFocusLine(null)}
              isDirty={isDirty}
            />

            <ValidationSummary
              issues={validationIssues}
              status={validationStatus}
              preservedPriorPreview={preservedPriorPreview}
              canPreviewWithPaletteFallback={canPaletteFallback}
              usingPaletteFallback={usingPaletteFallback}
              onTogglePaletteFallback={handleTogglePaletteFallback}
              onJumpToLine={(line) => setFocusLine(line)}
            />

            {activeProfile && effectivePaletteState && (
              <PaletteEditor
                sourcePalette={activeProfile.palette}
                effectivePalette={effectivePaletteState.palette}
                fallbackUsed={activeProfile.paletteFallbackUsed}
                hasOverrides={effectivePaletteState.hasOverrides}
                onOverrideChange={handleOverrideChange}
                onResetOverrides={handleResetOverrides}
                onApplyToJson={handleApplyPaletteToJson}
              />
            )}
          </div>

          {/* Right Column: Hero Event Profile Preview & Exports */}
          <div className="space-y-5 min-w-0">
            {!activeProfile ? (
              <div className="bg-white border border-daxsara-border rounded-sm p-12 text-center space-y-3">
                <h2 className="text-base font-semibold text-daxsara-navy">
                  No Event Profile Generated
                </h2>
                <p className="text-sm text-daxsara-muted max-w-md mx-auto">
                  Paste a valid event JSON document in the editor on the left, or load a built-in
                  example, then click Generate Profile.
                </p>
              </div>
            ) : (
              <>
                {/* Profile Context Bar + Preview Direction Test Toggle */}
                <div className="bg-white border border-daxsara-border rounded-sm px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div
                    dir={effectiveDir}
                    lang={activeProfile.event.language}
                    className={`min-w-0 ${
                      effectiveDir === 'rtl' ? 'font-artifact-rtl' : 'font-artifact-ltr'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-daxsara-muted mb-1">
                      <span className="font-mono uppercase" dir="ltr">
                        {activeProfile.event.language}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono uppercase" dir="ltr">
                        {effectiveDir}
                        {directionMode !== 'auto' ? ' (preview)' : ''}
                      </span>
                      {activeProfile.event.event_type && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            <BidiText
                              text={activeProfile.event.event_type}
                              containerDir={effectiveDir}
                            />
                          </span>
                        </>
                      )}
                      {activeProfile.event.date && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            <BidiText
                              text={activeProfile.event.date}
                              containerDir={effectiveDir}
                            />
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-daxsara-navy leading-snug text-balance">
                      <BidiText
                        text={activeProfile.event.title}
                        containerDir={effectiveDir}
                      />
                    </h2>
                    {activeProfile.event.subtitle && (
                      <p className="text-sm text-daxsara-muted mt-0.5">
                        <BidiText
                          text={activeProfile.event.subtitle}
                          containerDir={effectiveDir}
                        />
                      </p>
                    )}
                  </div>

                  {/* Preview Direction Switcher (non-destructive) */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-daxsara-muted whitespace-nowrap">
                      Preview flow:
                    </span>
                    <div
                      role="group"
                      aria-label="Preview text direction mode"
                      className="inline-flex border border-daxsara-border rounded-sm overflow-hidden bg-daxsara-surface"
                    >
                      {(['auto', 'ltr', 'rtl'] as DirectionOverrideMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setDirectionMode(mode)}
                          className={`px-2.5 py-1 text-xs font-medium uppercase transition-colors cursor-pointer ${
                            directionMode === mode
                              ? 'bg-daxsara-navy text-white'
                              : 'text-daxsara-ink hover:bg-white'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Export Controls Bar */}
                <ExportManager
                  profile={activeProfile}
                  palette={effectivePalette}
                  effectiveDir={effectiveDir}
                  showTransparencyGrid={showTransparencyGrid}
                  onToggleTransparencyGrid={() => setShowTransparencyGrid((v) => !v)}
                />

                {/* Separate, Comparable Radar Charts */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-stretch">
                  <RadarChart
                    chart={activeProfile.charts.potential}
                    accentColor={effectivePalette.potential}
                    effectiveDir={effectiveDir}
                    showTransparencyGrid={showTransparencyGrid}
                  />
                  <RadarChart
                    chart={activeProfile.charts.requirements}
                    accentColor={effectivePalette.requirements}
                    effectiveDir={effectiveDir}
                    showTransparencyGrid={showTransparencyGrid}
                  />
                </div>

                {/* Event Particulars Editorial Document */}
                <ParticularsRenderer
                  profile={activeProfile}
                  particularsColor={effectivePalette.particulars}
                  effectiveDir={effectiveDir}
                  showTransparencyGrid={showTransparencyGrid}
                />
              </>
            )}
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-daxsara-border bg-white mt-8">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-daxsara-muted">
          <span>Daxsara Event Profile Studio</span>
          <span>Keyboard: Ctrl/Cmd + Enter to generate</span>
        </div>
      </footer>

      <AboutHelpDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
