import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { EXAMPLE_PRESETS, type ExamplePreset } from '../data/examples';

interface TestExampleLibraryProps {
  onSelect: (preset: ExamplePreset) => void;
}

export function TestExampleLibrary({ onSelect }: TestExampleLibraryProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const primary = EXAMPLE_PRESETS.filter((p) => p.category === 'primary');
  const acceptance = EXAMPLE_PRESETS.filter((p) => p.category === 'acceptance');

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-daxsara-ink bg-white border border-daxsara-border rounded-sm hover:border-daxsara-navy/40 hover:bg-daxsara-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span>Load Example</span>
        <ChevronDown className="w-3.5 h-3.5 text-daxsara-muted" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Built-in JSON examples and acceptance tests"
          className="absolute end-0 mt-1.5 z-40 w-80 max-w-[90vw] bg-white border border-daxsara-border rounded-sm shadow-sm overflow-hidden"
        >
          <div className="px-3 py-2 border-b border-daxsara-border bg-daxsara-surface">
            <span className="text-[11px] font-semibold text-daxsara-navy">
              Primary Examples
            </span>
          </div>
          <div className="divide-y divide-daxsara-border/70">
            {primary.map((preset) => (
              <button
                key={preset.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelect(preset);
                  setOpen(false);
                }}
                className="w-full text-start px-3 py-2.5 hover:bg-daxsara-surface transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-daxsara-navy">
                  {preset.label}
                </div>
                <div className="text-[11px] text-daxsara-muted mt-0.5 leading-snug">
                  {preset.description}
                </div>
              </button>
            ))}
          </div>

          <div className="px-3 py-2 border-y border-daxsara-border bg-daxsara-surface">
            <span className="text-[11px] font-semibold text-daxsara-navy">
              Acceptance Test Cases
            </span>
          </div>
          <div className="divide-y divide-daxsara-border/70 max-h-60 overflow-y-auto studio-scroll">
            {acceptance.map((preset) => (
              <button
                key={preset.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelect(preset);
                  setOpen(false);
                }}
                className="w-full text-start px-3 py-2 hover:bg-daxsara-surface transition-colors cursor-pointer"
              >
                <div className="text-xs font-medium text-daxsara-ink">
                  {preset.label}
                </div>
                <div className="text-[11px] text-daxsara-muted mt-0.5 leading-snug">
                  {preset.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
