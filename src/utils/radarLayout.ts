import type { RadarChartData, TextDirection } from '../types/eventProfile';
import { formatScore, hasRtlScript } from './bidiUtils';

export interface RadarPoint {
  x: number;
  y: number;
}

export interface RadarAxisGeometry {
  index: number;
  angleRad: number;
  angleDeg: number;
  cos: number;
  sin: number;
  outerEnd: RadarPoint;
  vertex: RadarPoint;
  scoreLabelPos: RadarPoint;
  labelAnchorPos: RadarPoint;
  textAnchor: 'start' | 'middle' | 'end';
  verticalAlign: 'top' | 'middle' | 'bottom';
  wrappedLines: string[];
  scoreText: string;
  id?: string;
  name: string;
  score: number;
  level?: string;
  description?: string;
}

export interface RadarRingGeometry {
  levelValue: number;
  ratio: number;
  label: string;
  points: RadarPoint[];
  tickPos: RadarPoint;
}

export interface RadarLayoutGeometry {
  width: number;
  height: number;
  cx: number;
  cy: number;
  radius: number;
  scaleMin: number;
  scaleMax: number;
  rings: RadarRingGeometry[];
  axes: RadarAxisGeometry[];
  polygonPoints: RadarPoint[];
  titleY: number;
  subtitleY: number;
}

/**
 * Wraps long axis labels cleanly into multiple lines without breaking words arbitrarily.
 */
export function wrapLabelText(label: string, maxCharsPerLine = 18, maxLines = 3): string[] {
  const cleaned = label.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [''];
  if (cleaned.length <= maxCharsPerLine) return [cleaned];

  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length > maxCharsPerLine + 4) {
        lines.push(word.slice(0, maxCharsPerLine));
        current = word.slice(maxCharsPerLine);
      } else {
        current = word;
      }
      continue;
    }

    if (`${current} ${word}`.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }

    if (lines.length === maxLines - 1) {
      // Keep remaining text on last line cleanly if short, else break naturally on ellipsis only if huge
      break;
    }
  }

  // Handle remaining words
  const consumedWords = lines.join(' ').split(' ').filter(Boolean).length;
  const remaining = words.slice(consumedWords).join(' ');
  if (lines.length === maxLines - 1 && remaining) {
    const finalLine = remaining.length > maxCharsPerLine + 10
      ? `${remaining.slice(0, maxCharsPerLine + 7).trim()}…`
      : remaining;
    lines.push(finalLine);
  } else if (current && lines.length < maxLines) {
    lines.push(current);
  }

  return lines.slice(0, maxLines);
}

/**
 * Builds evenly spaced ring values matching scale_min -> scale_max.
 * Standard 1–5 produces [1, 2, 3, 4, 5]. Custom ranges like 0–10 produce sensible clean ticks.
 */
export function computeScaleLevels(scaleMin: number, scaleMax: number): number[] {
  const span = scaleMax - scaleMin;
  if (span <= 0) return [scaleMin];

  if (Number.isInteger(scaleMin) && Number.isInteger(scaleMax) && span >= 2 && span <= 6) {
    const levels: number[] = [];
    for (let v = scaleMin; v <= scaleMax; v++) {
      levels.push(v);
    }
    return levels;
  }

  // Custom range (e.g., 0–10 or decimal range): 5 clean evenly spaced steps
  const steps = 5;
  const levels: number[] = [];
  for (let i = 1; i <= steps; i++) {
    const value = scaleMin + (span * i) / steps;
    levels.push(Number(value.toFixed(2)));
  }
  return levels;
}

/**
 * Maps a score into a normalized radial ratio [0.06..1.0] (or 0 at exact min when 0..max).
 * Standard Daxsara scale 1–5 maps 1 -> 0.20, 2 -> 0.40, 3 -> 0.60, 4 -> 0.80, 5 -> 1.00
 * so a score of 1 is visually legible on the innermost ring rather than collapsing to center point!
 */
export function scoreToRadiusRatio(score: number, scaleMin: number, scaleMax: number): number {
  const span = scaleMax - scaleMin;
  if (span <= 0) return 0;

  if (scaleMin === 0) {
    return Math.max(0, Math.min(1, score / scaleMax));
  }

  // For standard Daxsara 1–5 scale, place scaleMin on the 1st concentric ring (1/5 = 0.2)
  const steps = Number.isInteger(scaleMin) && Number.isInteger(scaleMax) && span >= 2 && span <= 6 ? span + 1 : 5;
  const innerFloor = 1 / steps;
  const normalized = Math.max(0, Math.min(1, (score - scaleMin) / span));
  return innerFloor + normalized * (1 - innerFloor);
}

/**
 * Shared deterministic radar chart geometry used identically by BOTH live SVG and Canvas2D PNG export.
 *
 * CRITICAL RTL RULE:
 * Chart geometry and axis order are NEVER mirrored or reversed in RTL mode.
 * Axis 0 starts at 12 o'clock (-90deg) and advances clockwise in exact JSON order.
 * Only text direction/bidi rendering of labels respects the language.
 */
export function computeRadarGeometry(
  chart: RadarChartData,
  effectiveDir: TextDirection,
  options: { width?: number; height?: number; radius?: number } = {},
): RadarLayoutGeometry {
  const width = options.width ?? 860;
  const height = options.height ?? 740;
  const cx = width / 2;
  const cy = height * 0.565;
  const radius = options.radius ?? 210;

  const { scale_min: scaleMin, scale_max: scaleMax, dimensions } = chart;
  const count = Math.max(dimensions.length, 1);

  const ringLevels = computeScaleLevels(scaleMin, scaleMax);
  const rings: RadarRingGeometry[] = ringLevels.map((levelValue) => {
    const ratio = scoreToRadiusRatio(levelValue, scaleMin, scaleMax);
    const points: RadarPoint[] = [];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
      points.push({
        x: cx + Math.cos(angle) * radius * ratio,
        y: cy + Math.sin(angle) * radius * ratio,
      });
    }
    const tickAngle = -Math.PI / 2 + Math.PI / count;
    return {
      levelValue,
      ratio,
      label: formatScore(levelValue),
      points,
      tickPos: {
        x: cx + Math.cos(tickAngle) * radius * ratio,
        y: cy + Math.sin(tickAngle) * radius * ratio,
      },
    };
  });

  const maxChars = count >= 10 ? 15 : 19;

  const axes: RadarAxisGeometry[] = dimensions.map((dim, index) => {
    // Fixed clockwise convention starting from 12 o'clock — NEVER reversed in RTL
    const angleRad = -Math.PI / 2 + (2 * Math.PI * index) / count;
    const angleDeg = (angleRad * 180) / Math.PI;
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);

    const outerEnd: RadarPoint = {
      x: cx + cos * radius,
      y: cy + sin * radius,
    };

    const ratio = scoreToRadiusRatio(dim.score, scaleMin, scaleMax);
    const vertex: RadarPoint = {
      x: cx + cos * radius * ratio,
      y: cy + sin * radius * ratio,
    };

    // Keep direct score value tucked cleanly just outside the vertex
    const scoreOffset = ratio > 0.88 ? -18 : 17;
    const scoreLabelPos: RadarPoint = {
      x: cx + cos * (radius * ratio + scoreOffset),
      y: cy + sin * (radius * ratio + scoreOffset),
    };

    // Place axis label outside plotting area with generous margin
    const labelDist = radius + (Math.abs(sin) > 0.85 ? 36 : 38);
    const labelAnchorPos: RadarPoint = {
      x: cx + cos * labelDist,
      y: cy + sin * labelDist,
    };

    // Horizontal alignment is geometric (based on side of chart), NOT reversed by RTL!
    let textAnchor: 'start' | 'middle' | 'end' = 'middle';
    if (cos > 0.2) {
      textAnchor = 'start';
    } else if (cos < -0.2) {
      textAnchor = 'end';
    }

    let verticalAlign: 'top' | 'middle' | 'bottom' = 'middle';
    if (sin < -0.78) {
      verticalAlign = 'bottom';
    } else if (sin > 0.78) {
      verticalAlign = 'top';
    }

    const labelIsRtl = effectiveDir === 'rtl' || hasRtlScript(dim.name);
    const wrappedLines = wrapLabelText(dim.name, labelIsRtl ? maxChars + 2 : maxChars, 3);

    return {
      index,
      angleRad,
      angleDeg,
      cos,
      sin,
      outerEnd,
      vertex,
      scoreLabelPos,
      labelAnchorPos,
      textAnchor,
      verticalAlign,
      wrappedLines,
      scoreText: formatScore(dim.score),
      id: dim.id,
      name: dim.name,
      score: dim.score,
      level: dim.level,
      description: dim.description,
    };
  });

  const polygonPoints = axes.map((a) => a.vertex);

  return {
    width,
    height,
    cx,
    cy,
    radius,
    scaleMin,
    scaleMax,
    rings,
    axes,
    polygonPoints,
    titleY: 46,
    subtitleY: 72,
  };
}

export function pointsToSvgString(points: RadarPoint[]): string {
  return points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}
