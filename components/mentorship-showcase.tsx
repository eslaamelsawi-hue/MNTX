import {
  ArrowLeft,
  Check,
  Gift,
  LineChart,
  Target,
  UserRound,
  Users,
  Zap,
} from "lucide-react"
import { CertificateCarousel } from "@/components/certificate-carousel"
import { alexandria } from "@/lib/fonts"
import { MENTORSHIP_SESSIONS } from "@/lib/mentorship-sessions"
import { FAQ, PERK_GROUPS, WEEK_RHYTHM, type PerkGroup, type PerkIcon } from "@/lib/mentorship-perks"

const GRID_BG = [
  "radial-gradient(ellipse 900px 460px at 50% -10%, hsl(var(--primary) / 0.16), transparent 62%)",
  "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px)",
  "linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
].join(", ")

const ICONS: Record<PerkIcon, typeof Target> = {
  target: Target,
  user: UserRound,
  chart: LineChart,
  community: Users,
  priority: Zap,
  gift: Gift,
}

export type ShowcaseProps = {
  /** "يناير" — the batch the apply form is currently taking. */
  batchMonth: string
  /** Seats left in that batch; 0 means the form is shut. */
  remaining: number
  seatsFull: boolean
  /** List price and what an accepted applicant actually pays. */
  price: number
  discountedPrice: number
  discountPercent: number
}

function SeatBadge({ batchMonth, remaining, seatsFull }: Pick<ShowcaseProps, "batchMonth" | "remaining" | "seatsFull">) {
  if (seatsFull) {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-4 py-1.5 text-sm font-medium text-muted-foreground">
        اكتملت مقاعد دفعة {batchMonth}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
      </span>
      التقديم مفتوح لدفعة {batchMonth}
      {remaining <= 3 && (
        <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-bold">
          {remaining === 1 ? "مقعد واحد متاح" : `${remaining} مقاعد متاحة`}
        </span>
      )}
    </span>
  )
}

function PerkCard({ group }: { group: PerkGroup }) {
  const Icon = ICONS[group.icon]
  return (
    <div
      className={`group relative flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40 ${
        group.wide ? "lg:col-span-2" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        {group.badge && (
          <span
            dir="auto"
            className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
          >
            {group.badge}
          </span>
        )}
      </div>

      <h3 className="mt-4 text-lg font-bold text-foreground">{group.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground/80">{group.tagline}</p>

      <ul className={`mt-5 space-y-2.5 ${group.wide ? "sm:columns-2 sm:gap-8 sm:space-y-0" : ""}`}>
        {group.items.map((item) => (
          <li
            key={item}
            className={`flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground ${
              group.wide ? "sm:mb-2.5 sm:break-inside-avoid" : ""
            }`}
          >
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The primary call to action, which turns into a dead-end notice when the
 *  batch is full — the apply route rejects submissions then, so promising an
 *  open form would send people to a closed one. */
function ApplyCta({ seatsFull, batchMonth }: { seatsFull: boolean; batchMonth: string }) {
  if (seatsFull) {
    return (
      <div className="rounded-2xl border border-border bg-muted/40 p-6 text-center">
        <p className="font-bold text-foreground">التقديم مغلق حاليًا</p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          وصلنا للعدد المطلوب في دفعة {batchMonth}. تابعنا لمعرفة موعد فتح التقديم للدفعة القادمة.
        </p>
      </div>
    )
  }
  return (
    <a
      href="/apply"
      className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-8 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/90"
    >
      قدّم على المينتورشيب
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    </a>
  )
}

/** One live session a week, so the programme's length follows the session count. */
const WEEKS = MENTORSHIP_SESSIONS

export function MentorshipShowcase({
  batchMonth,
  remaining,
  seatsFull,
  price,
  discountedPrice,
  discountPercent,
}: ShowcaseProps) {
  const stats = [
    { value: String(WEEKS), label: "أسابيع" },
    { value: String(MENTORSHIP_SESSIONS), label: "جلسات فردية مباشرة" },
    { value: "1-1", label: "متابعة شخصية بالكامل" },
    { value: "∞", label: "وصول مدى الحياة للمجتمع" },
  ]

  return (
    <div
      dir="rtl"
      lang="ar"
      className={`${alexandria.className} min-h-screen bg-background pb-24 text-foreground md:pb-0`}
      style={{ backgroundImage: GRID_BG, backgroundSize: "100% 100%, 32px 32px, 32px 32px" }}
    >
      <div className="mx-auto w-[92%] max-w-5xl py-14 md:py-20">
        {/* Hero */}
        <section className="text-center">
          <SeatBadge batchMonth={batchMonth} remaining={remaining} seatsFull={seatsFull} />

          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-[1.3] text-balance md:text-6xl">
            مينتورشيب <span className="text-primary">فردي</span> — تتدرّب تحت إشراف مباشر، مش لوحدك
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
            {WEEKS} أسابيع، جلسة فردية معايا كل أسبوع، مراجعة لصفقاتك بالاسم، وخطة إدارة مخاطر
            مكتوبة على مقاس حسابك. وفي الآخر بتفضل في المجتمع الخاص مدى الحياة.
          </p>

          <div className="mt-8 flex flex-col items-center gap-4">
            <ApplyCta seatsFull={seatsFull} batchMonth={batchMonth} />
            {!seatsFull && (
              <p className="text-xs text-muted-foreground">
                بتقدّم طلب أولًا — نراجعه، ولو مناسب يوصلك لينك الدفع. مفيش دفع قبل القبول.
              </p>
            )}
          </div>
        </section>

        {/* The numbers, at a glance */}
        <section className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-card px-4 py-5 text-center">
              <p className="text-3xl font-extrabold text-primary md:text-4xl">{s.value}</p>
              <p className="mt-1.5 text-xs leading-snug text-muted-foreground md:text-sm">{s.label}</p>
            </div>
          ))}
        </section>

        {/* How a week runs */}
        <section className="mt-20">
          <header className="text-center">
            <h2 className="text-3xl font-extrabold text-balance md:text-4xl">الأسبوع بيمشي إزاي؟</h2>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
              نفس الإيقاع يتكرر {WEEKS} أسابيع — عشان التقدّم يبقى مبني على تطبيق، مش على مشاهدة.
            </p>
          </header>

          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WEEK_RHYTHM.map((step) => (
              <li key={step.title} className="relative rounded-2xl border border-border bg-card p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-base font-extrabold text-primary">
                  {step.step}
                </span>
                <h3 className="mt-4 font-bold text-foreground">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Everything included */}
        <section className="mt-20">
          <header className="text-center">
            <h2 className="text-3xl font-extrabold text-balance md:text-4xl">
              كل اللي <span className="text-primary">بتاخده</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
              ده مش كورس مسجّل تتفرج عليه لوحدك — دي متابعة فردية بنظام كامل حواليها.
            </p>
          </header>

          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PERK_GROUPS.map((group) => (
              <PerkCard key={group.id} group={group} />
            ))}
          </div>
        </section>

        {/* Proof */}
        <section className="mt-20">
          <header className="text-center">
            <h2 className="text-3xl font-extrabold text-balance md:text-4xl">النتائج موثّقة</h2>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-muted-foreground">
              شهادات واجتيازات وسحب أرباح حقيقية من شركات التمويل — مش سكرين شوت.
            </p>
          </header>
          <div className="mt-10">
            <CertificateCarousel />
          </div>
        </section>

        {/* Price */}
        <section className="mt-20">
          <div className="mx-auto max-w-2xl rounded-3xl border border-primary/30 bg-card p-7 shadow-[0_0_90px_-25px_hsl(var(--primary)/0.28)] md:p-10">
            <div className="text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-4 py-1.5 text-xs font-medium text-muted-foreground">
                باقة المينتورشيب الفردي
              </span>

              {discountPercent > 0 ? (
                <>
                  <div className="mt-6 flex items-end justify-center gap-3" dir="ltr">
                    <span className="text-5xl font-extrabold leading-none text-primary md:text-6xl">
                      ${discountedPrice}
                    </span>
                    <span className="pb-1.5 text-xl font-bold text-muted-foreground line-through decoration-2">
                      ${price}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    خصم <span className="font-bold text-primary">{discountPercent}%</span> للمقبولين في دفعة{" "}
                    {batchMonth}
                  </p>
                </>
              ) : (
                <div className="mt-6" dir="ltr">
                  <span className="text-5xl font-extrabold leading-none text-primary md:text-6xl">${price}</span>
                </div>
              )}
            </div>

            <ul className="mt-8 space-y-2.5 border-t border-border pt-7">
              {[
                `${MENTORSHIP_SESSIONS} جلسات فردية مباشرة معايا على مدار ${WEEKS} أسابيع`,
                "الاستراتيجية ونظام إدارة المخاطر كاملين",
                "مراجعة صفقاتك ورقم تواصل مباشر",
                "عضوية المجتمع الخاص مدى الحياة",
                "محاضرات كورس المستوى الأول مجانًا",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 border-t border-border pt-7 text-center">
              <ApplyCta seatsFull={seatsFull} batchMonth={batchMonth} />
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                التقسيط على دفعتين متاح بعد القبول، وبنتفق على المبالغ والمواعيد قبل أي دفع.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-20">
          <header className="text-center">
            <h2 className="text-3xl font-extrabold text-balance md:text-4xl">أسئلة بتتكرر</h2>
          </header>

          <div className="mx-auto mt-10 max-w-2xl divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {FAQ.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer items-center justify-between gap-4 p-5 text-right font-bold text-foreground transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-xl font-normal text-primary transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Close */}
        <section className="mt-20 rounded-3xl border border-primary/30 bg-primary/5 p-8 text-center md:p-12">
          <h2 className="mx-auto max-w-2xl text-3xl font-extrabold leading-tight text-balance md:text-4xl">
            {seatsFull ? `دفعة ${batchMonth} اكتملت` : `دفعة ${batchMonth} مفتوحة للتقديم`}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            {seatsFull
              ? "المقاعد محدودة عشان المتابعة فردية بالكامل. تابعنا لمعرفة موعد فتح الدفعة القادمة."
              : "المقاعد محدودة عشان المتابعة فردية بالكامل، والتقديم يُغلق أوتوماتيك عند اكتمال العدد."}
          </p>
          <div className="mt-8 flex justify-center">
            <ApplyCta seatsFull={seatsFull} batchMonth={batchMonth} />
          </div>
        </section>
      </div>

      {/* Mobile: the ask stays reachable without scrolling back up. */}
      {!seatsFull && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-foreground">دفعة {batchMonth}</p>
              <p className="truncate text-xs text-muted-foreground">
                {remaining === 1 ? "مقعد واحد متاح" : `${remaining} مقاعد متاحة`}
              </p>
            </div>
            <a
              href="/apply"
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground"
            >
              قدّم الآن
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
