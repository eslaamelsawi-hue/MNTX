import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getViewerEmail } from "@/lib/admin-view"
import { memberHasTier, resolveTier } from "@/lib/discord"

export async function GET() {
  const viewerEmail = await getViewerEmail()
  if (!viewerEmail) return NextResponse.json({ linked: false }, { status: 401 })

  const admin = createAdminClient()
  const { data: link } = await admin
    .from("discord_links")
    .select("discord_user_id, discord_username, role_granted")
    .eq("client_email", viewerEmail)
    .maybeSingle()

  // Which rank they're on, so the dashboard names the right one instead of
  // promising VIP MAX to everyone.
  const tier = await resolveTier(viewerEmail)
  const roleName = tier === "max" ? "VIP MAX" : tier === "tier1" ? "VIP · Tier 1" : null

  if (!link) return NextResponse.json({ linked: false, tier, roleName })

  // Whether they're actually wearing it, asked of Discord rather than read
  // off our own flag — a role can be taken off after it was granted, and the
  // flag would still say yes. Null when Discord couldn't be reached, which
  // the dashboard treats as "don't nag".
  const roleActive = tier ? await memberHasTier(link.discord_user_id, tier) : false

  return NextResponse.json({
    linked: true,
    username: link.discord_username,
    roleGranted: link.role_granted,
    tier,
    roleName,
    roleActive,
  })
}
