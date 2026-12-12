import "server-only"
import { grantExtendHours, grantCoaching, EXTEND_PLAN_HOURS, parseConsultationHours, grantStarterHour } from "@/lib/grant-hours"
import { createStarterInvites, type TgInvite } from "@/lib/tg-invite"
import { sendConfirmationEmail } from "@/lib/email"
import { fulfillConsultation } from "@/lib/consultation"
import { withVisaFee } from "@/lib/payment-fees"
import { createAdminClient } from "@/lib/supabase/admin"
import { findWhopPayment } from "@/lib/whop"
import { markInstallmentPaid, markNextPendingInstallmentPaidFor } from "@/lib/invoicing"

export type WhopOrderRow = {
  order_id: string
  plan: string
  email: string
  full_amount: number
  charge_amount: number
  split_payment?: boolean | null
  preferred_date?: string | null
  preferred_slot_id?: string | null
}

/**
 * Grants everything a paid Whop (card) order is owed and emails the buyer.
 * Shared by the payment.succeeded webhook and the admin "Mark Paid" action,
 * so a webhook that never arrives can be settled by hand without the two
 * paths drifting apart.
 *
 * Assumes the order has already been flipped to paid — it does not touch
 * order status, and installment payments are handled by the caller.
 */
export async function fulfillWhopOrder(order: WhopOrderRow, baseUrl: string): Promise<void> {
  const email = order.email
  const planId = order.plan

  const consultationHours = parseConsultationHours(planId)
  if (consultationHours) {
    await fulfillConsultation({
      baseUrl,
      email,
      hours: consultationHours,
      amount: order.full_amount,
      orderId: order.order_id,
      preferredStart: order.preferred_date,
      preferredSlotId: order.preferred_slot_id,
    })
    return
  }

  const splitInfo = order.split_payment
    ? {
        firstAmount: Number(order.charge_amount),
        secondAmount: Math.round((Number(order.full_amount) - Number(order.charge_amount)) * 100) / 100,
      }
    : undefined

  let tgInviteLink: string | null = null
  let tgInvites: TgInvite[] = []
  if (EXTEND_PLAN_HOURS[planId]) {
    await grantExtendHours(email, planId, undefined, order.full_amount, splitInfo)
  } else if (planId === "starter") {
    tgInvites = await createStarterInvites(order.order_id)
    await grantStarterHour(email)
    tgInviteLink = tgInvites[0]?.link ?? null
  } else if (planId === "coaching") {
    const res = await grantCoaching(email, order.order_id, undefined, order.full_amount, splitInfo)
    tgInviteLink = res.tgInviteLink
  }

  const planLabel = planId.charAt(0).toUpperCase() + planId.slice(1).replace(/-/g, " ")
  await sendConfirmationEmail({
    to: email,
    planLabel,
    amount: `$${withVisaFee(Number(order.charge_amount))}`,
    orderId: order.order_id,
    tgInviteLink,
    tgInvites,
    dashboardSteps: tgInvites.length > 0 || order?.plan === "starter",
  })
}

/**
 * Reconciles one pending card order against Whop. Used by the post-checkout
 * verify call, the admin "Sync with Whop" action and the nightly sweep, so a
 * missed webhook self-heals instead of needing a manual Mark Paid.
 *
 * Returns the resulting state; "pending" means Whop has no completed payment
 * for it (yet).
 */
export async function settleWhopOrderIfPaid(
  orderId: string,
  baseUrl: string
): Promise<{ status: "paid" | "pending" | "not_found"; alreadyPaid?: boolean }> {
  const admin = createAdminClient()
  const { data: order } = await admin.from("whop_orders").select("*").eq("order_id", orderId).maybeSingle()
  if (!order) return { status: "not_found" }
  if (order.status === "paid") return { status: "paid", alreadyPaid: true }

  const { paid } = await findWhopPayment({ orderId, checkoutId: order.checkout_id })
  if (!paid) return { status: "pending" }

  // Claim the order before fulfilling, so a webhook arriving at the same
  // moment can't grant everything twice.
  const { data: claimed } = await admin
    .from("whop_orders")
    .update({ status: "paid" })
    .eq("order_id", orderId)
    .eq("status", "pending")
    .select("order_id")
  if (!claimed || claimed.length === 0) return { status: "paid", alreadyPaid: true }

  if (order.installment_id) {
    await markInstallmentPaid(order.installment_id)
    return { status: "paid" }
  }

  await fulfillWhopOrder(order, baseUrl)
  return { status: "paid" }
}

/**
 * Handles one payment.succeeded from Whop, telling three cases apart:
 *
 *  - a payment we've already acted on (Whop redelivers; at-least-once)
 *  - the first payment for an order → full fulfilment
 *  - the second charge of a card split-pay subscription, ~30 days later →
 *    settle the outstanding invoice instalment, don't re-grant anything
 *
 * Claiming the payment id first is what separates a genuine renewal from a
 * redelivery of the first charge; both otherwise look identical.
 */
export async function handleWhopPaymentSucceeded(opts: {
  paymentId: string
  orderId?: string
  customerEmail?: string
  baseUrl: string
}): Promise<{ handled: "duplicate" | "initial" | "renewal" | "unknown" }> {
  const { paymentId, orderId, customerEmail, baseUrl } = opts
  const admin = createAdminClient()

  if (!paymentId) {
    // Nothing to deduplicate against; fall back to the order-level guard.
    if (orderId) await settleWhopOrderIfPaid(orderId, baseUrl)
    return { handled: "unknown" }
  }

  // Renewals may not carry the checkout's metadata, so fall back to the most
  // recent paid split order for this customer.
  let order: { order_id: string; status: string; plan: string; email: string; split_payment: boolean | null } | null = null
  if (orderId) {
    const { data } = await admin
      .from("whop_orders")
      .select("order_id, status, plan, email, split_payment")
      .eq("order_id", orderId)
      .maybeSingle()
    order = data
  } else if (customerEmail) {
    const { data } = await admin
      .from("whop_orders")
      .select("order_id, status, plan, email, split_payment")
      .eq("email", customerEmail.toLowerCase().trim())
      .eq("split_payment", true)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    order = data
  }

  const isRenewal = !!order && order.status === "paid"

  // Atomic claim: a duplicate delivery loses the insert and stops here.
  const { error: claimError } = await admin
    .from("whop_processed_payments")
    .insert({ payment_id: paymentId, order_id: order?.order_id ?? orderId ?? null, kind: isRenewal ? "renewal" : "initial" })
  if (claimError) {
    console.log(`[whop] payment ${paymentId} already processed — ignoring duplicate`)
    return { handled: "duplicate" }
  }

  if (!order) {
    console.warn("[whop] payment.succeeded with no matching order:", orderId ?? customerEmail)
    return { handled: "unknown" }
  }

  if (isRenewal) {
    const settled = await markNextPendingInstallmentPaidFor(order.email, order.plan)
    console.log(`[whop] split renewal for ${order.order_id} — instalment ${settled ? "settled" : "not found"}`)
    return { handled: "renewal" }
  }

  await settleWhopOrderIfPaid(order.order_id, baseUrl)
  return { handled: "initial" }
}
