import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

const DISCORD_API = "https://discord.com/api/v10"

/**
 * The two ranks a client can hold, and the plan that earns each.
 *
 *   max   — VIP MAX, for the 1-on-1 coaching plan
 *   tier1 — VIP · Tier 1, for the course plan
 *
 * Nobody holds both: the rank follows what they bought, so an upgrade takes
 * the lower one away and a cancellation takes whatever they had.
 */
export type DiscordTier = "max" | "tier1"

const ROLE_ENV: Record<DiscordTier, string> = {
  max: "DISCORD_VIP_ROLE_ID",
  tier1: "DISCORD_TIER1_ROLE_ID",
}

/** The plan that earns each rank, best first. */
const TIER_FOR_PLAN: { plan: string; tier: DiscordTier }[] = [
  { plan: "coaching", tier: "max" },
  { plan: "starter", tier: "tier1" },
]

function configured(): boolean {
  return !!(process.env.DISCORD_BOT_TOKEN && process.env.DISCORD_GUILD_ID)
}

function roleId(tier: DiscordTier): string | undefined {
  return process.env[ROLE_ENV[tier]]
}

function botHeaders() {
  return { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" }
}

async function changeRole(method: "PUT" | "DELETE", discordUserId: string, tier: DiscordTier): Promise<void> {
  const role = roleId(tier)
  if (!configured() || !role) {
    if (!role) console.warn(`[discord] ${ROLE_ENV[tier]} is not set — ${tier} role not ${method === "PUT" ? "granted" : "removed"}`)
    return
  }
  try {
    await fetch(
      `${DISCORD_API}/guilds/${process.env.DISCORD_GUILD_ID}/members/${discordUserId}/roles/${role}`,
      { method, headers: botHeaders() }
    )
  } catch (e) {
    console.error(`[discord] ${method} ${tier} role failed:`, e)
  }
}

/** Adds one rank to a raw Discord user id. Never throws — a Discord outage
 *  must not fail the purchase that called it. */
export async function grantRole(discordUserId: string, tier: DiscordTier): Promise<void> {
  await changeRole("PUT", discordUserId, tier)
}

export async function revokeRole(discordUserId: string, tier: DiscordTier): Promise<void> {
  await changeRole("DELETE", discordUserId, tier)
}

/** Back-compat for callers that only ever knew about VIP MAX. */
export async function grantVipRole(discordUserId: string): Promise<void> {
  await grantRole(discordUserId, "max")
}
export async function revokeVipRole(discordUserId: string): Promise<void> {
  await revokeRole(discordUserId, "max")
}

/** Ensures the user has actually joined the server (harmless no-op if
 *  they're already a member) using the OAuth access token from the
 *  "Connect Discord" flow. */
export async function joinGuildIfNeeded(discordUserId: string, accessToken: string): Promise<void> {
  if (!configured()) return
  try {
    await fetch(`${DISCORD_API}/guilds/${process.env.DISCORD_GUILD_ID}/members/${discordUserId}`, {
      method: "PUT",
      headers: botHeaders(),
      body: JSON.stringify({ access_token: accessToken }),
    })
  } catch (e) {
    console.error("[discord] joinGuildIfNeeded failed:", e)
  }
}

/**
 * The rank this client has earned, or null for none.
 *
 * An admin's block is a ceiling rather than a ban: someone on the list can't
 * hold VIP MAX, but still gets Tier 1 if they hold any plan at all, so being
 * barred from the top rank doesn't shut them out of the server. A failed
 * block check applies the same ceiling — if we can't confirm they're allowed
 * the top rank, withholding it is the right way to be wrong.
 */
export async function resolveTier(email: string): Promise<DiscordTier | null> {
  const supabase = createAdminClient()
  const normalized = email.toLowerCase().trim()

  const { data: blocked, error: blockError } = await supabase.rpc("is_vip_blocked", {
    p_email: normalized,
  })
  if (blockError) console.error("[discord] block check failed — capping at Tier 1:", blockError)
  const cappedAtTier1 = blockError !== null || blocked === true

  const { data: subscriptions } = await supabase
    .from("user_subscriptions")
    .select("plan")
    .eq("client_email", normalized)
    .neq("status", "cancelled")

  const plans = new Set((subscriptions ?? []).map((s) => s.plan))
  // Best rank they qualify for, so coaching beats the course.
  const earned = TIER_FOR_PLAN.find(({ plan }) => plans.has(plan))?.tier ?? null
  if (!earned) return null
  return cappedAtTier1 ? "tier1" : earned
}

/**
 * Whether Discord actually shows this member wearing a rank.
 *
 * The grant is fire-and-forget — a Discord outage must not fail a purchase —
 * so the stored "granted" flag records an intention, not an outcome. And a
 * role can be taken off by hand afterwards, by the member or anyone else.
 * Only Discord knows. Null means we couldn't ask.
 */
export async function memberHasTier(discordUserId: string, tier: DiscordTier): Promise<boolean | null> {
  const role = roleId(tier)
  if (!configured() || !role) return null
  try {
    const res = await fetch(
      `${DISCORD_API}/guilds/${process.env.DISCORD_GUILD_ID}/members/${discordUserId}`,
      { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }, cache: "no-store" }
    )
    if (!res.ok) return null
    const member = (await res.json()) as { roles?: string[] }
    return (member.roles ?? []).includes(role)
  } catch (e) {
    console.error("[discord] member lookup failed:", e)
    return null
  }
}

/**
 * Puts a client's linked Discord account on the rank they've earned, and
 * takes away any other. Safe to call for anyone: someone who qualifies for
 * nothing simply loses both.
 */
export async function syncDiscordRoleForEmail(email: string): Promise<void> {
  if (!configured()) return
  const normalized = email.toLowerCase().trim()
  const supabase = createAdminClient()

  const { data: link } = await supabase
    .from("discord_links")
    .select("discord_user_id")
    .eq("client_email", normalized)
    .maybeSingle()
  if (!link) return

  const tier = await resolveTier(normalized)

  for (const other of ["max", "tier1"] as DiscordTier[]) {
    if (other !== tier) await revokeRole(link.discord_user_id, other)
  }
  if (tier) await grantRole(link.discord_user_id, tier)

  await supabase
    .from("discord_links")
    .update({ role_granted: !!tier, updated_at: new Date().toISOString() })
    .eq("client_email", normalized)
}

/** Kept for the callers that predate the second rank; both now mean "put
 *  them on whatever rank they've earned". */
export async function grantVipRoleForEmail(email: string): Promise<void> {
  await syncDiscordRoleForEmail(email)
}

/** Called when an admin cancels a subscription. Re-resolves rather than
 *  blindly stripping, so losing one plan while holding another leaves the
 *  client on the rank they still qualify for. */
export async function revokeVipRoleForEmail(email: string): Promise<void> {
  await syncDiscordRoleForEmail(email)
}

/** True if this client may hold VIP MAX — the old name, kept for callers. */
export async function qualifiesForVip(email: string): Promise<boolean> {
  return (await resolveTier(email)) === "max"
}
