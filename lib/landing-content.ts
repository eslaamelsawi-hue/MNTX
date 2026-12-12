/** The admin_settings row the whole landing page's copy lives in. */
export const LANDING_CONTENT_KEY = "mentorship_landing_content"

export type Card = { title: string; body: string }
export type Locked = { cipher: string; teaser: string }
export type CompareRow = { label: string; alone: boolean; withUs: boolean }
export type FeatureGroup = { title: string; badge?: string; items: string[] }
export type Faq = { q: string; a: string }

export type LandingContent = {
  nav: { features: string; results: string; program: string; faq: string; cta: string; ctaFull: string }
  hero: {
    eyebrow: string
    badgeOpen: string
    badgeFull: string
    headline: string
    openWord: string
    fullWord: string
    lead: string
    tags: string[]
    ctaPrimary: string
    ctaPrimaryFull: string
    ctaSecondary: string
    ctaNote: string
    statusNoteOpen: string
    statusNoteFull: string
    introLine: string
    stats: { weeks: string; sessions: string; oneToOne: string; lifetime: string }
    floats: string[]
  }
  ticker: string[]
  features: { kicker: string; heading: string; sub: string; cards: Card[]; locked: Locked[] }
  results: { kicker: string; heading: string; sub: string; firms: string[] }
  mentor: { kicker: string; heading: string; big: string; statNumber: string; statLabel: string; body: string }
  program: {
    kicker: string
    heading: string
    subOpen: string
    subFull: string
    badgeOpen: string
    badgeFull: string
    cardTitle: string
    cardBody: string
    rowDuration: string
    rowSessions: string
    rowFormat: string
    rowFormatValue: string
    rowPayment: string
    rowPaymentValue: string
    rowSeats: string
    ctaIntro: string
    ctaStandard: string
    noteIntro: string
    noteStandard: string
    noteFull: string
    compareHeading: string
    compareAlone: string
    compareWith: string
    compare: CompareRow[]
  }
  /** The full list behind the hero's second button. */
  allFeatures: { button: string; heading: string; sub: string; groups: FeatureGroup[] }
  faq: { kicker: string; heading: string; items: Faq[] }
  closing: { headingOpen: string; headingFull: string; bodyOpen: string; bodyFull: string }
  footer: { risk: string }
}

/**
 * Everything the page says, out of the box.
 *
 * Stored copy is merged over this, so a field an admin never touched keeps
 * its default and a field removed from the form reappears rather than
 * rendering blank.
 */
export const DEFAULT_CONTENT: LandingContent = {
  nav: {
    features: "المميزات",
    results: "النتائج",
    program: "البرنامج",
    faq: "الأسئلة",
    cta: "قدّم الآن",
    ctaFull: "الدفعة اكتملت",
  },
  hero: {
    eyebrow: "MENTIX · 1-ON-1 MENTORSHIP",
    badgeOpen: "التقديم مفتوح لدفعة {month}",
    badgeFull: "اكتملت مقاعد دفعة {month}",
    headline: "دفعة {month}",
    openWord: "مفتوحة",
    fullWord: "اكتملت",
    lead: "مينتورشيب فردي بالكامل: {sessions} جلسات مباشرة معايا، واحدة كل أسبوع. نراجع صفقاتك صفقة صفقة، نظبط إدارة المخاطر على حسابك إنت، ونصلّح طريقة تفكيرك وإنت بتتداول — مش فيديوهات تتفرج عليها لوحدك.",
    tags: ["تتعلّم", "تطبّق", "تراجع صفقاتك", "تلتزم"],
    ctaPrimary: "قدّم مكانك",
    ctaPrimaryFull: "شوف تفاصيل الدفعة",
    ctaSecondary: "إيه اللي هتاخده؟",
    ctaNote: "بتقدّم طلب أولًا — نراجعه، ولو مناسب يوصلك لينك الدفع. مفيش دفع قبل القبول.",
    statusNoteOpen: "التقديم بيتقفل أوتوماتيك أول ما العدد يكتمل.",
    statusNoteFull: "التقديم اتقفل لما العدد اكتمل. تابعنا لمعرفة موعد الدفعة القادمة.",
    introLine: "{price} لأول {introSeats} بس — وبعدها بيرجع {standardPrice}.",
    stats: {
      weeks: "أسابيع",
      sessions: "جلسات فردية مباشرة",
      oneToOne: "متابعة شخصية بالكامل",
      lifetime: "وصول مدى الحياة للمجتمع",
    },
    floats: ["جلسة 1:1 كل أسبوع", "مراجعة صفقاتك", "مجتمع خاص"],
  },
  ticker: [
    "دفعة مفتوحة",
    "مقاعد محدودة",
    "متابعة فردية بالكامل",
    "1-ON-1",
    "جلسات مباشرة أسبوعية",
    "مراجعة صفقاتك",
    "إدارة مخاطر على مقاس حسابك",
    "مجتمع خاص مدى الحياة",
    "MENTIX TRADING",
  ],
  features: {
    kicker: "WHAT YOU GET",
    heading: "كل اللي هتاخده",
    sub: "مش كورس مسجّل — ده نظام كامل حواليه حد بيمشي معاك خطوة بخطوة.",
    cards: [
      { title: "جلسات فردية مباشرة", body: "وقت خاص بيك إنت بس كل أسبوع — نراجع اللي حصل، ونحدد خطوتك الجاية." },
      { title: "مراجعة شخصية لصفقاتك", body: "صفقاتك بتتراجع واحدة واحدة، عشان تعرف صح فين وغلط فين — بالظبط." },
      { title: "إدارة مخاطر على مقاس حسابك", body: "خطة مخاطرة مبنية على حسابك إنت، وحد يومي واضح بتلتزم بيه." },
      { title: "سيكولوجية التداول", body: "التعامل مع الخسارة، والانضباط، وإنك تعرف تقف في الوقت الصح." },
      { title: "استراتيجية مثبتة وقابلة للتطبيق", body: "سيستم كامل بأفكار وإعدادات تداول، مش مجموعة نصايح متفرقة." },
      { title: "مجتمع خاص على ديسكورد", body: "مساحة مقفولة مع متداولين جادين — والوصول بيفضل معاك مدى الحياة." },
    ],
    locked: [
      { cipher: "REVEAL SOON", teaser: "مفاجأة دفعة يناير. مش هنكشفها هنا." },
      { cipher: "CLASSIFIED", teaser: "ميزة مقفولة. بتتكشف للمقبولين الأول." },
    ],
  },
  results: {
    kicker: "VERIFIED RESULTS",
    heading: "نتائج موثّقة",
    sub: "شهادات واجتيازات وسحب أرباح حقيقية من شركات التمويل — مش سكرين شوت.",
    firms: ["Alpha Capital", "My Funded Futures", "Maven Trading", "Lucid Trading", "Tradeify"],
  },
  mentor: {
    kicker: "THE MENTOR",
    heading: "مين اللي هيدرّبك؟",
    big: "متداول بحسابات ممولة فعليًا — مش حد بيشرح من كتاب.",
    statNumber: "100%",
    statLabel: "سيستم ناجح ومثبت بالسحوبات والأرباح\nاللي حققها المنتور والمتدربين اللي سبقوك",
    body: "نفس الطريقة اللي بتداول بيها هي اللي بتتشرح جوه المينتورشيب — ومش بتتباع كسر، بتتسلّم كنظام كامل بتطبّقه تحت إشرافي.",
  },
  program: {
    kicker: "THE PROGRAM",
    heading: "دفعة {month}",
    subOpen: "بتحجز مقعدك وتدفع على طول، والمقاعد محدودة.",
    subFull: "اكتمل عدد المقبولين في الدفعة دي. تابعنا لمعرفة موعد فتح الدفعة القادمة.",
    badgeOpen: "مفتوح",
    badgeFull: "مكتمل",
    cardTitle: "المينتورشيب الفردي",
    cardBody: "{weeks} أسابيع، جلسة فردية كل أسبوع، ومتابعة لصفقاتك بينها. والوصول للمجتمع الخاص بيفضل معاك بعد ما البرنامج يخلص.",
    rowDuration: "المدة",
    rowSessions: "الجلسات",
    rowFormat: "الطريقة",
    rowFormatValue: "أونلاين مباشر",
    rowPayment: "الدفع",
    rowPaymentValue: "متاح الدفع فيزا أو USDT أو InstaPay",
    rowSeats: "المقاعد المتبقية",
    ctaIntro: "احجز مقعدك بالسعر ده",
    ctaStandard: "احجز مقعدك",
    noteIntro: "السعر ده لأول {introSeats} بس، وبعدها بيرجع {standardPrice}.",
    noteStandard: "بتحجز مقعدك وتدفع على طول، والمقاعد محدودة.",
    noteFull: "التقديم مقفول دلوقتي. الدفعة القادمة هتتفتح قريب.",
    compareHeading: "الفرق",
    compareAlone: "لوحدك",
    compareWith: "معانا",
    compare: [
      { label: "استراتيجية مكتوبة وواضحة", alone: false, withUs: true },
      { label: "نظام إدارة مخاطر على مقاس حسابك", alone: false, withUs: true },
      { label: "حد يومي للخسارة بتلتزم بيه", alone: false, withUs: true },
      { label: "حد يراجع صفقاتك ويقولك الغلط فين", alone: false, withUs: true },
      { label: "متابعة أسبوعية لتقدّمك", alone: false, withUs: true },
      { label: "خطة لتكبير الحساب بالتدريج", alone: false, withUs: true },
      { label: "مجتمع متداولين جادين", alone: false, withUs: true },
      { label: "تجرّب وتخسر لحد ما تتعلم", alone: true, withUs: false },
    ],
  },
  allFeatures: {
    button: "جميع مميزات المينتورشيب",
    heading: "كل مميزات المينتورشيب",
    sub: "القائمة الكاملة لكل حاجة بتاخدها مع المينتورشيب الفردي.",
    groups: [
      {
        title: "خلال الـ{weeks} أسابيع ({sessions} جلسات)",
        items: [
          "شرح وتدريب خطوة بخطوة",
          "جلسات مباشرة معي",
          "تطبيق عملي على كل درس",
          "تطوير طريقة تفكيرك في التداول",
          "متابعة تطورك طوال المينتورشيب",
          "متابعة ودعم مستمر",
        ],
      },
      {
        title: "المتابعة الفردية",
        badge: "1-on-1",
        items: [
          "جلسة فردية معي كل أسبوع",
          "إدارة مخاطر مصممة حسب أسلوبك وحساباتك",
          "خطة مخصصة لتكبير حسابك تدريجيًا",
          "ملاحظات شخصية على تنفيذ صفقاتك",
          "مراجعة شخصية لصفقاتك",
          "تعديل وتحسين طريقة تفكيرك أثناء التداول",
          "رقم هاتف خاص للتواصل المباشر",
        ],
      },
      {
        title: "التداول والتعليم",
        items: [
          "استراتيجية تداول مثبتة وقابلة للتطبيق",
          "نظام متكامل لإدارة المخاطر",
          "أفكار وإعدادات تداول",
          "تحليل وتعليق أسبوعي على السوق",
          "تحليل ومراجعة شاملة للسوق كل أسبوع",
          "مكتبة تعليمية من الألف إلى الياء",
          "مراجعة وتحليل الصفقات",
          "تطوير عقلية المتداول",
          "تحليل مباشر لصفقاتك: أين أخطأت وما الذي فاتك",
        ],
      },
      {
        title: "عضوية المجتمع الخاص",
        items: [
          "عضوية في المجتمع الخاص والحصري على ديسكورد",
          "تواصل مع متداولين جادين",
          "وصول مدى الحياة",
        ],
      },
      {
        title: "أولوية في كل شيء",
        items: [
          "أولوية في بدء المينتورشيب والتجهيز لها",
          "دعم بأولوية",
          "أولوية في مراجعة صفقاتك",
          "ردود أسرع",
        ],
      },
      {
        title: "مميزات إضافية",
        items: [
          "جميع المحاضرات المسجلة الخاصة بكورس المستوى الأول مجانًا",
          "وصول مجاني للقسم المدفوع في الديسكورد",
          "مواد وأدوات تعليمية إضافية",
        ],
      },
    ],
  },
  faq: {
    kicker: "FAQ",
    heading: "أسئلة بتتكرر",
    items: [
      {
        q: "المينتورشيب مدتها قد إيه بالظبط؟",
        a: "ستة أسابيع، وفيها ست جلسات فردية مباشرة — جلسة كل أسبوع. الوصول للمجتمع الخاص والمواد التعليمية يفضل معاك بعد كده مدى الحياة.",
      },
      {
        q: "أنا مبتدئ خالص، تنفع معايا؟",
        a: "تنفع. المكتبة التعليمية من الألف إلى الياء، والجلسات بتتبني على مستواك الحالي مش على مستوى افتراضي. أهم شرط هو الالتزام بالوقت والتطبيق.",
      },
      {
        q: "الجلسات بتكون إمتى؟",
        a: "بنتفق على ميعاد ثابت يناسب جدولك بعد قبول طلبك، والجلسات بتتسجل فتقدر ترجعلها في أي وقت من لوحة التحكم بتاعتك.",
      },
      {
        q: "أقدر أقسّم الدفع؟",
        a: "أيوه. ينفع نقسّم المبلغ على دفعتين، وبنتفق على المبلغ وميعاد كل دفعة قبل أي دفع.",
      },
      {
        q: "الدفع بيترد؟",
        a: "لأ. كل المدفوعات نهائية وغير مستردة، وده مكتوب في الشروط اللي بتوافق عليها قبل الدفع. المبلغ بيترد في حالة واحدة بس: لو إحنا مش قادرين نقدّم البرنامج من ناحيتنا.",
      },
      {
        q: "لو مقعد الدفعة الحالية خلص؟",
        a: "التقديم بيتقفل أوتوماتيك لما العدد يكتمل، وبيفتح تاني مع الدفعة الجديدة. تابعنا عشان تعرف ميعاد فتحها.",
      },
    ],
  },
  closing: {
    headingOpen: "كفاية تتداول لوحدك.",
    headingFull: "دفعة {month} اكتملت",
    bodyOpen: "مقاعد دفعة {month} محدودة، والتقديم بيتقفل أول ما العدد يكتمل.",
    bodyFull: "دفعة {month} اكتملت، بس الدفعة القادمة جاية. تابعنا عشان تعرف ميعاد فتحها.",
  },
  footer: {
    risk: "التداول فيه مخاطرة. النتائج السابقة لا تضمن نتائج مستقبلية.",
  },
}

/** The values a {placeholder} in any of the copy above can stand for. */
export type Placeholders = Record<string, string | number>

/** Replaces every {name} it knows; an unknown one is left alone, visibly. */
export function fill(template: string, values: Placeholders): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  )
}

/** Deep-merges stored copy over the defaults, one level into each section. */
export function mergeContent(stored: unknown): LandingContent {
  if (!stored || typeof stored !== "object") return DEFAULT_CONTENT
  const out = structuredClone(DEFAULT_CONTENT) as unknown as Record<string, Record<string, unknown>>
  for (const [section, value] of Object.entries(stored as Record<string, unknown>)) {
    if (!(section in out) || !value || typeof value !== "object") continue
    for (const [field, fieldValue] of Object.entries(value as Record<string, unknown>)) {
      if (!(field in out[section])) continue
      if (fieldValue === null || fieldValue === undefined || fieldValue === "") continue
      out[section][field] = fieldValue
    }
  }
  return out as unknown as LandingContent
}

