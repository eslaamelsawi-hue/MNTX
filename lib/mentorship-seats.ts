import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { getOpenBatch } from "@/lib/batch"
import { SEAT_HOLDING_STATUSES } from "@/lib/mentorship-reservations"

/** The seat count when no batch has been configured. */
export const MAX_APPROVED_SEATS = 5

/**
 * Seats left in the batch that is currently open.
 *
 * Two things take a seat, because there are two ways into the programme: an
 * application you approved, and a seat booked and paid for from the landing
 * page. A booked seat counts from the moment the customer says they've paid,
 * not from when you confirm it — otherwise the last seat could be sold twice
 * while a transfer is still being checked. Rejecting one gives it back.
 *
 * Counting is per batch: approvals made for earlier intakes don't keep the
 * form shut forever, which is what happened when every approval ever made was
 * counted together.
 */
export async function getApprovedSeatsStatus(): Promise<{
  approvedCount: number
  /** Of those, the ones booked and paid for through the landing page. */
  reservedCount: number
  seatsFull: boolean
  remaining: number
  batch: string
  monthName: string
  seats: number
}> {
  const batch = await getOpenBatch()
  const supabase = createAdminClient()

  const [approved, reserved] = await Promise.all([
    supabase
      .from("mentorship_applications")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved")
      .eq("batch", batch.key),
    supabase
      .from("mentorship_reservations")
      .select("id", { count: "exact", head: true })
      .in("status", SEAT_HOLDING_STATUSES as unknown as string[])
      .eq("batch", batch.key),
  ])

  // A missing table or a failed count must never invent seats that aren't
  // there, but it also mustn't shut the form: treat it as zero taken.
  const reservedCount = reserved.error ? 0 : reserved.count ?? 0
  const approvedCount = (approved.error ? 0 : approved.count ?? 0) + reservedCount

  return {
    approvedCount,
    reservedCount,
    seatsFull: approvedCount >= batch.seats,
    remaining: Math.max(0, batch.seats - approvedCount),
    batch: batch.key,
    monthName: batch.monthName,
    seats: batch.seats,
  }
}
