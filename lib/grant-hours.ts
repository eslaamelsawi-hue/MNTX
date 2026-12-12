import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { grantAccess } from "@/lib/course-access-store"
import { createStarterInvites, type TgInvite } from "@/lib/tg-invite"
import { COURSE_GRANT_PLAN } from "@/lib/course"
import { createInvoiceForPlan } from "@/lib/invoicing"
import { grantVipRoleForEmail, syncDiscordRoleForEmail } from "@/lib/discord"
import { CUSTOM_MENTORSHIP_MAX_SESSIONS } from "@/lib/plan-pricing"
import { completeEnrollment, findAwaitingEnrollment } from "@/lib/mentorship-enrollments"

/** Mentorship hours granted by the 1-on-1 Coaching Plan (10 sessions = 10 hours). */
export const COACHING_HOURS = 10

// Hours granted per extend plan (1 session = 1 hour)
export const EXTEND_PLAN_HOURS: Record<string, number> = {
  "extend-1m": 2,
  "extend-2m": 4,
  "extend-3m": 10,
  "extend-6m": 20,
}

// A custom mentorship grants one hour per session it was built with, so the
// same extend-plan path fulfils it across card, crypto and Instapay.
for (let n = 1; n <= CUSTOM_MENTORSHIP_MAX_SESSIONS; n++) {
  EXTEND_PLAN_HOURS[`mentorship-custom-${n}`] = n
}

/**
 * Grants hours to a user when they purchase an extend bundle.
 * - If the user already has an active subscription: adds hours to total_hours.
 * - If no active subscription exists: creates a new one with the granted hours.
 */
export async function grantExtendHours(
  email: string,
  planId: string,
  name?: string,
  amount?: number,
  splitInfo?: { firstAmount: number; secondAmount: number }
): Promise<void> {
  const hours = EXTEND_PLAN_HOURS[planId]
  if (!hours) return // not an extend plan

  const supabase = createAdminClient()
  const normalizedEmail = email.toLowerCase().trim()
  const clientName = name || normalizedEmail.split("@")[0]

  const { data: existing } = await supabase
    .from("user_subscriptions")
    .select("id, total_hours")
    .eq("client_email", normalizedEmail)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .single()

  if (existing) {
    await supabase
      .from("user_subscriptions")
      .update({
        total_hours: existing.total_hours + hours,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
  } else {
    await supabase.from("user_subscriptions").insert({
      client_email: normalizedEmail,
      client_name: clientName,
      plan: planId,
      total_hours: hours,
      used_hours: 0,
      status: "active",
    })
  }

  await createInvoiceForPlan({ clientEmail: normalizedEmail, clientName, plan: planId, amount, split: splitInfo })
}

/**
 * The session a course buyer gets. One hour, so they can book exactly one
 * Zoom call — the course itself is delivered on Telegram, not here.
 */
export const STARTER_HOURS = 1

/**
 * Gives a course buyer their single bookable hour.
 *
 * Mirrors grantExtendHours: merges into an active subscription if the buyer
 * already has one, otherwise opens one. Deliberately does not grant course
 * access — buying this course doesn't open the site's course library.
 */
export async function grantStarterHour(
  email: string,
  name?: string,
  amount?: number
): Promise<void> {
  const supabase = createAdminClient()
  const normalizedEmail = email.toLowerCase().trim()
  const clientName = name || normalizedEmail.split("@")[0]

  const { data: existing } = await supabase
    .from("user_subscriptions")
    .select("id, total_hours")
    .eq("client_email", normalizedEmail)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (existing) {
    await supabase
      .from("user_subscriptions")
      .update({
        total_hours: existing.total_hours + STARTER_HOURS,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
  } else {
    await supabase.from("user_subscriptions").insert({
      client_email: normalizedEmail,
      client_name: clientName,
      plan: "starter",
      total_hours: STARTER_HOURS,
      used_hours: 0,
      status: "active",
    })
  }

  await createInvoiceForPlan({ clientEmail: normalizedEmail, clientName, plan: "starter", amount })

  // Their Discord rank follows the subscription that was just opened, so it
  // is set here rather than at each of the payment routes that call this.
  await syncDiscordRoleForEmail(normalizedEmail).catch((e) =>
    console.error("[grantStarterHour] discord role sync failed:", e)
  )
}

/** Matches "consultation-1h".."consultation-5h" plan ids and returns the
 *  purchased hour count, or null if planId isn't a consultation plan. */
export function parseConsultationHours(planId: string): number | null {
  const match = /^consultation-(\d)h$/.exec(planId)
  return match ? parseInt(match[1], 10) : null
}

/**
 * Grants hours for a paid consultation booking (1-5 hours, $100 + $80/extra
 * hour). Mirrors grantExtendHours exactly — merges into an existing active
 * subscription if one exists, otherwise creates a new "consultation" one.
 * Scheduling itself isn't self-service: the admin reaches out to arrange a
 * time block matching the purchased duration.
 */
export async function grantConsultationHours(
  email: string,
  hours: number,
  name?: string,
  amount?: number
): Promise<void> {
  const supabase = createAdminClient()
  const normalizedEmail = email.toLowerCase().trim()
  const clientName = name || normalizedEmail.split("@")[0]

  const { data: existing } = await supabase
    .from("user_subscriptions")
    .select("id, total_hours")
    .eq("client_email", normalizedEmail)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .single()

  if (existing) {
    await supabase
      .from("user_subscriptions")
      .update({
        total_hours: existing.total_hours + hours,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
  } else {
    await supabase.from("user_subscriptions").insert({
      client_email: normalizedEmail,
      client_name: clientName,
      plan: "consultation",
      total_hours: hours,
      used_hours: 0,
      status: "active",
    })
  }

  await createInvoiceForPlan({ clientEmail: normalizedEmail, clientName, plan: "consultation", amount })
}

/**
 * Only grants hours if the user has NO active subscription at all.
 * Safe to call on already-paid orders to avoid double-granting.
 */
export async function grantExtendHoursIfMissing(
  email: string,
  planId: string,
  name?: string
): Promise<void> {
  const hours = EXTEND_PLAN_HOURS[planId]
  if (!hours) return

  const supabase = createAdminClient()
  const normalizedEmail = email.toLowerCase().trim()

  const { data: existing } = await supabase
    .from("user_subscriptions")
    .select("id")
    .eq("client_email", normalizedEmail)
    .eq("status", "active")
    .limit(1)
    .single()

  if (existing) return // already has a subscription, don't add again

  await supabase.from("user_subscriptions").insert({
    client_email: normalizedEmail,
    client_name: name || normalizedEmail.split("@")[0],
    plan: planId,
    total_hours: hours,
    used_hours: 0,
    status: "active",
  })
}

/**
 * Fulfills a confirmed 1-on-1 Coaching Plan purchase:
 *  1. grants 10 mentorship hours (adds to an active subscription, or creates one),
 *  2. grants on-site academy/course access,
 *  3. claims a Telegram course access link.
 * Idempotent per order (won't double-grant if the same orderRef fires twice).
 * Returns the Telegram invite link (or null) for the confirmation email.
 */
export async function grantCoaching(
  email: string,
  orderRef: string,
  name?: string,
  amount?: number,
  splitInfo?: { firstAmount: number; secondAmount: number }
): Promise<{ tgInviteLink: string | null; tgInvites: TgInvite[]; alreadyFulfilled: boolean }> {
  const supabase = createAdminClient()
  const normalizedEmail = email.toLowerCase().trim()

  // An approved applicant gets the sessions their application promised; any
  // other coaching purchase keeps the standard package.
  const enrollment = await findAwaitingEnrollment(normalizedEmail).catch(() => null)
  const hours = enrollment?.sessions ?? COACHING_HOURS
  const sessionsLabel = enrollment ? `${hours} sessions` : "10 sessions (4 months)"

  const { data: existing } = await supabase
    .from("user_subscriptions")
    .select("id, total_hours, notes")
    .eq("client_email", normalizedEmail)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .single()

  // Already fulfilled this exact order — don't grant again or waste a TG token.
  if (existing?.notes && existing.notes.includes(orderRef)) {
    if (enrollment) await completeEnrollment(enrollment, orderRef)
    return { tgInviteLink: null, tgInvites: [], alreadyFulfilled: true }
  }

  // 1) Mentorship hours (1 session = 1 hour)
  if (existing) {
    await supabase
      .from("user_subscriptions")
      .update({
        total_hours: existing.total_hours + hours,
        notes: `${existing.notes ? existing.notes + " | " : ""}Coaching ${orderRef} (+${hours}h)`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
  } else {
    await supabase.from("user_subscriptions").insert({
      client_email: normalizedEmail,
      client_name: name || normalizedEmail.split("@")[0],
      plan: "coaching",
      total_hours: hours,
      used_hours: 0,
      status: "active",
      notes: `Coaching ${orderRef} — ${sessionsLabel}`,
    })
  }

  await createInvoiceForPlan({ clientEmail: normalizedEmail, clientName: name || normalizedEmail.split("@")[0], plan: "coaching", amount, split: splitInfo })

  // 2) on-site academy / course access (idempotent upsert)
  try {
    await grantAccess(normalizedEmail, COURSE_GRANT_PLAN, "coaching-purchase", orderRef)
  } catch (e) {
    console.error("[grantCoaching] course access failed:", e)
  }

  // 3) Telegram course access link
  let tgInviteLink: string | null = null
  let tgInvites: TgInvite[] = []
  try {
    tgInvites = await createStarterInvites(orderRef)
    tgInviteLink = tgInvites[0]?.link ?? null
  } catch (e) {
    console.error("[grantCoaching] telegram invite failed:", e)
  }

  // 4) Discord VIP MAX role, if they've already linked their Discord account
  try {
    await grantVipRoleForEmail(normalizedEmail)
  } catch (e) {
    console.error("[grantCoaching] discord role grant failed:", e)
  }

  // 5) Close the applicant's order and invite them to the client dashboard
  if (enrollment) {
    try {
      await completeEnrollment(enrollment, orderRef)
    } catch (e) {
      console.error("[grantCoaching] enrollment completion failed:", e)
    }
  }

  return { tgInviteLink, tgInvites, alreadyFulfilled: false }
}
