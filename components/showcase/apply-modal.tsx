"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import s from "@/components/showcase/apply-modal.module.css"

type Option = {
  id: string
  kind: "instapay" | "crypto" | "card" | "manual"
  name: string
  note: string
  display: string
}

type Reserved = {
  reference: string
  amountUsd: number
  amountEgp: number | null
  couponCode: string | null
  batchMonth: string
  instapayLink: string | null
  manualMethod: { name: string; accountDetails: string; instructions: string | null } | null
}

export type ApplyModalProps = {
  open: boolean
  onClose: () => void
  batchMonth: string
  sessions: number
  weeks: number
  price: number
  discountedPrice: number
  discountPercent: number
}

const LEVELS = [
  { id: "beginner", label: "مبتدئ" },
  { id: "experienced", label: "عندي خبرة ونتايجي مش ثابتة" },
  { id: "funded", label: "بتداول على حساب ممول" },
]

/** Dial codes worth offering first; anything else is typed with the number. */
const COUNTRY_CODES = ["+20", "+966", "+971", "+965", "+974", "+973", "+968", "+962", "+212", "+1", "+44"]

const STEPS = ["بياناتك", "الشروط", "تأكيد الدفع", "تم الحجز"]

export function ApplyModal({
  open,
  onClose,
  batchMonth,
  sessions,
  weeks,
  price,
  discountedPrice,
  discountPercent,
}: ApplyModalProps) {
  const [step, setStep] = useState(0)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  // Step 1
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [countryCode, setCountryCode] = useState("+20")
  const [whatsapp, setWhatsapp] = useState("")
  const [telegram, setTelegram] = useState("")
  const [discord, setDiscord] = useState("")
  const [level, setLevel] = useState("")
  const [blocker, setBlocker] = useState("")

  // Step 2
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [agreeRisk, setAgreeRisk] = useState(false)
  const [signature, setSignature] = useState("")

  // Step 3
  const [options, setOptions] = useState<Option[]>([])
  const [method, setMethod] = useState<Option | null>(null)
  const [agreeRefund, setAgreeRefund] = useState(false)

  // Step 4
  const [reserved, setReserved] = useState<Reserved | null>(null)
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [proofRef, setProofRef] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const [copied, setCopied] = useState("")
  const [redirecting, setRedirecting] = useState(false)
  const [cardUrl, setCardUrl] = useState("")
  const [crypto, setCrypto] = useState<{ address: string; chain: string; amount: string } | null>(null)

  /** Card is settled against Whop, so there is nothing for them to send. */
  const needsProof = method?.kind !== "card"

  const dialog = useRef<HTMLDivElement>(null)
  const today = new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" }).format(new Date())

  // Escape closes, and the page behind doesn't scroll while this is open.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose()
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [open, busy, onClose])

  // The options and the amounts come from the server, so what the customer
  // agrees to here is what the booking will actually record.
  useEffect(() => {
    if (!open || options.length) return
    fetch("/api/mentorship/payment-options")
      .then((r) => r.json())
      .then((data) => setOptions(data.options ?? []))
      .catch(() => setError("تعذر تحميل طرق الدفع. حدّث الصفحة وجرّب تاني."))
  }, [open, options.length])

  useEffect(() => {
    if (open) dialog.current?.scrollTo({ top: 0 })
  }, [step, open])

  const nextFromDetails = () => {
    setError("")
    if (fullName.trim().length < 3) return setError("اكتب اسمك بالكامل.")
    if (!email.includes("@")) return setError("اكتب بريد إلكتروني صحيح.")
    if (whatsapp.replace(/\D/g, "").length < 7) return setError("اكتب رقم واتساب صحيح.")
    if (!telegram.trim()) return setError("اكتب يوزر التليجرام.")
    if (!level) return setError("اختر مستواك في التداول.")
    setStep(1)
  }

  const nextFromTerms = () => {
    setError("")
    if (!agreeTerms || !agreeRisk) return setError("لازم توافق على الشروط وعلى تنويه المخاطر.")
    if (signature.trim().length < 3) return setError("اكتب اسمك بالكامل في خانة التوقيع.")
    setStep(2)
  }

  const reserve = async () => {
    setError("")
    if (!method) return setError("اختر طريقة دفع.")
    if (!agreeRefund) return setError("لازم توافق على إن الدفع غير مسترد.")

    setBusy(true)
    try {
      const res = await fetch("/api/mentorship/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          whatsapp,
          country_code: countryCode,
          telegram,
          discord,
          level,
          blocker,
          terms_accepted: agreeTerms,
          risk_accepted: agreeRisk,
          refund_accepted: agreeRefund,
          signature,
          payment_method: method.kind,
          payment_method_id: method.kind === "manual" ? method.id : undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "تعذر حجز المقعد. حاول تاني.")
        return
      }
      setReserved(data)
      setStep(3)

      // Each method goes straight to its own payment screen — the customer
      // has already chosen, so there is nothing left to pick.
      if (method.kind === "card") void startCardCheckout(data.reference)
      if (method.kind === "crypto") void loadCryptoAddress(data.couponCode)
    } catch {
      setError("تعذر الاتصال بالسيرفر. اتأكد من النت وحاول تاني.")
    } finally {
      setBusy(false)
    }
  }

  /** Card finishes on Whop's own page, so the whole tab goes there. */
  const startCardCheckout = async (reference: string) => {
    setRedirecting(true)
    setError("")
    try {
      const res = await fetch("/api/mentorship/reserve/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.url) {
        setRedirecting(false)
        setError(data.error || "تعذر فتح صفحة الدفع بالكارت.")
        return
      }
      setCardUrl(data.url)
      window.location.href = data.url
    } catch {
      setRedirecting(false)
      setError("تعذر فتح صفحة الدفع بالكارت.")
    }
  }

  /** The USDT deposit address for this seat, shown in place of a checkout. */
  const loadCryptoAddress = async (couponCode: string | null) => {
    setError("")
    try {
      const res = await fetch("/api/okx-pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "coaching", email, telegram, couponCode: couponCode ?? undefined }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.address) {
        setError(data.error || "تعذر تجهيز عنوان المحفظة. كلّمنا ونبعتهولك.")
        return
      }
      setCrypto({ address: data.address, chain: data.chain ?? "USDT-TRC20", amount: String(data.amount) })
    } catch {
      setError("تعذر تجهيز عنوان المحفظة. كلّمنا ونبعتهولك.")
    }
  }

  const submitProof = async () => {
    if (!reserved) return
    setError("")
    if (!proofFile && !proofRef.trim()) {
      return setError("ارفع صورة التحويل أو اكتب رقم العملية.")
    }

    setBusy(true)
    try {
      let proofKey: string | undefined
      if (proofFile) {
        const ticketRes = await fetch("/api/mentorship/reserve/proof", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference: reserved.reference, filename: proofFile.name }),
        })
        const ticket = await ticketRes.json().catch(() => ({}))
        if (!ticketRes.ok) {
          setError(ticket.error || "تعذر رفع الملف.")
          return
        }
        const upload = await fetch(ticket.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": ticket.contentType },
          body: proofFile,
        })
        if (!upload.ok) {
          setError("تعذر رفع الملف. جرّب صورة أصغر.")
          return
        }
        proofKey = ticket.key
      }

      const res = await fetch("/api/mentorship/reserve", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: reserved.reference,
          proofKey,
          proofReference: proofRef.trim() || undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "تعذر إرسال إثبات الدفع.")
        return
      }
      setSubmitted(true)
    } catch {
      setError("تعذر الاتصال بالسيرفر. حاول تاني.")
    } finally {
      setBusy(false)
    }
  }

  const copy = useCallback((value: string, label: string) => {
    navigator.clipboard?.writeText(value).then(
      () => {
        setCopied(label)
        setTimeout(() => setCopied(""), 1800)
      },
      () => setCopied("")
    )
  }, [])

  if (!open) return null

  return (
    <div
      className={s.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="حجز مقعد في المينتورشيب"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div className={s.shell}>
        {/* The plan being bought, kept in view the whole way through. */}
        <aside className={s.summary}>
          <p className={s.summaryKicker}>YOUR PROGRAM</p>
          <h3 className={s.summaryTitle}>
            المينتورشيب الفردي <span className={s.premium}>1-on-1</span>
          </h3>
          <p className={s.summaryPrice}>
            <span dir="ltr">${discountedPrice}</span>
            {discountPercent > 0 && (
              <span className={s.summaryWas} dir="ltr">
                ${price}
              </span>
            )}
          </p>
          <ul className={s.summaryList}>
            <li>
              <i>✓</i> {sessions} جلسات فردية مباشرة على مدار {weeks} أسابيع
            </li>
            <li>
              <i>✓</i> مراجعة شخصية لصفقاتك، صفقة بصفقة
            </li>
            <li>
              <i>✓</i> خطة إدارة مخاطر مكتوبة على مقاس حسابك
            </li>
            <li>
              <i>✓</i> تواصل مباشر معايا ومجتمع خاص مدى الحياة
            </li>
          </ul>
          <p className={s.summaryBatch}>دفعة {batchMonth}</p>
        </aside>

        <div className={s.panel} ref={dialog}>
          <div className={s.panelTop}>
            <button type="button" className={s.close} onClick={onClose} disabled={busy} aria-label="إغلاق">
              ✕
            </button>
            <div className={s.progress} aria-hidden="true">
              {STEPS.map((label, i) => (
                <span key={label} className={i <= step ? s.barOn : s.bar} />
              ))}
            </div>
          </div>

          <p className={s.stepLabel}>
            STEP 0{step + 1} · {["DETAILS", "TERMS", "CONFIRM", "RESERVED"][step]}
          </p>

          {/* ------------------------------------------------ 1 · details */}
          {step === 0 && (
            <>
              <h2 className={s.h2}>بياناتك</h2>
              <p className={s.sub}>بتوصلنا إحنا بس، وبنستخدمها عشان نتواصل معاك ونجهّز خطتك.</p>

              <label className={s.field}>
                <span>الاسم بالكامل <i>(إجباري)</i></span>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
              </label>

              <label className={s.field}>
                <span>البريد الإلكتروني <i>(إجباري)</i></span>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" dir="ltr" autoComplete="email" />
              </label>

              <div className={s.field}>
                <span>رقم الواتساب <i>(إجباري)</i></span>
                <div className={s.phone}>
                  <select value={countryCode} onChange={(e) => setCountryCode(e.target.value)} dir="ltr">
                    {COUNTRY_CODES.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                  <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} dir="ltr" inputMode="tel" />
                </div>
              </div>

              <label className={s.field}>
                <span>يوزر التليجرام <i>(إجباري)</i></span>
                <input value={telegram} onChange={(e) => setTelegram(e.target.value)} dir="ltr" placeholder="@username" />
              </label>

              <label className={s.field}>
                <span>يوزر الديسكورد</span>
                <input value={discord} onChange={(e) => setDiscord(e.target.value)} dir="ltr" placeholder="username" />
                <small>عشان ناخدك على السيرفر الخاص بعد تأكيد الدفع.</small>
              </label>

              <div className={s.field}>
                <span>مستواك في التداول <i>(إجباري)</i></span>
                <div className={s.choices}>
                  {LEVELS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={level === item.id ? s.choiceOn : s.choice}
                      onClick={() => setLevel(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className={s.field}>
                <span>إيه أكتر حاجة واقفة قدامك دلوقتي؟</span>
                <textarea rows={3} value={blocker} onChange={(e) => setBlocker(e.target.value)} />
              </label>

              {error && <p className={s.error}>{error}</p>}
              <button type="button" className={s.cta} onClick={nextFromDetails}>
                التالي: الشروط <span aria-hidden="true">←</span>
              </button>
            </>
          )}

          {/* -------------------------------------------------- 2 · terms */}
          {step === 1 && (
            <>
              <h2 className={s.h2}>الشروط والأحكام</h2>
              <p className={s.sub}>اقراها للآخر. الموافقة عليها جزء من الحجز.</p>

              <div className={s.terms}>
                <ol>
                  <li>المينتورشيب فردية 1-on-1، مدتها {weeks} أسابيع وفيها {sessions} جلسات مباشرة، جلسة كل أسبوع.</li>
                  <li>المقعد بيتحجز باسمك بعد تأكيد الدفع، والمقاعد محدودة في كل دفعة.</li>
                  <li><strong>كل المدفوعات نهائية وغير مستردة.</strong> ده بيشمل عدم الرضا عن البرنامج، أو الغياب عن الجلسات، أو عدم الالتزام بالتطبيق، أو تغيير رأيك، أو ظروفك الشخصية، أو عدم تحقيق النتايج المتوقعة.</li>
                  <li>المبلغ بيترد في حالة واحدة بس: لو إحنا مش قادرين نقدّم البرنامج من ناحيتنا.</li>
                  <li>ممنوع فتح نزاع أو طلب استرجاع (chargeback) بعد الدفع.</li>
                  <li>تأجيل الجلسة لازم يكون بإبلاغ قبلها بـ24 ساعة، ومرة واحدة بس.</li>
                  <li>التأخير أكتر من 30 دقيقة من غير إبلاغ بيتحسب جلسة.</li>
                  <li>الاحترام واجب في الجلسات والمجتمع. أي إساءة أو ترويج لأي حاجة تانية معناها إيقاف من غير استرداد.</li>
                  <li>الجلسات بتتسجل وبتفضل متاحة لك ما دمت ملتزم بالشروط.</li>
                  <li>رقم التواصل الخاص للتداول بس، مش للنشر أو المشاركة.</li>
                  <li>التداول فيه مخاطرة. مفيش أي ضمان لأي ربح أو لاجتياز أي تحدي تمويل.</li>
                  <li>بإتمام الدفع، إنت موافق على كل الشروط دي.</li>
                </ol>
              </div>

              <label className={s.check}>
                <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} />
                <span>قرأت الشروط والأحكام ووافقت عليها بالكامل.</span>
              </label>
              <label className={s.check}>
                <input type="checkbox" checked={agreeRisk} onChange={(e) => setAgreeRisk(e.target.checked)} />
                <span>أفهم إن التداول فيه مخاطرة، وإن الأرباح واجتياز التحديات مش مضمونة.</span>
              </label>

              <label className={s.field}>
                <span>التوقيع: اكتب اسمك زي ما كتبته فوق</span>
                <input value={signature} onChange={(e) => setSignature(e.target.value)} />
              </label>
              <p className={s.date}>التاريخ: {today}</p>

              {error && <p className={s.error}>{error}</p>}
              <div className={s.row}>
                <button type="button" className={s.back} onClick={() => setStep(0)}>
                  رجوع
                </button>
                <button type="button" className={s.cta} onClick={nextFromTerms}>
                  موافق، تأكيد الدفع <span aria-hidden="true">←</span>
                </button>
              </div>
            </>
          )}

          {/* ------------------------------------------------ 3 · confirm */}
          {step === 2 && (
            <>
              <h2 className={s.h2}>تأكيد الدفع</h2>
              <p className={s.sub}>المينتورشيب الفردي · دفعة {batchMonth} · دفعة واحدة</p>

              <p className={s.legend}>طريقة الدفع</p>
              {options.length === 0 ? (
                <p className={s.sub}>جارٍ تحميل طرق الدفع…</p>
              ) : (
                <div className={s.methods}>
                  {options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={method?.id === option.id ? s.methodOn : s.method}
                      onClick={() => setMethod(option)}
                    >
                      <span className={s.methodBody}>
                        <b>{option.name}</b>
                        <small>{option.note}</small>
                      </span>
                      <span className={s.methodPrice} dir="ltr">
                        {option.display}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className={s.total}>
                <span>المبلغ المطلوب</span>
                <b dir="ltr">${discountedPrice}</b>
                <small>دفعة واحدة · مقعد واحد · {method ? method.name : "اختر طريقة الدفع"}</small>
              </div>

              <div className={s.warn}>
                <b>⚠ كل المدفوعات نهائية وغير مستردة.</b>
                <p>
                  بإتمام الحجز والدفع، إنت موافق على إن المبلغ لا يُسترد لأي سبب من جهتك — عدم الرضا، أو
                  الغياب عن الجلسات، أو عدم الالتزام بالتطبيق، أو تغيير الرأي، أو الظروف الشخصية، أو عدم
                  تحقيق النتايج المتوقعة. المبلغ بيترد لو إحنا مش قادرين نقدّم البرنامج من جهتنا بس،
                  وممنوع فتح نزاع أو طلب استرجاع (chargeback) بعد الدفع.
                </p>
              </div>

              <label className={s.check}>
                <input type="checkbox" checked={agreeRefund} onChange={(e) => setAgreeRefund(e.target.checked)} />
                <span>قرأت سياسة الدفع والاسترداد ووافقت عليها.</span>
              </label>

              {error && <p className={s.error}>{error}</p>}
              <div className={s.row}>
                <button type="button" className={s.back} onClick={() => setStep(1)} disabled={busy}>
                  رجوع
                </button>
                <button type="button" className={s.cta} onClick={reserve} disabled={busy}>
                  {busy ? "جارٍ الحجز…" : "احجز مقعدي"} <span aria-hidden="true">←</span>
                </button>
              </div>
            </>
          )}

          {/* ----------------------------------------------- 4 · reserved */}
          {step === 3 && reserved && (
            <div className={s.done}>
              <span className={s.tick}>✓</span>
              <h2 className={s.h2}>تم حجز مقعدك</h2>
              <p className={s.sub}>أكمل الدفع خلال 24 ساعة ليبقى الحجز ساريًا.</p>

              <p className={s.reserveTag}>RESERVED</p>
              <p className={s.refLine}>
                رقم الإيصال: <b dir="ltr">{reserved.reference}</b>
              </p>
              <p className={s.refLine}>
                المينتورشيب الفردي · <span dir="ltr">${reserved.amountUsd}</span>
                {reserved.amountEgp ? <> · <span dir="ltr">{reserved.amountEgp.toLocaleString("en-US")}</span> ج.م</> : null}
              </p>

              {submitted ? (
                <div className={s.okBox}>
                  <b>وصلنا إثبات الدفع ✅</b>
                  <p>
                    بنراجعه ونأكّد حجزك، وهيوصلك إيميل على <span dir="ltr">{email}</span> أول ما يتأكد.
                    لو فيه أي استفسار كلّمنا على الواتساب.
                  </p>
                </div>
              ) : (
                <>
                  {/* How to pay, per method. */}
                  {method?.kind === "instapay" && (
                    <div className={s.payBox}>
                      <p className={s.payTitle}>تحويل InstaPay</p>
                      <p className={s.payAmount} dir="ltr">
                        {reserved.amountEgp?.toLocaleString("en-US")} EGP
                      </p>
                      {reserved.instapayLink && (
                        <a className={s.payLink} href={reserved.instapayLink} target="_blank" rel="noopener noreferrer">
                          حوّل الآن عبر InstaPay
                        </a>
                      )}
                      <p className={s.payNote}>بعد التحويل، ارفع صورة الإيصال تحت.</p>
                    </div>
                  )}

                  {method?.kind === "manual" && reserved.manualMethod && (
                    <div className={s.payBox}>
                      <p className={s.payTitle}>{reserved.manualMethod.name}</p>
                      <p className={s.payAmount} dir="ltr">
                        {reserved.amountEgp?.toLocaleString("en-US")} EGP
                      </p>
                      <div className={s.copyRow}>
                        <code dir="ltr">{reserved.manualMethod.accountDetails}</code>
                        <button type="button" onClick={() => copy(reserved.manualMethod!.accountDetails, "acct")}>
                          {copied === "acct" ? "تم النسخ" : "نسخ"}
                        </button>
                      </div>
                      {reserved.manualMethod.instructions && (
                        <p className={s.payNote}>{reserved.manualMethod.instructions}</p>
                      )}
                    </div>
                  )}

                  {method?.kind === "crypto" && (
                    <div className={s.payBox}>
                      <p className={s.payTitle}>إيداع USDT · شبكة TRON (TRC20)</p>
                      <p className={s.payAmount} dir="ltr">{crypto?.amount ?? reserved.amountUsd} USDT</p>
                      {crypto ? (
                        <>
                          <p className={s.warnLine}>
                            ⚠ ابعت على شبكة <b dir="ltr">TRC20</b> بس. أي شبكة تانية الفلوس هتضيع.
                          </p>
                          <div className={s.copyRow}>
                            <code dir="ltr">{crypto.address}</code>
                            <button type="button" onClick={() => copy(crypto.address, "addr")}>
                              {copied === "addr" ? "تم النسخ" : "نسخ"}
                            </button>
                          </div>
                          <div className={s.copyRow}>
                            <code dir="ltr">{crypto.amount}</code>
                            <button type="button" onClick={() => copy(crypto.amount, "amt")}>
                              {copied === "amt" ? "تم النسخ" : "نسخ المبلغ"}
                            </button>
                          </div>
                          <p className={s.payNote}>
                            ابعت المبلغ ده بالظبط بالكسور، وبعدين اكتب رقم العملية (TX hash) تحت.
                          </p>
                        </>
                      ) : (
                        <p className={s.payNote}>جارٍ تجهيز عنوان المحفظة…</p>
                      )}
                    </div>
                  )}

                  {method?.kind === "card" && (
                    <div className={s.payBox}>
                      <p className={s.payTitle}>الدفع بالكارت</p>
                      <p className={s.payAmount} dir="ltr">${reserved.amountUsd}</p>
                      <p className={s.payNote}>
                        {redirecting
                          ? "بنحوّلك لصفحة الدفع الآمنة… متقفلش الصفحة."
                          : "اضغط عشان تكمّل الدفع بالكارت. بعد الدفع هنتأكد منه أوتوماتيك ونأكّد مقعدك فورًا — مش هنطلب منك أي إثبات."}
                      </p>
                      {cardUrl ? (
                        <a className={s.payLink} href={cardUrl}>
                          كمّل الدفع بالكارت
                        </a>
                      ) : (
                        <button
                          type="button"
                          className={s.payLink}
                          disabled={redirecting}
                          onClick={() => startCardCheckout(reserved.reference)}
                        >
                          {redirecting ? "جارٍ التحويل…" : "ادفع بالكارت"}
                        </button>
                      )}
                    </div>
                  )}

                  {needsProof && (
                    <>
                      <p className={s.legend}>إثبات الدفع</p>
                      <label className={s.field}>
                        <span>لقطة شاشة للتحويل</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/heic,application/pdf"
                          onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                        />
                      </label>
                      <label className={s.field}>
                        <span>{method?.kind === "crypto" ? "أو رقم العملية (TX hash)" : "أو رقم العملية"}</span>
                        <input value={proofRef} onChange={(e) => setProofRef(e.target.value)} dir="ltr" />
                      </label>
                    </>
                  )}

                  {error && <p className={s.error}>{error}</p>}

                  {needsProof && (
                    <>
                      <button type="button" className={s.cta} onClick={submitProof} disabled={busy}>
                        {busy ? "جارٍ الإرسال…" : "أرسل إثبات الدفع"} <span aria-hidden="true">←</span>
                      </button>
                      <p className={s.payNote}>
                        مقعدك محجوز لحد ما نراجع الدفع. مش بيتأكد غير بعد ما نشوف التحويل بنفسنا.
                      </p>
                    </>
                  )}
                </>
              )}

              <button type="button" className={s.back} onClick={onClose} style={{ marginTop: 18 }}>
                إغلاق
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
