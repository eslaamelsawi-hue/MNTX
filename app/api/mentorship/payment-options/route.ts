import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getSeatPricing } from "@/lib/seat-pricing"
import { getUsdToEgpRate } from "@/lib/egp-rate"
import { usdToEgp } from "@/lib/egp"

export const dynamic = "force-dynamic"

/** Settings that switch a built-in method off. Missing means on. */
const FLAGS = ["payment_egypt_enabled", "payment_okx_enabled", "payment_whop_enabled"]

export type PaymentOption = {
  /** "instapay" | "crypto" | "card" | a payment_methods row id. */
  id: string
  kind: "instapay" | "crypto" | "card" | "manual"
  name: string
  note: string
  /** Shown as the price on the option, in that method's currency. */
  display: string
}

/**
 * What the booking modal offers at the payment step, and what a seat costs.
 *
 * Prices are computed here rather than passed in, so the figure the customer
 * agrees to is the same one the reserve route will record. Account numbers
 * are deliberately not included — those come back only once a seat is
 * actually reserved.
 */
export async function GET() {
  const supabase = createAdminClient()

  const [{ data: settings }, pricing] = await Promise.all([
    supabase.from("admin_settings").select("key, value").in("key", FLAGS),
    getSeatPricing(),
  ])

  const flag = (key: string) => {
    const row = (settings ?? []).find((s) => s.key === key)
    // Fail open: a method is on unless an admin explicitly turned it off.
    return row?.value !== "false"
  }

  const amountUsd = pricing.price
  const rate = await getUsdToEgpRate()
  const amountEgp = usdToEgp(amountUsd, rate.rate)

  const usd = `$${amountUsd}`
  const egp = `${amountEgp.toLocaleString("en-US")} ج.م`

  const options: PaymentOption[] = []

  if (flag("payment_egypt_enabled")) {
    options.push({
      id: "instapay",
      kind: "instapay",
      name: "InstaPay",
      note: "للمقيمين في مصر — تحويل فوري، وترفع صورة التحويل.",
      display: egp,
    })
  }
  if (flag("payment_okx_enabled")) {
    options.push({
      id: "crypto",
      kind: "crypto",
      name: "USDT · TRC20",
      note: "تحويل USDT على شبكة TRON، وترفع رقم العملية.",
      display: usd,
    })
  }
  if (flag("payment_whop_enabled")) {
    options.push({
      id: "card",
      kind: "card",
      name: "فيزا / ماستر كارد",
      note: "دفع بالكارت عن طريق Whop.",
      display: usd,
    })
  }

  // The wallets and banks an admin added by hand. Only ones switched on and
  // filled in — an option with no account behind it would be a dead end.
  const { data: manual } = await supabase
    .from("payment_methods")
    .select("id, name, name_ar, instructions, instructions_ar, is_active, account_details, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })

  for (const row of manual ?? []) {
    if (!row.account_details) continue
    options.push({
      id: row.id,
      kind: "manual",
      name: row.name_ar || row.name,
      note: row.instructions_ar || row.instructions || "تحويل بنكي / محفظة، وترفع صورة التحويل.",
      display: egp,
    })
  }

  return NextResponse.json({
    options,
    amountUsd,
    amountEgp,
    listPrice: pricing.listPrice,
    discountPercent: pricing.discountPercent,
    isIntro: pricing.isIntro,
    introSeatsLeft: pricing.introSeatsLeft,
  })
}
