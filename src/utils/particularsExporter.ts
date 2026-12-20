import type {
  EventPalette,
  ExportScale,
  ExportVerificationResult,
  ParsedEventProfile,
  RichContentBlock,
  TextDirection,
} from '../types/eventProfile';
import {
  getFontFamilyForDirection,
  isolateBidiPlainText,
} from './bidiUtils';
import {
  DEEP_NAVY_INK,
  getAccessibleTextColor,
  mixWithWhite,
  rgbaString,
} from './colorUtils';
import {
  canvasToPngBlob,
  drawRadarChartOnCanvas,
  RADAR_EXPORT_HEIGHT,
  RADAR_EXPORT_WIDTH,
  triggerBlobDownload,
  verifyCanvasTransparency,
  waitForFontsSafely,
} from './canvasExportUtils';

export const PARTICULARS_PAGE_WIDTH = 960;
export const PARTICULARS_MAX_PAGE_HEIGHT = 1320;
const PAGE_PAD_X = 56;
const PAGE_PAD_Y = 52;
const CONTENT_WIDTH = PARTICULARS_PAGE_WIDTH - PAGE_PAD_X * 2;

type DrawOp = {
  height: number;
  keepWithNext?: boolean;
  draw: (ctx: CanvasRenderingContext2D, y: number) => void;
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
): string[] {
  ctx.font = font;
  const paragraphs = text.split('\n');
  const allLines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      allLines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) allLines.push(current);
        // Handle extremely long unbroken tokens (like URLs)
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) allLines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) allLines.push(current);
  }

  return allLines.length > 0 ? allLines : [''];
}

function drawInlineDivider(ctx: CanvasRenderingContext2D, y: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAGE_PAD_X, y);
  ctx.lineTo(PAGE_PAD_X + CONTENT_WIDTH, y);
  ctx.stroke();
  ctx.restore();
}

function buildParticularsOps(
  measureCtx: CanvasRenderingContext2D,
  profile: ParsedEventProfile,
  particularsColor: string,
  effectiveDir: TextDirection,
): DrawOp[] {
  const isRtl = effectiveDir === 'rtl';
  const fontStack = getFontFamilyForDirection(effectiveDir);
  const safeAccentText = getAccessibleTextColor(particularsColor, 3.2).color;
  const softTint = rgbaString(particularsColor, 0.06);
  const subtleBorder = mixWithWhite(particularsColor, 0.22);

  const startX = isRtl ? PAGE_PAD_X + CONTENT_WIDTH : PAGE_PAD_X;
  const align: CanvasTextAlign = isRtl ? 'right' : 'left';
  measureCtx.direction = isRtl ? 'rtl' : 'ltr';

  const ops: DrawOp[] = [];

  // Document Header Block
  const kickerText = isolateBidiPlainText(
    [profile.particulars.title, profile.event.event_type].filter(Boolean).join('  ·  '),
    effectiveDir,
  );
  const titleFont = `700 30px ${fontStack}`;
  const subtitleFont = `400 15px ${fontStack}`;
  const metaFont = `500 12.5px ${fontStack}`;
  const titleLines = wrapCanvasText(measureCtx, profile.event.title, CONTENT_WIDTH, titleFont);
  const subtitleLines = profile.event.subtitle
    ? wrapCanvasText(measureCtx, profile.event.subtitle, CONTENT_WIDTH, subtitleFont)
    : [];

  const metaParts = [
    profile.event.date,
    profile.event.duration,
    profile.event.venue,
    profile.event.location,
  ].filter(Boolean) as string[];
  const metaLine = metaParts.join('  ·  ');
  const metaLines = metaLine ? wrapCanvasText(measureCtx, metaLine, CONTENT_WIDTH, metaFont) : [];

  const headerHeight =
    26 +
    titleLines.length * 40 +
    (subtitleLines.length ? subtitleLines.length * 24 + 8 : 0) +
    (metaLines.length ? metaLines.length * 20 + 14 : 0) +
    22;

  ops.push({
    height: headerHeight,
    keepWithNext: true,
    draw: (ctx, y) => {
      ctx.save();
      ctx.direction = isRtl ? 'rtl' : 'ltr';
      ctx.textAlign = align;
      ctx.textBaseline = 'top';

      // Top thin accent rule (clean Daxsara editorial header)
      ctx.fillStyle = particularsColor;
      ctx.fillRect(PAGE_PAD_X, y, CONTENT_WIDTH, 3);

      let cy = y + 16;
      ctx.font = `600 12px ${fontStack}`;
      ctx.fillStyle = safeAccentText;
      ctx.fillText(kickerText, startX, cy);
      cy += 22;

      ctx.font = titleFont;
      ctx.fillStyle = DEEP_NAVY_INK;
      titleLines.forEach((line) => {
        ctx.fillText(isolateBidiPlainText(line, effectiveDir), startX, cy);
        cy += 40;
      });

      if (subtitleLines.length) {
        cy += 4;
        ctx.font = subtitleFont;
        ctx.fillStyle = '#4B5665';
        subtitleLines.forEach((line) => {
          ctx.fillText(isolateBidiPlainText(line, effectiveDir), startX, cy);
          cy += 24;
        });
      }

      if (metaLines.length) {
        cy += 10;
        ctx.font = metaFont;
        ctx.fillStyle = '#657181';
        metaLines.forEach((line) => {
          ctx.fillText(isolateBidiPlainText(line, effectiveDir), startX, cy);
          cy += 20;
        });
      }

      drawInlineDivider(ctx, y + headerHeight - 10, '#D9E0E7');
      ctx.restore();
    },
  });

  if (profile.particulars.sections.length === 0) {
    const emptyText =
      effectiveDir === 'rtl'
        ? 'بخشی برای مشخصات رویداد در JSON وارد نشده است.'
        : 'No Event Particulars sections were supplied in the input JSON.';
    ops.push({
      height: 64,
      draw: (ctx, y) => {
        ctx.save();
        ctx.direction = isRtl ? 'rtl' : 'ltr';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.font = `400 14.5px ${fontStack}`;
        ctx.fillStyle = '#657181';
        ctx.fillText(emptyText, startX, y + 18);
        ctx.restore();
      },
    });
  }

  const pushBlock = (block: RichContentBlock) => {
    switch (block.type) {
      case 'heading': {
        const isH2 = block.level === 2;
        const hFont = isH2 ? `700 19px ${fontStack}` : `600 15.5px ${fontStack}`;
        const lines = wrapCanvasText(measureCtx, block.text, CONTENT_WIDTH, hFont);
        const lh = isH2 ? 28 : 24;
        ops.push({
          height: lines.length * lh + 14,
          keepWithNext: true,
          draw: (ctx, y) => {
            ctx.save();
            ctx.direction = isRtl ? 'rtl' : 'ltr';
            ctx.textAlign = align;
            ctx.textBaseline = 'top';
            ctx.font = hFont;
            ctx.fillStyle = safeAccentText;
            lines.forEach((line, i) => {
              ctx.fillText(isolateBidiPlainText(line, effectiveDir), startX, y + 6 + i * lh);
            });
            ctx.restore();
          },
        });
        break;
      }

      case 'paragraph': {
        const pFont = `400 14.5px ${fontStack}`;
        const lines = wrapCanvasText(measureCtx, block.text, CONTENT_WIDTH, pFont);
        const lh = 24;
        ops.push({
          height: lines.length * lh + 14,
          draw: (ctx, y) => {
            ctx.save();
            ctx.direction = isRtl ? 'rtl' : 'ltr';
            ctx.textAlign = align;
            ctx.textBaseline = 'top';
            ctx.font = pFont;
            ctx.fillStyle = '#202833';
            lines.forEach((line, i) => {
              if (line) ctx.fillText(isolateBidiPlainText(line, effectiveDir), startX, y + 2 + i * lh);
            });
            ctx.restore();
          },
        });
        break;
      }

      case 'key_value': {
        const cols = 2;
        const colGap = 24;
        const colWidth = (CONTENT_WIDTH - colGap) / cols;
        const labelFont = `600 12px ${fontStack}`;
        const valFont = `500 14px ${fontStack}`;

        for (let i = 0; i < block.items.length; i += cols) {
          const pair = block.items.slice(i, i + cols);
          const measured = pair.map((item) => {
            const labelLines = item.label
              ? wrapCanvasText(measureCtx, item.label, colWidth - 16, labelFont)
              : [];
            const valLines = wrapCanvasText(measureCtx, item.value, colWidth - 16, valFont);
            const h = labelLines.length * 18 + valLines.length * 22 + 20;
            return { item, labelLines, valLines, h };
          });
          const rowHeight = Math.max(...measured.map((m) => m.h)) + 10;

          ops.push({
            height: rowHeight,
            draw: (ctx, y) => {
              ctx.save();
              ctx.direction = isRtl ? 'rtl' : 'ltr';
              ctx.textAlign = align;
              ctx.textBaseline = 'top';

              measured.forEach((m, colIdx) => {
                // Mirror column placement for RTL reading order
                const boxX = isRtl
                  ? PAGE_PAD_X + CONTENT_WIDTH - colWidth - colIdx * (colWidth + colGap)
                  : PAGE_PAD_X + colIdx * (colWidth + colGap);
                const textX = isRtl ? boxX + colWidth - 10 : boxX + 10;

                // Subtle bottom rule per fact (editorial specification layout — no heavy cards!)
                ctx.strokeStyle = '#E5EBF1';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(boxX, y + rowHeight - 8);
                ctx.lineTo(boxX + colWidth, y + rowHeight - 8);
                ctx.stroke();

                let cy = y + 4;
                if (m.labelLines.length) {
                  ctx.font = labelFont;
                  ctx.fillStyle = safeAccentText;
                  m.labelLines.forEach((line) => {
                    ctx.fillText(isolateBidiPlainText(line, effectiveDir), textX, cy);
                    cy += 18;
                  });
                }
                ctx.font = valFont;
                ctx.fillStyle = '#202833';
                m.valLines.forEach((line) => {
                  ctx.fillText(isolateBidiPlainText(line, effectiveDir), textX, cy);
                  cy += 22;
                });
              });

              ctx.restore();
            },
          });
        }
        ops.push({ height: 8, draw: () => {} });
        break;
      }

      case 'bullet_list':
      case 'numbered_list': {
        const isOrdered = block.type === 'numbered_list';
        const bodyFont = `400 14px ${fontStack}`;
        const labelFont = `600 14px ${fontStack}`;
        const indent = 24;
        const textMaxW = CONTENT_WIDTH - indent;

        block.items.forEach((entry, idx) => {
          const composed = entry.label ? `${entry.label}: ${entry.text}` : entry.text;
          const lines = wrapCanvasText(measureCtx, composed, textMaxW, bodyFont);
          const lh = 22.5;
          const itemH = lines.length * lh + 8;

          ops.push({
            height: itemH,
            draw: (ctx, y) => {
              ctx.save();
              ctx.direction = isRtl ? 'rtl' : 'ltr';
              ctx.textBaseline = 'top';

              const markerX = isRtl ? PAGE_PAD_X + CONTENT_WIDTH - 4 : PAGE_PAD_X + 4;
              const contentX = isRtl ? PAGE_PAD_X + CONTENT_WIDTH - indent : PAGE_PAD_X + indent;

              if (isOrdered) {
                ctx.font = labelFont;
                ctx.fillStyle = safeAccentText;
                ctx.textAlign = align;
                ctx.fillText(`${idx + 1}.`, markerX, y + 2);
              } else {
                ctx.fillStyle = particularsColor;
                ctx.fillRect(
                  isRtl ? markerX - 5 : markerX,
                  y + 9,
                  5,
                  5,
                );
              }

              ctx.font = bodyFont;
              ctx.fillStyle = '#202833';
              ctx.textAlign = align;
              lines.forEach((line, li) => {
                ctx.fillText(isolateBidiPlainText(line, effectiveDir), contentX, y + 2 + li * lh);
              });

              ctx.restore();
            },
          });
        });
        ops.push({ height: 8, draw: () => {} });
        break;
      }

      case 'callout': {
        const padX = 20;
        const padY = 14;
        const titleFont = `700 13.5px ${fontStack}`;
        const bodyFont = `400 13.5px ${fontStack}`;
        const innerW = CONTENT_WIDTH - padX * 2;
        const titleLines = block.title
          ? wrapCanvasText(measureCtx, block.title, innerW, titleFont)
          : [];
        const bodyLines = wrapCanvasText(measureCtx, block.text, innerW, bodyFont);
        const h = padY * 2 + titleLines.length * 20 + (titleLines.length ? 4 : 0) + bodyLines.length * 22 + 10;

        ops.push({
          height: h,
          draw: (ctx, y) => {
            ctx.save();
            // Subtle all-around hairline border + soft surface tint (no thick left stripe)
            ctx.fillStyle = softTint;
            ctx.fillRect(PAGE_PAD_X, y + 2, CONTENT_WIDTH, h - 10);
            ctx.strokeStyle = subtleBorder;
            ctx.lineWidth = 1;
            ctx.strokeRect(PAGE_PAD_X + 0.5, y + 2.5, CONTENT_WIDTH - 1, h - 11);

            ctx.direction = isRtl ? 'rtl' : 'ltr';
            ctx.textAlign = align;
            ctx.textBaseline = 'top';
            const tx = isRtl ? PAGE_PAD_X + CONTENT_WIDTH - padX : PAGE_PAD_X + padX;
            let cy = y + 2 + padY;

            if (titleLines.length) {
              ctx.font = titleFont;
              ctx.fillStyle = safeAccentText;
              titleLines.forEach((line) => {
                ctx.fillText(isolateBidiPlainText(line, effectiveDir), tx, cy);
                cy += 20;
              });
              cy += 4;
            }
            ctx.font = bodyFont;
            ctx.fillStyle = '#202833';
            bodyLines.forEach((line) => {
              ctx.fillText(isolateBidiPlainText(line, effectiveDir), tx, cy);
              cy += 22;
            });
            ctx.restore();
          },
        });
        break;
      }

      case 'divider': {
        ops.push({
          height: 22,
          draw: (ctx, y) => {
            drawInlineDivider(ctx, y + 11, '#D9E0E7');
          },
        });
        break;
      }

      case 'table': {
        const colCount = Math.max(
          block.headers.length,
          ...block.rows.map((r) => r.length),
          1,
        );
        const colW = CONTENT_WIDTH / colCount;
        const headerFont = `600 12px ${fontStack}`;
        const cellFont = `400 12.5px ${fontStack}`;
        const cellPadX = 12;

        if (block.caption) {
          ops.push({
            height: 24,
            keepWithNext: true,
            draw: (ctx, y) => {
              ctx.save();
              ctx.direction = isRtl ? 'rtl' : 'ltr';
              ctx.textAlign = align;
              ctx.textBaseline = 'top';
              ctx.font = `500 12px ${fontStack}`;
              ctx.fillStyle = '#657181';
              ctx.fillText(isolateBidiPlainText(block.caption!, effectiveDir), startX, y + 4);
              ctx.restore();
            },
          });
        }

        const headerLinesList = block.headers.map((h) =>
          wrapCanvasText(measureCtx, h, colW - cellPadX * 2, headerFont),
        );
        const headerH =
          block.headers.length > 0
            ? Math.max(...headerLinesList.map((l) => l.length), 1) * 18 + 16
            : 0;

        if (headerH > 0) {
          ops.push({
            height: headerH,
            keepWithNext: true,
            draw: (ctx, y) => {
              ctx.save();
              ctx.fillStyle = softTint;
              ctx.fillRect(PAGE_PAD_X, y, CONTENT_WIDTH, headerH);
              ctx.strokeStyle = particularsColor;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(PAGE_PAD_X, y + headerH);
              ctx.lineTo(PAGE_PAD_X + CONTENT_WIDTH, y + headerH);
              ctx.stroke();

              ctx.direction = isRtl ? 'rtl' : 'ltr';
              ctx.textAlign = align;
              ctx.textBaseline = 'top';
              ctx.font = headerFont;
              ctx.fillStyle = safeAccentText;

              headerLinesList.forEach((lines, ci) => {
                const cellX = isRtl
                  ? PAGE_PAD_X + CONTENT_WIDTH - ci * colW - cellPadX
                  : PAGE_PAD_X + ci * colW + cellPadX;
                lines.forEach((line, li) => {
                  ctx.fillText(isolateBidiPlainText(line, effectiveDir), cellX, y + 8 + li * 18);
                });
              });
              ctx.restore();
            },
          });
        }

        block.rows.forEach((row) => {
          const cellLines = Array.from({ length: colCount }, (_, ci) =>
            wrapCanvasText(measureCtx, row[ci] ?? '', colW - cellPadX * 2, cellFont),
          );
          const rowH = Math.max(...cellLines.map((l) => l.length), 1) * 19 + 16;
          ops.push({
            height: rowH,
            draw: (ctx, y) => {
              ctx.save();
              ctx.direction = isRtl ? 'rtl' : 'ltr';
              ctx.textAlign = align;
              ctx.textBaseline = 'top';
              ctx.font = cellFont;
              ctx.fillStyle = '#202833';

              cellLines.forEach((lines, ci) => {
                const cellX = isRtl
                  ? PAGE_PAD_X + CONTENT_WIDTH - ci * colW - cellPadX
                  : PAGE_PAD_X + ci * colW + cellPadX;
                lines.forEach((line, li) => {
                  ctx.fillText(isolateBidiPlainText(line, effectiveDir), cellX, y + 8 + li * 19);
                });
              });

              drawInlineDivider(ctx, y + rowH, '#E5EBF1');
              ctx.restore();
            },
          });
        });

        ops.push({ height: 14, draw: () => {} });
        break;
      }
    }
  };

  profile.particulars.sections.forEach((section, sIdx) => {
    if (sIdx > 0) {
      ops.push({ height: 14, draw: () => {} });
    }
    if (section.heading) {
      const hFont = `700 17.5px ${fontStack}`;
      const lines = wrapCanvasText(measureCtx, section.heading, CONTENT_WIDTH, hFont);
      const hHeight = lines.length * 26 + 20;
      ops.push({
        height: hHeight,
        keepWithNext: true,
        draw: (ctx, y) => {
          ctx.save();
          ctx.direction = isRtl ? 'rtl' : 'ltr';
          ctx.textAlign = align;
          ctx.textBaseline = 'top';
          ctx.font = hFont;
          ctx.fillStyle = safeAccentText;
          lines.forEach((line, i) => {
            ctx.fillText(isolateBidiPlainText(line, effectiveDir), startX, y + 8 + i * 26);
          });
          drawInlineDivider(ctx, y + hHeight - 6, mixWithWhite(particularsColor, 0.35));
          ctx.restore();
        },
      });
    }

    section.blocks.forEach(pushBlock);
  });

  // Footer metadata & notes
  const { profile_version, assessment_date, notes } = profile.metadata;
  if (profile_version || assessment_date || notes) {
    const metaHeader = [
      profile_version ? `Profile v${profile_version}` : '',
      assessment_date ? `Assessed ${assessment_date}` : '',
      `Palette ${particularsColor.toUpperCase()}`,
    ]
      .filter(Boolean)
      .join('  ·  ');
    const noteFont = `400 12px ${fontStack}`;
    const noteLines = notes ? wrapCanvasText(measureCtx, notes, CONTENT_WIDTH, noteFont) : [];
    const footerH = 30 + (noteLines.length ? noteLines.length * 18 + 8 : 0);

    ops.push({
      height: footerH,
      draw: (ctx, y) => {
        ctx.save();
        drawInlineDivider(ctx, y + 8, '#D9E0E7');
        ctx.direction = 'ltr';
        ctx.textAlign = isRtl ? 'right' : 'left';
        ctx.textBaseline = 'top';
        ctx.font = `500 11.5px ${fontStack}`;
        ctx.fillStyle = '#657181';
        ctx.fillText(metaHeader, startX, y + 18);

        if (noteLines.length) {
          ctx.direction = isRtl ? 'rtl' : 'ltr';
          ctx.font = noteFont;
          ctx.fillStyle = '#657181';
          noteLines.forEach((line, i) => {
            ctx.fillText(isolateBidiPlainText(line, effectiveDir), startX, y + 38 + i * 18);
          });
        }
        ctx.restore();
      },
    });
  }

  return ops;
}

/**
 * Paginates DrawOps cleanly without splitting keepWithNext headings from their following block.
 */
function paginateOps(ops: DrawOp[], usableHeight: number): DrawOp[][] {
  const pages: DrawOp[][] = [];
  let currentPage: DrawOp[] = [];
  let currentHeight = 0;

  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    const nextOp = ops[i + 1];
    const reservedNext = op.keepWithNext && nextOp ? nextOp.height : 0;

    if (
      currentPage.length > 0 &&
      currentHeight + op.height + reservedNext > usableHeight
    ) {
      pages.push(currentPage);
      currentPage = [];
      currentHeight = 0;
    }

    currentPage.push(op);
    currentHeight += op.height;
  }

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages.length > 0 ? pages : [[]];
}

export function estimateParticularsPageCount(
  profile: ParsedEventProfile,
  particularsColor: string,
  effectiveDir: TextDirection,
): { pageCount: number; width: number; height: number } {
  if (typeof document === 'undefined') {
    return { pageCount: 1, width: PARTICULARS_PAGE_WIDTH, height: 800 };
  }
  const scratch = document.createElement('canvas');
  const ctx = scratch.getContext('2d');
  if (!ctx) return { pageCount: 1, width: PARTICULARS_PAGE_WIDTH, height: 800 };

  const ops = buildParticularsOps(ctx, profile, particularsColor, effectiveDir);
  const usableHeight = PARTICULARS_MAX_PAGE_HEIGHT - PAGE_PAD_Y * 2 - 28;
  const pages = paginateOps(ops, usableHeight);
  const firstPageContentH = pages[0].reduce((sum, op) => sum + op.height, 0);
  const height =
    pages.length === 1
      ? Math.max(420, firstPageContentH + PAGE_PAD_Y * 2 + 12)
      : PARTICULARS_MAX_PAGE_HEIGHT;

  return { pageCount: pages.length, width: PARTICULARS_PAGE_WIDTH, height };
}

export async function exportParticularsPng(
  profile: ParsedEventProfile,
  particularsColor: string,
  effectiveDir: TextDirection,
  scale: ExportScale,
  baseSlug: string,
): Promise<ExportVerificationResult> {
  await waitForFontsSafely();

  const scratch = document.createElement('canvas');
  const measureCtx = scratch.getContext('2d');
  if (!measureCtx) throw new Error('Unable to create 2D canvas context for particulars export.');

  const ops = buildParticularsOps(measureCtx, profile, particularsColor, effectiveDir);
  const usableHeight = PARTICULARS_MAX_PAGE_HEIGHT - PAGE_PAD_Y * 2 - 28;
  const pages = paginateOps(ops, usableHeight);
  const fontStack = getFontFamilyForDirection(effectiveDir);

  let allTransparent = true;
  let minRatio = 1;
  let lastFileName = `${baseSlug}-particulars.png`;
  let outW = PARTICULARS_PAGE_WIDTH * scale;
  let outH = PARTICULARS_MAX_PAGE_HEIGHT * scale;

  for (let p = 0; p < pages.length; p++) {
    const pageOps = pages[p];
    const contentHeight = pageOps.reduce((sum, op) => sum + op.height, 0);
    const logicalH =
      pages.length === 1
        ? Math.max(360, contentHeight + PAGE_PAD_Y * 2)
        : PARTICULARS_MAX_PAGE_HEIGHT;

    const canvas = document.createElement('canvas');
    canvas.width = PARTICULARS_PAGE_WIDTH * scale;
    canvas.height = logicalH * scale;
    outW = canvas.width;
    outH = canvas.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    // Genuine alpha = 0 transparent canvas background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);

    let y = PAGE_PAD_Y;
    for (const op of pageOps) {
      op.draw(ctx, y);
      y += op.height;
    }

    if (pages.length > 1) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.font = `500 11px ${fontStack}`;
      ctx.fillStyle = '#657181';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        `Page ${p + 1} of ${pages.length}`,
        PARTICULARS_PAGE_WIDTH / 2,
        logicalH - 22,
      );
      ctx.restore();
    }

    const v = verifyCanvasTransparency(canvas);
    allTransparent = allTransparent && v.hasTransparentBackground;
    minRatio = Math.min(minRatio, v.transparentPixelRatio);

    const fileName =
      pages.length === 1
        ? `${baseSlug}-particulars.png`
        : `${baseSlug}-particulars-${String(p + 1).padStart(2, '0')}.png`;
    lastFileName = fileName;

    const blob = await canvasToPngBlob(canvas);
    triggerBlobDownload(blob, fileName);

    // Slight stagger so browsers accept sequential multi-page downloads reliably
    if (p < pages.length - 1) {
      await new Promise((r) => setTimeout(r, 220));
    }
  }

  return {
    fileName: pages.length > 1 ? `${baseSlug}-particulars-01..${String(pages.length).padStart(2, '0')}.png` : lastFileName,
    width: outW,
    height: outH,
    scale,
    pageCount: pages.length,
    hasTransparentBackground: allTransparent,
    transparentPixelRatio: minRatio,
    timestamp: new Date().toLocaleTimeString(),
  };
}

/**
 * Exports a clean Full Profile transparent PNG combining:
 * - Event header
 * - Side-by-side Potential & Operational Requirements radar charts
 * - First (or complete if single-page) Event Particulars block
 */
export async function exportFullProfilePng(
  profile: ParsedEventProfile,
  palette: EventPalette,
  effectiveDir: TextDirection,
  scale: ExportScale,
  baseSlug: string,
): Promise<ExportVerificationResult> {
  await waitForFontsSafely();

  const fullWidth = 1880;
  const chartRowY = 128;
  const chartGap = 40;
  const chartOffsetLeft = (fullWidth - (RADAR_EXPORT_WIDTH * 2 + chartGap)) / 2;

  const scratch = document.createElement('canvas');
  const measureCtx = scratch.getContext('2d');
  if (!measureCtx) throw new Error('Unable to create 2D canvas context.');

  const ops = buildParticularsOps(measureCtx, profile, palette.particulars, effectiveDir);
  const particularsHeight = ops.reduce((sum, op) => sum + op.height, 0);
  const fullHeight = Math.min(chartRowY + RADAR_EXPORT_HEIGHT + 44 + particularsHeight + 80, 6200);

  const canvas = document.createElement('canvas');
  canvas.width = fullWidth * scale;
  canvas.height = fullHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create 2D canvas context.');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);

  const fontStack = getFontFamilyForDirection(effectiveDir);
  const isRtl = effectiveDir === 'rtl';

  // Top Event Banner
  ctx.save();
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `700 34px ${fontStack}`;
  ctx.fillStyle = DEEP_NAVY_INK;
  ctx.fillText(isolateBidiPlainText(profile.event.title, effectiveDir), fullWidth / 2, 34);

  if (profile.event.subtitle) {
    ctx.font = `400 16px ${fontStack}`;
    ctx.fillStyle = '#556170';
    ctx.fillText(isolateBidiPlainText(profile.event.subtitle, effectiveDir), fullWidth / 2, 78);
  }
  ctx.restore();

  // Horizontal divider under title
  ctx.strokeStyle = '#D9E0E7';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, 114);
  ctx.lineTo(fullWidth - 64, 114);
  ctx.stroke();

  // Side-by-side radar charts (fixed consistent geometry; NOT mirrored in RTL)
  drawRadarChartOnCanvas(
    ctx,
    profile.charts.potential,
    palette.potential,
    effectiveDir,
    chartOffsetLeft,
    chartRowY,
  );
  drawRadarChartOnCanvas(
    ctx,
    profile.charts.requirements,
    palette.requirements,
    effectiveDir,
    chartOffsetLeft + RADAR_EXPORT_WIDTH + chartGap,
    chartRowY,
  );

  // Subtle divider before particulars
  const partStartY = chartRowY + RADAR_EXPORT_HEIGHT + 36;
  ctx.strokeStyle = '#D9E0E7';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, partStartY - 12);
  ctx.lineTo(fullWidth - 64, partStartY - 12);
  ctx.stroke();

  // Render Particulars centered horizontally inside the full profile width
  const partOffsetX = (fullWidth - PARTICULARS_PAGE_WIDTH) / 2;
  ctx.save();
  ctx.translate(partOffsetX, partStartY);
  let y = 16;
  for (const op of ops) {
    if (partStartY + y + op.height > fullHeight - 28) break;
    op.draw(ctx, y);
    y += op.height;
  }
  ctx.restore();

  const verification = verifyCanvasTransparency(canvas);
  const fileName = `${baseSlug}-full-profile.png`;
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
