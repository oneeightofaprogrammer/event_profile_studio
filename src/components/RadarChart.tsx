import { useMemo, useState } from 'react';
import type { RadarChartData, TextDirection } from '../types/eventProfile';
import { getFontFamilyForDirection, isolateBidiPlainText } from '../utils/bidiUtils';
import { getAccessibleTextColor, rgbaString } from '../utils/colorUtils';
import {
  computeRadarGeometry,
  pointsToSvgString,
} from '../utils/radarLayout';
import {
  RADAR_EXPORT_HEIGHT,
  RADAR_EXPORT_RADIUS,
  RADAR_EXPORT_WIDTH,
} from '../utils/canvasExportUtils';
import { RadarAxisLabel } from './RadarAxisLabel';
import { BidiText } from './BidiText';

interface RadarChartProps {
  chart: RadarChartData;
  accentColor: string;
  effectiveDir: TextDirection;
  showTransparencyGrid: boolean;
}

export function RadarChart({
  chart,
  accentColor,
  effectiveDir,
  showTransparencyGrid,
}: RadarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const geom = useMemo(
    () =>
      computeRadarGeometry(chart, effectiveDir, {
        width: RADAR_EXPORT_WIDTH,
        height: RADAR_EXPORT_HEIGHT,
        radius: RADAR_EXPORT_RADIUS,
      }),
    [chart, effectiveDir],
  );

  const safeHeadingColor = getAccessibleTextColor(accentColor, 3.0).color;
  const scoreColor = getAccessibleTextColor(accentColor, 3.3).color;
  const fontStack = getFontFamilyForDirection(effectiveDir);
  const hoveredAxis = hoveredIdx !== null ? geom.axes[hoveredIdx] : null;
  const isRtl = effectiveDir === 'rtl';

  return (
    <figure
      aria-label={`${chart.title} radar chart`}
      className="flex flex-col bg-white border border-daxsara-border rounded-sm overflow-hidden"
    >
      {/* Chart SVG Surface */}
      <div
        className={`relative w-full p-2 sm:p-3 ${
          showTransparencyGrid ? 'transparency-grid' : 'bg-white'
        }`}
      >
        <svg
          data-testid={`radar-chart-${chart.key}`}
          viewBox={`0 0 ${geom.width} ${geom.height}`}
          role="img"
          aria-label={`${chart.title}: ${chart.dimensions.map((d) => `${d.name} ${d.score}`).join(', ')}`}
          className="w-full h-auto block select-none"
          style={{ fontFamily: fontStack }}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {/* Title & Subtitle */}
          <text
            x={geom.cx}
            y={geom.titleY}
            textAnchor="middle"
            direction={isRtl ? 'rtl' : 'ltr'}
            fontSize={26}
            fontWeight={700}
            fill={safeHeadingColor}
          >
            {isolateBidiPlainText(chart.title, effectiveDir)}
          </text>

          {chart.subtitle && (
            <text
              x={geom.cx}
              y={geom.subtitleY}
              textAnchor="middle"
              direction={isRtl ? 'rtl' : 'ltr'}
              fontSize={14}
              fontWeight={400}
              fill="#556170"
            >
              {isolateBidiPlainText(chart.subtitle, effectiveDir)}
            </text>
          )}

          <text
            x={geom.cx}
            y={geom.subtitleY + 21}
            textAnchor="middle"
            direction="ltr"
            fontSize={11.5}
            fontWeight={500}
            fill="#6B7787"
          >
            {`${geom.scaleMin}–${geom.scaleMax} scale`}
          </text>

          {/* Concentric Grid Rings */}
          {geom.rings.map((ring, idx) => {
            const isOuter = idx === geom.rings.length - 1;
            return (
              <polygon
                key={ring.levelValue}
                points={pointsToSvgString(ring.points)}
                fill="none"
                stroke={isOuter ? '#B8C4D1' : '#DCE3EA'}
                strokeWidth={isOuter ? 1.3 : 1}
              />
            );
          })}

          {/* Radial Spokes */}
          {geom.axes.map((axis) => (
            <line
              key={`spoke-${axis.index}`}
              x1={geom.cx}
              y1={geom.cy}
              x2={axis.outerEnd.x}
              y2={axis.outerEnd.y}
              stroke={hoveredIdx === axis.index ? rgbaString(accentColor, 0.45) : '#DCE3EA'}
              strokeWidth={hoveredIdx === axis.index ? 1.5 : 1}
            />
          ))}

          {/* Scale Tick Numbers (open wedge between axis 0 and axis 1) */}
          {geom.rings.map((ring) => (
            <text
              key={`tick-${ring.levelValue}`}
              x={ring.tickPos.x}
              y={ring.tickPos.y + 3.5}
              fontSize={10.5}
              fontWeight={500}
              fill="#657181"
              textAnchor="middle"
              direction="ltr"
            >
              {ring.label}
            </text>
          ))}

          {/* Data Polygon */}
          {geom.polygonPoints.length >= 2 && (
            <polygon
              points={pointsToSvgString(geom.polygonPoints)}
              fill={rgbaString(accentColor, 0.20)}
              stroke={accentColor}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
          )}

          {/* Axis Labels */}
          {geom.axes.map((axis) => (
            <g
              key={`label-${axis.index}`}
              onMouseEnter={() => setHoveredIdx(axis.index)}
              className="cursor-default"
            >
              <RadarAxisLabel
                axis={axis}
                effectiveDir={effectiveDir}
                isHighlighted={hoveredIdx === axis.index}
              />
            </g>
          ))}

          {/* Score Markers & Direct Value Labels */}
          {geom.axes.map((axis) => {
            const isHovered = hoveredIdx === axis.index;
            return (
              <g
                key={`marker-${axis.index}`}
                onMouseEnter={() => setHoveredIdx(axis.index)}
                className="cursor-pointer"
              >
                <circle
                  cx={axis.vertex.x}
                  cy={axis.vertex.y}
                  r={14}
                  fill="transparent"
                />
                <circle
                  cx={axis.vertex.x}
                  cy={axis.vertex.y}
                  r={isHovered ? 6 : 4.5}
                  fill={accentColor}
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                />
                <text
                  x={axis.scoreLabelPos.x}
                  y={axis.scoreLabelPos.y + 4}
                  textAnchor="middle"
                  direction="ltr"
                  fontSize={isHovered ? 13 : 12}
                  fontWeight={700}
                  fill={scoreColor}
                >
                  {axis.scoreText}
                </text>
              </g>
            );
          })}

          {/* Bottom Swatch Metadata Line */}
          <g>
            <text
              x={geom.cx}
              y={geom.height - 22}
              textAnchor="middle"
              direction="ltr"
              fontSize={11}
              fontWeight={500}
              fill="#657181"
            >
              {`${chart.key === 'potential' ? 'Potential' : 'Operational Requirements'}  ·  ${accentColor.toUpperCase()}  ·  ${geom.axes.length} dimensions`}
            </text>
          </g>
        </svg>
      </div>

      {/* Subtle Inspection Bar (shows hovered dimension detail; NO aggregate/average/total score!) */}
      <figcaption
        dir={effectiveDir}
        lang={chart.language}
        className={`min-h-[44px] px-4 py-2.5 border-t border-daxsara-border bg-daxsara-surface/40 flex items-center justify-between gap-3 text-xs ${
          effectiveDir === 'rtl' ? 'font-artifact-rtl' : 'font-artifact-ltr'
        }`}
      >
        {hoveredAxis ? (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-semibold text-daxsara-navy">
              <BidiText text={hoveredAxis.name} containerDir={effectiveDir} />
            </span>
            <span className="font-semibold tabular-nums" style={{ color: scoreColor }}>
              <bdi dir="ltr">{hoveredAxis.scoreText} / {geom.scaleMax}</bdi>
            </span>
            {hoveredAxis.level && (
              <span className="text-daxsara-muted">
                · <BidiText text={hoveredAxis.level} containerDir={effectiveDir} />
              </span>
            )}
            {hoveredAxis.description && (
              <span className="text-daxsara-muted">
                — <BidiText text={hoveredAxis.description} containerDir={effectiveDir} />
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-daxsara-muted">
            <span
              className="inline-block w-2.5 h-2.5 shrink-0"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] text-daxsara-ink tabular-nums" dir="ltr">
              {accentColor.toUpperCase()}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {effectiveDir === 'rtl'
                ? 'برای جزئیات روی هر محور قرار بگیرید'
                : 'Hover any vertex to inspect dimension details'}
            </span>
          </div>
        )}
      </figcaption>
    </figure>
  );
}
