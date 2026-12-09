import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { createPrivateUploadTicket } from "@/lib/storage"

export const runtime = "nodejs"

/** Proof of transfer is a phone screenshot or a bank PDF — nothing else. */
const PROOF_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  heic: "image/heic",
  pdf: "application/pdf",
}

/**
 * Hands back a signed URL the customer's browser uploads their proof of
 * transfer straight to, so the file never passes through this server.
 *
 * The key is derived from the reservation, not from the uploaded file's name,
 * so a crafted name can't write anywhere else in the bucket. The reservation
 * has to exist and still be unpaid for a ticket to be issued at all.
 */
export async function POST(request: Request) {
  try {
    const { reference, filename } = await request.json().catch(() => ({}))
    const ref = String(reference ?? "").trim().slice(0, 40)
    if (!ref) return NextResponse.json({ error: "Missing reference" }, { status: 400 })

    const ext = String(filename ?? "").split(".").pop()?.toLowerCase() ?? ""
    if (!PROOF_TYPES[ext]) {
      return NextResponse.json(
        { error: "ارفع صورة (PNG, JPG, WEBP, HEIC) أو ملف PDF." },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()
    const { data } = await supabase
      .from("mentorship_reservations")
      .select("reference, status")
      .eq("reference", ref)
      .maybeSingle()
    if (!data) return NextResponse.json({ error: "الحجز ده مش موجود." }, { status: 404 })
    if (data.status === "paid" || data.status === "cancelled") {
      return NextResponse.json({ error: "الحجز ده مقفول." }, { status: 409 })
    }

    const key = `payment-proofs/${ref}.${ext}`
    const ticket = await createPrivateUploadTicket(key)

    return NextResponse.json({ uploadUrl: ticket.signedUrl, key, contentType: PROOF_TYPES[ext] })
  } catch (e) {
    console.error("[mentorship/reserve/proof] unexpected:", e)
    return NextResponse.json({ error: "تعذر تجهيز الرفع. حاول تاني." }, { status: 500 })
  }
}
