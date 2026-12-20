import { useMemo, useState } from 'react';
import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import type {
  EventPalette,
  ExportScale,
  ExportVerificationResult,
  ParsedEventProfile,
  TextDirection,
} from '../types/eventProfile';
import { slugifyFilename } from '../utils/bidiUtils';
import {
  downloadRadarChartSvg,
  exportRadarChartPng,
  RADAR_EXPORT_HEIGHT,
  RADAR_EXPORT_WIDTH,
} from '../utils/canvasExportUtils';
import {
  estimateParticularsPageCount,
  exportFullProfilePng,
  exportParticularsPng,
} from '../utils/particularsExporter';

interface ExportManagerProps {
  profile: ParsedEventProfile;
  palette: EventPalette;
  effectiveDir: TextDirection;
  showTransparencyGrid: boolean;
  onToggleTransparencyGrid: () => void;
}

type ExportJobKey = 'potential' | 'requirements' | 'particulars' | 'full';

export function ExportManager({
  profile,
  palette,
  effectiveDir,
  showTransparencyGrid,
  onToggleTransparencyGrid,
}: ExportManagerProps) {
  const [scale, setScale] = useState<ExportScale>(3);
  const [activeJob, setActiveJob] = useState<ExportJobKey | null>(null);
  const [lastVerification, setLastVerification] = useState<ExportVerificationResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const baseSlug = useMemo(
    () => slugifyFilename(profile.event.title, 'daxsara-event'),
    [profile.event.title],
  );

  const particularsMeta = useMemo(
    () => estimateParticularsPageCount(profile, palette.particulars, effectiveDir),
    [profile, palette.particulars, effectiveDir],
  );

  const runExport = async (job: ExportJobKey, fn: () => Promise<ExportVerificationResult>) => {
    setActiveJob(job);
    setExportError(null);
    try {
      const result = await fn();
      setLastVerification(result);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'PNG export failed.');
    } finally {
      setActiveJob(null);
    }
  };

  return (
    <section
      aria-label="Transparent PNG Exports"
      className="bg-white border border-daxsara-border rounded-sm p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-daxsara-border">
        <div>
          <h2 className="text-sm font-semibold text-daxsara-navy">
            Transparent PNG Exports
          </h2>
          <p className="text-xs text-daxsara-muted mt-0.5 tabular-nums">
            Radar: {RADAR_EXPORT_WIDTH * scale}×{RADAR_EXPORT_HEIGHT * scale} px · Particulars: {particularsMeta.width * scale}×{particularsMeta.height * scale} px
            {particularsMeta.pageCount > 1 ? ` (${particularsMeta.pageCount} pages)` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Transparency Checkerboard Preview Toggle */}
          <label className="inline-flex items-center gap-2 text-xs text-daxsara-ink cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showTransparencyGrid}
              onChange={onToggleTransparencyGrid}
              className="w-3.5 h-3.5 accent-daxsara-navy"
            />
            <span>Preview alpha grid</span>
          </label>

          {/* Scale Selector */}
          <div
            role="group"
            aria-label="Export resolution scale"
            className="inline-flex items-center border border-daxsara-border rounded-sm overflow-hidden bg-daxsara-surface"
          >
            {([2, 3, 4] as ExportScale[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScale(s)}
                className={`px-2.5 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                  scale === s
                    ? 'bg-daxsara-navy text-white'
                    : 'text-daxsara-ink hover:bg-white'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Primary Transparent PNG Download Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 pt-3">
        <button
          type="button"
          disabled={activeJob !== null}
          onClick={() =>
            runExport('potential', () =>
              exportRadarChartPng(
                profile.charts.potential,
                palette.potential,
                effectiveDir,
                scale,
                `${baseSlug}-potential.png`,
              ),
            )
          }
          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold text-daxsara-navy bg-white border border-daxsara-border rounded-sm hover:border-daxsara-navy transition-colors disabled:opacity-60 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <span
              className="w-2.5 h-2.5 shrink-0"
              style={{ backgroundColor: palette.potential }}
              aria-hidden="true"
            />
            <span className="truncate">Potential Chart PNG</span>
          </span>
          {activeJob === 'potential' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-3.5 h-3.5 shrink-0 text-daxsara-muted" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          disabled={activeJob !== null}
          onClick={() =>
            runExport('requirements', () =>
              exportRadarChartPng(
                profile.charts.requirements,
                palette.requirements,
                effectiveDir,
                scale,
                `${baseSlug}-requirements.png`,
              ),
            )
          }
          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold text-daxsara-navy bg-white border border-daxsara-border rounded-sm hover:border-daxsara-navy transition-colors disabled:opacity-60 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <span
              className="w-2.5 h-2.5 shrink-0"
              style={{ backgroundColor: palette.requirements }}
              aria-hidden="true"
            />
            <span className="truncate">Requirements Chart PNG</span>
          </span>
          {activeJob === 'requirements' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-3.5 h-3.5 shrink-0 text-daxsara-muted" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          disabled={activeJob !== null}
          onClick={() =>
            runExport('particulars', () =>
              exportParticularsPng(
                profile,
                palette.particulars,
                effectiveDir,
                scale,
                baseSlug,
              ),
            )
          }
          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold text-daxsara-navy bg-white border border-daxsara-border rounded-sm hover:border-daxsara-navy transition-colors disabled:opacity-60 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <span
              className="w-2.5 h-2.5 shrink-0"
              style={{ backgroundColor: palette.particulars }}
              aria-hidden="true"
            />
            <span className="truncate">
              Particulars PNG{particularsMeta.pageCount > 1 ? ` (${particularsMeta.pageCount})` : ''}
            </span>
          </span>
          {activeJob === 'particulars' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-3.5 h-3.5 shrink-0 text-daxsara-muted" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          disabled={activeJob !== null}
          onClick={() =>
            runExport('full', () =>
              exportFullProfilePng(
                profile,
                palette,
                effectiveDir,
                Math.min(scale, 3) as ExportScale,
                baseSlug,
              ),
            )
          }
          className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold text-white bg-daxsara-navy rounded-sm hover:bg-[#1E3659] transition-colors disabled:opacity-60 cursor-pointer"
        >
          <span className="truncate">Full Profile PNG</span>
          {activeJob === 'full' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Subtle Vector SVG bonus row + Verification Readout */}
      <div className="mt-3 pt-2.5 border-t border-daxsara-border/70 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-daxsara-muted">
        <div className="flex flex-wrap items-center gap-3">
          <span>Vector charts:</span>
          <button
            type="button"
            onClick={() =>
              downloadRadarChartSvg(
                profile.charts.potential,
                palette.potential,
                effectiveDir,
                `${baseSlug}-potential.svg`,
              )
            }
            className="text-daxsara-navy hover:text-daxsara-teal underline underline-offset-2 cursor-pointer"
          >
            Potential SVG
          </button>
          <button
            type="button"
            onClick={() =>
              downloadRadarChartSvg(
                profile.charts.requirements,
                palette.requirements,
                effectiveDir,
                `${baseSlug}-requirements.svg`,
              )
            }
            className="text-daxsara-navy hover:text-daxsara-teal underline underline-offset-2 cursor-pointer"
          >
            Requirements SVG
          </button>
        </div>

        {lastVerification && !exportError && (
          <div className="inline-flex items-center gap-1.5 text-daxsara-ink tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5 text-daxsara-teal shrink-0" aria-hidden="true" />
            <span>
              {lastVerification.fileName} · {lastVerification.width}×{lastVerification.height} px ·{' '}
              {lastVerification.hasTransparentBackground
                ? `Alpha verified (${Math.round(lastVerification.transparentPixelRatio * 100)}% clear)`
                : 'Check background alpha'}
            </span>
          </div>
        )}

        {exportError && (
          <span className="text-daxsara-burgundy font-medium">{exportError}</span>
        )}
      </div>
    </section>
  );
}
