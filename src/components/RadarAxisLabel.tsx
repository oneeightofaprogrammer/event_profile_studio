import type { RadarAxisGeometry } from '../utils/radarLayout';
import type { TextDirection } from '../types/eventProfile';
import { isolateBidiPlainText } from '../utils/bidiUtils';
import { DEEP_NAVY_INK } from '../utils/colorUtils';

interface RadarAxisLabelProps {
  axis: RadarAxisGeometry;
  effectiveDir: TextDirection;
  isHighlighted?: boolean;
}

/**
 * Renders multi-line SVG radar axis labels outside the plot area.
 * Horizontal textAnchor is geometric (never reversed in RTL).
 * Bidi direction and Unicode isolates ensure mixed Persian/English labels stay readable.
 */
export function RadarAxisLabel({
  axis,
  effectiveDir,
  isHighlighted = false,
}: RadarAxisLabelProps) {
  const lineHeight = 17.5;
  const totalHeight = axis.wrappedLines.length * lineHeight;

  let startY = axis.labelAnchorPos.y;
  if (axis.verticalAlign === 'bottom') {
    startY = axis.labelAnchorPos.y - totalHeight + lineHeight * 0.5;
  } else if (axis.verticalAlign === 'top') {
    startY = axis.labelAnchorPos.y + lineHeight * 0.5;
  } else {
    startY = axis.labelAnchorPos.y - totalHeight / 2 + lineHeight * 0.5;
  }

  // SVG flips start/end when direction="rtl", so map physical left/right back to SVG anchor
  const svgTextAnchor: 'start' | 'middle' | 'end' =
    effectiveDir === 'rtl'
      ? axis.textAnchor === 'start'
        ? 'end'
        : axis.textAnchor === 'end'
          ? 'start'
          : 'middle'
      : axis.textAnchor;

  return (
    <g>
      <text
        x={axis.labelAnchorPos.x}
        y={startY + 4}
        textAnchor={svgTextAnchor}
        direction={effectiveDir === 'rtl' ? 'rtl' : 'ltr'}
        fill={isHighlighted ? '#0B1626' : DEEP_NAVY_INK}
        fontSize={13}
        fontWeight={isHighlighted ? 700 : 600}
      >
        {axis.wrappedLines.map((line, idx) => (
          <tspan
            key={idx}
            x={axis.labelAnchorPos.x}
            y={startY + idx * lineHeight + 4}
          >
            {isolateBidiPlainText(line, effectiveDir)}
          </tspan>
        ))}
      </text>
      {axis.id && (
        <text
          x={axis.labelAnchorPos.x}
          y={startY + axis.wrappedLines.length * lineHeight + 6}
          textAnchor={axis.textAnchor}
          direction="ltr"
          fill="#6B7787"
          fontSize={10.5}
          fontWeight={500}
        >
          {axis.id}
        </text>
      )}
    </g>
  );
}
