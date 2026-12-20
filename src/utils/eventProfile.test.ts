import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLE_PRESETS } from '../data/examples';
import { validateAndParseEventProfile } from './eventProfileValidator';
import {
  applyPaletteToJsonText,
  prettyPrintJson,
  resolveEffectivePalette,
  tokenizeJson,
} from './eventProfileParser';
import {
  escapeXml,
  isolateBidiPlainText,
  LRI,
  PDI,
  resolveDirection,
  slugifyFilename,
  splitBidiSegments,
} from './bidiUtils';
import {
  getAccessibleTextColor,
  isValidHexColor,
  mixWithWhite,
} from './colorUtils';
import {
  computeRadarGeometry,
  computeScaleLevels,
  scoreToRadiusRatio,
  wrapLabelText,
} from './radarLayout';
import { buildRadarChartSvgString } from './canvasExportUtils';

test('AT #1: Valid English JSON with 9 dimensions per chart parses cleanly', () => {
  const en = EXAMPLE_PRESETS.find((p) => p.id === 'canonical-en')!;
  const res = validateAndParseEventProfile(JSON.stringify(en.data));
  assert.equal(res.valid, true);
  assert.equal(res.issues.filter((i) => i.severity === 'error').length, 0);
  assert.equal(res.profile?.charts.potential.dimensions.length, 9);
  assert.equal(res.profile?.charts.requirements.dimensions.length, 9);
  assert.equal(res.profile?.event.direction, 'ltr');
});

test('AT #2 & #3: Valid Persian RTL mixed-script JSON preserves exact order and sets rtl', () => {
  const fa = EXAMPLE_PRESETS.find((p) => p.id === 'persian-rtl')!;
  const res = validateAndParseEventProfile(JSON.stringify(fa.data));
  assert.equal(res.valid, true);
  assert.equal(res.profile?.event.language, 'fa');
  assert.equal(res.profile?.event.direction, 'rtl');
  assert.equal(res.profile?.particulars.direction, 'rtl');
  // Dimension order preserved verbatim
  assert.equal(res.profile?.charts.potential.dimensions[0].id, 'P01');
  assert.equal(res.profile?.charts.potential.dimensions[8].id, 'P09');
});

test('AT #3 & #12: Bidi isolation wraps English terms, URLs, currency, percentages, and dates inside RTL text', () => {
  const sample = 'بودجه $18,500 معادل 85% تا تاریخ 2027-02-14 در https://daxsara.com/events/2027 (VIP Lounge)';
  const segments = splitBidiSegments(sample, 'rtl');
  const isolatedTokens = segments.filter((s) => s.isolateDir === 'ltr').map((s) => s.text);
  assert.ok(isolatedTokens.some((t) => t.includes('18,500')));
  assert.ok(isolatedTokens.some((t) => t.includes('85%')));
  assert.ok(isolatedTokens.some((t) => t.includes('2027-02-14')));
  assert.ok(isolatedTokens.some((t) => t.includes('https://daxsara.com/events/2027')));
  assert.ok(isolatedTokens.some((t) => t.includes('VIP Lounge')));

  const plain = isolateBidiPlainText(sample, 'rtl');
  assert.ok(plain.includes(LRI));
  assert.ok(plain.includes(PDI));

  const techSample = 'ابعاد 4m × 2.5m برق 32A دما 22°C رنگ 3500K شاخص CRI>90';
  const techIsolated = splitBidiSegments(techSample, 'rtl')
    .filter((s) => s.isolateDir === 'ltr')
    .map((s) => s.text);
  assert.ok(techIsolated.includes('4m × 2.5m'));
  assert.ok(techIsolated.includes('32A'));
  assert.ok(techIsolated.includes('22°C'));
  assert.ok(techIsolated.includes('3500K'));
  assert.ok(techIsolated.includes('CRI>90'));
});

test('Explicit direction is NEVER overridden by language inference', () => {
  assert.equal(resolveDirection('ltr', 'fa', 'rtl', 'تهران'), 'ltr');
  assert.equal(resolveDirection('rtl', 'en', 'ltr', 'Hello'), 'rtl');
  assert.equal(resolveDirection(undefined, 'fa', 'ltr'), 'rtl');
  assert.equal(resolveDirection(undefined, 'en', 'rtl'), 'ltr');
});

test('AT #4: Long dimension labels wrap cleanly within maxLines', () => {
  const lines = wrapLabelText('Long-Term Commercial & Leasing Revenue Lift Across Adjacent Floors', 19, 3);
  assert.ok(lines.length >= 2 && lines.length <= 3);
  assert.ok(lines.every((l) => l.length > 0));
});

test('AT #5, #11, #16, #18: Minimal JSON with missing optional fields, mixed title, extra fields, and no particulars sections', () => {
  const minimal = EXAMPLE_PRESETS.find((p) => p.id === 'minimal-extra-fields')!;
  const res = validateAndParseEventProfile(JSON.stringify(minimal.data));
  assert.equal(res.valid, true);
  assert.ok(res.profile);
  assert.equal(res.profile.charts.potential.title, 'پتانسیل');
  assert.equal(res.profile.particulars.sections.length, 0);
  assert.ok(res.issues.some((i) => i.code === 'NO_PARTICULARS_SECTIONS'));
  assert.ok(res.profile.event.extraFields.some((f) => f.key === 'custom_internal_tag'));
});

test('AT #6, #7, #8, #9: Validation reports exact JSON paths for missing dimensions, out-of-range score, invalid color, missing palette key', () => {
  const invalid = EXAMPLE_PRESETS.find((p) => p.id === 'validation-errors')!;
  const res = validateAndParseEventProfile(JSON.stringify(invalid.data));
  assert.equal(res.valid, false);
  assert.equal(res.profile, undefined);
  const paths = res.issues.filter((i) => i.severity === 'error').map((i) => i.path);
  assert.ok(paths.includes('palette.requirements'));
  assert.ok(paths.includes('palette.particulars'));
  assert.ok(paths.includes('charts.potential.dimensions[2].score'));
  assert.ok(paths.includes('charts.requirements.dimensions'));
});

test('AT #9: Missing palette color offers explicit preview fallback without silently replacing valid colors', () => {
  const data = {
    event: { title: 'Test' },
    palette: { potential: '#009E9A', requirements: '#9E1734' },
    charts: {
      potential: { dimensions: [{ name: 'A', score: 3 }, { name: 'B', score: 4 }, { name: 'C', score: 5 }] },
      requirements: { dimensions: [{ name: 'X', score: 2 }, { name: 'Y', score: 3 }, { name: 'Z', score: 4 }] },
    },
  };
  const strictRes = validateAndParseEventProfile(JSON.stringify(data));
  assert.equal(strictRes.valid, false);
  assert.equal(strictRes.canPreviewWithPaletteFallback, true);
  assert.equal(strictRes.profile, undefined);

  const fallbackRes = validateAndParseEventProfile(JSON.stringify(data), {
    allowPaletteFallbackForPreview: true,
  });
  assert.equal(fallbackRes.valid, false); // still flagged invalid!
  assert.ok(fallbackRes.profile);
  assert.equal(fallbackRes.profile.palette.potential, '#009E9A');
  assert.equal(fallbackRes.profile.palette.requirements, '#9E1734');
  assert.equal(fallbackRes.profile.paletteFallbackUsed.potential, false);
  assert.equal(fallbackRes.profile.paletteFallbackUsed.particulars, true);
});

test('AT #17: Custom scale 0–10 with decimals validates and computes accurate ratios', () => {
  const custom = EXAMPLE_PRESETS.find((p) => p.id === 'custom-scale')!;
  const res = validateAndParseEventProfile(JSON.stringify(custom.data));
  assert.equal(res.valid, true);
  assert.equal(res.profile?.charts.potential.scale_min, 0);
  assert.equal(res.profile?.charts.potential.scale_max, 10);
  assert.deepEqual(computeScaleLevels(0, 10), [2, 4, 6, 8, 10]);
  assert.equal(scoreToRadiusRatio(5, 0, 10), 0.5);
  assert.equal(scoreToRadiusRatio(10, 0, 10), 1);
  // Standard 1–5 maps 1 -> 0.2, 5 -> 1.0
  assert.equal(scoreToRadiusRatio(1, 1, 5), 0.2);
  assert.equal(scoreToRadiusRatio(5, 1, 5), 1);
});

test('Radar chart geometry is NEVER mirrored or reversed in RTL mode', () => {
  const en = EXAMPLE_PRESETS.find((p) => p.id === 'canonical-en')!;
  const profile = validateAndParseEventProfile(JSON.stringify(en.data)).profile!;
  const ltrGeom = computeRadarGeometry(profile.charts.potential, 'ltr');
  const rtlGeom = computeRadarGeometry(profile.charts.potential, 'rtl');

  assert.equal(ltrGeom.axes.length, rtlGeom.axes.length);
  for (let i = 0; i < ltrGeom.axes.length; i++) {
    assert.equal(ltrGeom.axes[i].angleRad, rtlGeom.axes[i].angleRad);
    assert.equal(ltrGeom.axes[i].vertex.x, rtlGeom.axes[i].vertex.x);
    assert.equal(ltrGeom.axes[i].vertex.y, rtlGeom.axes[i].vertex.y);
    assert.equal(ltrGeom.axes[i].textAnchor, rtlGeom.axes[i].textAnchor);
  }
});

test('Color validation accepts #RRGGBB and #RRGGBBAA, rejects invalid strings, and protects contrast', () => {
  assert.equal(isValidHexColor('#009E9A'), true);
  assert.equal(isValidHexColor('#009e9acc'), true);
  assert.equal(isValidHexColor('#FFF'), false);
  assert.equal(isValidHexColor('teal'), false);
  assert.equal(isValidHexColor('009E9A'), false);

  const tint = mixWithWhite('#009E9A', 0.1);
  assert.ok(isValidHexColor(tint));

  const lightCheck = getAccessibleTextColor('#E9F06A');
  assert.equal(lightCheck.usedNeutralFallback, true);
  assert.equal(lightCheck.color, '#202833');

  const navyCheck = getAccessibleTextColor('#172A46');
  assert.equal(navyCheck.usedNeutralFallback, false);
  assert.equal(navyCheck.color, '#172A46');
});

test('AT #19: Special characters escape cleanly in standalone SVG export', () => {
  const minimal = EXAMPLE_PRESETS.find((p) => p.id === 'minimal-extra-fields')!;
  const profile = validateAndParseEventProfile(JSON.stringify(minimal.data)).profile!;
  const svg = buildRadarChartSvgString(
    { ...profile.charts.potential, title: 'Brand & Design "Q&A" <2027>' },
    profile.palette.potential,
    'rtl',
  );
  assert.ok(svg.includes('&amp;'));
  assert.ok(svg.includes('&quot;'));
  assert.ok(svg.includes('&lt;2027&gt;'));
  assert.equal(escapeXml('A&B'), 'A&amp;B');
});

test('Palette override preserves source profile immutably and writes cleanly only when requested', () => {
  const en = EXAMPLE_PRESETS.find((p) => p.id === 'canonical-en')!;
  const profile = validateAndParseEventProfile(JSON.stringify(en.data)).profile!;
  const resolved = resolveEffectivePalette(profile, { potential: '#123456' });
  assert.equal(resolved.hasOverrides, true);
  assert.equal(resolved.palette.potential, '#123456');
  assert.equal(profile.palette.potential, '#009E9A'); // source unchanged

  const updatedText = applyPaletteToJsonText(profile.rawJson, resolved.palette);
  const reParsed = JSON.parse(updatedText);
  assert.equal(reParsed.palette.potential, '#123456');
});

test('Utility helpers: prettyPrintJson, tokenizeJson, slugifyFilename', () => {
  const formatted = prettyPrintJson('{"a":1,"b":"ok"}');
  assert.equal(formatted.error, undefined);
  assert.ok(formatted.formatted.includes('\n'));

  const tokens = tokenizeJson('{"score":3.5,"ok":true,"n":null}');
  assert.ok(tokens.some((t) => t.type === 'key' && t.value === '"score"'));
  assert.ok(tokens.some((t) => t.type === 'number' && t.value === '3.5'));
  assert.ok(tokens.some((t) => t.type === 'boolean' && t.value === 'true'));
  assert.ok(tokens.some((t) => t.type === 'null' && t.value === 'null'));

  assert.equal(slugifyFilename('Evening Jazz Session!'), 'evening-jazz-session');
  assert.ok(slugifyFilename('هفته طراحی تهران (2027)').includes('2027'));
});
