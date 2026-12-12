import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { getMentorshipPricing } from "@/lib/mentorship-pricing"
import { getApprovedSeatsStatus } from "@/lib/mentorship-seats"

/** admin_settings keys for the opening offer on a batch. */
export const INTRO_PRICE_KEY = "mentorship_intro_price"
export const INTRO_SEATS_KEY = "mentorship_intro_seats"

export type SeatPricing = {
  /** The price the discount is taken off, shown struck through. */
  listPrice: number
  /** What this seat actually costs right now. */
  price: number
  /** Percent off the list price that produces `price` — carried to the card
   *  and crypto checkouts as a one-time coupon, so they bill the same. */
  discountPercent: number
  /** True while the opening offer is still available. */
  isIntro: boolean
  /** How many seats are left at the opening price. */
  introSeatsLeft: number
  /** What a seat costs once the opening offer runs out — so the page can say
   *  what the price goes back to without recomputing it itself. */
  standardPrice: number
}

/** The exact percent off `list` that lands on `price`, undrounded. */
function percentOff(list: number, price: number): number {
  if (!(list > 0)) return 0
  return Math.max(0, Math.min(100, (1 - price / list) * 100))
}

/**
 * What a seat costs right now.
 *
 * A batch can open with a launch price for its first seat or two; once those
 * are taken the price goes back to the configured one for everybody else.
 *
 * Only seats booked through this page count against the offer. An applicant
 * approved from /apply takes a seat in the batch but was quoted the standard
 * price, so counting them would burn the launch offer on someone who never
 * got it. A booking counts as soon as the customer says they've paid, so the
 * offer can't be claimed twice while a transfer is being checked; rejecting
 * one gives it back.
 *
 * Every price the customer is shown, and every amount they are charged,
 * comes from here, so the page and the checkout can't drift apart.
 */
export async function getSeatPricing(): Promise<SeatPricing> {
  const [pricing, seats] = await Promise.all([getMentorshipPricing(), getApprovedSeatsStatus()])

  const standard: SeatPricing = {
    listPrice: pricing.price,
    price: pricing.discountedPrice,
    discountPercent: percentOff(pricing.price, pricing.discountedPrice),
    isIntro: false,
    introSeatsLeft: 0,
    standardPrice: pricing.discountedPrice,
  }

  try {
    const supabase = createAdminClient()
    const { data } = await supabase
      .from("admin_settings")
      .select("key, value")
      .in("key", [INTRO_PRICE_KEY, INTRO_SEATS_KEY])

    let introPrice = 0
    let introSeats = 0
    for (const row of data ?? []) {
      const value = Number(row.value)
      if (!Number.isFinite(value) || value < 0) continue
      if (row.key === INTRO_PRICE_KEY) introPrice = value
      if (row.key === INTRO_SEATS_KEY) introSeats = Math.floor(value)
    }

    const left = introSeats - seats.reservedCount
    if (introPrice > 0 && left > 0) {
      return {
        listPrice: pricing.price,
        price: introPrice,
        discountPercent: percentOff(pricing.price, introPrice),
        isIntro: true,
        introSeatsLeft: left,
        standardPrice: pricing.discountedPrice,
      }
    }
  } catch (e) {
    // A settings read must never take the price down with it.
    console.error("[seat-pricing] falling back to the standard price:", e)
  }

  return standard
}
