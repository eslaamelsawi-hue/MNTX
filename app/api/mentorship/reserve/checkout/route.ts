import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { createWhopCheckout } from "@/lib/whop"
import { withVisaFee } from "@/lib/payment-fees"

export const runtime = "nodejs"

/**
 * Opens the card checkout for one reservation and sends the customer
 * straight to it — no other payment method, because they already chose.
 *
 * The reservation's own reference goes into the payment's metadata, which is
 * what the verify call later matches on, so the seat can be confirmed from
 * Whop itself instead of from a screenshot.
 */
export async function POST(request: Request) {
  try {
    const { reference } = await request.json().catch(() => ({}))
    const ref = String(reference ?? "").trim().slice(0, 40)
    if (!ref) return NextResponse.json({ error: "Missing reference" }, { status: 400 })

    const supabase = createAdminClient()
    const { data: reservation } = await supabase
      .from("mentorship_reservations")
      .select("reference, email, full_name, amount_usd, payment_method, status")
      .eq("reference", ref)
      .maybeSingle()

    if (!reservation) return NextResponse.json({ error: "الحجز ده مش موجود." }, { status: 404 })
    if (reservation.payment_method !== "card") {
      return NextResponse.json({ error: "الحجز ده مش بالكارت." }, { status: 400 })
    }
    if (reservation.status === "paid") {
      return NextResponse.json({ error: "الحجز ده مدفوع بالفعل." }, { status: 409 })
    }

    // Come back to the host they started on. The sales page runs on its own
    // subdomain, so a fixed base URL would drop a buyer on the main site
    // mid-purchase.
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
    const proto = request.headers.get("x-forwarded-proto") || "https"
    const baseUrl = host ? `${proto}://${host}` : process.env.NEXT_PUBLIC_BASE_URL || new URL(request.url).origin
    const redirectUrl = `${baseUrl}/ar/mentorship-landing/paid?ref=${encodeURIComponent(ref)}`

    const checkout = await createWhopCheckout({
      planLabel: "Mentorship 1-on-1",
      // The customer pays the seat plus the card processing fee; the
      // reservation keeps the fee-free amount, as card orders do elsewhere.
      amount: withVisaFee(Number(reservation.amount_usd)),
      redirectUrl,
      metadata: {
        order_id: reservation.reference,
        plan: "coaching",
        email: reservation.email,
      },
    })

    await supabase
      .from("mentorship_reservations")
      .update({ provider_checkout_id: checkout.checkoutId })
      .eq("reference", ref)

    return NextResponse.json({ url: checkout.url })
  } catch (e) {
    console.error("[mentorship/reserve/checkout] failed:", e)
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "تعذر فتح صفحة الدفع." },
      { status: 500 }
    )
  }
}
