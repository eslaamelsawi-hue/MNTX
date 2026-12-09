import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { generateCouponCode } from "@/lib/discount-offers"
import { MENTORSHIP_PLAN } from "@/lib/mentorship-pricing"

/** How long a seat's one-time checkout code stays usable. */
export const RESERVATION_COUPON_DAYS = 14

/** Statuses that hold a seat: an admin still has to confirm the money. */
export const SEAT_HOLDING_STATUSES = ["pending_verification", "paid"] as const

/**
 * A receipt number the customer can quote back: RCPT-20261209-M9RK5.
 * Date first so an admin can see at a glance when it was taken.
 */
export function generateReference(now: Date = new Date()): string {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .replace(/-/g, "")
  const tail = Math.random().toString(36).slice(2, 7).toUpperCase()
  return `RCPT-${day}-${tail}`
}

/**
 * A single-use coupon carrying the discount this page advertises.
 *
 * The card and crypto routes price from the plan's list price, so without
 * this they'd charge full price for a seat sold at a discount. Percent rather
 * than a fixed amount, for the same reason approvals use percent: the price
 * can change later and the code still gives the advertised discount.
 *
 * Returns null when there is no discount to apply — there is nothing to mint.
 */
export async function mintReservationCoupon(discountPercent: number): Promise<string | null> {
  if (!(discountPercent > 0)) return null

  const supabase = createAdminClient()
  const expiresAt = new Date(Date.now() + RESERVATION_COUPON_DAYS * 24 * 60 * 60 * 1000)

  for (let attempt = 0; attempt < 3; attempt++) {
    const code = generateCouponCode()
    const { data } = await supabase
      .from("coupons")
      .insert({
        code,
        discount_type: "percent",
        discount_value: discountPercent,
        max_uses: 1,
        applicable_plans: [MENTORSHIP_PLAN],
        expires_at: expiresAt.toISOString(),
        is_active: true,
      })
      .select("code")
      .single()
    if (data) return data.code
  }
  return null
}

/** The welcome mail a confirmed seat gets, whoever confirmed it. */
export function reservationConfirmedEmail(
  name: string,
  reference: string,
  sessions: number | null
): string {
  return `
  <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #0a0a0a; color: #f5f5f5;">
    <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #d4a017;">
      <h1 style="color: #d4a017; margin: 0;">تم تأكيد مقعدك 🎉</h1>
    </div>
    <div style="padding: 24px 0;">
      <p>أهلاً ${name}،</p>
      <p>وصلنا الدفع وأكّدنا مقعدك في المينتورشيب الفردي.</p>
      <p style="background:#1a1a1a;border-right:4px solid #d4a017;padding:14px;border-radius:8px;">
        رقم الإيصال: <strong>${reference}</strong><br>
        ${sessions ? `عدد الجلسات: <strong>${sessions}</strong>` : ""}
      </p>
      <p>الخطوة الجاية: سجّل حسابك في لوحة التحكم عشان تتابع جلساتك وتسجيلاتك من مكان واحد.</p>
      <p style="text-align:center;margin:28px 0;">
        <a href="https://mentixtrading.com/ar/register"
           style="background:#d4a017;color:#0a0a0a;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:bold;">
          سجّل حسابك الآن
        </a>
      </p>
      <p style="color:#888;font-size:13px;">سجّل بنفس البريد الإلكتروني ده عشان نربط مقعدك بحسابك.</p>
    </div>
  </div>`
}
