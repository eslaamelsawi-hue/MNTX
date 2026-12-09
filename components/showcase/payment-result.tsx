"use client"

import { useEffect, useState } from "react"
import { alexandria } from "@/lib/fonts"
import s from "@/components/showcase/payment-result.module.css"

type State = "checking" | "paid" | "pending" | "error"

/** Whop can take a moment to register the payment, so the page keeps asking. */
const TRIES = 10
const GAP_MS = 3000

/**
 * Where a card payer lands after Whop. It asks our server whether Whop has
 * the payment and confirms the seat itself — no screenshot, nothing for the
 * customer to send, and nothing for an admin to do.
 */
export function PaymentResult({ reference }: { reference: string }) {
  const [state, setState] = useState<State>(reference ? "checking" : "error")
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!reference || state !== "checking") return
    let cancelled = false

    const check = async () => {
      try {
        const res = await fetch("/api/mentorship/reserve/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference }),
        })
        const data = await res.json().catch(() => ({}))
        if (cancelled) return

        if (data.status === "paid") return setState("paid")
        if (!res.ok && res.status !== 200) return setState("error")
        if (attempt + 1 >= TRIES) return setState("pending")
        setTimeout(() => !cancelled && setAttempt((n) => n + 1), GAP_MS)
      } catch {
        if (!cancelled) setState("error")
      }
    }

    check()
    return () => {
      cancelled = true
    }
  }, [reference, attempt, state])

  return (
    <div dir="rtl" lang="ar" className={`${alexandria.className} ${s.page}`}>
      <div className={s.card}>
        {state === "checking" && (
          <>
            <span className={s.spinner} aria-hidden="true" />
            <h1 className={s.h1}>بنتأكد من الدفع…</h1>
            <p className={s.sub}>ثواني بس، بنراجع العملية مع شركة الدفع. متقفلش الصفحة.</p>
          </>
        )}

        {state === "paid" && (
          <>
            <span className={s.tick}>✓</span>
            <h1 className={s.h1}>تم الدفع، ومقعدك اتأكد 🎉</h1>
            <p className={s.sub}>
              وصلنا دفعتك وأكّدنا مقعدك في المينتورشيب الفردي. بعتنالك إيميل فيه التفاصيل.
            </p>
            <p className={s.ref}>
              رقم الإيصال: <b dir="ltr">{reference}</b>
            </p>
            <div className={s.next}>
              <p className={s.nextTitle}>الخطوة الجاية</p>
              <p className={s.nextBody}>
                سجّل حسابك في لوحة التحكم بنفس إيميلك، عشان تتابع جلساتك وتسجيلاتك من مكان واحد.
              </p>
              <a className={s.cta} href="/ar/register">
                سجّل حسابك الآن <span aria-hidden="true">←</span>
              </a>
            </div>
          </>
        )}

        {state === "pending" && (
          <>
            <span className={s.clock}>⏳</span>
            <h1 className={s.h1}>لسه بنستنى تأكيد الدفع</h1>
            <p className={s.sub}>
              لو العملية تمت فعلًا، هتتأكد لوحدها خلال دقايق وهيوصلك إيميل. مقعدك محجوز باسمك
              طول الوقت ده.
            </p>
            <p className={s.ref}>
              رقم الإيصال: <b dir="ltr">{reference}</b>
            </p>
            <button type="button" className={s.cta} onClick={() => { setAttempt(0); setState("checking") }}>
              حاول تاني
            </button>
          </>
        )}

        {state === "error" && (
          <>
            <span className={s.clock}>⚠</span>
            <h1 className={s.h1}>تعذر التأكد من الدفع</h1>
            <p className={s.sub}>
              لو اتخصم منك المبلغ، كلّمنا ومعاك رقم الإيصال وهنأكّد مقعدك فورًا.
            </p>
            {reference && (
              <p className={s.ref}>
                رقم الإيصال: <b dir="ltr">{reference}</b>
              </p>
            )}
            <a className={s.cta} href="https://mentorship.mentixtrading.com/">
              رجوع لصفحة المينتورشيب
            </a>
          </>
        )}
      </div>
    </div>
  )
}
