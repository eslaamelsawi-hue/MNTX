import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getApprovedSeatsStatus } from "@/lib/mentorship-seats"
import { getSeatPricing } from "@/lib/seat-pricing"
import { getUsdToEgpRate } from "@/lib/egp-rate"
import { usdToEgp, EGYPT_INSTAPAY_LINK_KEY, DEFAULT_INSTAPAY_LINK } from "@/lib/egp"
import { generateReference, mintReservationCoupon } from "@/lib/mentorship-reservations"
import { sendNotificationEmail } from "@/lib/email"

export const runtime = "nodejs"

/** The ways a seat can be paid for from the landing page. */
const METHODS = ["instapay", "crypto", "card", "manual"] as const
type Method = (typeof METHODS)[number]

/** Methods that are settled by hand and are quoted in pounds. */
const MANUAL_METHODS: Method[] = ["instapay", "manual"]

const LEVELS = ["beginner", "experienced", "funded"]

const text = (value: unknown, max = 300) => String(value ?? "").trim().slice(0, max)

/**
 * Books a seat: records the registration, the signed terms and the chosen
 * payment method, then hands back what the customer needs in order to pay.
 *
 * Two things are deliberately not taken from the browser. The amount is
 * recomputed here from the configured price and discount, so the page can't
 * dictate what a seat costs. And nothing is ever marked paid — the row starts
 * at awaiting_payment and only an admin who has seen the money moves it on.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))

    // The seat has to still exist. Checked first so a full batch can't be
    // oversold by someone who kept the page open.
    const seats = await getApprovedSeatsStatus()
    if (seats.seatsFull) {
      return NextResponse.json(
        { error: `اكتمل عدد المقاعد في دفعة ${seats.monthName}. تابعنا لمعرفة موعد الدفعة القادمة.` },
        { status: 409 }
      )
    }

    const fullName = text(body.full_name, 120)
    const email = text(body.email, 160).toLowerCase()
    const whatsapp = text(body.whatsapp, 32)
    if (!fullName) return NextResponse.json({ error: "اكتب اسمك بالكامل." }, { status: 400 })
    if (!email.includes("@") || email.length < 5) {
      return NextResponse.json({ error: "اكتب بريد إلكتروني صحيح." }, { status: 400 })
    }
    if (whatsapp.replace(/\D/g, "").length < 7) {
      return NextResponse.json({ error: "اكتب رقم واتساب صحيح." }, { status: 400 })
    }

    // The no-refund policy is the whole point of the terms step: it is
    // accepted explicitly, in writing, before a seat is held.
    if (!body.terms_accepted || !body.risk_accepted || !body.refund_accepted) {
      return NextResponse.json({ error: "لازم توافق على الشروط وسياسة عدم الاسترداد." }, { status: 400 })
    }
    const signature = text(body.signature, 120)
    if (signature.length < 3) {
      return NextResponse.json({ error: "اكتب اسمك بالكامل في خانة التوقيع." }, { status: 400 })
    }

    const method = METHODS.includes(body.payment_method) ? (body.payment_method as Method) : null
    if (!method) return NextResponse.json({ error: "اختر طريقة دفع." }, { status: 400 })

    const supabase = createAdminClient()

    // A manual method must be one an admin switched on and filled in, or the
    // customer would be sent to an account that doesn't exist.
    type ManualRow = {
      id: string
      name: string
      name_ar: string | null
      account_details: string | null
      instructions: string | null
      instructions_ar: string | null
      is_active: boolean
    }
    let manualMethod: ManualRow | null = null
    if (method === "manual") {
      const { data } = await supabase
        .from("payment_methods")
        .select("id, name, name_ar, account_details, instructions, instructions_ar, is_active")
        .eq("id", text(body.payment_method_id, 64))
        .maybeSingle()
      if (!data || !data.is_active || !data.account_details) {
        return NextResponse.json({ error: "طريقة الدفع دي مش متاحة حاليًا." }, { status: 400 })
      }
      manualMethod = data as ManualRow
    }

    // Whatever this seat costs right now — the launch price while it lasts,
    // the standard one after.
    const pricing = await getSeatPricing()
    const amountUsd = pricing.price

    let amountEgp: number | null = null
    let rateUsed: number | null = null
    if (MANUAL_METHODS.includes(method)) {
      const rate = await getUsdToEgpRate()
      rateUsed = rate.rate
      amountEgp = usdToEgp(amountUsd, rate.rate)
    }

    // Card and crypto go through the existing checkout routes, which price
    // from the plan's list price — this carries the advertised discount to
    // them so a seat isn't charged at full price.
    const couponCode =
      method === "card" || method === "crypto"
        ? await mintReservationCoupon(pricing.discountPercent)
        : null

    const reference = generateReference()
    const now = new Date().toISOString()

    const { error } = await supabase.from("mentorship_reservations").insert({
      reference,
      batch: seats.batch,
      full_name: fullName,
      email,
      whatsapp,
      country_code: text(body.country_code, 8) || null,
      telegram_username: text(body.telegram, 64) || null,
      discord_username: text(body.discord, 64) || null,
      trading_level: LEVELS.includes(body.level) ? body.level : null,
      blocker: text(body.blocker, 1000) || null,
      terms_accepted: true,
      risk_accepted: true,
      refund_accepted: true,
      signature,
      signed_at: now,
      payment_method: method,
      payment_method_id: manualMethod?.id ?? null,
      amount_usd: amountUsd,
      amount_egp: amountEgp,
      usd_to_egp: rateUsed,
      provider_order_id: couponCode,
      status: "awaiting_payment",
    })

    if (error) {
      console.error("[mentorship/reserve] insert failed:", error)
      return NextResponse.json(
        { error: "تعذر حفظ الحجز. حاول تاني، ولو الخطأ اتكرر كلّمنا." },
        { status: 500 }
      )
    }

    // The Instapay destination lives in settings so it can change without a
    // deploy; a missing row falls back to the link the site has always used.
    let instapayLink: string | null = null
    if (method === "instapay") {
      const { data } = await supabase
        .from("admin_settings")
        .select("value")
        .eq("key", EGYPT_INSTAPAY_LINK_KEY)
        .maybeSingle()
      instapayLink = data?.value?.trim() || DEFAULT_INSTAPAY_LINK
    }

    const adminEmail = process.env.ADMIN_EMAIL || "admin@mentix.com"
    sendNotificationEmail({
      to: adminEmail,
      title: `New seat reserved — ${fullName}`,
      message: [
        `${fullName} reserved a seat in the ${seats.monthName} batch.`,
        `Reference: ${reference}`,
        `Email: ${email}`,
        `WhatsApp: ${text(body.country_code, 8)} ${whatsapp}`,
        `Paying by: ${method}${manualMethod ? ` (${manualMethod.name})` : ""}`,
        `Amount: $${amountUsd}${amountEgp ? ` (about ${amountEgp} EGP)` : ""}`,
        "Awaiting payment — review it under Reservations in the admin dashboard.",
      ].join("\n"),
    }).catch((e) => console.error("[mentorship/reserve] notification failed:", e))

    return NextResponse.json({
      reference,
      amountUsd,
      amountEgp,
      couponCode,
      batchMonth: seats.monthName,
      instapayLink,
      manualMethod: manualMethod
        ? {
            name: manualMethod.name_ar || manualMethod.name,
            accountDetails: manualMethod.account_details,
            instructions: manualMethod.instructions_ar || manualMethod.instructions,
          }
        : null,
    })
  } catch (e) {
    console.error("[mentorship/reserve] unexpected:", e)
    return NextResponse.json({ error: "حصل خطأ غير متوقع. حاول تاني." }, { status: 500 })
  }
}

/**
 * The customer says they've paid — a proof upload, a TX hash, or a return
 * from the provider. It moves the seat to pending_verification and no
 * further: only an admin marks it paid.
 */
export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const reference = text(body.reference, 40)
    if (!reference) return NextResponse.json({ error: "Missing reference" }, { status: 400 })

    const proofKey = text(body.proofKey, 300) || null
    const proofReference = text(body.proofReference, 200) || null
    const providerOrderId = text(body.providerOrderId, 120) || null
    if (!proofKey && !proofReference && !providerOrderId) {
      return NextResponse.json({ error: "ابعت صورة التحويل أو رقم العملية." }, { status: 400 })
    }

    const supabase = createAdminClient()
    const update: Record<string, unknown> = {
      status: "pending_verification",
      submitted_at: new Date().toISOString(),
    }
    if (proofKey) update.proof_key = proofKey
    if (proofReference) update.proof_reference = proofReference
    if (providerOrderId) update.provider_order_id = providerOrderId

    // Only a seat still waiting on payment can be submitted, so a paid or
    // rejected one can't be reopened from the browser.
    const { data, error } = await supabase
      .from("mentorship_reservations")
      .update(update)
      .eq("reference", reference)
      .in("status", ["awaiting_payment", "pending_verification"])
      .select("reference")
      .maybeSingle()

    if (error) {
      console.error("[mentorship/reserve] submit failed:", error)
      return NextResponse.json({ error: "تعذر إرسال إثبات الدفع. حاول تاني." }, { status: 500 })
    }
    if (!data) return NextResponse.json({ error: "الحجز ده مش متاح للتعديل." }, { status: 409 })

    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("[mentorship/reserve] unexpected:", e)
    return NextResponse.json({ error: "حصل خطأ غير متوقع. حاول تاني." }, { status: 500 })
  }
}
