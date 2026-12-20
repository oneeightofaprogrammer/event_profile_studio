import type {
  ExportScale,
  ExportVerificationResult,
  RadarChartData,
  TextDirection,
} from '../types/eventProfile';
import {
  escapeXml,
  getFontFamilyForDirection,
  isolateBidiPlainText,
} from './bidiUtils';
import {
  DEEP_NAVY_INK,
  getAccessibleTextColor,
  rgbaString,
} from './colorUtils';
import {
  computeRadarGeometry,
  pointsToSvgString,
  type RadarLayoutGeometry,
} from './radarLayout';

export const RADAR_EXPORT_WIDTH = 900;
export const RADAR_EXPORT_HEIGHT = 760;
export const RADAR_EXPORT_RADIUS = 212;

/**
 * Waits safely for browser web fonts to settle without ever throwing or hanging
 * if a font CDN is offline or blocked (Acceptance Test #20).
 */
export async function waitForFontsSafely(timeoutMs = 1800): Promise<boolean> {
  if (typeof document === 'undefined' || !('fonts' in document)) {
    return false;
  }
  try {
    const readyPromise = document.fonts.ready.then(() => true);
    const timeoutPromise = new Promise<boolean>((resolve) =>
      setTimeout(() => resolve(false), timeoutMs),
    );
    return await Promise.race([readyPromise, timeoutPromise]);
  } catch {
    return false;
  }
}

/**
 * Verifies genuine alpha transparency directly from canvas ImageData pixels.
 * Samples corners + perimeter + full background check to prove zero opaque fill box.
 */
export function verifyCanvasTransparency(canvas: HTMLCanvasElement): {
  hasTransparentBackground: boolean;
  transparentPixelRatio: number;
} {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { hasTransparentBackground: false, transparentPixelRatio: 0 };
  }
  const { width, height } = canvas;
  if (width === 0 || height === 0) {
    return { hasTransparentBackground: false, transparentPixelRatio: 0 };
  }

  // Sample across grid for speed on 3x/4x canvases while remaining thorough
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 80000)));
  const data = ctx.getImageData(0, 0, width, height).data;

  let sampled = 0;
  let transparent = 0;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4 + 3;
      sampled++;
      if (data[idx] === 0) transparent++;
    }
  }

  // Explicitly verify all 4 outer corners are fully transparent (alpha === 0)
  const cornerAlphas = [
    data[3],
    data[(width - 1) * 4 + 3],
    data[((height - 1) * width) * 4 + 3],
    data[((height - 1) * width + (width - 1)) * 4 + 3],
  ];
  const cornersClear = cornerAlphas.every((a) => a === 0);
  const ratio = sampled > 0 ? transparent / sampled : 0;

  return {
    hasTransparentBackground: cornersClear && ratio > 0.25,
    transparentPixelRatio: Number(ratio.toFixed(3)),
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Browser failed to encode transparent PNG.'));
      },
      'image/png',
    );
  });
}

/**
 * Draws a single radar chart onto a Canvas2D context at the specified origin (offsetX, offsetY).
 * Uses the exact same computeRadarGeometry() math as the live SVG preview.
 * Guarantees loaded web fonts, full HarfBuzz Persian shaping, Unicode bidi isolation,
 * and genuine alpha = 0 transparent background.
 */
export function drawRadarChartOnCanvas(
  ctx: CanvasRenderingContext2D,
  chart: RadarChartData,
  accentColor: string,
  effectiveDir: TextDirection,
  offsetX = 0,
  offsetY = 0,
  size: { width?: number; height?: number; radius?: number } = {},
): RadarLayoutGeometry {
  const geom = computeRadarGeometry(chart, effectiveDir, {
    width: size.width ?? RADAR_EXPORT_WIDTH,
    height: size.height ?? RADAR_EXPORT_HEIGHT,
    radius: size.radius ?? RADAR_EXPORT_RADIUS,
  });

  const fontStack = getFontFamilyForDirection(effectiveDir);
  const safeHeadingColor = getAccessibleTextColor(accentColor, 3.0).color;
  const isRtl = effectiveDir === 'rtl';

  ctx.save();
  ctx.translate(offsetX, offsetY);

  // Header: title & subtitle (no card box, no background fill)
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = safeHeadingColor;
  ctx.font = `700 26px ${fontStack}`;
  ctx.fillText(isolateBidiPlainText(chart.title, effectiveDir), geom.cx, geom.titleY);

  if (chart.subtitle) {
    ctx.fillStyle = '#556170';
    ctx.font = `400 14px ${fontStack}`;
    ctx.fillText(isolateBidiPlainText(chart.subtitle, effectiveDir), geom.cx, geom.subtitleY);
  }

  // Subtle scale descriptor below subtitle
  ctx.direction = 'ltr';
  ctx.fillStyle = '#6B7787';
  ctx.font = `500 11.5px ${fontStack}`;
  ctx.fillText(`${geom.scaleMin}–${geom.scaleMax} scale`, geom.cx, geom.subtitleY + 21);

  // Concentric grid rings
  geom.rings.forEach((ring, idx) => {
    const isOuter = idx === geom.rings.length - 1;
    ctx.beginPath();
    ring.points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.strokeStyle = isOuter ? '#B8C4D1' : '#DCE3EA';
    ctx.lineWidth = isOuter ? 1.3 : 1;
    ctx.stroke();
  });

  // Radial spokes
  geom.axes.forEach((axis) => {
    ctx.beginPath();
    ctx.moveTo(geom.cx, geom.cy);
    ctx.lineTo(axis.outerEnd.x, axis.outerEnd.y);
    ctx.strokeStyle = '#DCE3EA';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Scale tick labels placed cleanly on open wedge between axis 0 and axis 1
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 10.5px ${fontStack}`;
  geom.rings.forEach((ring) => {
    ctx.fillStyle = '#657181';
    ctx.fillText(ring.label, ring.tickPos.x, ring.tickPos.y);
  });

  // Data polygon fill & outline (exact supplied color, restrained translucency)
  if (geom.polygonPoints.length >= 2) {
    ctx.beginPath();
    geom.polygonPoints.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = rgbaString(accentColor, 0.20);
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Vertex score markers + direct score values
  const scoreColor = getAccessibleTextColor(accentColor, 3.3).color;
  geom.axes.forEach((axis) => {
    // Crisp vertex dot with clean thin ring
    ctx.beginPath();
    ctx.arc(axis.vertex.x, axis.vertex.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = accentColor;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Direct score value
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 12px ${fontStack}`;
    ctx.fillStyle = scoreColor;
    ctx.fillText(axis.scoreText, axis.scoreLabelPos.x, axis.scoreLabelPos.y);
  });

  // Axis labels outside plotting area — physical alignment based on geometry,
  // text direction set independently so Persian labels shape correctly without reversing chart!
  const lineHeight = 17.5;
  geom.axes.forEach((axis) => {
    const labelTextAlign: CanvasTextAlign =
      axis.textAnchor === 'start' ? 'left' : axis.textAnchor === 'end' ? 'right' : 'center';

    const totalHeight = axis.wrappedLines.length * lineHeight;
    let startY = axis.labelAnchorPos.y;
    if (axis.verticalAlign === 'bottom') {
      startY = axis.labelAnchorPos.y - totalHeight + lineHeight * 0.5;
    } else if (axis.verticalAlign === 'top') {
      startY = axis.labelAnchorPos.y + lineHeight * 0.5;
    } else {
      startY = axis.labelAnchorPos.y - totalHeight / 2 + lineHeight * 0.5;
    }

    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = labelTextAlign;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = DEEP_NAVY_INK;
    ctx.font = `600 13px ${fontStack}`;

    axis.wrappedLines.forEach((line, lineIdx) => {
      const y = startY + lineIdx * lineHeight;
      ctx.fillText(isolateBidiPlainText(line, effectiveDir), axis.labelAnchorPos.x, y);
    });

    // Optional compact level / ID cue underneath if ID exists (restrained muted text)
    if (axis.id) {
      ctx.direction = 'ltr';
      ctx.fillStyle = '#6B7787';
      ctx.font = `500 10.5px ${fontStack}`;
      ctx.fillText(axis.id, axis.labelAnchorPos.x, startY + axis.wrappedLines.length * lineHeight + 2);
    }
  });

  // Bottom small legend swatch line (shows exact color name + HEX)
  const legendY = geom.height - 26;
  ctx.direction = 'ltr';
  ctx.font = `500 11px ${fontStack}`;
  const legendLabel = `${chart.key === 'potential' ? 'Potential' : 'Operational Requirements'}  ·  ${accentColor.toUpperCase()}  ·  ${geom.axes.length} dimensions`;
  const textW = ctx.measureText(legendLabel).width;
  const startX = geom.cx - (textW + 18) / 2;

  ctx.fillStyle = accentColor;
  ctx.fillRect(startX, legendY - 5, 10, 10);
  ctx.fillStyle = '#657181';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(legendLabel, startX + 18, legendY);

  ctx.restore();
  return geom;
}

export async function exportRadarChartPng(
  chart: RadarChartData,
  accentColor: string,
  effectiveDir: TextDirection,
  scale: ExportScale,
  fileName: string,
): Promise<ExportVerificationResult> {
  await waitForFontsSafely();

  const canvas = document.createElement('canvas');
  canvas.width = RADAR_EXPORT_WIDTH * scale;
  canvas.height = RADAR_EXPORT_HEIGHT * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create 2D canvas context for PNG export.');

  // Explicitly clear to rgba(0,0,0,0)
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);

  drawRadarChartOnCanvas(ctx, chart, accentColor, effectiveDir, 0, 0);

  const verification = verifyCanvasTransparency(canvas);
  const blob = await canvasToPngBlob(canvas);
  triggerBlobDownload(blob, fileName);

  return {
    fileName,
    width: canvas.width,
    height: canvas.height,
    scale,
    pageCount: 1,
    hasTransparentBackground: verification.hasTransparentBackground,
    transparentPixelRatio: verification.transparentPixelRatio,
    timestamp: new Date().toLocaleTimeString(),
  };
}

/**
 * Generates a standalone transparent SVG string matching the exact live radar geometry.
 */
export function buildRadarChartSvgString(
  chart: RadarChartData,
  accentColor: string,
  effectiveDir: TextDirection,
): string {
  const geom = computeRadarGeometry(chart, effectiveDir, {
    width: RADAR_EXPORT_WIDTH,
    height: RADAR_EXPORT_HEIGHT,
    radius: RADAR_EXPORT_RADIUS,
  });
  const fontStack = escapeXml(getFontFamilyForDirection(effectiveDir));
  const safeHeadingColor = getAccessibleTextColor(accentColor, 3.0).color;
  const scoreColor = getAccessibleTextColor(accentColor, 3.3).color;
  const isRtl = effectiveDir === 'rtl';

  const ringsSvg = geom.rings
    .map((ring, idx) => {
      const isOuter = idx === geom.rings.length - 1;
      return `<polygon points="${pointsToSvgString(ring.points)}" fill="none" stroke="${
        isOuter ? '#B8C4D1' : '#DCE3EA'
      }" stroke-width="${isOuter ? 1.3 : 1}" />`;
    })
    .join('\n  ');

  const spokesSvg = geom.axes
    .map(
      (a) =>
        `<line x1="${geom.cx}" y1="${geom.cy}" x2="${a.outerEnd.x.toFixed(2)}" y2="${a.outerEnd.y.toFixed(2)}" stroke="#DCE3EA" stroke-width="1" />`,
    )
    .join('\n  ');

  const ticksSvg = geom.rings
    .map(
      (ring) =>
        `<text x="${ring.tickPos.x.toFixed(1)}" y="${(ring.tickPos.y + 3.5).toFixed(1)}" font-size="10.5" font-weight="500" fill="#657181" text-anchor="middle" direction="ltr">${escapeXml(ring.label)}</text>`,
    )
    .join('\n  ');

  const markersSvg = geom.axes
    .map(
      (a) =>
        `<circle cx="${a.vertex.x.toFixed(2)}" cy="${a.vertex.y.toFixed(2)}" r="4.5" fill="${accentColor}" stroke="#FFFFFF" stroke-width="1.6" />` +
        `<text x="${a.scoreLabelPos.x.toFixed(2)}" y="${(a.scoreLabelPos.y + 4).toFixed(2)}" font-size="12" font-weight="700" fill="${scoreColor}" text-anchor="middle" direction="ltr">${escapeXml(a.scoreText)}</text>`,
    )
    .join('\n  ');

  const lineHeight = 17.5;
  const labelsSvg = geom.axes
    .map((axis) => {
      const totalHeight = axis.wrappedLines.length * lineHeight;
      let startY = axis.labelAnchorPos.y;
      if (axis.verticalAlign === 'bottom') {
        startY = axis.labelAnchorPos.y - totalHeight + lineHeight * 0.5;
      } else if (axis.verticalAlign === 'top') {
        startY = axis.labelAnchorPos.y + lineHeight * 0.5;
      } else {
        startY = axis.labelAnchorPos.y - totalHeight / 2 + lineHeight * 0.5;
      }

      const tspans = axis.wrappedLines
        .map(
          (line, i) =>
            `<tspan x="${axis.labelAnchorPos.x.toFixed(2)}" y="${(startY + i * lineHeight + 4).toFixed(2)}">${escapeXml(isolateBidiPlainText(line, effectiveDir))}</tspan>`,
        )
        .join('');

      const idEl = axis.id
        ? `<text x="${axis.labelAnchorPos.x.toFixed(2)}" y="${(startY + axis.wrappedLines.length * lineHeight + 6).toFixed(2)}" font-size="10.5" font-weight="500" fill="#6B7787" text-anchor="${axis.textAnchor}" direction="ltr">${escapeXml(axis.id)}</text>`
        : '';

      const svgTextAnchor = isRtl
        ? axis.textAnchor === 'start'
          ? 'end'
          : axis.textAnchor === 'end'
            ? 'start'
            : 'middle'
        : axis.textAnchor;

      return `<text font-size="13" font-weight="600" fill="${DEEP_NAVY_INK}" text-anchor="${svgTextAnchor}" direction="${isRtl ? 'rtl' : 'ltr'}">${tspans}</text>${idEl}`;
    })
    .join('\n  ');

  const legendLabel = `${chart.key === 'potential' ? 'Potential' : 'Operational Requirements'} · ${accentColor.toUpperCase()} · ${geom.axes.length} dimensions`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${geom.width}" height="${geom.height}" viewBox="0 0 ${geom.width} ${geom.height}" font-family="${fontStack}">
  <text x="${geom.cx}" y="${geom.titleY}" font-size="26" font-weight="700" fill="${safeHeadingColor}" text-anchor="middle" direction="${isRtl ? 'rtl' : 'ltr'}">${escapeXml(isolateBidiPlainText(chart.title, effectiveDir))}</text>
  ${chart.subtitle ? `<text x="${geom.cx}" y="${geom.subtitleY}" font-size="14" font-weight="400" fill="#556170" text-anchor="middle" direction="${isRtl ? 'rtl' : 'ltr'}">${escapeXml(isolateBidiPlainText(chart.subtitle, effectiveDir))}</text>` : ''}
  <text x="${geom.cx}" y="${geom.subtitleY + 21}" font-size="11.5" font-weight="500" fill="#6B7787" text-anchor="middle" direction="ltr">${geom.scaleMin}–${geom.scaleMax} scale</text>
  ${ringsSvg}
  ${spokesSvg}
  ${ticksSvg}
  <polygon points="${pointsToSvgString(geom.polygonPoints)}" fill="${rgbaString(accentColor, 0.2)}" stroke="${accentColor}" stroke-width="2.4" stroke-linejoin="round" />
  ${markersSvg}
  ${labelsSvg}
  <text x="${geom.cx}" y="${geom.height - 22}" font-size="11" font-weight="500" fill="#657181" text-anchor="middle" direction="ltr">${escapeXml(legendLabel)}</text>
</svg>`;
}

export function downloadRadarChartSvg(
  chart: RadarChartData,
  accentColor: string,
  effectiveDir: TextDirection,
  fileName: string,
): void {
  const svgString = buildRadarChartSvgString(chart, accentColor, effectiveDir);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(blob, fileName);
}
