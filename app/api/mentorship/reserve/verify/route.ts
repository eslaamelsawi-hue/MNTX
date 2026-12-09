import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { findWhopPayment } from "@/lib/whop"
import { sendEmail } from "@/lib/resend-send"
import { reservationConfirmedEmail } from "@/lib/mentorship-reservations"
import { MENTORSHIP_SESSIONS } from "@/lib/mentorship-sessions"

export const runtime = "nodejs"

/**
 * Asks Whop whether a card seat was actually paid for, and confirms it if so.
 *
 * Card is the one method that doesn't need a screenshot: the provider is the
 * source of truth, exactly as it is for every other card order on the site.
 * Everything else still waits for a human to look at the money.
 *
 * Safe to call publicly — it only ever moves a reservation the customer has
 * already paid for from unpaid to paid, and it asks Whop, not the caller.
 */
export async function POST(request: Request) {
  try {
    const { reference } = await request.json().catch(() => ({}))
    const ref = String(reference ?? "").trim().slice(0, 40)
    if (!ref) return NextResponse.json({ error: "Missing reference" }, { status: 400 })

    const supabase = createAdminClient()
    const { data: reservation } = await supabase
      .from("mentorship_reservations")
      .select("reference, full_name, email, status, sessions, payment_method, provider_checkout_id, amount_usd")
      .eq("reference", ref)
      .maybeSingle()

    if (!reservation) return NextResponse.json({ status: "not_found" }, { status: 404 })
    if (reservation.status === "paid") {
      return NextResponse.json({ status: "paid", alreadyPaid: true, reference: ref })
    }
    if (reservation.payment_method !== "card") {
      return NextResponse.json({ status: "manual", reference: ref })
    }

    const { paid } = await findWhopPayment({
      orderId: reservation.reference,
      checkoutId: reservation.provider_checkout_id,
    })
    if (!paid) return NextResponse.json({ status: "pending", reference: ref })

    const sessions = reservation.sessions ?? MENTORSHIP_SESSIONS
    const now = new Date().toISOString()

    // Claim the row before emailing, so two tabs polling at once can't send
    // the welcome mail twice.
    const { data: claimed } = await supabase
      .from("mentorship_reservations")
      .update({ status: "paid", paid_at: now, reviewed_at: now, sessions })
      .eq("reference", ref)
      .neq("status", "paid")
      .select("reference")
    if (!claimed || claimed.length === 0) {
      return NextResponse.json({ status: "paid", alreadyPaid: true, reference: ref })
    }

    await sendEmail({
      to: reservation.email,
      subject: "تم تأكيد مقعدك في مينتورشيب Mentix 🎉",
      html: reservationConfirmedEmail(reservation.full_name, reservation.reference, sessions),
    }).catch((e) => console.error("[mentorship/reserve/verify] email failed:", e))

    return NextResponse.json({ status: "paid", reference: ref })
  } catch (e) {
    console.error("[mentorship/reserve/verify] failed:", e)
    return NextResponse.json({ error: "تعذر التأكد من الدفع." }, { status: 500 })
  }
}
