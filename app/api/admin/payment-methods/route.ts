import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createAdminClient } from "@/lib/supabase/admin"

async function isAdmin() {
  const cookieStore = await cookies()
  return !!cookieStore.get("admin_session")?.value
}

const FIELDS = ["name", "name_ar", "account_details", "instructions", "instructions_ar", "is_active", "sort_order"]

/** The manual payment methods clients can be asked to pay through. */
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("payment_methods")
    .select("*")
    .order("sort_order", { ascending: true })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ methods: data ?? [] })
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  if (!body?.name || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "A name is required" }, { status: 400 })
  }

  const row: Record<string, unknown> = { name: body.name.trim() }
  for (const field of FIELDS) if (field in body) row[field] = body[field]

  const supabase = createAdminClient()
  const { data, error } = await supabase.from("payment_methods").insert(row).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ method: data })
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id, ...updates } = await req.json().catch(() => ({}))
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 })

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  for (const field of FIELDS) if (field in updates) patch[field] = updates[field]

  const supabase = createAdminClient()
  const { data, error } = await supabase.from("payment_methods").update(patch).eq("id", id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ method: data })
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { id } = await req.json().catch(() => ({}))
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 })

  // Invoices pointing at it keep their own record; the reference just clears.
  const supabase = createAdminClient()
  const { error } = await supabase.from("payment_methods").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
