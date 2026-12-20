import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  FileUp,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { tokenizeJson } from '../utils/eventProfileParser';
import { TestExampleLibrary } from './TestExampleLibrary';
import type { ExamplePreset } from '../data/examples';

interface JsonInputPanelProps {
  value: string;
  onChange: (next: string) => void;
  onGenerate: () => void;
  onValidate: () => void;
  onFormat: () => void;
  onClear: () => void;
  onUndoClear?: () => void;
  canUndoClear: boolean;
  onLoadPreset: (preset: ExamplePreset) => void;
  errorLines: Set<number>;
  focusLine: number | null;
  onFocusLineHandled: () => void;
  isDirty: boolean;
}

export function JsonInputPanel({
  value,
  onChange,
  onGenerate,
  onValidate,
  onFormat,
  onClear,
  onUndoClear,
  canUndoClear,
  onLoadPreset,
  errorLines,
  focusLine,
  onFocusLineHandled,
  isDirty,
}: JsonInputPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => value.split('\n'), [value]);
  const tokens = useMemo(() => {
    // Keep syntax highlighting fast for extremely large files (>120k chars falls back to plain)
    if (value.length > 120000) return null;
    return tokenizeJson(value);
  }, [value]);

  // Jump scroll when user clicks a validation error path
  if (focusLine !== null && textareaRef.current) {
    const lineHeight = 20;
    const targetScroll = Math.max(0, (focusLine - 4) * lineHeight);
    textareaRef.current.scrollTop = targetScroll;
    if (highlightRef.current) highlightRef.current.scrollTop = targetScroll;
    if (gutterRef.current) gutterRef.current.scrollTop = targetScroll;
    textareaRef.current.focus();
    setTimeout(onFocusLineHandled, 0);
  }

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onGenerate();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure in restricted iframes
    }
  };

  return (
    <section
      aria-label="Event Profile JSON Editor"
      className="flex flex-col bg-white border border-daxsara-border rounded-sm overflow-hidden"
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-daxsara-border bg-daxsara-surface/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-sm font-semibold text-daxsara-navy whitespace-nowrap">
            Event JSON Input
          </h2>
          <span className="text-xs text-daxsara-muted tabular-nums whitespace-nowrap">
            {lines.length} lines
          </span>
          {isDirty && (
            <span className="text-xs font-medium text-daxsara-burgundy whitespace-nowrap">
              · Unapplied changes
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <TestExampleLibrary onSelect={onLoadPreset} />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import a local .json file"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-daxsara-ink bg-white border border-daxsara-border rounded-sm hover:border-daxsara-navy/40 hover:bg-daxsara-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open File</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileImport}
            className="hidden"
            aria-label="Open JSON file"
          />
        </div>
      </div>

      {/* Editor Surface with Line Numbers + Synchronized Highlight Overlay */}
      <div className="relative flex flex-1 min-h-[290px] max-h-[420px] bg-white overflow-hidden">
        {/* Line Number Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="select-none shrink-0 w-12 py-3 pe-2 text-end bg-[#F9FAFB] border-e border-daxsara-border overflow-hidden json-editor-layer text-[#8894A4] tabular-nums"
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const hasErr = errorLines.has(lineNum);
            return (
              <div
                key={lineNum}
                className={
                  hasErr
                    ? 'bg-daxsara-burgundy/10 text-daxsara-burgundy font-semibold pe-1 -me-2'
                    : ''
                }
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Highlighted Overlay + Transparent Caret Textarea */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          <pre
            ref={highlightRef}
            aria-hidden="true"
            dir="ltr"
            className="absolute inset-0 m-0 p-3 overflow-hidden pointer-events-none json-editor-layer"
          >
            {tokens
              ? tokens.map((tok, i) => {
                  const cls =
                    tok.type === 'key'
                      ? 'tok-key'
                      : tok.type === 'string'
                        ? 'tok-string'
                        : tok.type === 'number'
                          ? 'tok-number'
                          : tok.type === 'boolean'
                            ? 'tok-boolean'
                            : tok.type === 'null'
                              ? 'tok-null'
                              : tok.type === 'punct'
                                ? 'tok-punct'
                                : '';
                  return (
                    <span key={i} className={cls}>
                      {tok.value}
                    </span>
                  );
                })
              : value}
            {'\n'}
          </pre>

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            dir="ltr"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label="Event Profile JSON source"
            placeholder={'{\n  "event": { "title": "Your Event Title" },\n  ...\n}'}
            className="relative w-full h-full m-0 p-3 bg-transparent text-transparent caret-daxsara-navy resize-none overflow-auto studio-scroll outline-none focus-visible:outline-none json-editor-layer selection:bg-daxsara-teal/20"
            style={{ WebkitTextFillColor: 'transparent' }}
          />
        </div>
      </div>

      {/* Primary Action & Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-daxsara-border bg-daxsara-surface/60">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGenerate}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-daxsara-navy rounded-sm hover:bg-[#1E3659] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Generate Profile</span>
          </button>

          <button
            type="button"
            onClick={onValidate}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-daxsara-ink bg-white border border-daxsara-border rounded-sm hover:border-daxsara-navy/40 hover:bg-daxsara-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Validate</span>
          </button>

          <button
            type="button"
            onClick={onFormat}
            title="Pretty-print JSON with 2-space indentation"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-daxsara-ink bg-white border border-daxsara-border rounded-sm hover:border-daxsara-navy/40 hover:bg-daxsara-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Format</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyJson}
            className="px-2.5 py-2 text-xs font-medium text-daxsara-muted hover:text-daxsara-navy transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? 'Copied' : 'Copy JSON'}
          </button>

          {canUndoClear && onUndoClear ? (
            <button
              type="button"
              onClick={onUndoClear}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-daxsara-teal hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo Clear</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClear}
              disabled={!value.trim()}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-daxsara-muted hover:text-daxsara-burgundy disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
