import type { Metadata } from "next"
import { ApplyMentorship } from "@/components/apply-mentorship"
import { getApprovedSeatsStatus } from "@/lib/mentorship-seats"
import { getMentorshipPricing } from "@/lib/mentorship-pricing"
import { getOpenBatch } from "@/lib/batch"

export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  const [{ discountPercent }, batch] = await Promise.all([getMentorshipPricing(), getOpenBatch()])
  return {
    title: "التقديم على المينتورشيب الفردي | Mentix Trading",
    description: `قدّم الآن للانضمام إلى مينتورشيب Mentix الفردي 1-1 واحصل على خصم ${discountPercent}% لدفعة ${batch.monthName}.`,
  }
}

export default async function ApplyPage() {
  const [{ seatsFull, remaining, monthName }, { discountPercent }] = await Promise.all([
    getApprovedSeatsStatus(),
    getMentorshipPricing(),
  ])
  return (
    <ApplyMentorship
      seatsFull={seatsFull}
      remaining={remaining}
      discountPercent={discountPercent}
      batchMonth={monthName}
    />
  )
}
