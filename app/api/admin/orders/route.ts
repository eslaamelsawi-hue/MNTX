import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getPendingOrders, getOrder, updateOrder, deleteOrder } from "@/lib/okx-orders"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendConfirmationEmail } from "@/lib/email"
import { grantExtendHours, grantCoaching, parseConsultationHours } from "@/lib/grant-hours"
import { fulfillConsultation } from "@/lib/consultation"
import { sendConsultationEmails } from "@/lib/consultation-email"
import { createStarterInvites, type TgInvite } from "@/lib/tg-invite"
import { markInstallmentPaid } from "@/lib/invoicing"
import { fulfillWhopOrder, settleWhopOrderIfPaid } from "@/lib/whop-fulfillment"
import { fulfillInstapayOrder, sendInstapayRejectionEmail } from "@/lib/instapay-orders"
import { getPrivateFileSignedUrl } from "@/lib/storage"
import { formatEgp } from "@/lib/egp"
import { withVisaFee } from "@/lib/payment-fees"

async function getAllOrders() {
  const supabase = createAdminClient()

  const okx = await (async () => {
    try {
      const { data, error } = await supabase.from("okx_orders").select("*").order("created_at", { ascending: false })
      if (error || !data) return []
      const orderIds = data.map((d: Record<string, unknown>) => d.order_id as string)
      const { data: tokens } = await supabase.rpc("get_tg_tokens_for_orders", { order_ids: orderIds })
      const tokenMap = Object.fromEntries((tokens ?? []).map((t: { token: string; order_ref: string }) => [t.order_ref, t.token]))

      return data.map((d: Record<string, unknown>) => ({
        provider: "okx" as const,
        orderId: d.order_id,
        plan: d.plan,
        amount: d.amount,
        currency: "USDT",
        amountUsd: Number(d.amount),
        email: d.email,
        telegramUsername: d.telegram_username || undefined,
        address: d.address,
        chain: d.chain,
        status: d.status,
        createdAt: d.created_at,
        paidAt: d.paid_at || undefined,
        txId: d.tx_id || undefined,
        tgToken: tokenMap[d.order_id as string] || undefined,
      }))
    } catch {
      return []
    }
  })()

  const whop = await (async () => {
    try {
      const { data, error } = await supabase.from("whop_orders").select("*").order("created_at", { ascending: false })
      if (error || !data) return []
      return data.map((d: Record<string, unknown>) => ({
        provider: "whop" as const,
        orderId: d.order_id,
        plan: d.plan,
        // What the customer was actually charged, card fee included.
        amount: String(withVisaFee(Number(d.charge_amount))),
        currency: "USD",
        amountUsd: withVisaFee(Number(d.charge_amount)),
        email: d.email,
        telegramUsername: d.telegram_username || undefined,
        status: d.status,
        createdAt: d.created_at,
        preferredDate: d.preferred_date || undefined,
      }))
    } catch {
      return []
    }
  })()

  const instapay = await (async () => {
    try {
      const { data, error } = await supabase
        .from("instapay_orders")
        .select("*")
        .order("created_at", { ascending: false })
      if (error || !data) return []
      return await Promise.all(
        data.map(async (d: Record<string, unknown>) => ({
          provider: "instapay" as const,
          orderId: d.order_id,
          plan: d.plan,
          // What we asked them to transfer, in the currency they sent it in.
          amount: formatEgp(Number(d.amount_egp)),
          currency: "EGP",
          // The same payment in dollars, so revenue totals can mix currencies.
          amountUsd: Number(d.charge_amount),
          amountEgp: Number(d.amount_egp),
          email: d.email,
          telegramUsername: d.telegram_username || undefined,
          status: d.status,
          createdAt: d.created_at,
          paidAt: d.reviewed_at || undefined,
          preferredDate: d.preferred_date || undefined,
          senderName: d.sender_name || undefined,
          adminNote: d.admin_note || undefined,
          // Short-lived link to the uploaded receipt; the bucket is private.
          proofUrl: d.proof_key && d.status !== "awaiting_payment"
            ? await getPrivateFileSignedUrl(String(d.proof_key), 60 * 30)
            : null,
        }))
      )
    } catch {
      return []
    }
  })()

  return [...okx, ...whop, ...instapay].sort(
    (a, b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime()
  )
}

async function isAdmin() {
  const cookieStore = await cookies()
  return !!cookieStore.get("admin_session")?.value
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const orders = await getAllOrders()
  // The dashboard used to show how many pre-generated access tokens were
  // left. Invites are made on demand by our own bot now, so there is no pool
  // to run down and no number worth showing.
  return NextResponse.json({ orders, remainingTokens: null })
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { orderId, action, provider, reason } = await request.json()

  // Reconcile every pending card order against Whop — catches payments whose
  // webhook never arrived.
  if (action === "sync_whop") {
    const supabase = createAdminClient()
    const { data: pending, error } = await supabase
      .from("whop_orders")
      .select("order_id")
      .eq("status", "pending")
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const origin = new URL(request.url).origin
    let settled = 0
    for (const row of pending ?? []) {
      try {
        const result = await settleWhopOrderIfPaid(row.order_id, origin)
        if (result.status === "paid" && !result.alreadyPaid) settled++
      } catch (e) {
        console.error(`[admin/orders] sync ${row.order_id} failed:`, e)
      }
    }
    return NextResponse.json({ success: true, checked: pending?.length ?? 0, settled })
  }

  if (provider === "whop") {
    return handleWhopAction(request, orderId, action)
  }

  if (provider === "instapay") {
    return handleInstapayAction(request, orderId, action, reason)
  }

  // Handle bulk action: expire all pending orders
  if (action === "expire_all_pending") {
    try {
      const pending = await getPendingOrders()
      for (const o of pending) {
        await updateOrder(o.orderId, { status: "expired" })
      }
      return NextResponse.json({ success: true, count: pending.length })
    } catch (e) {
      console.error("Failed to expire all pending:", e)
      return NextResponse.json({ error: "Failed to expire pending orders" }, { status: 500 })
    }
  }

  // Clears out the clutter of abandoned checkouts: anything that never got
  // paid, whatever provider it came from. Paid and awaiting-verification
  // orders are left alone.
  if (action === "delete_all_unpaid") {
    try {
      const supabase = createAdminClient()
      const [okx, whop, instapay] = await Promise.all([
        supabase.from("okx_orders").delete().in("status", ["pending", "expired", "cancelled"]).select("order_id"),
        supabase.from("whop_orders").delete().in("status", ["pending", "expired", "cancelled"]).select("order_id"),
        supabase
          .from("instapay_orders")
          .delete()
          .in("status", ["awaiting_payment", "rejected"])
          .select("order_id"),
      ])
      const failed = [okx.error, whop.error, instapay.error].find(Boolean)
      if (failed) throw failed
      const deleted =
        (okx.data?.length ?? 0) + (whop.data?.length ?? 0) + (instapay.data?.length ?? 0)
      return NextResponse.json({ success: true, deleted })
    } catch (e) {
      console.error("Failed to delete unpaid orders:", e)
      return NextResponse.json({ error: "Failed to delete unpaid orders" }, { status: 500 })
    }
  }

  if (action === "delete_all_paid") {
    try {
      const supabase = createAdminClient()
      const { error } = await supabase.from("okx_orders").delete().eq("status", "paid")
      if (error) throw error
      const { error: whopError } = await supabase.from("whop_orders").delete().eq("status", "paid")
      if (whopError) throw whopError
      return NextResponse.json({ success: true })
    } catch (e) {
      console.error("Failed to delete paid orders:", e)
      return NextResponse.json({ error: "Failed to delete paid orders" }, { status: 500 })
    }
  }

  // Delete a single order of ANY status (pending / paid / expired).
  if (action === "delete") {
    try {
      await deleteOrder(orderId)
      return NextResponse.json({ success: true })
    } catch (e) {
      console.error("Failed to delete order:", e)
      return NextResponse.json({ error: "Failed to delete order" }, { status: 500 })
    }
  }

  const order = await getOrder(orderId)
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 })
  }

  if (action === "mark_paid") {
    await updateOrder(orderId, {
      status: "paid",
      paidAt: new Date().toISOString(),
    })

    if (order.installmentId) {
      await markInstallmentPaid(order.installmentId)
      return NextResponse.json({ success: true })
    }

    const splitInfo = order.splitPayment && order.fullAmount
      ? { firstAmount: parseFloat(order.amount), secondAmount: Math.round((parseFloat(order.fullAmount) - parseFloat(order.amount)) * 100) / 100 }
      : undefined

    // Consultations book their session + Zoom meeting and send their own
    // email — the generic confirmation below doesn't apply to them.
    const markPaidConsultationHours = parseConsultationHours(order.plan)
    if (markPaidConsultationHours) {
      await fulfillConsultation({
        baseUrl: new URL(request.url).origin,
        email: order.email,
        hours: markPaidConsultationHours,
        amount: parseFloat(order.amount),
        orderId,
        preferredStart: order.preferredDate,
        preferredSlotId: order.preferredSlotId,
      })
      return NextResponse.json({ success: true })
    }

    // Grant hours if this is an extend plan
    await grantExtendHours(order.email, order.plan, undefined, parseFloat(order.amount), splitInfo)

    // Claim a TG token and send confirmation email for starter / coaching plan
    const planLabel = order.plan.charAt(0).toUpperCase() + order.plan.slice(1).replace(/-/g, " ")
    let tgInviteLink: string | null = null
  let tgInvites: TgInvite[] = []
    if (order.plan === "starter") {
      tgInvites = await createStarterInvites(orderId)
      tgInviteLink = tgInvites[0]?.link ?? null
    } else if (order.plan === "coaching") {
      // Grant 10 hours + academy access + a Telegram course link.
      const res = await grantCoaching(order.email, orderId, undefined, parseFloat(order.amount), splitInfo)
      tgInviteLink = res.tgInviteLink
    }
    await sendConfirmationEmail({
      to: order.email,
      planLabel,
      amount: `${order.amount} USDT`,
      orderId,
      tgInviteLink,
      tgInvites,
    })

    return NextResponse.json({ success: true })
  }

  if (action === "resend_email") {
    if (order.status !== "paid") {
      return NextResponse.json({ error: "Can only resend email for paid orders" }, { status: 400 })
    }

    const resendConsultationHours = parseConsultationHours(order.plan)
    if (resendConsultationHours) {
      const supabase = createAdminClient()
      const { data: existingBooking } = await supabase
        .from("bookings")
        .select("zoom_join_url")
        .ilike("client_message", `%(order ${orderId})%`)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      await sendConsultationEmails({
        email: order.email,
        hours: resendConsultationHours,
        amount: parseFloat(order.amount),
        orderId,
        preferredDate: order.preferredDate ? order.preferredDate.replace("T", " ").slice(0, 16) : undefined,
        zoomJoinUrl: existingBooking?.zoom_join_url ?? null,
      })
      return NextResponse.json({ success: true })
    }

    const planLabel = order.plan.charAt(0).toUpperCase() + order.plan.slice(1).replace(/-/g, " ")
    let tgInviteLink: string | null = null
  let tgInvites: TgInvite[] = []
    if (order.plan === "starter") {
      const botUsername = process.env.TG_BOT_USERNAME
      console.log(`[resend_email] orderId=${orderId} TG_BOT_USERNAME=${botUsername ? 'SET' : 'NOT SET'}`)
      const supabase = createAdminClient()
      const { data: tokenRows, error: rpcError } = await supabase.rpc("get_tg_tokens_for_orders", { order_ids: [orderId] })
      if (rpcError) console.error("[resend_email] get_tg_tokens_for_orders error:", rpcError)
      const existingToken = (tokenRows as Array<{ token: string; order_ref: string }> | null)?.[0]?.token
      console.log(`[resend_email] existingToken=${existingToken ? 'FOUND' : 'NOT FOUND'}`)
      if (existingToken && botUsername) {
        tgInviteLink = `https://t.me/${botUsername}?start=accesstoken_${existingToken}`
      } else {
        console.log(`[resend_email] claiming new token for orderId=${orderId}`)
        tgInvites = await createStarterInvites(orderId)
      tgInviteLink = tgInvites[0]?.link ?? null
        console.log(`[resend_email] tgInviteLink=${tgInviteLink ? 'GOT URL' : 'NULL - pool empty or bot username missing'}`)
      }
      if (!tgInviteLink) {
        console.error(`[resend_email] No TG token for order ${orderId} — sending email without button`)
      }
    }
    await sendConfirmationEmail({
      to: order.email,
      planLabel,
      amount: `${order.amount} USDT`,
      orderId,
      tgInviteLink,
      tgInvites,
    })

    return NextResponse.json({ success: true })
  }

  if (action === "mark_expired") {
    await updateOrder(orderId, { status: "expired" })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 })
}

/** Card orders live in their own table and have no deposit address, tx id or
 *  "expired" state, so they get a smaller set of actions than OKX orders. */
async function handleWhopAction(request: Request, orderId: string, action: string) {
  const supabase = createAdminClient()
  const { data: order } = await supabase.from("whop_orders").select("*").eq("order_id", orderId).maybeSingle()
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })

  if (action === "delete") {
    const { error } = await supabase.from("whop_orders").delete().eq("order_id", orderId)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  if (action === "mark_paid") {
    if (order.status === "paid") {
      return NextResponse.json({ error: "This order is already paid" }, { status: 400 })
    }
    await supabase.from("whop_orders").update({ status: "paid" }).eq("order_id", orderId)

    if (order.installment_id) {
      await markInstallmentPaid(order.installment_id)
      return NextResponse.json({ success: true })
    }

    await fulfillWhopOrder(order, new URL(request.url).origin)
    return NextResponse.json({ success: true })
  }

  if (action === "resend_email") {
    if (order.status !== "paid") {
      return NextResponse.json({ error: "Can only resend email for paid orders" }, { status: 400 })
    }

    const consultationHours = parseConsultationHours(order.plan)
    if (consultationHours) {
      const { data: existingBooking } = await supabase
        .from("bookings")
        .select("zoom_join_url")
        .ilike("client_message", `%(order ${orderId})%`)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      await sendConsultationEmails({
        email: order.email,
        hours: consultationHours,
        amount: Number(order.full_amount),
        orderId,
        preferredDate: order.preferred_date ? String(order.preferred_date).replace("T", " ").slice(0, 16) : undefined,
        zoomJoinUrl: existingBooking?.zoom_join_url ?? null,
      })
      return NextResponse.json({ success: true })
    }

    const planLabel = order.plan.charAt(0).toUpperCase() + order.plan.slice(1).replace(/-/g, " ")
    await sendConfirmationEmail({
      to: order.email,
      planLabel,
      amount: `$${withVisaFee(Number(order.charge_amount))}`,
      orderId,
      tgInviteLink: null,
    })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: "Unsupported action for card orders" }, { status: 400 })
}

/** Manual Egyptian transfers: no provider can confirm them, so an admin
 *  approves or rejects each one after looking at the uploaded receipt.
 *  Approving is what grants access and emails the buyer. */
async function handleInstapayAction(
  request: Request,
  orderId: string,
  action: string,
  reason?: string | null
) {
  const supabase = createAdminClient()
  const { data: order } = await supabase
    .from("instapay_orders")
    .select("*")
    .eq("order_id", orderId)
    .maybeSingle()
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })

  if (action === "delete") {
    const { error } = await supabase.from("instapay_orders").delete().eq("order_id", orderId)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  if (action === "mark_paid" || action === "approve") {
    if (order.status === "paid") {
      return NextResponse.json({ error: "This order is already paid" }, { status: 400 })
    }
    // Claim the order first and only fulfill if this call is the one that
    // flipped it, so a double-click can't grant access twice.
    const { data: claimed } = await supabase
      .from("instapay_orders")
      .update({ status: "paid", reviewed_at: new Date().toISOString() })
      .eq("order_id", orderId)
      .neq("status", "paid")
      .select("order_id")
      .maybeSingle()
    if (!claimed) return NextResponse.json({ error: "This order is already paid" }, { status: 400 })

    await fulfillInstapayOrder(order, new URL(request.url).origin)
    return NextResponse.json({ success: true })
  }

  if (action === "reject") {
    if (order.status === "paid") {
      return NextResponse.json({ error: "This order is already paid — refund it instead" }, { status: 400 })
    }
    const { error } = await supabase
      .from("instapay_orders")
      .update({
        status: "rejected",
        admin_note: typeof reason === "string" && reason.trim() ? reason.trim().slice(0, 500) : null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("order_id", orderId)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await sendInstapayRejectionEmail({ email: order.email, orderId, reason }).catch((e) =>
      console.error("[admin/orders] instapay rejection email failed:", e)
    )
    return NextResponse.json({ success: true })
  }

  if (action === "resend_email") {
    if (order.status !== "paid") {
      return NextResponse.json({ error: "Can only resend email for paid orders" }, { status: 400 })
    }
    await fulfillInstapayOrder(order, new URL(request.url).origin)
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: "Unsupported action for Instapay orders" }, { status: 400 })
}
