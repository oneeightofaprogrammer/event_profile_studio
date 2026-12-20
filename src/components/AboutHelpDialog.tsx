import { X } from 'lucide-react';

interface AboutHelpDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AboutHelpDialog({ open, onClose }: AboutHelpDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-daxsara-navy/40"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto studio-scroll bg-white border border-daxsara-border rounded-sm p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-daxsara-border">
          <div>
            <h2 id="about-dialog-title" className="text-lg font-bold text-daxsara-navy">
              About Event Profile Studio
            </h2>
            <p className="text-xs text-daxsara-muted mt-0.5">
              Schema guide, multilingual layout rules, and transparent export architecture
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help dialog"
            className="p-1.5 text-daxsara-muted hover:text-daxsara-navy hover:bg-daxsara-surface rounded-sm cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 text-[13.5px] leading-relaxed text-daxsara-ink">
          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-daxsara-navy">Local, Deterministic Rendering</h3>
            <p>
              All JSON parsing, validation, radar chart geometry, Event Particulars formatting, and
              PNG exports execute locally inside your browser. Event data is never transmitted to an
              external server, and no totals, averages, or rankings are calculated from supplied
              dimension scores.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-daxsara-navy">Canonical JSON Schema</h3>
            <ul className="list-disc ps-5 space-y-1 text-xs">
              <li><strong>event</strong>: requires <code>title</code>. Supports <code>subtitle</code>, <code>event_type</code>, <code>language</code>, <code>direction</code> (<code>ltr</code>/<code>rtl</code>), <code>date</code>, <code>duration</code>, <code>venue</code>, <code>location</code>, and harmless extra fields.</li>
              <li><strong>palette</strong>: requires three HEX colors (<code>#RRGGBB</code> or <code>#RRGGBBAA</code>): <code>potential</code>, <code>requirements</code>, and <code>particulars</code>. If a color is too light for white text contrast, dark neutral ink is used for text while preserving the supplied color for accents.</li>
              <li><strong>charts.potential / charts.requirements</strong>: require non-empty <code>dimensions</code> arrays (typically 9). Each item needs <code>name</code> and numeric <code>score</code> within <code>scale_min</code>–<code>scale_max</code> (defaults 1–5). Order is preserved exactly.</li>
              <li><strong>particulars</strong>: supports compact sections (<code>heading</code>, <code>body</code>, <code>items</code>) and rich <code>blocks</code> (<code>heading</code>, <code>paragraph</code>, <code>bullet_list</code>, <code>numbered_list</code>, <code>key_value</code>, <code>callout</code>, <code>divider</code>, <code>table</code>).</li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-daxsara-navy">Persian, RTL &amp; Bidirectional Text</h3>
            <p>
              Direction is inferred from language only when <code>direction</code> is omitted and
              never overrides an explicit value. Particulars mirror reading flow using logical CSS
              and inline <code>&lt;bdi&gt;</code> isolation. Radar charts keep identical clockwise
              geometry and JSON axis order in both LTR and RTL so profiles remain visually
              comparable.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-daxsara-navy">Transparent PNG Export &amp; Fonts</h3>
            <p>
              Exports are rendered directly onto isolated transparent HTML5 canvases (alpha = 0) at
              2×, 3×, or 4× print-like dimensions—never as screenshots of the app UI. Native Canvas2D
              text shaping ensures crisp Persian/Arabic glyph joining without CORS canvas tainting.
              Web fonts (<code>Inter</code> and <code>Vazirmatn</code>) are awaited before export
              with a timeout fallback to local system fonts if offline. After each download, corner
              and grid pixel alpha values are sampled to verify genuine transparency.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-daxsara-navy">Current Notes</h3>
            <p className="text-xs text-daxsara-muted">
              Long Event Particulars automatically split into numbered PNG pages
              (<code>*-particulars-01.png</code>, <code>*-particulars-02.png</code>) so text is
              never shrunk to illegible sizes. The Full Profile PNG caps at 6200 logical pixels tall
              for browser canvas limits; use multi-page Particulars PNGs for very long documents.
            </p>
          </section>
        </div>

        <div className="pt-3 border-t border-daxsara-border flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-daxsara-navy rounded-sm hover:bg-[#1E3659] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
