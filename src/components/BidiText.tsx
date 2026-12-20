import type { TextDirection } from '../types/eventProfile';
import { splitBidiSegments } from '../utils/bidiUtils';

interface BidiTextProps {
  text: string;
  containerDir: TextDirection;
  className?: string;
}

/**
 * Renders mixed-direction text safely using native HTML <bdi> isolation.
 * Never reverses characters or strips punctuation.
 */
export function BidiText({ text, containerDir, className }: BidiTextProps) {
  if (!text) return null;
  const segments = splitBidiSegments(text, containerDir);

  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.isolateDir ? (
          <bdi
            key={idx}
            dir={seg.isolateDir}
            className={seg.isolateDir === 'ltr' ? 'tabular-nums' : undefined}
            style={{ unicodeBidi: 'isolate' }}
          >
            {seg.text}
          </bdi>
        ) : (
          <span key={idx}>{seg.text}</span>
        ),
      )}
    </span>
  );
}
