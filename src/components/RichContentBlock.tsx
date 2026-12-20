import type { RichContentBlock as RichBlockType, TextDirection } from '../types/eventProfile';
import { getAccessibleTextColor, mixWithWhite, rgbaString } from '../utils/colorUtils';
import { BidiText } from './BidiText';

interface RichContentBlockProps {
  block: RichBlockType;
  accentColor: string;
  direction: TextDirection;
}

/**
 * Renders structured Event Particulars content blocks using strictly logical CSS properties
 * (margin-inline, padding-inline, text-start) and semantic <bdi> isolation.
 * Never uses thick left/side accent stripes or raw HTML injection.
 */
export function RichContentBlock({
  block,
  accentColor,
  direction,
}: RichContentBlockProps) {
  const safeAccentText = getAccessibleTextColor(accentColor, 3.2).color;
  const softTint = rgbaString(accentColor, 0.055);
  const subtleBorder = mixWithWhite(accentColor, 0.22);

  switch (block.type) {
    case 'heading': {
      if (block.level === 2) {
        return (
          <h4
            className="text-base font-bold pt-2 pb-1 text-start"
            style={{ color: safeAccentText }}
          >
            <BidiText text={block.text} containerDir={direction} />
          </h4>
        );
      }
      return (
        <h5
          className="text-sm font-semibold pt-1.5 text-start"
          style={{ color: safeAccentText }}
        >
          <BidiText text={block.text} containerDir={direction} />
        </h5>
      );
    }

    case 'paragraph': {
      return (
        <p className="text-[14.5px] leading-[1.8] text-daxsara-ink text-start">
          <BidiText text={block.text} containerDir={direction} />
        </p>
      );
    }

    case 'bullet_list': {
      return (
        <ul className="space-y-2 ps-5 list-none">
          {block.items.map((item, idx) => (
            <li
              key={idx}
              className="relative text-[14px] leading-[1.7] text-daxsara-ink text-start"
            >
              <span
                aria-hidden="true"
                className="inline-block w-1.5 h-1.5 shrink-0 absolute top-[0.65em] -start-4"
                style={{ backgroundColor: accentColor }}
              />
              {item.label ? (
                <>
                  <strong className="font-semibold text-daxsara-navy">
                    <BidiText text={item.label} containerDir={direction} />
                    {direction === 'rtl' ? ':\u00A0' : ': '}
                  </strong>
                  <BidiText text={item.text} containerDir={direction} />
                </>
              ) : (
                <BidiText text={item.text} containerDir={direction} />
              )}
            </li>
          ))}
        </ul>
      );
    }

    case 'numbered_list': {
      return (
        <ol className="space-y-2 list-none ps-0">
          {block.items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-baseline gap-2.5 text-[14px] leading-[1.7] text-daxsara-ink text-start"
            >
              <span
                className="text-xs font-semibold tabular-nums shrink-0 w-5 text-start"
                style={{ color: safeAccentText }}
              >
                <bdi dir="ltr">{idx + 1}.</bdi>
              </span>
              <span className="min-w-0 flex-1">
                {item.label ? (
                  <>
                    <strong className="font-semibold text-daxsara-navy">
                      <BidiText text={item.label} containerDir={direction} />
                      {direction === 'rtl' ? ':\u00A0' : ': '}
                    </strong>
                    <BidiText text={item.text} containerDir={direction} />
                  </>
                ) : (
                  <BidiText text={item.text} containerDir={direction} />
                )}
              </span>
            </li>
          ))}
        </ol>
      );
    }

    case 'key_value': {
      return (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
          {block.items.map((item, idx) => (
            <div
              key={idx}
              className="pb-2.5 border-b border-[#E5EBF1] text-start min-w-0"
            >
              {item.label && (
                <dt
                  className="text-xs font-semibold mb-1"
                  style={{ color: safeAccentText }}
                >
                  <BidiText text={item.label} containerDir={direction} />
                </dt>
              )}
              <dd className="text-[14px] font-medium text-daxsara-ink leading-relaxed break-words">
                <BidiText text={item.value} containerDir={direction} />
              </dd>
            </div>
          ))}
        </dl>
      );
    }

    case 'callout': {
      return (
        <aside
          className="px-5 py-4 rounded-sm text-start"
          style={{
            backgroundColor: softTint,
            border: `1px solid ${subtleBorder}`,
          }}
        >
          {block.title && (
            <div
              className="text-xs font-bold mb-1.5"
              style={{ color: safeAccentText }}
            >
              <BidiText text={block.title} containerDir={direction} />
            </div>
          )}
          <p className="text-[13.5px] leading-[1.7] text-daxsara-ink">
            <BidiText text={block.text} containerDir={direction} />
          </p>
        </aside>
      );
    }

    case 'divider': {
      return <hr className="border-0 border-t border-daxsara-border my-2" />;
    }

    case 'table': {
      return (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start">
            {block.caption && (
              <caption className="text-xs font-medium text-daxsara-muted text-start mb-2">
                <BidiText text={block.caption} containerDir={direction} />
              </caption>
            )}
            {block.headers.length > 0 && (
              <thead>
                <tr
                  style={{
                    backgroundColor: softTint,
                    borderBottom: `1.5px solid ${accentColor}`,
                  }}
                >
                  {block.headers.map((header, hi) => (
                    <th
                      key={hi}
                      scope="col"
                      className="px-3 py-2.5 text-xs font-semibold text-start whitespace-nowrap"
                      style={{ color: safeAccentText }}
                    >
                      <BidiText text={header} containerDir={direction} />
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {block.rows.map((row, ri) => (
                <tr key={ri} className="border-b border-[#E5EBF1]">
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      className="px-3 py-2.5 text-[13px] text-daxsara-ink text-start align-top tabular-nums"
                    >
                      <BidiText text={cell} containerDir={direction} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
}
