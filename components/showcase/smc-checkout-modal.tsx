"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { alexandria } from "@/lib/fonts"
import { OKXPayButton, NowPaymentsButton, WhopPayButton } from "@/components/payment-buttons"
import { InstapayPayButton } from "@/components/instapay-payment"
import s from "@/components/showcase/smc-checkout-modal.module.css"

/** The plan that unlocks the SMC course. */
const PLAN = "starter"

type Applied = { code: string; finalPrice: number; saved: number; label: string }

export type SmcCheckoutModalProps = {
  label: string
  price: number
  courseTitle: string
  className?: string
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

/**
 * Buying the course without leaving the page: who to send it to, an optional
 * coupon, then the payment methods.
 *
 * The payment itself goes through the same buttons the enrolment page uses,
 * so a purchase made here is settled, granted and given its Telegram access
 * token by the paths that already do that — nothing about fulfilment is
 * reimplemented here.
 */
export function SmcCheckoutModal({ label, price, courseTitle, className }: SmcCheckoutModalProps) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const [step, setStep] = useState(0)
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [telegram, setTelegram] = useState("")
  const [error, setError] = useState("")

  const [coupon, setCoupon] = useState("")
  const [applied, setApplied] = useState<Applied | null>(null)
  const [checking, setChecking] = useState(false)
  const [couponError, setCouponError] = useState("")

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  const total = applied ? applied.finalPrice : price

  const apply = async () => {
    const code = coupon.trim().toUpperCase()
    setCouponError("")
    if (!code) return
    setChecking(true)
    try {
      const res = await fetch("/api/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, plan: PLAN }),
      })
      const data = await res.json().catch(() => ({}))
      if (!data.valid) {
        setApplied(null)
        setCouponError(data.error || "الكوبون ده مش صالح.")
        return
      }
      const saved = data.coupon.discountCents / 100
      const finalPrice = Math.max(0, Math.round((data.coupon.priceInCents - data.coupon.discountCents)) / 100)
      setApplied({
        code: data.coupon.code,
        finalPrice,
        saved,
        label:
          data.coupon.discount_type === "percent"
            ? `خصم ${data.coupon.discount_value}%`
            : `خصم $${saved}`,
      })
      setCouponError("")
    } catch {
      setCouponError("تعذر التحقق من الكوبون. حاول تاني.")
    } finally {
      setChecking(false)
    }
  }

  const next = () => {
    setError("")
    if (!isEmail(email)) return setError("اكتب بريد إلكتروني صحيح — عليه هنبعتلك الوصول.")
    setStep(1)
  }

  const payProps = {
    plan: PLAN,
    prefillEmail: email.trim(),
    prefillTelegram: telegram.trim() || undefined,
    couponCode: applied?.code,
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>

      {open && mounted && createPortal(
        <div
          dir="rtl"
          lang="ar"
          className={`${alexandria.className} ${s.overlay}`}
          role="dialog"
          aria-modal="true"
          aria-label={courseTitle}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
        >
          <div className={s.panel}>
            <div className={s.top}>
              <button type="button" className={s.close} onClick={() => setOpen(false)} aria-label="إغلاق">
                ✕
              </button>
              <div className={s.progress} aria-hidden="true">
                <span className={s.barOn} />
                <span className={step >= 1 ? s.barOn : s.bar} />
              </div>
            </div>

            <p className={s.stepLabel}>STEP 0{step + 1} · {step === 0 ? "DETAILS" : "PAYMENT"}</p>
            <h2 className={s.heading}>{step === 0 ? "بياناتك" : "اختر طريقة الدفع"}</h2>
            <p className={s.sub}>
              {step === 0
                ? "على الإيميل ده هيوصلك الوصول للدورة ولينك قناة التليجرام الخاص بيك."
                : "ادفع بالطريقة اللي تناسبك، والوصول بيتفتح بعد تأكيد الدفع."}
            </p>

            {step === 0 ? (
              <>
                <label className={s.field}>
                  <span>الاسم</span>
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
                </label>
                <label className={s.field}>
                  <span>البريد الإلكتروني <i>(إجباري)</i></span>
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </label>
                <label className={s.field}>
                  <span>يوزر التليجرام</span>
                  <input dir="ltr" placeholder="@username" value={telegram} onChange={(e) => setTelegram(e.target.value)} />
                  <small>اختياري — بيساعدنا نوصلك أسرع لو حصلت مشكلة في الوصول.</small>
                </label>

                {error && <p className={s.error}>{error}</p>}
                <button type="button" className={s.cta} onClick={next}>
                  التالي: الدفع <span aria-hidden="true">←</span>
                </button>
              </>
            ) : (
              <>
                {/* Coupon */}
                <div className={s.field}>
                  <span>كوبون خصم</span>
                  <div className={s.couponRow}>
                    <input
                      dir="ltr"
                      value={coupon}
                      placeholder="CODE"
                      onChange={(e) => {
                        setCoupon(e.target.value.toUpperCase())
                        setCouponError("")
                      }}
                      onKeyDown={(e) => e.key === "Enter" && apply()}
                    />
                    <button type="button" onClick={apply} disabled={checking || !coupon.trim()}>
                      {checking ? "…" : applied ? "تغيير" : "تطبيق"}
                    </button>
                  </div>
                  {couponError && <p className={s.couponBad}>{couponError}</p>}
                  {applied && (
                    <p className={s.couponOk}>
                      تم تطبيق <b dir="ltr">{applied.code}</b> — {applied.label}
                    </p>
                  )}
                </div>

                <div className={s.total}>
                  <span>الإجمالي</span>
                  <b dir="ltr">${total}</b>
                  {applied && applied.saved > 0 && (
                    <small>
                      <s dir="ltr">${price}</s> وفّرت <span dir="ltr">${applied.saved}</span>
                    </small>
                  )}
                  {!applied && <small>{courseTitle} · دفعة واحدة</small>}
                </div>

                <div className={s.methods}>
                  <WhopPayButton {...payProps} className={s.payBtn} />
                  <OKXPayButton {...payProps} className={s.payBtn} />
                  <NowPaymentsButton {...payProps} className={s.payBtn} />
                  <InstapayPayButton
                    plan={PLAN}
                    email={email.trim()}
                    telegram={telegram.trim() || undefined}
                    couponCode={applied?.code}
                    amountUsd={total}
                    className={s.payBtn}
                  />
                </div>

                <p className={s.note}>
                  الدفع نهائي وغير مسترد — المحتوى بيتفتح لك كامل أول ما الدفع يتأكد.
                </p>

                <button type="button" className={s.back} onClick={() => setStep(0)}>
                  رجوع
                </button>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
