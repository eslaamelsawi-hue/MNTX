import type { Metadata } from "next"
import { MentorshipLanding } from "@/components/showcase/mentorship-landing"
import { getApprovedSeatsStatus } from "@/lib/mentorship-seats"
import { getMentorshipPricing } from "@/lib/mentorship-pricing"

// Reads the open batch, its remaining seats and the configured price, all of
// which an admin can change at any moment — nothing here can be prerendered.
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "المينتورشيب الفردي | Mentix Trading",
  description:
    "ستة أسابيع، جلسة فردية كل أسبوع، مراجعة لصفقاتك وخطة إدارة مخاطر على مقاس حسابك — وعضوية مدى الحياة في المجتمع الخاص.",
  // A work-in-progress replacement for the public mentorship pages: kept out
  // of search results so it can't compete with them or be found early.
  robots: { index: false, follow: false },
}

export default async function MentorshipLandingPage() {
  const [seats, pricing] = await Promise.all([getApprovedSeatsStatus(), getMentorshipPricing()])

  return (
    <MentorshipLanding
      batchMonth={seats.monthName}
      remaining={seats.remaining}
      seatsFull={seats.seatsFull}
      price={pricing.price}
      discountedPrice={pricing.discountedPrice}
      discountPercent={pricing.discountPercent}
    />
  )
}
