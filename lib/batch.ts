import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

/** admin_settings keys: which batch is open, and how many seats it has. */
export const BATCH_KEY = "mentorship_batch"
export const BATCH_SEATS_KEY = "mentorship_batch_seats"
export const DEFAULT_BATCH_SEATS = 5

/** Arabic month names as used in Egypt. */
const AR_MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
]

/**
 * The batch currently open for applications: the live month in Cairo, so the
 * label rolls over at local midnight on the 1st without anyone editing copy.
 * Pages that show it must not be statically cached — force-dynamic, or a
 * revalidate short enough that the turn of the month is picked up.
 */
export function currentBatchMonth(now: Date = new Date()): string {
  const month = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", month: "numeric" }).format(now)
  )
  return AR_MONTHS[month - 1]
}

/** "2027-01" → "يناير". Null for anything that isn't YYYY-MM. */
export function monthNameFromBatch(batch: string | null | undefined): string | null {
  if (!batch) return null
  const match = /^(\d{4})-(\d{2})$/.exec(batch.trim())
  if (!match) return null
  const month = Number(match[2])
  return month >= 1 && month <= 12 ? AR_MONTHS[month - 1] : null
}

/** The batch key for the live month in Cairo, e.g. "2026-12". */
export function currentBatchKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
  }).format(now)
  return parts.slice(0, 7)
}

export type OpenBatch = {
  /** "2027-01" — what approvals are stamped with and seats counted against. */
  key: string
  /** "يناير" — what the pages say. */
  monthName: string
  seats: number
  /** True when an admin pinned this batch rather than it following the month. */
  pinned: boolean
}

/**
 * The batch currently open for applications. An admin can pin one — to open
 * January's intake in December, say — and set how many seats it has;
 * otherwise it follows the live month, as it did before.
 */
export async function getOpenBatch(): Promise<OpenBatch> {
  let key = currentBatchKey()
  let seats = DEFAULT_BATCH_SEATS
  let pinned = false

  try {
    const supabase = createAdminClient()
    const { data } = await supabase
      .from("admin_settings")
      .select("key, value")
      .in("key", [BATCH_KEY, BATCH_SEATS_KEY])

    for (const row of data ?? []) {
      if (row.key === BATCH_KEY && monthNameFromBatch(row.value)) {
        key = row.value.trim()
        pinned = true
      }
      if (row.key === BATCH_SEATS_KEY) {
        const value = Number(row.value)
        if (Number.isInteger(value) && value >= 0) seats = value
      }
    }
  } catch (e) {
    console.error("[batch] falling back to the current month:", e)
  }

  return { key, monthName: monthNameFromBatch(key) ?? currentBatchMonth(), seats, pinned }
}
