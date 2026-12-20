export interface ExamplePreset {
  id: string;
  label: string;
  category: 'primary' | 'acceptance';
  description: string;
  data: Record<string, unknown>;
}

export const EXAMPLE_PRESETS: ExamplePreset[] = [
  {
    id: 'canonical-en',
    label: 'Evening Jazz Session (English · 9 Axes)',
    category: 'primary',
    description: 'Complete canonical English profile with 9 Potential and 9 Operational Requirements dimensions and rich Event Particulars.',
    data: {
      event: {
        title: 'Evening Jazz Session',
        subtitle: 'Live acoustic quartet in the central atrium',
        event_type: 'Live performance',
        language: 'en',
        direction: 'ltr',
        date: '2027-01-15',
        duration: '90 minutes',
        venue: 'Grand Atrium Shopping Center',
        location: 'Tehran, Iran',
      },
      palette: {
        potential: '#009E9A',
        requirements: '#9E1734',
        particulars: '#172A46',
      },
      charts: {
        potential: {
          title: 'Potential',
          subtitle: 'What the event can deliver',
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'P01', name: 'Commercial Potential', score: 3.5, level: 'Moderate–High', description: 'Supports dining spend and extended evening dwell time.' },
            { id: 'P02', name: 'Footfall Lift', score: 4, level: 'High', description: 'Strong evening pull across adjacent retail floors.' },
            { id: 'P03', name: 'Dwell Time Impact', score: 4.5, level: 'Very High', description: 'Encourages 45–60 minutes of seated atrium stay.' },
            { id: 'P04', name: 'Brand Positioning', score: 4, level: 'High', description: 'Reinforces calm, contemporary hospitality tone.' },
            { id: 'P05', name: 'Media & Social Reach', score: 3, level: 'Moderate', description: 'Organic evening photography and short-form video.' },
            { id: 'P06', name: 'Community Engagement', score: 3.5, level: 'Moderate–High', description: 'Appeals to returning local guests and couples.' },
            { id: 'P07', name: 'Sponsor Appeal', score: 3, level: 'Moderate', description: 'Suitable for beverage, hospitality, or audio partners.' },
            { id: 'P08', name: 'Repeatability', score: 5, level: 'Very High', description: 'Cleanly scales into a bi-weekly seasonal series.' },
            { id: 'P09', name: 'Cross-Zone Spillover', score: 3.5, level: 'Moderate–High', description: 'Drives post-set movement to F&B mezzanine.' },
          ],
        },
        requirements: {
          title: 'Operational Requirements',
          subtitle: 'What the event requires',
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'D01', name: 'Budget', score: 2.5, level: 'Low–Moderate', description: 'Modest artist fee and compact sound reinforcement.' },
            { id: 'D02', name: 'Production Complexity', score: 2, level: 'Low', description: 'Single riser with minimal acoustic backline.' },
            { id: 'D03', name: 'Lead Time', score: 2, level: 'Low', description: 'Bookable within 3–4 weeks before performance date.' },
            { id: 'D04', name: 'Space Footprint', score: 3, level: 'Moderate', description: '6m × 4m stage plus clear perimeter seating.' },
            { id: 'D05', name: 'Technical AV & Power', score: 3.5, level: 'Moderate–High', description: 'Balanced atrium acoustic tuning and warm wash light.' },
            { id: 'D06', name: 'Staffing & Security', score: 2.5, level: 'Low–Moderate', description: 'Two floor hosts, sound engineer, and standard patrol.' },
            { id: 'D07', name: 'Permits & Approvals', score: 3, level: 'Moderate', description: 'Live music permit and mall operations sign-off.' },
            { id: 'D08', name: 'Noise Management', score: 4, level: 'High', description: 'Hard SPL cap of 72 dB(A) measured at upper railing.' },
            { id: 'D09', name: 'Load-In & Reset', score: 2, level: 'Low', description: '90-minute pre-show setup and 45-minute strike.' },
          ],
        },
      },
      particulars: {
        title: 'Event Particulars',
        language: 'en',
        direction: 'ltr',
        sections: [
          {
            heading: 'Overview',
            body: 'An intimate evening jazz performance staged in the central atrium to extend weekday dwell time and elevate the dining district atmosphere. The quartet performs two 40-minute acoustic sets with a brief intermission.\n\nProgram repertoire leans toward contemporary cool jazz and recognizable standards arranged for reverberant architectural glass spaces.',
          },
          {
            heading: 'Audience & Format',
            items: [
              { label: 'Target audience', value: 'Young professionals, couples, and visiting families' },
              { label: 'Expected attendance', value: '250–400 rotating guests' },
              { label: 'Seated capacity', value: '90 café-style chairs (unreserved)' },
              { label: 'Entry policy', value: 'Open access, complimentary' },
              { label: 'Schedule window', value: '19:30–21:00 (Thu–Fri option)' },
            ],
          },
          {
            heading: 'Production Scope',
            blocks: [
              {
                type: 'bullet_list',
                items: [
                  { label: 'Stage platform', text: '6m × 4m modular riser, 30cm height with matte charcoal skirting.' },
                  { label: 'Audio', text: 'Directional line-array pair tuned to reduce glass atrium slap-back echo.' },
                  { label: 'Lighting', text: 'Four warm-white LED fresnels (3000K) with zero strobe or moving beams.' },
                  { label: 'Signage', text: 'Two free-standing directional totems at north and south escalators.' },
                ],
              },
              {
                type: 'callout',
                tone: 'note',
                title: 'Acoustic Constraint',
                text: 'Atrium ceiling glass amplifies percussion transients. Use brushes on snare and keep front-of-house level below 72 dB(A) at 15 meters to protect adjacent tenant conversations.',
              },
            ],
          },
          {
            heading: 'Run of Show',
            blocks: [
              {
                type: 'table',
                caption: 'Operational sequence for performance day',
                headers: ['Time', 'Phase', 'Owner', 'Key Check'],
                rows: [
                  ['17:30', 'Load-in & cabling', 'AV Team', 'Cable ramps secured across corridor'],
                  ['18:30', 'Soundcheck', 'Quartet & Engineer', 'SPL calibrated at upper mezzanine'],
                  ['19:30', 'Set 1 (40 min)', 'Artist / Floor Host', 'Clear fire exit lanes maintained'],
                  ['20:10', 'Intermission (10 min)', 'Operations', 'Ambient playlist & seating reset'],
                  ['20:20', 'Set 2 (40 min)', 'Artist / Floor Host', 'Tenant feedback spot-check'],
                  ['21:00', 'Strike & handover', 'AV Team', 'Atrium clear by 21:45'],
                ],
              },
            ],
          },
          {
            heading: 'Pre-Event Readiness',
            blocks: [
              {
                type: 'numbered_list',
                items: [
                  'Confirm live performance clearance with venue management at least 10 days prior.',
                  'Circulate one-page acoustic notice to ground and mezzanine F&B tenants.',
                  'Reserve service elevator slot for backline load-in at 17:15.',
                  'Assign one dedicated floor host to manage seating turnover during intermission.',
                ],
              },
            ],
          },
        ],
      },
      metadata: {
        profile_version: '1.0',
        assessment_date: '2026-12-20',
        notes: 'Illustrative baseline profile prepared in Daxsara standard 9-dimension schema. Scores represent independent qualitative ratings on a 1–5 scale and are not summed or averaged.',
      },
    },
  },
  {
    id: 'persian-rtl',
    label: 'هفته طراحی تهران (Persian RTL · Mixed Script)',
    category: 'primary',
    description: 'Realistic Persian RTL profile containing English brand names, dates, numerals, percentages, currency, parentheses, and a URL.',
    data: {
      event: {
        title: 'نمایشگاه هفته طراحی تهران (Tehran Design Showcase 2027)',
        subtitle: 'مروری بر نوآوری‌های معماری داخلی، نورپردازی و Experience Design در آتریوم مرکزی',
        event_type: 'نمایشگاه و نشست تخصصی',
        language: 'fa',
        direction: 'rtl',
        date: '2027-02-14 (۱۴۰۵/۱۱/۲۵)',
        duration: '۳ روز (10:00–21:00)',
        venue: 'مرکز تجاری Daxsara Galleria',
        location: 'تهران، ایران',
      },
      palette: {
        potential: '#009E9A',
        requirements: '#9E1734',
        particulars: '#172A46',
      },
      charts: {
        potential: {
          title: 'پتانسیل رویداد',
          subtitle: 'آنچه رویداد می‌تواند ارائه دهد (مقیاس ۱ تا ۵)',
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'P01', name: 'پتانسیل تجاری', score: 4.5, level: 'بسیار بالا', description: 'افزایش فروش برندهای دکوراسیون و کافه‌های مجاور.' },
            { id: 'P02', name: 'جذب مخاطب هدف', score: 4, level: 'بالا', description: 'حضور معماران، طراحان و مشتریان VIP.' },
            { id: 'P03', name: 'زمان ماندگاری', score: 4.5, level: 'بسیار بالا', description: 'میانگین بازدید ۷۵ تا ۱۱۰ دقیقه در مجموعه.' },
            { id: 'P04', name: 'جایگاه‌یابی برند', score: 5, level: 'بسیار بالا', description: 'تقویت تصویر فرهنگی و پیشرو مرکز خرید.' },
            { id: 'P05', name: 'بازتاب رسانه‌ای و PR', score: 4, level: 'بالا', description: 'پوشش گسترده در رسانه‌های طراحی و شبکه‌های اجتماعی.' },
            { id: 'P06', name: 'مشارکت اجتماع', score: 3.5, level: 'متوسط تا بالا', description: 'تعامل با دانشگاه‌ها و استودیوهای مستقل.' },
            { id: 'P07', name: 'جذابیت برای حامیان', score: 4, level: 'بالا', description: 'پتانسیل جذب اسپانسر در حوزه مبلمان و نورپردازی.' },
            { id: 'P08', name: 'قابلیت تکرار سالانه', score: 4.5, level: 'بسیار بالا', description: 'امکان تبدیل شدن به رویداد شاخص فصلی.' },
            { id: 'P09', name: 'سرریز به طبقات دیگر', score: 3.5, level: 'متوسط تا بالا', description: 'هدایت بازدیدکنندگان به گالری طبقه دوم.' },
          ],
        },
        requirements: {
          title: 'الزامات عملیاتی',
          subtitle: 'آنچه رویداد به آن نیاز دارد (مقیاس ۱ تا ۵)',
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'D01', name: 'بودجه کل', score: 4, level: 'بالا', description: 'شامل سازه نمایشگاهی، نورپردازی و مدیریت اجرا.' },
            { id: 'D02', name: 'پیچیدگی تولید', score: 4, level: 'بالا', description: 'نصب ۱۲ غرفه مدولار و سالن نشست‌های جانبی.' },
            { id: 'D03', name: 'زمان آماده‌سازی', score: 4.5, level: 'بسیار بالا', description: 'حداقل ۱۰ هفته برنامه‌ریزی قبل از افتتاحیه.' },
            { id: 'D04', name: 'فضای مورد نیاز', score: 4, level: 'بالا', description: '۴۲۰ متر مربع فضای پیوسته با ارتفاع سقف آزاد.' },
            { id: 'D05', name: 'تجهیزات AV و LED Wall', score: 3.5, level: 'متوسط تا بالا', description: 'سیستم صوتی پنل‌ها و نمایشگر مرکزی.' },
            { id: 'D06', name: 'تیم اجرایی و حراست', score: 3.5, level: 'متوسط تا بالا', description: 'میز ثبت‌نام، راهنماهای دوزبانه و کنترل تردد.' },
            { id: 'D07', name: 'مجوزها و هماهنگی', score: 3.5, level: 'متوسط تا بالا', description: 'اخذ تاییدیه ایمنی آتش‌نشانی و مدیریت مجموعه.' },
            { id: 'D08', name: 'مدیریت تردد و تهویه HVAC', score: 3, level: 'متوسط', description: 'تعادل دمایی در ساعات اوج حضور بازدیدکنندگان.' },
            { id: 'D09', name: 'نصب و جمع‌آوری شبانه', score: 4, level: 'بالا', description: 'دو شیفت شبانه برای نصب ایمن بدون توقف فعالیت مرکز.' },
          ],
        },
      },
      particulars: {
        title: 'مشخصات و الزامات رویداد',
        language: 'fa',
        direction: 'rtl',
        sections: [
          {
            heading: 'نمای کلی و زمینه اجرا',
            body: 'رویداد «هفته طراحی تهران» با هدف پیوند میان استودیوهای معماری، برندهای مبلمان و فضای تجاری مجموعه Daxsara Galleria برگزار می‌شود. در این دوره، بیش از ۱۸ برند منتخب آثار خود را در قالب چیدمان‌های تعاملی، پنل‌های تخصصی و بخش VIP Lounge ارائه می‌کنند.\n\nاطلاعات کامل ثبت‌نام، نقشه غرفه‌ها و کاتالوگ PDF در وب‌سایت رسمی https://daxsara.com/events/tehran-design-week در دسترس قرار دارد.',
          },
          {
            heading: 'شاخص‌های کلیدی و اطلاعات مالی',
            items: [
              { label: 'مخاطب هدف', value: 'معماران، طراحان داخلی و مدیران برند (B2B و B2C)' },
              { label: 'بازدیدکننده پیش‌بینی‌شده', value: '۱٬۸۰۰ تا ۲٬۵۰۰ نفر در ۳ روز' },
              { label: 'بودجه برآوردی (ارزی)', value: '$18,500 (حدود 920,000,000 IRT)' },
              { label: 'نرخ اشغال پیش‌بینی‌شده', value: '85% تا پیش از تاریخ 2027-01-20' },
              { label: 'لینک ثبت‌نام', value: 'https://daxsara.com/rsvp/design-2027' },
              { label: 'شرایط ورود', value: 'ثبت‌نام رایگان آنلاین (ظرفیت محدود VIP)' },
            ],
          },
          {
            heading: 'الزامات فنی و معماری',
            blocks: [
              {
                type: 'bullet_list',
                items: [
                  { label: 'نمایشگر و صدا', text: 'نصب یک LED Wall با ابعاد 4m × 2.5m (Pixel Pitch 2.9mm) همراه با ۲ میکروفون بی‌سیم.' },
                  { label: 'برق و تهویه', text: 'تامین برق سه‌فاز 32A و حفظ دمای ثابت 22°C از طریق سیستم HVAC مرکزی.' },
                  { label: 'نورپردازی', text: 'استفاده از ریل‌های Track Light با دمای رنگ 3500K و شاخص CRI>90.' },
                ],
              },
              {
                type: 'callout',
                tone: 'accent',
                title: 'ملاحظه مهم مسیرهای خروج اضطراری',
                text: 'حداقل عرض راهروی پیرامونی بین غرفه‌ها و نرده آتریوم نباید کمتر از 2.4 متر باشد. کلیه سازه‌ها باید دارای تاییدیه مقاومت در برابر حریق (Class B1) باشند و پیش از تاریخ 2027-02-10 تحویل تیم ایمنی گردند.',
              },
            ],
          },
          {
            heading: 'جدول مقایسه پکیج‌های مشارکت',
            blocks: [
              {
                type: 'table',
                caption: 'مقایسه فضا، سهمیه دعوت‌نامه و بازگشت سرمایه (ROI)',
                headers: ['پکیج', 'متراژ غرفه', 'سهمیه VIP', 'هزینه مشارکت'],
                rows: [
                  ['Standard Studio', '12 m²', '10 نفر', '$2,200'],
                  ['Featured Partner', '24 m²', '25 نفر', '$4,800'],
                  ['Headline Sponsor', '40 m²', '50 نفر', '$8,500'],
                ],
              },
            ],
          },
          {
            heading: 'مراحل آماده‌سازی',
            blocks: [
              {
                type: 'numbered_list',
                items: [
                  'نهایی‌سازی نقشه CAD و تایید بار مجاز کف آتریوم (حداکثر 350 kg/m²).',
                  'ارسال فهرست تجهیزات، شماره‌پلاک خودروهای حمل و برنامه Load-In شبانه.',
                  'تست کامل سیستم صوتی، نور و نمایشگر مرکزی ۱۲ ساعت پیش از افتتاحیه.',
                ],
              },
            ],
          },
        ],
      },
      metadata: {
        profile_version: '1.0',
        assessment_date: '2026-12-20',
        notes: 'نمونه تست چندزبانه (RTL / فارسی + اصطلاحات انگلیسی، تاریخ، ارز، درصد و URL). ترتیب محورهای نمودار راداری مشابه نسخه انگلیسی حفظ می‌شود و معکوس نمی‌گردد.',
      },
    },
  },
  {
    id: 'long-labels',
    label: 'Test: Long Dimension Labels',
    category: 'acceptance',
    description: 'Acceptance test #4: Stress-tests multi-line axis label wrapping and export margin padding with zero clipping.',
    data: {
      event: {
        title: 'Winter Architecture Symposium & Material Archive',
        subtitle: 'Multi-line label wrapping and margin clearance verification',
        event_type: 'Symposium',
        language: 'en',
        direction: 'ltr',
        date: '2027-03-04',
        duration: 'Full day',
        venue: 'North Pavilion Hall',
        location: 'Tehran, Iran',
      },
      palette: {
        potential: '#1D6F72',
        requirements: '#7F2E3E',
        particulars: '#23354F',
      },
      charts: {
        potential: {
          title: 'Potential',
          subtitle: 'Extended dimension nomenclature test',
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'P01', name: 'Long-Term Commercial & Leasing Revenue Lift', score: 4 },
            { id: 'P02', name: 'Regional Footfall Acquisition & First-Time Visitors', score: 3.5 },
            { id: 'P03', name: 'Average Visitor Dwell Time Across Adjacent Wings', score: 4.5 },
            { id: 'P04', name: 'Architectural Brand Differentiation & Prestige', score: 5 },
            { id: 'P05', name: 'Earned Press Coverage & Digital Amplification', score: 4 },
            { id: 'P06', name: 'Academic & Civic Community Participation', score: 4.5 },
            { id: 'P07', name: 'Multi-Year Institutional Sponsorship Readiness', score: 3 },
            { id: 'P08', name: 'Cross-Season Repeatability & Format Scalability', score: 4 },
            { id: 'P09', name: 'Hospitality & Retail Mezzanine Conversion', score: 3 },
          ],
        },
        requirements: {
          title: 'Operational Requirements',
          subtitle: 'Extended dimension nomenclature test',
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'D01', name: 'Total Production & Curatorial Fee Budget', score: 4 },
            { id: 'D02', name: 'Structural Rigging & Staging Complexity', score: 3 },
            { id: 'D03', name: 'Advance Curatorial & Booking Lead Time', score: 4.5 },
            { id: 'D04', name: 'Contiguous Exhibition & Seating Footprint', score: 4 },
            { id: 'D05', name: 'Simultaneous Interpretation, AV & Lighting', score: 4.5 },
            { id: 'D06', name: 'Dedicated Hospitality, Security & Hosts', score: 3.5 },
            { id: 'D07', name: 'Municipal & Fire Safety Permit Approvals', score: 3.5 },
            { id: 'D08', name: 'Acoustic Isolation & HVAC Load Control', score: 3 },
            { id: 'D09', name: 'Overnight Load-In & Next-Day Reset Window', score: 3.5 },
          ],
        },
      },
      particulars: {
        title: 'Event Particulars',
        sections: [
          {
            heading: 'Test Note',
            body: 'Verifies that long dimension labels wrap cleanly onto 2–3 lines outside the plotting polygon without colliding with neighboring labels or clipping at the SVG/PNG canvas boundary.',
          },
        ],
      },
    },
  },
  {
    id: 'custom-scale',
    label: 'Test: Custom Scale (0–10 Decimal)',
    category: 'acceptance',
    description: 'Acceptance test #17: Uses scale_min: 0, scale_max: 10 with decimal scores and custom axis count (6 dimensions).',
    data: {
      event: {
        title: 'Spring Botanical Installation',
        subtitle: 'Custom 0–10 scale with decimal ratings and 6 axes',
        language: 'en',
        direction: 'ltr',
        venue: 'South Courtyard',
      },
      palette: {
        potential: '#007C78',
        requirements: '#9E1734',
        particulars: '#172A46',
      },
      charts: {
        potential: {
          title: 'Potential (0–10 Scale)',
          scale_min: 0,
          scale_max: 10,
          dimensions: [
            { name: 'Footfall Reach', score: 8.5 },
            { name: 'Brand Alignment', score: 9.2 },
            { name: 'Media Interest', score: 7.4 },
            { name: 'Dwell Time', score: 8.0 },
            { name: 'Sponsor Value', score: 6.5 },
            { name: 'Repeatability', score: 7.8 },
          ],
        },
        requirements: {
          title: 'Operational Requirements (0–10 Scale)',
          scale_min: 0,
          scale_max: 10,
          dimensions: [
            { name: 'Budget Demand', score: 6.2 },
            { name: 'Irrigation & Care', score: 7.5 },
            { name: 'Structural Load', score: 5.0 },
            { name: 'Lead Time', score: 8.3 },
            { name: 'Staffing', score: 4.5 },
            { name: 'Permits', score: 3.8 },
          ],
        },
      },
      particulars: {
        sections: [
          {
            heading: 'Scale & Precision Note',
            body: 'Demonstrates non-standard radar scales (0–10), decimal values, and a 6-axis configuration preserving exact JSON order.',
          },
        ],
      },
    },
  },
  {
    id: 'multi-page-particulars',
    label: 'Test: Long Multi-Page Particulars',
    category: 'acceptance',
    description: 'Acceptance test #10: Generates a multi-page transparent PNG sequence without shrinking text or breaking headings.',
    data: {
      event: {
        title: 'Annual Civic Pavilion & Cultural Season',
        subtitle: 'Extended operational brief verifying multi-page transparent PNG export',
        event_type: 'Multi-week exhibition',
        language: 'en',
        direction: 'ltr',
        date: '2027-04-01 – 2027-04-30',
        duration: '30 days',
        venue: 'Central Plaza & Atrium',
        location: 'Tehran, Iran',
      },
      palette: {
        potential: '#009E9A',
        requirements: '#9E1734',
        particulars: '#172A46',
      },
      charts: {
        potential: {
          title: 'Potential',
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'P01', name: 'Commercial', score: 4 },
            { id: 'P02', name: 'Footfall', score: 5 },
            { id: 'P03', name: 'Dwell Time', score: 4.5 },
            { id: 'P04', name: 'Brand', score: 5 },
            { id: 'P05', name: 'Media', score: 4.5 },
            { id: 'P06', name: 'Community', score: 5 },
            { id: 'P07', name: 'Sponsors', score: 4 },
            { id: 'P08', name: 'Repeatability', score: 4 },
            { id: 'P09', name: 'Spillover', score: 4 },
          ],
        },
        requirements: {
          title: 'Operational Requirements',
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'D01', name: 'Budget', score: 4.5 },
            { id: 'D02', name: 'Complexity', score: 4.5 },
            { id: 'D03', name: 'Lead Time', score: 5 },
            { id: 'D04', name: 'Footprint', score: 5 },
            { id: 'D05', name: 'AV & Power', score: 4 },
            { id: 'D06', name: 'Staffing', score: 4.5 },
            { id: 'D07', name: 'Permits', score: 4 },
            { id: 'D08', name: 'Logistics', score: 4 },
            { id: 'D09', name: 'Reset', score: 4 },
          ],
        },
      },
      particulars: {
        title: 'Comprehensive Event Particulars',
        sections: [
          {
            heading: '1. Curatorial Direction & Season Mandate',
            body: 'This month-long cultural season transforms the primary arrival plaza and interior atrium into a calm civic reading and exhibition landscape. Programming rotates weekly between architectural models, craft workshops, chamber performances, and evening panel talks.\n\nEach activation is designed around lightweight modular timber platforms that can be reconfigured in under two hours outside core trading hours, ensuring uninterrupted tenant sightlines and pedestrian flow.',
          },
          {
            heading: '2. Core Program Parameters',
            items: [
              { label: 'Season dates', value: 'April 1 – April 30, 2027 (30 operating days)' },
              { label: 'Daily opening hours', value: '10:30–21:30 (Extended until 22:30 Thursdays)' },
              { label: 'Estimated cumulative attendance', value: '18,000–24,000 visitors' },
              { label: 'Peak simultaneous occupancy', value: '380 guests across main plaza & atrium' },
              { label: 'Accessibility standard', value: 'Step-free circulation, tactile floor markers, captioned talks' },
              { label: 'Partner institutions', value: '4 design schools, 12 independent studios, 2 publishing houses' },
            ],
          },
          {
            heading: '3. Spatial Zoning & Circulation',
            blocks: [
              {
                type: 'bullet_list',
                items: [
                  { label: 'Zone A — Main Pavilion', text: '180 m² open-sided timber canopy housing rotating weekly exhibitions and reading tables.' },
                  { label: 'Zone B — Lecture Steps', text: 'Raked acoustic seating for 75 guests with recessed floor power boxes and ambient uplighting.' },
                  { label: 'Zone C — Workshop Alcove', text: 'Washable flooring, dedicated sink access, and lockable overnight tool cabinetry.' },
                  { label: 'Zone D — Quiet Lounge', text: 'Acoustic felt screens and low seating positioned near the mezzanine café terrace.' },
                  { label: 'Circulation Spine', text: 'Continuous 3.2m unobstructed emergency egress corridor from north entrance to south doors.' },
                ],
              },
              {
                type: 'callout',
                tone: 'note',
                title: 'Sightline Policy',
                text: 'No freestanding partition, totem, or floral screen inside Zone A may exceed 1.8m in height along the east-west retail facade. Exceptions require written sign-off from Leasing and Operations 14 days prior to installation.',
              },
            ],
          },
          {
            heading: '4. Weekly Programming Schedule',
            blocks: [
              {
                type: 'table',
                caption: 'Four-week rotation calendar and primary technical loads',
                headers: ['Week', 'Theme', 'Key Format', 'Peak Staff', 'AV Load'],
                rows: [
                  ['Week 1', 'Civic Materiality', 'Opening exhibition & keynote', '10', 'High'],
                  ['Week 2', 'Light & Acoustics', 'Chamber music & lighting labs', '8', 'High'],
                  ['Week 3', 'Small-Scale Craft', 'Open studios & weekend market', '12', 'Moderate'],
                  ['Week 4', 'Publishing & Print', 'Book fair & closing symposium', '9', 'Moderate'],
                ],
              },
            ],
          },
          {
            heading: '5. Staffing & Escalation Matrix',
            blocks: [
              {
                type: 'table',
                caption: 'Daily shift responsibilities and coverage windows',
                headers: ['Role', 'Shift Window', 'Headcount', 'Primary Responsibility'],
                rows: [
                  ['Season Producer', '10:00–20:00', '1', 'Partner coordination, daily debrief, incident sign-off'],
                  ['Floor Manager', '10:00–22:00', '2 (split)', 'Opening checks, egress audits, shift handovers'],
                  ['Exhibition Hosts', '10:30–21:30', '4', 'Visitor orientation, seating turnover, survey capture'],
                  ['AV Technician', '13:00–22:00', '1', 'Soundchecks, panel mics, projection & lighting cues'],
                  ['Cleaning & Reset', '21:30–23:00', '2', 'Surface care, waste sorting, overnight secure check'],
                ],
              },
            ],
          },
          {
            heading: '6. Safety, Permits & Sustainability Protocol',
            blocks: [
              {
                type: 'numbered_list',
                items: [
                  'Submit structural engineering stamp for canopy footings and overhead lighting truss.',
                  'Verify fire-retardant certification on all drapery, acoustic felt, and printed vinyl banners.',
                  'Provide daily pre-opening checklist confirming cable ramps, extinguisher clearance, and signage.',
                  'Route at least 80% of modular timber decking into post-event storage for autumn reuse.',
                  'Compile post-event attendance counts, dwell observations, and tenant feedback within 10 business days.',
                ],
              },
              { type: 'divider' },
              {
                type: 'paragraph',
                text: 'Special characters verification: Q&A panels, "Artist in Residence" showcases, partner terms (net-30 / 15% retention), and archival documentation <2027-Ed. 1> should render without escaping glitches.',
              },
            ],
          },
        ],
      },
      metadata: {
        profile_version: '1.2',
        assessment_date: '2026-12-20',
        notes: 'Long-form stress test confirming deterministic multi-page transparent PNG export without clipping or text shrinking.',
      },
    },
  },
  {
    id: 'minimal-extra-fields',
    label: 'Test: Minimal & Extra Fields + Mixed Title',
    category: 'acceptance',
    description: 'Acceptance tests #5, #11, #16, #18, #19: Mixed Persian/Latin title, special chars, no particulars sections, harmless extra fields.',
    data: {
      event: {
        title: 'نشست برند & Design: "Future of Retail" (۲۰۲۷)',
        language: 'fa',
        custom_internal_tag: 'harmless-extra-field',
        legacy_code: 404,
      },
      palette: {
        potential: '#009E9A',
        requirements: '#9E1734',
        particulars: '#172A46',
      },
      charts: {
        potential: {
          dimensions: [
            { name: 'تجاری (Commercial)', score: 3 },
            { name: 'بازدید (Footfall)', score: 4 },
            { name: 'برند (Brand)', score: 5 },
          ],
        },
        requirements: {
          dimensions: [
            { name: 'بودجه', score: 2 },
            { name: 'زمان', score: 3 },
            { name: 'فضا', score: 2.5 },
          ],
        },
      },
      extra_root_metadata: {
        note: 'Should be safely ignored by the parser.',
      },
    },
  },
  {
    id: 'validation-errors',
    label: 'Test: Validation Errors Demo',
    category: 'acceptance',
    description: 'Acceptance tests #6–#9: Demonstrates path-specific errors (out-of-range score, invalid hex color, missing palette key).',
    data: {
      event: {
        title: 'Invalid Test Profile',
        language: 'en',
        direction: 'ltr',
      },
      palette: {
        potential: '#009E9A',
        requirements: 'burgundy-not-hex',
      },
      charts: {
        potential: {
          scale_min: 1,
          scale_max: 5,
          dimensions: [
            { id: 'P01', name: 'Commercial', score: 3 },
            { id: 'P02', name: 'Footfall', score: 4 },
            { id: 'P03', name: 'Dwell Time', score: 6.5 },
          ],
        },
        requirements: {
          scale_min: 1,
          scale_max: 5,
          dimensions: [],
        },
      },
    },
  },
];

export const DEFAULT_EXAMPLE_JSON = JSON.stringify(EXAMPLE_PRESETS[0].data, null, 2);
