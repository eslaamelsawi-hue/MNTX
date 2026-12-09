import Image from "next/image"
import { TrendingUp } from "lucide-react"
import { alexandria } from "@/lib/fonts"
import { CERTIFICATES } from "@/lib/certificates"
import { FAQ } from "@/lib/mentorship-perks"
import { MENTORSHIP_SESSIONS } from "@/lib/mentorship-sessions"
import { ShowcaseFx } from "@/components/showcase/showcase-fx"
import { ApplyLauncher } from "@/components/showcase/apply-launcher"
import s from "@/components/showcase/showcase.module.css"

function LockIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4.5" y="11" width="15" height="10" rx="2" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  )
}

/** One live session a week, so the programme's length follows the session count. */
const WEEKS = MENTORSHIP_SESSIONS

export type LandingProps = {
  /** "يناير" — the batch the apply form is currently taking. */
  batchMonth: string
  /** Seats left in that batch; 0 means the form is shut. */
  remaining: number
  seatsFull: boolean
  /** List price and what a seat actually costs right now. */
  price: number
  discountedPrice: number
  discountPercent: number
  /** True while the opening offer on this batch is still available. */
  isIntro?: boolean
  introSeatsLeft?: number
  /** What a seat costs once that offer runs out. */
  standardPrice?: number
}

/** 41.666…% reads as 41.7%; a round number stays round. */
function formatPercent(percent: number): string {
  return Number.isInteger(percent) ? String(percent) : percent.toFixed(1)
}

const seatWord = (count: number) => (count === 1 ? "مقعد" : `${count} مقاعد`)

const TICKER = [
  "دفعة مفتوحة",
  "مقاعد محدودة",
  "متابعة فردية بالكامل",
  "1-ON-1",
  "جلسات مباشرة أسبوعية",
  "مراجعة صفقاتك",
  "إدارة مخاطر على مقاس حسابك",
  "مجتمع خاص مدى الحياة",
  "MENTIX TRADING",
]

/**
 * The last two cards name nothing: the perks are real, but held back as a
 * reveal. Everything about them lives here so the teasers can be swapped for
 * the real cards the moment they're announced.
 */
const LOCKED: { cipher: string; teaser: string; barWidth: number }[] = [
  {
    cipher: "REVEAL SOON",
    teaser: "مفاجأة دفعة يناير. مش هنكشفها هنا.",
    barWidth: 128,
  },
  {
    cipher: "CLASSIFIED",
    teaser: "ميزة مقفولة. بتتكشف للمقبولين الأول.",
    barWidth: 104,
  },
]

/**
 * Whether a ticker item is Latin throughout. An item like "1-ON-1" has to be
 * laid out left-to-right: given RTL, the bidi algorithm splits it around the
 * letters and renders it as "ON-1-1".
 */
const isLatin = (text: string) => !/[\u0600-\u06FF]/.test(text)

/** Prop firms the certificates below actually come from. */
const FIRMS = ["Alpha Capital", "My Funded Futures", "Maven Trading", "Lucid Trading", "Tradeify"]

const COMPARE: { label: string; alone: boolean; withUs: boolean }[] = [
  { label: "استراتيجية مكتوبة وواضحة", alone: false, withUs: true },
  { label: "نظام إدارة مخاطر على مقاس حسابك", alone: false, withUs: true },
  { label: "حد يومي للخسارة بتلتزم بيه", alone: false, withUs: true },
  { label: "حد يراجع صفقاتك ويقولك الغلط فين", alone: false, withUs: true },
  { label: "متابعة أسبوعية لتقدّمك", alone: false, withUs: true },
  { label: "خطة لتكبير الحساب بالتدريج", alone: false, withUs: true },
  { label: "مجتمع متداولين جادين", alone: false, withUs: true },
  { label: "تجرّب وتخسر لحد ما تتعلم", alone: true, withUs: false },
]

export function MentorshipLanding({
  batchMonth,
  remaining,
  seatsFull,
  price,
  discountedPrice,
  discountPercent,
  isIntro = false,
  introSeatsLeft = 0,
  standardPrice = discountedPrice,
}: LandingProps) {
  const seatsLabel = remaining === 1 ? "مقعد واحد" : `${remaining} مقاعد`

  return (
    <div dir="rtl" lang="ar" data-showcase className={`${alexandria.className} ${s.page}`}>
      <ShowcaseFx />
      {!seatsFull && (
        <ApplyLauncher
          batchMonth={batchMonth}
          sessions={MENTORSHIP_SESSIONS}
          weeks={WEEKS}
          price={price}
          discountedPrice={discountedPrice}
          discountPercent={discountPercent}
        />
      )}

      {/* ------------------------------------------------------------ nav */}
      <nav className={s.nav}>
        <div className={s.navIn}>
          <a href="#hero" className={s.brand}>
            <TrendingUp size={19} strokeWidth={2.6} />
            Mentix
          </a>
          <div className={s.links}>
            <a href="#inside">المميزات</a>
            <a href="#results">النتائج</a>
            <a href="#join">البرنامج</a>
            <a href="#faq">الأسئلة</a>
          </div>
          {seatsFull ? (
            <a href="#join" className={`${s.pill} ${s.pillGhost}`}>
              الدفعة اكتملت
            </a>
          ) : (
            <a href="/apply" data-apply className={s.pill}>
              قدّم الآن
            </a>
          )}
        </div>
      </nav>

      {/* ----------------------------------------------------------- hero */}
      <header className={s.hero} id="hero">
        <div className={s.heroBg} aria-hidden="true">
          <span className={`${s.glow} ${s.glowA}`} />
          <span className={`${s.glow} ${s.glowB}`} />
          <span className={`${s.glow} ${s.glowC}`} />
          <span className={s.gridBg} />
        </div>

        <div className={s.wrap}>
          <div className={s.heroGrid}>
            <div>
              <p className={`${s.eyebrow} reveal`} data-reveal>
                MENTIX · 1-ON-1 MENTORSHIP
              </p>

              <h1 className={`${s.h1} reveal`} data-reveal>
                دفعة {batchMonth} <em>{seatsFull ? "اكتملت" : "مفتوحة"}</em>
                <span className={s.dot}>.</span>
              </h1>

              <p className={`${s.lead} reveal`} data-reveal>
                مينتورشيب فردي بالكامل: {MENTORSHIP_SESSIONS} جلسات مباشرة معايا، واحدة كل أسبوع. نراجع صفقاتك
                صفقة صفقة، نظبط إدارة المخاطر على حسابك إنت، ونصلّح طريقة تفكيرك وإنت بتتداول — مش فيديوهات
                تتفرج عليها لوحدك.
              </p>

              <div className={`${s.tagline} reveal`} data-reveal>
                <span>تتعلّم</span>
                <span>تطبّق</span>
                <span>تراجع صفقاتك</span>
                <span>تلتزم</span>
              </div>

              {isIntro && !seatsFull && (
                <p className={`${s.introLine} reveal`} data-reveal>
                  <b dir="ltr">${discountedPrice}</b> لأول {seatWord(introSeatsLeft)} بس — وبعدها بيرجع{" "}
                  <b dir="ltr">${standardPrice}</b>.
                </p>
              )}

              <div className={`${s.ctas} reveal`} data-reveal>
                {seatsFull ? (
                  <a href="#join" className={s.btnMain}>
                    شوف تفاصيل الدفعة
                    <span className={s.go} aria-hidden="true">←</span>
                  </a>
                ) : (
                  <a href="/apply" data-apply className={s.btnMain}>
                    قدّم مكانك
                    <span className={s.go} aria-hidden="true">←</span>
                  </a>
                )}
                <a href="#inside" className={s.btnLink}>
                  إيه اللي هتاخده؟
                </a>
              </div>

              <div className={`${s.status} reveal`} data-reveal>
                <div className={s.statusTop}>
                  {seatsFull ? (
                    <span className={s.openBadge}>CLOSED</span>
                  ) : (
                    <span className={s.openBadge}>
                      <span className={s.ldot} /> OPEN NOW
                    </span>
                  )}
                  <span>دفعة {batchMonth}</span>
                </div>

                <div className={s.statusCells}>
                  <div className={s.cell}>
                    <b>{seatsFull ? "0" : remaining}</b>
                    <span>مقاعد متبقية</span>
                  </div>
                  <div className={s.cell}>
                    <b>{MENTORSHIP_SESSIONS}</b>
                    <span>جلسات فردية</span>
                  </div>
                  <div className={s.cell}>
                    <b>{WEEKS}</b>
                    <span>أسابيع</span>
                  </div>
                </div>

                <p className={s.statusNote}>
                  {seatsFull
                    ? "التقديم اتقفل لما العدد اكتمل. تابعنا لمعرفة موعد الدفعة القادمة."
                    : "التقديم بيتقفل أوتوماتيك أول ما العدد يكتمل."}
                </p>
              </div>
            </div>

            <div className={s.stage} aria-hidden="true">
              <span className={s.orbit} />
              <span className={`${s.orbit} ${s.orbit2}`} />
              <div className={s.tile}>
                <span className={s.tileMark}>M</span>
              </div>
              <span className={`${s.float} ${s.f1}`}>جلسة 1:1 كل أسبوع</span>
              <span className={`${s.float} ${s.f2}`}>مراجعة صفقاتك</span>
              <span className={`${s.float} ${s.f3}`}>مجتمع خاص</span>
            </div>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------------- ticker */}
      <div className={s.ticker} aria-hidden="true">
        <div className={s.tickerTrack}>
          {[0, 1].map((copy) => (
            <span key={copy}>
              {TICKER.map((item) => (
                <span key={item} dir={isLatin(item) ? "ltr" : "rtl"} className={s.tickItem}>
                  {item} <i />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* --------------------------------------------------------- inside */}
      <section className={s.section} id="inside">
        <div className={s.wrap}>
          <div className={s.head}>
            <div className={`${s.kicker} reveal`} data-reveal>WHAT YOU GET</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              كل اللي هتاخده<span className={s.dot}>.</span>
            </h2>
            <p className={`${s.sub} reveal`} data-reveal>
              مش كورس مسجّل — ده نظام كامل حواليه حد بيمشي معاك خطوة بخطوة.
            </p>
          </div>

          <div className={s.grid}>
            <article className={`${s.card} reveal`} data-card data-reveal>
              <div className={s.mock} aria-hidden="true">
                <div className={s.mRow}>
                  <span className={s.mL}><span className={s.mIco}>▶</span>جلسة <span className={s.ltr}>1:1</span></span>
                  <span className={s.live}><span className={s.ldot} />LIVE</span>
                </div>
                <div className={`${s.mRow} ${s.q}`}><span className={s.mL}><span className={`${s.mIco} ${s.dim}`}>✎</span>ملاحظاتك</span></div>
                <div className={`${s.mRow} ${s.q}`}><span className={s.mL}><span className={`${s.mIco} ${s.dim}`}>◷</span>الخطوة الجاية</span></div>
              </div>
              <div className={s.cardB}>
                <h3>جلسات فردية مباشرة</h3>
                <p>وقت خاص بيك إنت بس كل أسبوع — نراجع اللي حصل، ونحدد خطوتك الجاية.</p>
              </div>
            </article>

            <article className={`${s.card} reveal`} data-card data-reveal>
              <div className={s.mock} aria-hidden="true">
                <div className={s.mK}><span>مراجعة صفقة</span><b>#412</b></div>
                <div className={s.mRow}><span>الدخول</span><span className={s.tag}>✓ نظيف</span></div>
                <div className={s.mRow}><span>الستوب</span><span className={s.tag}>✓ نظيف</span></div>
                <div className={s.mRow}><span>الصبر</span><span className={`${s.tag} ${s.wip}`}>محتاج شغل</span></div>
              </div>
              <div className={s.cardB}>
                <h3>مراجعة شخصية لصفقاتك</h3>
                <p>صفقاتك بتتراجع واحدة واحدة، عشان تعرف صح فين وغلط فين — بالظبط.</p>
              </div>
            </article>

            <article className={`${s.card} reveal`} data-card data-reveal>
              <div className={s.mock} aria-hidden="true">
                <div className={s.mK}><span>المخاطرة اليومية</span><b>الحد</b></div>
                <div className={s.mBar}><i style={{ width: "52%" }} /></div>
                <div className={s.mRow} style={{ marginTop: 6 }}><span>خلاص لليوم</span><span className={s.tag}>✓ ملتزم</span></div>
              </div>
              <div className={s.cardB}>
                <h3>إدارة مخاطر على مقاس حسابك</h3>
                <p>خطة مخاطرة مبنية على حسابك إنت، وحد يومي واضح بتلتزم بيه.</p>
              </div>
            </article>

            <article className={`${s.card} reveal`} data-card data-reveal>
              <div className={s.mock} aria-hidden="true">
                <div className={s.chk}><i>✓</i>التزمت بالخطة</div>
                <div className={s.chk}><i>✓</i>من غير صفقات انتقامية</div>
                <div className={s.chk}><i>✓</i>وقفت عند الحد</div>
              </div>
              <div className={s.cardB}>
                <h3>سيكولوجية التداول</h3>
                <p>التعامل مع الخسارة، والانضباط، وإنك تعرف تقف في الوقت الصح.</p>
              </div>
            </article>

            <article className={`${s.card} reveal`} data-card data-reveal>
              <div className={s.mock} aria-hidden="true">
                <div className={s.mK}><span>هدف الربح</span><b className={s.ltr}>72%</b></div>
                <div className={s.mBar}><i style={{ width: "72%" }} /></div>
                <div className={s.mK} style={{ marginTop: 6 }}><span>أقصى تراجع</span><span className={s.tag}>آمن</span></div>
                <div className={`${s.mBar} ${s.dim}`}><i style={{ width: "22%" }} /></div>
              </div>
              <div className={s.cardB}>
                <h3>استراتيجية مثبتة وقابلة للتطبيق</h3>
                <p>سيستم كامل بأفكار وإعدادات تداول، مش مجموعة نصايح متفرقة.</p>
              </div>
            </article>

            <article className={`${s.card} reveal`} data-card data-reveal>
              <div className={s.mock} aria-hidden="true">
                <div className={`${s.chan} ${s.act}`}>
                  <span>📈 النقاش</span>
                  <span className={s.avs}><span /><span /><span /></span>
                </div>
                <div className={s.chan}><span>🏆 النتائج</span></div>
                <div className={s.chan}><span>🔒 خاص بالمينتورشيب</span></div>
              </div>
              <div className={s.cardB}>
                <h3>مجتمع خاص على ديسكورد</h3>
                <p>مساحة مقفولة مع متداولين جادين — والوصول بيفضل معاك مدى الحياة.</p>
              </div>
            </article>

            {LOCKED.map((item) => (
              <article key={item.cipher} className={`${s.card} ${s.locked} reveal`} data-card data-reveal>
                <div className={s.mock} aria-hidden="true">
                  <span className={s.lockIco}>
                    <LockIcon />
                  </span>
                  <span className={s.cipher}>{item.cipher}</span>
                </div>
                <div className={s.cardB}>
                  <h3>
                    <span className={s.bar} style={{ width: item.barWidth }} />
                    <span className="sr-only">ميزة لم تُكشف بعد</span>
                  </h3>
                  <p>{item.teaser}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- results */}
      <section className={`${s.section} ${s.band}`} id="results">
        <div className={s.wrap}>
          <div className={s.head}>
            <div className={`${s.kicker} reveal`} data-reveal>VERIFIED RESULTS</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              نتائج موثّقة<span className={s.dot}>.</span>
            </h2>
            <p className={`${s.sub} reveal`} data-reveal>
              شهادات واجتيازات وسحب أرباح حقيقية من شركات التمويل — مش سكرين شوت.
            </p>
          </div>

          <div className={`${s.firms} reveal`} data-reveal>
            {FIRMS.map((firm) => (
              <span key={firm}>{firm}</span>
            ))}
          </div>
        </div>

        {[0, 1].map((rowIndex) => {
          const half = Math.ceil(CERTIFICATES.length / 2)
          const row = rowIndex === 0 ? CERTIFICATES.slice(0, half) : CERTIFICATES.slice(half)
          return (
            <div
              key={rowIndex}
              className={`${s.marquee} ${rowIndex === 1 ? s.rev : ""}`}
              style={{ marginTop: rowIndex === 1 ? 16 : 0 }}
              aria-hidden={rowIndex === 1 ? "true" : undefined}
            >
              <div className={s.mTrack}>
                {[0, 1].map((copy) =>
                  row.map((cert) => (
                    <figure key={`${copy}-${cert.id}`} className={s.shot}>
                      <Image
                        src={cert.src}
                        alt={copy === 0 && rowIndex === 0 ? cert.alt : ""}
                        width={560}
                        height={360}
                        sizes="280px"
                        style={{ width: "100%", height: "auto" }}
                      />
                    </figure>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </section>

      {/* --------------------------------------------------------- mentor */}
      <section className={s.section} id="trader">
        <div className={s.wrap}>
          <div className={s.traderGrid}>
            <div>
              <div className={`${s.kicker} reveal`} data-reveal>THE MENTOR</div>
              <h2 className={`${s.h2} reveal`} data-reveal>
                مين اللي هيدرّبك؟
              </h2>
              <p className={`${s.big} reveal`} data-reveal>
                متداول <em>بحسابات ممولة فعليًا</em> — مش حد بيشرح من كتاب.
              </p>

              <div className={`${s.stat} reveal`} data-reveal>
                <span className={s.statNum}>100%</span>
                <span className={s.statLbl}>
                  سيستم ناجح ومثبت بالسحوبات والأرباح
                  <br />
                  اللي حققها المنتور والمتدربين اللي سبقوك
                </span>
              </div>

              <p className={`${s.sub} reveal`} data-reveal>
                نفس الطريقة اللي بتداول بيها هي اللي بتتشرح جوه المينتورشيب — ومش بتتباع كسر، بتتسلّم كنظام
                كامل بتطبّقه تحت إشرافي.
              </p>
            </div>

            <div className={s.stage} aria-hidden="true">
              <span className={s.orbit} />
              <div className={s.tile}>
                <span className={s.tileMark}>M</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- join */}
      <section className={`${s.section} ${s.band}`} id="join">
        <div className={s.wrap}>
          <div className={s.head}>
            <div className={`${s.kicker} reveal`} data-reveal>THE PROGRAM</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              دفعة {batchMonth}<span className={s.dot}>.</span>
            </h2>
            <p className={`${s.sub} reveal`} data-reveal>
              {seatsFull
                ? "اكتمل عدد المقبولين في الدفعة دي. تابعنا لمعرفة موعد فتح الدفعة القادمة."
                : "بتقدّم طلب الأول، ونراجعه. لو مناسب، يوصلك لينك الدفع — مفيش دفع قبل القبول."}
            </p>
          </div>

          <div className={s.joinGrid}>
            <div className={`${s.program} reveal`} data-reveal>
              <div className={s.pTop}>
                <h3>المينتورشيب الفردي</h3>
                <span className={s.openBadge}>
                  <span className={s.ldot} />
                  {seatsFull ? "مكتمل" : "مفتوح"}
                </span>
              </div>

              <p>
                {WEEKS} أسابيع، جلسة فردية كل أسبوع، ومتابعة لصفقاتك بينها. والوصول للمجتمع الخاص بيفضل
                معاك بعد ما البرنامج يخلص.
              </p>

              <div className={s.price}>
                <span className={s.priceNow}>${discountedPrice}</span>
                {discountPercent > 0 && (
                  <>
                    <span className={s.priceWas}>${price}</span>
                    <span className={s.priceOff}>-{formatPercent(discountPercent)}%</span>
                  </>
                )}
              </div>

              <div className={s.rows}>
                <div className={s.row}><span>المدة</span><b>{WEEKS} أسابيع</b></div>
                <div className={s.row}><span>الجلسات</span><b>{MENTORSHIP_SESSIONS} جلسات فردية مباشرة</b></div>
                <div className={s.row}><span>الطريقة</span><b>أونلاين مباشر</b></div>
                <div className={s.row}><span>الدفع</span><b>كامل أو مقسّم على دفعتين</b></div>
                <div className={s.row}>
                  <span>المقاعد المتبقية</span>
                  <b>{seatsFull ? "اكتملت" : seatsLabel}</b>
                </div>
              </div>

              {seatsFull ? (
                <p className={s.pNote}>التقديم مقفول دلوقتي. الدفعة القادمة هتتفتح قريب.</p>
              ) : (
                <>
                  <a href="/apply" data-apply className={s.pCta}>
                    {isIntro ? "احجز مقعدك بالسعر ده" : "احجز مقعدك"}
                    <span aria-hidden="true">←</span>
                  </a>
                  <p className={s.pNote}>
                    {isIntro
                      ? `السعر ده لأول ${seatWord(introSeatsLeft)} بس، وبعدها بيرجع $${standardPrice}.`
                      : "بتحجز مقعدك وتدفع على طول، والمقاعد محدودة."}
                  </p>
                </>
              )}
            </div>

            <div className={`${s.compare} reveal`} data-reveal>
              <div className={s.compareHead}>
                <span>الفرق</span>
                <span>لوحدك</span>
                <span className={s.on}>معانا</span>
              </div>
              {COMPARE.map((item) => (
                <div key={item.label} className={s.cRow}>
                  <span>{item.label}</span>
                  <i className={item.alone ? s.yes : s.no} aria-label={item.alone ? "نعم" : "لا"}>
                    {item.alone ? "✓" : "✕"}
                  </i>
                  <i className={item.withUs ? s.yes : s.no} aria-label={item.withUs ? "نعم" : "لا"}>
                    {item.withUs ? "✓" : "✕"}
                  </i>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ faq */}
      <section className={s.section} id="faq">
        <div className={s.wrap}>
          <div className={s.head}>
            <div className={`${s.kicker} reveal`} data-reveal>FAQ</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              أسئلة بتتكرر<span className={s.dot}>.</span>
            </h2>
          </div>

          <div className={`${s.faq} reveal`} data-reveal>
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>
                  <span>{item.q}</span>
                  <i aria-hidden="true">+</i>
                </summary>
                <p className={s.ans}>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- closing */}
      <section className={`${s.section} ${s.closing}`}>
        <div className={s.wrap}>
          <div className={`${s.closingCard} reveal`} data-reveal>
            <h2 className={s.h2}>
              كفاية تتداول لوحدك<span className={s.dot}>.</span>
            </h2>
            <p className={s.sub} style={{ maxWidth: "46ch", margin: "0 auto" }}>
              {seatsFull
                ? `دفعة ${batchMonth} اكتملت، بس الدفعة القادمة جاية. تابعنا عشان تعرف ميعاد فتحها.`
                : `مقاعد دفعة ${batchMonth} محدودة، والتقديم بيتقفل أول ما العدد يكتمل.`}
            </p>
            <div className={s.ctas} style={{ justifyContent: "center" }}>
              {seatsFull ? (
                <a href="/mentorship-features" className={s.btnLink}>
                  شوف تفاصيل البرنامج
                </a>
              ) : (
                <a href="/apply" data-apply className={s.btnMain}>
                  قدّم على المينتورشيب
                  <span className={s.go} aria-hidden="true">←</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className={s.footer}>
        <div className={`${s.wrap} ${s.footerIn}`}>
          <span>© {new Date().getFullYear()} Mentix Trading</span>
          <span>التداول فيه مخاطرة. النتائج السابقة لا تضمن نتائج مستقبلية.</span>
        </div>
      </footer>

      {/* The ask, always reachable on a phone. */}
      {!seatsFull && (
        <div className={s.sticky}>
          <div className={s.stickyText}>
            <b>دفعة {batchMonth}</b>
            <span>{seatsLabel} متبقية</span>
          </div>
          <a href="/apply" data-apply className={s.pill}>
            قدّم الآن
          </a>
        </div>
      )}
    </div>
  )
}
