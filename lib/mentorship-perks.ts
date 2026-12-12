/**
 * Content for the mentorship showcase page (/new2001).
 *
 * Kept as data rather than markup so the page's copy can be edited without
 * touching layout, and so the same list can feed a future pricing table or
 * comparison without being retyped. Text is Arabic — the page is Arabic-only
 * by design, like the rest of the mentorship funnel.
 */

/** Icon keys, resolved to a lucide component by the page. */
export type PerkIcon =
  | "target"
  | "user"
  | "chart"
  | "community"
  | "priority"
  | "gift"

export type PerkGroup = {
  id: string
  icon: PerkIcon
  title: string
  /** One line under the title — what this group is really for. */
  tagline: string
  badge?: string
  items: string[]
  /** Renders wide (two columns of items) instead of a third of the row. */
  wide?: boolean
}

/**
 * Order matters: the wide group spans two columns, so it has to start a row or
 * auto-placement wraps it and leaves a hole where it wouldn't fit.
 */
export const PERK_GROUPS: PerkGroup[] = [
  {
    id: "program",
    icon: "target",
    title: "البرنامج نفسه",
    tagline: "ستة أسابيع، كل أسبوع له هدف وتطبيق.",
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
    id: "one-on-one",
    icon: "user",
    title: "المتابعة الفردية",
    tagline: "مش كورس مسجّل — ده شخص بيمشي معاك.",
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
    id: "priority",
    icon: "priority",
    title: "أولوية في كل شيء",
    tagline: "طلبك قبل غيره، في كل حاجة.",
    items: [
      "أولوية في بدء المينتورشيب والتجهيز لها",
      "دعم بأولوية",
      "أولوية في مراجعة صفقاتك",
      "ردود أسرع",
    ],
  },
  {
    id: "trading",
    icon: "chart",
    title: "التداول والتعليم",
    tagline: "نظام كامل تشتغل بيه، مش مجموعة نصائح.",
    wide: true,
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
    id: "community",
    icon: "community",
    title: "المجتمع الخاص",
    tagline: "الوصول بيفضل معاك بعد ما المينتورشيب تخلص.",
    badge: "مدى الحياة",
    items: [
      "عضوية في المجتمع الخاص والحصري على ديسكورد",
      "تواصل مع متداولين جادين",
      "وصول مدى الحياة",
    ],
  },
  {
    id: "extras",
    icon: "gift",
    title: "مميزات إضافية",
    tagline: "حاجات داخلة مع الباقة من غير أي تكلفة زيادة.",
    items: [
      "جميع المحاضرات المسجلة الخاصة بكورس المستوى الأول مجانًا",
      "وصول مجاني للقسم المدفوع في الديسكورد",
      "مواد وأدوات تعليمية إضافية",
    ],
  },
]

/**
 * How a single week runs. Deliberately the rhythm of every week rather than a
 * week-by-week syllabus — the programme adapts to the trader, so promising a
 * fixed curriculum on the sales page would be promising the wrong thing.
 */
export const WEEK_RHYTHM: { step: string; title: string; desc: string }[] = [
  {
    step: "١",
    title: "جلسة فردية مباشرة",
    desc: "ساعة معايا على زووم، أنت وأنا بس. نراجع أسبوعك، ونشتغل على الحاجة اللي واقفة قدامك فعلًا.",
  },
  {
    step: "٢",
    title: "تطبيق عملي",
    desc: "تخرج من الجلسة بمهمة واضحة على الشارت وعلى حسابك — مش معلومات تتفرج عليها.",
  },
  {
    step: "٣",
    title: "مراجعة صفقاتك",
    desc: "تبعتلي صفقات الأسبوع، وأقولك بالظبط فين الخطأ وإيه اللي فاتك وإيه اللي تكرره.",
  },
  {
    step: "٤",
    title: "دعم طول الأسبوع",
    desc: "رقم مباشر ومجتمع خاص — مش مستني الجلسة الجاية لو حصلت حاجة في السوق.",
  },
]

export const FAQ: { q: string; a: string }[] = [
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
    q: "ليه فيه تقديم ومش بشتري على طول؟",
    a: "لأن المقاعد محدودة والمتابعة فردية بالكامل. الطلب بيتراجع عشان أتأكد إن البرنامج مناسب لك فعلًا قبل ما تدفع أي حاجة.",
  },
  {
    q: "أقدر أقسّم الدفع؟",
    a: "أيوه. بعد قبول طلبك ينفع نقسّم المبلغ على دفعتين، وبنتفق على المبلغ وميعاد كل دفعة في اللينك اللي هيوصلك.",
  },
  {
    q: "لو مقعد الدفعة الحالية خلص؟",
    a: "التقديم بيتقفل أوتوماتيك لما العدد يكتمل، وبيفتح تاني مع الدفعة الجديدة. تابعنا عشان تعرف ميعاد فتحها.",
  },
]
