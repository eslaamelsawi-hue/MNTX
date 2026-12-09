import { createAdminClient } from "@/lib/supabase/admin"
import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

const ALLOWED_KEYS = [
  "weekly_booking_limit",
  "discord_invite",
  "telegram_group",
  "weekly_zoom_link",
  "dashboard_ui",
  "subscriptions_open",
  "payment_okx_enabled",
  "payment_nowpayments_enabled",
  "payment_stripe_enabled",
  "payment_egypt_enabled",
  "payment_whop_enabled",
  "mentorship_price",
  "mentorship_discount_percent",
  "usd_to_egp_rate",
  "usd_to_egp_margin",
  "egypt_instapay_link",
  "mentorship_intro_price",
  "mentorship_intro_seats",
  "mentorship_batch",
  "mentorship_batch_seats",
]

/** Keys where an empty string is a real setting, not a missing one. */
const CLEARABLE_KEYS = ["mentorship_batch"]

const BOOLEAN_KEYS = [
  "subscriptions_open",
  "payment_okx_enabled",
  "payment_nowpayments_enabled",
  "payment_stripe_enabled",
  "payment_egypt_enabled",
  "payment_whop_enabled",
]

async function isAdmin() {
  const cookieStore = await cookies()
  return !!cookieStore.get("admin_session")?.value
}

function validate(key: string, value: unknown): string | null {
  if (key === "weekly_booking_limit") {
    const num = parseInt(String(value))
    if (isNaN(num) || num < 1 || num > 20) return "Limit must be between 1 and 20"
  }
  if (key === "dashboard_ui" && !["new", "legacy"].includes(String(value))) {
    return "Invalid dashboard_ui value"
  }
  if (BOOLEAN_KEYS.includes(key) && !["true", "false"].includes(String(value))) {
    return `${key} must be "true" or "false"`
  }
  if (key === "mentorship_price") {
    const num = Number(value)
    if (!Number.isFinite(num) || num <= 0) return "Price must be greater than 0"
  }
  if (key === "usd_to_egp_rate") {
    const num = Number(value)
    // 0 is meaningful here: it clears the override and returns to the live rate.
    if (!Number.isFinite(num) || num < 0) return "Exchange rate cannot be negative"
  }
  if (key === "mentorship_intro_price") {
    const num = Number(value)
    // 0 switches the opening offer off.
    if (!Number.isFinite(num) || num < 0) return "Intro price cannot be negative"
  }
  if (key === "mentorship_intro_seats") {
    const num = Number(value)
    if (!Number.isInteger(num) || num < 0 || num > 100) return "Intro seats must be a whole number between 0 and 100"
  }
  if (key === "mentorship_batch") {
    // Empty means "follow the current month" again.
    const batch = String(value ?? "").trim()
    if (batch && !/^\d{4}-(0[1-9]|1[0-2])$/.test(batch)) return "Use YYYY-MM, e.g. 2027-01"
  }
  if (key === "mentorship_batch_seats") {
    const num = Number(value)
    if (!Number.isInteger(num) || num < 0 || num > 100) return "Seats must be a whole number between 0 and 100"
  }
  if (key === "egypt_instapay_link") {
    const link = String(value).trim()
    if (!/^https:\/\/\S{4,300}$/.test(link)) return "Enter a full https:// payment link"
  }
  if (key === "usd_to_egp_margin") {
    const num = Number(value)
    if (!Number.isFinite(num) || num < 0) return "Margin cannot be negative"
  }
  if (key === "mentorship_discount_percent") {
    const num = Number(value)
    if (!Number.isFinite(num) || num < 0 || num > 100) return "Discount must be between 0 and 100"
  }
  return null
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("admin_settings")
    .select("key, value")
    .in("key", ALLOWED_KEYS)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const settings: Record<string, string> = {}
  for (const row of data || []) {
    settings[row.key] = row.value
  }

  return NextResponse.json({ settings })
}

async function upsertSetting(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { key, value } = await req.json()

  if (!key || !ALLOWED_KEYS.includes(key)) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 })
  }

  // An empty value is meaningful for a few keys — clearing the pinned batch
  // puts it back to following the live month. Everywhere else it's a mistake.
  if (value === undefined || value === null || (value === "" && !CLEARABLE_KEYS.includes(key))) {
    return NextResponse.json({ error: "Value is required" }, { status: 400 })
  }

  const validationError = validate(key, value)
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 })

  const supabase = createAdminClient()
  const { error } = await supabase
    .from("admin_settings")
    .upsert(
      { key, value: String(value), updated_at: new Date().toISOString() },
      { onConflict: "key" }
    )

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}

export async function POST(req: NextRequest) {
  return upsertSetting(req)
}

export async function PATCH(req: NextRequest) {
  return upsertSetting(req)
}
