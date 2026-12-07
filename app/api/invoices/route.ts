import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getViewerEmail } from "@/lib/admin-view"

/** Returns invoices for the LOGGED-IN user only — the email comes from the
 *  authenticated session, so a client can never see anyone else's. */
export async function GET() {
  const viewerEmail = await getViewerEmail()
  if (!viewerEmail) {
    return NextResponse.json({ invoices: [] }, { status: 401 })
  }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from("invoices")
    .select("*, invoice_installments(*), payment_methods(name, name_ar, account_details, instructions, instructions_ar, is_active)")
    .eq("client_email", viewerEmail)
    .order("created_at", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const invoices = (data ?? []).map((inv) => ({
    ...inv,
    // A method that is switched off, or has no account details yet, is half
    // configured — showing it would tell the client to pay somewhere that
    // isn't ready.
    payment_methods:
      inv.payment_methods && inv.payment_methods.is_active && inv.payment_methods.account_details
        ? inv.payment_methods
        : null,
    invoice_installments: (inv.invoice_installments ?? []).sort(
      (a: { due_date: string }, b: { due_date: string }) => a.due_date.localeCompare(b.due_date)
    ),
  }))
  return NextResponse.json({ invoices })
}
