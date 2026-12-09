import type { Metadata } from "next"
import { MentorshipLanding } from "@/components/showcase/mentorship-landing"
import { getApprovedSeatsStatus } from "@/lib/mentorship-seats"
import { getSeatPricing } from "@/lib/seat-pricing"
import { getLandingContent } from "@/lib/landing-content-server"

// Reads the open batch, its remaining seats and the configured price, all of
// which an admin can change at any moment — nothing here can be prerendered.
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "المينتورشيب الفردي | Mentix Trading",
  description:
    "ستة أسابيع، جلسة فردية كل أسبوع، مراجعة لصفقاتك وخطة إدارة مخاطر على مقاس حسابك — وعضوية مدى الحياة في المجتمع الخاص.",
  // This route is what mentorship.mentixtrading.com rewrites to, so the
  // subdomain is the address search engines should keep — not this path on
  // the main domain, which would be the same page under a second URL.
  alternates: { canonical: "https://mentorship.mentixtrading.com/" },
}

export default async function MentorshipLandingPage() {
  const [seats, pricing, content] = await Promise.all([
    getApprovedSeatsStatus(),
    getSeatPricing(),
    getLandingContent(),
  ])

  return (
    <MentorshipLanding
      batchMonth={seats.monthName}
      remaining={seats.remaining}
      seatsFull={seats.seatsFull}
      price={pricing.listPrice}
      discountedPrice={pricing.price}
      discountPercent={pricing.discountPercent}
      isIntro={pricing.isIntro}
      introSeatsLeft={pricing.introSeatsLeft}
      standardPrice={pricing.standardPrice}
      content={content}
    />
  )
}
