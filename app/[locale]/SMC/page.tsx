import type { Metadata } from "next"
import { SmcLanding } from "@/components/showcase/smc-landing"
import { getCourse } from "@/lib/course-store"
import { PLAN_PRICES } from "@/lib/plan-pricing"

// The curriculum comes from the course itself, which an admin can change at
// any moment, so nothing here can be prerendered.
export const dynamic = "force-dynamic"

/** The plan that unlocks this course. */
const PLAN = "starter"

export const metadata: Metadata = {
  title: "دورة SMC المتقدمة | Mentix Trading",
  description:
    "مفاهيم المال الذكي من الصفر — هيكل السوق، السيولة، وكتل الأوامر، وإزاي تترجمهم لدخول وخروج واضح على الشارت.",
  // Held back from search while the course's lessons have no video files
  // uploaded: the page would be selling something that can't be watched.
  // Remove this once the videos are in and the course is published.
  robots: { index: false, follow: false },
}

export default async function SmcCoursePage() {
  const course = (await getCourse("smc")) ?? null

  return <SmcLanding course={course} price={PLAN_PRICES[PLAN]?.amount ?? 379} />
}
