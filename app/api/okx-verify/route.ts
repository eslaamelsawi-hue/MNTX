import { NextResponse } from "next/server"
import crypto from "crypto"
import { getOrder, updateOrder } from "@/lib/okx-orders"
import { grantExtendHours, grantExtendHoursIfMissing, grantCoaching, parseConsultationHours, grantStarterHour } from "@/lib/grant-hours"
import { createStarterInvites, type TgInvite } from "@/lib/tg-invite"
import { sendConfirmationEmail } from "@/lib/email"
import { fulfillConsultation } from "@/lib/consultation"
import { createAdminClient } from "@/lib/supabase/admin"
import { markInstallmentPaid } from "@/lib/invoicing"

const OKX_API_BASE = "https://www.okx.com"

function generateSignature(
  timestamp: string,
  method: string,
  requestPath: string,
  body: string,
  secretKey: string
): string {
  const prehash = `${timestamp}${method}${requestPath}${body}`
  return crypto.createHmac("sha256", secretKey).update(prehash).digest("base64")
}

async function fetchOKXDeposits(accessKey: string, secretKey: string, passphrase: string) {
  const endpoint = "/api/v5/asset/deposit-history?ccy=USDT&limit=50"
  const timestamp = new Date().toISOString()
  const signature = generateSignature(timestamp, "GET", endpoint, "", secretKey)

  const response = await fetch(`${OKX_API_BASE}${endpoint}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "OK-ACCESS-KEY": accessKey,
      "OK-ACCESS-SIGN": signature,
      "OK-ACCESS-TIMESTAMP": timestamp,
      "OK-ACCESS-PASSPHRASE": passphrase,
    },
  })

  const data = await response.json()
  return data
}



export async function POST(request: Request) {
  try {
    const { orderId } = await request.json()

    if (!orderId) {
      return NextResponse.json({ error: "Order ID is required" }, { status: 400 })
    }

    const order = await getOrder(orderId)
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    if (order.status === "paid") {
      if (order.installmentId) {
        return NextResponse.json({ status: "paid", message: "Payment already confirmed." })
      }
      // Grant hours if not yet granted
      await grantExtendHoursIfMissing(order.email, order.plan)
      // Look up the already-claimed token for this order — do NOT waste a new token
      let tgInviteLinkRetry: string | null = null
      if (order.plan === "starter") {
        const botUsername = process.env.TG_BOT_USERNAME
        if (botUsername) {
          const supabase = createAdminClient()
          const { data: tokenRows } = await supabase.rpc("get_tg_tokens_for_orders", { order_ids: [orderId] })
          const existingToken = (tokenRows as Array<{ token: string; order_ref: string }> | null)?.[0]?.token
          if (existingToken) {
            tgInviteLinkRetry = `https://t.me/${botUsername}?start=accesstoken_${existingToken}`
          }
        }
      }
      return NextResponse.json({
        status: "paid",
        message: "Payment already confirmed.",
        ...(tgInviteLinkRetry ? { tgInviteLink: tgInviteLinkRetry } : {}),
      })
    }

    const accessKey = process.env.OKX_ACCESS_KEY
    const secretKey = process.env.OKX_SECRET_KEY
    const passphrase = process.env.OKX_PASSPHRASE || ""

    if (!accessKey || !secretKey) {
      return NextResponse.json({ error: "OKX not configured" }, { status: 500 })
    }

    const data = await fetchOKXDeposits(accessKey, secretKey, passphrase)

    if (data.code !== "0") {
      return NextResponse.json(
        { error: `OKX error: ${data.msg}` },
        { status: 400 }
      )
    }

    const orderCreatedAt = new Date(order.createdAt).getTime()
    const expectedAmount = parseFloat(order.amount)

    // Look for a USDT deposit matching the amount, received after the order was created
    const match = data.data?.find((deposit: {
      amt: string
      state: string
      ts: string
      txId: string
    }) => {
      const depositAmount = parseFloat(deposit.amt)
      const depositTime = parseInt(deposit.ts)
      const isCompleted = deposit.state === "2" // 2 = successful on OKX
      const isAfterOrder = depositTime >= orderCreatedAt - 60_000 // 1 min buffer
      const amountMatches = Math.abs(depositAmount - expectedAmount) < 0.01

      return isCompleted && isAfterOrder && amountMatches
    })

    if (!match) {
      return NextResponse.json({
        status: "pending",
        message: "Payment not found yet. Please wait a few minutes after sending and try again.",
      })
    }

    // Mark order as paid
    await updateOrder(orderId, {
      status: "paid",
      paidAt: new Date().toISOString(),
      txId: match.txId,
    })

    // This order pays off an existing pending invoice installment (the
    // client dashboard's "Pay Now" flow) — no hours/access to (re-)grant.
    if (order.installmentId) {
      await markInstallmentPaid(order.installmentId)
      return NextResponse.json({ status: "paid", message: "Payment confirmed! Your remaining balance has been settled." })
    }

    const splitInfo = order.splitPayment && order.fullAmount
      ? { firstAmount: parseFloat(order.amount), secondAmount: Math.round((parseFloat(order.fullAmount) - parseFloat(order.amount)) * 100) / 100 }
      : undefined

    const consultationHours = parseConsultationHours(order.plan)
    if (consultationHours) {
      await fulfillConsultation({
        baseUrl: new URL(request.url).origin,
        email: order.email,
        hours: consultationHours,
        amount: parseFloat(order.amount),
        orderId,
        preferredStart: order.preferredDate,
        preferredSlotId: order.preferredSlotId,
      })
      return NextResponse.json({ status: "paid", message: "Payment confirmed! Check your email for next steps." })
    }

    // Grant hours if this is an extend plan
    await grantExtendHours(order.email, order.plan, undefined, parseFloat(order.amount), splitInfo)

    // Generate Telegram invite link for starter / coaching subscribers
    let tgInviteLink: string | null = null
  let tgInvites: TgInvite[] = []
    if (order.plan === "starter") {
      tgInvites = await createStarterInvites(orderId)
      await grantStarterHour(order.email)
      tgInviteLink = tgInvites[0]?.link ?? null
      if (!tgInviteLink) {
        console.error("[okx-verify] WARNING: No TG token available — check tg_access_tokens table has unused rows")
      }
    } else if (order.plan === "coaching") {
      // Grant 10 hours + academy access + a Telegram course link.
      const res = await grantCoaching(order.email, orderId, undefined, parseFloat(order.amount), splitInfo)
      tgInviteLink = res.tgInviteLink
    }

    // Send one confirmation email to the customer
    const planLabel = order.plan.charAt(0).toUpperCase() + order.plan.slice(1).replace(/-/g, " ")
    await sendConfirmationEmail({
      to: order.email,
      planLabel,
      amount: `${order.amount} USDT`,
      orderId,
      tgInviteLink,
      tgInvites,
      dashboardSteps: tgInvites.length > 0 || order?.plan === "starter",
    })

    return NextResponse.json({
      status: "paid",
      message: "Payment confirmed! Check your email for next steps.",
      ...(tgInviteLink ? { tgInviteLink } : {}),
    })
  } catch (error) {
    console.error("OKX verify error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
