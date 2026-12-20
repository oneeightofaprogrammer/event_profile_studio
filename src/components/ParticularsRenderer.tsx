import type { ParsedEventProfile, TextDirection } from '../types/eventProfile';
import { getAccessibleTextColor, mixWithWhite } from '../utils/colorUtils';
import { BidiText } from './BidiText';
import { RichContentBlock } from './RichContentBlock';

interface ParticularsRendererProps {
  profile: ParsedEventProfile;
  particularsColor: string;
  effectiveDir: TextDirection;
  showTransparencyGrid: boolean;
}

export function ParticularsRenderer({
  profile,
  particularsColor,
  effectiveDir,
  showTransparencyGrid,
}: ParticularsRendererProps) {
  const safeAccentText = getAccessibleTextColor(particularsColor, 3.2).color;
  const headingRule = mixWithWhite(particularsColor, 0.35);

  const metaParts = [
    profile.event.date,
    profile.event.duration,
    profile.event.venue,
    profile.event.location,
  ].filter(Boolean) as string[];

  return (
    <article
      data-testid="event-particulars"
      dir={effectiveDir}
      lang={profile.particulars.language}
      className={`border border-daxsara-border rounded-sm overflow-hidden ${
        effectiveDir === 'rtl' ? 'font-artifact-rtl' : 'font-artifact-ltr'
      } ${showTransparencyGrid ? 'transparency-grid' : 'bg-white'}`}
    >
      <div className="px-6 py-8 sm:px-10 sm:py-10">
        {/* Top Accent Rule */}
        <div
          className="h-[3px] w-full mb-5"
          style={{ backgroundColor: particularsColor }}
          aria-hidden="true"
        />

        {/* Editorial Document Header */}
        <header className="pb-6 border-b border-daxsara-border text-start">
          <div
            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold mb-2"
            style={{ color: safeAccentText }}
          >
            <span>
              <BidiText text={profile.particulars.title} containerDir={effectiveDir} />
            </span>
            {profile.event.event_type && (
              <>
                <span aria-hidden="true" className="text-daxsara-muted font-normal">·</span>
                <span>
                  <BidiText text={profile.event.event_type} containerDir={effectiveDir} />
                </span>
              </>
            )}
          </div>

          <h2 className="text-2xl sm:text-[28px] font-bold text-daxsara-navy leading-tight text-balance">
            <BidiText text={profile.event.title} containerDir={effectiveDir} />
          </h2>

          {profile.event.subtitle && (
            <p className="mt-2 text-[15px] text-[#4B5665] leading-relaxed max-w-[68ch]">
              <BidiText text={profile.event.subtitle} containerDir={effectiveDir} />
            </p>
          )}

          {metaParts.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-daxsara-muted">
              {metaParts.map((part, i) => (
                <span key={i} className="inline-flex items-center gap-2.5">
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <BidiText text={part} containerDir={effectiveDir} />
                </span>
              ))}
            </div>
          )}
        </header>

        {/* Sections */}
        {profile.particulars.sections.length === 0 ? (
          <div className="py-8 text-sm text-daxsara-muted text-start">
            {effectiveDir === 'rtl'
              ? 'بخشی برای مشخصات رویداد در JSON وارد نشده است.'
              : 'No Event Particulars sections were supplied in the input JSON.'}
          </div>
        ) : (
          <div className="divide-y divide-transparent space-y-8 pt-7">
            {profile.particulars.sections.map((section, sIdx) => (
              <section key={sIdx} className="space-y-4 text-start">
                {section.heading && (
                  <h3
                    className="text-[17px] font-bold pb-2"
                    style={{
                      color: safeAccentText,
                      borderBottom: `1px solid ${headingRule}`,
                    }}
                  >
                    <BidiText text={section.heading} containerDir={effectiveDir} />
                  </h3>
                )}
                <div className="space-y-4">
                  {section.blocks.map((block, bIdx) => (
                    <RichContentBlock
                      key={bIdx}
                      block={block}
                      accentColor={particularsColor}
                      direction={effectiveDir}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Metadata & Notes Footer */}
        {(profile.metadata.profile_version ||
          profile.metadata.assessment_date ||
          profile.metadata.notes) && (
          <footer className="mt-10 pt-5 border-t border-daxsara-border text-start">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] font-medium text-daxsara-muted tabular-nums">
              {profile.metadata.profile_version && (
                <bdi dir="ltr">Profile v{profile.metadata.profile_version}</bdi>
              )}
              {profile.metadata.profile_version && profile.metadata.assessment_date && (
                <span aria-hidden="true">·</span>
              )}
              {profile.metadata.assessment_date && (
                <bdi dir="ltr">Assessed {profile.metadata.assessment_date}</bdi>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5" dir="ltr">
                <span
                  className="inline-block w-2 h-2"
                  style={{ backgroundColor: particularsColor }}
                  aria-hidden="true"
                />
                <span className="font-mono">{particularsColor.toUpperCase()}</span>
              </span>
            </div>
            {profile.metadata.notes && (
              <p className="mt-2 text-xs text-daxsara-muted leading-relaxed max-w-[76ch]">
                <BidiText text={profile.metadata.notes} containerDir={effectiveDir} />
              </p>
            )}
          </footer>
        )}
      </div>
    </article>
  );
}
