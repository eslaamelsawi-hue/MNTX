import type { Metadata } from "next"
import { SmcLanding } from "@/components/showcase/smc-landing"
import { getCourse } from "@/lib/course-store"
import { PLAN_PRICES } from "@/lib/plan-pricing"
import { lessonCount } from "@/lib/course-types"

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

/** "05:20" → 5 minutes, rounded up; anything unparseable counts as nothing. */
function minutesOf(duration: string): number {
  const parts = duration.split(":").map((n) => Number(n))
  if (parts.some((n) => !Number.isFinite(n))) return 0
  if (parts.length === 3) return parts[0] * 60 + parts[1] + (parts[2] >= 30 ? 1 : 0)
  if (parts.length === 2) return parts[0] + (parts[1] >= 30 ? 1 : 0)
  return 0
}

export default async function SmcCoursePage() {
  const course = (await getCourse("smc")) ?? null

  const lessons = course
    ? course.sections.reduce(
        (n, section) => n + section.lessons.filter((l) => l.titleAr.trim().length > 1).length,
        0
      )
    : 0
  const minutes = course
    ? course.sections.reduce(
        (total, section) =>
          total + section.lessons.reduce((n, lesson) => n + minutesOf(lesson.duration), 0),
        0
      )
    : 0

  return (
    <SmcLanding
      course={course}
      price={PLAN_PRICES[PLAN]?.amount ?? 379}
      lessons={lessons || (course ? lessonCount(course) : 0)}
      minutes={minutes}
    />
  )
}
