import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createAdminClient } from "@/lib/supabase/admin"
import { getPrivateFileSignedUrl } from "@/lib/storage"
import { sendEmail } from "@/lib/resend-send"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function isAdmin() {
  const cookieStore = await cookies()
  return !!cookieStore.get("admin_session")?.value
}

/** An admin may only move a reservation to one of these. */
const DECISIONS = ["paid", "rejected", "cancelled", "pending_verification"]

function confirmedEmail(name: string, reference: string, sessions: number | null): string {
  return `
  <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #0a0a0a; color: #f5f5f5;">
    <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #d4a017;">
      <h1 style="color: #d4a017; margin: 0;">تم تأكيد مقعدك 🎉</h1>
    </div>
    <div style="padding: 24px 0;">
      <p>أهلاً ${name}،</p>
      <p>وصلنا الدفع وأكّدنا مقعدك في المينتورشيب الفردي.</p>
      <p style="background:#1a1a1a;border-right:4px solid #d4a017;padding:14px;border-radius:8px;">
        رقم الإيصال: <strong>${reference}</strong><br>
        ${sessions ? `عدد الجلسات: <strong>${sessions}</strong><br>` : ""}
      </p>
      <p>
        الخطوة الجاية: سجّل حسابك في لوحة التحكم عشان تتابع جلساتك وتسجيلاتك من مكان واحد.
      </p>
      <p style="text-align:center;margin:28px 0;">
        <a href="https://mentixtrading.com/ar/register"
           style="background:#d4a017;color:#0a0a0a;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:bold;">
          سجّل حسابك الآن
        </a>
      </p>
      <p style="color:#888;font-size:13px;">سجّل بنفس البريد الإلكتروني ده عشان نربط مقعدك بحسابك.</p>
    </div>
  </div>`
}

/**
 * Seats booked from the landing page, newest first, with a short-lived link
 * to each proof of transfer so an admin can look at the money before
 * confirming anything.
 */
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("mentorship_reservations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const reservations = await Promise.all(
    (data ?? []).map(async (row) => ({
      ...row,
      proof_url: row.proof_key ? await getPrivateFileSignedUrl(row.proof_key, 60 * 30) : null,
    }))
  )

  return NextResponse.json({ reservations })
}

/**
 * Confirms or rejects a booking. Confirming is the only thing that makes a
 * seat real, and it's deliberately a human decision: nothing anywhere else
 * sets a reservation to paid.
 */
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id, status, admin_note, sessions } = await req.json().catch(() => ({}))
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 })

  const update: Record<string, unknown> = { reviewed_at: new Date().toISOString() }
  if (status) {
    if (!DECISIONS.includes(status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 })
    update.status = status
  }
  if (typeof admin_note === "string") update.admin_note = admin_note.slice(0, 2000)
  if (sessions !== undefined && sessions !== null && sessions !== "") {
    const count = Number(sessions)
    if (!Number.isInteger(count) || count < 1 || count > 24) {
      return NextResponse.json({ error: "Sessions must be a whole number between 1 and 24" }, { status: 400 })
    }
    update.sessions = count
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from("mentorship_reservations")
    .update(update)
    .eq("id", id)
    .select("reference, full_name, email, status, sessions")
    .maybeSingle()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: "Reservation not found" }, { status: 404 })

  // Telling someone their seat is confirmed is the one message that must not
  // be sent by anything but this decision.
  if (status === "paid") {
    await sendEmail({
      to: data.email,
      subject: "تم تأكيد مقعدك في مينتورشيب Mentix 🎉",
      html: confirmedEmail(data.full_name, data.reference, data.sessions ?? null),
    }).catch((e) => console.error("[admin/reservations] confirmation email failed:", e))
  }

  return NextResponse.json({ success: true, reservation: data })
}
