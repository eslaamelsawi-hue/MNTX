import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { getOpenBatch } from "@/lib/batch"

/** The seat count when no batch has been configured. */
export const MAX_APPROVED_SEATS = 5

/**
 * Seats left in the batch that is currently open. Counting is per batch:
 * approvals made for earlier intakes don't keep the form shut forever, which
 * is what happened when every approval ever made was counted together.
 */
export async function getApprovedSeatsStatus(): Promise<{
  approvedCount: number
  seatsFull: boolean
  remaining: number
  batch: string
  monthName: string
  seats: number
}> {
  const batch = await getOpenBatch()
  const supabase = createAdminClient()
  const { count, error } = await supabase
    .from("mentorship_applications")
    .select("id", { count: "exact", head: true })
    .eq("status", "approved")
    .eq("batch", batch.key)

  const approvedCount = error ? 0 : count ?? 0
  return {
    approvedCount,
    seatsFull: approvedCount >= batch.seats,
    remaining: Math.max(0, batch.seats - approvedCount),
    batch: batch.key,
    monthName: batch.monthName,
    seats: batch.seats,
  }
}
