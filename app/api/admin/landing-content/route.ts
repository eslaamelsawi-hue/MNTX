import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createAdminClient } from "@/lib/supabase/admin"
import { DEFAULT_CONTENT, LANDING_CONTENT_KEY } from "@/lib/landing-content"
import { getLandingContent } from "@/lib/landing-content-server"

export const dynamic = "force-dynamic"

async function isAdmin() {
  const cookieStore = await cookies()
  return !!cookieStore.get("admin_session")?.value
}

/** One row of JSON; a page's worth of copy is nowhere near this. */
const MAX_BYTES = 200_000

/** The copy as it stands, alongside the defaults a reset would restore. */
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const content = await getLandingContent()
  return NextResponse.json({ content, defaults: DEFAULT_CONTENT })
}

/**
 * Saves the page's copy. Stored whole rather than field by field, so a save
 * either lands completely or not at all and the page can never render half
 * of an edit.
 */
export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== "object" || !body.content) {
    return NextResponse.json({ error: "Nothing to save" }, { status: 400 })
  }

  const value = JSON.stringify(body.content)
  if (value.length > MAX_BYTES) {
    return NextResponse.json({ error: "That's too much text to save at once." }, { status: 413 })
  }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from("admin_settings")
    .upsert({ key: LANDING_CONTENT_KEY, value, updated_at: new Date().toISOString() }, { onConflict: "key" })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}

/** Throws the saved copy away; the page goes back to the defaults. */
export async function DELETE() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const supabase = createAdminClient()
  const { error } = await supabase.from("admin_settings").delete().eq("key", LANDING_CONTENT_KEY)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, content: DEFAULT_CONTENT })
}
