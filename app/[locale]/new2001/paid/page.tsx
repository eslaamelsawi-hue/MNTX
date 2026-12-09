import type { Metadata } from "next"
import { PaymentResult } from "@/components/showcase/payment-result"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "تم الدفع | Mentix Trading",
  robots: { index: false, follow: false },
}

/** Where Whop sends a card payer back to; the reference identifies the seat. */
export default async function ReservationPaidPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>
}) {
  const { ref } = await searchParams
  return <PaymentResult reference={(ref ?? "").slice(0, 40)} />
}
