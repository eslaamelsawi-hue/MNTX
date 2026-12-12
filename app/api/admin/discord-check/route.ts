import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createAdminClient } from "@/lib/supabase/admin"
import { resolveTier, syncDiscordRoleForEmail } from "@/lib/discord"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const DISCORD_API = "https://discord.com/api/v10"

async function isAdmin() {
  const cookieStore = await cookies()
  return !!cookieStore.get("admin_session")?.value
}

/**
 * What rank a client should hold, and what Discord says they actually hold.
 *
 * The grant is fire-and-forget by design — a Discord outage must never fail
 * a purchase — which means a role that silently fails to apply leaves no
 * trace. This is how to see the difference between "we decided" and "it
 * landed", for one client, on demand.
 *
 * ?email=someone@example.com   — read only
 * ?email=...&apply=1           — run the sync first, then read back
 */
export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const url = new URL(request.url)
  const email = (url.searchParams.get("email") ?? "").trim().toLowerCase()
  const apply = url.searchParams.get("apply") === "1"
  if (!email.includes("@")) return NextResponse.json({ error: "email is required" }, { status: 400 })

  const roles = {
    max: process.env.DISCORD_VIP_ROLE_ID,
    tier1: process.env.DISCORD_TIER1_ROLE_ID,
  }
  const config = {
    bot: !!process.env.DISCORD_BOT_TOKEN,
    guild: !!process.env.DISCORD_GUILD_ID,
    maxRoleSet: !!roles.max,
    tier1RoleSet: !!roles.tier1,
  }

  const supabase = createAdminClient()
  const { data: subscriptions } = await supabase
    .from("user_subscriptions")
    .select("plan, status")
    .eq("client_email", email)

  const { data: link } = await supabase
    .from("discord_links")
    .select("discord_user_id, discord_username, role_granted")
    .eq("client_email", email)
    .maybeSingle()

  if (apply && link) await syncDiscordRoleForEmail(email)

  const shouldHave = await resolveTier(email)
  const expectedRoleId = shouldHave ? roles[shouldHave] : null

  // What the server actually has on them, straight from Discord.
  let actual: { roleIds?: string[]; hasExpected?: boolean; error?: string } = {}
  if (link && config.bot && config.guild) {
    try {
      const res = await fetch(
        `${DISCORD_API}/guilds/${process.env.DISCORD_GUILD_ID}/members/${link.discord_user_id}`,
        { headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }, cache: "no-store" }
      )
      if (!res.ok) {
        actual = { error: `Discord said ${res.status} — ${(await res.text()).slice(0, 120)}` }
      } else {
        const member = (await res.json()) as { roles?: string[] }
        const roleIds = member.roles ?? []
        actual = {
          roleIds,
          hasExpected: !!expectedRoleId && roleIds.includes(expectedRoleId),
        }
      }
    } catch (e) {
      actual = { error: e instanceof Error ? e.message : String(e) }
    }
  }

  const verdict = !link
    ? "no Discord account linked — nothing to grant until they connect"
    : !shouldHave
      ? "qualifies for no rank"
      : !expectedRoleId
        ? `qualifies for ${shouldHave}, but its role id isn't configured`
        : actual.hasExpected
          ? `✅ holds the ${shouldHave} role`
          : `❌ should hold ${shouldHave} but Discord doesn't show it`

  return NextResponse.json({
    email,
    config,
    subscriptions: subscriptions ?? [],
    linked: link ? { username: link.discord_username, roleGranted: link.role_granted } : null,
    shouldHave,
    applied: apply,
    actual,
    verdict,
  })
}
