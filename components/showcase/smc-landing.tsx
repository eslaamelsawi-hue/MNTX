import { MessageCircle, TrendingUp, Video } from "lucide-react"
import { alexandria } from "@/lib/fonts"
import { ShowcaseFx } from "@/components/showcase/showcase-fx"
import { SmcCheckoutModal } from "@/components/showcase/smc-checkout-modal"
import { SMC } from "@/lib/smc-content"
import type { Course } from "@/lib/course-types"
import s from "@/components/showcase/showcase.module.css"

export type SmcLandingProps = {
  /** Read only for its name and strapline; the figures are stated in content. */
  course: Course | null
  price: number
}

/** Latin-only ticker items are laid out left-to-right; see the ticker CSS. */
const isLatin = (text: string) => !/[\u0600-\u06FF]/.test(text)

export function SmcLanding({ course, price }: SmcLandingProps) {
  const { nav, hero, ticker, learn, stats, price: priceBlock, extras, faq, closing, footer } = SMC

  return (
    <div dir="rtl" lang="ar" data-showcase className={`${alexandria.className} ${s.page}`}>
      <ShowcaseFx />

      {/* ------------------------------------------------------------ nav */}
      <nav className={s.nav}>
        <div className={s.navIn}>
          <a href="#hero" className={s.brand}>
            <TrendingUp size={19} strokeWidth={2.6} />
            Mentix
          </a>
          <div className={s.links}>
            <a href="#learn">{nav.learn}</a>
            <a href="#faq">{nav.faq}</a>
          </div>
          <SmcCheckoutModal className={s.pill} label={nav.cta} price={price} courseTitle={course?.titleAr ?? priceBlock.cardTitle} />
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
                {hero.headline} <em>{hero.goldWord}</em>
                <span className={s.dot}>.</span>
              </h1>

              <p className={`${s.lead} reveal`} data-reveal>{hero.lead}</p>

              <div className={`${s.tagline} reveal`} data-reveal>
                {hero.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>

              <div className={`${s.ctas} reveal`} data-reveal>
                <SmcCheckoutModal
                  className={s.btnMain}
                  label={hero.ctaPrimary}
                  price={price}
                  courseTitle={course?.titleAr ?? priceBlock.cardTitle}
                />
                <a href="#learn" className={s.btnLink}>{hero.ctaSecondary}</a>
              </div>

              <div className={`${s.status} reveal`} data-reveal>
                <div className={s.statusTop}>
                  <span className={s.openBadge} dir="ltr">
                    <span className={s.ldot} /> SELF-PACED
                  </span>
                  <span>{course?.titleAr ?? priceBlock.cardTitle}</span>
                </div>

                <div className={s.statusCells}>
                  <div className={s.cell}>
                    <b dir="ltr">${price}</b>
                    <span>دفعة واحدة</span>
                  </div>
                  <div className={s.cell}>
                    <b>{stats.lessons}</b>
                    <span>درس</span>
                  </div>
                  <div className={s.cell}>
                    <b>∞</b>
                    <span>وصول مدى الحياة</span>
                  </div>
                </div>

                <p className={s.statusNote}>{hero.note}</p>
              </div>
            </div>

            <div className={s.stage} aria-hidden="true">
              <span className={s.orbit} />
              <span className={`${s.orbit} ${s.orbit2}`} />
              <div className={s.tile}>
                <span className={s.tileMark} style={{ fontSize: "min(64px, 15vw)" }}>SMC</span>
              </div>
              <span className={`${s.float} ${s.f1}`}>هيكل السوق</span>
              <span className={`${s.float} ${s.f2}`}>السيولة</span>
              <span className={`${s.float} ${s.f3}`}>كتل الأوامر</span>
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

      {/* ---------------------------------------------------------- learn */}
      <section className={s.section} id="learn">
        <div className={s.wrap}>
          <div className={s.head}>
            <div className={`${s.kicker} reveal`} data-reveal>{learn.kicker}</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              {learn.heading}<span className={s.dot}>.</span>
            </h2>
            <p className={`${s.sub} reveal`} data-reveal>{learn.sub}</p>
          </div>

          <div className={s.grid}>
            {learn.cards.map((card, i) => (
              <article key={card.title} className={`${s.card} reveal`} data-card data-reveal>
                <div className={s.mock} aria-hidden="true">
                  <span className={s.cardNum}>{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div className={s.cardB}>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- price */}
      <section className={`${s.section} ${s.band}`} id="join">
        <div className={s.wrap}>
          <div className={s.head}>
            <div className={`${s.kicker} reveal`} data-reveal>{priceBlock.kicker}</div>
            <h2 className={`${s.h2} reveal`} data-reveal>
              {priceBlock.heading}<span className={s.dot}>.</span>
            </h2>
          </div>

          <div className={`${s.joinGrid} ${s.joinStretch}`}>
            <div className={`${s.program} reveal`} data-reveal>
              <div className={s.pTop}>
                <h3>{course?.titleAr ?? priceBlock.cardTitle}</h3>
              </div>
              <p>{course?.subtitleAr ?? ""}</p>

              <div className={s.price}>
                <span className={s.priceNow}>${price}</span>
              </div>

              <div className={s.rows}>
                <div className={s.row}><span>{priceBlock.rows.lessons}</span><b>{stats.lessons} درس</b></div>
                <div className={s.row}><span>{priceBlock.rows.duration}</span><b>{stats.duration}</b></div>
                <div className={s.row}><span>{priceBlock.rows.access}</span><b>{priceBlock.rows.accessValue}</b></div>
                <div className={s.row}><span>{priceBlock.rows.format}</span><b>{priceBlock.rows.formatValue}</b></div>
              </div>

              <SmcCheckoutModal
                className={s.pCta}
                label={priceBlock.cta}
                price={price}
                courseTitle={course?.titleAr ?? priceBlock.cardTitle}
              />
              <p className={s.pNote}>{priceBlock.note}</p>
            </div>

            <div className={s.joinSide}>
            <div className={`${s.compare} reveal`} data-reveal>
              <div className={s.compareHead}>
                <span>اللي داخل مع الدورة</span>
                <span />
                <span className={s.on}>✓</span>
              </div>
              {priceBlock.includes.map((item) => (
                <div key={item} className={s.cRow}>
                  <span>{item}</span>
                  <i />
                  <i className={s.yes}>✓</i>
                </div>
              ))}
            </div>

            {/* The two things the course comes with beyond the lessons. */}
            <div className={`${s.extras} reveal`} data-reveal>
              <p className={s.extrasHeading}>{extras.heading}</p>
              {extras.items.map((item) => (
                <div key={item.title} className={s.perk}>
                  <span className={s.perkIcon}>
                    {item.icon === "session" ? <Video size={20} /> : <MessageCircle size={20} />}
                  </span>
                  <div className={s.perkBody}>
                    <span className={s.perkBadge}>{item.badge}</span>
                    <h4>{item.title}</h4>
                    <p>{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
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
            <h2 className={s.h2}>{closing.heading}</h2>
            <p className={s.sub} style={{ maxWidth: "46ch", margin: "0 auto" }}>{closing.body}</p>
            <div className={s.ctas} style={{ justifyContent: "center" }}>
              <SmcCheckoutModal
                className={s.btnMain}
                label={priceBlock.cta}
                price={price}
                courseTitle={course?.titleAr ?? priceBlock.cardTitle}
              />
            </div>
          </div>
        </div>
      </section>

      <footer className={s.footer}>
        <div className={`${s.wrap} ${s.footerIn}`}>
          <span>© {new Date().getFullYear()} Mentix Trading</span>
          <span>{footer}</span>
        </div>
      </footer>

      {/* The ask, always reachable on a phone. */}
      <div className={s.sticky}>
        <div className={s.stickyText}>
          <b>{course?.titleAr ?? priceBlock.cardTitle}</b>
          <span dir="ltr">${price}</span>
        </div>
        <SmcCheckoutModal className={s.pill} label={nav.cta} price={price} courseTitle={course?.titleAr ?? priceBlock.cardTitle} />
      </div>
    </div>
  )
}
