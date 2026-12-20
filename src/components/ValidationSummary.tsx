import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ValidationIssue } from '../types/eventProfile';

interface ValidationSummaryProps {
  issues: ValidationIssue[];
  status: 'idle' | 'valid' | 'error';
  preservedPriorPreview: boolean;
  canPreviewWithPaletteFallback: boolean;
  usingPaletteFallback: boolean;
  onTogglePaletteFallback: () => void;
  onJumpToLine: (line: number) => void;
}

export function ValidationSummary({
  issues,
  status,
  preservedPriorPreview,
  canPreviewWithPaletteFallback,
  usingPaletteFallback,
  onTogglePaletteFallback,
  onJumpToLine,
}: ValidationSummaryProps) {
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  if (status === 'idle' && issues.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Validation Results"
      role="status"
      aria-live="polite"
      className={`border rounded-sm p-4 ${
        errors.length > 0
          ? 'bg-[#FDF6F7] border-[#E4C2C9]'
          : warnings.length > 0
            ? 'bg-[#FAFBFD] border-daxsara-border'
            : 'bg-[#F2F9F9] border-[#BFE3E2]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {errors.length > 0 ? (
            <AlertCircle className="w-4 h-4 text-daxsara-burgundy shrink-0" aria-hidden="true" />
          ) : warnings.length > 0 ? (
            <AlertTriangle className="w-4 h-4 text-daxsara-navy shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-daxsara-teal shrink-0" aria-hidden="true" />
          )}
          <span className="text-xs font-semibold text-daxsara-navy">
            {errors.length > 0
              ? `${errors.length} validation error${errors.length === 1 ? '' : 's'}${warnings.length ? ` · ${warnings.length} warning${warnings.length === 1 ? '' : 's'}` : ''}`
              : warnings.length > 0
                ? `Valid JSON · ${warnings.length} advisory warning${warnings.length === 1 ? '' : 's'}`
                : 'Valid event profile JSON'}
          </span>
        </div>

        {canPreviewWithPaletteFallback && (
          <button
            type="button"
            onClick={onTogglePaletteFallback}
            className="text-xs font-medium text-daxsara-navy underline underline-offset-2 hover:text-daxsara-teal whitespace-nowrap cursor-pointer"
          >
            {usingPaletteFallback
              ? 'Stop neutral fallback preview'
              : 'Preview with neutral fallback'}
          </button>
        )}
      </div>

      {preservedPriorPreview && errors.length > 0 && (
        <p className="mt-1.5 text-xs text-daxsara-ink">
          Previous valid preview remains visible and unchanged until these errors are fixed.
        </p>
      )}

      {issues.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-black/5 pt-3">
          {issues.map((issue, idx) => (
            <li
              key={`${issue.path}-${issue.code}-${idx}`}
              className="flex items-start justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`font-semibold ${
                      issue.severity === 'error'
                        ? 'text-daxsara-burgundy'
                        : 'text-daxsara-navy'
                    }`}
                  >
                    {issue.severity === 'error' ? 'Error' : 'Notice'}
                  </span>
                  <span aria-hidden="true" className="text-daxsara-muted">·</span>
                  <code className="font-mono text-[11.5px] text-daxsara-navy break-all">
                    {issue.path}
                  </code>
                </div>
                <p className="mt-0.5 text-daxsara-ink leading-relaxed">
                  {issue.message}
                </p>
              </div>
              {issue.line !== undefined && (
                <button
                  type="button"
                  onClick={() => onJumpToLine(issue.line!)}
                  className="text-[11px] font-mono text-daxsara-muted hover:text-daxsara-navy underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                >
                  Line {issue.line}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
