import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getViewerEmail } from "@/lib/admin-view"
import { memberHasTier, resolveTier, syncDiscordRoleForEmail } from "@/lib/discord"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Puts the signed-in client back on the rank they've earned.
 *
 * A role can come off after it was granted — removed by hand, lost to a
 * server change, or never applied because Discord was down at the moment of
 * purchase. This is the client's own way back, so it doesn't need an admin.
 *
 * Safe to call repeatedly and safe to call by anyone: it only ever grants
 * what the caller's own subscriptions already entitle them to.
 */
export async function POST() {
  const email = await getViewerEmail()
  if (!email) return NextResponse.json({ error: "Not signed in" }, { status: 401 })

  const supabase = createAdminClient()
  const { data: link } = await supabase
    .from("discord_links")
    .select("discord_user_id")
    .eq("client_email", email)
    .maybeSingle()
  if (!link) {
    return NextResponse.json({ error: "No Discord account is linked yet.", linked: false }, { status: 400 })
  }

  await syncDiscordRoleForEmail(email)

  const tier = await resolveTier(email)
  const roleActive = tier ? await memberHasTier(link.discord_user_id, tier) : false

  return NextResponse.json({
    linked: true,
    tier,
    roleName: tier === "max" ? "VIP MAX" : tier === "tier1" ? "VIP · Tier 1" : null,
    roleActive,
  })
}
