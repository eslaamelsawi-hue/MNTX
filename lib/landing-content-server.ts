import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { DEFAULT_CONTENT, LANDING_CONTENT_KEY, mergeContent, type LandingContent } from "@/lib/landing-content"

/**
 * The page's copy as it stands: whatever an admin has saved, over the
 * defaults. A bad or missing row falls back to the defaults rather than
 * rendering an empty page.
 */
export async function getLandingContent(): Promise<LandingContent> {
  try {
    const supabase = createAdminClient()
    const { data } = await supabase
      .from("admin_settings")
      .select("value")
      .eq("key", LANDING_CONTENT_KEY)
      .maybeSingle()
    if (!data?.value) return DEFAULT_CONTENT
    return mergeContent(JSON.parse(data.value))
  } catch (e) {
    console.error("[landing-content] falling back to the defaults:", e)
    return DEFAULT_CONTENT
  }
}
