import type { Metadata } from "next"
import { MentorshipFeatures } from "@/components/mentorship-features"

// The batch label is derived from the open batch, so this page can't be
// baked at build time.
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "مميزات المينتورشيب الفردي | Mentix Trading",
  description: "كل ما تحصل عليه عند انضمامك لمينتورشيب Mentix الفردي 1-1 على مدار 6 أسابيع.",
  // The same page is already published at /mentorship-features; this copy
  // exists so the older design stays reachable while the new landing page
  // runs on mentorship.mentixtrading.com.
  robots: { index: false, follow: false },
}

export default function MentorshipFeaturesCopyPage() {
  return <MentorshipFeatures />
}
