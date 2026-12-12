import Image from "next/image"
import { TrendingUp } from "lucide-react"
import { alexandria } from "@/lib/fonts"
import { CERTIFICATES } from "@/lib/certificates"
import { MENTORSHIP_SESSIONS } from "@/lib/mentorship-sessions"
import { ShowcaseFx } from "@/components/showcase/showcase-fx"
import { ApplyLauncher } from "@/components/showcase/apply-launcher"
import { FeaturesModal } from "@/components/showcase/features-modal"
import { fill, type LandingContent } from "@/lib/landing-content"
import s from "@/components/showcase/showcase.module.css"

/** One live session a week, so the programme's length follows the session count. */
const WEEKS = MENTORSHIP_SESSIONS

export type LandingProps = {
  /** "يناير" — the batch the booking form is currently taking. */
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
  /** Every word on the page, as an admin has it saved. */
  content: LandingContent
}

/** 41.666…% reads as 41.7%; a round number stays round. */
function formatPercent(percent: number): string {
  return Number.isInteger(percent) ? String(percent) : percent.toFixed(1)
}

const seatWord = (count: number) => (count === 1 ? "مقعد واحد" : `${count} مقاعد`)

/** After "لأول", a bare "مقعد" reads right where "مقعد واحد" doesn't. */
const afterFirst = (count: number) => (count === 1 ? "مقعد" : `${count} مقاعد`)

/**
 * The small interface drawn inside each feature card. Decorative, and tied to
 * the card's position rather than its words, so editing the copy can't leave
 * a card describing one thing and picturing another.
 */
function CardMock({ index }: { index: number }) {
  switch (index) {
    case 0:
      return (
        <div className={s.mock} aria-hidden="true">
          <div className={s.mRow}>
            <span className={s.mL}><span className={s.mIco}>▶</span>جلسة <span className={s.ltr}>1:1</span></span>
            <span className={s.live}><span className={s.ldot} />LIVE</span>
          </div>
          <div className={`${s.mRow} ${s.q}`}><span className={s.mL}><span className={`${s.mIco} ${s.dim}`}>✎</span>ملاحظاتك</span></div>
          <div className={`${s.mRow} ${s.q}`}><span className={s.mL}><span className={`${s.mIco} ${s.dim}`}>◷</span>الخطوة الجاية</span></div>
        </div>
      )
    case 1:
      return (
        <div className={s.mock} aria-hidden="true">
          <div className={s.mK}><span>مراجعة صفقة</span><b>#412</b></div>
          <div className={s.mRow}><span>الدخول</span><span className={s.tag}>✓ نظيف</span></div>
          <div className={s.mRow}><span>الستوب</span><span className={s.tag}>✓ نظيف</span></div>
          <div className={s.mRow}><span>الصبر</span><span className={`${s.tag} ${s.wip}`}>محتاج شغل</span></div>
        </div>
      )
    case 2:
      return (
        <div className={s.mock} aria-hidden="true">
          <div className={s.mK}><span>المخاطرة اليومية</span><b>الحد</b></div>
          <div className={s.mBar}><i style={{ width: "52%" }} /></div>
          <div className={s.mRow} style={{ marginTop: 6 }}><span>خلاص لليوم</span><span className={s.tag}>✓ ملتزم</span></div>
        </div>
      )
    case 3:
      return (
        <div className={s.mock} aria-hidden="true">
          <div className={s.chk}><i>✓</i>التزمت بالخطة</div>
          <div className={s.chk}><i>✓</i>من غير صفقات انتقامية</div>
          <div className={s.chk}><i>✓</i>وقفت عند الحد</div>
        </div>
      )
    case 4:
      return (
        <div className={s.mock} aria-hidden="true">
          <div className={s.mK}><span>هدف الربح</span><b className={s.ltr}>72%</b></div>
          <div className={s.mBar}><i style={{ width: "72%" }} /></div>
          <div className={s.mK} style={{ marginTop: 6 }}><span>أقصى تراجع</span><span className={s.tag}>آمن</span></div>
          <div className={`${s.mBar} ${s.dim}`}><i style={{ width: "22%" }} /></div>
        </div>
      )
    case 5:
      return (
        <div className={s.mock} aria-hidden="true">
          <div className={`${s.chan} ${s.act}`}>
            <span>📈 النقاش</span>
            <span className={s.avs}><span /><span /><span /></span>
          </div>
          <div className={s.chan}><span>🏆 النتائج</span></div>
          <div className={s.chan}><span>🔒 خاص بالمينتورشيب</span></div>
        </div>
      )
    default:
      return (
        <div className={s.mock} aria-hidden="true">
          <div className={s.mRow}><span className={s.mL}><span className={s.mIco}>⚡</span>طلبك</span><span className={s.tag}>أولوية</span></div>
          <div className={`${s.mRow} ${s.q}`}><span>باقي الطلبات</span></div>
          <div className={`${s.mRow} ${s.q}`}><span>باقي الطلبات</span></div>
        </div>
      )
  }
}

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

/** Latin-only ticker items are laid out left-to-right; see the ticker CSS. */
const isLatin = (text: string) => !/[؀-ۿ]/.test(text)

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
  content,
}: LandingProps) {
  const seatsLabel = seatWord(remaining)

  // What a {placeholder} in the saved copy stands for.
  const vars = {
    month: batchMonth,
    sessions: MENTORSHIP_SESSIONS,
    weeks: WEEKS,
    price: `$${discountedPrice}`,
    listPrice: `$${price}`,
    standardPrice: `$${standardPrice}`,
    discount: formatPercent(discountPercent),
    seats: remaining,
    seatsLabel,
    introSeats: afterFirst(introSeatsLeft),
  }
  const t = (template: string) => fill(template, vars)

  const { nav, hero, ticker, features, results, mentor, program, allFeatures, faq, closing, footer } = content

  const stats = [
    { value: String(WEEKS), label: hero.stats.weeks },
    { value: String(MENTORSHIP_SESSIONS), label: hero.stats.sessions },
    { value: "1-1", label: hero.stats.oneToOne },
    { value: "∞", label: hero.stats.lifetime },
  ]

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
            <a href="#inside">{nav.features}</a>
            <a href="#results">{nav.results}</a>
            <a href="#join">{nav.program}</a>
            <a href="#faq">{nav.faq}</a>
          </div>
          {seatsFull ? (
            <a href="#join" className={`${s.pill} ${s.pillGhost}`}>{nav.ctaFull}</a>
          ) : (
            <a href="/apply" data-apply className={s.pill}>{nav.cta}</a>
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
              <p className={`${s.eyebrow} reveal`} data-reveal>{hero.eyebrow}</p>

              <h1 className={`${s.h1} reveal`} data-reveal>
                {t(hero.headline)} <em>{seatsFull ? hero.fullWord : hero.openWord}</em>
                <span className={s.dot}>.</span>
              </h1>

              <p className={`${s.lead} reveal`} data-reveal>{t(hero.lead)}</p>

              <div className={`${s.tagline} reveal`} data-reveal>
                {hero.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>

              {isIntro && !seatsFull && (
                <p className={`${s.introLine} reveal`} data-reveal>{t(hero.introLine)}</p>
              )}

              <div className={`${s.ctas} reveal`} data-reveal>
                {seatsFull ? (
                  <a href="#join" className={s.btnMain}>
                    {hero.ctaPrimaryFull}
                    <span className={s.go} aria-hidden="true">←</span>
                  </a>
                ) : (
                  <a href="/apply" data-apply className={s.btnMain}>
                    {hero.ctaPrimary}
                    <span className={s.go} aria-hidden="true">←</span>
                  </a>
                )}
                <a href="#inside" className={s.btnLink}>{hero.ctaSecondary}</a>
                <FeaturesModal
                  className={s.btnLink}
                  label={allFeatures.button}
                  heading={t(allFeatures.heading)}
                  sub={t(allFeatures.sub)}
                  groups={allFeatures.groups.map((group) => ({ ...group, title: t(group.title) }))}
                />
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
                  <span>{t(seatsFull ? hero.badgeFull : hero.badgeOpen)}</span>
                </div>

                <div className={s.statusCells}>
                  <div className={s.cell}>
                    <b>{seatsFull ? "0" : remaining}</b>
                    <span>مقاعد متبقية</span>
                  </div>
                  <div className={s.cell}>
                    <b>{MENTORSHIP_SESSIONS}</b>
                    <span>{hero.stats.sessions}</span>
                  </div>
                  <div className={s.cell}>
                    <b>{WEEKS}</b>
                    <span>{hero.stats.weeks}</span>
                  </div>
                </div>

                <p className={s.statusNote}>{t(seatsFull ? hero.statusNoteFull : hero.statusNoteOpen)}</p>
              </div>
            </div>

            <div className={s.stage} aria-hidden="true">
              <span className={s.orbit} />
              <span className={`${s.orbit} ${s.orbit2}`} />
              <div className={s.tile}>
                <span className={s.tileMark}>M</span>
              </div>
              {hero.floats.slice(0, 3).map((label, i) => (
                <span key={label} className={`${s.float} ${[s.f1, s.f2, s.f3][i]}`}>
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------------- ticker */}
      <div className={s.ticker} aria-hidden="true">
        <div className={s.tickerTrack}>
          {[0, 1].map((copy) => (
            <span key={copy}>
              {ticker.map((item) => (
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
            <div className={`${s.kicker} reveal`} data-reveal>{features.kicker}</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              {features.heading}<span className={s.dot}>.</span>
            </h2>
            <p className={`${s.sub} reveal`} data-reveal>{features.sub}</p>
          </div>

          <div className={s.grid}>
            {features.cards.map((card, i) => (
              <article key={card.title} className={`${s.card} reveal`} data-card data-reveal>
                <CardMock index={i} />
                <div className={s.cardB}>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </div>
              </article>
            ))}

            {features.locked.map((item, i) => (
              <article key={item.cipher} className={`${s.card} ${s.locked} reveal`} data-card data-reveal>
                <div className={s.mock} aria-hidden="true">
                  <span className={s.lockIco}>
                    <LockIcon />
                  </span>
                  <span className={s.cipher}>{item.cipher}</span>
                </div>
                <div className={s.cardB}>
                  <h3>
                    <span className={s.bar} style={{ width: i === 0 ? 128 : 104 }} />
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
            <div className={`${s.kicker} reveal`} data-reveal>{results.kicker}</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              {results.heading}<span className={s.dot}>.</span>
            </h2>
            <p className={`${s.sub} reveal`} data-reveal>{results.sub}</p>
          </div>

          <div className={`${s.firms} reveal`} data-reveal>
            {results.firms.map((firm) => (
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
              <div className={`${s.kicker} reveal`} data-reveal>{mentor.kicker}</div>
              <h2 className={`${s.h2} reveal`} data-reveal>{mentor.heading}</h2>
              <p className={`${s.big} reveal`} data-reveal>{mentor.big}</p>

              <div className={`${s.stat} reveal`} data-reveal>
                <span className={s.statNum}>{mentor.statNumber}</span>
                <span className={s.statLbl}>
                  {mentor.statLabel.split("\n").map((line, i) => (
                    <span key={i}>
                      {i > 0 && <br />}
                      {line}
                    </span>
                  ))}
                </span>
              </div>

              <p className={`${s.sub} reveal`} data-reveal>{mentor.body}</p>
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
            <div className={`${s.kicker} reveal`} data-reveal>{program.kicker}</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              {t(program.heading)}<span className={s.dot}>.</span>
            </h2>
            <p className={`${s.sub} reveal`} data-reveal>
              {t(seatsFull ? program.subFull : program.subOpen)}
            </p>
          </div>

          <div className={s.joinGrid}>
            <div className={`${s.program} reveal`} data-reveal>
              <div className={s.pTop}>
                <h3>{program.cardTitle}</h3>
                <span className={s.openBadge}>
                  <span className={s.ldot} />
                  {seatsFull ? program.badgeFull : program.badgeOpen}
                </span>
              </div>

              <p>{t(program.cardBody)}</p>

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
                <div className={s.row}><span>{program.rowDuration}</span><b>{WEEKS} أسابيع</b></div>
                <div className={s.row}><span>{program.rowSessions}</span><b>{MENTORSHIP_SESSIONS} جلسات فردية مباشرة</b></div>
                <div className={s.row}><span>{program.rowFormat}</span><b>{program.rowFormatValue}</b></div>
                <div className={s.row}><span>{program.rowPayment}</span><b>{program.rowPaymentValue}</b></div>
                <div className={s.row}>
                  <span>{program.rowSeats}</span>
                  <b>{seatsFull ? "اكتملت" : seatsLabel}</b>
                </div>
              </div>

              {seatsFull ? (
                <p className={s.pNote}>{program.noteFull}</p>
              ) : (
                <>
                  <a href="/apply" data-apply className={s.pCta}>
                    {isIntro ? program.ctaIntro : program.ctaStandard}
                    <span aria-hidden="true">←</span>
                  </a>
                  <p className={s.pNote}>{t(isIntro ? program.noteIntro : program.noteStandard)}</p>
                </>
              )}
            </div>

            <div className={`${s.compare} reveal`} data-reveal>
              <div className={s.compareHead}>
                <span>{program.compareHeading}</span>
                <span>{program.compareAlone}</span>
                <span className={s.on}>{program.compareWith}</span>
              </div>
              {program.compare.map((item) => (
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
            <div className={`${s.kicker} reveal`} data-reveal>{faq.kicker}</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              {faq.heading}<span className={s.dot}>.</span>
            </h2>
          </div>

          <div className={`${s.faq} reveal`} data-reveal>
            {faq.items.map((item) => (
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
              {t(seatsFull ? closing.headingFull : closing.headingOpen)}
            </h2>
            <p className={s.sub} style={{ maxWidth: "46ch", margin: "0 auto" }}>
              {t(seatsFull ? closing.bodyFull : closing.bodyOpen)}
            </p>
            <div className={s.ctas} style={{ justifyContent: "center" }}>
              {seatsFull ? (
                <a href="/mentorship-features" className={s.btnLink}>{hero.ctaSecondary}</a>
              ) : (
                <a href="/apply" data-apply className={s.btnMain}>
                  {isIntro ? program.ctaIntro : program.ctaStandard}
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
          <span>{footer.risk}</span>
        </div>
      </footer>

      {/* The ask, always reachable on a phone. */}
      {!seatsFull && (
        <div className={s.sticky}>
          <div className={s.stickyText}>
            <b>{t(hero.headline)}</b>
            <span>{seatsLabel} متبقية</span>
          </div>
          <a href="/apply" data-apply className={s.pill}>{nav.cta}</a>
        </div>
      )}
    </div>
  )
}
